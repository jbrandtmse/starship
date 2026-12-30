// Where everything is behind the walls. Only numbers, no pictures: the place itself (rooms/ways.js), whoever carries it about (ways.js), the walker in the tests and anybody else who wants to know ask the same list.
//
// The ways have a frame of their own: y = 0 is the floor of the landing on deck 1, x to the right and -z to the north as one looks at a plan. The Drop is a shaft at x = z = 0 that goes past all six decks and on down.
// On every deck a landing opens to the north of it, and from the landing a few crawls leave through its walls, turn one corner and end at a flap (or at a grille). They are far shorter than the ship is wide: nobody who
// has only been through them would know. That each of them ends in the right place is a matter for ways.js.
export const DH = 2.1, /* from landing to landing */ W2 = .60, D2 = .42 /* the Drop: half its width, half its depth */, LX = .72, LZ = 1.52, LH = .98 /* a landing: half its width, how far north it goes, its height */, CW = .36, CH = .42 /* a crawl, wide and high */, BEND = .27 /* the middle of a crawl goes round its corner in a curve of this radius */;
const PI = Math.PI;
export const PEEP = { w: .34, h: .20, y: .10 }; // a grille: how large, and how high over the floor of its crawl
export const OFF = [0, .13, -.10, .09, -.13, .04]; // how far each deck has slipped sideways against the others: the Drop is crooked
export const deckAt = d => [OFF[d - 1], -(d - 1) * DH, 0];
/* the six ways out of a landing: where it starts on the wall, which way it sets off, which way it turns, and how high up it is. A leg is measured to the middle of the corner */
const WAYS = {
  EL: { x: LX, z: -.98, yaw: PI / 2, turn: 1, y: 0 }, WL: { x: -LX, z: -.98, yaw: -PI / 2, turn: -1, y: 0 }, // low, and then north
  EU: { x: LX, z: -.80, yaw: PI / 2, turn: -1, y: .50 }, WU: { x: -LX, z: -.80, yaw: -PI / 2, turn: 1, y: .50 }, // up on the ledge, and then south
  NE: { x: .16, z: -LZ, yaw: PI, turn: -1, y: 0 }, NW: { x: -.16, z: -LZ, yaw: PI, turn: 1, y: .50 }, // north, and then east or west
};
/* every end: which deck, which way out, how long before and after the corner, and how much it climbs on the way. 'peep' ends at a grille, the holes and the breaker at the back of a wall: nothing can be seen from there but what there is for a cat to do in an emergency */
const E = (deck, way, a, b, o = {}) => ({ deck, way, a, b, rise: 0, ...o });
export const ENDS = {
  study: E(1, 'WL', .62, .80), bridge: E(1, 'EL', .58, .84), observation: E(1, 'EU', .60, 1.44), 'peep:bridge': E(1, 'WU', .56, 1.42, { rise: .05 }), 'hole:0': E(1, 'NE', .54, .96), 'hole:1': E(1, 'NW', .50, .92, { rise: .06 }),
  captain: E(2, 'WL', .60, .86), cabin: E(2, 'EL', .66, .80), bunks: E(2, 'EU', .58, 1.46), own: E(2, 'WU', .60, 1.46), gym: E(2, 'NE', .56, .98), 'peep:bunks': E(2, 'NW', .52, .92),
  lab: E(3, 'WL', .64, .80), sickbay: E(3, 'EL', .60, .86), conservatory: E(3, 'EU', .62, 1.44), chart: E(3, 'NE', .56, .98), 'peep:conservatory': E(3, 'WU', .58, 1.44),
  transporter: E(4, 'WL', .60, .82), lounge: E(4, 'EL', .64, .82), holodeck: E(4, 'EU', .60, 1.46), galley: E(4, 'NE', .56, .98), 'peep:lounge': E(4, 'NW', .54, .94),
  torpedo: E(5, 'WL', .62, .80), brig: E(5, 'EL', .60, .84), crawlway: E(5, 'WU', .60, 1.44), core: E(5, 'NE', .56, 1.00), 'peep:brig': E(5, 'EU', .58, 1.44), breaker: E(5, 'NW', .50, .90),
  cargo: E(6, 'WL', .62, .82), engineering: E(6, 'EL', .60, .84), shuttlebay: E(6, 'EU', .60, 1.46), 'peep:engineering': E(6, 'NE', .56, .98), 'hole:2': E(6, 'NW', .50, .92),
};
/* a crawl as a line: [x, y, z, yaw] every few centimetres, in the frame of the ways, from the landing's wall to the opening; yaw is the way one goes (0: +z) */
const lines = {};
export const lineOf = id => lines[id] ??= (() => {
  const e = ENDS[id], w = WAYS[e.way], [ox, oy] = deckAt(e.deck), P = [], r = BEND, f = [Math.sin(w.yaw), Math.cos(w.yaw)], y2 = w.yaw + w.turn * PI / 2, g = [Math.sin(y2), Math.cos(y2)], cx = w.x + f[0] * e.a, cz = w.z + f[1] * e.a, len = e.a - r + r * PI / 2 + e.b - r, put = (x, z, yaw, s) => P.push([ox + x, oy + w.y + e.rise * s / len, z, yaw]); let s = 0;
  const l1 = e.a - r, l2 = e.b - r, n1 = Math.max(2, Math.round(l1 / .07)), n2 = Math.max(2, Math.round(l2 / .07)); for (let i = 0; i < n1; i++) put(w.x + f[0] * l1 * i / n1, w.z + f[1] * l1 * i / n1, w.yaw, l1 * i / n1); s = l1;
  const px = cx - f[0] * r + g[0] * r, pz = cz - f[1] * r + g[1] * r; for (let i = 0; i < 9; i++) { const t = i / 9 * PI / 2; put(px - g[0] * r * Math.cos(t) + f[0] * r * Math.sin(t), pz - g[1] * r * Math.cos(t) + f[1] * r * Math.sin(t), w.yaw + w.turn * t, s + r * t); } s += r * PI / 2;
  for (let i = 0; i <= n2; i++) put(cx + g[0] * (r + l2 * i / n2), cz + g[1] * (r + l2 * i / n2), y2, s + l2 * i / n2); P.len = s + l2; P.bend = [l1, l1 + r * PI / 2]; return P; })();
/* its opening: the middle of the sill, and the way one looks out of it */
export const mouthOf = id => { const P = lineOf(id), [x, y, z, yaw] = P.at(-1); return { x, y, z, yaw }; };
/* how far along its crawl a point of the ways is: { id, s, off } for the nearest crawl, or null. s in metres from the landing */
const hit_ = { id: null, s: 0, off: 0 }, reach_ = {}; export const inCrawl = (x, y, z) => { let any = false, m = CW / 2 + .06; for (const id in ENDS) { const P = lineOf(id), b = reach_[id] ??= P.reduce((b, p) => [Math.min(b[0], p[0]), Math.max(b[1], p[0]), Math.min(b[2], p[2]), Math.max(b[3], p[2])], [9, -9, 9, -9]); if (y < P[0][1] - .12 || y > P[0][1] + ENDS[id].rise + CH + .1 || x < b[0] - .3 || x > b[1] + .3 || z < b[2] - .3 || z > b[3] + .3) continue; let s = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), t = ((x - a[0]) * dx + (z - a[2]) * dz) / (l * l), u = Math.max(i ? 0 : -.2, Math.min(i === P.length - 2 ? 2 : 1, t)), d = Math.hypot(x - a[0] - dx * u, z - a[2] - dz * u); if (d < m && t > -.2) { m = d; any = true; hit_.id = id; hit_.s = s + u * l; hit_.off = d; } s += l; } } return any ? hit_ : null; }; // always the same object: read it before asking again
/* ledges in the Drop below each deck: middle, half sizes, and height under that deck's floor. The next deck's landing comes after the last of them */
const EE = W2 - .165, SS = D2 - .155; export const LEDGES = [
  [1, EE, .10, .165, .20, -.60, 'box'], [1, -EE, .05, .165, .22, -1.18, 'duct'], [1, EE, .14, .165, .18, -1.68, 'tray'],
  [2, -EE, .12, .165, .20, -.58, 'fold'], [2, EE, .06, .165, .22, -1.16, 'box'], [2, -EE, .14, .165, .18, -1.68, 'pipe'],
  [3, EE, .10, .165, .20, -.60, 'root'], [3, -EE, .06, .165, .24, -1.055, 'hoard'], [3, EE, .14, .165, .18, -1.68, 'crate'],
  [4, -EE, .12, .165, .20, -.60, 'tray'], [4, EE, .05, .165, .22, -1.18, 'duct'], [4, -EE, .14, .165, .18, -1.66, 'box'],
  [5, EE, .10, .165, .20, -.58, 'fin'], [5, -EE, .06, .165, .22, -1.16, 'pipe'], [5, EE, .14, .165, .18, -1.68, 'duct'],
  [6, -EE, .10, .165, .20, -.62, 'old'], [6, EE, .06, .165, .22, -1.22, 'old'], [6, -EE, .12, .165, .20, -1.80, 'old'],
].map(([deck, x, z, hx, hz, y, kind]) => { const [ox, oy] = deckAt(deck); return { deck, x: ox + x, y: oy + y, z, hx, hz, kind }; });
export const FOOT = { y: deckAt(6)[1] - 2.42, x: deckAt(6)[0], hx: 1.05, z0: -1.55, z1: D2, h: .86 }; // the oldest place: the floor under everything
export const BOX = [-1.72, FOOT.y, -2.40, 1.72, LH, .86]; // all of it
