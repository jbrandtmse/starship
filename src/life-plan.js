// Everybody's day, one line each. Nothing in here moves or looks at the screen: it only says where somebody would be at a given hour, today, yesterday or in a week.
//   const P = plan({ day0, lite })
//   P.at(nick, at)     what they are about at 'at' (ship's hours, W.clock.at): { k, arg, room, doing, id, from, to } . 'id' changes when they go on to something else
//   P.next(nick, at)   what comes after that
//   P.relief(nick)     who takes over from them, and when: [[nick, hour], ...]
//   P.people           nick -> the parsed line. Everybody goes by the last word of their name, which is different for each of them
//
// A line: name, what they are doing in the place they were built for ('here': w at work, o off duty, g gym, p playing, r reading, e resting, s asleep), then what they go to at which hour, all round the clock.
//   here            where their own room put them                  for:X      takes over X's post
//   breakfast lunch dinner supper snack   a seat and something to eat in the Long View. Late sittings are written as such
//   bar lounge window rail cards          the same place, for other reasons
//   gym pond obs read desk                a boat or the bag; the bench in the conservatory; the window seats in the observation room; a quiet chair; the captain's own
//   walk:a,b,c      errands: from one room to the next, a while in each      visit:X   stands by X for a chat
//   rest            in a cabin of their own, awake                 sleep      the same, asleep
// a/b: one day this, the next day that. !: never early or late (a watch begins when it begins).
// The morning watch is 06 to 14, the afternoon watch 14 to 22, the night watch 22 to 06, and at night the ship is run by a dozen people.
const DAY = `
Varga w      5.4 breakfast  6.2! here  10.6 desk  12 lunch  12.8 here  15.5 walk:cor1,engineering,cor6,conservatory/walk:cor1,sickbay,lab,cor3  17 desk  18.2 dinner  19.3 obs/desk  21 rest  23 sleep
Okafor w     5.3 gym  6! here  9.9 walk:bridge,study,observation  10.4 here  12.7 lunch  13.4 here  14.2 rest  16 lounge/pond  18.1 dinner  19.2 bar  21.6 sleep
Tanaka w     5.2 gym  6! here  12 lunch  12.7! here  14.2 pond/visit:Haddad  16 rest  18.2 dinner  19.4 window/bar  21.8 sleep
Petrova w    5.5 breakfast  6! here  12.7 lunch  13.4! here  14.2 read/walk:chart,cor3  16 pond  18 dinner  19.2 lounge  21.5 sleep
Silva w      5.5 breakfast  6! here  12 lunch  12.7! here  14.2 obs/lounge  16.5 rest  18.9 dinner  20 bar/window  22 sleep
Nakamura w   5.4 walk:engineering,cor6  6! here  12.7 lunch  13.4! here  14.2 walk:engineering,cor6,engineering  16 read  18.1 dinner  19.2 visit:Dufour/read  21 rest  22 sleep
Aln w        5.6 obs  6! here  12 lunch  12.7! here  14.2 obs  17 rail  18.9 dinner  19.8 obs/rail  22 sleep
Ruun w       5.6 pond  6! here  12.7 lunch  13.4! here  14.2 visit:Oyelaran/pond  16 rest  18.9 dinner  19.8 pond/obs  22 sleep
Lindqvist w  6.8 breakfast  7.6 here  12 lunch  13.7! for:Okafor  18.6 dinner  19.3! for:Okafor  22.1 here  23 sleep
Malik w      6.7 breakfast  7.5 here  11.6 walk:lab,cor3,chart  12.7 lunch  13.5 visit:Oyelaran/walk:lab,chart  16 here  18 dinner  19.2 cards/lounge  21.5 rest  22.6 sleep
Verhoeven w  7.3 breakfast  8.2 here  11.8 lunch  13 obs  15.5 lounge  16.6 walk:lab,cor3,conservatory/walk:chart,cor3,conservatory  18.2 dinner  19.4 window  21 sleep
Bakare w     7.4 breakfast  8.2 here  11.8 gym/walk:cor6,shuttlebay  13 lunch  13.75! for:Ogunleye  19.2 dinner  19.8! for:Ogunleye  22.1 bar  23.3 sleep
Sato w       6.6 breakfast  7.3 here  11 walk:study,cor1,captain,cor2  12.6 lunch  13.6 here  15.8 walk:study,cor1,own,cor2,captain  18.3 dinner  19.4 lounge/visit:Achterberg  21.4 sleep
Haddad w     7.6 breakfast  8.4 here  11.5 gym  12.9 lunch  13.75! for:Tanaka  18.9 dinner  19.6! for:Tanaka  22.1 bar  23.4 here/rest  0.6 sleep
Oda p        8.1 breakfast  8.8 here  11.8 gym/walk:cor2,captain,cor2  13 lunch  13.75! for:Tamihana  18.7 dinner  19.4! for:Tamihana  22.1 here  1 sleep
Lono p       8.2 breakfast  8.8 here  11.6 rest  12.9 lunch  13.8! for:Adeyemi  17.9 dinner  19 walk:conservatory,cor3,lab,conservatory  22.2 here  1 sleep
Hagen s      0 here
Martins g    6.3 supper  7.6 here  10.8 walk:cor2,cor3,cor2  11.6 lunch  12.6 sleep  20.4 rest  21.1 breakfast  21.75! for:Kuroda
Marsh g      6.4 supper  8 here  10.6 rest  11.8 lunch  12.8 sleep  20.6 breakfast  21.7! for:Okkers  1.2 snack  1.7! for:Okkers
Hara g       6.9 breakfast  8.6 here  11.9 lunch  13.6 walk:lab,cor3,lab  17.6 here  18.9 dinner  20 lounge  22 sleep
Oyelaran w   7 breakfast  7.8 here  12.8 lunch  13.6 here  17.4 rest  18.4 dinner  19.3 here/visit:Ishikawa  21.8 sleep
Ashdown w    5.7 here  6.8 breakfast  7.5 here  12.1 lunch  12.9 here  15.6 walk:conservatory,cor3,sickbay  17.7 here  18.8 dinner  19.8 bar/pond  22 sleep
Rao w        6.1 breakfast  6.7! here  12 lunch  12.8 here  14.1 pond/read  18 dinner  19 lounge/cards  21.4 sleep
Kahale w     5.4 breakfast  6! here  12.8 lunch  13.5 here  14.2 rest  15.8 gym  18 dinner  19.1 bar  21.7 sleep
Lunde e      0 here
Adeyemi w    5.6 gym  6.6 breakfast  7.3 here  12.4 lunch  13.2 here  14.3 rest  16 lounge  18.1 dinner  19.2 lounge/bar  21.6 sleep
Fenn e       6.5 supper  7.4 walk:cor3,cor6,cor3  8.6 here  11.6 lunch  12.6 sleep  20.5 breakfast  21.75! for:Ogunleye
Ishikawa w   7.2 breakfast  8.1 here  12.6 lunch  13.6 read/rest  17.6 dinner  19 here  23.4 sleep
Bram w       5.5 breakfast  6! here  12.6 lunch  13.3! here  14.3 walk:cor4,cargo,cor6,cor4  16.4 read/pond  18 dinner  19 bar  21.6 sleep
Olsen w      7.1 breakfast  8 here  12.2 lunch  13.1 here  16.6 rest  18.3 dinner  19.3 window/lounge  22 sleep
Vane w       0 here
Achterberg w 7.8 here  14.1 rest  16.8 here  0.2 sleep
Sund o       6.6 supper  7.6 here  11.7 walk:cor4,cor5  12.4 sleep  20.6 breakfast  21.8 walk:airlock,cor5,cargo,cor6,airlock  1 snack  1.7 walk:cor5,airlock,cor6,shuttlebay,cor6,airlock
Moe o        6.5 supper  7.6 here  11.4 lunch  12.3 sleep  20.8 breakfast  21.75! for:Kahale
Arakawa p    8 breakfast  8.7 here  12 lunch  13.75! for:Quill  18 dinner  19 cards  21.8 bar/lounge  23.2 sleep
Malhotra p   6.6 supper  7.5 here  12 lunch  12.8 sleep  19.2 cards  21.7! for:Dufour  1.9 snack  2.4! for:Dufour
Nasser r     6.7 supper  7.6 here  12.5 sleep  20.5 breakfast  21.7! for:Silva  1 snack  1.5! for:Silva
Vash o       5.8 here  12.4 pond  14 here  18.6 dinner  19.6 here  23.6 pond  1.2 rail  2.4 rest
Tolliver o   7.9 breakfast  8.6 here  11.8 walk:chart,cor3  12.9 lunch  13.75! for:Ruun  19.4 dinner  20! for:Ruun  22.1 lounge  23.6 sleep
Falana o     7.8 breakfast  8.6 here  12.7 lunch  13.8 visit:Oyelaran/walk:lab,cor3,lab  17.7 dinner  19 here  23 sleep
Calloway w   7.2 breakfast  8 here  12.5 lunch  13.4 here  17.5 gym/rest  18.7 dinner  19.7 lounge/bar  22 sleep
Danladi w    5.3 gym  6! here  12.1 lunch  12.8! here  14.2 rest  16 cards/visit:Teixeira  18.1 dinner  19.2 bar  21.7 sleep
Carvalho w   5.5 breakfast  6! here  12.8 lunch  13.5 here  14.2 gym  15.8 lounge  18.9 dinner  20 bar  22.2 sleep
Kuroda w     5.6 breakfast  6! here  14.2 pond/read  17.6 dinner  18.7! here  19.6 lounge  20.3 visit:Mori  21.2 sleep
Merrow w     0 here
Teixeira w   6.9 breakfast  7.7 here  12.2 lunch  13 walk:cor5,torpedo,cor5,core  15.8 here  18.2 dinner  19.2 walk:cor4,cor5,cor6  20.2 bar/read  22.2 sleep
Eriksen w    7.3 breakfast  8! here  12.9 lunch  13.5! here  20.1 dinner  21 bar/lounge  23 sleep
Strand w     5.4 gym  6.6 breakfast  7.4 here  12.3 lunch  13.1 here  16.2 gym  17.2 rest  18.6 dinner  19.6 bar  21.9 sleep
Danilova w   6.3 breakfast  7 here  12.7 lunch  13.4 here  15.6 walk:cor5,airlock,cor6,shuttlebay  17.4 rest  18.3 dinner  19.4 lounge/window  21.8 sleep
Quill w      5.7 breakfast  6.4! here  12.2 lunch  12.9 here  14.2 walk:cor6,lounge,cor4  15.6 read  18.4 dinner  19.4 cards/lounge  21.7 sleep
Etim w       5.4 gym  6.4! here  12.6 lunch  13.3 here  14.3 rest  16.4 gym/lounge  18 dinner  19.1 bar/window  21.6 sleep
Dufour w     5.6 breakfast  6! here  12.6 lunch  13.3! here  14.4 rest  17 walk:cor6,engineering  18.7 dinner  19.6 walk:engineering,cor6,engineering  21.8 sleep
Okkers w     5.5 breakfast  6! here  12 lunch  12.7! here  14.2 lounge/gym  16.2 rest  18.4 dinner  19.4 bar  21.9 sleep
Duarte w     5.6 breakfast  6! here  12.6 lunch  13.3! here  14.2 rest  15.8 gym/pond  18.4 dinner  19.4 lounge/window  21.8 sleep
Tamihana w   5.5 breakfast  6! here  12 lunch  12.7! here  14.2 pond  15.6 rest  18.1 dinner  19.2 bar  21.6 sleep
Tanabe w     5.7 breakfast  6.4! here  12.7 lunch  13.4! here  14.2 rest  17 pond  18 dinner  19 here  21.4 sleep
Iqbal w      6.7 breakfast  7.4 here  12.2 lunch  13 here  16.4 gym/walk:cor6,shuttlebay  18.6 dinner  19.6 bar  21.9 sleep
Arai w       6.1 breakfast  6.7 here  12.8 lunch  13.4 here  14.1 rest  17 gym  18.5 dinner  19.5 cards/bar  21.8 sleep
Belova w     6.2 breakfast  6.9 here  12.3 lunch  13.1 here  15.6 lounge  17 rest  18 dinner  19.1 window/visit:Danilova  21.7 sleep
Vestergaard w 6.2 breakfast  6.9 here  12.3 lunch  13.1 here  15.7 rest/lounge  18 dinner  19.1 window/bar  21.8 sleep
Ogunleye w   5.5 breakfast  6! here  12.7 lunch  13.4! here  14.3 gym  15.8 rest  18.2 dinner  19.2 lounge  21.6 sleep
Loam o       0 here
Lawal o      8.1 breakfast  8.8 here  12 lunch  13.8 walk:conservatory,cor3,conservatory  17.8 dinner  18.8! for:Adeyemi  22 pond  23.4 sleep
Abe o        8 breakfast  8.7 here  12.2 lunch  14 rest  17.8! for:Quill  22.1 snack  22.9 bar  0.2 sleep
Dahl o       6.6 supper  8 here  11.8 lunch  12.8 sleep  20.6 breakfast  21.7! for:Bram  1.2 snack  1.7! for:Bram
Akana o      8.1 breakfast  8.8 here  12.6 lunch  13.75! for:Kahale  18.8 dinner  19.4! for:Kahale  22.1 bar  23.4 sleep
Adisa o      7.8 breakfast  8.6 here  12.2 lunch  14 walk:lab,cor3,chart,cor3  17.8 dinner  19 cards/window  22 here  0.6 sleep
Vos o        8.1 breakfast  8.8 here  12.3 lunch  13.75! for:Okkers  19 dinner  19.7! for:Okkers  22.4 here  1.4 sleep
Nwosu o      8.3 here  12.2 rest  13.75! for:Danladi  18.6 dinner  19.4 for:Danladi  22.5 here  1.3 sleep
Aziz o       8.2 breakfast  8.9 here  12.6 lunch  13.75! for:Silva  18.7 dinner  19.4! for:Silva  22.5 here  1.3 sleep
Mori o       8.1 breakfast  8.8 here  12.4 lunch  13.75! for:Kuroda  18.9 dinner  19.5! for:Kuroda  22.5 here  1.2 sleep
Sorokina o   8 breakfast  8.7 here  12.4 lunch  13.75! for:Petrova  19 dinner  19.7! for:Petrova  22.5 here  1.4 sleep
Boateng o    7.9 breakfast  8.7 here  12.6 lunch  14 walk:lab,cor3,conservatory,cor3  18 dinner  19 lounge  22.5 here  1.4 sleep
Lima o       8.2 breakfast  8.9 here  12.7 lunch  13.75! for:Duarte  18.8 dinner  19.5! for:Duarte  22.5 here  1.2 sleep
Ochoa w      6.8 breakfast  7.6 walk:side,cor1,study,bridge,cor1,observation,side  12.7 lunch  13.5 walk:cor1,bridge,side,study,cor1,observation  17.6 rest  18.6 dinner  19.6 read/lounge  21.9 sleep
Lund w       8 walk:cor1,cor2,cor1,cor5  9.6 lunch  10.4 sleep  17.6 gym  18.9 dinner  19.75! for:Eriksen  1 snack  1.5! for:Eriksen
Ueda o       6.6 supper  7.8 walk:cor2,gym,cor2  10.6 read  12 lunch  13 sleep  20.4 gym  21.2 breakfast  21.75! for:Okafor  1.2 snack  1.7! for:Okafor
Paz w        8 breakfast  8.8 walk:cor2,bunks,captain,cor2,gym  11.6 rest  12.8 lunch  14! for:Bram  18.8 dinner  19.4! for:Bram  22.1 bar/lounge  23.6 sleep
Lind w       7.9 breakfast  8.7 walk:cor2,cor3,sickbay,cor2  11.8 rest  12.8 lunch  13.75! for:Rao  19.7 dinner  20.3! for:Rao  22.2 walk:galley/read  23.6 sleep
Reed w       6.7 breakfast  7.4 walk:cor3,lab,conservatory,cor3,sickbay  12.4 lunch  13.2 walk:lab,cor3,conservatory,lab  15.8 lounge  17.4 rest  18.7 dinner  19.7 for:Ashdown/bar  22 sleep
Obi w        6.8 breakfast  7.6 walk:cor3,lab,chart,cor3,observation  12.5 lunch  13.3 walk:lab,cor3,chart  16 gym  18 dinner  19.1 cards/lounge  21.8 sleep
Sorrel w     6 pond  7 breakfast  7.8 walk:cor3,conservatory,cor3,lab  12.8 lunch  13.8 pond  15 walk:conservatory,cor3,sickbay  18.8 dinner  19.8 pond  23 sleep
Berg w       5.3 here  9.3 walk:cor4,conservatory,cor3,cargo  10.4 here  13.6 walk:cor4  14! for:Achterberg  16.7 here  20.3 dinner  21 bar  22.4 sleep
Pell w       6.4 here  9.6 walk:cor4,lounge,cor2,cor4  10.8 here  14.2 rest  16.6 here  20.6 dinner  21.4 cards  23.2 sleep
Saab w       6.6 supper  7.8 walk:cor4,lounge,cor4  9.8 rest  11.8 lunch  12.8 sleep  20.5 breakfast  21.7! for:Tanaka  1.1 snack  1.6! for:Tanaka
Ito w        8.1 supper  8.9 walk:cor4,transporter,cor4  10.6 gym  11.6 lunch  12.6 sleep  21 breakfast  22 walk:lounge,cor4,cor6  23.9! for:Achterberg
Smit w       8 breakfast  8.9 walk:cor5,torpedo,brig,cor5  12 lunch  13.75! for:Aln  18.4 dinner  19.1! for:Aln  22.1 lounge  23.3 sleep
Pillai w     7.8 breakfast  8.6 walk:cor5,core,cor5,crawlway  12.2 lunch  13.75! for:Nakamura  18.6 dinner  19.3! for:Nakamura  22.1 bar  23.3 sleep
Kai w        8 breakfast  8.7 walk:cor6,cargo,cor6,shuttlebay  12.4 lunch  13.8 for:Arai  18.2 dinner  19 for:Arai  22.1 lounge  23.4 sleep
Holm w       7.9 breakfast  8.7 walk:cor6,engineering,cor6,cargo  12.3 lunch  13.75! for:Dufour  18.4 dinner  19.1! for:Dufour  22.1 bar  23.3 sleep
Ivo w        6.6 breakfast  7.4 walk:cor6,cargo,engineering,cor6,shuttlebay  12.9 lunch  13.7 walk:cor6,engineering,lab,cor3  17.2 rest  18.9 dinner  19.9 rail/obs  22.3 sleep
Tull w       0 here
Reyes w      0 here
Aldous w     0 here
Ajayi w      0 here
Fairweather w 0 here
Winterbourne e 0 here
Tansley w    0 here
`;
const HERE = { w: 'post', o: 'off', g: 'gym', p: 'play', r: 'read', e: 'rest', s: 'sleep' }, MEAL = ['breakfast', 'lunch', 'dinner', 'supper', 'snack'], DOING = { bar: 'off', lounge: 'off', window: 'off', rail: 'off', cards: 'play', gym: 'gym', pond: 'rest', obs: 'rest', read: 'read', desk: 'post', rest: 'rest', sleep: 'sleep', visit: 'off', walk: 'walk', for: 'post' }, ROOM = { bar: 'lounge', lounge: 'lounge', window: 'lounge', rail: 'lounge', cards: 'lounge', gym: 'gym', pond: 'conservatory', obs: 'observation', desk: 'study', rest: 'quarters', sleep: 'quarters' };
const REGULARS = { Duarte: 'dinner', Okkers: 'dinner', Varga: 'dinner', Silva: 'dinner', Sund: 'supper', Moe: 'supper', Vos: 'dinner' }; // these are always there for it
const LEAD = .24, STOP = .42; // a relief sets out this long before, so as to be there in time; how long an errand takes in one room, in ship's hours (a minute of the visitor's own)
export const nick = q => (typeof q === 'string' ? q : q.name).split(' ').pop();
export const hash = (s, n = 0) => { let h = 2166136261 ^ n; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

export function plan({ home, lite = 0 } = {}) { // home(nick) -> the room somebody was built in
  const people = {}; for (const l of DAY.trim().split('\n')) { const [n, w, ...r] = l.trim().split(/\s+/), L = []; for (let i = 0; i < r.length; i += 2) { const s = r[i], strict = s.endsWith('!'); L.push({ h: parseFloat(s), strict, opt: r[i + 1].split('/').map(o => { const [k, a] = o.split(':'); return { k, arg: a }; }) }); } people[n] = { n, w, L: L.sort((a, b) => a.h - b.h) }; }
  const kind = o => MEAL.includes(o.k) ? 'meal' : o.k, P = { people, hash };
  /* when an entry really begins: a watch on the dot, everything else a few minutes early or late, the same every day */
  const begin = (p, i) => { const e = p.L[i]; return e.h + (e.opt[0].k === 'for' ? -LEAD : e.strict || p.L.length < 2 ? 0 : (hash(p.n, i) - .5) * .16); };
  for (const p of Object.values(people)) p.T = p.L.map((_, i) => begin(p, i));
  const slot = (p, at) => { let day = Math.floor(at / 24), h = at - day * 24, i = p.L.length - 1; if (p.L.length === 1) return [0, 0, 0]; while (i >= 0 && p.T[i] > h) i--; if (i < 0) { i = p.L.length - 1; day--; } return [i, day, day * 24 + p.T[i]]; };
  const built = n => home?.(n) || null;
  const make = (p, i, day, from, at) => { const e = p.L[i], o = e.opt[(day + (hash(p.n) * 7 | 0)) % e.opt.length], last = i === p.L.length - 1, to = p.L.length === 1 ? Infinity : (last ? (day + 1) * 24 + p.T[0] : day * 24 + p.T[i + 1]); let k = kind(o), arg = o.arg, room = ROOM[k], doing = DOING[k], id = day + ':' + i, word = o.k, until = to;
    if (k === 'here') { room = built(p.n); doing = HERE[p.w]; } else if (k === 'for') { room = built(arg); if (at < from + LEAD + .12) doing = 'relief'; } else if (k === 'visit') room = built(arg);
    else if (k === 'read') { arg = ['core', 'study', 'lounge'][Math.floor(hash(p.n, day) * 3)]; room = arg; }
    else if (k === 'meal') { doing = 'meal'; room = 'lounge'; }
    else if (k === 'walk') { const L = arg.split(','), s = Math.max(0, Math.floor((at - from) / STOP)); arg = s; room = L[s % L.length]; id += ':' + s; until = Math.min(to, from + (s + 1) * STOP); }
    /* the Long View seats sixty and is nice with twenty: the others have it sent up, or stay at home, and tomorrow it is somebody else. Fewer still on a machine that could not draw them all */
    if (room === 'lounge' && k !== 'here' && k !== 'for' && !(k === 'walk') && (!lite || !REGULARS[p.n]) && hash(p.n + i, day) > (lite ? k === 'meal' ? .30 : .16 : .52) && !(REGULARS[p.n] === o.k)) { k = 'rest'; room = 'quarters'; if (doing !== 'meal') doing = 'rest'; }
    return { k, arg, room, doing, id, word: k === 'rest' && doing === 'rest' ? 'rest' : word, from, to: until, day }; };
  P.at = (n, at) => { const p = people[n]; if (!p) return null; const [i, day, from] = slot(p, at); return make(p, i, day, from, at); };
  P.next = (n, at) => { const p = people[n]; if (!p || p.L.length < 2) return null; const [i, day] = slot(p, at), j = (i + 1) % p.L.length, d = j ? day : day + 1, f = d * 24 + p.T[j]; return make(p, j, d, f, f); };
  P.relief = n => { const r = []; for (const p of Object.values(people)) for (const e of p.L) if (e.opt.some(o => o.k === 'for' && o.arg === n)) r.push([p.n, e.h]); return r; };
  return P;
}
/* in plain words, for whoever asks */
export const PLACE = { bridge: 'on the bridge', study: 'in the captain’s study', observation: 'in the observation room', side: 'at the side door', captain: 'in the captain’s quarters', cabin: 'in the cabin on deck 2', bunks: 'in the bunk room', own: 'in your cabin', gym: 'in the gym', lab: 'in the laboratory', sickbay: 'in sickbay', conservatory: 'in the conservatory', chart: 'in the star chart', transporter: 'in the transporter room', lounge: 'in the Long View', galley: 'in the galley', holodeck: 'in Elsewhere', torpedo: 'in the torpedo bay', core: 'in the computer core', brig: 'in the brig', crawlway: 'in the crawlway', airlock: 'at the airlock', cargo: 'in the cargo bay', engineering: 'in engineering', shuttlebay: 'in the shuttle bay', planet: 'down at the camp', holo1: 'in Elsewhere, among very old trees', holo2: 'in Elsewhere, by a warm sea', holo3: 'in Elsewhere, at the night market', holo4: 'in Elsewhere, on a train in the snow', holo5: 'in Elsewhere, under the strawberries', holo6: 'in Elsewhere, at the theatre', quarters: 'in a cabin aft', cor1: 'on deck 1', cor2: 'on deck 2', cor3: 'on deck 3', cor4: 'on deck 4', cor5: 'on deck 5', cor6: 'on deck 6', lift: 'in the lift' };
export const WORDS = { breakfast: 'having breakfast', lunch: 'having lunch', dinner: 'having dinner', supper: 'having supper before bed', snack: 'having something at a silly hour', bar: 'at the bar', lounge: 'putting their feet up', window: 'looking out of the window', rail: 'looking out of the window', cards: 'playing cards', gym: 'getting some exercise', pond: 'sitting by the water', obs: 'looking at the planet', read: 'reading', desk: 'doing the paperwork', rest: 'having some time to themselves', sleep: 'asleep', visit: 'paying a visit', walk: 'on an errand', for: 'on watch', here: { w: 'at work', o: 'off duty', g: 'getting some exercise', p: 'playing cards', r: 'reading', e: 'resting', s: 'asleep' } };
