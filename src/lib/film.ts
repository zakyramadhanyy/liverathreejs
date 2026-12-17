// Drives the page: one scroll value -> one film time -> the 3D stage and every text on top of it.
// Everything below `frame()` is a pure function of time, so scrolling back plays it backwards.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { acts, at, clamp01, lerp, smooth, span, stills, type Act } from '../scene/timeline';
import type { Stage } from '../scene/Stage';
import { first, picture, type Flavour } from '../content/flavours';
import { asked, dress, onPick, remember } from './flavour';

const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(selector: string, from: ParentNode = document) => from.querySelector<T & HTMLElement>(selector)!;
const $$ = (selector: string, from: ParentNode = document) => [...from.querySelectorAll<HTMLElement>(selector)];
const index = (act: Act) => acts.indexOf(act);

const canvas = $<HTMLCanvasElement>('#stage');
const loader = $('.loader');
const sections = acts.map((name) => $(`[data-act="${name}"].act`));
const frames = sections.map((s) => s.querySelector<HTMLElement>(':scope > .frame'));

// ---------------------------------------------------------------- texts that enter and leave
interface Text { el: HTMLElement; act: number; times: number[]; fx: string; parts: HTMLElement[]; last: number }
const texts: Text[] = $$('[data-t]').map((el) => {
  const fx = el.dataset.fx ?? 'fade';
  const parts = fx === 'blur' ? $$('.ch', el) : fx === 'lines' ? $$('.line', el) : [];
  return {
    el, fx, parts: parts.length ? parts : [el], last: -1,
    act: sections.indexOf(el.closest<HTMLElement>('.act')!),
    times: el.dataset.t!.split(',').map(Number),
  };
});

function showText(text: Text, p: number) {
  const [a, b, c, d] = text.times as [number, number, number, number];
  const enter = span(p, a, b), leave = span(p, c, d);
  const state = enter - leave * 2;
  if (state === text.last) return;
  text.last = state;
  const { el, parts, fx } = text;
  el.style.visibility = enter > 0 && leave < 1 ? 'inherit' : 'hidden';
  const n = parts.length;
  parts.forEach((part, i) => {
    const late = n > 1 ? (i / (n - 1)) * 0.55 : 0;
    const k = smooth(clamp01((enter - late) / (n > 1 ? 0.45 : 1))), gone = smooth(clamp01((leave - late) / (n > 1 ? 0.45 : 1)));
    if (fx === 'blur') {
      part.style.opacity = String(k * (1 - gone));
      const soft = 1 - k + gone;
      part.style.filter = soft > 0.01 ? `blur(${(soft * 0.22).toFixed(3)}em)` : 'none';
    } else if (fx === 'lines') {
      part.style.setProperty('--k', k.toFixed(4));
      part.style.setProperty('--g', gone.toFixed(4));
    } else if (fx === 'panel') {
      part.style.opacity = String(k * (1 - gone));
      part.style.setProperty('--x', `${(-(1 - k) * 30 - gone * 30).toFixed(2)}%`);
    } else {
      part.style.opacity = String(k * (1 - gone));
      part.style.setProperty('--y', `${((1 - k) * 18 - gone * 14).toFixed(1)}px`);
    }
  });
}

// ---------------------------------------------------------------- layout, measured once per resize
interface Range { start: number; end: number }
const size = { w: 1, h: 1, phone: false, max: 1 };
let ranges: Range[] = [];
let light: Range = { start: 0, end: 0 };
let sale: Range = { start: 0, end: 0 };
const packs = $('.packs');
const name = $('.hero .name'), brand = $('.nav .brand'), tab = $('.tab');
const word = $('[data-word]'), docked = $('.carry .docked'), win = $('[data-window]');
const cover = $('.cover');
let slides = $$('[data-slide]'), thumbs = $$('[data-thumbs] img'); // their number follows the flavour
const mark = $('[data-wordmark]'), markI = $('.i', mark), draft = $('.draft'), drafts = $('.sketches');
const simple = $('[data-simple]'), cream = $('.cream'), peel = $('.peel');
const skin = $('.skin'), halves = $$('.half', skin), track = $('[data-track]');
const edgeLight = $('.edge-light'), glow = $('.glow');
const rows = $$('[data-row]'), sketch = $('.sketch'), shaker = $('.shake');
const box = { name: { x: 0, y: 0, k: 1 }, word: { x: 0, y: 0, w: 1 }, dock: { x: 0, y: 0, k: 1 }, mark: { x: 0, h: 1 }, thumb: 1, track: 0, tab: 0, rows: [] as number[] };

/** Position without the transforms set below. */
function bare(el: HTMLElement) {
  const before = el.style.transform;
  el.style.transform = 'none';
  const r = el.getBoundingClientRect();
  el.style.transform = before;
  return r;
}

function measure() {
  const y = scrollY;
  size.w = root.clientWidth;
  size.h = frames[0]!.offsetHeight;
  size.phone = size.w < 768 && size.h >= size.w;
  size.max = Math.max(1, root.scrollHeight - innerHeight);
  const { h } = size;
  ranges = sections.map((section, i) => {
    const top = section.getBoundingClientRect().top + y, height = section.offsetHeight;
    const act = acts[i]!;
    if (act === 'kulit' || act === 'poster') return { start: top, end: top + height - h };
    if (act === 'cara') return { start: top - h, end: top + height };
    if (act === 'pesan') return { start: top - h, end: top + height - h };
    if (act === 'penutup') return { start: top - h, end: size.max };
    return { start: top, end: top + height };
  });
  light = { start: lerp(ranges[index('kulit')]!.start, ranges[index('kulit')]!.end, 0.76), end: ranges[index('cara')]!.start + h - 30 };

  const shop = packs.getBoundingClientRect();
  sale = { start: shop.top + y, end: shop.bottom + y };

  const n = bare(name), b = bare(brand);
  box.name = { x: b.left - n.left, y: b.top - n.top, k: b.height / n.height };
  const g = bare(word), d = bare(docked);
  box.word = { x: g.left, y: g.top, w: g.width };
  box.dock = { x: d.left - g.left, y: d.top - g.top, k: d.height / g.height };
  const m = bare(mark);
  const i = markI.getBoundingClientRect(), now = mark.getBoundingClientRect();
  const scale = now.width / m.width || 1;
  box.mark = { x: ((i.left + i.width / 2) - (now.left + now.width / 2)) / scale, h: i.height / scale };
  box.thumb = thumbs[0]?.offsetWidth ?? 1;
  box.track = Math.max(0, track.scrollWidth - size.w);
  box.tab = Math.max(0, h - tab.offsetHeight);
  box.rows = rows.map((r) => r.getBoundingClientRect().top + y + r.offsetHeight / 2);
  for (const t of texts) t.last = -1;
}

function timeAt(y: number) {
  for (let i = ranges.length - 1; i >= 0; i--) {
    const r = ranges[i]!;
    if (y >= r.start) return i + Math.min(0.99999, (y - r.start) / (r.end - r.start));
  }
  return 0;
}

/** Scroll position of a moment, for tests and screenshots. */
const scrollOf = (act: Act, p: number) => lerp(ranges[index(act)]!.start, ranges[index(act)]!.end, p);

// ---------------------------------------------------------------- one picture of the film
/** Steps with a rest at each whole number. */
const rest = (v: number, hold = 0.45) => Math.floor(v) + smooth(clamp01(((v % 1) - hold) / (1 - hold)));

function hero(p: number) {
  const k = smooth(span(p, 0.04, 0.36));
  const swap = span(p, 0.33, 0.38);
  name.style.transform = `translate3d(${box.name.x * k}px, ${box.name.y * k}px, 0) scale(${lerp(1, box.name.k, k)})`;
  name.style.opacity = String(1 - swap);
  root.style.setProperty('--brand', swap.toFixed(3));
}

const edge = [0, 0, 0, 0]; // canvas clip: top, right, bottom, left
let clip = '';
let faded = 1;
function carry(p: number) {
  const { w, h, phone } = size;
  // the giant word comes in from the right behind the bottle, then becomes the small line on the left
  const come = smooth(span(p, 0.07, 0.17)), dock = smooth(span(p, 0.21, 0.28));
  const shown = p > 0.06 && p < 0.281;
  word.style.visibility = shown ? 'inherit' : 'hidden';
  if (shown) {
    const drift = lerp(0, -Math.max(0, box.word.w - w + box.word.x * 2), smooth(span(p, 0.12, 0.21)));
    const x = lerp(w, drift, come);
    word.style.transform = `translate3d(${lerp(x, box.dock.x, dock)}px, ${box.dock.y * dock}px, 0) scale(${lerp(1, box.dock.k, dock)})`;
    word.style.setProperty('--glow', (span(p, 0.15, 0.2) * (1 - dock)).toFixed(3));
  }
  // the dashed frame: around the bottle, then portrait, then the whole screen
  const born = smooth(span(p, 0.01, 0.06)), grow = smooth(span(p, 0.2, 0.28)), open = smooth(span(p, 0.84, 0.985));
  const square = phone ? w * 0.72 : h * 0.5;
  const tall = phone ? Math.min(h * 0.6, (w - 40) / 0.786) : h * 0.8;
  const ww = lerp(lerp(square * lerp(1.25, 1, born), tall * 0.786, grow), w, open);
  const wh = lerp(lerp(square * lerp(1.25, 1, born), tall, grow), h, open);
  const left = (w - ww) / 2, top = lerp(lerp((h - square) / 2, phone ? h * 0.2 : (h - tall) / 2, grow), 0, open) - (grow ? 0 : (wh - square) / 2);
  win.style.cssText = `transform:translate3d(${left}px,${top}px,0);width:${ww}px;height:${wh}px;opacity:${born};--line:${1 - span(p, 0.84, 0.9)};--guide:${1 - grow}`;

  const last = slides.length - 1;
  const s = p < 0.29 ? -1 : p < 0.36 ? -1 + smooth(span(p, 0.29, 0.355)) : rest(Math.min(last, span(p, 0.36, 0.76) * last));
  slides.forEach((slide, i) => {
    const d = i - s;
    const on = Math.abs(d) < 0.999;
    slide.style.visibility = on ? 'inherit' : 'hidden';
    if (!on) return;
    slide.style.transform = `translate3d(${d * 100}%, 0, 0)`;
    slide.style.setProperty('--shift', `${-d * 46}%`);
  });
  cover.style.setProperty('--off', smooth(span(p, 0.8, 0.89)).toFixed(4));

  const gap = 16, half = ww / 2 + gap, tw = box.thumb;
  const on = span(p, 0.33, 0.38) * (1 - span(p, 0.81, 0.85));
  thumbs.forEach((thumb, i) => {
    const d = i - s;
    const x = d >= 1 ? half + (d - 1) * (tw + gap) : d <= -1 ? -half - tw + (d + 1) * (tw + gap) : lerp(-half - tw, half, (d + 1) / 2);
    const seen = on > 0 && Math.abs(d) > 0.02 && Math.abs(x) < w;
    thumb.style.visibility = seen ? 'inherit' : 'hidden';
    if (seen) thumb.style.transform = `translate3d(${w / 2 + x}px, 0, 0)`;
    thumb.style.opacity = String(on * 0.42);
  });

  // the cover is a window onto the live kitchen
  if (p > 0.6) {
    const from = left + Math.max(0, last - s) * ww;
    edge[0] = top; edge[1] = w - left - ww; edge[2] = canvas.clientHeight - top - wh; edge[3] = Math.min(w, from);
    return `inset(${edge.map((v) => `${Math.max(0, v).toFixed(1)}px`).join(' ')})`;
  }
  return 'none';
}

function drawing(p: number) {
  const on = p > 0.55 && p < 0.99;
  draft.style.visibility = on ? 'inherit' : 'hidden';
  if (!on) return;
  drafts.style.setProperty('--k', smooth(span(p, 0.6, 0.71)).toFixed(3));
  // the drawing of the bottle turns out to be a letter of the name, then the name lands on the table
  const spread = smooth(span(p, 0.72, 0.8)), land = smooth(span(p, 0.85, 0.905));
  const solo = (size.h * 0.4) / box.mark.h;
  const k = lerp(lerp(solo, 1, spread), 0.12, land);
  mark.style.transform = `translate3d(${lerp(-box.mark.x * solo, 0, spread)}px, ${size.phone ? -0.17 * size.h * (1 - spread) : 0}px, 0) scale(${k})`;
  mark.style.setProperty('--thin', (1 / k).toFixed(3));
  mark.style.setProperty('--letters', (smooth(span(p, 0.74, 0.81)) * (1 - span(p, 0.895, 0.925))).toFixed(3));
  mark.style.setProperty('--handles', (smooth(span(p, 0.56, 0.6)) * (1 - span(p, 0.81, 0.85))).toFixed(3));
}

/** Two halves of skin curl away from the middle, right side first. */
const POINTS = 44;
function peeling(p: number) {
  const { w, h } = size;
  const open = span(p, 0.19, 0.5);
  skin.style.visibility = open < 1 ? 'inherit' : 'hidden';
  skin.style.setProperty('--lit', smooth(span(p, 0, 0.13)).toFixed(3));
  if (open < 1) {
    const path = (side: number, inset: number) => {
      const edge: string[] = [];
      for (let i = 0; i <= POINTS; i++) {
        const x = i / POINTS;
        const local = clamp01(open * 1.75 - (1 - x) * 0.75);
        const wave = (Math.sin(x * 23 + side) * 0.5 + Math.sin(x * 51 + side * 3) * 0.28 + Math.sin(x * 9) * 0.9) * 0.006;
        const gap = 0.003 + local * local * 0.66 + wave * (0.35 + local * 3) * side;
        edge.push(`${(x * w).toFixed(1)}px ${((0.5 + side * gap) * h + side * inset * (0.25 + Math.min(1, local * 3))).toFixed(1)}px`);
      }
      const out = side < 0 ? -4 : h + 4;
      return `polygon(0 ${out}px, ${edge.join(',')}, ${w}px ${out}px)`;
    };
    halves.forEach((half, i) => {
      const side = i ? 1 : -1;
      half.style.clipPath = path(side, 0);
      (half.firstElementChild as HTMLElement).style.clipPath = path(side, size.phone ? 9 : 15);
    });
  }
  simple.style.setProperty('--k', smooth(span(p, 0.3, 0.52)).toFixed(4));
  simple.style.setProperty('--glow', (span(p, 0.38, 0.48) * (1 - smooth(span(p, 0.52, 0.62)))).toFixed(3));
  const turn = smooth(span(p, 0.7, 0.82));
  cream.style.opacity = String(turn);
  peel.style.setProperty('--ink', `${(turn * 100).toFixed(1)}%`);
}

let stage: Stage | undefined;
let shown: number | undefined;
let here = '';
function frame(t: number, y: number, real: number) {
  const i = Math.min(acts.length - 1, Math.floor(t)), p = t - i;
  if (shown !== i) {
    shown = i;
    frames.forEach((f, k) => {
      const flow = sections[k]!.classList.contains('flow');
      // flow sections scroll like normal content; they only wait for their act to begin
      if (f) f.style.visibility = flow ? (acts[k] !== 'kulit' || i >= k ? 'visible' : 'hidden') : k === i ? 'visible' : 'hidden';
    });
    for (const text of texts) if (text.act !== i) showText(text, text.act < i ? 1 : 0);
    root.classList.toggle('past-hero', i > 0);
    // settle the specials of acts we skipped over
    hero(i > 0 ? 1 : 0);
    if (acts[i] !== 'bawa') { carry(i > 3 ? 1 : 0); }
    if (acts[i] !== 'dapur') drawing(i > 4 ? 1 : 0);
    if (acts[i] !== 'kulit') peeling(i > 7 ? 1 : 0);
  }
  for (const text of texts) if (text.act === i) showText(text, p);

  let cut = 'none';
  if (i === 0) hero(p);
  else if (acts[i] === 'bawa') cut = carry(p);
  else if (acts[i] === 'dapur') drawing(p);
  else if (acts[i] === 'kulit') peeling(p);
  if (cut !== clip) canvas.style.clipPath = clip = cut;

  // the live picture hands over to the line drawing, and leaves before the skin closes the view
  const fade = acts[i] === 'dapur' ? Math.max(1 - smooth(span(p, 0.575, 0.65)), smooth(span(p, 0.9, 0.96))) : acts[i] === 'embun' ? 1 - smooth(span(p, 0.9, 0.985)) : size.phone && acts[i] === 'cara' ? 1 - 0.72 * smooth(span(p, 0.36, 0.46)) : 1;
  if (fade !== faded) canvas.style.opacity = String((faded = fade));
  if (acts[i] === 'kocok') shaker.style.setProperty('--shade', (smooth(span(p, 0.24, 0.4)) * (1 - smooth(span(p, 0.84, 0.94)))).toFixed(3));

  const edgeOn = acts[i] === 'bahan' ? smooth(span(p, 0.5, 0.62)) * (1 - smooth(span(p, 0.86, 0.94))) : 0;
  edgeLight.style.opacity = String(edgeOn);
  edgeLight.style.visibility = edgeOn ? 'inherit' : 'hidden';
  glow.style.opacity = String(i >= index('pesan') ? 1 - smooth(span(t, index('pesan') + 0.5, index('pesan') + 1)) * 0.85 : smooth(span(t, 0.5, 1.5)) * (1 - smooth(span(t, index('embun') + 0.2, index('embun') + 0.4)) * (1 - smooth(span(t, index('kulit') + 0.95, index('kulit') + 1)))));
  track.style.transform = `translate3d(${-box.track * smooth(span(t, index('poster') + 0.04, index('poster') + 0.97)) * 0.35 - box.track * 0.65 * span(t, index('poster') + 0.04, index('poster') + 0.97)}px, 0, 0)`;
  if (acts[i] === 'pesan') sketch.style.setProperty('--k', smooth(span(p, 0.4, 0.75)).toFixed(3));

  // things that belong to the page itself follow the real scroll
  const middle = real + size.h * 0.55;
  rows.forEach((row, k) => row.classList.toggle('on', Math.abs(box.rows[k]! - middle) < row.offsetHeight * 0.55));
  const selling = real >= sale.start - 30 && real < sale.end - 30;
  root.classList.toggle('selling', selling);
  const place = selling ? 'paket' : acts[i]!;
  if (place !== here) {
    here = place;
    for (const link of $$('.links a')) {
      if (link.dataset.act!.split(' ').includes(place)) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
  root.classList.toggle('light', selling || (y >= light.start && real < light.end));
  root.classList.toggle('own-order', (i === index('pesan') && p > 0.5) || i > index('pesan'));
  const down = box.tab * clamp01(real / size.max);
  tab.style.setProperty('--tab', `${down.toFixed(1)}px`); // not on the root: that would restyle the whole page every frame
  tab.classList.toggle('on-cream', y >= light.start && real + down + tab.offsetHeight / 2 < ranges[index('cara')]!.start + size.h);
  stage?.setTime(t, Math.max(0, (real - ranges[index('pesan')]!.end) / size.h));
}

// ---------------------------------------------------------------- pointer, keys, buttons
function controls(live: Stage) {
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    live.input.x = (e.clientX / innerWidth) * 2 - 1;
    live.input.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  for (const area of $$('.turn')) {
    let from: number | null = null;
    area.addEventListener('pointerdown', (e) => {
      from = e.clientX;
      area.setPointerCapture(e.pointerId);
    });
    area.addEventListener('pointermove', (e) => {
      if (from === null) return;
      live.input.turn += (e.clientX - from) * 0.01;
      from = e.clientX;
    });
    for (const end of ['pointerup', 'pointercancel'] as const) area.addEventListener(end, () => (from = null));
    area.addEventListener('keydown', (e) => {
      const way = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!way) return;
      e.preventDefault();
      live.input.turn += way * 0.4;
    });
  }
  $('[data-shake]').addEventListener('click', () => live.shake());
  const slider = $<HTMLInputElement>('#cold-slider');
  const chill = () => (live.input.cold = Number(slider.value) / 100);
  slider.addEventListener('input', chill);
  chill();
}

const menu = $<HTMLDetailsElement>('.menu');
addEventListener('click', (e) => {
  if (!(e.target as Element).closest('.menu') || (e.target as Element).closest('.menu a')) menu.open = false;
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') menu.open = false;
});

const seen = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
}, { rootMargin: '0px 0px -12% 0px' });

// ---------------------------------------------------------------- the moving version
function film(live: Stage) {
  stage = live;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const lenis = new Lenis({ autoRaf: false, lerp: 0.12 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.lagSmoothing(0);

  const head = { y: 0 };
  measure();
  const tween = gsap.to(head, {
    y: () => size.max, ease: 'none', duration: 1,
    scrollTrigger: { start: 0, end: 'max', scrub: 1, invalidateOnRefresh: true, onRefreshInit: measure },
  });
  let lastY = -1, lastReal = -1;
  const update = (force = false) => {
    const real = scrollY;
    if (!force && head.y === lastY && real === lastReal) return;
    lastY = head.y;
    lastReal = real;
    frame(timeAt(head.y), head.y, real);
  };
  ScrollTrigger.addEventListener('refresh', () => update(true));
  gsap.ticker.add((time, delta) => {
    lenis.raf(time * 1000);
    update();
    live.tick(delta / 1000);
  });
  const settle = () => {
    ScrollTrigger.update();
    tween.scrollTrigger!.getTween()?.progress(1);
    update(true);
  };

  // links cut to their scene instead of flying through the whole film
  const go = (hash: string, done?: () => void) => {
    const target = document.getElementById(hash.slice(1));
    if (!target) return false;
    root.classList.add('cut');
    setTimeout(() => {
      lenis.scrollTo(target.getBoundingClientRect().top + scrollY, { immediate: true, force: true });
      settle();
      done?.();
      requestAnimationFrame(() => root.classList.remove('cut'));
    }, 280);
    return true;
  };
  addEventListener('click', (e) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || e.metaKey || e.ctrlKey) return;
    const hash = link.getAttribute('href')!;
    if (go(hash)) {
      e.preventDefault();
      history.pushState(null, '', hash);
    }
  });
  addEventListener('popstate', () => go(location.hash || '#awal'));
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  ScrollTrigger.refresh();
  settle();

  picker(live, () => void prepare(), (shift) => {
    ScrollTrigger.refresh();
    if (Math.abs(shift) > 0.5) lenis.scrollTo(scrollY + shift, { immediate: true, force: true });
    settle();
  });
}

/** Opens the pictures one by one while nothing else happens, so none is decoded mid-scroll. */
async function prepare() {
  const flavour = current;
  const pictures = $$('main img:not(.packs img)') as HTMLImageElement[]; // the packages load when they come near
  for (const src of [picture(flavour, 'kulit'), '/stills/daun.v1.webp', '/stills/bingkai.v1.webp']) {
    const image = new Image();
    image.src = src;
    pictures.unshift(image);
  }
  for (const image of pictures) {
    if (flavour !== current) return; // another flavour was chosen, with its own pictures
    image.loading = 'eager';
    await image.decode().catch(() => {});
  }
}

// ---------------------------------------------------------------- the flavour
let current = first;
let picked: (flavour: Flavour) => void = () => {};
onPick((flavour) => picked(flavour));
/** Words and pictures of a flavour, without moving what the visitor is looking at. */
function wear(flavour: Flavour, settle?: (shift: number) => void) {
  const here = sections.findLast((s) => s.getBoundingClientRect().top <= innerHeight / 2) ?? sections[0]!;
  const before = here.getBoundingClientRect().top;
  dress(flavour);
  slides = $$('[data-slide]');
  thumbs = $$('[data-thumbs] img');
  settle?.(here.getBoundingClientRect().top - before);
}

/** `put` finishes the change on the page. Without 3D only the words and pictures change. */
function picker(live: Stage | undefined, put: () => void, settle?: (shift: number) => void) {
  let turn = 0;
  picked = async (flavour) => {
    const mine = ++turn;
    remember(flavour);
    root.classList.add('mixing');
    const moving = root.classList.contains('motion');
    try {
      const go = await live?.prepare(flavour);
      if (mine !== turn) return; // a newer choice is loading
      go?.(!moving);
    } catch (error) {
      console.warn('This flavour could not be loaded:', error);
      if (mine !== turn) return;
      remember(current);
      wear(current, settle);
      root.classList.remove('mixing');
      return;
    }
    current = flavour;
    wear(flavour, settle);
    root.classList.remove('mixing');
    put();
  };
}

/** Reduced motion: every scene as one still picture, normal scrolling. */
function quiet(live: Stage) {
  const pictures = Object.entries(stills).map(([act, time]) => {
    const out = document.createElement('canvas');
    out.className = 'still';
    out.setAttribute('aria-hidden', 'true');
    frames[index(act as Act)]!.prepend(out);
    return () => live.still(at(act as Act, time), out);
  });
  const draw = () => {
    for (const picture of pictures) picture();
  };
  draw();
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(draw, 200);
  });
  picker(live, draw);
}

function fallBack() {
  root.classList.remove('motion', 'is-live', 'light', 'selling');
  loader.remove();
  $('#notice').hidden = false;
  for (const el of $$('body [style]')) if (!el.style.getPropertyValue('--len') && !el.closest('.flavours')) el.removeAttribute('style');
  root.style.removeProperty('--brand');
  picker(undefined, () => {});
}

async function start() {
  (window as { filmStarted?: boolean }).filmStarted = true;
  for (const path of $$('.draft path, .draft circle, .sketch path, .sketch circle')) path.setAttribute('pathLength', '1');
  for (const el of $$('[data-reveal]')) seen.observe(el);
  current = asked();
  if (current !== first) wear(current);
  try {
    const { createStage } = await import('../scene/Stage');
    const live = await createStage(canvas, current, fallBack, (done) => loader.style.setProperty('--load', String(done)));
    root.classList.add('is-live');
    if (root.classList.contains('motion')) {
      controls(live);
      film(live);
      void prepare();
    } else quiet(live);
    // for the tests and the poster script
    if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { __livera: { stage: live, scrollOf } });
    loader.classList.add('done');
    setTimeout(() => loader.remove(), 1600);
  } catch (error) {
    console.warn('3D view unavailable:', error);
    fallBack();
  }
}
start();
