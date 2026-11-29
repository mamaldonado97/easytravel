// Renders the PWA icons from public/icon.svg with Playwright's Chromium.
// Run after changing the icon: node scripts/generate-icons.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PUBLIC_FOLDER = new URL('../public/', import.meta.url);
const iconSvg = readFileSync(new URL('icon.svg', PUBLIC_FOLDER), 'utf8');
// Square, so the platform applies its own mask: Android's maskable shapes and iOS's rounded corners.
const fullBleedSvg = iconSvg.replace(' rx="112"', '');
// Maskable icons keep their content inside the central 80 % safe zone.
const MASKABLE_SCALE = 0.72;
const maskableSvg = fullBleedSvg.replace(
  /(<rect[^>]*\/>)([\s\S]*)(<\/svg>)/,
  `$1<g transform="translate(256 256) scale(${MASKABLE_SCALE}) translate(-256 -256)">$2</g>$3`,
);

const ICONS = [
  { fileName: 'icon-192.png', size: 192, svg: iconSvg },
  { fileName: 'icon-512.png', size: 512, svg: iconSvg },
  { fileName: 'icon-maskable-512.png', size: 512, svg: maskableSvg },
  { fileName: 'apple-touch-icon.png', size: 180, svg: fullBleedSvg },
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
