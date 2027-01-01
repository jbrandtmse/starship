// What is said about the slow freighter by whoever has no part of their own: the hail, the way across, the good-bye (ev.js).
export const HAIL = {
  seen: ['Captain. There is a light to starboard. It is not on any list. It is ... blinking. Politely.'],
  first: 'There is a small ship on her way over to us. She says that she has a delivery. She also says that there is no hurry, and I believe her: I have been watching her for ten minutes, and she has not got any larger. You might like to find a window.',
  known: 'There is a small ship on her way over to us, with one lamp in her top window. I am told that you have met. She says that she has a delivery, and that there is no hurry. You might like to find a window.',
  again: 'You will never guess who is to starboard. Take your time. They are.',
  dot: ['Hello, large ship. This is the Eventually. We have something of yours. We have had it for eleven years, and we are a little embarrassed about it.', 'Would somebody come over and help us to find it? It is one of nine thousand and one. There is tea.'],
  dot2: ['Hello, large ship. It is only us. We were passing. ... We were not passing. There is tea.'],
  gang: ['We have put the gangway out. It is cloth. ... It is quite safe. It is only that there has never been anybody at the other end of it.'], gang2: ['The gangway is out. Same cloth. We have washed it.'],
  go: ['Somebody ought to go across. I cannot. I have a ship to mind, and I am told that one has to take one’s shoes off. Chief Bram knows where she is, more or less.'] };
export const GOAL = { look: ['Watch her come', 'The Observation Room, deck 1, or right at the glass on the bridge'], out: ['Watch them put the gangway out', 'The Observation Room, deck 1, or right at the glass on the bridge'], watch: 'Watch her come', see: 'Look at her', over: ['Go across to the Eventually', 'Transporter Room, deck 4. There is tea'], foot: 'On foot, by the Side Door on deck 1, or from the Transporter Room. There is tea', backfoot: 'The Side Door, deck 1, or the Transporter Room, whenever you like', back: ['The Eventually is alongside', 'Transporter Room, deck 4, whenever you like'], wave: ['Wave them off', 'The Observation Room, deck 1, or right at the glass on the bridge'] };
export const HOME = { label: 'Beam home (or press B anywhere)' };
/* Chief Bram, on putting somebody down in a kitchen */
export const BEAM = { first: 'She does not keep still, that one. No part of her is in the same place twice. I shall put you on the kitchen floor. It is the only part of her that I trust.', again: ['Kitchen floor. They have put a mat down. I am touched.', 'Across the way again. Bring me a biscuit.', 'Hold still. One of us ought to.'],
  apart: ['She is not within reach. She is on her way. She says that there is no hurry.'], soon: ['She is not close enough yet. I could put you in the general area of her. I would rather not.'],
  menu: ['The Eventually, alongside', 'Her kitchen floor. It is the only part of her that he trusts'], up: 'Up on the dais, then. Slightly left. And take your boots off when you get there. I have been told twice.', dais: 'Beam across to the Eventually' };
/* when our own ship is moved, and she is not */
export const FOLD = { warn: { t: 'There is somebody alongside', s: 'We can fold. They cannot. They would have to come after us, and you have seen how they come after things.', yes: 'Fold all the same', ys: 'They say that they do not mind', no: 'Stay where we are', na: 'Good. I should have had to explain it to them. Slowly.' },
  left: ['Eventually here. You have gone. ... No, no. We can see where. We shall be along.'], moved: ['You moved.'] };
export const BYE = { dot: ['That is us, then. We are off. You will not notice it for a while.', 'Thank you for having us. Thank you for sitting down.'], never: ['That is us, then. We left it with your transporter man. It says no hurry, so we did not like to press.'], watch: ['Good watch.', 'Good watch. ... It is what one says.'] };
export const NOTES = { grav: 'Not while there is somebody alongside, please. They have seven cups on one table, and it is not a steady table.' };
export const ASKED = { t: 'Ask whether anybody is about', s: 'There was a light, a long way off', yes: 'Lamps, please. ... Two short, and one long. And now we wait. I think that we shall have to wait for some time.' };
export const MAP = { row: 'Alongside', evhome: 'The Eventually', evhold: 'Her hold', evengine: 'Her engine', first: 'The Eventually (by transporter)', foot: 'The Eventually (on foot)' };
