// A page with nothing in it but the orchestra of the red alert, its sounds and its paper, for test/red-sound.js (window.ONLYT = 'tones', 'paper'): no ship, no pictures, ready at once.
import { Sound } from '../src/audio.js';
import { RedBand, KIND, WHO, HITS, tone } from '../src/red-sound-band.js';
import { Kit, SOUNDS } from '../src/red-sound-make.js';
import { score, SCENES } from '../src/red-score.js';
import { tone as theatre } from '../src/theatre-band.js';
const W = window.__sc = { theatre, Sound, RedBand, KIND, WHO, HITS, tone, Kit, SOUNDS, score, SCENES, rig: 1 }; W.ready = true;
