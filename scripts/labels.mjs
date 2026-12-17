// Prints the label of every flavour in src/content/flavours.json from the original artwork.
// Writes livera-3d-source/labels/<id>.png (for Blender) and public/rasa/<id>/label.v1.webp (for the page).
// Only what differs on the real label changes: the name, the ingredients and the small icons.
// Usage: npm run labels
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const file = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const flavours = JSON.parse(await readFile(file('src/content/flavours.json'), 'utf8'));
const source = await readFile(file('livera-3d-source/label.svg'), 'utf8');

/** Everything from the flavour name down is set again; the upper half stays the original artwork. */
function artwork({ name, width, lines, fresh, italic }) {
  const cut = source.indexOf('<rect x="106" y="985"');
  let top = source.slice(0, cut).replace(/<mask id="p2">[\s\S]*?<\/mask>/, '');
  if (!fresh.endsWith('.')) top = top.replace('<circle cx="290.5" cy="896.5" r="3.5" stroke="none" fill="currentColor"/>', '');
  const text = (x, y, size, content, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="500" ${extra}>${content}</text>`;
  const from = 1159, step = 60;
  const after = from + step * lines.length;
  return `${top}
    <mask id="name"><rect width="904" height="1810" fill="#fff"/>
      <text x="${106 + width / 2}" y="1066" text-anchor="middle" font-size="84" font-weight="700" textLength="${width - 88}" lengthAdjust="spacingAndGlyphs" style="fill:#000">${name}</text></mask>
    <rect x="106" y="980" width="${width}" height="114" rx="24" fill="#fff" mask="url(#name)"/>
    ${text(120, from, 51, 'Ingredients:')}
    ${lines.map((line, i) => text(120, from + step * (i + 1) + 4, 54, line)).join('')}
    ${text(120, Math.max(1386, after + 60), 45, 'All fresh, no added sugar.', italic ? 'transform="skewX(-10)" style="transform-box:fill-box;transform-origin:0 100%"' : '')}
    <g transform="translate(0 ${lines.length > 2 ? 82 : 70})">
      <g fill="none" stroke="#fff" stroke-width="5.6"><rect x="105" y="1341" width="703" height="333" rx="19"/><path d="M606 1341V1674M105 1509H606M606 1578H808"/>
        <path d="M669 1421L718 1378L767 1429L715 1478L662 1431" stroke-width="12"/><path d="M685 1383L637 1429L687 1480" stroke-width="9"/>
        <g stroke-linejoin="round"><path d="M178 1393L150 1440H170L162 1476L194 1426H173L188 1393Z"/>
          <path d="M172 1627Q140 1608 140 1566Q176 1578 172 1627ZM172 1627Q160 1590 184 1554Q206 1590 172 1627ZM172 1627Q200 1622 210 1580Q176 1588 172 1627Z" stroke-width="5"/></g></g>
      ${text(239, 1425, 45.7, 'Boost')}${text(239, 1475, 45.7, 'Immunity')}${text(239, 1592, 48.6, 'Rich in Vitamin C', 'textLength="325" lengthAdjust="spacingAndGlyphs"')}
      <text x="634" y="1645" font-size="45.7" font-weight="700" textLength="143" lengthAdjust="spacingAndGlyphs">250 ml</text>
      <text x="708" y="1523" text-anchor="middle" font-size="31" font-weight="700" textLength="106" lengthAdjust="spacing">CLEAN</text>
      <text x="708" y="1547" text-anchor="middle" font-size="19" font-weight="700" textLength="122" lengthAdjust="spacing">INGREDIENTS</text>
    </g></svg>`;
}

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1024, height: 2048 } });
await mkdir(file('livera-3d-source/labels'), { recursive: true });
for (const flavour of flavours) {
  if (!flavour.label) continue; // printed in the model itself
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${artwork(flavour.label)}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);
  const png = await page.screenshot({ omitBackground: true });
  await writeFile(file(`livera-3d-source/labels/${flavour.id}.png`), png);
  const webp = await page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 2048;
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toDataURL('image/webp', 0.86).split(',')[1];
  }, png.toString('base64'));
  await mkdir(file(`public/rasa/${flavour.id}`), { recursive: true });
  await writeFile(file(`public/rasa/${flavour.id}/label.v1.webp`), Buffer.from(webp, 'base64'));
  console.log(flavour.id, `${(webp.length * 0.75 / 1024).toFixed(0)} KB`);
}
await browser.close();
