import { calculateMatchPotential } from './matching.js';

const CITY_TERMS = [
  'toronto',
  'vancouver',
  'montreal',
  'calgary',
  'ottawa',
  'edmonton',
  'halifax',
  'winnipeg',
  'quebec',
  'victoria',
  'hamilton',
  'mississauga',
  'london',
  'kelowna'
];

const HOBBY_KEYWORDS = [
  { words: ['dog', 'dogs', 'puppy', 'pet', 'pets'], match: ['Dog Parks & Pets', 'dog'], label: 'dog lovers' },
  { words: ['hike', 'hiking', 'trail', 'trails', 'mountain', 'outdoor', 'outdoors'], match: ['Hiking & Trails', 'Kayaking & Canoeing', 'Skiing & Snowboarding'], label: 'outdoors & hiking' },
  { words: ['coffee', 'cafe', 'espresso'], match: ['Coffee Culture'], label: 'coffee lovers' },
  { words: ['cook', 'cooking', 'food', 'foodie', 'wine', 'dinner', 'baking'], match: ['Cooking & Gastronomy', 'Baking'], label: 'food & wine lovers' },
  { words: ['music', 'jazz', 'concert', 'concerts'], match: ['Live Music & Concerts'], label: 'music fans' },
  { words: ['movie', 'movies', 'film', 'cinema', 'comedy'], match: ['Film & Cinema', 'Stand-up Comedy'], label: 'film & comedy fans' },
  { words: ['art', 'gallery', 'galleries', 'museum', 'museums'], match: ['Art Galleries & Museums'], label: 'art lovers' },
  { words: ['travel', 'trip', 'road trip'], match: ['Travel & Road Trips'], label: 'travelers' },
  { words: ['ski', 'snow', 'snowboard'], match: ['Skiing & Snowboarding'], label: 'ski & snow lovers' },
  { words: ['book', 'books', 'read', 'reading'], match: ['Reading & Book Clubs'], label: 'readers' }
];

const QUICK_PROMPTS = [
  'Find verified dog lovers near me',
  'Who is free tonight for video?',
  'Matches 25 to 35 in Toronto',
  'Give me profile tips to get more matches'
];

function parseQuery(rawMessage = '', viewer = {}) {
  const text = String(rawMessage || '').toLowerCase();
  const parsed = {
    city: '',
    minAge: null,
    maxAge: null,
    gender: '',
    hobbyFilters: [],
    verifiedOnly: false,
    freeTonightOnly: false,
    nonSmokerOnly: false,
    seriousOnly: false,
    wantsTips: false
  };

  if (/\b(tip|tips|icebreaker|more matches|improve|profile help|bio help|first date)\b/.test(text)) {
    parsed.wantsTips = true;
  }

  for (const c of CITY_TERMS) {
    if (text.includes(c)) {
      parsed.city = c;
      break;
    }
  }
  if (!parsed.city && /\bnear me\b|\bmy city\b|\blocal\b/.test(text) && viewer.location) {
    parsed.city = String(viewer.location).split(',')[0].trim().toLowerCase();
  }

  const rangeMatch = text.match(/\b(\d{2})\s*(?:to|-|and)\s*(\d{2})\b/);
  if (rangeMatch) {
    parsed.minAge = Number(rangeMatch[1]);
    parsed.maxAge = Number(rangeMatch[2]);
  } else {
    const underMatch = text.match(/\bunder\s+(\d{2})\b/);
    const overMatch = text.match(/\b(?:over|above)\s+(\d{2})\b/);
    if (underMatch) parsed.maxAge = Number(underMatch[1]);
    if (overMatch) parsed.minAge = Number(overMatch[1]);
    if (/\b30\+\b/.test(text)) parsed.minAge = 30;
  }

  if (/\b(woman|women|female|ladies|girl|girls)\b/.test(text)) parsed.gender = 'Woman';
  else if (/\b(man|men|male|guy|guys)\b/.test(text)) parsed.gender = 'Man';
  else if (/\b(non-binary|nonbinary)\b/.test(text)) parsed.gender = 'Non-binary';

  for (const h of HOBBY_KEYWORDS) {
    if (h.words.some((w) => text.includes(w))) {
      parsed.hobbyFilters.push(h);
    }
  }

  if (/\b(verified|real|selfie)\b/.test(text)) parsed.verifiedOnly = true;
  if (/\b(free tonight|tonight|available now|video now)\b/.test(text)) parsed.freeTonightOnly = true;
  if (/\b(non-smoker|nonsmoker|no smoking|smoke-free)\b/.test(text)) parsed.nonSmokerOnly = true;
  if (/\b(serious|marriage|long-term|long term|family)\b/.test(text)) parsed.seriousOnly = true;

  return parsed;
}

export function runLocalMatchBot({ viewer, message = '', db, sanitizePublicUser, isBlockedBetween }) {
  const parsed = parseQuery(message, viewer);
  const candidates = (db.users || []).filter(
    (u) => u.id !== viewer.id && !u.isAdmin && !u.suspended && !u.paused && !isBlockedBetween(viewer, u)
  );

  const scoredAll = candidates
    .map((u) => ({
      user: u,
      matchPotential: calculateMatchPotential(viewer, u)
    }))
    .sort((a, b) => b.matchPotential.overall - a.matchPotential.overall);

  if (parsed.wantsTips) {
    const tips = [];
    if ((viewer.photos || []).length < 2) tips.push('Add at least 2–3 clear photos (including one smiling close-up).');
    if ((viewer.hobbies || []).length < 4) tips.push('Select 5+ hobbies in Profile so your Matrix match accuracy jumps.');
    if (!viewer.selfieVerified) tips.push('Verify your selfie for the Verified Real badge (higher reply rates).');
    if (!viewer.voiceIntroUrl) tips.push('Record a 15-second Voice Intro so matches hear your vibe right away.');
    if (tips.length === 0) {
      tips.push('Your profile is already super strong! Try setting a 24h Live Mood pill and RSVPing to the next Video Mixer.');
    }
    const top3 = scoredAll.slice(0, 3).map(({ user: u, matchPotential }) => ({
      ...sanitizePublicUser(u),
      matchPotential
    }));
    const icebreaker =
      top3[0]?.hobbies?.[0]
        ? `Great opener for @${top3[0].screenName}: "I noticed you're into ${top3[0].hobbies[0]} — what's your favorite memory doing that?"`
        : 'Open by reacting to a specific photo or paragraph from their 500-word story!';
    return {
      reply: `Here is your personalized Match Concierge audit:\n• ${tips.join('\n• ')}\n\n${icebreaker}`,
      matches: top3,
      quickPrompts: QUICK_PROMPTS
    };
  }

  // Strict pass
  let relaxed = [];
  let filtered = scoredAll.filter(({ user: u }) => {
    if (parsed.city && !String(u.location || '').toLowerCase().includes(parsed.city)) return false;
    if (parsed.minAge && Number(u.age) < parsed.minAge) return false;
    if (parsed.maxAge && Number(u.age) > parsed.maxAge) return false;
    if (parsed.gender && u.gender !== parsed.gender) return false;
    if (parsed.verifiedOnly && !u.selfieVerified) return false;
    if (parsed.freeTonightOnly && !u.freeTonight) return false;
    if (parsed.nonSmokerOnly && u.lifestyle?.smoking !== 'Non-Smoker') return false;
    if (parsed.seriousOnly && !['Long-Term Relationship', 'Marriage & Family'].includes(u.lifestyle?.relationshipGoal || '')) return false;
    if (parsed.hobbyFilters.length > 0) {
      const uHobbies = (u.hobbies || []).join(' ').toLowerCase();
      const uPets = String(u.lifestyle?.pets || '').toLowerCase();
      const uBio = String(u.bio || '').toLowerCase();
      const ok = parsed.hobbyFilters.some((hf) =>
        hf.match.some((m) => uHobbies.includes(m.toLowerCase()) || uPets.includes(m.toLowerCase()) || uBio.includes(m.toLowerCase()))
      );
      if (!ok) return false;
    }
    return true;
  });

  // Relax gracefully if 0 strict matches
  if (filtered.length === 0 && parsed.freeTonightOnly) {
    relaxed.push('Free Tonight');
    filtered = scoredAll.filter(({ user: u }) => (!parsed.city || String(u.location || '').toLowerCase().includes(parsed.city)));
  }
  if (filtered.length === 0 && parsed.city) {
    relaxed.push(`city filter (${parsed.city})`);
    filtered = scoredAll;
  }
  if (filtered.length === 0) {
    relaxed.push('some strict filters');
    filtered = scoredAll;
  }

  const top3 = filtered.slice(0, 3).map(({ user: u, matchPotential }) => ({
    ...sanitizePublicUser(u),
    matchPotential
  }));

  const criteriaLabels = [];
  if (parsed.verifiedOnly) criteriaLabels.push('verified');
  if (parsed.gender) criteriaLabels.push(parsed.gender.toLowerCase());
  if (parsed.hobbyFilters.length > 0) criteriaLabels.push(parsed.hobbyFilters.map((h) => h.label).join(', '));
  if (parsed.city) criteriaLabels.push(`in ${parsed.city.charAt(0).toUpperCase() + parsed.city.slice(1)}`);
  if (parsed.minAge || parsed.maxAge) criteriaLabels.push(`ages ${parsed.minAge || 19}-${parsed.maxAge || 65}`);

  const summaryHeader =
    top3.length > 0
      ? `I found ${filtered.length} strong ${criteriaLabels.join(' ')} ${filtered.length === 1 ? 'match' : 'matches'}!${
          relaxed.length ? ` (Relaxed ${relaxed.join(', ')} to show your best active options.)` : ''
        } Here are your top ${top3.length} picks ranked by Compatibility Matrix:`
      : 'No active members matched yet — try asking for a broader Canadian city or hobby!';

  return {
    reply: summaryHeader,
    matches: top3,
    quickPrompts: QUICK_PROMPTS
  };
}
