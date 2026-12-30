// What people say after somebody has done this job: added to what they say anyway (life-memory.js tells how it is written). '+ Name' goes on with somebody who has lines elsewhere; '# Name' is somebody new.
// Something that people talk about: 'work-beam' is noted by itself when a shift has been finished, and 'beam-x' for every X.fact('x'). Each needs its room here (the ! means that nobody aboard could have missed it).
export const EVENTS = { 'work-beam': '!transporter', ...Object.fromEntries('high wall late stone limpet boot kettle cherry hats coat tache parcel jar sock vash drawer hum rain wind soft carpet tooth fetched bowl lump'.split(' ').map(k => ['beam-' + k, 'transporter'])), 'beam-otis': '!transporter' };
export const CREW = `
+ Bram
.{beam-soft} I have not wiped the glass yet. The chalk is still lying there, with the two feet in it. I walk round.
.{beam-high} They all have knees. I tell them so. They are always so surprised to hear it.
.{beam-late} It came in a second after its head, that hat. I like that in a hat. It shows that it had thought about it.
.{beam-hum} I hummed my mother the second part, over the wire. She said, that is mine. It is not hers. I let her have it.
.{beam-parcel} There is something in the middle drawer. I have not looked. It rattles a little, on the left.
k{=beam-otis} I have been down, you know. There is a lake. ... Yes, everybody says so. But there is.
.{work-beam} The desk is a hair warmer on your side. I noticed it this morning. I have not said anything to the coil.
+ Paz
.{work-beam} I have read your list. What went in came out again, every time. I count for a living. You would not believe how rare that is.
.{beam-sock} You had one sock left over? One? What colour? ... No. No, of course. It was hers.
.{beam-otis} He went. He really went. I had the desk, and I counted him out, and I counted him in, and then I had to sit down.
+ Vane
.{beam-stone} It was on the jetty again this morning, and it looked at me, and I looked at it, and neither of us has said a word to anybody.
.{beam-limpet} I still say good morning to it when I go by, only very quietly now, so that it does not get ideas.
.{beam-wind} There are leaves in my box, and I had no leaves, and I think they are yours, from the wind, so I have brought them back.
+ Olsen
.{beam-tache} I had it for about four minutes. I have asked my gran whether one can knit them.
.{beam-coat} The case has given me my socks back. They were quite dry. It has better manners than most people.
+ Varga
.{beam-lump} I played last night, on the old rosin. It bites. I had forgotten that it bites. ... The row of crates was very moved.
k{=beam-lump} I go through with my eyes open now. There is a moment when one is only a colour. Nobody had ever told me which.
+ Sato
.{beam-lump} She has put it into a clean cloth. I had left the cloth where she would find it. We have neither of us said a word.
+ Falana
.{beam-lump} Rosin. So it was a tree that had gone into music. ... One leg of it, at any rate.
.{beam-carpet} She walked on it for an hour. Up, and down. People asked me what she had lost.
+ Tull
.{beam-carpet} I've still got a bit of it on my sock. The carpet. I'm not washing that one.
.{beam-cherry} Nine cherries. Kolade had counted nine, and he was quite hurt. I told him, the ninth was only thinking it over.
.{beam-rain} We all came up out of the rain to you, and it stopped the minute we'd gone. It does that.
+ Reyes
.{beam-boot} My left boot is still a tenth of a degree warmer than the other one. I have been measuring it. It is very good company.
.{beam-tooth} I have drawn her the lake back, with the gap in it. It took me a whole evening to get the gap right.
+ Aldous
.{beam-kettle} The kettle got here hot. We all burnt our tongues. Best day this month.
.{beam-hats} I have a look inside, before I put it on. My hat. In case there's still somebody in.
.{beam-bowl} I had to give the bowl back. I washed it twice. I didn't really want to be finished with it.
+ Ajayi
.{beam-vash} Your guest gave my trees names. They were not the right ones. The trees have decided to keep them.
.{beam-fetched} Somebody came to fetch me. I have told everybody down here. They say, yes, Kolade. We heard.
+ Lawal
.{beam-fetched} There were eleven chairs. We only needed two. I did not count the rest of the evening at all.
+ Vos
.{beam-bowl} He ate all of it, and he did not say one word. There is nothing better that one can say.
+ Nasser
.{beam-tooth} I have put it down as “message delivered”. There is no box for the rest of it.
+ Adisa
.{beam-tache} It has settled in again. I have had to be quite firm with it.
+ Ashdown
.{beam-jar} It was full. To the brim. I got it down two corridors like that, and then I sneezed. Please do not tell her.
+ Vash
.{beam-vash} I have been sent. It hummed, and so I hummed back. By our customs we are now related.
+ Berg
.{beam-drawer} There was a sandwich on my board. Nobody had made it. I ate it. It was quite good. That is what worries me.
+ Dahl
.{work-beam} The board was still warm when I came on. That was you, was it? ... It is a good board. It remembers for a bit.
+ Sund
.{beam-limpet} Limpet's come home with a splinter of walnut under one foot. It won't let me have it. I think it's a souvenir.
+ Malhotra
.{beam-hum} There is a tune in the coil? How does it go? ... No. Do not tell me. I know how it goes. Oh dear.
+ Okkers
.{beam-high} I hear you put somebody down from a bit of a height. How far? ... That's nothing. I've come out of bed worse than that.
+ Quill
.{beam-coat} One coat, travelling as a geologist. I have it down under both.
`;
