// The kitchen: meshes and baked light made by scripts/blender/bake.py. Everything is drawn unlit,
// and one shader does its looks: dimming to nothing, the cold view, black and white, soft distance.
// The fruit around the bottle, and the shadows it throws, belong to a flavour and can be changed.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { picture, type Flavour } from '../content/flavours';
import { loadMap, upload } from './Bottle';
import { smooth, type Pose } from './timeline';

const fixed = ['outer', 'wall', 'far'] as const;
const changing = ['counter', 'towel'] as const;
const REACH = 0.64; // metres: past the last fruit

const common = `
  uniform float uRoom, uLight, uCold, uMono, uSoft, uTime;
  vec3 look(vec3 c) {
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    // cold view: violet night, blue, teal, then pale ice in the light
    float v = smoothstep(0.02, 0.92, pow(l, 0.45));
    vec3 ice = mix(vec3(0.012, 0.004, 0.06), vec3(0.03, 0.035, 0.36), smoothstep(0.0, 0.38, v));
    ice = mix(ice, vec3(0.0, 0.2, 0.46), smoothstep(0.34, 0.62, v));
    ice = mix(ice, vec3(0.1, 0.62, 0.74), smoothstep(0.6, 0.84, v));
    ice = mix(ice, vec3(0.75, 0.97, 1.0), smoothstep(0.84, 1.0, v));
    c = mix(c, ice, uCold);
    c = mix(c, vec3(l), uMono);
    return c * uLight;
  }`;

/** Height of the soft shadow pictures. The towel is wavy and reaches 0.0059; a shadow lower than that is hidden by every crest, which leaves patches of light inside it. */
export const SHADOW_Y = 0.0066;

/** What one flavour puts on the table. */
interface Table { id: string; counter: THREE.Texture; towel: THREE.Texture; near: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> }

export async function createKitchen(renderer: THREE.WebGLRenderer, small: boolean, flavour: Flavour, onStep: () => void) {
  const size = small ? 'm' : 'd';
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const texture = (url: string) => loadMap(url, anisotropy).then((map) => (onStep(), map));
  const model = (url: string) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url).then((g) => (onStep(), g.scene));

  const uniforms = {
    uRoom: { value: 1 }, uLight: { value: 1 }, uCold: { value: 0 }, uMono: { value: 0 }, uSoft: { value: 0 }, uTime: { value: 0 },
    /** radius of the change, in metres around the bottle */
    uReveal: { value: 0 },
  };
  const paint = (map: THREE.Texture | null, part = 0) =>
    new THREE.ShaderMaterial({
      // uPart: 0 whole, 1 only outside the change, 2 only inside it. uSwap: 1 while a second picture waits in uNext
      uniforms: { ...uniforms, uMap: { value: map }, uNext: { value: map }, uSwap: { value: 0 }, uPart: { value: part } },
      side: THREE.DoubleSide,
      blending: THREE.NoBlending, // writes colour and coverage, so the page shows through as it fades
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main() {
          vUv = uv;
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vWorld;
        uniform sampler2D uMap, uNext;
        uniform float uSwap, uPart, uReveal;
        ${common}
        float leaf(vec2 p) { return sin(p.x) * sin(p.y); }
        void main() {
          // a change of flavour spreads over the table from the bottle, with a bright front
          float turn = atan(vWorld.z, vWorld.x);
          float ahead = length(vWorld.xz) + sin(turn * 5.0 + uReveal * 9.0) * 0.008 + sin(turn * 11.0) * 0.004 - uReveal;
          if (uPart > 1.5 ? ahead > 0.0 : uPart > 0.5 && ahead < 0.0) discard;
          // what is far from the bottle goes out of focus
          float away = smoothstep(0.1, 0.5, length(vWorld - vec3(0.0, 0.05, 0.0)));
          float blur = uSoft * (0.25 + away);
          vec3 c = texture2D(uMap, vUv, blur).rgb;
          if (uSwap > 0.5) c = mix(texture2D(uNext, vUv, blur).rgb, c, smoothstep(-0.004, 0.004, ahead));
          if (uReveal > 0.0) c += c * exp(-ahead * ahead * 2200.0) * 1.3;
          // leaves outside the window, moving a little
          vec2 p = vWorld.xz * 9.0 + vWorld.y * 6.0;
          float sway = uTime * 0.35;
          float shade = leaf(p + vec2(sin(sway) * 0.5, sway * 0.3)) * leaf(p * 1.7 + vec2(1.3, cos(sway * 0.8) * 0.6));
          c *= 1.0 - 0.3 * smoothstep(0.02, 0.4, shade);
          gl_FragColor = vec4(look(c), 1.0);
          #include <colorspace_fragment>
          gl_FragColor *= uRoom;
        }`,
    });

  /** The last two tables stay ready, so going back is instant. */
  const tables = new Map<string, Promise<Table>>();
  const order = (f: Flavour) => {
    let table = tables.get(f.id);
    if (!table) {
      const map = (name: string) => texture(picture(f, `${name}-${size}`));
      table = Promise.all([map('counter'), map('towel'), map('near'), model(`/rasa/${f.id}/near.v2.glb`)]).then(([counter, towel, skin, scene]) => {
        const near = scene.getObjectByName('near') as Table['near'];
        near.material = paint(skin);
        return { id: f.id, counter, towel, near };
      });
      table.catch(() => tables.delete(f.id));
      tables.set(f.id, table);
    }
    return table;
  };

  const [room, start, lie, stand, ...maps] = await Promise.all([
    model('/models/kitchen.v2.glb'),
    order(flavour),
    texture('/kitchen/shadow-lie.v1.webp'),
    texture('/kitchen/shadow-stand.v1.webp'),
    ...fixed.map((name) => texture(`/kitchen/${name}-${size}.v1.webp`)),
  ]);
  const group = new THREE.Group();
  room.updateMatrixWorld(true);
  const surface = {} as Record<(typeof changing)[number], THREE.ShaderMaterial>;
  for (const o of [...room.children]) {
    if (!(o instanceof THREE.Mesh)) continue;
    const name = o.name as keyof typeof surface;
    if (changing.includes(name)) o.material = surface[name] = paint(start[name]);
    else o.material = paint(maps[fixed.indexOf(o.name as (typeof fixed)[number])]!);
    group.add(o);
  }
  let now: Table = start, next: Table | null = null, asked = flavour.id;
  group.add(now.near);

  // the bottle's shadow, one picture per resting pose
  const shadowOf = (map: THREE.Texture) => {
    map.flipY = true;
    const opacity = { value: 1 };
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.64).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        uniforms: { uMap: { value: map }, uOpacity: opacity },
        transparent: true,
        depthWrite: false,
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `
          varying vec2 vUv;
          uniform sampler2D uMap;
          uniform float uOpacity;
          void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - texture2D(uMap, vUv).r) * uOpacity); }`,
      }),
    );
    mesh.position.y = SHADOW_Y;
    mesh.renderOrder = 1;
    group.add(mesh);
    return { mesh, opacity };
  };
  const lying = shadowOf(lie);
  const standing = shadowOf(stand);
  /** More lying bottles with a shadow of their own, such as the two beside the chosen one on the first screen. */
  const extras: (ReturnType<typeof shadowOf> & { level: { value: number } })[] = [];

  return {
    object: group,
    uniforms,
    /** shadow of a standing bottle */
    stand,
    /** The caller places the mesh and sets `level` from 0 to 1. */
    addLying() {
      const shadow = Object.assign(shadowOf(lie), { level: { value: 1 } });
      extras.push(shadow);
      return shadow;
    },
    /** Loads a flavour's table and sends it to the GPU, a strip per frame. */
    async prepare(f: Flavour) {
      asked = f.id;
      const table = await order(f);
      for (const map of [table.counter, table.towel, table.near.material.uniforms.uMap!.value as THREE.Texture]) {
        await upload(renderer, map);
      }
      return table;
    },
    begin(table: Table) {
      if (table === now) return;
      next = table;
      for (const name of changing) {
        surface[name].uniforms.uNext!.value = table[name];
        surface[name].uniforms.uSwap!.value = 1;
      }
      now.near.material.uniforms.uPart!.value = 1;
      table.near.material.uniforms.uPart!.value = 2;
      group.add(table.near);
    },
    /** 0 to 1 after `begin`. */
    change(k: number) {
      if (!next) return;
      uniforms.uReveal.value = k >= 1 ? 0 : 0.02 + smooth(k) * REACH;
      if (k < 1) return;
      group.remove(now.near);
      for (const name of changing) {
        surface[name].uniforms.uMap!.value = next[name];
        surface[name].uniforms.uSwap!.value = 0;
      }
      next.near.material.uniforms.uPart!.value = 0;
      const before = now.id;
      now = next;
      next = null;
      for (const [id, table] of tables) {
        if (id === now.id || id === before || id === asked) continue;
        tables.delete(id);
        void table.then((t) => {
          for (const map of [t.counter, t.towel, t.near.material.uniforms.uMap!.value as THREE.Texture]) map.dispose();
          t.near.geometry.dispose();
          t.near.material.dispose();
        });
      }
    },
    set(pose: Pose) {
      group.visible = pose.room > 0.002;
      uniforms.uRoom.value = pose.room;
      uniforms.uLight.value = pose.light;
      uniforms.uCold.value = pose.cold;
      uniforms.uMono.value = pose.mono;
      uniforms.uSoft.value = pose.soft;
      const flat = Math.min(1, Math.max(0, pose.pitch / (-Math.PI / 2)));
      const strength = pose.room * pose.bottle * 0.85;
      lying.opacity.value = strength * Math.max(0, flat * 2 - 1) * Math.max(0, 1 - (pose.lift - 0.029) / 0.05);
      standing.opacity.value = strength * Math.max(0, 1 - flat * 2) * Math.max(0, 1 - (pose.lift - 0.08) / 0.05);
      lying.mesh.visible = lying.opacity.value > 0.01;
      standing.mesh.visible = standing.opacity.value > 0.01;
      for (const e of extras) {
        e.opacity.value = lying.opacity.value * e.level.value;
        e.mesh.visible = e.opacity.value > 0.01;
      }
    },
    dispose() {
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      for (const map of [...maps, lie, stand]) map.dispose();
    },
  };
}
