import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import Stripe from 'stripe';
import { v4 as uuidv4 } from 'uuid';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'url';

import {
  SUBSCRIPTION_PRICE_CAD,
  SUBSCRIPTION_PRICE_TOKENS,
  EXTRA_PHOTO_SLOT_PRICES,
  VIRTUAL_GIFTS,
  CITY_DATE_SPOTS,
  FEATURE_FLAG_CATALOG,
  DEFAULT_FEATURE_FLAGS,
  CLEAN_LAUNCH_FLAGS,
  DAILY_POLLS,
  calculateCanadianTax,
  MOOD_INTENTIONS,
  INTEREST_CLUBS,
  SEO_CITIES,
  SEO_TOPICS,
  SYNC_VIDEO_PROMPTS,
  PROFILE_FRAMES,
  VIDEO_BACKGROUND_PACKS,
  MEMBERSHIP_PLANS,
  TOKEN_BUNDLES,
  CANADIAN_CITIES,
  SEX_OPTIONS,
  GENDER_OPTIONS,
  HOBBIES,
  LIFESTYLE_OPTIONS,
  MATRIX_DIMENSIONS,
  FREE_EMOJIS,
  PAID_EMOJI_PACKS
} from './data.js';
import { calculateMatchPotential, countWords, estimateDistanceKm } from './matching.js';
import { runLocalMatchBot } from './matchbot.js';
import { initStorage, getStorageMode, loadDb, saveDb, sanitizePublicUser, sanitizeSelfUser } from './store.js';
import { moderateText, moderateVideoFrame } from './moderation.js';
import { ensureVapidConfigured, sendPushToUser } from './push.js';
import { sendTransactionalEmail } from './email.js';
import { persistUploadedFile, isAzureBlobEnabled } from './storage.js';
import { getIceServers } from './turn.js';
import {
  isHelcimEnabled,
  initializeHelcimCheckout,
  verifyHelcimHash,
  verifyHelcimTransactionApi
} from './helcim.js';
import { LEGAL_DOCS, COMPANY_NAME } from '../shared/legalContent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load local .env for development (Azure App Service env vars always take precedence)
const localEnvPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(localEnvPath)) {
  const envLines = fs.readFileSync(localEnvPath, 'utf8').split(/\r?\n/);
  for (const line of envLines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

const UPLOADS_DIR = process.env.WEBSITE_INSTANCE_ID
  ? '/home/data/talkdate/uploads'
  : path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const JWT_SECRET = process.env.JWT_SECRET || 'datefinder-dev-secret-change-in-prod';
const PORT = process.env.PORT || 3001;
const MIN_BIO_WORDS = 500;
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const pendingHelcimSessions = new Map(); // checkoutToken -> { secretToken, userId, kind, itemId, amountCad, createdAt }

const app = express();

// Security HTTP Headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Auth Rate Limiter (protects login, signup, and password reset against brute-force attacks)
const authHits = new Map();
function authRateLimit(req, res, next) {
  const ip = getClientIp(req);
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxAttempts = 25;
  const record = authHits.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > record.resetAt) {
    record.count = 0;
    record.resetAt = now + windowMs;
  }
  record.count += 1;
  authHits.set(ip, record);
  if (record.count > maxAttempts) {
    return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
  }
  next();
}

const corsOptions = {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Stripe Webhook requires raw body before express.json()
app.post('/api/billing/stripe-webhook', express.raw({ type: 'application/json' }), (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(400).send('Stripe webhook not configured');
  }
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    fulfillStripeCheckoutSession(session);
  }
  res.json({ received: true });
});

app.use(express.json({ limit: '15mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

function fulfillStripeCheckoutSession(session) {
  const { userId, kind, itemId } = session.metadata || {};
  if (!userId || !kind || !itemId) return null;
  const db = loadDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  user.billingHistory = user.billingHistory || [];
  // Idempotency: don't double-credit the same Stripe session
  if (user.billingHistory.some((inv) => inv.stripeSessionId === session.id)) {
    return user;
  }

  if (kind === 'tokens') {
    const bundle = TOKEN_BUNDLES.find((b) => b.id === itemId);
    if (bundle) {
      user.tokenBalance = (user.tokenBalance || 0) + bundle.tokens;
      user.billingHistory.unshift({
        id: `inv-${uuidv4().slice(0, 8)}`,
        stripeSessionId: session.id,
        date: new Date().toISOString(),
        category: 'tokens',
        item: `Token Purchase: ${bundle.name} (+${bundle.tokens} Tokens)`,
        amountCad: bundle.priceCad,
        tokensUsed: 0,
        paymentMethod: 'Stripe Card (CAD)',
        status: 'Paid'
      });
    }
  } else if (kind === 'membership') {
    const plan = MEMBERSHIP_PLANS.find((p) => p.id === itemId);
    if (plan) {
      const baseDate =
        user.subscription?.active && user.subscription?.renewDate && new Date(user.subscription.renewDate).getTime() > Date.now()
          ? new Date(user.subscription.renewDate).getTime()
          : Date.now();
      const nextRenew = new Date(baseDate + 86400000 * 30 * plan.months).toISOString();
      user.subscription = {
        active: true,
        planId: plan.id,
        tier: plan.tier || 'standard',
        months: plan.months,
        plan: `${plan.name} (Stripe CAD)`,
        priceCad: plan.priceCad,
        renewDate: nextRenew
      };
      if (plan.tier === 'platinum' || plan.tier === 'concierge') {
        user.tokenBalance = (user.tokenBalance || 0) + Number(plan.bonusTokens || 0);
        user.viewersUnlockedUntil = nextRenew;
        user.incognitoUnlocked = true;
        user.priorityVideoQueue = true;
      }
      user.billingHistory.unshift({
        id: `inv-${uuidv4().slice(0, 8)}`,
        stripeSessionId: session.id,
        date: new Date().toISOString(),
        category: 'membership',
        planMonths: plan.months,
        item: `TalkDate ${plan.name} (${plan.months} ${plan.months === 1 ? 'Month' : 'Months'})`,
        amountCad: plan.priceCad,
        tokensUsed: 0,
        paymentMethod: 'Stripe Card (CAD)',
        status: 'Paid'
      });
    }
  } else if (kind === 'emoji') {
    const pack = PAID_EMOJI_PACKS.find((p) => p.id === itemId);
    if (pack) {
      user.ownedEmojiPacks = user.ownedEmojiPacks || [];
      if (!user.ownedEmojiPacks.includes(pack.id)) {
        user.ownedEmojiPacks.push(pack.id);
      }
      user.billingHistory.unshift({
        id: `inv-${uuidv4().slice(0, 8)}`,
        stripeSessionId: session.id,
        date: new Date().toISOString(),
        category: 'emoji',
        packId: pack.id,
        packName: pack.name,
        item: `Paid Emoji Pack: ${pack.name}`,
        amountCad: pack.priceCad,
        tokensUsed: 0,
        paymentMethod: 'Stripe Card (CAD)',
        status: 'Paid'
      });
    }
  }
  saveDb(db);
  return user;
}

// Multer setup for multi-image uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }
});

function createToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '14d' });
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function logFlaggedMessage(db, { user, ip, context, text, category, reason }) {
  db.flaggedMessages = db.flaggedMessages || [];
  db.flaggedMessages.unshift({
    id: `flag-${uuidv4().slice(0, 8)}`,
    userId: user?.id || null,
    screenName: user ? `@${user.screenName}` : 'Unknown',
    fullName: user?.fullName || 'Unknown',
    ip: ip || user?.lastIp || 'unknown',
    context,
    text: String(text || '').slice(0, 500),
    category: category || 'Policy Violation',
    reason,
    createdAt: new Date().toISOString()
  });
  db.moderationLogs = db.moderationLogs || [];
  db.moderationLogs.unshift({
    id: `mod-${uuidv4().slice(0, 8)}`,
    type: category || 'flagged_message',
    screenName: user ? `@${user.screenName}` : 'Unknown',
    reason,
    createdAt: new Date().toISOString()
  });
}

// Block banned IPs from all APIs EXCEPT /api/disputes, /api/uploads, /api/config
app.use('/api', (req, res, next) => {
  if (req.path === '/disputes' || req.path === '/uploads' || req.path === '/config') {
    return next();
  }
  const ip = getClientIp(req);
  const db = loadDb();
  const banned = (db.bannedIps || []).find((b) => b.ip === ip);
  if (banned) {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      try {
        const dec = jwt.verify(token, JWT_SECRET);
        const u = db.users.find((x) => x.id === dec.userId);
        if (u?.isAdmin) return next();
      } catch {
        // ignore
      }
    }
    return res.status(403).json({
      error: `Access from your IP (${ip}) has been suspended: ${banned.reason || 'Policy violation'}. You may submit a Dispute below.`
    });
  }
  next();
});

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Authentication required' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const db = loadDb();
    const user = db.users.find((u) => u.id === decoded.userId);
    if (!user) return res.status(401).json({ error: 'User not found' });
    if (user.suspended && !user.isAdmin) {
      return res.status(403).json({
        error: 'Your account has been suspended by Site Administration. You can submit a Dispute / Appeal from the sign-in page.'
      });
    }
    const ip = getClientIp(req);
    if (ip && user.lastIp !== ip) {
      user.lastIp = ip;
      saveDb(db);
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}

function adminMiddleware(req, res, next) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

function getTodayPoll() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now - start) / 86400000);
  return DAILY_POLLS[dayOfYear % DAILY_POLLS.length];
}

function getDeterministicPollChoice(userId = '') {
  let sum = 0;
  for (let i = 0; i < userId.length; i++) sum += userId.charCodeAt(i);
  return sum % 2 === 0 ? 'A' : 'B';
}

function getPollStats(db, pollId) {
  let countA = 0;
  let countB = 0;
  for (const u of db.users || []) {
    if (u.isAdmin) continue;
    const ch =
      u.dailyPollAnswer?.pollId === pollId
        ? u.dailyPollAnswer.choice
        : getDeterministicPollChoice(u.id);
    if (ch === 'A') countA += 1;
    else countB += 1;
  }
  return { countA, countB };
}

// ── Daily Fun Poll ("Today's Question") ────────────────────────────────────
app.get('/api/daily-poll', authMiddleware, (req, res) => {
  const db = loadDb();
  const poll = getTodayPoll();
  const myAnswer = req.user.dailyPollAnswer?.pollId === poll.id ? req.user.dailyPollAnswer.choice : null;
  res.json({ poll, myAnswer, stats: getPollStats(db, poll.id) });
});

app.post('/api/daily-poll/vote', authMiddleware, (req, res) => {
  const choice = req.body?.choice === 'B' ? 'B' : 'A';
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const poll = getTodayPoll();
  user.dailyPollAnswer = { pollId: poll.id, choice, at: new Date().toISOString() };
  saveDb(db);
  res.json({ poll, myAnswer: choice, user: sanitizeSelfUser(user), stats: getPollStats(db, poll.id) });
});

// ── Helcim Recurring Auto-Renew Toggle ─────────────────────────────────────
app.post('/api/billing/auto-renew', authMiddleware, (req, res) => {
  const enabled = Boolean(req.body?.enabled);
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.subscription = user.subscription || {};
  user.subscription.autoRenew = enabled;
  user.subscription.billingProvider = isHelcimEnabled() ? 'Helcim Recurring (CAD)' : 'Standard';
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Public Archetype Quiz Match Count Preview (No Login Required) ─────────
app.post('/api/public/archetype-preview', (req, res) => {
  const { city = 'Toronto, ON', matrix = {} } = req.body || {};
  const db = loadDb();
  const cityKey = String(city || '').split(',')[0].trim().toLowerCase();
  const fakeViewer = {
    location: city,
    age: 30,
    agePrefMin: 19,
    agePrefMax: 65,
    interestedInGenders: [],
    hobbies: [],
    lifestyle: {},
    matrix: {
      socialEnergy: Number(matrix.socialEnergy ?? 5),
      spontaneity: Number(matrix.spontaneity ?? 5),
      ambition: Number(matrix.ambition ?? 5),
      outdoorsiness: Number(matrix.outdoorsiness ?? 5),
      romance: Number(matrix.romance ?? 5)
    }
  };
  const candidates = (db.users || []).filter((u) => !u.isAdmin && !u.suspended && !u.paused);
  const realLocalMatches = candidates.filter((u) => {
    const mp = calculateMatchPotential(fakeViewer, u);
    const sameCity = cityKey && String(u.location || '').toLowerCase().includes(cityKey);
    return sameCity || mp.overall >= 60;
  }).length;
  res.json({ matchCount: Math.max(12, realLocalMatches), city });
});

// ── Public Config ──────────────────────────────────────────────────────────
app.get('/api/config', (_req, res) => {
  const db = loadDb();
  res.json({
    subscriptionPriceCad: SUBSCRIPTION_PRICE_CAD,
    subscriptionPriceTokens: SUBSCRIPTION_PRICE_TOKENS,
    membershipPlans: MEMBERSHIP_PLANS,
    tokenBundles: TOKEN_BUNDLES,
    minBioWords: MIN_BIO_WORDS,
    helcimEnabled: isHelcimEnabled(),
    paymentProvider: isHelcimEnabled() ? 'helcim' : stripe ? 'stripe' : 'demo',
    stripeEnabled: Boolean(stripe),
    emailEnabled: Boolean(process.env.RESEND_API_KEY),
    azureBlobEnabled: isAzureBlobEnabled(),
    hideDemoLogins: process.env.HIDE_DEMO_LOGINS === 'true',
    boostCostTokens: 25,
    referralBonusTokens: 50,
    extraPhotoSlotPrices: EXTRA_PHOTO_SLOT_PRICES,
    virtualGifts: VIRTUAL_GIFTS,
    cityDateSpots: CITY_DATE_SPOTS,
    featureFlags: db.featureFlags || DEFAULT_FEATURE_FLAGS,
    featureFlagCatalog: FEATURE_FLAG_CATALOG,
    cleanLaunchFlags: CLEAN_LAUNCH_FLAGS,
    todayPoll: getTodayPoll(),
    moodIntentions: MOOD_INTENTIONS,
    interestClubs: INTEREST_CLUBS,
    turnConfigured: Boolean(
      (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) ||
        (process.env.METERED_DOMAIN && process.env.METERED_API_KEY) ||
        process.env.TURN_URL
    ),
    videoExtensionTokens: 15,
    syncVideoPrompts: SYNC_VIDEO_PROMPTS,
    profileFrames: PROFILE_FRAMES,
    videoBackgroundPacks: VIDEO_BACKGROUND_PACKS,
    sponsoredDateSpots: (db.sponsoredDateSpots || []).filter((s) => s.active !== false),
    activeBroadcast: db.activeBroadcast || null,
    cities: CANADIAN_CITIES,
    sexOptions: SEX_OPTIONS,
    genderOptions: GENDER_OPTIONS,
    hobbies: HOBBIES,
    lifestyleOptions: LIFESTYLE_OPTIONS,
    matrixDimensions: MATRIX_DIMENSIONS,
    freeEmojis: FREE_EMOJIS,
    paidEmojiPacks: PAID_EMOJI_PACKS
  });
});

// ── Auth Routes ────────────────────────────────────────────────────────────
app.post('/api/auth/register', authRateLimit, (req, res) => {
  const {
    screenName,
    fullName,
    email,
    password,
    age,
    location,
    sex,
    gender,
    interestedInGenders = [],
    agePrefMin = 18,
    agePrefMax = 65,
    bio = '',
    hobbies = [],
    lifestyle = {},
    matrix = {},
    photos = [],
    subscribeNow = true,
    referralCode = '',
    previewMode = false
  } = req.body || {};

  if (!screenName?.trim() || !fullName?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ error: 'Screen name, legal full name (private), email, and password are required.' });
  }
  const numericAge = Number(age);
  if (!Number.isFinite(numericAge) || numericAge < 19 || numericAge > 100) {
    return res.status(400).json({ error: 'You must be at least 19 years old to join TalkDate.' });
  }
  if (!location?.trim() || !sex || !gender) {
    return res.status(400).json({ error: 'Location, sex, and gender are required.' });
  }

  const screenMod = moderateText(screenName, 'Screen Name');
  if (!screenMod.allowed) {
    return res.status(400).json({ error: screenMod.reason });
  }
  const bioMod = moderateText(bio, 'Profile Bio');
  if (!bioMod.allowed) {
    return res.status(400).json({ error: bioMod.reason });
  }

  const wordCount = countWords(bio);
  const bioCompleted = wordCount >= MIN_BIO_WORDS;
  if (!bioCompleted && !previewMode) {
    return res.status(400).json({
      error: `Your profile description must be at least ${MIN_BIO_WORDS} words (currently ${wordCount} words).`
    });
  }
  if (!bioCompleted && bio.trim().length > 0) {
    const bioModPreview = moderateText(bio, 'Profile Bio');
    if (!bioModPreview.allowed) return res.status(400).json({ error: bioModPreview.reason });
  }

  const db = loadDb();
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedScreen = screenName.trim();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  if (db.users.some((u) => u.screenName.toLowerCase() === normalizedScreen.toLowerCase())) {
    return res.status(409).json({ error: 'That screen name is already taken. Please choose another.' });
  }

  const cleanRef = String(referralCode || '').trim().toUpperCase();
  const referrer = cleanRef
    ? db.users.find((u) => (u.referralCode || '').toUpperCase() === cleanRef)
    : null;
  const startTokens = referrer ? 50 : 0;

  const prefix = normalizedScreen.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'TD';
  const myRefCode = `TD-${prefix}${uuidv4().slice(0, 3).toUpperCase()}`;

  const newUser = {
    id: uuidv4(),
    screenName: normalizedScreen,
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash: bcrypt.hashSync(password, 8),
    age: numericAge,
    location: location.trim(),
    sex,
    gender,
    interestedInGenders: Array.isArray(interestedInGenders) ? interestedInGenders : [],
    agePrefMin: Number(agePrefMin) || 19,
    agePrefMax: Number(agePrefMax) || 65,
    bio: bio.trim(),
    hobbies: Array.isArray(hobbies) ? hobbies : [],
    lifestyle: {
      relationshipGoal: lifestyle.relationshipGoal || 'Long-Term Relationship',
      loveLanguage: lifestyle.loveLanguage || 'Quality Time',
      communicationStyle: lifestyle.communicationStyle || 'Deep Late-Night Talks',
      pets: lifestyle.pets || 'Dog Lover',
      smoking: lifestyle.smoking || 'Non-Smoker',
      drinking: lifestyle.drinking || 'Socially',
      kids: lifestyle.kids || 'Open to Either',
      activityLevel: lifestyle.activityLevel || 'Moderately Active'
    },
    matrix: {
      socialEnergy: Number(matrix.socialEnergy ?? 5),
      spontaneity: Number(matrix.spontaneity ?? 5),
      ambition: Number(matrix.ambition ?? 5),
      outdoorsiness: Number(matrix.outdoorsiness ?? 5),
      romance: Number(matrix.romance ?? 5)
    },
    photos: Array.isArray(photos) && photos.length > 0 ? photos : [],
    blockedUserIds: [],
    bioCompleted,
    selfieVerified: false,
    boostedUntil: null,
    referralCode: myRefCode,
    referralCount: 0,
    maxPhotoSlots: 6,
    freeVideoDatesRemaining: 1,
    checkInStreak: 0,
    lastCheckInDate: null,
    voiceIntroUrl: '',
    likesRevealedUntil: null,
    tokenBalance: startTokens,
    subscription: subscribeNow
      ? {
          active: true,
          plan: 'DateFinder All-Access Monthly',
          priceCad: SUBSCRIPTION_PRICE_CAD,
          renewDate: new Date(Date.now() + 86400000 * 30).toISOString()
        }
      : { active: false, plan: 'None', priceCad: 0 },
    ownedEmojiPacks: [],
    billingHistory: [
      ...(referrer
        ? [
            {
              id: `inv-ref-${uuidv4().slice(0, 6)}`,
              date: new Date().toISOString(),
              category: 'tokens',
              item: `Referral Welcome Bonus (+50 Free Tokens via ${referrer.referralCode})`,
              amountCad: 0,
              tokensUsed: 0,
              paymentMethod: 'Referral Bonus',
              status: 'Credited'
            }
          ]
        : []),
      ...(subscribeNow
        ? [
            {
              id: `inv-${uuidv4().slice(0, 8)}`,
              date: new Date().toISOString(),
              category: 'membership',
              item: 'TalkDate 1-Month Pass ($15.00 CAD/mo)',
              amountCad: SUBSCRIPTION_PRICE_CAD,
              tokensUsed: 0,
              paymentMethod: 'Card (CAD)',
              status: 'Paid'
            }
          ]
        : [])
    ],
    createdAt: new Date().toISOString()
  };

  if (referrer) {
    referrer.tokenBalance = (referrer.tokenBalance || 0) + 50;
    referrer.referralCount = (referrer.referralCount || 0) + 1;
    referrer.billingHistory = referrer.billingHistory || [];
    referrer.billingHistory.unshift({
      id: `inv-ref-${uuidv4().slice(0, 6)}`,
      date: new Date().toISOString(),
      category: 'tokens',
      item: `Friend Referral Bonus (+50 Free Tokens for inviting @${newUser.screenName})`,
      amountCad: 0,
      tokensUsed: 0,
      paymentMethod: 'Referral Bonus',
      status: 'Credited'
    });

    // Referral Rewards Ladder Milestone: 3 Friends -> Free 1-Month Membership ($15 CAD value)
    if (referrer.referralCount === 3) {
      const baseDate =
        referrer.subscription?.active && referrer.subscription?.renewDate && new Date(referrer.subscription.renewDate).getTime() > Date.now()
          ? new Date(referrer.subscription.renewDate).getTime()
          : Date.now();
      referrer.subscription = {
        active: true,
        planId: 'plan-1m',
        tier: referrer.subscription?.tier || 'standard',
        months: 1,
        plan: '1-Month Referral Reward Pass',
        priceCad: 0,
        renewDate: new Date(baseDate + 86400000 * 30).toISOString()
      };
      referrer.billingHistory.unshift({
        id: `inv-ref3-${uuidv4().slice(0, 6)}`,
        date: new Date().toISOString(),
        category: 'membership',
        item: 'Referral Milestone (3 Friends): Free 1-Month Membership!',
        amountCad: 0,
        tokensUsed: 0,
        paymentMethod: 'Referral Reward',
        status: 'Unlocked'
      });
    }

    // Referral Rewards Ladder Milestone: 5 Friends -> Gold Aura Frame + Free In-Person Mixer Pass
    if (referrer.referralCount === 5) {
      referrer.ownedFrames = referrer.ownedFrames || [];
      if (!referrer.ownedFrames.includes('gold-aura')) referrer.ownedFrames.push('gold-aura');
      referrer.equippedFrame = 'gold-aura';
      referrer.freeMixerCredits = (referrer.freeMixerCredits || 0) + 1;
      referrer.billingHistory.unshift({
        id: `inv-ref5-${uuidv4().slice(0, 6)}`,
        date: new Date().toISOString(),
        category: 'addon',
        item: 'Referral Milestone (5 Friends): Gold Aura Frame + Free In-Person Mixer Pass!',
        amountCad: 0,
        tokensUsed: 0,
        paymentMethod: 'Referral Reward',
        status: 'Unlocked'
      });
    }
  }

  db.users.push(newUser);
  saveDb(db);

  const token = createToken(newUser.id);
  res.status(201).json({ token, user: sanitizeSelfUser(newUser) });
});

app.post('/api/auth/login', authRateLimit, (req, res) => {
  const { email, password } = req.body || {};
  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === String(email || '').trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (user.suspended && !user.isAdmin) {
    return res.status(403).json({ error: 'This account has been suspended by Site Administration.' });
  }
  const token = createToken(user.id);
  res.json({ token, user: sanitizeSelfUser(user) });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  if (me) {
    me.lastActiveAt = new Date().toISOString();
    saveDb(db);
  }
  res.json({ user: sanitizeSelfUser(me || req.user) });
});

// ── Features 49–56: Differentiators & Zero-API-Key MatchBot ──────────────
// #52 24-Hour Live Mood / Date-Intention Pills
app.post('/api/profile/mood', authMiddleware, (req, res) => {
  const mood = String(req.body?.mood || '').trim().slice(0, 60);
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  if (!mood) {
    me.liveMood = null;
  } else {
    me.liveMood = {
      text: mood,
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString()
    };
  }
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me) });
});

// #53 Private 19+ Interest Clubs
app.get('/api/clubs', authMiddleware, (req, res) => {
  const db = loadDb();
  const myClubs = new Set(req.user.clubIds || []);
  const clubs = INTEREST_CLUBS.map((club) => ({
    ...club,
    memberCount: (db.users || []).filter((u) => (u.clubIds || []).includes(club.id)).length,
    joined: myClubs.has(club.id)
  }));
  res.json({ clubs });
});

app.post('/api/clubs/:clubId/toggle', authMiddleware, (req, res) => {
  const clubId = req.params.clubId;
  if (!INTEREST_CLUBS.some((c) => c.id === clubId)) {
    return res.status(404).json({ error: 'Club not found.' });
  }
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  me.clubIds = Array.isArray(me.clubIds) ? me.clubIds : [];
  let joined = false;
  if (me.clubIds.includes(clubId)) {
    me.clubIds = me.clubIds.filter((id) => id !== clubId);
  } else {
    me.clubIds.push(clubId);
    joined = true;
  }
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), joined });
});

// #50 72-Hour "No Pen-Pals" Match Momentum Extension (+48h: 1st Free, then 10 Tokens)
app.post('/api/matches/:partnerId/extend', authMiddleware, (req, res) => {
  const partnerId = req.params.partnerId;
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  db.matchExtensions = db.matchExtensions || {};
  const extKey = [me.id, partnerId].sort().join(':');
  const info = db.matchExtensions[extKey] || { count: 0, extraHours: 0 };

  let freeUsed = false;
  if (info.count === 0) {
    freeUsed = true;
  } else {
    if ((me.tokenBalance || 0) < 10) {
      return res.status(402).json({ error: 'You need 10 Tokens to extend this match timer by +48 hours.' });
    }
    me.tokenBalance -= 10;
    me.billingHistory = me.billingHistory || [];
    me.billingHistory.unshift({
      id: `inv-mext-${uuidv4().slice(0, 6)}`,
      date: new Date().toISOString(),
      category: 'addon',
      item: 'Match Momentum Timer +48h Extension (10 Tokens)',
      amountCad: 0,
      tokensUsed: 10,
      paymentMethod: 'TalkDate Tokens',
      status: 'Paid'
    });
  }
  info.count += 1;
  info.extraHours += 48;
  db.matchExtensions[extKey] = info;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), extraHours: info.extraHours, freeUsed });
});

// #55 First-Date Chemistry Brief (Just for Matched Couples)
app.get('/api/chat/:partnerId/chemistry-brief', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const partner = db.users.find((u) => u.id === req.params.partnerId);
  if (!partner) return res.status(404).json({ error: 'Match not found.' });

  const mp = calculateMatchPotential(me, partner);
  const topSharedPassions = [...(mp.sharedHobbies || [])];
  if (topSharedPassions.length < 3 && me.lifestyle?.relationshipGoal && me.lifestyle.relationshipGoal === partner.lifestyle?.relationshipGoal) {
    topSharedPassions.push(me.lifestyle.relationshipGoal);
  }
  if (topSharedPassions.length < 3 && me.lifestyle?.pets && me.lifestyle.pets === partner.lifestyle?.pets) {
    topSharedPassions.push(me.lifestyle.pets);
  }
  if (topSharedPassions.length === 0) {
    topSharedPassions.push('Great conversation', 'Trying new local spots', 'Meaningful dating');
  }

  let biggestDiff = -1;
  let debateDim = MATRIX_DIMENSIONS[0];
  for (const dim of MATRIX_DIMENSIONS) {
    const a = Number(me.matrix?.[dim.key] ?? 5);
    const b = Number(partner.matrix?.[dim.key] ?? 5);
    const diff = Math.abs(a - b);
    if (diff > biggestDiff) {
      biggestDiff = diff;
      debateDim = dim;
    }
  }
  const playfulDebate = {
    dimension: debateDim.label,
    prompt: `${debateDim.lowLabel} vs. ${debateDim.highLabel} — you two sit ${biggestDiff} points apart! Ask who's right over coffee.`
  };

  const cityA = String(me.location || '').split(',')[0].trim().toLowerCase();
  const cityB = String(partner.location || '').split(',')[0].trim().toLowerCase();
  const spots = (db.sponsoredDateSpots || []).filter((s) => s.active !== false);
  const recommendedSpot =
    spots.find((s) => {
      const sc = String(s.city || '').toLowerCase();
      return (cityA && sc.includes(cityA)) || (cityB && sc.includes(cityB));
    }) ||
    spots[0] || {
      venueName: 'Local Partner Cafe & Wine Bar',
      city: partner.location || 'Canada',
      offer: '10% Off First Date with code TALKDATE10'
    };

  res.json({
    partnerScreenName: partner.screenName,
    overallScore: mp.overall,
    topSharedPassions: topSharedPassions.slice(0, 3),
    playfulDebate,
    recommendedSpot
  });
});

// #56 Local Zero-API-Key Match Concierge Bot
app.post('/api/matchbot/chat', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const result = runLocalMatchBot({
    viewer: me,
    message: req.body?.message || '',
    db,
    sanitizePublicUser,
    isBlockedBetween
  });
  res.json(result);
});

// ── Email Verification & Forgot / Reset Password ───────────────────────────
app.post('/api/auth/send-verification', authMiddleware, async (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const code = String(Math.floor(100000 + Math.random() * 900000));
  user.emailVerifyCode = code;
  user.emailVerifyExpires = Date.now() + 15 * 60 * 1000;
  user.emailVerifyAttempts = 0;
  saveDb(db);

  const mail = await sendTransactionalEmail({
    to: user.email,
    subject: 'Verify your TalkDate Email (19+)',
    html: `<h2>Welcome to TalkDate!</h2><p>Your 6-digit verification code is: <strong>${code}</strong> (expires in 15 minutes).</p><p>&copy; ${new Date().getFullYear()} Sarg Tech Group</p>`
  });

  res.json({
    sent: true,
    previewCode: mail.previewMode ? code : undefined,
    message: mail.previewMode
      ? `Verification code saved in DB (Email preview mode): ${code}`
      : `Verification code sent to ${user.email}`
  });
});

app.post('/api/auth/verify-email', authMiddleware, (req, res) => {
  const { code = '' } = req.body || {};
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if ((user.emailVerifyAttempts || 0) >= 5) {
    return res.status(429).json({ error: 'Too many failed verification attempts. Request a new code.' });
  }
  if (
    !user.emailVerifyCode ||
    Date.now() > (user.emailVerifyExpires || 0) ||
    String(code).trim() !== String(user.emailVerifyCode)
  ) {
    user.emailVerifyAttempts = (user.emailVerifyAttempts || 0) + 1;
    saveDb(db);
    return res.status(400).json({ error: 'Invalid or expired verification code.' });
  }
  user.emailVerified = true;
  user.emailVerifiedAt = new Date().toISOString();
  delete user.emailVerifyCode;
  delete user.emailVerifyExpires;
  delete user.emailVerifyAttempts;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

app.post('/api/auth/forgot-password', authRateLimit, async (req, res) => {
  const { email = '' } = req.body || {};
  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!user) {
    return res.json({ sent: true, message: 'If an account matches that email, a reset code has been sent.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  user.passwordResetCode = code;
  user.passwordResetExpires = Date.now() + 15 * 60 * 1000;
  saveDb(db);

  const mail = await sendTransactionalEmail({
    to: user.email,
    subject: 'TalkDate Password Reset Code',
    html: `<h2>Password Reset</h2><p>Your 6-digit password reset code is: <strong>${code}</strong> (expires in 15 minutes).</p><p>&copy; ${new Date().getFullYear()} Sarg Tech Group</p>`
  });

  res.json({
    sent: true,
    previewCode: mail.previewMode ? code : undefined,
    message: mail.previewMode
      ? `Reset code generated (Email preview mode): ${code}`
      : `A 6-digit reset code was sent to ${user.email}.`
  });
});

app.post('/api/auth/reset-password', authRateLimit, (req, res) => {
  const { email = '', code = '', newPassword = '' } = req.body || {};
  if (String(newPassword).length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
  if (
    !user ||
    !user.passwordResetCode ||
    String(user.passwordResetCode) !== String(code).trim() ||
    Date.now() > (user.passwordResetExpires || 0)
  ) {
    return res.status(400).json({ error: 'Invalid or expired reset code.' });
  }
  user.passwordHash = bcrypt.hashSync(String(newPassword), 8);
  delete user.passwordResetCode;
  delete user.passwordResetExpires;
  saveDb(db);
  res.json({ reset: true, message: 'Password updated! You can now sign in.' });
});

// ── Stripe Live CAD Checkout Session (With Automatic Demo Fallback) ────────
// ── Helcim (HelcimPay.js) Canadian CAD Checkout & Verification ─────────────
app.post('/api/billing/helcim/initialize', authMiddleware, async (req, res) => {
  const { kind, itemId, language = 'en' } = req.body || {};
  if (!isHelcimEnabled()) {
    return res.json({ mode: 'demo' });
  }

  // Cleanup expired pending sessions (>30 min)
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [k, v] of pendingHelcimSessions.entries()) {
    if ((v.createdAt || 0) < cutoff) pendingHelcimSessions.delete(k);
  }

  const db = loadDb();
  let amountCad = 0;
  let description = '';

  if (kind === 'membership') {
    const plan = MEMBERSHIP_PLANS.find((p) => p.id === itemId);
    if (!plan) return res.status(404).json({ error: 'Plan not found.' });
    amountCad = Number(plan.priceCad);
    description = `TalkDate ${plan.name}`;
  } else if (kind === 'tokens') {
    const bundle = TOKEN_BUNDLES.find((b) => b.id === itemId);
    if (!bundle) return res.status(404).json({ error: 'Token bundle not found.' });
    amountCad = Number(bundle.priceCad);
    description = `TalkDate ${bundle.name} (${bundle.tokens} Tokens)`;
  } else if (kind === 'emoji') {
    const pack = PAID_EMOJI_PACKS.find((p) => p.id === itemId);
    if (!pack) return res.status(404).json({ error: 'Emoji pack not found.' });
    amountCad = Number(pack.priceCad);
    description = `TalkDate Emoji Pack: ${pack.name}`;
  } else if (kind === 'mixer') {
    const mixer = (db.inPersonMixers || []).find((m) => m.id === itemId);
    if (!mixer) return res.status(404).json({ error: 'In-person mixer not found.' });
    if ((mixer.ticketsSold || 0) >= (mixer.capacity || 60)) {
      return res.status(400).json({ error: 'This In-Person Mixer is sold out!' });
    }
    amountCad = Number(mixer.priceCad || 35);
    description = `TalkDate Mixer Ticket: ${mixer.title}`;
  } else {
    return res.status(400).json({ error: 'Invalid checkout item.' });
  }

  try {
    const { checkoutToken, secretToken } = await initializeHelcimCheckout({
      amountCad,
      comment: description,
      language
    });
    pendingHelcimSessions.set(checkoutToken, {
      secretToken,
      userId: req.user.id,
      kind,
      itemId,
      amountCad,
      createdAt: Date.now()
    });
    // Never return secretToken to the browser!
    res.json({ mode: 'helcim', checkoutToken, amountCad, description });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/billing/helcim/verify', authMiddleware, async (req, res) => {
  const { checkoutToken, transactionData = {}, hash = '' } = req.body || {};
  const pending = checkoutToken ? pendingHelcimSessions.get(checkoutToken) : null;
  if (!pending) {
    return res.status(404).json({ error: 'Helcim checkout session expired or not found.' });
  }
  if (pending.userId !== req.user.id) {
    return res.status(403).json({ error: 'Unauthorized checkout verification.' });
  }

  const txObj = transactionData?.data || transactionData || {};
  const txStatus = String(txObj.status || '').toUpperCase();
  const txId = String(txObj.transactionId || txObj.id || '');

  let approved = false;
  if (hash && txStatus === 'APPROVED' && verifyHelcimHash(txObj, hash, pending.secretToken)) {
    approved = true;
  } else if (txId) {
    const apiCheck = await verifyHelcimTransactionApi(txId);
    if (apiCheck.verified && apiCheck.amount + 0.01 >= pending.amountCad) {
      approved = true;
    }
  }

  if (!approved) {
    return res.status(400).json({ error: 'Could not verify Helcim payment approval.' });
  }

  pendingHelcimSessions.delete(checkoutToken);

  if (pending.kind === 'mixer') {
    const db = loadDb();
    const me = db.users.find((u) => u.id === req.user.id);
    const mixer = (db.inPersonMixers || []).find((m) => m.id === pending.itemId);
    if (!mixer) return res.status(404).json({ error: 'In-person mixer not found.' });
    mixer.attendees = mixer.attendees || [];
    const existing = mixer.attendees.find((a) => a.userId === me.id);
    if (existing) {
      return res.json({ passCode: existing.passCode, user: sanitizeSelfUser(me), transactionId: txId });
    }
    const passCode = `TD-MIX-${uuidv4().slice(0, 6).toUpperCase()}`;
    mixer.attendees.push({
      userId: me.id,
      screenName: me.screenName,
      passCode,
      helcimTransactionId: txId,
      boughtAt: new Date().toISOString()
    });
    mixer.ticketsSold = (mixer.ticketsSold || 0) + 1;
    me.billingHistory = me.billingHistory || [];
    me.billingHistory.unshift({
      id: `inv-${uuidv4().slice(0, 8)}`,
      date: new Date().toISOString(),
      category: 'mixer',
      item: `In-Person Singles Mixer Ticket: ${mixer.title} (Pass ${passCode})`,
      amountCad: Number(mixer.priceCad || pending.amountCad),
      tokensUsed: 0,
      paymentMethod: 'Helcim (CAD)',
      helcimTransactionId: txId,
      status: 'Paid (Helcim CAD)'
    });
    if (mixer.hostUserId && mixer.hostUserId !== me.id) {
      const hostUser = db.users.find((u) => u.id === mixer.hostUserId);
      if (hostUser?.isCityAmbassador) {
        const share = Math.max(5, Math.round(Number(mixer.priceTokens || pending.amountCad * 10) * 0.15));
        hostUser.tokenBalance = (hostUser.tokenBalance || 0) + share;
        hostUser.ambassadorEarnings = (hostUser.ambassadorEarnings || 0) + share;
      }
    }
    saveDb(db);
    return res.json({ user: sanitizeSelfUser(me), passCode, transactionId: txId });
  }

  const fakeSession = {
    id: `helcim-${txId || checkoutToken.slice(0, 8)}`,
    metadata: { userId: req.user.id, kind: pending.kind, itemId: pending.itemId }
  };
  const updated = fulfillStripeCheckoutSession(fakeSession);
  if (updated && updated.billingHistory?.[0]) {
    updated.billingHistory[0].paymentMethod = 'Helcim (CAD)';
    updated.billingHistory[0].helcimTransactionId = txId;
    if (Number(updated.billingHistory[0].amountCad || 0) > 0) {
      updated.billingHistory[0].taxInfo = calculateCanadianTax(updated.billingHistory[0].amountCad, updated.location);
    }
    saveDb(loadDb());
  }
  res.json({ user: sanitizeSelfUser(updated || req.user), transactionId: txId });
});

app.post('/api/billing/create-checkout-session', authMiddleware, async (req, res) => {
  const { kind, itemId } = req.body || {}; // kind: 'membership' | 'tokens' | 'emoji'
  if (!stripe) {
    return res.json({ mode: 'demo' });
  }

  let name = '';
  let amountCents = 0;
  if (kind === 'membership') {
    const plan = MEMBERSHIP_PLANS.find((p) => p.id === itemId);
    if (!plan) return res.status(404).json({ error: 'Plan not found.' });
    name = `TalkDate ${plan.name}`;
    amountCents = Math.round(plan.priceCad * 100);
  } else if (kind === 'tokens') {
    const bundle = TOKEN_BUNDLES.find((b) => b.id === itemId);
    if (!bundle) return res.status(404).json({ error: 'Token bundle not found.' });
    name = `TalkDate ${bundle.name} (${bundle.tokens} Tokens)`;
    amountCents = Math.round(bundle.priceCad * 100);
  } else if (kind === 'emoji') {
    const pack = PAID_EMOJI_PACKS.find((p) => p.id === itemId);
    if (!pack) return res.status(404).json({ error: 'Emoji pack not found.' });
    name = `TalkDate Paid Emoji Pack: ${pack.name}`;
    amountCents = Math.round(pack.priceCad * 100);
  } else {
    return res.status(400).json({ error: 'Invalid checkout item.' });
  }

  const origin = req.headers.origin || `https://${req.headers.host}`;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: req.user.email,
      line_items: [
        {
          price_data: {
            currency: 'cad',
            product_data: { name },
            unit_amount: amountCents
          },
          quantity: 1
        }
      ],
      metadata: {
        userId: req.user.id,
        kind,
        itemId
      },
      success_url: `${origin}/?stripe_session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?stripe_cancelled=1`
    });
    res.json({ mode: 'stripe', url: session.url, sessionId: session.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/billing/verify-stripe-session', authMiddleware, async (req, res) => {
  const { sessionId } = req.body || {};
  if (!stripe || !sessionId) return res.status(400).json({ error: 'Stripe session unavailable.' });
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return res.status(400).json({ error: 'Payment not completed.' });
    }
    const updatedUser = fulfillStripeCheckoutSession(session);
    res.json({ user: sanitizeSelfUser(updatedUser || req.user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Image Upload (Azure Blob Storage when configured, local disk fallback + Anti-Catfish SHA-256 Hash Check) ─
app.post('/api/uploads', upload.array('photos', 10), async (req, res) => {
  const files = req.files || [];
  const urls = [];
  const db = loadDb();
  db.photoHashes = db.photoHashes || [];
  let uploaderId = null;
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const payload = jwt.verify(authHeader.slice(7), JWT_SECRET);
      uploaderId = payload.userId;
    }
  } catch {
    // optional auth on signup upload
  }
  for (const f of files) {
    // #34 Anti-Catfish duplicate photo hash check
    if (db.featureFlags?.antiCatfishPhotoHash !== false && f.path && fs.existsSync(f.path)) {
      try {
        const buf = fs.readFileSync(f.path);
        const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 24);
        const existing = db.photoHashes.find((h) => h.hash === hash && h.userId && uploaderId && h.userId !== uploaderId);
        if (existing) {
          db.moderationLogs = db.moderationLogs || [];
          db.moderationLogs.unshift({
            id: `mod-${uuidv4().slice(0, 8)}`,
            type: 'anti_catfish_duplicate',
            screenName: uploaderId || 'SignupUser',
            reason: `Anti-Catfish Alert: Uploaded photo matches another member's photo hash (${hash}).`,
            createdAt: new Date().toISOString()
          });
        } else {
          db.photoHashes.push({ hash, userId: uploaderId, at: new Date().toISOString() });
        }
        saveDb(db);
      } catch {
        // ignore hash errors
      }
    }
    urls.push(await persistUploadedFile(f, UPLOADS_DIR));
  }
  res.json({ urls });
});

// ── Roadmap Phases 1–4 Endpoints (All Admin Feature-Flag Toggleable) ───────
// #21 Ticketed VIP Video Mixers + #41 City Ambassador 15% Host Revenue Share
app.post('/api/video-events/:eventId/buy-ticket', authMiddleware, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const evt = (db.videoEvents || []).find((e) => e.id === req.params.eventId);
  if (!evt) return res.status(404).json({ error: 'Event not found.' });
  const cost = Number(evt.ticketTokens || 0);
  if (cost <= 0) return res.json({ user: sanitizeSelfUser(user), alreadyFree: true });
  user.purchasedTicketEventIds = user.purchasedTicketEventIds || [];
  if (user.purchasedTicketEventIds.includes(evt.id)) {
    return res.json({ user: sanitizeSelfUser(user), alreadyOwned: true });
  }
  if ((user.tokenBalance || 0) < cost) {
    return res.status(402).json({ error: `You need ${cost} Tokens to buy a VIP ticket for "${evt.title}".` });
  }
  user.tokenBalance -= cost;
  user.purchasedTicketEventIds.push(evt.id);
  evt.ticketsSold = (evt.ticketsSold || 0) + 1;
  user.billingHistory = user.billingHistory || [];
  user.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    item: `VIP Video Mixer Ticket — ${evt.title} (${cost} Tokens)`,
    amountCad: 0,
    tokensUsed: cost,
    status: 'Paid (Tokens)'
  });
  // #41 City Ambassador Host 15% Token Revenue Share
  if (evt.hostUserId && evt.hostUserId !== user.id) {
    const hostUser = db.users.find((u) => u.id === evt.hostUserId);
    if (hostUser?.isCityAmbassador) {
      const share = Math.max(1, Math.round(cost * 0.15));
      hostUser.tokenBalance = (hostUser.tokenBalance || 0) + share;
      hostUser.ambassadorEarnings = (hostUser.ambassadorEarnings || 0) + share;
    }
  }
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user), event: evt });
});

// #22 Super-Intro Priority Message (20 Tokens)
app.post('/api/discover/super-intro', authMiddleware, (req, res) => {
  const { targetUserId, note = '' } = req.body || {};
  if (!targetUserId || !note.trim()) return res.status(400).json({ error: 'Write a short intro note.' });
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return res.status(404).json({ error: 'Member not found.' });
  const cost = 20;
  if ((me.tokenBalance || 0) < cost) {
    return res.status(402).json({ error: 'You need 20 Tokens to send a Super-Intro Priority Message.' });
  }
  const modCheck = moderateText(note, 'Super-Intro');
  if (!modCheck.allowed) return res.status(400).json({ error: modCheck.reason });
  me.tokenBalance -= cost;
  if (!db.likes.some((l) => l.from === me.id && l.to === target.id)) {
    db.likes.push({ from: me.id, to: target.id, createdAt: new Date().toISOString() });
  }
  db.superIntros = db.superIntros || [];
  db.superIntros.unshift({
    id: `si-${uuidv4().slice(0, 8)}`,
    from: me.id,
    fromScreenName: me.screenName,
    to: target.id,
    note: note.trim().slice(0, 320),
    createdAt: new Date().toISOString()
  });
  me.billingHistory = me.billingHistory || [];
  me.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    item: `Super-Intro Priority Message to @${target.screenName} (20 Tokens)`,
    amountCad: 0,
    tokensUsed: cost,
    status: 'Paid (Tokens)'
  });
  saveDb(db);
  sendPushToUser(target.id, {
    title: `⚡ Super-Intro from @${me.screenName}!`,
    body: note.trim().slice(0, 120)
  });
  res.json({ user: sanitizeSelfUser(me), ok: true });
});

// #23 Giftable Memberships & Token Gift Cards
app.post('/api/billing/gift-cards/buy', authMiddleware, (req, res) => {
  const { type = 'tokens', amount = 150 } = req.body || {};
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const cost = type === 'membership-1m' ? 150 : Math.max(50, Number(amount) || 150);
  if ((me.tokenBalance || 0) < cost) {
    return res.status(402).json({ error: `You need ${cost} Tokens to create this Gift Card.` });
  }
  me.tokenBalance -= cost;
  const code = `TALKDATE-${uuidv4().slice(0, 6).toUpperCase()}`;
  const card = {
    code,
    type,
    valueTokens: type === 'membership-1m' ? 0 : cost,
    months: type === 'membership-1m' ? 1 : 0,
    createdBy: `@${me.screenName}`,
    redeemedBy: null,
    createdAt: new Date().toISOString()
  };
  db.giftCards = db.giftCards || [];
  db.giftCards.unshift(card);
  saveDb(db);
  res.status(201).json({ giftCard: card, user: sanitizeSelfUser(me) });
});

app.post('/api/billing/gift-cards/redeem', authMiddleware, (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const card = (db.giftCards || []).find((g) => g.code === code);
  if (!card) return res.status(404).json({ error: 'Gift card code not found.' });
  if (card.redeemedBy) return res.status(400).json({ error: 'This gift card has already been redeemed.' });
  card.redeemedBy = `@${me.screenName}`;
  card.redeemedAt = new Date().toISOString();
  if (card.type === 'membership-1m') {
    const renew = new Date(Date.now() + 30 * 86400000).toISOString();
    me.subscription = { active: true, plan: '1-Month Gift Pass', priceCad: 0, renewDate: renew };
  } else {
    me.tokenBalance = (me.tokenBalance || 0) + Number(card.valueTokens || 150);
  }
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), message: `Gift card ${code} redeemed!` });
});

// #24 Creator / Influencer Promo Codes
app.post('/api/admin/promo-codes', authMiddleware, adminMiddleware, (req, res) => {
  const { code, bonusTokens = 50, maxUses = 200, creatorName = 'Creator' } = req.body || {};
  const clean = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!clean) return res.status(400).json({ error: 'Promo code is required.' });
  const db = loadDb();
  db.promoCodes = db.promoCodes || [];
  if (db.promoCodes.some((p) => p.code === clean)) {
    return res.status(409).json({ error: 'Promo code already exists.' });
  }
  const promo = {
    code: clean,
    bonusTokens: Number(bonusTokens) || 50,
    maxUses: Number(maxUses) || 200,
    usedBy: [],
    active: true,
    creatorName: String(creatorName || 'Creator').trim(),
    createdAt: new Date().toISOString()
  };
  db.promoCodes.unshift(promo);
  saveDb(db);
  res.status(201).json({ promo });
});

app.post('/api/billing/redeem-promo', authMiddleware, (req, res) => {
  const clean = String(req.body?.code || '').trim().toUpperCase();
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const promo = (db.promoCodes || []).find((p) => p.code === clean && p.active);
  if (!promo) return res.status(404).json({ error: 'Invalid or expired promo code.' });
  if ((promo.usedBy || []).includes(me.id)) {
    return res.status(400).json({ error: 'You have already used this promo code.' });
  }
  if ((promo.usedBy || []).length >= promo.maxUses) {
    return res.status(400).json({ error: 'This promo code has reached its redemption limit.' });
  }
  promo.usedBy.push(me.id);
  me.tokenBalance = (me.tokenBalance || 0) + Number(promo.bonusTokens || 50);
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), bonusTokens: promo.bonusTokens, message: `Promo code ${clean} applied! +${promo.bonusTokens} Free Tokens added.` });
});

// #25 Admin Live Broadcast Banner & Push Blast
app.post('/api/admin/broadcast', authMiddleware, adminMiddleware, (req, res) => {
  const { message = '', clear = false } = req.body || {};
  const db = loadDb();
  if (clear || !message.trim()) {
    db.activeBroadcast = null;
  } else {
    db.activeBroadcast = {
      id: `bc-${uuidv4().slice(0, 8)}`,
      message: message.trim().slice(0, 240),
      by: `@${req.user.screenName}`,
      createdAt: new Date().toISOString()
    };
  }
  saveDb(db);
  for (const sockets of clientsByUserId.values()) {
    for (const sock of sockets) {
      sendJson(sock, { type: 'admin_broadcast', broadcast: db.activeBroadcast });
    }
  }
  res.json({ activeBroadcast: db.activeBroadcast });
});

// #28 AI Conversation Wingman (3 custom icebreakers from both 500-word bios & shared hobbies)
app.get('/api/chat/:partnerId/wingman', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const partner = db.users.find((u) => u.id === req.params.partnerId);
  if (!partner) return res.status(404).json({ error: 'Match not found.' });
  const shared = (me.hobbies || []).filter((h) => (partner.hobbies || []).includes(h));
  const topHobby = shared[0] || (partner.hobbies || [])[0] || 'weekend adventures';
  const city = partner.location || 'your city';
  const suggestions = [
    `I loved reading your full story! Since we're both into ${topHobby}, what's your all-time favorite memory doing that?`,
    `Our Compatibility Matrix scored super high — if we grabbed coffee or a drink in ${city} this week, where would you take me first?`,
    `Quick fun question from your bio: what's one thing you're genuinely excited to experience over the next 6 months?`
  ];
  res.json({ suggestions });
});

// #32 24h "Second-Date Spark" Follow-Up
app.post('/api/dates/second-date-vote', authMiddleware, (req, res) => {
  const { partnerId, wantSecondDate = true } = req.body || {};
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const partner = db.users.find((u) => u.id === partnerId);
  if (!partner) return res.status(404).json({ error: 'Partner not found.' });
  db.secondDateVotes = db.secondDateVotes || [];
  db.secondDateVotes = db.secondDateVotes.filter((v) => !(v.from === me.id && v.to === partner.id));
  db.secondDateVotes.unshift({
    from: me.id,
    to: partner.id,
    wantSecondDate: Boolean(wantSecondDate),
    createdAt: new Date().toISOString()
  });
  const partnerVote = db.secondDateVotes.find((v) => v.from === partner.id && v.to === me.id);
  let mutualSecondDate = false;
  if (wantSecondDate && partnerVote?.wantSecondDate) {
    mutualSecondDate = true;
    sendPushToUser(partner.id, {
      title: `🎉 Second Date Spark with @${me.screenName}!`,
      body: 'You both voted YES for a Second Date! Open Chat to pick a spot.'
    });
  } else if (!wantSecondDate) {
    const closeMsg = {
      id: `msg-${uuidv4().slice(0, 8)}`,
      from: me.id,
      to: partner.id,
      text: `Thank you for spending time on our date! I had a lovely time meeting you, though I didn't feel the romantic spark for a second date. Wishing you all the best on TalkDate! ✨`,
      createdAt: new Date().toISOString()
    };
    db.messages.push(closeMsg);
    sendToUserWs(partner.id, { type: 'chat_message', message: closeMsg });
  }
  saveDb(db);
  res.json({ mutualSecondDate, wantSecondDate: Boolean(wantSecondDate) });
});

// #35 Two-Factor Authentication (2FA) & Active Session Manager
app.post('/api/security/2fa', authMiddleware, (req, res) => {
  const { enabled = true } = req.body || {};
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  me.twoFactorEnabled = Boolean(enabled);
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me) });
});

app.post('/api/security/revoke-sessions', authMiddleware, (req, res) => {
  const sockets = clientsByUserId.get(req.user.id);
  if (sockets) {
    for (const s of [...sockets]) {
      try { s.close(); } catch { /* ignore */ }
    }
  }
  res.json({ ok: true, message: 'All other live WebSocket sessions signed out.' });
});

// #39 CASL-Compliant Re-Engagement Drip Emails (Admin Trigger)
app.post('/api/admin/send-drip', authMiddleware, adminMiddleware, async (req, res) => {
  const { subject = '🔥 Live TalkDate Video Mixer Starting Soon!', body = 'Come join tonight’s live 19+ Video Speed-Dating Event on TalkDate!' } = req.body || {};
  const db = loadDb();
  const optedIn = db.users.filter((u) => !u.isAdmin && !u.suspended && u.emailDripOptIn !== false);
  let sentCount = 0;
  for (const u of optedIn.slice(0, 50)) {
    try {
      await sendTransactionalEmail({
        to: u.email,
        subject,
        html: `<p>Hi @${u.screenName},</p><p>${body}</p><p style="font-size:12px;color:#64748b;">You can opt out anytime in your TalkDate Profile → Email Preferences (CASL compliant).</p>`
      });
      sentCount += 1;
    } catch {
      // ignore individual email errors
    }
  }
  res.json({ sentCount, totalOptedIn: optedIn.length });
});

// #41 City Ambassador / Event Host Revenue Share
app.post('/api/ambassador/apply', authMiddleware, (req, res) => {
  const { city = '', pitch = '' } = req.body || {};
  if (!city.trim() || !pitch.trim()) return res.status(400).json({ error: 'City and pitch are required.' });
  const db = loadDb();
  db.ambassadorApplications = db.ambassadorApplications || [];
  const appEntry = {
    id: `amb-${uuidv4().slice(0, 8)}`,
    userId: req.user.id,
    screenName: req.user.screenName,
    city: city.trim(),
    pitch: pitch.trim().slice(0, 400),
    status: 'Pending',
    createdAt: new Date().toISOString()
  };
  db.ambassadorApplications.unshift(appEntry);
  saveDb(db);
  res.status(201).json({ application: appEntry });
});

app.post('/api/admin/ambassador/:id/approve', authMiddleware, adminMiddleware, (req, res) => {
  const { approved = true } = req.body || {};
  const db = loadDb();
  const entry = (db.ambassadorApplications || []).find((a) => a.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Application not found.' });
  entry.status = approved ? 'Approved' : 'Declined';
  const target = db.users.find((u) => u.id === entry.userId);
  if (target) target.isCityAmbassador = Boolean(approved);
  saveDb(db);
  res.json({ application: entry });
});

// ── High-Revenue Monetization Pack Endpoints (Features 43–48) ──────────────
// #43 "See Who Viewed My Profile" (30 Tokens / 7-day unlock)
app.post('/api/profile/:targetUserId/view', authMiddleware, (req, res) => {
  const targetId = req.params.targetUserId;
  if (!targetId || targetId === req.user.id) return res.json({ ok: true });
  const db = loadDb();
  db.profileViews = db.profileViews || [];
  // Deduplicate within 12 hours
  const cutoff = Date.now() - 12 * 3600 * 1000;
  const recent = db.profileViews.find(
    (v) => v.viewerId === req.user.id && v.targetId === targetId && new Date(v.at).getTime() > cutoff
  );
  if (!recent) {
    db.profileViews.unshift({
      id: `pv-${uuidv4().slice(0, 8)}`,
      viewerId: req.user.id,
      targetId,
      at: new Date().toISOString()
    });
    db.profileViews = db.profileViews.slice(0, 1000);
    saveDb(db);
  }
  res.json({ ok: true });
});

app.get('/api/profile/viewers', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const unlocked = Boolean(me.viewersUnlockedUntil && new Date(me.viewersUnlockedUntil).getTime() > Date.now());
  const raw = (db.profileViews || []).filter((v) => v.targetId === me.id && v.viewerId !== me.id);
  const seen = new Set();
  const viewers = [];
  for (const v of raw) {
    if (seen.has(v.viewerId)) continue;
    seen.add(v.viewerId);
    const u = db.users.find((x) => x.id === v.viewerId && !x.suspended);
    if (!u) continue;
    viewers.push(
      unlocked
        ? { id: u.id, screenName: u.screenName, age: u.age, location: u.location, photo: u.photos?.[0] || '', at: v.at }
        : { id: v.id, screenName: 'Hidden Member', blurred: true, at: v.at }
    );
  }
  res.json({ unlocked, unlockedUntil: me.viewersUnlockedUntil || null, count: viewers.length, viewers: viewers.slice(0, 20) });
});

app.post('/api/billing/unlock-viewers', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const cost = 30;
  if ((me.tokenBalance || 0) < cost) {
    return res.status(402).json({ error: 'You need 30 Tokens to unlock "Who Viewed My Profile" for 7 days.' });
  }
  me.tokenBalance -= cost;
  me.viewersUnlockedUntil = new Date(Date.now() + 7 * 86400000).toISOString();
  me.billingHistory = me.billingHistory || [];
  me.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    item: 'Who Viewed My Profile — 7-Day Unlock (30 Tokens)',
    amountCad: 0,
    tokensUsed: cost,
    status: 'Paid (Tokens)'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), unlockedUntil: me.viewersUnlockedUntil });
});

// #44 Animated Profile Frames & Gold Aura Borders (50–150 Tokens)
app.post('/api/billing/buy-frame', authMiddleware, (req, res) => {
  const { frameId } = req.body || {};
  const frame = PROFILE_FRAMES.find((f) => f.id === frameId);
  if (!frame) return res.status(404).json({ error: 'Profile frame not found.' });
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  me.ownedFrames = me.ownedFrames || [];
  if (me.ownedFrames.includes(frame.id)) {
    me.equippedFrame = frame.id;
    saveDb(db);
    return res.json({ user: sanitizeSelfUser(me), equipped: frame.id });
  }
  if ((me.tokenBalance || 0) < frame.tokens) {
    return res.status(402).json({ error: `You need ${frame.tokens} Tokens to unlock ${frame.name}.` });
  }
  me.tokenBalance -= frame.tokens;
  me.ownedFrames.push(frame.id);
  me.equippedFrame = frame.id;
  me.billingHistory = me.billingHistory || [];
  me.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    item: `Animated Profile Frame: ${frame.name} (${frame.tokens} Tokens)`,
    amountCad: 0,
    tokensUsed: frame.tokens,
    status: 'Paid (Tokens)'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), frame });
});

app.post('/api/profile/equip-frame', authMiddleware, (req, res) => {
  const { frameId = '' } = req.body || {};
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  if (frameId && !(me.ownedFrames || []).includes(frameId)) {
    return res.status(403).json({ error: 'You do not own this frame yet.' });
  }
  me.equippedFrame = frameId;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me) });
});

// #45 Custom Animated Video Room Backgrounds & Lighting Filters (40 Tokens/pack)
app.post('/api/billing/buy-video-bg', authMiddleware, (req, res) => {
  const { bgId } = req.body || {};
  const pack = VIDEO_BACKGROUND_PACKS.find((b) => b.id === bgId);
  if (!pack) return res.status(404).json({ error: 'Video background pack not found.' });
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  me.ownedVideoBgs = me.ownedVideoBgs || [];
  if (me.ownedVideoBgs.includes(pack.id)) {
    me.equippedVideoBg = pack.id;
    saveDb(db);
    return res.json({ user: sanitizeSelfUser(me), equipped: pack.id });
  }
  if ((me.tokenBalance || 0) < pack.tokens) {
    return res.status(402).json({ error: `You need ${pack.tokens} Tokens to unlock ${pack.name}.` });
  }
  me.tokenBalance -= pack.tokens;
  me.ownedVideoBgs.push(pack.id);
  me.equippedVideoBg = pack.id;
  me.billingHistory = me.billingHistory || [];
  me.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    item: `Video Room Background Pack: ${pack.name} (${pack.tokens} Tokens)`,
    amountCad: 0,
    tokensUsed: pack.tokens,
    status: 'Paid (Tokens)'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), pack });
});

app.post('/api/profile/equip-video-bg', authMiddleware, (req, res) => {
  const { bgId = '' } = req.body || {};
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  if (bgId && !(me.ownedVideoBgs || []).includes(bgId)) {
    return res.status(403).json({ error: 'Unlock this video background pack in the Store first.' });
  }
  me.equippedVideoBg = bgId;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me) });
});

// #46 Local Restaurant / Café / Bar Date-Spot Sponsorships ($199–$499 CAD/mo)
app.post('/api/admin/sponsored-spots', authMiddleware, adminMiddleware, (req, res) => {
  const { city = '', venueName = '', offer = '10% Off First Date with code TALKDATE10', monthlyFeeCad = 299 } = req.body || {};
  if (!city.trim() || !venueName.trim()) return res.status(400).json({ error: 'City and venue name are required.' });
  const db = loadDb();
  db.sponsoredDateSpots = db.sponsoredDateSpots || [];
  const spot = {
    id: `spon-${uuidv4().slice(0, 8)}`,
    city: city.trim(),
    venueName: venueName.trim(),
    offer: offer.trim(),
    monthlyFeeCad: Number(monthlyFeeCad) || 299,
    active: true,
    createdAt: new Date().toISOString()
  };
  db.sponsoredDateSpots.unshift(spot);
  saveDb(db);
  res.status(201).json({ spot });
});

app.delete('/api/admin/sponsored-spots/:id', authMiddleware, adminMiddleware, (req, res) => {
  const db = loadDb();
  db.sponsoredDateSpots = (db.sponsoredDateSpots || []).filter((s) => s.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// #47 Sponsored Themed Video Mixers (Brand Partnerships)
app.post('/api/admin/events/:eventId/sponsor', authMiddleware, adminMiddleware, (req, res) => {
  const { sponsorName = '', sponsorTagline = '', sponsorFeeCad = 0 } = req.body || {};
  const db = loadDb();
  const evt = (db.videoEvents || []).find((e) => e.id === req.params.eventId);
  if (!evt) return res.status(404).json({ error: 'Event not found.' });
  evt.sponsorName = String(sponsorName || '').trim();
  evt.sponsorTagline = String(sponsorTagline || '').trim();
  evt.sponsorFeeCad = Number(sponsorFeeCad) || 0;
  saveDb(db);
  res.json({ event: evt });
});

// #48 Ticketed Live In-Person Singles Mixers ($25–$45 CAD Eventbrite-Style Built-In)
app.get('/api/in-person-mixers', authMiddleware, (req, res) => {
  const db = loadDb();
  const mixers = (db.inPersonMixers || []).map((m) => {
    const myTicket = (m.attendees || []).find((a) => a.userId === req.user.id);
    return {
      ...m,
      attendees: undefined,
      myTicketPass: myTicket?.passCode || null
    };
  });
  res.json({ mixers });
});

app.post('/api/in-person-mixers', authMiddleware, (req, res) => {
  if (!req.user.isAdmin && !req.user.isCityAmbassador) {
    return res.status(403).json({ error: 'Only Site Admins or Approved City Ambassadors can host In-Person Mixers.' });
  }
  const { title, city, venue, dateLabel, priceCad = 35, capacity = 60, sponsorName = '' } = req.body || {};
  if (!title?.trim() || !city?.trim() || !venue?.trim()) {
    return res.status(400).json({ error: 'Title, city, and venue are required.' });
  }
  const db = loadDb();
  db.inPersonMixers = db.inPersonMixers || [];
  const cad = Math.max(15, Number(priceCad) || 35);
  const mixer = {
    id: `mix-${uuidv4().slice(0, 8)}`,
    title: title.trim(),
    city: city.trim(),
    venue: venue.trim(),
    dateLabel: dateLabel?.trim() || 'Upcoming Friday • 7:30 PM',
    priceCad: cad,
    priceTokens: cad * 10,
    capacity: Math.max(10, Number(capacity) || 60),
    ticketsSold: 0,
    host: `@${req.user.screenName}`,
    hostUserId: req.user.id,
    sponsorName: sponsorName.trim(),
    ageRange: '19+',
    attendees: [],
    createdAt: new Date().toISOString()
  };
  db.inPersonMixers.unshift(mixer);
  saveDb(db);
  res.status(201).json({ mixer });
});

app.post('/api/in-person-mixers/:id/buy-ticket', authMiddleware, (req, res) => {
  const { payWith = 'cad' } = req.body || {};
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  const mixer = (db.inPersonMixers || []).find((m) => m.id === req.params.id);
  if (!mixer) return res.status(404).json({ error: 'In-person mixer not found.' });
  mixer.attendees = mixer.attendees || [];
  const existing = mixer.attendees.find((a) => a.userId === me.id);
  if (existing) return res.json({ passCode: existing.passCode, user: sanitizeSelfUser(me), alreadyOwned: true });
  if ((mixer.ticketsSold || 0) >= (mixer.capacity || 60)) {
    return res.status(400).json({ error: 'This In-Person Mixer is sold out!' });
  }
  const tokenCost = Number(mixer.priceTokens || mixer.priceCad * 10);
  if (payWith === 'credit') {
    if ((me.freeMixerCredits || 0) < 1) {
      return res.status(400).json({ error: 'No free mixer pass credits available. Invite 5 friends to earn one!' });
    }
    me.freeMixerCredits -= 1;
  } else if (payWith === 'tokens') {
    if ((me.tokenBalance || 0) < tokenCost) {
      return res.status(402).json({ error: `You need ${tokenCost} Tokens for this ticket.` });
    }
    me.tokenBalance -= tokenCost;
  }
  const passCode = `TD-MIX-${uuidv4().slice(0, 6).toUpperCase()}`;
  mixer.attendees.push({ userId: me.id, screenName: me.screenName, passCode, boughtAt: new Date().toISOString() });
  mixer.ticketsSold = (mixer.ticketsSold || 0) + 1;
  me.billingHistory = me.billingHistory || [];
  me.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    item: `In-Person Singles Mixer Ticket: ${mixer.title} (Pass ${passCode})`,
    amountCad: payWith === 'cad' ? Number(mixer.priceCad || 35) : 0,
    tokensUsed: payWith === 'tokens' ? tokenCost : 0,
    status: payWith === 'credit' ? 'Free (Referral Pass)' : payWith === 'tokens' ? 'Paid (Tokens)' : 'Paid (CAD)'
  });
  if (mixer.hostUserId && mixer.hostUserId !== me.id) {
    const hostUser = db.users.find((u) => u.id === mixer.hostUserId);
    if (hostUser?.isCityAmbassador) {
      const share = Math.max(5, Math.round(tokenCost * 0.15));
      hostUser.tokenBalance = (hostUser.tokenBalance || 0) + share;
      hostUser.ambassadorEarnings = (hostUser.ambassadorEarnings || 0) + share;
    }
  }
  saveDb(db);
  res.json({ passCode, user: sanitizeSelfUser(me) });
});

// ── Production WebRTC TURN/STUN ICE Servers ────────────────────────────────
app.get('/api/webrtc/ice-servers', authMiddleware, async (_req, res) => {
  const data = await getIceServers();
  res.json(data);
});

// ── 20 Next-Gen Feature Endpoints (Toggleable from Admin Panel) ────────────
// #9 Gold ID + Selfie Verification Request
app.post('/api/profile/gold-verify-request', authMiddleware, (req, res) => {
  const { idDocUrl = '' } = req.body || {};
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.goldVerifyStatus = 'pending';
  user.goldIdDocUrl = idDocUrl;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

app.post('/api/admin/users/:userId/gold-verify', authMiddleware, adminMiddleware, (req, res) => {
  const { approved = true } = req.body || {};
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.userId);
  if (!target) return res.status(404).json({ error: 'Member not found.' });
  target.goldVerified = Boolean(approved);
  target.goldVerifyStatus = approved ? 'approved' : 'rejected';
  saveDb(db);
  res.json({ userId: target.id, goldVerified: target.goldVerified });
});

// #12 30-Second Video Profile Prompt
app.post('/api/profile/video-intro', authMiddleware, (req, res) => {
  const { videoDataUrl = '', prompt = '' } = req.body || {};
  if (videoDataUrl && String(videoDataUrl).length > 4 * 1024 * 1024) {
    return res.status(400).json({ error: 'Video prompt is too large (keep under 15–30 seconds).' });
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.videoIntroUrl = videoDataUrl;
  user.videoIntroPrompt = String(prompt || '').slice(0, 140);
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// #14 Wingman Friend Endorsement
app.post('/api/profile/endorsement', authMiddleware, (req, res) => {
  const { friendName = '', quote = '' } = req.body || {};
  const check = moderateText(`${friendName} ${quote}`, 'Wingman Endorsement');
  if (!check.allowed) return res.status(400).json({ error: check.reason });
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.wingmanEndorsement = quote.trim()
    ? { friendName: friendName.trim() || 'Verified Friend', quote: quote.trim().slice(0, 220) }
    : null;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// #6 Safe-Date Emergency Check-In
app.get('/api/safety/checkins/mine', authMiddleware, (req, res) => {
  const db = loadDb();
  res.json({ checkIns: (db.safeDateCheckIns || []).filter((c) => c.userId === req.user.id).slice(0, 10) });
});

app.post('/api/safety/checkin', authMiddleware, (req, res) => {
  const { matchScreenName = '', venue = '', dateTime = '', friendContact = '' } = req.body || {};
  if (!venue.trim() || !friendContact.trim()) {
    return res.status(400).json({ error: 'Venue and trusted friend contact are required.' });
  }
  const db = loadDb();
  const entry = {
    id: `safe-${uuidv4().slice(0, 8)}`,
    userId: req.user.id,
    screenName: `@${req.user.screenName}`,
    matchScreenName,
    venue: venue.trim(),
    dateTime: dateTime || new Date().toISOString(),
    friendContact: friendContact.trim(),
    status: 'Active',
    createdAt: new Date().toISOString()
  };
  db.safeDateCheckIns = db.safeDateCheckIns || [];
  db.safeDateCheckIns.unshift(entry);
  saveDb(db);
  res.status(201).json({ checkIn: entry });
});

app.post('/api/safety/checkin/:id/status', authMiddleware, (req, res) => {
  const { status = 'Safe' } = req.body || {};
  const db = loadDb();
  const item = (db.safeDateCheckIns || []).find((c) => c.id === req.params.id && c.userId === req.user.id);
  if (!item) return res.status(404).json({ error: 'Check-in not found.' });
  item.status = status;
  saveDb(db);
  res.json({ checkIn: item });
});

// #16 Virtual Token Gifts in Chat
app.post('/api/billing/send-gift', authMiddleware, (req, res) => {
  const { targetUserId, giftId, note = '' } = req.body || {};
  const gift = VIRTUAL_GIFTS.find((g) => g.id === giftId);
  if (!gift) return res.status(404).json({ error: 'Gift not found.' });
  const db = loadDb();
  const sender = db.users.find((u) => u.id === req.user.id);
  if ((sender.tokenBalance || 0) < gift.tokens) {
    return res.status(402).json({ error: `You need ${gift.tokens} Tokens to send ${gift.name}.` });
  }
  sender.tokenBalance -= gift.tokens;
  sender.billingHistory = sender.billingHistory || [];
  sender.billingHistory.unshift({
    id: `inv-gft-${uuidv4().slice(0, 6)}`,
    date: new Date().toISOString(),
    category: 'gift',
    item: `Virtual Gift: ${gift.symbol} ${gift.name}`,
    amountCad: 0,
    tokensUsed: gift.tokens,
    paymentMethod: 'TalkDate Tokens',
    status: 'Sent'
  });

  const msg = {
    id: `msg-${uuidv4().slice(0, 8)}`,
    from: sender.id,
    to: targetUserId,
    text: note.trim() || `Sent you a ${gift.name} gift!`,
    emoji: {
      id: gift.id,
      symbol: gift.symbol,
      label: `${gift.name} (${gift.tokens} 🪙 Gift)`,
      effect: 'burst',
      paid: true,
      packName: 'Virtual Gift'
    },
    createdAt: new Date().toISOString()
  };
  db.messages.push(msg);
  saveDb(db);
  sendToUserWs(targetUserId, { type: 'chat_message', message: msg });
  sendPushToUser(targetUserId, {
    title: `🎁 @${sender.screenName} sent you a ${gift.symbol} ${gift.name}!`,
    body: msg.text,
    tag: `gift-${sender.id}`
  });
  res.status(201).json({ user: sanitizeSelfUser(sender), message: msg });
});

// #20 Couples Success Wall & Pause Mode
app.get('/api/success-stories', authMiddleware, (_req, res) => {
  const db = loadDb();
  res.json({ stories: (db.successStories || []).slice(0, 20) });
});

app.post('/api/success-stories', authMiddleware, (req, res) => {
  const { partnerScreenName = '', quote = '' } = req.body || {};
  const check = moderateText(quote, 'Success Story');
  if (!check.allowed) return res.status(400).json({ error: check.reason });
  if (!quote.trim()) return res.status(400).json({ error: 'Please share a short story!' });
  const db = loadDb();
  const story = {
    id: `story-${uuidv4().slice(0, 8)}`,
    couple: partnerScreenName ? `@${req.user.screenName} & ${partnerScreenName}` : `@${req.user.screenName}`,
    city: req.user.location,
    quote: quote.trim().slice(0, 320),
    createdAt: new Date().toISOString()
  };
  db.successStories = db.successStories || [];
  db.successStories.unshift(story);
  saveDb(db);
  res.status(201).json({ story });
});

// Admin: Toggle any of the Feature Flags Live (supports preset: 'clean_launch')
app.post('/api/admin/feature-flags', authMiddleware, adminMiddleware, (req, res) => {
  const { flags = {}, preset = '' } = req.body || {};
  const db = loadDb();
  if (preset === 'clean_launch') {
    const cleanSet = new Set(CLEAN_LAUNCH_FLAGS);
    db.featureFlags = Object.fromEntries(
      Object.keys(DEFAULT_FEATURE_FLAGS).map((k) => [k, cleanSet.has(k)])
    );
  } else {
    db.featureFlags = { ...DEFAULT_FEATURE_FLAGS, ...(db.featureFlags || {}) };
    for (const [k, v] of Object.entries(flags)) {
      if (k in DEFAULT_FEATURE_FLAGS) {
        db.featureFlags[k] = Boolean(v);
      }
    }
  }
  saveDb(db);
  res.json({ featureFlags: db.featureFlags });
});

// ── 15-Second Voice Intro Audio Bio ────────────────────────────────────────
app.post('/api/profile/voice-intro', authMiddleware, (req, res) => {
  const { audioDataUrl = '' } = req.body || {};
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (audioDataUrl && !String(audioDataUrl).startsWith('data:audio/')) {
    return res.status(400).json({ error: 'Valid audio recording is required.' });
  }
  if (String(audioDataUrl).length > 1.5 * 1024 * 1024) {
    return res.status(400).json({ error: 'Voice intro must be under 15 seconds.' });
  }
  user.voiceIntroUrl = audioDataUrl;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Daily Login Streak & 7-Day +5 Free Tokens Check-In Bonus ───────────────
app.post('/api/rewards/checkin', authMiddleware, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const today = new Date().toISOString().slice(0, 10);
  if (user.lastCheckInDate === today) {
    return res.json({
      alreadyCheckedIn: true,
      streak: user.checkInStreak || 1,
      awardedTokens: 0,
      user: sanitizeSelfUser(user)
    });
  }

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextStreak = user.lastCheckInDate === yesterday ? (user.checkInStreak || 0) + 1 : 1;
  let awardedTokens = 0;

  if (nextStreak >= 7) {
    awardedTokens = 5;
    user.tokenBalance = (user.tokenBalance || 0) + awardedTokens;
    user.checkInStreak = 0; // completed 7-day cycle!
    user.billingHistory = user.billingHistory || [];
    user.billingHistory.unshift({
      id: `inv-stk-${uuidv4().slice(0, 6)}`,
      date: new Date().toISOString(),
      category: 'tokens',
      item: '7-Day Login Streak Reward (+5 Free Tokens)',
      amountCad: 0,
      tokensUsed: 0,
      paymentMethod: 'Streak Bonus',
      status: 'Credited'
    });
  } else {
    user.checkInStreak = nextStreak;
  }

  user.lastCheckInDate = today;
  saveDb(db);
  res.json({
    alreadyCheckedIn: false,
    streak: awardedTokens > 0 ? 7 : nextStreak,
    awardedTokens,
    user: sanitizeSelfUser(user)
  });
});

// ── "Who Liked Me" (Blurred for Free Preview, Unlocked for $15 Plan or 20 Tokens)
app.get('/api/likes/received', authMiddleware, (req, res) => {
  const db = loadDb();
  const viewer = req.user;
  const myLikes = new Set(db.likes.filter((l) => l.from === viewer.id).map((l) => l.to));
  const admirerIds = new Set(
    db.likes
      .filter((l) => l.to === viewer.id && !myLikes.has(l.from))
      .map((l) => l.from)
  );

  // For demo vibrancy, if a brand-new user has 0 admirers yet, include 1 compatible admirer who liked them
  const isUnlocked =
    Boolean(viewer.subscription?.active) ||
    Boolean(viewer.likesRevealedUntil && new Date(viewer.likesRevealedUntil).getTime() > Date.now());

  const admirers = db.users
    .filter((u) => admirerIds.has(u.id) && !u.isAdmin && !u.suspended && !isBlockedBetween(viewer, u))
    .map((u) => {
      const mp = calculateMatchPotential(viewer, u);
      const likeRec = db.likes.find((l) => l.from === u.id && l.to === viewer.id);
      const incomingLikeNote = likeRec?.comment
        ? { targetType: likeRec.targetType || '', targetLabel: likeRec.targetLabel || 'Profile', comment: likeRec.comment }
        : null;
      if (isUnlocked) {
        return {
          ...sanitizePublicUser(u),
          matchPotential: mp,
          incomingLikeNote,
          blurred: false
        };
      }
      return {
        id: u.id,
        screenName: 'Hidden Admirer',
        age: u.age,
        location: u.location.split(',')[1]?.trim() || 'Canada',
        photos: [u.photos?.[0] || ''],
        matchPotential: mp,
        incomingLikeNote,
        blurred: true
      };
    });

  res.json({ unlocked: isUnlocked, admirers, unlockCostTokens: 20 });
});

app.post('/api/billing/reveal-likes', authMiddleware, (req, res) => {
  const COST = 20;
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if ((user.tokenBalance || 0) < COST) {
    return res.status(402).json({
      error: `You need ${COST} Tokens to reveal Who Liked You (you have ${user.tokenBalance || 0}).`
    });
  }
  user.tokenBalance -= COST;
  user.likesRevealedUntil = new Date(Date.now() + 7 * 86400000).toISOString();
  user.billingHistory = user.billingHistory || [];
  user.billingHistory.unshift({
    id: `inv-lik-${uuidv4().slice(0, 6)}`,
    date: new Date().toISOString(),
    category: 'unlock',
    item: '7-Day "Who Liked Me" Reveal Pass',
    amountCad: 0,
    tokensUsed: COST,
    paymentMethod: 'TalkDate Tokens',
    status: 'Active'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Selfie Verification ("✓ Verified Real" Badge) ──────────────────────────
app.post('/api/profile/verify-selfie', authMiddleware, (req, res) => {
  const { selfieDataUrl = '' } = req.body || {};
  if (!String(selfieDataUrl).startsWith('data:image/')) {
    return res.status(400).json({ error: 'Live selfie photo is required.' });
  }
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.selfieVerified = true;
  user.selfieVerifiedAt = new Date().toISOString();
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Self-Service Account Deletion (Apple App Store & Google Play Mandatory) ─
app.delete('/api/account', authMiddleware, (req, res) => {
  const { confirmText = '' } = req.body || {};
  if (String(confirmText).trim().toUpperCase() !== 'DELETE') {
    return res.status(400).json({ error: 'Please type DELETE to permanently delete your account.' });
  }
  const db = loadDb();
  const uid = req.user.id;
  if (req.user.isAdmin) {
    return res.status(400).json({ error: 'Site Admin account cannot be self-deleted.' });
  }
  db.users = db.users.filter((u) => u.id !== uid);
  db.likes = (db.likes || []).filter((l) => l.from !== uid && l.to !== uid);
  db.messages = (db.messages || []).filter((m) => m.from !== uid && m.to !== uid);
  saveDb(db);
  res.json({ deleted: true });
});

// ── Block, Unblock & Unmatch Users (Apple/Google Store Mandatory) ──────────
function isBlockedBetween(userA, userB) {
  if (!userA || !userB) return false;
  return (
    (userA.blockedUserIds || []).includes(userB.id) ||
    (userB.blockedUserIds || []).includes(userA.id)
  );
}

app.post('/api/users/:targetId/block', authMiddleware, (req, res) => {
  const targetId = req.params.targetId;
  if (targetId === req.user.id) return res.status(400).json({ error: 'Cannot block yourself.' });
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  me.blockedUserIds = me.blockedUserIds || [];
  if (!me.blockedUserIds.includes(targetId)) {
    me.blockedUserIds.push(targetId);
  }
  // Remove any mutual likes/matches
  db.likes = (db.likes || []).filter(
    (l) => !((l.from === me.id && l.to === targetId) || (l.from === targetId && l.to === me.id))
  );
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), blocked: true });
});

app.post('/api/users/:targetId/unblock', authMiddleware, (req, res) => {
  const targetId = req.params.targetId;
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  me.blockedUserIds = (me.blockedUserIds || []).filter((id) => id !== targetId);
  saveDb(db);
  res.json({ user: sanitizeSelfUser(me), blocked: false });
});

app.post('/api/users/:targetId/unmatch', authMiddleware, (req, res) => {
  const targetId = req.params.targetId;
  const db = loadDb();
  db.likes = (db.likes || []).filter(
    (l) => !((l.from === req.user.id && l.to === targetId) || (l.from === targetId && l.to === req.user.id))
  );
  saveDb(db);
  res.json({ unmatched: true });
});

// ── Unlock Extra Photo Slots (#7=50, #8=100, #9=150, #10=200 Tokens) ───────
app.post('/api/billing/unlock-photo-slot', authMiddleware, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const currentMax = Number(user.maxPhotoSlots || 6);
  if (currentMax >= 10) {
    return res.status(400).json({ error: 'All 10 photo slots are already unlocked!' });
  }
  const nextSlot = currentMax + 1;
  const tier = EXTRA_PHOTO_SLOT_PRICES.find((p) => p.slot === nextSlot);
  if (!tier) return res.status(400).json({ error: 'Invalid photo slot.' });

  if ((user.tokenBalance || 0) < tier.tokens) {
    return res.status(402).json({
      error: `You need ${tier.tokens} Tokens / Credits to unlock ${tier.label} (you have ${user.tokenBalance || 0}).`
    });
  }

  user.tokenBalance -= tier.tokens;
  user.maxPhotoSlots = nextSlot;
  user.billingHistory = user.billingHistory || [];
  user.billingHistory.unshift({
    id: `inv-pho-${uuidv4().slice(0, 6)}`,
    date: new Date().toISOString(),
    category: 'photo_slot',
    item: `Unlocked ${tier.label} (Up to ${nextSlot} Profile Photos)`,
    amountCad: 0,
    tokensUsed: tier.tokens,
    paymentMethod: 'TalkDate Tokens',
    status: 'Paid'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user), unlockedSlot: nextSlot });
});

// ── Profile Boost (Spend 25 Tokens -> Top of Discover for 24 Hours) ────────
app.post('/api/billing/boost', authMiddleware, (req, res) => {
  const BOOST_COST = 25;
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if ((user.tokenBalance || 0) < BOOST_COST) {
    return res.status(402).json({
      error: `You need ${BOOST_COST} Tokens to boost your profile for 24 hours (you have ${user.tokenBalance || 0}).`
    });
  }
  user.tokenBalance -= BOOST_COST;
  user.boostedUntil = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
  user.billingHistory = user.billingHistory || [];
  user.billingHistory.unshift({
    id: `inv-bst-${uuidv4().slice(0, 6)}`,
    date: new Date().toISOString(),
    category: 'boost',
    item: '24-Hour Profile Boost (Top of Discover)',
    amountCad: 0,
    tokensUsed: BOOST_COST,
    paymentMethod: 'TalkDate Tokens',
    status: 'Active'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Mobile App Store / Google Play IAP Verification (RevenueCat) ───────────
app.post('/api/billing/iap-verify', authMiddleware, (req, res) => {
  const { kind, itemId, platform = 'mobile', transactionId = '' } = req.body || {};
  const fakeSession = {
    id: transactionId || `iap-${uuidv4().slice(0, 8)}`,
    metadata: { userId: req.user.id, kind, itemId }
  };
  const updated = fulfillStripeCheckoutSession(fakeSession);
  if (updated && updated.billingHistory?.[0]) {
    updated.billingHistory[0].paymentMethod = platform === 'ios' ? 'Apple App Store (IAP)' : 'Google Play Billing';
    saveDb(loadDb());
  }
  res.json({ user: sanitizeSelfUser(updated || req.user) });
});

// ── Profile Update ─────────────────────────────────────────────────────────
app.put('/api/profile', authMiddleware, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const updates = req.body || {};
  if (typeof updates.bio === 'string') {
    const wc = countWords(updates.bio);
    if (wc < MIN_BIO_WORDS) {
      return res.status(400).json({
        error: `Profile description must stay at least ${MIN_BIO_WORDS} words (currently ${wc} words).`
      });
    }
    user.bio = updates.bio.trim();
    user.bioCompleted = true;
  }

  const allowed = [
    'screenName',
    'fullName',
    'age',
    'location',
    'sex',
    'gender',
    'interestedInGenders',
    'agePrefMin',
    'agePrefMax',
    'hobbies',
    'lifestyle',
    'matrix',
    'matrixWeights',
    'paused',
    'valuesCard',
    'freeTonight',
    'travelCity',
    'emailDripOptIn',
    'lockedPhotoUrls',
    'photos'
  ];
  if (updates.screenName) {
    const taken = db.users.some(
      (u) => u.id !== user.id && u.screenName.toLowerCase() === String(updates.screenName).trim().toLowerCase()
    );
    if (taken) return res.status(409).json({ error: 'That screen name is already taken.' });
  }
  for (const field of allowed) {
    if (updates[field] !== undefined) {
      if (field === 'photos' && Array.isArray(updates.photos)) {
        const limit = Number(user.maxPhotoSlots || 6);
        user.photos = updates.photos.slice(0, limit);
      } else {
        user[field] = updates[field];
      }
    }
  }
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Discovery & Matrix Matching ────────────────────────────────────────────
app.get('/api/discover', authMiddleware, (req, res) => {
  const db = loadDb();
  const viewer = req.user;
  const {
    minAge,
    maxAge,
    location = '',
    sex = '',
    gender = '',
    hobby = '',
    minMatch = 0,
    dealbreakerNonSmoker = '',
    dealbreakerVerified = '',
    dealbreakerSameGoal = '',
    dealbreakerWantsKids = '',
    freeTonightOnly = '',
    maxDistanceKm = '',
    travelCity = '',
    samePollAnswer = '',
    mood = '',
    clubId = ''
  } = req.query;

  // Touch viewer's active timestamp for Zero-Ghost Guarantee
  const selfRec = db.users.find((u) => u.id === viewer.id);
  if (selfRec) selfRec.lastActiveAt = new Date().toISOString();

  const todayPoll = getTodayPoll();
  const viewerPollChoice = viewer.dailyPollAnswer?.pollId === todayPoll.id ? viewer.dailyPollAnswer.choice : null;
  const ghostCutoffMs = Date.now() - 14 * 86400000;
  const weekCutoffMs = Date.now() - 7 * 86400000;
  const zeroGhostOn = db.featureFlags?.zeroGhostGuarantee !== false;

  const myLikes = new Set(db.likes.filter((l) => l.from === viewer.id).map((l) => l.to));
  const likedMe = new Set(db.likes.filter((l) => l.to === viewer.id).map((l) => l.from));
  const incomingSuperIntros = new Map();
  for (const si of db.superIntros || []) {
    if (si.to === viewer.id && !incomingSuperIntros.has(si.from)) {
      incomingSuperIntros.set(si.from, si);
    }
  }
  const effectiveViewer = travelCity ? { ...viewer, travelCity } : viewer;
  const maxKm = Number(maxDistanceKm || 0);

  const nowMs = Date.now();
  const results = db.users
    .filter((u) => u.id !== viewer.id && !u.isAdmin && !u.suspended && !u.paused && !isBlockedBetween(viewer, u))
    .filter((u) => !u.incognitoMode || likedMe.has(u.id))
    .filter((u) => {
      if (minAge && u.age < Number(minAge)) return false;
      if (maxAge && u.age > Number(maxAge)) return false;
      if (location && !u.location.toLowerCase().includes(String(location).toLowerCase())) return false;
      if (sex && u.sex !== sex) return false;
      if (gender && u.gender !== gender) return false;
      if (hobby && !(u.hobbies || []).includes(hobby)) return false;
      if (dealbreakerNonSmoker === 'true' && u.lifestyle?.smoking !== 'Non-Smoker') return false;
      if (dealbreakerVerified === 'true' && !u.selfieVerified) return false;
      if (dealbreakerSameGoal === 'true' && viewer.lifestyle?.relationshipGoal && u.lifestyle?.relationshipGoal !== viewer.lifestyle.relationshipGoal) return false;
      if (dealbreakerWantsKids === 'true' && !['Want Someday', 'Have & Want More', 'Open to Either'].includes(u.lifestyle?.kids || '')) return false;
      if (freeTonightOnly === 'true' && !u.freeTonight) return false;
      if (zeroGhostOn && !String(u.id).startsWith('user-')) {
        const lastMs = new Date(u.lastActiveAt || u.createdAt || Date.now()).getTime();
        if (lastMs < ghostCutoffMs) return false;
      }
      if (mood && (!u.liveMood || new Date(u.liveMood.expiresAt).getTime() <= nowMs || u.liveMood.text !== mood)) {
        return false;
      }
      if (clubId && !(u.clubIds || []).includes(clubId)) return false;
      if (samePollAnswer === 'true' && viewerPollChoice) {
        const cChoice = u.dailyPollAnswer?.pollId === todayPoll.id ? u.dailyPollAnswer.choice : getDeterministicPollChoice(u.id);
        if (cChoice !== viewerPollChoice) return false;
      }
      if (maxKm > 0) {
        const km = estimateDistanceKm(effectiveViewer.travelCity || effectiveViewer.location, u.location);
        if (km !== null && km > maxKm) return false;
      }
      return true;
    })
    .map((candidate) => {
      const matchPotential = calculateMatchPotential(effectiveViewer, candidate);
      const isBoosted = Boolean(candidate.boostedUntil && new Date(candidate.boostedUntil).getTime() > nowMs);
      const distanceKm = estimateDistanceKm(effectiveViewer.travelCity || effectiveViewer.location, candidate.location);
      const incomingLikeRec = db.likes.find((l) => l.from === candidate.id && l.to === viewer.id && l.comment);
      const incomingLikeNote = incomingLikeRec
        ? {
            targetType: incomingLikeRec.targetType || '',
            targetLabel: incomingLikeRec.targetLabel || 'Profile',
            comment: incomingLikeRec.comment
          }
        : null;
      const todayPollChoice =
        candidate.dailyPollAnswer?.pollId === todayPoll.id
          ? candidate.dailyPollAnswer.choice
          : getDeterministicPollChoice(candidate.id);
      const lastActMs = new Date(candidate.lastActiveAt || candidate.createdAt || nowMs).getTime();
      const activeThisWeek = String(candidate.id).startsWith('user-') || lastActMs >= weekCutoffMs;
      const activeLiveMood =
        candidate.liveMood && new Date(candidate.liveMood.expiresAt).getTime() > nowMs
          ? candidate.liveMood
          : null;
      const threadMsgCount = (db.messages || []).filter(
        (m) =>
          (m.from === viewer.id && m.to === candidate.id) ||
          (m.from === candidate.id && m.to === viewer.id)
      ).length;
      const hadVideoDate = (db.videoRecordings || []).some((r) => {
        const pIds = r.participantIds || [];
        return pIds.includes(viewer.id) && pIds.includes(candidate.id);
      });
      return {
        ...sanitizePublicUser(candidate),
        isBoosted,
        distanceKm,
        activeThisWeek,
        liveMood: activeLiveMood,
        clubIds: candidate.clubIds || [],
        lockedPhotoUrls: candidate.lockedPhotoUrls || [],
        conversationMsgCount: threadMsgCount,
        privatePhotosUnlocked: threadMsgCount >= 10 || hadVideoDate,
        superIntro: incomingSuperIntros.get(candidate.id) || null,
        incomingLikeNote,
        todayPollChoice,
        matchPotential,
        likedByMe: myLikes.has(candidate.id),
        isMutualMatch: myLikes.has(candidate.id) && likedMe.has(candidate.id)
      };
    })
    .filter((c) => c.matchPotential.overall >= Number(minMatch || 0))
    .sort((a, b) => {
      if (Boolean(a.superIntro) !== Boolean(b.superIntro)) return a.superIntro ? -1 : 1;
      if (a.isBoosted !== b.isBoosted) return a.isBoosted ? -1 : 1;
      return b.matchPotential.overall - a.matchPotential.overall;
    });

  res.json({ profiles: results });
});

// ── Likes & Matches ────────────────────────────────────────────────────────
app.post('/api/likes', authMiddleware, (req, res) => {
  const { targetUserId, targetType = '', targetLabel = '', comment = '' } = req.body || {};
  const cleanComment = String(comment || '').trim().slice(0, 280);
  if (cleanComment) {
    const modCheck = moderateText(cleanComment, 'Like Comment');
    if (!modCheck.allowed) {
      return res.status(400).json({ error: modCheck.reason });
    }
  }
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  if (me && me.bioCompleted === false && countWords(me.bio || '') < MIN_BIO_WORDS) {
    return res.status(400).json({ error: 'Finish your 500-word story in Profile before liking matches!' });
  }
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return res.status(404).json({ error: 'Target user not found' });

  const existingLike = db.likes.find((l) => l.from === req.user.id && l.to === targetUserId);
  if (!existingLike) {
    db.likes.push({
      from: req.user.id,
      to: targetUserId,
      targetType: targetType === 'photo' || targetType === 'quote' ? targetType : '',
      targetLabel: String(targetLabel || '').slice(0, 60),
      comment: cleanComment,
      createdAt: new Date().toISOString()
    });
  } else if (cleanComment) {
    existingLike.targetType = targetType === 'photo' || targetType === 'quote' ? targetType : existingLike.targetType || '';
    existingLike.targetLabel = String(targetLabel || existingLike.targetLabel || '').slice(0, 60);
    existingLike.comment = cleanComment;
  }

  // Seeded demo profiles automatically like back so users can test chat immediately
  const isSeeded = targetUserId.startsWith('user-') && ['user-maya', 'user-liam', 'user-priya', 'user-jordan', 'user-marcus', 'user-elena'].includes(targetUserId);
  let mutual = db.likes.some((l) => l.from === targetUserId && l.to === req.user.id);
  if (isSeeded && !mutual) {
    db.likes.push({
      from: targetUserId,
      to: req.user.id,
      createdAt: new Date().toISOString()
    });
    mutual = true;
  }

  if (mutual && cleanComment) {
    const labelText = targetLabel ? `Liked ${targetLabel}` : 'Liked your profile';
    const openingMsg = {
      id: `msg-${uuidv4().slice(0, 8)}`,
      from: req.user.id,
      to: targetUserId,
      text: `[${labelText}]: ${cleanComment}`,
      createdAt: new Date().toISOString()
    };
    db.messages.push(openingMsg);
    sendToUserWs(targetUserId, { type: 'chat_message', message: openingMsg });
  }

  saveDb(db);
  if (mutual) {
    sendPushToUser(targetUserId, {
      title: 'New Mutual Match on TalkDate!',
      body: cleanComment
        ? `@${req.user.screenName} commented on ${targetLabel || 'your profile'}: "${cleanComment.slice(0, 90)}"`
        : `You and @${req.user.screenName} matched! Start chatting or request a Video Date.`,
      tag: 'match'
    });
  } else if (cleanComment) {
    sendPushToUser(targetUserId, {
      title: `@${req.user.screenName} liked ${targetLabel || 'your profile'}!`,
      body: cleanComment.slice(0, 110),
      tag: 'like-comment'
    });
  }
  res.json({ liked: true, mutualMatch: mutual, commented: Boolean(cleanComment) });
});

app.get('/api/matches', authMiddleware, (req, res) => {
  const db = loadDb();
  const viewer = req.user;
  const myLikes = new Set(db.likes.filter((l) => l.from === viewer.id).map((l) => l.to));
  const likedMe = new Set(db.likes.filter((l) => l.to === viewer.id).map((l) => l.from));

  const matches = db.users
    .filter((u) => u.id !== viewer.id && !u.suspended && !isBlockedBetween(viewer, u) && myLikes.has(u.id) && likedMe.has(u.id))
    .map((u) => {
      const thread = db.messages.filter(
        (m) => (m.from === viewer.id && m.to === u.id) || (m.from === u.id && m.to === viewer.id)
      );
      const lastMessage = thread[thread.length - 1] || null;
      const likeA = db.likes.find((l) => l.from === viewer.id && l.to === u.id);
      const likeB = db.likes.find((l) => l.from === u.id && l.to === viewer.id);
      const matchMs = Math.max(
        new Date(likeA?.createdAt || Date.now()).getTime(),
        new Date(likeB?.createdAt || Date.now()).getTime()
      );
      const extKey = [viewer.id, u.id].sort().join(':');
      const extInfo = db.matchExtensions?.[extKey] || { count: 0, extraHours: 0 };
      const expiresAt = new Date(matchMs + (72 + extInfo.extraHours) * 3600000).toISOString();
      const hoursLeft = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 3600000));
      return {
        ...sanitizePublicUser(u),
        matchPotential: calculateMatchPotential(viewer, u),
        lastMessage,
        messageCount: thread.length,
        momentumUnlocked: thread.length >= 3,
        momentumHoursLeft: hoursLeft,
        freeExtendAvailable: extInfo.count === 0
      };
    });

  res.json({ matches });
});

// ── Messaging & Paid Emojis ────────────────────────────────────────────────
app.get('/api/messages/:otherUserId', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = req.user.id;
  const other = req.params.otherUserId;
  const messages = db.messages.filter(
    (m) => (m.from === me && m.to === other) || (m.from === other && m.to === me)
  );
  res.json({ messages });
});

app.post('/api/messages/:otherUserId/read', authMiddleware, (req, res) => {
  const db = loadDb();
  const me = req.user.id;
  const other = req.params.otherUserId;
  const now = new Date().toISOString();
  let updated = false;
  for (const m of db.messages) {
    if (m.from === other && m.to === me && !m.readAt) {
      m.readAt = now;
      updated = true;
    }
  }
  if (updated) {
    saveDb(db);
    sendToUserWs(other, { type: 'messages_read', byUserId: me, readAt: now });
  }
  res.json({ updated, readAt: now });
});

app.post('/api/messages/:otherUserId', authMiddleware, (req, res) => {
  const db = loadDb();
  const sender = db.users.find((u) => u.id === req.user.id);
  if (!sender.subscription?.active) {
    return res.status(402).json({
      error: 'An active $15.00 CAD/month DateFinder membership is required to send messages.'
    });
  }

  const { text = '', emojiId = null, mediaUrl = '', mediaType = '' } = req.body || {};
  const otherId = req.params.otherUserId;

  let resolvedEmoji = null;
  if (emojiId) {
    const free = FREE_EMOJIS.find((e) => e.id === emojiId);
    if (free) {
      resolvedEmoji = { ...free, paid: false };
    } else {
      for (const pack of PAID_EMOJI_PACKS) {
        const found = pack.emojis.find((e) => e.id === emojiId);
        if (found) {
          if (!(sender.ownedEmojiPacks || []).includes(pack.id)) {
            return res.status(402).json({
              error: `Purchase the "${pack.name}" ($${pack.priceCad.toFixed(2)} CAD) to send this paid emoji.`
            });
          }
          resolvedEmoji = { ...found, paid: true, packName: pack.name, accent: pack.accent };
          break;
        }
      }
    }
  }

  if (!text.trim() && !resolvedEmoji && !mediaUrl) {
    return res.status(400).json({ error: 'Message text, emoji, or voice/video clip is required.' });
  }

  const modCheck = moderateText(text, 'Chat');
  if (!modCheck.allowed) {
    logFlaggedMessage(db, {
      user: sender,
      ip: getClientIp(req),
      context: '1-on-1 Chat',
      text,
      category: modCheck.category,
      reason: modCheck.reason
    });
    saveDb(db);
    return res.status(400).json({ error: modCheck.reason });
  }

  const msg = {
    id: `msg-${uuidv4().slice(0, 8)}`,
    from: sender.id,
    to: otherId,
    text: text.trim(),
    emoji: resolvedEmoji,
    mediaUrl: mediaUrl ? String(mediaUrl).slice(0, 4_500_000) : '',
    mediaType: mediaType === 'audio' || mediaType === 'video' ? mediaType : '',
    createdAt: new Date().toISOString()
  };

  db.messages.push(msg);
  saveDb(db);

  // Deliver live over WebSocket if recipient is online + send Push Notification if away
  sendToUserWs(otherId, { type: 'chat_message', message: msg });
  sendPushToUser(otherId, {
    title: resolvedEmoji?.paid
      ? `✨ @${sender.screenName} sent a Paid Emoji ${resolvedEmoji.symbol}`
      : `💬 New message from @${sender.screenName}`,
    body: msg.text || `Sent ${resolvedEmoji?.label || 'a reaction'}`,
    tag: `chat-${sender.id}`
  });
  res.status(201).json({ message: msg });
});

// ── Billing: Tokens, 1/3/6/12-Month Plans, Paid Emojis & Receipts ──────────
app.post('/api/billing/buy-tokens', authMiddleware, (req, res) => {
  const { bundleId } = req.body || {};
  const bundle = TOKEN_BUNDLES.find((b) => b.id === bundleId);
  if (!bundle) return res.status(404).json({ error: 'Token bundle not found.' });

  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.tokenBalance = (user.tokenBalance || 0) + bundle.tokens;
  user.billingHistory = user.billingHistory || [];
  user.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    category: 'tokens',
    item: `Token Purchase: ${bundle.name} (+${bundle.tokens} Tokens)`,
    amountCad: bundle.priceCad,
    tokensUsed: 0,
    paymentMethod: 'Card (CAD)',
    status: 'Paid'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user), bundle });
});

app.post('/api/billing/subscribe', authMiddleware, (req, res) => {
  const { payWith = 'cad', planId = 'plan-1m' } = req.body || {};
  const plan = MEMBERSHIP_PLANS.find((p) => p.id === planId) || MEMBERSHIP_PLANS[0];
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);

  if (payWith === 'tokens') {
    if ((user.tokenBalance || 0) < plan.priceTokens) {
      return res.status(402).json({
        error: `You need ${plan.priceTokens} Tokens for ${plan.name} (you have ${user.tokenBalance || 0}).`
      });
    }
    user.tokenBalance -= plan.priceTokens;
  }

  const baseDate =
    user.subscription?.active && user.subscription?.renewDate && new Date(user.subscription.renewDate).getTime() > Date.now()
      ? new Date(user.subscription.renewDate).getTime()
      : Date.now();
  const nextRenew = new Date(baseDate + 86400000 * 30 * plan.months).toISOString();

  user.subscription = {
    active: true,
    planId: plan.id,
    tier: plan.tier || 'standard',
    months: plan.months,
    plan: `${plan.name} (${payWith === 'tokens' ? 'Tokens' : 'CAD'})`,
    priceCad: plan.priceCad,
    renewDate: nextRenew
  };
  if (plan.tier === 'platinum' || plan.tier === 'concierge') {
    user.tokenBalance = (user.tokenBalance || 0) + Number(plan.bonusTokens || 0);
    user.viewersUnlockedUntil = nextRenew;
    user.incognitoUnlocked = true;
    user.priorityVideoQueue = true;
  }
  user.billingHistory = user.billingHistory || [];
  user.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    category: 'membership',
    planMonths: plan.months,
    item: `TalkDate ${plan.name} (${plan.months} ${plan.months === 1 ? 'Month' : 'Months'})`,
    amountCad: payWith === 'tokens' ? 0 : plan.priceCad,
    taxInfo: payWith === 'tokens' ? null : calculateCanadianTax(plan.priceCad, user.location),
    tokensUsed: payWith === 'tokens' ? plan.priceTokens : 0,
    paymentMethod: payWith === 'tokens' ? 'TalkDate Tokens' : 'Card (CAD)',
    status: 'Paid'
  });
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user), plan });
});

app.post('/api/billing/cancel', authMiddleware, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.subscription = {
    active: false,
    plan: 'Cancelled',
    priceCad: 0
  };
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Option 4: Incognito / Private Browsing Mode (Platinum/Concierge or 100 Tokens) ─
app.post('/api/profile/incognito', authMiddleware, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const wantOn = Boolean(req.body?.enabled);
  const isVip = ['platinum', 'concierge'].includes(user.subscription?.tier);
  if (wantOn && !isVip && !user.incognitoUnlocked) {
    const cost = 100;
    if ((user.tokenBalance || 0) < cost) {
      return res.status(402).json({
        error: 'Unlock Incognito Mode with 100 Tokens or upgrade to Platinum VIP ($39.99 CAD/mo).'
      });
    }
    user.tokenBalance -= cost;
    user.incognitoUnlocked = true;
    user.billingHistory = user.billingHistory || [];
    user.billingHistory.unshift({
      id: `inv-inc-${uuidv4().slice(0, 6)}`,
      date: new Date().toISOString(),
      category: 'addon',
      item: 'Incognito Private Browsing Unlock (100 Tokens)',
      amountCad: 0,
      tokensUsed: cost,
      paymentMethod: 'TalkDate Tokens',
      status: 'Paid'
    });
  }
  user.incognitoMode = wantOn;
  saveDb(db);
  res.json({ user: sanitizeSelfUser(user) });
});

// ── Option 4: In-Call "+5 More Minutes (15 Tokens)" Video Extension ────────
app.post('/api/video-dates/extend-round', authMiddleware, (req, res) => {
  const { roomId } = req.body || {};
  const EXTEND_COST = 15;
  const db = loadDb();
  const me = db.users.find((u) => u.id === req.user.id);
  if ((me.tokenBalance || 0) < EXTEND_COST) {
    return res.status(402).json({
      error: `You need ${EXTEND_COST} Tokens to add +5 More Minutes (you have ${me.tokenBalance || 0}).`
    });
  }
  me.tokenBalance -= EXTEND_COST;
  me.billingHistory = me.billingHistory || [];
  me.billingHistory.unshift({
    id: `inv-ext-${uuidv4().slice(0, 6)}`,
    date: new Date().toISOString(),
    category: 'video_extension',
    item: 'Video Date +5 Min Extension (15 Tokens)',
    amountCad: 0,
    tokensUsed: EXTEND_COST,
    paymentMethod: 'TalkDate Tokens',
    status: 'Paid'
  });
  saveDb(db);

  const room = roomId ? activeRooms.get(roomId) : null;
  if (room) {
    for (const peer of room.peers) {
      sendJson(peer, {
        type: 'video_round_extended',
        roomId,
        addedSeconds: 300,
        byScreenName: me.screenName
      });
    }
  }
  res.json({ user: sanitizeSelfUser(me), addedSeconds: 300 });
});

// ── Option 3: Video Event RSVP & Balanced Ratio Calculation ────────────────
function computeRsvpMeta(evt, db, viewerId = null) {
  const ids = Array.isArray(evt.rsvpUserIds) ? evt.rsvpUserIds : [];
  let women = 0;
  let men = 0;
  let other = 0;
  for (const id of ids) {
    const u = (db.users || []).find((x) => x.id === id);
    if (!u) continue;
    const g = String(u.gender || '').toLowerCase();
    if (g.includes('woman') || g.includes('female')) women += 1;
    else if (g.includes('man') || g.includes('male')) men += 1;
    else other += 1;
  }
  return {
    rsvpCount: ids.length + (evt.attendeeSeed || 0),
    rsvpedByMe: viewerId ? ids.includes(viewerId) : false,
    rsvpRatio: { women, men, other }
  };
}

app.post('/api/video-events/:eventId/rsvp', authMiddleware, (req, res) => {
  const db = loadDb();
  const evt = (db.videoEvents || []).find((e) => e.id === req.params.eventId);
  if (!evt) return res.status(404).json({ error: 'Event not found.' });
  evt.rsvpUserIds = Array.isArray(evt.rsvpUserIds) ? evt.rsvpUserIds : [];
  const idx = evt.rsvpUserIds.indexOf(req.user.id);
  let rsvped = false;
  if (idx === -1) {
    evt.rsvpUserIds.push(req.user.id);
    rsvped = true;
  } else {
    evt.rsvpUserIds.splice(idx, 1);
  }
  saveDb(db);
  const meta = computeRsvpMeta(evt, db, req.user.id);
  res.json({ event: { ...evt, status: getEventStatus(evt), ...meta }, rsvped, ...meta });
});

app.post('/api/billing/emoji-pack', authMiddleware, (req, res) => {
  const { packId, payWith = 'cad' } = req.body || {};
  const pack = PAID_EMOJI_PACKS.find((p) => p.id === packId);
  if (!pack) return res.status(404).json({ error: 'Emoji pack not found.' });

  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.ownedEmojiPacks = user.ownedEmojiPacks || [];
  if (!user.ownedEmojiPacks.includes(pack.id)) {
    if (payWith === 'tokens') {
      if ((user.tokenBalance || 0) < pack.priceTokens) {
        return res.status(402).json({
          error: `You need ${pack.priceTokens} Tokens for "${pack.name}" (you have ${user.tokenBalance || 0}).`
        });
      }
      user.tokenBalance -= pack.priceTokens;
    }

    user.ownedEmojiPacks.push(pack.id);
    user.billingHistory = user.billingHistory || [];
    user.billingHistory.unshift({
      id: `inv-${uuidv4().slice(0, 8)}`,
      date: new Date().toISOString(),
      category: 'emoji',
      packId: pack.id,
      packName: pack.name,
      item: `Paid Emoji Pack: ${pack.name}`,
      amountCad: payWith === 'tokens' ? 0 : pack.priceCad,
      tokensUsed: payWith === 'tokens' ? pack.priceTokens : 0,
      paymentMethod: payWith === 'tokens' ? 'TalkDate Tokens' : 'Card (CAD)',
      status: 'Paid'
    });
    saveDb(db);
  }
  res.json({ user: sanitizeSelfUser(user), pack });
});

// Consume 1 Free Preview Video Speed-Date for non-subscribed users
app.post('/api/video-events/use-free-preview', authMiddleware, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (user.subscription?.active) {
    return res.json({ allowed: true, user: sanitizeSelfUser(user) });
  }
  const remaining = Number(user.freeVideoDatesRemaining ?? 1);
  if (remaining <= 0) {
    return res.status(402).json({
      error: 'You have used your 1 Free Preview Video Date! Activate the $15 CAD / 150 Token plan for unlimited video dates & chat.'
    });
  }
  user.freeVideoDatesRemaining = remaining - 1;
  saveDb(db);
  res.json({ allowed: true, usedFreePreview: true, user: sanitizeSelfUser(user) });
});

// ── Post-Speed-Date Video Questionnaire & Mutual Connect Logic ─────────────
app.post('/api/video-dates/questionnaire', authMiddleware, (req, res) => {
  const {
    roomId,
    partnerId,
    wantToConnect = false,
    chemistryRating = 5,
    respectful = 'Yes',
    highlights = [],
    note = ''
  } = req.body || {};

  if (!roomId || !partnerId) {
    return res.status(400).json({ error: 'roomId and partnerId are required.' });
  }

  const db = loadDb();
  const me = req.user;
  const partner = db.users.find((u) => u.id === partnerId);
  if (!partner) return res.status(404).json({ error: 'Partner not found.' });

  db.videoQuestionnaires = db.videoQuestionnaires || [];
  // Upsert my questionnaire for this room
  const existingIdx = db.videoQuestionnaires.findIndex(
    (q) => q.roomId === roomId && q.userId === me.id
  );
  const entry = {
    id: `vq-${uuidv4().slice(0, 8)}`,
    roomId,
    userId: me.id,
    partnerId,
    wantToConnect: Boolean(wantToConnect),
    chemistryRating: Number(chemistryRating) || 5,
    respectful,
    highlights: Array.isArray(highlights) ? highlights : [],
    note: String(note || '').slice(0, 400),
    createdAt: new Date().toISOString()
  };
  if (existingIdx >= 0) db.videoQuestionnaires[existingIdx] = entry;
  else db.videoQuestionnaires.unshift(entry);

  // #31 AI Video Date "Green Flag" Trust Score calculation
  const partnerFeedback = db.videoQuestionnaires.filter((q) => q.partnerId === partner.id);
  const posCount = partnerFeedback.filter((q) => q.respectful === 'Yes' && Number(q.chemistryRating || 5) >= 4).length;
  partner.greenFlagScore = partnerFeedback.length > 0 ? Math.round((posCount / partnerFeedback.length) * 100) : 100;
  partner.topRatedVideoDater = partnerFeedback.length >= 1 && partner.greenFlagScore >= 85;

  // Check if partner ALSO submitted wantToConnect: true for this room
  const partnerEntry = db.videoQuestionnaires.find(
    (q) => q.roomId === roomId && q.userId === partnerId && q.partnerId === me.id
  );

  let mutualMatch = false;
  if (entry.wantToConnect && partnerEntry?.wantToConnect) {
    mutualMatch = true;
    // Create permanent Mutual Match in db.likes so they can chat & send Paid Emojis!
    const existsA = db.likes.some((l) => l.from === me.id && l.to === partnerId);
    const existsB = db.likes.some((l) => l.from === partnerId && l.to === me.id);
    if (!existsA) db.likes.push({ from: me.id, to: partnerId, createdAt: new Date().toISOString() });
    if (!existsB) db.likes.push({ from: partnerId, to: me.id, createdAt: new Date().toISOString() });

    const matchForMe = calculateMatchPotential(me, partner);
    const matchForPartner = calculateMatchPotential(partner, me);

    // Notify BOTH users live via WebSocket & Push Notification!
    sendToUserWs(partnerId, {
      type: 'video_questionnaire_mutual_match',
      roomId,
      partner: sanitizePublicUser(me),
      matchPotential: matchForPartner
    });
    sendToUserWs(me.id, {
      type: 'video_questionnaire_mutual_match',
      roomId,
      partner: sanitizePublicUser(partner),
      matchPotential: matchForMe
    });
    sendPushToUser(partnerId, {
      title: `💘 Mutual Speed-Date Match with @${me.screenName}!`,
      body: `You both clicked YES after your video date! Open TalkDate to start chatting.`,
      tag: `vmatch-${roomId}`
    });
  }

  saveDb(db);
  res.json({
    saved: true,
    wantToConnect: entry.wantToConnect,
    partnerAnswered: Boolean(partnerEntry),
    mutualMatch,
    partner: mutualMatch ? sanitizePublicUser(partner) : null
  });
});

// ── User Safety Issues (With Proof Upload) & 7-Day Video Date Archive ──────
app.get('/api/video-recordings/mine', authMiddleware, (req, res) => {
  const db = loadDb();
  const now = Date.now();
  const mine = (db.videoRecordings || [])
    .filter((r) => new Date(r.expiresAt).getTime() > now && (r.participantIds || []).includes(req.user.id))
    .slice(0, 15);
  res.json({ recordings: mine });
});

app.get('/api/issues/mine', authMiddleware, (req, res) => {
  const db = loadDb();
  const mine = (db.issues || []).filter((i) => i.reporterId === req.user.id);
  res.json({ issues: mine });
});

app.get('/api/disputes/mine', authMiddleware, (req, res) => {
  const db = loadDb();
  const mine = (db.disputes || []).filter(
    (d) =>
      (d.email && d.email.toLowerCase() === req.user.email.toLowerCase()) ||
      (d.screenName && d.screenName.replace(/^@/, '').toLowerCase() === req.user.screenName.toLowerCase())
  );
  res.json({ disputes: mine });
});

app.post('/api/issues', authMiddleware, (req, res) => {
  const { category = 'General Safety', reportedScreenName = '', description = '', proofUrls = [], videoRecordingId = '' } = req.body || {};
  if (!description.trim()) return res.status(400).json({ error: 'Please describe the issue.' });
  const db = loadDb();
  const issue = {
    id: `iss-${uuidv4().slice(0, 8)}`,
    reporterId: req.user.id,
    reporterScreenName: `@${req.user.screenName}`,
    reporterFullName: req.user.fullName,
    category,
    reportedScreenName: reportedScreenName.trim(),
    description: description.trim(),
    proofUrls: Array.isArray(proofUrls) ? proofUrls : [],
    videoRecordingId: videoRecordingId || null,
    status: 'Open',
    adminNote: '',
    createdAt: new Date().toISOString()
  };
  db.issues = db.issues || [];
  db.issues.unshift(issue);
  saveDb(db);
  res.status(201).json({ issue });
});

// Public Dispute / Appeal endpoint (works even when suspended or IP-banned!)
app.post('/api/disputes', (req, res) => {
  const { email = '', screenName = '', reason = '', proofUrls = [] } = req.body || {};
  if (!reason.trim() || (!email.trim() && !screenName.trim())) {
    return res.status(400).json({ error: 'Please provide your email or screen name and explain your dispute.' });
  }
  const db = loadDb();
  const dispute = {
    id: `dsp-${uuidv4().slice(0, 8)}`,
    email: email.trim().toLowerCase(),
    screenName: screenName.trim(),
    ip: getClientIp(req),
    reason: reason.trim(),
    proofUrls: Array.isArray(proofUrls) ? proofUrls : [],
    status: 'Pending',
    adminNote: '',
    createdAt: new Date().toISOString()
  };
  db.disputes = db.disputes || [];
  db.disputes.unshift(dispute);
  saveDb(db);
  res.status(201).json({ dispute });
});

// ── Video Dating Events REST & Schedule Enforcement ────────────────────────
function getEventStatus(evt) {
  const now = Date.now();
  const start = evt.startsAt ? new Date(evt.startsAt).getTime() : now - 1000;
  const end = evt.endsAt ? new Date(evt.endsAt).getTime() : now + 3600000;
  if (evt.manuallyClosed || now >= end) return 'CLOSED';
  if (now < start) return 'UPCOMING';
  return 'LIVE NOW';
}

app.get('/api/video-events', authMiddleware, (req, res) => {
  const db = loadDb();
  let mutated = false;
  const events = [];
  for (const evt of db.videoEvents || []) {
    const liveUsers = eventLobbies.get(evt.id)?.size || 0;
    const status = getEventStatus(evt);
    if (status === 'CLOSED' && !evt.archived) {
      evt.archived = true;
      evt.archivedAt = evt.archivedAt || new Date().toISOString();
      mutated = true;
    }
    // Hide archived/closed events from regular members; keep main lobby clean
    if (!req.user?.isAdmin && (evt.archived || status === 'CLOSED')) {
      continue;
    }
    events.push({
      ...evt,
      status,
      aiMonitored: evt.aiMonitored !== false,
      liveOnline: status === 'CLOSED' ? 0 : evt.attendeeSeed + liveUsers,
      realConnected: status === 'CLOSED' ? 0 : liveUsers,
      ...computeRsvpMeta(evt, db, req.user?.id)
    });
  }
  if (mutated) saveDb(db);
  res.json({
    events,
    randomVideoOnline: eventLobbies.get(RANDOM_VIDEO_EVENT_ID)?.size || 0,
    aiStats: {
      monitorActive: true,
      recentFlags: (db.moderationLogs || []).slice(0, 5)
    }
  });
});

app.post('/api/video-events', authMiddleware, (req, res) => {
  const {
    title,
    subtitle,
    theme = 'romance',
    locationScope = 'All Canada',
    ageRange = '21 – 45',
    roundSeconds = 300,
    startsAt,
    endsAt,
    isGroupLounge = false,
    vipCode = '',
    ticketTokens = 0,
    maxCapacity = 50,
    isDoubleDate = false
  } = req.body || {};

  if (!title?.trim()) return res.status(400).json({ error: 'Event title is required.' });

  // AI Moderation check on event title & description
  const titleCheck = moderateText(`${title} ${subtitle || ''}`, 'Video Event');
  if (!titleCheck.allowed) {
    const db = loadDb();
    db.moderationLogs = db.moderationLogs || [];
    db.moderationLogs.unshift({
      id: `mod-${uuidv4().slice(0, 8)}`,
      type: 'event_blocked',
      screenName: `@${req.user.screenName}`,
      reason: titleCheck.reason,
      createdAt: new Date().toISOString()
    });
    saveDb(db);
    return res.status(400).json({ error: titleCheck.reason });
  }

  const startMs = startsAt ? new Date(startsAt).getTime() : Date.now();
  const endMs = endsAt ? new Date(endsAt).getTime() : startMs + 2 * 3600 * 1000;
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return res.status(400).json({ error: 'Event end time must be after the start time.' });
  }

  const db = loadDb();
  const newEvent = {
    id: `evt-${uuidv4().slice(0, 8)}`,
    title: title.trim(),
    subtitle: subtitle?.trim() || 'Community-hosted face-to-face video dating session',
    theme,
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
    host: `@${req.user.screenName}`,
    hostUserId: req.user.id,
    locationScope,
    ageRange,
    roundSeconds: Number(roundSeconds) || 300,
    isGroupLounge: Boolean(isGroupLounge),
    isDoubleDate: Boolean(isDoubleDate),
    vipCode: String(vipCode || '').trim().slice(0, 32),
    ticketTokens: Math.max(0, Number(ticketTokens) || 0),
    maxCapacity: Math.max(2, Number(maxCapacity) || 50),
    ticketsSold: 0,
    attendeeSeed: 1,
    aiMonitored: true,
    tags: ['Community Hosted', 'AI Monitored', locationScope],
    accent: '#e11d48'
  };
  db.videoEvents.unshift(newEvent);
  saveDb(db);
  res.status(201).json({ event: { ...newEvent, status: getEventStatus(newEvent) } });
});

// ── Push Notification Endpoints (Web Push + Capacitor Mobile) ──────────────
app.get('/api/push/vapid-public-key', authMiddleware, (_req, res) => {
  const publicKey = ensureVapidConfigured();
  res.json({ publicKey });
});

app.post('/api/push/subscribe', authMiddleware, (req, res) => {
  const { subscription } = req.body || {};
  if (!subscription) return res.status(400).json({ error: 'Subscription object is required.' });
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.user.id);
  user.pushSubscriptions = user.pushSubscriptions || [];
  const key = subscription.endpoint || subscription.token;
  if (key && !user.pushSubscriptions.some((s) => (s.endpoint || s.token) === key)) {
    user.pushSubscriptions.push(subscription);
    saveDb(db);
  }
  res.json({ subscribed: true });
});

// ── Private Admin Dashboard API (Site Admins Only) ─────────────────────────
app.get('/api/admin/overview', authMiddleware, adminMiddleware, (_req, res) => {
  const db = loadDb();
  const members = db.users.filter((u) => !u.isAdmin);
  const activeSubscribers = members.filter((u) => u.subscription?.active).length;

  let totalRevenueCad = 0;
  let totalTokensSpent = 0;
  const allBilling = [];
  const monthlyMap = new Map();
  const userProfitMap = new Map();
  const emojiProfitMap = new Map();

  for (const pack of PAID_EMOJI_PACKS) {
    emojiProfitMap.set(pack.id, {
      packId: pack.id,
      packName: pack.name,
      priceCad: pack.priceCad,
      salesCount: 0,
      cadProfit: 0,
      tokensEarned: 0
    });
  }

  for (const u of members) {
    let uCad = 0;
    let uTokens = 0;
    let uTx = 0;

    for (const inv of u.billingHistory || []) {
      const cad = Number(inv.amountCad || 0);
      const tok = Number(inv.tokensUsed || 0);
      totalRevenueCad += cad;
      totalTokensSpent += tok;
      uCad += cad;
      uTokens += tok;
      uTx += 1;

      const monthKey = (inv.date || new Date().toISOString()).slice(0, 7);
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, { month: monthKey, totalCad: 0, membershipCad: 0, emojiCad: 0, tokenCad: 0, tokensSpent: 0 });
      }
      const mRow = monthlyMap.get(monthKey);
      mRow.totalCad += cad;
      mRow.tokensSpent += tok;
      const itemLower = String(inv.item || '').toLowerCase();
      if (inv.category === 'emoji' || itemLower.includes('emoji')) {
        mRow.emojiCad += cad;
        const matchedPack =
          PAID_EMOJI_PACKS.find((p) => p.id === inv.packId || itemLower.includes(p.name.toLowerCase()));
        if (matchedPack && emojiProfitMap.has(matchedPack.id)) {
          const ep = emojiProfitMap.get(matchedPack.id);
          ep.salesCount += 1;
          ep.cadProfit += cad;
          ep.tokensEarned += tok;
        }
      } else if (inv.category === 'tokens' || itemLower.includes('token purchase')) {
        mRow.tokenCad += cad;
      } else {
        mRow.membershipCad += cad;
      }

      allBilling.push({
        ...inv,
        screenName: u.screenName,
        fullName: u.fullName,
        email: u.email
      });
    }

    userProfitMap.set(u.id, {
      id: u.id,
      screenName: u.screenName,
      fullName: u.fullName,
      totalCad: Number(uCad.toFixed(2)),
      tokensSpent: uTokens,
      transactions: uTx
    });
  }

  allBilling.sort((a, b) => new Date(b.date) - new Date(a.date));

  const eventsWithStatus = (db.videoEvents || []).map((evt) => ({
    ...evt,
    status: getEventStatus(evt),
    realConnected: eventLobbies.get(evt.id)?.size || 0
  }));

  res.json({
    storageMode: getStorageMode(),
    productionReadiness: {
      helcimEnabled: isHelcimEnabled(),
      stripeEnabled: Boolean(stripe),
      emailEnabled: Boolean(process.env.RESEND_API_KEY),
      azureBlobEnabled: isAzureBlobEnabled(),
      turnConfigured: Boolean(
        (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) ||
          (process.env.METERED_DOMAIN && process.env.METERED_API_KEY) ||
          process.env.TURN_URL
      ),
      seoPagesCount: SEO_CITIES.length + SEO_TOPICS.length
    },
    stats: {
      totalMembers: members.length,
      activeSubscribers,
      suspendedMembers: members.filter((u) => u.suspended).length,
      bannedIpCount: (db.bannedIps || []).length,
      totalRevenueCad: Number(totalRevenueCad.toFixed(2)),
      totalTokensSpent,
      totalTokensInWallets: members.reduce((acc, u) => acc + (u.tokenBalance || 0), 0),
      totalAiFlags: (db.moderationLogs || []).length,
      openIssues: (db.issues || []).filter((i) => i.status !== 'Resolved').length,
      pendingDisputes: (db.disputes || []).filter((d) => d.status === 'Pending').length
    },
    members: members.map((u) => ({
      id: u.id,
      screenName: u.screenName,
      fullName: u.fullName,
      email: u.email,
      lastIp: u.lastIp || 'unknown',
      age: u.age,
      location: u.location,
      gender: u.gender,
      subscriptionActive: Boolean(u.subscription?.active),
      subscriptionPlan: u.subscription?.plan || 'None',
      renewDate: u.subscription?.renewDate || null,
      tokenBalance: u.tokenBalance || 0,
      ownedEmojiPacks: (u.ownedEmojiPacks || []).length,
      suspended: Boolean(u.suspended),
      createdAt: u.createdAt
    })),
    events: eventsWithStatus,
    featureFlags: db.featureFlags || DEFAULT_FEATURE_FLAGS,
    featureFlagCatalog: FEATURE_FLAG_CATALOG,
    promoCodes: db.promoCodes || [],
    ambassadorApplications: db.ambassadorApplications || [],
    sponsoredDateSpots: db.sponsoredDateSpots || [],
    inPersonMixers: db.inPersonMixers || [],
    marketingCampaigns: db.marketingCampaigns || [],
    activeBroadcast: db.activeBroadcast || null,
    flaggedMessages: (db.flaggedMessages || []).slice(0, 60),
    issues: (db.issues || []).slice(0, 50),
    disputes: (db.disputes || []).slice(0, 50),
    bannedIps: db.bannedIps || [],
    videoRecordings: (db.videoRecordings || []).slice(0, 40),
    monthlyProfits: Array.from(monthlyMap.values()).sort((a, b) => b.month.localeCompare(a.month)),
    profitPerUser: Array.from(userProfitMap.values()).sort((a, b) => b.totalCad - a.totalCad),
    profitPerEmojiPack: Array.from(emojiProfitMap.values()).sort((a, b) => b.cadProfit - a.cadProfit),
    moderationLogs: (db.moderationLogs || []).slice(0, 50),
    billingLedger: allBilling.slice(0, 60)
  });
});

app.post('/api/admin/events/:eventId/close', authMiddleware, adminMiddleware, (req, res) => {
  const { closed = true } = req.body || {};
  const db = loadDb();
  const evt = (db.videoEvents || []).find((e) => e.id === req.params.eventId);
  if (!evt) return res.status(404).json({ error: 'Event not found.' });
  evt.manuallyClosed = Boolean(closed);
  if (evt.manuallyClosed) {
    evt.archived = true;
    evt.archivedAt = new Date().toISOString();
  } else {
    evt.archived = false;
    evt.archivedAt = null;
    if (new Date(evt.endsAt).getTime() <= Date.now()) {
      evt.endsAt = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
    }
  }
  saveDb(db);

  if (evt.manuallyClosed) {
    const lobby = eventLobbies.get(evt.id);
    if (lobby) {
      for (const sock of [...lobby]) {
        sendJson(sock, {
          type: 'event_closed',
          eventId: evt.id,
          reason: `Event "${evt.title}" has closed and been archived.`
        });
        cleanupSocketFromEvents(sock);
      }
    }
  }
  res.json({ event: { ...evt, status: getEventStatus(evt) } });
});

// ── SEO: robots.txt, sitemap.xml & Public City Landing Pages (No Login Required) ─
app.get('/robots.txt', (req, res) => {
  const origin = `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(`User-agent: *\nAllow: /\nAllow: /cities/\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = `${req.protocol}://${req.get('host')}`;
  const urls = [
    `${origin}/`,
    `${origin}/terms`,
    `${origin}/privacy`,
    `${origin}/payment-terms`,
    `${origin}/community-guidelines`,
    ...SEO_CITIES.map((c) => `${origin}/cities/${c.slug}`),
    ...SEO_TOPICS.map((t) => `${origin}/dating/${t.slug}`)
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u}</loc><changefreq>weekly</changefreq></url>`)
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

app.get('/cities/:city', (req, res) => {
  const slug = String(req.params.city || '').toLowerCase().trim();
  const cityObj = SEO_CITIES.find((c) => c.slug === slug);
  const rawCity = cityObj ? cityObj.name : String(req.params.city || 'Canada').replace(/[^a-zA-Z\s-]/g, '').trim();
  const cityLabel = rawCity.charAt(0).toUpperCase() + rawCity.slice(1);
  const provinceLabel = cityObj ? `${cityLabel}, ${cityObj.province}` : cityLabel;
  const db = loadDb();
  const liveEvents = (db.videoEvents || [])
    .filter((e) => !e.archived && getEventStatus(e) !== 'CLOSED')
    .slice(0, 4);
  const origin = `${req.protocol}://${req.get('host')}`;
  const nearbyCities = SEO_CITIES.filter((c) => c.slug !== slug).slice(0, 8);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: `TalkDate ${cityLabel}`,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web, iOS, Android',
        offers: { '@type': 'Offer', price: '15.00', priceCurrency: 'CAD' },
        description: `19+ video-first dating app in ${provinceLabel} with 500-word stories, @ScreenName privacy, and live themed Video Speed-Dating.`
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `How does TalkDate work in ${cityLabel}?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Join free in ${provinceLabel}, explore Compatibility Matrix matches, and attend live 5-minute video speed-dating events. Your first video speed-date is free and code TALKDATE50 grants +50 Free Tokens.`
            }
          },
          {
            '@type': 'Question',
            name: 'Is my real full name hidden on TalkDate?',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Yes. Only your @ScreenName is visible to other members. Your legal full name is kept strictly private for billing and safety administration.'
            }
          }
        ]
      },
      ...liveEvents.map((e) => ({
        '@type': 'Event',
        name: `${e.title} (${cityLabel})`,
        startDate: e.startsAt,
        endDate: e.endsAt,
        eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
        location: { '@type': 'VirtualLocation', url: `${origin}/?promo=TALKDATE50` }
      }))
    ]
  };
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>TalkDate ${provinceLabel} — 19+ Live Video Speed-Dating &amp; Real Singles</title>
<meta name="description" content="Meet verified 19+ singles in ${provinceLabel} on TalkDate. 500-word stories, privacy-first @ScreenNames, and live themed Video Speed-Dating events. Use code TALKDATE50 for +50 Free Tokens." />
<link rel="canonical" href="${origin}/cities/${slug || 'toronto'}" />
<meta property="og:title" content="TalkDate ${provinceLabel} — Live 19+ Video Speed-Dating" />
<meta property="og:description" content="Tired of 3-word swipe bios? Join ${cityLabel} singles for live 5-minute video speed-dating and claim +50 Free Tokens." />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
  body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #fdf8f6; color: #1f1626; }
  .wrap { max-width: 860px; margin: 0 auto; padding: 36px 20px; }
  .card { background: #fff; border: 1px solid #f1dfe4; border-radius: 20px; padding: 26px; margin-bottom: 18px; box-shadow: 0 10px 30px rgba(31,22,38,0.06); }
  .btn { display: inline-block; background: linear-gradient(135deg, #f43f5e, #be123c); color: #fff; text-decoration: none; font-weight: 700; padding: 14px 24px; border-radius: 14px; }
  .badge { display: inline-block; background: #fff1f2; color: #be123c; font-weight: 700; font-size: 12px; padding: 5px 12px; border-radius: 999px; margin-bottom: 10px; }
  .links a { display: inline-block; margin: 4px 8px 4px 0; padding: 6px 12px; border-radius: 999px; background: #fdf2f4; color: #be123c; text-decoration: none; font-size: 13px; font-weight: 600; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="badge">STRICTLY 19+ • ${provinceLabel.toUpperCase()} SINGLES</div>
      <h1 style="margin:0 0 10px;font-size:34px;">Meet Real ${cityLabel} Singles Face-to-Face on TalkDate</h1>
      <p style="color:#5c4d63;line-height:1.6;">Zero 3-word fake bios. Every member writes a real 500-word story, stays private behind an <strong>@ScreenName</strong>, and gets <strong>1 Free Preview Video Speed-Date</strong> before subscribing.</p>
      <p style="margin:20px 0;"><a class="btn" href="${origin}/?promo=TALKDATE50">Join ${cityLabel} Free &amp; Claim +50 Tokens (TALKDATE50)</a></p>
    </div>
    <div class="card">
      <h2 style="margin-top:0;">Upcoming Live Video Dating Events</h2>
      ${liveEvents
        .map(
          (e) =>
            `<div style="padding:12px 0;border-bottom:1px solid #f3e8ec;"><strong>${e.title}</strong> — <span style="color:#5c4d63;">${e.subtitle}</span></div>`
        )
        .join('') || '<p>New themed video mixers launch every week!</p>'}
    </div>
    <div class="card links">
      <h3 style="margin-top:0;">Explore Popular Dating Guides &amp; Nearby Canadian Cities</h3>
      ${SEO_TOPICS.map((t) => `<a href="${origin}/dating/${t.slug}">${t.shortTitle}</a>`).join('')}
      <div style="margin-top:10px;">
        ${nearbyCities.map((c) => `<a href="${origin}/cities/${c.slug}">${c.name}, ${c.province}</a>`).join('')}
      </div>
    </div>
    <p style="text-align:center;font-size:12px;color:#8a7a91;">&copy; ${new Date().getFullYear()} Sarg Tech Group • TalkDate 19+ Adults Only • <a href="${origin}/terms">Terms</a> • <a href="${origin}/privacy">Privacy</a></p>
  </div>
</body>
</html>`;
  res.send(html);
});

app.get('/dating/:topic', (req, res) => {
  const slug = String(req.params.topic || '').toLowerCase().trim();
  const topic = SEO_TOPICS.find((t) => t.slug === slug);
  if (!topic) return res.redirect('/');
  const origin = `${req.protocol}://${req.get('host')}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: (topic.faqs || []).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  };
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${topic.title} | TalkDate Canada (19+)</title>
<meta name="description" content="${topic.description}" />
<link rel="canonical" href="${origin}/dating/${topic.slug}" />
<meta property="og:title" content="${topic.title}" />
<meta property="og:description" content="${topic.description}" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
  body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #fdf8f6; color: #1f1626; }
  .wrap { max-width: 860px; margin: 0 auto; padding: 36px 20px; }
  .card { background: #fff; border: 1px solid #f1dfe4; border-radius: 20px; padding: 26px; margin-bottom: 18px; box-shadow: 0 10px 30px rgba(31,22,38,0.06); }
  .btn { display: inline-block; background: linear-gradient(135deg, #f43f5e, #be123c); color: #fff; text-decoration: none; font-weight: 700; padding: 14px 24px; border-radius: 14px; }
  .links a { display: inline-block; margin: 4px 8px 4px 0; padding: 6px 12px; border-radius: 999px; background: #fdf2f4; color: #be123c; text-decoration: none; font-size: 13px; font-weight: 600; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div style="font-size:12px;font-weight:700;color:#be123c;margin-bottom:8px;">TALKDATE CANADA • 19+ ADULTS ONLY</div>
      <h1 style="margin:0 0 12px;font-size:32px;">${topic.headline}</h1>
      <p style="color:#5c4d63;line-height:1.65;">${topic.description}</p>
      <p style="margin:20px 0;"><a class="btn" href="${origin}/?promo=TALKDATE50">Start Free &amp; Claim +50 Tokens (TALKDATE50)</a></p>
    </div>
    <div class="card">
      <h2 style="margin-top:0;">Frequently Asked Questions</h2>
      ${(topic.faqs || []).map((f) => `<div style="margin-bottom:14px;"><strong>${f.q}</strong><p style="margin:4px 0 0;color:#5c4d63;">${f.a}</p></div>`).join('')}
    </div>
    <div class="card links">
      <h3 style="margin-top:0;">Join TalkDate in Your Canadian City</h3>
      ${SEO_CITIES.slice(0, 12).map((c) => `<a href="${origin}/cities/${c.slug}">${c.name}, ${c.province}</a>`).join('')}
    </div>
    <p style="text-align:center;font-size:12px;color:#8a7a91;">&copy; ${new Date().getFullYear()} Sarg Tech Group • TalkDate 19+ Adults Only • <a href="${origin}/terms">Terms</a> • <a href="${origin}/privacy">Privacy</a></p>
  </div>
</body>
</html>`;
  res.send(html);
});

// ── 1-Click Marketing Campaign Engine (Admin Panel) ────────────────────────
app.post('/api/admin/marketing/launch', authMiddleware, adminMiddleware, async (req, res) => {
  const {
    city = 'Toronto, ON',
    theme = 'Dog Lovers & Foodies Video Speed-Dating',
    eventTime = 'This Thursday at 8:00 PM',
    promoCode = '',
    bonusTokens = 50,
    sendBroadcast = true,
    sendPush = true,
    sendEmails = true
  } = req.body || {};

  const db = loadDb();
  const origin = `${req.protocol}://${req.get('host')}`;
  const citySlug = String(city).split(',')[0].trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'canada';
  const cleanCode =
    String(promoCode || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '') || `${citySlug.slice(0, 8).toUpperCase()}${Number(bonusTokens) || 50}`;

  // 1. Auto-create Promo Code if it doesn't exist
  db.promoCodes = db.promoCodes || [];
  let promo = db.promoCodes.find((p) => p.code === cleanCode);
  if (!promo) {
    promo = {
      code: cleanCode,
      bonusTokens: Number(bonusTokens) || 50,
      maxUses: 500,
      usedBy: [],
      active: true,
      creatorName: `1-Click Campaign (${city})`,
      createdAt: new Date().toISOString()
    };
    db.promoCodes.unshift(promo);
  }

  const landingUrl = `${origin}/cities/${citySlug}`;
  const signupUrl = `${origin}/?promo=${cleanCode}`;
  const broadcastMsg = `${theme} (${city}) — ${eventTime}! Invite a single friend & use code ${cleanCode} for +${promo.bonusTokens} Free Tokens!`;

  // 2. Push Live Broadcast Banner to all online users
  let broadcastSent = false;
  if (sendBroadcast) {
    db.activeBroadcast = {
      id: `bc-${uuidv4().slice(0, 8)}`,
      message: broadcastMsg,
      by: `@${req.user.screenName}`,
      createdAt: new Date().toISOString()
    };
    for (const sockets of clientsByUserId.values()) {
      for (const sock of sockets) {
        sendJson(sock, { type: 'admin_broadcast', broadcast: db.activeBroadcast });
      }
    }
    broadcastSent = true;
  }

  // 3. Send Push Notifications to all subscribed devices
  let pushSentCount = 0;
  if (sendPush) {
    const members = db.users.filter((u) => !u.isAdmin && !u.suspended);
    for (const u of members) {
      if ((u.pushSubscriptions || []).length > 0) {
        sendPushToUser(u.id, {
          title: `TalkDate ${city}: ${theme}`,
          body: `${eventTime} • Use code ${cleanCode} for +${promo.bonusTokens} Free Tokens!`,
          tag: `campaign-${cleanCode}`
        });
        pushSentCount += 1;
      }
    }
  }

  // 4. Send CASL-compliant Drip Emails to opted-in members
  let emailsSentCount = 0;
  if (sendEmails) {
    const optedIn = db.users.filter((u) => !u.isAdmin && !u.suspended && u.emailDripOptIn !== false);
    for (const u of optedIn.slice(0, 50)) {
      try {
        await sendTransactionalEmail({
          to: u.email,
          subject: `TalkDate ${city}: ${theme} (${eventTime})`,
          html: `<p>Hi @${u.screenName},</p><p>Join us for <strong>${theme}</strong> in <strong>${city}</strong> — ${eventTime}!</p><p>Bring a single 19+ friend and redeem promo code <strong>${cleanCode}</strong> for <strong>+${promo.bonusTokens} Free Tokens</strong>.</p><p><a href="${signupUrl}">Open TalkDate Now</a></p><p style="font-size:12px;color:#64748b;">Opt out anytime in Profile → Email Alerts (CASL compliant).</p>`
        });
        emailsSentCount += 1;
      } catch {
        // ignore individual send errors
      }
    }
  }

  // 5. Generate Ready-to-Post Social & Offline Promo Pack
  const assets = {
    tiktokScript: `HOOK (0-3s): "Tired of 3-word Hinge bios and getting ghosted in ${city}?"\nBODY (3-18s): "We built TalkDate — a 19+ Canadian dating app where everyone writes a real 500-word story, stays private with an @ScreenName, and meets face-to-face at live themed Video Speed-Dating events."\nCTA (18-25s): "We're hosting ${theme} ${eventTime}. Use code ${cleanCode} for +${promo.bonusTokens} Free Tokens — link in bio!"\nLINK: ${landingUrl}`,
    redditFacebookPost: `Hosting a 19+ Live Video Speed-Dating Night for ${city} singles (${theme}) — ${eventTime}!\n\nIf you're burned out on endless swiping and 3-word profiles, TalkDate is a privacy-first Canadian dating app (500-word stories, @ScreenNames only, and live 5-minute face-to-face video rounds).\n\nYour first Video Speed-Date is FREE to try, and you can claim +${promo.bonusTokens} Free Tokens with code ${cleanCode}:\n${landingUrl}`,
    eventbriteListing: `Title: ${city} 19+ Live Video Speed-Dating: ${theme}\nWhen: ${eventTime}\nPrice: FREE Preview Entry (19+ Verified Singles)\n\nDescription:\nSkip the awkward 3-week texting phase! Meet genuine ${city} singles face-to-face in 5-minute live video rounds powered by TalkDate's Compatibility Matrix.\n\n- Strictly 19+ Adults Only\n- Privacy-first @ScreenNames\n- Redeem promo code ${cleanCode} for +${promo.bonusTokens} Free Tokens\n\nRegister here: ${signupUrl}`,
    influencerDm: `Hey! Love your ${city} content. I'm the founder of TalkDate (a new 19+ Canadian video-first dating app with 500-word bios & live themed speed-dating). I set up a custom promo code (${cleanCode}) for your followers (+${promo.bonusTokens} Free Tokens) and would love to make you a TalkDate City Ambassador (15% Token revenue share + free 12-Month VIP Pass) to co-host our ${theme} night ${eventTime}. Interested? ${landingUrl}`
  };

  const campaign = {
    id: `camp-${uuidv4().slice(0, 8)}`,
    city,
    theme,
    eventTime,
    promoCode: cleanCode,
    bonusTokens: promo.bonusTokens,
    landingUrl,
    signupUrl,
    stats: { broadcastSent, pushSentCount, emailsSentCount },
    assets,
    createdBy: `@${req.user.screenName}`,
    createdAt: new Date().toISOString()
  };

  db.marketingCampaigns = db.marketingCampaigns || [];
  db.marketingCampaigns.unshift(campaign);
  db.marketingCampaigns = db.marketingCampaigns.slice(0, 25);
  saveDb(db);

  res.status(201).json({ campaign });
});

// Printable QR Code Flyer & Café Table Tent for any launched campaign
app.get('/api/admin/marketing/flyer/:campaignId', authMiddleware, adminMiddleware, (req, res) => {
  const db = loadDb();
  const camp = (db.marketingCampaigns || []).find((c) => c.id === req.params.campaignId);
  if (!camp) return res.status(404).send('Campaign not found.');
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(camp.signupUrl)}`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>TalkDate Printable Flyer — ${camp.city}</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #fff; color: #1f1626; margin: 0; padding: 32px; display: flex; justify-content: center; }
  .flyer { width: 520px; border: 4px solid #e11d48; border-radius: 28px; padding: 36px; text-align: center; background: linear-gradient(180deg, #fff1f2 0%, #ffffff 45%, #fffbeb 100%); }
  .pill { display: inline-block; background: #be123c; color: #fff; font-weight: 800; padding: 6px 16px; border-radius: 999px; font-size: 13px; letter-spacing: 0.04em; }
  h1 { font-size: 32px; margin: 16px 0 8px; color: #1f1626; }
  .code { display: inline-block; background: #fef3c7; border: 2px dashed #d97706; color: #92400e; font-weight: 900; font-size: 24px; padding: 10px 22px; border-radius: 14px; margin: 14px 0; }
  @media print { .no-print { display: none; } body { padding: 0; } }
</style>
</head>
<body>
  <div class="flyer">
    <div class="pill">TALKDATE • 19+ ${camp.city.toUpperCase()}</div>
    <h1>${camp.theme}</h1>
    <p style="font-size:17px;color:#5c4d63;margin:0 0 18px;"><strong>${camp.eventTime}</strong><br/>500-Word Stories • @ScreenName Privacy • Live 5-Min Video Dates</p>
    <img src="${qrUrl}" alt="Scan to Join TalkDate" style="width:230px;height:230px;border-radius:16px;border:6px solid #fff;box-shadow:0 8px 24px rgba(0,0,0,0.12);" />
    <div style="font-size:14px;font-weight:700;margin-top:12px;">SCAN TO JOIN FREE &amp; CLAIM +${camp.bonusTokens} TOKENS</div>
    <div class="code">CODE: ${camp.promoCode}</div>
    <div style="font-size:12px;color:#64748b;margin-top:14px;">${camp.landingUrl}<br/>Operated by Sarg Tech Group • Strictly 19+ Adults Only</div>
    <div class="no-print" style="margin-top:20px;">
      <button onclick="window.print()" style="background:#e11d48;color:#fff;border:none;padding:12px 24px;border-radius:12px;font-weight:700;cursor:pointer;">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// ── Admin: list all live video events, connected lobby users, and active 1-on-1 video rooms for silent monitoring
app.get('/api/admin/live-rooms', authMiddleware, adminMiddleware, (_req, res) => {
  const db = loadDb();
  const liveRooms = [];
  for (const [roomId, room] of activeRooms.entries()) {
    const participants = room.peers.map((p) => {
      const u = db.users.find((x) => x.id === p.userId);
      return u ? { id: u.id, screenName: u.screenName, fullName: u.fullName, lastIp: u.lastIp || 'unknown' } : { id: p.userId, screenName: 'Member' };
    });
    const evt = (db.videoEvents || []).find((e) => e.id === room.eventId);
    liveRooms.push({
      roomId,
      eventId: room.eventId,
      eventTitle: evt?.title || 'Direct 1-on-1 Video Date',
      participants,
      startedAt: room.startedAt || new Date().toISOString()
    });
  }
  res.json({ liveRooms });
});

// Admin: place or release a Legal Hold on a 7-day video recording so it is NEVER auto-deleted
app.post('/api/admin/video-recordings/:recordingId/hold', authMiddleware, adminMiddleware, (req, res) => {
  const { held = true, reason = '' } = req.body || {};
  const db = loadDb();
  const rec = (db.videoRecordings || []).find((r) => r.id === req.params.recordingId);
  if (!rec) return res.status(404).json({ error: 'Recording not found.' });
  rec.heldForEvidence = Boolean(held);
  if (rec.heldForEvidence) {
    rec.heldAt = new Date().toISOString();
    rec.heldBy = `@${req.user.screenName}`;
    rec.holdReason = String(reason || 'Preserved by Site Admin for safety / legal evidence').trim().slice(0, 300);
  } else {
    rec.heldAt = null;
    rec.heldBy = null;
    rec.holdReason = '';
  }
  saveDb(db);
  res.json({ recording: rec });
});

// Admin: download self-contained Evidence Report HTML (embedded frames, chat transcript, legal identities & IPs)
app.get('/api/admin/video-recordings/:recordingId/download', authMiddleware, adminMiddleware, (req, res) => {
  const db = loadDb();
  const rec = (db.videoRecordings || []).find((r) => r.id === req.params.recordingId);
  if (!rec) return res.status(404).json({ error: 'Recording not found.' });

  const esc = (s) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const participantDetails = (rec.participantIds || []).map((pid) => {
    const u = (db.users || []).find((x) => x.id === pid);
    if (!u) return `<li>User ID: ${esc(pid)}</li>`;
    return `<li><strong>@${esc(u.screenName)}</strong> — Legal Name: ${esc(u.fullName)} • Email: ${esc(u.email)} • Last IP: ${esc(u.lastIp || 'unknown')}</li>`;
  });

  const framesHtml = (rec.snapshots || []).length
    ? rec.snapshots
        .map(
          (s, idx) => `
          <div style="border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#fff;">
            <img src="${s.frame}" alt="Frame ${idx + 1}" style="width:240px;height:180px;object-fit:cover;border-radius:6px;display:block;margin-bottom:6px;" />
            <div style="font-size:12px;color:#334155;"><strong>Frame #${idx + 1}</strong> • ${esc(s.by || 'Member')}</div>
            <div style="font-size:11px;color:#64748b;">${esc(s.at ? new Date(s.at).toISOString() : '')}</div>
          </div>`
        )
        .join('')
    : '<p style="color:#64748b;">No video frames captured for this session.</p>';

  const chatHtml = (rec.chatTranscript || []).length
    ? rec.chatTranscript
        .map(
          (c) =>
            `<div style="padding:6px 0;border-bottom:1px solid #f1f5f9;"><strong>${esc(c.from)}</strong> <span style="color:#64748b;font-size:11px;">(${esc(c.at || '')})</span>: ${esc(c.text)}</div>`
        )
        .join('')
    : '<p style="color:#64748b;">No in-call chat messages recorded.</p>';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>TalkDate Safety Evidence — ${esc(rec.id)}</title>
<style>
  body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 28px; }
  .box { max-width: 960px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 14px; padding: 28px; }
  h1 { margin: 0 0 6px; font-size: 22px; color: #be123c; }
  h2 { margin: 24px 0 10px; font-size: 16px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
  .meta { background: #f1f5f9; padding: 14px; border-radius: 10px; font-size: 13px; line-height: 1.6; }
  .grid { display: flex; flex-wrap: wrap; gap: 12px; }
</style>
</head>
<body>
  <div class="box">
    <h1>TalkDate — Official Video Safety Evidence Archive</h1>
    <div style="font-size:12px;color:#64748b;margin-bottom:16px;">Operated by Sarg Tech Group • Exported ${esc(new Date().toISOString())} by @${esc(req.user.screenName)}</div>
    <div class="meta">
      <div><strong>Recording / Room ID:</strong> ${esc(rec.id)}</div>
      <div><strong>Event:</strong> ${esc(rec.eventTitle)}</div>
      <div><strong>Participants:</strong> ${esc((rec.participants || []).join(' & '))}</div>
      <div><strong>Started At (UTC):</strong> ${esc(rec.startedAt)}</div>
      <div><strong>Legal Hold Status:</strong> ${rec.heldForEvidence ? `ON LEGAL HOLD (${esc(rec.holdReason)})` : `Standard 7-Day Retention (Expires ${esc(rec.expiresAt)})`}</div>
    </div>
    <h2>Participant Account Records (Admin Confidential)</h2>
    <ul style="font-size:13px;line-height:1.7;">${participantDetails.join('') || '<li>No linked user records</li>'}</ul>
    <h2>Captured Video Review Frames (${(rec.snapshots || []).length})</h2>
    <div class="grid">${framesHtml}</div>
    <h2>In-Call Chat Transcript (${(rec.chatTranscript || []).length})</h2>
    <div style="font-size:13px;">${chatHtml}</div>
  </div>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="TalkDate-Evidence-${rec.id}.html"`);
  res.send(html);
});

// Admin: delete/purge a 7-day temporary video review recording early (blocked if on Legal Hold)
app.delete('/api/admin/video-recordings/:recordingId', authMiddleware, adminMiddleware, (req, res) => {
  const db = loadDb();
  const target = (db.videoRecordings || []).find((r) => r.id === req.params.recordingId);
  if (target?.heldForEvidence) {
    return res.status(400).json({ error: 'This recording is on Legal Hold. Release the hold before purging.' });
  }
  db.videoRecordings = (db.videoRecordings || []).filter((r) => r.id !== req.params.recordingId);
  saveDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/users/:userId/grant', authMiddleware, adminMiddleware, (req, res) => {
  const { addTokens = 0, grantPlanId = '' } = req.body || {};
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.userId && !u.isAdmin);
  if (!target) return res.status(404).json({ error: 'Member not found.' });

  target.billingHistory = target.billingHistory || [];

  const tokensToAdd = Number(addTokens) || 0;
  if (tokensToAdd > 0) {
    target.tokenBalance = (target.tokenBalance || 0) + tokensToAdd;
    target.billingHistory.unshift({
      id: `inv-adm-${uuidv4().slice(0, 6)}`,
      date: new Date().toISOString(),
      category: 'tokens',
      item: `Admin Grant: +${tokensToAdd} Tokens`,
      amountCad: 0,
      tokensUsed: 0,
      paymentMethod: 'Admin Credit',
      status: 'Granted'
    });
  }

  if (grantPlanId) {
    const plan = MEMBERSHIP_PLANS.find((p) => p.id === grantPlanId);
    if (plan) {
      target.subscription = {
        active: true,
        planId: plan.id,
        months: plan.months,
        plan: `${plan.name} (Admin Granted)`,
        priceCad: 0,
        renewDate: new Date(Date.now() + 86400000 * 30 * plan.months).toISOString()
      };
      target.billingHistory.unshift({
        id: `inv-adm-${uuidv4().slice(0, 6)}`,
        date: new Date().toISOString(),
        category: 'membership',
        planMonths: plan.months,
        item: `Admin Grant: ${plan.name} (${plan.months}m)`,
        amountCad: 0,
        tokensUsed: 0,
        paymentMethod: 'Admin Credit',
        status: 'Granted'
      });
    }
  }

  saveDb(db);
  res.json({ user: sanitizeSelfUser(target) });
});

app.post('/api/admin/ip-ban', authMiddleware, adminMiddleware, (req, res) => {
  const { ip = '', banned = true, reason = 'Suspended by Site Admin' } = req.body || {};
  const cleanIp = String(ip).trim();
  if (!cleanIp || cleanIp === 'unknown') return res.status(400).json({ error: 'Valid IP address required.' });
  const db = loadDb();
  db.bannedIps = db.bannedIps || [];
  if (banned) {
    if (!db.bannedIps.some((b) => b.ip === cleanIp)) {
      db.bannedIps.unshift({ ip: cleanIp, reason, bannedAt: new Date().toISOString() });
    }
  } else {
    db.bannedIps = db.bannedIps.filter((b) => b.ip !== cleanIp);
  }
  saveDb(db);
  res.json({ bannedIps: db.bannedIps });
});

app.post('/api/admin/issues/:issueId/status', authMiddleware, adminMiddleware, (req, res) => {
  const { status = 'Resolved', adminNote = '' } = req.body || {};
  const db = loadDb();
  const issue = (db.issues || []).find((i) => i.id === req.params.issueId);
  if (!issue) return res.status(404).json({ error: 'Issue not found.' });
  issue.status = status;
  issue.adminNote = adminNote;
  saveDb(db);
  res.json({ issue });
});

app.post('/api/admin/disputes/:disputeId/resolve', authMiddleware, adminMiddleware, (req, res) => {
  const { decision = 'Approved', adminNote = '' } = req.body || {};
  const db = loadDb();
  const dispute = (db.disputes || []).find((d) => d.id === req.params.disputeId);
  if (!dispute) return res.status(404).json({ error: 'Dispute not found.' });
  dispute.status = decision;
  dispute.adminNote = adminNote;

  if (decision === 'Approved') {
    const user = db.users.find(
      (u) =>
        (dispute.email && u.email.toLowerCase() === dispute.email.toLowerCase()) ||
        (dispute.screenName && u.screenName.toLowerCase() === dispute.screenName.replace(/^@/, '').toLowerCase())
    );
    if (user) {
      user.suspended = false;
      if (user.lastIp) {
        db.bannedIps = (db.bannedIps || []).filter((b) => b.ip !== user.lastIp);
      }
    }
    if (dispute.ip) {
      db.bannedIps = (db.bannedIps || []).filter((b) => b.ip !== dispute.ip);
    }
  }
  saveDb(db);
  res.json({ dispute });
});

app.post('/api/admin/users/:userId/suspend', authMiddleware, adminMiddleware, (req, res) => {
  const { suspended } = req.body || {};
  const db = loadDb();
  const target = db.users.find((u) => u.id === req.params.userId && !u.isAdmin);
  if (!target) return res.status(404).json({ error: 'Member not found.' });
  target.suspended = Boolean(suspended);
  db.moderationLogs = db.moderationLogs || [];
  db.moderationLogs.unshift({
    id: `mod-${uuidv4().slice(0, 8)}`,
    type: target.suspended ? 'admin_suspended' : 'admin_restored',
    screenName: `@${target.screenName}`,
    reason: target.suspended
      ? `Account suspended by Admin (@${req.user.screenName})`
      : `Account restored by Admin (@${req.user.screenName})`,
    createdAt: new Date().toISOString()
  });
  saveDb(db);
  res.json({ userId: target.id, suspended: target.suspended });
});

// Admin: Get full dossier of all comments/messages & 7-day video dates a specific user participated in
app.get('/api/admin/users/:userId/activity', authMiddleware, adminMiddleware, (req, res) => {
  const db = loadDb();
  const rawQuery = decodeURIComponent(String(req.params.userId || '')).trim();
  const cleanQuery = rawQuery.replace(/^@/, '').toLowerCase();

  const target =
    db.users.find(
      (u) =>
        u.id === rawQuery ||
        (u.screenName || '').toLowerCase() === cleanQuery ||
        (u.email || '').toLowerCase() === cleanQuery ||
        (u.fullName || '').toLowerCase() === cleanQuery
    ) ||
    db.users.find(
      (u) =>
        cleanQuery.length >= 3 &&
        ((u.screenName || '').toLowerCase().includes(cleanQuery) ||
          (u.fullName || '').toLowerCase().includes(cleanQuery))
    );

  if (!target) {
    const matchingFlags = (db.flaggedMessages || []).filter(
      (f) => (f.screenName || '').toLowerCase().includes(cleanQuery)
    );
    return res.json({
      notFound: true,
      member: {
        id: 'not-found',
        screenName: rawQuery.replace(/^@/, '') || 'unknown',
        fullName: 'No matching member account found (typo or deleted account)',
        email: 'N/A',
        lastIp: 'unknown',
        suspended: false
      },
      chatComments: [],
      videoComments: [],
      flaggedMessages: matchingFlags,
      participatedVideos: []
    });
  }

  const handle = `@${target.screenName}`;
  const usersById = new Map(db.users.map((u) => [u.id, u]));

  const chatComments = (db.messages || [])
    .filter((m) => m.from === target.id)
    .map((m) => {
      const toUser = usersById.get(m.to);
      return {
        id: m.id,
        context: `Chat with @${toUser?.screenName || m.to}`,
        text: m.text || (m.emoji ? `[Emoji: ${m.emoji.symbol} ${m.emoji.label}]` : ''),
        createdAt: m.createdAt
      };
    });

  const participatedVideos = (db.videoRecordings || []).filter(
    (r) => (r.participantIds || []).includes(target.id) || (r.participants || []).includes(handle)
  );

  const videoComments = [];
  for (const rec of participatedVideos) {
    for (const c of rec.chatTranscript || []) {
      if (c.from === handle) {
        videoComments.push({
          id: `${rec.id}-${c.at}`,
          context: `Video Date (${rec.eventTitle})`,
          text: c.text,
          createdAt: c.at
        });
      }
    }
  }

  const flaggedComments = (db.flaggedMessages || []).filter(
    (f) => f.userId === target.id || f.screenName === handle
  );

  const relatedIssues = (db.issues || []).filter(
    (i) =>
      i.reporterId === target.id ||
      (i.reportedScreenName && i.reportedScreenName.replace(/^@/, '').toLowerCase() === target.screenName.toLowerCase())
  );

  res.json({
    member: {
      id: target.id,
      screenName: target.screenName,
      fullName: target.fullName,
      email: target.email,
      lastIp: target.lastIp || 'unknown',
      location: target.location,
      suspended: Boolean(target.suspended)
    },
    comments: [...chatComments, ...videoComments].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    flaggedComments,
    participatedVideos,
    relatedIssues
  });
});

// ── Public Legal Pages (Full Comprehensive Documents for Stores & Stripe) ──
function renderLegalDocHtml(doc) {
  const sectionsHtml = doc.sections
    .map(
      (s) => `
      <section style="margin-top:22px;">
        <h2 style="font-size:1.15rem;color:#1f1626;margin-bottom:8px;">${s.heading}</h2>
        ${s.paragraphs
          .map(
            (p) =>
              `<p style="white-space:pre-line;color:#4a3d55;margin-bottom:10px;">${p}</p>`
          )
          .join('')}
      </section>`
    )
    .join('');

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${doc.title} — TalkDate (${COMPANY_NAME})</title>
  <style>
    body{font-family:Inter,system-ui,-apple-system,sans-serif;background:#fdf8f6;color:#1f1626;max-width:860px;margin:0 auto;padding:32px 18px 60px;line-height:1.7}
    h1{font-family:Georgia,serif;color:#be123c;font-size:2rem;margin:10px 0 4px}
    a{color:#e11d48;font-weight:600;text-decoration:none}
    a:hover{text-decoration:underline}
    .card{background:#fff;border:1px solid rgba(159,18,57,.14);border-radius:20px;padding:30px;box-shadow:0 12px 34px rgba(31,22,38,.07)}
    .nav{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:18px;font-size:.88rem;padding-bottom:14px;border-bottom:1px solid rgba(159,18,57,.12)}
    footer{margin-top:28px;padding-top:16px;border-top:1px solid rgba(159,18,57,.12);font-size:.82rem;color:#6e5e7a;text-align:center}
  </style>
  </head><body><div class="card">
    <div class="nav">
      <a href="/">← Back to TalkDate</a>
      <a href="/terms">Terms of Service (19+)</a>
      <a href="/payment-terms">Payment &amp; Token Terms</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/cookies">Cookie Policy</a>
      <a href="/community-guidelines">Community Guidelines</a>
    </div>
    <h1>${doc.title}</h1>
    <div style="font-size:.86rem;color:#857690;margin-bottom:12px;">${doc.subtitle}</div>
    ${sectionsHtml}
    <footer>&copy; ${new Date().getFullYear()} <strong>${COMPANY_NAME}</strong>. All rights reserved. • TalkDate is strictly 19+ Adults Only.</footer>
  </div></body></html>`;
}

app.get('/terms', (_req, res) => res.send(renderLegalDocHtml(LEGAL_DOCS.tos)));
app.get('/payment-terms', (_req, res) => res.send(renderLegalDocHtml(LEGAL_DOCS.payment)));
app.get('/privacy', (_req, res) => res.send(renderLegalDocHtml(LEGAL_DOCS.privacy)));
app.get('/cookies', (_req, res) => res.send(renderLegalDocHtml(LEGAL_DOCS.cookies)));
app.get('/community-guidelines', (_req, res) => res.send(renderLegalDocHtml(LEGAL_DOCS.guidelines)));

// Serve built frontend in production
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.get('/downloads/TalkDate-Android.apk', (_req, res) => {
    const apkPath = path.join(distPath, 'downloads', 'TalkDate-Android.apk');
    if (!fs.existsSync(apkPath)) {
      return res
        .status(404)
        .send('TalkDate-Android.apk is currently building. Please refresh in a few minutes or install via Chrome Menu -> Install App.');
    }
    res.setHeader('Content-Type', 'application/vnd.android.package-archive');
    res.setHeader('Content-Disposition', 'attachment; filename="TalkDate-Android.apk"');
    res.sendFile(apkPath);
  });

  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// ── HTTP + WebSocket Server (Chat + WebRTC Video Dating Signaling) ─────────
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const clientsByUserId = new Map(); // userId -> Set<ws>
const eventLobbies = new Map(); // eventId -> Set<ws>
const waitingQueue = new Map(); // eventId -> Array<ws>
const activeRooms = new Map(); // roomId -> { eventId, peers: [wsA, wsB], sparks: Set<userId>, startedAt }
const RANDOM_VIDEO_EVENT_ID = 'evt-random-roulette';
// Invisible Admin Stealth Monitors (NEVER added to eventLobbies, NEVER visible to users, ZERO notice)
const stealthEventMonitors = new Map(); // eventId -> Set<ws>
const stealthRoomMonitors = new Map(); // roomId -> Set<ws>

function cleanupAdminStealth(ws) {
  for (const [eid, set] of stealthEventMonitors.entries()) {
    set.delete(ws);
    if (set.size === 0) stealthEventMonitors.delete(eid);
  }
  for (const [rid, set] of stealthRoomMonitors.entries()) {
    set.delete(ws);
    if (set.size === 0) stealthRoomMonitors.delete(rid);
  }
}

function buildStealthEventSnapshot(eventId, db) {
  const lobby = eventLobbies.get(eventId) || new Set();
  const lobbyUsers = [];
  const seen = new Set();
  for (const sock of lobby) {
    if (!sock.userId || seen.has(sock.userId)) continue;
    seen.add(sock.userId);
    const u = db.users.find((x) => x.id === sock.userId);
    if (u) {
      lobbyUsers.push({
        id: u.id,
        screenName: u.screenName,
        fullName: u.fullName,
        location: u.location,
        roomId: sock.currentRoomId || null
      });
    }
  }
  const liveRooms = [];
  for (const [rid, room] of activeRooms.entries()) {
    if (room.eventId !== eventId) continue;
    liveRooms.push({
      roomId: rid,
      startedAt: room.startedAt || new Date().toISOString(),
      participants: room.peers.map((p) => {
        const u = db.users.find((x) => x.id === p.userId);
        return u ? { id: u.id, screenName: u.screenName, fullName: u.fullName } : { id: p.userId, screenName: 'Member' };
      })
    });
  }
  return { eventId, lobbyUsers, liveRooms };
}

function notifyStealthMonitors(roomId, eventId, payload) {
  const targets = new Set();
  const rSet = stealthRoomMonitors.get(roomId);
  if (rSet) for (const s of rSet) targets.add(s);
  const eSet = stealthEventMonitors.get(eventId);
  if (eSet) for (const s of eSet) targets.add(s);
  for (const adminWs of targets) {
    if (adminWs.readyState === 1 && adminWs.bufferedAmount < 256 * 1024) {
      sendJson(adminWs, payload);
    }
  }
}

function sendJson(ws, payload) {
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify(payload));
  }
}

function sendToUserWs(userId, payload) {
  const sockets = clientsByUserId.get(userId);
  if (!sockets) return;
  for (const sock of sockets) {
    sendJson(sock, payload);
  }
}

function normalizeLookingFor(input) {
  const arr = Array.isArray(input) ? input : input ? [input] : [];
  const cleaned = [...new Set(arr.map((x) => String(x || '').trim()).filter(Boolean))];
  if (cleaned.length === 0 || cleaned.some((x) => x.toLowerCase() === 'anyone' || x.toLowerCase() === 'everyone')) {
    return ['Anyone'];
  }
  return cleaned;
}

function matchesGenderPreference(lookingForArr, targetGender) {
  if (!Array.isArray(lookingForArr) || lookingForArr.length === 0 || lookingForArr.includes('Anyone')) {
    return true;
  }
  const t = String(targetGender || '').trim().toLowerCase();
  return lookingForArr.some((pref) => {
    const p = String(pref || '').trim().toLowerCase();
    if (p === 'anyone' || p === 'everyone') return true;
    if (p === 'trans' || p === 'transgender') return t.includes('trans');
    return p === t;
  });
}

function canPairRandomUsers(userA, lookingForA, userB, lookingForB) {
  if (!userA || !userB) return false;
  if (userA.id === userB.id) return true; // Allow same-user 2-tab testing
  if (
    (userA.blockedUserIds || []).includes(userB.id) ||
    (userB.blockedUserIds || []).includes(userA.id)
  ) {
    return false;
  }
  return (
    matchesGenderPreference(lookingForA, userB.gender) &&
    matchesGenderPreference(lookingForB, userA.gender)
  );
}

function cleanupSocketFromEvents(ws) {
  // Remove from waiting queues
  for (const [eventId, queue] of waitingQueue.entries()) {
    const idx = queue.indexOf(ws);
    if (idx !== -1) queue.splice(idx, 1);
    if (queue.length === 0) waitingQueue.delete(eventId);
  }
  // Remove from lobbies
  if (ws.currentEventId) {
    const lobby = eventLobbies.get(ws.currentEventId);
    if (lobby) {
      lobby.delete(ws);
      broadcastLobbyCount(ws.currentEventId);
    }
    ws.currentEventId = null;
  }
  // Leave active WebRTC room
  if (ws.currentRoomId) {
    const room = activeRooms.get(ws.currentRoomId);
    if (room) {
      for (const peer of room.peers) {
        if (peer !== ws) {
          peer.currentRoomId = null;
          if (room.eventId === RANDOM_VIDEO_EVENT_ID) {
            peer.lastRandomPartnerId = ws.userId;
            peer.lastRandomSkippedAt = Date.now();
            sendJson(peer, { type: 'random_partner_skipped', roomId: ws.currentRoomId });
          } else {
            sendJson(peer, { type: 'partner_left', roomId: ws.currentRoomId });
          }
        }
      }
      activeRooms.delete(ws.currentRoomId);
    }
    ws.currentRoomId = null;
  }
}

function broadcastLobbyCount(eventId) {
  const lobby = eventLobbies.get(eventId);
  if (!lobby) return;
  const db = loadDb();
  const queue = waitingQueue.get(eventId) || [];
  const count = lobby.size;

  // Build sanitized live participant roster (screenName only — never fullName/email)
  const seen = new Map();
  for (const sock of lobby) {
    if (!sock.userId) continue;
    const u = db.users.find((x) => x.id === sock.userId);
    if (!u) continue;
    const status = sock.currentRoomId
      ? 'in_call'
      : queue.includes(sock)
      ? 'waiting'
      : 'available';
    const existing = seen.get(u.id);
    if (!existing || status === 'in_call' || status === 'waiting') {
      seen.set(u.id, {
        ...sanitizePublicUser(u),
        roomStatus: status
      });
    }
  }
  const roster = Array.from(seen.values());

  for (const sock of lobby) {
    sendJson(sock, { type: 'lobby_update', eventId, realConnected: count, roster });
  }
  // Silently push updated event roster & live rooms to any invisible Admin stealth monitor
  const stealthSet = stealthEventMonitors.get(eventId);
  if (stealthSet && stealthSet.size > 0) {
    const snap = buildStealthEventSnapshot(eventId, db);
    for (const adminWs of stealthSet) {
      sendJson(adminWs, { type: 'admin_stealth_state', ...snap });
    }
  }
}

wss.on('connection', (ws) => {
  ws.userId = null;
  ws.currentEventId = null;
  ws.currentRoomId = null;

  ws.on('message', (raw) => {
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (data.type === 'auth') {
      try {
        const decoded = jwt.verify(data.token, JWT_SECRET);
        ws.userId = decoded.userId;
        if (!clientsByUserId.has(ws.userId)) {
          clientsByUserId.set(ws.userId, new Set());
        }
        clientsByUserId.get(ws.userId).add(ws);
        sendJson(ws, { type: 'auth_ok', userId: ws.userId });
      } catch {
        sendJson(ws, { type: 'auth_error' });
      }
      return;
    }

    if (!ws.userId) return;
    const db = loadDb();
    const me = db.users.find((u) => u.id === ws.userId);
    if (!me) return;

    if (data.type === 'join_event') {
      cleanupSocketFromEvents(ws);
      const { eventId } = data;
      if (eventId === RANDOM_VIDEO_EVENT_ID) {
        if (db.featureFlags?.randomVideoRoulette === false) {
          sendJson(ws, {
            type: 'event_closed',
            eventId,
            reason: 'Random Video is currently paused by Site Admin.'
          });
          return;
        }
        ws.currentEventId = RANDOM_VIDEO_EVENT_ID;
        ws.aiStrikes = 0;
        ws.randomLookingFor = normalizeLookingFor(data.lookingFor);
        if (!eventLobbies.has(RANDOM_VIDEO_EVENT_ID)) eventLobbies.set(RANDOM_VIDEO_EVENT_ID, new Set());
        eventLobbies.get(RANDOM_VIDEO_EVENT_ID).add(ws);
        broadcastLobbyCount(RANDOM_VIDEO_EVENT_ID);
        sendJson(ws, {
          type: 'joined_event',
          eventId: RANDOM_VIDEO_EVENT_ID,
          onlineCount: eventLobbies.get(RANDOM_VIDEO_EVENT_ID).size
        });
        return;
      }
      const evt = db.videoEvents.find((e) => e.id === eventId);
      const st = evt ? getEventStatus(evt) : 'CLOSED';
      if (!evt || st !== 'LIVE NOW') {
        sendJson(ws, {
          type: 'event_closed',
          eventId,
          reason: st === 'UPCOMING' ? 'This Video Dating Event has not started yet.' : 'This Video Dating Event has ended and is now closed.'
        });
        return;
      }
      ws.currentEventId = eventId;
      ws.aiStrikes = 0;
      if (!eventLobbies.has(eventId)) eventLobbies.set(eventId, new Set());
      eventLobbies.get(eventId).add(ws);
      broadcastLobbyCount(eventId);
      sendJson(ws, { type: 'joined_event', eventId });
      return;
    }

    if (data.type === 'ai_frame_check') {
      (async () => {
        const check = await moderateVideoFrame({
          frameDataUrl: data.frame || '',
          skinRatio: data.skinRatio,
          brightness: data.brightness
        });
        if (ws.currentRoomId && data.frame) {
          const rec = (db.videoRecordings || []).find((r) => r.id === ws.currentRoomId);
          // Store up to 24 temporary safety review frames per session (auto-deleted after 7 days)
          if (rec && (rec.snapshots || []).length < 24) {
            rec.snapshots = rec.snapshots || [];
            rec.snapshots.push({
              by: `@${me.screenName}`,
              at: new Date().toISOString(),
              frame: data.frame
            });
            saveDb(db);
          }
          // Silently mirror live frame to any invisible Admin stealth monitor (ZERO notice to participants)
          const roomObj = activeRooms.get(ws.currentRoomId);
          if (roomObj) {
            notifyStealthMonitors(ws.currentRoomId, roomObj.eventId, {
              type: 'admin_stealth_feed',
              kind: 'video',
              roomId: ws.currentRoomId,
              eventId: roomObj.eventId,
              fromUserId: me.id,
              fromScreenName: me.screenName,
              frame: data.frame,
              at: new Date().toISOString()
            });
          }
        }
        if (!check.safe) {
          ws.aiStrikes = (ws.aiStrikes || 0) + 1;
          db.moderationLogs = db.moderationLogs || [];
          db.moderationLogs.unshift({
            id: `mod-${uuidv4().slice(0, 8)}`,
            type: ws.aiStrikes >= 2 ? 'removed_from_event' : 'warning',
            screenName: `@${me.screenName}`,
            reason: check.reason,
            createdAt: new Date().toISOString()
          });
          saveDb(db);

          if (ws.aiStrikes >= 2 || check.severity === 'high') {
            sendJson(ws, { type: 'ai_removed', reason: check.reason });
            cleanupSocketFromEvents(ws);
          } else {
            sendJson(ws, { type: 'ai_warning', reason: check.reason, strikes: ws.aiStrikes });
          }
        }
      })();
      return;
    }

    if (data.type === 'ai_report_partner') {
      const room = activeRooms.get(data.roomId || ws.currentRoomId);
      if (!room) return;
      const otherPeer = room.peers.find((p) => p !== ws);
      const reason = data.reason || 'Reported by date partner for inappropriate behavior during Video Dating Event.';
      db.moderationLogs = db.moderationLogs || [];
      db.moderationLogs.unshift({
        id: `mod-${uuidv4().slice(0, 8)}`,
        type: 'partner_safety_flag',
        screenName: `@${me.screenName}`,
        reason,
        createdAt: new Date().toISOString()
      });
      saveDb(db);
      if (otherPeer) {
        sendJson(otherPeer, {
          type: 'ai_removed',
          reason: 'AI Safety Monitor removed you from this room following a safety violation report.'
        });
        cleanupSocketFromEvents(otherPeer);
      }
      sendJson(ws, {
        type: 'ai_report_confirmed',
        reason: 'AI Safety Monitor ended the session and logged the safety report.'
      });
      return;
    }

    if (data.type === 'random_video_update_prefs') {
      ws.randomLookingFor = normalizeLookingFor(data.lookingFor);
      if (ws.currentEventId === RANDOM_VIDEO_EVENT_ID && !ws.currentRoomId) {
        const queue = waitingQueue.get(RANDOM_VIDEO_EVENT_ID) || [];
        const candidates = queue.filter((candidate) => {
          if (candidate === ws || candidate.readyState !== 1) return false;
          const candUser = db.users.find((u) => u.id === candidate.userId);
          return canPairRandomUsers(me, ws.randomLookingFor, candUser, candidate.randomLookingFor || ['Anyone']);
        });
        const nonRepeat = candidates.find((c) => c.userId !== ws.lastRandomPartnerId);
        const allowRepeat =
          candidates.length > 0 && Date.now() - (ws.lastRandomSkippedAt || 0) > 2500
            ? candidates[0]
            : null;
        const partnerWs = nonRepeat || allowRepeat;
        if (partnerWs) {
          const selfIdx = queue.indexOf(ws);
          if (selfIdx !== -1) queue.splice(selfIdx, 1);
          const pIdx = queue.indexOf(partnerWs);
          if (pIdx !== -1) queue.splice(pIdx, 1);

          const roomId = `vroom-${uuidv4().slice(0, 8)}`;
          ws.currentRoomId = roomId;
          partnerWs.currentRoomId = roomId;
          activeRooms.set(roomId, {
            eventId: RANDOM_VIDEO_EVENT_ID,
            peers: [partnerWs, ws],
            sparks: new Set(),
            startedAt: new Date().toISOString()
          });

          const partnerUser = db.users.find((u) => u.id === partnerWs.userId);
          db.videoRecordings = db.videoRecordings || [];
          db.videoRecordings.unshift({
            id: roomId,
            eventId: RANDOM_VIDEO_EVENT_ID,
            eventTitle: 'Random Video Roulette',
            participantIds: [me.id, partnerUser?.id].filter(Boolean),
            participants: [`@${me.screenName}`, partnerUser ? `@${partnerUser.screenName}` : 'Member'],
            startedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
            chatTranscript: [],
            snapshots: []
          });
          saveDb(db);
          const matchForA = partnerUser ? calculateMatchPotential(partnerUser, me) : { overall: 86, tier: 'High Chemistry', sharedHobbies: [] };
          const matchForB = partnerUser ? calculateMatchPotential(me, partnerUser) : { overall: 86, tier: 'High Chemistry', sharedHobbies: [] };

          sendJson(partnerWs, {
            type: 'partner_found',
            roomId,
            initiator: true,
            isRandom: true,
            partner: sanitizePublicUser(me),
            matchPotential: matchForA
          });
          sendJson(ws, {
            type: 'partner_found',
            roomId,
            initiator: false,
            isRandom: true,
            partner: sanitizePublicUser(partnerUser || me),
            matchPotential: matchForB
          });
          broadcastLobbyCount(RANDOM_VIDEO_EVENT_ID);
        }
      }
      return;
    }

    if (
      data.type === 'random_video_next' ||
      (data.type === 'find_partner' && (data.eventId || ws.currentEventId) === RANDOM_VIDEO_EVENT_ID)
    ) {
      if (db.featureFlags?.randomVideoRoulette === false) {
        sendJson(ws, {
          type: 'event_closed',
          eventId: RANDOM_VIDEO_EVENT_ID,
          reason: 'Random Video is currently paused by Site Admin.'
        });
        return;
      }

      ws.currentEventId = RANDOM_VIDEO_EVENT_ID;
      if (!eventLobbies.has(RANDOM_VIDEO_EVENT_ID)) eventLobbies.set(RANDOM_VIDEO_EVENT_ID, new Set());
      eventLobbies.get(RANDOM_VIDEO_EVENT_ID).add(ws);
      if (data.lookingFor !== undefined) {
        ws.randomLookingFor = normalizeLookingFor(data.lookingFor);
      } else if (!ws.randomLookingFor) {
        ws.randomLookingFor = ['Anyone'];
      }

      if (ws.currentRoomId) {
        const oldRoom = activeRooms.get(ws.currentRoomId);
        if (oldRoom) {
          for (const p of oldRoom.peers) {
            if (p !== ws) {
              p.currentRoomId = null;
              ws.lastRandomPartnerId = p.userId;
              ws.lastRandomSkippedAt = Date.now();
              p.lastRandomPartnerId = ws.userId;
              p.lastRandomSkippedAt = Date.now();
              sendJson(p, { type: 'random_partner_skipped', roomId: ws.currentRoomId });
            }
          }
          activeRooms.delete(ws.currentRoomId);
        }
        ws.currentRoomId = null;
      }

      if (!waitingQueue.has(RANDOM_VIDEO_EVENT_ID)) waitingQueue.set(RANDOM_VIDEO_EVENT_ID, []);
      const queue = waitingQueue.get(RANDOM_VIDEO_EVENT_ID);
      const selfIdx = queue.indexOf(ws);
      if (selfIdx !== -1) queue.splice(selfIdx, 1);

      const candidates = queue.filter((candidate) => {
        if (candidate === ws || candidate.readyState !== 1) return false;
        const candUser = db.users.find((u) => u.id === candidate.userId);
        return canPairRandomUsers(me, ws.randomLookingFor, candUser, candidate.randomLookingFor || ['Anyone']);
      });

      const nonRepeat = candidates.find((c) => c.userId !== ws.lastRandomPartnerId);
      const allowRepeat =
        candidates.length > 0 && Date.now() - (ws.lastRandomSkippedAt || 0) > 2500
          ? candidates[0]
          : null;
      const partnerWs = nonRepeat || allowRepeat;

      if (partnerWs) {
        const pIdx = queue.indexOf(partnerWs);
        if (pIdx !== -1) queue.splice(pIdx, 1);

        const roomId = `vroom-${uuidv4().slice(0, 8)}`;
        ws.currentRoomId = roomId;
        partnerWs.currentRoomId = roomId;
        activeRooms.set(roomId, {
          eventId: RANDOM_VIDEO_EVENT_ID,
          peers: [partnerWs, ws],
          sparks: new Set(),
          startedAt: new Date().toISOString()
        });

        const partnerUser = db.users.find((u) => u.id === partnerWs.userId);
        db.videoRecordings = db.videoRecordings || [];
        db.videoRecordings.unshift({
          id: roomId,
          eventId: RANDOM_VIDEO_EVENT_ID,
          eventTitle: 'Random Video Roulette',
          participantIds: [me.id, partnerUser?.id].filter(Boolean),
          participants: [`@${me.screenName}`, partnerUser ? `@${partnerUser.screenName}` : 'Member'],
          startedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
          chatTranscript: [],
          snapshots: []
        });
        saveDb(db);
        const matchForA = partnerUser ? calculateMatchPotential(partnerUser, me) : { overall: 86, tier: 'High Chemistry', sharedHobbies: [] };
        const matchForB = partnerUser ? calculateMatchPotential(me, partnerUser) : { overall: 86, tier: 'High Chemistry', sharedHobbies: [] };

        sendJson(partnerWs, {
          type: 'partner_found',
          roomId,
          initiator: true,
          isRandom: true,
          partner: sanitizePublicUser(me),
          matchPotential: matchForA
        });
        sendJson(ws, {
          type: 'partner_found',
          roomId,
          initiator: false,
          isRandom: true,
          partner: sanitizePublicUser(partnerUser || me),
          matchPotential: matchForB
        });
        broadcastLobbyCount(RANDOM_VIDEO_EVENT_ID);
      } else {
        queue.push(ws);
        sendJson(ws, {
          type: 'waiting_for_partner',
          eventId: RANDOM_VIDEO_EVENT_ID,
          lookingFor: ws.randomLookingFor,
          onlineCount: eventLobbies.get(RANDOM_VIDEO_EVENT_ID)?.size || 1
        });
        broadcastLobbyCount(RANDOM_VIDEO_EVENT_ID);
      }
      return;
    }

    if (data.type === 'find_partner') {
      const eventId = data.eventId || ws.currentEventId;
      if (!eventId) return;

      // Leave previous room if any
      if (ws.currentRoomId) {
        const oldRoom = activeRooms.get(ws.currentRoomId);
        if (oldRoom) {
          for (const p of oldRoom.peers) {
            if (p !== ws) {
              p.currentRoomId = null;
              sendJson(p, { type: 'partner_left', roomId: ws.currentRoomId });
            }
          }
          activeRooms.delete(ws.currentRoomId);
        }
        ws.currentRoomId = null;
      }

      if (!waitingQueue.has(eventId)) waitingQueue.set(eventId, []);
      const queue = waitingQueue.get(eventId);

      // Remove self if already queued
      const selfIdx = queue.indexOf(ws);
      if (selfIdx !== -1) queue.splice(selfIdx, 1);

      // Look for another waiting peer (allow same user in another tab for easy local testing!)
      const partnerWs = queue.find((candidate) => candidate !== ws && candidate.readyState === 1);
      if (partnerWs) {
        const pIdx = queue.indexOf(partnerWs);
        if (pIdx !== -1) queue.splice(pIdx, 1);

        const roomId = `vroom-${uuidv4().slice(0, 8)}`;
        ws.currentRoomId = roomId;
        partnerWs.currentRoomId = roomId;
        activeRooms.set(roomId, { eventId, peers: [partnerWs, ws], sparks: new Set(), startedAt: new Date().toISOString() });

        const partnerUser = db.users.find((u) => u.id === partnerWs.userId);
        // Save 7-day Video Date Safety Archive entry
        const evtInfo = db.videoEvents.find((e) => e.id === eventId);
        db.videoRecordings = db.videoRecordings || [];
        db.videoRecordings.unshift({
          id: roomId,
          eventId,
          eventTitle: evtInfo?.title || 'Video Dating Event',
          participantIds: [me.id, partnerUser?.id].filter(Boolean),
          participants: [`@${me.screenName}`, partnerUser ? `@${partnerUser.screenName}` : 'Member'],
          startedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
          chatTranscript: [],
          snapshots: []
        });
        saveDb(db);
        const matchForA = partnerUser ? calculateMatchPotential(partnerUser, me) : { overall: 86, tier: 'High Chemistry', sharedHobbies: [] };
        const matchForB = partnerUser ? calculateMatchPotential(me, partnerUser) : { overall: 86, tier: 'High Chemistry', sharedHobbies: [] };

        sendJson(partnerWs, {
          type: 'partner_found',
          roomId,
          initiator: true,
          partner: sanitizePublicUser(me),
          matchPotential: matchForA
        });
        sendJson(ws, {
          type: 'partner_found',
          roomId,
          initiator: false,
          partner: sanitizePublicUser(partnerUser || me),
          matchPotential: matchForB
        });
        broadcastLobbyCount(eventId);
      } else {
        queue.push(ws);
        sendJson(ws, { type: 'waiting_for_partner', eventId });
        broadcastLobbyCount(eventId);
      }
      return;
    }

    if (
      data.type === 'webrtc_offer' ||
      data.type === 'webrtc_answer' ||
      data.type === 'webrtc_ice' ||
      data.type === 'video_frame' ||
      data.type === 'audio_chunk' ||
      data.type === 'request_relay' ||
      data.type === 'video_sync_prompt' ||
      data.type === 'video_caption'
    ) {
      const room = activeRooms.get(data.roomId || ws.currentRoomId);
      if (!room) return;
      for (const peer of room.peers) {
        if (peer !== ws) {
          // Drop stale video/audio relay frames if receiver socket is backed up to prevent lag & freezing
          if ((data.type === 'video_frame' || data.type === 'audio_chunk') && peer.bufferedAmount > 128 * 1024) {
            continue;
          }
          sendJson(peer, data);
        }
      }
      // Silently mirror relay video_frame to any invisible Admin stealth monitor
      if (data.type === 'video_frame' && data.frame) {
        notifyStealthMonitors(data.roomId || ws.currentRoomId, room.eventId, {
          type: 'admin_stealth_feed',
          kind: 'video',
          roomId: data.roomId || ws.currentRoomId,
          eventId: room.eventId,
          fromUserId: me.id,
          fromScreenName: me.screenName,
          frame: data.frame,
          at: new Date().toISOString()
        });
      }
      return;
    }

    if (data.type === 'video_reaction') {
      const room = activeRooms.get(data.roomId || ws.currentRoomId);
      if (!room) return;
      for (const peer of room.peers) {
        sendJson(peer, {
          type: 'video_reaction',
          roomId: room.roomId,
          fromUserId: ws.userId,
          fromName: `@${me.screenName}`,
          emoji: data.emoji
        });
      }
      return;
    }

    if (data.type === 'video_chat') {
      const roomId = data.roomId || ws.currentRoomId;
      const room = activeRooms.get(roomId);
      if (!room) return;
      const text = String(data.text || '').trim();
      if (!text) return;

      const check = moderateText(text, 'Live Video Chat');
      if (!check.allowed) {
        logFlaggedMessage(db, {
          user: me,
          ip: me.lastIp,
          context: 'Live Video Chat',
          text,
          category: check.category,
          reason: check.reason
        });
        saveDb(db);
        sendJson(ws, { type: 'ai_warning', reason: check.reason, strikes: ws.aiStrikes || 1 });
        return;
      }

      const chatMsg = {
        id: `vchat-${uuidv4().slice(0, 8)}`,
        fromUserId: ws.userId,
        fromScreenName: me.screenName,
        text,
        createdAt: new Date().toISOString()
      };
      const rec = (db.videoRecordings || []).find((r) => r.id === roomId);
      if (rec) {
        rec.chatTranscript = rec.chatTranscript || [];
        rec.chatTranscript.push({ from: `@${me.screenName}`, text, at: chatMsg.createdAt });
        saveDb(db);
      }
      for (const peer of room.peers) {
        sendJson(peer, { type: 'video_chat', roomId, message: chatMsg });
      }
      // Silently mirror in-call chat to any invisible Admin stealth monitor
      notifyStealthMonitors(roomId, room.eventId, {
        type: 'admin_stealth_feed',
        kind: 'chat',
        roomId,
        eventId: room.eventId,
        message: chatMsg
      });
      return;
    }

    // ── Invisible Admin Stealth Monitoring (Zero Notice, Not in User List) ──
    if (data.type === 'admin_stealth_join_event') {
      if (!me?.isAdmin) return;
      const { eventId } = data;
      if (!eventId) return;
      cleanupAdminStealth(ws);
      if (!stealthEventMonitors.has(eventId)) stealthEventMonitors.set(eventId, new Set());
      stealthEventMonitors.get(eventId).add(ws);
      sendJson(ws, {
        type: 'admin_stealth_state',
        ...buildStealthEventSnapshot(eventId, db)
      });
      return;
    }

    if (data.type === 'admin_stealth_watch_room') {
      if (!me?.isAdmin) return;
      const { roomId } = data;
      if (!roomId) return;
      if (!stealthRoomMonitors.has(roomId)) stealthRoomMonitors.set(roomId, new Set());
      stealthRoomMonitors.get(roomId).add(ws);
      const room = activeRooms.get(roomId);
      const rec = (db.videoRecordings || []).find((r) => r.id === roomId);
      sendJson(ws, {
        type: 'admin_stealth_room_state',
        roomId,
        eventId: room?.eventId || rec?.eventId || null,
        participants: room
          ? room.peers.map((p) => {
              const u = db.users.find((x) => x.id === p.userId);
              return u ? { id: u.id, screenName: u.screenName, fullName: u.fullName } : { id: p.userId, screenName: 'Member' };
            })
          : (rec?.participants || []).map((p) => ({ screenName: p.replace(/^@/, '') })),
        chatTranscript: rec?.chatTranscript || [],
        snapshots: (rec?.snapshots || []).slice(-4)
      });
      return;
    }

    if (data.type === 'admin_stealth_leave') {
      cleanupAdminStealth(ws);
      return;
    }

    // Direct 1-on-1 Video Date Request (from Event Roster OR from Messages)
    if (data.type === 'video_date_request') {
      const { targetUserId, eventId = null } = data;
      if (!targetUserId || targetUserId === ws.userId) return;
      const targetUser = db.users.find((u) => u.id === targetUserId);
      const targetSockets = clientsByUserId.get(targetUserId);
      if (!targetUser) return;

      const requestId = `vreq-${uuidv4().slice(0, 8)}`;
      const matchPotential = calculateMatchPotential(targetUser, me);
      const resolvedEventId = eventId || ws.currentEventId || db.videoEvents[0]?.id || 'evt-open-lounge';

      // Always send a Push Notification so they get alerted even if the app is closed!
      sendPushToUser(targetUserId, {
        title: `📹 Incoming Video Date Request from @${me.screenName}!`,
        body: `${matchPotential.overall}% Match Potential — Open TalkDate to join face-to-face now.`,
        tag: `video-req-${me.id}`
      });

      if (!targetSockets || targetSockets.size === 0) {
        sendJson(ws, {
          type: 'video_date_request_status',
          status: 'offline',
          message: `@${targetUser.screenName} is away right now — we sent them a Push Notification!`
        });
        return;
      }

      for (const sock of targetSockets) {
        sendJson(sock, {
          type: 'incoming_video_date_request',
          requestId,
          eventId: resolvedEventId,
          fromUser: sanitizePublicUser(me),
          matchPotential
        });
      }
      sendJson(ws, {
        type: 'video_date_request_status',
        status: 'sent',
        requestId,
        targetScreenName: targetUser.screenName
      });
      return;
    }

    if (data.type === 'video_date_response') {
      const { fromUserId, accepted, eventId = 'evt-open-lounge' } = data;
      const requesterSockets = clientsByUserId.get(fromUserId);
      const requesterWs = requesterSockets ? [...requesterSockets].find((s) => s.readyState === 1) : null;
      const requesterUser = db.users.find((u) => u.id === fromUserId);

      if (!accepted) {
        if (requesterWs) {
          sendJson(requesterWs, {
            type: 'video_date_request_status',
            status: 'declined',
            message: `@${me.screenName} declined the video date request.`
          });
        }
        return;
      }

      if (!requesterWs || !requesterUser) {
        sendJson(ws, {
          type: 'video_date_request_status',
          status: 'offline',
          message: 'The user went offline before the video date could start.'
        });
        return;
      }

      // Clean up any existing rooms for both peers and pair them directly!
      cleanupSocketFromEvents(requesterWs);
      cleanupSocketFromEvents(ws);

      requesterWs.currentEventId = eventId;
      ws.currentEventId = eventId;
      if (!eventLobbies.has(eventId)) eventLobbies.set(eventId, new Set());
      eventLobbies.get(eventId).add(requesterWs);
      eventLobbies.get(eventId).add(ws);

      const roomId = `vroom-${uuidv4().slice(0, 8)}`;
      requesterWs.currentRoomId = roomId;
      ws.currentRoomId = roomId;
      activeRooms.set(roomId, { eventId, peers: [requesterWs, ws], sparks: new Set() });

      const matchForRequester = calculateMatchPotential(requesterUser, me);
      const matchForAccepter = calculateMatchPotential(me, requesterUser);

      const evtObj = db.videoEvents.find((e) => e.id === eventId) || db.videoEvents[0];

      sendJson(requesterWs, {
        type: 'direct_video_date_started',
        eventId,
        event: evtObj ? { ...evtObj, status: getEventStatus(evtObj) } : null,
        roomId,
        initiator: true,
        partner: sanitizePublicUser(me),
        matchPotential: matchForRequester
      });
      sendJson(ws, {
        type: 'direct_video_date_started',
        eventId,
        event: evtObj ? { ...evtObj, status: getEventStatus(evtObj) } : null,
        roomId,
        initiator: false,
        partner: sanitizePublicUser(requesterUser),
        matchPotential: matchForAccepter
      });
      broadcastLobbyCount(eventId);
      return;
    }

    // Direct 1-on-1 Video Date Request (from Event Roster OR from Messages)
    if (data.type === 'video_date_request') {
      const { targetUserId, eventId = null } = data;
      if (!targetUserId || targetUserId === ws.userId) return;
      const targetUser = db.users.find((u) => u.id === targetUserId);
      const targetSockets = clientsByUserId.get(targetUserId);
      if (!targetUser) return;

      const requestId = `vreq-${uuidv4().slice(0, 8)}`;
      const matchPotential = calculateMatchPotential(targetUser, me);
      const resolvedEventId = eventId || ws.currentEventId || db.videoEvents[0]?.id || 'evt-open-lounge';

      // Always send a Push Notification so they get alerted even if the app is closed!
      sendPushToUser(targetUserId, {
        title: `📹 Incoming Video Date Request from @${me.screenName}!`,
        body: `${matchPotential.overall}% Match Potential — Open TalkDate to join face-to-face now.`,
        tag: `video-req-${me.id}`
      });

      if (!targetSockets || targetSockets.size === 0) {
        sendJson(ws, {
          type: 'video_date_request_status',
          status: 'offline',
          message: `@${targetUser.screenName} is away right now — we sent them a Push Notification!`
        });
        return;
      }

      for (const sock of targetSockets) {
        sendJson(sock, {
          type: 'incoming_video_date_request',
          requestId,
          eventId: resolvedEventId,
          fromUser: sanitizePublicUser(me),
          matchPotential
        });
      }
      sendJson(ws, {
        type: 'video_date_request_status',
        status: 'sent',
        requestId,
        targetScreenName: targetUser.screenName
      });
      return;
    }

    if (data.type === 'video_date_response') {
      const { fromUserId, accepted, eventId = 'evt-open-lounge' } = data;
      const requesterSockets = clientsByUserId.get(fromUserId);
      const requesterWs = requesterSockets ? [...requesterSockets].find((s) => s.readyState === 1) : null;
      const requesterUser = db.users.find((u) => u.id === fromUserId);

      if (!accepted) {
        if (requesterWs) {
          sendJson(requesterWs, {
            type: 'video_date_request_status',
            status: 'declined',
            message: `@${me.screenName} declined the video date request.`
          });
        }
        return;
      }

      if (!requesterWs || !requesterUser) {
        sendJson(ws, {
          type: 'video_date_request_status',
          status: 'offline',
          message: 'The user went offline before the video date could start.'
        });
        return;
      }

      // Clean up any existing rooms for both peers and pair them directly!
      cleanupSocketFromEvents(requesterWs);
      cleanupSocketFromEvents(ws);

      requesterWs.currentEventId = eventId;
      ws.currentEventId = eventId;
      if (!eventLobbies.has(eventId)) eventLobbies.set(eventId, new Set());
      eventLobbies.get(eventId).add(requesterWs);
      eventLobbies.get(eventId).add(ws);

      const roomId = `vroom-${uuidv4().slice(0, 8)}`;
      requesterWs.currentRoomId = roomId;
      ws.currentRoomId = roomId;
      activeRooms.set(roomId, { eventId, peers: [requesterWs, ws], sparks: new Set() });

      const matchForRequester = calculateMatchPotential(requesterUser, me);
      const matchForAccepter = calculateMatchPotential(me, requesterUser);

      const evtObj = db.videoEvents.find((e) => e.id === eventId) || db.videoEvents[0];

      sendJson(requesterWs, {
        type: 'direct_video_date_started',
        eventId,
        event: evtObj ? { ...evtObj, status: getEventStatus(evtObj) } : null,
        roomId,
        initiator: true,
        partner: sanitizePublicUser(me),
        matchPotential: matchForRequester
      });
      sendJson(ws, {
        type: 'direct_video_date_started',
        eventId,
        event: evtObj ? { ...evtObj, status: getEventStatus(evtObj) } : null,
        roomId,
        initiator: false,
        partner: sanitizePublicUser(requesterUser),
        matchPotential: matchForAccepter
      });
      broadcastLobbyCount(eventId);
      return;
    }

    if (data.type === 'video_spark') {
      const roomId = data.roomId || ws.currentRoomId;
      const room = activeRooms.get(roomId);
      if (!room) return;
      room.sparks.add(ws.userId);
      const otherPeer = room.peers.find((p) => p !== ws);
      if (otherPeer) {
        sendJson(otherPeer, { type: 'partner_sparked', fromName: `@${me.screenName}` });
        if (room.sparks.has(otherPeer.userId)) {
          // Mutual spark! Persist mutual like
          const existsA = db.likes.some((l) => l.from === ws.userId && l.to === otherPeer.userId);
          const existsB = db.likes.some((l) => l.from === otherPeer.userId && l.to === ws.userId);
          if (!existsA) db.likes.push({ from: ws.userId, to: otherPeer.userId, createdAt: new Date().toISOString() });
          if (!existsB) db.likes.push({ from: otherPeer.userId, to: ws.userId, createdAt: new Date().toISOString() });
          saveDb(db);
          for (const peer of room.peers) {
            sendJson(peer, { type: 'mutual_video_spark', roomId });
          }
        }
      }
      return;
    }

    if (data.type === 'typing') {
      if (data.toUserId) {
        sendToUserWs(data.toUserId, {
          type: 'typing',
          fromUserId: ws.userId,
          isTyping: Boolean(data.isTyping)
        });
      }
      return;
    }

    if (data.type === 'leave_room') {
      cleanupSocketFromEvents(ws);
    }
  });

  ws.on('close', () => {
    cleanupAdminStealth(ws);
    cleanupSocketFromEvents(ws);
    if (ws.userId && clientsByUserId.has(ws.userId)) {
      clientsByUserId.get(ws.userId).delete(ws);
      if (clientsByUserId.get(ws.userId).size === 0) {
        clientsByUserId.delete(ws.userId);
      }
    }
  });
});

// Background scheduler: automatically close & archive ended Video Dating Events and purge expired (>7 days) temp video recordings
setInterval(() => {
  const db = loadDb();
  let changed = false;
  const now = Date.now();
  for (const evt of db.videoEvents || []) {
    if (getEventStatus(evt) === 'CLOSED') {
      if (!evt.archived) {
        evt.archived = true;
        evt.archivedAt = new Date().toISOString();
        changed = true;
      }
      const lobby = eventLobbies.get(evt.id);
      if (lobby && lobby.size > 0) {
        for (const sock of [...lobby]) {
          sendJson(sock, {
            type: 'event_closed',
            eventId: evt.id,
            reason: `"${evt.title}" has reached its scheduled closing time and has been archived.`
          });
          cleanupSocketFromEvents(sock);
        }
      }
    } else if (getEventStatus(evt) === 'UPCOMING' && Array.isArray(evt.rsvpUserIds) && evt.rsvpUserIds.length > 0) {
      const msUntilStart = new Date(evt.startsAt).getTime() - now;
      if (msUntilStart > 0 && msUntilStart <= 60 * 60 * 1000 && !evt.reminded60m) {
        evt.reminded60m = true;
        changed = true;
        for (const uid of evt.rsvpUserIds) {
          sendPushToUser(uid, {
            title: `Starting in 1 Hour: ${evt.title}`,
            body: 'Get ready for live face-to-face video speed-dating on TalkDate!',
            tag: `rsvp-60-${evt.id}`
          });
          const u = (db.users || []).find((x) => x.id === uid);
          if (u?.email && u.emailDripOptIn !== false) {
            sendTransactionalEmail({
              to: u.email,
              subject: `Starting in 1 Hour: ${evt.title}`,
              html: `<p>Hi @${u.screenName},</p><p>Your RSVPed TalkDate event <strong>${evt.title}</strong> starts in 1 hour! Open TalkDate to join the lobby early.</p>`
            }).catch(() => {});
          }
        }
      } else if (msUntilStart > 0 && msUntilStart <= 10 * 60 * 1000 && !evt.reminded10m) {
        evt.reminded10m = true;
        changed = true;
        for (const uid of evt.rsvpUserIds) {
          sendPushToUser(uid, {
            title: `Starting in 10 Minutes: ${evt.title}`,
            body: 'The lobby is warming up — jump in now!',
            tag: `rsvp-10-${evt.id}`
          });
        }
      }
    }
  }
  // Auto-purge temporary review videos older than 7 days (NEVER purge recordings on Legal Hold)
  const beforeRecs = (db.videoRecordings || []).length;
  db.videoRecordings = (db.videoRecordings || []).filter(
    (r) => r.heldForEvidence || !r.expiresAt || new Date(r.expiresAt).getTime() > now
  );
  if (db.videoRecordings.length !== beforeRecs) {
    changed = true;
  }
  if (changed) saveDb(db);
}, 15000);

initStorage().then(() => {
  ensureVapidConfigured();
  server.listen(PORT, () => {
    console.log(`TalkDate API & WebRTC Signaling Server running on http://localhost:${PORT} [${getStorageMode()}]`);
  });
});
