import React, { useEffect, useRef, useState } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Heart,
  Shuffle,
  ArrowUp,
  SlidersHorizontal,
  Users,
  Clock,
  Plus,
  RefreshCw,
  Camera,
  SwitchCamera,
  Volume2,
  VolumeX,
  ShieldCheck,
  ShieldAlert,
  CalendarClock,
  Send,
  MessageCircle,
  Star,
  ClipboardCheck,
  Gift,
  Copy
} from 'lucide-react';
import { apiRequest } from '../api.js';
import { openHelcimCheckout } from '../helcim.js';

const RANDOM_EVENT_ID = 'evt-random-roulette';
const RANDOM_GENDER_FILTERS = [
  { value: 'Anyone', label: 'Anyone' },
  { value: 'Woman', label: 'Women' },
  { value: 'Man', label: 'Men' },
  { value: 'Transgender Woman', label: 'Trans Women' },
  { value: 'Transgender Man', label: 'Trans Men' },
  { value: 'Non-binary', label: 'Non-binary' },
  { value: 'Genderqueer', label: 'Genderqueer' },
  { value: 'Two-Spirit', label: 'Two-Spirit' },
  { value: 'Other', label: 'Other' }
];

const EVENT_THEMES = {
  dogs: {
    label: '🐾 Dog Lovers',
    cardBg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 55%, #ffffff 100%)',
    borderColor: '#fde68a',
    watermark: '🐾 🐶 🦴',
    roomBg: 'linear-gradient(160deg, #fffbeb 0%, #fef3c7 100%)'
  },
  food: {
    label: '🍷 Foodies & Wine',
    cardBg: 'linear-gradient(135deg, #fff1f2 0%, #ffedd5 55%, #ffffff 100%)',
    borderColor: '#fed7aa',
    watermark: '🍷 🍝 ☕',
    roomBg: 'linear-gradient(160deg, #fff1f2 0%, #ffedd5 100%)'
  },
  travel: {
    label: '✈️ Travel & Outdoors',
    cardBg: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 55%, #ffffff 100%)',
    borderColor: '#bae6fd',
    watermark: '✈️ 🏔️ 🌍',
    roomBg: 'linear-gradient(160deg, #f0f9ff 0%, #e0f2fe 100%)'
  },
  scifi: {
    label: '🚀 Gaming & Sci-Fi',
    cardBg: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 55%, #ffffff 100%)',
    borderColor: '#ddd6fe',
    watermark: '🚀 🎮 🌌',
    roomBg: 'linear-gradient(160deg, #f5f3ff 0%, #ede9fe 100%)'
  },
  serious: {
    label: '💍 30+ Serious',
    cardBg: 'linear-gradient(135deg, #fff1f2 0%, #fce7f3 55%, #ffffff 100%)',
    borderColor: '#fbcfe8',
    watermark: '💍 🌹 ✨',
    roomBg: 'linear-gradient(160deg, #fff1f2 0%, #fce7f3 100%)'
  },
  romance: {
    label: '💘 Classic Romance',
    cardBg: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 55%, #ffffff 100%)',
    borderColor: '#fecdd3',
    watermark: '💘 🌹 ✨',
    roomBg: 'linear-gradient(160deg, #fff1f2 0%, #ffe4e6 100%)'
  }
};

const THEME_PROMPTS = {
  dogs: [
    'Dogs or cats — and what’s the cutest thing a pet has ever done?',
    'If your dog could pick your next date spot, where are we going?',
    'Describe your dream dog-friendly weekend road trip!',
    'Small lap dog or giant goofy retriever — which vibe are you?'
  ],
  food: [
    'What is the single best meal you have ever eaten in your life?',
    'If we cooked dinner together tonight, what are we making?',
    'Coffee shop date, wine bar, or street-food crawl?',
    'What’s one food you will ALWAYS defend even if people disagree?'
  ],
  travel: [
    'What is the #1 destination still sitting at the top of your bucket list?',
    'Spontaneous carry-on trip or color-coded itinerary traveler?',
    'Mountains & cabin, or ocean & beach sunset?',
    'Tell me the funniest travel mishap that turned into a great story!'
  ],
  scifi: [
    'What sci-fi world, movie, or video game universe would you actually live in?',
    'Co-op gaming night, board game marathon, or sci-fi movie trilogy?',
    'If you had a time machine for one weekend, where are you going?',
    'What’s a nerdy passion you could happily talk about for an hour?'
  ],
  serious: [
    'What does a genuinely great ordinary Sunday look like to you?',
    'What quality do you admire most in a long-term partner?',
    'What’s one big personal goal you’re excited about over the next 2 years?',
    'How do you like to show affection to the people you care about?'
  ],
  romance: [
    'What’s your idea of an unforgettable first date?',
    'What instantly makes you feel comfortable with someone new?',
    'Early bird coffee person or late-night deep conversation person?',
    'What’s something small that always makes your day better?'
  ]
};

const MINI_GAMES = [
  { game: 'Would You Rather', prompt: 'Would you rather live in a mountain cabin for a year or travel 12 countries with only a backpack?' },
  { game: '2 Truths & a Lie', prompt: 'Each share 2 true fun facts and 1 believable lie — partner has 15 seconds to guess the lie!' },
  { game: 'Rapid-Fire', prompt: 'Answer in 3 seconds: Coffee or Tea? Sunrise or Midnight? Beach or Snow? Dogs or Cats?' },
  { game: 'Would You Rather', prompt: 'Would you rather have a private chef cook every meal or free first-class flights for life?' }
];

const POST_DATE_TAGS = [
  'Great Conversation',
  'Made Me Laugh',
  'Strong Chemistry',
  'Kind & Respectful',
  'Shared Hobbies',
  'Would Meet In Person'
];

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp'
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ],
  iceCandidatePoolSize: 6
};

function formatTimeRange(startsAt, endsAt) {
  if (!startsAt || !endsAt) return 'Scheduled Session';
  const s = new Date(startsAt);
  const e = new Date(endsAt);
  const timeOpts = { hour: 'numeric', minute: '2-digit' };
  const dateOpts = { month: 'short', day: 'numeric' };
  const sameDay = s.toDateString() === e.toDateString();
  if (sameDay) {
    return `${s.toLocaleDateString([], dateOpts)} • ${s.toLocaleTimeString([], timeOpts)} – ${e.toLocaleTimeString([], timeOpts)}`;
  }
  return `${s.toLocaleDateString([], dateOpts)} ${s.toLocaleTimeString([], timeOpts)} – ${e.toLocaleDateString([], dateOpts)} ${e.toLocaleTimeString([], timeOpts)}`;
}

function getCountdownLabel(startsAt, endsAt, nowMs) {
  if (!startsAt || !endsAt) return '';
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  if (nowMs >= end) return 'Event Closed';
  const diffMs = nowMs < start ? start - nowMs : end - nowMs;
  const totalMins = Math.max(0, Math.floor(diffMs / 60000));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const span = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  return nowMs < start ? `Opens in ${span}` : `Closes in ${span}`;
}

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Fast local frame safety telemetry (skin exposure ratio & brightness) sent to AI Monitor
function analyzeVideoFrame(videoEl) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 72;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(videoEl, 0, 0, 96, 72);
  const { data } = ctx.getImageData(0, 0, 96, 72);
  let skinPixels = 0;
  let totalBrightness = 0;
  const totalPixels = 96 * 72;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    totalBrightness += (r + g + b) / 3;
    // Standard RGB skin-tone heuristic
    if (r > 95 && g > 40 && b > 20 && r > g && r > b && Math.abs(r - g) > 15 && r - Math.min(g, b) > 15) {
      skinPixels += 1;
    }
  }
  return {
    skinRatio: Number((skinPixels / totalPixels).toFixed(3)),
    brightness: Math.round(totalBrightness / totalPixels),
    frame: canvas.toDataURL('image/jpeg', 0.45)
  };
}

function createDemoCanvasStream(name = 'You') {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  let frame = 0;

  const draw = () => {
    frame += 1;
    const grad = ctx.createLinearGradient(0, 0, 640, 480);
    grad.addColorStop(0, '#1e102b');
    grad.addColorStop(0.5, '#3b1234');
    grad.addColorStop(1, '#12192c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 480);

    for (let i = 0; i < 4; i++) {
      const x = 320 + Math.sin(frame * 0.02 + i * 1.5) * 180;
      const y = 240 + Math.cos(frame * 0.017 + i * 1.8) * 120;
      ctx.beginPath();
      ctx.arc(x, y, 55 + i * 10, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(225, 29, 72, 0.18)' : 'rgba(245, 158, 11, 0.14)';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(320, 200, 64, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fb7185';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 42px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name.slice(0, 2).toUpperCase(), 320, 215);

    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(`${name} (Virtual Camera)`, 320, 310);
    ctx.fillStyle = '#fda4af';
    ctx.font = '16px Inter, sans-serif';
    ctx.fillText('Live Video Dating Stream Active', 320, 344);
  };

  draw();
  const interval = setInterval(draw, 60);
  const stream = canvas.captureStream(15);
  stream._demoInterval = interval;
  return stream;
}

export default function VideoDatingView({
  user,
  config,
  wsRef,
  subscribeWs,
  onRequestVideoDate,
  pendingDirectSession,
  onConsumeDirectSession,
  openRandomTrigger = 0,
  onConsumeRandomTrigger,
  onOpenChat,
  onGoToStore,
  showToast
}) {
  const [events, setEvents] = useState([]);
  const [randomOnline, setRandomOnline] = useState(0);
  const [randomLookingFor, setRandomLookingFor] = useState(() => {
    const prefs = Array.isArray(user?.interestedInGenders) ? user.interestedInGenders : [];
    const valid = new Set(RANDOM_GENDER_FILTERS.map((f) => f.value));
    const matched = prefs.filter((p) => valid.has(p) && p !== 'Anyone');
    return matched.length > 0 ? matched : ['Anyone'];
  });
  const [randomSwipeAnimating, setRandomSwipeAnimating] = useState(false);
  const [randomElapsed, setRandomElapsed] = useState(0);
  const [nowMs, setNowMs] = useState(Date.now());
  const [activeEvent, setActiveEvent] = useState(null);
  const [roomState, setRoomState] = useState('idle');
  const [roomId, setRoomId] = useState(null);
  const [partner, setPartner] = useState(null);
  const [partnerMatch, setPartnerMatch] = useState(null);
  const [camEnabled, setCamEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [facingMode, setFacingMode] = useState('user');
  const [usingVirtualCam, setUsingVirtualCam] = useState(false);
  const [rtcStatus, setRtcStatus] = useState('idle');
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [remoteVideoReady, setRemoteVideoReady] = useState(false);
  const [remoteMuted, setRemoteMuted] = useState(false);
  const [hasRelayFrame, setHasRelayFrame] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300);
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [sparkSent, setSparkSent] = useState(false);
  const [mutualSpark, setMutualSpark] = useState(false);
  const [aiWarning, setAiWarning] = useState('');
  const [roomRoster, setRoomRoster] = useState([]);
  const [videoChatMessages, setVideoChatMessages] = useState([]);
  const [videoChatInput, setVideoChatInput] = useState('');
  const [roomPanelTab, setRoomPanelTab] = useState('chat'); // 'chat' | 'roster'
  const [promptIdx, setPromptIdx] = useState(0);
  const [miniGameIdx, setMiniGameIdx] = useState(-1);
  const [blindMode, setBlindMode] = useState(false);
  const [newEventVipCode, setNewEventVipCode] = useState('');
  const [newEventGroupMode, setNewEventGroupMode] = useState(false);
  const [newEventTicketTokens, setNewEventTicketTokens] = useState(0);
  const [newEventDoubleDate, setNewEventDoubleDate] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [syncPrompt, setSyncPrompt] = useState(null);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [liveCaptionText, setLiveCaptionText] = useState('');
  const [audioVibeMode, setAudioVibeMode] = useState(false);
  const [inPersonMixers, setInPersonMixers] = useState([]);
  const [activeVideoBgId, setActiveVideoBgId] = useState(user.equippedVideoBg || '');
  const speechRecRef = useRef(null);

  const activeBgPack = (config?.videoBackgroundPacks || []).find((b) => b.id === activeVideoBgId);

  async function loadInPersonMixers() {
    try {
      const res = await apiRequest('/api/in-person-mixers');
      setInPersonMixers(res.mixers || []);
    } catch {
      // ignore
    }
  }

  async function handleBuyInPersonTicket(mixer, payWith = 'cad') {
    try {
      if (payWith === 'cad') {
        const hc = await openHelcimCheckout({ kind: 'mixer', itemId: mixer.id });
        if (hc.handled) {
          if (hc.cancelled) {
            showToast('Checkout cancelled.');
            return;
          }
          showToast(`Confirmed via Helcim (CAD)! Your 19+ Check-In Pass is ${hc.passCode}`);
          loadInPersonMixers();
          return;
        }
      }
      const res = await apiRequest(`/api/in-person-mixers/${mixer.id}/buy-ticket`, {
        method: 'POST',
        body: JSON.stringify({ payWith })
      });
      showToast(`Confirmed! Your 19+ Check-In Pass is ${res.passCode}`);
      loadInPersonMixers();
    } catch (err) {
      showToast(err.message);
    }
  }

  function toggleLiveCaptions() {
    if (captionsOn) {
      try { speechRecRef.current?.stop(); } catch { /* ignore */ }
      speechRecRef.current = null;
      setCaptionsOn(false);
      setLiveCaptionText('');
      return;
    }
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast('Live Closed Captions require Chrome, Edge, or Safari speech support.');
      return;
    }
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1];
      const transcript = last?.[0]?.transcript || '';
      if (transcript) {
        setLiveCaptionText(`You: ${transcript}`);
        if (roomIdRef.current) {
          sendWs({ type: 'video_caption', roomId: roomIdRef.current, from: `@${user.screenName}`, text: transcript });
        }
      }
    };
    rec.start();
    speechRecRef.current = rec;
    setCaptionsOn(true);
    showToast('💬 Live Closed Captions enabled!');
  }

  function sendSyncPromptToRoom() {
    const list = config?.syncVideoPrompts || [
      { id: 'sp-1', type: 'Trivia', title: '🇨🇦 Road Trip', prompt: 'Free flight anywhere in Canada this weekend — where are we going?' }
    ];
    const next = list[Math.floor(Math.random() * list.length)];
    setSyncPrompt(next);
    if (roomIdRef.current) {
      sendWs({ type: 'video_sync_prompt', roomId: roomIdRef.current, prompt: next });
    }
  }

  async function handleBuyTicket(evt) {
    try {
      await apiRequest(`/api/video-events/${evt.id}/buy-ticket`, { method: 'POST' });
      showToast(`VIP Ticket unlocked for "${evt.title}"!`);
      loadEvents();
      enterEvent(evt);
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleToggleRsvp(evt) {
    try {
      const res = await apiRequest(`/api/video-events/${evt.id}/rsvp`, { method: 'POST' });
      setEvents((prev) => prev.map((e) => (e.id === evt.id ? { ...e, ...res.event } : e)));
      showToast(res.rsvped ? `RSVPed for "${evt.title}"! Alerts set for 1h & 10m before start.` : 'RSVP cancelled.');
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleExtendRound() {
    if (!roomId) return;
    try {
      await apiRequest('/api/video-dates/extend-round', {
        method: 'POST',
        body: JSON.stringify({ roomId })
      });
    } catch (err) {
      showToast(err.message);
    }
  }
  const flags = config?.featureFlags || {};
  const videoChatEndRef = useRef(null);

  // Post-Speed-Date Questionnaire state
  const [questionnaireTarget, setQuestionnaireTarget] = useState(null); // { roomId, partner, matchPotential }
  const [qWantConnect, setQWantConnect] = useState(null); // true | false
  const [qRating, setQRating] = useState(5);
  const [qRespectful, setQRespectful] = useState('Yes');
  const [qTags, setQTags] = useState([]);
  const [qNote, setQNote] = useState('');
  const [qSubmitting, setQSubmitting] = useState(false);
  const [mutualMatchBanner, setMutualMatchBanner] = useState(null); // { partner, matchPotential }

  const partnerRef = useRef(null);
  const partnerMatchRef = useRef(null);
  useEffect(() => {
    partnerRef.current = partner;
    partnerMatchRef.current = partnerMatch;
  }, [partner, partnerMatch]);

  function openPostDateQuestionnaire(forRoomId, forPartner, forMatch) {
    if (!forRoomId || !forPartner) return;
    setQuestionnaireTarget({ roomId: forRoomId, partner: forPartner, matchPotential: forMatch });
    setQWantConnect(null);
    setQRating(5);
    setQRespectful('Yes');
    setQTags([]);
    setQNote('');
  }

  async function handleSubmitQuestionnaire(e) {
    e.preventDefault();
    if (!questionnaireTarget || qWantConnect === null) {
      showToast('Please select Yes or No on whether you want to connect!');
      return;
    }
    setQSubmitting(true);
    try {
      const res = await apiRequest('/api/video-dates/questionnaire', {
        method: 'POST',
        body: JSON.stringify({
          roomId: questionnaireTarget.roomId,
          partnerId: questionnaireTarget.partner.id,
          wantToConnect: qWantConnect,
          chemistryRating: qRating,
          respectful: qRespectful,
          highlights: qTags,
          note: qNote
        })
      });
      const finishedPartner = questionnaireTarget.partner;
      const finishedMatch = questionnaireTarget.matchPotential;
      setQuestionnaireTarget(null);
      if (res.mutualMatch) {
        setMutualMatchBanner({ partner: finishedPartner, matchPotential: finishedMatch });
      } else if (qWantConnect) {
        showToast(`Saved! If @${finishedPartner.screenName} also chooses Yes, you'll be connected in Messages!`);
      } else {
        showToast('Feedback saved. Ready for your next speed date!');
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setQSubmitting(false);
    }
  }

  // Host custom event modal (with From → To schedule & Room Theme)
  const [showHostModal, setShowHostModal] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventSubtitle, setNewEventSubtitle] = useState('');
  const [newEventTheme, setNewEventTheme] = useState('dogs');
  const [newEventScope, setNewEventScope] = useState('All Canada');
  const [newEventStart, setNewEventStart] = useState(() => toLocalDateTimeInput(new Date()));
  const [newEventEnd, setNewEventEnd] = useState(() => toLocalDateTimeInput(new Date(Date.now() + 2 * 3600 * 1000)));

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteRelayImgRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const hasRelayFrameRef = useRef(false);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pcRef = useRef(null);
  const pendingIceRef = useRef([]);
  const activeEventRef = useRef(null);
  const roomIdRef = useRef(null);
  const signalChainRef = useRef(Promise.resolve());
  const relaySendTimerRef = useRef(null);
  const relayAudioTimerRef = useRef(null);
  const relayFallbackTimeoutRef = useRef(null);
  const rtcConnectedRef = useRef(false);
  const remoteMutedRef = useRef(false);
  const micEnabledRef = useRef(true);
  const randomLookingForRef = useRef(randomLookingFor);
  const touchStartYRef = useRef(null);
  const lastScrollNextAtRef = useRef(0);
  const autoRequeueTimerRef = useRef(null);
  const randomCardRef = useRef(null);

  useEffect(() => {
    randomLookingForRef.current = randomLookingFor;
  }, [randomLookingFor]);

  useEffect(() => {
    if (!openRandomTrigger) return;
    onConsumeRandomTrigger?.();
    if (activeEventRef.current?.id === RANDOM_EVENT_ID) return;
    setTimeout(() => {
      randomCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  }, [openRandomTrigger]);

  useEffect(() => {
    activeEventRef.current = activeEvent;
  }, [activeEvent]);

  const ownedPacks = new Set(user.ownedEmojiPacks || []);
  const availablePaidEmojis = (config?.paidEmojiPacks || [])
    .filter((p) => ownedPacks.has(p.id))
    .flatMap((p) => p.emojis.map((e) => ({ ...e, paid: true, packName: p.name })));

  async function loadEvents() {
    try {
      const data = await apiRequest('/api/video-events');
      setEvents(data.events || []);
      if (typeof data.randomVideoOnline === 'number') {
        setRandomOnline(data.randomVideoOnline);
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  // Handle direct accepted Video Date Request when navigated here from another tab (e.g. Messages)
  useEffect(() => {
    if (!pendingDirectSession) return;
    const session = pendingDirectSession;
    onConsumeDirectSession?.();
    signalChainRef.current = signalChainRef.current.then(async () => {
      if (session.event) setActiveEvent(session.event);
      setRoomId(session.roomId);
      setPartner(session.partner);
      setPartnerMatch(session.matchPotential);
      setRoomState('connected');
      setSparkSent(false);
      setMutualSpark(false);
      setAiWarning('');
      setVideoChatMessages([]);
      setVideoChatInput('');
      setTimeLeft(session.event?.roundSeconds || 300);
      showToast(`Video Date accepted! Connecting face-to-face with @${session.partner.screenName}...`);
      await setupPeerConnection(session.roomId, session.initiator);
    });
  }, [pendingDirectSession]);

  useEffect(() => {
    loadEvents();
    loadInPersonMixers();
    const clock = setInterval(() => setNowMs(Date.now()), 15000);
    return () => {
      clearInterval(clock);
      if (autoRequeueTimerRef.current) {
        clearTimeout(autoRequeueTimerRef.current);
        autoRequeueTimerRef.current = null;
      }
      cleanupMediaAndRtc();
    };
  }, []);

  // Periodic AI Safety Monitor scan while inside an active video event
  useEffect(() => {
    if (!activeEvent) return;
    const scanTimer = setInterval(() => {
      const videoEl = localVideoRef.current;
      if (!videoEl || videoEl.readyState < 2 || usingVirtualCam) return;
      try {
        const metrics = analyzeVideoFrame(videoEl);
        sendWs({ type: 'ai_frame_check', eventId: activeEvent.id, ...metrics });
      } catch {
        // ignore
      }
    }, 10000);
    return () => clearInterval(scanTimer);
  }, [activeEvent, usingVirtualCam]);

  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      localVideoRef.current.play().catch(() => {});
    }
  }, [activeEvent, roomState]);

  useEffect(() => {
    remoteMutedRef.current = remoteMuted;
    if (remoteVideoRef.current && remoteStreamRef.current && remoteHasVideo) {
      if (remoteVideoRef.current.srcObject !== remoteStreamRef.current) {
        remoteVideoRef.current.srcObject = remoteStreamRef.current;
      }
      remoteVideoRef.current.muted = true; // keep video muted; audio plays through dedicated remoteAudioRef
      remoteVideoRef.current.play().catch(() => {});
    }
    if (remoteAudioRef.current && remoteStreamRef.current && remoteHasVideo) {
      if (remoteAudioRef.current.srcObject !== remoteStreamRef.current) {
        remoteAudioRef.current.srcObject = remoteStreamRef.current;
      }
      remoteAudioRef.current.muted = remoteMuted;
      remoteAudioRef.current.volume = 1.0;
      remoteAudioRef.current.play().catch(() => {
        if (!remoteMuted) setRemoteMuted(true);
      });
    }
  }, [roomState, partner, remoteHasVideo, remoteMuted]);

  useEffect(() => {
    videoChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [videoChatMessages]);

  useEffect(() => {
    if (roomState !== 'connected') return;
    if (activeEventRef.current?.id === RANDOM_EVENT_ID) {
      setRandomElapsed(0);
      const elapsedTimer = setInterval(() => {
        setRandomElapsed((s) => s + 1);
      }, 1000);
      return () => clearInterval(elapsedTimer);
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          // Round timer finished! Trigger the Post-Speed-Date Questionnaire
          if (roomIdRef.current && partnerRef.current) {
            openPostDateQuestionnaire(roomIdRef.current, partnerRef.current, partnerMatchRef.current);
          }
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [roomState]);

  useEffect(() => {
    if (activeEvent?.id !== RANDOM_EVENT_ID) return;
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        nextRandomMatch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEvent?.id]);

  function sendWs(payload) {
    if (wsRef.current && wsRef.current.readyState === 1) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }

  function stopRelaySender() {
    if (relaySendTimerRef.current) {
      clearInterval(relaySendTimerRef.current);
      relaySendTimerRef.current = null;
    }
    if (relayAudioTimerRef.current) {
      clearInterval(relayAudioTimerRef.current);
      relayAudioTimerRef.current = null;
    }
    if (relayFallbackTimeoutRef.current) {
      clearTimeout(relayFallbackTimeoutRef.current);
      relayFallbackTimeoutRef.current = null;
    }
  }

  function startRelaySender(targetRoomId, force = false) {
    if (relaySendTimerRef.current) return;
    if (!force && rtcConnectedRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');

    relaySendTimerRef.current = setInterval(() => {
      if (roomIdRef.current !== targetRoomId) {
        stopRelaySender();
        return;
      }
      const ws = wsRef.current;
      // Backpressure guard: skip frame if socket upload buffer is busy so video never lags or freezes
      if (!ws || ws.readyState !== 1 || ws.bufferedAmount > 64 * 1024) return;
      const videoEl = localVideoRef.current;
      if (!videoEl || videoEl.readyState < 2) return;
      try {
        ctx.drawImage(videoEl, 0, 0, 256, 192);
        const frame = canvas.toDataURL('image/jpeg', 0.45);
        sendWs({ type: 'video_frame', roomId: targetRoomId, frame });
      } catch {
        // ignore
      }
    }, 180);

    // Also relay lightweight microphone audio snippets in Relay Mode with backpressure guard
    if (!relayAudioTimerRef.current && typeof MediaRecorder !== 'undefined' && localStreamRef.current) {
      const audioTracks = localStreamRef.current.getAudioTracks();
      if (audioTracks.length > 0) {
        const audioOnlyStream = new MediaStream(audioTracks);
        const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
        const captureChunk = () => {
          const ws = wsRef.current;
          if (roomIdRef.current !== targetRoomId || !micEnabledRef.current) return;
          if (!ws || ws.readyState !== 1 || ws.bufferedAmount > 64 * 1024) return;
          try {
            const opts = mime ? { mimeType: mime, audioBitsPerSecond: 24000 } : { audioBitsPerSecond: 24000 };
            const rec = new MediaRecorder(audioOnlyStream, opts);
            const chunks = [];
            rec.ondataavailable = (ev) => {
              if (ev.data && ev.data.size > 0) chunks.push(ev.data);
            };
            rec.onstop = () => {
              if (!chunks.length || roomIdRef.current !== targetRoomId) return;
              const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
              const reader = new FileReader();
              reader.onloadend = () => {
                if (typeof reader.result === 'string' && roomIdRef.current === targetRoomId) {
                  sendWs({ type: 'audio_chunk', roomId: targetRoomId, audio: reader.result });
                }
              };
              reader.readAsDataURL(blob);
            };
            rec.start();
            setTimeout(() => {
              if (rec.state === 'recording') rec.stop();
            }, 900);
          } catch {
            // ignore
          }
        };
        captureChunk();
        relayAudioTimerRef.current = setInterval(captureChunk, 950);
      }
    }
  }

  async function startLocalMedia(desiredFacing = facingMode, forceRestart = false) {
    if (localStreamRef.current && !forceRestart) {
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
        localVideoRef.current.play().catch(() => {});
      }
      return localStreamRef.current;
    }

    if (forceRestart && localStreamRef.current) {
      if (localStreamRef.current._demoInterval) clearInterval(localStreamRef.current._demoInterval);
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: desiredFacing, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: true
      });
      localStreamRef.current = stream;
      setUsingVirtualCam(false);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
      return stream;
    } catch {
      const demoStream = createDemoCanvasStream(`@${user.screenName}`);
      localStreamRef.current = demoStream;
      setUsingVirtualCam(true);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = demoStream;
        localVideoRef.current.play().catch(() => {});
      }
      showToast('Camera unavailable — Virtual Camera enabled so you can still connect!');
      return demoStream;
    }
  }

  function closePeerConnection() {
    stopRelaySender();
    rtcConnectedRef.current = false;
    pendingIceRef.current = [];
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    remoteStreamRef.current = null;
    hasRelayFrameRef.current = false;
    setRemoteHasVideo(false);
    setRemoteVideoReady(false);
    setRemoteMuted(false);
    setHasRelayFrame(false);
    setRtcStatus('idle');
    if (remoteRelayImgRef.current) {
      remoteRelayImgRef.current.removeAttribute('src');
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
  }

  function cleanupMediaAndRtc() {
    closePeerConnection();
    roomIdRef.current = null;
    if (localStreamRef.current) {
      if (localStreamRef.current._demoInterval) {
        clearInterval(localStreamRef.current._demoInterval);
      }
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    sendWs({ type: 'leave_room' });
  }

  async function flushPendingIce() {
    const pc = pcRef.current;
    if (!pc || !pc.remoteDescription) return;
    const queued = [...pendingIceRef.current];
    pendingIceRef.current = [];
    for (const cand of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // ignore
      }
    }
  }

  async function setupPeerConnection(activeRoomId, isInitiator) {
    closePeerConnection();
    roomIdRef.current = activeRoomId;
    setRtcStatus('connecting');
    const stream = await startLocalMedia();
    let rtcConfig = ICE_CONFIG;
    try {
      const turnRes = await apiRequest('/api/webrtc/ice-servers');
      if (Array.isArray(turnRes.iceServers) && turnRes.iceServers.length > 0) {
        rtcConfig = { iceServers: turnRes.iceServers, iceCandidatePoolSize: 6 };
      }
    } catch {
      // use default ICE_CONFIG
    }
    const pc = new RTCPeerConnection(rtcConfig);
    pcRef.current = pc;

    const inboundStream = new MediaStream();
    remoteStreamRef.current = inboundStream;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (event) => {
      // Add every incoming audio/video track into ONE stable MediaStream so srcObject is never reset mid-play
      const tracks = event.streams?.[0]?.getTracks() || (event.track ? [event.track] : []);
      for (const t of tracks) {
        if (!inboundStream.getTrackById(t.id)) {
          inboundStream.addTrack(t);
        }
      }
      remoteStreamRef.current = inboundStream;
      setRemoteHasVideo(true);
      if (remoteVideoRef.current && remoteVideoRef.current.srcObject !== inboundStream) {
        remoteVideoRef.current.srcObject = inboundStream;
        remoteVideoRef.current.muted = true;
        remoteVideoRef.current.play().catch(() => {});
      }
      if (remoteAudioRef.current && remoteAudioRef.current.srcObject !== inboundStream) {
        remoteAudioRef.current.srcObject = inboundStream;
        remoteAudioRef.current.muted = remoteMutedRef.current;
        remoteAudioRef.current.volume = 1.0;
        remoteAudioRef.current.play().catch(() => {
          setRemoteMuted(true);
        });
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendWs({
          type: 'webrtc_ice',
          roomId: activeRoomId,
          candidate: event.candidate
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') {
        rtcConnectedRef.current = true;
        setRtcStatus('connected');
      } else if (st === 'failed' || st === 'disconnected') {
        rtcConnectedRef.current = false;
        setRtcStatus('relay');
        startRelaySender(activeRoomId, true);
        sendWs({ type: 'request_relay', roomId: activeRoomId });
      } else if (st === 'connecting') {
        setRtcStatus('connecting');
      }
    };

    // Watchdog: if after 3.5s the remote <video> still hasn't decoded a real frame (videoWidth === 0),
    // automatically request & start the encrypted WSS live video relay so the partner ALWAYS appears!
    relayFallbackTimeoutRef.current = setTimeout(() => {
      if (roomIdRef.current !== activeRoomId) return;
      const vid = remoteVideoRef.current;
      const hasDecodedFrame = Boolean(vid && vid.videoWidth > 0 && vid.readyState >= 2);
      if (!hasDecodedFrame) {
        setRtcStatus('relay');
        startRelaySender(activeRoomId, true);
        sendWs({ type: 'request_relay', roomId: activeRoomId });
      }
    }, 3500);

    if (isInitiator) {
      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true });
      await pc.setLocalDescription(offer);
      sendWs({ type: 'webrtc_offer', roomId: activeRoomId, offer });
    }
  }

  useEffect(() => {
    if (!subscribeWs) return;
    const unsubscribe = subscribeWs((msg) => {
      if (msg.type === 'video_questionnaire_mutual_match' && msg.partner) {
        setMutualMatchBanner({ partner: msg.partner, matchPotential: msg.matchPotential });
        showToast(`💘 Mutual Speed-Date Match with @${msg.partner.screenName}! You can now chat!`);
        return;
      }

      if (msg.type === 'lobby_update') {
        if (msg.eventId === RANDOM_EVENT_ID && typeof msg.realConnected === 'number') {
          setRandomOnline(msg.realConnected);
        }
        if (Array.isArray(msg.roster)) {
          setRoomRoster(msg.roster);
        }
        return;
      }

      if (msg.type === 'joined_event') {
        if (msg.eventId === RANDOM_EVENT_ID && typeof msg.onlineCount === 'number') {
          setRandomOnline(msg.onlineCount);
        }
        return;
      }

      if (msg.type === 'video_chat' && msg.message) {
        setVideoChatMessages((prev) =>
          prev.some((m) => m.id === msg.message.id) ? prev : [...prev, msg.message]
        );
        return;
      }

      if (msg.type === 'video_sync_prompt' && msg.prompt) {
        setSyncPrompt(msg.prompt);
        return;
      }

      if (msg.type === 'video_caption' && msg.text) {
        setLiveCaptionText(`${msg.from || 'Partner'}: ${msg.text}`);
        return;
      }

      if (msg.type === 'video_round_extended') {
        setTimeLeft((prev) => prev + Number(msg.addedSeconds || 300));
        showToast(`+5 more minutes added by @${msg.byScreenName || 'your date'}!`);
        return;
      }

      if (msg.type === 'video_frame') {
        if (msg.frame) {
          // Direct DOM update avoids re-rendering React on every video frame (eliminates lag/freezes)
          if (remoteRelayImgRef.current) {
            remoteRelayImgRef.current.src = msg.frame;
          }
          if (!hasRelayFrameRef.current) {
            hasRelayFrameRef.current = true;
            setHasRelayFrame(true);
          }
        }
        return;
      }

      if (msg.type === 'audio_chunk') {
        if (msg.audio && !remoteMutedRef.current && !rtcConnectedRef.current) {
          try {
            const clip = new Audio(msg.audio);
            clip.volume = 1.0;
            clip.play().catch(() => {
              setRemoteMuted(true);
            });
          } catch {
            // ignore
          }
        }
        return;
      }

      if (msg.type === 'request_relay') {
        if (roomIdRef.current) {
          startRelaySender(roomIdRef.current, true);
        }
        return;
      }

      signalChainRef.current = signalChainRef.current
        .then(async () => {
          if (msg.type === 'event_closed') {
            cleanupMediaAndRtc();
            setActiveEvent(null);
            setPartner(null);
            setRoomId(null);
            setRoomState('idle');
            showToast(msg.reason || 'This Video Dating Event has ended and is now closed.');
            loadEvents();
          } else if (msg.type === 'ai_warning') {
            setAiWarning(msg.reason);
            showToast(`🛡️ AI Monitor Warning (${msg.strikes}/2): ${msg.reason}`);
          } else if (msg.type === 'ai_removed') {
            cleanupMediaAndRtc();
            setActiveEvent(null);
            setPartner(null);
            setRoomId(null);
            setRoomState('idle');
            setAiWarning('');
            showToast(`🛡️ Removed by AI Safety Monitor: ${msg.reason}`);
          } else if (msg.type === 'ai_report_confirmed') {
            closePeerConnection();
            setPartner(null);
            setRoomState('lobby');
            showToast(`🛡️ ${msg.reason}`);
          } else if (msg.type === 'waiting_for_partner') {
            setRoomState('waiting');
            if (msg.eventId === RANDOM_EVENT_ID && typeof msg.onlineCount === 'number') {
              setRandomOnline(msg.onlineCount);
            }
          } else if (msg.type === 'random_partner_skipped') {
            if (autoRequeueTimerRef.current) clearTimeout(autoRequeueTimerRef.current);
            closePeerConnection();
            roomIdRef.current = null;
            setRoomId(null);
            setPartner(null);
            setPartnerMatch(null);
            setSparkSent(false);
            setMutualSpark(false);
            setVideoChatMessages([]);
            setRandomElapsed(0);
            setRoomState('waiting');
            showToast('Partner moved on — finding your next random match...');
            autoRequeueTimerRef.current = setTimeout(() => {
              if (activeEventRef.current?.id === RANDOM_EVENT_ID) {
                sendWs({ type: 'random_video_next', lookingFor: randomLookingForRef.current });
              }
            }, 700);
          } else if (msg.type === 'partner_found') {
            setRoomId(msg.roomId);
            setPartner(msg.partner);
            setPartnerMatch(msg.matchPotential);
            setRoomState('connected');
            setSparkSent(false);
            setMutualSpark(false);
            setAiWarning('');
            setVideoChatMessages([]);
            setVideoChatInput('');
            setTimeLeft(activeEventRef.current?.roundSeconds || 300);
            showToast(`Connected face-to-face with @${msg.partner.screenName}!`);
            await setupPeerConnection(msg.roomId, msg.initiator);
          } else if (msg.type === 'webrtc_offer') {
            if (!pcRef.current) {
              await setupPeerConnection(msg.roomId, false);
            }
            if (pcRef.current.signalingState !== 'stable') {
              await pcRef.current.setLocalDescription({ type: 'rollback' }).catch(() => {});
            }
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.offer));
            await flushPendingIce();
            const answer = await pcRef.current.createAnswer();
            await pcRef.current.setLocalDescription(answer);
            sendWs({ type: 'webrtc_answer', roomId: msg.roomId, answer });
          } else if (msg.type === 'webrtc_answer') {
            if (pcRef.current && pcRef.current.signalingState === 'have-local-offer') {
              await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.answer));
              await flushPendingIce();
            }
          } else if (msg.type === 'webrtc_ice') {
            if (msg.candidate) {
              if (pcRef.current && pcRef.current.remoteDescription) {
                try {
                  await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
                } catch {
                  // ignore
                }
              } else {
                pendingIceRef.current.push(msg.candidate);
              }
            }
          } else if (msg.type === 'partner_left') {
            const prevRoom = roomIdRef.current;
            const prevPartner = partnerRef.current;
            const prevMatch = partnerMatchRef.current;
            closePeerConnection();
            roomIdRef.current = null;
            setPartner(null);
            setRoomState('lobby');
            if (prevRoom && prevPartner) {
              openPostDateQuestionnaire(prevRoom, prevPartner, prevMatch);
            } else {
              showToast('Your video date ended. Ready for your next date!');
            }
          } else if (msg.type === 'video_reaction') {
            const id = `${Date.now()}-${Math.random()}`;
            const left = 18 + Math.random() * 64;
            setFloatingReactions((prev) => [...prev, { id, emoji: msg.emoji, fromName: msg.fromName, left }]);
            setTimeout(() => {
              setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
            }, 2700);
          } else if (msg.type === 'partner_sparked') {
            showToast(`${msg.fromName} sent you a Spark ❤️ during this video date!`);
          } else if (msg.type === 'mutual_video_spark') {
            setMutualSpark(true);
            showToast('Mutual Video Spark! You are now matched and can chat anytime!');
          }
        })
        .catch(() => {});
    });
    return unsubscribe;
  }, [subscribeWs]);

  async function enterEvent(evt) {
    if (evt.status !== 'LIVE NOW') {
      showToast(evt.status === 'UPCOMING' ? 'This event has not opened yet.' : 'This event has closed.');
      return;
    }
    if (!user.subscription?.active) {
      // Allow 1 Free Preview Video Speed-Date before prompting $15 CAD / 150 Tokens!
      try {
        const preview = await apiRequest('/api/video-events/use-free-preview', { method: 'POST' });
        if (preview.usedFreePreview) {
          showToast('🎁 Welcome to your 1 Free Preview Video Speed-Date! Upgrade anytime for unlimited dates & chat.');
        }
      } catch (err) {
        showToast(err.message);
        onGoToStore();
        return;
      }
    }
    setActiveEvent(evt);
    setAiWarning('');
    setRoomState('lobby');
    await startLocalMedia();
    sendWs({ type: 'join_event', eventId: evt.id });
  }

  function finishRoundAndRate() {
    if (roomIdRef.current && partnerRef.current) {
      const rId = roomIdRef.current;
      const p = partnerRef.current;
      const pm = partnerMatchRef.current;
      closePeerConnection();
      roomIdRef.current = null;
      setPartner(null);
      setRoomState('lobby');
      sendWs({ type: 'leave_room' });
      if (activeEvent) sendWs({ type: 'join_event', eventId: activeEvent.id });
      openPostDateQuestionnaire(rId, p, pm);
    }
  }

  function toggleRandomLookingFor(val) {
    setRandomLookingFor((prev) => {
      let next;
      if (val === 'Anyone') {
        next = ['Anyone'];
      } else {
        const withoutAny = prev.filter((x) => x !== 'Anyone');
        if (withoutAny.includes(val)) {
          next = withoutAny.filter((x) => x !== val);
        } else {
          next = [...withoutAny, val];
        }
        if (next.length === 0) next = ['Anyone'];
      }
      randomLookingForRef.current = next;
      if (activeEventRef.current?.id === RANDOM_EVENT_ID) {
        sendWs({ type: 'random_video_update_prefs', lookingFor: next });
      }
      return next;
    });
  }

  function formatLookingForSummary(arr) {
    if (!arr || arr.length === 0 || arr.includes('Anyone')) return 'Anyone';
    return arr
      .map((v) => RANDOM_GENDER_FILTERS.find((f) => f.value === v)?.label || v)
      .join(', ');
  }

  async function startRandomVideo() {
    if (flags.randomVideoRoulette === false) {
      showToast('Random Video is currently paused by Site Admin.');
      return;
    }
    if (!user.subscription?.active) {
      try {
        const preview = await apiRequest('/api/video-events/use-free-preview', { method: 'POST' });
        if (preview.usedFreePreview) {
          showToast('Welcome to your 1 Free Preview Video Date! Upgrade anytime for unlimited Random Video & chat.');
        }
      } catch (err) {
        showToast(err.message);
        onGoToStore();
        return;
      }
    }
    const virtualEvt = {
      id: RANDOM_EVENT_ID,
      title: 'Random Video Roulette',
      subtitle: 'Instant 1-on-1 live video. Scroll up anytime for your next match.',
      theme: 'romance',
      status: 'LIVE NOW',
      isRandom: true
    };
    setActiveEvent(virtualEvt);
    activeEventRef.current = virtualEvt;
    setAiWarning('');
    setRandomElapsed(0);
    setRoomState('waiting');
    await startLocalMedia();
    sendWs({ type: 'join_event', eventId: RANDOM_EVENT_ID, lookingFor: randomLookingForRef.current });
    lastScrollNextAtRef.current = Date.now();
    sendWs({ type: 'random_video_next', lookingFor: randomLookingForRef.current });
  }

  function nextRandomMatch(overrideLookingFor) {
    const now = Date.now();
    if (now - lastScrollNextAtRef.current < 750) return;
    lastScrollNextAtRef.current = now;
    if (autoRequeueTimerRef.current) {
      clearTimeout(autoRequeueTimerRef.current);
      autoRequeueTimerRef.current = null;
    }
    setRandomSwipeAnimating(true);
    setTimeout(() => setRandomSwipeAnimating(false), 380);
    closePeerConnection();
    roomIdRef.current = null;
    setRoomId(null);
    setPartner(null);
    setPartnerMatch(null);
    setSparkSent(false);
    setMutualSpark(false);
    setVideoChatMessages([]);
    setVideoChatInput('');
    setRandomElapsed(0);
    setRoomState('waiting');
    sendWs({
      type: 'random_video_next',
      lookingFor: overrideLookingFor || randomLookingForRef.current
    });
  }

  function findNextMatch() {
    if (!activeEvent) return;
    if (activeEvent.id === RANDOM_EVENT_ID) {
      nextRandomMatch();
      return;
    }
    if (roomState === 'connected' && roomIdRef.current && partnerRef.current) {
      finishRoundAndRate();
      return;
    }
    setRoomState('waiting');
    setPartner(null);
    closePeerConnection();
    sendWs({ type: 'find_partner', eventId: activeEvent.id });
  }

  function leaveEvent() {
    if (autoRequeueTimerRef.current) {
      clearTimeout(autoRequeueTimerRef.current);
      autoRequeueTimerRef.current = null;
    }
    cleanupMediaAndRtc();
    setActiveEvent(null);
    setPartner(null);
    setRoomId(null);
    setAiWarning('');
    setRoomRoster([]);
    setVideoChatMessages([]);
    setVideoChatInput('');
    setRandomElapsed(0);
    setRoomState('idle');
    loadEvents();
  }

  function handleSendVideoChat(e) {
    e.preventDefault();
    if (!roomId || !videoChatInput.trim()) return;
    sendWs({ type: 'video_chat', roomId, text: videoChatInput.trim() });
    setVideoChatInput('');
  }

  function flagPartnerToAi() {
    if (!roomId) return;
    sendWs({
      type: 'ai_report_partner',
      roomId,
      reason: 'Inappropriate conduct or content reported during live Video Dating Event.'
    });
  }

  function toggleCam() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => (t.enabled = next));
    setCamEnabled(next);
  }

  function toggleMic() {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micEnabled;
    micEnabledRef.current = next;
    stream.getAudioTracks().forEach((t) => (t.enabled = next));
    setMicEnabled(next);
  }

  async function switchPhoneCamera() {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    const newStream = await startLocalMedia(nextFacing, true);
    if (pcRef.current) {
      const newVideoTrack = newStream.getVideoTracks()[0];
      const sender = pcRef.current.getSenders().find((s) => s.track && s.track.kind === 'video');
      if (sender && newVideoTrack) {
        await sender.replaceTrack(newVideoTrack);
      }
    }
  }

  function toggleUnmuteRemote() {
    const nextMuted = !remoteMuted;
    remoteMutedRef.current = nextMuted;
    setRemoteMuted(nextMuted);
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = nextMuted;
      remoteAudioRef.current.volume = 1.0;
      if (!nextMuted) {
        remoteAudioRef.current.play().catch(() => {});
      }
    }
  }

  function sendVideoReaction(emoji) {
    if (!roomId) return;
    sendWs({ type: 'video_reaction', roomId, emoji });
  }

  function sendSpark() {
    if (!roomId) return;
    setSparkSent(true);
    sendWs({ type: 'video_spark', roomId });
    showToast('Spark sent! If they spark back, you instantly match.');
  }

  async function handleCreateEvent(e) {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    try {
      await apiRequest('/api/video-events', {
        method: 'POST',
        body: JSON.stringify({
          title: newEventTitle,
          subtitle: newEventSubtitle,
          theme: newEventTheme,
          locationScope: newEventScope,
          startsAt: new Date(newEventStart).toISOString(),
          endsAt: new Date(newEventEnd).toISOString(),
          roundSeconds: 300,
          isGroupLounge: Boolean(newEventGroupMode),
          isDoubleDate: Boolean(newEventDoubleDate),
          vipCode: newEventVipCode.trim(),
          ticketTokens: Number(newEventTicketTokens) || 0
        })
      });
      setShowHostModal(false);
      setNewEventTitle('');
      setNewEventSubtitle('');
      setNewEventGroupMode(false);
      setNewEventDoubleDate(false);
      setNewEventVipCode('');
      setNewEventTicketTokens(0);
      loadEvents();
      showToast('AI-Verified Video Dating Event scheduled!');
    } catch (err) {
      showToast(err.message);
    }
  }

  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');
  const rmm = String(Math.floor(randomElapsed / 60)).padStart(2, '0');
  const rss = String(randomElapsed % 60).padStart(2, '0');

  if (activeEvent) {
    const isRandomMode = activeEvent.id === RANDOM_EVENT_ID;
    const showRelayImg = !remoteVideoReady && hasRelayFrame;
    const themeObj = EVENT_THEMES[activeEvent.theme] || EVENT_THEMES.romance;
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          background: (flags.videoRoomBackgrounds && activeBgPack?.bg) || themeObj.roomBg,
          borderRadius: 24,
          padding: 14,
          border: `1.5px solid ${themeObj.borderColor}`
        }}
      >
        {/* Event Header with Theme, From → To time & AI Safety Monitor badge */}
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="live-dot" />
              <span className="badge badge-rose">
                {isRandomMode ? (
                  <>
                    <Shuffle size={12} /> Random Video 24/7
                  </>
                ) : (
                  themeObj.label
                )}
              </span>
              <span className="badge badge-emerald">
                <ShieldCheck size={12} /> Safety Monitor Active
              </span>
              {activeEvent.sponsorName && flags.sponsoredVideoMixers && (
                <span className="badge badge-gold">Presented by {activeEvent.sponsorName}</span>
              )}
              {isRandomMode ? (
                <span className="badge badge-gold">
                  <Users size={12} /> {Math.max(randomOnline, 1)} Online
                </span>
              ) : (
                <span className="badge badge-gold">
                  <CalendarClock size={12} /> {getCountdownLabel(activeEvent.startsAt, activeEvent.endsAt, nowMs)}
                </span>
              )}
              {roomState === 'connected' && (
                <>
                  <span className="badge badge-purple">
                    <Clock size={12} /> {isRandomMode ? `Live: ${rmm}:${rss}` : `Round: ${mm}:${ss}`}
                  </span>
                  <span className={`badge ${rtcStatus === 'connected' || rtcStatus === 'relay' ? 'badge-emerald' : 'badge-purple'}`}>
                    {rtcStatus === 'connected'
                      ? 'HD P2P Video'
                      : rtcStatus === 'relay'
                      ? 'Live Relay Video'
                      : 'Connecting Video...'}
                  </span>
                </>
              )}
            </div>
            <h2 style={{ fontSize: '1.5rem', marginTop: 4 }}>{activeEvent.title}</h2>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              {isRandomMode ? (
                <>
                  Looking for: <strong>{formatLookingForSummary(randomLookingFor)}</strong> • Scroll up or press ↑ anytime for your next match
                </>
              ) : (
                <>
                  Event Hours: <strong>{formatTimeRange(activeEvent.startsAt, activeEvent.endsAt)}</strong> (auto-closes at end time)
                </>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {isRandomMode ? (
              <button className="btn btn-primary" onClick={() => nextRandomMatch()}>
                <ArrowUp size={15} /> Next Match
              </button>
            ) : (
              <button className="btn btn-primary" onClick={findNextMatch}>
                {roomState === 'connected' ? <ClipboardCheck size={15} /> : <RefreshCw size={15} />}{' '}
                {roomState === 'connected' ? 'End Date & Rate Match' : 'Find Match'}
              </button>
            )}
            <button className="btn btn-secondary" onClick={leaveEvent}>
              <PhoneOff size={15} /> Leave
            </button>
          </div>
        </div>

        {/* Inline Looking-For Filter Bar for Random Video */}
        {isRandomMode && (
          <div
            className="card"
            style={{
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              background: '#ffffff'
            }}
          >
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <SlidersHorizontal size={13} /> Looking for:
            </span>
            {RANDOM_GENDER_FILTERS.map((opt) => {
              const selected = randomLookingFor.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={`chip ${selected ? 'selected' : ''}`}
                  style={{ padding: '4px 10px', fontSize: '0.76rem' }}
                  onClick={() => toggleRandomLookingFor(opt.value)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {aiWarning && (
          <div
            className="card"
            style={{
              padding: '12px 16px',
              background: '#fff1f2',
              borderColor: '#fda4af',
              color: '#be123c',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.88rem',
              fontWeight: 600
            }}
          >
            <ShieldAlert size={18} /> {aiWarning}
          </div>
        )}

        {/* Live Theme Conversation Prompt & #3 In-Call Mini-Games */}
        {roomState === 'connected' && (
          <div
            className="card"
            style={{
              padding: '12px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              background: '#ffffff'
            }}
          >
            <div style={{ fontSize: '0.88rem', flex: 1, minWidth: 200 }}>
              {miniGameIdx >= 0 && flags.inCallMiniGames ? (
                <>
                  <span className="badge badge-purple" style={{ marginRight: 8 }}>
                    🎮 {MINI_GAMES[miniGameIdx % MINI_GAMES.length].game}
                  </span>
                  <strong>{MINI_GAMES[miniGameIdx % MINI_GAMES.length].prompt}</strong>
                </>
              ) : (
                <>
                  <span className="badge badge-gold" style={{ marginRight: 8 }}>💬 Icebreaker Prompt</span>
                  <strong>
                    {(THEME_PROMPTS[activeEvent.theme] || THEME_PROMPTS.romance)[
                      promptIdx % (THEME_PROMPTS[activeEvent.theme] || THEME_PROMPTS.romance).length
                    ]}
                  </strong>
                </>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setMiniGameIdx(-1);
                  setPromptIdx((i) => i + 1);
                }}
              >
                🎲 Prompt
              </button>
              {flags.inCallMiniGames && (
                <button
                  type="button"
                  className="btn btn-gold btn-sm"
                  onClick={() => setMiniGameIdx((i) => i + 1)}
                >
                  🎮 Mini-Game
                </button>
              )}
              {flags.blindVideoReveal && (
                <button
                  type="button"
                  className={`btn btn-sm ${blindMode ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setBlindMode((b) => !b)}
                >
                  {blindMode ? '👁️ Reveal Video' : '🙈 Blind Audio Mode'}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Video Stage */}
        {(syncPrompt && flags.watchListenTogether) && (
          <div className="soft-panel" style={{ background: '#f5f3ff', borderColor: '#ddd6fe', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ fontSize: '0.84rem' }}>
              <strong style={{ color: '#6d28d9' }}>{syncPrompt.title} ({syncPrompt.type}):</strong> {syncPrompt.prompt}
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={sendSyncPromptToRoom}>Next Prompt</button>
          </div>
        )}
        {flags.videoLiveCaptions && liveCaptionText && (
          <div style={{ background: 'rgba(15,23,42,0.88)', color: '#fff', padding: '8px 14px', borderRadius: 12, fontSize: '0.86rem', textAlign: 'center' }}>
            💬 {liveCaptionText}
          </div>
        )}
        {roomState === 'connected' && (flags.watchListenTogether || flags.videoLiveCaptions || flags.autoRotationQueue) && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            {flags.watchListenTogether && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={sendSyncPromptToRoom}>
                🎵 Watch / Prompt Together
              </button>
            )}
            {flags.videoLiveCaptions && (
              <button type="button" className={`btn btn-sm ${captionsOn ? 'btn-primary' : 'btn-secondary'}`} onClick={toggleLiveCaptions}>
                💬 {captionsOn ? 'Captions ON' : 'Live Captions'}
              </button>
            )}
            {flags.autoRotationQueue && (
              <label style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
                🔄 Auto-Rotate Next Round
              </label>
            )}
            {flags.videoRoomBackgrounds && (user.ownedVideoBgs || []).length > 0 && (
              <select
                style={{ width: 'auto', fontSize: '0.78rem', padding: '4px 8px' }}
                value={activeVideoBgId}
                onChange={(e) => setActiveVideoBgId(e.target.value)}
              >
                <option value="">🎬 Default Theme Bg</option>
                {(config?.videoBackgroundPacks || [])
                  .filter((b) => (user.ownedVideoBgs || []).includes(b.id))
                  .map((b) => (
                    <option key={b.id} value={b.id}>{b.icon} {b.name}</option>
                  ))}
              </select>
            )}
          </div>
        )}
        <div
          className="video-stage"
          onTouchStart={
            isRandomMode
              ? (e) => {
                  touchStartYRef.current = e.touches?.[0]?.clientY ?? null;
                }
              : undefined
          }
          onTouchEnd={
            isRandomMode
              ? (e) => {
                  if (touchStartYRef.current === null) return;
                  const endY = e.changedTouches?.[0]?.clientY ?? touchStartYRef.current;
                  const deltaY = touchStartYRef.current - endY;
                  touchStartYRef.current = null;
                  if (deltaY > 55) nextRandomMatch();
                }
              : undefined
          }
          onWheel={
            isRandomMode
              ? (e) => {
                  if (Math.abs(e.deltaY) > 40) nextRandomMatch();
                }
              : undefined
          }
          style={
            isRandomMode && randomSwipeAnimating
              ? { transform: 'translateY(-14px)', opacity: 0.65, transition: 'transform 0.25s ease, opacity 0.25s ease' }
              : isRandomMode
              ? { transform: 'translateY(0)', opacity: 1, transition: 'transform 0.25s ease, opacity 0.25s ease' }
              : undefined
          }
        >
          {floatingReactions.map((r) => (
            <div key={r.id} className="floating-reaction" style={{ left: `${r.left}%` }}>
              <span>{r.emoji.symbol}</span>
              <span style={{ fontSize: '0.72rem', background: 'rgba(31,22,38,0.85)', color: '#fff', padding: '3px 10px', borderRadius: 999 }}>
                {r.fromName}: {r.emoji.label}
              </span>
            </div>
          ))}

          {/* Local Camera (Picture-in-Picture corner on mobile!) */}
          <div className="video-tile video-tile-local-pip">
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              style={{
                filter: flags.videoRoomBackgrounds && activeBgPack?.videoFilter ? activeBgPack.videoFilter : 'none',
                opacity: audioVibeMode && flags.audioVibeCheck && !mutualSpark ? 0.08 : 1
              }}
            />
            <div className="video-label">
              <Camera size={14} color="#10b981" /> You (@{user.screenName}) {usingVirtualCam ? '• Virtual Cam' : ''}
            </div>
          </div>

          {/* Remote Partner Camera */}
          <div className="video-tile">
            {roomState === 'connected' && partner ? (
              <>
                <audio ref={remoteAudioRef} autoPlay playsInline />
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  muted
                  onLoadedData={() => {
                    if (remoteVideoRef.current && remoteVideoRef.current.videoWidth > 0) {
                      setRemoteVideoReady(true);
                    }
                  }}
                  onPlaying={() => {
                    if (remoteVideoRef.current && remoteVideoRef.current.videoWidth > 0) {
                      setRemoteVideoReady(true);
                    }
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter:
                      audioVibeMode && flags.audioVibeCheck && !mutualSpark
                        ? 'blur(28px) brightness(0.6)'
                        : blindMode && flags.blindVideoReveal
                        ? 'blur(22px)'
                        : 'none',
                    transition: 'filter 0.35s ease',
                    display: showRelayImg ? 'none' : 'block'
                  }}
                />
                {audioVibeMode && flags.audioVibeCheck && !mutualSpark && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      textAlign: 'center',
                      padding: 16,
                      pointerEvents: 'none'
                    }}
                  >
                    <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(225,29,72,0.85)', display: 'grid', placeItems: 'center', marginBottom: 10 }}>
                      <Mic size={28} color="#fff" />
                    </div>
                    <strong>2-Min Audio-Only Vibe Check</strong>
                    <span style={{ fontSize: '0.8rem', opacity: 0.9 }}>Zero camera pressure — tap Spark to unlock video!</span>
                  </div>
                )}
                <img
                  ref={remoteRelayImgRef}
                  alt={`@${partner.screenName} live camera`}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    filter: blindMode && flags.blindVideoReveal ? 'blur(22px)' : 'none',
                    transition: 'filter 0.35s ease',
                    display: showRelayImg ? 'block' : 'none'
                  }}
                />
                {!remoteVideoReady && !hasRelayFrame && (
                  <div style={{ position: 'absolute', textAlign: 'center', padding: 20 }}>
                    <Video size={34} color="#e11d48" style={{ marginBottom: 8 }} />
                    <div style={{ fontWeight: 700 }}>Connecting camera with @{partner.screenName}...</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Establishing encrypted live video stream
                    </div>
                  </div>
                )}
                {remoteMuted && (
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ position: 'absolute', top: 14, right: 14, zIndex: 10 }}
                    onClick={toggleUnmuteRemote}
                  >
                    <Volume2 size={15} /> Tap to Turn On Sound
                  </button>
                )}
                <div className="video-label">
                  <span className="live-dot" /> @{partner.screenName}, {partner.age}
                  {isRandomMode && partner.gender ? ` • ${partner.gender}` : ''} • {partner.location}
                </div>
                {isRandomMode && (
                  <button
                    type="button"
                    onClick={() => nextRandomMatch()}
                    className="btn btn-primary btn-sm"
                    style={{
                      position: 'absolute',
                      bottom: 14,
                      right: 14,
                      zIndex: 10,
                      boxShadow: '0 8px 20px rgba(0,0,0,0.32)'
                    }}
                  >
                    <ArrowUp size={14} /> Scroll up for Next
                  </button>
                )}
                {partnerMatch && (
                  <div className="match-pill-overlay">
                    <div className="match-pct">{partnerMatch.overall}%</div>
                    <div className="match-label">{partnerMatch.tier}</div>
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: 28, maxWidth: 380 }}>
                {isRandomMode ? (
                  <Shuffle size={42} color="#e11d48" style={{ marginBottom: 12 }} />
                ) : (
                  <Video size={42} color="#e11d48" style={{ marginBottom: 12 }} />
                )}
                <h3 style={{ marginBottom: 8 }}>
                  {roomState === 'waiting'
                    ? isRandomMode
                      ? `Searching for ${formatLookingForSummary(randomLookingFor)}...`
                      : 'Pairing you with a face-to-face match...'
                    : 'Ready for Face-to-Face Video Dating'}
                </h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 16 }}>
                  {roomState === 'waiting'
                    ? isRandomMode
                      ? 'Stay on camera — you will connect automatically as soon as a mutual match is waiting. Swipe up or tap Next Match anytime.'
                      : 'Waiting for another member in this event to click "Find Face-to-Face Match".'
                    : 'Click "Find Face-to-Face Match" above to be paired live on camera with another member in this event.'}
                </p>
                {roomState !== 'waiting' && (
                  <button className="btn btn-primary" onClick={findNextMatch}>
                    Find Face-to-Face Match Now
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Controls + AI Flag + Live Paid Emoji Reactions */}
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {flags.audioVibeCheck && (
              <button
                type="button"
                className={`btn btn-sm ${audioVibeMode ? 'btn-gold' : 'btn-secondary'}`}
                onClick={() => {
                  const next = !audioVibeMode;
                  setAudioVibeMode(next);
                  if (next && roomState === 'connected' && timeLeft > 120) setTimeLeft(120);
                  showToast(next ? 'Audio-Only Vibe Check ON (2-min, zero camera pressure).' : 'Cameras unlocked!');
                }}
              >
                <Mic size={14} /> {audioVibeMode ? 'Audio-Only ON' : '2-Min Audio Vibe'}
              </button>
            )}
            <button className={`btn ${camEnabled ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={toggleCam}>
              {camEnabled ? <Video size={15} /> : <VideoOff size={15} />}
              {camEnabled ? 'Camera On' : 'Camera Off'}
            </button>
            <button className={`btn ${micEnabled ? 'btn-secondary' : 'btn-primary'} btn-sm`} onClick={toggleMic}>
              {micEnabled ? <Mic size={15} /> : <MicOff size={15} />}
              {micEnabled ? 'Mic On' : 'Mic Muted'}
            </button>
            {roomState === 'connected' && (
              <button
                className={`btn ${remoteMuted ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                onClick={toggleUnmuteRemote}
              >
                {remoteMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                {remoteMuted ? 'Partner Sound Off (Tap)' : 'Partner Sound On'}
              </button>
            )}
            {!usingVirtualCam && (
              <button className="btn btn-secondary btn-sm" onClick={switchPhoneCamera} title="Switch Front / Back Camera">
                <SwitchCamera size={15} /> Flip Cam
              </button>
            )}
            {roomState === 'connected' && (
              <>
                {!isRandomMode && (
                  <button
                    className={`btn ${timeLeft <= 60 ? 'btn-gold' : 'btn-secondary'} btn-sm`}
                    onClick={handleExtendRound}
                    style={timeLeft <= 60 ? { fontWeight: 800, border: '2px solid #b45309' } : undefined}
                    title="Extend this live video date by 5 minutes for both of you"
                  >
                    +5 Mins (15 Tokens)
                  </button>
                )}
                <button
                  className={`btn ${mutualSpark ? 'btn-gold' : 'btn-primary'} btn-sm`}
                  onClick={sendSpark}
                  disabled={sparkSent && !mutualSpark}
                >
                  <Heart size={15} fill={sparkSent || mutualSpark ? '#fff' : 'none'} />
                  {mutualSpark ? 'Mutual Match! ★' : sparkSent ? 'Spark Sent!' : 'Send Spark ❤️'}
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={flagPartnerToAi}
                  style={{ borderColor: '#fda4af', color: '#be123c' }}
                  title="Immediately alert AI Safety Monitor and end room if content is inappropriate"
                >
                  <ShieldAlert size={15} /> Flag to AI
                </button>
              </>
            )}
          </div>

          {roomState === 'connected' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', color: '#b45309', fontWeight: 700 }}>
                LIVE VIDEO REACTIONS:
              </span>
              {(availablePaidEmojis.length > 0 ? availablePaidEmojis.slice(0, 6) : (config?.freeEmojis || []).slice(0, 5)).map((em) => (
                <button
                  key={em.id}
                  className="btn btn-secondary btn-sm"
                  onClick={() => sendVideoReaction(em)}
                  title={`Send ${em.label} live on screen`}
                >
                  {em.symbol}
                </button>
              ))}
              {availablePaidEmojis.length === 0 && (
                <button className="btn btn-gold btn-sm" onClick={onGoToStore}>
                  Unlock Paid Video FX
                </button>
              )}
            </div>
          )}
        </div>

        {/* Clean Tabbed Panel Below Video: Live Date Chat + People in Room */}
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn btn-sm ${roomPanelTab === 'chat' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setRoomPanelTab('chat')}
            >
              <MessageCircle size={14} /> Live Date Chat ({videoChatMessages.length})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${roomPanelTab === 'roster' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setRoomPanelTab('roster')}
            >
              <Users size={14} /> People in Room ({roomRoster.length})
            </button>
          </div>

          {roomPanelTab === 'chat' ? (
            roomState === 'connected' && partner ? (
              <>
                <div
                  style={{
                    maxHeight: 180,
                    minHeight: 84,
                    overflowY: 'auto',
                    background: '#fffafb',
                    border: '1px solid var(--border)',
                    borderRadius: 14,
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8
                  }}
                >
                  {videoChatMessages.length === 0 ? (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-soft)', textAlign: 'center', margin: 'auto 0' }}>
                      Say hi to @{partner.screenName} here if audio is quiet!
                    </div>
                  ) : (
                    videoChatMessages.map((m) => {
                      const isMe = m.fromUserId === user.id;
                      return (
                        <div
                          key={m.id}
                          className={`msg-bubble ${isMe ? 'me' : 'them'}`}
                          style={{ padding: '8px 13px', fontSize: '0.88rem' }}
                        >
                          <div style={{ fontSize: '0.7rem', opacity: 0.8, marginBottom: 2, fontWeight: 700 }}>
                            @{m.fromScreenName}
                          </div>
                          <div>{m.text}</div>
                        </div>
                      );
                    })
                  )}
                  <div ref={videoChatEndRef} />
                </div>

                <form onSubmit={handleSendVideoChat} style={{ display: 'flex', gap: 8 }}>
                  <input
                    placeholder={`Message @${partner.screenName}...`}
                    value={videoChatInput}
                    onChange={(e) => setVideoChatInput(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Send size={15} /> Send
                  </button>
                </form>
              </>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', padding: '8px 4px' }}>
                Connect with a partner (or tap <strong>People in Room</strong> to request a direct video date) to start live in-call chat.
              </div>
            )
          ) : (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {roomRoster.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Connecting to room roster...</div>
              ) : (
                roomRoster.map((member) => {
                  const isMe = member.id === user.id;
                  const statusLabel =
                    member.roomStatus === 'in_call'
                      ? 'On Video Date'
                      : member.roomStatus === 'waiting'
                      ? 'Waiting'
                      : 'In Lobby';
                  const statusBadge =
                    member.roomStatus === 'in_call'
                      ? 'badge-rose'
                      : member.roomStatus === 'waiting'
                      ? 'badge-gold'
                      : 'badge-emerald';
                  return (
                    <div
                      key={member.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '8px 12px',
                        borderRadius: 14,
                        background: isMe ? '#fff1f2' : 'var(--bg-subtle)',
                        border: isMe ? '1.5px solid #fecdd3' : '1px solid var(--border)'
                      }}
                    >
                      <img
                        src={member.photos?.[0] || 'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=120&q=80'}
                        alt={member.screenName}
                        style={{ width: 34, height: 34, borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, lineHeight: 1.2 }}>
                          @{member.screenName} {isMe ? '(You)' : ''}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-soft)' }}>
                          {member.age} • {member.location}
                        </div>
                      </div>
                      <span className={`badge ${statusBadge}`} style={{ fontSize: '0.68rem' }}>
                        {statusLabel}
                      </span>
                      {!isMe && member.roomStatus !== 'in_call' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: '5px 10px', fontSize: '0.74rem' }}
                          onClick={() => onRequestVideoDate?.(member.id, activeEvent.id)}
                        >
                          <Video size={12} /> Request
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Post-Speed-Date Questionnaire Modal */}
        {questionnaireTarget && (
          <div className="modal-backdrop">
            <form
              className="modal-card"
              style={{ maxWidth: 500 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitQuestionnaire}
            >
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <span className="badge badge-rose" style={{ marginBottom: 8 }}>
                  <ClipboardCheck size={13} /> POST-SPEED-DATE QUESTIONNAIRE
                </span>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
                  <img
                    src={
                      questionnaireTarget.partner?.photos?.[0] ||
                      'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80'
                    }
                    alt={questionnaireTarget.partner?.screenName}
                    style={{ width: 74, height: 74, borderRadius: '50%', objectFit: 'cover', border: '3px solid #e11d48' }}
                  />
                </div>
                <h3 style={{ fontSize: '1.4rem' }}>
                  How was your video date with @{questionnaireTarget.partner?.screenName}?
                </h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                  If you BOTH choose <strong>Yes, Connect</strong>, you&apos;ll unlock 1-on-1 Messages immediately!
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="field">
                  <label>1. Would you like to match &amp; connect with @{questionnaireTarget.partner?.screenName}?</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <button
                      type="button"
                      className={`btn ${qWantConnect === true ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setQWantConnect(true)}
                    >
                      💘 Yes, Connect!
                    </button>
                    <button
                      type="button"
                      className={`btn ${qWantConnect === false ? 'btn-gold' : 'btn-secondary'}`}
                      onClick={() => setQWantConnect(false)}
                    >
                      👋 Not a Match
                    </button>
                  </div>
                </div>

                <div className="field">
                  <label>2. Chemistry &amp; Conversation Rating ({qRating}/5 Stars)</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`btn btn-sm ${qRating >= n ? 'btn-gold' : 'btn-secondary'}`}
                        onClick={() => setQRating(n)}
                      >
                        <Star size={14} fill={qRating >= n ? '#fff' : 'none'} /> {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label>3. Did they feel authentic &amp; respectful?</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {['Yes', 'Somewhat', 'No'].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        className={`chip ${qRespectful === opt ? 'selected' : ''}`}
                        onClick={() => setQRespectful(opt)}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label>4. What stood out most? (Select any)</label>
                  <div className="chip-grid">
                    {POST_DATE_TAGS.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className={`chip ${qTags.includes(tag) ? 'selected' : ''}`}
                        onClick={() =>
                          setQTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]))
                        }
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label>5. Optional Private Note</label>
                  <input
                    placeholder="Anything you'd like to remember about this date?"
                    value={qNote}
                    onChange={(e) => setQNote(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setQuestionnaireTarget(null)}
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={qSubmitting || qWantConnect === null}
                  >
                    {qSubmitting ? 'Saving...' : 'Submit Questionnaire'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Mutual Speed-Date Match Celebration Modal */}
        {mutualMatchBanner && (
          <div className="modal-backdrop" onClick={() => setMutualMatchBanner(null)}>
            <div className="modal-card" style={{ maxWidth: 440, textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
              <span className="badge badge-emerald" style={{ marginBottom: 10 }}>
                💘 IT&apos;S A MUTUAL SPEED-DATE MATCH!
              </span>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                <img
                  src={
                    mutualMatchBanner.partner?.photos?.[0] ||
                    'https://images.unsplash.com/photo-1511367461989-f85a21fda167?auto=format&fit=crop&w=200&q=80'
                  }
                  alt={mutualMatchBanner.partner?.screenName}
                  style={{ width: 92, height: 92, borderRadius: '50%', objectFit: 'cover', border: '3px solid #059669' }}
                />
              </div>
              <h3 style={{ fontSize: '1.55rem', marginBottom: 6 }}>
                You &amp; @{mutualMatchBanner.partner?.screenName} Both Said YES!
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: 14 }}>
                You are now officially connected! Start chatting, send Paid Emojis, or plan your next date.
              </p>
              {flags.aiChemistryRecap && (
                <div className="soft-panel" style={{ textAlign: 'left', fontSize: '0.82rem', marginBottom: 16 }}>
                  <strong style={{ color: '#be123c' }}>Match Chemistry Recap:</strong>
                  <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
                    {mutualMatchBanner.matchPotential?.aiSummary ||
                      `Strong mutual spark with @${mutualMatchBanner.partner?.screenName}! Suggested first date: coffee & walk in ${mutualMatchBanner.partner?.location || 'your city'}.`}
                  </div>
                </div>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setMutualMatchBanner(null)}>
                  Keep Video Dating
                </button>
                <button
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={() => {
                    const p = mutualMatchBanner.partner;
                    setMutualMatchBanner(null);
                    leaveEvent();
                    onOpenChat?.(p);
                  }}
                >
                  <MessageCircle size={15} /> Start Chatting
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '1.9rem' }}>Video Dating Events</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            Scheduled face-to-face video rooms that auto-close on time and are actively protected by our AI Safety Monitor.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowHostModal(true)}>
          <Plus size={15} /> Host a Video Event
        </button>
      </div>

      {/* Random Video Roulette Launcher Card (Omegle-Style Swipe-Up Instant Video) */}
      {flags.randomVideoRoulette !== false && (
        <div
          ref={randomCardRef}
          className="card"
          style={{
            marginBottom: 18,
            padding: '20px 22px',
            background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 45%, #fef3c7 100%)',
            border: '1.5px solid #fda4af',
            display: 'flex',
            flexDirection: 'column',
            gap: 14
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
                <span className="badge badge-rose">
                  <span className="live-dot" /> LIVE 24/7 • RANDOM VIDEO
                </span>
                <span className="badge badge-gold">
                  <Users size={12} /> {randomOnline} Online Now
                </span>
                <span className="badge badge-emerald">
                  <ShieldCheck size={12} /> 19+ Safety Protected
                </span>
              </div>
              <h3 style={{ fontSize: '1.45rem', marginBottom: 4 }}>Random Video Roulette</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', maxWidth: 620 }}>
                Meet someone new face-to-face right now — pick who you want to meet and scroll up anytime for the next match. Mutual preferences only, with instant Spark to unlock Chat.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={startRandomVideo}
              style={{ whiteSpace: 'nowrap' }}
            >
              <Shuffle size={16} /> Start Random Video Now
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text)' }}>
              I&apos;m looking for:
            </div>
            <div className="chip-grid">
              {RANDOM_GENDER_FILTERS.map((opt) => {
                const selected = randomLookingFor.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`chip ${selected ? 'selected' : ''}`}
                    onClick={() => toggleRandomLookingFor(opt.value)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Social Proof & +50 Free Tokens Referral Promo */}
      <div
        className="card"
        style={{
          marginBottom: 16,
          padding: '14px 18px',
          background: 'linear-gradient(135deg, #fef3c7, #fff1f2)',
          borderColor: '#fde68a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Gift size={24} color="#d97706" />
          <div>
            <strong style={{ color: '#92400e', fontSize: '0.94rem' }}>
              Bring a Single Friend to Tonight&apos;s Video Mixer — You Both Get +50 Free Tokens!
            </strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Share your code <strong>{user.referralCode}</strong> •{' '}
              {!user.subscription?.active && (user.freeVideoDatesRemaining ?? 1) > 0
                ? '🎁 You also have 1 Free Preview Video Speed-Date ready!'
                : 'Unlimited Video Dating Events active with your membership.'}
            </div>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-gold btn-sm"
          onClick={() => {
            navigator.clipboard?.writeText(`${window.location.origin}/?ref=${user.referralCode || ''}`).catch(() => {});
            showToast(`Copied invite link (${user.referralCode})! Both of you earn +50 Free Tokens.`);
          }}
        >
          <Copy size={14} /> Copy Invite Link
        </button>
      </div>

      {/* AI Safety Monitor Banner */}
      <div
        className="card"
        style={{
          marginBottom: 20,
          padding: '14px 18px',
          background: 'linear-gradient(135deg, #ecfdf5, #ffffff)',
          borderColor: '#a7f3d0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <ShieldCheck size={24} color="#059669" />
          <div>
            <strong style={{ color: '#065f46', fontSize: '0.94rem' }}>Event Safety Monitor Active</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              All event listings, chats, and live video rooms are actively monitored to block explicit content, scams, and inappropriate behavior.
            </div>
          </div>
        </div>
        <span className="badge badge-emerald">24/7 Safety Protected</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 20 }}>
        {events.map((evt) => {
          const countdown = getCountdownLabel(evt.startsAt, evt.endsAt, nowMs);
          const isLive = evt.status === 'LIVE NOW' && countdown !== 'Event Closed';
          const isUpcoming = evt.status === 'UPCOMING';
          const themeObj = EVENT_THEMES[evt.theme] || EVENT_THEMES.romance;
          return (
            <div
              key={evt.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                opacity: isLive || isUpcoming ? 1 : 0.7,
                background: themeObj.cardBg,
                borderColor: themeObj.borderColor,
                position: 'relative',
                overflow: 'hidden'
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 14,
                  fontSize: '1.5rem',
                  opacity: 0.25,
                  pointerEvents: 'none'
                }}
              >
                {themeObj.watermark}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className={`badge ${isLive ? 'badge-rose' : isUpcoming ? 'badge-purple' : 'badge-gold'}`}>
                  {isLive && <span className="live-dot" />} {isLive ? 'LIVE NOW' : isUpcoming ? 'UPCOMING' : 'CLOSED'}
                </span>
                <span className="badge badge-emerald">
                  <ShieldCheck size={12} /> Safety Monitored
                </span>
                {evt.isGroupLounge && flags.groupIcebreakerLounges && (
                  <span className="badge badge-purple">👥 Group Lounge (4–6)</span>
                )}
                {evt.vipCode && flags.vipPrivateHostRooms && (
                  <span className="badge badge-gold">👑 VIP Private</span>
                )}
                {evt.isDoubleDate && flags.doubleDateMixer && (
                  <span className="badge badge-rose">👯 Double-Date (2+2)</span>
                )}
                {evt.ticketTokens > 0 && flags.ticketedVipMixers && (
                  <span className="badge badge-gold">🎟️ {evt.ticketTokens} 🪙 VIP Ticket</span>
                )}
                {isLive && (
                  <span style={{ fontSize: '0.8rem', color: 'var(--emerald)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Users size={13} /> {evt.liveOnline} online
                  </span>
                )}
              </div>

              <div>
                {evt.sponsorName && flags.sponsoredVideoMixers && (
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#b45309', marginBottom: 4 }}>
                    🤝 SPONSORED BY {evt.sponsorName.toUpperCase()} {evt.sponsorTagline ? `• ${evt.sponsorTagline}` : ''}
                  </div>
                )}
                <h3 style={{ fontSize: '1.3rem', marginBottom: 6 }}>{evt.title}</h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{evt.subtitle}</p>
              </div>

              {/* Event From → To Schedule Box */}
              <div className="soft-panel" style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--text)' }}>
                  <CalendarClock size={14} color="#e11d48" /> {formatTimeRange(evt.startsAt, evt.endsAt)}
                </div>
                <div style={{ color: isLive ? '#be123c' : 'var(--text-muted)', fontWeight: 600 }}>
                  {countdown} • Auto-closes when session ends
                </div>
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div>Scope: <strong style={{ color: 'var(--text)' }}>{evt.locationScope}</strong> • Ages {evt.ageRange}</div>
                <div>Round Length: <strong style={{ color: 'var(--text)' }}>{Math.round(evt.roundSeconds / 60)} min face-to-face</strong></div>
                <div>Host: {evt.host}</div>
                <div style={{ color: '#be123c', fontWeight: 700 }}>
                  {evt.rsvpCount || evt.liveOnline || 1} Singles RSVPed
                  {evt.rsvpRatio && (evt.rsvpRatio.women > 0 || evt.rsvpRatio.men > 0)
                    ? ` (Balanced ratio: ${evt.rsvpRatio.women}W / ${evt.rsvpRatio.men}M)`
                    : ''}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                {isUpcoming && (
                  <button
                    type="button"
                    className={`btn btn-sm ${evt.rsvpedByMe ? 'btn-gold' : 'btn-secondary'}`}
                    style={{ flex: 1 }}
                    onClick={() => handleToggleRsvp(evt)}
                  >
                    {evt.rsvpedByMe ? '✓ RSVPed — Going!' : "I'm Going (RSVP)"}
                  </button>
                )}
                <button
                  className={`btn ${isLive ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  disabled={!isLive}
                  onClick={() => {
                    const needsTicket = flags.ticketedVipMixers && evt.ticketTokens > 0 && !(user.purchasedTicketEventIds || []).includes(evt.id);
                    if (needsTicket) handleBuyTicket(evt);
                    else enterEvent(evt);
                  }}
                >
                  <Video size={16} />{' '}
                  {isLive
                    ? (flags.ticketedVipMixers && evt.ticketTokens > 0 && !(user.purchasedTicketEventIds || []).includes(evt.id)
                        ? `Buy Ticket (${evt.ticketTokens} Tokens)`
                        : 'Join Video Room')
                    : isUpcoming ? countdown : 'Event Closed'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* #48 Ticketed Live In-Person Singles Mixers ($25–$45 CAD) */}
      {flags.inPersonMixers && inPersonMixers.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ fontSize: '1.5rem' }}>🥂 Live In-Person 19+ Singles Mixers (Canada)</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Real-world verified 19+ mixers hosted by TalkDate City Ambassadors — instant check-in pass included.
              </p>
            </div>
            <span className="badge badge-gold">Verified 19+ Only</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {inPersonMixers.map((mix) => (
              <div key={mix.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10, background: 'linear-gradient(135deg, #fffbeb, #ffffff)', borderColor: '#fde68a' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                  <span className="badge badge-rose">📍 {mix.city}</span>
                  <span className="badge badge-gold">${mix.priceCad} CAD / {mix.priceTokens} 🪙</span>
                </div>
                {mix.sponsorName && (
                  <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#b45309' }}>🤝 Sponsored by {mix.sponsorName}</div>
                )}
                <h4 style={{ fontSize: '1.15rem' }}>{mix.title}</h4>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <div>🏛️ Venue: <strong>{mix.venue}</strong></div>
                  <div>🗓️ {mix.dateLabel}</div>
                  <div>🎟️ {mix.ticketsSold}/{mix.capacity} spots booked • Host: {mix.host}</div>
                </div>
                {mix.myTicketPass ? (
                  <div className="soft-panel" style={{ background: '#ecfdf5', borderColor: '#a7f3d0', color: '#065f46', fontWeight: 800, fontSize: '0.84rem', textAlign: 'center' }}>
                    ✓ Ticket Confirmed • Pass: <code>{mix.myTicketPass}</code>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                    <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => handleBuyInPersonTicket(mix, 'cad')}>
                      Buy Ticket (${mix.priceCad} CAD)
                    </button>
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => handleBuyInPersonTicket(mix, 'tokens')}>
                      {mix.priceTokens} 🪙
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {showHostModal && (
        <div className="modal-backdrop" onClick={() => setShowHostModal(false)}>
          <form className="modal-card" style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()} onSubmit={handleCreateEvent}>
            <h3 style={{ fontSize: '1.4rem', marginBottom: 6 }}>Host a Scheduled Video Dating Event</h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginBottom: 14 }}>
              Set the From → To times so the room auto-closes on schedule. All titles &amp; descriptions are checked by our AI Safety Monitor.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label>Event Title</label>
                <input
                  placeholder="e.g. Sunday Brunch & Deep Talks Mixer"
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label>Event Theme &amp; Room Atmosphere</label>
                <select value={newEventTheme} onChange={(e) => setNewEventTheme(e.target.value)}>
                  {Object.entries(EVENT_THEMES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Short Description</label>
                <input
                  placeholder="Who should join and what's the vibe?"
                  value={newEventSubtitle}
                  onChange={(e) => setNewEventSubtitle(e.target.value)}
                />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Start Time (From)</label>
                  <input
                    type="datetime-local"
                    value={newEventStart}
                    onChange={(e) => setNewEventStart(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label>End Time (Closes At)</label>
                  <input
                    type="datetime-local"
                    value={newEventEnd}
                    onChange={(e) => setNewEventEnd(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label>Location Scope</label>
                <input
                  value={newEventScope}
                  onChange={(e) => setNewEventScope(e.target.value)}
                />
              </div>
              {flags.groupIcebreakerLounges && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newEventGroupMode}
                    onChange={(e) => setNewEventGroupMode(e.target.checked)}
                    style={{ width: 16, height: 16 }}
                  />
                  👥 Group Video Icebreaker Lounge (4–6 people, lower pressure)
                </label>
              )}
              {flags.vipPrivateHostRooms && (
                <div className="field">
                  <label>👑 VIP Private Invite Code (optional — leave blank for public)</label>
                  <input
                    placeholder="e.g. TORONTOVIP26"
                    value={newEventVipCode}
                    onChange={(e) => setNewEventVipCode(e.target.value)}
                  />
                </div>
              )}
              {flags.ticketedVipMixers && (
                <div className="field">
                  <label>🎟️ VIP Ticket Price in Tokens (0 = Free for Members; Ambassadors earn 15%)</label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={newEventTicketTokens}
                    onChange={(e) => setNewEventTicketTokens(Number(e.target.value))}
                  />
                </div>
              )}
              {flags.doubleDateMixer && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', fontWeight: 600, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newEventDoubleDate}
                    onChange={(e) => setNewEventDoubleDate(e.target.checked)}
                    style={{ width: 16, height: 16 }}
                  />
                  👯 Double-Date Video Mixer (2 Friends + 2 Friends)
                </label>
              )}
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowHostModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                  Launch Event
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
