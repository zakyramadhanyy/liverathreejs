// Renderer, camera, resize, quality and drawing. It draws only when something changed.
import * as THREE from 'three';
import { first, type Flavour } from '../content/flavours';
import { loadBottle } from './Bottle';
import { createKitchen } from './Kitchen';
import { createLighting } from './lighting';
import { createFruits } from './Fruits';
import { createLineup } from './Lineup';
import { createTrio } from './Trio';
import { createRain } from './Rain';
import { createTimeline, evaluate, lerp, smooth, span, type Pose } from './timeline';

const FOV = 26;
const HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const MAX_FOLLOW = THREE.MathUtils.degToRad(6);
const AXES = ['x', 'y', 'turn', 'cold'] as const;

export interface Input {
  /** pointer position, -1 to 1 */
  x: number;
  y: number;
  /** spin added by dragging or arrow keys, radians */
  turn: number;
  /** temperature slider: 0 warm (no dew), 1 cold */
  cold: number;
}

export async function createStage(canvas: HTMLCanvasElement, flavour: Flavour, onLost: () => void, onProgress: (done: number) => void = () => {}) {
  // transparent, so huge words can sit behind the bottle
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);
  // the plastic's refraction pass is the main cost on high-density screens
  renderer.transmissionResolutionScale = 0.5;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    onLost();
  });

  let steps = 0;
  const step = () => onProgress(Math.min(1, ++steps / 12));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.02, 8);
  const lighting = createLighting(renderer, scene);
  const [bottle, kitchen] = await Promise.all([
    loadBottle(renderer, lighting.reflections, first).then((b) => (step(), b)),
    createKitchen(renderer, Math.min(innerWidth, innerHeight) < 768, flavour, step),
  ]);
  const trio = await createTrio(renderer, lighting.reflections, kitchen, flavour, step);
  const lineup = await createLineup(Math.min(8, renderer.capabilities.getMaxAnisotropy()), kitchen.stand);
  lineup.wear(flavour);
  let dirty = true;
  const rain = createRain(innerWidth < 768 ? 46 : 84, flavour.slice);
  // fruits and slices ride on the camera, so they frame the same on every screen
  const fruitsOf = createFruits(camera);
  let fruits = fruitsOf(flavour);
  camera.add(rain.object);

  // ---- changing the flavour: load, then one move of CHANGE seconds
  const CHANGE = 1.5;
  let wearing = flavour, coming: Flavour | null = null, change = 0;
  function changeTo(k: number) {
    if (!coming) return;
    const half = change < 0.5 && k >= 0.5;
    change = k;
    bottle.change(k);
    kitchen.change(k);
    lighting.change(k);
    if (half) {
      for (const fruit of fruits) fruit.visible = false;
      fruits = fruitsOf(coming);
      rain.change(coming.slice);
      lineup.wear(coming);
      trio.wear(coming);
    }
    if (k >= 1) coming = null;
    dirty = true;
  }
  if (flavour !== first) {
    await bottle.prepare(flavour);
    bottle.begin(flavour);
    bottle.change(0.5);
    bottle.change(1);
  }
  lighting.begin(flavour.rim);
  lighting.change(1);
  scene.add(camera, kitchen.object, lineup.object, bottle.object, trio.object);

  const timelines = { desktop: createTimeline(false), mobile: createTimeline(true) };
  const pose = {} as Pose;
  let width = 1, height = 1, ratio = 1;
  let time = 0;
  let rise = 0;
  let clock = 0;
  let slowFrames = 0;
  let shake = -1; // seconds since the shake button, or -1
  const input: Input = { x: 0, y: 0, turn: 0, cold: 1 };
  const eased = { x: 0, y: 0, turn: 0, cold: 1 };
  const still = { x: 0, y: 0, turn: 0, cold: 1 };
  const up = new THREE.Vector3(), target = new THREE.Vector3();

  // the phone layout is for tall screens
  const isMobile = () => width < 768 && height >= width;

  function resize() {
    width = canvas.clientWidth || innerWidth;
    height = canvas.clientHeight || innerHeight;
    ratio = Math.min(devicePixelRatio, 1.5); // same ceiling as most 3D sites; text is HTML and stays sharp
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    dirty = true;
  }

  /** The fruits of this flavour rise, circle the bottle and dive into the stream. */
  function placeFruits() {
    const on = pose.fruit > 0.001 && pose.fruit < 1.999;
    const arrive = Math.min(1, pose.fruit), press = Math.max(0, pose.fruit - 1);
    const phone = isMobile();
    const depth = 0.7, h = 2 * depth * HALF, w = h * camera.aspect;
    const n = fruits.length, gap = n > 1 ? 0.36 / (n - 1) : 0;
    for (let i = 0; i < n; i++) {
      const fruit = fruits[i]!;
      fruit.visible = on;
      if (!on) continue;
      const a = (i / n) * Math.PI * 2 + 0.6 + pose.fruitTurn * Math.PI * 2.2;
      const go = smooth(span(press, i * gap, 0.64 + i * gap));
      const orbit = Math.min(w * (phone ? 0.36 : 0.27), h * 0.5);
      const x = Math.cos(a) * orbit, z = Math.sin(a) * orbit * 0.62;
      const y = Math.sin(a * 1.0 + 0.6) * h * 0.1 - h * 0.02;
      fruit.position.set(lerp(x, 0, go), lerp(lerp(-h * 0.9, y, smooth(span(arrive, i * gap * 0.83, 0.7 + i * gap * 0.83))), h * 0.62, go), -depth + lerp(z, 0, go));
      fruit.scale.setScalar(h * (phone ? 0.066 : 0.088) * (1 - go * 0.86));
      fruit.rotation.set(0.3 + a * 0.4, a * 1.6 + clock * 0.15, 0);
      if (go > 0.98) fruit.visible = false;
    }
  }

  function draw(follow: typeof eased) {
    evaluate(timelines[isMobile() ? 'mobile' : 'desktop'], time, pose);
    pose.dew *= follow.cold;
    // six bottles need width: on upright tablets the camera steps back for them
    const narrow = !isMobile() && camera.aspect < 1.3;
    const distance = pose.dist * (narrow ? lerp(1, Math.min(1.62, 1.3 / camera.aspect), pose.others) : 1);
    const held = 1 - span(time, 0.4, 0.9); // the cursor moves the view only on the opening
    const elevation = pose.elevation - follow.y * MAX_FOLLOW * 0.6 * held;
    const azimuth = pose.azimuth + follow.x * MAX_FOLLOW * held * 0.5;
    const se = Math.sin(elevation), ce = Math.cos(elevation), sa = Math.sin(azimuth), ca = Math.cos(azimuth);
    target.set(pose.targetX, pose.targetY, pose.targetZ);
    camera.position.set(target.x + distance * ce * sa, target.y + distance * se, target.z + distance * ce * ca);
    camera.up.copy(up.set(-se * sa, ce, -se * ca)); // stays valid when looking straight down
    camera.lookAt(target);
    camera.setViewOffset(width, height, -width * pose.shiftX, height * (pose.shiftY + rise), width, height);
    camera.updateProjectionMatrix();

    // a quick shake that settles by itself
    let roll = 0, hop = 0;
    if (shake >= 0) {
      const fade = smooth(span(shake, 0, 0.18)) * (1 - smooth(span(shake, 0.9, 1.7)));
      roll = Math.sin(shake * 26) * 0.3 * fade;
      hop = (0.035 + Math.abs(Math.sin(shake * 13)) * 0.016) * fade;
    }
    bottle.apply(pose, follow.turn + follow.x * MAX_FOLLOW * held, roll, hop);
    pose.lift += hop;
    trio.set(pose, distance * HALF * camera.aspect, camera.aspect, isMobile() || narrow);
    kitchen.set(pose);
    lineup.set(pose, camera, isMobile() || narrow);
    placeFruits();
    rain.set(pose.rain, clock, 2 * 0.5 * HALF * camera.aspect, 2 * 0.5 * HALF, pose.shiftY + rise);
    lighting.set(pose);
    renderer.render(scene, camera);
  }

  addEventListener('resize', () => {
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
  });
  resize();

  // draw the main moments once, with culling off, so nothing compiles or uploads mid-scroll
  const culled: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (!o.frustumCulled) return;
    culled.push(o);
    o.frustumCulled = false;
  });
  for (const t of [0, 1.5, 2.3, 2.6, 2.7, 4.3, 5.5, 6.5, 10.5, 11.6]) {
    time = t;
    draw(still);
    await new Promise(requestAnimationFrame);
  }
  await renderer.compileAsync(scene, camera);
  for (const o of culled) o.frustumCulled = true;
  step();

  // how often this screen refreshes while nothing is drawn: 60 Hz, or 30 Hz on battery saver
  const gaps: number[] = [];
  let last = await new Promise<number>(requestAnimationFrame);
  while (gaps.length < 9) {
    const now = await new Promise<number>(requestAnimationFrame);
    gaps.push((now - last) / 1000);
    last = now;
  }
  const slow = Math.max(1 / 40, gaps.sort((a, b) => a - b)[4]! * 1.5);
  time = 0;
  draw(eased);

  return {
    renderer,
    input,
    pose,
    get time() {
      return time;
    },
    /** `away` lifts the picture with the page once its section scrolls off, in screens. */
    setTime(next: number, away = 0) {
      if (next === time && away === rise) return;
      time = next;
      rise = away;
      dirty = true;
    },
    shake() {
      shake = 0;
    },
    /** Loads everything a flavour needs, and returns the move that puts it on. */
    async prepare(next: Flavour) {
      const [table] = await Promise.all([kitchen.prepare(next), bottle.prepare(next)]);
      const added = fruitsOf(next);
      for (const fruit of added) {
        fruit.traverse((o) => {
          if (!(o instanceof THREE.Mesh)) return;
          const { map, bumpMap } = o.material as THREE.MeshStandardMaterial;
          if (map) renderer.initTexture(map);
          if (bumpMap) renderer.initTexture(bumpMap);
        });
      }
      await renderer.compileAsync(table.near, camera, scene);
      return (instant: boolean) => {
        if (coming) changeTo(1); // finish the one before
        if (next === wearing) return;
        wearing = coming = next;
        change = 0;
        bottle.begin(next);
        kitchen.begin(table);
        lighting.begin(next.rim);
        if (instant) {
          changeTo(0.5);
          changeTo(1);
        }
      };
    },
    /** Called from the shared ticker. `delta` in seconds. */
    tick(delta: number) {
      const k = 1 - Math.exp(-delta * 8); // frame-rate independent damping
      for (const axis of AXES) {
        const diff = input[axis] - eased[axis];
        if (Math.abs(diff) > 1e-4) {
          eased[axis] += diff * k;
          dirty = true;
        }
      }
      if (shake >= 0) {
        shake += delta;
        if (shake > 1.8) shake = -1;
        dirty = true;
      }
      if (coming) changeTo(Math.min(1, change + Math.min(delta, 0.05) / CHANGE));
      // things that move by themselves: leaves' shadow in the kitchen, fruit, falling slices
      const alive = pose.room > 0.01 || pose.rain > 0.01 || (pose.fruit > 0 && pose.fruit < 2);
      if (alive) {
        clock += Math.min(delta, 0.1);
        kitchen.uniforms.uTime.value = clock;
      }
      if (!dirty && !alive) return;
      dirty = false;
      draw(eased);

      // drop the pixel ratio if frames stay slow
      slowFrames = delta > slow && delta < 0.25 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 45 && ratio > 1) {
        slowFrames = 0;
        ratio = Math.max(1, ratio - 0.25);
        renderer.setPixelRatio(ratio);
        renderer.setSize(width, height, false);
        dirty = true;
      }
    },
    /** Draws one moment into a 2D canvas (reduced motion, poster). */
    still(at: number, out: HTMLCanvasElement) {
      time = at;
      rise = 0;
      still.cold = input.cold;
      draw(still);
      out.width = renderer.domElement.width;
      out.height = renderer.domElement.height;
      out.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
    },
    dispose() {
      bottle.dispose();
      kitchen.dispose();
      lineup.dispose();
      trio.dispose();
      rain.dispose();
      lighting.dispose();
      renderer.dispose();
    },
  };
}

export type Stage = Awaited<ReturnType<typeof createStage>>;
