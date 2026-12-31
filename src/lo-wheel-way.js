// How the Eventually is steered: numbers only, so that it runs in Node as well. She answers very late, and she cannot come to any harm.
//   const G = way()
//   G.wheel        how far the wheel has been put over, -1 (to port) .. 1        G.turn(dir, dt)   somebody is turning it
//   G.order        0 NOT YET  1 SLOW  2 STILL SLOW  3 THERE (what the telegraph says)
//   G.space(dt)    on the way down: G.off is how far to the side the lamp stands (radians)
//   G.lake(dt)     over the water: G.at = { x, z, yaw } in the frame of LOW, G.s metres gone, G.left metres to go, G.e how far off the line she is (to starboard), G.v how fast
//   G.colour       of the light at the end of the quay: 0 white, below that red (too near the shore), above it green
//   G.idle         seconds since anybody has touched the wheel. Whoever leaves it alone finds that it knows the way: somebody large has a finger on it
import { BERTH } from './lo-place.js';
import { DOWN } from './lo-sea-world.js';
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const SPEED = [0, 2.3, 1.05, 0];
/* her way over the lake: from under the hole in the lid round to the quay, and along it. A smooth line through a few points, measured once */
const PTS = [[DOWN[0] + 4, DOWN[1] + 26], [DOWN[0], DOWN[1]], [66, 128], [42, 86], [20, 50], [8.6, 26], [5.6, 13], [BERTH.x, BERTH.z], [BERTH.x, BERTH.z - 14]];
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const LINE = (() => { const L = []; for (let i = 1; i < PTS.length - 2; i++) for (let k = 0; k < 40; k++) L.push([0, 1].map(j => cr(PTS[i - 1][j], PTS[i][j], PTS[i + 1][j], PTS[i + 2][j], k / 40))); L.push([BERTH.x, BERTH.z]); let s = 0; return L.map((p, i) => { if (i) s += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); return [...p, s]; }); })();
export const LONG = LINE.at(-1)[2];
export const along = s => { s = cl(s, 0, LONG); let i = 1; while (i < LINE.length - 1 && LINE[i][2] < s) i++; const a = LINE[i - 1], b = LINE[i], u = cl((s - a[2]) / (b[2] - a[2] || 1)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
const head = s => { if (s > LONG - .3) return 0; const a = along(s - 2.5), b = along(Math.min(LONG, s + 2.5)); return Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) * (1 - ss(LONG - 9, LONG - .5, s)); };
export function way() {
  const G = { wheel: 0, order: 0, off: 0, rate: 0, rud: 0, s: 0, e: 0, h: 0, v: 0, t: 0, idle: 99, worst: 0, at: { x: DOWN[0], z: DOWN[1], yaw: 0 }, colour: 0, done: false, bump: 0, helped: 0 };
  G.turn = (d, dt) => { G.wheel = cl(G.wheel + d * dt * .62, -1, 1); G.idle = 0; };
  const common = dt => { G.t += dt; G.idle += dt; if (G.idle > 1.2) G.wheel *= Math.exp(-dt / 7); /* it comes back by itself, a little */ G.rud += (G.wheel - G.rud) * Math.min(1, dt / 2.3) /* and the rudder hears about it in its own time */; };
  /* the lamp wanders: she does not go straight, she only goes on average straight */
  G.space = dt => { common(dt); const push = .0135 * Math.sin(G.t * .23 + .6) + .0085 * Math.sin(G.t * .41 + 2), own = G.idle > 7 ? ss(7, 12, G.idle) : 0; G.rate += (G.rud * .058 + push * (1 - .75 * own) - G.rate) * Math.min(1, dt / 1.5); G.off += G.rate * dt; const lim = .27; G.off -= Math.sign(G.off) * Math.max(0, Math.abs(G.off) - lim * .72) * dt * 1.1; G.off = cl(G.off, -lim, lim); if (own) G.off *= Math.exp(-dt * .28 * own); G.worst = Math.max(G.worst, Math.abs(G.off)); return G.off; };
  G.begin = () => { G.s = 0; G.e = 0; G.h = 0; G.v = .2; G.rud = G.wheel = 0; G.worst = 0; G.t = 0; G.idle = 0; G.place(); };
  G.place = () => { const p = along(G.s), y = head(G.s), n = [Math.cos(y), -Math.sin(y)]; G.at.x = p[0] + n[0] * G.e; G.at.z = p[1] + n[1] * G.e; G.at.yaw = y - G.h; G.left = LONG - G.s; };
  G.lake = dt => { common(dt); const left = LONG - G.s, want = SPEED[G.order], cap = left < 14 ? .30 + left * .085 : 9 /* whatever anybody has asked for: she is eleven hundred tons, and he is a careful man */, stop = G.order === 3 || G.order === 0 ? 0 : want; let v = Math.min(stop, cap); if (left < 26 && (G.order === 3 || G.order === 0)) v = Math.min(.62, .20 + left * .055); /* she runs on */ else if (G.order === 3) v = .55; G.v += (v - G.v) * Math.min(1, dt / (v > G.v ? 4.2 : 4.8)); const k = (head(G.s + 1.5) - head(G.s - 1.5)) / 3 /* how the line bends, to port positive */;
    const own = Math.max(G.idle > 6 ? ss(6, 11, G.idle) : 0, ss(5, 13, Math.abs(G.e)) * .85, ss(48, 16, left)), on = Math.min(1, G.v / .8); G.helped = own; G.h += (G.rud * .062 * on * (1 - .7 * ss(40, 14, left)) + k * G.v * (1 - own)) * dt; G.h += (-G.e * .030 - G.h * .62) * own * dt * on; G.h = cl(G.h, -.42, .42); G.s += G.v * Math.cos(G.h) * dt; G.e += G.v * Math.sin(G.h) * dt; const near = ss(34, 5, left); G.e *= Math.exp(-dt * near * .9); G.h *= Math.exp(-dt * near * 1.3); G.e = cl(G.e, -9 - 0, 15); G.worst = Math.max(G.worst, Math.abs(G.e)); G.colour = cl(G.e / 5, -1, 1); if (left < .05 || G.s >= LONG - .04) { G.s = LONG; G.bump = G.v; G.e = G.h = 0; G.done = true; } G.place(); return G; };
  return G; }
