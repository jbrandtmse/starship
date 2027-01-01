// Every compartment aboard. Each module: { id, name, sub, deck, slot, build(k), live?(W, R) }.
import bridge from './bridge.js';
import study from './study.js';
import observation from './observation.js';
import captain from './captain.js';
import cabin from './cabin.js';
import bunks from './bunks.js';
import own from './own.js';
import gym from './gym.js';
import lab from './lab.js';
import sickbay from './sickbay.js';
import conservatory from './conservatory.js';
import chart from './chart.js';
import transporter from './transporter.js';
import lounge from './lounge.js';
import galley from './galley.js';
import holodeck from './holodeck.js';
import torpedo from './torpedo.js';
import core from './core.js';
import brig from './brig.js';
import crawlway from './crawlway.js';
import airlock from './airlock.js';
import cargo from './cargo.js';
import engineering from './engineering.js';
import shuttlebay from './shuttlebay.js';
import planet from './planet.js';
import ways from './ways.js';
import holo1 from './holo1.js';
import holo2 from './holo2.js';
import holo3 from './holo3.js';
import holo4 from './holo4.js';
import holo5 from './holo5.js';
import holo6 from './holo6.js';
import evhome from './evhome.js';
import evhold from './evhold.js';
import evengine from './evengine.js';
import evgang from './evgang.js';
import side from './side.js';
import low from './low.js';
import lowhall from './lowhall.js';
import shaft from './shaft.js';
import { FLAPS, GRILLES, openings } from '../flap-at.js';
import { buildCorridor, buildLift, slotFrame, DECKH, corridorCrew } from '../deck.js';
export const LIST = [bridge, study, observation, side, captain, cabin, bunks, own, gym, lab, sickbay, conservatory, chart, transporter, lounge, galley, holodeck, torpedo, core, brig, crawlway, airlock, cargo, engineering, shuttlebay, ways, planet, holo1, holo2, holo3, holo4, holo5, holo6, evhome, evhold, evengine, evgang, low, lowhall, shaft];
for (const r of LIST) if (FLAPS[r.id] || GRILLES[r.id]) { const b = r.build; r.build = k => { b.call(r, k); openings(k, r.id); }; } // the cat flaps, and what one can look out of from behind (flap-at.js)
export const deckY = d => (1 - d) * DECKH;
const NAMES = {}; for (const r of LIST) if (r.slot) (NAMES[r.deck] ??= {})[r.slot] = [r.name, r.sub];
for (let d = 1; d <= 6; d++) { const who = { ...(NAMES[d] || {}), lift: ['Lift', 'All decks'] }; LIST.push({ id: 'cor' + d, name: 'Deck ' + d, corridor: 1, deck: d, dens: 13, vol: [-29, .1, -2.2, 29, 2.55, 9.4, .8], probe: [0, 1.4, 0], foot: 'soft', expo: 1.16, crew: () => corridorCrew(d), build: k => buildCorridor(k, d, who) }); }
LIST.push({ id: 'lift', name: 'Lift', lift: 1, deck: 1, slot: 'lift', dens: 18, vol: [-1.3, .1, -2.7, 1.3, 2.4, .1, .4], probe: [0, 1.3, -1.42], build: buildLift });
export const BYID = Object.fromEntries(LIST.map(r => [r.id, r]));
export const frameOf = r => r.place ? { ...r.place } /* somewhere that is on no deck (ways.js) */ : r.corridor ? { x: 0, y: deckY(r.deck), z: 0, ry: 0 } : r.world ? r.world : { ...slotFrame(r.slot), y: deckY(r.deck) };
// a room that is made in steps (worlds.js) is made in one go by everybody who does not care
for (const r of LIST) if (r.build.constructor.name === 'GeneratorFunction') { r.steps = r.build; r.build = k => { const it = r.steps(k); while (!it.next().done); }; }
