// The kitchen: meshes and baked light made by scripts/blender/bake.py. Everything is drawn unlit,
// and one shader does its looks: dimming to nothing, the cold view, black and white, soft distance.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Pose } from './timeline';

const parts = ['counter', 'outer', 'towel', 'near', 'wall', 'far'] as const;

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

export async function createKitchen(renderer: THREE.WebGLRenderer, small: boolean, onStep: () => void) {
  const size = small ? 'm' : 'd';
  const loader = new THREE.TextureLoader();
  const texture = async (url: string) => {
    const map = await loader.loadAsync(url);
    onStep();
    return map;
  };
  const gltfTask = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/kitchen.v1.glb').then((g) => (onStep(), g));
  const [maps, lie, stand, gltf] = await Promise.all([
    Promise.all(parts.map((name) => texture(`/kitchen/${name}-${size}.v1.webp`))),
    texture('/kitchen/shadow-lie.v1.webp'),
    texture('/kitchen/shadow-stand.v1.webp'),
    gltfTask,
  ]);

  const uniforms = {
    uRoom: { value: 1 }, uLight: { value: 1 }, uCold: { value: 0 }, uMono: { value: 0 }, uSoft: { value: 0 }, uTime: { value: 0 },
  };
  const group = new THREE.Group();
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const i = parts.indexOf(o.name as (typeof parts)[number]);
    if (i < 0) return;
    const map = maps[i]!;
    map.colorSpace = THREE.SRGBColorSpace;
    map.flipY = false;
    map.anisotropy = anisotropy;
    o.material = new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uMap: { value: map } },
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
        uniform sampler2D uMap;
        ${common}
        float leaf(vec2 p) { return sin(p.x) * sin(p.y); }
        void main() {
          // what is far from the bottle goes out of focus
          float away = smoothstep(0.1, 0.5, length(vWorld - vec3(0.0, 0.05, 0.0)));
          vec3 c = texture2D(uMap, vUv, uSoft * (0.25 + away)).rgb;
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
    group.add(o.clone());
  });

  // the bottle's shadow, one picture per resting pose
  const shadowOf = (map: THREE.Texture) => {
    map.anisotropy = anisotropy;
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
    mesh.position.y = 0.0046;
    mesh.renderOrder = 1;
    group.add(mesh);
    return { mesh, opacity };
  };
  const lying = shadowOf(lie);
  const standing = shadowOf(stand);

  return {
    object: group,
    uniforms,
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
