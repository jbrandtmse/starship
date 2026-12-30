// A page with nothing in it but the crew's band and the sound desk, for test/band.js: no ship, no pictures, ready at once.
import { Sound } from '../src/audio.js';
import { crewBand, solo, CAST, PROGRAMME } from '../src/crew-play.js';
import { CrewBand } from '../src/crew-band.js';
import { PIECES, PLAYERS, RANGE, score } from '../src/crew-score.js';
import { weight } from '../src/theatre-band.js';
const W = window.__sc = { Sound, crewBand, solo, CAST, PROGRAMME, CrewBand, PIECES, PLAYERS, RANGE, score, weight }; W.ready = true;
