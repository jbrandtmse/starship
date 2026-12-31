// Low Harbour on paper: where everything is, in numbers only. The room, its water, its light, the people's places, the sounds and the tests all ask this file, so none of them can disagree. No pictures in here: it runs in Node.
// Frame as in lo-place.js: x < 0 is the town, which climbs; x > 0 the lake; north is -z; y = 0 is the top of the quay, the water is at y = -1.7.
//   LAKE               the middle of the crater and how far the water goes. land(x, z): the ground of the crater, all the way round, to the rim (what has been built stands on it, or is cut into it)
//   LV, ROWS, HOUSES   the levels of the town, the four rows of houses between them, and every house of the four rows
//   step(x)            how high the great stair is there
//   RAILS, PLACES      what one leans on, and good places to be: { id: { at, up, face, pose, hands } }, a great many, each at its rail
//   LAMPS              every lamp: where, how bright, and when in the evening somebody lights it (w, 0 to 1)
import { STAIR, DOORS, QUAY, WATER, PLANK } from './lo-place.js';
export const PI = Math.PI, TAU = PI * 2, H = Math.hypot, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export { WATER };
/* a throw of the dice that always falls the same way */
export const dice = s => { let q = s; const r = (a = 1, b) => { q = q * 16807 % 2147483647; const v = (q - 1) / 2147483646; return b === undefined ? v * a : a + v * (b - a); }; r.pick = l => l[Math.floor(r() * l.length)]; return r; };
const hs = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
export const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return mix(mix(hs(i, j), hs(i + 1, j), a), mix(hs(i, j + 1), hs(i + 1, j + 1), a), b); };
export const fbm = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 5.3; a *= .5; } return s; };

export const LAKE = { x: 175, z: 0, r: 183 }, HALLAT = { x: DOORS.x - 34.6, z: DOORS.z, y: DOORS.y, r: 34.6 } /* its outer wall */;
/* the levels one walks on: height, and from where to where (x) */
export const LV = { quay: { y: 0, x0: QUAY.x0, x1: -.36 }, lane: { y: 3.4, x0: -20.5, x1: -17.2 }, terrace: { y: 9.6, x0: -40, x1: -28.9 }, upper: { y: 14.4, x0: -51, x1: -47.8 }, square: { y: 19, x0: DOORS.x, x1: -59.2 } };
/* ---- the stair ---- */
export const SN = 95, SX0 = STAIR.foot[0], SX1 = STAIR.head[0], SZ = STAIR.foot[2], SW = STAIR.w, SRUN = (SX0 - SX1) / SN, SRISE = STAIR.head[1] / SN, SZ0 = SZ - SW / 2, SZ1 = SZ + SW / 2;
export const step = x => SRISE * cl(Math.ceil((SX0 - x) / SRUN - 1e-6), 0, SN);
/* where one can turn off it: [level, from, to] */
export const OFFS = [['lane', -19.35, -17.55], ['terrace', -36.9, -34.7], ['upper', -50.15, -48.25]];
/* ---- the rows of houses. xf their front, xb their back; each gap is an alley with a stair in it, one level up */
export const ROWS = {
  A: { xf: -9.6, xb: -17.0, y: 0, parts: [[-46, -9.2], [1.2, 46]], alleys: [[-31.0, -29.2], [23.6, 25.4]], to: 'lane' },
  B: { xf: -20.7, xb: -28.55, y: 3.4, parts: [[-43, -9.2], [1.2, 43]], alleys: [[-23.4, -21.7], [17.6, 19.3]], to: 'terrace' },
  C: { xf: -40.2, xb: -47.6, y: 9.6, parts: [[-35, -9.2], [1.2, 33]], alleys: [[-20.6, -18.9]], to: 'upper' },
  D: { xf: -51.2, xb: -58.75, y: 14.4, parts: [[-31, -9.2], [1.2, 27]], alleys: [[12.2, 13.9]], to: 'square' },
};
/* those that are somebody's in particular: [row, from, to, id, storeys] */
const OWN = [['A', -46, -41.4, 'master'], ['A', -41.4, -37.2, 'radio'], ['A', -14.0, -9.2, 'builder'], ['A', 1.2, 7.0, 'bakery'], ['B', 1.2, 6.2, 'barber'], ['C', -18.9, -9.2, 'school'], ['C', 1.2, 8.4, 'cafe']];
export const INSIDE = { bakery: 4.9, school: 6.0, barber: 4.2 } /* how far in one can go */;
/* how high a roof may be there, so that nobody's view of the harbour, or of the Hall, is taken away: the town lies open along the stair, like a book */
const TOPS = { A: q => 7.9 + (q - 5) * .20 + 2.6 * ss(14, 34, q), B: q => 9.5 + Math.max(0, q - 9) * .19 + 1.4 * ss(18, 34, q), C: q => 16.4 + Math.max(0, q - 7) * .30, D: q => 18.0 + Math.max(0, q - 9) * .22 + 2.2 * ss(17, 30, q) };
export const HOUSES = (() => {
  const r = dice(4711), out = []; for (const [row, R] of Object.entries(ROWS)) for (const [a, b] of R.parts) { const cuts = [...OWN.filter(o => o[0] === row && o[1] >= a - .1 && o[2] <= b + .1).map(o => [o[1], o[2], o[3]]), ...R.alleys.filter(q => q[0] > a && q[1] < b).map(q => [q[0], q[1], null])].sort((p, q) => p[0] - q[0]); let z = a; const fill = to => { const L = to - z; if (L < .5) { z = to; return; } const n = Math.max(1, Math.round(L / 4.45)), w = Array.from({ length: n }, () => r(.84, 1.2)), s = w.reduce((p, q) => p + q, 0); for (const q of w) { const l = q / s * L; add(row, z, z + l); z += l; } z = to; };
    const add = (row, z0, z1, id) => { const q = Math.abs((z0 + z1) / 2 - SZ), top = TOPS[row](q) * 1 - r(0, id ? .4 : 1.7) * (q > 12 ? 1 : .3), w = z1 - z0, y = R.y, all = top - y, side = r() < .24 && !id && q > 10, rise = Math.max(.8, Math.min(all - 2.75, side ? Math.min(all * .34, r(1.9, 2.6)) : Math.min(all * .42, w * r(.56, .78)))); out.push({ i: out.length, id: id || null, row, z0, z1, y, xf: R.xf, xb: R.xb, eave: all - rise, rise, side, off: (r() < .5 ? -1 : 1) * r(.10, .24) * w, lean: id && INSIDE[id] ? 0 : (r() < .5 ? -1 : 1) * r(.006, .026), c: Math.floor(r(10)), t: Math.floor(r(8)), rc: Math.floor(r(5)), board: r() < .30, seed: Math.floor(r(1e6)), chimney: r() < .72 ? r(-.3, .3) : null, hoist: r() < .34, jet: r() < .4 && !id ? .32 : 0 }); };
    for (const [p, q, id] of cuts) { fill(p); if (id) { add(row, p, q, id); } z = q; } fill(b); } return out; })();
export const houseAt = id => HOUSES.find(h => h.id === id);

/* ---- the crater. Shelves all the way round, like those in a larder, and then rock ---- */
export const SHELF = { s: 8.6, d: 10.4, h: 5.2, n: 8, y0: .5, w: 6.4 };
export const polar = (x, z) => { const dx = LAKE.x - x, dz = z - LAKE.z; return [H(dx, dz) - LAKE.r, Math.atan2(dz, dx)]; } /* how far inland, and the bearing from the middle: 0 is the quay, + is south */, unpolar = (s, a) => [LAKE.x - (LAKE.r + s) * Math.cos(a), LAKE.z + (LAKE.r + s) * Math.sin(a)];
/* how many shelves have houses on them at that bearing: on the far side only a few, and gardens on the rest */
export const shelves = a => { const b = Math.abs(a); return b < 1.25 ? 8 : b < 1.9 ? Math.round(mix(8, 4, (b - 1.25) / .65)) : Math.round(1.2 + 4.6 * n2(a * 2.6 + 9, 3)); };
const saddle = a => ss(.40, .13, Math.abs(a + .01)); // behind the Hall the rim is low, and there the great world looks over it
export const RIM = a => 126 + 22 * (n2(a * 2.6 + 40, 1.5) - .3) + 30 * saddle(a);
export const CREST = a => mix(72 + 34 * fbm(a * 3.1 + 20, 7.7, 4) + 15 * Math.abs(fbm(a * 9 + 3, 1.7, 3) - .5), 37 + 9 * fbm(a * 14 + 3, 2.7, 3), saddle(a));
export const land = (x, z) => { const [s, a] = polar(x, z); return landAt(s, a, x, z); };
const ridged = (x, z) => { let a = .5, s = 0; for (let i = 0; i < 4; i++) { const n = 1 - Math.abs(n2(x, z) * 2 - 1); s += a * n * n; x = x * 2.03 + 7.1; z = z * 2.03 + 3.3; a *= .5; } return s; };
export const landAt = (s, a, x, z) => {
  if (s < 0) return Math.max(-9, -2.2 + s * .55); const n = SHELF.n, k = Math.floor((s - SHELF.s) / SHELF.d), f = s - SHELF.s - k * SHELF.d, end = SHELF.s + n * SHELF.d; let y;
  if (s < SHELF.s) y = SHELF.y0; else if (s < end) y = SHELF.y0 + (k + 1) * SHELF.h + Math.max(0, f - SHELF.w) * .20; else y = SHELF.y0 + n * SHELF.h; const up = ss(end - 2, RIM(a), s); if (s > end - 2) { const r = ridged(x * .026 + 3, z * .026) - .42, q = ridged(x * .085 + 9, z * .085) - .42; y = mix(y, CREST(a), Math.pow(up, 1.15)) + (r * 30 + q * 9) * Math.sin(PI * cl(up * .84 + .06)); } if (s > RIM(a)) y = CREST(a) - (s - RIM(a)) * .8 + (ridged(x * .06, z * .06) - .4) * 8;
  /* the town's own hill, and the ground that was levelled for the Hall */
  const q = H(x - HALLAT.x, z - HALLAT.z), t = Math.max(ss(66, 51, q), x > -75 ? ss(56, 48, Math.abs(z)) * ss(4, -2, x) : 0); if (t > 0) { const d = -x; let h = d < 17 ? -1.5 : d < 28.8 ? 2.0 : d < 47.6 ? 8.2 : d < 59 ? 13.0 : 17.6; if (Math.abs(z - SZ) < SW / 2 + 5 && d < 63) h = Math.min(h, step(x) - 2.4); y = mix(y, h, t); } return y; };

export const LIGHT = { x: 15.2, z: -50.2, r: 1.45, y: 6.9 }, MOLE = { x0: -2.4, x1: 17.6, z0: -52.3, z1: -48.2 }, BELL = [-7.9, -14.9], CRANES = [[-5.0, -25.2], [-5.0, 27.6]], GLASS = [11.0, -49.15], BOLLARDS = [[-4.4, -45.9], [-1.0, -34.6], [-1.0, -19.9], [-1.0, -8.8], [-1.0, 9.4], [-1.0, 24.2], [-1.0, 41.6]];
/* ---- what one leans on. a, b: from where to where; f: which way one looks; who: whose places they are, from a to b; at a free one there is a plate with nothing on it ---- */
export const RH = 1.17 /* a hand's breadth higher than one expects */, E = PI / 2 /* somebody who looks out over the lake */, S = 0, N = PI, W_ = -PI / 2;
export const RAILS = [
  { id: 'q1', a: [-.42, -44.6], b: [-.42, -35.8], y: 0, f: E, who: ['J. Tarrow', 'E. Tarrow', 'O. Pell', 'The other Pell', 'S. Adeyinka', 'R. Vance', 'Mrs. Vance'] },
  { id: 'q2', a: [-.42, -31.4], b: [-.42, -20.4], y: 0, f: E, who: ['M. Castellane', 'B. Orme', 'Orme (Sundays)', 'K. Whitlow', 'P. Whitlow', 'H. Sunday', 'L. Ferreira', 'A. Quist', 'Quist’s brother'] },
  { id: 'q3', a: [-.42, -18.4], b: [-.42, -10.6], y: 0, f: E, who: ['A. Holme', 'A. Holme', null, 'I. Brandt', 'I. Brandt', 'T. Bellamy'] },
  { id: 'mole', a: [2.6, -48.7], b: [9.8, -48.7], y: 0, f: S, who: ['For anybody', 'For anybody', 'For anybody', 'For two', 'For anybody', 'W. Ashe, in fog'] },
  { id: 't1', a: [-29.3, -33.6], b: [-29.3, -9.3], y: 9.6, f: E, who: ['D. Lunt', 'C. Achebe', 'V. Moss', 'V. Moss', 'G. Harrow', 'N. Ito', 'F. Bright', 'Bright, F. (the elder)', 'S. Okonjo', 'E. Rask', 'Rask’s aunt', 'J. Lindgren', 'Z. Karim', 'P. Dove', 'M. Dove', 'B. Hale', 'T. Hale', 'C. Wren', 'L. Vaughn'] },
  { id: 't2', a: [-29.3, 1.4], b: [-29.3, 31.6], y: 9.6, f: E, who: ['Your rail', 'Table for one', 'Table for one', 'Table for two', 'U. Sorel', 'U. Sorel', 'I. Penny', 'H. Marsh', 'Marsh, his hat', 'O. Teague', 'R. Amadi', 'K. Amadi', 'E. Boyle', 'S. Lark', 'T. Lark', 'M. Gant', 'A. Ivers', 'J. Ivers', 'P. Noakes', 'F. Coyle'] },
  { id: 's1', a: [-59.6, -25.4], b: [-59.6, -9.3], y: 19, f: E, who: ['P. Okoro', 'P. Okoro', 'T. Oyelowo', 'E. Fenwick-Osei', 'First class', 'First class', 'Second class', 'Second class', 'Third class', 'With elbows', 'Without elbows', 'Beginners'] },
  { id: 's2', a: [-59.6, 1.4], b: [-59.6, 17.4], y: 19, f: E, who: ['For the view', 'For the view', 'For the view', 'G. Lamb', 'Y. Lamb', 'C. Stile', 'N. Stile', 'Band', 'Band', 'Band', 'Band (drum)', 'B. Rowe'] },
];
const HANDS = [[.23, RH + .035, .36], [-.21, RH + .035, .37]], spot = (x, z, up, face, o = {}) => ({ at: [+x.toFixed(3), +z.toFixed(3)], up, face, pose: 'stand', hands: HANDS, ...o });
export const PLACES = (() => {
  const P = {}; for (const r of RAILS) { const n = r.who.length; r.who.forEach((w, i) => { const u = (i + .5) / n, x = mix(r.a[0], r.b[0], u), z = mix(r.a[1], r.b[1], u); P[r.id + '.' + i] = { ...spot(x - Math.sin(r.f) * .40, z - Math.cos(r.f) * .40, r.y, r.f), rail: r.id, who: w }; }); }
  /* by name */ const as = (id, k) => { P[id] = { ...P[k], as: k }; }; as('ansgar', 'q3.1'); as('free', 'q3.2'); as('ifeoma', 'q3.3'); as('nan', 's1.0'); as('tamsin', 's1.2'); as('fenwick', 's1.3'); as('lisbet', 't1.18'); as('corin', 't1.1'); as('yours', 't2.0'); as('dario', 't1.0');
  const st = (id, x, z, up, face, o) => { P[id] = { at: [x, z], up, face, pose: 'stand', ...o }; };
  /* where one is met, at the plank: a half circle, everybody looking at the ship */ const pz = PLANK.z; for (let i = 0; i < 13; i++) { const a = mix(-1.28, 1.28, i / 12), r = i % 2 ? 4.6 : 5.5; st('meet.' + i, -.4 - Math.cos(a) * r, pz + Math.sin(a) * r, 0, Math.atan2(Math.cos(a) * r, -Math.sin(a) * r)); } st('hello', -3.1, pz - .35, 0, E - .1); st('hello2', -3.3, pz + .65, 0, E + .2); st('hello3', -3.6, pz - 1.45, 0, E - .35);
  /* the quay, full: rows behind the rail, as far as the houses */ let k = 0; const r = dice(99), posts = [[-1.35, -43.6], [-1.35, -33.6], [-1.35, -19.4], [-1.35, -9.9], [-4.9, 11.2], [-4.9, 21.6], [-4.9, 32.4], [-4.9, 43.2]], inWay = (x, z) => CRANES.some(c => H(x - c[0], z - c[1]) < 1.75) || posts.some(c => H(x - c[0], z - c[1]) < .50) || BOLLARDS.some(c => H(x - c[0], z - c[1]) < .62); for (let z = -44; z < 45; z += 1.15) for (let j = 0; j < 4; j++) { const x = -1.9 - j * 1.35 + r(-.28, .28), q = z + r(-.3, .3) + (j % 2) * .5; if (H(x + .4, q - pz) < 6.4 || q > SZ0 - 1.4 && q < SZ1 + 1.2 && x < -6.4 || inWay(x, q)) continue; st('quay.' + k++, x, q, 0, Math.atan2(4 - x, pz - 2 - q)); }
  /* the stair, both sides of it, one to a step and a half: whoever hands something up faces the one below and then the one above */ for (let i = 0; i < 62; i++) { const x = SX0 - SRUN * (1.5 + i * 1.5); for (const s of [-1, 1]) st('stair.' + (s < 0 ? 'n' : 's') + i, +x.toFixed(3), +(SZ + s * 1.15).toFixed(3), +step(x).toFixed(3), s < 0 ? S : N); }
  /* against the wall of the stair, with one elbow on it */ for (let i = 0; i < 24; i++) { const x = SX0 - SRUN * (3.5 + i * 3.7), s = i % 2 ? 1 : -1; if (OFFS.some(o => x > o[1] - .6 && x < o[2] + .6)) continue; st('wall.' + i, +x.toFixed(3), +(SZ + s * (SW / 2 - .52)).toFixed(3), +step(x).toFixed(3), s < 0 ? .6 : PI - .6); }
  /* before the Hall */ k = 0; for (let x = DOORS.x + 1.8; x < -63; x += 1.4) for (let z = -15.5; z < 8.5; z += 1.3) if (Math.abs(z - DOORS.z) > 2.2 && !(Math.abs(Math.abs(z - DOORS.z) - 4.04) < 1.1 && x < DOORS.x + 4.4)) st('square.' + k++, +(x + r(-.25, .25)).toFixed(3), +(z + r(-.25, .25)).toFixed(3), 19, W_ + Math.atan2(z - DOORS.z, x - DOORS.x + 2) * .8); st('doorN', DOORS.x + 1.5, DOORS.z - 3.4, 19, E); st('doorS', DOORS.x + 1.5, DOORS.z + 3.4, 19, E);
  /* in the lane, in the shops, at the crane */ st('baker', -13.35, 3.9, 0, E); st('counter', -11.7, 3.2, 0, W_); st('barber', -23.4, 4.6, 3.4, E); st('teacher', -43.9, -14.0, 9.6, E); st('pupil', -42.0, -12.0, 9.6, -2.2); st('cafe', -39.2, 6.4, 9.6, E); st('crane', -5.6, -26.9, 0, .4); st('glass', 10.5, -49.65, 0, .785); st('lane.0', -18.0, -26.5, 3.4, S + .3); st('lane.1', -19.7, -25.6, 3.4, N + .3); st('lane.2', -18.6, 12.2, 3.4, S); st('lane.3', -19.4, 21.8, 3.4, N); st('bell', -6.6, -11.9, 0, E); st('window', -8.6, -11.6, 0, W_); return P; })();

/* ---- lamps. w: when it is lit, k: how bright, r: how far. kind: post, wall (its bracket points along f), stair, porch, string (small ones on a line), far (across the water: only to be looked at) ---- */
const WARM = [1, .60, .28], AMB = [1, .52, .20];
/* somebody goes round with a light on a pole, eight times in an evening: those that are always on, and then seven rounds, each a little further up the hill */ export const ROUNDS = [-1, .10, .19, .31, .43, .56, .72, .88];
export const LAMPS = (() => {
  const L = [], add = (kind, x, y, z, w, k, r, o = {}) => { let q = 0; if (w > .02) { q = 1; for (let i = 2; i < 8; i++) if (Math.abs(ROUNDS[i] - w) < Math.abs(ROUNDS[q] - w)) q = i; } L.push({ kind, p: [x, y, z], c: o.c || WARM, round: q, w: q ? ROUNDS[q] + .010 * ((L.length * .618) % 1) - .004 : -1, k, r, f: o.f ?? 0, ...o }); };
  for (const [i, z] of [-43.6, -33.6, -19.4, -9.9, 11.2, 21.6, 32.4, 43.2].entries()) add('post', i < 4 ? -1.35 : -4.9, 3.75, z, .04 + i * .028, 11, 9.5);
  /* along the stair, from its foot to its head: they are lit in that order */ for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const x = SX0 - SRUN * (5 + i * 10.6); if (OFFS.some(o => x > o[1] - .5 && x < o[2] + .5) || x < -28.4 && x > -34.4 /* there its head would sit on the wall of the terrace */) continue; add('stair', x, step(x) + 3.15, SZ + s * (SW / 2 + .26), .34 + i * .047 + (s > 0 ? .02 : 0), 8, 7.5, { s }); }
  const r = dice(31); for (const h of HOUSES) { const w = h.z1 - h.z0, at = Math.min(h.z1 - .5, h.z0 + w * (h.off > 0 ? .20 : .80)); const doorLamp = h.row === 'A' ? h.i % 2 === 0 || h.id : h.row === 'B' ? h.i % 2 === 1 || h.id : h.i % 3 === 0 || h.id; if (doorLamp) add('wall', h.xf + .42, h.y + 3.02, at, r(.05, .46) + (h.row === 'D' ? .2 : 0), 6.5, 6.8, { f: E, h: h.i }); if (h.row === 'A' && h.i % 3 === 1) add('wall', h.xb - .42, LV.lane.y + 2.9, mix(h.z0, h.z1, .5), r(.18, .42), 5.5, 6.2, { f: W_ }); if (h.row === 'C' && h.i % 3 === 1) add('wall', h.xb - .40, LV.upper.y + 2.8, mix(h.z0, h.z1, .5), r(.3, .6), 5, 6, { f: W_ }); }
  for (const z of [-30.5, -21, -12.2, 4.2, 13, 22, 30.4]) add('post', -30.4, LV.terrace.y + 3.5, z, .26 + Math.abs(z - SZ) * .006, 9, 9);
  for (const z of [-23.6, -15.4, 7.4, 15.6]) add('post', -61.4, 19 + 3.75, z, .74 + Math.abs(z) * .003, 10, 10); for (const s of [-1, 1]) { add('porch', DOORS.x + 1.05, 19 + 4.3, DOORS.z + s * 4.1, .31, 17, 13, { c: AMB }); add('porch', DOORS.x - 3.3, 19 + 4.0, DOORS.z + s * 15.4, .90, 12, 11, { c: AMB }); }
  /* inside */ const inb = { bakery: [-15.6, -9.5, .6, 7.6], barber: [-26, -20.6, .6, 6.8], school: [-47.6, -40.1, -19.6, -8.6] }; add('in', -11.6, 2.45, 4.6, 0, 8, 5.6, { box: inb.bakery }); add('in', -13.7, 2.45, 2.5, 0, 5, 4.4, { c: AMB, box: inb.bakery }); add('in', -22.7, 3.4 + 2.5, 3.5, 0, 8.5, 5.4, { box: inb.barber }); add('in', -42.6, 9.6 + 2.8, -11.6, 0, 9, 6.0, { box: inb.school }); add('in', -43.4, 9.6 + 2.8, -16.4, 0, 9, 6.0, { box: inb.school });
  add('mole', 4.0, 3.1, -51.4, .10, 7, 8); return L; })();
/* small paper lamps on lines, put up for this evening, from the houses to whatever would hold the other end: [from, to, how many] */
export const STRINGS = [[[-9.45, 5.3, -41.0], [-1.35, 4.5, -43.6], 8], [[-9.45, 5.6, -35.6], [-1.35, 4.5, -33.6], 8], [[-9.45, 5.4, -24.2], [-1.35, 4.5, -19.4], 9], [[-9.45, 4.5, -9.6], [-1.35, 4.5, -9.9], 8], [[-9.45, 4.6, 7.4], [-4.9, 4.5, 11.2], 6], [[-9.45, 5.7, 18.2], [-4.9, 4.5, 21.6], 6], [[-9.45, 6.0, 29.6], [-4.9, 4.5, 32.4], 6], [[-1.35, 4.5, -43.6], [-1.35, 4.5, -33.6], 9], [[-1.35, 4.5, -19.4], [-1.35, 4.5, -9.9], 9], [[-40.1, 12.8, 6.2], [-30.4, 14.0, 4.2], 9], [[-40.1, 13.2, 11.4], [-30.4, 14.0, 13], 9], [[-40.1, 13.0, -12.6], [-30.4, 14.0, -12.2], 9]];
export const bulbs = () => STRINGS.flatMap(([a, b, n], i) => Array.from({ length: n }, (_, j) => { const u = (j + .5) / n; return { p: [mix(a[0], b[0], u), mix(a[1], b[1], u) - .62 * 4 * u * (1 - u) - .13, mix(a[2], b[2], u)], w: .43 + .006 * ((i * 5 + j) % 7) / 7 - .004, c: [[1, .62, .28], [1, .50, .30], [.98, .74, .42], [.62, .82, .66], [1, .42, .30]][(i * 3 + j) % 5] }; }));
/* the big slow world over the roof of the Hall: which way, how large (radians), and which way the light comes from: from its brighter side */
const dir = (az, el) => { const a = az * PI / 180, e = el * PI / 180; return [-Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)]; };
export const DOORSAT = DOORS;
export const WORLD = { d: dir(8, 22), r: .41, light: dir(27, 30) };
