// Runs in Node: builds one room exactly as the page does and hands its triangles to the light baker.
import { buildMaterials, MAT } from './materials.js';
import { buildScreens } from './screens.js';
import { Kit, flat, packCharts } from './kit.js';
import { LIST, BYID } from './rooms/index.js';
export const ids = () => LIST.filter(r => !r.nobake).map(r => r.id);
let up = false;
export function scene(id) {
  if (!up) { buildMaterials(null); buildScreens(); up = true; } const r = BYID[id], k = new Kit({ dens: r.dens }); r.build(k); const pack = packCharts(k.charts), T = []; let n = 0;
  for (const [set, lm] of [[k.cur, 1], [k.bakeOnly, 0]]) for (const b of set.values()) { const q = b.mat.userData.bake || {}; if (q.skip || !b.nv) continue; const f = flat(b, lm ? pack : null), alb = q.alb || [.5, .5, .5], a = new Float32Array(b.ni / 3 * 31); for (let t = 0; t < b.ni / 3; t++) { const o = t * 31; let cr = 0, cg = 0, cb = 0; for (let c = 0; c < 3; c++) { const i = f.I[t * 3 + c]; for (let d = 0; d < 3; d++) { a[o + c * 3 + d] = f.P[i * 3 + d]; a[o + 9 + c * 3 + d] = f.N[i * 3 + d]; } a[o + 18 + c * 2] = f.L[i * 2]; a[o + 19 + c * 2] = f.L[i * 2 + 1]; cr += f.C[i * 3] / 3; cg += f.C[i * 3 + 1] / 3; cb += f.C[i * 3 + 2] / 3; } const E = (q.emi || 0) * (b.mat.name === 'glow' ? r.gain ?? 4 : 1.5), A = q.emi ? (q.alb || [0, 0, 0]) : alb; const cl = v => Math.min(.92, Math.max(0, v)); a[o + 24] = q.emi ? A[0] : cl(cr * A[0]); a[o + 25] = q.emi ? A[1] : cl(cg * A[1]); a[o + 26] = q.emi ? A[2] : cl(cb * A[2]); a[o + 27] = cr * E; a[o + 28] = cg * E; a[o + 29] = cb * E; a[o + 30] = (q.alert || 0) * cr; } T.push(a); n += b.ni / 3; }
  const v = r.vol, st = v[6], nx = Math.max(2, Math.round((v[3] - v[0]) / st) + 1), ny = Math.max(2, Math.round((v[4] - v[1]) / st) + 1), nz = Math.max(2, Math.round((v[5] - v[2]) / st) + 1); const hd = Buffer.alloc(4 + 24 + 36); hd.write('SCB1', 0); [n, pack.W, pack.H, nx, ny, nz].forEach((x, i) => hd.writeInt32LE(x, 4 + i * 4)); [v[0], v[1], v[2], (v[3] - v[0]) / (nx - 1), (v[4] - v[1]) / (ny - 1), (v[5] - v[2]) / (nz - 1), ...(r.env || [0, 0, 0])].forEach((x, i) => hd.writeFloatLE(x, 28 + i * 4)); return { buf: Buffer.concat([hd, ...T.map(a => Buffer.from(a.buffer))]), W: pack.W, H: pack.H, hash: pack.hash, dim: [nx, ny, nz], tris: n };
}
