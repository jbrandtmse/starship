// The crew on the ladder (rooms/shaft.js): a hand on the wheel, clear of the leaf, a foot on the sill, bent double, round onto the rungs, and up or down until nobody can see them. And the same the other way.
//   const G = rungs(W)          G.on: whether there is such a ladder to be seen
//   G.wheel(q, deck, k)         before the hatch, a hand on it (k from 0 to 1 and back)
//   G.pass(q, deck, u, out)     through the hatch: u from 0, before it, to 1, on the ladder; out: the other way, also from 0 to 1
//   G.climb(q, deck, y, dt)     on the ladder, y metres above that deck
//   G.off(q)                    everything is theirs again
// Feet and hands are given in the shaft's own frame (the ladder is at x = -.75, the hatch at z = .90, its sill 32 cm up) and worked out for each person: q.tread are the feet, q.hands the hands, q.duck how far they bend (people.js).
const PI = Math.PI, ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, RUNG = .29, LX = -.75, STAND = [.42, 0, 1.62], ON = [-.31, .29, 0];
/* a course of points: [when, x, y, z] */
const along = (K, u, o) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = ss((u - a[0]) / (b[0] - a[0] || 1)); for (let c = 0; c < a.length - 1; c++) o[c] = a[c + 1] + (b[c + 1] - a[c + 1]) * k; return o; };
/* a foot goes over things: the last number is how much higher than a straight line */
const foot = (K, u, o) => { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0] || 1))), k = ss(t); for (let c = 0; c < 3; c++) o[c] = a[c + 1] + (b[c + 1] - a[c + 1]) * k; o[1] += Math.sin(t * PI) * (b[4] || 0); o[3] = Math.sin(t * PI) * Math.min(1, (b[4] || 0) * 3); return o; };
const IN = { body: [[0, ...STAND], [.24, .08, 0, 1.30], [.50, .04, .10, .92], [.76, -.06, .26, .40], [1, ...ON]], duck: [[0, 0], [.20, .10], [.44, .92], [.64, .88], [.86, .25], [1, .06]], turn: [[0, 0], [.62, 0], [1, 1]],
  L: [[0, .30, 0, 1.62], [.18, -.06, 0, 1.24, .05], [.42, -.06, 0, 1.24], [.70, LX + .05, RUNG, .11, .26], [1, LX + .05, RUNG, .11]], R: [[0, .54, 0, 1.62], [.14, .54, 0, 1.62], [.36, .10, .335, .90, .13], [.72, .10, .335, .90], [.94, LX + .05, RUNG * 2, -.11, .07], [1, LX + .05, RUNG * 2, -.11]],
  l: [[0, .24, .92, 1.52], [.22, -.10, 1.05, 1.14], [.40, -.36, 1.30, .80], [.52, -.36, 1.30, .80], [.70, LX + .02, 5 * RUNG, .12], [1, LX + .02, 5 * RUNG, .12]], r: [[0, .62, .92, 1.52], [.26, .40, 1.14, 1.10], [.38, .40, 1.14, .84], [.74, .40, 1.14, .80], [.92, LX + .02, 6 * RUNG, -.12], [1, LX + .02, 6 * RUNG, -.12]] };
const OUT = { body: [[0, ...ON], [.26, -.08, .26, .36], [.54, .02, .12, .88], [.80, .06, 0, 1.36], [1, .06, 0, 1.58]], duck: [[0, .06], [.16, .30], [.38, .86], [.58, .90], [.82, .10], [1, 0]], turn: [[0, 1], [.34, 2], [1, 2]],
  R: [[0, LX + .05, RUNG * 2, -.11], [.06, LX + .05, RUNG * 2, -.11], [.32, -.10, .335, .88, .14], [.66, -.10, .335, .88], [.92, -.05, 0, 1.58, .13], [1, -.05, 0, 1.58]], L: [[0, LX + .05, RUNG, .11], [.30, LX + .05, RUNG, .11], [.60, .16, 0, 1.22, .42], [1, .17, 0, 1.58, .05]],
  r: [[0, LX + .02, 6 * RUNG, -.12], [.20, LX + .02, 6 * RUNG, -.12], [.38, -.38, 1.25, .82], [.62, -.38, 1.25, .84], [.86, -.18, .92, 1.50], [1, -.18, .92, 1.62]], l: [[0, LX + .02, 5 * RUNG, .12], [.12, LX + .02, 5 * RUNG, .12], [.32, .40, 1.14, .82], [.60, .40, 1.14, .84], [.86, .30, .92, 1.50], [1, .30, .92, 1.62]] };

export function rungs(W) {
  const G = {}, S = () => W.rooms.shaft, b = [0, 0, 0], v = [0, 0, 0, 0], one = [0], Y = d => (W.rooms['cor' + d]?.frame.y ?? 0) - S().frame.y; Object.defineProperty(G, 'on', { get: () => !!(S() && W.ladder && W.show.has('shaft')) });
  /* where they are, and which way they look: 0 at the hatch, 1 at the ladder, 2 out of it */
  const set = (q, d, turn) => { const f = S().frame, c = Math.cos(f.ry), s = Math.sin(f.ry); q.x = f.x + b[0] * c + b[2] * s; q.y = f.y + Y(d) + b[1]; q.z = f.z - b[0] * s + b[2] * c; q.a_ = PI + turn * PI / 2; q.yaw = f.ry + q.a_; q.v = 0; const R = b[2] > .93 ? W.rooms['cor' + d] : S(); if (R && q.roomId !== R.id) { q.enter(R); q.lt = 0; } };
  const mine = (q, o, p, ankle) => { const x = p[0] - b[0], z = p[2] - b[2], c = Math.cos(q.a_), s = Math.sin(q.a_); o[0] = x * c - z * s; o[1] = p[1] - b[1] + (ankle || 0); o[2] = x * s + z * c; return o; }; // the shaft's frame, as they see it
  const limbs = q => q.lb ??= { L: [0, 0, 0, 0, 0], R: [0, 0, 0, 0, 0], h: [[0, 0, 0], [0, 0, 0]], at: null }, ankle = q => q.g.R[q.ankle_ ??= q.names.indexOf('footL')][0].y;
  const hold = q => { const l = limbs(q); q.tread = l; q.hands = l.h; q.carry = true; q.grip = 1.0; q.palms = PALMS; q.fingers = null; }, PALMS = [[-.25, -.5, -.6], [.25, -.5, -.6]];
  G.wheel = (q, d, k) => { b[0] = STAND[0]; b[1] = 0; b[2] = STAND[2]; set(q, d, 0); const l = limbs(q), e = ss(k); q.tread = null; q.duck = .34 * e; q.hands = l.h; q.palms = q.fingers = undefined; q.grip = .3 + .8 * e; v[0] = .24 + (.06 - .24) * e; v[1] = .92 + .13 * e; v[2] = 1.52 + (.99 - 1.52) * e; mine(q, l.h[0], v); v[0] = .62; v[1] = .92 - .04 * e; v[2] = 1.50; mine(q, l.h[1], v); };
  G.pass = (q, d, u, out) => { const K = out ? OUT : IN, l = limbs(q), a = ankle(q); hold(q); along(K.body, u, b); const turn = along(K.turn, u, one)[0]; set(q, d, turn); q.duck = along(K.duck, u, one)[0]; for (const s of 'LR') { foot(K[s], u, v); const up = v[3]; mine(q, l[s], v, a); l[s][3] = 0; l[s][4] = up * .06; } along(K.l, u, v); mine(q, l.h[0], v); along(K.r, u, v); mine(q, l.h[1], v); l.at = null; };
  /* hands and feet go from rung to rung, the left hand with the right foot */
  G.climb = (q, d, y, dt) => { const l = limbs(q), a = ankle(q); hold(q); b[0] = ON[0]; b[1] = ON[1] + y; b[2] = 0; set(q, d, 1); q.duck = .06; const N = l.at ??= [RUNG, RUNG * 2, RUNG * 5, RUNG * 6]; for (let i = 0; i < 4; i++) { const o = i % 2, base = i < 2 ? .14 : 1.56, to = (2 * Math.round((b[1] - ON[1] + base + (i < 2 ? .20 : 0) - (o + 1) * RUNG) / (2 * RUNG)) + o + 1) * RUNG, e = to - N[i]; N[i] += Math.abs(e) > 1.2 ? e : Math.sign(e) * Math.min(Math.abs(e), dt * 3.4); const off = Math.sin(PI * Math.min(1, Math.abs(to - N[i]) / (2 * RUNG))); v[0] = LX + (i < 2 ? .05 + .10 * off : .02 + .12 * off); v[1] = N[i]; v[2] = o ? -.115 : .115; if (i < 2) { const k = l[o ? 'R' : 'L']; mine(q, k, v, a); k[3] = 0; k[4] = 0; } else mine(q, l.h[o], v); } };
  G.off = q => { q.tread = null; q.duck = 0; q.hands = undefined; q.palms = q.fingers = undefined; q.grip = undefined; q.carry = undefined; q.feet = undefined; q.w.work = 0; };
  G.STAND = STAND; G.world = (d, x, z) => { const f = S().frame, c = Math.cos(f.ry), s = Math.sin(f.ry); return [f.x + x * c + z * s, f.z - x * s + z * c]; };
  return G;
}
