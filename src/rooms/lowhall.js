// The Hall of Low Harbour, from inside: the largest thing this town has ever built, with nine thousand small marks on its floor. What it is made of is lowhall-make.js, where everybody's place is lowhall-plan.js, and what happens here lo-hall.js and lo-night.js.
import * as THREE from 'three';
import { NODE } from '../device.js';
import { HALL, HALLBOX as B } from '../lo-place.js';
import { hall, WALL } from '../lowhall-make.js';
import { ARRIVE } from '../lowhall-plan.js';
import { eye } from '../lowhall-eye.js';
import { marks, chairs } from '../lowhall-chairs.js';
import { live } from '../lowhall-live.js';
export default {
  id: 'lowhall', later: 1, abroad: 1, quiet: 1, nosky: true, name: 'The Hall', sub: 'Low Harbour. Standing room only', deck: 4, world: HALL, dens: 5, vol: [-WALL, .2, -WALL, WALL, B.h - .4, WALL, 1.9], probe: [0, 2.5, 0], env: [.006, .006, .007], gain: 150, foot: 'hard', expo: 1.1, mirror: false, arrive: [...ARRIVE, 0],
  *build(k) { const h = k.h = {}; if (k.u) { k.u.uAlert ??= { value: 1 }; k.u.uAlertC ??= { value: new THREE.Color(1, 1, 1) }; } yield* hall(k, h); if (!NODE) { h.eye = eye(k); h.marks = marks(k); yield; h.chairs = chairs(k); h.chairs.shown(false); yield; } },
  crew: () => [],
  live(W, R) { return live(W, R); },
  fold() { this.h?.marks?.dispose(); this.h?.chairs?.dispose(); this.crowd?.dispose(); this.crowd = null; },
};
