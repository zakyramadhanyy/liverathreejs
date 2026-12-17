// The first screen shows three bottles: the flavour the visitor chose in the middle (the real one, which
// the whole film follows) and the other two flavours beside it. These two only wait there: as the page
// starts to move they slide out sideways, and the chosen bottle goes on alone.
import * as THREE from 'three';
import { flavours, first, type Flavour } from '../content/flavours';
import { loadBottle } from './Bottle';
import type { Pose } from './timeline';

/** In-plane turn of each, in radians: the two lean away from the middle one. */
const LEAN = [0.34, -0.3] as const;
const SIDE = [-1, 1] as const;
/** How far each is lifted off the middle line, as a share of the picture's height: the red one clears the carrot and lemon. */
const LIFT = [0.24, 0.02] as const;

interface Shadows { addLying(): { mesh: THREE.Mesh; level: { value: number } } }

export async function createTrio(renderer: THREE.WebGLRenderer, reflections: THREE.Texture, kitchen: Shadows, flavour: Flavour, onStep: () => void) {
  const guests = await Promise.all(SIDE.map(async () => {
    const bottle = await loadBottle(renderer, reflections, first);
    // every flavour may be asked for later, so their labels are ready before the first scroll
    // (one that cannot be loaded is simply left out: its bottle then keeps the flavour it has)
    const ready = new Set<Flavour>([first]);
    await Promise.all(flavours.filter((f) => f !== first).map((f) => bottle.prepare(f).then(() => ready.add(f), () => {})));
    onStep();
    return { bottle, ready, shadow: kitchen.addLying(), now: first };
  }));
  const object = new THREE.Group();
  for (const g of guests) object.add(g.bottle.object);

  /** The guests are the flavours the visitor did not choose. */
  function wear(chosen: Flavour) {
    const others = flavours.filter((f) => f !== chosen);
    guests.forEach((g, i) => {
      const to = others[i];
      if (!to || g.now === to || !g.ready.has(to)) return;
      g.bottle.begin(to);
      g.bottle.change(0.5);
      g.bottle.change(1);
      g.now = to;
    });
  }
  wear(flavour);

  return {
    object,
    wear,
    /** `half` is half the width of the picture at the bottle, in metres. */
    set(pose: Pose, half: number, aspect: number, tight: boolean) {
      const on = pose.trio > 0.001 && pose.bottle > 0.5;
      // on a narrow screen the two beside it are a little smaller, so that they fit
      const apart = tight ? half * 0.58 : Math.min(0.1, half * 0.6);
      const gone = 1 - pose.trio;
      const eased = gone * gone * (3 - 2 * gone); // slides out softly: slow, quick, slow
      const tall = (half * 2) / aspect;
      guests.forEach((g, i) => {
        g.bottle.object.visible = on;
        g.shadow.level.value = on ? pose.trio : 0;
        if (!on) return;
        g.bottle.apply(pose, 0, LEAN[i]!, 0);
        g.bottle.object.scale.setScalar(tight ? 0.82 : 1);
        const x = SIDE[i]! * apart * (1 + eased * 1.1);
        g.bottle.object.position.x = x;
        // they leave upward, past the top of the picture, not sideways across the fruit
        const z = 0.012 - LIFT[i]! * tall * (tight ? 0.6 : 1) - eased * tall * 0.75;
        g.bottle.object.position.z = z;
        g.shadow.mesh.position.x = x;
        g.shadow.mesh.position.z = z;
        g.shadow.mesh.rotation.y = pose.roll + LEAN[i]!;
      });
    },
    dispose() {
      for (const g of guests) g.bottle.dispose();
    },
  };
}
