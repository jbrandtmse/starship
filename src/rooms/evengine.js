// The engine of the Eventually. She ought to go in three.
// Three strokes as tall as people get up slowly and sit down again, and because they sit down one after the other, nine thousand chairs go home. What she is made of is ev-engine-parts.js, how she goes ev-engine-beat.js, the room round her
// and everything that stands about in it ev-engine-room.js, what one can do here on any day ev-engine-live.js, and what happens once, with Mags Dufour and a visitor's two hands, ev-engine.js.
import { ENGINE, ENGBOX as B } from '../ev-place.js';
import { FOLK } from '../ev-folk.js';
import { build, fuse, lights, shades, pose } from '../ev-engine-parts.js';
import { furnish, hatch } from '../ev-engine-room.js';
import { own } from '../trouble-dark-things.js';
import { live, fold, PLACES } from '../ev-engine-live.js';
export { PLACES };
export default {
  id: 'evengine', later: 1, aside: 1, quiet: 1, name: 'The Engine', sub: 'The Eventually. Slow', deck: 4, world: ENGINE, dens: 13, vol: [B.x0 + .05, .1, B.z0 + .05, B.x1 - .05, B.h - .06, B.z1 - .05, .62], probe: [.4, 1.9, -4.2], env: [.004, .005, .007], gain: 17, floors: [], foot: 'metal', surface: p => p.y - ENGINE.y > .3 ? 'planks' : 'metal', expo: 1.42, mirror: false, arrive: [-1.0, -6.45, Math.PI] /* not under the gallery: whoever is put down there would find themselves on it */,
  build(k) {
    k.h = {}; const lo = k.loose; k.loose = f => f(k); /* aboard her nobody ever turns the gravity off: nothing has to be able to get up */ furnish(k); const E = build(k); lights(k, own); shades(k); k.h.hatch = hatch(k);
    const L = [...E.L, { g: k.h.valve }, { g: k.h.yard }, { g: k.h.bob }, { g: k.h.roll }, { g: k.h.spin }, ...k.h.arm.map(g => ({ g })), ...k.h.strut.map(g => ({ g })), { g: k.h.collar }, ...k.h.dial.map(g => ({ g })), { g: k.h.kettle }, { g: k.h.klid }, { g: k.h.ham }, { g: k.h.hatch }, { g: k.h.mallet }];
    k.h.fused = fuse(k, L); pose(E, 0, 1); k.loose = lo;
  },
  crew: () => FOLK.evengine, live, fold,
};
