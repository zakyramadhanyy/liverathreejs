// The whole film as one pure function of scroll: time -> pose. Scrolling down, up or jumping
// always ends in the same picture. Time is "section index + progress inside it".
export const R = 0.026; // metres. TODO: real dimensions
export const FULL = 5.34; // juice top in R, same as build.py
export const MID = 0.078; // middle of the bottle's height

export const acts = ['pembuka', 'gelap', 'bahan', 'bawa', 'dapur', 'kocok', 'embun', 'kulit', 'cara', 'poster', 'pesan', 'penutup'] as const;
export type Act = (typeof acts)[number];
/** Time of a moment inside an act. */
export const at = (act: Act, p = 0) => acts.indexOf(act) + p;

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Key = [act: Act, p: number, value: number];
export type Track = (time: number) => number;

/** Keys closer than this are a cut: the value jumps behind a change of scene. */
const CUT = 0.015;

/**
 * A curve through the keys that keeps its speed while it passes them (monotone cubic, so it never
 * overshoots). It rests only where the value turns round, holds, starts, ends or cuts.
 */
function track(...keys: Key[]): Track {
  const times = keys.map(([a, p]) => at(a, p));
  const values = keys.map((k) => k[2]);
  const gaps = times.slice(1).map((t, i) => t - times[i]!);
  const slopes = gaps.map((h, i) => (h > CUT ? (values[i + 1]! - values[i]!) / h : 0));
  const speeds = values.map((_, i) => {
    const a = slopes[i - 1] ?? 0, b = slopes[i] ?? 0;
    if (a * b <= 0) return 0;
    const p = gaps[i - 1]!, q = gaps[i]!;
    return (3 * (p + q)) / ((2 * q + p) / a + (q + 2 * p) / b);
  });
  return (time) => {
    if (time <= times[0]!) return values[0]!;
    for (let i = 1; i < times.length; i++) {
      if (time >= times[i]!) continue;
      const h = gaps[i - 1]!, t = (time - times[i - 1]!) / h;
      if (h <= CUT) return lerp(values[i - 1]!, values[i]!, smooth(t));
      const rise = values[i]! - values[i - 1]!;
      return values[i - 1]! + rise * smooth(t) + h * t * (1 - t) * (speeds[i - 1]! * (1 - t) - speeds[i]! * t);
    }
    return values.at(-1)!;
  };
}

const TOP = Math.PI / 2;
const TURN = Math.PI * 2;

/** Same camera as the kitchen view; the phone stands further back and more to the side. */
export function createTimeline(mobile: boolean) {
  const m = <T,>(desktop: T, phone: T) => (mobile ? phone : desktop);
  return {
    // ---- camera: distance, elevation and azimuth around a target, then a shift on screen
    dist: track(
      ['pembuka', 0, m(0.7, 0.92)], ['pembuka', 1, m(0.56, 0.68)], ['gelap', 0.45, m(0.5, 0.64)], ['gelap', 1, m(0.62, 0.8)],
      ['bahan', 0.3, m(0.7, 0.86)], ['bahan', 0.95, m(0.7, 0.86)], ['bawa', 0.08, m(0.92, 1.2)], ['bawa', 0.22, m(0.92, 1.2)], ['bawa', 0.3, m(0.8, 1.0)],
      ['bawa', 0.6, m(0.8, 1.0)], ['bawa', 0.61, m(0.62, 0.84)], ['bawa', 0.8, m(0.66, 0.88)], ['bawa', 1, m(1.02, 1.36)],
      ['dapur', 0.28, m(0.96, 1.3)], ['dapur', 0.42, m(0.84, 1.32)], ['dapur', 0.56, m(1.15, 1.2)], ['dapur', 0.88, m(0.86, 0.96)], ['kocok', 0.1, m(0.7, 0.86)],
      ['kocok', 0.36, m(0.74, 1.02)], ['kocok', 0.88, m(0.74, 1.02)], ['embun', 0.16, m(0.2, 0.3)], ['embun', 0.9, m(0.185, 0.28)], ['embun', 1, m(0.185, 0.28)],
      ['cara', 0, m(0.8, 1.06)], ['poster', 1, m(0.8, 1.06)], ['pesan', 0.4, m(0.74, 1.0)],
    ),
    elevation: track(
      ['pembuka', 1, TOP], ['gelap', 0.9, 0.06], ['bahan', 1, 0.06], ['bawa', 0.6, 0.06], ['bawa', 0.61, 0.07], ['bawa', 0.8, 0.07], ['bawa', 1, 0.09],
      ['dapur', 0.28, 0.1], ['dapur', 0.42, 0.14], ['dapur', 0.6, TOP], ['kocok', 0.08, TOP], ['kocok', 0.36, 0.5], ['kocok', 0.88, 0.48], ['embun', 0.16, 0.06],
      ['embun', 1, 0.04], ['cara', 0, 0.1], ['poster', 1, 0.1], ['pesan', 0.5, 0.17],
    ),
    azimuth: track(
      ['bawa', 0.6, 0], ['bawa', 0.61, -0.12], ['bawa', 1, 0.0], ['dapur', 0.28, 0.07], ['dapur', 0.5, -0.06], ['dapur', 0.6, 0], ['kocok', 0.88, 0], ['embun', 0.2, 0.3], ['embun', 0.95, 0.12], ['embun', 1, 0.12], ['cara', 0, 0],
    ),
    targetX: track(
      ['bawa', 0.8, 0], ['bawa', 1, m(-0.12, 0.022)], ['dapur', 0.42, m(-0.1, 0.022)], ['dapur', 0.6, 0],
    ),
    targetY: track(
      ['pembuka', 1, 0], ['gelap', 0.9, MID], ['bahan', 1, MID], ['bawa', 0.6, MID], ['bawa', 0.61, 0.098], ['bawa', 0.8, 0.1], ['bawa', 1, m(0.13, 0.12)],
      ['dapur', 0.42, m(0.11, 0.1)], ['dapur', 0.6, 0], ['kocok', 0.08, 0], ['kocok', 0.36, m(0.08, 0.07)], ['kocok', 0.88, m(0.08, 0.07)], ['embun', 0.16, 0.108], ['embun', 1, 0.1], ['cara', 0, MID],
    ),
    targetZ: track(
      ['kocok', 0.08, 0], ['kocok', 0.36, m(-0.04, -0.05)], ['kocok', 0.88, m(-0.04, -0.05)], ['embun', 0.16, 0],
    ),
    shiftX: track(
      ['gelap', 0, 0], ['bawa', 1, 0], ['embun', 0.05, 0], ['embun', 0.2, m(0.2, 0.1)], ['embun', 0.95, m(0.2, 0.1)], ['embun', 1, 0], ['pesan', 0.35, 0], ['pesan', 0.55, m(0, -0.13)],
    ),
    shiftY: track(
      ['pembuka', 0.1, m(0, 0.045)], ['pembuka', 1, 0], ['gelap', 0.3, m(0, 0.04)], ['gelap', 1, m(0, 0.02)], ['bahan', 0.12, m(-0.1, -0.04)], ['bahan', 0.95, m(-0.1, -0.04)], ['bawa', 0.06, 0], ['bawa', 0.86, 0], ['bawa', 0.97, m(0, -0.1)], ['dapur', 0.05, m(0, 0.17)], ['dapur', 0.66, m(0, 0.17)], ['dapur', 0.8, 0],
      ['dapur', 1, 0], ['kocok', 0.36, m(-0.16, -0.14)], ['kocok', 0.88, m(-0.16, -0.14)], ['embun', 0.16, m(0, 0.08)], ['embun', 1, m(0, 0.08)], ['cara', 0, -0.1], ['cara', 0.2, m(0, 0.07)],
      ['poster', 0.5, m(0, 0.07)], ['poster', 0.51, 1.1], ['poster', 1, 1.1], ['pesan', 0.45, m(-0.2, -0.04)],
    ),
    // ---- bottle: centre height, pitch (-90 degrees is lying down), own spin, roll
    lift: track(
      ['pembuka', 1, R + 0.003], ['gelap', 0.9, MID], ['bawa', 0.6, MID], ['bawa', 0.61, MID + 0.002], ['dapur', 0.44, MID + 0.002], ['dapur', 0.6, R + 0.003],
      ['kocok', 0.1, R + 0.003], ['kocok', 0.24, 0.12], ['kocok', 0.36, MID + 0.002], ['embun', 1, MID + 0.002], ['cara', 0, MID],
    ),
    pitch: track(
      ['pembuka', 1, -TOP], ['gelap', 0.9, 0], ['dapur', 0.5, 0], ['dapur', 0.62, -TOP], ['kocok', 0.1, -TOP], ['kocok', 0.34, 0],
      ['cara', 0, 0], ['cara', 0.5, 0.32], ['cara', 1, -0.2], ['pesan', 0, 0.9], ['pesan', 0.5, 0],
    ),
    spin: track(
      ['pembuka', 0.6, 0], ['gelap', 0.95, TURN], ['bahan', 0.98, TURN], ['bawa', 0.3, TURN * 2], ['bawa', 0.6, TURN * 2], ['kocok', 0.1, TURN * 2], ['kocok', 0.36, TURN * 3],
      ['embun', 1, TURN * 3], ['cara', 0.02, TURN * 3], ['cara', 0.98, TURN * 5], ['pesan', 0, TURN * 5], ['pesan', 0.5, TURN * 6],
    ),
    roll: track(
      ['pembuka', 0.3, 0], ['gelap', 0.2, -0.5], ['gelap', 0.6, 0.55], ['gelap', 0.98, 0], ['bawa', 0.02, 0], ['bawa', 0.12, 0.22], ['bawa', 0.24, -0.3], ['bawa', 0.33, 0.1], ['bawa', 0.6, 0.1], ['bawa', 0.61, 0],
      ['cara', 0, 0.2], ['cara', 0.35, -0.5], ['cara', 0.7, 0.45], ['cara', 1, -0.1], ['pesan', 0, -0.5], ['pesan', 0.5, 0],
    ),
    bottle: track(['bawa', 0.36, 1], ['bawa', 0.361, 0], ['bawa', 0.6, 0], ['bawa', 0.601, 1], ['embun', 0.985, 1], ['embun', 0.99, 0], ['kulit', 0.99, 0], ['kulit', 1, 1]),
    /** the five other flavours on the kitchen table: in as the cover opens, out before the camera climbs */
    others: track(['bawa', 0.83, 0], ['bawa', 0.97, 1], ['dapur', 0.395, 1], ['dapur', 0.475, 0]),
    /** the two other flavours beside the chosen bottle on the first screen: there at rest, gone once the page moves */
    trio: track(['pembuka', 0.03, 1], ['pembuka', 0.36, 0]),
    // ---- filling
    fill: track(['bahan', 0.2, 1], ['bahan', 0.36, 0], ['bahan', 0.52, 0], ['bahan', 0.84, 1]),
    stream: track(['bahan', 0.49, 0], ['bahan', 0.53, 1], ['bahan', 0.8, 1], ['bahan', 0.835, 0]),
    capY: track(['bahan', 0.12, 0], ['bahan', 0.26, 15], ['bahan', 0.82, 15], ['bahan', 0.95, 0]),
    capTurn: track(['bahan', 0.12, 0], ['bahan', 0.2, 10], ['bahan', 0.82, 10], ['bahan', 0.95, 0]),
    label: track(['bahan', 0.14, 1], ['bahan', 0.24, 0], ['bahan', 0.86, 0], ['bahan', 0.97, 1]),
    /** fruit: 0 below the picture, 1 circling the bottle, 2 pressed into the stream */
    fruit: track(['bahan', 0.02, 0], ['bahan', 0.24, 1], ['bahan', 0.4, 1], ['bahan', 0.62, 2]),
    fruitTurn: track(['bahan', 0, 0], ['bahan', 0.7, 1]),
    dew: track(['dapur', 0.28, 0], ['dapur', 0.36, 0.75], ['dapur', 0.5, 0.75], ['dapur', 0.6, 0], ['kocok', 0.8, 0], ['embun', 0.14, 1], ['embun', 0.98, 1], ['embun', 1, 0]),
    // ---- kitchen: how much of it is there, how lit, and its looks
    room: track(['pembuka', 0.32, 1], ['pembuka', 0.95, 0], ['bawa', 0.6, 0], ['bawa', 0.601, 1], ['embun', 0.989, 1], ['embun', 0.99, 0]),
    light: track(['pembuka', 0.02, 0.9], ['pembuka', 0.4, 0.3], ['bawa', 0.6, 0.3], ['bawa', 0.601, 1], ['dapur', 0.46, 1], ['dapur', 0.62, 0.45], ['dapur', 0.9, 0.5], ['kocok', 0.02, 1.08], ['embun', 0.06, 1.08], ['embun', 0.24, 0.26], ['embun', 0.98, 0.16]),
    cold: track(['dapur', 0.25, 0], ['dapur', 0.32, 1], ['dapur', 0.46, 1], ['dapur', 0.54, 0]),
    mono: track(['embun', 0.1, 0], ['embun', 0.24, 1]),
    soft: track(['bawa', 0.61, 1.6], ['bawa', 1, 0.6], ['dapur', 0.3, 0.8], ['dapur', 0.5, 0.3], ['kocok', 0.3, 0.4], ['kocok', 0.88, 0.7], ['embun', 0.18, 3.6]),
    // ---- light on the bottle
    key: track(['pembuka', 0, 0.95], ['pembuka', 0.5, 0.7], ['gelap', 0.6, 0.75], ['bahan', 0.5, 0.75], ['bawa', 0.6, 0.8], ['bawa', 0.601, 1.0], ['dapur', 0.28, 1.0], ['dapur', 0.34, 0.75], ['dapur', 0.5, 0.95], ['kocok', 0.1, 1.05], ['embun', 0.06, 1.05], ['embun', 0.24, 0.8], ['embun', 1, 0.6], ['cara', 0, 0.8], ['pesan', 1, 0.85]),
    env: track(['pembuka', 0, 0.42], ['pembuka', 0.5, 0.2], ['gelap', 0.9, 0.13], ['bahan', 0.1, 0.2], ['bahan', 0.9, 0.24], ['bawa', 0.6, 0.24], ['bawa', 0.601, 0.44], ['dapur', 0.28, 0.44], ['dapur', 0.34, 0.34], ['dapur', 0.5, 0.4], ['kocok', 0.1, 0.46], ['embun', 0.06, 0.46], ['embun', 0.24, 0.38], ['embun', 1, 0.28], ['cara', 0, 0.2], ['pesan', 1, 0.3]),
    rim: track(['pembuka', 0.3, 0], ['gelap', 0.1, 1], ['bawa', 0.3, 1], ['bawa', 0.6, 1], ['bawa', 0.601, 0], ['embun', 0.1, 0], ['embun', 0.3, 0.5], ['embun', 0.98, 0.5], ['cara', 0, 1]),
    cool: track(['dapur', 0.25, 0], ['dapur', 0.32, 1], ['dapur', 0.46, 1], ['dapur', 0.54, 0], ['embun', 0.1, 0], ['embun', 0.24, 0.5], ['embun', 1, 0.5], ['cara', 0, 0]),
    /** falling slices behind the closing words */
    rain: track(['penutup', 0.4, 0], ['penutup', 0.95, 1]),
  } satisfies Record<string, Track>;
}

export type Timeline = ReturnType<typeof createTimeline>;
export type Pose = Record<keyof Timeline, number>;

/** Fills `pose` in place, so scrolling creates no objects. */
export function evaluate(timeline: Timeline, time: number, pose: Pose) {
  for (const key in timeline) pose[key as keyof Pose] = timeline[key as keyof Timeline](time);
  return pose;
}

/** Still pictures for reduced motion: the moment inside each act. */
export const stills: Partial<Record<Act, number>> = {
  pembuka: 0, gelap: 0.95, bahan: 0.4, dapur: 0.1, kocok: 0.6, embun: 0.5, pesan: 1,
};
