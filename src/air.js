// How far every small box of a grid is from the nearest closed one: the exact distance, one direction after another, so the work can be cut into slices.
// Runs in Node when the maps are made (tools/air.mjs) and in the page when the gravity goes off (float.js).
const BIG = 1e9;
export function* spreading(F, [X, Y, Z], every = 0) {
  const N = X * Y * Z, D = new Float32Array(N); for (let i = 0; i < N; i++) D[i] = F[i] ? 0 : BIG; const m = Math.max(X, Y, Z), f = new Float32Array(m), v = new Int32Array(m), z = new Float32Array(m + 1); let work = 0;
  const line = (o, st, n) => { let any = 0; for (let i = 0; i < n; i++) if ((f[i] = D[o + i * st]) < BIG) any = 1; if (!any) return; let k = -1; for (let q = 0; q < n; q++) { if (f[q] >= BIG) continue; let s = -BIG; while (k >= 0) { const p = v[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * (q - p)); if (s > z[k]) break; k--; } if (k < 0) s = -BIG; v[++k] = q; z[k] = s; z[k + 1] = BIG; } let j = 0; for (let q = 0; q < n; q++) { while (z[j + 1] < q) j++; const p = v[j]; D[o + q * st] = (q - p) * (q - p) + f[p]; } };
  for (let c = 0; c < Z; c++) { for (let b = 0; b < Y; b++) line((c * Y + b) * X, 1, X); if (every && (work += X * Y) > every) { work = 0; yield; } }
  for (let c = 0; c < Z; c++) { for (let a = 0; a < X; a++) line(c * Y * X + a, X, Y); if (every && (work += X * Y) > every) { work = 0; yield; } }
  for (let b = 0; b < Y; b++) { for (let a = 0; a < X; a++) line(b * X + a, X * Y, Z); if (every && (work += X * Z) > every) { work = 0; yield; } }
  for (let i = 0; i < N; i++) D[i] = Math.sqrt(D[i]); return D;
}
export const spread = (F, n) => spreading(F, n).next().value;
