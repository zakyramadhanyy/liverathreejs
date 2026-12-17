// TODO: placeholder fruit, built in code until there are photos or scanned models.
import * as THREE from 'three';
import type { Flavour, Ingredient } from '../content/flavours';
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

/** Half a watermelon: striped rind outside, flesh and seeds on the cut. */
function watermelon() {
  const group = new THREE.Group();
  const rind = canvas(1024, 256, (g, rand) => {
    g.fillStyle = '#8fb85a';
    g.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 14; i++) {
      const x = (i + 0.5) * (1024 / 14);
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = ['rgba(40,96,44,.55)', 'rgba(28,78,34,.8)', '#1d4a22'][k]!;
        g.lineWidth = [38, 26, 13][k]!;
        g.beginPath();
        g.moveTo(x, 0);
        for (let y = 0; y <= 256; y += 12) g.lineTo(x + (rand() - 0.5) * 20, y);
        g.stroke();
      }
    }
  }, 41, true);
  const cut = canvas(1024, 1024, (g, rand) => {
    const ring = (r: number, colour: string) => {
      g.fillStyle = colour;
      g.beginPath();
      g.arc(512, 512, r, 0, Math.PI * 2);
      g.fill();
    };
    ring(512, '#2f6a2c');
    ring(494, '#b9d47c');
    ring(474, '#f4f2cf');
    ring(446, '#f79b92');
    ring(424, '#e9424b');
    for (let i = 0; i < 700; i++) {
      const a = rand() * 6.283, r = Math.sqrt(rand()) * 410;
      g.fillStyle = i % 2 ? 'rgba(255,128,124,.2)' : 'rgba(196,20,34,.16)';
      g.beginPath();
      g.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 4 + rand() * 16, 0, Math.PI * 2);
      g.fill();
    }
    for (const [count, r] of [[9, 205], [15, 285], [19, 355]] as const) {
      for (let i = 0; i < count; i++) {
        g.save();
        g.translate(512, 512);
        g.rotate(((i + rand() * 0.5) / count) * Math.PI * 2);
        g.fillStyle = '#22130f';
        g.beginPath();
        g.ellipse(r + (rand() - 0.5) * 40, 0, 15, 8, 0, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
    }
  }, 43, true);
  const body = lathe((t) => [Math.sin((t * Math.PI) / 2) * 1.1, -Math.cos((t * Math.PI) / 2) * 1.04 + 0.35], 18, 48);
  const face = new THREE.CircleGeometry(1.1, 48).rotateX(-Math.PI / 2).translate(0, 0.35, 0);
  group.add(new THREE.Mesh(body, material(rind, 0.34)), new THREE.Mesh(face, material(cut, 0.3)));
  group.rotation.set(0.95, 0, 0.35);
  return group;
}

/** A soft leaf, stem at the origin, growing along +y. `thin` sharpens it into a blade. */
function leafShape(length: number, width: number, curl: number, thin: boolean) {
  const g = new THREE.PlaneGeometry(1, 1, thin ? 2 : 8, thin ? 7 : 14).translate(0, 0.5, 0);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) * 2, t = p.getY(i);
    const w = width * (thin ? 1 - t ** 1.6 : Math.sin(Math.PI * Math.min(0.999, t ** 0.72)) ** 0.6);
    p.setXYZ(i, (s * w) / 2, t * length, -curl * length * t * t + 0.2 * w * s * s + (thin ? 0 : Math.sin(t * 17 + s * 3) * Math.abs(s) * 0.02 * length));
  }
  g.computeVertexNormals();
  return g;
}

function pineapple() {
  const group = new THREE.Group();
  const around = 120, rows = 84;
  const g = new THREE.CylinderGeometry(1, 1, 1, around, rows, false);
  const p = g.getAttribute('position');
  const colours = new Float32Array(p.count * 3);
  const gold = new THREE.Color('#e0a526'), groove = new THREE.Color('#6b4318'), green = new THREE.Color('#7d8a2c'), dry = new THREE.Color('#efcb72');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), u = a / (Math.PI * 2), v = p.getY(i) + 0.5;
    const flat = Math.hypot(p.getX(i), p.getZ(i)); // 0 on the caps' centres
    const m = (((u * 8 + v * 5.2) % 1) + 1) % 1, n = (((u * 8 - v * 5.2) % 1) + 1) % 1;
    const edge = Math.min(1 - Math.abs(m * 2 - 1), 1 - Math.abs(n * 2 - 1));
    const spike = Math.max(0, 1 - ((m - 0.5) ** 2 + (n - 0.5) ** 2) * 60);
    const body = (1 - Math.abs(v * 2 - 1) ** 3.2) ** 0.42 * (1 - 0.06 * v);
    const r = 0.74 * flat * body * (0.94 + 0.065 * Math.min(1, edge * 2.6) ** 0.6 + 0.03 * spike);
    p.setXYZ(i, Math.sin(a) * r, v * 1.75 - 1.2, Math.cos(a) * r);
    c.copy(groove).lerp(gold, Math.min(1, edge * 2.2)).lerp(green, 0.55 * Math.max(0, 1 - v * 1.9) * Math.min(1, edge * 2)).lerp(dry, spike * 0.8);
    c.toArray(colours, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  g.computeVertexNormals();
  group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0x3a2408, emissiveIntensity: 0.5 })));
  const item = new THREE.Object3D();
  item.rotation.order = 'YXZ';
  const blades = Array.from({ length: 30 }, (_, i) => {
    const t = i / 30; // outside to inside
    item.position.set(0, 0.5, 0);
    item.rotation.set(0.95 * (1 - t) ** 1.2 + 0.06, i * 2.4, 0);
    item.updateMatrix();
    return leafShape(0.62 + 0.5 * t, 0.24, -0.45 * (1 - t), true).applyMatrix4(item.matrix);
  });
  group.add(new THREE.Mesh(mergeGeometries(blades), new THREE.MeshStandardMaterial({ color: 0x55883e, roughness: 0.5, side: THREE.DoubleSide, emissive: 0x1c3010, emissiveIntensity: 0.4 })));
  group.rotation.z = -0.3;
  return group;
}

/** Horenzo, the Japanese spinach named on the label: a small hand of leaves. */
function spinach() {
  const group = new THREE.Group();
  const skin = canvas(512, 512, (g, rand) => {
    g.fillStyle = '#2c6b26';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = i % 2 ? 'rgba(20,66,26,.2)' : 'rgba(86,150,58,.18)';
      g.beginPath();
      g.arc(rand() * 512, rand() * 512, 10 + rand() * 34, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = 'rgba(150,196,104,.6)';
    for (let i = 0; i < 9; i++) {
      g.lineWidth = 4 - i * 0.3;
      for (const side of [-1, 1]) {
        g.beginPath();
        g.moveTo(256, 490 - i * 52);
        g.quadraticCurveTo(256 + side * 120, 450 - i * 52, 256 + side * 236, 360 - i * 52);
        g.stroke();
      }
    }
    g.strokeStyle = '#a9cf78';
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(256, 512);
    g.lineTo(256, 20);
    g.stroke();
  }, 47, true);
  skin.flipY = true;
  const item = new THREE.Object3D();
  item.rotation.order = 'ZYX';
  const leaves: THREE.BufferGeometry[] = [], stalks: THREE.BufferGeometry[] = [];
  const rand = random(53);
  for (let i = 0; i < 11; i++) {
    const t = (i / 10) * 2 - 1, lean = -t * 0.62, length = 1.25 - Math.abs(t) * 0.25, from = 0.55 + rand() * 0.3;
    item.rotation.set((rand() - 0.5) * 0.5, (rand() - 0.5) * 1.1, lean);
    item.position.set(-Math.sin(lean) * from, -1.15 + Math.cos(lean) * from, (i % 3) * 0.09 - 0.09);
    item.updateMatrix();
    leaves.push(leafShape(length, length * 0.62, 0.16, false).applyMatrix4(item.matrix));
    item.rotation.set(0, 0, lean);
    item.position.set(-Math.sin(lean) * from * 0.5, -1.15 + Math.cos(lean) * from * 0.5, (i % 3) * 0.09 - 0.09);
    item.updateMatrix();
    stalks.push(new THREE.CylinderGeometry(0.03, 0.04, from * 1.04, 8).applyMatrix4(item.matrix));
  }
  const green = material(skin, 0.45);
  green.side = THREE.DoubleSide;
  group.add(new THREE.Mesh(mergeGeometries(leaves), green), new THREE.Mesh(mergeGeometries(stalks), new THREE.MeshStandardMaterial({ color: 0xa9c96c, roughness: 0.45 })));
  return group;
}

const makers: Record<Ingredient, () => THREE.Group> = {
  jeruk: orange, apel: apple, wortel: carrot, lemon, semangka: watermelon, nanas: pineapple, horenzo: spinach,
};

/** One holder per fruit, built the first time a flavour needs it. */
export function createFruits(parent: THREE.Object3D) {
  const made = new Map<Ingredient, THREE.Group>();
  return (flavour: Flavour) =>
    flavour.ingredients.map((name) => {
      let holder = made.get(name);
      if (!holder) {
        // outer group is posed every frame, inner group keeps the resting tilt
        holder = new THREE.Group();
        holder.add(makers[name]());
        holder.visible = false;
        parent.add(holder);
        made.set(name, holder);
      }
      return holder;
    });
}
