// Orange slices falling slowly behind the closing words.
import * as THREE from 'three';

function slice() {
  const size = 256, c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const disc = (r: number, colour: string) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    g.fill();
  };
  disc(128, '#e8700a');
  disc(117, '#ffe3b0');
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    g.save();
    g.translate(size / 2, size / 2);
    g.rotate(a);
    const q = g.createRadialGradient(0, 0, 10, 0, 0, 108);
    q.addColorStop(0, '#f07a08');
    q.addColorStop(1, '#ff9f22');
    g.fillStyle = q;
    g.beginPath();
    g.moveTo(14, 0);
    g.arc(0, 0, 107, -0.27, 0.27);
    g.closePath();
    g.fill();
    g.restore();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createRain(count: number) {
  const map = slice();
  const rind = new THREE.MeshStandardMaterial({ color: 0xd8640a, roughness: 0.5 });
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
