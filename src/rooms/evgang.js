// Inside the gangway: fifty-two metres of everything that people aboard the Eventually could spare, sewn together, and lit from both sides. Where it is: gang-place.js. What goes on with it: gang.js.
//   shapes: gang-cloth-make.js.   fabrics: gang-cloths.js.   light and movement: gang-cloth.js.   the middle, and what lives there: gang-cloth-float.js
//   R.K   step(d, v), hit(q, v), surface(d, x, y, o), patch(kind, k), patchAt(k, o), lamps(k), sway(d), floats, things(q, n), nudge(q, v), PLACES (gang-cloth.js and gang-cloth-float.js say what they do)
import { NODE } from '../device.js';
import { PI, reseed } from '../kit.js';
import { woods } from '../ev-chair.js';
import { GANG, LEN, GAP, WIDE, MID, HOOPS, floorY, bow } from '../gang-place.js';
import { cloths, hoops, carpet, lamps, rope, panes, ends, lid, written, tagMat, forgetTags } from '../gang-cloth-make.js';
import { works, forget, tagLight, BIG } from '../gang-cloth.js';
import { middle } from '../gang-cloth-float.js';
import { front, forgetFront } from '../gang-cloth-front.js';
/* somewhere to stand without being in the way. at is in the frame of the room, up is the carpet there; face as everywhere: 0 looks back at us, PI to her, PI / 2 aft, -PI / 2 forward */
const spot = (d, x, face, o = {}) => ({ room: 'evgang', at: [+(bow(d) + x).toFixed(3), -d], up: +floorY(d).toFixed(3), face, pose: 'stand', ...o }), ROPE_ = [[.10, 1.02, .30], [-.16, 1.02, .30]];
export const PLACES = {
  first: spot(3.2, .36, -PI / 2), window: spot(HOOPS[11] + .59, -.34, -PI / 2), tear: spot(HOOPS[13] + .59, -.36, -PI / 2), knit: spot(HOOPS[16] + .59, .38, -PI / 2), before: spot(GAP[0] - .75, .30, PI), after: spot(GAP[1] + .75, .30, 0), rest: spot(HOOPS[26] + .5, .38, -PI / 2), lamp: spot(HOOPS[29] + .2, .30, .4), pane: spot(HOOPS[31] + .59, -.34, -PI / 2), last: spot(LEN - 2.4, .36, -PI / 2) };
export default {
  id: 'evgang', later: 1, aside: 1, quiet: 1, name: 'The Gangway', sub: 'Cloth, mostly', deck: 1, world: GANG, dens: 9, vol: [-1.5, -.2, -52.6, 2.05, 10.35, 0, .62], box: [-1.2, -.2, -52.6, 1.8, 10.4, .1], probe: [.1, 1.5, -6], env: [.004, .005, .008], gain: 150, floors: [], foot: 'soft', expo: 1.25, mirror: false, arrive: [0, -2, 0],
  *build(k) { woods(); reseed(7); k.h = {}; yield* cloths(k); yield; hoops(k); yield; carpet(k); yield; lamps(k); yield; rope(k); panes(k); yield; written(k, tagMat(tagLight)); ends(k); front(k); k.h.lid = lid(k); yield; middle.build(k, k.h);
    k.area((x, z) => { const d = -z; return d > -.25 && d < LEN + .05 && !(d > GAP[0] && d < GAP[1]) && Math.abs(x - bow(d)) < WIDE - .18; }, (x, z) => floorY(-z)); },
  live(W, R) { const S = works(W, R), M = middle.live(W, R, S); R.K = { ...S, PLACES, floats: M.floats, things: M.things, nudge: M.nudge, tear: PLACES.tear }; /* the gangway itself may not be there yet, when everything is made at once (?debug) */ const join = () => { const G = W.ev?.gang; if (!G || G.room === R.K) return; G.room = R.K; G.things = M.things; G.struck = (q, v) => { S.hit(q, .25 + v * .5); M.nudge(q, v); }; }; this.S = S; this.M = M; return (t, dt) => { join(); S.tick(t, dt); M.tick(t, dt); R.h.lid.visible = !W.show.has('side'); }; },
  fold() { this.S?.dispose(); this.M?.dispose(); forgetTags(); forgetFront(); forget(); this.S = this.M = null; },
};
void NODE; void MID; void BIG;
