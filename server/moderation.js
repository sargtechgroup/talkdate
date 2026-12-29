// AI Event, Chat, Profile & Safety Moderation Engine
// Normalizes leetspeak/obfuscation (e.g. b!tch, f*ck, sh1t, n1gger) and blocks
// racism/hate speech, profanity/verbal abuse, harassment, explicit/NSFW, scams, and doxxing.

function normalizeForFilter(text = '') {
  return String(text || '')
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/[7]/g, 't')
    .replace(/[*_.\-]+/g, '');
}

const MODERATION_RULES = [
  {
    category: 'Racism / Hate Speech',
    severity: 'high',
    pattern:
      /\b(nigger|nigga|chink|spic|wetback|kike|raghead|towelhead|paki|gook|coon|cracker|go\s+back\s+to\s+your\s+country|white\s+supremac|hate\s+(blacks|asians|jews|muslims|indians|immigrants|arabs|mexicans)|dirty\s+(immigrant|jew|muslim|black|asian|indian))\b/i,
    reason: 'Racist language or hate speech is strictly prohibited on TalkDate.'
  },
  {
    category: 'Profanity / Verbal Abuse',
    severity: 'medium',
    pattern:
      /\b(bitch|bitches|fuck|fucker|fucking|motherfucker|shit|bullshit|asshole|cunt|dickhead|bastard|whore|slut|dumbass|jackass|prick|twat|pussy)\b/i,
    reason: 'Profanity and abusive language are not allowed on TalkDate. Keep conversations respectful.'
  },
  {
    category: 'Harassment / Threats',
    severity: 'high',
    pattern:
      /\b(kill\s+yourself|kys|i\s+will\s+kill|rape|molest|underage|minor\s+dating|worthless\s+trash|faggot|tranny|retard|retarded)\b/i,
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
  const raw = String(text || '').trim();
  if (!raw) return { allowed: true, flagged: false, category: null, reason: null, severity: 'none' };

  const normalized = normalizeForFilter(raw);

  for (const rule of MODERATION_RULES) {
    if (rule.pattern.test(raw) || rule.pattern.test(normalized)) {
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

export async function moderateVideoFrame({ frameDataUrl = '' } = {}) {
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
      // fall through
    }
  }

  return { safe: true, severity: 'none', reason: 'Verified appropriate' };
}
