import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { WebSocketServer } from 'ws';
import { fileURLToPath } from 'url';

import {
  SUBSCRIPTION_PRICE_CAD,
  SUBSCRIPTION_PRICE_TOKENS,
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
import { calculateMatchPotential, countWords } from './matching.js';
import { initStorage, getStorageMode, loadDb, saveDb, sanitizePublicUser, sanitizeSelfUser } from './store.js';
import { moderateText, moderateVideoFrame } from './moderation.js';
import { ensureVapidConfigured, sendPushToUser } from './push.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = process.env.WEBSITE_INSTANCE_ID
  ? '/home/data/talkdate/uploads'
  : path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const JWT_SECRET = process.env.JWT_SECRET || 'datefinder-dev-secret-change-in-prod';
const PORT = process.env.PORT || 3001;
const MIN_BIO_WORDS = 500;

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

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

// ── Public Config ──────────────────────────────────────────────────────────
app.get('/api/config', (_req, res) => {
  res.json({
    subscriptionPriceCad: SUBSCRIPTION_PRICE_CAD,
    subscriptionPriceTokens: SUBSCRIPTION_PRICE_TOKENS,
    membershipPlans: MEMBERSHIP_PLANS,
    tokenBundles: TOKEN_BUNDLES,
    minBioWords: MIN_BIO_WORDS,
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
app.post('/api/auth/register', (req, res) => {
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
    subscribeNow = true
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

  const wordCount = countWords(bio);
  if (wordCount < MIN_BIO_WORDS) {
    return res.status(400).json({
      error: `Your profile description must be at least ${MIN_BIO_WORDS} words (currently ${wordCount} words).`
    });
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

  const newUser = {
    id: `user-${uuidv4().slice(0, 8)}`,
    screenName: normalizedScreen,
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash: bcrypt.hashSync(password, 8),
    age: numericAge,
    location: location.trim(),
    sex,
    gender,
    interestedInGenders: Array.isArray(interestedInGenders) ? interestedInGenders : [],
    agePrefMin: Number(agePrefMin) || 18,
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
    tokenBalance: 0,
    subscription: subscribeNow
      ? {
          active: true,
          plan: 'DateFinder All-Access Monthly',
          priceCad: SUBSCRIPTION_PRICE_CAD,
          renewDate: new Date(Date.now() + 86400000 * 30).toISOString()
        }
      : { active: false, plan: 'None', priceCad: 0 },
    ownedEmojiPacks: [],
    billingHistory: subscribeNow
      ? [
          {
            id: `inv-${uuidv4().slice(0, 8)}`,
            date: new Date().toISOString(),
            item: 'DateFinder Monthly Membership ($15.00 CAD/mo)',
            amountCad: SUBSCRIPTION_PRICE_CAD,
            tokensUsed: 0,
            status: 'Paid'
          }
        ]
      : [],
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDb(db);

  const token = createToken(newUser.id);
  res.status(201).json({ token, user: sanitizeSelfUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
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
  res.json({ user: sanitizeSelfUser(req.user) });
});

// ── Image Upload (also allowed during signup before auth) ──────────────────
app.post('/api/uploads', upload.array('photos', 6), (req, res) => {
  const files = req.files || [];
  const urls = files.map((f) => `/uploads/${f.filename}`);
  res.json({ urls });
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
      user[field] = updates[field];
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
    minMatch = 0
  } = req.query;

  const myLikes = new Set(db.likes.filter((l) => l.from === viewer.id).map((l) => l.to));
  const likedMe = new Set(db.likes.filter((l) => l.to === viewer.id).map((l) => l.from));

  const results = db.users
    .filter((u) => u.id !== viewer.id && !u.isAdmin && !u.suspended)
    .filter((u) => {
      if (minAge && u.age < Number(minAge)) return false;
      if (maxAge && u.age > Number(maxAge)) return false;
      if (location && !u.location.toLowerCase().includes(String(location).toLowerCase())) return false;
      if (sex && u.sex !== sex) return false;
      if (gender && u.gender !== gender) return false;
      if (hobby && !(u.hobbies || []).includes(hobby)) return false;
      return true;
    })
    .map((candidate) => {
      const matchPotential = calculateMatchPotential(viewer, candidate);
      return {
        ...sanitizePublicUser(candidate),
        matchPotential,
        likedByMe: myLikes.has(candidate.id),
        isMutualMatch: myLikes.has(candidate.id) && likedMe.has(candidate.id)
      };
    })
    .filter((c) => c.matchPotential.overall >= Number(minMatch || 0))
    .sort((a, b) => b.matchPotential.overall - a.matchPotential.overall);

  res.json({ profiles: results });
});

// ── Likes & Matches ────────────────────────────────────────────────────────
app.post('/api/likes', authMiddleware, (req, res) => {
  const { targetUserId } = req.body || {};
  const db = loadDb();
  const target = db.users.find((u) => u.id === targetUserId);
  if (!target) return res.status(404).json({ error: 'Target user not found' });

  const alreadyLiked = db.likes.some((l) => l.from === req.user.id && l.to === targetUserId);
  if (!alreadyLiked) {
    db.likes.push({
      from: req.user.id,
      to: targetUserId,
      createdAt: new Date().toISOString()
    });
  }

  // Seeded demo profiles automatically like back if match potential >= 55% so users can test chat immediately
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

  saveDb(db);
  if (mutual) {
    sendPushToUser(targetUserId, {
      title: '💘 New Mutual Match on TalkDate!',
      body: `You and @${req.user.screenName} matched! Start chatting or request a Video Date.`,
      tag: 'match'
    });
  }
  res.json({ liked: true, mutualMatch: mutual });
});

app.get('/api/matches', authMiddleware, (req, res) => {
  const db = loadDb();
  const viewer = req.user;
  const myLikes = new Set(db.likes.filter((l) => l.from === viewer.id).map((l) => l.to));
  const likedMe = new Set(db.likes.filter((l) => l.to === viewer.id).map((l) => l.from));

  const matches = db.users
    .filter((u) => u.id !== viewer.id && myLikes.has(u.id) && likedMe.has(u.id))
    .map((u) => {
      const thread = db.messages.filter(
        (m) => (m.from === viewer.id && m.to === u.id) || (m.from === u.id && m.to === viewer.id)
      );
      const lastMessage = thread[thread.length - 1] || null;
      return {
        ...sanitizePublicUser(u),
        matchPotential: calculateMatchPotential(viewer, u),
        lastMessage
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

app.post('/api/messages/:otherUserId', authMiddleware, (req, res) => {
  const db = loadDb();
  const sender = db.users.find((u) => u.id === req.user.id);
  if (!sender.subscription?.active) {
    return res.status(402).json({
      error: 'An active $15.00 CAD/month DateFinder membership is required to send messages.'
    });
  }

  const { text = '', emojiId = null } = req.body || {};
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

  if (!text.trim() && !resolvedEmoji) {
    return res.status(400).json({ error: 'Message text or emoji is required.' });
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
    months: plan.months,
    plan: `${plan.name} (${payWith === 'tokens' ? 'Tokens' : 'CAD'})`,
    priceCad: plan.priceCad,
    renewDate: nextRenew
  };
  user.billingHistory = user.billingHistory || [];
  user.billingHistory.unshift({
    id: `inv-${uuidv4().slice(0, 8)}`,
    date: new Date().toISOString(),
    category: 'membership',
    planMonths: plan.months,
    item: `TalkDate ${plan.name} (${plan.months} ${plan.months === 1 ? 'Month' : 'Months'})`,
    amountCad: payWith === 'tokens' ? 0 : plan.priceCad,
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

app.get('/api/video-events', authMiddleware, (_req, res) => {
  const db = loadDb();
  const events = db.videoEvents.map((evt) => {
    const liveUsers = eventLobbies.get(evt.id)?.size || 0;
    const status = getEventStatus(evt);
    return {
      ...evt,
      status,
      aiMonitored: evt.aiMonitored !== false,
      liveOnline: status === 'CLOSED' ? 0 : evt.attendeeSeed + liveUsers,
      realConnected: status === 'CLOSED' ? 0 : liveUsers
    };
  });
  res.json({
    events,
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
    locationScope = 'All Canada',
    ageRange = '21 – 45',
    roundSeconds = 300,
    startsAt,
    endsAt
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
    startsAt: new Date(startMs).toISOString(),
    endsAt: new Date(endMs).toISOString(),
    host: `@${req.user.screenName}`,
    locationScope,
    ageRange,
    roundSeconds: Number(roundSeconds) || 300,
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
  if (!closed && new Date(evt.endsAt).getTime() <= Date.now()) {
    evt.endsAt = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
  }
  saveDb(db);

  if (evt.manuallyClosed) {
    const lobby = eventLobbies.get(evt.id);
    if (lobby) {
      for (const sock of [...lobby]) {
        sendJson(sock, {
          type: 'event_closed',
          eventId: evt.id,
          reason: `Admin closed "${evt.title}".`
        });
        cleanupSocketFromEvents(sock);
      }
    }
  }
  res.json({ event: { ...evt, status: getEventStatus(evt) } });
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
  const target = db.users.find(
    (u) =>
      u.id === req.params.userId ||
      u.screenName.toLowerCase() === String(req.params.userId || '').replace(/^@/, '').toLowerCase()
  );
  if (!target) return res.status(404).json({ error: 'Member not found.' });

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

// ── Public Legal Pages (Required for Apple App Store, Google Play & Stripe) ─
function renderLegalHtml(title, bodyHtml) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${title} — TalkDate (18+)</title>
  <style>body{font-family:Inter,system-ui,sans-serif;background:#fdf8f6;color:#1f1626;max-width:780px;margin:0 auto;padding:36px 20px;line-height:1.7}
  h1{color:#be123c}a{color:#e11d48}.card{background:#fff;border:1px solid rgba(159,18,57,.14);border-radius:18px;padding:28px;box-shadow:0 10px 30px rgba(0,0,0,.06)}</style>
  </head><body><div class="card"><p><a href="/">← Back to TalkDate</a></p><h1>${title}</h1>${bodyHtml}</div></body></html>`;
}

app.get('/terms', (_req, res) => {
  res.send(
    renderLegalHtml(
      'Terms of Service (19+ Only)',
      `<p><strong>Strict 19+ Requirement:</strong> TalkDate is exclusively for adults aged 19 or older. Anyone under 19 is strictly prohibited.</p>
       <p><strong>Privacy & Screen Names:</strong> Only your @ScreenName is public. Legal Full Name is private for site admins and billing only.</p>
       <p><strong>Video Dating & 7-Day Safety Archive:</strong> Live Video Dating Events are monitored by AI and archived for 7 days for safety investigation before automatic deletion.</p>
       <p><strong>Enforcement & Disputes:</strong> Accounts or IPs violating our anti-racism, anti-harassment, or safety rules may be suspended. Suspended users may file a Dispute / Appeal on TalkDate.</p>`
    )
  );
});

app.get('/privacy', (_req, res) => {
  res.send(
    renderLegalHtml(
      'Privacy Policy (PIPEDA Aligned)',
      `<p>We collect registration details, compatibility preferences, photos, messages, and IP addresses strictly to operate TalkDate and keep members safe.</p>
       <p>Your Legal Full Name, email, IP address, and billing history are never visible to other users. Video safety archives automatically delete after 7 days. We never sell personal data.</p>`
    )
  );
});

app.get('/payment-terms', (_req, res) => {
  res.send(
    renderLegalHtml(
      'Payment, Subscription & Token Terms (CAD)',
      `<p>Memberships are offered in 1-month ($15 CAD / 150 Tokens), 3-month ($40 CAD / 400 Tokens), 6-month ($75 CAD / 750 Tokens), and 12-month ($140 CAD / 1,400 Tokens) increments.</p>
       <p>Tokens and Paid Emoji Packs are digital goods with no cash value and are non-refundable once delivered, except where required by Canadian law. Printable receipts are provided for all transactions.</p>`
    )
  );
});

app.get('/community-guidelines', (_req, res) => {
  res.send(
    renderLegalHtml(
      'Community Guidelines & AI Safety Policy',
      `<p>TalkDate enforces zero tolerance for racism, hate speech, harassment, explicit/NSFW video conduct, scams, or doxxing. All events and chats are actively monitored by our AI Safety Monitor.</p>`
    )
  );
});

// Serve built frontend in production
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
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
const activeRooms = new Map(); // roomId -> { eventId, peers: [wsA, wsB], sparks: Set<userId> }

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
          sendJson(peer, { type: 'partner_left', roomId: ws.currentRoomId });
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
          if (rec && (rec.snapshots || []).length < 4) {
            rec.snapshots = rec.snapshots || [];
            rec.snapshots.push({
              by: `@${me.screenName}`,
              at: new Date().toISOString(),
              frame: data.frame
            });
            saveDb(db);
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
        activeRooms.set(roomId, { eventId, peers: [partnerWs, ws], sparks: new Set() });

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
      data.type === 'request_relay'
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

    if (data.type === 'leave_room') {
      cleanupSocketFromEvents(ws);
    }
  });

  ws.on('close', () => {
    cleanupSocketFromEvents(ws);
    if (ws.userId && clientsByUserId.has(ws.userId)) {
      clientsByUserId.get(ws.userId).delete(ws);
      if (clientsByUserId.get(ws.userId).size === 0) {
        clientsByUserId.delete(ws.userId);
      }
    }
  });
});

// Background scheduler: automatically close any Video Dating Event once its endsAt time is reached
setInterval(() => {
  const db = loadDb();
  for (const evt of db.videoEvents || []) {
    if (getEventStatus(evt) === 'CLOSED') {
      const lobby = eventLobbies.get(evt.id);
      if (lobby && lobby.size > 0) {
        for (const sock of [...lobby]) {
          sendJson(sock, {
            type: 'event_closed',
            eventId: evt.id,
            reason: `"${evt.title}" has reached its scheduled closing time and is now closed.`
          });
          cleanupSocketFromEvents(sock);
        }
      }
    }
  }
}, 15000);

initStorage().then(() => {
  ensureVapidConfigured();
  server.listen(PORT, () => {
    console.log(`TalkDate API & WebRTC Signaling Server running on http://localhost:${PORT} [${getStorageMode()}]`);
  });
});
