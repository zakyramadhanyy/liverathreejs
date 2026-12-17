// Studio lighting taken from livera-3d-source/view.js.
import * as THREE from 'three';

function studio(amb: number, k: number) {
  const scene = new THREE.Scene();
  const add = (w: number, h: number, pos: [number, number, number], i: number) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xffffff).multiplyScalar(i * k),
      side: THREE.DoubleSide,
    });
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    panel.position.set(...pos);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  };
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(amb, amb, amb), side: THREE.BackSide }),
  ));
  add(6, 4.6, [9, 3.7, -1.1], 13); // window on the right
  add(4, 4.6, [-7.2, 4.9, 3.2], 5);
  add(1.6, 5, [8.2, 2.4, 5.2], 1.1);
  add(4, 16, [-4.6, 0, -8.8], 0.6);
  add(4, 16, [4.6, 0, -8.8], 0.75);
  add(14, 14, [0, 14, 0], amb * 2);
  add(30, 30, [0, -9, 0], amb * 1.2);
  return scene;
}

export function createLighting(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rooms = [studio(0.62, 1), studio(0.05, 1.15)] as const;
  const environment = pmrem.fromScene(rooms[0], 0.012);
  const reflections = pmrem.fromScene(rooms[1], 0.004);
  for (const room of rooms) {
    room.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
  }
  pmrem.dispose();
  scene.environment = environment.texture;

  // same direction as the sun that lit the kitchen
  const key = new THREE.DirectionalLight(0xffe4c8, 1);
  key.position.set(0.66, 0.66, 0.5);
  scene.add(key);
  const warm = new THREE.Color(0xffe4c8);
  const ice = new THREE.Color(0xbfe0ff);
  // a glowing edge for the dark chapters
  const rimRight = new THREE.DirectionalLight(0xff9a4a, 0);
  rimRight.position.set(0.8, 0.25, -0.75);
  const rimLeft = new THREE.DirectionalLight(0xff6a1e, 0);
  rimLeft.position.set(-0.9, -0.2, -0.5);
  scene.add(rimRight, rimLeft);

  const from = [new THREE.Color(), new THREE.Color()], to = [new THREE.Color(), new THREE.Color()];
  return {
    reflections: reflections.texture,
    /** The edge glow takes the colour of the juice. */
    begin(rim: string[]) {
      [rimRight, rimLeft].forEach((light, i) => {
        from[i]!.copy(light.color);
        to[i]!.set(rim[i]!);
      });
    },
    change(k: number) {
      [rimRight, rimLeft].forEach((light, i) => light.color.lerpColors(from[i]!, to[i]!, k));
    },
    set(pose: { key: number; env: number; rim: number; cool: number }) {
      key.intensity = pose.key;
      key.color.lerpColors(warm, ice, pose.cool);
      scene.environmentIntensity = pose.env;
      rimRight.intensity = pose.rim * 3.2;
      rimLeft.intensity = pose.rim * 1.6;
    },
    dispose() {
      environment.dispose();
      reflections.dispose();
    },
  };
}
