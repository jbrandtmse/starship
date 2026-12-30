// Which wall of which compartment has the flap in it, what it pretends to be there, and where the grilles are. rooms/index.js puts them in when a room has been built, so the rooms themselves need not know.
// [x, z, which way the wall looks (degrees; 0 is towards the door, people's yaw), options for flap()]. tools/flaps.mjs lists walls that would do. Your own cabin has built its own (rooms/own.js).
import { flap, grille } from './flap.js';
import { C } from './fittings.js';
import { PEEP } from './ways-map.js';
const D = Math.PI / 180;
export const FLAPS = {
  bridge: [-8.76, -9.07, 90, { style: 'skirting', mat: 'walnut', t: .10 }], study: [3.17, -4.40, 270, { style: 'skirting', mat: 'walnut', t: .13 }], observation: [-4.97, -4.35, 90, { style: 'skirting', mat: 'walnut', t: .13 }],
  captain: [-4.48, -5.10, 90, { style: 'skirting', mat: 'walnut', t: .13 }], cabin: [2.48, -1.81, 270, { style: 'skirting', mat: 'ash', t: .10 }], bunks: [2.98, -.71, 270, { style: 'hatch', c: 0xb9b29c, text: 'LINEN', t: .13 }], gym: [5.46, -2.18, 270, { style: 'grille', mat: 'brass' }],
  lab: [5.77, -1.97, 270, { style: 'hatch', c: C.slate, text: 'INSPECTED', ink: '#d9cdb4' }], sickbay: [4.78, -.07, 180, { style: 'grille', c: 0xe9e4d6 }], conservatory: [6.66, -1.71, 255, { style: 'panel', mat: 'bark', t: .12 }], chart: [.96, -1.11, 270, { style: 'skirting', mat: 'walnut', t: .14 }],
  lounge: [-5.47, -.10, 180, { style: 'skirting', mat: 'walnut' }], galley: [-2.59, -.91, 150, { style: 'skirting', mat: 'walnut', t: .12 }] /* under the aprons */, cargo: [-6.78, -.09, 180, { style: 'hatch', mat: 'deck', c: 0x6d7168, text: 'INSPECTED', t: .16 }],
  transporter: [4.47, -2.85, 270, { style: 'hatch', mat: 'ceramic', text: 'INSPECTED', t: .20 }], holodeck: [-5.74, -4.00, 120, { style: 'panel', mat: 'dark', t: .12 }],
  torpedo: [5.32, -.10, 180, { style: 'hatch', mat: 'deck', c: 0x6c757c, text: 'INSPECTED' }], core: [2.95, -.87, 210, { style: 'panel', mat: 'ceramic', t: .12 }], brig: [4.96, -2.30, 270, { style: 'grille', mat: 'steel' }], crawlway: [1.10, -1.29, 270, { style: 'hatch', c: 0x8fa096, text: 'NOT THIS ONE' }],
  engineering: [9.25, -6.57, 240, { style: 'hatch', mat: 'deck', c: 0x59615f, text: 'INSPECTED', t: .16 }], shuttlebay: [-12.98, -19.01, 90, { style: 'hatch', mat: 'deck', c: 0xb77f2a, text: 'INSPECTED', t: .20 }],
};
/* where one can look out: [x, y, z, which way it looks, options for grille()] */
export const GRILLES = {
  bridge: [[-.27, .30, -16.66, 0, { t: .10, mat: 'brass' }]], bunks: [[2.98, 1.84, -2.60, 270, { t: .13, lean: -.2 }]], conservatory: [[6.97, .58, -3.50, 270, { t: .14, mat: 'brass' }]], lounge: [[-9.98, 1.85, -7.6, 90, { t: .20, mat: 'brass' }]],
  brig: [[-1.40, 1.75, -9.03, 0, { t: .14 }]], engineering: [[-9.14, 1.30, -6.36, 120, { t: .14 }]],
};
export const openings = (k, id) => { const f = FLAPS[id]; if (f) k.at(f[0], f[4] ?? 0, f[1], f[2] * D, () => flap(k, f[3])); for (const [x, y, z, ry, o] of GRILLES[id] || []) k.at(x, y, z, ry * D, () => grille(k, { w: PEEP.w, h: PEEP.h, ...o })); };
