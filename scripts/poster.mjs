// Renders public/rasa/<id>/poster.v1.webp for every flavour (shown before the 3D view is ready, and
// instead of it without WebGL),
// public/og.jpg and the home screen icon from the page itself.
// Usage: npm run build && npm run preview, then npm run poster.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const url = process.env.URL ?? 'http://localhost:4321/?debug';
const file = (name) => fileURLToPath(new URL(`../public/${name}`, import.meta.url));
const browser = await chromium.launch({ channel: 'chrome' });
const flavours = JSON.parse(await readFile(fileURLToPath(new URL('../src/content/flavours.json', import.meta.url)), 'utf8'));
const open = async (width, height, deviceScaleFactor = 1, flavour = '') => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  await page.goto(flavour ? `${url}&rasa=${flavour}` : url);
  await page.waitForFunction(() => window.__livera);
  await page.waitForTimeout(2500);
  return page;
};

for (const { id } of flavours) {
  const page = await open(1440, 900, 1.5, id);
  const data = await page.evaluate(() => {
    const full = document.createElement('canvas');
    __livera.stage.still(0, full);
    const out = document.createElement('canvas');
    out.width = 1600;
    out.height = 1000;
    out.getContext('2d').drawImage(full, 0, 0, 1600, 1000);
    return out.toDataURL('image/webp', 0.72);
  });
  const poster = Buffer.from(data.split(',')[1], 'base64');
  await writeFile(file(`rasa/${id}/poster.v1.webp`), poster);
  console.log(`public/rasa/${id}/poster.v1.webp ${(poster.length / 1024).toFixed(1)} KB`);
  await page.close();
}

const share = await open(1200, 630);
await share.addStyleTag({ content: '.nav, .tab, .hint, .glass { visibility: hidden !important; }' });
await share.screenshot({ path: file('og.jpg'), type: 'jpeg', quality: 84 });

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
const svg = await readFile(file('favicon.svg'), 'utf8');
await icon.setContent(`<style>body{margin:0;background:#FDEBD2}svg{display:block;width:180px;height:180px}</style>${svg}`);
await icon.screenshot({ path: file('apple-touch-icon.png') });
console.log('public/og.jpg and public/apple-touch-icon.png written');
await browser.close();
