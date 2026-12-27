import { createRequire } from 'module';
import { loadDb, saveDb } from './store.js';

const require = createRequire(import.meta.url);
const webpush = require('web-push');

let configured = false;
let cachedPublicKey = '';

export function ensureVapidConfigured() {
  if (configured && cachedPublicKey) return cachedPublicKey;

  const db = loadDb();
  let publicKey = process.env.VAPID_PUBLIC_KEY || db.vapidKeys?.publicKey;
  let privateKey = process.env.VAPID_PRIVATE_KEY || db.vapidKeys?.privateKey;

  if (!publicKey || !privateKey) {
    const generated = webpush.generateVAPIDKeys();
    publicKey = generated.publicKey;
    privateKey = generated.privateKey;
    db.vapidKeys = { publicKey, privateKey };
    saveDb(db);
  }

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:support@talkdate.ca',
    publicKey,
    privateKey
  );

  cachedPublicKey = publicKey;
  configured = true;
  return publicKey;
}

export async function sendPushToUser(userId, payload) {
  const db = loadDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user || !Array.isArray(user.pushSubscriptions) || user.pushSubscriptions.length === 0) {
    return;
  }

  ensureVapidConfigured();
  const body = JSON.stringify({
    title: payload.title || 'TalkDate',
    body: payload.body || 'You have a new update on TalkDate!',
    url: payload.url || '/',
    tag: payload.tag || 'talkdate-notification'
  });

  const stillValid = [];
  let removedAny = false;

  for (const sub of user.pushSubscriptions) {
    if (sub.type === 'native-fcm') {
      // Native Capacitor FCM/APNs tokens are stored for Firebase/APNs dispatch
      stillValid.push(sub);
      continue;
    }
    try {
      await webpush.sendNotification(sub, body);
      stillValid.push(sub);
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) {
        removedAny = true;
      } else {
        stillValid.push(sub);
      }
    }
  }

  if (removedAny) {
    user.pushSubscriptions = stillValid;
    saveDb(db);
  }
}
