// Geometry kit: primitives with metric UVs and light-map charts, a transform stack, and one batch per room and material.
import * as THREE from 'three';
import { MAT } from './materials.js';
import { LITE, TINY, NODE } from './device.js';
import { roomMat, roomUniforms } from './core.js';
export { MAT };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
let seed = 7; export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = (seed - 1) / 2147483646; return b === undefined ? r * a : a + r * (b - a); };
export const reseed = s => { seed = s; }, pick = a => a[Math.floor(rnd() * a.length)];
const cache = new Map(), memo = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, g = f()); return g; };
// weaker machines get fewer segments, but only on shapes that carry no light-map chart: a chart must be the same size everywhere, or the map baked at full detail no longer fits
const SG = n => !LITE || n <= 8 ? n : Math.max(8, Math.round(n * (TINY ? .5 : .7)));
// id: which chart each vertex belongs to (255: never light-mapped). uv doubles as the chart's shape, in metres.
const geo = (p, n, u, i, id) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setIndex(i); if (n) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); else g.computeVertexNormals(); if (id) g.userData.id = id; return g; };
/* a surface from rows of points. closeU welds first and last columns' normals. Charts follow the parametrisation. */
export const grid = (nu, nv, f, o = {}) => {
  const P = [], T = [], I = [], pt = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv, i, j); pt.push(q); P.push(q[0], q[1], q[2]); }
  const at = (i, j) => pt[j * (nu + 1) + i], D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), us = Array(nu + 1).fill(0), vs = Array(nv + 1).fill(0);
  for (let i = 1; i <= nu; i++) { let m = 0; for (let j = 0; j <= nv; j++) m = Math.max(m, D(at(i, j), at(i - 1, j))); us[i] = us[i - 1] + m; } for (let j = 1; j <= nv; j++) { let m = 0; for (let i = 0; i <= nu; i++) m = Math.max(m, D(at(i, j), at(i, j - 1))); vs[j] = vs[j - 1] + m; }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) T.push(us[i], vs[j]);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (o.flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c); }
  if (o.to) { let d = 0; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; d += (uy * vz - uz * vy) * (o.to[0] - P[a]) + (uz * vx - ux * vz) * (o.to[1] - P[a + 1]) + (ux * vy - uy * vx) * (o.to[2] - P[a + 2]); } if (d < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } // face a given point
  const g = geo(P, null, T, I, new Uint8Array(P.length / 3)), n = g.attributes.normal.array, weld = (a, b) => { for (let c = 0; c < 3; c++) { const m = n[a * 3 + c] + n[b * 3 + c]; n[a * 3 + c] = n[b * 3 + c] = m; } const na = V(n[a * 3], n[a * 3 + 1], n[a * 3 + 2]).normalize(); for (const q of [a, b]) { n[q * 3] = na.x; n[q * 3 + 1] = na.y; n[q * 3 + 2] = na.z; } };
  if (o.closeU) for (let j = 0; j <= nv; j++) weld(j * (nu + 1), j * (nu + 1) + nu); if (o.closeV) for (let i = 0; i <= nu; i++) weld(i, nv * (nu + 1) + i); return g;
};
const merge = gs => { const P = [], N = [], T = [], I = [], id = []; let b = 0, k = 0; for (const g of gs) { const p = g.attributes.position.array, c = p.length / 3; P.push(...p); N.push(...g.attributes.normal.array); T.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(i + b); let m = 0; for (let i = 0; i < c; i++) { const q = g.userData.id ? g.userData.id[i] : 255; id.push(q === 255 ? 255 : q + k); if (q !== 255) m = Math.max(m, q + 1); } k += m; b += c; } return geo(P, N, T, I, Uint8Array.from(id)); };
const cr = (pts, closed, n, t = .5) => new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V(...p)), closed, 'catmullrom', t).getSpacedPoints(n);
// split a 2-D profile at its corners so each face keeps a crisp edge
const strips = (pr, ang = .5) => { const out = [[pr[0]]]; for (let i = 1; i < pr.length; i++) { out.at(-1).push(pr[i]); if (i < pr.length - 1) { const a = Math.atan2(pr[i][1] - pr[i - 1][1], pr[i][0] - pr[i - 1][0]), b = Math.atan2(pr[i + 1][1] - pr[i][1], pr[i + 1][0] - pr[i][0]); if (Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) > ang) out.push([pr[i]]); } } return out; };

/* three's extrusions give every triangle three corners of its own. Corners that agree in every way are shared here, which looks the same and takes about half the memory.
   On weaker machines the light is also carried smoothly round curves, so that more corners can be shared */
const weld = (P, N, T, id) => {
  const c = P.length / 3, size = 1 << Math.ceil(Math.log2(c * 2 + 2)), mask = size - 1, table = new Int32Array(size), q = (v, k) => Math.round(v * k), mix = (h, v) => Math.imul(h ^ v, 0x9E3779B1) ^ (h >>> 15), at = new Int32Array(c), px = new Int32Array(c), py = new Int32Array(c), pz = new Int32Array(c);
  for (let i = 0; i < c; i++) { px[i] = q(P[i * 3], 2e5); py[i] = q(P[i * 3 + 1], 2e5); pz[i] = q(P[i * 3 + 2], 2e5); let h = mix(mix(mix(17, px[i]), py[i]), pz[i]) & mask; for (; ;) { const j = table[h] - 1; if (j < 0) { table[h] = i + 1; at[i] = i; break; } if (px[j] === px[i] && py[j] === py[i] && pz[j] === pz[i]) { at[i] = j; break; } h = h + 1 & mask; } } // at: the first corner in the same place
  if (LITE) { const next = new Int32Array(c).fill(-1), head = new Int32Array(c).fill(-1), M = new Float32Array(N); for (let i = 0; i < c; i++) if (id[i] === 255) { next[i] = head[at[i]]; head[at[i]] = i; } for (let i = 0; i < c; i++) if (id[i] === 255) { const a = i * 3; let x = 0, y = 0, z = 0; for (let j = head[at[i]]; j >= 0; j = next[j]) { const b = j * 3; if (M[a] * M[b] + M[a + 1] * M[b + 1] + M[a + 2] * M[b + 2] > .78) { x += M[b]; y += M[b + 1]; z += M[b + 2]; } } const l = Math.hypot(x, y, z) || 1; N[a] = x / l; N[a + 1] = y / l; N[a + 2] = z / l; } }
  table.fill(0); const I = new Uint32Array(c), first = []; for (let i = 0; i < c; i++) { const a = i * 3, u = i * 2, nx = q(N[a], 200), ny = q(N[a + 1], 200), nz = q(N[a + 2], 200), s = q(T[u], 1e4), t = q(T[u + 1], 1e4); let h = mix(mix(mix(mix(mix(mix(at[i], nx), ny), nz), s), t), id[i]) & mask; for (; ;) { const k = table[h] - 1; if (k < 0) { table[h] = first.length + 1; I[i] = first.length; first.push(i); break; } const j = first[k], b = j * 3; if (at[j] === at[i] && id[j] === id[i] && q(N[b], 200) === nx && q(N[b + 1], 200) === ny && q(N[b + 2], 200) === nz && q(T[j * 2], 1e4) === s && q(T[j * 2 + 1], 1e4) === t) { I[i] = k; break; } h = h + 1 & mask; } }
  const n = first.length, p = new Float32Array(n * 3), m = new Float32Array(n * 3), v = new Float32Array(n * 2), d = new Uint8Array(n); first.forEach((i, k) => { for (let j = 0; j < 3; j++) { p[k * 3 + j] = P[i * 3 + j]; m[k * 3 + j] = N[i * 3 + j]; } v[k * 2] = T[i * 2]; v[k * 2 + 1] = T[i * 2 + 1]; d[k] = id[i]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setAttribute('uv', new THREE.BufferAttribute(v, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.userData.id = d; return g;
};
// turned shapes too small to be given a place in the light map can also have fewer sides on weaker machines
const small = (pts, arc = TAU) => { let r = 0, l = 0; for (let i = 0; i < pts.length; i++) { r = Math.max(r, Math.abs(pts[i][0])); if (i) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); } const w = r * arc; return w * l < .07 || Math.min(w, l) < .09; };

export const G = {
  // rounded box
  box(w, h, d, r = .012, s = 1) {
    const soft = r > 0 && s > 0 ? Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4) * .29289 : 0; if (r === 0 || (LITE && r <= .008)) s = 0; r = !s ? 0 : Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    return memo(`b${w.toFixed(4)},${h.toFixed(4)},${d.toFixed(4)},${r.toFixed(4)},${s},${soft.toFixed(5)}`, () => {
      const n = 2 * s + 1, P = [], N = [], T = [], I = [], id = [], H = [w / 2, h / 2, d / 2], F = [[0, 1, 2, 1], [0, 1, 2, -1], [2, 1, 0, -1], [2, 1, 0, 1], [0, 2, 1, -1], [0, 2, 1, 1]];
      const lin = i => !s ? [i ? 1 : -1, 0] : i <= s ? [-1, Math.tan((i / s - 1) * PI / 4)] : [1, Math.tan(((i - s - 1) / s) * PI / 4)];
      F.forEach(([a, b, c, sg], fi) => {
        const base = P.length / 3;
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const [sa, ta] = lin(i), [sb, tb] = lin(j), q = [0, 0, 0], dn = [0, 0, 0]; dn[a] = ta; dn[b] = tb; dn[c] = sg; const L = Math.hypot(...dn); dn[0] /= L; dn[1] /= L; dn[2] /= L; q[a] = sa * (H[a] - r) + dn[a] * r; q[b] = sb * (H[b] - r) + dn[b] * r; q[c] = sg * (H[c] - r) + dn[c] * r; P.push(...q); N.push(...dn); T.push(...(!s && soft ? [H[a] + Math.sign(q[a]) * (H[a] - soft), H[b] + Math.sign(q[b]) * (H[b] - soft)] : [q[a] + H[a], q[b] + H[b]])); id.push(fi); } // a box whose bevel was dropped keeps the bevelled box's chart
        const e = [0, 0, 0], f = [0, 0, 0]; e[a] = 1; f[b] = 1; const x = e[(c + 1) % 3] * f[(c + 2) % 3] - e[(c + 2) % 3] * f[(c + 1) % 3], ccw = x * sg > 0;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i; ccw ? I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1) : I.push(k, k + n + 2, k + 1, k, k + n + 1, k + n + 2); }
      }); return geo(P, N, T, I, Uint8Array.from(id));
    });
  },
  // profile [[r, y], ...] going up the outside; corners stay sharp
  lathe(pts, s = 32, o = {}) { const { arc = TAU, a0 = 0, ang = .5, flip = false } = o; return memo('l' + pts.join() + [s, arc, a0, ang, flip], () => merge(strips(pts, ang).map(st => grid(s, st.length - 1, (u, v, i, j) => { const a = a0 + u * arc; return [Math.sin(a) * st[j][0], st[j][1], Math.cos(a) * st[j][0]]; }, { closeU: arc > 6.28, flip })))); },
  cyl(rt, rb, h, s = 24, open = false) { const b = Math.min(.004, rt * .2, rb * .2, h * .2) , e = 1e-4; return G.lathe(open ? [[rb, -h / 2], [rt, h / 2]] : [[e, -h / 2], [rb - b, -h / 2], [rb, -h / 2 + b], [rt, h / 2 - b], [rt - b, h / 2], [e, h / 2]], s, { ang: .5 }); },
  sph(r, s = 20, t = 14) { s = SG(s); t = SG(t); return memo(`s${r},${s},${t}`, () => { const g = new THREE.SphereGeometry(r, s, t), u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] *= TAU * r; u[i + 1] *= PI * r; } return g; }); },
  hemi(r, s = 20, t = 8) { return G.lathe(Array.from({ length: t + 1 }, (_, i) => [Math.max(1e-4, Math.cos(i / t * PI / 2) * r), Math.sin(i / t * PI / 2) * r]), s); },
  tor(R, r, s = 32, t = 10, arc = TAU) { s = SG(s); t = SG(t); return memo(`t${R},${r},${s},${t},${arc}`, () => { const g = new THREE.TorusGeometry(R, r, t, s, arc), u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] *= R * arc; u[i + 1] *= TAU * r; } return g; }); },
  cap(r, l, s = 14, t = 6) { s = SG(s); return memo(`p${r},${l},${s},${t}`, () => { const g = new THREE.CapsuleGeometry(r, l, t, s), u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] *= TAU * r; u[i + 1] *= l + 3 * r; } return g; }); },
  disc(r, s = 40, r0 = 0) { return G.lathe([[r, 0], [Math.max(r0, 1e-4), 0]], s); },
  plane(w, h, a = 1, b = 1) { return memo(`P${w},${h},${a},${b}`, () => grid(a, b, (u, v) => [(u - .5) * w, (v - .5) * h, 0])); }, // faces +z
  floor(w, d, a = 1, b = 1) { return memo(`F${w},${d},${a},${b}`, () => grid(a, b, (u, v) => [(u - .5) * w, 0, (.5 - v) * d])); }, // faces up
  quad(w, h) { return memo(`q${w},${h}`, () => new THREE.PlaneGeometry(w, h)); }, // unit uv, for pictures
  tube(pts, r, o = {}) { const { closed = false, seg = Math.max(8, pts.length * 6), rad = 10, taper = null, tension = .5, cap = true } = o, n = seg, m = rad; const c = pts.length === 2 ? [0, 1].map(i => pts[i].isVector3 ? pts[i] : V(...pts[i])) : null, q = c ? Array.from({ length: 2 }, (_, i) => c[i]) : cr(pts, closed, n, tension), N = q.length - 1;
    const tan = q.map((p, i) => (closed ? q[(i + 1) % N].clone().sub(q[(i - 1 + N) % N]) : q[Math.min(N, i + 1)].clone().sub(q[Math.max(0, i - 1)])).normalize()); let nn = Math.abs(tan[0].y) > .9 ? V(1, 0, 0) : V(0, 1, 0); const fr = tan.map(t => { nn = nn.clone().addScaledVector(t, -nn.dot(t)).normalize(); return [nn, V().crossVectors(t, nn)]; });
    const g = grid(m, N, (u, v, i, j) => { const a = -u * TAU, k = r * (taper ? taper(j / N) : 1), [x, y] = fr[j], p = q[j]; return [p.x + (x.x * Math.cos(a) + y.x * Math.sin(a)) * k, p.y + (x.y * Math.cos(a) + y.y * Math.sin(a)) * k, p.z + (x.z * Math.cos(a) + y.z * Math.sin(a)) * k]; }, { closeU: 1, closeV: closed, flip: 1 }); if (cap && !closed) g.userData.ends = [q[0], q[N], r * (taper ? taper(0) : 1), r * (taper ? taper(1) : 1)]; return g; },
  /* a profile [[out, up], ...] carried along a path of [x, y, z, yaw]; 'out' points to the path's right */
  sweep(profile, path, o = {}) { const pr = o.close ? [...profile, profile[0]] : profile; return merge(strips(pr, o.ang ?? .5).flatMap(st => { const out = [], M = o.max ?? 1e9; let a = 0; while (a < path.length - 1) { let b = a, L = 0; while (b < path.length - 1 && L < M) { L += Math.hypot(path[b + 1][0] - path[b][0], path[b + 1][2] - path[b][2]); b++; } const p = path.slice(a, b + 1); out.push(grid(p.length - 1, st.length - 1, (u, v, i, j) => { const [x, y, z, w] = p[i], [q, h] = st[j]; return [x + Math.cos(w) * q, y + h, z - Math.sin(w) * q]; }, { flip: o.flip })); a = b; } return out; })); },
  // flat plate from an outline (x, y), centred on z = 0
  ext(shape, depth, o = {}) { const { b = .006, seg = 2, cs = 14 } = o; const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(depth - 2 * b, 1e-3), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: cs, bevelOffset: -b }).translate(0, 0, -depth / 2 + b); const p = g.attributes.position.array, n = g.attributes.normal.array, c = p.length / 3, id = new Uint8Array(c).fill(255), t = g.attributes.uv.array; for (let i = 0; i < c; i += 3) { const nz = (n[i * 3 + 2] + n[i * 3 + 5] + n[i * 3 + 8]) / 3; if (Math.abs(nz) > .9) for (let k = i; k < i + 3; k++) { id[k] = nz > 0 ? 0 : 1; t[k * 2] = p[k * 3]; t[k * 2 + 1] = p[k * 3 + 1]; } } return weld(p, n, t, id); },
  // cushion: superellipsoid
  pillow(w, h, d, e = .45, s = 20) { s = SG(s) + 1 >> 1 << 1; return memo(`w${w},${h},${d},${e},${s}`, () => { const g = new THREE.SphereGeometry(1, s, s >> 1), p = g.attributes.position.array, f = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k), u = g.attributes.uv.array;
    for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], q = Math.sqrt(Math.max(0, 1 - y * y)) || 1e-6, a = Math.atan2(p[i + 2], p[i]), rr = Math.pow(q, .55); p[i] = f(Math.cos(a), e) * rr * w / 2; p[i + 2] = f(Math.sin(a), e) * rr * d / 2; p[i + 1] = f(y, .8) * h / 2 * (1 - .22 * Math.pow(Math.abs(p[i] / (w / 2)) * Math.abs(p[i + 2] / (d / 2)), 1.5)); u[i / 3 * 2] = p[i]; u[i / 3 * 2 + 1] = p[i + 2] + p[i + 1]; }
    g.computeVertexNormals(); const n = g.attributes.normal.array; for (let j = 0; j <= s >> 1; j++) { const a = j * (s + 1) * 3, b = (j * (s + 1) + s) * 3; for (let c = 0; c < 3; c++) { const m = (n[a + c] + n[b + c]) / 2; n[a + c] = n[b + c] = m; } } return g; }); },
};
export const shp = (pts, r = 0) => { const s = new THREE.Shape(), n = pts.length; if (!r) { pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); return s; } pts.forEach((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], rr = p[2] ?? r, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(rr, la / 2, lb / 2), x = [p[0] + (a[0] - p[0]) / la * k, p[1] + (a[1] - p[1]) / la * k], y = [p[0] + (b[0] - p[0]) / lb * k, p[1] + (b[1] - p[1]) / lb * k]; i ? s.lineTo(...x) : s.moveTo(...x); s.quadraticCurveTo(p[0], p[1], ...y); }); s.closePath(); return s; };
export const rrect = (w, h, r) => shp([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r);
export const arcPath = (R, a0, a1, n, y = 0, cx = 0, cz = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.sin(a) * R, y, cz - Math.cos(a) * R, -a + (a1 > a0 ? PI / 2 : -PI / 2)]; });

const tM = new THREE.Matrix4(), tQ = new THREE.Quaternion(), tE = new THREE.Euler(), tP = V(), tS = V(), nm = new THREE.Matrix3(), col = new THREE.Color();
class Bucket {
  constructor(mat) { this.mat = mat; this.vb = []; this.ib = []; this.nv = 0; this.ni = 0; }
  verts(c) { let b = this.vb.at(-1); if (!b || b.n + c > b.cap) { const cap = Math.max(c, Math.min(16384, Math.max(256, this.nv))); this.vb.push(b = { cap, n: 0, P: new Float32Array(cap * 3), N: new Float32Array(cap * 3), T: new Float32Array(cap * 2), C: new Float32Array(cap * 3), L: new Float32Array(cap * 2), K: new Int32Array(cap).fill(-1) }); } return b; }
  index(c) { let b = this.ib.at(-1); if (!b || b.n + c > b.cap) { const cap = Math.max(c, Math.min(65536, Math.max(768, this.ni))); this.ib.push(b = { cap, n: 0, I: new Uint32Array(cap) }); } return b; }
}
export const KEEP = typeof location !== 'undefined' && /[?&]keep/.test(location.search), /* for tests that measure the building: keep the shapes after they reach the graphics card */ letGo = function () { if (!KEEP) this.array = null; }; export const attr = (a, n, norm) => new THREE.BufferAttribute(a, n, norm).onUpload(letGo);
export const flat = (b, pack) => { const n = b.nv, P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n * 2), C = new Float32Array(n * 3), L = new Float32Array(n * 2).fill(-1), I = new Uint32Array(b.ni); let v = 0, i = 0; for (const q of b.vb) { P.set(q.P.subarray(0, q.n * 3), v * 3); N.set(q.N.subarray(0, q.n * 3), v * 3); T.set(q.T.subarray(0, q.n * 2), v * 2); C.set(q.C.subarray(0, q.n * 3), v * 3); if (pack) for (let j = 0; j < q.n; j++) { const k = q.K[j]; if (k >= 0 && pack.pos[k]) { L[(v + j) * 2] = pack.pos[k][0] + q.L[j * 2]; L[(v + j) * 2 + 1] = pack.pos[k][1] + q.L[j * 2 + 1]; } } v += q.n; } for (const q of b.ib) { I.set(q.I.subarray(0, q.n), i); i += q.n; } return { P, N, T, C, L, I, n }; };
const toGeo = (b, pack) => { const { P, N, T, C, L, I, n } = flat(b, pack), g = new THREE.BufferGeometry(), Nb = new Int8Array(n * 4), Ch = new Uint16Array(n * 4), H = THREE.DataUtils.toHalfFloat; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { Nb[i * 4 + c] = Math.round(N[i * 3 + c] * 127); Ch[i * 4 + c] = H(C[i * 3 + c]); }
  g.setAttribute('position', attr(P, 3)); const nb = new THREE.InterleavedBuffer(Nb, 4); nb.onUpload(letGo); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute('uv', attr(T, 2)); const cb = new THREE.InterleavedBuffer(Ch, 4); cb.isFloat16BufferAttribute = true; cb.onUpload(letGo); g.setAttribute('color', new THREE.InterleavedBufferAttribute(cb, 3, 0));
  const Lm = new Int16Array(n * 2).fill(-32767); if (pack) for (let i = 0; i < n; i++) if (L[i * 2] >= 0) { Lm[i * 2] = Math.round(L[i * 2] / pack.W * 32767); Lm[i * 2 + 1] = Math.round(L[i * 2 + 1] / pack.H * 32767); } g.setAttribute('lmuv', attr(Lm, 2, true)); g.setIndex(attr(n > 65535 ? I : new Uint16Array(I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; };
// shelves of charts, tallest first. Sizes are snapped to whole texels with a little slack first: sines differ in their last digit
// between Node and the browser, and one chart rounding the other way would shift every chart after it
const SHAPES = 2; // raise this when a primitive changes shape or facing but not size, so every light map baked before is reported as stale
const LMX = 1.7; /* light map detail over the rooms' own dens; changing it means baking everything again */
export const packCharts = ch => { const Z = ch.map(c => [Math.ceil(c.w - .02), Math.ceil(c.h - .02)]), W = Z.reduce((s, c) => s + (c[0] + 4) * (c[1] + 4), 0) > 420000 || Z.some(c => c[0] > 500) ? 1024 : 512, ord = ch.map((c, i) => i).sort((a, b) => Z[b][1] - Z[a][1] || Z[b][0] - Z[a][0] || a - b), pos = []; let x = 0, y = 0, sh = 0, hash = ch.length + 7919 * SHAPES; for (const i of ord) { const w = Z[i][0] + 4, h = Z[i][1] + 4; if (x + w > W) { x = 0; y += sh; sh = 0; } pos[i] = [x + 2, y + 2]; x += w; sh = Math.max(sh, h); } pos.forEach(p => { hash = (Math.imul(hash, 31) + p[0] * 4099 + p[1]) | 0; }); return { W, H: Math.max(4, Math.ceil((y + sh) / 4) * 4), pos, hash }; };

const NOCAST = new Set(['glass', 'tint', 'glow', 'alarm']);
/* A room under construction. Its frame: you come in at the origin and the room lies ahead, towards -z. */
export class Kit {
  constructor(o = {}) { this.m = new THREE.Matrix4(); this.st = []; this.cur = new Map(); this.bakeOnly = new Map(); this.charts = []; this.dens = (o.dens ?? 14) * LMX; this.u = o.u ?? null; this.group = new THREE.Group(); this.solids = []; this.zones = []; this.moving = []; }
  at(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) { this.st.push(this.m.clone()); this.m.multiply(tM.compose(tP.set(x, y, z), tQ.setFromEuler(tE.set(rx, ry || 0, rz, 'YXZ')), typeof s === 'number' ? tS.set(s, s, s) : tS.set(...s))); const r = fn?.(this); this.m = this.st.pop(); return r; }
  wp(x = 0, y = 0, z = 0) { return V(x, y, z).applyMatrix4(this.m); }
  yaw() { return Math.atan2(this.m.elements[8], this.m.elements[10]); }
  add(g, mat, o = {}) {
    const M = typeof mat === 'string' ? MAT[mat] : mat; if (!M) throw new Error('no material ' + mat); const set = o.set || this.cur; let b = set.get(M); if (!b) set.set(M, b = new Bucket(M));
    tM.compose(tP.set(o.x || 0, o.y || 0, o.z || 0), tQ.setFromEuler(tE.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), Array.isArray(o.s) ? tS.set(...o.s) : tS.setScalar(o.s || 1)).premultiply(this.m);
    const p = g.attributes.position.array, n = g.attributes.normal.array, t = g.attributes.uv.array, c = p.length / 3, e = tM.elements; nm.getNormalMatrix(tM); const f = nm.elements, { P, N, T, C, L, K, n: v0 } = b.verts(c), Bk = b.vb.at(-1), base = b.nv; let vi = Bk.n;
    let r = 1, gg = 1, bb = 1; if (M === MAT.glass && o.c === undefined) { r = gg = .02; bb = .025; } /* clear glass has next to no colour of its own; white would fog it */ if (o.c !== undefined) { if (Array.isArray(o.c)) [r, gg, bb] = o.c; else { col.set(o.c); r = col.r; gg = col.g; bb = col.b; } } const k = o.k ?? 1; r *= k; gg *= k; bb *= k;
    const tile = M.userData.tile || 1, us = o.us || 1, uo = o.uo ?? (M.userData.tile && !o.keep ? rnd() : 0) /* asks about the tile, not the picture: Node has no pictures, and both must draw the same random numbers */, sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]), sc = Math.max(sx, sy, sz);
    // charts worth a place in the light map
    let map = null; const id = g.userData.id; if (id && o.lm !== false && !M.userData.bake?.skip && !M.userData.bake?.emi && !M.userData.bake?.alert && set === this.cur && !this.nolm) {
      const bx = new Map(); for (let i = 0; i < c; i++) { if (id[i] === 255) continue; let q = bx.get(id[i]); if (!q) bx.set(id[i], q = [1e9, 1e9, -1e9, -1e9]); q[0] = Math.min(q[0], t[i * 2]); q[1] = Math.min(q[1], t[i * 2 + 1]); q[2] = Math.max(q[2], t[i * 2]); q[3] = Math.max(q[3], t[i * 2 + 1]); }
      const d = this.dens * sc * (o.ld ?? 1); map = new Map(); for (const [i, q] of bx) { const w = (q[2] - q[0]) * sc, h = (q[3] - q[1]) * sc; if (o.lm !== true && (w * h < .12 || Math.min(w, h) < .16)) continue; let kx = d, ky = d; const lim = 1000; if (w * d / sc > lim) kx = lim / (q[2] - q[0]); if (h * d / sc > lim) ky = lim / (q[3] - q[1]); const pw = Math.max(1, (q[2] - q[0]) * kx), ph = Math.max(1, (q[3] - q[1]) * ky); map.set(i, [this.charts.length, q[0], q[1], kx, ky]); this.charts.push({ w: pw, h: ph }); } if (!map.size) map = null; }
    // wood and brushed metal run along anything long and thin, unless told otherwise
    let turn = null; const gr = M.userData.grain, fid = g.userData.id; if (gr && fid && o.sw === undefined && !o.pl && !o.keep) { const ex = new Map(); for (let i = 0; i < c; i++) { const f = fid[i]; if (f === 255) continue; let q = ex.get(f); if (!q) ex.set(f, q = [1e9, 1e9, -1e9, -1e9]); q[0] = Math.min(q[0], t[i * 2]); q[1] = Math.min(q[1], t[i * 2 + 1]); q[2] = Math.max(q[2], t[i * 2]); q[3] = Math.max(q[3], t[i * 2 + 1]); } for (const [f, q] of ex) { const w = q[2] - q[0], h = q[3] - q[1]; if (gr === 'u' ? h > 2.5 * w : w > 2.5 * h) (turn ??= new Set()).add(f); } }
    for (let i = 0; i < c; i++, vi++) {
      const a = i * 3, A = vi * 3, W = vi * 2, x = p[a], y = p[a + 1], z = p[a + 2], nx = n[a], ny = n[a + 1], nz = n[a + 2];
      P[A] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[A + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[A + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const X = f[0] * nx + f[3] * ny + f[6] * nz, Y = f[1] * nx + f[4] * ny + f[7] * nz, Z = f[2] * nx + f[5] * ny + f[8] * nz, l = 1 / (Math.hypot(X, Y, Z) || 1); N[A] = X * l; N[A + 1] = Y * l; N[A + 2] = Z * l;
      if (o.keep) { T[W] = o.uv ? o.uv[0] + t[i * 2] * o.uv[2] : t[i * 2]; T[W + 1] = o.uv ? o.uv[1] + t[i * 2 + 1] * o.uv[3] : t[i * 2 + 1]; } else if (o.pl) { const [q, r] = o.pl; T[W] = P[A + q] / tile * us; T[W + 1] = P[A + r] / tile * us; } else if (o.sw || turn && turn.has(fid[i])) { T[W] = t[i * 2 + 1] * sc / tile * us + uo; T[W + 1] = t[i * 2] * sc / tile * us + uo * .7; } else { T[W] = t[i * 2] * sc / tile * us + uo; T[W + 1] = t[i * 2 + 1] * sc / tile * us + uo * .7; }
      let q = 1; if (o.g) q = o.g(x, y, z, i, nx, ny, nz); if (Array.isArray(q)) { C[A] = q[0]; C[A + 1] = q[1]; C[A + 2] = q[2]; } else { C[A] = r * q; C[A + 1] = gg * q; C[A + 2] = bb * q; }
      if (map) { const m = map.get(id[i]); if (m) { K[vi] = m[0]; L[W] = (t[i * 2] - m[1]) * m[3]; L[W + 1] = (t[i * 2 + 1] - m[2]) * m[4]; } }
    }
    Bk.n = vi; const src = g.index.array, ni = src.length, Ib = b.index(ni), II = Ib.I; let j = Ib.n; const flip = tM.determinant() < 0; for (let i = 0; i < ni; i += 3) { const a = src[i], d = src[i + 1]; II[j++] = (flip ? d : a) + base; II[j++] = (flip ? a : d) + base; II[j++] = src[i + 2] + base; } Ib.n = j; b.nv += c; b.ni += ni;
    if (g.userData.ends) { const [a, d, ra, rb] = g.userData.ends; this.at(o.x || 0, o.y || 0, o.z || 0, o.ry || 0, () => { if (ra > 1e-3) this.add(G.sph(ra, 10, 7), M, { x: a.x, y: a.y, z: a.z, c: o.c, k: o.k, set: o.set }); if (rb > 1e-3) this.add(G.sph(rb, 10, 7), M, { x: d.x, y: d.y, z: d.z, c: o.c, k: o.k, set: o.set }); }, o.s || 1, o.rx || 0, o.rz || 0); }
    return this;
  }
  box(w, h, d, mat, x, y, z, o = {}) { return this.add(G.box(w, h, d, o.r, o.sg), mat, { x, y, z, ...o }); }          // centred
  bx(w, h, d, mat, x, y, z, o = {}) { return this.add(G.box(w, h, d, o.r, o.sg), mat, { x, y: y + h / 2, z, ...o }); } // standing on y
  sides(n, pts, o) { if (!LITE || o.lm === true || o.ld) return n; const e = this.m.elements, k = Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10])) * (Array.isArray(o.s) ? Math.max(...o.s) : o.s || 1); return small(pts.map(p => [p[0] * k, p[1] * k]), o.arc) ? SG(n) : n; }
  cyl(rt, rb, h, mat, x, y, z, o = {}) { return this.add(G.cyl(rt, rb, h, this.sides(o.seg || 24, [[1e-4, 0], [rb, 0], [rt, h], [1e-4, h]], o), o.open), mat, { x, y: y + h / 2, z, ...o }); }
  sph(r, mat, x, y, z, o = {}) { return this.add(G.sph(r, o.seg || 18), mat, { x, y, z, ...o }); }
  tube(pts, r, mat, o = {}) { return this.add(G.tube(pts, r, o), mat, o); }
  lathe(pts, mat, x, y, z, o = {}) { return this.add(G.lathe(pts, this.sides(o.seg || 32, pts, o), o), mat, { x, y, z, ...o }); }
  plate(shape, depth, mat, x, y, z, o = {}) { return this.add(G.ext(shape, depth, o), mat, { x, y, z, ...o }); }
  // a glowing strip; k is its brightness
  glow(w, h, d, x, y, z, c, k = 4, o = {}) { return this.add(G.box(w, h, d, 0), 'glow', { x, y, z, c, k, ...o }); }
  // light the baker sees but the eye does not: size, place, aim (it shines along its local +z)
  lamp(w, h, x, y, z, c, k, o = {}) { return this.add(G.plane(w, h), 'glow', { x, y, z, c, k, ...o, set: this.bakeOnly }); }
  ghost(fn) { const c = this.cur; this.cur = this.bakeOnly; this.nolm = true; fn(this); this.nolm = false; this.cur = c; } // seen only by the baker (closed doors)
  /* where feet can go, in room space: rect [x0, x1, z0, z1], or circle, with a height or a function of (x, z) */
  zone(x0, x1, z0, z1, y = 0) { const a = this.wp(x0, 0, z0), b = this.wp(x1, 0, z1); this.zones.push({ x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z), y }); }
  round(x, z, r, y = 0) { const p = this.wp(x, 0, z); this.zones.push({ x: p.x, z: p.z, r, y }); }
  area(f, y = 0) { this.zones.push({ f, y }); } // f(x, z) true when inside
  solid(x0, x1, z0, z1, y0 = 0, y1 = 1.2) { const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => this.wp(x, 0, z)), yy = this.wp(0, y0, 0).y, y2 = this.wp(0, y1, 0).y; this.solids.push({ q: c.map(p => [p.x, p.z]), y0: yy, y1: y2 }); }
  post(x, z, r, y0 = 0, y1 = 2) { const p = this.wp(x, y0, z); this.solids.push({ x: p.x, z: p.z, r, y0: p.y, y1: p.y + y1 - y0 }); }
  // a separate object that will move: built in its own frame, lit by the probes
  part(fn, o = {}) { const pm = this.m, pc = this.cur, pn = this.nolm; this.m = new THREE.Matrix4(); this.cur = new Map(); this.nolm = true; const g = new THREE.Group(), pg = this.pg; this.pg = g; fn(this); for (const b of this.cur.values()) { if (!b.nv) continue; const me = new THREE.Mesh(NODE ? new THREE.BufferGeometry() : toGeo(b), this.mat(b.mat)); me.castShadow = o.cast ?? !NOCAST.has(b.mat.name); me.receiveShadow = true; me.userData.mat = b.mat.name; g.add(me); } if (o.head && !NODE) (this.heads ??= []).push(g); /* people keep their faces out of it, wherever it goes */ this.m = pm; this.cur = pc; this.nolm = pn; this.pg = pg; g.applyMatrix4(this.m); (pg || this.group).add(g); return g; }
  put(obj) { obj.applyMatrix4(this.m); (this.pg || this.group).add(obj); return obj; }
  mat(m) { this.mats ??= new Map(); let r = this.mats.get(m); if (!r) { this.mats.set(m, r = this.u ? roomMat(m, this.u) : m); if (this.u?.uRo.value) r.defines = { ...(r.defines || {}), SC_FOG: '' }; } return r; }
  finish(o = {}) { const pack = this.pack = packCharts(this.charts); let tris = 0, dc = 0; for (const b of this.cur.values()) { if (!b.nv) continue; const me = new THREE.Mesh(toGeo(b, pack), this.mat(b.mat)); if (o.head) o.head.add(me.geometry, b.mat.name); me.name = b.mat.name; me.castShadow = !!o.cast && !NOCAST.has(b.mat.name); me.receiveShadow = !NOCAST.has(b.mat.name); me.matrixAutoUpdate = false; if (b.mat.transparent) me.renderOrder = 5; this.group.add(me); tris += b.ni / 3; dc++; } if (o.head) { for (const g of this.heads || []) o.head.part(g, g.children.filter(c => c.isMesh)); this.group.updateMatrixWorld(true); this.group.traverse(q => { if (q.isMesh && q.userData.head) o.head.add(q.geometry, '', q.matrixWorld); }); o.head.done(); } this.cur.clear(); this.bakeOnly.clear(); this.stats = { tris, dc, W: pack.W, H: pack.H, hash: pack.hash, charts: this.charts.length }; this.charts = []; return this.group; }
}
export const clearKit = () => cache.clear();
