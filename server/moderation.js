// AI Event & Safety Moderation Engine
// Supports fast built-in rules + optional Gemini Vision API if GEMINI_API_KEY is set on Azure.

const BLOCKED_PATTERNS = [
  { pattern: /\b(onlyfans|cashapp|venmo|crypto\s*invest|bitcoin\s*profit|sugar\s*daddy\s*scam|escort|prostitut)/i, reason: 'Solicitation, scam, or commercial adult promotion is not allowed.' },
  { pattern: /\b(nude|nudes|nsfw|xxx|porn|strip\s*show|sex\s*cam|camgirl|camboy)\b/i, reason: 'Explicit or NSFW content is not allowed at this dating event.' },
  { pattern: /\b(kill\s*yourself|kys|slur|rape|molest|underage|minor\s*dating)\b/i, reason: 'Severe safety or harassment violation.' },
  { pattern: /\b(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})\b/, reason: 'Sharing personal phone numbers publicly in event listings is blocked for your privacy.' }
];

export function moderateText(text = '', context = 'general') {
  const input = String(text || '').trim();
  if (!input) return { allowed: true, flagged: false, reason: null, severity: 'none' };

  for (const rule of BLOCKED_PATTERNS) {
    if (rule.pattern.test(input)) {
      return {
        allowed: false,
        flagged: true,
        reason: `AI Safety Monitor (${context}): ${rule.reason}`,
        severity: 'high'
      };
    }
  }

  return { allowed: true, flagged: false, reason: null, severity: 'none' };
}

/**
 * Evaluates a live video frame snapshot for event appropriateness.
 * - Uses client-computed visual exposure telemetry (skinRatio, brightness) for instant zero-latency checks.
 * - If GEMINI_API_KEY is configured in environment variables, optionally performs a real Gemini Vision safety check.
 */
export async function moderateVideoFrame({ frameDataUrl = '', skinRatio = 0, brightness = 100 } = {}) {
  // 1. Optional real Gemini Vision check if API key is provided on Azure
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey && frameDataUrl && frameDataUrl.startsWith('data:image/')) {
    try {
      const base64 = frameDataUrl.split(',')[1];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: 'You are a dating event video safety moderator. Reply with ONLY JSON: {"safe": true|false, "reason": "short reason"}. Flag as safe:false ONLY if there is nudity, explicit sexual content, graphic violence, weapons, or offensive gestures.'
                  },
                  { inlineData: { mimeType: 'image/jpeg', data: base64 } }
                ]
              }
            ]
          })
        }
      );
      if (res.ok) {
        const json = await res.json();
        const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const match = rawText.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (parsed.safe === false) {
            return {
              safe: false,
              severity: 'high',
              reason: `AI Vision Monitor flagged inappropriate video content: ${parsed.reason || 'Policy violation'}`
            };
          }
          return { safe: true, severity: 'none', reason: 'AI Vision verified safe' };
        }
      }
    } catch {
      // fall through to built-in heuristic monitor
    }
  }

  // 2. Built-in real-time visual safety heuristics
  // Extremely high exposed skin ratio (> 68% of full frame) triggers an inappropriate-attire safety warning
  if (Number(skinRatio) > 0.68) {
    return {
      safe: false,
      severity: 'medium',
      reason: 'AI Monitor detected potentially inappropriate or overly exposed video framing. Please keep attire appropriate for this dating event.'
    };
  }

  return { safe: true, severity: 'none', reason: 'Verified appropriate' };
}
