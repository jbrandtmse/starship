// The tag that hangs on the work board: wood to begin with, brass for somebody who has done everything there is to do, and the wooden one, notched and none too clean, on its own peg in the visitor's cabin.
//   tagOn(k, 'wood' | 'brass' | 'old')   built hanging from its own origin, front towards +z, 6 cm wide
import * as THREE from 'three';
import { shp, rrect, TAU } from './kit.js';
import { sign } from './screens.js';
export const tagOn = (k, kind) => {
  const w = .0290, t = .012, b = -.076, brass = kind === 'brass', o = { lm: false }, wood = [3.3, 2.75, 2.1];
  let s; if (kind === 'old') { /* a notch for every kind of work: somebody has been keeping count */ const P = [[-w, t], [-w, b], [w, b]]; for (let i = 0; i < 4; i++) { const y = b + .014 + i * .0125; P.push([w, y], [w - .0038, y + .0022], [w, y + .0044]); } P.push([w, t]); s = shp(P.reverse(), .0011); } else { s = new THREE.Shape(rrect(w * 2, t - b, .009).getPoints(6).map(p => new THREE.Vector2(p.x, p.y + (t + b) / 2))); }
  s.holes.push(new THREE.Path().absarc(0, 0, .0058, 0, TAU, true)); k.plate(s, .0055, brass ? 'chrome' : 'walnut', 0, 0, 0, { b: .0014, c: brass ? [1.35, .92, .40] : wood, ...o });
  k.tube([[0, -.0052, .0058], [-.0044, .0030, .0098], [-.0010, .0128, .0112], [.0044, .0060, .0100], [.0008, -.0050, .0056]], .00125, 'matte', { c: 0xb9472c, rad: 6, seg: 24, cap: false, ...o }); // a loop of red thread
  if (kind !== 'old') { k.at(0, -.0400, .0061, 0, () => sign(k, brass ? 'GOOD\nHAND' : 'A\nHAND', .034, { asp: 1.5, c: brass ? '#1c0e05' : '#34180a', w: 700, size: .74, px: 120, ls: .08 })); return; }
  /* the ring of a soup bowl, and a thumb with engine oil on it */
  k.at(0, (t + b) / 2, .0061, 0, () => sign(k, (g, W, H) => { const m = W / (w * 2), X = x => W / 2 + x * m, Y = y => (t - y) * m; g.strokeStyle = 'rgba(128,48,14,.50)'; g.lineWidth = .0014 * m; g.beginPath(); g.arc(X(.013), Y(-.066), .0150 * m, 2.7, 6.0); g.stroke(); g.lineWidth = .0006 * m; g.beginPath(); g.arc(X(.013), Y(-.066), .0138 * m, 2.9, 5.6); g.stroke();
    g.save(); g.translate(X(-.0165), Y(-.0165)); g.rotate(.5); g.strokeStyle = 'rgba(26,20,18,.62)'; g.lineWidth = .00055 * m; for (let i = 0; i < 7; i++) { g.beginPath(); g.ellipse(0, .0012 * m, (.0010 + i * .00095) * m, (.0016 + i * .00125) * m, 0, Math.PI * (.92 + .03 * (i % 3)), Math.PI * (2.18 - .02 * i)); g.stroke(); } g.restore();
    g.fillStyle = '#34180a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${.0145 * m}px "Avenir Next",Avenir,Futura,"Century Gothic",sans-serif`; if ('letterSpacing' in g) g.letterSpacing = .0012 * m + 'px'; g.fillText('A', X(0), Y(-.0325)); g.fillText('HAND', X(-.0008), Y(-.0485)); if ('letterSpacing' in g) g.letterSpacing = '0px'; }, t - b, { asp: w * 2 / (t - b), px: 300 }));
};
