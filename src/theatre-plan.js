// Where everything is in the Small Theatre: numbers only, no pictures. The house, the instruments, the feet and the tests all ask here.
// You come in at the back of the stalls, at the top of the aisle; the stage lies ahead, towards -z. The floor falls away from you, 1.2 m in all.
import { TAU, PI } from './kit.js';
export const DROP = 1.2, Z0 = -.3, Z1 = -9.9, FRONT = -DROP; // the floor of the stalls: level behind Z0 and in front of Z1
export const floorY = z => z > Z0 ? 0 : z < Z1 ? -DROP : -DROP * (Z0 - z) / (Z0 - Z1);
export const STAGE = -.30, PIT = -.82, POD = -.52, EDGE = -13.35, PROS = -13.75, BACK = -21.9; // heights: the boards, the floor of the pit, the podium; then where the boards end, where the great frame stands, and the last wall
export const ROWS = 13, ROWZ = r => -9.22 + r * .78, LETTER = 'ABCDEFGHJKLMN', AISLE = .60, SEATW = .53; // row F is the sixth
export const T1 = 3.05, T2 = 5.45, TOP = 7.55; // floors of the two balconies, and the cornice under the painted sky
/* the horseshoe. a: half its width, b: how far back it reaches; straight sides from the great frame as far as zc, then round. Returns points with the way in towards the middle: { x, z, nx, nz, s } */
export function shoe(a, b, o = {}) { const zc = o.zc ?? -3.6, z0 = o.z0 ?? PROS, n = o.n ?? 44, m = o.m ?? 8, P = []; for (let i = 0; i < m; i++) P.push([-a, z0 + (zc - z0) * i / m]); for (let i = 0; i <= n; i++) { const t = PI * i / n; P.push([-Math.cos(t) * a, zc + Math.sin(t) * b]); } for (let i = m - 1; i >= 0; i--) P.push([a, z0 + (zc - z0) * i / m]); let s = 0; return P.map(([x, z], i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(P.length - 1, i + 1)], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; if (i) s += Math.hypot(x - P[i - 1][0], z - P[i - 1][1]); return { x, z, nx: dz / l, nz: -dx / l, s }; }); }
export const INNER = o => shoe(4.32, 4.25, o), OUTER = o => shoe(6.05, 7.55, o), WALL = o => shoe(4.92, 7.55, o); // the front of the balconies, the wall behind them, the wall of the stalls
/* the box one can go up to: its floor, and the stair behind the wall */
export const BOX = { y: .62, x0: -6.05, x1: -4.40, z0: -13.45, z1: -11.0 }, STAIR = { x0: -5.78, x1: -5.02, z0: -8.15, z1: -10.85, n: 10 };

/* who sits where. The orchestra stands round the podium in a half-circle, in four rows that rise, so that whoever conducts has all of them in front of their eyes: strings on a floor laid over the pit, woodwind behind them and higher, then the brass, and the drums on top.
   a: how many degrees to the side of straight ahead, r: how far from the podium, y: the floor; then what they are, how much higher than a player would hold it an instrument floats (lift), and how far it is turned from looking at the conductor (turn) */
export const PODIUM = { x: 0, z: -10.95 };
export const APRON = { y: -.56, r: 1.42, x: 4.38 }; // the floor over the pit: everything further from the podium than r
export const TIER = [{ y: 0, r0: 2.70, r1: 3.66, a0: -47, a1: 42, x: 2.75 }, { y: .30, r0: 3.66, r1: 4.76, a0: -33, a1: 33, x: 2.55 }, { y: .70, r0: 4.76, r1: 5.95, a0: -22, a1: 22, x: 2.2 }]; // three platforms on the stage, each a piece of a ring
const D = Math.PI / 180, S = (id, who, a, r, y, o = {}) => { const x = Math.sin(a * D) * r, z = PODIUM.z - Math.cos(a * D) * r; return { id, who, x, z, y, a, r, ry: Math.atan2(-x, PODIUM.z - z) + (o.turn || 0), lift: 0, ...o }; }, [T_2, T_3, T_4] = TIER.map(t => t.y);
export const SEATS = [
  S('v1a', 'v1', -12.5, 2.08, APRON.y, { kind: 'violin', lift: .36 }), S('v1b', 'v1', -35, 2.10, APRON.y, { kind: 'violin', second: 1, lift: .34 }), S('v2a', 'v2', -59, 2.15, APRON.y, { kind: 'violin', lift: .34 }), S('v2b', 'v2', -38, 3.16, T_2, { kind: 'violin', second: 1, lift: .46 }),
  S('va', 'va', 34, 2.16, APRON.y, { kind: 'viola', lift: .34, turn: -.5 }), S('vc', 'vc', 10.8, 2.30, APRON.y, { kind: 'cello', lift: .46 }), S('cb', 'cb', 50, 3.05, STAGE, { kind: 'bass', lift: .24 }), S('hp', 'hp', -80, 2.95, APRON.y, { kind: 'harp', lift: .16, turn: .15 }),
  S('fl', 'fl', -9.4, 3.12, T_2, { kind: 'flute', lift: .26 }), S('ob', 'ob', 3.2, 3.12, T_2, { kind: 'oboe', lift: .16 }), S('cl', 'cl', 20, 3.12, T_2, { kind: 'clarinet', lift: .24 }), S('bn', 'bn', 35.5, 3.12, T_2, { kind: 'bassoon', lift: .34 }),
  S('h1', 'h1', -26, 4.24, T_3, { kind: 'horn', lift: .58 }), S('h2', 'h2', -12.5, 4.24, T_3, { kind: 'horn', lift: .60 }), S('tp', 'tp', 28, 4.24, T_3, { kind: 'trumpet', lift: .50 }), S('tb', 'tb', 14.5, 4.26, T_3, { kind: 'trombone', lift: .52 }),
  S('ce', 'ce', 66, 2.75, APRON.y, { kind: 'celesta', turn: Math.PI - .35 }), S('tm', 'tm', -1.5, 5.28, T_4, { kind: 'timpani', lift: .30 }), S('tr', 'tr', 15, 5.30, T_4, { kind: 'triangle' }), S('kz', 'kz', 0, 1.70, APRON.y, { kind: 'kazoo', lift: .52 })];
/* how high above their floor each kind plays, and how much they grow as they rise (nobody has ever noticed) */
export const HIGH = { violin: .87, viola: .87, cello: .80, bass: .95, flute: 1.22, oboe: 1.24, clarinet: 1.24, bassoon: 1.12, horn: 1.06, trumpet: 1.19, trombone: 1.18, harp: .9, celesta: .8, timpani: .9, triangle: 1.15, kazoo: .77 }, GROW = { violin: 1.12, viola: 1.10, flute: 1.24, oboe: 1.26, clarinet: 1.26, horn: 1.16, trumpet: 1.22, trombone: 1.04, kazoo: 1.7 };
export const inTier = (t, x, z, m = 0) => { const dz = PODIUM.z - z, r = Math.hypot(x, dz), a = Math.atan2(x, dz) / D; return r > t.r0 - m && r < t.r1 + m && a > t.a0 && a < t.a1 && Math.abs(x) < t.x + m; };
export const ends = (t, a) => { const s = Math.abs(Math.sin(a * D)) || 1e-6; return [Math.min(t.r0, t.x / s), Math.min(t.r1, t.x / s)]; };
export const spot = (a, r) => [Math.sin(a * D) * r, PODIUM.z - Math.cos(a * D) * r];
export const inApron = (x, z) => z < PODIUM.z && z > EDGE - .02 && Math.abs(x) < APRON.x - .24 && Math.hypot(x, z - PODIUM.z) > APRON.r;
export const GHOST = { x: Math.sin(-20.5 * D) * 5.35, z: PODIUM.z - Math.cos(-20.5 * D) * 5.35, y: T_4, h: 1.62 }; // the one lamp that is always on
export const railZ = x => -10.12 - .62 * (x / 4.4) ** 2; // the front of the pit: a rail that bellies out towards the stalls
/* inside the stalls? m: how far from the wall */
export const inStalls = (x, z, m = .3) => z > railZ(x) + m && (z < -3.6 ? Math.abs(x) < 4.92 - m : (x / (4.92 - m)) ** 2 + ((z + 3.6) / (7.55 - m)) ** 2 < 1);
export { TAU };
