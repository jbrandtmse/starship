// The parts of the freighter's day (ev.js), in the order in which they are offered. Each is one file and exports this:
//   id, rooms          which rooms it goes on in: it begins as soon as when() is true and the visitor is in one of them (null: wherever they are)
//   goal: [what, where]    how it is put to somebody who has not begun it yet; listed: three or four words for the list of what there is to do
//   when(E)            whether it can be begun by now
//   *run(X, E)         all of it, as a script (work-script.js). X.goal and X.list are this part's own, X.st its own small record between visits to the page. If it ends with 'left' it was not finished and can begin again; else it is done
//   now(E)             (optional) everything to how it is after it, at once
//   says(q, E)         (optional) what somebody says when spoken to, while it is on and after it: a line, true if that has been seen to, or null
//   install(W, E)      (optional) once, while the ship loads.   stop(E)  (optional) everything back at once
// and may export FINDS (found-list.js).
import tea, { FINDS as F1 } from './ev-home.js';
import chair, { FINDS as F2 } from './ev-hold.js';
import engine, { FINDS as F3 } from './ev-engine.js';
import core, { FINDS as F4 } from './ev-core.js';
import supper, { FINDS as F5 } from './ev-supper.js';
import lamp, { FINDS as F6 } from './ev-lamp.js';
import { FINDS as F7 } from './ev-folk.js';
import foot from './gang-first.js';
import patch from './gang-mend.js';
import { FINDS as F8 } from './gang-words.js';
export const PARTS = [foot /* only for whoever comes on foot, and only once */, tea, chair, engine, core, supper, lamp, patch];
export const FINDS = [...F1, ...F2, ...F3, ...F4, ...F5, ...F6, ...F7, ...F8];
