// The other flavours that join the bottle on the kitchen table: five flat pictures that face the
// camera, the same cut-outs as in the packages. They stand there only while the camera is level.
import * as THREE from 'three';
import type { Flavour } from '../content/flavours';
import { cut, onTable } from '../content/packages';
import { loadMap } from './Bottle';
import { SHADOW_Y } from './Kitchen';
import { clamp01, smooth, type Pose } from './timeline';

/** Places around the bottle in metres (x to the right, z to the viewer), in the order they arrive. */
const places = {
  wide: [[0.066, -0.035], [-0.066, -0.035], [0.13, -0.065], [-0.13, -0.07], [0.194, -0.09]],
  narrow: [[0.049, -0.03], [-0.049, -0.03], [0.096, -0.055], [-0.096, -0.055], [0.143, -0.08]],
} as const;

export async function createLineup(anisotropy: number, shadow: THREE.Texture) {
  const pictures = new Map(await Promise.all(onTable.map(async (id) => [id, await loadMap(`/paket/${id}.v1.webp`, anisotropy)] as const)));
  const group = new THREE.Group();
  const plane = new THREE.PlaneGeometry(cut.width, cut.height);
  const floor = new THREE.PlaneGeometry(0.64, 0.64).rotateX(-Math.PI / 2);
  const light = { value: 1 }, cool = { value: 0 };

  const guests = places.wide.map(() => {
    const map = { value: null as THREE.Texture | null }, seen = { value: 0 }, dark = { value: 0 };
    const picture = new THREE.Mesh(plane, new THREE.ShaderMaterial({
      uniforms: { uMap: map, uSeen: seen, uLight: light, uCool: cool },
      transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = vec2(uv.x, 1.0 - uv.y);
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * view;
          // a bottle is round: compare depth at its front, or the table would cut off its base
          vec4 front = projectionMatrix * (view + vec4(0.0, 0.0, 0.04, 0.0));
          gl_Position.z = front.z / front.w * gl_Position.w;
        }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D uMap;
        uniform float uSeen, uLight, uCool;
        void main() {
          vec4 c = texture2D(uMap, vUv);
          c.rgb *= mix(vec3(1.0, 0.95, 0.88), vec3(0.72, 0.86, 1.0), uCool) * uLight;
          gl_FragColor = vec4(c.rgb, c.a * uSeen);
          #include <colorspace_fragment>
        }`,
    }));
    const ground = new THREE.Mesh(floor, new THREE.ShaderMaterial({
      uniforms: { uMap: { value: shadow }, uOpacity: dark },
      transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D uMap;
        uniform float uOpacity;
        void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - texture2D(uMap, vUv).r) * uOpacity); }`,
    }));
    ground.renderOrder = 1;
    group.add(ground, picture);
    return { picture, ground, map, seen, dark };
  });

  return {
    object: group,
    /** Everyone except the flavour of the bottle itself. */
    wear(f: Flavour) {
      const others = onTable.filter((id) => id !== f.id);
      guests.forEach((g, i) => (g.map.value = pictures.get(others[i]!)!));
    },
    set(pose: Pose, camera: THREE.Camera, tight: boolean) {
      group.visible = pose.others > 0.001;
      if (!group.visible) return;
      light.value = 0.87 * pose.light;
      cool.value = pose.cool;
      const last = guests.length - 1;
      guests.forEach((g, i) => {
        // one after another, down onto the table; leaving is the same move backwards
        const k = smooth(clamp01((pose.others - (i / last) * 0.5) / 0.5));
        const [x, z] = places[tight ? 'narrow' : 'wide'][i]!;
        g.picture.position.set(x, cut.centre + 0.004 + (1 - k) * 0.07, z);
        g.picture.quaternion.copy(camera.quaternion);
        g.picture.renderOrder = 2 + (z + 0.2); // the nearest is drawn last
        g.ground.position.set(x, SHADOW_Y, z);
        g.seen.value = clamp01(k * 1.6);
        g.dark.value = k * k * 0.6;
        g.picture.visible = g.ground.visible = k > 0.001;
      });
    },
    dispose() {
      for (const map of pictures.values()) map.dispose();
      plane.dispose();
      floor.dispose();
      for (const g of guests) for (const mesh of [g.picture, g.ground]) mesh.material.dispose();
    },
  };
}
