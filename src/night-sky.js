// How the sky goes by on a night watch. Numbers only, so that it runs in Node as well.
//
// By day the ship hangs still. At night she really goes round: once in 69 of the ship's minutes, which makes seven sunrises in eight hours. Everything far away (sun, ring, stars, the planet's own axis) is turned
// about one line, the pole of her orbit, by one angle; the planet stays where it is, ahead and below, and turns under her. That one angle is all there is, so light, ring, shadow and stars cannot disagree.
//   phi     where the sun is, measured from straight down, in the plane of the orbit: it rises at LIMB, stands overhead at 180, sets at 360 - LIMB, and is behind the world until 360 + LIMB
//   trim    0: she lies as she does by day; 1: her nose is a little down and turned the way she is going, so that whoever has the watch sees the edge of the world from the chair
// By day phi is what it is, and trim is 0. After whole turns, and with the trim taken off, everything is back exactly where it was: that is how the night ends without a cut.
export const D = Math.PI / 180, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lin = (a, x, b, y, c, z) => [0, 1, 2].map(i => a[i] * x + b[i] * y + (c ? c[i] * z : 0));
export const aim = (az, el) => [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D)]; // degrees to starboard, degrees up
export const ALT = 1.36, LIMB = Math.asin(1 / ALT) / D, ORBIT = 69 / 60; // radii from the middle of the world; degrees from straight down to its edge; ship's hours for one turn
const TILT = 7; // how far the sun stands off the plane of the orbit: it comes up at a slant, and takes its time

/* the three lines everything is measured by: down, ahead (where things come up), and the pole they turn about */
const frame = (c, s) => { // the pole is square to 'down' and stands 90 - TILT from the sun
  const e = norm(cross(c, Math.abs(c[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), f = cross(c, e), x = dot(s, e), y = dot(s, f), r = Math.hypot(x, y), a = Math.atan2(y, x), q = Math.acos(cl(Math.sin(TILT * D) / r, -1, 1)); let best = null;
  for (const k of [a + q, a - q]) { const n = lin(e, Math.cos(k), f, Math.sin(k)), v = cross(n, c), up = dot(s, v); if (!best || up > best.up) best = { c, v, n, up }; } return best; };
export function orbit(day) { // day: { c: down, d: how far, s: sun, n: pole of the ring } as unit vectors in her own directions
  const F = frame(day.c, day.s), phi0 = Math.atan2(dot(day.s, F.v), dot(day.s, F.c)) / D, rise = 360 + Math.acos(cl(Math.cos(LIMB * D) / Math.cos(TILT * D), -1, 1)) / D;
  // by night: down is where the edge of the world stands a hand's breadth over the sill from the chair, and what comes up comes up a little to port of the middle
  const c = aim(5, 13.5 - LIMB), w = aim(-7, 14), v = norm(lin(w, 1, c, -dot(w, c))), n = cross(c, v);
  const B = [F.c, F.v, F.n], N = [c, v, n], M = [0, 1, 2].map(i => [0, 1, 2].map(j => N[0][i] * B[0][j] + N[1][i] * B[1][j] + N[2][i] * B[2][j])), T = [];
  // the turn from one to the other, as an axis and an angle, so that it can be made slowly
  const ang = Math.acos(cl((M[0][0] + M[1][1] + M[2][2] - 1) / 2, -1, 1)), ax = norm([M[2][1] - M[1][2], M[0][2] - M[2][0], M[1][0] - M[0][1]]);
  return { ...day, F, phi0, rise, set: 360 - (rise - 360), ang, ax, T };
}
export const turn = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v) * (1 - c), x = cross(k, v); return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d]; };
/* where everything is */
export function heavens(O, phi, trim, lean = 0, out = {}) {
  const th = (phi - O.phi0) * D, A = v => { let q = turn(v, O.ax, O.ang * trim); if (lean) q = turn(q, [0, 0, -1], lean * D); return q; }, star = v => A(turn(v, O.F.n, th));
  out.c = A(O.c); out.d = mix(O.d, ALT, trim); out.s = star(O.s); out.n = star(O.n); out.v = A(O.F.v); out.pole = A(O.F.n); out.x = star([1, 0, 0]); out.y = star([0, 1, 0]); out.z = star([0, 0, 1]); /* the stars' own three directions, as she sees them */
  const l = Math.asin(cl(1 / out.d, -1, 1)); out.up = (Math.acos(cl(dot(out.s, out.c), -1, 1)) - l) / D; /* how far the sun stands clear of the edge of the world, in degrees */ out.rim = l / D; return out;
}
/* a way from one hour to another: phi against seconds. She gathers way and loses it again as something heavy does, and round every sunrise she takes her time: sixteen degrees before it the first blue shows, and fourteen after it nobody can look any more.
   w0, w1: how fast she is going at either end, in degrees a second. slow: how much of the speed is left at sunrise */
export function course(a, b, sec, w0, w1, rise, slow = .16) {
  const n = 1400, L = b - a, T = new Float64Array(n + 1), r = Math.min(L * .2, sec * 2.6), v = p => { let g = 1; const m = ((p - rise) % 360 + 540) % 360 - 180; g -= (1 - slow) * (m < 0 ? ss(-30, -5, m) : 1 - ss(5, 34, m)); g *= 1 - .70 * ss(-3.2, -.6, m) * (1 - ss(.9, 4, m)); /* and the moment itself, when the first of it stands on the line, is let stand */ const e = Math.min((p - a) / r, 1), f = Math.min((b - p) / r, 1), up = Math.pow(cl(e * (1.5 - .5 * e * e)), .52), dn = Math.pow(cl(f * (1.5 - .5 * f * f)), .52); return [g * up * dn, (1 - up) * w0 + (1 - dn) * w1]; };
  let lo = .1, hi = 4000; const time = w => { let t = 0; for (let i = 1; i <= n; i++) { const q = v(a + L * (i - .5) / n); T[i] = t += L / n / (w * q[0] + q[1]); } return t; }; for (let i = 0; i < 40; i++) { const m = Math.sqrt(lo * hi); time(m) > sec ? lo = m : hi = m; } const len = time(hi); let j = 0;
  return { a, b, len, at(t) { if (t <= 0) return a; if (t >= len) return b; if (T[j] > t) j = 0; while (T[j + 1] < t) j++; /* a smooth line through the marks, not a straight one between them */ const p = i => a + L * i / n, s = i => i < 1 || i >= n ? null : (p(i + 1) - p(i - 1)) / (T[i + 1] - T[i - 1]), h = T[j + 1] - T[j], u = (t - T[j]) / h, d = (p(j + 1) - p(j)) / h, m0 = s(j) ?? d, m1 = s(j + 1) ?? d, u2 = u * u, u3 = u2 * u; return p(j) * (2 * u3 - 3 * u2 + 1) + m0 * h * (u3 - 2 * u2 + u) + p(j + 1) * (3 * u2 - 2 * u3) + m1 * h * (u3 - u2); } };
}
