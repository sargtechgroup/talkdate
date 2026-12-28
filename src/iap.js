// Apple App Store (StoreKit) & Google Play Billing Bridge via RevenueCat Capacitor Plugin
// Automatically activates when running inside the native iOS or Android app shell.
// On Web browsers, returns { native: false } so Stripe CAD Checkout is used seamlessly.

import { apiRequest } from './api.js';

export function isNativeStoreBilling() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.Capacitor?.isNativePlatform?.() &&
      window.Capacitor?.Plugins?.Purchases
  );
}

export async function initNativePurchases(userId) {
  if (!isNativeStoreBilling()) return false;
  const Purchases = window.Capacitor.Plugins.Purchases;
  const platform = window.Capacitor.getPlatform?.();
  const apiKey =
    platform === 'ios'
      ? import.meta.env?.VITE_REVENUECAT_APPLE_KEY
      : import.meta.env?.VITE_REVENUECAT_GOOGLE_KEY;
  if (!apiKey) return false;

  await Purchases.configure({ apiKey, appUserID: userId });
  return true;
}

/**
 * Attempts a native Apple App Store / Google Play purchase via RevenueCat.
 * Product IDs in App Store Connect / Google Play Console match itemId (e.g. plan-1m, tokens-150, velvet-romance).
 */
export async function attemptNativeStorePurchase({ kind, itemId }) {
  if (!isNativeStoreBilling()) {
    return { native: false };
  }

  const Purchases = window.Capacitor.Plugins.Purchases;
  const productId = `com.sargtechgroup.talkdate.${itemId.replace(/-/g, '_')}`;
  const result = await Purchases.purchaseStoreProduct({ product: { identifier: productId } });

  // Sync verified store entitlement with TalkDate backend
  const verified = await apiRequest('/api/billing/iap-verify', {
    method: 'POST',
    body: JSON.stringify({
      kind,
      itemId,
      platform: window.Capacitor.getPlatform?.() || 'mobile',
      transactionId: result?.transaction?.transactionIdentifier || `iap-${Date.now()}`
    })
  });

  return { native: true, user: verified.user };
}
