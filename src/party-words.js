// What everybody else says about a birthday. {F} is whose it is, {N} their whole name, {they} and {them} as in party-who.js; {n} is how many are there, {half} what hangs of the banner.
/* the day itself: nobody says a word about it, and everything is slightly odd. Said in passing by whoever is near, one of these at a time */
export const HINTS = {
  /* two people stop talking when one comes in: what the first was saying, and what the second says out loud */
  hush: [['... and what if it does not go through the door?', 'Good DAY to you.'], ['... no, not twelve. Nobody knows how many. Twelve is always right.', 'Lovely weather. ... Outside. Probably.'], ['... then who has got the big knife?', 'And that is why I never eat soup.']],
  /* to each other, for anybody to hear */
  pair: [['Are there eggs?', 'There are no eggs.', 'There were forty yesterday.', 'I know nothing about any eggs.'], ['Have you signed it?', 'Signed what?', '... Quite right.'], ['Is it today?', 'Is what today?', 'Exactly.']],
  /* to the visitor, when they are spoken to anyway */
  you: ['Can you keep a secret? ... The coffee on deck two is better than the coffee on deck four. ... That was not the one that I was going to tell you.', 'You have not seen a ladder about? No reason. I am only fond of ladders.', 'If somebody should ask you whether you have seen me with a piece of string: no.', 'Do you know how one spells “returns”? ... No, I know. I only wanted to hear somebody else do it.', 'I am not allowed to talk to you about it. ... About nothing. I am not allowed to talk to you about nothing.'],
  list: ['Would you put a tick by somebody? Anybody. It is only a list. Give it back to me straight away, please, and do not read it.', 'Thank you. You did not notice anything about it. ... Good.'] };

/* asked by whoever is nearest, or by Juno */
export const ASK = { hail: ['A word? ... Not here. ... Well. Here.', 'Have you got a minute? Look as if you had not.', 'There you are. Do not turn round. ... You may turn round.'], far: 'When you have a moment, would you come to the Long View? Do not run. Do not look as if you were not running.', yes: 'Leave it to me.', how: 'How does one do that?', no: 'I am no good at lying.', declined: 'Quite right. Nobody ought to be. We shall manage somehow, we always do. Come at about {at}, and look surprised.', lapsed: 'Never mind. It was only that you have a kind face. We shall manage. Come at about {at}.', thanks: 'Good. You will find {them} {where}. ... And if it goes wrong, it goes wrong with cake.', off: 'Somebody has sent me off early. Nobody has ever sent me off early. They said, go and be somewhere else for a bit.' };

/* the word that comes from the lounge now and then: [how far they are, 0 to 1, what is said]. Whispered */
export const WORD = [[.15, 'Nobody can find THE ladder. Somebody has found A ladder. It is being discussed.'], [.40, 'About four more minutes. The banner has a spelling.'], [.62, 'The cake is here. It is all in one piece. So are we. Keep going.'], [.83, 'One more minute. We have counted the candles, and now we are counting them again.']], NOW = ['Now. ... Slowly. ... Not so slowly that {they} wonders.', 'Now, please. We are all being very quiet. It cannot last.'], WAITING = 'We are still here. We are still being quiet. Somebody has the hiccups.', NOWALONE = 'We are ready, and {they} is coming alone. If you want to see it, now would be a good time.', NEAR = ['{F} is by the lift. We have sent somebody to be in the way.', '{F} is nearly at the door. Nobody in here can lie. We have tried all of them.'], WHISPER = 'The Long View, in your ear';

/* what the crew try by themselves when nobody else keeps somebody away. Not one of them can do it */
export const STALL = [['You cannot go in.', 'Why not?', '... I would rather not say.', 'All right.', 'Thank you.'], ['Is that your shoelace?', 'I have not got any laces.', 'No. ... It is a very good shoe, though. May I look at the other one?'], ['I need your signature.', 'On what?', 'I had not got as far as that.'], ['Which way are you going?', 'In there.', 'Ah. ... And how does one spell that?']], CAT = ['She is sitting in the lift door. One does not like to ask her to move.', 'Would you mind? ... No. I see that you would.', '... All right. I am not in a hurry. Are you in a hurry?'];

/* people in the lounge. r: while it is being got ready; h: in the dark; p: at the party; e: when it was found out too early */
export const GUESTS = `
# Varga
r I have been told to hold this end of a piece of string. I have not had so clear an order for years.
p A captain does not hide behind a bar. I stood behind it, and I happened to be low down.
p Forty people kept a secret for four days. I shall never again be told that something cannot be done.
# Achterberg
r Keep {them} out there. In here it is all knees and string.
h Sh.
p I put the lamps out for people who want to be alone. It is the first time that I have ever put them out for the opposite.
# Berg
r I have been asked not to help. I am helping by standing here.
p There is one side that is a bit darker. I have turned it to the wall.
# Eriksen
r {F} asked me this morning if anything was going on. I had to go and lie down.
p I have not told a lie. I was asked where everybody was, and I said, “I know.”
# Nakamura
r It is not straight. ... It is straight. I withdraw that. It could be straighter.
p I had nothing to object to. It was very uncomfortable. I had a second piece.
# Rao
r Twenty-one. ... Twenty-two. There is somebody under the table.
p Everybody is here, everybody is eating, and nobody has fallen off the ladder. I hardly know what to do with my hands.
# Sund
r It's only a line with some letters on it. But I've put a proper splice in.
# Moe
p He has explained the knot to me. All of the knot.
# Arakawa
r I have lent them the good forks. There are twenty. I shall be here at the end, and there will be twenty.
p Nineteen forks. ... I am having a lovely time. Nineteen.
# Quill
r The candles were down as “lamps, very small, twelve”. I have let it go. It is a birthday.
# Ochoa
r The paper is from the forms. The round bits. Four years of holes. I KNEW that they would be for something.
p Did you see it come down? All of that was once a request for something.
# Ito
r I am the one who holds the door. I am good at it. Nobody looks at the one who holds the door.
p There are {n} people in here. I counted, and I have not left.
# Saab
r I walked through here with a folder and nobody asked. There was a cake tin in the folder.
# Vash
r You make it dark, and hide, and shout at somebody you love. I have written home about it. They have asked me to come back at once.
p At home one is told on the day how many people were sorry when one was ill. It takes all night. This is shorter, but I think that it is the same.
# Falana
p You will dance? No? Then hold my stick, and watch how it used to be done.
# Obi
r I am not hiding. I dropped a fork here in March.
p I have been under that table since six. Nobody told me it was over.
# Malhotra
r I have been told not to hum. It is worse than you think.
p I hummed. In the dark. Everybody heard it. {F} thought that it was the ventilation.
# Vestergaard
r I am under here because ... it was a very good reason. It will come back.
# Reed
r I have been to a great many parties. I have been to two. What does one do with one's hands?
p Somebody asked me to hold a plate, and then somebody took the plate, and that is four people I have spoken to!
# Haddad
r I hid behind the piano to see if it works. It does not. I am too tall for a piano.
# Lind
p Eat something. ... You have. Eat something else.
# Lunde
p I asked {F} how {they} was. I got there first!
# Kai
r Mind the bit by the bar, it's wet. ... Somebody's nerves went, with a glass of water.
p Look at that floor. Crumbs, wax, bits of paper. ... It's lovely. I'm not touching it till Thursday.
# Okafor
r I have put this down as “lounge, inspection of”. It is being inspected very thoroughly.
p I have written something for the occasion. It rhymes. I shall not be reading it out. It is in my breast pocket, if anybody should ask.
# Petrova
r The banner is hanging one degree to port. I have said so twice. The second time I was given a piece of string to hold.
# Lindqvist
p I went straight to the last page. I had a look at the cake at four o'clock.
# Tanabe
p I'm standing still. It's a present.
# Holm
p I knocked on the table first. It seemed to want it.
# Verhoeven
p At my age one has a great many of these. The trick is to look SURPRISED. I practise in the mirror.
# Lawal
r One, two ... no. There are too many of you, and you keep moving about. I miss the ferns.
# Merrow
p Mr. Merrow sends his best wishes, and a saw. It is a biscuit. It is in the shape of a saw.
`;
export const GUEST = { r: ['Not a word. We are being spontaneous, and it has to be finished by {at}.', 'Do I look as if I were doing nothing? I have been working on it.', 'Everybody has a job. Mine is to stand here, and not to touch the cake.', 'If {F} comes in now, I am a lamp.', 'You are meant to be out THERE. ... How is it going?'], h: ['Sh.', 'Sh! ... Is that you or is that {them}?', 'Somebody is standing on my foot. ... No, stay. It is quite companionable.', 'I want to laugh. Do not look at me.'],
  p: ['What did you shout? I shouted “surprise”. I wish now that I had shouted something better.', 'I had something in my eye. It was the lights.', 'It is very good cake. I have only had the one piece. This is the one piece.', 'I was here from the beginning. I held the string.', 'Did you see {their} face? ... I am going to think about that face on Mondays.', 'Somebody always minds the bridge. We are keeping them a slice.', 'You did that. Out there. I would have told {them} everything before the lift.', 'I never know what to do at a party. I go and stand next to somebody who does. Hello.'], e: ['It was going so well until it happened.', 'We are going to finish it. {F} is going to watch. It is much more frightening.', 'Early is good. Early is only on time, with a run at it.', 'I still had a candle in my hand. I said “good evening”. I do not know why.'],
  a: ['There is a crumb in my collar, and I am going to leave it there.', 'I have found a round bit of paper in my tea. I drank round it.', 'It is all swept up. Somebody has left the banner. Nobody has given an order about the banner.'] };

export const PARTY = { hands: ['Twelve. ... I make it twelve.', 'I made it eleven.', 'Then somebody is standing on one.', '... Twelve.'], under: 'What is Emeka doing under there?', blow: ['All of them. In one go. And do not say what it is.', 'You have to help. There are too many for one person.'], out: '... There. That was all of them. ... That one was not me.', one: 'There is always one.', cut: 'A piece for everybody, and one for whoever is minding the bridge.', piano: ['It knows this one. Nobody ever taught it. It only comes out on the day.', 'That is ours. It is about four hundred years younger than the other one, and nobody has to sing.'], cats: ['You put out the sun so that you could shout at somebody. I liked the first half.', 'I was under here before any of you. It is my party. You may all stay.', 'The cake is for the one with the wet eyes. The crumbs are not.'], you: 'You will have a piece. ... It was not a question.', early: ['Everybody carry on. ... Carry ON.', 'Right. From where we were.'], missed: 'You missed it. It was very loud, and then it was very good. There is a slice for you, or for somebody. You look like a person who would take it to somebody.' };

/* while they walk with the visitor: turning up again after having been lost, and in the hall of Elsewhere, while a place is still being folded out */
export const HALL = { found: ['There you are. I took the lift, like a person.', 'You go through walls, do you? I had to walk.', 'I turned round to say something, and I said it to a door.'], sorry: ['Sorry. You were here first.', 'You will not see a thing behind me. Nobody ever does.', 'After you. ... I mean, before me.', 'I shall stand over there. I am better from the side.'], wait: ['It is thinking. One can hear the tiles.', 'I never know what to do with my hands while it is doing this. It feels like looking at somebody who is packing.', 'Tam says not to count along. I am counting along.', 'Where are we going? No. I shall see it when it is there.'] };

/* afterwards. A slice is kept for whoever had the watch, and the visitor may take it to them */
export const SLICE = { ask: 'That one is for {W}. {W} had the watch, and could not come. ... {place}. It is not far, for somebody with feet.', label: 'Take the slice to {W}', hold: 'You have a slice of cake under a napkin. It is for {W}, {place}.', carry: 'A slice of the birthday cake, under a napkin, for {W}, {place}.', give: ['For me? ... I heard it, you know. Through the deck. I put my hand on the floor. ... Thank you. I shall have it at four o’clock. That is when one needs it.', 'You carried it all this way? ... It is still soft. ... No, stay a minute. One cannot eat cake by oneself. It turns into bread.', 'I told them, somebody has to mind the ship. I said it quite cheerfully. ... And then somebody comes with a slice. ... Go on. You have the corner with the icing.'], at: 'Somebody has kept a slice of cake back, for whoever had the watch.' };
