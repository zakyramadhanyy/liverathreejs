import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const R = 0.026; // body radius in metres, estimate. TODO: real dimensions
const FULL = 5.34; // juice top in units of R, same as build.py
const BG = 0xffcdb2;
const TILT = 0.17; // same camera tilt as the product photo (cam.json)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const canvas = document.querySelector('#stage');
const readout = document.querySelector('#readout');
const streamBox = document.querySelector('#stream');
const partsBox = document.querySelector('#parts');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.NoToneMapping;
renderer.localClippingEnabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
const camera = new THREE.PerspectiveCamera(26, 1, 0.02, 6);

// Studio lighting, taken from livera-3d-source/view.js
function studio(amb, k) {
  const s = new THREE.Scene();
  const add = (w, h, pos, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(i * k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(amb, amb, amb), side: THREE.BackSide })));
  add(6, 4.6, [9, 3.7, -1.1], 13); add(4, 4.6, [-7.2, 4.9, 3.2], 5); add(1.6, 5, [8.2, 2.4, 5.2], 1.1);
  add(4, 16, [-4.6, 0, -8.8], 0.6); add(4, 16, [4.6, 0, -8.8], 0.75); add(14, 14, [0, 14, 0], amb * 2); add(30, 30, [0, -9, 0], amb * 1.2);
  return s;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(studio(0.62, 1), 0.012).texture;
scene.environmentIntensity = 0.8;
const reflections = pmrem.fromScene(studio(0.05, 1.15), 0.004).texture;
const key = new THREE.DirectionalLight(0xffffff, 1.1);
key.position.set(0.5, 0.5, 0.55);
scene.add(key);

const bottle = new THREE.Group();
scene.add(bottle);

// Soft contact shadow
{
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const q = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  q.addColorStop(0, 'rgba(120,60,30,.45)'); q.addColorStop(0.35, 'rgba(120,60,30,.22)'); q.addColorStop(1, 'rgba(120,60,30,0)');
  g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.4 * R, 2.6 * R), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(-0.35 * R, -0.0002, 0);
  bottle.add(shadow);
}

// Foam seen from above, drawn procedurally
function foamTexture() {
  const size = 512, c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(240,136,22)'; g.fillRect(0, 0, size, size);
  let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.pow(rand(), 0.35) * size * 0.49; // bubbles gather near the wall
    const x = size / 2 + Math.cos(a) * d, y = size / 2 + Math.sin(a) * d, r = 2 + rand() * rand() * 15;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = `rgba(255,188,96,${0.2 + rand() * 0.3})`; g.fill();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,220,166,.65)'; g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const uniforms = { uLevel: { value: FULL * R }, uUnit: { value: R } };

// Keep the painted foam just below the current surface. At FULL it equals the original texture.
function followLevel(material) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHeight;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHeight = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vHeight;
        uniform float uLevel;
        uniform float uUnit;
        vec4 pourSample(sampler2D tex, vec2 uv) {
          float z = vHeight / uUnit;
          float level = uLevel / uUnit;
          // build.py maps v = z / 5.4 and the glTF exporter flips it
          vec4 body = texture2D(tex, vec2(uv.x, 1.0 - min(z, 4.6) / 5.4));
          // thin foam while pouring, back to the original painted foam when full
          float squeeze = mix(1.9, 1.0, smoothstep(4.5, ${FULL.toFixed(2)}, level));
          float depth = max(level - z, 0.0) * squeeze;
          vec4 foam = texture2D(tex, vec2(uv.x, 1.0 - (${FULL.toFixed(2)} - depth) / 5.4));
          return mix(body, foam, smoothstep(0.66, 0.54, depth));
        }`)
      .replace('#include <map_fragment>', 'diffuseColor *= pourSample(map, vMapUv);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= pourSample(emissiveMap, vEmissiveMapUv).rgb;');
  };
  material.customProgramCacheKey = () => 'pour-juice';
}

let ready = false;
let juiceRadius; // radius of the juice at a height (metres)
let levelForFill; // fill fraction -> surface height (metres)
const parts = {};
const state = { p: calm ? 1 : 0 };

const surface = new THREE.Mesh(
  new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
  new THREE.MeshStandardMaterial({ map: foamTexture(), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.08 }),
);
surface.material.emissiveMap = surface.material.map;
bottle.add(surface);

const stream = new THREE.Mesh(
  new THREE.CylinderGeometry(0.1 * R, 0.075 * R, 1, 20, 1, true),
  new THREE.MeshStandardMaterial({ color: 0xf78200, roughness: 0.3, emissive: 0xf78200, emissiveIntensity: 0.2 }),
);
bottle.add(stream);

// TODO: replace with the real neck once a photo of the open bottle exists
function genericNeck(material) {
  const profile = [[0.7, 5.38], [0.7, 5.74], [0.705, 5.76], [0.69, 5.775], [0.66, 5.76], [0.66, 5.4]]
    .map(([r, z]) => new THREE.Vector2(r * R, z * R));
  const neck = new THREE.Group();
  neck.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 96), material));
  const turns = 1.6;
  const curve = new THREE.Curve();
  curve.getPoint = (t, out = new THREE.Vector3()) => {
    const a = t * turns * Math.PI * 2;
    return out.set(Math.cos(a) * 0.71 * R, (5.44 + t * 0.24) * R, Math.sin(a) * 0.71 * R);
  };
  neck.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.022 * R, 8), material));
  return neck;
}

// Read the juice outline from the mesh so the surface always fits inside the bottle
function measureJuice(mesh) {
  const pos = mesh.geometry.attributes.position, v = new THREE.Vector3(), rings = new Map();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const y = Math.round((v.y / R) * 50) / 50;
    rings.set(y, Math.max(rings.get(y) ?? 0, Math.hypot(v.x, v.z)));
  }
  const table = [...rings].filter(([, r]) => r > 0.3 * R).sort((a, b) => a[0] - b[0]);
  juiceRadius = (h) => {
    const z = h / R;
    if (z <= table[0][0]) return table[0][1];
    for (let i = 1; i < table.length; i++) {
      const [z1, r1] = table[i];
      if (z <= z1) { const [z0, r0] = table[i - 1]; return r0 + (r1 - r0) * (z - z0) / (z1 - z0); }
    }
    return table.at(-1)[1];
  };
  // constant pour rate: fill follows volume, so the level speeds up in the narrow neck
  const N = 240, volume = [0];
  for (let i = 1; i <= N; i++) volume.push(volume[i - 1] + juiceRadius(((i - 0.5) / N) * FULL * R) ** 2);
  levelForFill = (f) => {
    const target = f * volume[N];
    let i = 1; while (i < N && volume[i] < target) i++;
    return ((i - 1 + (target - volume[i - 1]) / (volume[i] - volume[i - 1])) / N) * FULL * R;
  };
}

function apply() {
  if (!ready) return;
  const fill = THREE.MathUtils.clamp(state.p, 0, 1);
  const level = levelForFill(fill);
  const empty = level < 0.04 * R;
  uniforms.uLevel.value = level;
  clip.constant = level + bottle.position.y;
  parts.Juice.visible = !empty;
  surface.visible = !empty && fill < 0.999;
  surface.position.y = level;
  surface.scale.setScalar(juiceRadius(level) * 0.995);
  // the stream comes in during the first 4% and leaves during the last 4%
  const top = 14 * R; // well above the viewport
  const width = THREE.MathUtils.smoothstep(fill, 0, 0.04) * (1 - THREE.MathUtils.smoothstep(fill, 0.95, 0.995));
  stream.visible = streamBox.checked && width > 0.01;
  stream.scale.set(width, top - level, width);
  stream.position.y = (top + level) / 2;
  const assembled = partsBox.checked;
  parts.Cap.visible = parts.Label.visible = assembled;
  if (assembled) stream.visible = false;
  readout.textContent = `progress ${state.p.toFixed(3)} · tinggi ${(level * 1000).toFixed(1)} mm`;
  invalidate();
}

// Render only when something changed
let queued = 0;
function invalidate() {
  if (!queued && !document.hidden) queued = requestAnimationFrame(() => { queued = 0; renderer.render(scene, camera); });
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight, mobile = w < 768;
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // mobile: bottle in the top two thirds. desktop: right third.
  const fill = mobile ? 0.55 : 0.68;
  const distance = (7.6 * R) / fill / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const target = 3.45 * R;
  camera.position.set(0, target + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
  camera.lookAt(0, target, 0);
  camera.setViewOffset(w, h, mobile ? 0 : -w * 0.17, mobile ? h * 0.12 : 0, w, h);
  camera.updateProjectionMatrix();
  invalidate();
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.load('./bottle-250.glb', async ({ scene: model }) => {
  model.traverse((o) => { if (o.isMesh) parts[o.name] = o; });
  bottle.add(model);
  model.updateMatrixWorld(true);

  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const label = parts.Label.material;
  label.map.anisotropy = anisotropy; label.depthWrite = false;
  label.emissive.set(0xfff0ea); label.emissiveMap = label.map; label.emissiveIntensity = 0.1; label.color.set(0xfff4f0);
  const shell = parts.Shell.material;
  shell.thickness = 0.0012; shell.envMap = reflections; shell.envMapIntensity = 1;
  shell.normalScale.set(0, 0); // dew belongs to chapter 7
  const juice = parts.Juice.material;
  juice.map.anisotropy = anisotropy;
  juice.emissive.set(0xffffff); juice.emissiveMap = juice.map; juice.emissiveIntensity = 0.22;
  juice.clippingPlanes = [clip];
  // ?plain shows the untouched juice texture, to compare colour at full
  if (!new URLSearchParams(location.search).has('plain')) followLevel(juice);

  const neck = genericNeck(shell);
  bottle.add(neck);
  measureJuice(parts.Juice);

  resize();
  await renderer.compileAsync(scene, camera);
  ready = true;
  apply();

  if (!calm) {
    gsap.to(state, {
      p: 1, ease: 'none', onUpdate: apply,
      scrollTrigger: { trigger: '#pour', start: 'top top', end: 'bottom bottom', scrub: 1 },
    });
  }
  window.__spike = { state, apply, renderer, ready: true };
}, undefined, (error) => {
  document.querySelector('#fallback').hidden = false;
  console.error(error);
});

addEventListener('resize', resize);
document.addEventListener('visibilitychange', invalidate);
streamBox.addEventListener('change', apply);
partsBox.addEventListener('change', apply);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.querySelector('#fallback').hidden = false; });
canvas.addEventListener('webglcontextrestored', () => location.reload());
