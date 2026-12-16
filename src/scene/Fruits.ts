// TODO: placeholder fruit, built in code until there are photos or scanned models.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function random(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function canvas(width: number, height: number, paint: (g: CanvasRenderingContext2D, rand: () => number) => void, seed: number, srgb: boolean) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  paint(c.getContext('2d')!, random(seed));
  const texture = new THREE.CanvasTexture(c);
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** Skin colour: a base, soft patches, fine speckles, and optional streaks from stem to tip. */
function skin(base: string, patches: string[], speck: string, streak: string | null, seed: number) {
  return canvas(1024, 512, (g, rand) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 90; i++) {
      const x = rand() * 1024, y = rand() * 512, r = 30 + rand() * 110;
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, patches[i % patches.length]!);
      q.addColorStop(1, 'transparent');
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    if (streak) {
      g.strokeStyle = streak;
      for (let i = 0; i < 700; i++) {
        const x = rand() * 1024, y = rand() * 512;
        g.lineWidth = 1 + rand() * 3;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rand() - 0.5) * 14, y + 20 + rand() * 70);
        g.stroke();
      }
    }
    g.fillStyle = speck;
    for (let i = 0; i < 2600; i++) g.fillRect(rand() * 1024, rand() * 512, 1 + rand() * 2, 1 + rand() * 2);
  }, seed, true);
}

/** Dimples, for citrus peel. */
function pits(count: number, size: number, seed: number) {
  return canvas(1024, 512, (g, rand) => {
    g.fillStyle = '#999';
    g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < count; i++) {
      const x = rand() * 1024, y = rand() * 512, r = size * (0.5 + rand());
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(0,0,0,.55)');
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, seed, false);
}

/** A little self-light, so the shaded side keeps the colour of the fruit. */
function material(map: THREE.Texture, roughness: number, bumpMap?: THREE.Texture) {
  return new THREE.MeshStandardMaterial({
    map, roughness, bumpMap: bumpMap ?? null, bumpScale: 1,
    emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16,
  });
}

function lathe(point: (t: number) => [number, number], steps = 33, around = 34) {
  return new THREE.LatheGeometry(
    Array.from({ length: steps + 1 }, (_, i) => new THREE.Vector2(...point(i / steps))),
    around,
  );
}

function stem(y: number, length: number, lean: number) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.05, length, 10),
    new THREE.MeshStandardMaterial({ color: 0x6b4a24, roughness: 0.8 }),
  );
  mesh.position.set(Math.sin(lean) * length * 0.5, y + length * 0.45, 0);
  mesh.rotation.z = -lean;
  return mesh;
}

function button(y: number, radius: number) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.7, radius, 0.05, 7),
    new THREE.MeshStandardMaterial({ color: 0x5d6b25, roughness: 0.75 }),
  );
  mesh.position.y = y;
  return mesh;
}

// Each fruit is about 2 units tall and centred, so one scale fits all.
function orange() {
  const group = new THREE.Group();
  const geometry = lathe((t) => {
    const a = Math.PI * (1 - t);
    return [Math.sin(a) * 1.02, Math.cos(a) * 0.97 - 0.05 * Math.exp(-((a / 0.22) ** 2))];
  });
  group.add(new THREE.Mesh(geometry, material(skin('#ff9410', ['rgba(255,170,30,.18)', 'rgba(244,124,0,.12)'], 'rgba(214,104,0,.3)', null, 3), 0.42, pits(5200, 5, 4))), button(0.92, 0.11));
  return group;
}

function apple() {
  const group = new THREE.Group();
  const geometry = lathe((t) => {
    const a = Math.PI * (1 - t);
    const r = Math.sin(a) * (1 + 0.07 * Math.cos(a));
    const y = Math.cos(a) * 0.95 - 0.24 * Math.exp(-((a / 0.34) ** 2)) + 0.16 * Math.exp(-(((Math.PI - a) / 0.3) ** 2));
    return [r, y];
  });
  group.add(new THREE.Mesh(geometry, material(skin('#d52a20', ['rgba(245,166,48,.55)', 'rgba(170,16,28,.45)', 'rgba(248,212,90,.35)'], 'rgba(255,230,170,.5)', 'rgba(176,14,24,.28)', 9), 0.26)), stem(0.68, 0.48, 0.28));
  return group;
}

function carrot() {
  const group = new THREE.Group();
  const geometry = lathe((t) => {
    const groove = 1 - 0.035 * Math.max(0, Math.sin(t * 74)) ** 6;
    const r = t < 0.94 ? (0.02 + 0.36 * t ** 0.62) * groove : 0.02 + 0.36 * 0.962 * Math.sqrt(Math.max(0, 1 - ((t - 0.94) / 0.062) ** 2));
    return [r, -1.35 + t * 2.3];
  }, 80, 24);
  group.add(new THREE.Mesh(geometry, material(skin('#f4761a', ['rgba(255,150,36,.45)', 'rgba(204,80,6,.25)'], 'rgba(140,60,5,.35)', null, 17), 0.55, pits(1400, 4, 18))));
  const leaf = new THREE.MeshStandardMaterial({ color: 0x4f7d28, roughness: 0.7 });
  const rand = random(5);
  const leaves: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) {
    const lean = (rand() - 0.5) * 0.9, turn = rand() * Math.PI * 2, length = 0.35 + rand() * 0.35;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0.93, 0),
      new THREE.Vector3(Math.cos(turn) * lean * 0.2, 0.93 + length * 0.6, Math.sin(turn) * lean * 0.2),
      new THREE.Vector3(Math.cos(turn) * lean * 0.6, 0.93 + length, Math.sin(turn) * lean * 0.6),
    );
    leaves.push(new THREE.TubeGeometry(curve, 8, 0.03, 6));
  }
  group.add(new THREE.Mesh(mergeGeometries(leaves), leaf));
  group.rotation.z = -0.5;
  return group;
}

function lemon() {
  const group = new THREE.Group();
  const geometry = lathe((t) => {
    const a = Math.PI * (1 - t), c = Math.cos(a);
    return [Math.sin(a) * 0.82, c * 1.02 + Math.sign(c) * 0.18 * Math.abs(c) ** 9];
  });
  group.add(new THREE.Mesh(geometry, material(skin('#f9d423', ['rgba(255,232,80,.5)', 'rgba(228,184,0,.25)', 'rgba(180,200,50,.16)'], 'rgba(184,142,0,.25)', null, 23), 0.42, pits(4800, 5, 24))), button(1.2, 0.06));
  group.rotation.z = -0.9;
  return group;
}

export function createFruits() {
  // outer group is posed every frame, inner group keeps the resting tilt
  return [orange(), apple(), carrot(), lemon()].map((model) => {
    const holder = new THREE.Group();
    holder.add(model);
    holder.visible = false;
    return holder;
  });
}
