import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.join(__dirname, '..');

const ICON_SVG = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f43f5e"/>
      <stop offset="100%" stop-color="#be123c"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#g)"/>
  <path d="M512 784l-48-44C292 584 184 486 184 366c0-98 76-174 174-174 56 0 110 26 154 70 44-44 98-70 154-70 98 0 174 76 174 174 0 120-108 218-280 374l-48 44z" fill="#ffffff"/>
</svg>`);

function createSplashSvg(width, height) {
  const iconSize = Math.round(Math.min(width, height) * 0.24);
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2 - iconSize * 0.12);
  const r = Math.round(iconSize * 0.22);
  const x = Math.round(cx - iconSize / 2);
  const y = Math.round(cy - iconSize / 2);
  const fontSize = Math.round(iconSize * 0.32);

  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fdf8f6"/>
        <stop offset="100%" stop-color="#ffe4e6"/>
      </linearGradient>
      <linearGradient id="ic" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#f43f5e"/>
        <stop offset="100%" stop-color="#be123c"/>
      </linearGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <rect x="${x}" y="${y}" width="${iconSize}" height="${iconSize}" rx="${r}" fill="url(#ic)"/>
    <g transform="translate(${x}, ${y}) scale(${iconSize / 512})">
      <path d="M256 392l-24-22C146 292 92 243 92 183c0-49 38-87 87-87 28 0 55 13 77 35 22-22 49-35 77-35 49 0 87 38 87 87 0 60-54 109-140 187l-24 22z" fill="#ffffff"/>
    </g>
    <text x="${cx}" y="${y + iconSize + Math.round(fontSize * 1.45)}" font-family="Georgia, serif" font-weight="700" font-size="${fontSize}" fill="#1f1626" text-anchor="middle">TalkDate</text>
  </svg>`);
}

async function generate() {
  // 1. Web / PWA PNG icons
  await sharp(ICON_SVG).resize(192, 192).png().toFile(path.join(ROOT, 'public/icon-192.png'));
  await sharp(ICON_SVG).resize(512, 512).png().toFile(path.join(ROOT, 'public/icon-512.png'));

  // 2. iOS App Store Icon (1024x1024, no alpha per Apple guidelines)
  const iosIconPath = path.join(ROOT, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
  if (fs.existsSync(path.dirname(iosIconPath))) {
    await sharp(ICON_SVG).resize(1024, 1024).flatten({ background: '#e11d48' }).png().toFile(iosIconPath);
  }

  // 3. iOS Splash Screens (2732x2732)
  const iosSplashDir = path.join(ROOT, 'ios/App/App/Assets.xcassets/Splash.imageset');
  if (fs.existsSync(iosSplashDir)) {
    const splashBuf = await sharp(createSplashSvg(2732, 2732)).png().toBuffer();
    for (const file of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
      fs.writeFileSync(path.join(iosSplashDir, file), splashBuf);
    }
  }

  // 4. Android Launcher Icons (mdpi -> xxxhdpi)
  const androidSizes = {
    mdpi: 48,
    hdpi: 72,
    xhdpi: 96,
    xxhdpi: 144,
    xxxhdpi: 192
  };
  for (const [density, size] of Object.entries(androidSizes)) {
    const dir = path.join(ROOT, `android/app/src/main/res/mipmap-${density}`);
    if (!fs.existsSync(dir)) continue;
    await sharp(ICON_SVG).resize(size, size).png().toFile(path.join(dir, 'ic_launcher.png'));
    await sharp(ICON_SVG).resize(size, size).png().toFile(path.join(dir, 'ic_launcher_round.png'));
    await sharp(ICON_SVG).resize(size, size).png().toFile(path.join(dir, 'ic_launcher_foreground.png'));
  }

  // 5. Android Splash Screens
  const androidSplashes = [
    ['drawable/splash.png', 1080, 1920],
    ['drawable-port-mdpi/splash.png', 320, 480],
    ['drawable-port-hdpi/splash.png', 480, 800],
    ['drawable-port-xhdpi/splash.png', 720, 1280],
    ['drawable-port-xxhdpi/splash.png', 960, 1600],
    ['drawable-port-xxxhdpi/splash.png', 1280, 1920],
    ['drawable-land-mdpi/splash.png', 480, 320],
    ['drawable-land-hdpi/splash.png', 800, 480],
    ['drawable-land-xhdpi/splash.png', 1280, 720],
    ['drawable-land-xxhdpi/splash.png', 1600, 960],
    ['drawable-land-xxxhdpi/splash.png', 1920, 1280]
  ];
  for (const [rel, w, h] of androidSplashes) {
    const full = path.join(ROOT, 'android/app/src/main/res', rel);
    if (fs.existsSync(path.dirname(full))) {
      await sharp(createSplashSvg(w, h)).png().toFile(full);
    }
  }

  console.log('Generated all Web, iOS, and Android PNG app icons & splash screens!');
}

generate();
