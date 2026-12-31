// The parts of the way to Low Harbour, in order. What a part is and what it gets is in the head of ev-parts.js; the day alongside has its own list there. ev.js runs whichever of the two it is (E.away).
import sail, { FINDS as F1 } from './lo-sail.js';
import post, { FINDS as F2 } from './lo-post.js';
import wheel, { FINDS as F3 } from './lo-wheel.js';
import land, { FINDS as F4 } from './lo-land.js';
import chain, { FINDS as F5 } from './lo-chain.js';
import hall, { FINDS as F6 } from './lo-hall.js';
import night, { FINDS as F7 } from './lo-night.js';
import { FINDS as F8 } from './lo-folk.js';
import late, { FINDS as F9 } from './lo-late.js';
export const TRIP = [sail, post, wheel, land, chain, hall, night, late];
/* the whole of it: noted by ev.js, at home */ const ALL = [{ id: 'lowharbour', room: 'transporter', name: 'The long way round', text: 'Nine minutes, if one is in a hurry. It took you three days, and nobody has asked you what you did with them. They can see it.', hint: 'There is a bunk free on the Eventually. It is the eighth.', ask: 'When the lamp has been lit, stay aboard for the night. Come home when the whole town has sat down.', know: W => !!W.ev?.did?.('lamp') || (W.ev?.kept?.low || 0) > 0 }];
export const LOFINDS = [...F1, ...F2, ...F3, ...F4, ...F5, ...F6, ...F7, ...F8, ...ALL, ...F9];
