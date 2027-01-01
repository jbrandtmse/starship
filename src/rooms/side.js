// Our side door, on the command deck. It said STORES on it for as long as anybody can remember. It is where visitors come in; there have not been any.
// Two floors under one vault of ash: boards, and a long step lower the stone that one comes in on. In between one takes one's boots off. In the far wall is a round door two metres across, standing on its teeth like a coin in a slot; it rolls aside. And along one wall,
// forty-eight pigeon-holes with a pair of slippers in each, for people nobody has met yet.
//   shapes: gang-side-make.js (P: where everything is)    what one can do, R.K: gang-side-live.js    every word: gang-side-words.js    what is beyond the round door, and when it opens: gang.js
import { buildSide, LOW, X, H } from '../gang-side-make.js';
import { live } from '../gang-side-live.js';
import { DEEP, HATCH } from '../gang-place.js';
export default {
  id: 'side', name: 'Side Door', sub: 'For visitors', deck: 1, slot: 'ir', dens: 16, vol: [-X + .08, LOW + .08, -DEEP + .06, X - .08, H - .12, -.1, .46], box: [-X, LOW, HATCH.z, X, H, 0], probe: [.3, 1.35, -2.6], env: [0, 0, 0], gain: 24, floors: [], foot: 'hard', expo: 1.18, mirror: false, arrive: [0, -.95, 0],
  build(k) { buildSide(k); },
  live,
};
