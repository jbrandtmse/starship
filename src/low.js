// Keeping low: C, or a button on a phone. The eye goes down to a little over a metre and one moves at half the pace. Under smoke, and for a look at things that live near the floor.
//   W.low              how low, 0 to 1 (main.js puts the eye there)
//   W.stoop(v)         go down (true), get up (false), or the other way (nothing)
//   W.lowFor = 1       somebody would do well to keep low here: the button is shown on a phone
// Whoever sits down, flies, floats or is taken somewhere else is standing again.
import { touch } from './device.js';
export function low(W) {
  let down = false, shown = null; W.low = 0; const ok = () => W.room && !W.ride && !W.sit && !W.float && !W.suited && !W.paws?.on && !W.intro?.active;
  W.stoop = v => { const to = v ?? !down; if (to === down || to && !ok()) return down; down = to; if (down && W.lean && !W.lean(W.p.x, W.p.z, W.p.y, 1)) { down = false; W.lean(W.p.x, W.p.z, W.p.y, 1); return false; } /* no room for a head down here */ W.sfx?.('swim', .10); return down; }; W.stooped = () => down;
  const old = W.onKey; W.onKey = c => { if (c === 'KeyC' && (down || ok())) { W.stoop(); return; } old?.(c); };
  const b = document.createElement('button'); b.id = 'blow'; b.setAttribute('aria-label', 'Keep low'); b.setAttribute('aria-pressed', 'false'); b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg><span>Low</span>'; b.style.display = 'none'; b.onclick = () => { W.stoop(); document.getElementById('c').focus(); }; document.getElementById('tools')?.prepend(b);
  let room = null; W.updates.push((t, dt) => { if (down && (!ok() || W.room !== room && (W.room?.world || W.room?.lift))) down = false; room = W.room; const to = down ? 1 : 0; if (W.low !== to) { W.low += Math.sign(to - W.low) * Math.min(Math.abs(to - W.low), dt / .32); b.setAttribute('aria-pressed', String(down)); } const s = touch && ok() && (down || !!W.lowFor); if (s !== shown) { shown = s; b.style.display = s ? '' : 'none'; } });
}
