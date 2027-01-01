// What everybody on the bridge does during the red alert, scene by scene (red-film.js), beat by beat. T is the troupe (red-bridge-act.js), a = T.a the actors, G what the room does (red-bridge-room.js), N what is written on the glass (red-bridge-glass.js).
//   SCENES.<id>   [[seconds into the scene, fn], ...]
//   CUES.<name>   what goes with a line: the third thing in it, in red-words.js. { cut: a camera of CAMS, or nothing if it is said while one sits in the chair; do: fn }
//   ON.<name>     whenever this happens outside (the names of M.hit)
//   ASK, TOLD     everybody waits for the visitor's word; and it has been said (by: 1 by them, 0 by Okafor)
// Nobody poses. They work, and look up, and work; and when it is quiet nobody moves at all.
import { Vector3 } from 'three';
import { SHAPE } from './rooms/bridge.js';
const { CZ, Wd } = SHAPE, PI = Math.PI, V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);

/* where Okafor stands: with a hand on the back of the chair; leaning in, with a hand on its arm; or a step ahead of it, where one sees him without turning one's head. He only goes from one to the other while nobody is looking */
export const STAND = { back: { at: [.80, CZ + .14], up: -Wd + .18, face: PI + .10 }, arm: { at: [.86, CZ - .34], up: -Wd + .18, face: PI + .06 }, front: { at: [1.12, CZ - 1.05], up: -Wd, face: PI + .12 } };

/* cameras close to people: who, where it stands and what it looks at, both from their head and in their own measure (x to their left, y up, z ahead of them), at first and in the end; the lens; how long it takes */
export const CAMS = {
  aln: { who: 'Aln', at: [[-.62, .02, 1.32], [-.52, .03, 1.16]], to: [[.10, -.17, 0], [.08, -.17, 0]], f: 32, sec: 6 },
  aln2: { who: 'Aln', at: [[-1.05, -.14, .78], [-.98, -.13, .74]], to: [[.06, -.12, .04], [.05, -.12, .04]], f: 26, sec: 6 },
  aln3: { who: 'Aln', at: [[-.36, .02, 1.20], [-.30, .02, .98]], to: [[.03, -.12, 0], [.02, -.10, 0]], f: 30, sec: 7 },
  ruun: { who: 'Ruun', at: [[.72, -.02, 1.30], [.60, -.01, 1.18]], to: [[-.10, -.22, 0], [-.08, -.20, 0]], f: 34, sec: 6 },
  ruun2: { who: 'Ruun', at: [[-.60, .06, 1.12], [-.50, .05, .98]], to: [[.08, -.15, 0], [.06, -.14, 0]], f: 30, sec: 7 },
  silva: { who: 'Silva', at: [[.80, .0, 1.18], [.66, .0, 1.05]], to: [[-.10, -.18, 0], [-.07, -.17, 0]], f: 32, sec: 6 },
  silva2: { who: 'Silva', at: [[-.72, .02, 1.05], [-.60, .02, .95]], to: [[.08, -.15, 0], [.06, -.14, 0]], f: 28, sec: 6 },
  naka: { who: 'Nakamura', at: [[.86, .10, 1.30], [.74, .10, 1.20]], to: [[-.34, -.15, -.5], [-.30, -.15, -.5]], f: 42, sec: 5 },
  naka2: { who: 'Nakamura', at: [[.62, .0, 1.16], [.54, .0, 1.04]], to: [[-.08, -.17, 0], [-.06, -.16, 0]], f: 31, sec: 6 },
  pilots: { who: 'Tanaka', at: [[-1.25, .22, 1.75], [-1.1, .20, 1.62]], to: [[-.55, -.18, -.2], [-.5, -.17, -.2]], f: 44, sec: 6 },
  tanaka: { who: 'Tanaka', at: [[-.58, .02, 1.16], [-.50, .02, 1.05]], to: [[.06, -.17, 0], [.05, -.17, 0]], f: 32, sec: 6 },
  tanaka2: { who: 'Tanaka', at: [[-1.18, .05, .56], [-1.05, .05, .52]], to: [[.02, -.14, .02], [.02, -.13, .02]], f: 32, sec: 5 },
  petrova: { who: 'Petrova', at: [[.60, .02, 1.18], [.50, .02, 1.05]], to: [[-.06, -.17, 0], [-.05, -.17, 0]], f: 32, sec: 6 },
  okafor: { who: 'Okafor', at: [[.55, -.06, 1.30], [.48, -.05, 1.2]], to: [[-.08, -.18, 0], [-.07, -.17, 0]], f: 30, sec: 6 },
};

/* how brightly the lamps burn, and how long they take to get there. In the silence there is hardly anything but the instruments */
export const LEVEL = { bend: [.42, 1], unfold: [.24, 2], strike: [.22, 1], shield: [.26, 1], fire: [.20, 1], chase: [.22, 1], ring: [.22, 1], lost: [.06, 1.6], last: [.20, .5], gone: [.18, 1], after: [.60, 2] };

const seated = ['Tanaka', 'Petrova'], work = (T, k = .5) => T.all({ at: 'work', also: 'hawk', busy: k, brow: .06, frown: .12, smile: .02, breath: .6, sec: .5 }, ['Okafor']);
export const SCENES = {
  bend: [
    [0, ({ T, a }) => { work(T, .55); T.all({ h: 'keys', lean: .02, crouch: 0 }, ['Okafor']); a.Okafor?.do({ L: 'back', R: 'behind', at: 'glass', also: 'Tanaka', smile: .05, breath: .5 }); a.Silva?.do({ R: 'ear', at: 'work' }); a.Aln?.do({ busy: .25, at: 'work', also: 'glass' }); }],
    [1.2, ({ a }) => { a.Aln?.do({ at: 'glass', also: null, L: 'hover', R: 'hover', busy: 0, brow: .02, breath: .3 }); }],
    [5.4, ({ a }) => { a.Okafor?.do({ at: 'Aln' }); a.Petrova?.do({ at: 'Aln', L: 'hover' }); }],
  ],
  unfold: [
    [0, ({ T, a }) => { T.all({ at: 'hawk', also: null, busy: 0, h: 'hover', brow: .35, frown: 0, breath: .25, lean: -.05, sec: .9 }, ['Okafor', 'Ruun', 'Aln', 'Silva']); a.Okafor?.do({ at: 'hawk', also: null, brow: .28, breath: .2 }); a.Aln?.do({ at: 'hawk', L: 'rail', R: 'rail' }); a.Ruun?.do({ at: 'work', also: 'hawk', busy: 1.2, frown: .3 }); a.Silva?.do({ at: 'hawk', R: 'ear', L: 'hover', brow: .4 }); }],
    [3.2, ({ a, N }) => { a.Petrova?.do({ R: 'mouth', brow: .8, open: .3, lean: -.12 }); a.Tanaka?.do({ lean: -.14, open: .35, brow: .8 }); a.Okafor?.stand('front'); a.Okafor?.do({ L: 'hang', R: 'hang' }); N.some(); }],
    [8, ({ a }) => { a.Silva?.do({ at: 'low', R: 'ear', frown: .25, brow: .2 }); }],
  ],
  strike: [
    [0, ({ T, a }) => { a.Tanaka?.do({ h: 'hover', lean: .02 }); T.all({ breath: .5 }); }],
    [7.6, ({ T, a }) => { T.all({ at: 'hawk', also: 'camp', brow: .6, frown: .2, h: 'grab', breath: .3, sec: .5 }, ['Okafor', 'Silva']); a.Petrova?.do({ R: 'mouth', L: 'grab' }); a.Silva?.do({ R: 'ear', L: 'flat', frown: .5 }); a.Okafor?.stand('front'); a.Okafor?.do({ L: 'fist', R: 'hang', at: 'camp', frown: .5 }); }],
  ],
  shield: [
    [0, ({ T }) => { T.all({ lean: .04, breath: .7 }); }],
  ],
  fire: [
    [0, ({ T, a, N }) => { T.all({ frown: .35, brow: .1, breath: .9, crouch: .5 }); a.Okafor?.do({ at: 'hawk' }); N.arms(); }],
  ],
  chase: [
    [0, ({ T, a }) => { T.all({ at: 'hawk', also: 'work', busy: .8, h: 'keys', frown: .2, breath: .9, crouch: .5 }, ['Okafor']); a.Silva?.do({ R: 'ear' }); a.Okafor?.stand('arm'); a.Okafor?.do({ L: 'arm', at: 'hawk', lean: .12 }); }],
  ],
  ring: [
    [0, ({ T, a }) => { T.all({ at: 'hawk', also: 'work', busy: 1.3, frown: .3, breath: 1.1, crouch: .7 }, ['Okafor']); a.Tanaka?.do({ lean: .12, h: 'keys', busy: 1.4, smile: .15 }); a.Petrova?.do({ lean: .10, L: 'keys', R: 'keys' }); }],
    [21, ({ a }) => { a.Tanaka?.do({ smile: .55, brow: .4 }); }],
  ],
  lost: [
    [0, ({ T, a }) => { T.all({ at: 'glass', also: 'work', busy: .4, frown: .3, brow: .3 }, ['Okafor']); a.Okafor?.stand('front'); a.Okafor?.do({ L: 'hang', R: 'cup', at: 'glass', lean: .02 }); }],
  ],
  last: [
    [0, ({ T, a }) => { T.all({ at: 'hawk', also: 'work', h: 'keys', busy: 1.4, breath: 1.3, brow: .3, frown: .35, crouch: .6 }, ['Okafor']); a.Okafor?.stand('front'); a.Okafor?.do({ L: 'fist', at: 'hawk' }); a.Silva?.do({ R: 'ear' }); }],
    [5.4, ({ T, a }) => { T.all({ also: null, busy: .8 }); a.Okafor?.stand('arm'); a.Okafor?.do({ L: 'arm', at: 'hawk' }); }],
  ],
  gone: [
    [0, ({ T, a, N }) => { N.gone(); T.all({ R: 'shield', L: 'grab', lids: .75, frown: .5, brow: 0, lean: -.06, breath: .2, busy: 0, also: null, crouch: .5, sec: .28 }, ['Okafor']); a.Okafor?.stand('back'); a.Okafor?.do({ L: 'back', at: 'hawk', lids: .5, breath: .2 }); }],
    [3.6, ({ T, a }) => { T.all({ R: 'hover', lids: 0, frown: 0, brow: .45, sec: 1.3, lean: 0 }, ['Okafor', 'Silva']); a.Okafor?.do({ lids: 0, brow: .2 }); a.Silva?.do({ R: 'ear', lids: .1, frown: 0, brow: .35, at: 'low', sec: .9 }); }],
    [7.6, ({ T, a }) => { T.all({ h: 'lap', breath: .4, sec: 1.4 }, ['Okafor', 'Silva', 'Aln', 'Ruun', 'Nakamura']); a.Tanaka?.do({ h: 'hover' }); a.Aln?.do({ h: 'hang' }); a.Nakamura?.do({ h: 'rail', hd: [.25, 0, 0], at: 'work' }); a.Ruun?.do({ h: 'hang' }); }],
  ],
  after: [
    [0, ({ T, a, N }) => { N.clear(); T.all({ breath: 1.5, brow: .1, frown: 0, smile: .25, crouch: 0, busy: .2, also: null, sec: 1.1 }); a.Okafor?.stand('front'); a.Okafor?.do({ L: 'hang', at: 'glass', lean: 0 }); a.Tanaka?.do({ h: 'open', at: t => t.T.where('work', t), lean: -.05 }); a.Petrova?.do({ lean: -.16, h: 'lap', at: 'glass', lids: .15 }); a.Nakamura?.do({ h: 'flat', at: 'work' }); a.Silva?.do({ h: 'keys', at: 'low', busy: .3 }); a.Aln?.do({ h: 'behind', at: 'glass' }); a.Ruun?.do({ h: 'keys', at: 'glass', also: 'work' }); }],
    [6.6, ({ a }) => { a.Tanaka?.do({ h: 'keys', at: 'Petrova', smile: .6 }); a.Petrova?.do({ at: 'Tanaka', smile: .6 }); }],
    [10, ({ a }) => { a.Tanaka?.do({ at: 'glass', also: 'work' }); a.Petrova?.do({ at: 'glass', also: 'Tanaka', R: 'half', smile: .7 }); a.Silva?.do({ at: 'roof', smile: .5 }); }],
    [14, ({ a }) => { a.Petrova?.do({ R: 'lap' }); }],
  ],
};

export const CUES = {
  /* bend */
  sky: { cut: 'aln', do: ({ a }) => { a.Aln?.do({ at: 'glass', brow: .05, lids: .08 }); } },
  bend: { do: ({ T, a, N }) => { a.Aln?.do({ R: 'point', at: 'hawk', brow: .3 }); a.Tanaka?.do({ h: 'hover', at: 'hawk', also: null, lean: .10, brow: .5, breath: .3 }); a.Petrova?.do({ h: 'hover', at: 'hawk', also: 'Tanaka', lean: .12, brow: .5, breath: .3 }); a.Okafor?.do({ at: 'hawk', lean: .06, frown: .25 }); a.Nakamura?.do({ at: 'hawk' }); a.Silva?.do({ at: 'hawk' }); N.bend(); void T; } },
  nothing: { cut: 'ruun', do: ({ a, N }) => { a.Ruun?.do({ at: 'work', also: null, h: 'keys', busy: 1.3, frown: .5, lean: .10 }); a.Ruun?.later(1.1, { shake: true }); N.none(); } },
  notlook: { cut: 'aln2', do: ({ a }) => { a.Aln?.do({ R: 'rail', L: 'rail', at: 'hawk', also: null, brow: .0, lids: .06, smile: .12 }); } },
  /* unfold */
  wings: { do: ({ a }) => { a.Petrova?.do({ R: 'half', at: 'hawk', open: 0, brow: .7 }); a.Petrova?.later(1.6, { at: 'Tanaka', R: 'grab' }); a.Tanaka?.do({ at: 'hawk', open: .1 }); a.Tanaka?.later(1.9, { at: 'Petrova' }); a.Tanaka?.later(3.4, { at: 'hawk' }); } },
  qwen: { cut: 'silva', do: ({ a, N }) => { a.Silva?.do({ R: 'ear', L: 'hover', at: 'low', frown: .3, brow: .3, lids: .1 }); a.Silva?.later(2.4, { at: 'Okafor', brow: .5 }); a.Silva?.later(4.2, { at: 'hawk' }); a.Petrova?.do({ at: 'hawk', h: 'grab' }); N.name(); } },
  seats: { cut: 'ruun2', do: ({ a, N }) => { a.Ruun?.do({ at: 'work', h: 'hover', busy: 0, frown: .15 }); a.Ruun?.later(2.0, { at: 'hawk', brow: .5, h: 'rail' }); a.Tanaka?.do({ at: 'hawk', h: 'hover' }); a.Okafor?.do({ at: 'hawk' }); N.nobody(); } },
  /* strike */
  notus: { cut: 'tanaka', do: ({ a }) => { a.Tanaka?.do({ at: 'hawk', lean: .12, h: 'grab', brow: .3, frown: .2 }); a.Tanaka?.later(1.7, { at: 'Petrova' }); a.Petrova?.do({ at: 'hawk', lean: .10 }); a.Okafor?.do({ at: 'hawk', frown: .4 }); } },
  camp: { cut: 'petrova', do: ({ a, T, N }) => { a.Petrova?.do({ at: 'camp', R: 'half', brow: .8, frown: .4 }); a.Tanaka?.do({ at: 'camp', brow: .7 }); a.Okafor?.do({ at: 'camp', L: 'fist' }); T.all({ breath: .2 }); N.camp(); } },
  varga: { do: ({ a, T }) => { T.all({ at: 'roof', also: null, brow: .5, frown: .2, breath: .2 }, ['Silva', 'Aln']); a.Silva?.do({ R: 'ear', L: 'flat', at: 'low', frown: .5 }); a.Aln?.do({ at: 'hawk', h: 'rail', frown: .3 }); for (const [n, s] of [['Petrova', 5.2], ['Tanaka', 5.5], ['Okafor', 5.8], ['Nakamura', 5.4], ['Ruun', 5.3]]) a[n]?.later(s, { smile: .35, frown: 0, breath: 1.5, at: 'glass', lids: .12, h: n === 'Okafor' ? undefined : n === 'Petrova' ? 'chest' : 'grab' }); a.Okafor?.later(5.8, { L: 'hang' }); a.Petrova?.later(7.6, { at: 'hawk', h: 'keys', smile: 0 }); } },
  /* shield */
  order: { cut: 'okafor', do: ({ a, T, N }) => { a.Okafor?.do({ at: 'hawk', nod: true, frown: .35, L: 'fist', lean: .06 }); a.Aln?.do({ h: 'flat', at: 'work', busy: 1, frown: .3 }); a.Aln?.later(1.0, { at: 'hawk', h: 'keys' }); T.all({ busy: 1.3, h: 'keys', at: 'work', also: 'hawk', breath: .9, turn: 0 }, ['Okafor', 'Aln', 'Silva']); N.shields(); } },
  between: { do: ({ a }) => { a.Okafor?.do({ at: 'Tanaka', R: 'hang', L: 'half' }); a.Tanaka?.do({ at: 'hawk', also: 'camp', busy: .6, brow: .6 }); } },
  cathedral: { cut: 'tanaka2', do: ({ a }) => { a.Tanaka?.do({ swivel: -.55, turn: -.35, at: 'Okafor', h: 'keys', brow: .7, frown: .05, smile: .15 }); a.Okafor?.do({ at: 'Tanaka', L: 'hang' }); } },
  turnit: { do: ({ a, T }) => { a.Okafor?.do({ at: 'Tanaka', smile: .55, nod: true }); a.Okafor?.later(1.7, { at: 'hawk', smile: .1 }); a.Tanaka?.later(.7, { smile: .6 }); a.Tanaka?.later(1.3, { swivel: 0, turn: 0, at: 'hawk', also: 'work', h: 'keys', busy: 1.5, lean: .10 }); T.all({ crouch: .6 }); } },
  kettle: { cut: 'naka', do: ({ a, G, N }) => { a.Nakamura?.do({ h: 'grab', at: 'work', frown: .4, brow: .2, crouch: .8, lean: .10 }); a.Nakamura?.later(1.0, { at: t => t.world(V(-1.7, 1.2, .15), V()), turn: -.55, brow: .6 }); a.Nakamura?.later(2.7, { at: 'work', turn: 0, h: 'keys', busy: 1.4, frown: .2 }); G.boil(5); N.kettle(); } },
  /* the first good hit, from close by: what stands on the arm of the chair, and who sees to it */
  coffee: { cut: 'cup', do: ({ a, G }) => { a.Okafor?.stand('back', 1); a.Okafor?.do({ L: 'back', at: 'hawk', lean: .10, sec: .3 }); a.Okafor?.later(.62, { L: 'catch', lean: .20, turn: .12, sec: .44 }); a.Okafor?.later(1.5, { lean: .02, turn: 0 }); G.coffee(); } },
  politely: { cut: 'silva2', do: ({ a }) => { a.Silva?.do({ R: 'ear', L: 'flat', at: 'hawk', frown: .35, brow: .3, crouch: .7 }); a.Silva?.later(2.1, { L: 'open', brow: .7 }); a.Silva?.later(4.2, { L: 'keys' }); } },
  /* fire */
  fire: { cut: 'okafor', do: ({ a, T }) => { a.Okafor?.do({ at: 'hawk', nod: true, L: 'fist', frown: .5 }); a.Aln?.do({ R: 'flat', L: 'flat', at: 'hawk', frown: .5, lean: .10 }); T.all({ h: 'grab', breath: .3, at: 'hawk', also: null }, ['Okafor', 'Aln']); } },
  tenth: { cut: 'bay', do: ({ G, a }) => { G.bay?.('tenth'); a.Okafor?.do({ at: 'roof' }); } },
  dusted: { cut: 'bay2', do: ({ G }) => { G.bay?.('dusted'); } },
  hurt: { cut: 'aln', do: ({ a, T, N }) => { N.hurt(); a.Aln?.do({ at: 'hawk', L: 'rail', R: 'fist', lean: .05, frown: .2, brow: .3, smile: .1 }); T.all({ breath: .8 }); } },
  running: { do: ({ a }) => { a.Aln?.do({ R: 'point' }); a.Petrova?.do({ at: 'hawk', h: 'keys', busy: 1.5, lean: .12 }); a.Tanaka?.do({ at: 'hawk', h: 'keys', lean: .10, brow: .4 }); a.Okafor?.do({ at: 'hawk' }); } },
  /* chase */
  hold: { cut: 'tanaka2', do: ({ a, T }) => { a.Tanaka?.do({ swivel: -.6, turn: -.4, at: 'Okafor', also: null, h: 'keys', busy: .6, smile: .85, brow: .6 }); a.Tanaka?.later(1.5, { swivel: 0, turn: 0, at: 'hawk', busy: 1.6, smile: .7, lean: .14, brow: .3 }); a.Petrova?.do({ h: 'grab', at: 'Tanaka', brow: .6 }); a.Petrova?.later(1.6, { h: 'keys', at: 'hawk', busy: 1.4 }); a.Okafor?.do({ L: 'arm', at: 'Tanaka', smile: .2 }); T.all({ crouch: .8 }); } },
  after: { do: ({ a, T }) => { a.Okafor?.do({ L: 'arm', at: 'Tanaka', smile: .2, lean: .12 }); a.Tanaka?.do({ swivel: 0, turn: 0, at: 'hawk', also: null, h: 'keys', busy: 1.6, smile: .5, lean: .14 }); a.Petrova?.do({ busy: 1.4, h: 'keys', at: 'hawk' }); T.all({ crouch: .8 }); } },
  ring: { do: ({ a, N }) => { a.Petrova?.do({ R: 'point', at: 'hawk', brow: .7, lean: .08 }); a.Petrova?.later(2.6, { R: 'keys', busy: 1.5, at: 'work', also: 'hawk', frown: .4 }); a.Tanaka?.do({ at: 'hawk', also: 'work', brow: .6 }); a.Tanaka?.later(2.2, { at: 'Petrova', smile: .3 }); a.Tanaka?.later(3.1, { at: 'hawk', busy: 1.6 }); N.ring(); } },
  left: { do: ({ a, N, T }) => { a.Petrova?.do({ L: 'point', R: 'grab', at: 'port', brow: .8, lean: .10, sec: .28 }); a.Petrova?.later(1.5, { at: 'Tanaka' }); a.Petrova?.later(2.6, { L: 'keys', R: 'keys', busy: 1.3, at: 'hawk', smile: .3, sec: .5 }); a.Tanaka?.do({ at: 'Petrova', busy: 1.7, tip: -.16, brow: .7, open: .2 }); a.Tanaka?.later(1.5, { tip: .20, at: 'hawk', open: 0 }); a.Tanaka?.later(3.0, { tip: 0, smile: .6 }); N.left(); void T; } },
  corona: { cut: 'naka2', do: ({ a }) => { a.Nakamura?.do({ R: 'ear', L: 'flat', at: 'work', smile: .4, brow: .3, crouch: .7 }); a.Nakamura?.later(2.6, { at: 'roof', smile: .7 }); a.Nakamura?.later(4.4, { R: 'keys', L: 'keys', busy: 1.3, at: 'work' }); } },
  /* lost */
  skyon: { do: ({ a, T, N }) => { T.all({ busy: 0, h: 'hover', at: 'glass', also: null, brow: .5, breath: .4 }, ['Okafor', 'Aln', 'Silva']); a.Aln?.do({ h: 'rail', at: 'glass', brow: .1, breath: .2 }); a.Tanaka?.do({ at: 'far' }); N.nothing(); } },
  quiet: { do: ({ a, T, G }) => { a.Okafor?.do({ L: 'up', at: 'glass', breath: 0, frown: .2 }); a.Tanaka?.do({ h: 'hover', at: 'glass', lean: .04 }); T.all({ breath: 0, busy: 0, crouch: .15 }); a.Silva?.do({ R: 'ear', L: 'hover', at: 'low' }); a.Nakamura?.do({ h: 'rail', at: 'roof' }); a.Ruun?.do({ h: 'hover', at: 'glass' }); G.hush(1); } },
  wrong: { cut: 'aln3', do: ({ a }) => { a.Aln?.do({ at: 'glass', also: null, h: 'rail', brow: .0, lids: .02, breath: 0 }); } },
  blink: { do: ({ a, T, G }) => { G.hush(0); a.Aln?.do({ R: 'point', at: 'hawk', smile: .3, brow: .4 }); a.Aln?.later(2.2, { at: 'you', smile: .5 }); a.Aln?.later(3.8, { at: 'hawk', R: 'keys', L: 'keys', busy: 1.4 }); T.all({ at: 'hawk', breath: 1, busy: 1.2, h: 'keys', sec: .35 }, ['Okafor', 'Aln', 'Silva']); a.Okafor?.do({ L: 'hang', at: 'hawk' }); } },
  /* last */
  coming: { do: ({ a, N }) => { a.Petrova?.do({ h: 'grab', at: 'hawk', lean: -.10, brow: .9, open: .15 }); a.Petrova?.later(2.6, { L: 'point', lean: -.14 }); a.Tanaka?.do({ h: 'keys', busy: 1.6, at: 'hawk', lean: -.04, brow: .7 }); a.Tanaka?.later(2.4, { h: 'grab', lean: -.14 }); a.Okafor?.do({ at: 'hawk', frown: .4 }); N.coming(); } },
  notstop: { cut: 'ruun2', do: ({ a }) => { a.Ruun?.do({ h: 'hover', at: 'work', frown: .2, busy: 0 }); a.Ruun?.later(1.7, { h: 'rail', at: 'hawk', brow: .5, frown: .1 }); a.Ruun?.later(3.0, { shake: true }); } },
  oneleft: { cut: 'bay3', do: ({ G, N, a }) => { G.bay?.('left'); N.oneleft(); a.Okafor?.do({ at: 'roof' }); } },
  now: { do: ({ a, T }) => { a.Okafor?.do({ at: 'hawk', L: 'arm', frown: .6, nod: .7 }); a.Aln?.do({ h: 'flat', at: 'hawk', lean: .12 }); T.all({ h: 'grab', at: 'hawk', breath: 0, brow: .5 }, ['Okafor', 'Aln']); } },
  /* gone, after */
  stopped: { cut: 'silva', do: ({ a }) => { a.Silva?.do({ R: 'ear', at: 'low', frown: 0, brow: .3, lids: .15, L: 'hover' }); a.Silva?.later(1.2, { R: 'chest', sec: 1.6 }); a.Silva?.later(2.6, { at: 'glass', brow: .45 }); } },
  stand: { do: ({ a, T, G }) => { a.Okafor?.do({ at: 'glass', L: 'hang', breath: 1.2 }); a.Okafor?.later(2.4, { at: 'you', smile: .4 }); a.Okafor?.later(4.4, { at: 'glass' }); T.all({ breath: 1.4 }); G.calm(); } },
  stars: { do: ({ a, T, N }) => { T.all({ at: 'camp', smile: .45, brow: .4 }, ['Okafor', 'Silva']); a.Silva?.do({ at: 'camp', smile: .6 }); a.Okafor?.do({ at: 'camp', smile: .35 }); N.stars(); } },
  manner: { do: ({ a }) => { a.Okafor?.do({ at: 'roof', R: 'cup', smile: .5 }); a.Okafor?.later(1.8, { at: 'cup' }); a.Okafor?.later(3.0, { at: 'camp' }); } },
  stay: { do: ({ a }) => { for (const [n, s] of [['Okafor', .8], ['Petrova', 1.6], ['Tanaka', 2.2]]) a[n]?.later(s, { at: 'you', smile: .65, ...(n === 'Petrova' ? { swivel: .7, turn: .4, h: 'lap' } : n === 'Tanaka' ? { swivel: -.7, turn: -.4, h: 'lap' } : {}) }); a.Aln?.later(1.4, { at: 'you', smile: .4 }); a.Silva?.later(1.9, { at: 'you', smile: .6 }); } },
};

/* somebody is waited for: everybody looks round, and nobody says anything */
export const ASK = ({ a, T }, label) => { for (const [n, s, o] of [['Okafor', .25, {}], ['Tanaka', .5, { swivel: -.85, turn: -.62 }], ['Petrova', .75, { swivel: .85, turn: .62 }], ['Aln', .4, {}], ['Silva', .9, {}], ['Nakamura', .8, {}], ['Ruun', 1.1, {}]]) if (label !== 'There') a[n]?.later(s, { at: 'you', also: n === 'Aln' ? null : 'hawk', brow: .5, frown: .1, smile: .02, breath: .3, busy: 0, h: n === 'Okafor' ? undefined : seated.includes(n) ? (n === 'Tanaka' ? 'keys' : 'hover') : 'rail', ...o }); void T; };
export const TOLD = ({ a, T }, by, label) => { T.all({ swivel: 0, turn: 0, tip: 0, sec: .4 }); if (label !== 'There') { a.Tanaka?.do({ at: 'hawk', h: 'keys', busy: 1.3 }); a.Petrova?.do({ at: 'hawk', h: 'keys', busy: 1.3 }); if (by) a.Okafor?.do({ smile: .3, nod: true }); } };
/* all that time in which nothing happens. One after the other they find it, and look; whoever watches them instead of the ice is told as well */
export const HUSH = [[2.5, ({ a }) => a.Tanaka?.do({ at: 'glass' })], [3.4, ({ a }) => a.Petrova?.do({ at: 'far' })], [5, ({ a }) => a.Okafor?.do({ at: 'Aln' })], [6.2, ({ a }) => a.Aln?.do({ at: 'hawk' })], [7.4, ({ a }) => a.Okafor?.do({ at: 'hawk' })], [8.6, ({ a }) => a.Petrova?.do({ at: 'Aln' })], [9.8, ({ a }) => a.Petrova?.do({ at: 'hawk', brow: .7 })], [11, ({ a }) => a.Tanaka?.do({ at: 'hawk', brow: .7 })], [12.2, ({ a }) => a.Petrova?.do({ R: 'half' })]];

/* what happens outside throws its light in at the glass, and goes through everybody */
export const ON = {
  bolt: ({ T, G }, F) => { if (F.id === 'strike') { T.flinch(.10); G.wash([.62, .40, 1], 2.2, .35); } else G.wash([.62, .40, 1], 3.4, .30); },
  eye: ({ T, G }) => { T.flinch(.18); G.wash([.62, .36, 1], 3.0, 1.6); },
  shields: ({ T, G }) => { T.flinch(.15); G.wash([1, .72, .42], 4, 1.3); },
  beam: ({ T, G }) => { T.flinch(.25); G.wash([1, .80, .55], 5, 1.1); G.dip(.75); },
  torpedo: ({ G }) => G.wash([1, .62, .30], 2.6, .5),
  boom: ({ a, G }, F) => { G.wash([1, .66, .40], 4.2, .8); if (F.id === 'ring' || F.id === 'chase') a.Tanaka?.do({ smile: .5 }); },
  end: ({ T, G }) => { T.flinch(1); G.wash([1, .90, .76], 16, 3.6); },
};
