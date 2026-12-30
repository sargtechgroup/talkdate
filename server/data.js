export const SUBSCRIPTION_PRICE_CAD = 15.0;
export const SUBSCRIPTION_PRICE_TOKENS = 150;

export const EXTRA_PHOTO_SLOT_PRICES = [
  { slot: 7, tokens: 50, label: 'Photo Slot #7' },
  { slot: 8, tokens: 100, label: 'Photo Slot #8' },
  { slot: 9, tokens: 150, label: 'Photo Slot #9' },
  { slot: 10, tokens: 200, label: 'Photo Slot #10' }
];

export const VIRTUAL_GIFTS = [
  { id: 'gift-rose', symbol: '🌹', name: 'Velvet Rose', tokens: 10 },
  { id: 'gift-coffee', symbol: '☕', name: 'Virtual Coffee', tokens: 15 },
  { id: 'gift-champagne', symbol: '🥂', name: 'Champagne Toast', tokens: 30 },
  { id: 'gift-superspark', symbol: '💎⚡', name: 'Super-Spark VIP', tokens: 50 }
];

export const CITY_DATE_SPOTS = {
  Toronto: ['Distillery District Walk & Espresso', 'AGO Art Gallery + Queen West Patio', 'Harbourfront Sunset Stroll'],
  Vancouver: ['Seawall Coffee Walk in Kitsilano', 'Granville Island Market Tasting', 'Deep Cove Sunset Paddle'],
  Montreal: ['Mile End Bagels & Jazz Bar', 'Old Port Wine & Bistro Night', 'Mount Royal Lookout Walk'],
  Calgary: ['Kensington Coffee Roasters & Bow River Walk', 'Stephen Ave Craft Cocktails', 'Canmore Day Trip Coffee'],
  Ottawa: ['ByWard Market Bakery & Canal Walk', 'National Gallery + Wine Bar', 'Gatineau Park Trail & Tea'],
  Default: ['Local Independent Coffee Shop', 'Art Gallery & Dinner Date', 'Scenic Park Walk & Gelato']
};

export const FEATURE_FLAG_CATALOG = [
  { key: 'blindVideoReveal', name: '1. Blind Audio-First Speed Dates', category: 'Video', description: 'Start video dates blurred with clear voice until both tap Reveal.' },
  { key: 'groupIcebreakerLounges', name: '2. Group Video Icebreaker Lounges', category: 'Video', description: '4–6 person themed lounge mode with private 1-on-1 request.' },
  { key: 'inCallMiniGames', name: '3. In-Call Mini-Games', category: 'Video', description: 'Play Would You Rather, 2 Truths & a Lie, and Rapid-Fire during video dates.' },
  { key: 'aiChemistryRecap', name: '4. AI Chemistry Recap Card', category: 'Video', description: 'Post-date highlight card with shared hobbies & first-date suggestion.' },
  { key: 'scheduledVideoCalendar', name: '5. Scheduled 1-on-1 Video Calendar', category: 'Video', description: 'Book a confirmed video date time in Chat with .ics calendar export.' },
  { key: 'safeDateCheckIn', name: '6. Safe-Date Emergency Check-In', category: 'Safety', description: 'Log offline date venue & friend contact with 1-tap I’m Safe alert.' },
  { key: 'antiGhostingClose', name: '7. Anti-Ghosting Graceful Close', category: 'Safety', description: '1-tap polite close message in Chat so matches never get ghosted.' },
  { key: 'activeResponseBadges', name: '8. Active & Fast-Responder Badges', category: 'Safety', description: 'Highlight active, responsive members on Discover cards.' },
  { key: 'goldIdVerification', name: '9. Gold ID + Selfie Verification', category: 'Safety', description: 'Admin-approved Gold Verified badge for maximum trust.' },
  { key: 'readBeforeLike', name: '10. Read-Before-You-Like (5s Gate)', category: 'Safety', description: 'Prevents mindless swiping by requiring 5s view or story read before liking.' },
  { key: 'aiWhyYouClick', name: '11. AI "Why You’d Click" Summary', category: 'Matching', description: 'Personalized 2-sentence insight on every Discover card.' },
  { key: 'videoProfilePrompts', name: '12. 30-Second Video Profile Prompts', category: 'Matching', description: 'Record a short candid video intro playable on Discover.' },
  { key: 'matrixImportanceWeights', name: '13. Matrix Must-Have Weights', category: 'Matching', description: 'Weight how important Hobbies, Matrix, Lifestyle & Location are.' },
  { key: 'wingmanEndorsements', name: '14. Wingman Friend Endorsements', category: 'Matching', description: 'Verified 1-sentence friend testimonial quote on profiles.' },
  { key: 'cityDatePlanner', name: '15. Curated City First-Date Planner', category: 'Matching', description: '1-tap local date spot proposals inside Chat.' },
  { key: 'virtualTokenGifts', name: '16. Virtual Token Gifts', category: 'Growth', description: 'Send Rose (10🪙), Coffee (15🪙), Champagne (30🪙), Super-Spark (50🪙) in Chat.' },
  { key: 'vipPrivateHostRooms', name: '17. VIP Private Host Rooms', category: 'Growth', description: 'Host invite-only themed Video Dating rooms with an access code.' },
  { key: 'aiBioCoach', name: '18. AI 500-Word Bio Coach', category: 'Growth', description: 'Guided 3-prompt builder on signup to craft a 500+ word story.' },
  { key: 'weeklySoulmatePicks', name: '19. Weekly Top 3 Soulmate Picks', category: 'Growth', description: 'Curated Top 3 highest-scoring Matrix matches banner in Discover.' },
  { key: 'couplesSuccessWall', name: '20. Couples Success Wall & Pause Mode', category: 'Growth', description: 'Pause profile when you meet someone & share on the Success Wall.' },
  // ── Roadmap Phases 1–4 (Features 21–42) ──
  { key: 'ticketedVipMixers', name: '21. Ticketed VIP Video Mixers', category: 'Revenue', description: 'Charge 25–50 Tokens for curated VIP themed mixers with capacity limits.' },
  { key: 'superIntroMessages', name: '22. Super-Intro Priority Messages', category: 'Revenue', description: 'Spend 20 Tokens to send a highlighted intro note with a Like.' },
  { key: 'giftCards', name: '23. Giftable Memberships & Token Cards', category: 'Revenue', description: 'Buy & redeem TALKDATE-XXXX gift codes for memberships or tokens.' },
  { key: 'promoCodes', name: '24. Creator / Influencer Promo Codes', category: 'Revenue', description: 'Admin-managed promo codes (e.g. TALKDATE50) with bonus tokens & tracking.' },
  { key: 'adminBroadcastBanner', name: '25. Admin Live Broadcast Banner', category: 'Admin', description: 'Push live announcements to all online users straight from Admin Panel.' },
  { key: 'autoRotationQueue', name: '26. Speed-Date Auto-Rotation Queue', category: 'Video', description: 'Automatically rotate to the next 5-minute video match when the timer ends.' },
  { key: 'freeTonightToggle', name: '27. "Free Tonight?" Instant Video Toggle', category: 'Video', description: 'Live availability toggle & filter for immediate 10-min video dates.' },
  { key: 'aiChatWingman', name: '28. AI Conversation Wingman in Chat', category: 'Matching', description: 'Generate 3 personalized icebreakers from both 500-word bios.' },
  { key: 'watchListenTogether', name: '29. Watch / Listen Together Prompts', category: 'Video', description: 'Synced trivia, music & photo prompts on both screens during video dates.' },
  { key: 'chatVoiceVideoClips', name: '30. Voice & Short Video Clips in Chat', category: 'Chat', description: 'Send 15s voice notes or short video replies inside 1-on-1 Chat.' },
  { key: 'greenFlagTrustScore', name: '31. AI Green Flag Video Trust Score', category: 'Safety', description: 'Awards "🌟 Top-Rated Video Dater" badge from post-date feedback.' },
  { key: 'secondDateFollowUp', name: '32. 24h "Second-Date Spark" Follow-Up', category: 'Matching', description: 'Private mutual Yes/No check-in after dates with automatic Graceful Close.' },
  { key: 'locationRadiusPassport', name: '33. Distance Radius & Travel Passport', category: 'Matching', description: 'Filter by 25/50/100 km radius or switch city in Travel Mode.' },
  { key: 'antiCatfishPhotoHash', name: '34. Anti-Catfish Duplicate Photo Check', category: 'Safety', description: 'Hashes uploaded photos to flag duplicate/stolen photos to Admin.' },
  { key: 'twoFactorSessions', name: '35. 2FA & Active Session Manager', category: 'Safety', description: 'Enable 2FA and revoke active devices from Profile settings.' },
  { key: 'valuesLifeGoalsCards', name: '36. Values & Life Goals Deep-Dive Cards', category: 'Matching', description: 'Spirituality, pets, finances, relocation & love language cards feeding Match %.' },
  { key: 'videoLiveCaptions', name: '37. Live Closed Captions on Video Dates', category: 'Video', description: 'Real-time speech-to-text subtitles during live video dates.' },
  { key: 'bilingualEnFr', name: '38. Full Bilingual EN / FR Mode', category: 'Growth', description: 'Instant English / French UI switcher for Quebec & bilingual Canada.' },
  { key: 'reengagementDripEmails', name: '39. CASL Re-Engagement Drip Emails', category: 'Growth', description: 'Opt-in city event & unread Likes reminders triggered via Resend.' },
  { key: 'doubleDateMixer', name: '40. Double-Date Video Mixer (2+2)', category: 'Video', description: 'Bring a wingman friend into a 4-way Double-Date Video Mixer.' },
  { key: 'cityAmbassadorHosts', name: '41. City Ambassador Host Rev-Share', category: 'Growth', description: 'Verified city hosts earn 15% Token revenue share on hosted mixers.' },
  { key: 'shareableVibeCard', name: '42. Shareable "My TalkDate Vibe Card"', category: 'Growth', description: '1-tap privacy-safe graphic with @ScreenName, hobbies & +50 Token referral.' },
  // ── High-Revenue Monetization Pack (Features 43–48) ──
  { key: 'whoViewedMe', name: '43. "See Who Viewed My Profile" Unlock', category: 'Revenue', description: '30 Tokens/week unlock showing every @ScreenName who read their 500-word story.' },
  { key: 'animatedProfileFrames', name: '44. Animated Profile Frames & Gold Auras', category: 'Revenue', description: '50–150 Token animated cosmetic frames on Discover cards & video lobbies.' },
  { key: 'videoRoomBackgrounds', name: '45. Custom Video Room Backgrounds & Filters', category: 'Revenue', description: '40 Token packs (Fireplace, Paris Rooftop, Neon Lounge, Sunset Beach).' },
  { key: 'sponsoredDateSpots', name: '46. Local Restaurant/Café Date-Spot Sponsors', category: 'Revenue', description: '$199–$499 CAD/mo partner venues with 10% couple coupons in Date Planner.' },
  { key: 'sponsoredVideoMixers', name: '47. Sponsored Themed Video Mixers', category: 'Revenue', description: 'Brand partnership banners & flat-fee sponsorships on themed Video Events.' },
  { key: 'inPersonMixers', name: '48. Ticketed Live In-Person Singles Mixers', category: 'Revenue', description: 'Built-in $25–$45 CAD event tickets with verified check-in passes.' },
  // ── Category-Defining Differentiators + Zero-API-Key MatchBot (Features 49–56) ──
  { key: 'zeroGhostGuarantee', name: '49. Zero-Ghost Guarantee (14-Day Active)', category: 'Safety', description: 'Auto-hide profiles inactive for 14+ days & show Active This Week badge.' },
  { key: 'noPenPalsTimer', name: '50. 72-Hour "No Pen-Pals" Momentum Timer', category: 'Chat', description: 'Friendly 72h match countdown to send 3 messages or video date (+48h extend).' },
  { key: 'audioVibeCheck', name: '51. 2-Min Audio-Only "Vibe Check" Mixer', category: 'Video', description: 'Zero camera pressure voice-only speed date; cameras unlock on mutual Spark.' },
  { key: 'liveMoodPills', name: '52. 24-Hour Live Mood / Intention Pills', category: 'Matching', description: 'Share your live 24h date vibe (e.g. Coffee walk today, Video chat tonight).' },
  { key: 'interestClubs', name: '53. Private 19+ Interest Clubs', category: 'Growth', description: 'Curated Canadian hobby & career clubs with member counts & club filters.' },
  { key: 'conversationUnlockPhotos', name: '54. Conversation-Unlock Private Photos', category: 'Safety', description: 'Lock extra photos behind 10 messages or 1 Video Date for extra privacy.' },
  { key: 'firstDateChemistryBrief', name: '55. First-Date Chemistry Brief in Chat', category: 'Chat', description: 'Private couple brief: top 3 shared passions, playful debate & 10% partner spot.' },
  { key: 'matchmakerBot', name: '56. Match Concierge Bot (No API Key)', category: 'Matching', description: 'Built-in local natural-language concierge that finds matches & gives profile tips.' },
  { key: 'randomVideoRoulette', name: '57. Random Video (Swipe-Up Roulette)', category: 'Video', description: 'Omegle-style instant 1-on-1 random video filtered by Woman / Man / Trans / Non-binary with scroll-up next match.' }
];

export const MOOD_INTENTIONS = [
  'Coffee walk today',
  '5-min video chat tonight',
  'Looking for a concert buddy',
  'Deep late-night talk',
  'Patio drinks this weekend',
  'Dog park hangout'
];

export const INTEREST_CLUBS = [
  { id: 'club-toronto-run', name: 'Toronto Run Club Singles', city: 'Toronto, ON', tag: 'Fitness & Outdoors', description: '5K waterfront runs followed by post-run coffee & live video mixers.' },
  { id: 'club-van-dogs', name: 'Vancouver Dog Owners', city: 'Vancouver, BC', tag: 'Pets & Trails', description: 'Dog-friendly trails, beach walks, and Dog Lovers speed-dating.' },
  { id: 'club-mtl-food', name: 'Montreal Foodies & Wine', city: 'Montreal, QC', tag: 'Food & Culture', description: 'Hidden bistros, bilingual foodie talks, and candlelight mixers.' },
  { id: 'club-30-pros', name: '30+ Healthcare & Tech Pros', city: 'All Canada', tag: '30+ Career', description: 'Driven Canadian professionals ready for genuine long-term love.' },
  { id: 'club-board-games', name: 'Board Gamers & Sci-Fi', city: 'All Canada', tag: 'Games & Trivia', description: 'Strategy nights, trivia prompts, and nerdy deep-dive video dates.' }
];

export const PROFILE_FRAMES = [
  { id: 'gold-aura', name: 'Gold Aura Border', tokens: 50, cssClass: 'frame-gold-aura', badge: '✨ Gold Aura', description: 'Warm gilded shimmer border that stands out in Discover.' },
  { id: 'rose-velvet', name: 'Rose Velvet Shimmer', tokens: 75, cssClass: 'frame-rose-velvet', badge: '🌹 Velvet Rose', description: 'Romantic animated rose-pink glow around your profile card.' },
  { id: 'neon-pulse', name: 'Electric Neon Pulse', tokens: 100, cssClass: 'frame-neon-pulse', badge: '⚡ Neon Pulse', description: 'Vibrant violet-magenta pulse that catches every eye.' },
  { id: 'royal-diamond', name: 'Royal Diamond Crown', tokens: 150, cssClass: 'frame-royal-diamond', badge: '💎 Royal VIP', description: 'Ultra-luxury animated diamond rainbow aura for VIP members.' }
];

export const VIDEO_BACKGROUND_PACKS = [
  { id: 'cozy-fireplace', name: 'Cozy Fireplace & Warm Glow', tokens: 40, icon: '🔥', bg: 'linear-gradient(135deg, #451a03, #7c2d12, #1c1917)', videoFilter: 'brightness(1.06) saturate(1.12) sepia(0.08)' },
  { id: 'paris-rooftop', name: 'Paris Rooftop Twilight', tokens: 40, icon: '🗼', bg: 'linear-gradient(135deg, #1e1b4b, #4c1d95, #831843)', videoFilter: 'brightness(1.05) contrast(1.04) saturate(1.08)' },
  { id: 'neon-lounge', name: 'Neon Cocktail Lounge', tokens: 40, icon: '🍸', bg: 'linear-gradient(135deg, #0f172a, #3b0764, #be123c)', videoFilter: 'contrast(1.08) saturate(1.18)' },
  { id: 'sunset-beach', name: 'Golden Sunset Beach', tokens: 40, icon: '🌅', bg: 'linear-gradient(135deg, #7c2d12, #ea580c, #be185d)', videoFilter: 'brightness(1.08) sepia(0.12) saturate(1.15)' }
];

export const INITIAL_SPONSORED_SPOTS = [
  {
    id: 'spon-to-1',
    city: 'Toronto, ON',
    venueName: 'Velvet Espresso & Wine Bar',
    offer: '10% Off First Date Bill + Free Dessert with code TALKDATE10',
    monthlyFeeCad: 299,
    active: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'spon-van-1',
    city: 'Vancouver, BC',
    venueName: 'Harbourlight Rooftop Tapas',
    offer: '10% Off Couple Flights with code TALKDATE10',
    monthlyFeeCad: 349,
    active: true,
    createdAt: new Date().toISOString()
  },
  {
    id: 'spon-mtl-1',
    city: 'Montreal, QC',
    venueName: 'Bistro Saint-Laurent Candlelight',
    offer: 'Complimentary Sparkling Toast + 10% Off (TALKDATE10)',
    monthlyFeeCad: 249,
    active: true,
    createdAt: new Date().toISOString()
  }
];

export const INITIAL_IN_PERSON_MIXERS = [
  {
    id: 'mix-to-1',
    title: 'Toronto 19+ Verified Singles Rooftop Mixer',
    city: 'Toronto, ON',
    venue: 'Distillery District Loft Lounge',
    dateLabel: 'Next Friday • 7:30 PM – 11:00 PM EST',
    priceCad: 35,
    priceTokens: 350,
    capacity: 60,
    ticketsSold: 18,
    host: '@TalkDateToronto',
    sponsorName: 'Maple Craft Spirits',
    ageRange: '21 – 45',
    attendees: []
  },
  {
    id: 'mix-van-1',
    title: 'Vancouver Waterfront Wine & Speed-Date Social',
    city: 'Vancouver, BC',
    venue: 'Coal Harbour Terrace',
    dateLabel: 'Next Saturday • 7:00 PM – 10:30 PM PST',
    priceCad: 39,
    priceTokens: 390,
    capacity: 50,
    ticketsSold: 14,
    host: '@TalkDateVancouver',
    sponsorName: 'Okanagan Estate Wines',
    ageRange: '24 – 48',
    attendees: []
  }
];

export const SYNC_VIDEO_PROMPTS = [
  { id: 'sp-1', type: 'Trivia', title: '🇨🇦 Canadian Road Trip', prompt: 'If we had a 4-day weekend and a free flight anywhere in Canada, where are we landing first?' },
  { id: 'sp-2', type: 'Music Vibe', title: '🎵 Soundtrack Moment', prompt: 'What song instantly puts you in a great mood when you are cooking dinner?' },
  { id: 'sp-3', type: 'Photo Prompt', title: '📸 Ideal Sunday', prompt: 'Describe your dream Sunday morning in 3 words — then compare!' },
  { id: 'sp-4', type: 'Rapid Fire', title: '⚡ Hot Take', prompt: 'Pineapple on pizza: yes or absolute dealbreaker?' }
];

export const CANADIAN_CITY_COORDS = {
  toronto: { lat: 43.6532, lon: -79.3832 },
  montreal: { lat: 45.5017, lon: -73.5673 },
  vancouver: { lat: 49.2827, lon: -123.1207 },
  calgary: { lat: 51.0447, lon: -114.0719 },
  ottawa: { lat: 45.4215, lon: -75.6972 },
  edmonton: { lat: 53.5461, lon: -113.4938 },
  winnipeg: { lat: 49.8951, lon: -97.1384 },
  quebec: { lat: 46.8139, lon: -71.208 },
  halifax: { lat: 44.6488, lon: -63.5752 },
  victoria: { lat: 48.4284, lon: -123.3656 },
  hamilton: { lat: 43.2557, lon: -79.8711 },
  mississauga: { lat: 43.589, lon: -79.6441 }
};

export const CLEAN_LAUNCH_FLAGS = [
  'aiWhyYouClick',
  'aiBioCoach',
  'activeResponseBadges',
  'virtualTokenGifts',
  'whoViewedMe',
  'inPersonMixers',
  'adminBroadcastBanner',
  'bilingualEnFr'
];

export const DAILY_POLLS = [
  { id: 'poll-winter', question: 'Best Canadian winter first date?', optionA: 'Cozy ramen & warm drinks', optionB: 'Outdoor skating & hot chocolate' },
  { id: 'poll-weekend', question: 'Ideal Saturday morning together?', optionA: 'Farmers market & fresh coffee', optionB: 'Early mountain trail hike' },
  { id: 'poll-comm', question: 'How fast do you like to meet face-to-face?', optionA: '5-min video date right away', optionB: 'Chat for a couple days first' },
  { id: 'poll-food', question: 'Cooking night at home or trying a new local spot?', optionA: 'Cook a homemade meal together', optionB: 'Discover a hidden local bistro' },
  { id: 'poll-travel', question: 'Dream Canadian getaway?', optionA: 'Banff & Rocky Mountains', optionB: 'Old Quebec City & Montreal' },
  { id: 'poll-pets', question: 'Saturday afternoon vibe?', optionA: 'Dog park & patio hang', optionB: 'Art gallery & live jazz' },
  { id: 'poll-romance', question: 'What melts you faster?', optionA: 'Thoughtful handwritten note', optionB: 'Spontaneous surprise date night' }
];

export const CANADIAN_TAX_RATES = {
  ON: { label: 'HST (13%)', rate: 0.13 },
  BC: { label: 'GST (5%)', rate: 0.05 },
  AB: { label: 'GST (5%)', rate: 0.05 },
  QC: { label: 'GST+QST (14.975%)', rate: 0.14975 },
  NS: { label: 'HST (14%)', rate: 0.14 },
  NB: { label: 'HST (15%)', rate: 0.15 },
  NL: { label: 'HST (15%)', rate: 0.15 },
  PE: { label: 'HST (15%)', rate: 0.15 },
  MB: { label: 'GST (5%)', rate: 0.05 },
  SK: { label: 'GST (5%)', rate: 0.05 }
};

export function calculateCanadianTax(totalCad, location = '') {
  const total = Number(Number(totalCad || 0).toFixed(2));
  const parts = String(location || '').split(',');
  const province = parts.length > 1 ? parts[1].trim().toUpperCase().slice(0, 2) : 'ON';
  const info = CANADIAN_TAX_RATES[province] || { label: 'GST (5%)', rate: 0.05 };
  const subtotalCad = Number((total / (1 + info.rate)).toFixed(2));
  const taxCad = Number((total - subtotalCad).toFixed(2));
  return { province, taxLabel: info.label, taxRate: info.rate, subtotalCad, taxCad, totalCad: total };
}

export const SEO_CITIES = [
  { slug: 'toronto', name: 'Toronto', province: 'ON', region: 'GTA' },
  { slug: 'vancouver', name: 'Vancouver', province: 'BC', region: 'Lower Mainland' },
  { slug: 'montreal', name: 'Montreal', province: 'QC', region: 'Greater Montreal' },
  { slug: 'calgary', name: 'Calgary', province: 'AB', region: 'Southern Alberta' },
  { slug: 'ottawa', name: 'Ottawa', province: 'ON', region: 'National Capital Region' },
  { slug: 'edmonton', name: 'Edmonton', province: 'AB', region: 'Central Alberta' },
  { slug: 'winnipeg', name: 'Winnipeg', province: 'MB', region: 'Manitoba' },
  { slug: 'halifax', name: 'Halifax', province: 'NS', region: 'Atlantic Canada' },
  { slug: 'quebec-city', name: 'Quebec City', province: 'QC', region: 'Capitale-Nationale' },
  { slug: 'victoria', name: 'Victoria', province: 'BC', region: 'Vancouver Island' },
  { slug: 'hamilton', name: 'Hamilton', province: 'ON', region: 'Golden Horseshoe' },
  { slug: 'mississauga', name: 'Mississauga', province: 'ON', region: 'Peel Region' },
  { slug: 'brampton', name: 'Brampton', province: 'ON', region: 'Peel Region' },
  { slug: 'surrey', name: 'Surrey', province: 'BC', region: 'Metro Vancouver' },
  { slug: 'kitchener', name: 'Kitchener', province: 'ON', region: 'Waterloo Region' },
  { slug: 'london', name: 'London', province: 'ON', region: 'Southwestern Ontario' },
  { slug: 'saskatoon', name: 'Saskatoon', province: 'SK', region: 'Saskatchewan' },
  { slug: 'regina', name: 'Regina', province: 'SK', region: 'Saskatchewan' },
  { slug: 'st-johns', name: "St. John's", province: 'NL', region: 'Newfoundland' },
  { slug: 'kelowna', name: 'Kelowna', province: 'BC', region: 'Okanagan Valley' }
];

export const SEO_TOPICS = [
  {
    slug: 'video-speed-dating-canada',
    title: 'Live Video Speed-Dating in Canada (19+)',
    shortTitle: 'Video Speed-Dating Canada',
    description: 'Skip endless texting. Join live 5-minute face-to-face video speed-dating events across Canada with balanced ratios, @ScreenName privacy, and zero fake profiles.',
    headline: 'Meet Real Canadian Singles Face-to-Face in 5 Minutes',
    faqs: [
      { q: 'How does TalkDate video speed-dating work?', a: 'RSVP to a scheduled themed event (like Thursday 8 PM Dog Lovers or 30+ Serious), join the lobby, and get paired for live 5-minute HD video rounds. If both tap Spark or say Yes after the round, you unlock private messaging.' },
      { q: 'Is the first video speed-date free?', a: 'Yes. Every verified 19+ member gets 1 Free Preview Video Speed-Date before subscribing.' }
    ]
  },
  {
    slug: 'serious-relationships-30-plus',
    title: 'Serious 30+ Relationship Dating App in Canada',
    shortTitle: 'Serious 30+ Dating',
    description: 'Built for emotionally mature 30+ Canadian singles tired of casual swipe apps. Mandatory 500-word stories, Compatibility Matrix weights, and optional Executive Concierge intros.',
    headline: 'Intentional 30+ Dating Without the Games',
    faqs: [
      { q: 'Why does TalkDate require 500-word bios?', a: '500-word stories filter out low-effort swipers and bots so you spend your time only with singles looking for a genuine, lasting relationship.' },
      { q: 'What is Executive Concierge?', a: 'Our $149 CAD/mo Concierge tier adds dedicated curated 1-on-1 video introductions plus Platinum perks like Incognito Mode and Who Viewed Me.' }
    ]
  },
  {
    slug: 'dog-lovers-dating-canada',
    title: 'Dog Lovers Dating & Video Mixers in Canada',
    shortTitle: 'Dog Lovers Dating',
    description: 'Meet fellow Canadian dog owners and animal lovers through hobby-matched Compatibility Matrix profiles and live Dog Lovers Video Speed-Dating nights.',
    headline: 'Date Someone Who Loves Dogs as Much as You Do',
    faqs: [
      { q: 'Can I filter matches by pets?', a: 'Yes. Filter Discover by pet preferences and join themed Dog Lovers Video Mixers hosted weekly.' }
    ]
  },
  {
    slug: 'safe-verified-dating-app',
    title: 'Safe, Verified 19+ Dating App with Private Screen Names',
    shortTitle: 'Safe & Verified Dating',
    description: 'Your legal full name is never shown to other users. TalkDate uses @ScreenName privacy, selfie verification, duplicate-photo checks, 7-day safety review archives, and 24/7 moderation.',
    headline: 'Privacy-First Dating Built Around Real Trust & Safety',
    faqs: [
      { q: 'Can other members see my real legal name?', a: 'Never. Only your @ScreenName is public. Legal full names are strictly encrypted/private for billing and Site Admin safety compliance.' },
      { q: 'Does TalkDate offer Incognito Mode?', a: 'Yes. Platinum VIP and Concierge members can enable Incognito Mode so only people they explicitly Like can view their profile.' }
    ]
  },
  {
    slug: 'anti-ghosting-dating-canada',
    title: 'Anti-Ghosting Dating Site in Canada — TalkDate',
    shortTitle: 'Anti-Ghosting Dating',
    description: 'End ghosting culture with TalkDate: 1-tap Graceful Close notes, 24-hour Second-Date follow-ups, Read-Before-You-Like gates, and Green Flag video reputation badges.',
    headline: 'A Respectful Dating Community With Zero Ghosting',
    faqs: [
      { q: 'How does TalkDate prevent ghosting?', a: 'Graceful Close lets members end a conversation kindly in one tap, and post-date follow-ups keep everyone respectful and transparent.' }
    ]
  },
  {
    slug: 'bilingual-dating-montreal-quebec',
    title: 'Bilingual English & French Dating App (Montreal & Quebec)',
    shortTitle: 'Bilingual EN/FR Dating',
    description: 'Switch instantly between English and French on TalkDate. Meet verified 19+ singles across Montreal, Quebec City, Ottawa, and bilingual Canada through live video mixers.',
    headline: 'Rencontres Vidéo 19+ Bilingues au Québec et au Canada',
    faqs: [
      { q: 'Does TalkDate support French and English?', a: 'Yes. Toggle EN/FR anytime inside the app to connect effortlessly across Quebec, Ottawa, and all of Canada.' }
    ]
  }
];

export const DEFAULT_FEATURE_FLAGS = Object.fromEntries(
  FEATURE_FLAG_CATALOG.map((f) => [f.key, true])
);

export const MEMBERSHIP_PLANS = [
  {
    id: 'plan-1m',
    months: 1,
    name: '1-Month Pass',
    priceCad: 15.0,
    priceTokens: 150,
    badge: 'Flexible',
    savings: ''
  },
  {
    id: 'plan-3m',
    months: 3,
    name: '3-Month Plan',
    priceCad: 40.0,
    priceTokens: 400,
    badge: 'Save $5 CAD',
    savings: 'Save $5.00 CAD'
  },
  {
    id: 'plan-6m',
    months: 6,
    name: '6-Month Plan',
    priceCad: 75.0,
    priceTokens: 750,
    badge: 'Most Popular • Save $15',
    savings: 'Save $15.00 CAD'
  },
  {
    id: 'plan-12m',
    months: 12,
    name: '12-Month Annual VIP',
    priceCad: 140.0,
    priceTokens: 1400,
    badge: 'Best Value • Save $40',
    savings: 'Save $40.00 CAD'
  },
  {
    id: 'plan-platinum',
    months: 1,
    tier: 'platinum',
    name: 'Platinum VIP',
    priceCad: 39.99,
    priceTokens: 400,
    bonusTokens: 100,
    badge: 'VIP • Incognito + 100 Tokens',
    savings: 'Includes Incognito, Who Viewed Me & Priority Queue'
  },
  {
    id: 'plan-concierge',
    months: 1,
    tier: 'concierge',
    name: 'Executive Concierge',
    priceCad: 149.0,
    priceTokens: 1490,
    bonusTokens: 300,
    badge: '30+ Executive Matchmaking',
    savings: 'Dedicated Curated 1-on-1 Video Intros + All Platinum Perks'
  }
];

export const TOKEN_BUNDLES = [
  {
    id: 'tokens-50',
    name: 'Starter Pouch',
    tokens: 50,
    priceCad: 5.0,
    badge: 'Try Emojis',
    description: 'Great for unlocking a Paid Emoji Pack right away.'
  },
  {
    id: 'tokens-150',
    name: 'Monthly Pass Bundle',
    tokens: 150,
    priceCad: 15.0,
    badge: '1 Month Membership',
    description: 'Exact tokens for 1 full month of DateFinder All-Access.'
  },
  {
    id: 'tokens-350',
    name: 'Romance Plus Bundle',
    tokens: 350,
    priceCad: 30.0,
    badge: 'Save $5 CAD',
    description: 'Covers 2 months of membership plus multiple Paid Emoji Packs.'
  },
  {
    id: 'tokens-750',
    name: 'VIP Vault Bundle',
    tokens: 750,
    priceCad: 60.0,
    badge: 'Best Value • Save $15',
    description: 'Maximum bonus tokens for membership, emojis, and live video FX.'
  }
];

export const CANADIAN_CITIES = [
  'Toronto, ON',
  'Vancouver, BC',
  'Montreal, QC',
  'Calgary, AB',
  'Ottawa, ON',
  'Edmonton, AB',
  'Winnipeg, MB',
  'Halifax, NS',
  'Victoria, BC',
  'Quebec City, QC',
  'Hamilton, ON',
  'Kitchener, ON'
];

export const SEX_OPTIONS = ['Female', 'Male', 'Intersex', 'Prefer not to say'];

export const GENDER_OPTIONS = [
  'Woman',
  'Man',
  'Non-binary',
  'Transgender Woman',
  'Transgender Man',
  'Genderqueer',
  'Two-Spirit',
  'Other'
];

export const HOBBIES = [
  'Hiking & Trails',
  'Cooking & Gastronomy',
  'Live Music & Concerts',
  'Photography',
  'Travel & Road Trips',
  'Coffee Culture',
  'Board Games',
  'Yoga & Mindfulness',
  'Film & Cinema',
  'Reading & Book Clubs',
  'Cycling',
  'Skiing & Snowboarding',
  'Art Galleries & Museums',
  'Craft Beer & Wine',
  'Dancing',
  'Fitness & Weightlifting',
  'Kayaking & Canoeing',
  'Gardening',
  'Video Games',
  'Volunteering',
  'Podcasts & Storytelling',
  'Interior Design',
  'Stargazing & Astronomy',
  'Sailing',
  'Stand-up Comedy',
  'Learning Languages',
  'Baking',
  'Dog Parks & Pets'
];

export const LIFESTYLE_OPTIONS = {
  relationshipGoal: [
    'Long-Term Relationship',
    'Marriage & Family',
    'Meaningful Dating',
    'Casual & Open to More',
    'Companionship & Travel Partner'
  ],
  loveLanguage: [
    'Quality Time',
    'Words of Affirmation',
    'Physical Touch',
    'Acts of Service',
    'Thoughtful Gifts'
  ],
  communicationStyle: [
    'Deep Late-Night Talks',
    'Playful Banter & Humor',
    'Daily Check-ins & Voice Notes',
    'In-Person Over Texting',
    'Thoughtful Long Messages'
  ],
  pets: ['Dog Lover', 'Cat Lover', 'Both Dogs & Cats', 'No Pets', 'Allergic'],
  smoking: ['Non-Smoker', 'Social Smoker', 'Smoker'],
  drinking: ['Never', 'Socially', 'Wine with Dinner', 'Regularly'],
  kids: ['Want Someday', 'Have & Want More', 'Have & Done', 'Open to Either', 'Do Not Want'],
  activityLevel: ['Very Active', 'Moderately Active', 'Relaxed & Cozy']
};

export const MATRIX_DIMENSIONS = [
  {
    key: 'socialEnergy',
    label: 'Social Energy',
    lowLabel: 'Quiet Nights In',
    highLabel: 'Life of the Party'
  },
  {
    key: 'spontaneity',
    label: 'Spontaneity',
    lowLabel: 'Detailed Planner',
    highLabel: 'Last-Minute Flights'
  },
  {
    key: 'ambition',
    label: 'Career & Drive',
    lowLabel: 'Work-Life Chill',
    highLabel: 'Highly Driven'
  },
  {
    key: 'outdoorsiness',
    label: 'Outdoors vs City',
    lowLabel: 'Urban Culture',
    highLabel: 'Mountain & Forest'
  },
  {
    key: 'romance',
    label: 'Romantic Style',
    lowLabel: 'Subtle & Grounded',
    highLabel: 'Grand Gestures'
  }
];

export const FREE_EMOJIS = [
  { id: 'free-smile', symbol: '😊', label: 'Smile', animated: false },
  { id: 'free-wave', symbol: '👋', label: 'Wave', animated: false },
  { id: 'free-heart', symbol: '❤️', label: 'Heart', animated: false },
  { id: 'free-laugh', symbol: '😂', label: 'Laugh', animated: false },
  { id: 'free-sparkle', symbol: '✨', label: 'Sparkle', animated: false },
  { id: 'free-coffee', symbol: '☕', label: 'Coffee', animated: false },
  { id: 'free-fire', symbol: '🔥', label: 'Fire', animated: false },
  { id: 'free-party', symbol: '🎉', label: 'Celebrate', animated: false }
];

export const PAID_EMOJI_PACKS = [
  {
    id: 'velvet-romance',
    name: 'Velvet Romance Pack',
    priceCad: 2.99,
    priceTokens: 30,
    badge: 'Most Popular',
    description: 'Expressive animated romance reactions for chats and live video dates.',
    accent: '#e11d48',
    emojis: [
      { id: 'vr-rose', symbol: '🌹✨', label: 'Velvet Rose', effect: 'pulse' },
      { id: 'vr-heartbeat', symbol: '💓🔥', label: 'Heartbeat Spark', effect: 'beat' },
      { id: 'vr-candle', symbol: '🕯️🍷', label: 'Candlelight Date', effect: 'glow' },
      { id: 'vr-letter', symbol: '💌💋', label: 'Love Letter', effect: 'float' },
      { id: 'vr-twinflame', symbol: '❤️‍🔥✨', label: 'Twin Flame', effect: 'burst' },
      { id: 'vr-moon', symbol: '🌙💑', label: 'Moonlight Walk', effect: 'glow' }
    ]
  },
  {
    id: 'luxury-vip',
    name: 'Gold & Diamonds VIP',
    priceCad: 4.99,
    priceTokens: 50,
    badge: 'VIP Standout',
    description: 'Stand out in any inbox with gilded luxury badges that boost reply rates.',
    accent: '#d97706',
    emojis: [
      { id: 'lv-diamond', symbol: '💎✨', label: 'Pure Diamond', effect: 'shimmer' },
      { id: 'lv-champagne', symbol: '🥂🌟', label: 'Champagne Toast', effect: 'burst' },
      { id: 'lv-crown', symbol: '👑💛', label: 'Royal Match', effect: 'float' },
      { id: 'lv-star', symbol: '🌠💫', label: 'Shooting Star', effect: 'shimmer' },
      { id: 'lv-ticket', symbol: '🎟️✨', label: 'VIP Date Pass', effect: 'pulse' },
      { id: 'lv-bouquet', symbol: '💐💎', label: 'Grand Bouquet', effect: 'glow' }
    ]
  },
  {
    id: 'flirty-chemistry',
    name: 'Flirty Chemistry Pack',
    priceCad: 3.99,
    priceTokens: 40,
    badge: 'Fan Favorite',
    description: 'Playful, magnetic reactions to break the ice and build instant chemistry.',
    accent: '#9333ea',
    emojis: [
      { id: 'fc-wink', symbol: '😉⚡', label: 'Electric Wink', effect: 'pulse' },
      { id: 'fc-butterfly', symbol: '🦋💜', label: 'Butterflies', effect: 'float' },
      { id: 'fc-cupid', symbol: '💘🎯', label: 'Direct Hit', effect: 'burst' },
      { id: 'fc-blush', symbol: '🥰🌸', label: 'Smitten', effect: 'beat' },
      { id: 'fc-midnight', symbol: '🌃🍸', label: 'Midnight Drinks', effect: 'glow' },
      { id: 'fc-magnet', symbol: '🧲❤️', label: 'Magnetic Pull', effect: 'shimmer' }
    ]
  },
  {
    id: 'video-date-fx',
    name: 'Video Date Live FX',
    priceCad: 5.99,
    priceTokens: 60,
    badge: 'Live Video FX',
    description: 'Full-screen floating reactions designed specifically for Video Dating Events.',
    accent: '#0ea5e9',
    emojis: [
      { id: 'vf-explosion', symbol: '💖🎆', label: 'Heart Fireworks', effect: 'burst' },
      { id: 'vf-spotlight', symbol: '🔦🌟', label: 'You Shine', effect: 'shimmer' },
      { id: 'vf-cheers', symbol: '🍷🎉', label: 'Virtual Cheers', effect: 'float' },
      { id: 'vf-encore', symbol: '👏✨', label: 'Encore Date', effect: 'pulse' },
      { id: 'vf-spark', symbol: '⚡💞', label: 'Instant Spark', effect: 'beat' },
      { id: 'vf-confetti', symbol: '🎊💘', label: 'Match Confetti', effect: 'burst' }
    ]
  }
];

const HOUR = 3600 * 1000;
const NOW = Date.now();

export const INITIAL_VIDEO_EVENTS = [
  {
    id: 'evt-dogs-speed',
    title: 'Dog Lovers Speed Dating',
    subtitle: 'Bring your pup on camera for 5-minute face-to-face dates matched by your Compatibility Matrix',
    theme: 'dogs',
    startsAt: new Date(NOW - 30 * 60 * 1000).toISOString(),
    endsAt: new Date(NOW + 4 * HOUR).toISOString(),
    host: 'TalkDate Concierge',
    locationScope: 'All Canada',
    ageRange: '19 – 48',
    roundSeconds: 300,
    attendeeSeed: 46,
    aiMonitored: true,
    tags: ['🐾 Dog Lovers', '5-Min Rounds', 'AI Monitored'],
    accent: '#d97706'
  },
  {
    id: 'evt-foodies-travel',
    title: 'Foodies & Travelers Live Mixer',
    subtitle: 'Swap favorite restaurants, bucket-list trips, and wine pairings face-to-face on video',
    theme: 'food',
    startsAt: new Date(NOW - 15 * 60 * 1000).toISOString(),
    endsAt: new Date(NOW + 4 * HOUR).toISOString(),
    host: '@MayaArchTO (Host)',
    locationScope: 'Toronto, Vancouver & Montreal',
    ageRange: '22 – 45',
    roundSeconds: 360,
    attendeeSeed: 38,
    aiMonitored: true,
    tags: ['🍷 Foodies', '✈️ Travel', 'AI Monitored'],
    accent: '#e11d48'
  },
  {
    id: 'evt-serious-30plus',
    title: '30+ Serious Relationships Only',
    subtitle: 'Intentional, marriage- and long-term-minded singles ready for real depth & 500-word stories',
    theme: 'serious',
    startsAt: new Date(NOW - 20 * 60 * 1000).toISOString(),
    endsAt: new Date(NOW + 5 * HOUR).toISOString(),
    host: 'TalkDate Concierge',
    locationScope: 'All Canada',
    ageRange: '30 – 55',
    roundSeconds: 360,
    attendeeSeed: 34,
    aiMonitored: true,
    tags: ['💍 30+ Serious', 'Verified Real', 'AI Monitored'],
    accent: '#be123c'
  },
  {
    id: 'evt-gaming-scifi',
    title: 'Gaming & Sci-Fi Video Mixer',
    subtitle: 'Meet fellow gamers, sci-fi fans, and cozy nerds for fun 5-minute video speed dates',
    theme: 'scifi',
    startsAt: new Date(NOW - 10 * 60 * 1000).toISOString(),
    endsAt: new Date(NOW + 5 * HOUR).toISOString(),
    host: '@JordanFilmTO (Host)',
    locationScope: 'All Canada',
    ageRange: '19 – 42',
    roundSeconds: 300,
    attendeeSeed: 29,
    aiMonitored: true,
    tags: ['🚀 Sci-Fi & Gaming', '5-Min Rounds', 'AI Monitored'],
    accent: '#7c3aed'
  },
  {
    id: 'evt-travel-west',
    title: 'West Coast Outdoors & Road Trips Lounge',
    subtitle: 'Hikers, campers, and coastal explorers across BC, Alberta, and beyond',
    theme: 'travel',
    startsAt: new Date(NOW + 1 * HOUR).toISOString(),
    endsAt: new Date(NOW + 6 * HOUR).toISOString(),
    host: 'TalkDate West',
    locationScope: 'BC & Alberta',
    ageRange: '22 – 45',
    roundSeconds: 300,
    attendeeSeed: 22,
    aiMonitored: true,
    tags: ['🏔️ Outdoors', '✈️ Road Trips', 'Scheduled'],
    accent: '#0284c7'
  }
];

function makeLongBio(intro, middle, closing) {
  const reflection =
    'A few more things you should know if we end up matching: I truly believe that small everyday gestures build the strongest foundations in love. Making coffee for each other on busy weekday mornings, checking in after a big presentation, planning thoughtful weekend getaways, and staying curious about how the other person is growing over the years mean far more to me than anything superficial. I love learning about someone else’s favorite books, family traditions, musical taste, and travel bucket list, and I bring genuine warmth, honesty, and reliability to every connection I invest in. Whether we start by comparing our hobbies in the Compatibility Matrix, swapping a few fun reactions in chat, or jumping straight into a five-minute face-to-face round at a live Video Dating Event, I am excited to meet someone who is ready for real conversation, real laughter, and a partnership that feels like home. Outside of dating, I care deeply about staying grounded, nurturing close friendships, exploring new neighborhoods, and keeping a sense of wonder about the future. If any part of my story resonates with yours, I would genuinely love to hear what lights you up right now, what kind of life you are hoping to build over the next few years, and what your favorite way to spend a free Sunday looks like. Do not hesitate to reach out and say hello—I promise to bring my full attention, kindness, and curiosity from the very first message.';
  return `${intro}\n\n${middle}\n\n${closing}\n\n${reflection}`;
}

export const SEED_USERS = [
  {
    id: 'user-maya',
    screenName: 'MayaArchTO',
    fullName: 'Maya Chen',
    email: 'maya@datefinder.ca',
    tokenBalance: 220,
    age: 29,
    location: 'Toronto, ON',
    sex: 'Female',
    gender: 'Woman',
    interestedInGenders: ['Man', 'Non-binary', 'Woman'],
    agePrefMin: 25,
    agePrefMax: 38,
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80'
    ],
    bio: makeLongBio(
      'I am an architectural designer living in downtown Toronto who believes that the best conversations happen either over a slow Saturday morning pour-over coffee or halfway up a misty autumn trail in Algonquin Park. Over the past five years I have built a life that balances creative studio work with genuine human connection, and I joined DateFinder because I genuinely love reading thoughtful stories rather than swiping past three-word bios. Growing up between Vancouver and Toronto taught me to appreciate both the quiet rhythm of ocean rain and the electric curiosity of a bustling city neighborhood. When I am not sketching residential timber concepts or visiting a construction site in steel-toed boots, you can usually find me testing a new sourdough focaccia recipe, browsing independent bookstores along Queen Street West, or planning my next long weekend road trip up to Prince Edward County with a camera slung over my shoulder.',
      'What matters most to me in a partner is emotional warmth, intellectual curiosity, and a shared willingness to build something real rather than rushing through surface-level small talk. I love someone who has passions of their own—whether that is restoring vintage bicycles, perfecting a Thai curry, playing jazz piano, or training for a half marathon—and who lights up when they talk about the things they care about. In relationships, I show love through quality time, thoughtful little surprises, and being the person who remembers how you take your coffee after a brutal work week. I value honest communication, gentle humor, and the ability to laugh together when travel plans go sideways, like the time my ferry to Newfoundland was delayed by six hours and we ended up having the best improvised picnic in a coastal diner. Friends describe me as grounded, observant, fiercely loyal, and quietly adventurous.',
      'My ideal first date is never a stiff interview across a loud table; I would much rather meet for a live Video Dating Event first to feel the natural energy, then follow up with an evening walk through the Distillery District, a gallery opening, or cooking dinner together while debating our favorite films. Looking ahead over the next few years, I want to keep traveling internationally—Japan, Portugal, and Patagonia are at the top of my list—while also creating a warm, sunlit home filled with plants, vinyl records, good wine, and eventually a slightly goofy golden retriever. I am here looking for a long-term relationship with someone kind, self-aware, and ready to invest real time in getting to know each other. If you appreciate long Sunday breakfasts, spontaneous road trips, meaningful late-night conversations, and building a true partnership where both people feel supported and inspired, send me a message or say hello in tonight’s Toronto video mixer—I promise I actually read every word.'
    ),
    hobbies: [
      'Hiking & Trails',
      'Cooking & Gastronomy',
      'Photography',
      'Coffee Culture',
      'Art Galleries & Museums',
      'Travel & Road Trips',
      'Film & Cinema',
      'Interior Design'
    ],
    lifestyle: {
      relationshipGoal: 'Long-Term Relationship',
      loveLanguage: 'Quality Time',
      communicationStyle: 'Deep Late-Night Talks',
      pets: 'Dog Lover',
      smoking: 'Non-Smoker',
      drinking: 'Wine with Dinner',
      kids: 'Want Someday',
      activityLevel: 'Moderately Active'
    },
    matrix: {
      socialEnergy: 6,
      spontaneity: 7,
      ambition: 8,
      outdoorsiness: 7,
      romance: 8
    },
    subscription: { active: true, plan: 'Monthly CAD', priceCad: 15.0 },
    ownedEmojiPacks: ['velvet-romance', 'video-date-fx']
  },
  {
    id: 'user-liam',
    screenName: 'LiamJazzMTL',
    fullName: 'Liam Tremblay',
    email: 'liam@datefinder.ca',
    tokenBalance: 180,
    age: 32,
    location: 'Montreal, QC',
    sex: 'Male',
    gender: 'Man',
    interestedInGenders: ['Woman', 'Non-binary'],
    agePrefMin: 25,
    agePrefMax: 37,
    photos: [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80'
    ],
    bio: makeLongBio(
      'Bonjour and hello from Mile End in Montreal! I am a bilingual software architect and weekend jazz guitarist who strongly believes that modern dating deserves more depth, sincerity, and real face-to-face chemistry. Growing up in Quebec City before moving to Montreal for university gave me a deep love for four-season living—whether that means backcountry skiing in Charlevoix in January, cycling along the Lachine Canal in July, or ducking into a tiny candlelit bistro when the first October frost hits. By day I lead a small engineering team building climate-tech software that helps municipalities reduce grid waste; by evening I am usually experimenting with homemade pasta, rehearsing with my acoustic trio, or hosting lively dinner parties where everyone ends up staying two hours past midnight.',
      'I appreciate the 500-word requirement here because you can tell so much about someone from how they think and express themselves. For me, a great partnership feels like having a best friend you are deeply attracted to—someone who challenges your perspective kindly, shares your curiosity about the world, and knows how to turn an ordinary Tuesday grocery run into something genuinely fun. I am emotionally open, communicative, and big on consistency: if I say I am going to plan Friday night, I will actually pick the neighborhood, reserve the corner table, and find a great live music spot afterward. I love playful banter and dry humor, and I am equally comfortable spending a weekend off-grid in a cedar cabin or dressing up for a symphony performance and late-night espresso.',
      'Travel is a huge thread in my life; over the last few years I have hiked the Dolomites, taken a train across Scotland, and spent a month working remotely from Lisbon. Next up, I would love to explore Banff in the autumn or take a culinary road trip through Nova Scotia with the right partner. I am looking for a meaningful, long-term relationship with someone who values kindness, independence, laughter, and shared growth. I love dogs (I grew up with two Bernese Mountain Dogs and definitely want a pup again soon), I take good care of my health through cycling and climbing, and I am always eager to learn about someone else’s craft or passions. If you enjoy live music, honest conversation, good food, and meeting face-to-face on video before our first coffee or glass of wine, let’s connect and see what our compatibility matrix sparks.'
    ),
    hobbies: [
      'Live Music & Concerts',
      'Cooking & Gastronomy',
      'Skiing & Snowboarding',
      'Cycling',
      'Travel & Road Trips',
      'Coffee Culture',
      'Craft Beer & Wine',
      'Learning Languages'
    ],
    lifestyle: {
      relationshipGoal: 'Long-Term Relationship',
      loveLanguage: 'Quality Time',
      communicationStyle: 'Playful Banter & Humor',
      pets: 'Dog Lover',
      smoking: 'Non-Smoker',
      drinking: 'Wine with Dinner',
      kids: 'Want Someday',
      activityLevel: 'Very Active'
    },
    matrix: {
      socialEnergy: 7,
      spontaneity: 7,
      ambition: 8,
      outdoorsiness: 8,
      romance: 8
    },
    subscription: { active: true, plan: 'Monthly CAD', priceCad: 15.0 },
    ownedEmojiPacks: ['luxury-vip', 'flirty-chemistry']
  },
  {
    id: 'user-priya',
    screenName: 'PriyaWestCoast',
    fullName: 'Priya Nair',
    email: 'priya@datefinder.ca',
    tokenBalance: 120,
    age: 27,
    location: 'Vancouver, BC',
    sex: 'Female',
    gender: 'Woman',
    interestedInGenders: ['Man'],
    agePrefMin: 26,
    agePrefMax: 36,
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80'
    ],
    bio: makeLongBio(
      'Living in Vancouver means I always keep a rain jacket in my backpack, a pair of hiking boots by the door, and a mental list of the best ramen and matcha spots in Kitsilano and Mount Pleasant. I am a pediatric physiotherapist who loves helping kids regain confidence and mobility, and that work has made me deeply patient, optimistic, and attentive to the small victories in everyday life. Outside the clinic, I am happiest near water or mountains—whether I am kayaking out of Deep Cove at sunrise, practicing vinyasa yoga in a sunlit studio, or curled up on a rainy Sunday afternoon with a gripping literary novel and a pot of cardamom chai.',
      'I joined DateFinder because I want to meet people who are intentional about love and enjoy real conversation. Texting endlessly for three weeks without ever hearing someone’s laugh has never been my style, which is why the Video Dating Events here immediately caught my eye. In a relationship, I value loyalty, warmth, emotional maturity, and a shared sense of adventure. I am close with my family and friends, and I love hosting cozy potluck nights, board game marathons, and summer beach bonfires. I am also someone who respects quiet recharge time—you do not have to fill every silence when you are truly comfortable with the right person. Communication matters enormously to me; I prefer talking things through with empathy and curiosity rather than letting misunderstandings linger.',
      'When I picture a great life with a partner, it is full of little rituals: Saturday morning farmers markets, trying out a new recipe from scratch while music plays in the kitchen, planning camping trips to Vancouver Island, and cheering each other on through career milestones and creative projects. I am a big believer in lifelong learning—last year I took up ceramic pottery and made a dozen wonderfully lopsided mugs that my friends politely pretend are artisan pieces. I am looking for a genuine long-term relationship leading toward marriage and a warm home together. If you are kind-hearted, love the outdoors as much as a cozy movie night, and are excited to meet someone who brings enthusiasm, depth, and laughter to the table, I would love to see our match score and chat.'
    ),
    hobbies: [
      'Hiking & Trails',
      'Kayaking & Canoeing',
      'Yoga & Mindfulness',
      'Reading & Book Clubs',
      'Cooking & Gastronomy',
      'Board Games',
      'Coffee Culture',
      'Volunteering'
    ],
    lifestyle: {
      relationshipGoal: 'Marriage & Family',
      loveLanguage: 'Acts of Service',
      communicationStyle: 'Daily Check-ins & Voice Notes',
      pets: 'Both Dogs & Cats',
      smoking: 'Non-Smoker',
      drinking: 'Socially',
      kids: 'Want Someday',
      activityLevel: 'Very Active'
    },
    matrix: {
      socialEnergy: 6,
      spontaneity: 6,
      ambition: 7,
      outdoorsiness: 9,
      romance: 8
    },
    subscription: { active: true, plan: 'Monthly CAD', priceCad: 15.0 },
    ownedEmojiPacks: ['velvet-romance']
  },
  {
    id: 'user-jordan',
    screenName: 'JordanFilmTO',
    fullName: 'Jordan Brooks',
    email: 'jordan@datefinder.ca',
    tokenBalance: 90,
    age: 30,
    location: 'Toronto, ON',
    sex: 'Prefer not to say',
    gender: 'Non-binary',
    interestedInGenders: ['Woman', 'Man', 'Non-binary', 'Genderqueer'],
    agePrefMin: 24,
    agePrefMax: 38,
    photos: [
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517365830460-955ce3ccd263?auto=format&fit=crop&w=800&q=80'
    ],
    bio: makeLongBio(
      'Hey there! I am Jordan, a documentary film editor and analog photography nerd based in Toronto’s west end. My days revolve around rhythm, storytelling, and finding the human heartbeat hidden inside hours of raw footage. That same curiosity spills into how I date and connect with people—I want to know what shaped your worldview, what album you could listen to on repeat during a cross-country drive, and what makes you lose track of time. Having a space that encourages a full 500-word introduction feels like a breath of fresh air compared to apps that reduce everyone to a split-second snap judgment.',
      'Outside of editing suites and darkrooms, I spend a lot of time exploring Toronto’s incredible food scene, riding my gravel bike along the Leslie Street Spit, and hunting for obscure cinema screenings at the TIFF Bell Lightbox. I also love stand-up comedy, indie live shows, and late-night diner pancakes after a concert. I am a big communicator who loves both sharp, witty banter and sincere, vulnerable conversations about life, art, and where we are heading. In a partner, I look for authenticity, emotional intelligence, creativity, and an open mind. I am fiercely supportive of the people I love and I adore celebrating my partner’s wins, big or small.',
      'My friends joke that I am equal parts cozy homebody and spontaneous adventurer: on Friday night I might be baking cardamom buns and playing Catan with my cat asleep on my lap, and on Saturday morning I might decide to drive up to Tobermory to watch the stars over Georgian Bay. I am looking for meaningful dating that can naturally grow into a deeply committed, joyful long-term partnership. Gender is much less important to me than character, chemistry, and shared values. If you love cinema, creative energy, genuine kindness, and jumping into a live video date to skip the awkward endless texting phase, drop a favorite emoji or say hi—I would love to get to know you.'
    ),
    hobbies: [
      'Film & Cinema',
      'Photography',
      'Live Music & Concerts',
      'Stand-up Comedy',
      'Cycling',
      'Board Games',
      'Stargazing & Astronomy',
      'Baking'
    ],
    lifestyle: {
      relationshipGoal: 'Meaningful Dating',
      loveLanguage: 'Words of Affirmation',
      communicationStyle: 'Deep Late-Night Talks',
      pets: 'Cat Lover',
      smoking: 'Non-Smoker',
      drinking: 'Socially',
      kids: 'Open to Either',
      activityLevel: 'Moderately Active'
    },
    matrix: {
      socialEnergy: 7,
      spontaneity: 8,
      ambition: 7,
      outdoorsiness: 6,
      romance: 7
    },
    subscription: { active: true, plan: 'Monthly CAD', priceCad: 15.0 },
    ownedEmojiPacks: ['flirty-chemistry', 'video-date-fx']
  },
  {
    id: 'user-marcus',
    screenName: 'MarcusRockies',
    fullName: 'Marcus Reid',
    email: 'marcus@datefinder.ca',
    tokenBalance: 150,
    age: 34,
    location: 'Calgary, AB',
    sex: 'Male',
    gender: 'Man',
    interestedInGenders: ['Woman'],
    agePrefMin: 26,
    agePrefMax: 39,
    photos: [
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?auto=format&fit=crop&w=800&q=80'
    ],
    bio: makeLongBio(
      'Raised in Alberta with the Rocky Mountains practically in my backyard, I am a structural engineer, avid skier, and enthusiastic amateur chef who loves a life full of movement, good company, and big skies. Living in Calgary gives me the best of both worlds: an energetic city with great coffee roasters and craft breweries, plus Canmore and Banff less than an hour away whenever I want to clear my head on a ridge hike or spend a winter Saturday chasing fresh powder. I built a rewarding career designing bridges and sustainable public spaces, and now I am ready to invest that same care and dedication into finding my person.',
      'I am a straightforward, warm, and dependable guy who believes trust is built in the small moments—showing up on time, listening without checking your phone, and remembering the details that matter to the person sitting across from you. I love an active lifestyle (weightlifting, trail running, skiing, and summer paddling), but I am just as happy spending a snowy Sunday slow-roasting short ribs, listening to classic soul vinyls, and planning our next summer road trip. My golden lab, Jasper, is my loyal co-pilot on almost every trail, so bonus points if you love dogs and do not mind a very enthusiastic greeting at the front door.',
      'What I am hoping to find on DateFinder is a grounded, kind, and curious partner who wants to build a genuine long-term life together—full of laughter, mutual respect, shared adventures, and eventually a family. I love the idea of matching through a real compatibility matrix and meeting face-to-face on a Video Dating Event right away, because you can learn more in five minutes of real eye contact and laughter than in two weeks of polite text messages. Whether you are right here in Calgary or open to a great connection across Western Canada, if you appreciate honesty, outdoor adventures, hearty home-cooked meals, and someone who will always have your back, I would love to connect.'
    ),
    hobbies: [
      'Hiking & Trails',
      'Skiing & Snowboarding',
      'Fitness & Weightlifting',
      'Cooking & Gastronomy',
      'Dog Parks & Pets',
      'Craft Beer & Wine',
      'Travel & Road Trips',
      'Kayaking & Canoeing'
    ],
    lifestyle: {
      relationshipGoal: 'Marriage & Family',
      loveLanguage: 'Physical Touch',
      communicationStyle: 'In-Person Over Texting',
      pets: 'Dog Lover',
      smoking: 'Non-Smoker',
      drinking: 'Socially',
      kids: 'Want Someday',
      activityLevel: 'Very Active'
    },
    matrix: {
      socialEnergy: 6,
      spontaneity: 6,
      ambition: 8,
      outdoorsiness: 10,
      romance: 7
    },
    subscription: { active: true, plan: 'Monthly CAD', priceCad: 15.0 },
    ownedEmojiPacks: ['luxury-vip']
  },
  {
    id: 'user-elena',
    screenName: 'ElenaCanalOTT',
    fullName: 'Elena Kowalski',
    email: 'elena@datefinder.ca',
    tokenBalance: 110,
    age: 31,
    location: 'Ottawa, ON',
    sex: 'Female',
    gender: 'Woman',
    interestedInGenders: ['Man', 'Woman'],
    agePrefMin: 27,
    agePrefMax: 40,
    photos: [
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=800&q=80'
    ],
    bio: makeLongBio(
      'Hello! I am Elena, an environmental policy researcher in Ottawa with a passion for art museums, winter skating on the Rideau Canal, and long conversations over good tea or red wine. My work focuses on freshwater conservation across Canada, which means I spend my weeks collaborating with scientists and community leaders, and my weekends recharging in Gatineau Park or tending to my balcony herb and tomato garden. I am originally from Halifax and still carry that East Coast hospitality with me everywhere—if you come over to my apartment, you will immediately be offered something freshly baked and a warm seat by the window.',
      'I love that DateFinder asks everyone to write at least 500 words before joining. To me, that immediately filters for people who are thoughtful, articulate, and genuinely excited to meet someone real. I am deeply curious about history, podcasts, travel, and how different cultures approach food and community. Over the past few years I have learned salsa dancing, joined a neighborhood book club, and taken up landscape watercolor painting—none of which I am a professional at, all of which bring me immense joy. In a relationship, I value emotional safety, intellectual spark, kindness to strangers, and a healthy sense of humor about life’s imperfections.',
      'My ideal partner is someone who enjoys both lively nights out—concerts, comedy shows, trying the newest Ethiopian or Lebanese spot in town—and peaceful weekends away from screens. I communicate openly, love thoughtful gestures, and believe the strongest relationships are built by two people who genuinely admire each other’s character. Whether we start by comparing our hobbies in the compatibility matrix or meeting face-to-face at a Friday Video Dating Event, I am excited to meet someone ready for a sincere, affectionate, and lasting partnership.'
    ),
    hobbies: [
      'Art Galleries & Museums',
      'Reading & Book Clubs',
      'Gardening',
      'Dancing',
      'Podcasts & Storytelling',
      'Baking',
      'Hiking & Trails',
      'Volunteering'
    ],
    lifestyle: {
      relationshipGoal: 'Long-Term Relationship',
      loveLanguage: 'Words of Affirmation',
      communicationStyle: 'Thoughtful Long Messages',
      pets: 'Both Dogs & Cats',
      smoking: 'Non-Smoker',
      drinking: 'Wine with Dinner',
      kids: 'Open to Either',
      activityLevel: 'Moderately Active'
    },
    matrix: {
      socialEnergy: 5,
      spontaneity: 5,
      ambition: 8,
      outdoorsiness: 7,
      romance: 9
    },
    subscription: { active: true, plan: 'Monthly CAD', priceCad: 15.0 },
    ownedEmojiPacks: ['velvet-romance', 'flirty-chemistry']
  }
];
