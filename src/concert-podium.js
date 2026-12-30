// The visitor in front of the crew: the same baton, the same ways of beating, looking and calling somebody in as with the empty orchestra (theatre-do.js, whose hand, ears and spark these are). New is that whoever one looks at is a person.
//   const D = new Podium(W, R, { band, head(id, out), names, over(), left() })      band(): what plays (crew-play.js); head: where somebody's head is, in the room's own frame; left(): the visitor has stepped down
//   D.offer          true: the baton may be taken.   D.take(), D.put()
//   D.mode           'off' | 'ready' two beats begin it | 'play' | 'rest' between two pieces, or when it is over
//   D.who            whom they are looking at, or null.   D.turned: 0..1, how far they have turned round to the stalls
//   D.tick(t, dt), D.free()
import { V } from './kit.js';
import { touch } from './device.js';
import { clamp, sst } from './holo-lib.js';
import { strokes, swing, spark } from './theatre-do.js';
import { POD } from './theatre-plan.js';
const lab = (n, s) => `${n}  ·  ${s}`;
export class Podium {
  constructor(W, R, o) {
    this.W = W; this.R = R; this.o = o; this.mode = 'off'; this.hand = { x: 0, y: 0, r: 0 }; this.n = 0; this.who = null; this.turned = 0; this.offer = false; this.force = 1; this.now = W.t; this.found = 0;
    this.K = strokes(W, document.getElementById('c'), this, () => this.now); this.flash = spark(R); this.lies = R.h.baton[0]; const tmp = V(), mine = this.mine = [];
    const front = () => { const y = W.p.yaw; return tmp.set(W.p.x - Math.sin(y), W.p.y + 1.6, W.p.z - Math.cos(y)); };
    mine.push(W.use(R, { pos: front, r: 3, pri: 20, sit: 0, touch: 0, when: () => this.mode === 'ready' || this.mode === 'play', verb: 'Beat', label: () => { const B = o.band(), n = this.who && o.names[this.who], l = n && B?.state(this.who)?.lost > .4; return this.mode === 'ready' ? B?.F?.up ? 'And again: they go with you' : 'Beat time, and they begin' : l ? lab(n, 'lost: look at them, and beat') : B?.waiting > .5 ? 'They are holding it for you' : n ? lab('Beat time', n) : 'Beat time'; }, act: () => { this.K.bounce(); this.beat(); } }),
      W.use(R, { at: [.04, this.lies[1] + .10, this.lies[2]], r: 1.15, pri: 1.6, label: () => this.again ? 'Take the baton again' : 'Take the baton', verb: 'Take', touch: 0, when: () => this.offer && this.mode === 'off' && this.on(), act: () => this.take() })); }
  /* on the box? */
  on() { const { W, R } = this, F = R.frame, x = W.p.x - F.x, z = W.p.z - F.z; return W.room === R && Math.abs(x) < .62 && z < -10.30 && z > -11.62 && Math.abs(W.p.y - F.y - POD) < .3; }
  take() { const { W, R } = this; if (this.mode !== 'off') return; this.mode = 'rest'; this.again = 1; R.lying.visible = false; W.unpeer?.(); W.take('baton', { from: W.toW(R, ...this.lies), sec: 1e9 }); this.K.listen(true); W.sfx('switch', .2); this.o.took?.(); }
  put() { const { W, R } = this; if (this.mode === 'off') return; this.mode = 'off'; this.K.listen(false); if (W.holding?.() === 'baton') W.letGo(); R.lying.visible = true; this.flash.visible = false; this.who = null; }
  ready() { this.mode = 'ready'; this.n = 0; this.W.sfx('rap', .5, { at: this.W.toW(this.R, 0, .3, -11.5) }); }
  /* somebody beats. t: when, by the page's clock */
  beat(t) { if (this.mode !== 'ready' && this.mode !== 'play') return; const B = this.o.band(); if (!B) return; this.o.beaten?.(); const r = B.beat(t); if (!r) return; this.n++; this.hand.t = 0; this.hand.i = this.n; this.R.lampState.blink = 1; this.flash.material.uniforms.uK.value = 1; if (this.who && r > 2) { if (B.cue(this.who)) { this.found++; this.o.found?.(this.who); } } if (r === 1) this.o.lift?.(); if (r === 2) { this.mode = 'play'; this.hand.i = 0; this.n = 0; this.o.begun?.(); } }
  /* a finger that is held down, or Space: here that is one clear beat for whoever one looks at */
  cue() { const B = this.o.band(); if (!this.who || !B || this.mode !== 'play') return; if (B.cue(this.who)) this.o.found?.(this.who); this.flash.material.uniforms.uK.value = 1; }
  tick(t, dt) {
    this.now = t; const { W, R, K, o } = this; if (this.mode === 'off') { if (this.flash.visible) this.flash.visible = false; /* a hand never keeps it */ if (W.holding?.() === 'baton') W.letGo(); if (!R.lying.visible) R.lying.visible = true; return; } if (!this.on() || W.sit || W.ride || W.float) { this.put(); o.left?.(); return; }
    const cam = W.cam, F = R.frame, f = this.f_ ??= V(), e = this.e_ ??= V(), h = this.h_ ??= V(), B = o.band(); cam.getWorldDirection(f); e.set(cam.position.x - F.x, cam.position.y - F.y, cam.position.z - F.z); let b = null, bd = 0;
    for (const id of o.ids) { if (!o.head(id, h)) continue; h.y -= .22; h.sub(e); const l = h.length(), a = Math.acos(clamp(h.dot(f) / l, -1, 1)), d = (.02 + .30 / l) * (id === this.who ? 1.3 : 1) - a; if (d > bd) { bd = d; b = id; } } this.who = b;
    if (K.P.press && !K.P.cued && t - K.P.press > .5 && !K.P.moved) { K.P.cued = 1; this.cue(); }
    this.turned += (sst(-.15, .55, f.z) - this.turned) * Math.min(1, dt * 5); const pit = Math.asin(clamp(f.y, -1, 1)), want = 1 + .28 * sst(.10, .50, pit) - .40 * sst(-.55, -1, pit); this.force += (want - this.force) * Math.min(1, dt * 2.4); if (B) { B.force = this.turned > .5 ? 1 : this.force; B.bright = .72 + .34 * B.force; }
    this.P_ ??= { hand: this.hand, aside: .085, get down() { return this.d.turned * .085; }, get mode() { return this.d.mode === 'rest' ? 'hold' : this.d.mode; }, d: this }; swing(W, this.P_, B || NOBODY, K.P, this.flash, F, t, dt); }
  free() { this.put(); this.K.listen(false); this.flash.parent?.remove(this.flash); this.flash.geometry.dispose(); this.flash.material.dispose(); for (const i of this.mine) { const k = this.W.inter.indexOf(i); if (k >= 0) this.W.inter.splice(k, 1); } }
}
const NOBODY = { F: null, p: null, waiting: 0 };
