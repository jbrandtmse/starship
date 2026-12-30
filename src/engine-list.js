// The list of the engine round: one sheet of paper with ten lines on it in the chief's hand, and beside them what the visitor writes with theirs. Their hand is made of strokes, not of a typeface, so that the pencil really goes where the line appears.
//   ink(text, x, y, size, seed)   a piece of handwriting: { len, w, draw(g, from, to), at(d) }   d is how far along it the pencil is, in the paper's own pixels
//   paper()                       the sheet: { tex, rows, clear(o), put(i, text), grow(i, d), tally(i, n), stamp(...), box(i) }
import * as THREE from 'three';
import { LITE } from './device.js';
import { HAND, SERIF } from './rooms/study.js';
/* the visitor's hand: how wide, then one run of points after another. A point given twice is a corner. The line stands at 0, small letters are 4.6 high, tall ones 8 to 9 */
const GLYPH = Object.fromEntries(`0 5.5|2.8,8 .6,6.5 .3,3.5 1.2,.6 3,0 4.8,1.6 5,5 3.9,7.6 2.4,8
1 3.5|.6,6.2 2.2,8 2.2,8 2,0
2 5.5|.6,6.3 1.8,7.9 3.9,7.7 4.4,5.8 3,3.2 .3,.2 .3,.2 2.2,.5 5,0
3 5|.6,7.2 2.5,8.1 4.1,6.8 3.4,4.9 1.8,4.4 1.8,4.4 3.9,4 4.5,2.1 3,.1 .4,.7
4 5.5|3.1,8 .4,2.9 .4,2.9 5,3.1|3.9,5.2 3.4,-.8
5 5|1.2,7.8 .9,4.5 .9,4.5 3,4.9 4.4,3.2 3.6,.7 .4,.3|1.2,7.8 4.6,8
6 5|4,8 1.6,6 .5,2.6 1.6,.2 3.8,.4 4.3,2.6 2.6,4.2 .7,2.7
7 5|.3,7.6 4.6,7.9 4.6,7.9 2.6,4 1.9,-.4|1.3,4 4,4.2
8 5|4.3,6.8 2.6,8 1,6.7 2,4.7 4,2.9 3.5,.5 1.5,.2 .5,1.9 2.4,4.2 4.1,6 4.3,6.8
9 5|4.2,6.4 2.6,8 .7,6.6 1.1,4.5 3,4.3 4.3,6.6 4.1,3 3.2,-.4
a 5|4,3.6 2.4,4.6 .6,2.8 .8,.6 2.4,.2 3.9,2.2 4.1,4.2 3.9,.9 4.8,.1
b 4.6|.9,8.6 .8,.4 .8,.4 1,3.2 2.6,4.4 4,2.8 3.3,.5 1.6,0 .8,.6
c 4.2|3.7,3.8 2.3,4.6 .6,2.8 .9,.6 2.4,0 3.9,.8
d 5|4,3.4 2.3,4.4 .6,2.6 1,.4 2.7,.3 3.9,2.4 4.3,8.6 4.3,8.6 4.1,1 4.9,.1
e 4.4|.7,2.2 3.3,2.9 3.4,4.2 2,4.6 .6,2.8 1,.5 2.6,0 4.1,1
f 3.6|3.6,7.9 2.4,8.6 1.6,7 1.3,0|.2,4.4 3.2,4.6
g 5|4,3.6 2.4,4.6 .6,2.9 1,.8 2.7,.9 3.9,2.6 4.1,4.2 3.7,-1.6 2.2,-3 .6,-2.1
h 5|.9,8.6 .7,0 .7,0 1,2.8 2.6,4.5 3.8,3.4 3.7,.6 4.7,.1
i 2.2|1,4.4 .8,.8 1.8,.1|1.2,6.6 1.3,6.3
j 2.6|1.7,4.4 1.3,-1.8 -.2,-2.8|1.9,6.6 2,6.3
k 4.6|.9,8.6 .7,0|3.7,4.5 .9,2 .9,2 4.2,.1
l 2.2|1.1,8.6 .8,1 1.8,.1
m 7.4|.8,4.4 .6,0 .6,0 1,3 2.4,4.5 3.3,3.4 3.1,0 3.1,0 3.6,3 5,4.5 6,3.3 5.9,.6 6.9,.1
n 5|.8,4.4 .6,0 .6,0 1,2.8 2.7,4.5 3.8,3.3 3.7,.6 4.7,.1
o 4.8|2.5,4.6 .7,3.2 .8,.9 2.4,0 4,1.5 3.9,3.8 2.2,4.6
p 4.8|.8,4.4 .5,-3 .5,-3 .9,2.9 2.6,4.5 4.1,3 3.5,.7 1.8,.1 .8,.8
q 4.8|4,3.6 2.4,4.6 .6,2.9 1,.6 2.7,.6 3.9,2.6 4.1,4.2 3.8,-3 4.8,-2
r 3.8|.8,4.4 .6,0 .6,0 1,2.9 2.2,4.3 3.6,4.2
s 3.8|3.2,3.9 2,4.6 .8,3.7 1.7,2.5 3.1,1.4 2.3,.1 .4,.5
t 3.4|1.5,7 1.1,1.1 2.2,0 3.2,.5|.1,4.5 3,4.7
u 5|.8,4.4 .7,1.2 1.9,.1 3.5,1.3 4,4.4 4,4.4 3.9,.9 4.8,.1
v 4.4|.4,4.4 1.9,.1 1.9,.1 4,4.5
w 6.4|.4,4.4 1.5,.1 1.5,.1 3.1,3.8 3.1,3.8 4.4,.1 4.4,.1 6,4.5
x 4.4|.5,4.4 3.9,.1|3.8,4.5 .4,0
y 4.8|.7,4.4 .9,1.6 2.2,.8 3.7,2.2 4.1,4.4 4.1,4.4 3.6,-1.7 2,-3 .5,-2.2
z 4.4|.6,4.3 3.8,4.4 3.8,4.4 .4,.2 .4,.2 4.1,.2
A 6|.3,0 3,8.4 3,8.4 5.4,0|1.3,3 4.6,3.2
B 5.4|.9,8.2 .7,0|.9,8.2 3.4,8.2 4.2,6.4 2.6,4.5 1,4.4 1,4.4 3.8,4 4.8,2.1 3.2,.1 .7,0
C 5.6|5,7 3.2,8.4 .8,6.2 .6,2.4 2.6,0 5,1.2
D 6|1,8.2 .8,0|.4,8.1 3,8.2 5.3,6 5.1,2.4 3,.2 .8,0
E 5|4.5,8.2 1,8.1 1,8.1 .8,.1 .8,.1 4.6,0|.9,4.4 3.8,4.6
F 4.8|4.5,8.2 1,8.1 1,8.1 .8,0|.9,4.4 3.7,4.6
G 6|5.2,7.1 3.3,8.4 .9,6.3 .7,2.5 2.7,0 5,1 5.2,3.7 3.2,3.6
H 6|1,8.2 .8,0|5,8.3 4.9,0|.9,4.2 4.9,4.4
I 2.6|1.3,8.2 1.1,0
L 4.8|1,8.2 .8,.2 .8,.2 4.4,0
M 7|.6,0 1.1,8.2 1.1,8.2 3.4,2.8 3.4,2.8 5.7,8.3 5.7,8.3 6.3,0
N 6|.7,0 .9,8.2 .9,8.2 5,.1 5,.1 5.1,8.3
O 6.2|3.2,8.4 .8,6.3 .8,2 3,0 5.4,2.1 5.3,6.4 2.9,8.4
P 5.2|1,8.2 .8,0|.7,8 3.2,8.4 4.7,6.6 3.6,4.4 1,3.9
R 5.6|1,8.2 .8,0|.7,8 3.2,8.4 4.6,6.7 3.5,4.6 1,4.1 1,4.1 5.1,0
S 5|4.4,7.3 2.6,8.4 1,7 1.9,4.9 4,3.2 3.8,.9 2,0 .4,1
T 5.4|.2,8 5.2,8.3|2.8,8.1 2.6,0
W 8|.4,8.2 1.9,.1 1.9,.1 4,6 4,6 5.6,.1 5.6,.1 7.6,8.4
Y 5.4|.4,8.2 2.7,4.4|5,8.4 1.6,0
. 1.8|.7,.4 .9,.1
, 1.9|.9,.6 .4,-1.2
? 4.4|.7,7 2.2,8.3 3.9,7 3.4,5.2 2,3.9 1.9,2.4|1.8,.5 2,.2
' 1.6|.9,8.6 .7,6.8
- 3.8|.6,3 3,3.2`.split('\n').map(l => [l[0], (([w, ...s]) => ({ w: +w, s: s.map(r => r.split(' ').map(p => p.split(',').map(Number))) }))(l.slice(2).split('|'))]));

/* round every corner that was not meant: a curve through the points, broken where a point stands twice */
const curve = P => { const O = []; let a = 0; for (let i = 1; i <= P.length; i++) { if (i < P.length && (P[i][0] !== P[i - 1][0] || P[i][1] !== P[i - 1][1])) continue; const R = P.slice(a, i); a = i; if (R.length < 3) { O.push(...R); continue; } const at = j => R[Math.max(0, Math.min(R.length - 1, j))]; for (let j = 0; j < R.length - 1; j++) { const [p, q, r, s] = [at(j - 1), at(j), at(j + 1), at(j + 2)]; for (let k = 0; k < 5; k++) { const t = k / 5, f = n => .5 * (2 * q[n] + (r[n] - p[n]) * t + (2 * p[n] - 5 * q[n] + 4 * r[n] - s[n]) * t * t + (3 * q[n] - p[n] - 3 * r[n] + s[n]) * t * t * t); O.push([f(0), f(1)]); } } O.push(R.at(-1)); } return O; };
export const PENCIL = '#2e3742';
export function ink(text, x, y, size = 36, seed = 1) {
  const u = size / 8.4, S = []; let q = seed * 7919 % 2147483647 || 1, cx = 0, len = 0; const r = () => (q = q * 16807 % 2147483647) / 2147483647 - .5;
  for (const ch of String(text)) { if (ch === ' ') { cx += 3.4; continue; } const g = GLYPH[ch] || GLYPH[ch.toLowerCase()]; if (!g) { cx += 2; continue; } const dy = r() * .5, s = 1 + r() * .07, sl = .10 + r() * .05; for (const run of g.s) S.push({ p: curve(run).map(([a, b]) => [x + (cx + a * s + b * sl) * u, y - (b * s + dy) * u]) }); cx += g.w * s + .55; }
  /* between two strokes the pencil is in the air: that takes a moment as well */
  let last = null; for (const s of S) { if (last) len += Math.min(size * .8, Math.hypot(s.p[0][0] - last[0], s.p[0][1] - last[1])) * .55; s.from = len; s.d = [0]; for (let i = 1; i < s.p.length; i++) s.d.push(s.d[i - 1] + Math.hypot(s.p[i][0] - s.p[i - 1][0], s.p[i][1] - s.p[i - 1][1])); len += s.d.at(-1); s.to = len; last = s.p.at(-1); }
  const point = (s, d) => { let i = 1; while (i < s.d.length - 1 && s.d[i] < d) i++; const a = s.d[i - 1], b = s.d[i], t = b > a ? Math.min(1, Math.max(0, (d - a) / (b - a))) : 0; return [s.p[i - 1][0] + (s.p[i][0] - s.p[i - 1][0]) * t, s.p[i - 1][1] + (s.p[i][1] - s.p[i - 1][1]) * t]; };
  return { len, w: cx * u, text,
    draw(g, a = 0, b = len) { g.strokeStyle = PENCIL; g.lineCap = g.lineJoin = 'round'; for (const s of S) { if (s.to < a || s.from > b) continue; const d0 = Math.max(0, a - s.from), d1 = Math.min(s.to, b) - s.from; g.lineWidth = Math.max(2, size * .085); g.beginPath(); g.moveTo(...point(s, d0)); s.p.forEach((p, i) => { if (s.d[i] > d0 && s.d[i] < d1) g.lineTo(...p); }); g.lineTo(...point(s, d1)); g.stroke(); } },
    at(d) { for (let i = 0; i < S.length; i++) { const s = S[i]; if (d <= s.to) { if (d >= s.from) { const p = point(s, d - s.from); return [p[0], p[1], 0]; } const a = i ? S[i - 1].p.at(-1) : s.p[0], a0 = i ? S[i - 1].to : 0, t = (d - a0) / Math.max(1e-3, s.from - a0); return [a[0] + (s.p[0][0] - a[0]) * t, a[1] + (s.p[0][1] - a[1]) * t, Math.sin(t * Math.PI)]; } } const e = S.at(-1)?.p.at(-1) || [x, y]; return [e[0], e[1], 0]; } };
}

export const SHEET = { w: .200, h: .284, px: [700, 994], row: i => 176 + i * 80, col: 456 };
const Q = LITE ? .72 : 1;
export function paper() {
  const [w, h] = SHEET.px, c = document.createElement('canvas'); c.width = Math.round(w * Q); c.height = Math.round(h * Q); const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.userData.redrawn = true; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = LITE ? 4 : 8;
  const P = { tex, c, rows: [], ink: {}, o: null }, on = f => { g.setTransform(Q, 0, 0, Q, 0, 0); g.save(); f(g); g.restore(); tex.needsUpdate = true; };
  const wrap = (t, maxW) => { const L = []; let l = ''; for (const q of t.split(' ')) { if (l && g.measureText(l + ' ' + q).width > maxW) { L.push(l); l = q; } else l = l ? l + ' ' + q : q; } L.push(l); return L; };
  /* a fresh sheet. o: { rows: [[text, usual], ...], seven: what has been copied into line seven for years, note } */
  P.clear = o => { P.o = o; P.rows = o.rows; P.ink = {}; on(() => { g.fillStyle = '#ece1c6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,90,40,.05)'; for (let i = 0; i < 150; i++) g.fillRect(i * 197 % w, i * 331 % h, 2 + i % 9, 1); /* somebody has stood a mug on the pile */ g.strokeStyle = 'rgba(122,78,34,.17)'; g.lineWidth = 7; g.beginPath(); g.arc(590, 82, 66, .5, 5.9); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(590, 82, 72, 1.4, 4.6); g.stroke();
      g.fillStyle = '#5a3420'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = '6px'; g.font = `600 27px ${SERIF}`; g.fillText('ENGINE ROUND', 44, 58); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.fillRect(44, 72, w - 88, 2); g.fillStyle = '#7a2a1a'; g.font = `500 27px ${HAND}`; g.fillText(o.note || 'Lamps down. This lamp. Your own eyes. M. D.', 46, 106);
      o.rows.forEach(([t, usual], i) => { const y = SHEET.row(i), n = i + 1; g.strokeStyle = 'rgba(70,90,110,.30)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(44, y + 24); g.lineTo(w - 40, y + 24); g.stroke(); g.fillStyle = '#23303f'; g.font = `600 31px ${HAND}`; g.textAlign = 'right'; g.fillText(String(n), 76, y - 8); g.textAlign = 'left'; g.font = `500 27px ${HAND}`; const L = wrap(t, SHEET.col - 118); L.slice(0, 2).forEach((l, j) => g.fillText(l, 96, y - 12 + j * 27 + (L.length > 1 ? -4 : 6)));
        if (usual) { g.font = `500 21px ${HAND}`; g.fillStyle = '#7d7462'; g.textAlign = 'right'; g.fillText(usual, w - 42, y - 34); g.textAlign = 'left'; } });
      g.strokeStyle = 'rgba(70,90,110,.22)'; g.beginPath(); g.moveTo(SHEET.col - 16, 128); g.lineTo(SHEET.col - 16, SHEET.row(9) + 24); g.stroke(); }); };
  P.put = (i, text, size = 40) => { let k = ink(text, SHEET.col + 4, SHEET.row(i) + 8, size, i * 31 + text.length + 3); if (k.w > w - 46 - SHEET.col) k = ink(text, SHEET.col + 4, SHEET.row(i) + 6, size * (w - 46 - SHEET.col) / k.w, i * 31 + 3); k.done = 0; P.ink[i] = k; return k; };
  P.grow = (i, d) => { const k = P.ink[i]; if (!k || d <= k.done) return; on(() => k.draw(g, k.done, d)); k.done = Math.min(d, k.len); };
  /* strokes for counting with: four and one across */
  P.tally = (i, n) => { const x = SHEET.col + 6 + Math.floor(n / 5) * 62 + n % 5 * 10, y = SHEET.row(i) - 8; on(() => { g.strokeStyle = PENCIL; g.lineCap = 'round'; g.lineWidth = 3; g.beginPath(); if (n % 5 === 4) { g.moveTo(x - 46, y + 12); g.lineTo(x - 2, y - 12); } else { g.moveTo(x + 2, y - 15); g.lineTo(x - 1, y + 14); } g.stroke(); }); return n % 5 === 4 ? [x - 2, y - 12] : [x - 1, y + 14]; };
  P.wipe = i => { on(() => { const y = SHEET.row(i); g.fillStyle = '#ece1c6'; g.fillRect(SHEET.col - 8, y - 30, w - 44 - SHEET.col, 50); }); };
  P.strike = (x0, y0, x1, y1) => on(() => { g.strokeStyle = PENCIL; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
  P.stamp = (L, x, y, a = -.14, c = '#7a2f62') => on(() => { g.translate(x, y); g.rotate(a); g.globalAlpha = .78; g.strokeStyle = g.fillStyle = c; g.lineWidth = 5; g.strokeRect(-128, -46, 256, 92); g.lineWidth = 2; g.strokeRect(-119, -37, 238, 74); g.textAlign = 'center'; g.font = '700 30px "Avenir Next",Avenir,Futura,sans-serif'; g.fillText(L[0], 0, -2); g.font = '600 18px "Avenir Next",Avenir,Futura,sans-serif'; g.fillText(L[1], 0, 24); });
  P.paw = (x, y, s = 1) => on(() => { g.translate(x, y); g.rotate(-.3); g.fillStyle = 'rgba(60,44,30,.55)'; g.beginPath(); g.ellipse(0, 0, 15 * s, 12 * s, 0, 0, 7); g.fill(); for (const [a, b] of [[-17, -13], [-6, -22], [7, -22], [18, -12]]) { g.beginPath(); g.ellipse(a * s, b * s, 5.5 * s, 7 * s, a * .02, 0, 7); g.fill(); } });
  /* where a point of the sheet lies on the board, in metres from its middle */
  P.at = (x, y) => [(x / w - .5) * SHEET.w, (.5 - y / h) * SHEET.h];
  P.kb = Math.round(c.width * c.height * 4 * 1.33 / 1024); return P;
}
