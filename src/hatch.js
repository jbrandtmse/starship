// The hatch to the ladder: one on every deck, in the aft wall between the lift and the next door. The corridor (deck.js) builds its frame and the outer half of its leaf, the shaft (rooms/shaft.js)
// the inner half, so that each is lit from its own side, as the doors are.
import * as THREE from 'three';
import { G, PI, TAU, shp, rrect } from './kit.js';
import { C } from './fittings.js';
import { sign } from './screens.js';
import { HAND } from './rooms/study.js';
export const HATCH = { deg: 6.0417, w: .76, y: 1.0, h: 1.36, r: .25, in: .90 /* from the wall to the middle of the shaft */, wide: .60, top: 1.955 };
const H = HATCH, hole = (w, h, r, y = 0) => new THREE.Path(rrect(w, h, r).getPoints(8).map(p => new THREE.Vector2(p.x, p.y + y)).reverse());
export const holed = (w, y0, y1, g = 0) => { const s = shp([[-w, y0], [w, y0], [w, y1], [-w, y1]]); s.holes.push(hole(H.w + g, H.h + g, H.r + g / 2, H.y)); return s; };
export const ring = (k, g, t, d, mat, z, o = {}) => { const s = rrect(H.w + g + t * 2, H.h + g + t * 2, H.r + g / 2 + t); s.holes.push(hole(H.w + g, H.h + g, H.r + g / 2)); k.plate(s, d, mat, 0, H.y, z, { b: .010, seg: 1, cs: 6, lm: true, ...o }); };
const spin = (k, r, c) => { k.add(G.tor(r, r * .105, 28, 10), 'satin', { c }); for (let i = 0; i < 3; i++) k.at(0, 0, 0, 0, () => k.cyl(r * .07, r * .08, r * 1.9, 'satin', 0, -r * .95, 0, { c, seg: 8 }), 1, 0, i * TAU / 6); k.cyl(r * .20, r * .24, r * .5, 'brass', 0, 0, 0, { rx: PI / 2, y: 0, seg: 14 }); };
/* one half of the leaf, hung on its left edge. f 1: the face towards the corridor, -1: the one towards the shaft */
export const leaf = (k, f, deck) => { const g = k.at(-H.w / 2 - .035, H.y, .055, 0, () => k.part(() => k.at(H.w / 2 + .035, 0, 0, 0, () => {
  k.plate(rrect(H.w + .05, H.h + .05, H.r + .02), .024, 'paint', 0, 0, f * .012, { c: f > 0 ? 0x8d9c90 : 0x767c73, b: .006, seg: 2, cs: 8 }); k.at(0, 0, f * .024, f > 0 ? 0 : PI, () => {
    { const s = rrect(H.w - .06, H.h - .06, H.r - .04); s.holes.push(hole(H.w - .15, H.h - .15, H.r - .08)); k.plate(s, .012, 'paint', 0, 0, .004, { c: f > 0 ? 0x7d8c80 : 0x666c63, b: .004, seg: 1, cs: 6 }); }
    for (const y of [-.44, .44]) k.box(.50, .055, .022, 'dark', 0, y, .008, { r: .006 }); k.add(G.cyl(.075, .085, .02, 24), 'dark', { rx: PI / 2, z: .010 }); for (const [x, y, w, h] of [[.24, 0, .20, .03], [-.24, 0, .20, .03]]) k.box(w, h, .018, 'steel', x, y, .010, { r: .005 });
    if (f > 0) { sign(k, 'LADDER', .075, { asp: 5.4, y: .30, z: .0125, c: '#efe6d2', ls: .22, w: 600 }); sign(k, 'ALL DECKS', .036, { asp: 8, y: .215, z: .0125, c: '#efe6d2', ls: .2, w: 500 }); sign(k, (g, W, h) => { g.fillStyle = '#e8d9b0'; g.font = `500 ${h * .62}px ${HAND}`; g.textAlign = 'center'; g.fillText(['good for the knees', 'socks are not shoes', 'no samples on the ladder', 'not with soup', 'still never needed it', 'up is that way'][deck - 1], W / 2, h * .70); }, .062, { asp: 7.4, y: -.30, z: .0125, px: 420 }); }
    k.h[f > 0 ? 'hatchW' : 'inW'] = k.at(0, 0, .062, 0, () => k.part(() => spin(k, .125, f > 0 ? C.ochre : C.clay))); });
  if (f > 0) for (const y of [-.42, .42]) { k.cyl(.020, .020, .15, 'steel', -H.w / 2 - .035, y - .075, .008, { seg: 12 }); k.box(.12, .06, .014, 'steel', -H.w / 2 + .03, y, .026, { r: .004 }); } }))); g.userData.of = deck; return g; };
/* what the corridor gets: a panel with a hole in it, its coaming, and the leaf */
export function hatchway(k, deck) { k.h ??= {}; k.plate(holed(H.wide, 0, H.top), .10, 'ceramic', 0, 0, .0, { b: .012, seg: 1, lm: true, c: [.96, .94, .90] }); ring(k, .0, .055, .15, 'paint', .0, { c: C.clay }); for (const s of [-1, 1]) k.bx(.010, H.top - .16, .006, 'brass', s * (H.wide - .045), .08, .052, { r: 0, lm: false }); k.bx(H.wide * 2, .10, .02, 'dark', 0, 0, .046, { r: .004, lm: false });
  for (let i = 0; i < 10; i++) { const a = i % 5 * .155 - .31, y = i < 5 ? .175 : 1.825; k.add(G.cyl(.010, .011, .008, 6), 'steel', { x: a, y, z: .053, rx: PI / 2, lm: false }); } k.box(.40, .018, .030, 'brass', 0, H.y - H.h / 2 + .012, .075, { r: .004 }); /* worn bright by boots */ k.h.hatch = leaf(k, 1, deck); }
