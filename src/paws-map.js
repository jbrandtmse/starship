// Where a cat can be: every room as a grid of small squares, and for each square the gaps between one thing and the next above it. Made in Node by tools/paws.mjs, asked in the page by paws-feet.js, and
// neither of them knows anything about pictures, so that both give the same answer.
//   A gap has a floor and a ceiling (millimetres), how much of the square its floor fills (in quarters), whether the rest of the square is open too or solid, whether four paws find room there, and what it is made of.
//   Corridors are bent, so theirs is a bent grid as well: along the middle of the corridor, and across it. A wall is a straight line in it, and nobody shudders along it.
export const CELL = .05, HIGH = .15 /* she needs this much over whatever she stands on */, STEP = .20 /* a step, to a cat */, UP = 1.5, SKY = 30000;
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, H = Math.hypot;
export const HARD = 0, SOFT = 1, METAL = 2, WOOD = 3;

export class PawMap {
  /* h: { n: [X, Z], o: [x, z], w: radius of the bend or 0 }; start: where each square's gaps begin in the lists; b, t: floor and ceiling; f: quarters - 1 | rest open << 2 | paws << 3 | stuff << 4 */
  constructor(h, start, b, t, f) { [this.X, this.Z] = h.n; [this.ox, this.oz] = h.o; this.w = h.w || 0; this.s = h.s || CELL; /* large rooms make do with larger squares */ this.start = start; this.b = b; this.t = t; this.f = f; this.g = { d: 9, x: 0, z: 0 }; }
  /* from the room's own frame into the grid's, and how far that is turned here */
  into(x, z, o) { if (this.w) { const r = this.w - z, a = Math.atan2(x, r); o.x = a * this.w; o.z = this.w - H(x, r); o.a = a; } else { o.x = x; o.z = z; o.a = 0; } return o; }
  out(x, z, o) { if (this.w) { const a = x / this.w, r = this.w - z; o.x = Math.sin(a) * r; o.z = this.w - Math.cos(a) * r; } else { o.x = x; o.z = z; } return o; }
  cell(x, z) { const i = Math.floor((x - this.ox) / this.s), j = Math.floor((z - this.oz) / this.s); return i < 0 || j < 0 || i >= this.X || j >= this.Z ? -1 : j * this.X + i; }
  /* how much of a square is open between two heights (mm) */
  open(c, lo, hi) { if (c < 0) return 0; let m = 0; for (let k = this.start[c], e = this.start[c + 1]; k < e; k++) if (this.b[k] <= lo && this.t[k] >= hi) { const f = this.f[k]; if (f & 4) return 1; const q = ((f & 3) + 1) / 4; if (q > m) { m = q; if (m === 1) return 1; } } return m; }
  /* the highest thing in a square she could be standing on, coming from y: -1 if there is none */
  floor(c, y, up = STEP * 1000, down = STEP * 1000, need = HIGH * 1000) { if (c < 0) return -1; let r = -1; for (let k = this.start[c], e = this.start[c + 1]; k < e; k++) { const b = this.b[k]; if (this.f[k] & 8 && b <= y + up && b >= y - down && this.t[k] - b >= need && (r < 0 || b > this.b[r])) r = k; } return r; }
  /* the nearest thing in the way of (x, z), within R of it. fn(c) says how much of a square is free. Leaves the distance and the way out of it in g; below 0 it is inside.
     A square that is only partly free is free on the side where its neighbours are: so walls lie where they are, and not where the squares end */
  near(x, z, R, fn) { const { X, Z, g, s: CELL } = this, i0 = Math.floor((x - R - this.ox) / CELL), i1 = Math.floor((x + R - this.ox) / CELL), j0 = Math.floor((z - R - this.oz) / CELL), j1 = Math.floor((z + R - this.oz) / CELL); let m = R, mx = 0, mz = 0, inn = 0, ix = 0, iz = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = i < 0 || j < 0 || i >= X || j >= Z ? -1 : j * X + i, q = fn(c, i, j); if (q >= .99) continue; let x0 = this.ox + i * CELL, z0 = this.oz + j * CELL, sx = 0, sz = 0;
      if (q > 0) { sx = fn(this.at(i - 1, j), i - 1, j) - fn(this.at(i + 1, j), i + 1, j); sz = fn(this.at(i, j - 1), i, j - 1) - fn(this.at(i, j + 1), i, j + 1); const l = Math.max(Math.abs(sx), Math.abs(sz)); if (l > .01) { sx *= q * CELL / l; sz *= q * CELL / l; } }
      const nx = cl(x, x0 + Math.max(0, sx), x0 + CELL + Math.min(0, sx)), nz = cl(z, z0 + Math.max(0, sz), z0 + CELL + Math.min(0, sz)), dx = x - nx, dz = z - nz, d = H(dx, dz); if (d < 1e-6) { inn++; ix -= sx || x0 + CELL / 2 - x; iz -= sz || z0 + CELL / 2 - z; m = 0; continue; } if (d < m) { m = d; mx = dx / d; mz = dz / d; } }
    if (inn) { const l = H(ix, iz) || 1; g.d = -.01; g.x = ix / l; g.z = iz / l; } else { g.d = m; g.x = mx; g.z = mz; } return g; }
  at(i, j) { return i < 0 || j < 0 || i >= this.X || j >= this.Z ? -1 : j * this.X + i; }
}

/* ---- how it is written down ----
   Row after row, and in a row square after square. Most squares are like the one before or the one above, so that is all that is said of them; otherwise what they hold is spelled out, every gap against the one it most resembles.
   What comes of it goes through a small arithmetic coder that learns what usually follows what. Every method below reads if there is something to read, and writes if not, and answers with the value either way: so there is one description for both. */
const T32 = 4294967296, T24 = 16777216;
class Coder {
  constructor(a) { this.a = a || null; this.r = T32 - 1; this.m = new Map(); this.c = 0; this.lo = 0; this.k = 0; this.n = 1; this.out = []; this.p = 1; if (a) for (let i = 0; i < 4; i++) this.c = this.c * 256 + a[this.p++]; }
  bit(k, v) { let q = this.m.get(k); if (!q) this.m.set(k, q = [2048, 0]); if (this.cost) { const pr = q[0] / 4096, b = -Math.log2(v ? pr : 1 - pr); this.cost[k[0]] = (this.cost[k[0]] || 0) + b; this.sq[this.now] += b; } const x = Math.floor(this.r / 4096) * q[0]; let y; if (this.a) { y = this.c < x ? 1 : 0; if (!y) this.c -= x; } else { y = v ? 1 : 0; if (!y) this.lo += x; } this.r = y ? x : this.r - x; q[0] = cl(Math.round(q[0] + ((y ? 4096 : 0) - q[0]) / (q[1] < 30 ? q[1] + 1.6 : 31)), 16, 4080); q[1]++;
    while (this.r < T24) { this.r *= 256; if (this.a) this.c = this.c * 256 + (this.a[this.p++] || 0); else this.shift(); } return y; }
  shift() { if (this.lo < 0xff000000 || this.lo >= T32) { const carry = this.lo >= T32 ? 1 : 0; let k = this.k; do { this.out.push(k + carry & 255); k = 255; } while (--this.n); this.k = Math.floor(this.lo / T24) & 255; } this.n++; this.lo = this.lo % T24 * 256; }
  end() { for (let i = 0; i < 5; i++) this.shift(); return Uint8Array.from(this.out); }
  /* a whole number from 0 up, small ones cheap */
  num(k, v) { v++; let n = 0; const L = this.a ? 0 : Math.floor(Math.log2(v)); while (this.bit(k + 'l' + n, n < L)) n++; let x = 1; for (let i = n - 1; i >= 0; i--) x = x * 2 + this.bit(i > n - 4 ? k + n + '.' + i + '.' + (x & 3) : k + '-' + i, v >> i & 1); return x - 1; }
  int(k, v) { const u = this.num(k, v < 0 ? -v * 2 - 1 : v * 2); return u & 1 ? -(u + 1) / 2 : u / 2; }
  /* one out of a list */
  one(k, L, v) { let i = 0; for (; i < L.length - 1; i++) if (this.bit(k + Math.min(i, 3), L[i] === v)) break; return L[i]; } }

/* L: for each square a list of [floor, how much room there is over it, f], floors falling, in the units of paws.mjs. base: another map much like it, or null (the six corridors are nearly the same) */
export const pack = (X, Z, L, base) => { const c = new Coder(); if (globalThis.COST) { c.cost = {}; c.sq = new Float32Array(X * Z); globalThis.SQ = c.sq; } run(c, X, Z, L, base); if (c.cost) console.log(Object.entries(c.cost).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / 8192).toFixed(1)).join('  ')); return c.end(); };
export const unpack = (a, X, Z, base) => { const L = new Array(X * Z); run(new Coder(a), X, Z, L, base); return L; };
export const TOP = 9999, NONE = [], same = (p, q) => { if (p === q) return true; if (p.length !== q.length) return false; for (let i = 0; i < p.length; i++) if (p[i][0] !== q[i][0] || p[i][1] !== q[i][1] || p[i][2] !== q[i][2]) return false; return true; };
const FLAT = [0, TOP, 11], tall = (c, h) => c.bit('s', h === TOP) ? TOP : c.num('w', h), nigh = (q, last, to) => { let r = null, m = to === undefined ? 1e9 : 60; for (const g of q) { if (g[0] >= last) continue; if (to === undefined) return g; const d = Math.abs(g[0] - to); if (d < m) { m = d; r = g; } } return r; };
function run(c, X, Z, L, base) { const rd = !!c.a; let hist = 0;
  for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) { const n = c.now = j * X + i, A = i ? L[n - 1] : NONE, B = j ? L[n - X] : NONE, D = i && j ? L[n - X - 1] : NONE, R0 = j && i < X - 1 ? L[n - X + 1] : B, R2 = j && i < X - 2 ? L[n - X + 2] : R0, UU = j > 1 ? L[n - 2 * X] : B, E = base ? base[n] : null, ab = same(A, B), ad = same(A, D), bd = same(B, D), k = (ab ? 4 : 0) + (ad ? 2 : 0) + (bd ? 1 : 0) + (same(B, R0) ? 8 : 0) + (same(R0, R2) ? 16 : 0) + (ab && same(UU, B) ? 32 : 0), v = rd ? null : L[n]; let w = null;
    if (E && c.bit('e' + hist + (same(E, A) ? 1 : 0), !rd && same(v, E))) w = E; else if (c.bit((E ? 'x' : 'a') + k + hist, !rd && same(v, A))) w = A; else if (!ab && c.bit((E ? 'y' : 'b') + k, !rd && same(v, B))) w = B; else if (!same(R0, B) && !same(R0, A) && c.bit('c' + (k & 7) + (same(D, A) ? 1 : 0), !rd && same(v, R0))) w = R0;
    hist = (hist << 1 | (w && w !== B ? 1 : 0)) & 3; if (w) { L[n] = w; continue; }
    const pool = [], src = []; [A, B, R0, D].forEach((q, e) => { for (const g of q) { const i = pool.findIndex(o => o[0] === g[0] && o[1] === g[1]); if (i < 0) { pool.push(g); src.push(1 << e); } else src[i] |= 1 << e; } }); w = []; const N = c.num('n' + Math.min(3, A.length) + Math.min(3, B.length), rd ? 0 : v.length); let last = 1e6;
    for (let q = 0; q < N; q++) { const z = rd ? [0, 0, 0] : v[q]; let g = null, u = 0, b, h, r;
      /* on a slope the next height follows from the three before it */
      const n0 = nigh(A, last), n1 = n0 && nigh(B, last, n0[0]), n2 = n0 && nigh(D, last, n0[0]), pl = n1 && n2 && (n0[0] !== n1[0] || n0[0] !== n2[0]) ? Math.min(last - 1, n0[0] + n1[0] - n2[0]) : null;
      if (pl !== null && c.bit('P', !rd && pl === z[0])) { b = pl; r = n0; h = c.bit('Q', n0[1] === z[1]) ? n0[1] : tall(c, z[1]); }
      else { for (let i = 0; i < pool.length; i++) { const o = pool[i]; if (o[0] >= last) continue; if (c.bit('p' + src[i] + '.' + Math.min(u++, 2) + (pl === null ? '' : 's') + (q ? 1 : 0), !rd && o[0] === z[0] && o[1] === z[1])) { g = o; break; } }
        if (g) [b, h, r] = [g[0], g[1], g]; else { const F = [...new Set(pool.map(o => o[0]))].filter(o => o < last), near = n0 || pool[pool.length - 1], at = pl ?? (near ? near[0] : 0); b = F.length && c.bit('q' + (pl === null ? '' : 's'), !rd && F.includes(z[0])) ? c.one('r', F, z[0]) : at + c.int(pl === null ? 'v' : 'V', rd ? 0 : z[0] - at); r = pool.find(o => o[0] === b) || near || FLAT; const C = [...new Set(pool.map(o => o[1]))].filter(o => o !== TOP); h = C.length && c.bit('t', !rd && C.includes(z[1])) ? c.one('u', C, z[1]) : tall(c, z[1]); } }
      const R = r[2], e = R & 15; let f = 0; if (c.bit('f' + (g ? 'g' : '') + e, z[2] === R)) f = R; else { for (let m = 3; m >= 0; m--) f |= c.bit('g' + m + (R >> m & 1) + (m < 3 ? f >> 2 : '') + (m === 0 ? f >> 1 & 1 : ''), z[2] >> m & 1) << m; for (let m = 4; m < 6; m++) f |= c.bit('m' + m + (R >> 4) + (f >> 3 & 1), z[2] >> m & 1) << m; } w.push([b, h, f]); last = b; }
    L[n] = w; } }

/* what was unpacked, as the page and the tool use it. Floors in 5 mm, ceilings too */
export const UNIT = 5;
export const mapOf = (h, L) => { const N = L.length, start = new Uint32Array(N + 1); let n = 0; for (let i = 0; i < N; i++) { start[i] = n; n += L[i].length; } start[N] = n; const b = new Int16Array(n), t = new Int16Array(n), f = new Uint8Array(n); n = 0; for (const q of L) for (const g of q) { b[n] = g[0] * UNIT; t[n] = g[1] === TOP ? SKY : (g[0] + g[1]) * UNIT; f[n++] = g[2]; } return new PawMap(h, start, b, t, f); };
