// What everybody aboard says, apart from the lines in their own rooms. One file for each deck, and one for those who are not aboard. How to read them is at the head of life-memory.js.
//
// Things that are so, for whoever writes more:
//   friends: Sund and Moe, Fenn and the fish, Belova and Vestergaard, Danladi and his probes, Danilova and her suits, Teixeira and Merrow (stones, at four), Kuroda and the ship (a chapter each night)
//   Dufour and Nakamura argue about B flat, Haddad and Strand about pull-ups, Malik and Verhoeven about a grey patch, Tolliver and Falana about a knee
//   there are two Geralds: the crane in the Torpedo Bay, and Lono's jar of yeast. Doris is Dr. Lind's sourdough. Philippa is a probe, Pip is the rover, Barrow is the cargo robot, Clive is a ribbon in the lake
//   nobody guesses who the visitor is, what they are called, or whether they are a he or a she. The same goes for Ashdown, Achterberg, Aln, Calloway, Hara, Vane, Tolliver, Vash and Sorrel
import none from './life-words-0.js';
import one from './life-words-1.js';
import two from './life-words-2.js';
import three from './life-words-3.js';
import four from './life-words-4.js';
import five from './life-words-5.js';
import six from './life-words-6.js';
import { WORK_CREW } from './work-words.js';
import { CREW as EV_CREW } from './ev-folk-words.js';
import { CREW as LOW_CREW } from './lo-folk-home.js';
import { CREW as RED_CREW } from './red-folk.js';
export const PEOPLE = [none, one, two, three, four, five, six, WORK_CREW, EV_CREW, LOW_CREW, RED_CREW].join('');
