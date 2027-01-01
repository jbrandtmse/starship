// The gangway: a tunnel made of cloth, from the side door on our deck 1 to the side door of the Eventually. Numbers only: the room inside it (rooms/evgang.js), what one sees of it from outside (gang-out.js), the feet and the tests all ask here. What goes on is gang.js.
//
// Measured along it: d metres from our end (0) to hers (LEN), which is the same as -z in the frame of the room. x is to the right of whoever walks to her (aft, in the world), y up from the floor of our deck 1.
//   OUR     its near end in the world. From there it runs straight to starboard. SIDE_OUT: where the room behind our side door stands while its hatch is open (rooms/side.js). That room is built on its deck like any other, beside the corridor;
//           with both of its doors shut it is carried here, where it belongs on the hull, and nobody in it can tell
//   floorY(d)   how high the carpet is. It hangs a little, and the last stretch is steep: everything aboard her is uphill
//   bow(d)      how far the middle of it has been blown aft. There is no wind. It is how it was sewn
//   R_(d)       the radius of the cloth. In the middle it is as wide as a small room
//   GAP         from where to where neither ship's gravity reaches: no carpet there, and nothing to stand on
//   HOOPS       where the hoops are. CLOTHS: what each bay between two of them is made of, by name (gang-cloth.js for the inside, gang-out.js for the outside: the same cloth has two sides)
//   PANES       [d, side, height]: round windows that have been sewn in, each in the middle of a bay. side -1 is forward, towards our bows; 1 is aft
import { HOME } from './ev-place.js';
const PI = Math.PI, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SIDE = { zc: -9.195, edge: -5.0 }; // her side door, as in lo-sea-door.js (the test compares)
export const DEEP = 6.1 /* from the corridor door of our side door to where the cloth begins, hatch and all */, HATCH = { z: -5.6, r: 1.08, y: .90 } /* the round hole in its far wall: where the wall is, half its width, its middle */;
export const Z_ = HOME.z + SIDE.zc, OUR = { x: 35, y: 0, z: Z_ }, HER = { x: HOME.x + SIDE.edge, y: HOME.y - .035, z: Z_ } /* the outer edge of the mat in front of her door */;
export const LEN = HER.x - OUR.x, RISE = HER.y - OUR.y, SAG = 1.15, MID = LEN / 2, GAP = [MID - 1.7, MID + 1.7], END = HOME.x - 4.40 - OUR.x /* where the cloth is made fast to her wall: the mat is inside it */;
export const GANG = { x: OUR.x, y: OUR.y, z: OUR.z, ry: -PI / 2 }, SIDE_OUT = { x: OUR.x - DEEP, y: OUR.y, z: OUR.z, ry: -PI / 2 };
export const floorY = d => { const t = cl(d / LEN); return RISE * t - 4 * SAG * t * (1 - t); }, slope = d => d <= 0 || d >= LEN ? 0 : (RISE - 4 * SAG * (1 - 2 * d / LEN)) / LEN, bow = d => .55 * Math.sin(PI * cl(d / LEN)) ** 2;
export const RAD = 1.24, MIDDLE = 1.14 /* of the tube, above the carpet */, BAY = 1.95, R_ = d => RAD + (BAY - RAD) * Math.sqrt(Math.max(0, 1 - ((d - MID) / 2.55) ** 2)) * ss(2.6, 2.0, Math.abs(d - MID)), WIDE = .62 /* half the carpet */, EYE = 1.66;
export const midY = d => floorY(d) + MIDDLE;
/* in the frame of the room: the middle of the tube at d */
export const at = (d, x = 0, y = 0) => [bow(d) + x, floorY(d) + y, -d];
export const HOOPS = (() => { const l = [], n = 20, a = GAP[0] - .55; for (let i = 0; i <= n; i++) l.push(.10 + (a - .10) * i / n); const b = GAP[1] + .55; for (let i = 0; i <= n; i++) l.push(b + (END - .10 - b) * i / n); return l; })() /* the long bay is the one in the middle */;
/* between hoop i and hoop i + 1. ticking: a mattress, striped. circus: red and white, very broad. flour: sacks, with printing on them. rose: somebody's curtains. sail: with a number. quilt: patches. check: tablecloths. knit: Madame Roux; it has holes. tent: green, waxed. ball: the middle, in twelve gores like a beach ball */
export const CLOTHS = ['tent', 'tent', 'ticking', 'ticking', 'check', 'flour', 'flour', 'rose', 'circus', 'circus', 'circus', 'sail', 'sail', 'quilt', 'ticking', 'check', 'knit', 'rose', 'circus', 'circus', 'ball', 'quilt', 'quilt', 'sail', 'flour', 'ticking', 'rose', 'rose', 'check', 'circus', 'circus', 'circus', 'tent', 'knit', 'flour', 'ticking', 'sail', 'quilt', 'check', 'rose', 'tent'];
export const PANES = [[4, -1], [8, 1], [11, -1], [17, 1], [20, -1], [20, 1], [24, -1], [28, 1], [31, -1], [37, 1]].map(([b, side]) => [(HOOPS[b] + HOOPS[b + 1]) / 2, side, b === 20 ? 1.15 : 1.5]) /* each in the middle of its bay */;
/* how near p (in the frame of the room) is to the cloth, from inside, and which way is away from it (n, a THREE.Vector3). Less than nothing outside */
export const inside = (p, n, carpet = true) => { const d = cl(-p.z, -.5, END + .5), x = p.x - bow(d), y = p.y - midY(d), l = Math.hypot(x, y) || 1e-6; let m = R_(d) - .03 - l; if (n) n.set(-x / l, -y / l, 0); if (carpet && (d < GAP[0] || d > GAP[1])) { const f = p.y - floorY(d); if (f < m) { m = f; n?.set(0, 1, 0); } } return m; };
/* and from outside, in the same frame: metres to the cloth, if there is any from `from` on. Whoever flies past asks (ev-out.js) */
export const outside = (x, y, z, from = 0) => { const d = cl(-z, from, END), b = bow(d), h = midY(d), e = -z - d; return Math.hypot(x - b, y - h, e) - R_(d) - .12; };
