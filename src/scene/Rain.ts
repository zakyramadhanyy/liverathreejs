// Slices of fruit falling slowly behind the closing words.
import * as THREE from 'three';
import type { Ingredient } from '../content/flavours';

const citrus = {
  jeruk: { rind: '#e8700a', pith: '#ffe3b0', deep: '#f07a08', flesh: '#ff9f22', side: '#d8640a' },
  lemon: { rind: '#efbf14', pith: '#fdf6d2', deep: '#ecc22c', flesh: '#fbe372', side: '#d9a90e' },
};

const SIZE = 256;
/** Returns the colour of the rind seen from the side. */
function paintSlice(g: CanvasRenderingContext2D, kind: Ingredient) {
  const disc = (r: number, colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(SIZE / 2, SIZE / 2, r, 0, Math.PI * 2);
    g.fill();
  };
  const around = (count: number, draw: (i: number) => void, turn = 0) => {
    for (let i = 0; i < count; i++) {
      g.save();
      g.translate(SIZE / 2, SIZE / 2);
      g.rotate(((i + turn) / count) * Math.PI * 2);
      draw(i);
      g.restore();
    }
  };
  if (kind === 'semangka') {
    disc(128, '#2f6a2c');
    disc(121, '#b9d47c');
    disc(114, '#f4f2cf');
    disc(105, '#f2666a');
    disc(97, '#e23540');
    g.fillStyle = '#22130f';
    for (const [count, r, turn] of [[7, 44, 0], [12, 72, 0.4]] as const) {
      around(count, () => {
        g.beginPath();
        g.ellipse(r, 0, 6.5, 3.6, 0, 0, Math.PI * 2);
        g.fill();
      }, turn);
    }
    return '#2f6a2c';
  }
  const c = citrus[kind === 'lemon' ? 'lemon' : 'jeruk'];
  disc(128, c.rind);
  disc(117, c.pith);
  around(10, () => {
    const q = g.createRadialGradient(0, 0, 10, 0, 0, 108);
    q.addColorStop(0, c.deep);
    q.addColorStop(1, c.flesh);
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(14, 0);
    g.arc(0, 0, 107, -0.27, 0.27);
    g.closePath();
    g.fill();
  });
  return c.side;
}

export function createRain(count: number, first: Ingredient) {
  const map = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }));
  map.colorSpace = THREE.SRGBColorSpace;
  const brush = (map.image as HTMLCanvasElement).getContext('2d')!;
  const rind = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  let kind: Ingredient | undefined;
  const change = (to: Ingredient) => {
    if (to === kind) return;
    kind = to;
    rind.color.set(paintSlice(brush, to));
    map.needsUpdate = true;
  };
  change(first);
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.35, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.05 });
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.12, 28), [rind, face, face], count);
  mesh.frustumCulled = false;
  let seed = 77;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const items = Array.from({ length: count }, () => ({
    x: rand() * 2 - 1, y: rand(), z: rand(), size: 0.5 + rand() * 0.7, fall: 0.025 + rand() * 0.03, spin: (rand() - 0.5) * 1.1, a: rand() * 6.3, b: rand() * 6.3,
  }));
  const item = new THREE.Object3D();
  return {
    object: mesh,
    change,
    /** Placed in camera space; `w` and `h` are the picture's size half a metre away, `lifted` how far the view moved up. */
    set(amount: number, time: number, w: number, h: number, lifted: number) {
      mesh.visible = amount > 0.01;
      if (!mesh.visible) return;
      items.forEach((d, i) => {
        const depth = 0.4 + d.z * 0.7;
        const k = depth / 0.5;
        const y = 1 - ((d.y + time * d.fall) % 1);
        // a loose stream: narrow at the top, spread out below
        const x = d.x * (0.35 + (1 - y) * 0.5) + 0.12;
        item.position.set(x * w * k * 0.6, ((y - 0.5) * 1.3 - lifted) * h * k, -depth);
        item.rotation.set(d.a + time * d.spin, d.b, time * d.spin * 0.6);
        item.scale.setScalar(h * 0.034 * d.size * amount);
        item.updateMatrix();
        mesh.setMatrixAt(i, item.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      mesh.geometry.dispose();
      map.dispose();
      rind.dispose();
      face.dispose();
      mesh.dispose();
    },
  };
}
