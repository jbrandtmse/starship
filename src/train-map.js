// The country the slow train goes round: numbers only, no pictures. It is one real place, a basin among mountains with a frozen lake in it, and the line is one closed curve through it, so nothing has to be joined up or hidden: after seven minutes the train is simply back.
// The page, the tests and the tool that plants the trees all ask this file, so none of them can disagree.
//   u        metres along the line, 0 .. LEN; u = 0 is where the train stands at the halt. It runs towards larger u
//   x        metres to the side of it: + is the inside of the curve (the lake, the village), - the outside (forest, mountains, the halt)
//   y        metres over the rails. The floor of the carriages is FLOOR higher
//   at(u, x) the place on the map [X, Z]; near(X, Z) the other way round
//   ground(u, x) how high the snow lies there
//   pose(S)  where the train is when it has come S metres: it is thirty metres long and stiff, so it lies on the line like a ruler, with both its ends on the rails
import { n2, f2 } from './holo-lib.js';
export const FLOOR = 1.12, FRONT = 3, BACK_ = -25; // the points of the train that are kept on the rails, in its own frame (the visitor's z)
const { sin, cos, PI, hypot, abs, min, max, floor, atan2, sqrt, exp } = Math, TAU = PI * 2, sst = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
/* the line: nearly a circle, almost straight at the halt and bent most over the viaduct, so that one sees the arches one is standing on */
const rad = p => 419 * (1 + .030 * cos(2 * p) - .062 * cos(3 * p)), N = 8192, CUM = new Float64Array(N + 1);
{ let a = [0, rad(0)]; for (let i = 1; i <= N; i++) { const p = i / N * TAU, b = [rad(p) * sin(p), rad(p) * cos(p)]; CUM[i] = CUM[i - 1] + hypot(b[0] - a[0], b[1] - a[1]); a = b; } }
export const LEN = CUM[N], M = 2700, DU = LEN / M; // about a metre apart
export const PX = new Float64Array(M + 1), PZ = new Float64Array(M + 1), TH = new Float64Array(M + 1), PH = new Float64Array(M + 1);
{ let j = 0; for (let i = 0; i <= M; i++) { const s = i * DU; while (j < N - 1 && CUM[j + 1] < s) j++; const p = (j + (s - CUM[j]) / (CUM[j + 1] - CUM[j])) / N * TAU; PH[i] = p; PX[i] = rad(p) * sin(p); PZ[i] = rad(p) * cos(p); } let was = null; for (let i = 0; i <= M; i++) { const a = i === M ? 0 : i, b = (a + 1) % M, c = (a + M - 1) % M; let t = atan2(PX[b] - PX[c], PZ[b] - PZ[c]); if (was !== null) t = was + atan2(sin(t - was), cos(t - was)); TH[i] = was = t; } }
export const wrap = u => { u %= LEN; return u < 0 ? u + LEN : u; }, gap = (a, b) => { let d = (a - b) % LEN; if (d > LEN / 2) d -= LEN; if (d < -LEN / 2) d += LEN; return d; }; // gap: how far a is ahead of b, the short way
const look = (T, u) => { const q = wrap(u) / DU, i = min(M - 1, floor(q)), f = q - i; return T[i] + (T[i + 1] - T[i]) * f; };
export const heading = u => look(TH, u) + (u - wrap(u)) / LEN * (TH[M] - TH[0]);
export const at = (u, x = 0) => { const t = look(TH, u); return [look(PX, u) + cos(t) * x, look(PZ, u) - sin(t) * x]; };
export const near = (X, Z) => { let p = atan2(X, Z); if (p < 0) p += TAU; let a = 0, b = M; while (b - a > 1) { const m = a + b >> 1; if (PH[m] > p) b = m; else a = m; } let u = a * DU, x = 0; for (let i = 0; i < 7; i++) { const t = look(TH, u), dx = X - look(PX, u), dz = Z - look(PZ, u); x = dx * cos(t) - dz * sin(t); const k = (look(TH, u + 2) - look(TH, u - 2)) / 4; let e = (dx * sin(t) + dz * cos(t)) / max(.35, 1 - x * k * (abs(x) < 170 ? 1 : 0)); u += max(-60, min(60, e)); } return [wrap(u), x]; };
/* where the train lies when its zero is at S: [X, Z] of that zero, and the way it points */
export const pose = (S, o = {}) => { const a = at(S + BACK_), b = at(S + FRONT), l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; o.X = a[0] - dx * BACK_; o.Z = a[1] - dz * BACK_; o.th = atan2(dx, dz); return o; };

/* ---- what there is along the way, in the order one comes to it */
export const HALT = { u: 0, x: -1 }, CROSS = 905, OTHER = { from: 975, to: 1195, meet: 1092, x: -4.3, len: 78, v: .92 } /* the second track, on the outside, and the train that comes the other way: its place depends on ours and on nothing else */, VIA = [1228, 1408], TUN = [1486, 1752], ICEFALL = 1322, BOAT = 1935, FARM = 2238, ICE = -15.9 /* how low the lake lies */, POLES = 70 /* telegraph poles once round */, PLAT = [-1.95, -5.5, 4.4, -28.6, -.55] /* the platform, in the carriage's own frame while the train stands there: its edge and its back, its two ends, its height */;
export const inTunnel = u => u > TUN[0] && u < TUN[1];
export const loopX = u => OTHER.x * sst(OTHER.from - 26, OTHER.from + 34, u) * sst(OTHER.to + 26, OTHER.to - 34, u); // the second track leaves the first and comes back to it
export const poleX = u => { u = wrap(u); const v = sst(VIA[0] - 12, VIA[0], u) * sst(VIA[1] + 12, VIA[1], u), h = sst(62, 40, abs(gap(u, -12))); return mix(mix(-8.2 + loopX(u) * .9, -3.15, v), -15.5, h); }; // where the wires run: beside the line, behind the halt, and along the wall of the viaduct
const otherAt = S => OTHER.meet - gap(S, OTHER.meet) * OTHER.v; export { otherAt };
/* how high the land is on either side: metres from the line across, metres over the rails down; one row for each place where it changes its mind */
const IX = [0, 5, 12, 25, 45, 80, 130, 190], OX = [0, 5, 12, 25, 45, 80, 140, 260, 520];
const IN = [[0, -.9, -1.3, -2, -3.5, -8, -13, -17], [140, -.6, -.2, -.5, -2, -7, -13, -17], [300, -.2, .8, 1.5, .5, -5, -12, -17], [450, -1, -1.6, -2.5, -4, -8, -14.5, -17.5], [600, -1.2, -2, -3.4, -5.5, -9, -15, -17.5], [760, -1.2, -2, -3.2, -5, -8.5, -14.8, -17.5], [CROSS, -.7, -1.2, -2.4, -4.4, -8, -14, -17.5], [1060, -1.2, -1.8, -3, -5, -9, -15, -17.5], [1195, -1.2, -2, -4, -8, -13, -16, -17.5], [1318, -38, -38, -38, -37, -35.5, -15.9, -17.5], [1445, 1.5, 7, 14, 20, 16, -2, -15], [1500, 11, 15, 19, 21, 17, 2, -15], [1735, 11, 14, 17, 18, 11, -5, -17], [1775, -.9, -3, -9, -14, -16.5, -17.5, -17.5], [1950, -1, -3.5, -8, -13, -16.4, -17.5, -17.5], [2100, -1, -2.5, -6, -11, -15.6, -17.5, -17.5], [2250, -1.2, -1.8, -3.5, -7, -12, -16.5, -17.5], [2400, -1, -1.2, -2, -4, -9, -15, -17.5], [2530, -.6, -.5, -1, -3, -8, -13, -17]];
const OUT = [[0, -.9, -.9, -.7, 1.5, 9, 24, 60, 120], [140, 0, 1.5, 4, 8, 17, 34, 75, 140], [300, .8, 3, 7, 12, 22, 42, 85, 150], [450, -.3, 1, 3, 7, 15, 30, 65, 130], [600, -1, -1, -.6, .6, 4, 14, 45, 110], [760, -1, -1.2, -1, .2, 3, 11, 40, 105], [CROSS, -.7, -.8, -.4, .8, 4, 12, 42, 110], [1060, -1.2, -1.5, -1.5, -1, 1, 7, 30, 90], [1195, -1.2, -2, -3, -4, -4, -2, 15, 70], [1318, -39, -40, -42, -44, -46, -49, -46, -20], [1445, 1.5, 8, 20, 34, 58, 90, 130, 170], [1500, 12, 20, 32, 46, 70, 100, 140, 180], [1735, 12, 19, 28, 40, 60, 88, 125, 170], [1775, 1.6, 7, 15, 24, 42, 70, 110, 160], [1950, 1.5, 6, 13, 20, 35, 60, 100, 150], [2100, .5, 2.5, 6, 11, 22, 44, 85, 140], [2250, -1, -.8, .4, 3, 10, 26, 65, 125], [2400, -.8, -.3, 1, 4, 12, 28, 65, 125], [2530, -.4, .6, 2.5, 5.5, 13, 28, 65, 125]];
const hump = (a, b, c, d, t) => { const m1 = (c - a) / 2, m2 = (d - b) / 2, t2 = t * t, t3 = t2 * t; return b * (2 * t3 - 3 * t2 + 1) + m1 * (t3 - 2 * t2 + t) + c * (3 * t2 - 2 * t3) + m2 * (t3 - t2); };
const table = (T, X, u, a) => { const n = T.length; let i = n - 1; for (let j = 0; j < n; j++) if (T[j][0] <= u) i = j; const p = T[i], q = T[(i + 1) % n], w = q[0] - p[0] + (i === n - 1 ? LEN : 0), t = (u - p[0]) / w, s = t * t * (3 - 2 * t); let j = 1; while (j < X.length - 1 && X[j] < a) j++; const f = min(1.6, (a - X[j - 1]) / (X[j] - X[j - 1])), k = c => c < 1 ? mix(p[1], q[1], s) : c >= X.length ? mix(p[c - 1], q[c - 1], s) * 2 - mix(p[c - 2], q[c - 2], s) : mix(p[c], q[c], s); return hump(k(j - 2), k(j - 1), k(j), k(j + 1), min(1, f)) + (f > 1 ? (k(j) - k(j - 1)) * (f - 1) : 0); };
/* the gorge under the viaduct: walls that stand, not slopes */ const gorge = u => sst(VIA[0] - 4, VIA[0] + 34, u) * sst(VIA[1] + 4, VIA[1] - 34, u);
const smooth = (u, x) => table(x > 0 ? IN : OUT, x > 0 ? IX : OX, u, abs(x));
/* where the lake goes over the edge, and has stopped halfway down */
const cliff = (h, x) => x > 72 ? mix(-36, -15.75, sst(99.5, 105.5, x + 1.6 * sin(x * 1.3))) : h;
/* the road over the crossing: down from the village and off into the fields */
export const roadX = x => CROSS + 14 * sst(8, 70, x) * 2.2 - 10 * sst(-10, -90, x) + 3 * sin(x * .05);
export const ground = (u, x) => { u = wrap(u); const a = abs(x), g = gorge(u); let h; if (g > 0 && g < 1) { const lip = smooth(u < 1318 ? VIA[0] - 26 : VIA[1] + 34, x), bed = cliff(smooth(1318, x), x); h = mix(lip, bed, g); } else if (g === 1) h = cliff(smooth(u, x), x); else h = smooth(u, x);
  const [X, Z] = at(u, x), far = sst(8, 60, a), rough = (f2(X * .021 + 7, Z * .021 + 3, 4) - .5) * (2 + 10 * far + 16 * sst(70, 300, x < 0 ? a : 0)) + (n2(X * .22, Z * .22) - .5) * .34 * sst(3.4, 8, a); let k = x > 0 ? 1 - .92 * sst(95, 135, a) : 1; h += rough * k * sst(3.2, 14, a);
  if (h < ICE + 2.2 && x > 0 && g < .5) h = min(h, mix(ICE + 2.2, h, 1.35)); // a clear shore: the last slope is steeper than what leads to it
  { const d = abs(u - roadX(x)); if (a < 150 && d < 9) h = mix(h - .10 * sst(3.2, 1.2, d), h, sst(3, 9, d)); }
  // the bed the rails lie on: broken stone, a shoulder, a ditch drifted full. Over a tunnel and under a bridge there is none
  const t = inTunnel(u), bed = -.36 - .55 * sst(1.75, 3.3, a), lx = loopX(u), a2 = abs(x - lx), bed2 = -.36 - .55 * sst(1.75, 3.3, a2); if (!t && g < .02) { h = mix(bed, h, sst(2.7, 6.2, a)); if (lx < -2) h = max(h, mix(bed2, h, sst(2.7, 6.2, a2))); if (lx < -1 && x < 0 && x > lx) h = max(bed, bed2, -.62); }
  if (g > .5) { const d = river(u, x); if (d < 12) h -= 1.1 * sst(9, 4.5, d); }
  // the halt is levelled
  const q = abs(gap(u, -12)); if (q < 60 && x < 0 && a < 30) h = mix(mix(-.92, h, sst(17, 30, a)), h, sst(30, 60, q)); return h; };
/* the river at the bottom of the gorge: how far a place is from the middle of it, or 99 */
export const river = (u, x) => x < 92 && u > VIA[0] && u < VIA[1] ? abs(u - 1318 - 9 * sin(x * .035) - 4 * sin(x * .09)) : 99;
/* how thick the forest stands: 0 to 1 */
const WOOD = [[0, .35, .7], [70, .9, 1], [330, 1, 1], [440, .75, .9], [520, .25, .7], [600, .06, .25], [760, .05, .16], [CROSS, .04, .10], [1060, .05, .12], [1190, .35, .35], [1318, .5, .55], [1430, .7, .7], [1500, .6, .7], [1735, .6, .75], [1790, .16, .30], [1950, .10, .42], [2100, .25, .8], [2200, .22, .35], [2300, .2, .3], [2400, .5, .7], [2500, .85, 1]];
export const wood = (u, x) => { u = wrap(u); let i = WOOD.length - 1; for (let j = 0; j < WOOD.length; j++) if (WOOD[j][0] <= u) i = j; const p = WOOD[i], q = WOOD[(i + 1) % WOOD.length], t = (u - p[0]) / (q[0] - p[0] + (i === WOOD.length - 1 ? LEN : 0)), k = mix(p[x > 0 ? 1 : 2], q[x > 0 ? 1 : 2], t); return x > 0 ? k : mix(k, .92, sst(60, 130, -x)); };
/* the houses of the village: along the line, how far from it, which way they face, how large, what sort */
export const HOUSES = [[612, 44, .3, 1, 0], [640, 72, -.5, 1.1, 1], [655, 38, 1.4, .9, 2], [676, 88, .9, 1, 0], [688, 56, .1, 1.15, 1], [706, 104, -.3, .9, 2], [722, 66, 0, 1, 3] /* the church */, [738, 38, -.2, 1, 0], [752, 92, 1.8, 1, 1], [768, 52, .6, 1.05, 2], [790, 76, -.4, 1.1, 0], [806, 42, .2, .95, 1], [826, 96, .8, 1, 2], [838, 62, -1.2, 1.05, 0], [862, 46, .1, .9, 1], [874, 80, .5, 1, 2]];
/* lamps out in the snow that are strong enough to light what stands round them, and to throw light through the carriages: u, x, y, colour, strength */
export const LAMPS = [[-1.5, -4.75, 3.25, [1, .66, .32], 1], [-19.5, -4.75, 3.25, [1, .66, .32], 1], [CROSS - 4.6, 4.3, 3.0, [1, .60, .26], .9], [CROSS + 9, -7.4, 1.5, [1, .7, .36], .4], [BOAT, 42, -11.6, [1, .64, .30], .8], [FARM, -30, 3.2, [1, .70, .36], .8]];
