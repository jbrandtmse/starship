// Packs what the planet needs into assets/light: the eroded land (planet-land.gz) and the ground's photographed layers
// (planet-<layer>.c.webp colour, planet-<layer>.n.webp slope x, slope y and height stacked as three grey pictures).
//   node tools/planet-assets.mjs <land dir> <texture dir>
// The photographs are CC0 scans from Poly Haven (<name>.d.jpg colour, .n.jpg normal, .h.jpg height, .a.jpg occlusion).
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
const [land, tex, only] = process.argv.slice(2), OUT = 'assets/light/';
if (land !== '-') { // each height is stored as its difference from what its neighbours suggest
  const b = readFileSync(land + '/height.bin'), U = new Uint16Array(b.buffer, b.byteOffset, b.length / 2), N = Math.sqrt(U.length), K = readFileSync(land + '/masks.bin'), o = new Uint8Array(U.length * 2 + K.length);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, p = i && j ? U[k - 1] + U[k - N] - U[k - N - 1] : i ? U[k - 1] : j ? U[k - N] : 0, d = (U[k] - p) << 16 >> 16, z = (d << 1 ^ d >> 15) & 65535; o[k] = z & 255; o[k + U.length] = z >> 8; }
  const M = Math.sqrt(K.length / 2); for (let c = 0; c < 2; c++) for (let k = 0; k < M * M; k++) o[U.length * 2 + c * M * M + k] = (K[c * M * M + k] & 248) - (k ? K[c * M * M + k - 1] & 248 : 0);
  writeFileSync(OUT + 'planet-land.gz', gzipSync(o, { level: 9 })); console.log('land', N, M, (statSync(OUT + 'planet-land.gz').size / 1024 | 0) + ' KB');
}
// layer: [picture, pixels, how much colour to keep, how much of the broad blotches to take out]
export const LAYERS = { column: ['marble_cliff_01', 1024, .30, .85], block: ['marble_cliff_06', 896, .35, .85], basalt: ['dark_rock_02', 640, .7, .9], scree: ['gray_rocks', 640, .5, .8], pebble: ['ganges_river_pebbles', 1024, .8, .8], turf: ['withered_grass', 512, .7, .85], earth: ['rocks_ground_02', 768, .75, .75], lichen: ['mossy_rock', 768, .85, .7], bark: ['bark_willow_02', 640, .6, .8] };
const raw = (f, n, ch) => execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', `scale=${n}:${n}:flags=area`, '-f', 'rawvideo', '-pix_fmt', ch === 3 ? 'rgb24' : 'gray', '-'], { maxBuffer: 1 << 28 }), lin = v => Math.pow(v / 255, 2.2);
const blur = (a, n, r) => { let s = a; for (let k = 0; k < 2; k++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(n * n); for (let q = 0; q < n; q++) { let t = 0; const at = i => { i = (i + n) % n; return dx ? s[q * n + i] : s[i * n + q]; }; for (let i = -r; i <= r; i++) t += at(i); for (let i = 0; i < n; i++) { o[dx ? q * n + i : i * n + q] = t / (2 * r + 1); t += at(i + r + 1) - at(i - r); } } s = o; } return s; };
if (tex) for (const [name, [src, n, sat, hp]] of Object.entries(LAYERS)) { if (only && !only.split(',').includes(name)) continue;
  const d = raw(`${tex}/${src}.d.jpg`, n, 3), nr = raw(`${tex}/${src}.n.jpg`, n, 3), h = raw(`${tex}/${src}.h.jpg`, n, 1), ao = raw(`${tex}/${src}.a.jpg`, n, 1), L = new Float32Array(n * n), c = new Float32Array(n * n * 3); let m = 0;
  for (let i = 0; i < n * n; i++) { const r = lin(d[i * 3]), g = lin(d[i * 3 + 1]), b = lin(d[i * 3 + 2]), l = L[i] = r * .25 + g * .6 + b * .15; m += l / n / n; c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b; }
  const B = blur(L, n, n / 14 | 0), rgb = Buffer.alloc(n * n * 3), st = Buffer.alloc(n * n * 3); let hl = 255, hh = 0; for (const v of h) { hl = Math.min(hl, v); hh = Math.max(hh, v); } let mc = [0, 0, 0]; for (let i = 0; i < n * n; i++) for (let k = 0; k < 3; k++) mc[k] += c[i * 3 + k] / m / n / n;
  // mean brightness becomes .25 and the mean hue grey, so the shader can give each layer the colour it wants
  for (let i = 0; i < n * n; i++) { const k = (m / (B[i] * hp + m * (1 - hp))) * .25 / m * (.35 + .65 * ao[i] / 255) * 1.12, l = L[i]; for (let q = 0; q < 3; q++) rgb[i * 3 + q] = Math.round(255 * Math.pow(Math.min(1, Math.max(0, (l + (c[i * 3 + q] / mc[q] - l) * sat) * k)), 1 / 2.2)); st[i] = nr[i * 3]; st[n * n + i] = nr[i * 3 + 1]; st[2 * n * n + i] = (h[i] - hl) / (hh - hl) * 255; }
  const put = (f, head, buf, q) => { writeFileSync('.cache/pk.pnm', Buffer.concat([Buffer.from(head), buf])); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'image2', '-c:v', head.startsWith('P6') ? 'ppm' : 'pgm', '-i', '.cache/pk.pnm', '.cache/pk.png']); execFileSync('cwebp', ['-quiet', '-q', q, '-m', '6', '-sharp_yuv', '.cache/pk.png', '-o', OUT + f]); return (statSync(OUT + f).size / 1024 | 0) + ' KB'; };
  console.log(name, put(`planet-${name}.c.webp`, `P6\n${n} ${n}\n255\n`, rgb, '52'), put(`planet-${name}.n.webp`, `P5\n${n} ${n * 3}\n255\n`, st, '54')); }
