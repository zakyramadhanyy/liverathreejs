import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const flavours = JSON.parse(readFileSync(new URL('../src/content/flavours.json', import.meta.url), 'utf8')) as { id: string; ingredients: string[]; label: unknown }[];

const shop = JSON.parse(readFileSync(new URL('../src/content/packages.json', import.meta.url), 'utf8')) as { shop: string; packages: { id: string; price: string; threeDays: string; sold: string; url: string | null; back: string[]; front: string[] }[] };

type Live = { stage: { pose: Record<string, number>; input: { turn: number } }; scrollOf: (act: string, p: number) => number };
declare global {
  interface Window { __livera?: Live }
}

const acts = ['pembuka', 'gelap', 'bahan', 'bawa', 'dapur', 'kocok', 'embun', 'kulit', 'cara', 'poster', 'pesan', 'penutup'];

async function open(page: Page, path = '/?debug') {
  await page.goto(path);
  await page.waitForFunction(() => window.__livera);
  await page.waitForTimeout(400);
}

function watchConsole(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  return problems;
}

async function goTo(page: Page, act: string, p: number) {
  await page.evaluate(([a, q]) => window.scrollTo(0, window.__livera!.scrollOf(a as string, q as number)), [act, p] as const);
  await page.waitForTimeout(1700); // scrub: 1 needs a moment to settle
}

const pose = (page: Page) =>
  page.evaluate(() => Object.fromEntries(Object.entries(window.__livera!.stage.pose).map(([k, v]) => [k, Math.round(v * 50) / 50])));

test('loads without console errors, from the first scene to the last', async ({ page }) => {
  test.setTimeout(120_000);
  const problems = watchConsole(page);
  await open(page);
  await expect(page.locator('html')).toHaveClass(/is-live/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Start Bottle');
  await expect(page.locator('#notice')).toBeHidden();
  for (const act of acts) await goTo(page, act, 0.5);
  await expect(page.locator('.loader')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('does not ship unconfirmed copy', async ({ request }) => {
  const html = await (await request.get('/')).text();
  for (const text of ['konfirmasi', 'TODO', 'lorem']) expect(html).not.toContain(text);
});

/** Equal up to one rounding step: a value right on the edge may round either way. */
function samePose(now: Record<string, number>, before: Record<string, number>, when: string) {
  expect(Object.keys(now)).toEqual(Object.keys(before));
  for (const key in before) expect(Math.abs(now[key]! - before[key]!), `${when}: ${key}`).toBeLessThan(0.021);
}

test('scrolling down, up, or jumping ends in the same picture', async ({ page }) => {
  test.setTimeout(120_000);
  await open(page);
  const stops: [string, number][] = [['gelap', 0.5], ['bahan', 0.45], ['bahan', 0.7], ['bawa', 0.5], ['dapur', 0.4], ['embun', 0.5], ['pesan', 0.8]];
  const down: Record<string, number>[] = [];
  for (const [act, p] of stops) {
    await goTo(page, act, p);
    down.push(await pose(page));
  }
  for (let i = stops.length - 1; i >= 0; i--) {
    await goTo(page, ...stops[i]!);
    samePose(await pose(page), down[i]!, `going up: ${stops[i]}`);
  }
  await goTo(page, 'pembuka', 0);
  await goTo(page, 'dapur', 0.4);
  samePose(await pose(page), down[4]!, 'jump');
  // the scenes do what they say
  expect(down[1]!.fill).toBe(0);
  expect(down[2]!.stream).toBe(1);
  expect(down[2]!.fill).toBeGreaterThan(0.2);
  expect(down[4]!.cold).toBe(1);
  expect(down[4]!.room).toBe(1);
  expect(down[5]!.dew).toBe(1);
});

test('each scene shows its own text and hides the others', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  const texts: [string, number, RegExp][] = [['gelap', 0.5, /Bukan sekadar/], ['bawa', 0.5, /Bersama lima rasa lain/], ['dapur', 0.15, /Semuanya dimulai di dapur/], ['kocok', 0.6, /Tekan tombolnya/], ['kulit', 0.95, /Empat susunan rasa\./]];
  for (const [act, p, text] of texts) {
    await goTo(page, act, p);
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await goTo(page, 'kocok', 0.6);
  await expect(page.locator('.hero .lead')).toBeHidden();
  await expect(page.locator('.dew .title')).toBeHidden();
});

test('the closing leads to the Livera app', async ({ page }) => {
  await open(page);
  const link = page.locator('.end').getByRole('link', { name: /Buka Livera App/ });
  await expect(link).toHaveAttribute('href', 'https://app.livera.id/');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', /noopener/);
});

test('three bottles open the page, then only the chosen one goes on', async ({ page }) => {
  const problems = watchConsole(page);
  await open(page);
  for (const [act, p, there] of [['pembuka', 0, 1], ['pembuka', 0.5, 0], ['gelap', 0.5, 0]] as const) {
    await goTo(page, act, p);
    expect((await pose(page)).trio, `${act} ${p}`).toBe(there);
  }
  expect(problems).toEqual([]);
});

test('six bottles stand in the kitchen, and only there', async ({ page }) => {
  const problems = watchConsole(page);
  await open(page);
  for (const [act, p, there] of [['bawa', 0.78, 0], ['bawa', 0.98, 1], ['dapur', 0.15, 1], ['dapur', 0.5, 0], ['kocok', 0.6, 0], ['dapur', 0.2, 1]] as const) {
    await goTo(page, act, p);
    expect((await pose(page)).others, `${act} ${p}`).toBe(there);
  }
  await expect(page.getByText('Enam rasa').filter({ visible: true }).first()).toBeVisible();
  expect(problems).toEqual([]);
});

test('the shake button and the temperature slider work', async ({ page }) => {
  await open(page);
  await goTo(page, 'kocok', 0.6);
  const still = await pose(page);
  await page.getByRole('button', { name: 'Kocok botolnya' }).click();
  await page.waitForTimeout(400);
  expect((await pose(page)).lift).toBeGreaterThan(still.lift!);
  await page.waitForTimeout(2200);
  expect((await pose(page)).lift).toBe(still.lift);
  await goTo(page, 'embun', 0.5);
  await page.getByLabel('Ilustrasi suhu').fill('0');
  await page.waitForTimeout(900);
  expect((await pose(page)).dew).toBeLessThan(0.05);
});

test('arrow keys and dragging turn the bottle', async ({ page }) => {
  await open(page);
  const turn = () => page.evaluate(() => window.__livera!.stage.input.turn);
  await page.locator('.hero .turn').focus();
  await page.keyboard.press('ArrowRight');
  const before = await turn();
  expect(before).toBeGreaterThan(0);
  await page.mouse.move(720, 450);
  await page.mouse.down();
  await page.mouse.move(820, 450, { steps: 5 });
  await page.mouse.up();
  expect(await turn()).toBeGreaterThan(before);
});

test('menu links cut to their scene, and the back button returns', async ({ page }) => {
  await open(page);
  await page.locator('.links').getByRole('link', { name: 'Dapur' }).click();
  await page.waitForTimeout(1200);
  await expect(page.getByRole('heading', { name: 'Semuanya dimulai di dapur' })).toBeVisible();
  await page.locator('.tab').click();
  await page.waitForTimeout(1200);
  await expect(page.getByRole('heading', { name: 'Pilih paketnya' })).toBeInViewport();
  await page.goBack();
  await page.waitForTimeout(1200);
  await expect(page.getByRole('heading', { name: 'Semuanya dimulai di dapur' })).toBeVisible();
});

test('a direct link to a scene lands there', async ({ page }) => {
  await open(page, '/?debug#pesan');
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-act="pesan"].act .button')).toBeInViewport();
});

test('a single bottle has no invented price, and its button leads to the packages', async ({ page }) => {
  await open(page, '/?debug#pesan');
  const section = page.locator('[data-act="pesan"].act');
  await expect(section).not.toContainText('Rp');
  await goTo(page, 'pesan', 0.8);
  await section.getByRole('link', { name: 'Pesan sekarang' }).click();
  await expect(page.getByRole('heading', { name: 'Pilih paketnya' })).toBeInViewport();
});

test('the packages show their prices, one day or three days, and a link to the shop', async ({ page, request }) => {
  const problems = watchConsole(page);
  await open(page, '/?debug#paket');
  const cards = page.locator('.packs li');
  await expect(cards).toHaveCount(shop.packages.length);
  const shown = (i: number) => cards.nth(i).locator('.bottle').evaluateAll((all) => all.filter((b) => getComputedStyle(b).opacity === '1').length);
  for (const [i, pack] of shop.packages.entries()) {
    const card = cards.nth(i);
    await card.scrollIntoViewIfNeeded();
    await expect(card).toContainText(pack.sold);
    await expect(card.getByRole('link')).toHaveAttribute('href', pack.url ?? shop.shop);
    await expect.poll(() => shown(i)).toBe(10);
    await expect(card).toContainText(pack.price);
  }
  await page.getByRole('radio', { name: /3 hari/ }).check({ force: true });
  for (const [i, pack] of shop.packages.entries()) {
    await cards.nth(i).scrollIntoViewIfNeeded();
    await expect(cards.nth(i).locator('.deal .price:visible')).toContainText(pack.threeDays);
    await expect.poll(() => shown(i)).toBe(10); // the picture stays
  }
  for (const image of new Set(shop.packages.flatMap((p) => [p.id, ...p.back, ...p.front]))) expect((await request.get(`/paket/${image}.v1.webp`)).status(), image).toBe(200);
  expect(problems).toEqual([]);
});

test('the skin opens onto the offer, and the packages follow directly', async ({ page }) => {
  await open(page);
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(600);
    await goTo(page, 'kulit', 0.95);
    const word = page.getByRole('heading', { name: 'siap minum' });
    await expect(word).toBeInViewport({ ratio: 0.99 });
  }
  const next = await page.evaluate(() => document.querySelector('[data-act="kulit"].act')!.nextElementSibling!.id);
  expect(next).toBe('paket');
});

test('the menu marks packages and contents where they are, and the floating button makes way', async ({ page }) => {
  await open(page, '/?debug#paket');
  await page.waitForTimeout(1500);
  const current = page.locator('.links a[aria-current]');
  await expect(current).toHaveText('Paket');
  await expect(page.locator('.tab')).toBeHidden();
  await page.locator('.links').getByRole('link', { name: 'Isi' }).click();
  await page.waitForTimeout(1200);
  await expect(current).toHaveText('Isi');
  await expect(page.getByRole('heading', { name: 'Di dalam botol Orange Boost' })).toBeInViewport();
});

for (const [width, height] of [[390, 844], [844, 390], [768, 1024]] as const) {
  test(`nothing is wider than the screen at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await goTo(page, 'dapur', 0.15);
    await expect(page.getByRole('heading', { name: 'Semuanya dimulai di dapur' })).toBeInViewport();
  });
}

test('reduced motion shows the scenes as still pictures with all copy', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = watchConsole(page);
  await open(page);
  await expect(page.locator('html')).not.toHaveClass(/motion|lenis/);
  for (const text of ['Bukan sekadar', 'Diisi dari buah.', 'Dari merah ke hijau', 'Semuanya dimulai di dapur', 'Waktu terbaik', 'Kocok', 'Minum selagi', 'siap minum', 'Tiga langkah', 'Dua belas', 'Satu aplikasi']) {
    const element = page.locator('main').getByText(text).filter({ visible: true }).first();
    await element.scrollIntoViewIfNeeded();
    await expect(element).toBeVisible();
  }
  const painted = await page.locator('.still').evaluateAll((all) =>
    (all as HTMLCanvasElement[]).map((c) => c.width > 300 && c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data[3]! > 0),
  );
  expect(painted).toEqual(Array(7).fill(true));
  // one picture per scene, not the same one repeated
  expect(new Set(await page.locator('.still').evaluateAll((all) => (all as HTMLCanvasElement[]).map((c) => c.toDataURL('image/webp', 0.1)))).size).toBe(7);
  expect(problems).toEqual([]);
});

test('without WebGL the picture and the copy stay', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (original as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof original;
  });
  await page.goto('/');
  await expect(page.locator('#notice')).toBeVisible();
  await expect(page.locator('.loader')).toHaveCount(0);
  await expect(page.locator('.poster')).toBeVisible();
  await expect(page.locator('.hero .lead')).toBeVisible();
});

test('a failed kitchen download falls back the same way', async ({ page }) => {
  await page.route('**/kitchen.v2.glb', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#notice')).toBeVisible();
  await expect(page.locator('.poster')).toBeVisible();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('all copy is readable and the order link is there', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.poster')).toBeVisible();
    await expect(page.locator('.loader')).toBeHidden();
    for (const text of ['Waktu terbaik', 'Manisnya datang dari buahnya sendiri.']) {
      await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Pesan sekarang' }).first()).toBeVisible();
    // the number of bottles can be switched, and every package can be bought
    const card = page.locator('.packs li').first();
    await expect(card.getByRole('link', { name: /Beli di Shopee/ })).toBeVisible();
    await page.getByRole('radio', { name: /3 hari/ }).check({ force: true });
    await expect(card.locator('.deal .price:visible')).toContainText('Rp 830.000');
  });
});

const red = /Semangka, apel, dan lemon\. Tanpa tambahan gula/;
const choose = (page: Page, scene: string, name: string) => page.locator(`[data-act="${scene}"].act`).getByRole('radio', { name }).check({ force: true });

test('choosing a flavour changes the bottle, the words, the pictures and the address', async ({ page }) => {
  test.setTimeout(90_000);
  const problems = watchConsole(page);
  await open(page);
  const bottle = () => page.evaluate(() => {
    const out = document.createElement('canvas');
    (window.__livera!.stage as unknown as { still(t: number, c: HTMLCanvasElement): void }).still(0, out);
    // the shoulder, above the label
    return [...out.getContext('2d')!.getImageData(out.width * 0.5, out.height * 0.335, 1, 1).data].slice(0, 3);
  });
  const orange = await bottle();
  expect(orange[0]! - orange[2]!).toBeGreaterThan(120);
  expect(orange[1]).toBeGreaterThan(90);
  await choose(page, 'pembuka', 'Summer Red');
  await expect(page.locator('.hero .lead')).toHaveText(red);
  await expect(page).toHaveURL(/rasa=summer-red/);
  await expect(page.locator('html')).not.toHaveClass(/mixing/);
  await page.waitForTimeout(1800);
  const juice = await bottle();
  expect(juice[0]).toBeGreaterThan(150);
  expect(juice[1]).toBeLessThan(80);
  // both pickers agree, and the choice is announced by a real radio
  await expect(page.locator('input[name="rasa-pesan"][value="summer-red"]')).toBeChecked();
  expect(await page.locator('.slides figure img').evaluateAll((all) => all.map((i) => i.getAttribute('src')))).toEqual([1, 2, 3, 4, 5, 6].map((n) => `/galeri/${n}.v1.webp`)); // the same six bottles, whichever flavour
  await expect(page.locator('.pills li')).toHaveText(['Semangka', 'Apel', 'Lemon']);
  await expect(page.locator('.cards .inside')).toHaveText('Di dalam botol Summer Red');
  await goTo(page, 'pesan', 1);
  await choose(page, 'pesan', 'Green Light');
  await expect(page.locator('.buy-left')).toContainText('Jus apel, nanas, jeruk, horenzo, dan lemon');
  await page.waitForTimeout(2000);
  await expect(page.locator('.buy .name')).toBeInViewport();
  // back to the first one: the address is clean again
  await choose(page, 'pesan', 'Orange Boost');
  await expect(page.locator('.buy-left')).toContainText('Jus jeruk, apel, wortel, dan lemon');
  await expect(page).not.toHaveURL(/rasa=/);
  expect(problems).toEqual([]);
});

test('a link with a flavour opens it, and an unknown one opens the first', async ({ page }) => {
  await open(page, '/?debug&rasa=summer-red');
  await expect(page.locator('.hero .lead')).toHaveText(red);
  await open(page, '/?debug&rasa=tidak-ada');
  await expect(page.locator('.hero .lead')).toHaveText(/Jeruk, apel, wortel, dan lemon/);
});

test('quick changes of mind end on the last choice, also from the keyboard', async ({ page }) => {
  await open(page);
  await page.locator('input[name="rasa-hero"]:checked').focus();
  for (const _ of [1, 2]) await page.keyboard.press('ArrowRight');
  await expect(page.locator('.hero .lead')).toHaveText(/horenzo/);
  await page.waitForTimeout(2500);
  await expect(page.locator('.hero .lead')).toHaveText(/horenzo/);
  await expect(page).toHaveURL(/rasa=green-light/);
  await expect(page.locator('html')).not.toHaveClass(/mixing/);
});

test('trying flavours back and forth does not fill the memory', async ({ page }) => {
  await open(page);
  const counts = () => page.evaluate(() => ({ ...(window.__livera!.stage as unknown as { renderer: { info: { memory: { textures: number; geometries: number } } } }).renderer.info.memory }));
  const tour = async (pause: number) => {
    for (const name of ['Summer Red', 'Green Light', 'Orange Boost']) {
      await choose(page, 'pembuka', name);
      await page.waitForTimeout(pause);
    }
  };
  await tour(3200);
  const once = await counts();
  for (let i = 0; i < 4; i++) await tour(120 + i * 130);
  await tour(3200);
  expect(await counts()).toEqual(once);
});

test('a flavour that cannot be loaded leaves the current one in place', async ({ page }) => {
  await page.route('**/rasa/summer-red/label.v1.webp', (route) => route.abort());
  await open(page);
  await choose(page, 'pembuka', 'Summer Red');
  await page.waitForTimeout(1500);
  await expect(page.locator('input[name="rasa-hero"][value="orange-boost"]')).toBeChecked();
  await expect(page.locator('.hero .lead')).toHaveText(/Jeruk, apel, wortel/);
  await expect(page).not.toHaveURL(/rasa=/);
});

test('flavours can be chosen with reduced motion and without 3D', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const before = await page.locator('.still').first().evaluate((c) => (c as HTMLCanvasElement).toDataURL('image/webp', 0.1));
  await choose(page, 'pembuka', 'Summer Red');
  await expect(page.locator('.hero .lead')).toHaveText(red);
  await page.waitForTimeout(500);
  expect(await page.locator('.still').first().evaluate((c) => (c as HTMLCanvasElement).toDataURL('image/webp', 0.1))).not.toBe(before);
  await page.route('**/kitchen.v2.glb', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#notice')).toBeVisible();
  await choose(page, 'pembuka', 'Green Light');
  await expect(page.locator('.hero .lead')).toHaveText(/horenzo/);
  await expect(page.locator('.poster')).toHaveAttribute('src', '/rasa/green-light/poster.v1.webp');
});

test('every flavour has all of its files', async ({ request }) => {
  for (const f of flavours) {
    const names = [...f.ingredients, 'tutup', 'buah', 'belahan', 'dingin', 'jajar', 'bahan', 'kocok', 'buka', 'minum', 'kulit', 'poster', ...['counter', 'towel', 'near'].flatMap((n) => [`${n}-d`, `${n}-m`]), ...(f.label ? ['label'] : [])];
    for (const name of names) expect((await request.get(`/rasa/${f.id}/${name}.v1.webp`)).status(), `${f.id}/${name}`).toBe(200);
    expect((await request.get(`/rasa/${f.id}/near.v2.glb`)).status(), f.id).toBe(200);
  }
});

test('unknown pages get the 404 page', async ({ page }) => {
  await page.goto('/404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Halaman tidak ditemukan.');
});

test('on a phone the order button waits for the opening and hides next to its own section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const button = page.locator('.tab');
  await expect(button).toBeHidden();
  await goTo(page, 'bahan', 0.4);
  await expect(button).toBeVisible();
  await page.getByText('Menu', { exact: true }).click();
  await page.locator('.menu').getByRole('link', { name: 'Pesan' }).click();
  await page.waitForTimeout(1500);
  await expect(page.locator('.menu')).not.toHaveAttribute('open', '');
  await expect(button).toBeHidden();
  await expect(page.locator('[data-act="pesan"].act .button')).toBeInViewport();
});

test('search and share data holds only confirmed facts', async ({ page, request }) => {
  await page.goto('/');
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data['@type']).toBe('Product');
  expect(data).not.toHaveProperty('offers');
  expect(data).not.toHaveProperty('aggregateRating');
  for (const file of ['/og.jpg', '/favicon.svg', '/apple-touch-icon.png', '/robots.txt', '/404.html']) {
    expect((await request.get(file)).status(), file).toBe(200);
  }
});
