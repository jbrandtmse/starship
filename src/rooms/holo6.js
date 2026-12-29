// A small old theatre on the day it is closed. The instruments are here and the players are not; they play for whoever takes up the baton.
// The house is theatre-house.js, what is behind the great frame theatre-stage.js, what is painted theatre-paint.js, the instruments theatre-make.js, their sound theatre-band.js, the music theatre-score.js, and what one can do theatre-do.js.
// Lit twice in one bake: the lamps of the house in the light map, as in every room, and the one lamp that is always on in the map that elsewhere belongs to the alarm. Both are turned up and down on their own (R.u.uRk, R.u.uAlert).
import * as THREE from 'three';
import { PI } from '../kit.js';
import { NODE } from '../device.js';
import { arch, exitArch } from '../holo-lib.js';
import { house } from '../theatre-house.js';
import { stage } from '../theatre-stage.js';
import { uHs, uPool, forget } from '../theatre-paint.js';
import { make3, Band3 } from '../theatre-band3.js';
import { doings, KEEPER } from '../theatre-do.js';
import { ROWZ, floorY, AISLE, SEATW } from '../theatre-plan.js';

const A = { x: 0, z: 1.55, ry: 0 };
export default {
  program: { s: 'The orchestra is here. The players are not. The baton is on the stand.', col: [1, .42, .30] }, /* what the menu says about it, and the light of its tiles */
  id: 'holo6', later: 1, name: 'Small Theatre, No Audience', sub: 'Elsewhere', deck: 4, world: { x: 12000, y: 0, z: 6000, ry: 0 }, dens: 12, vol: [-8.0, -1.05, -21.7, 8.0, 9.2, 3.8, .94], box: [-6, -1.2, -21.8, 6, 9, 4], probe: [0, 1.3, -10.2], env: [0, 0, 0], gain: 15, foot: 'hard', quiet: 1, nosky: true, mirror: false, arch: A, arrive: [0, 2.85, 0], expo: 1.25,
  *build(k) { const h = k.h = { trapOpen: { v: 0 } }; if (k.u) { k.u.uHs ??= uHs(); k.u.uPool ??= uPool(); k.u.uAlert ??= { value: .4 }; k.u.uAlertC ??= { value: new THREE.Color(.98, .84, .66) }; } k.at(A.x, 0, A.z, A.ry, () => arch(k, { foot: 0x4a4038 })); yield; yield* house(k, h); yield* stage(k, h); yield* make3(k); if (NODE) baked(k); else { h.band3 = new Band3(k, h.three); h.three.geo = null; } },
  /* where somebody who has come along can be: inside the arch, looking down at the stage; beside the podium, in row A on the aisle, where one can see the hands; and at the end of row E, for those who like to hear all of it at once */
  guest: [{ at: [.95, .62], up: 0, face: PI, pose: 'stand', says: ['Oh. It is a real one. It even smells of old coats.', 'Thirteen rows, and they saved all of them for us.', 'Do I clap between the bits? Nobody has ever told me. I clap, and I look round, and it is only me.', 'The kazoo has its own cushion. I should like somebody to think that highly of me.', 'You did that. With a stick. I watched your hand, and then I watched them watching your hand.', 'When you stop, they wait for you. All of them. I would find that terrifying.', 'Look up. One of those birds is going the wrong way. I like that one.', 'There is somebody up there. No. There was. ... You did hear clapping?', 'I used to play the triangle. I came in once a year, and I was early.'] },
    { at: [AISLE + .03 + SEATW * .5, ROWZ(0) - .12], up: floorY(ROWZ(0)), face: PI, pose: 'sit', seat: .45, seatOf: 'A' }, { at: [-(AISLE + .03 + SEATW * .5), ROWZ(4) - .12], up: floorY(ROWZ(4)), face: PI, pose: 'sit', seat: .45, seatOf: 'E' }],
  crew: () => [{ who: 'rao', name: 'Ambrose Tansley', job: 'Caretaker', dept: 'crew', at: [1.42, ROWZ(5) - .34], up: floorY(ROWZ(5) - .34), face: -PI / 2 + .1, pose: 'stand', keep: 1, holds: 1, grip: .86, jacket: 0x5b4a39, trousers: 0x2b2722, colour: 0x4a3b2d, hair: 'short04', grey: .9, beard: .8, trim: 'tache', lines: KEEPER }],
  /* the way in is an aisle: whoever comes through the arch from the side is put down where there is carpet */ land: (x, z) => z < .95 ? [Math.max(-.32, Math.min(.32, x)), z] : [x, z],
  fold() { this.h?.band3?.tex.dispose(); this.C?.free(); this.C = this.O = this.show = null; forget(); },
  live(W, R) { exitArch(W, R, A); R.exitHide = []; return doings(W, R); },
};
/* for the light baker: the large ones, where they stand */
function baked(k) { const m = k.h.three.m; void m; }
