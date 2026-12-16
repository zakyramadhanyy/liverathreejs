import { expect, test, type Page } from '@playwright/test';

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
  for (const text of ['konfirmasi', 'TODO', 'Rp', 'lorem']) expect(html).not.toContain(text);
});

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
    expect(await pose(page), `going up: ${stops[i]}`).toEqual(down[i]);
  }
  await goTo(page, 'pembuka', 0);
  await goTo(page, 'dapur', 0.4);
  expect(await pose(page), 'jump').toEqual(down[4]);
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
  const texts: [string, number, RegExp][] = [['gelap', 0.5, /Bukan sekadar/], ['bawa', 0.5, /Manis yang datang dari buahnya sendiri\.|Penutup yang bersih/], ['dapur', 0.15, /Semuanya dimulai di dapur/], ['kocok', 0.6, /Tekan tombolnya/], ['kulit', 0.95, /Empat bahan\./]];
  for (const [act, p, text] of texts) {
    await goTo(page, act, p);
    await expect(page.getByText(text).first()).toBeVisible();
  }
  await goTo(page, 'kocok', 0.6);
  await expect(page.locator('.hero .lead')).toBeHidden();
  await expect(page.locator('.dew .title')).toBeHidden();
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
  await page.getByRole('link', { name: 'Pesan sekarang' }).click();
  await page.waitForTimeout(1200);
  await expect(page.getByText('Link pemesanan belum tersedia.')).toBeVisible();
  await page.goBack();
  await page.waitForTimeout(1200);
  await expect(page.getByRole('heading', { name: 'Semuanya dimulai di dapur' })).toBeVisible();
});

test('a direct link to a scene lands there', async ({ page }) => {
  await open(page, '/?debug#pesan');
  await page.waitForTimeout(1500);
  await expect(page.getByText('Link pemesanan belum tersedia.')).toBeVisible();
});

test('no invented price, and the order button says it has no link yet', async ({ page }) => {
  await open(page);
  const section = page.locator('[data-act="pesan"].act');
  await expect(section).not.toContainText('Rp');
  await expect(section.locator('button')).toBeDisabled();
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
  for (const text of ['Bukan sekadar', 'Diisi dari buah.', 'Rasa yang pertama', 'Semuanya dimulai di dapur', 'Waktu terbaik', 'Kocok', 'Minum selagi', 'sederhana', 'Tiga langkah', 'Empat bahan, satu botol', 'Besok pagi,']) {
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
  await page.route('**/kitchen.v1.glb', (route) => route.abort());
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
    for (const text of ['Waktu terbaik', 'Manisnya datang dari buahnya sendiri.', 'Link pemesanan belum tersedia.']) {
      await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
    }
    await expect(page.getByRole('link', { name: 'Pesan sekarang' })).toBeVisible();
  });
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
  await expect(page.getByText('Link pemesanan belum tersedia.')).toBeInViewport();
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
