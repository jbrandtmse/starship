// The hold of the Eventually: nine thousand chairs, and one. A nave between two walls of them, 27 metres long and up to the roof, with a way down the middle that a person can just about carry a chair through.
// Where they are is ev-hold-stow.js (a test counts them), how so many are drawn ev-hold-many.js, what the place is made of ev-hold-parts.js and ev-hold-corner.js, the light in the air ev-hold-air.js, what is written there ev-hold-paper.js,
// what one can do there on any day ev-hold-live.js, the ride on the ladder ev-hold-ride.js. The two parts of the day that are played here are ev-hold.js and ev-supper.js.
import * as THREE from 'three';
import { HOLD } from '../ev-place.js';
import { NODE } from '../device.js';
import { V, G, PI } from '../kit.js';
import { patch } from '../core.js';
import { FOLK } from '../ev-folk.js';
import { woods } from '../ev-chair.js';
import { stow, XP, XS, ZA, Z0, Z1 } from '../ev-hold-stow.js';
import { many } from '../ev-hold-many.js';
import { shell, ways, racks, nets, lamp, LAMPS, slates, ropes, blinds, forBaker } from '../ev-hold-parts.js';
import { corner, ladder, hoist, swing, CHALK } from '../ev-hold-corner.js';
import { things } from '../ev-hold-things.js';
import { board } from '../ev-supper-table.js';
import { papers } from '../ev-hold-paper.js';
import { live } from '../ev-hold-live.js';
export { PLACES } from '../ev-hold-live.js';
export default {
  id: 'evhold', later: 1, aside: 1, quiet: 1, name: 'The Hold', sub: 'The Eventually. Nine thousand and one', deck: 4, world: HOLD, dens: 13, vol: [-3.5, .12, -26.9, 3.5, 6.45, -.1, .62], probe: [.5, 2.2, -14], env: [.004, .005, .008], gain: 330, floors: [], foot: 'hard', expo: 1.1, mirror: false, arrive: [1.4, -25.9, PI], ajar: 3.4,
  *build(k) {
    woods(); const h = k.h = {}, S = h.S = stow(); h.swingNo = S.NO[S.swing]; h.sickNo = S.NO[S.sick]; shell(k); ways(k); yield; racks(k, h); slates(k); yield; nets(k); ropes(k); yield; for (const p of LAMPS) lamp(k, ...p); corner(k, h); yield; ladder(k, h); hoist(k, h); swing(k, h); blinds(k, h); things(k, h); board(k, h); yield;
    if (NODE) forBaker(k); else { h.M = many(k, S); yield;
      const P = h.P = papers(), see = m => patch(m, s => { s.fragmentShader = '#define SC_ALPHA\n' + s.fragmentShader; }, 'evchalk'), page = k.mat(Object.assign(new THREE.MeshStandardMaterial({ map: P.tex, roughness: .9, vertexColors: true }), { name: 'evpages', userData: { bake: {} } })), chalk = k.mat(see(Object.assign(new THREE.MeshStandardMaterial({ map: P.tex, roughness: 1, vertexColors: true, transparent: true, depthWrite: false }), { name: 'evchalk', userData: { bake: {} } })));
      h.leaf = k.part(() => { for (const [i, [p, m]] of h.pages.entries()) { const g = new THREE.PlaneGeometry(.184, .264).applyMatrix4(new THREE.Matrix4().makeRotationX(-PI / 2)); k.st.push(k.m.clone()); k.m.copy(m); k.add(g, page, { keep: 1, uv: [i * .5, .5, .5, .5], y: .0166 }); k.m = k.st.pop(); void p; } }); h.chalk = k.part(() => k.add(new THREE.PlaneGeometry(CHALK.w, CHALK.w * .485), chalk, { keep: 1, uv: [0, .003, 1, .485], x: CHALK.x, y: CHALK.y, z: -26.986 })); }
    yield; k.zone(XP + .02, XS - .02, -26.9, ZA - .02); k.zone(-3.5, 2.2, -26.9, Z0 - .02); k.zone(-1.92, .3, Z1 + .02, ZA + .02); k.zone(-1.92, -.48, ZA - .3, .02);
  },
  crew: () => FOLK.evhold,
  live(W, R) { return live(W, R); },
  fold() { const h = this.h; h?.M?.dispose(); h?.P?.dispose(); h?.air?.dispose(); this.table?.free?.(); this.table = null; },
};
