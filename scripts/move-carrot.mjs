// One-off: slides the two carrots of the Orange Boost table down and left, so that the middle bottle of
// the first screen no longer lies on them. Reads scripts/source/orange-boost-near.glb (the original), writes public/rasa/orange-boost/near.v2.glb.
// The carrots are found by where they lie (two bodies and their greens, as seen from above), not by name:
// the mesh is one piece. Run: node scripts/move-carrot.mjs
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const dir = 'public/rasa/orange-boost/';
const doc = await io.read('scripts/source/orange-boost-near.glb');
doc.getRoot().listExtensionsUsed().find((e) => e.extensionName === 'EXT_meshopt_compression')?.setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });

const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
const pos = prim.getAttribute('POSITION'), index = prim.getIndices().getArray();
const count = pos.getCount(), parent = Array.from({ length: count }, (_, i) => i);
const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
for (let i = 0; i < index.length; i += 3) { const a = find(index[i]); parent[find(index[i + 1])] = a; parent[find(index[i + 2])] = a; }

// the pieces, each with its middle as seen from above (a picture 1400 x 900 px for x -1.05..1.05, z -0.55..0.55)
const sum = new Map(), v = [0, 0, 0];
for (let i = 0; i < count; i++) {
  pos.getElement(i, v);
  const s = sum.get(find(i)) ?? [0, 0, 0, 0];
  s[0] += v[0]; s[1] += v[2]; s[2]++; sum.set(find(i), s);
}
const toPx = (x, z) => [((x + 1.05) / 2.1) * 1400, ((z + 0.55) / 1.1) * 900];
const near = (p, [ax, ay], [bx, by]) => {
  const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p[0] - ax - t * dx, p[1] - ay - t * dy);
};
const upper = [[365, 755], [800, 330]], lower = [[245, 860], [660, 690]], lemon = [415, 560];
const moving = new Set();
for (const [root, [x, z, n]] of sum) {
  const p = toPx(x / n, z / n);
  if (Math.min(near(p, ...upper), near(p, ...lower)) < 80 && Math.hypot(p[0] - lemon[0], p[1] - lemon[1]) > 70) moving.add(root);
}
// 200 px along the body of the carrot, away from the bottle
const dx = (-146 * 2.1) / 1400, dz = (136 * 1.1) / 900;
for (let i = 0; i < count; i++) {
  if (!moving.has(find(i))) continue;
  pos.getElement(i, v);
  pos.setElement(i, [v[0] + dx, v[1], v[2] + dz]);
}
console.log('moved', moving.size, 'of', sum.size, 'pieces');
await io.write(dir + 'near.v2.glb', doc);
