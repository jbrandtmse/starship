// The land around the survey camp on Marrow's Rest: laid out by hand, then worn down by water.
//   clang++ -O3 -std=c++17 -o .cache/planet-terrain tools/planet-terrain.cpp && .cache/planet-terrain <outdir>
// writes height.bin (N x N, u16, two centimetre steps from -100 m), masks.bin (M x M x 2, u8: running water, loose ground)
// and top.ppm to look at. tools/planet-assets.mjs packs them into assets/light/planet-land.gz.
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <vector>
#include <array>
#include <string>
#include <algorithm>
using namespace std;
typedef float F;
const int N = 1024; const F CELL = 1.5f, X0 = -768, Z0 = -888; // north is -z
static inline F cl(F x, F a, F b) { return x < a ? a : x > b ? b : x; }
static inline F mix(F a, F b, F t) { return a + (b - a) * t; }
static inline F ss(F a, F b, F x) { F t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static inline uint32_t hs(int x, int y, int s) { uint32_t h = x * 374761393u + y * 668265263u + s * 2246822519u; h = (h ^ (h >> 13)) * 1274126177u; return h ^ (h >> 16); }
static F gr(int x, int y, int s, F dx, F dy) { F a = (hs(x, y, s) & 0xffff) / 65536.f * 6.2831853f; return cosf(a) * dx + sinf(a) * dy; }
static F pn(F x, F y, int s) { int ix = floorf(x), iy = floorf(y); F fx = x - ix, fy = y - iy, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10); return mix(mix(gr(ix, iy, s, fx, fy), gr(ix + 1, iy, s, fx - 1, fy), u), mix(gr(ix, iy + 1, s, fx, fy - 1), gr(ix + 1, iy + 1, s, fx - 1, fy - 1), u), v) * 1.5f; }
static F fbm(F x, F y, int o, int s, F g = .5f) { F a = .5f, r = 0; for (int i = 0; i < o; i++) { r += a * pn(x, y, s + i); x = x * 2.03f + 13.1f; y = y * 2.03f + 7.7f; a *= g; } return r; }
static F ridge(F x, F y, int o, int s) { F a = .5f, r = 0, w = 1; for (int i = 0; i < o; i++) { F n = 1 - fabsf(pn(x, y, s + i)); n *= n; n *= w; w = cl(n * 1.6f, 0, 1); r += a * n; x = x * 2.07f + 3.3f; y = y * 2.07f + 9.1f; a *= .5f; } return r; }
struct P { F x, z, h; };
// distance to a polyline, which side of it, and the value carried along it
struct Near { F d, side, h, s; };
static Near nearest(const vector<P>& L, F x, F z, bool closed = false) { Near r{1e9f, 1, 0, 0}; F s0 = 0; int n = L.size(), m = closed ? n : n - 1; for (int i = 0; i < m; i++) { const P &a = L[i], &b = L[(i + 1) % n]; F dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, t = cl(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), px = x - a.x - dx * t, pz = z - a.z - dz * t, d = sqrtf(px * px + pz * pz); if (d < r.d) { r.d = d; F c = dx * (z - a.z) - dz * (x - a.x); r.side = c > 0 ? 1 : -1; r.h = mix(a.h, b.h, t); r.s = s0 + t * sqrtf(l2); } s0 += sqrtf(l2); } return r; }
static bool inside(const vector<P>& L, F x, F z) { bool c = false; for (size_t i = 0, j = L.size() - 1; i < L.size(); j = i++) if ((L[i].z > z) != (L[j].z > z) && x < (L[j].x - L[i].x) * (z - L[i].z) / (L[j].z - L[i].z) + L[i].x) c = !c; return c; }
static vector<P> smoothLine(const vector<P>& L, bool closed, int k = 8) { vector<P> o; int n = L.size(), m = closed ? n : n - 1; auto at = [&](int i) { return closed ? L[(i + n) % n] : L[max(0, min(n - 1, i))]; }; for (int i = 0; i < m; i++) { P a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); for (int j = 0; j < k; j++) { F t = (F)j / k, t2 = t * t, t3 = t2 * t; auto q = [&](F A, F B, F C, F D) { return .5f * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t2 + (3 * B - A - 3 * C + D) * t3); }; o.push_back({q(a.x, b.x, c.x, d.x), q(a.z, b.z, c.z, d.z), mix(b.h, c.h, t)}); } } if (!closed) o.push_back(L.back()); return o; }

vector<F> H, flow, soil, tmp; static F& at(vector<F>& a, int x, int y) { return a[cl(y, 0, N - 1) * N + (int)cl(x, 0, N - 1)]; }
static uint64_t rs = 88172645463325252ull; static F rnd() { rs ^= rs << 13; rs ^= rs >> 7; rs ^= rs << 17; return (rs >> 11) * (1.0 / 9007199254740992.0); }

vector<P> lake, face, coast, low;
static F lakeD(F x, F z) { Near q = nearest(lake, x, z, true); return inside(lake, x, z) ? -q.d : q.d; }
// how far a place is from being where people walk: 0 there, 1 away from it
static F calm(F x, F z) { F a = hypotf((x - 0) / 122, (z - 2) / 72), b = hypotf((x - 92) / 46, (z + 45) / 46); return ss(.75f, 1.25f, min(a, b)); }

static F baseH(F x, F z, F& walk) {
  F wx = x + fbm(x * .011f, z * .011f, 4, 11) * 34, wz = z + fbm(x * .011f + 5, z * .011f + 9, 4, 17) * 34; walk = calm(x, z);
  // rolling ground that climbs away from the lake to the south
  F h = 2.2f + fbm(x * .02f, z * .02f, 4, 31) * 3.2f * mix(.45f, 1, walk); F sth = max(0.f, z - 14); h += sth * .10f + 95 * ss(60, 430, sth + fbm(x * .006f, z * .006f, 3, 41) * 90) + ss(150, 600, sth) * 90 * (.5f + fbm(x * .008f, z * .008f, 5, 47));
  // the great wall west and north of the lake, a stack of lava flows cut back by the ice
  { Near q = nearest(face, wx, wz); F d = q.side < 0 ? q.d : -q.d; F but = (ridge(x * .0125f + 3, z * .0125f, 4, 61) - .45f) * 50 + fbm(x * .035f, z * .035f, 3, 67) * 16; d += but * ss(-60, 30, d); F top = q.h * (.94f + .30f * fbm(x * .007f, z * .007f, 4, 71)), t = d / 72; F fan = powf(cl(1 + t * .95f, 0, 1), 1.45f), cliff = t < 0 ? 0.f : 1 - expf(-t * 2.3f); F up = .25f * fan + .75f * cliff; F back = ss(130, 520, d) * 70; h = max(h, 0.f) * (1 - ss(-60, 20, d)) + top * up - back + ss(40, 200, d) * 30 * fbm(x * .013f, z * .013f, 5, 79); }
  // the lake: a gentle shelf by the camp, steep under the wall
  F ld = lakeD(x + fbm(x * .05f, z * .05f, 3, 83) * 7 * mix(.55f, 1, walk), z + fbm(x * .05f + 8, z * .05f, 3, 89) * 7 * mix(.55f, 1, walk)); F shelf = mix(.115f, .30f, walk); F shore = .10f + max(0.f, ld) * shelf + powf(max(0.f, ld) / 22, 2) * 5; if (ld > 0) h = mix(min(h, shore), h, ss(6, 34, ld)); else { F d = -ld; h = min(h, .10f - d * mix(.10f, .34f, walk) - 5.5f * ss(6, 40, d) - 7 * ss(30, 90, d)); }
  // the rim on the east, and the drop to the sea
  { Near q = nearest(coast, x + fbm(x * .022f, z * .022f, 4, 97) * 30, z + fbm(x * .022f + 4, z * .022f, 4, 101) * 30); F d = q.side > 0 ? q.d : -q.d; F rim = q.h * (1 + .5f * fbm(x * .03f, z * .03f, 4, 103)); if (ld > 0) h = max(h, min(rim * ss(0, 26, ld), 400.f) * ss(95, 20, d) * (d > 0 ? 1.f : 1.f)); F drop = ss(9, -30, d + (ridge(x * .03f, z * .03f, 3, 107) - .45f) * 20); h = mix(h, -96.f + 14 * fbm(x * .02f, z * .02f, 4, 109), drop); h = min(h, d < 0 ? mix(h, -72.f - min(-d, 200.f) * .12f, ss(-22, -60, d)) : h); }
  // a low step of basalt all round the meadow, from the lake to the sea: laid last, so nothing buries it
  { Near q = nearest(low, x + fbm(x * .045f, z * .045f, 4, 53) * 15, z + fbm(x * .045f + 3, z * .045f, 4, 57) * 15); F d = q.side > 0 ? q.d : -q.d; F gap = ss(-.02f, .12f, fbm(x * .021f + 5, z * .021f, 3, 191) + .30f); Near co = nearest(coast, x, z); F in = ss(2, 9, ld) * (co.side > 0 ? ss(5, 13, co.d) : 0.f); h += in * q.h * (.68f + .32f * gap) * ss(mix(-1.6f, -1.3f, gap), mix(1.5f, 1.4f, gap), d + fbm(x * .16f, z * .16f, 2, 193) * 2.2f) + in * 1.6f * gap * expf(-powf((d + 3.6f) / 3.2f, 2)); }
  { F k = hypotf((x - 110) / 1.0f, (z + 60) / 1.15f) + fbm(x * .06f, z * .06f, 3, 151) * 5; h = max(h, h + (13.5f - h) * ss(27, 5, k)); }
  { F k = hypotf((x - 30) / 1.35f, z + 92) + fbm(x * .09f, z * .09f, 4, 157) * 6; if (k < 17) h = max(h, mix(-9.f, 3.4f + 2 * fbm(x * .12f, z * .12f, 3, 163), ss(17, 3, k))); k = hypotf(x + 34, (z + 70) / 1.5f) + fbm(x * .13f, z * .13f, 3, 167) * 4; if (k < 9) h = max(h, mix(-9.f, 1.2f, ss(9, 1, k))); k = hypotf(x - 44, z + 78) + fbm(x * .15f, z * .15f, 3, 173) * 3; if (k < 7) h = max(h, mix(-9.f, .9f, ss(7, .5f, k))); }
  return h; }
static F stackH(F x, F z) { // rocks standing in the sea
  static const F S[][4] = {{196, -196, 13, 58}, {232, -150, 9, 34}, {214, -286, 17, 82}, {176, -238, 8, 26}, {300, -96, 11, 30}, {262, -232, 7, 20}, {330, -330, 15, 44}}; F h = -1e3; for (auto& s : S) { F dx = x - s[0], dz = z - s[1], a = atan2f(dz, dx), r = hypotf(dx, dz) + fbm(x * .07f, z * .07f, 4, 113) * 10; F k = r / (s[2] * (1 + .25f * sinf(a * 2 + s[0]))); h = max(h, -70 + s[3] * (1 - powf(k, 3.2f)) + fbm(x * .1f, z * .1f, 3, 127) * 7); } return h; }

// lava flows: each one a cliff with a shelf of rubble and grass above it
static F layers(F h, F x, F z, F k) { if (k <= 0) return h; static const F B[] = {-120, -92, -66, -42, -20, 0, 16, 29, 47, 60, 81, 96, 120, 137, 163, 181, 210, 232, 262, 290, 330, 380}; F w = fbm(x * .006f, z * .006f, 3, 131) * 22 + x * .025f - z * .012f, y = h + w; int i = 0; while (i < 20 && y > B[i + 1]) i++; F L = B[i + 1] - B[i], f = (y - B[i]) / L; F e = .50f + .34f * fbm(x * .013f + i * 7, z * .013f, 2, 137 + i); F g = f < e ? f / e * .09f : .09f + (f - e) / (1 - e) * .91f; F s = .04f + .7f * ss(.12f, .42f, fbm(x * .011f + i * 3, z * .011f, 3, 171)); g = mix(g, f, s); return mix(h, B[i] + g * L - w, k); }

static F CAP = 2.2f;
static void erode(int drops, F strength, F deposit, F evap, int life, F minSlope) {
  const int R = 3; vector<pair<int, F>> br; F sw = 0; vector<array<F, 3>> bb; for (int y = -R; y <= R; y++) for (int x = -R; x <= R; x++) { F d = hypotf(x, y); if (d < R) { bb.push_back({(F)x, (F)y, 1 - d / R}); sw += 1 - d / R; } } for (auto& b : bb) b[2] /= sw;
  for (int q = 0; q < drops; q++) { F px = 4 + rnd() * (N - 9), py = 4 + rnd() * (N - 9), dx = 0, dy = 0, v = 1, w = 1, s = 0; for (int i = 0; i < life; i++) { int ix = px, iy = py; F fx = px - ix, fy = py - iy; F a = H[iy * N + ix], b = H[iy * N + ix + 1], c = H[(iy + 1) * N + ix], d = H[(iy + 1) * N + ix + 1]; F h0 = a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy; F gx = (b - a) * (1 - fy) + (d - c) * fy, gy = (c - a) * (1 - fx) + (d - b) * fx; dx = dx * .08f - gx * .92f; dy = dy * .08f - gy * .92f; F l = hypotf(dx, dy); if (l < 1e-6f) break; dx /= l; dy /= l; F nx = px + dx, ny = py + dy; if (nx < 4 || ny < 4 || nx > N - 6 || ny > N - 6) break; int jx = nx, jy = ny; F gx2 = nx - jx, gy2 = ny - jy; F h1 = H[jy * N + jx] * (1 - gx2) * (1 - gy2) + H[jy * N + jx + 1] * gx2 * (1 - gy2) + H[(jy + 1) * N + jx] * (1 - gx2) * gy2 + H[(jy + 1) * N + jx + 1] * gx2 * gy2; F dh = (h1 - h0) / CELL; flow[iy * N + ix] += w; F wx = X0 + px * CELL, wz = Z0 + py * CELL; F away = calm(wx, wz) * (h0 > .5f || h0 < -60 ? 1.f : 0.f); if (h0 < .3f && h0 > -40) { break; } F cap = max(-dh, minSlope) * v * w * CAP; if (s > cap || dh > 0) { F am = dh > 0 ? min(dh, s) : (s - cap) * deposit; s -= am; am *= CELL * mix(.25f, 1, away); H[iy * N + ix] += am * (1 - fx) * (1 - fy); H[iy * N + ix + 1] += am * fx * (1 - fy); H[(iy + 1) * N + ix] += am * (1 - fx) * fy; H[(iy + 1) * N + ix + 1] += am * fx * fy; soil[iy * N + ix] += am; } else { F am = min((cap - s) * strength, -dh); s += am; am *= away * CELL; for (auto& k : bb) { int X = ix + (int)k[0], Y = iy + (int)k[1]; F e = am * k[2]; H[Y * N + X] -= e; } soil[iy * N + ix] -= am * .5f; } v = min(2.2f, sqrtf(max(.04f, v * v * .96f - dh * .5f))); w *= 1 - evap; px = nx; py = ny; } } }
static void talus(int it, F tanA, F rate) { for (int k = 0; k < it; k++) { tmp = H; for (int y = 1; y < N - 1; y++) for (int x = 1; x < N - 1; x++) { F h = tmp[y * N + x]; if (h < .4f && h > -60) continue; F mx = 0; int mi = -1; static const int DX[] = {1, -1, 0, 0, 1, 1, -1, -1}, DY[] = {0, 0, 1, -1, 1, -1, 1, -1}; for (int i = 0; i < 8; i++) { F d = (h - tmp[(y + DY[i]) * N + x + DX[i]]) / (i < 4 ? 1 : 1.4142f); if (d > mx) { mx = d; mi = i; } } F lim = tanA * CELL; if (mi >= 0 && mx > lim && mx < lim * (calm(X0 + x * CELL, Z0 + y * CELL) > .9f ? 2.2f : 1.25f)) { F m = (mx - lim) * rate; H[y * N + x] -= m; H[(y + DY[mi]) * N + x + DX[mi]] += m; soil[(y + DY[mi]) * N + x + DX[mi]] += m; } } } }

int main(int ac, char** av) {
  string out = ac > 1 ? av[1] : ".";
  lake = smoothLine({{-70, -20}, {-50, -11}, {-28, -13}, {-10, -18}, {10, -15}, {34, -17}, {52, -30}, {66, -34}, {78, -50}, {84, -78}, {97, -98}, {101, -128}, {92, -165}, {72, -205}, {30, -245}, {-20, -262}, {-70, -252}, {-115, -215}, {-140, -165}, {-140, -118}, {-120, -92}, {-128, -62}, {-104, -48}, {-92, -26}}, true);
  face = smoothLine({{-250, 420, 60}, {-262, 250, 95}, {-215, 110, 135}, {-176, 10, 172}, {-182, -90, 208}, {-176, -190, 236}, {-128, -278, 244}, {-50, -322, 220}, {20, -345, 172}, {80, -380, 128}, {130, -470, 105}, {150, -640, 120}, {160, -900, 120}}, false);
  coast = smoothLine({{190, -900, 60}, {160, -640, 60}, {142, -470, 52}, {130, -370, 38}, {133, -300, 18}, {134, -230, 5}, {132, -160, 4}, {130, -110, 6}, {133, -66, 9}, {150, -20, 9}, {190, 40, 20}, {262, 120, 52}, {340, 230, 85}, {450, 360, 95}, {620, 470, 80}, {900, 500, 70}}, false);
  low = smoothLine({{-138, -58, 9}, {-122, -26, 8}, {-110, 0, 7}, {-98, 22, 6.5}, {-76, 37, 6.5}, {-42, 46, 7}, {-8, 53, 6}, {28, 52, 6.5}, {58, 42, 6}, {84, 22, 6}, {106, 2, 5.5}, {126, -12, 6}, {146, -20, 6}, {168, -22, 6}}, false);
  H.assign(N * N, 0); flow.assign(N * N, 0); soil.assign(N * N, 0); vector<F> wk(N * N), lay(N * N);
  for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { F x = X0 + i * CELL, z = Z0 + j * CELL, w; H[j * N + i] = baseH(x, z, w); wk[j * N + i] = w; }
  erode(420000, .30f, .25f, .012f, 90, .01f); talus(20, 1.35f, .3f);
  for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { F x = X0 + i * CELL, z = Z0 + j * CELL, &h = H[j * N + i]; h = max(h, stackH(x, z)); F gx = (at(H, i + 2, j) - at(H, i - 2, j)) / (4 * CELL), gz = (at(H, i, j + 2) - at(H, i, j - 2)) / (4 * CELL), s = hypotf(gx, gz); lay[j * N + i] = ss(.85f, 1.5f, s) * wk[j * N + i] * (h > .5f || h < -20 ? 1.f : 0.f); }
  tmp = lay; for (int j = 2; j < N - 2; j++) for (int i = 2; i < N - 2; i++) { F s = 0; for (int b = -2; b <= 2; b++) for (int a = -2; a <= 2; a++) s += tmp[(j + b) * N + i + a]; lay[j * N + i] = s / 25; }
  for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { F x = X0 + i * CELL, z = Z0 + j * CELL; H[j * N + i] = layers(H[j * N + i], x, z, lay[j * N + i] * .94f); }
  fill(flow.begin(), flow.end(), 0); fill(soil.begin(), soil.end(), 0);
  erode(170000, .13f, .30f, .012f, 80, .01f); talus(44, .72f, .28f); vector<F> so = soil; erode(60000, .08f, .3f, .015f, 70, .01f);
  // take the salt out of single cells
  for (int k = 0; k < 2; k++) { tmp = H; for (int j = 1; j < N - 1; j++) for (int i = 1; i < N - 1; i++) { F m = (tmp[j * N + i - 1] + tmp[j * N + i + 1] + tmp[(j - 1) * N + i] + tmp[(j + 1) * N + i]) * .25f; H[j * N + i] = mix(tmp[j * N + i], m, .22f); } }
  // look, and write
  F lo = 1e9, hi = -1e9; for (F h : H) { lo = min(lo, h); hi = max(hi, h); } printf("height %.1f .. %.1f\n", lo, hi);
  vector<uint16_t> U(N * N); for (int i = 0; i < N * N; i++) U[i] = (uint16_t)cl(roundf((H[i] + 100) / .02f), 0, 65535); FILE* f = fopen((out + "/height.bin").c_str(), "wb"); fwrite(U.data(), 2, N * N, f); fclose(f);
  const int M = 512; vector<uint8_t> K(M * M * 2); for (int j = 0; j < M; j++) for (int i = 0; i < M; i++) { F a = 0, b = 0; for (int q = 0; q < 2; q++) for (int p = 0; p < 2; p++) { a += flow[(j * 2 + q) * N + i * 2 + p]; b += so[(j * 2 + q) * N + i * 2 + p]; } K[j * M + i] = cl(logf(1 + a * .25f) * 46, 0, 255); K[M * M + j * M + i] = cl(128 + b * 24, 0, 255); } f = fopen((out + "/masks.bin").c_str(), "wb"); fwrite(K.data(), 1, K.size(), f); fclose(f);
  f = fopen((out + "/top.ppm").c_str(), "wb"); fprintf(f, "P6 %d %d 255\n", N, N); F sx = .95f, sy = .32f, sz = -.2f; for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { F gx = (at(H, i + 1, j) - at(H, i - 1, j)) / (2 * CELL), gz = (at(H, i, j + 1) - at(H, i, j - 1)) / (2 * CELL), l = 1 / sqrtf(gx * gx + gz * gz + 1), nl = max(0.f, (-gx * sx + sy - gz * sz) * l), s = hypotf(gx, gz); F h = H[j * N + i], r, g, b; if (h < -70) { r = .1f; g = .2f; b = .35f; } else if (h < 0 && lakeD(X0 + i * CELL, Z0 + j * CELL) < 5) { r = .1f; g = .25f; b = .3f; } else { F k = ss(.65f, 1.0f, s); r = mix(.42f, .34f, k); g = mix(.45f, .31f, k); b = mix(.2f, .28f, k); } F q = .25f + 1.0f * nl; uint8_t c[3] = {(uint8_t)cl(powf(r * q, .45f) * 255, 0, 255), (uint8_t)cl(powf(g * q, .45f) * 255, 0, 255), (uint8_t)cl(powf(b * q, .45f) * 255, 0, 255)}; F X = X0 + i * CELL, Z = Z0 + j * CELL; if (hypotf(X, Z) < 3) { c[0] = 255; c[1] = c[2] = 0; } fwrite(c, 1, 3, f); } fclose(f);
}
