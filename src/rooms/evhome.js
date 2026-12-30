// The kitchen of the Eventually, and up the stair her wheelhouse, which is her bridge. Seven people live in it, and it has been mended by all of them.
//   shapes: ev-home-kitchen.js (below), ev-wheel.js (above), ev-home-more.js (what fills the corners), all of it out of ev-home-make.js.   what one can do: ev-home-live.js, ev-wheel-live.js (R.K)
//   PLACES    good places to be, for whoever moves her people about: X.place('Stein', PLACES.halldora). at, up, face, pose, seat, hands as everywhere (ROOMS.md)
// The floor is mapped (R.mapped), stair and all: people walk in here as they do at home (life-nav.js).
import { HOME } from '../ev-place.js';
import { FOLK } from '../ev-folk.js';
import { prepare, tubes } from '../ev-home-make.js';
import { kitchen, HOLE, CHAIRS, ROCKER, DESK, SLATE, STOVE, SINK, BENCH, UP } from '../ev-home-kitchen.js';
import { wheelhouse, SEAT1, SEAT2, HELM, TABLE2, LOG, GLASS } from '../ev-wheel.js';
import { more, moreUp } from '../ev-home-more.js';
import { live } from '../ev-home-live.js';
import { live as liveUp } from '../ev-wheel-live.js';
import { sunny } from '../ev-wheel-sun.js';
import { reseed } from '../kit.js';
const PI = Math.PI, at = (x, z, face, o = {}) => ({ room: 'evhome', at: [x, z], up: 0, face, pose: 'stand', ...o }), HELD = [[.15, .79, .36], [-.15, .79, .36]], seat = (c, o = {}) => at(...c.at, c.face, { pose: 'sit', seat: c.h, hands: HELD, ...o });
export const PLACES = {
  /* each on the chair that is theirs */ ...Object.fromEntries(CHAIRS.map(c => [c.who, seat(c)])),
  rocker: at(ROCKER.x, ROCKER.z, ROCKER.ry, { pose: 'sit', seat: .475, hands: [[.075, .76, .30], [-.075, .76, .30]], lean: -.02 }), desk: at(2.98, DESK.z, PI / 2, { pose: 'sit', seat: .625, footY: .24, hands: [[.13, 1.03, .44], [-.16, 1.03, .46]] }),
  stove: at(-2.76, STOVE.z + .22, -PI / 2, { hands: [[.16, .98, .40], [-.22, 1.10, .50]] }), sink: at(-2.86, SINK.z, -PI / 2, { hands: [[.13, .90, .42], [-.13, .90, .44]] }), bench: at(-2.86, BENCH.z + .05, -PI / 2, { hands: [[.18, .95, .42], [-.12, .97, .44]] }), hooks: at(-2.86, -5.22, -PI / 2 - .55),
  end: at(-.30, -3.98, PI), dresser: at(-2.30, -1.02, 0), slate: at(SLATE.x, -.78, 0), larder: at(2.92, -8.30, PI / 2), stair: at(2.42, -3.45, -2.5), mat: at(-.70, -3.05, .75), post: at(1.42, -6.76, -2.2), curtain: at(.92, -1.05, -2.6), beds: at(-.62, -9.10, PI), fire: at(-2.44, -8.05, -1.1),
  helm: at(HELM.x, -9.02, PI, { up: UP, hands: [[.31, 1.27, .50], [-.31, 1.27, .50]] }), chart: at(1.02, TABLE2.z + .1, -PI / 2, { up: UP, hands: [[.20, .84, .44], [-.20, .84, .44]] }), log: at(LOG.x, -5.06, 0, { up: UP, hands: [[.16, 1.10, .40], [-.16, 1.12, .42]] }), forward: at(1.75, -9.72, PI, { up: UP }), glass: at(GLASS.x + .62, GLASS.z - .02, -PI / 2, { up: UP }), top: at(1.6, -6.0, -1.9, { up: UP }),
  /* the night watch, by day and by night; and the one who sits beside him */ asleep: at(SEAT1.x, SEAT1.z, SEAT1.face, { up: UP, pose: 'sit', seat: .445, asleep: 1, lean: -.27, hands: [[.10, .66, .24], [-.10, .67, .25]] }), awake: at(SEAT1.x, SEAT1.z, SEAT1.face, { up: UP, pose: 'sit', seat: .445, lean: -.14, hands: [[.455, .655, .235], [-.12, .70, .28]] }), beside: at(SEAT2.x, SEAT2.z, SEAT2.face, { up: UP, pose: 'sit', seat: .465 }) };
/* what is in the hole in the ceiling when the other floor is not drawn: a bit of wall and a bit of dusk */
const caps = (k, h) => { const { x0, z0, z1 } = HOLE, x = (x0 + 3.9) / 2, z = (z0 + z1) / 2, w = 3.9 - x0, d = z0 - z1; h.capUp = k.part(() => { k.box(w + .1, .02, d + .1, 'matte', x, UP + .62, z, { r: 0, c: 0xb8a888 }); k.box(.02, .7, d + .1, 'matte', 3.91, UP + .28, z, { r: 0, c: 0xd2c4a4 }); for (const s of [-1, 1]) k.box(w + .1, .7, .02, 'matte', x, UP + .28, z + s * (d / 2 + .02), { r: 0, c: 0xc2b494 }); k.box(.02, .7, d + .1, 'matte', x0 - .02, UP + .28, z, { r: 0, c: 0xb8a888 }); }); h.capDown = k.part(() => { const Y = 2.02, H = UP - .02 - Y; k.box(w + .1, .02, d + .1, 'matte', x, Y, z, { r: 0, c: 0x8a6238 }); for (const q of [-1, 1]) { k.box(w + .1, H, .02, 'matte', x, Y + H / 2, z + q * (d / 2 + .03), { r: 0, c: 0xa08058 }); k.box(.02, H, d + .1, 'matte', x + q * (w / 2 + .03), Y + H / 2, z, { r: 0, c: 0xb09468 }); } /* the first steps down */ for (let i = 1; i < 4; i++) k.box(w - .1, .036, .25, 'ash', x, UP - i * UP / 11, z - d / 2 + .12 + i * .22, { r: 0, lm: false }); }); h.capUp.visible = h.capDown.visible = false; };
const floors = (W, R) => { const h = R.h, f = R.frame, X = (HOLE.x0 + 3.9) / 2, Z = (HOLE.z0 + HOLE.z1) / 2; return () => { const c = W.cam.position, y = c.y - f.y, d = Math.hypot(c.x - f.x - X, c.z - f.z - Z), out = !W.room?.aside || W.shot && (Math.abs(c.x - f.x) > 3.95 || c.z - f.z > .1), up = y > UP + .3, lo = out || !up || d < 3.3, hi = out || up || y > 2.2 || d < 3.2; h.lower.visible = lo; h.upper.visible = hi; h.capUp.visible = !hi; h.capDown.visible = !lo; }; };
export default {
  id: 'evhome', later: 1, aside: 1, quiet: 1, name: 'The Eventually', sub: 'One kitchen, seven people', deck: 4, world: HOME, dens: 14, vol: [-3.8, .1, -10.5, 3.8, 5.25, -.1, .52], box: [-3.9, 0, -10.6, 3.9, 5.35, 0], probe: [1.4, 4.35, -6.9], env: [.02, .026, .036], gain: 11, floors: [], foot: 'hard', expo: 1.42, mirror: false, arrive: [.30, -2.30, .16],
  *build(k) { prepare(); reseed(505); k.h = {}; const back = tubes(k); /* two floors, kept apart: from most places in the one there is nothing to be seen of the other (floors, below) */ const h = k.h, on = (n, ...L) => { const g = k.layer(() => { for (const f of L) f(k, h); }, { name: n }); h[n] = g; }; on('lower', kitchen, more); yield; on('upper', wheelhouse, moreUp); caps(k, h); back(); },
  crew: () => FOLK.evhome,
  fold() { this.sun?.off(); this.sun = null; },
  live(W, R) { W.ev?.fit?.(R); R.mapped = 1; const below = live(W, R), above = liveUp(W, R); let told = 0; R.K.PLACES = PLACES; R.sun?.off(); const sun = R.sun = sunny(W, R), split = floors(W, R); R.K.frame = (t, dt) => { if (!told && W.life?.nav) { told = 1; const N = W.life.nav; for (const c of CHAIRS) N.wayIn('evhome', c.at, 1); N.wayIn('evhome', PLACES.desk.at, [[2.35, -5.95], [2.62, -5.80]]); N.soon(R); } below(t, dt); above(t, dt); sun.k = 1 - R.K.dusk; split(); }; /* called from ev-home.js and not from the room's own tick: a room is only ever told where its people have their posts (life.js), and in here it matters where they are */ return () => { }; },
};
