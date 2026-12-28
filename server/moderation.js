// AI Event, Chat & Safety Moderation Engine
// Filters racism/hate speech, harassment, explicit/NSFW content, scams, and personal info leaks.

const MODERATION_RULES = [
  {
    category: 'Racism / Hate Speech',
    severity: 'high',
    pattern:
      /\b(nigger|nigga|chink|spic|wetback|kike|raghead|towelhead|paki|gook|coon|cracker|go\s+back\s+to\s+your\s+country|white\s+supremac|hate\s+(blacks|asians|jews|muslims|indians|immigrants|arabs|mexicans)|dirty\s+(immigrant|jew|muslim|black|asian|indian))\b/i,
    reason: 'Racist language or hate speech is strictly prohibited on TalkDate.'
  },
  {
    category: 'Harassment / Threats',
    severity: 'high',
    pattern:
      /\b(kill\s+yourself|kys|i\s+will\s+kill|rape|molest|underage|minor\s+dating|worthless\s+trash|shut\s+up\s+bitch|stupid\s+whore|dumb\s+slut|faggot|tranny|retard)\b/i,
    reason: 'Harassment, slurs, or threatening behavior is not permitted.'
  },
  {
    category: 'Explicit / NSFW',
    severity: 'high',
    pattern:
      /\b(nude|nudes|nsfw|xxx|porn|strip\s*show|sex\s*cam|camgirl|camboy|send\s+dick|dick\s+pic|blowjob|handjob)\b/i,
    reason: 'Explicit or NSFW content is not allowed on TalkDate.'
  },
  {
    category: 'Scam / Solicitation',
    severity: 'medium',
    pattern:
      /\b(onlyfans|cashapp|venmo|crypto\s*invest|bitcoin\s*profit|sugar\s*daddy\s*scam|escort|prostitut|wire\s+me\s+money|send\s+gift\s*card)\b/i,
    reason: 'Solicitation, scams, or external payment requests are blocked.'
  },
  {
    category: 'Privacy / Doxxing',
    severity: 'medium',
    pattern: /\b(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})\b/,
    reason: 'Sharing phone numbers publicly is blocked to protect member privacy.'
  }
];

export function moderateText(text = '', context = 'general') {
  const input = String(text || '').trim();
  if (!input) return { allowed: true, flagged: false, category: null, reason: null, severity: 'none' };

  for (const rule of MODERATION_RULES) {
    if (rule.pattern.test(input)) {
      return {
        allowed: false,
        flagged: true,
        category: rule.category,
        reason: `AI Safety Monitor (${context} • ${rule.category}): ${rule.reason}`,
        severity: rule.severity
      };
    }
  }

  return { allowed: true, flagged: false, category: null, reason: null, severity: 'none' };
}

export async function moderateVideoFrame({ frameDataUrl = '', skinRatio = 0 } = {}) {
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
                    text: 'You are a dating event video safety moderator. Reply with ONLY JSON: {"safe": true|false, "reason": "short reason"}. Flag as safe:false ONLY if there is nudity, explicit sexual content, hate symbols, graphic violence, or weapons.'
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

  if (Number(skinRatio) > 0.68) {
    return {
      safe: false,
      severity: 'medium',
      reason: 'AI Monitor detected potentially inappropriate or overly exposed video framing. Please keep attire appropriate.'
    };
  }

  return { safe: true, severity: 'none', reason: 'Verified appropriate' };
}
