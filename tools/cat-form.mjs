// What the ship's cat is made of: muscles, ribs, fat and cartilage as simple solids, each fixed to a bone (or stretched between two), melted together into one smooth surface.
// Because the solids follow the bones, the same recipe gives the surface in any pose: that is how her loaf and her curl keep their volume. Used by tools/cat.mjs.
// Centimetres here, in the place things have when she stands at rest (src/cat-rig.js). Only the left side is written down.
import { NB, NAMES, BI, REST, qv, SKULL, HS } from '../src/cat-rig.js';
const H = Math.hypot, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0); return Math.min(a, b) - h * h / (4 * k); }, smax = (a, b, k) => -smin(-a, -b, k);
/* e: egg [bone, x, y, z, rx, ry, rz, melt, turn (root only)]   c: thick line [bone, x, y, z, r, bone, x, y, z, r, melt] */
const e = (...a) => ['e', ...a], c = (...a) => ['c', ...a];
export const HC = SKULL.map(x => x * 100);
const h = (x, y, z) => [x, y + HC[1], z + HC[2]], EYE = [2.12, -.25, 2.85].map(x => x * HS); export const EYER = 1.05 * HS;
export const FORM = {
  torso: { k: 2.2, l: [
    e('chest', 0, 17.7, 9.2, 4.5, 5.1, 5.6, 2), e('sp3', 0, 17.2, 3.6, 5.3, 6.0, 6.8, 2.4), e('sp2', 0, 16.5, -2.6, 5.4, 6.0, 6.4, 2.4), e('sp1', 0, 14.8, -6.6, 4.8, 4.4, 6.2, 2.4), e('sp1', 0, 17.8, -8.6, 4.8, 4.8, 6.2, 2.4), e('pelvis', 0, 18.2, -14.4, 4.4, 4.8, 5.8, 2.4), e('pelvis', 0, 18.6, -18.4, 2.9, 3.1, 2.8, 1.6),
    e('chest', 0, 17.8, 12.7, 3.7, 3.7, 3.3, 2.2), c('chest', 0, 18.8, 10.4, 5.0, 'neck2', 0, 25.0, 15.9, 4.1, 2.2), e('neck1', 0, 20.8, 14.6, 4.0, 4.6, 3.2, 2) ] },
  upper: { side: 1, k: 2.8, l: [
    c('scap', 2.3, 22.6, 7.8, 1.6, 'hum', 3.7, 17.8, 12.9, 2.2, 2.4), c('hum', 3.7, 16.9, 13.3, 2.1, 'rad', 4.6, 13.2, 7.8, 1.9, 1.8), c('scap', 3.3, 19.2, 8.0, 2.3, 'rad', 4.6, 13.2, 7.2, 1.5, 1.8) ] },
  thigh: { side: 1, k: 1.9, l: [
    c('fem', 3.1, 18.6, -14.8, 3.9, 'fem', 4.6, 14.4, -10.0, 2.7, 2), c('pelvis', 2.8, 18.4, -18.2, 2.5, 'tib', 4.9, 12.2, -12.4, 1.8, 2), c('tib', 5.1, 13.2, -9.9, 2.2, 'tib', 4.7, 9.2, -16.6, 1.25, 1.4) ] },
  fore: { side: 1, k: 1.0, l: [
    c('rad', 4.65, 12.8, 8.0, 1.75, 'rad', 4.1, 5.4, 9.2, 1.12, 1), e('mc', 4.0, 4.5, 9.3, 1.18, 1.1, 1.1, .8), c('mc', 4.0, 4.3, 9.4, 1.05, 'toeF', 4.0, 1.8, 10.4, 1.25, .8),
    e('toeF', 4.0, 1.35, 11.2, 1.55, 1.15, 1.9, .8), ...[[-1.12, 12.3, .60], [-.40, 12.9, .66], [.40, 12.9, .66], [1.12, 12.3, .60]].map(([x, z, r]) => e('toeF', 4.0 + x, .98, z, r, .86, 1.05, .32)) ] },
  hind: { side: 1, k: 1.0, l: [
    c('tib', 4.8, 10.4, -15.0, 1.45, 'mt', 4.6, 8.1, -19.0, 1.0, .9), c('mt', 4.6, 7.6, -19.0, 1.05, 'mt', 4.6, 2.2, -16.8, 1.1, .8),
    e('toeH', 4.6, 1.25, -15.4, 1.45, 1.1, 2.1, .8), ...[[-1.05, -14.0, .56], [-.38, -13.4, .62], [.38, -13.4, .62], [1.05, -14.0, .56]].map(([x, z, r]) => e('toeH', 4.6 + x, .92, z, r, .80, 1.0, .32)) ] },
  tail: { k: 1.4, l: Array.from({ length: 8 }, (_, i) => { const p = j => [0, REST[(14 + j) * 3 + 1] * 100, REST[(14 + j) * 3 + 2] * 100], q = j => j < 8 ? p(j) : [0, p(7)[1], p(7)[2] - 3.0], r = j => [1.75, 1.45, 1.32, 1.26, 1.22, 1.18, 1.12, 1.04, .80][j]; return c('tail' + (i + 1), ...q(i), r(i), i < 7 ? 'tail' + (i + 2) : 'tail8', ...q(i + 1), r(i + 1), .8); }) },
  head: { k: 1.6, l: [
    e('head', ...h(0, .45, -.3), 3.75, 3.35, 3.9, 1), e('head', ...h(0, .95, 1.5), 2.9, 2.25, 2.35, 1.2), e('head', ...h(1.75, 1.20, 2.35), 1.35, .80, 1.05, .9), e('head', ...h(2.95, -1.0, 1.35), 1.55, 1.6, 1.9, 1.1), e('head', ...h(2.5, -2.25, .9), 1.7, 1.6, 1.9, 1.2),
    c('head', ...h(0, .55, 3.3), 1.15, 'head', ...h(0, -.95, 5.0), .72, .9), e('head', ...h(0, -1.75, 3.9), 1.55, 1.2, 1.5, .9), e('head', ...h(.80, -1.98, 4.75), 1.05, .86, 1.0, .5), e('head', ...h(0, -1.22, 5.42), .60, .36, .42, .25),
    e('jaw', ...h(0, -3.02, 3.95), .92, .66, .95, .5), c('jaw', ...h(1.5, -2.6, 1.0), 1.0, 'jaw', ...h(.2, -2.95, 3.5), .8, .9) ],
    cut: [e('head', ...h(2.12, -.25, 2.85), 1.22, 1.22, 1.22, .22)] },
};
{ const g = FORM.head, sc = (p, i) => { for (const k of [0, 1, 2]) p[i + k] = (p[i + k] - HC[k]) * HS + HC[k]; }; for (const p of [...g.l, ...g.cut]) { sc(p, 2); if (p[0] === 'e') for (const k of [5, 6, 7]) p[k] *= HS; else { sc(p, 7); p[5] *= HS; p[10] *= HS; } } } // drawn at one size, used at another
/* fat and slack skin that only show in some poses */
export const EXTRA = { // 'root': where she lies, not where a bone is
  loaf: { k: 5.5, l: [e('root', 0, 4.4, 8.6, 7.6, 9.4, 7.7, 4), e('root', 3.3, 1.7, 11.6, 4.3, 3.3, 4.9, 3), e('root', -3.3, 1.7, 11.6, 4.3, 3.3, 4.9, 3) /* folded arms, under the bib */, e('root', 0, 4.8, .5, 7.3, 10.1, 11.5, 4), e('root', 0, 4.4, -9.2, 7.9, 9.6, 8.8, 4)] },
  adrift: { k: 5.5, l: [e('root', 0, 4.4, 8.6, 7.6, 9.4, 7.7, 4), e('root', 0, 4.8, .5, 7.3, 10.1, 11.5, 4), e('root', 0, 4.4, -9.2, 7.9, 9.6, 8.8, 4)] },
  curl: { k: 2.6, l: [-78, -40, 0, 38, 74].map(a => { const f = a * Math.PI / 180, r = 9.0; return e('root', 1.2 - r * Math.cos(f), 4.6, 1.2 + r * Math.sin(f), 5.9, 6.3, 6.6, 4); }) } };

const mirror = p => { const o = p.slice(), sw = n => { const s = n + 'R'; return BI[s] !== undefined ? s : n; }; if (o[0] === 'e') { o[1] = sw(o[1]); o[2] = -o[2]; } else { o[1] = sw(o[1]); o[2] = -o[2]; o[6] = sw(o[6]); o[7] = -o[7]; } return o; }, left = p => { const o = p.slice(), sw = n => BI[n + 'L'] !== undefined ? n + 'L' : n; o[1] = sw(o[1]); if (o[0] === 'c') o[6] = sw(o[6]); return o; };
/* the list as groups: torso, limbs left and right, tail, head */
const groups = () => { const out = []; for (const [n, g] of Object.entries(FORM)) { const both = l => l.flatMap(p => Math.abs(p[2]) > .01 ? [left(p), mirror(p)] : [p]); if (g.side) { out.push({ n: n + 'L', k: g.k, l: g.l.map(left) }, { n: n + 'R', k: g.k, l: g.l.map(mirror) }); } else out.push({ n, k: g.k, l: both(g.l), cut: g.cut && both(g.cut) }); } return out; };

/* the surface in a pose: P, Q as solve() leaves them (metres). dist(x, y, z) in centimetres, less than 0 inside */
export function posed(P, Q, { name, floor, flat } = {}) {
  const tmp = new Float64Array(3), place = (b, x, y, z) => { if (b === 'root') return [x, y, z]; const i = BI[b]; if (i === undefined) throw new Error('no bone ' + b); qv(tmp, 0, Q, i * 4, x - REST[i * 3] * 100, y - REST[i * 3 + 1] * 100, z - REST[i * 3 + 2] * 100); return [tmp[0] + P[i * 3] * 100, tmp[1] + P[i * 3 + 1] * 100, tmp[2] + P[i * 3 + 2] * 100]; };
  const make = p => { if (p[0] === 'e') { const [, b, x, y, z, rx, ry, rz, k, o] = p, i = BI[b] * 4; return { e: 1, k, c: place(b, x, y, z), r: [rx, ry, rz], q: b === 'root' ? [0, -Math.sin((o || 0) / 2), 0, Math.cos((o || 0) / 2)] : [-Q[i], -Q[i + 1], -Q[i + 2], Q[i + 3]] }; } const [, b, x, y, z, r, b2, x2, y2, z2, r2, k] = p, a = place(b, x, y, z), d = place(b2, x2, y2, z2); return { k, a, ba: [d[0] - a[0], d[1] - a[1], d[2] - a[2]], r, r2 }; };
  const G = groups().map(g => { const l = g.l.map(make); return { ...g, l, cut: (g.cut || []).map(make) }; }); if (name && EXTRA[name]) G.push({ n: 'extra', k: EXTRA[name].k, l: EXTRA[name].l.map(make), cut: [] });
  // a ball round each group, so that far away things cost nothing
  for (const g of G) { let x = 0, y = 0, z = 0, n = 0; for (const p of g.l) { const a = p.c || p.a; x += a[0]; y += a[1]; z += a[2]; n++; } g.o = [x / n, y / n, z / n]; g.R = 0; for (const p of g.l) for (const a of p.e ? [p.c] : [p.a, [p.a[0] + p.ba[0], p.a[1] + p.ba[1], p.a[2] + p.ba[2]]]) g.R = Math.max(g.R, H(a[0] - g.o[0], a[1] - g.o[1], a[2] - g.o[2]) + (p.e ? Math.max(...p.r) : Math.max(p.r, p.r2))); g.R += 1; }
  const v = new Float64Array(3), one = (p, x, y, z) => { if (p.e) { const q = p.q; qv(v, 0, q, 0, x - p.c[0], y - p.c[1], z - p.c[2]); const [a, b, d] = p.r, k0 = H(v[0] / a, v[1] / b, v[2] / d), k1 = H(v[0] / (a * a), v[1] / (b * b), v[2] / (d * d)); return k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -Math.min(a, b, d); } const px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], b = p.ba, t = cl((px * b[0] + py * b[1] + pz * b[2]) / (b[0] * b[0] + b[1] * b[1] + b[2] * b[2] + 1e-9)); return H(px - b[0] * t, py - b[1] * t, pz - b[2] * t) - mix(p.r, p.r2, t); };
  const group = (g, x, y, z, lim) => { const f = H(x - g.o[0], y - g.o[1], z - g.o[2]) - g.R; if (f > lim) return f; let d = 1e9; for (const p of g.l) d = d > 1e8 ? one(p, x, y, z) : smin(d, one(p, x, y, z), p.k); for (const p of g.cut) d = smax(d, -one(p, x, y, z), p.k); return d; };
  const dist = (x, y, z) => { let d = 1e9; for (const g of G) { if (flat !== undefined && /^(fore|hind)/.test(g.n)) continue; const q = group(g, x, y, z, d > 1e8 ? 1e9 : Math.max(0, d) + 4); d = d > 1e8 ? q : smin(d, q, g.k); } if (flat !== undefined) { d = smax(d, flat - y, 1.4); for (const g of G) if (/^(fore|hind)/.test(g.n)) d = smin(d, group(g, x, y, z, Math.max(0, d) + 4), .5); } /* a flat underside with the paws standing out from it */ return floor === undefined ? d : smax(d, floor - y, .5); };
  /* how far each point is from the flesh of each bone */
  dist.bones = V => V.map(p => { const o = new Float64Array(NB).fill(1e3), G2 = groups(); for (const g of G2) for (const q of g.l) { const m = make(q), d = one(m, ...p); if (q[0] === 'e') o[BI[q[1]]] = Math.min(o[BI[q[1]]], d); else { const b = m.ba, t = cl(((p[0] - m.a[0]) * b[0] + (p[1] - m.a[1]) * b[1] + (p[2] - m.a[2]) * b[2]) / (b[0] ** 2 + b[1] ** 2 + b[2] ** 2)), k = q[1] === 'chest' && q[6] === 'neck2' ? (t < .3 ? 'chest' : t < .72 ? 'neck1' : 'neck2') : t < .5 ? q[1] : q[6]; o[BI[k]] = Math.min(o[BI[k]], d); } } return o; });
  dist.group = (n, x, y, z) => group(G.find(g => g.n === n), x, y, z, 1e9);
  dist.grad = (o, x, y, z, e = .04) => { const a = dist(x + e, y, z) - dist(x - e, y, z), b = dist(x, y + e, z) - dist(x, y - e, z), c = dist(x, y, z + e) - dist(x, y, z - e), l = H(a, b, c) || 1; o[0] = a / l; o[1] = b / l; o[2] = c / l; return l / (2 * e); };
  return dist;
}
export { cl, mix, ss, smin, smax, EYE };
