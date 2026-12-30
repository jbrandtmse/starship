// The top window of the Eventually, after dark. He says little, and what comes by lamp is in capitals, as it always was (nightwatch-words.js, LAMP). Nobody says what any of it means.
export const LAMP = {
  goal: { up: ['Go up to the top window', 'He is awake now'], sit: ['Sit down', 'In the other chair'], here: ['Sit for a while', 'The top window'], key: ['Work the lamp', 'Press for short, hold for long'], look: ['Look through the telescope', 'At the end of the window'], stay: ['Stay for as long as you like', 'And then home. There is no hurry'] },
  tube: ['There is a second chair up here.', 'It is not a summons. It is only a chair.', 'Another night, then. ... Good watch.'],
  up: ['You found the third step.', 'I heard you on the third step. Everybody comes down on it. Hardly anybody goes up.'],
  chair: ['There is a second chair. It has always been there. I put my hat on it, some nights, so that it should have something to do.'], kept: ['That is the one we kept. Facing the window. ... I said that we would.'], sit: 'It does not bite. It is only that nobody has ever sat on it.',
  her: ['That is yours.', 'I have only ever seen her going by. One does not stop. One blinks.', 'I count the windows. I have never once got to the end.'],
  which: { q: 'Which one is yours?', a: ['Somewhere in the third row.', 'One of the dark ones.', 'I cannot tell from here.'], then: ['It would be dark. ... You are here.'] },
  /* he takes his hand away from the key */
  offer: ['Would you like to?', 'Short is a tap. Long is for as long as you like. One cannot get it wrong.'], idle: ['No hurry. It has been dark for a good while. It will go on.', 'I shall do one. Then it is not so quiet out there.'],
  label: 'Press for short, hold for long', keyed: 'Short and long',
  /* he knows a hand when he sees one */
  known: ['... Wait.', 'Do that again.'], it: 'It is you.', how: { last: 'You lean on the last one. You leaned on it that night as well.', gaps: 'You leave gaps. One could put down a cup in them. I did.', quick: 'You begin before you have decided what to say. I liked that.', plain: 'It is how you wait, in between. Nobody else waits like that.' }, wrote: ['I wrote it down. The time, and that somebody was up.', 'I did not write that I was glad. There is no column for it.'],
  crew: ['Four of you answered, that night. And a cat.', 'They said that the fifth was on their rounds.', '... I did wonder about the fifth.'], none: ['Somebody over there was up, once. Twenty past three.', 'I blinked. Nobody saw it. Quite right.', 'It was only that there was a window.'],
  /* and then */
  wont: 'They will all be asleep. One does not expect ...', oh: '... Oh.', back: ['They have said it back.', 'And one for themselves. ... I do that.'], spelling: 'That is spelling. ... Hold on. It is a different hand from the one I know.',
  talk: [
    { ask: ['THAT IS NOT HIS HAND.', 'WHO IS IT?'], q: 'They are asking who it is.', a: [['It is me.', 'ME.', ['THOUGHT SO.', 'HOW IS THE TEA?']], ['Guess.', 'GUESS.', ['SOMEBODY WITH NO SHOES ON.', 'BRAM TOLD US.']], ['The night watch.', 'THE NIGHT WATCH.', ['SO ARE WE.', 'THERE ARE A LOT OF US TONIGHT.']]] },
    { ask: ['WHAT DO WE LOOK LIKE?'], say: 'They have never seen it. ... One does not, from inside.', q: 'What do they look like, from here?', a: [['Warm.', 'WARM.', ['...', 'HAVE TOLD THE CAPTAIN.', 'SHE IS PRETENDING TO READ.']], ['As if somebody lived there.', 'LIVED IN.', ['FOUR HUNDRED AND THIRTY.', '...', 'LESS ONE.']], ['Large.', 'LARGE.', ['RUDE.', '...', 'THANK YOU.']]] },
    { ask: ['WHICH ONE IS YOURS?'], q: 'Now they want to know as well.', a: [['It is dark. I am over here.', 'DARK. I AM HERE.', ['OH.', 'WAIT.']], ['I cannot find it.', 'CANNOT FIND IT.', ['WAIT.']], ['The one that looks back.', 'THE ONE THAT LOOKS BACK.', ['KNOW IT.', 'WAIT.']]] } ],
  wait: ['What are we waiting for?', 'I do not mind. I am good at it.'], there: '... There.', on: ['THERE.', 'SHALL LEAVE IT ON.'], shall: 'Then I know which one to look for.',
  look: ['LOOK.', 'IN FRONT.'], glass: 'There is a glass, at the end there. ... You look.', wave: '... They have put up a hand.', waved: '... Somebody is waving. At us.', watch: 'GOOD WATCH.', says: 'It is what one says.', back2: 'You can say it back. It is allowed.',
  carve: 'He has had something in his pocket the whole time. He stands it on the sill, and turns it a very little, until it faces the window.', carveSay: ['That is tonight.'],
  end: ['Stay. I shall not say anything.', 'You can. Or you can go home. It is just over there.'], more: ['... ', 'It is still on.', 'I had a cat, once. She used to sit there.', 'One hears them breathing, down there. It is the best part of it.', 'Mm.', 'You could come by again. We shall not be fast.'],
  /* somebody else has had the answer, because nobody came */ alone: 'He was up there all evening. Somebody over there blinked first. I have never seen him use both hands.' };
export const SPELL = 'He reads it out as it comes.';
export const FINDS = [
  { id: 'ev-window', room: 'evhome', name: 'Which one is yours', text: 'It had been dark, because you were not in it. Somebody went down two decks in their socks and put a lamp on, so that you could see it from over there.', hint: 'From the top window of the slow freighter one can see all the windows of this ship but one.' },
  { id: 'ev-hand', room: 'evhome', name: 'There is no column for it', text: 'He knew you by how long you wait in between. He had written down the time.', hint: 'Somebody a long way off has only ever seen your handwriting. It was in the dark, and there were no letters in it.', ask: 'Answer the light on a night watch. Then, when they come by, go up to the top window after supper.', know: W => !!W.nightwatch?.kept?.beat } ];
