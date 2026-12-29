// The cat flaps. One in every compartment, low in a wall, each made to look as if it had always been a part of that wall; and the grilles, which are the same thing for looking and not for going.
//   flap(k, { style, w, h, sill, t, c, ... })    stand the kit on the floor at the face of the wall, +z into the room. It cuts a real hole, lines it, hangs the leaf and writes it down in k.flaps
//   grille(k, { id, w, h, t, style, ... })       the same at any height, with slats in it, into k.grilles. Stand the kit in the middle of it
//   W.rooms[id].flaps = [{ at: [x, y, z], face, w, h, to, leaf, dark, style }]    in the room's own frame: at is the middle of the sill, face the way one looks out into the room (people's yaw)
// The hole is cut out of whatever has been built there already (cut), so call it after the walls. Behind the leaf hangs a black sheet that only shows to the room: until somebody opens the way behind it, there is nothing there.
import * as THREE from 'three';
import { G, PI, rrect, shp, rnd, grid } from './kit.js';
import { sign } from './screens.js';

/* take a box out of everything built so far. x, y, z are in the frame the kit stands in. Triangles are cut at its sides, and what lies inside is left out; their light-map charts do not change, so nothing has to be baked again for its sake */
const inv = new THREE.Matrix4();
export function cut(k, x0, x1, y0, y1, z0, z1) {
  inv.copy(k.m).invert(); const e = inv.elements, L = [[x0, x1], [y0, y1], [z0, z1]];
  for (const b of k.cur.values()) { if (!b.nv) continue; const chunks = b.vb, first = []; let n = 0; for (const q of chunks) { first.push(n); n += q.n; } const Z = new Float32Array(n), X = new Float32Array(n), Y = new Float32Array(n); 
    chunks.forEach((q, c) => { for (let i = 0, o = first[c]; i < q.n; i++, o++) { const a = i * 3, x = q.P[a], y = q.P[a + 1], z = q.P[a + 2]; X[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; Y[o] = e[1] * x + e[5] * y + e[9] * z + e[13]; Z[o] = e[2] * x + e[6] * y + e[10] * z + e[14]; } });
    const at = i => { let c = first.length - 1; while (first[c] > i) c--; return [chunks[c], i - first[c]]; }, add = []; let gone = 0;
    for (const q of b.ib) { let w = 0; for (let t = 0; t < q.n; t += 3) { const i = q.I[t], j = q.I[t + 1], m = q.I[t + 2]; if (Z[i] > z1 && Z[j] > z1 && Z[m] > z1 || Z[i] < z0 && Z[j] < z0 && Z[m] < z0 || X[i] > x1 && X[j] > x1 && X[m] > x1 || X[i] < x0 && X[j] < x0 && X[m] < x0 || Y[i] > y1 && Y[j] > y1 && Y[m] > y1 || Y[i] < y0 && Y[j] < y0 && Y[m] < y0) { q.I[w] = i; q.I[w + 1] = j; q.I[w + 2] = m; w += 3; continue; }
        // a corner is [x, y, z, weight of i, of j, of m]; the triangle is halved at each side in turn, and the half outside is kept
        let P = [[X[i], Y[i], Z[i], 1, 0, 0], [X[j], Y[j], Z[j], 0, 1, 0], [X[m], Y[m], Z[m], 0, 0, 1]]; const keep = []; for (let a = 0; a < 3 && P.length > 2; a++) for (const s of [0, 1]) { const lim = L[a][s], out = p => s ? p[a] - lim : lim - p[a], A = [], B = []; for (let u = 0; u < P.length; u++) { const p = P[u], r = P[(u + 1) % P.length], d = out(p), f = out(r); (d > 1e-6 ? A : B).push(p); if (d > 1e-6 !== f > 1e-6) { const g = d / (d - f), c = p.map((v, h) => v + (r[h] - v) * g); A.push(c); B.push(c); } } if (A.length > 2) keep.push(A); P = B; if (P.length < 3) break; }
        if (P.length < 3) { q.I[w] = i; q.I[w + 1] = j; q.I[w + 2] = m; w += 3; continue; } gone++; for (const A of keep) for (let u = 1; u < A.length - 1; u++) add.push([i, j, m, A[0], A[u], A[u + 1]]); }
      b.ni -= q.n - w; q.n = w; }
    if (!add.length && !gone) continue;
    for (const [i, j, m, ...A] of add) { const src = [at(i), at(j), at(m)], base = b.nv, B = b.verts(3), o = B.n; A.forEach((p, u) => { const W = p.slice(3), mixed = (key, c, out) => { for (let v = 0; v < c; v++) { let s = 0; for (let h = 0; h < 3; h++) s += src[h][0][key][src[h][1] * c + v] * W[h]; out[(o + u) * c + v] = s; } }; mixed('P', 3, B.P); mixed('N', 3, B.N); mixed('T', 2, B.T); mixed('C', 3, B.C); mixed('L', 2, B.L); B.K[o + u] = src[0][0].K[src[0][1]]; }); B.n += 3; b.nv += 3; const I = b.index(3); I.I[I.n] = base; I.I[I.n + 1] = base + 1; I.I[I.n + 2] = base + 2; I.n += 3; b.ni += 3; } } }

/* a little fur, caught on an edge: along x, w wide, standing out towards +z */
export const fur = (k, x, y, z, w, n = 26, o = {}) => { for (let i = 0; i < n; i++) { const a = rnd(-.5, .5) * w, l = rnd(.007, .019) * (o.l || 1), s = rnd(-.6, .6), g = rnd(.30, .62); k.tube([[a, 0, 0], [a + s * l * .5, rnd(-.2, .5) * l, l * .6], [a + s * l * 1.1, rnd(-.6, .7) * l, l * rnd(.7, 1.1)]], .00042, 'matte', { x, y, z, rad: 3, seg: 3, cap: false, taper: t => 1 - .75 * t, c: [g, g * .985, g * .97], lm: false }); } };

const hole = (w, h, r) => new THREE.Path(rrect(w, h, r).getPoints(5).reverse());
const frame = (w, h, r, b, up = b, lo = b) => { const o = shp([[-w / 2 - b, -h / 2 - lo], [w / 2 + b, -h / 2 - lo], [w / 2 + b, h / 2 + up], [-w / 2 - b, h / 2 + up]], r + b * .4); o.holes.push(hole(w, h, r)); return o; };
/* an opening with a round top, as [across, up] from the middle of its sill, anticlockwise from the lower right */
export const arch = (w, h, r = w / 2 - .004, n = 12) => [[w / 2, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI / 2; return [w / 2 - r + Math.cos(a) * r, h - r + Math.sin(a) * r]; }), ...Array.from({ length: n + 1 }, (_, i) => { const a = PI / 2 + i / n * PI / 2; return [-w / 2 + r + Math.cos(a) * r, h - r + Math.sin(a) * r]; }), [-w / 2, 0]];
/* the way through the wall: its sides facing inwards, from the frame to where the ways begin */
const tunnel = (k, w, h, z0, z1, mat, c) => { const A = arch(w, h); k.add(grid(A.length - 1, 1, (u, v, i, j) => [A[i][0], A[i][1], j ? z1 : z0], { to: [0, h * .5, (z0 + z1) / 2] }), mat, { lm: false, c }); k.add(G.plane(w, z1 - z0), mat, { y: 0, z: (z0 + z1) / 2, rx: -PI / 2, lm: false, c }); };
const sleeve = (k, w, h, z0, z1, mat, c) => { const d = z1 - z0, z = (z0 + z1) / 2, o = { lm: false, ...(c !== undefined && { c }) }; k.add(G.plane(d, h), mat, { x: -w / 2, y: h / 2, z, ry: PI / 2, ...o }); k.add(G.plane(d, h), mat, { x: w / 2, y: h / 2, z, ry: -PI / 2, ...o }); k.add(G.plane(w, d), mat, { y: 0, z, rx: -PI / 2, ...o }); k.add(G.plane(w, d), mat, { y: h, z, rx: PI / 2, ...o }); };
/* what the room sees behind it while nothing is open there */
const night = (k, w, h, y, z) => k.part(() => k.add(G.plane(w, h), 'matte', { y: y + h / 2, z, c: 0x020202 }), { cast: false });

export function flap(k, o = {}) {
  const { w = .205, h = .225, sill = .034, t = .17, style = 'panel', r = .012 } = o, c = o.c ?? 0xffffff, z1 = o.z ?? .018; // t: how thick the wall is, with whatever stands behind it
  if (o.arch) { const r = w / 2 - .004, n = 8; cut(k, -w / 2 - .003, w / 2 + .003, sill - .002, sill + h - r, -t, .07); for (let i = 0; i < n; i++) { const a = i / n * PI / 2, b = (i + 1) / n * PI / 2, x = w / 2 - r + Math.cos(a) * r + .003; cut(k, -x, x, sill + h - r + Math.sin(a) * r, sill + h - r + Math.sin(b) * r + (i === n - 1 ? .003 : 0), -t, .07); } } /* in steps, which the frame covers */
  else cut(k, -w / 2 - .004, w / 2 + .004, sill - .002, sill + h + .004, -t, .07);
  const p = k.wp(0, sill, 0), F = { at: [p.x, p.y, p.z], face: k.yaw(), w, h, t, to: null, style }; (k.flaps ??= []).push(F);
  k.at(0, sill, 0, 0, () => { (o.arch ? tunnel : sleeve)(k, w, h, -t, z1 - .004, 'paint', o.liner ?? 0x57524a); F.dark = night(k, w, h, 0, -.045); k.box(w - .02, .0016, t * .8, 'brass', 0, .0009, -t * .45, { r: 0 }); /* worn bright by feet */ });
  if (o.own) { F.leaf = o.own(F); return F; } // a flap with a look of its own: it hangs the leaf itself
  const M = o.mat || 'paint', B = o.b ?? .020; k.at(0, sill, 0, 0, () => {
    // the frame round it, then the leaf: hung from the top, a little out of true
    k.plate(frame(w, h, r, B, o.up ?? B, Math.min(B, sill - .004)), z1, o.frame || M, 0, h / 2, z1 / 2, { b: .003, seg: 1, c: o.frameC ?? c, lm: false });
    k.at(0, h - .004, z1 * .45, 0, () => k.part(() => { F.leaf = k.part(() => { const lw = w - .008, lh = h - .010, th = .007, tilt = o.tilt ?? .010; k.at(0, 0, 0, 0, () => { k.plate(shp([[-lw / 2, -lh], [lw / 2, -lh + lw * tilt], [lw / 2, 0], [-lw / 2, 0]], .008), th, M, 0, 0, 0, { b: .0018, seg: 1, c, us: o.us });
      if (style === 'grille') { for (let i = 0; i < 6; i++) k.box(lw - .05, .006, .004, 'black', 0, -.035 - i * .026, th / 2 + .0008, { r: 0 }); }
      if (style === 'hatch') { for (const x of [-1, 1]) for (const y of [-.016, -lh + .018]) k.add(G.cyl(.0042, .0046, .003, 6), 'steel', { x: x * (lw / 2 - .014), y, z: th / 2 + .001, rx: PI / 2 }); }
      if (o.text) { sign(k, o.text, o.th ?? .015, { asp: o.asp ?? 7, y: -lh * .34, z: th / 2 + .0012, c: o.ink || '#2b1d14', size: .8, px: 60 }); }
      if (style === 'skirting') k.box(lw, .010, .006, M, 0, -.030, th / 2 + .001, { r: .002, c });
      if (o.more) o.more(F, lw, lh, th); }, 1, 0, 0); }); })); k.box(w * .8, .005, .008, 'brass', 0, h - .002, z1 * .45, { r: .002 }); // the pin it hangs on
    if (style === 'grille' || o.screw) k.add(G.cyl(.0055, .006, .003, 12), 'brass', { x: w / 2 + B * .5, y: h + (o.up ?? B) * .2 - .006, z: z1 + .001, rx: PI / 2 }); // one screw. There are places for three more
    if (style === 'grille' || o.screw) for (const [x, y] of [[-1, h], [-1, .012], [1, .012]]) k.add(G.cyl(.0036, .0036, .001, 10), 'black', { x: x * (w / 2 + B * .5), y: y === h ? h - .002 : y, z: z1 + .0002, rx: PI / 2 });
    k.at((o.hair ?? .3) * w, .006, z1 + .001, 0, () => fur(k, 0, 0, 0, .05, 22)); k.at(w / 2 - .001, h * .42, z1 - .002, 0, () => fur(k, 0, 0, 0, .05, 14), 1, 0, PI / 2); });
  return F; }

/* for looking out of. The room sees a small ventilator; from behind one sees the room */
export function grille(k, o = {}) {
  const { w = .30, h = .16, t = .17, n = Math.max(3, Math.round(h / .036)), z1 = .012, mat = 'dark' } = o, c = o.c ?? 0xffffff; cut(k, -w / 2, w / 2, -h / 2, h / 2, -t, .05);
  const p = k.wp(0, -h / 2, 0), F = { id: o.id, at: [p.x, p.y, p.z], face: k.yaw(), w, h, t }; (k.grilles ??= []).push(F); k.at(0, -h / 2, 0, 0, () => sleeve(k, w, h, -t, z1 - .003, 'paint', 0x3a3733)); F.dark = night(k, w, h, -h / 2, -.03);
  k.plate(frame(w, h, .006, .018), z1, o.frame || mat, 0, 0, z1 / 2, { b: .003, seg: 1, c: o.frameC ?? c, lm: false }); for (let i = 0; i < n; i++) k.box(w, .0035, .020, mat, 0, -h / 2 + (i + .5) * h / n, -.004, { rx: o.lean ?? .55, r: 0, c, lm: false }); for (let x = 1; x < Math.round(w / .10); x++) k.box(.004, h, .006, mat, -w / 2 + x * w / Math.round(w / .10), 0, -.012, { r: 0, c, lm: false });
  for (const x of [-1, 1]) k.add(G.cyl(.0045, .005, .003, 10), 'brass', { x: x * (w / 2 + .009), y: 0, z: z1 + .001, rx: PI / 2, lm: false }); return F; }
