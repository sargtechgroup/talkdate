# TalkDate — Web, Android (Google Play) & iOS (Apple App Store) Guide

TalkDate runs from a **single React + Vite codebase** that deploys to:
1. **Web & PWA** (Azure Web App — installable on desktop & mobile browsers via `public/manifest.json`)
2. **Android** (`android/` via Capacitor — Bundle ID `com.sargtechgroup.talkdate`)
3. **iOS** (`ios/` via Capacitor — Bundle ID `com.sargtechgroup.talkdate`)

All native apps automatically connect to `https://talkdate.azurewebsites.net` (or any URL set in `VITE_API_URL`) for REST APIs, photo uploads, real-time chat, and WebRTC Video Dating Events.

---

## 1. Sync Web Changes to Android & iOS
Whenever you update the web UI, sync it into both mobile apps:
```powershell
npm.cmd run mobile:build
```

---

## 2. Publish to Google Play Store (Android)
1. Install **Android Studio** and open the native Android project:
   ```powershell
   npm.cmd run mobile:android
   ```
2. In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)**.
3. Create/select your upload keystore, pick **release**, and build `app-release.aab`.
4. Upload `app-release.aab` to **Google Play Console** (`com.sargtechgroup.talkdate`).
   - Camera, Microphone, Audio, and Media permissions are already declared in `android/app/src/main/AndroidManifest.xml`.

---

## 3. Publish to Apple App Store (iOS)
1. On a Mac with **Xcode** (or a cloud macOS builder like **Codemagic** / **GitHub Actions `macos-latest`**):
   ```bash
   npm ci
   npm run mobile:build
   npm run mobile:ios
   ```
2. In Xcode: select the **App** target → **Signing & Capabilities** → choose your Apple Developer Team (`com.sargtechgroup.talkdate`).
3. Choose **Product → Archive → Distribute App → App Store Connect**.
   - `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, and `NSPhotoLibraryUsageDescription` are already configured in `ios/App/App/Info.plist`.

---

## 4. Store Billing Compliance Note
For **Web**, you can use Stripe directly for the **$15 CAD/month** membership, **Token Bundles**, and **Paid Emoji Packs**.
When submitting the native **iOS** and **Android** builds to Apple App Store / Google Play, digital goods purchased inside the mobile app (subscriptions, tokens, paid emojis) must use **Apple In-App Purchase (StoreKit)** and **Google Play Billing** (e.g. via `@revenuecat/purchases-capacitor`).
