import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';
import { fileURLToPath } from 'url';
import { SEED_USERS, INITIAL_VIDEO_EVENTS, DEFAULT_FEATURE_FLAGS, INITIAL_SPONSORED_SPOTS, INITIAL_IN_PERSON_MIXERS } from './data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = process.env.WEBSITE_INSTANCE_ID
  ? '/home/data/talkdate'
  : __dirname;
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const DB_PATH = path.join(DATA_DIR, 'db.json');

const COSMOS_URI =
  process.env.CUSTOMCONNSTR_AZURE_COSMOS_CONNECTIONSTRING ||
  process.env.AZURE_COSMOS_CONNECTIONSTRING ||
  process.env.MONGODB_URI ||
  '';
const COSMOS_DB_NAME = process.env.AZURE_COSMOS_DB_NAME || 'talkdate-database';

let mongoClient = null;
let mongoCollection = null;
let storageMode = 'local-json';
let pendingMongoWrite = Promise.resolve();

function createAdminUser() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@talkdate.ca').toLowerCase();
  const adminPass = process.env.ADMIN_PASSWORD || 'admin1234';
  return {
    id: 'user-admin',
    screenName: 'TalkDateAdmin',
    fullName: 'Site Administrator',
    email: adminEmail,
    passwordHash: bcrypt.hashSync(adminPass, 8),
    isAdmin: true,
    suspended: false,
    age: 35,
    location: 'Toronto, ON',
    sex: 'Prefer not to say',
    gender: 'Other',
    interestedInGenders: [],
    agePrefMin: 18,
    agePrefMax: 99,
    photos: [],
    bio: 'Official TalkDate Site Administration & Safety Account.',
    hobbies: [],
    lifestyle: {},
    matrix: { socialEnergy: 5, spontaneity: 5, ambition: 5, outdoorsiness: 5, romance: 5 },
    tokenBalance: 9999,
    subscription: { active: true, plan: 'Admin', priceCad: 0 },
    ownedEmojiPacks: ['velvet-romance', 'luxury-vip', 'flirty-chemistry', 'video-date-fx'],
    billingHistory: [],
    pushSubscriptions: [],
    createdAt: new Date().toISOString()
  };
}

function createInitialDb() {
  const demoHash = bcrypt.hashSync('demo1234', 8);
  const users = SEED_USERS.map((u) => ({
    ...u,
    isAdmin: false,
    suspended: false,
    pushSubscriptions: [],
    passwordHash: demoHash,
    billingHistory: [
      {
        id: `inv-${u.id}-1`,
        date: new Date(Date.now() - 86400000 * 12).toISOString(),
        item: 'DateFinder Monthly Membership ($15.00 CAD/mo)',
        amountCad: 15.0,
        tokensUsed: 0,
        status: 'Paid'
      }
    ],
    createdAt: new Date(Date.now() - 86400000 * 20).toISOString()
  }));

  users.push(createAdminUser());

  return {
    users,
    likes: [
      { from: 'user-maya', to: 'user-liam', createdAt: new Date().toISOString() },
      { from: 'user-liam', to: 'user-maya', createdAt: new Date().toISOString() },
      { from: 'user-maya', to: 'user-jordan', createdAt: new Date().toISOString() },
      { from: 'user-jordan', to: 'user-maya', createdAt: new Date().toISOString() }
    ],
    messages: [
      {
        id: 'msg-seed-1',
        from: 'user-liam',
        to: 'user-maya',
        text: 'Loved reading your full story! Our compatibility matrix hit a super high score — are you joining the Friday Video Dating Event tonight?',
        emoji: {
          id: 'lv-champagne',
          symbol: '🥂🌟',
          label: 'Champagne Toast',
          effect: 'burst',
          paid: true,
          packName: 'Gold & Diamonds VIP'
        },
        createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
      },
      {
        id: 'msg-seed-2',
        from: 'user-maya',
        to: 'user-liam',
        text: 'Yes! I will definitely be in the Toronto & Canada video mixer. Save a 5-minute round for me!',
        emoji: {
          id: 'vr-rose',
          symbol: '🌹✨',
          label: 'Velvet Rose',
          effect: 'pulse',
          paid: true,
          packName: 'Velvet Romance Pack'
        },
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
      }
    ],
    videoEvents: INITIAL_VIDEO_EVENTS,
    moderationLogs: [],
    flaggedMessages: [],
    issues: [],
    disputes: [],
    bannedIps: [],
    videoRecordings: [],
    videoQuestionnaires: [],
    safeDateCheckIns: [],
    successStories: [
      {
        id: 'story-seed-1',
        couple: '@SarahTO & @DevonMTL',
        city: 'Toronto, ON',
        quote: 'We met during a Friday Foodies Video Speed-Date, hit 94% on the Compatibility Matrix, and just celebrated 6 months together!',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      }
    ],
    featureFlags: { ...DEFAULT_FEATURE_FLAGS },
    giftCards: [],
    promoCodes: [
      {
        code: 'TALKDATE50',
        bonusTokens: 50,
        maxUses: 500,
        usedBy: [],
        active: true,
        creatorName: 'TalkDate Launch',
        createdAt: new Date().toISOString()
      }
    ],
    activeBroadcast: null,
    secondDateVotes: [],
    photoHashes: [],
    ambassadorApplications: [],
    superIntros: [],
    profileViews: [],
    sponsoredDateSpots: INITIAL_SPONSORED_SPOTS,
    inPersonMixers: INITIAL_IN_PERSON_MIXERS,
    marketingCampaigns: [],
    matchExtensions: {},
    vapidKeys: null
  };
}

let dbCache = null;

function migrateDbIfNeeded(db) {
  let changed = false;
  const now = Date.now();

  if (!Array.isArray(db.users)) {
    db.users = [];
    changed = true;
  }

  for (const u of db.users) {
    if (!u.screenName) {
      const seed = SEED_USERS.find((s) => s.id === u.id);
      u.screenName = seed?.screenName || 'Member' + Math.floor(10 + Math.random() * 89);
      changed = true;
    }
    if (!u.fullName) {
      const seed = SEED_USERS.find((s) => s.id === u.id);
      u.fullName = seed?.fullName || 'Private Member';
      changed = true;
    }
    if (u.name !== undefined) {
      delete u.name;
      changed = true;
    }
    if (typeof u.tokenBalance !== 'number') {
      const seed = SEED_USERS.find((s) => s.id === u.id);
      u.tokenBalance = seed?.tokenBalance ?? 0;
      changed = true;
    }
    if (typeof u.isAdmin !== 'boolean') {
      u.isAdmin = u.id === 'user-admin';
      changed = true;
    }
    if (typeof u.suspended !== 'boolean') {
      u.suspended = false;
      changed = true;
    }
    if (!Array.isArray(u.pushSubscriptions)) {
      u.pushSubscriptions = [];
      changed = true;
    }
    if (!Array.isArray(u.blockedUserIds)) {
      u.blockedUserIds = [];
      changed = true;
    }
    if (typeof u.selfieVerified !== 'boolean') {
      u.selfieVerified = ['user-maya', 'user-liam', 'user-priya'].includes(u.id);
      changed = true;
    }
    if (!u.referralCode) {
      const prefix = String(u.screenName || 'USER').replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
      u.referralCode = `TD-${prefix}${String(u.id || '').slice(-2).toUpperCase()}`;
      changed = true;
    }
    if (typeof u.referralCount !== 'number') {
      u.referralCount = 0;
      changed = true;
    }
    if (typeof u.maxPhotoSlots !== 'number') {
      u.maxPhotoSlots = 6;
      changed = true;
    }
    if (typeof u.freeVideoDatesRemaining !== 'number') {
      u.freeVideoDatesRemaining = 1;
      changed = true;
    }
    if (typeof u.checkInStreak !== 'number') {
      u.checkInStreak = 0;
      changed = true;
    }
    if (typeof u.voiceIntroUrl !== 'string') {
      u.voiceIntroUrl = '';
      changed = true;
    }
  }

  // Ensure an Admin account always exists
  if (!db.users.some((u) => u.isAdmin)) {
    db.users.push(createAdminUser());
    changed = true;
  }

  for (const evt of db.videoEvents || []) {
    if (!evt.startsAt || !evt.endsAt) {
      evt.startsAt = new Date(now - 30 * 60 * 1000).toISOString();
      evt.endsAt = new Date(now + 4 * 3600 * 1000).toISOString();
      evt.aiMonitored = true;
      changed = true;
    }
  }

  if (!Array.isArray(db.moderationLogs)) {
    db.moderationLogs = [];
    changed = true;
  }
  if (!Array.isArray(db.flaggedMessages)) {
    db.flaggedMessages = [];
    changed = true;
  }
  if (!Array.isArray(db.issues)) {
    db.issues = [];
    changed = true;
  }
  if (!Array.isArray(db.disputes)) {
    db.disputes = [];
    changed = true;
  }
  if (!Array.isArray(db.bannedIps)) {
    db.bannedIps = [];
    changed = true;
  }
  if (!Array.isArray(db.videoRecordings)) {
    db.videoRecordings = [];
    changed = true;
  }
  if (!Array.isArray(db.videoQuestionnaires)) {
    db.videoQuestionnaires = [];
    changed = true;
  }
  if (!Array.isArray(db.safeDateCheckIns)) {
    db.safeDateCheckIns = [];
    changed = true;
  }
  if (!Array.isArray(db.successStories)) {
    db.successStories = [
      {
        id: 'story-seed-1',
        couple: '@SarahTO & @DevonMTL',
        city: 'Toronto, ON',
        quote: 'We met during a Friday Foodies Video Speed-Date, hit 94% on the Compatibility Matrix, and just celebrated 6 months together!',
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      }
    ];
    changed = true;
  }
  if (!db.featureFlags || typeof db.featureFlags !== 'object') {
    db.featureFlags = { ...DEFAULT_FEATURE_FLAGS };
    changed = true;
  } else {
    for (const [k, v] of Object.entries(DEFAULT_FEATURE_FLAGS)) {
      if (typeof db.featureFlags[k] !== 'boolean') {
        db.featureFlags[k] = v;
        changed = true;
      }
    }
  }

  if (!Array.isArray(db.giftCards)) { db.giftCards = []; changed = true; }
  if (!Array.isArray(db.promoCodes)) {
    db.promoCodes = [
      {
        code: 'TALKDATE50',
        bonusTokens: 50,
        maxUses: 500,
        usedBy: [],
        active: true,
        creatorName: 'TalkDate Launch',
        createdAt: new Date().toISOString()
      }
    ];
    changed = true;
  }
  if (db.activeBroadcast === undefined) { db.activeBroadcast = null; changed = true; }
  if (!Array.isArray(db.secondDateVotes)) { db.secondDateVotes = []; changed = true; }
  if (!Array.isArray(db.photoHashes)) { db.photoHashes = []; changed = true; }
  if (!Array.isArray(db.ambassadorApplications)) { db.ambassadorApplications = []; changed = true; }
  if (!Array.isArray(db.superIntros)) { db.superIntros = []; changed = true; }
  if (!Array.isArray(db.profileViews)) { db.profileViews = []; changed = true; }
  if (!Array.isArray(db.sponsoredDateSpots)) { db.sponsoredDateSpots = INITIAL_SPONSORED_SPOTS; changed = true; }
  if (!Array.isArray(db.inPersonMixers)) { db.inPersonMixers = INITIAL_IN_PERSON_MIXERS; changed = true; }
  if (!Array.isArray(db.marketingCampaigns)) { db.marketingCampaigns = []; changed = true; }
  if (!db.matchExtensions || typeof db.matchExtensions !== 'object') { db.matchExtensions = {}; changed = true; }

  // Seed active timestamps & niche club memberships on demo profiles for vibrancy
  const clubSeedMap = {
    'user-maya': ['club-toronto-run', 'club-30-pros'],
    'user-priya': ['club-van-dogs'],
    'user-liam': ['club-mtl-food', 'club-30-pros'],
    'user-elena': ['club-30-pros'],
    'user-jordan': ['club-board-games'],
    'user-marcus': ['club-van-dogs']
  };
  for (const u of db.users || []) {
    if (!u.lastActiveAt && clubSeedMap[u.id]) {
      u.lastActiveAt = new Date().toISOString();
      changed = true;
    }
    if (!Array.isArray(u.clubIds) && clubSeedMap[u.id]) {
      u.clubIds = [...clubSeedMap[u.id]];
      changed = true;
    }
  }

  // Prune 7-day video date recordings older than their expiresAt timestamp (NEVER purge Legal Hold)
  const beforeRec = db.videoRecordings.length;
  db.videoRecordings = db.videoRecordings.filter((r) => r.heldForEvidence || new Date(r.expiresAt).getTime() > now);
  if (db.videoRecordings.length !== beforeRec) {
    changed = true;
  }

  return changed;
}

export async function initStorage() {
  // 1. Try Azure Cosmos DB (MongoDB API) if connection string is configured
  if (COSMOS_URI) {
    try {
      mongoClient = new MongoClient(COSMOS_URI, {
        serverSelectionTimeoutMS: 8000,
        retryWrites: false
      });
      await mongoClient.connect();
      const mongoDb = mongoClient.db(COSMOS_DB_NAME);
      mongoCollection = mongoDb.collection('talkdate_state');
      const doc = await mongoCollection.findOne({ _id: 'main' });
      if (doc && doc.data) {
        dbCache = doc.data;
        if (migrateDbIfNeeded(dbCache)) {
          saveDb(dbCache);
        }
      } else {
        // Seed Cosmos DB from local db.json or fresh seed data
        dbCache = loadLocalJsonOrSeed();
        await mongoCollection.replaceOne(
          { _id: 'main' },
          { _id: 'main', data: dbCache, updatedAt: new Date().toISOString() },
          { upsert: true }
        );
      }
      storageMode = 'azure-cosmos-mongodb';
      console.log(`Connected to Azure Cosmos DB (MongoDB): ${COSMOS_DB_NAME}`);
      return;
    } catch (err) {
      console.error('Cosmos DB connection failed, falling back to local JSON storage:', err.message);
      mongoCollection = null;
    }
  }

  // 2. Local JSON fallback
  dbCache = loadLocalJsonOrSeed();
  storageMode = 'local-json';
  console.log(`Using local JSON storage at ${DB_PATH}`);
}

function loadLocalJsonOrSeed() {
  if (fs.existsSync(DB_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
      if (migrateDbIfNeeded(parsed)) {
        fs.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), 'utf8');
      }
      return parsed;
    } catch {
      // fall through
    }
  }
  const fresh = createInitialDb();
  fs.writeFileSync(DB_PATH, JSON.stringify(fresh, null, 2), 'utf8');
  return fresh;
}

export function getStorageMode() {
  return storageMode;
}

export function loadDb() {
  if (!dbCache) {
    dbCache = loadLocalJsonOrSeed();
  }
  return dbCache;
}

export function saveDb(db = dbCache) {
  dbCache = db;
  // Write local mirror asynchronously/safely
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // ignore if read-only
  }
  // Persist to Azure Cosmos DB (MongoDB)
  if (mongoCollection) {
    const snapshot = JSON.parse(JSON.stringify(db));
    pendingMongoWrite = pendingMongoWrite
      .then(() =>
        mongoCollection.replaceOne(
          { _id: 'main' },
          { _id: 'main', data: snapshot, updatedAt: new Date().toISOString() },
          { upsert: true }
        )
      )
      .catch((err) => {
        console.error('Cosmos DB save error:', err.message);
      });
  }
}

// Public profile returned to OTHER users — NEVER exposes fullName, email, billingHistory, or isAdmin
export function sanitizePublicUser(user) {
  if (!user) return null;
  const {
    passwordHash,
    fullName,
    email,
    billingHistory,
    tokenBalance,
    subscription,
    isAdmin,
    pushSubscriptions,
    ...publicFields
  } = user;
  return {
    ...publicFields,
    screenName: user.screenName
  };
}

// Private profile returned ONLY to the authenticated user themselves
export function sanitizeSelfUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}
