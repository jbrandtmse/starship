// One chair out of nine thousand, and the one that is not one of them. Its feet stand at y = 0, and whoever sits on it looks towards +z.
//   chair(k, { own, no, far })   own: the one that belongs to the USS Claude; no: the number on the little brass plate behind; far: as few shapes as will do
//                                bare: nothing but the wood
//   SEAT, WIDE, DEEP, BACK       how high one sits, how wide and deep the seat is, how high the back goes
//   LEGS                         where the middle of each of its four feet stands: [[x, z] x 4], front left, front right, back left, back right. The same for all of them
//   RAKE                         how far the back leans, in radians, from the seat up. At .72 m two back posts, 34 mm square: that is where one takes hold of it. Nothing sticks out behind
//   BOXES(own)                   the same chair as plain boxes: [w, h, d, x, y, z, rx, tone], for whoever draws a great many of them, or draws them small (ev-hold-many.js)
//   woods()                      its wood, as MAT.evwood: call it before using that by name
// The town of Low Harbour wanted something plain that would last. Seventeen pieces of wood, no nail, and a hand's breadth of brass behind.
import * as THREE from 'three';
import { G, PI, TAU, shp } from './kit.js';
import { MAT } from './materials.js';
import { sign } from './screens.js';
export const SEAT = .45, WIDE = .42, DEEP = .43, BACK = .88, RAKE = .10, WOOD = [.94, .92, .90], OURS = [1.20, 1.27, 1.30], PAD = 0xb4552f;
const P = .034, LX = .19, LZ = .19, S0 = .424 /* the seat's underside */, UP = (BACK - SEAT) / Math.cos(RAKE), IN = LX * 2 - P /* between the posts */;
export const LEGS = [[-LX, LZ], [LX, LZ], [-LX, -LZ], [LX, -LZ]], RAY = { y: .205, r0: .030, r1: .112 }; // the sunburst: how far up the back its middle is, and how long its rays
/* oak, more or less: the ship's own walnut, bleached, without its varnish */
export const woods = () => { if (MAT.evwood) return MAT.evwood; const w = MAT.walnut, m = new THREE.MeshStandardMaterial({ map: w.map, roughnessMap: w.roughnessMap, normalMap: w.normalMap, vertexColors: true }); m.normalScale.setScalar(.45); m.color.setRGB(1.90, 2.05, 1.92); m.name = 'evwood'; m.userData = { tile: w.userData.tile, grain: 'v', bake: { alb: [.446, .256, .13] } }; return MAT.evwood = m; };

const lean = (y, z = 0) => [SEAT + y * Math.cos(RAKE) + z * Math.sin(RAKE), -LZ - y * Math.sin(RAKE) + z * Math.cos(RAKE)]; // a place on the back, so far up along it and so far in front of it
export const BOXES = own => { const L = [], b = (w, h, d, x, y, z, rx = 0, tone = 1) => L.push([w, h, d, x, y, z, rx, tone]), back = (w, h, d, x, y, z, tone) => { const [Y, Z] = lean(y, z); b(w, h, d, x, Y, Z, -RAKE, tone); };
  for (const x of [-LX, LX]) { b(P, S0, P, x, S0 / 2, LZ, 0, .96); b(P, SEAT, P, x, SEAT / 2, -LZ, 0, .96); back(P, UP - .004, P, x, UP / 2, 0, 1); }
  b(WIDE, SEAT - S0, DEEP, 0, (SEAT + S0) / 2, 0, 0, own ? -1 : 1.06); for (const x of [-1, 1]) b(.020, .046, LZ * 2 - P, x * LX, S0 - .023, 0, 0, .84); for (const z of [-1, 1]) b(IN, .046, .020, 0, S0 - .023, z * LZ, 0, .84);
  for (const x of [-1, 1]) b(.018, .018, LZ * 2 - P, x * LX, .165, 0, 0, .9); b(LX * 2 - .018, .018, .018, 0, .165, 0, 0, .9);
  back(IN, .066, .020, 0, UP - .040, 0, 1.04); if (own) back(IN, .300, .012, 0, .205, 0, 1.02); else { back(IN, .030, .018, 0, .075, 0, 1); for (const x of [-.108, 0, .108]) back(.030, UP - .163, .010, x, .0900 + (UP - .163) / 2, 0, .98); } return L; };

const crest = () => shp([[-IN / 2, -.033], [IN / 2, -.033], [IN / 2, .025], [IN * .30, .034], [0, .037], [-IN * .30, .034], [-IN / 2, .025]], .004);
const rays = () => { const s = shp([[-IN / 2 + .001, -.150], [IN / 2 - .001, -.150], [IN / 2 - .001, .150], [-IN / 2 + .001, .150]]); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, c = Math.cos(a), n = Math.sin(a), r1 = i % 2 ? RAY.r1 * .80 : RAY.r1, at = (r, w) => new THREE.Vector2(n * r + c * w, c * r - n * w); s.holes.push(new THREE.Path([at(RAY.r0, .0018), at(r1 * .86, .0044), at(r1, 0), at(r1 * .86, -.0044), at(RAY.r0, -.0018)])); } return s; };
const EVEN = 'italic 500 %px "Snell Roundhand","Apple Chancery","Dancing Script","Segoe Script","Bradley Hand",cursive';
/* what is written underneath, in a hand that is a little too even */
export const UNDER = ['For whoever comes.', 'No hurry.', 'No. NaN'];
const under = (g, w, h) => { g.fillStyle = '#2a1a10'; g.textBaseline = 'alphabetic'; g.textAlign = 'center'; const f = s => { g.font = EVEN.replace('%', s); }; f(h * .20); g.letterSpacing = h * .012 + 'px'; g.fillText(UNDER[0], w / 2, h * .30, w * .94); g.fillText(UNDER[1], w / 2, h * .56, w * .9); f(h * .15); g.fillText(UNDER[2], w / 2, h * .88, w * .9); };
export const plate = (k, no, c) => { /* the little brass number behind, with its two screws. k stands on the back of the top rail, looking away from the chair */ k.box(.052, .019, .0014, 'brass', 0, 0, .0007, { r: .0005, c: c ?? [1, 1, 1] }); for (const s of [-1, 1]) { k.add(G.cyl(.0016, .0016, .0008, 8), 'brass', { x: s * .0225, z: .0016, rx: PI / 2, c: [.7, .7, .7] }); } sign(k, String(no), .0150, { asp: 2.5, z: .00155, c: '#24170c', w: 700, size: .92, ls: .05, px: 44 }); };

export function chair(k, o = {}) {
  woods(); const m = o.mat || 'evwood', own = !!o.own, c0 = own ? OURS : o.c || WOOD, tone = t => Array.isArray(c0) ? c0.map(v => v * t) : c0, pad = o.pad ?? PAD;
  if (o.far) { for (const [w, h, d, x, y, z, rx, t] of BOXES(own)) k.box(w, h, d, t < 0 ? 'weave' : m, x, y, z, { r: 0, rx, c: t < 0 ? pad : tone(t), lm: false }); return; }
  const q = { lm: false }, b = .003;
  for (const x of [-LX, LX]) { k.box(P, S0 + .004, P, m, x, (S0 + .004) / 2, LZ, { ...q, r: .0045, c: tone(.97) }); k.box(P, SEAT + .001, P, m, x, SEAT / 2, -LZ, { ...q, r: .0045, c: tone(.99) }); k.at(x, SEAT, -LZ, 0, () => k.box(P, UP + .004, P, m, 0, UP / 2 - .002, 0, { ...q, r: .0055, sg: own ? 2 : 1, c: tone(1) }), 1, -RAKE); if (!o.bare) k.at(x, 0, 0, 0, () => { for (const z of [-LZ, LZ]) k.box(P - .006, .004, P - .006, 'matte', 0, .0015, z, { ...q, r: 0, c: [.05, .04, .03] }); }); }
  /* the seat: one board, a little rounder in front, notched for the posts; on ours a frame with a pad in it */ { const w = WIDE / 2, d = DEEP / 2, n = LX - P / 2 - .001, zb = -LZ + P / 2 + .001, s = shp([[-w, d, .030], [w, d, .030], [w, zb, .003], [n, zb, .001], [n, -d, .003], [-n, -d, .003], [-n, zb, .001], [-w, zb, .003]], .002); k.plate(s, own ? .018 : SEAT - S0, m, 0, own ? S0 + .009 : (SEAT + S0) / 2, 0, { ...q, rx: PI / 2, b: .004, seg: own ? 2 : 1, cs: 4, c: tone(1.05) }); }
  if (own) { k.add(G.pillow(.372, .030, .352, .20, 22), 'weave', { ...q, y: SEAT - .008, z: .012, c: pad, us: 1.5 }); }
  for (const x of [-1, 1]) k.box(.020, .046, LZ * 2 - P + .002, m, x * LX, S0 - .023, 0, { ...q, r: .003, c: tone(.90) }); for (const z of [-1, 1]) k.box(IN + .002, .046, .020, m, 0, S0 - .023, z * LZ, { ...q, r: .003, c: tone(.90) });
  /* three rungs, thicker in the middle, as they come off a lathe */ const rung = (a, e, s = 7) => k.tube([a, a.map((v, i) => (v + e[i]) / 2), e], .0092, m, { ...q, rad: own ? 10 : s, seg: 4, cap: false, taper: t => .82 + .36 * Math.sin(t * PI), c: tone(.94) }); for (const x of [-LX, LX]) rung([x, .165, -LZ + .012], [x, .165, LZ - .012]); rung([-LX, .165, 0], [LX, .165, 0]);
  k.at(0, SEAT, -LZ, 0, () => { k.plate(crest(), .020, m, 0, UP - .040, 0, { ...q, b, seg: own ? 2 : 1, cs: 3, c: tone(1.04) });
    if (own) { k.plate(rays(), .012, m, 0, RAY.y, 0, { ...q, b: .0012, seg: 1, cs: 1, c: tone(1.02) }); k.box(IN + .002, .018, .020, m, 0, .049, 0, { ...q, r: .003, c: tone(1) }); }
    else { k.box(IN + .002, .030, .018, m, 0, .075, 0, { ...q, r: .003, c: tone(1) }); for (const x of [-.108, 0, .108]) k.box(.030, UP - .160, .010, m, x, .0885 + (UP - .160) / 2, 0, { ...q, r: .0025, c: tone(.99) }); }
    if (o.no) k.at(0, UP - .040, -.0100, PI, () => plate(k, o.no)); else if (own) k.at(0, UP - .040, -.0101, PI, () => { /* where two small screws have been */ for (const s of [-1, 1]) k.add(G.disc(.0010, 8), 'matte', { ...q, x: s * .0225, rx: PI / 2, c: [.03, .02, .015] }); }); }, 1, -RAKE);
  if (own) sign(k, under, .148, { asp: 1.9, y: S0 - .0006, z: .098, rx: PI / 2, px: 230 }); /* in front of the rung, where one can read it */
}
