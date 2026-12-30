// How she goes. Nothing in here but numbers: the picture (ev-engine-parts.js), the sound (ev-sound.js) and every cup, lamp and chair aboard her ask the same few lines, so none of them can disagree.
// Three strokes get up slowly, one after the other, and sit down again: Augusta, Mrs. Bunce, Owen. One bar of her is T seconds, and all of it hangs on W.t alone.
//   beat(t, limp)     { k: [a, b, c], phase, hit, n, limp }   k: 1 when that stroke sits down, and dying away after it   phase: 0..1 through the bar, which begins with Augusta   hit: who has sat down in the last twentieth of a second, or -1
//                     n: how often anybody has sat down so far. For what must happen once for each of them: if (b.n !== was) { was = b.n; ... b.k ... }   limp: how badly she goes just now
//                     limp: 0 mended, 1 as since the ice, or { late, early, loud } one by one.   It is the same object every time: read it, do not keep it
//   when(n, limp)     the time (as W.t) of the n-th sitting down: for whoever has to know it beforehand (sound)
//   rise(i, t, g)     how far up stroke i is: 0 sitting, 1 as high as she goes
//   GAIT(limp)        limp as { late, early, loud }
// What is wrong with her: Mrs. Bunce comes down too slowly and is late, Owen lets go too soon and is early, and Augusta sits down like somebody who has been on her feet all day. So she goes: one ... two-three ... one ... two-three. Two and a bit.
export const T = 2.7, LAND = [0, 1 / 3, 2 / 3], UP = .125 /* after sitting down she stays down for so much of a bar */, FALL = .24 /* and coming down takes so much of it */, LATE = .115, EARLY = .115, LOUD = .045;
const g0 = { late: 0, early: 0, loud: 0 }, num = v => Number.isFinite(v) ? v : 0;
export const GAIT = l => { if (l && typeof l === 'object') return l; g0.late = g0.early = g0.loud = num(l); return g0; };
/* how much of a bar each of them is off */
const off = (i, g) => i === 1 ? LATE * g.late : i === 2 ? -EARLY * g.early : -LOUD * g.loud, fr = x => x - Math.floor(x);
const B = { k: [0, 0, 0], phase: 0, hit: -1, n: 0, limp: 0 };
export function beat(t, limp = 0) {
  const g = GAIT(limp), u = t / T, bar = Math.floor(u); let n = bar * 3, hit = -1;
  for (let i = 0; i < 3; i++) { const o = LAND[i] + off(i, g), a = fr(u - o); B.k[i] = Math.exp(-a * 9); if (a * T < .05) hit = i; n += Math.floor(u - o) - bar + 1; }
  B.phase = u - bar; B.hit = hit; B.n = n; B.limp = Math.max(Math.abs(g.late), Math.abs(g.early), Math.abs(g.loud)); return B;
}
export const when = (n, limp = 0) => { const i = (n % 3 + 3) % 3; return T * (Math.floor(n / 3) + LAND[i] + off(i, GAIT(limp))); };
const S = x => x - Math.sin(x * 6.28318) * .0796; // up: slow to begin with, even in the middle, slow at the top
export const climb = p => S(Math.max(0, Math.min(1, (p - UP) / (1 - FALL - UP)))); // p: how much of a bar since she ought to have sat down
export function rise(i, t, g) {
  const o = off(i, g), p = fr(t / T - LAND[i]) /* as the snail turns, which is always even */, a = fr(p - o) /* since she really sat down */, down = FALL + (i === 1 ? o : i === 0 ? o : 0), lip = 1 - FALL + (i === 2 ? o : 0), hard = i === 0 ? Math.max(0, g.loud) : i === 1 ? Math.max(0, -g.late) : 0;
  if (a > 1 - down) { const s = (a - 1 + down) / down, b = i === 1 && o > 0 ? -1.2 - .6 * g.late : -1.2 * (1 - hard); return climb(lip) * (1 - s * s * (1 - b + b * s)); }
  /* down. She gives a little; and if it was too hard, she comes up again by a finger's width, and sits down twice */
  let y = a < .3 && p > .5 ? 0 /* too soon, but there she sits */ : climb(Math.min(p, lip)); const s = a * T; if (s < .6) { y -= (.020 + .016 * hard) * Math.exp(-s * 11) * Math.sin(Math.min(1, s * 16) * 1.5708); if (hard > .05 && s > .06 && s < .24) y += .045 * hard * Math.sin((s - .06) / .18 * 3.14159); } return y;
}
