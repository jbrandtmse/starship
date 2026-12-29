// Where everything is in the kitchen garden, seen by somebody four centimetres tall: the soil, the boards round the bed, the paths, the flower pot on its side, and the way the snail goes.
// Numbers only: the pictures, the feet, the snail and the tests all ask here, so that none of them can disagree. One metre in here is two and a half centimetres of garden.
import { mix, clamp, sst, n2, f2 } from './holo-lib.js';
const PI = Math.PI, exp = Math.exp, hyp = Math.hypot;

export const ARCH = { x: 0, z: 11, ry: 0 }, SUN = [-.47, .66, -.60];
/* the raised bed: soil inside, boards round it with their tops at TOP, and twelve metres down to the gravel outside */
export const BED = { x0: -23, x1: 23, z0: -19, z1: 17, w: 1.45 }, TOP = 1.0, DOWN = -12;
/* strawberries: where each plant comes out of the ground, and how large it is. Chard: two rows, and one walks between them */
export const BERRY = [[-7.8, 5.2, 1.0, .3], [-14.6, -2.6, 1.08, 2.1], [-16.4, 9.6, .95, 4.0], [-6.4, -4.6, .92, 5.2]];
export const CHARD = [[8.7, 6.6, 0, .2], [16.6, 7.2, 1, 3.3], [8.9, .4, 2, .7], [16.7, .8, 0, 2.7], [9.3, -5.2, 1, 1.2, .66], [17.0, -5.6, 2, 2.4]];
export const CANES = [[-4.5, -8.6, 10.6, .02], [4.7, -9.6, 11.8, -.03]], WEB = { r: 3.75, y: 5.15 };
export const PEGS = [[-4.9, 8.0], [6.3, 6.2]], ROPE = .085;
export const LABEL = [-3.35, 8.9, .34], TROWEL = [-18.6, -12.4], BRICK = { x: -9.4, z: -16.3, ry: .10, w: 8.6, d: 4.1, y: .56 }, WEED = [4.72, 1.50], THIMBLE = [4.75, 3.75], NAIL = [-2.9, -2.6], PEBBLES = [[-20.5, 3.4, 1.5], [3.9, -14.9, 1.25], [21.2, 11.6, 1.7], [-1.7, -14.6, .62], [21.0, -9.0, 1.3], [5.7, 11.9, .75], [-20.8, -8.2, .95]];

/* ---- the pot. It lies with its foot in the soil and its mouth towards the middle of the bed: B the middle of its foot, M the middle of its mouth */
export const POT = (() => { const B = [15.7, -.35, -13.9], M = [9.5, 2.15, -9.3], d = B.map((v, i) => M[i] - v), L = hyp(...d), a = d.map(v => v / L), u = [-a[0] * a[1], 1 - a[1] * a[1], -a[2] * a[1]], l = hyp(...u), U = u.map(v => v / l), S = [a[1] * U[2] - a[2] * U[1], a[2] * U[0] - a[0] * U[2], a[0] * U[1] - a[1] * U[0]]; return { B, M, L, a, U, S, r0: 2.5, r1: 3.55, rim: 3.95, collar: 1.75, t: .40 }; })();
/* radius outside, s metres from the foot */
export const potR = s => s > POT.L - POT.collar ? POT.rim : mix(POT.r0, POT.r1, clamp(s / POT.L));
/* a point of its outside: s along it, f round it (0: the top; positive: the side away from the chard... see S), o outwards */
export const potAt = (s, f, o = 0, r = potR(s)) => { const c = Math.cos(f) * (r + o), n = Math.sin(f) * (r + o), { B, a, U, S } = POT; return [0, 1, 2].map(i => B[i] + a[i] * s + U[i] * c + S[i] * n); };
/* the place in the pot's own terms: [s along, across, up, distance from its axis] */
export const potIn = (x, y, z) => { const { B, a, U, S } = POT, q = [x - B[0], y - B[1], z - B[2]], d = v => q[0] * v[0] + q[1] * v[1] + q[2] * v[2], s = d(a), w = d(S), u = d(U); return [s, w, u, hyp(w, u)]; };
/* how high its back is over (x, z), or -99 beside it */
export const potTop = (x, z, rad = potR) => { let y = 9, s, w, u; for (let i = 0; i < 7; i++) { [s, w, u] = potIn(x, y, z); const r = rad(s); if (Math.abs(w) > r * .97) return -99; const e = u - Math.sqrt(r * r - w * w); y -= e / POT.U[1] * .97; } return s > .2 && s < POT.L ? y : -99; };
/* for feet the thick lip begins a little earlier, so that one steps up on to it and does not have to climb */
export const footTop = (x, z) => potTop(x, z, s => mix(mix(POT.r0, POT.r1, clamp(s / POT.L)), POT.rim, sst(POT.L - POT.collar - .75, POT.L - POT.collar + .05, s)));

/* ---- paths, as rows of points: soil that has been walked on */
const WAYS = [[[0, 15.4], [0, 11], [.3, 7.6], [-.1, 3.4], [.6, -.8], [.5, -4.6], [.3, -7]], [[-.1, 3.4], [-3.6, .4], [-8.4, .1], [-11.6, 2.8], [-12.4, 7.2], [-9.4, 10.9], [-4.6, 11.4], [0, 11]], [[-8.4, .1], [-10.2, -4.4], [-9.2, -9.6], [-9.4, -14.2]], [[-9.2, -9.6], [-4.6, -12.2], [1.0, -12.6], [6.6, -13.4], [9.6, -16.6], [14.6, -17.2], [18.6, -14.4]], [[0, 11], [6, 10.6], [12.4, 10.6], [12.7, 5], [12.8, -1], [12.2, -5.0], [8.4, -6.8], [3.6, -4.6], [.6, -2.6]], [[8.4, -6.8], [9.6, -9.2], [12.4, -11.5]], [[-12.4, 7.2], [-19, 5.6], [-19.6, -1.2], [-17.6, -8.0], [-12.8, -11.0], [-9.2, -9.6]]];
export const smooth = (P, n = 8, closed) => { const O = [], m = P.length, g = i => closed ? P[(i + m) % m] : P[Math.min(m - 1, Math.max(0, i))]; for (let i = 0; i < (closed ? m : m - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; O.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); } } if (!closed) O.push(P.at(-1)); return O; };
const PTS = WAYS.map(w => smooth(w, 7)).flat();
/* metres to the middle of the nearest path, from a table: asked for some hundred thousand times while the ground is made */
const PN = 97, PM = 81, PD = new Float32Array(PN * PM); for (let j = 0; j < PM; j++) for (let i = 0; i < PN; i++) { const x = -24 + i * .5, z = -20 + j * .5; let d = 1e9; for (const p of PTS) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - z) ** 2); PD[j * PN + i] = Math.sqrt(d); }
export const pathD = (x, z) => { const a = clamp((x + 24) * 2, 0, PN - 1.001), b = clamp((z + 20) * 2, 0, PM - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * PN + i; return mix(mix(PD[k], PD[k + 1], u), mix(PD[k + PN], PD[k + PN + 1], u), v); };

const hill = (x, z, cx, cz, r, h) => h * exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
const BC = Math.cos(BRICK.ry), BS = Math.sin(BRICK.ry), inBrick = (x, z) => { const dx = x - BRICK.x, dz = z - BRICK.z; return [dx * BC - dz * BS, dx * BS + dz * BC]; };
/* the soil */
export const H = (x, z) => {
  const p = pathD(x, z), off = sst(.5, 2.6, p); let h = .62 * (f2(x * .085 + 3, z * .085 + 8, 2) - .38) + off * .46 * (f2(x * .34 + 40, z * .34, 3) - .40) + (.05 + .10 * off) * (n2(x * 1.5 + 9, z * 1.5) - .5) - .10 * (1 - off);
  for (const [cx, cz, s] of BERRY) h += hill(x, z, cx, cz, 2.6, .55 * s); for (const [cx, cz] of CHARD) h += hill(x, z, cx, cz, 2.1, .38);
  h += hill(x, z, 17.4, -14.9, 3.5, 2.75) + hill(x, z, 20.6, -17.4, 4, .9) + hill(x, z, -20.5, 15, 5, .7) + hill(x, z, ...TROWEL, 2.6, .75) + .35 * sst(-14, -18.5, z) * sst(2, -4, x) + .5 * sst(1.8, .2, Math.min(x - BED.x0, BED.x1 - x, z - BED.z0, BED.z1 - z)) * n2(x * .4, z * .4 + 5);
  { const [u, v] = inBrick(x, z), e = hyp(Math.max(0, Math.abs(u) - BRICK.w / 2), Math.max(0, Math.abs(v) - BRICK.d / 2)); h = mix(h, Math.min(h, BRICK.y - .22) , sst(.5, 0, e)); h = Math.max(h, (BRICK.y - .34) * sst(3.4, .2, e)); } // earth drawn up to the brick, so that it is one step and not a climb
  { const [s, w] = potIn(x, .6, z), k = sst(1.2, -.4, Math.max(Math.abs(w) - 2.6, s - POT.L - .6, 1.0 - s)); h = mix(h, .06 + .10 * (n2(x * 1.3, z * 1.3) - .5) + .55 * sst(3.2, 1.2, s), k); } // what has spilled into the pot lies level
  return mix(h, 0, 1 - sst(1.5, 3.4, hyp(x - ARCH.x, z - ARCH.z))); };
export const slope = (x, z, e = .12) => { const a = H(x - e, z) - H(x + e, z), b = H(x, z - e) - H(x, z + e), l = hyp(a, 2 * e, b); return [a / l, 2 * e / l, b / l]; };
/* where one can stand on the soil */
const thick = (x, z) => BERRY.some(b => hyp(b[0] - x, b[1] - z) < 1.75) || CHARD.some(b => hyp(b[0] - x, b[1] - z) < 1.55);
export const soil = (x, z) => { if (x < BED.x0 + .35 || x > BED.x1 - .35 || z < BED.z0 + .3 || z > BED.z1 - .35 || thick(x, z)) return false; { const p = potTop(x, z); if (p > -9 && H(x, z) > p - .12) return true; } /* the heap, where it covers the foot of the pot */ const h = H(x, z); for (const y of [.4, 1.0, 1.7]) { const [s, , , r] = potIn(x, h + y, z); if (s > -.35 && s < POT.L + .3) { const R = potR(clamp(s, 0, POT.L)); if (r > R - POT.t - .42 && r < R + .32) return false; if (r <= R && s < 1.0) return false; } } const [u, v] = inBrick(x, z); return Math.abs(u) > BRICK.w / 2 - .1 || Math.abs(v) > BRICK.d / 2 - .1; };
export const onBrick = (x, z) => { const [u, v] = inBrick(x, z); return Math.abs(u) < BRICK.w / 2 - .12 && Math.abs(v) < BRICK.d / 2 - .05; };
export const brickTop = (x, z) => { const [u, v] = inBrick(x, z); return BRICK.y + .07 * (n2(u * 1.1 + 4, v * 1.1) - .3) * sst(2.05, 1.5, Math.abs(v)); };
/* the back of the pot, from the heap at its foot up to the rim: a walk with a view at the end */
export const onPot = (x, z) => { const y = footTop(x, z); if (y < -9 || y < H(x, z) - .4) return false; const [s, w] = potIn(x, y, z); return s > .22 && s < POT.L - .22 && Math.abs(w) < mix(1.35, 2.0, s / POT.L); };

/* ---- the snail's round: [x, z] on the soil, and [s, round] on the pot, which it goes up from behind and comes down by the side. Kept as a closed row of places with the way up at each, a hand's breadth apart */
const LEG = [[[15.6, -7.8], [13.7, -5.6], [12.9, -1.6], [12.7, 3.2], [12.4, 8.0], [9.8, 10.3], [6.0, 9.6], [2.9, 7.3], [.2, 5.0], [-2.3, 2.7], [-4.6, .8], [-7.6, -.1], [-10.1, -1.6], [-10.4, -5.4], [-10.9, -9.2], [-8.6, -12.2], [-4.4, -12.6], [-.4, -12.3], [3.6, -12.3], [6.8, -13.9], [9.6, -16.4], [13.6, -17.3], [17.2, -17.0], [18.6, -15.4], [17.3, -14.5]], [[.75, .0], [2.4, .0], [4.6, .02], [6.4, .05], [7.35, -.06], [7.42, -.32], [6.75, -.55], [5.2, -.70], [3.6, -.80], [2.3, -.88], [1.4, -.96]], [[17.5, -10.9], [17.4, -9.4]]];
export const TRACK = (() => { const Q = [], add = (p, n) => Q.push([...p, ...n]), put = (P, f) => smooth(P, 14).forEach(f);
  const soilP = p => add([p[0], H(p[0], p[1]), p[1]], slope(p[0], p[1], .5)), potP = p => { const c = potAt(p[0], p[1]), e = potAt(p[0], p[1], 1); add(c, e.map((v, i) => v - c[i])); };
  put(LEG[0], soilP); put(LEG[1], potP); put(LEG[2], soilP);
  // even steps along it, and every corner rounded over the length of a snail's neck
  const even = (A, st) => { const O = [], m = A.length; let L = 0; const D = A.map((p, i) => { const q = A[(i + 1) % m], d = hyp(q[0] - p[0], q[1] - p[1], q[2] - p[2]); L += d; return d; }), n = Math.round(L / st), h = L / n; let i = 0, a = 0; for (let k = 0; k < n; k++) { const s = k * h; while (a + D[i] < s && i < m - 1) a += D[i++]; const t = (s - a) / (D[i] || 1), p = A[i], q = A[(i + 1) % m]; O.push(p.map((v, c) => mix(v, q[c], t))); } return [O, L]; };
  let [A] = even(Q, .12); const n0 = A.length, soft = (w, from) => A.map((_, i) => { const o = [0, 0, 0, 0, 0, 0]; let W = 0; for (let j = -w; j <= w; j++) { const k = Math.cos(j / (w + 1) * PI / 2) ** 2, p = A[(i + j + n0) % n0]; W += k; for (let c = from; c < 6; c++) o[c] += p[c] * k; } for (let c = from; c < 6; c++) o[c] /= W; for (let c = 0; c < from; c++) o[c] = A[i][c]; return o; });
  A = soft(3, 0); A = soft(7, 3); const [B, L] = even(A, .12), n = B.length, p = new Float32Array(n * 3), u = new Float32Array(n * 3); B.forEach((q, i) => { const l = hyp(q[3], q[4], q[5]); for (let c = 0; c < 3; c++) { p[i * 3 + c] = q[c]; u[i * 3 + c] = q[3 + c] / l; } }); return { p, u, n, len: L, st: L / n }; })();
/* a place on it, d metres along: into out[0..5], the point and the way up */
export const onTrack = (d, o) => { const T = TRACK, f = ((d / T.st) % T.n + T.n) % T.n, i = Math.floor(f), t = f - i, a = i * 3, b = (i + 1) % T.n * 3; for (let c = 0; c < 3; c++) { o[c] = mix(T.p[a + c], T.p[b + c], t); o[3 + c] = mix(T.u[a + c], T.u[b + c], t); } return o; };
/* how near a place comes to the eye of whoever is riding: nothing may grow into their face */
const EYES = []; for (let i = 0; i < TRACK.n; i += 3) EYES.push(TRACK.p[i * 3] + TRACK.u[i * 3] * 1.42, TRACK.p[i * 3 + 1] + TRACK.u[i * 3 + 1] * 1.42 + .70, TRACK.p[i * 3 + 2] + TRACK.u[i * 3 + 2] * 1.42);
export const rideD = (x, y, z) => { let d = 1e9; for (let i = 0; i < EYES.length; i += 3) { const a = EYES[i] - x, b = EYES[i + 1] - y, c = EYES[i + 2] - z; d = Math.min(d, a * a + b * b + c * c); } return Math.sqrt(d); };
