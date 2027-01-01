# Ideas for later

Things suggested and not built yet, roughly in the order they were thought of. Sizes are guesses.

| Idea | What it would be | Size |
|---|---|---|
| More places to travel | An ice moon, or a drifting old ship to board; the shuttle could fly there | Large, for each place |
| Letters home | The mail goes once a ship's week. People ask for help with a sentence, read a line aloud from what they got, and one day there is one for the visitor | Medium |
| Game controller | Walk, look, fly and float with a pad | Small |
| More programmes in Elsewhere | Three were added in December 2026 (a train, a garden, a theatre); there is room for more, and they cost the first visit nothing now | Medium, for each world |
| Tables | A slip arrives from Low Harbour: nine thousand people have found out what a lap is, and would now like something in front of it. Nobody has ever made nine thousand tables. The ship's workshop has a lathe, a good many opinions, and you: draw one, saw it, plane it, sit at it, send it. The best one becomes the pattern, and is in the Hall when you next go there | Medium |
| More jobs on the board | A morning with the plants, a watch at the core, a day in the shuttle bay. The board, the tag, the card and everything a shift needs are there (`src/work.js`), so a new one is one file | Medium, for each job |
| The black box | A piece of the Qwen drifts past, months later, and it is still counting. Somebody has to go out and fetch it, Silva has to teach it a second word, and then there is the question of what one says to a machine that has only ever been given one order | Medium |
| The first day | There is so much aboard by now that a newcomer can walk about for ten minutes and miss most of it. Somebody meets them, shows them two or three things worth seeing, and gives them a map drawn by hand that fills in as they go | Medium |
| VR headset | Walk the ship in VR. Nobody here has a headset to test it with | Large |

Large new places should load only when somebody travels to them (`src/worlds.js` does that for the programmes of Elsewhere; an ice moon could use it too): the page is already 27 MB, and phones are short of memory.

Built so far from this list and the ones before it: the slow freighter, the journey to Low Harbour with her, the gangway across to her, the red alert (a film with the visitor in it), the story, night at the camp, flying the shuttle, the spacewalk, gravity off, the dive under the lake, the visitor's own cabin, the ship's cat, the crew's daily lives, the ship's emergencies, seeing through the cat, three more programmes in Elsewhere, a birthday aboard, the crew's own concert, a night watch on the bridge, a day's work (galley, engine round, sickbay, transporter desk), photo mode, and discoveries.
