// What is carried about in the galley. One builder for everything, so that the bowl in the hand, the bowl on the lift and the bowl in front of somebody in the Long View are the same bowl.
//   dish(k)                 a platter with a bowl on it, and room for what goes beside it. What it returns: { g, set({ y, burnt, x }) }: how high the soup stands (metres, 0 for none), whether it was the bad pot, and which of EXTRA lie there
//   ITEMS.gdish, gtin, groll, gtoast, gfish      the same for the visitor's hands (hands.js)
import * as THREE from 'three';
import { G, PI, TAU, rrect, shp } from './kit.js';
import { MAT } from './materials.js';
import { ITEMS } from './hands.js';
import { bowl, plate_, rolls } from './galley-parts.js';
import { rng, rod } from './rooms/study.js';
import { prepare } from './galley-tiles.js';
export const LINE = .0508, BRIM = .0668; // the blue line in the bowl, and where it stops being a bowl of soup
const IN = [[.010, .034], [.029, .066], [.053, .0853], [.0675, .0893]];
export const wide = y => { let i = 0; while (i < IN.length - 2 && IN[i + 1][0] < y) i++; const u = Math.max(0, Math.min(1, (y - IN[i][0]) / (IN[i + 1][0] - IN[i][0]))); return IN[i][1] + (IN[i + 1][1] - IN[i][1]) * u - .0006; };
const crust = (X, Y) => { const t = .74 + .42 * Math.max(0, Math.min(1, (Y + .03) / .06)); return [.42 * t * 1.05, .20 * t * 1.1, .075 * t * 1.1]; };
export const EXTRA = {
  rolls: k => { for (const [x, z, a] of [[.105, -.048, .4], [.118, .050, 1.9]]) k.at(x, .010, z, a, () => k.add(G.pillow(.088, .058, .080, .75, 14), 'satin', { y: .026, g: crust })); },
  end: k => k.at(.112, .010, 0, .35, () => { k.add(G.pillow(.090, .092, .110, .62, 16), 'satin', { y: .040, g: crust }); k.at(-.036, .042, 0, -PI / 2, () => k.plate(shp([[-.046, -.034], [.046, -.034], [.044, .020], [.020, .040], [-.020, .040], [-.044, .020]], .02), .006, 'satin', 0, 0, 0, { b: .002, c: 0xe8d3a6 })); }),
  spuds: k => { for (const [x, z, s] of [[.095, -.045, 1], [.130, .004, .9], [.092, .046, 1.05]]) k.add(G.sph(.030 * s, 14, 10), 'satin', { x, y: .010 + .024 * s, z, s: [1.15, .85, 1], ry: x * 40, c: [.80, .64, .30] }); },
  cake: k => k.at(.112, .010, 0, .3, () => { k.add(G.pillow(.092, .034, .078, .8, 14), 'satin', { y: .015, c: [.55, .27, .08], g: (X, Y, Z) => { const t = .72 + .5 * Math.abs(Math.sin(X * 90 + Z * 70)); return [.55 * t, .27 * t, .08 * t]; } }); }),
  spoon: k => { for (const z of [-.028, .034]) k.at(.112, .012, z, PI / 2 + .06, () => { k.box(.0075, .0022, .115, 'steel', 0, 0, .020, { r: 0 }); k.add(G.sph(.017, 12, 8), 'steel', { z: -.052, s: [.80, .26, 1.25] }); }); },
  green: k => { const r = rng(3); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = .010 + .004 * i; k.add(G.sph(.007 + r(.003), 6, 4), 'leaf', { x: -.07 + Math.cos(a) * q, y: LINE + .0035, z: Math.sin(a) * q, s: [1.5, .22, .8], ry: a, c: [.10, .27, .05] }); } },
  toast: k => k.at(.112, .014, 0, .25, () => k.plate(slab(), .012, 'matte', 0, 0, 0, { rx: -PI / 2, b: .003, c: 0x120906 })),
};
export const slab = () => { const s = new THREE.Shape(); s.moveTo(-.047, -.050); s.lineTo(-.047, .018); s.quadraticCurveTo(-.060, .029, -.052, .043); s.quadraticCurveTo(0, .066, .052, .043); s.quadraticCurveTo(.060, .029, .047, .018); s.lineTo(.047, -.050); s.closePath(); return s; };
const oval = (a, b) => { const s = new THREE.Shape(); s.absellipse(0, 0, a, b, 0, TAU); return s; };
let brothM = null; const broth = () => brothM ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18 }), { name: 'broth', userData: { bake: {} } });
/* soup for one, a metre across: it is drawn together to the width of the bowl at whatever height it stands */
const soup = k => { k.add(G.disc(1, 30), broth(), { c: [.47, .205, .042], g: (X, Y, Z) => { const e = Math.hypot(X, Z), t = .82 + .22 * e * e; return [.50 * t, .215 * t, .042 * t]; } }); const r = rng(19); for (let i = 0; i < 26; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / 26) * .88, c = [[.62, .17, .015], [.66, .50, .26], [.12, .22, .035], [.62, .17, .015], [.55, .38, .16]][i % 5]; k.add(G.sph(.055 + r(.035), 7, 5), broth(), { x: Math.cos(a) * q, y: .0005, z: Math.sin(a) * q, s: [1.2, .028, .9], ry: a * 3, c }); } };
export const soupOf = (k, burnt) => { soup(k); k.pg.name = 'eaten'; if (burnt) k.cur.forEach((b, m) => { if (m === broth()) { for (const v of b.vb) for (let i = 0; i < v.n * 3; i++) v.C[i] *= .32; } }); };
export function dish(k) {
  prepare(); const d = { x: {} }; d.g = k.part(() => {
    k.plate(oval(.182, .122), .008, 'satin', 0, .004, 0, { rx: -PI / 2, b: .003, cs: 24, seg: 1, c: 0xf0ebdf }); { const o = oval(.184, .124); o.holes.push(new THREE.Path(oval(.170, .111).getPoints(24).reverse())); k.plate(o, .008, 'satin', 0, .009, 0, { rx: -PI / 2, b: .002, cs: 24, seg: 1, c: 0x2a4a92 }); } bowl(k, -.07, .007, 0, { seg: 34 });
    d.soup = k.at(-.07, .007, 0, 0, () => k.part(() => soup(k))); d.spill = k.part(() => { const r = rng(4); for (let i = 0; i < 9; i++) { const a = -1.2 + i * .42; k.add(G.sph(.011 + r(.008), 14, 6), 'satin', { x: -.07 + Math.cos(a) * (.098 + r(.012)), y: .010, z: Math.sin(a) * (.092 + r(.014)), s: [1.4, .22, 1], ry: a, c: [.45, .20, .045] }); } for (let i = 0; i < 3; i++) k.at(-.07, .007, 0, i * .5 - .2, () => k.box(.010, .040, .002, 'satin', 0, .046, .0925, { r: 0, rx: .32, c: [.45, .20, .045] })); });
    for (const n in EXTRA) d.x[n] = k.part(() => EXTRA[n](k)); });
  d.set = (o = {}) => { const y = o.y || 0; d.soup.visible = y > .003; if (y > .003) { const h = Math.min(BRIM, .010 + (y > .010 ? y - .010 : 0)), w = wide(h); d.soup.position.y = .007 + h; d.soup.scale.set(w, w, w); } d.soup.traverse(m => { m.material?.color?.setScalar?.(o.burnt ? .30 : 1); }); d.spill.visible = y > BRIM; for (const n in d.x) d.x[n].visible = !!o.x?.includes?.(n); return d; }; d.set({}); return d;
}
/* ---- in the hands ---- */
export const HAND_ = {}; // what is in them just now: HAND_.dish.set(...)
const BOTH = { body: 1, at: [0, -.262, -.44], tip: [.12, 0, 0], bk: .03, w: [.176, -.022, .072], f: [-.50, .02, -.86], p: [-.55, .83, .05], g: .42, left: { w: [-.176, -.022, .072], f: [.50, .02, -.86], p: [.55, .83, .05], g: .42 } };
ITEMS.gdish = { ...BOTH, make: k => { HAND_.dish = dish(k); } };
ITEMS.gtin = { ...BOTH, at: [0, -.290, -.50], w: [.292, -.020, .080], left: { ...BOTH.left, w: [-.292, -.020, .080] }, make: k => { prepare(); crusts(); rolls(k, 'crust1'); } };
ITEMS.gdump = { ...BOTH, w: [.138, -.012, .070], left: { ...BOTH.left, w: [-.138, -.012, .070] }, make: () => { } }; // Jory's plate: what is on it is made with the room (galley-live.js)
ITEMS.gfish = { ...BOTH, at: [0, -.250, -.42], make: k => { plate_(k, .15, 0, 0, 0, { c: 0xf0ebdf }); k.at(0, .012, 0, 0, () => fishy(k, .30)); } };
ITEMS.groll = { at: [.150, -.080, -.36], tip: [.1, .3, .1], w: [.085, -.050, .070], f: [-.45, .28, -.75], p: [-.55, .75, .30], g: .72, sip: 1, bite: 1, make: k => k.add(G.pillow(.094, .064, .086, .75, 18), 'satin', { y: .032, g: crust }) };
ITEMS.gtoast = { at: [.140, -.080, -.36], tip: [.05, .2, -.10], w: [.090, .010, .046], f: [-.62, .50, -.44], p: [-.60, -.42, -.40], g: .74, sip: 1, bite: 1, make: k => k.plate(slab(), .013, 'matte', 0, .055, 0, { b: .003, c: 0x160b06, g: (X, Y) => { const t = .8 + .5 * Math.abs(Math.sin(X * 300) * Math.sin(Y * 260)); return [.018 * t, .009 * t, .006 * t]; } }) };
ITEMS.gbowl = { at: [.10, -.150, -.34], tip: [.10, 0, 0], w: [.098, .010, .040], f: [-.62, .10, -.70], p: [-.75, .60, .05], g: .5, sip: 1, make: k => { bowl(k, 0, 0, 0, { seg: 36 }); k.at(0, .046, 0, 0, () => k.part(() => soup(k))).scale.setScalar(wide(.046)); } };
export const crusts = () => { if (MAT.crust0) return; for (const n of ['crust0', 'crust1', 'crust2']) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }); m.name = n; m.userData.bake = { alb: [.42, .20, .075] }; m.color.setRGB(.42, .20, .075); MAT[n] = m; } };
/* how bread looks after so long: 0 dough, .5 as it should be, .75 dark, 1 coal */
const BAKED = [[0, .78, .69, .51], [.25, .72, .54, .30], [.46, .56, .30, .105], [.60, .42, .19, .062], [.78, .17, .070, .026], [1, .028, .018, .013]];
export const baked = (t, c) => { t = Math.max(0, Math.min(1, t)); let i = 0; while (i < BAKED.length - 2 && BAKED[i + 1][0] < t) i++; const [a, b] = [BAKED[i], BAKED[i + 1]], u = (t - a[0]) / (b[0] - a[0]); return c.setRGB(a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u); };
/* a fish, whole, with an expression: silver below, blue on the back */
import { grid } from './kit.js';
export const fishy = (k, l = .32) => { const P = [[0, .010, .006], [.05, .034, .018], [.16, .062, .030], [.34, .078, .036], [.52, .066, .032], [.72, .036, .018], [.86, .017, .010], [.93, .020, .006]], S = l / .34, at = (t, j) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; const u = Math.max(0, Math.min(1, (t - P[i][0]) / (P[i + 1][0] - P[i][0]))); return (P[i][j] + (P[i + 1][j] - P[i][j]) * u) * S; }; k.at(0, .024 * S, 0, 0, () => {
  k.add(grid(16, 15, (u, v) => { const a = u * TAU; return [(v - .5) * l, Math.sin(a) * at(v, 2) * .62, Math.cos(a) * at(v, 1) * .56]; }, { closeU: 1, flip: 1 }), 'gloss', { g: (X, Y, Z) => { const b = Math.max(0, Math.min(1, -Z / (.03 * S) + .15)), s = .80 + .20 * Math.sin(X * 420) * Math.sin(Z * 380); return [(.62 - .50 * b) * s, (.66 - .40 * b) * s, (.68 - .24 * b) * s]; } });
  k.plate(shp([[0, .004], [.050 * S, .048 * S], [.036 * S, .004], [.048 * S, -.040 * S], [0, -.004]], .004), .004, 'gloss', l * .44, 0, 0, { rx: -PI / 2, b: .001, seg: 1, c: 0x51707e }); k.plate(shp([[0, 0], [.05 * S, .020 * S], [.075 * S, 0]], .003), .003, 'gloss', -l * .06, 0, -.042 * S, { rx: -PI / 2, b: .0005, seg: 1, c: 0x3c5668 }); k.add(G.sph(.0085 * S, 10, 7), 'gloss', { x: -l * .42, y: .014 * S, z: .004, s: [1, .5, 1], c: 0xe8dca8 }); k.add(G.sph(.0046 * S, 8, 6), 'black', { x: -l * .42, y: .0182 * S, z: .004, s: [1, .5, 1] }); }); };
void rod; void rrect;
