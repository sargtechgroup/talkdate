import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { SEED_USERS, INITIAL_VIDEO_EVENTS } from './data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = process.env.WEBSITE_INSTANCE_ID
  ? '/home/data/talkdate'
  : __dirname;
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
const DB_PATH = path.join(DATA_DIR, 'db.json');

function createInitialDb() {
  const demoHash = bcrypt.hashSync('demo1234', 8);
  const users = SEED_USERS.map((u) => ({
    ...u,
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
    videoEvents: INITIAL_VIDEO_EVENTS
  };
}

let dbCache = null;

function migrateUserIfNeeded(u) {
  let changed = false;
  if (!u.screenName) {
    const seed = SEED_USERS.find((s) => s.id === u.id);
    u.screenName = seed?.screenName || (u.name ? u.name.split(' ')[0] + Math.floor(10 + Math.random() * 89) : 'Member');
    changed = true;
  }
  if (!u.fullName) {
    const seed = SEED_USERS.find((s) => s.id === u.id);
    u.fullName = seed?.fullName || u.name || 'Private Member';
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
  return changed;
}

export function loadDb() {
  if (dbCache) return dbCache;
  if (fs.existsSync(DB_PATH)) {
    try {
      const raw = fs.readFileSync(DB_PATH, 'utf8');
      dbCache = JSON.parse(raw);
      let migrated = false;
      for (const u of dbCache.users || []) {
        if (migrateUserIfNeeded(u)) migrated = true;
      }
      // Ensure existing video events have startsAt / endsAt / aiMonitored
      const now = Date.now();
      for (const evt of dbCache.videoEvents || []) {
        if (!evt.startsAt || !evt.endsAt) {
          evt.startsAt = new Date(now - 30 * 60 * 1000).toISOString();
          evt.endsAt = new Date(now + 4 * 3600 * 1000).toISOString();
          evt.aiMonitored = true;
          migrated = true;
        }
      }
      if (!Array.isArray(dbCache.moderationLogs)) {
        dbCache.moderationLogs = [];
        migrated = true;
      }
      if (migrated) saveDb(dbCache);
      return dbCache;
    } catch {
      // recreate if corrupted
    }
  }
  dbCache = createInitialDb();
  saveDb(dbCache);
  return dbCache;
}

export function saveDb(db = dbCache) {
  dbCache = db;
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

// Public profile returned to OTHER users — NEVER exposes fullName, email, or billingHistory
export function sanitizePublicUser(user) {
  if (!user) return null;
  const {
    passwordHash,
    fullName,
    email,
    billingHistory,
    tokenBalance,
    subscription,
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
