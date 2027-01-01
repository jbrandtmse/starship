// What is left of it on our own hull: burnt places, black, thrown out in tongues, with tiles missing and in the middle what the plates have melted to. They glow for a quarter of a minute, and then they are only there: one sees them from the shuttle, from the observation deck, from outside. The people who look after her skin take one of them off every day.
//   const M = marks(W)
//   M.hit(p, dir, size)     something has come through at p, flying along dir (OWN axes): gives the place on the skin where it struck, or null
//   M.tick(dt)              they cool.   M.keep()  from now on they stay (W.red.kept.marks: x, y, z, how wide, a number, in whole metres).   M.off()  back to those that stay
import * as THREE from 'three';
import { LK, SCARS } from './ship-look.js';
const R = Math.random, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, DAY = 24;
export const STAY = 6; // days until the last of them is gone
export function marks(W) {
  const L = [], M = { list: L }, q = V3(), E = () => W.red?.kept; let day = -1;
  const fit = v => Array.isArray(v) && v.length === 5 && v.every(n => Number.isFinite(n) && Math.abs(n) < 400), show = () => { LK.uScN.value = Math.min(SCARS, L.length); L.slice(0, SCARS).forEach((m, i) => { LK.uScP.value[i].set(m.x, m.y, m.z, m.r); LK.uScH.value[i].set(m.hot, m.s, m.k, 0); }); };
  const read = () => { L.length = 0; const k = E(), a = k && k.at >= 0 ? (W.clock.at - k.at) / DAY : 99, all = (Array.isArray(k?.marks) ? k.marks : []).filter(fit).slice(0, SCARS), left = a < 0 ? all.length : Math.ceil(all.length * cl(1 - (a - 1) / (STAY - 1))); for (const [x, y, z, r, s] of all.slice(0, a >= STAY ? 0 : left)) L.push({ x, y, z, r, s: s / 100, hot: 0, k: cl(1.1 - a / STAY * .5) }); show(); };
  M.hit = (p, dir, r = 7) => { const f = W.shipField; if (!f) return null; q.copy(p); if (Math.abs(q.z + 8) < 34 && Math.abs(q.x) < 34) q.x = (q.x < 0 ? -1 : 1) * 34; /* not on the bridge: she is lucky, and so are they */ let d = f(q), n = 0; while (d > .4 && n++ < 60) { q.addScaledVector(dir, Math.max(.5, d * .8)); d = f(q); } if (d > 1.5) return null; if (L.length >= SCARS) L.shift(); L.push({ x: q.x, y: q.y, z: q.z, r, s: Math.random(), hot: 1.15, k: 1 }); show(); return q; };
  M.tick = dt => { if (!L.some(m => m.hot > .01)) return; for (const m of L) m.hot = m.hot > .02 ? m.hot * Math.exp(-dt * (m.hot > .7 ? .22 : .10)) - dt * .004 : 0; show(); };
  M.keep = () => { const k = E(); if (k) k.marks = L.slice(-SCARS).map(m => [m.x, m.y, m.z, m.r, m.s * 100].map(Math.round)); };
  /* for A.after: off() has put them away already; what was there a moment ago comes back, and if somebody else had to sit through it, there are three of them all the same */ let had = []; M.redo = () => { L.length = 0; for (const m of had) L.push(m); for (const [x, y, z, r] of [[38, -1, 34, 8], [-30, -3, -72, 6], [36, -28, 28, 7]]) if (L.length < 3) L.push({ x, y, z, r, s: R(), hot: 0, k: 1 }); };
  M.off = () => { had = L.map(m => ({ ...m, hot: 0 })); read(); }; let wait = 0; W.updates.push((t, dt) => { if ((wait -= dt) > 0) return; wait = 2; const d = Math.floor((W.clock?.at ?? 0) / 6); if (d !== day && !W.red?.on) { day = d; read(); } }); return M;
}
