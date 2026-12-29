// How a cat gets from one place to another through the air: the same sum for the tool that maps the rooms, for the mark that shows where she would land, and for the leap itself.
//   arc(m, x0, y0, z0, x1, y1, z1)   in the grid's own frame, metres: null if something is in the way, or { T: seconds, vy, k, d }
//   along(a, u, o)                   where she is after the part u (0 to 1) of it: o.k how far along the ground, o.y how high above where she set out
import { HIGH } from './paws-map.js';
const G = 9.81, H = Math.hypot;
/* a leap is a throw: up and down as anything falls. Along the ground she is even, or, if there is an edge in front of her nose, slow first and quick after (k), as cats go up the face of a thing and then over it */
const TRY = [[.05, 1], [.05, 1.7], [.13, 1.5], [.13, 2.6], [.16, 4], [.26, 2.2], [.02, 1]];
export function throw_(dy, d, over, k) { const top = Math.max(dy, 0) + over + d * (dy > .2 ? .03 : .085), vy = Math.sqrt(2 * G * top), T = vy / G + Math.sqrt(Math.max(0, 2 * (top - dy) / G)); return { dy, d, vy, T, k, top }; }
export const along = (a, u, o) => { const t = u * a.T; o.k = a.k === 1 ? u : Math.pow(u, a.k) * (1 - .35 * u) / .65; if (o.k > 1) o.k = 1; o.y = a.vy * t - .5 * G * t * t; return o; };
const q = {};
export function arc(m, x0, y0, z0, x1, y1, z1, fit = .055) { const d = H(x1 - x0, z1 - z0), dy = y1 - y0, dx = (x1 - x0) / (d || 1), dz = (z1 - z0) / (d || 1); next: for (const [over, k] of TRY) { if (k > 1 && dy < .15) continue; const a = throw_(dy, d, over, k), n = Math.max(5, Math.ceil((d + a.top * 2) / .042)); let last = -1;
    for (let i = 1; i < n; i++) { along(a, i / n, q); const x = x0 + dx * d * q.k, z = z0 + dz * d * q.k, y = (y0 + q.y) * 1000, lo = y + 30, hi = y + HIGH * 1000 - 10; for (const s of [0, 1, -1]) { const c = m.cell(x - dz * fit * s + (s ? 0 : dx * .07 * q.k), z + dx * fit * s + (s ? 0 : dz * .07 * q.k)); if (m.open(c, lo, hi) < .8 /* a sheet of glass fills no more than a quarter of a square */) continue next; } } return a; } return null; }
