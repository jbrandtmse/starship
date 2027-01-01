// Everything that is said on the gangway, and at both ends of it. In a pair [name, text] the name is a last name; null is nobody in particular.
/* the first time that anybody walks: gang-first.js */
export const FIRST = {
  hello: 'Hello? ... Is that somebody?', mind: 'Mind the middle. There is nothing in it.',
  stuck: ['I only came to see where it started. Then I let go. ... I have been here since ten.', 'It is very nice. It is only that one cannot get to anything.'],
  goal: ['Give Minnow a push', 'Towards her own side'], push: 'Give her a push', pushed: 'Oh! ... Oh, that is GOOD.', alone: 'May I hold on to you? ... Thank you. It turns out that one only needs somebody to come past.',
  feet: 'Feet. I had forgotten about those.', run: ['You WALKED. Nobody has ever walked!', 'I have to tell them. Do not just go in. You have to KNOCK.'],
  knock: ['Knock', 'Her side door, at the top of the gangway'], door: 'Knock at the door', post: 'Put something through the letter-box', posted: 'You had a slip of paper in your pocket. You have written “Hello” on it. It seemed the thing to do.',
  behind: [['Theo Blount', 'There is somebody at the door.'], ['Dot Amankwah', 'There cannot be. It is a door.'], ['Minnow Quade', 'I TOLD you.']],
  behindPost: [['Theo Blount', 'Something has come through the door.'], ['Halldora Stein', 'It is a letter.'], ['Dot Amankwah', '... There is POST.']], who: 'Behind the door',
  slow: [['Minnow Quade', 'They ARE there. They are only being polite.']] /* whoever does not knock at all */,
  slipped: [['Blount', 'Somebody has come in. ... By the door.'], ['Amankwah', 'Then put the kettle on, Theo.']],
  open: [['Blount', 'Good morning. ... I am sorry. I do not know what one says.'], ['Amankwah', 'One says “come in”, Theo.'], ['Blount', 'Come in.']],
  mat: [['Amankwah', 'Stop.'], ['Amankwah', 'You are standing on the mat.'], ['Blount', 'Nobody has ever stood on it.'], ['Amankwah', 'I have beaten that mat every Sunday for eleven years.'], ['Roux', 'It was very clean.'], ['Amankwah', '... Well. Go on. Wipe your feet. It is what it is for.']],
  wipe: 'Wipe your feet', wiped: [[null, 'You wipe your feet. Everybody watches. It takes longer than it needed to.'], ['Amankwah', 'There.']] };
/* the bell pull beside the door is painted on the canvas */
export const BELL = { label: 'Ring the bell', say: ['It is painted on.', 'It is still painted on.', 'You have rung it. It is the thought that counts.'], ding: ['Ding.', 'Ding. ... Dong.', 'Ding!'], who: 'Minnow Quade', job: 'Behind the door', behind: [['Minnow Quade', 'DING.'], ['Dot Amankwah', 'What is it?'], ['Minnow Quade', 'It is the bell. I am being the bell.'], ['Theo Blount', 'There is somebody at the door.']] };
/* somebody goes home by the door for the first time */
export const LEAVING = [['Blount', 'Going ... by the door?'], ['Amankwah', 'People do, Theo. That is what it is for.']];
/* whom one meets in it, and what they say when they are spoken to. by night: night: 1. fixed: once the engine goes in three */
export const MEET = {
  Stein: { prop: 'chair', lines: ['Mind. Chair.', 'I carry it over, and then I carry it back. It likes an outing.'] },
  Blount: { lines: ['Seventy-one. ... Seventy-two. It was seventy-one this morning.', 'It is either the cloth, or my legs. I have written down that it is the cloth.'] },
  Quade: { lines: ['I go as far as the middle and back. It counts as exercise. It does not feel like it.', 'If one lets go of something in there, it stays. I have got a biscuit in there from this morning.'] },
  Roux: { lines: ['My bit is the bit with the draught. You will have noticed. Everybody says so, very kindly.', 'That is not a hole. That is a window that nobody asked for.'] },
  Amankwah: { lines: ['I have never been so far from my own stove. ... I can still smell it. That is all right, then.', 'We sewed it for a place with a quay. Then there was no quay. One does not throw away cloth.'] },
  Moreau: { lines: ['One can feel her in the hoops. Put your hand there. ... Two. And a bit.'], fixed: ['One can feel her in the hoops. Put your hand there. ... Three. And three. I come out here only for that.'] },
  Penhallow: { night: 1, lines: ['I came to see what the night was like at your end. ... It is the same one.', 'You have left a lamp on. Fourth window from the front. ... No, leave it. I was glad of it.'] } };
/* the patch: gang-mend.js */
export const MEND = {
  call: 'You. Come here. Hold this.', goal: ['Hold the cloth', 'Madame Roux, where it is torn'], hold: 'Hold the cloth', other: '... No. The other end.',
  torn: ['It has gone. It is eighty years old. It is allowed to.', 'I have got everything in my bag but the right thing. It is nearly all us, by now. It wants something of yours.'],
  sub: 'You go through your pockets. There is always something.', ask: 'What do you give her?',
  what: [['A corner of your blanket', 'Blue-green. You had not known that it was coming with you', 'Warm. Somebody has slept well under this.'], ['A piece of your sleeve', 'It was coming loose in any case', 'Mm. ... You will be cold on one side. That is how one remembers.'], ['The tea towel from the galley', 'Nils will look for it', 'It has had soup on it. Good. So has everything.'], ['A bit of the corridor carpet', 'There is a loose end of it behind a plant', 'People have walked on this. It will not mind a little wind.']],
  sew: ['Now hold still. ... Not you. The cloth.', 'You may breathe.'], done: ['There. Now some of it is you.', 'When the sun gets round, look at it from the other side.'], self: 'I shall find something. ... There is a bit of blanket here. It must be yours. It is none of ours.',
  busy: 'I have got a needle in my mouth.', later: ['Your bit has held. I should not say so, but it is better than mine.', 'I had a look at your bit. It has got used to us.'], look: 'Look at your patch', see: ['It has gone a little paler than it was, like everything round it. The stitches are very large, and there is not one of them that matches another.', 'The light comes through it in a colour that there is nowhere else in here.'] };
/* by radio, when it goes out, and when it comes in again */
export const OUT = { caught: 'There. It has got hold of something. ... I hope that that was yours.', lamps: 'We have put the lamps on in it. One does, for company.', in: 'Mind your fingers. We are taking in the gangway.' };
/* what our own people say about it: once each, when they are asked what is new (life-memory.js) */
export const OURS = { hail: 'Somebody is at the round door.' };
export const FINDS = [
  { id: 'ev-mat', room: 'evhome', name: 'The mat', text: 'Beaten every Sunday for eleven years, and never stood on. You wiped your feet. Somebody said “there”, and had to go and see to the stove.', hint: 'There is a mat outside the side door of the slow freighter. Nobody has ever been known to come that way.' },
  { id: 'ev-nobody', room: 'evgang', name: 'Nobody’s', text: 'There are three metres between the two ships that belong to neither. You stayed there for a while, and did nothing. Nobody came to ask.', hint: 'In the middle of the gangway there is a place where nothing holds one down. One need not go straight across it.' },
  { id: 'ev-post', room: 'evgang', name: 'Post', text: 'It had been polished every Sunday, and nothing had ever come through it. “Hello”, it said. They have hung it up beside the clock.', hint: 'The side door of the slow freighter has a letter-box. One could knock. Or one could do it properly.' },
  { id: 'ev-patch', room: 'evgang', name: 'Some of it is you', text: 'Two tents, a circus, somebody’s curtains, eleven years of tablecloths, and a small crooked square that came out of your pocket.', hint: 'The gangway is mended wherever it has gone. She has everything in her bag but the right thing.' } ];
