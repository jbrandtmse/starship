// All the lamplight of Low Harbour that stands still, and how much sky there is between the houses, gathered once into a block of air a hundred metres long (low-mats.js looks it up).
import * as THREE from 'three';
import { mine } from './core.js';
import { LITE, TINY } from './device.js';
import { LU, RANGE } from './low-mats.js';
import { LAMPS, H, cl } from './low-plan.js';
const LO = [-79, -3.2, -56], HI = [19, 28, 52];
/* tops(x, z): how high the town is there; side(x, z): under a roof, how much comes in from the side (a house: next to nothing; the brim of the Hall: a good deal) */
export function* gather(tops, side) {
  const st = TINY ? 2.2 : LITE ? 1.7 : 1.2, D = [0, 1, 2].map(i => Math.ceil((HI[i] - LO[i]) / st)), [nx, ny, nz] = D, S = D.map((n, i) => (HI[i] - LO[i]) / n), n = nx * ny * nz, R = new Float32Array(n * 8), G = new Float32Array(n * 3), W = new Float32Array(n), at = (i, a) => LO[a] + (i + .5) * S[a];
  /* each lamp lights the air round itself: a ball with a soft edge. Eight times in an evening some lamps are lit (ROUNDS): each round has a number of its own at every place */
  let c = 0; for (const l of LAMPS) { const r = l.r, a = [0, 1, 2].map(i => Math.max(0, Math.floor((l.p[i] - r - LO[i]) / S[i]))), b = [0, 1, 2].map(i => Math.min(D[i] - 1, Math.ceil((l.p[i] + r - LO[i]) / S[i]))); if (b.some((v, i) => v < a[i])) continue;
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const dx = l.p[0] - at(x, 0), dy = l.p[1] - at(y, 1), dz = l.p[2] - at(z, 2), d2 = dx * dx + dy * dy + dz * dz; if (d2 > r * r || l.box && !(at(x, 0) > l.box[0] && at(x, 0) < l.box[1] && at(z, 2) > l.box[2] && at(z, 2) < l.box[3])) continue; const w = 1 - d2 * d2 / (r * r * r * r), e = l.k * w * w / (d2 + .9), d = Math.sqrt(d2) + 1e-3, i = (z * ny + y) * nx + x; R[i * 8 + l.round] += e; G[i * 3] += dx / d * e; G[i * 3 + 1] += dy / d * e; G[i * 3 + 2] += dz / d * e; W[i] += e; }
    if (++c % 6 === 0) yield; }
  /* how high everything is, on a grid; and from every point of the air, how much of the sky that leaves */
  const T = new Float32Array(nx * nz), P = 8; for (let z = 0; z < nz; z++) { for (let x = 0; x < nx; x++) T[z * nx + x] = tops(at(x, 0), at(z, 2)); if (z % 10 === 9) yield; } const DS = Array.from({ length: 10 }, (_, i) => [Math.cos(i / 10 * 6.2832), Math.sin(i / 10 * 6.2832)]), sky = new Float32Array(n), RS = [1, 2, 3.4, 5.4, 8.6, 13.5, 21].map(v => v * 1.2 / S[0]);
  for (let z = 0; z < nz; z++) { for (let x = 0; x < nx; x++) { const own = T[z * nx + x], in_ = side(at(x, 0), at(z, 2)), hz = DS.map(([cx, cz]) => RS.map(r => { const a = Math.round(x + cx * r), b = Math.round(z + cz * r); return a < 0 || b < 0 || a >= nx || b >= nz ? -9 : T[b * nx + a]; })); for (let y = 0; y < ny; y++) { const h = at(y, 1); let s = 0; for (let d = 0; d < 10; d++) { let m = 0; for (let k = 0; k < RS.length; k++) { const v = (hz[d][k] - h) / (RS[k] * S[0]); if (v > m) m = v; } s += 1 / (1 + m * m); } s /= 10; if (h < own - .5) s = .04 + in_ * s; sky[(z * ny + y) * nx + x] = s; } } if (z % (LITE ? 3 : 2) === 0) yield; } void P; void H;
  const A = new Uint8Array(n * 4), A2 = new Uint8Array(n * 4), B = new Uint8Array(n * 4), e = v => Math.round(255 * Math.sqrt(cl(v / RANGE))); for (let i = 0; i < n; i++) { const w = W[i] || 1; for (let k = 0; k < 4; k++) { A[i * 4 + k] = e(R[i * 8 + k]); A2[i * 4 + k] = e(R[i * 8 + 4 + k]); } for (let k = 0; k < 3; k++) B[i * 4 + k] = Math.round(255 * cl(G[i * 3 + k] / w * .5 + .5)); B[i * 4 + 3] = Math.round(255 * cl(sky[i])); if (i % 60000 === 59999) yield; }
  const tex = a => { const t = mine(new THREE.Data3DTexture(a, nx, ny, nz)); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  LU.tLv.value = tex(A); LU.tL2.value = tex(A2); LU.tLd.value = tex(B); LU.uLo.value.set(...LO); LU.uLs.value.set(...LO.map((v, i) => 1 / (HI[i] - v))); return { D, S };
}
export const forget = () => { LU.tLv.value = LU.tL2.value = LU.tLd.value = null; };
