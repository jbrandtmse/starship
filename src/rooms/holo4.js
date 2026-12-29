// A place that moves: three warm carriages, and a winter going by outside. The rest of it is src/train-*.js; this file says what there is and in which order it is made.
//   train-map.js    where everything is, in numbers          train-cars.js   the carriages, built and baked like any room
//   train-land.js   mountains, snow, lake, forest            train-light.js  the light out there, and how it comes in
//   train-line.js   rails, wires, arches, tunnel             train-place.js  village, crossing, halt, our own outside, the living
//   train-ride.js   how it goes                              train-air.js    snow in the air, frost on the glass
//   train-do.js     what one can do, and who is there        audio-train.js  what one hears
import * as THREE from 'three';
import { PI, TAU } from '../kit.js';
import { NODE } from '../device.js';
import { exitArch } from '../holo-lib.js';
import * as MAP from '../train-map.js';
import { TR, inside } from '../train-light.js';
import { cars, A, MASK, DOOR } from '../train-cars.js';
import { range, snow, forest } from '../train-land.js';
import { line, works } from '../train-line.js';
import { places, outside } from '../train-place.js';
import { air, glass } from '../train-air.js';
import { crew, guest, doings, swings } from '../train-do.js';

export default {
  program: { s: 'Three carriages, a stove, and nowhere to change. Somebody has kept you the window seat.', col: [.72, .84, 1] }, /* what the menu says about it, and the light of its tiles */
  id: 'holo4', later: 1, name: 'Slow Train, First Snow', sub: 'Elsewhere', deck: 4, world: { x: 6000, y: 0, z: 6000, ry: 0 }, dens: 9, vol: [-1.42, .10, -27.1, 1.42, 2.80, 3.7, .55], box: [-1.45, 0, -7.6, 1.45, 2.9, 1.6], probe: [0, 1.6, -3.2], gain: 12, mirror: false, foot: 'hard', quiet: 1, nosky: true, arch: A, arrive: [0, 2.7, 0], expo: 1.15,
  *build(k) {
    const { LEN } = MAP, H = {}; yield* cars(k, H); k.h = { H }; if (NODE) return;
    for (const b of k.cur.values()) inside(k.mat(b.mat), LEN); k.group.traverse(o => { if (!o.isMesh) return; inside(o.material, LEN); if (o.userData.mat === 'glass') { o.receiveShadow = false; o.material.forceSinglePass = true; } /* or it needs a shader of its own */ }); swings(H, k.u);
    TR.trO.value.set(this.world.x, this.world.y, this.world.z); TR.trW.value.set(MASK[0], MASK[1], 0, 0);
    const land = new THREE.Group(), C = this.C = { k, H, map: MAP /* for the test */, group: new THREE.Group(), land /* whatever a tunnel hides */, masks: MASK, door: DOOR, halo: [], smoke: [], add(g, m) { const e = new THREE.Mesh(g, m); e.matrixAutoUpdate = false; e.castShadow = e.receiveShadow = false; this.into.add(e); return e; } }; C.into = land; C.group.add(land); C.group.matrixAutoUpdate = land.matrixAutoUpdate = false; C.works = works(C); k.h.C = C;
    yield* range(C); yield* snow(C); yield* forest(C); C.into = C.group; yield* line(C); C.into = land; yield* places(C); yield* outside(C); yield* air(C); yield* glass(C); k.group.add(C.group);
  },
  fold() { for (const g of this.C?.spare || []) g.dispose(); this.C = null; for (const n of ['trT', 'trP']) TR[n].value = null; },
  guest, crew,
  /* where somebody may step out of the hall: the gangway or the lobby, never the stove (holodeck.js) */
  land: (x, z) => z > 1.5 ? [Math.max(-.85, Math.min(.85, x)) * (z < 1.95 ? .6 : 1), Math.max(1.5, Math.min(3.35, z))] : [Math.max(-.32, Math.min(.42, x)), Math.max(-.40, Math.min(1.5, z))],
  live(W, R) { exitArch(W, R, A); return doings(this, W, R); },
};
