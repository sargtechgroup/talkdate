import { apiRequest } from './api.js';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function enablePushNotifications() {
  // 1. Native Capacitor (iOS / Android) Push Notifications if plugin is present
  if (window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.PushNotifications) {
    const Push = window.Capacitor.Plugins.PushNotifications;
    const perm = await Push.requestPermissions();
    if (perm.receive !== 'granted') {
      throw new Error('Notification permission denied on device.');
    }
    await Push.register();
    return new Promise((resolve, reject) => {
      Push.addListener('registration', async (token) => {
        try {
          await apiRequest('/api/push/subscribe', {
            method: 'POST',
            body: JSON.stringify({ subscription: { type: 'native-fcm', token: token.value } })
          });
          resolve('Native mobile push notifications enabled!');
        } catch (e) {
          reject(e);
        }
      });
    });
  }

  // 2. Web Push (Desktop & Mobile Browsers / PWA)
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error('Push notifications are not supported in this browser.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Please allow notifications in your browser settings.');
  }

  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;

  const { publicKey } = await apiRequest('/api/push/vapid-public-key');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey)
    });
  }

  await apiRequest('/api/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({ subscription: sub.toJSON() })
  });

  return 'Push notifications enabled! You will be alerted for matches, messages, paid emojis & video date requests.';
}
