// Loads the GLB and drives its parts from a pose. The bottle can lie, turn and roll, so the
// clipping plane and the foam shader work in the bottle's own height.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Flavour } from '../content/flavours';
import { FULL, MID, R, clamp01, smooth, type Pose } from './timeline';

/** Cap centre and label centre when assembled, in R. */
const capHome = { x: 0, y: 5.65, z: 0 };
const labelHome = { x: 0, y: 2.39, z: 1 };

export const MODEL_URL = '/models/bottle-250.v1.glb';

const FOAM = 512;
/** Foam seen from above, drawn in code. */
function paintFoam(g: CanvasRenderingContext2D, [base, bubble, rim]: string[]) {
  const size = FOAM;
  g.globalAlpha = 1;
  g.fillStyle = base!;
  g.fillRect(0, 0, size, size);
  let seed = 11;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.pow(rand(), 0.35) * size * 0.49; // bubbles gather near the wall
    const r = 2 + rand() * rand() * 15;
    g.beginPath();
    g.arc(size / 2 + Math.cos(a) * d, size / 2 + Math.sin(a) * d, r, 0, Math.PI * 2);
    g.globalAlpha = 0.2 + rand() * 0.3;
    g.fillStyle = bubble!;
    g.fill();
    g.lineWidth = 1.5;
    g.globalAlpha = 0.65;
    g.strokeStyle = rim!;
    g.stroke();
  }
}

/** The juice texture holds Orange Boost. Other flavours swap its five colours, light for light. */
const STOPS = ['deep', 'mid', 'lite', 'pulp', 'bubble'] as const;
const stopsOf = (f: Flavour) => STOPS.map((k) => new THREE.Color(f.juice[k]));

const bitmaps = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
/** Decodes away from the main thread, so a flavour can load while the page moves. */
export async function loadMap(url: string, anisotropy: number) {
  const map = new THREE.Texture(await bitmaps.loadAsync(url));
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = anisotropy;
  map.needsUpdate = true;
  map.addEventListener('dispose', () => (map.userData.gone = true));
  return map;
}

const STRIP = 512;
const sent = new WeakMap<THREE.Texture, Promise<void>>();
/** Sends a picture to the GPU in strips, one per frame: a large one in a single piece stops the page for 0.1 s. */
export function upload(renderer: THREE.WebGLRenderer, map: THREE.Texture) {
  let done = sent.get(map);
  if (!done) sent.set(map, (done = send(renderer, map)));
  return done;
}
async function send(renderer: THREE.WebGLRenderer, map: THREE.Texture) {
  if (renderer.properties.has(map)) return; // already drawn, like the flavour the page opened with
  const image = map.image as ImageBitmap;
  await new Promise(requestAnimationFrame);
  if (map.userData.gone) return; // another flavour was chosen and this one thrown away
  map.source.dataReady = false; // only reserve the space
  renderer.initTexture(map);
  map.generateMipmaps = false;
  for (let y = 0; y < image.height; y += STRIP) {
    const height = Math.min(STRIP, image.height - y);
    const strip = new THREE.Texture(await createImageBitmap(image, 0, y, image.width, height, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    await new Promise(requestAnimationFrame);
    if (map.userData.gone) return;
    if (y + height === image.height) map.generateMipmaps = true; // once, with the last strip
    renderer.copyTextureToTexture(strip, map, null, new THREE.Vector2(0, y));
    strip.image.close();
  }
  map.source.dataReady = true;
}

/** TODO: replace with the real neck once a photo of the open bottle exists. */
function genericNeck(material: THREE.Material) {
  const profile = [[0.7, 5.38], [0.7, 5.74], [0.705, 5.76], [0.69, 5.775], [0.66, 5.76], [0.66, 5.4]]
    .map(([r, z]) => new THREE.Vector2(r! * R, z! * R));
  const neck = new THREE.Group();
  neck.add(new THREE.Mesh(new THREE.LatheGeometry(profile, 64), material));
  const thread = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    const a = t * 1.6 * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * 0.71 * R, (5.44 + t * 0.24) * R, Math.sin(a) * 0.71 * R);
  }));
  neck.add(new THREE.Mesh(new THREE.TubeGeometry(thread, 64, 0.022 * R, 5), material));
  return neck;
}

/** Outline radius by height, read from a mesh (juice or shell), and juice level by poured volume. */
function measureJuice(mesh: THREE.Mesh) {
  const position = mesh.geometry.getAttribute('position');
  const v = new THREE.Vector3();
  const rings = new Map<number, number>();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
    const z = Math.round((v.y / R) * 50) / 50;
    rings.set(z, Math.max(rings.get(z) ?? 0, Math.hypot(v.x, v.z)));
  }
  const table = [...rings].filter(([, r]) => r > 0.3 * R).sort((a, b) => a[0] - b[0]);
  const radius = (h: number) => {
    const z = h / R;
    if (z <= table[0]![0]) return table[0]![1];
    for (let i = 1; i < table.length; i++) {
      const [z1, r1] = table[i]!;
      if (z <= z1) {
        const [z0, r0] = table[i - 1]!;
        return r0 + ((r1 - r0) * (z - z0)) / (z1 - z0);
      }
    }
    return table.at(-1)![1];
  };
  // constant pour rate: fill follows volume, so the level speeds up in the narrow neck
  const N = 240;
  const volume = [0];
  for (let i = 1; i <= N; i++) volume.push(volume[i - 1]! + radius(((i - 0.5) / N) * FULL * R) ** 2);
  const level = (fill: number) => {
    const target = fill * volume[N]!;
    let i = 1;
    while (i < N && volume[i]! < target) i++;
    return ((i - 1 + (target - volume[i - 1]!) / (volume[i]! - volume[i - 1]!)) / N) * FULL * R;
  };
  return { radius, level };
}

/** Water drops on the plastic. They stay off the label so it can always be read. */
function droplets(radius: (h: number) => number) {
  const COUNT = 420;
  const dome = new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  // a drop is a small lens: dark towards the light, bright on the far side, one sharp highlight
  const light = { value: 1 }, tint = { value: new THREE.Color(1, 0.8, 0.55) };
  const material = new THREE.ShaderMaterial({
    uniforms: { uLight: light, uTint: tint },
    transparent: true, depthWrite: false, premultipliedAlpha: true,
    vertexShader: `
      varying vec3 vNormal;
      void main() {
        mat3 m = mat3(instanceMatrix);
        vec3 n = m * (normal / max(vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])), vec3(1e-12)));
        vNormal = normalMatrix * n;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 vNormal;
      uniform float uLight;
      uniform vec3 uTint;
      void main() {
        vec3 n = normalize(vNormal);
        float edge = smoothstep(0.15, 0.95, length(n.xy));
        float side = dot(n.xy, vec2(0.55, 0.83));
        float shade = edge * smoothstep(-0.1, 0.9, side) * 0.5 + edge * 0.1;
        float glow = edge * smoothstep(0.05, 0.9, -side) * 0.6 * uLight;
        float spark = smoothstep(0.972, 0.99, dot(n, normalize(vec3(0.36, 0.5, 0.78)))) * min(1.0, uLight * 1.5);
        gl_FragColor = vec4(uTint * glow + vec3(spark), clamp(shade + glow * 0.55 + spark, 0.0, 1.0));
      }`,
  });
  const mesh = new THREE.InstancedMesh(dome, material, COUNT);
  let seed = 31;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const drops = Array.from({ length: COUNT }, () => {
    const z = 0.3 + rand() * 4.5;
    let a = rand() * Math.PI * 2; // 0 is the front
    if (z > 0.55 && z < 4.3 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.92) a = (rand() < 0.5 ? 1 : -1) * (0.95 + rand() * 0.6);
    const r = radius(z * R) + 0.004 * R;
    return { x: Math.sin(a) * r, y: z * R, z: Math.cos(a) * r, a, size: (0.014 + rand() ** 4 * 0.066) * R, at: rand() * 0.6 };
  });
  const item = new THREE.Object3D();
  let shown = -1;
  return {
    mesh,
    tint: tint.value,
    set(amount: number, brightness: number) {
      mesh.visible = amount > 0.01;
      light.value = brightness;
      if (!mesh.visible || Math.abs(amount - shown) < 0.002) return;
      shown = amount;
      drops.forEach((d, i) => {
        const s = d.size * THREE.MathUtils.clamp((amount - d.at) / 0.4, 0, 1);
        item.position.set(d.x, d.y, d.z);
        item.rotation.set(0, d.a, 0);
        item.scale.set(s, s * 1.25, s * 0.55);
        item.updateMatrix();
        mesh.setMatrixAt(i, item.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A group pivoting around a part, so poses move it without touching quantised node transforms. */
function rig(part: THREE.Object3D, home: { x: number; y: number; z: number }, parent: THREE.Object3D) {
  const group = new THREE.Group();
  group.position.set(home.x * R, home.y * R, home.z * R);
  parent.add(group);
  group.updateMatrixWorld(true);
  group.attach(part);
  return (y: number, z: number, turn: number, visible: boolean) => {
    group.position.set(home.x * R, (home.y + y) * R, (home.z + z) * R);
    group.rotation.y = turn;
    group.visible = visible;
  };
}

export async function loadBottle(renderer: THREE.WebGLRenderer, reflections: THREE.Texture, original: Flavour) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_URL);
  const parts: Record<string, THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>> = {};
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh) parts[o.name] = o;
  });
  const { Cap: cap, Juice: juiceMesh, Label: labelMesh, Shell: shellMesh } = parts;
  if (!cap || !juiceMesh || !labelMesh || !shellMesh) throw new Error('model is missing a part');

  const object = new THREE.Group();
  object.add(gltf.scene);
  object.updateMatrixWorld(true);
  const anisotropy = renderer.capabilities.getMaxAnisotropy();

  const label = labelMesh.material;
  label.map!.anisotropy = anisotropy;
  label.transparent = true;
  label.depthWrite = false;
  label.emissive.set(0xfff0ea);
  label.emissiveMap = label.map;
  label.emissiveIntensity = 0.1;
  label.color.set(0xfff4f0);

  const shell = shellMesh.material;
  shell.thickness = 0.0012;
  shell.envMap = reflections;
  shell.envMapIntensity = 1;
  shell.normalScale.set(0, 0); // dew: the model's normal map, raised in chapter 7

  // three clears its refraction buffer to half-transparent white when the canvas is see-through;
  // where nothing is behind the plastic, let the page show instead
  shell.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <transmission_fragment>', `#include <transmission_fragment>
      float solid = smoothstep(0.55, 0.95, transmitted.a);
      totalDiffuse = mix(vec3(0.035, 0.026, 0.02), totalDiffuse, solid);
      material.transmissionAlpha = mix(0.3, 1.0, solid);`);
  };

  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1);
  const level0 = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1);
  const uniforms = {
    uLevel: { value: FULL * R }, uUnit: { value: R }, uToBottle: { value: new THREE.Matrix4() },
    // a change of flavour rises from the base: below uWipe the new juice, above it the old one
    uBase: { value: stopsOf(original) }, uOld: { value: stopsOf(original) }, uNew: { value: stopsOf(original) },
    uOldOwn: { value: 1 }, uNewOwn: { value: 1 }, uWipe: { value: -1 },
  };
  const juice = juiceMesh.material;
  juice.map!.anisotropy = anisotropy;
  juice.emissive.set(0xffffff);
  juice.emissiveMap = juice.map;
  juice.emissiveIntensity = 0.1;
  juice.clippingPlanes = [clip];
  // Keep the painted foam just below the current surface. At full it equals the original texture.
  juice.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHeight;\nuniform mat4 uToBottle;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHeight = (uToBottle * modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vHeight;
        uniform float uLevel;
        uniform float uUnit, uWipe, uOldOwn, uNewOwn;
        uniform vec3 uBase[5], uOld[5], uNew[5];
        float step01(float a, float b, float v) { return clamp((v - a) / (b - a), 0.0, 1.0); }
        // green tells the body colours apart, blue tells pulp and foam apart
        vec3 ramp(vec3 c, vec3 to[5], float own) {
          vec3 o = mix(to[0], to[1], step01(uBase[0].g, uBase[1].g, c.g));
          o = mix(o, to[2], step01(uBase[1].g, uBase[2].g, c.g));
          o = mix(o, to[3], step01(uBase[2].b, uBase[3].b, c.b));
          o = mix(o, to[4], step01(uBase[3].b, uBase[4].b, c.b));
          return mix(o, c, own);
        }
        vec3 flavour(vec3 c, float z, float u) {
          float front = uWipe + sin(u * 18.85 + uWipe * 2.0) * 0.12 + sin(u * 43.98 - uWipe * 3.0) * 0.05;
          float k = smoothstep(0.16, -0.16, z - front);
          vec3 o = mix(ramp(c, uOld, uOldOwn), ramp(c, uNew, uNewOwn), k);
          return o + o * k * (1.0 - k) * 1.6;
        }
        vec4 pourSample(sampler2D tex, vec2 uv) {
          float z = vHeight / uUnit;
          float level = uLevel / uUnit;
          // build.py maps v = z / 5.4 and the glTF exporter flips it
          vec4 body = texture2D(tex, vec2(uv.x, 1.0 - min(z, 4.6) / 5.4));
          // thin foam while pouring, back to the original painted foam when full
          float squeeze = mix(1.9, 1.0, smoothstep(4.5, ${FULL.toFixed(2)}, level));
          float depth = max(level - z, 0.0) * squeeze;
          vec4 foam = texture2D(tex, vec2(uv.x, 1.0 - (${FULL.toFixed(2)} - depth) / 5.4));
          vec4 c = mix(body, foam, smoothstep(0.66, 0.54, depth));
          return vec4(flavour(c.rgb, z, uv.x), c.a);
        }`)
      .replace('#include <map_fragment>', 'diffuseColor *= pourSample(map, vMapUv);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= pourSample(emissiveMap, vEmissiveMapUv).rgb;');
  };
  juice.customProgramCacheKey = () => 'pour-juice';

  const measured = measureJuice(juiceMesh);
  const setCap = rig(cap, capHome, object);
  const setLabel = rig(labelMesh, labelHome, object);

  const foam = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: FOAM, height: FOAM }));
  foam.colorSpace = THREE.SRGBColorSpace;
  const foamBrush = (foam.image as HTMLCanvasElement).getContext('2d')!;
  paintFoam(foamBrush, original.foam);
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: foam, emissiveMap: foam, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.08 }),
  );
  const stream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1 * R, 0.075 * R, 1, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: original.juice.mid, roughness: 0.3, emissive: original.juice.mid, emissiveIntensity: 0.2 }),
  );
  const neck = genericNeck(shell);
  // drops sit on the outside of the plastic, not on the juice
  const dew = droplets(measureJuice(shellMesh).radius);
  object.add(surface, stream, neck, dew.mesh);
  // turn around the middle of the bottle, not its base
  object.position.y = -MID;
  const pivot = new THREE.Group();
  pivot.rotation.order = 'XZY';
  pivot.add(object);

  // ---- flavours: the model carries the original label, the others load when chosen
  const labels = new Map<string, THREE.Texture>([[original.id, label.map!]]);
  const sheen = juice.sheenColor.clone();
  let now = original, next: Flavour | null = null, spin = 0;
  const wear = (f: Flavour) => {
    label.map = label.emissiveMap = labels.get(f.id)!;
    paintFoam(foamBrush, f.foam);
    foam.needsUpdate = true;
    for (const part of [stream.material.color, stream.material.emissive]) part.set(f.juice.mid);
    if (f === original) juice.sheenColor.copy(sheen);
    else juice.sheenColor.set(f.juice.lite);
    dew.tint.set(f.foam[2]!).convertLinearToSRGB(); // the drops are drawn without colour management
  };

  return {
    async prepare(f: Flavour) {
      if (labels.has(f.id)) return;
      const map = await loadMap(`/rasa/${f.id}/label.v1.webp`, anisotropy);
      renderer.initTexture(map);
      labels.set(f.id, map);
    },
    /** From the current flavour to `f`; then call `change` with 0 to 1. */
    begin(f: Flavour) {
      next = f;
      uniforms.uOld.value = stopsOf(now);
      uniforms.uOldOwn.value = now === original ? 1 : 0;
      uniforms.uNew.value = stopsOf(f);
      uniforms.uNewOwn.value = f === original ? 1 : 0;
    },
    change(k: number) {
      if (!next) return;
      uniforms.uWipe.value = -0.4 + smooth(clamp01(k / 0.92)) * 6.4;
      spin = smooth(k) * Math.PI * 2;
      // the label changes while it faces away
      if (k >= 0.5 && now !== next) wear((now = next));
      if (k >= 1) {
        next = null;
        spin = 0;
      }
    },
    object: pivot,
    /** `turn` is what the visitor added by dragging or shaking. */
    apply(pose: Pose, turn: number, shakeRoll: number, shakeLift: number) {
      pivot.visible = pose.bottle > 0.5;
      if (!pivot.visible) return;
      pivot.position.y = pose.lift + shakeLift;
      pivot.rotation.set(pose.pitch, pose.spin + turn + spin, pose.roll + shakeRoll);
      pivot.updateMatrixWorld(true);

      const full = pose.fill >= 0.999;
      const level = full ? FULL * R : measured.level(pose.fill);
      const empty = level < 0.04 * R;
      uniforms.uLevel.value = level;
      uniforms.uToBottle.value.copy(object.matrixWorld).invert();
      level0.constant = full ? 1 : level;
      clip.copy(level0).applyMatrix4(object.matrixWorld);
      juiceMesh.visible = !empty;
      surface.visible = !empty && !full;
      surface.position.y = level;
      surface.scale.setScalar(measured.radius(level) * 0.995);

      const top = 14 * R; // well above the viewport
      stream.visible = pose.stream > 0.01;
      stream.scale.set(pose.stream, top - level, pose.stream);
      stream.position.y = (top + level) / 2;

      juice.emissiveIntensity = 0.05 + pose.env * 0.16;
      label.emissiveIntensity = 0.08 + pose.env * 0.2;
      shell.envMapIntensity = 0.3 + pose.env * 0.5;
      shell.normalScale.set(pose.dew * 0.5, pose.dew * 0.5);
      dew.set(pose.dew, pose.key);
      setCap(pose.capY, 0, pose.capTurn, pose.capY < 14.5);
      setLabel(0, (1 - pose.label) * 2.4, 0, pose.label > 0.01);
      label.opacity = pose.label;
      // the neck hides under the cap, so only draw it once the cap has moved
      neck.visible = pose.capY > 0.02;
    },
    dispose() {
      for (const map of labels.values()) map.dispose();
      pivot.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        for (const material of [o.material].flat() as THREE.MeshPhysicalMaterial[]) {
          material.map?.dispose();
          material.normalMap?.dispose();
          material.dispose();
        }
      });
    },
  };
}
