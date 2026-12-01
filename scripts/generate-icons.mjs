// Renders the PNG icons from Wayzi's SVGs in public/ with Playwright's Chromium.
// Run after changing an icon: npm run icons
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PUBLIC_FOLDER = new URL('../public/', import.meta.url);
const readSvg = (fileName) => readFileSync(new URL(fileName, PUBLIC_FOLDER), 'utf8');

// Small sizes (favicons) use the simplified mini mascot, which stays legible at 16 px.
const miniSvg = readSvg('wayzi-mini.svg');
const appIconSvg = readSvg('wayzi-app-icon.svg');

// Square, so the platform applies its own mask: Android's maskable shapes and iOS's rounded corners.
const APP_ICON_CORNER = / rx="46"/g;
const fullBleedSvg = appIconSvg.replace(APP_ICON_CORNER, '');

// Maskable icons keep their content inside the central 80 % safe zone.
const MASKABLE_SCALE = 0.72;
const APP_ICON_CENTER = 100;
const maskableSvg = fullBleedSvg.replace(
  /(<g clip-path="url\(#wz-icon-clip\)">)([\s\S]*)(<\/g>\s*<\/svg>)/,
  `$1<g transform="translate(${APP_ICON_CENTER} ${APP_ICON_CENTER}) scale(${MASKABLE_SCALE}) translate(-${APP_ICON_CENTER} -${APP_ICON_CENTER})">$2</g>$3`,
);
if (maskableSvg === fullBleedSvg) {
  throw new Error('wayzi-app-icon.svg changed shape: update the maskable icon pattern');
}

const ICONS = [
  { fileName: 'favicon-16.png', size: 16, svg: miniSvg },
  { fileName: 'favicon-32.png', size: 32, svg: miniSvg },
  { fileName: 'apple-touch-icon.png', size: 180, svg: fullBleedSvg },
  { fileName: 'icon-192.png', size: 192, svg: appIconSvg },
  { fileName: 'icon-512.png', size: 512, svg: appIconSvg },
  { fileName: 'icon-maskable-512.png', size: 512, svg: maskableSvg },
];

const browser = await chromium.launch();
for (const { fileName, size, svg } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`,
  );
  await page.screenshot({
    path: new URL(fileName, PUBLIC_FOLDER).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
    omitBackground: true,
  });
  await page.close();
  console.log(`public/${fileName}`);
}
await browser.close();
