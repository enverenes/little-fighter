// The story told in painted pictures: what is seen and heard, second by second. No words on screen, ever.
// main.ts turns the clock and plays the beats, view.ts paints the shots.
import type { PartName } from './score';
import { STRIPS as S } from './strips';

export type Panel = 'chain' | 'yard' | 'home' | 'raid' | 'years' | 'bell' | 'mine1' | 'mine2' | 'mine3' | 'gaol' | 'slain' | 'tower' | 'plate' | 'sinks' | 'slip' | 'deep' | 'found' | 'hollow' | 'calm' | 'her' | 'back' | 'hold' | 'sink' | 'dawn' | 'loose' | 'twig' | 'palm' | 'arms' | 'asleep' | 'woke' | 'embrace' | 'parts' | 'both' | 'lets' | 'takes' | 'grows' | 'morning';

/** What is done to a picture besides its film. `grip`: how far their hands have slid is up to him. `tally`: strokes are scratched into it. `races`: the same, but nobody has time to look. `drains`: the dark eats it from its edges, until nothing is left. */
export type Living = 'grip' | 'tally' | 'races' | 'drains';
export interface Shot {
  /** When it starts, in seconds. It stays until the next one. */
  at: number;
  pic: string;
  /** Seconds it takes to fade in over the picture before it. Without it the picture simply cuts in. */
  fade?: number;
  /** It doesn't fade in: it eats its way through the picture before it, in small squares. What is not in it any more is gone. */
  melts?: boolean;
  /** Which way the picture drifts: 1 up, -1 down, 0 not at all, as wherever one film goes on into the next. */
  drift?: 1 | -1 | 0;
  living?: Living[];
  /** The drawings on its sheet, one strip after the other. Without it the picture is one drawing. */
  play?: readonly Strip[];
}
/** Drawings in a row, from a moment of the tale on. One that begins where the tale waits for a press (Stop) plays when he has pressed: what he does is drawn. `rate`: drawings a second. `round`: over and over again. `rest`: what goes on after the last of them until something else happens, over and over, at `calm` drawings a second. */
export interface Strip { at: number; of: readonly number[]; rate?: number; round?: boolean; rest?: readonly number[]; calm?: number }
/** So many drawings a second these films have. What only breathes goes there and back at half of that. */
export const FILM = 24;
/** What goes on all the time: fire, water, breath. And what happens once, and what it comes to rest in. */
const goes = (at: number, of: readonly number[], rate = FILM / 2): Strip => ({ at, of, rate, round: true }), once = (at: number, of: readonly number[], rest?: readonly number[], rate = FILM, calm = FILM / 2): Strip => ({ at, of, rate, rest, calm });
export interface Note {
  at: number;
  cue?: string; voice?: string; loop?: string;
  /** A part of the two songs begins, or it is quiet. Faded out in next to no time it breaks off. */
  tune?: PartName | '';
  /** Loudness of a cue or loop. A loop at 0 dies away. */
  level?: number;
  pan?: number;
  /** How fast a cue is played: a knock with this is a note. */
  pitch?: number;
  /** Seconds a loop or a tune takes to reach its loudness. */
  fade?: number;
  /** The voice comes from far away. */
  ghost?: boolean;
  /** Whoever is speaking breaks off, and every other sound with him. */
  hush?: boolean;
  /** How much the place echoes from now on. */
  space?: number;
  /** What is too much for him reaches him only from far away (sound.ts). */
  deaf?: boolean;
  /** Shakes the picture, by whole dots. Nothing ever lights up or reddens the whole screen: what happens is drawn (Strip). */
  quake?: number;
}
/** Here the picture waits for a press: his hands, not only his eyes. Several of them in a row are several presses. `while`: what goes on for as long as it waits, over and over. `patience`: after so many seconds it happens without him. `nothing`: he presses and nothing happens, and so many seconds later the picture goes on. */
export interface Stop extends Note { while?: { every: number; notes: readonly Note[] }; patience?: number; nothing?: number }
/** `cuts`: a moment inside a fight. It cuts straight into what happens on the street, and straight back into it. `opens`: at its end nothing gets dark. The bars go away, and what comes next is the same picture. `wide`: the bars draw back until only so much of them is left, for pictures that need their whole height, and close again at the end. */
export interface Tale { len: number; shots: Shot[]; notes: Note[]; stops?: Stop[]; cuts?: boolean; opens?: boolean; wide?: number }

/** The wall: 36 groups of strokes. The first ones he cuts himself, then they come faster and faster, like years do. */
export const TALLY = { from: 1.1, by: 6, every: .34, to: 8.1, groups: 36 };
export const tallyAt = (i: number) => { const own = TALLY.from + TALLY.by * TALLY.every; return i < TALLY.by ? TALLY.from + i * TALLY.every : own + (TALLY.to - own) * Math.pow((i - TALLY.by + 1) / (TALLY.groups - TALLY.by), .62); };
/** The same wall when the story begins: all of it in two seconds, faster and faster. In seconds of its picture. */
export const RACE = 1.75, racesAt = (i: number) => RACE * Math.pow(i / (TALLY.groups - 1), .6);
/** In his cell, in seconds: he pulls, he pulls again, he cries out; what the years were; what lies under him; what it says; whom it shows him; he takes it, their hands close, it burns; they go out; and he is free. */
const DEAL = { pulls: .8, again: 1.93, cries: 3.02, years: 4.9, below: 7, says: 8.9, shows: 11.1, takes: 13.7, grips: 15.17, burns: 16.3, gives: 19, free: 20.6, dives: 25.2 } as const;
/** That evening: they strike the door, and strike it again, and he can press it shut once more. Then it breaks. When she comes, when it strikes her, and when the two of them lie on the shore, he and the hands that hold him down. */
const RAID = { first: .9, again: 2, push: 2.25, breaks: 3, down: 5.52, comes: 5.84, struck: 10.1, shore: 13.7 } as const, SHORE = RAID.shore - 6.4;
/** One round of the game with the sticks, in seconds, and what one hears of it: they meet, they meet again, and then she has hit him. Without the sticks it is her hand against his. */
const ROUND = S.yard.plays.length / FILM, game = (at: number, level = 1): Note[] => [{ at: at + .32, cue: 'clack', level: .9 * level }, { at: at + .61, cue: 'clack', level, pitch: 1.06 }, { at: at + 1.6, cue: 'cloth', level: 1.1 * level }], hands = (at: number): Note[] => [{ at: at + .74, cue: 'cloth', level: .7 }, { at: at + 1.4, cue: 'cloth' }];
/** When he has sunk so far that he sees that door break once more (sinks). */
export const FALLS = 5;
/** So long after the door it was that she came running. */
export const NOBODY = RAID.comes - RAID.breaks;
/** He has opened his eyes: from when to when he can say one word, and when his light goes out, in seconds. */
export const WAKES = { says: .9, dies: 2 } as const;
/** Her hand in his, under the water, in seconds: a key let go sooner than this was only a slip, he takes hold again; when he is shown that one can also let go; and when it is too late for both of them. */
export const LETGO = { least: 1.5, shows: 6, late: 13 } as const;
/** He goes down, what he has paid with comes back to him in the order in which it went, and then he sits where the other one sat. */
const HIS = { back: 4, every: .95, whole: 6.85, sits: 10.3 } as const;
/** The hands under the sea drift apart, and then he gets hold of hers: when, in seconds. */
export const CLASP = { at: 4.2 } as const;
/** What comes up under the two of them, in seconds of its picture: when it is there, when it closes, and when it has closed. */
export const CLAIM = { there: 2.5, at: 2.85, shut: 3.2 } as const;
/** So long it takes until she has asked him what she asked him at the door that evening, and he has given her the same answer. She hasn't grown a day down there; up here she was as large as a hill. */
const GROWN = 5.6;
/** And when it has to open again, because he doesn't let go, and when the dark has it back. */
export const LETS = { from: 2.2, open: 3.4, gone: 8.1 } as const;
/** Two hearts in the same water, hers quicker and lighter than his. They get slower, and in the end they beat as one, until there is nothing left to hear. */
function hearts(from: number): Note[] {
  const out: Note[] = []; let his = from, gap = 1.02; for (let i = 0; i < 11; i++) { const far = i / 10; out.push({ at: his, cue: 'beat', level: 1.05 - far * .75, pitch: 1 - far * .08 }); if (i < 10) out.push({ at: his + gap * (.5 - .46 * Math.min(1, far * 1.25)), cue: 'beat', level: .5 - far * .3, pitch: 1.34 - far * .3, pan: .3 }); his += gap; gap += .07 + far * .16; } return out;
}
/** The hands hold on until `slip`, then lose each other within `over` seconds. */
export const HANDS = { slip: 6.4, over: 2.2 };

/** The yard, in the evening: the sea is far off, and nothing else is. */
const ROOM: Note[] = [{ at: .02, space: .06, loop: 'stillsea', level: 0, fade: .08 }, { at: .02, loop: 'sea', level: .1, fade: .08 }];
/** The years without him, on the beats of the song: two phrases of eight. From where on it rains, it is night, his sword stands there; it hangs on the wall, the marks climb, somebody takes it down, and the door stands open. */
const YEARS = { rains: 4.229, nights: 6.343, stands: 8.457, hangs: 11.638, climbs: 12.698, takes: 15.88, goes: 18.36 } as const;
/** So many drawings a second there, and how many of them each mark takes: every year is shorter than the one before. */
const CUTS = 11.32, MARKS = [7, 5, 4, 4, 3, 3, 2, 2, 2, 1, 3] as const;
/** One note of the harpsichord, and when the sun comes up on the last morning, in seconds. */
const NOTE = .35238, SUN = 39.4;
/** The last morning. He holds on to his own door post and looks at what is under his hand. His fingers go up the marks: the first four they know, one on every beat, then there are ten more, one on every note. After the last one (`dumb`) one waits for the drum, and it doesn't come. Then it is he who is measured, and he makes himself taller, as she always did. He sits on the step: four breaths, and a fifth that isn't there any more. With the drum the sun comes up. She throws the sword into the sea, there is a new mark, far down on the post, and whoever it is for stands on tiptoe as well. The same child plays where the sword always stood. */
export const MORN = { turns: 2.4, marks: 5.7, dumb: 5.7 + 24 * NOTE, says: 15, cuts: 17.8, step: 21.9, breaths: [23.9, 27.1, 30.3, 33.5], none: 37, sun: SUN, shore: SUN + 2.114, throws: SUN + 4.22, falls: SUN + 6.34, post: SUN + 8.44, child: SUN + 11.61, ends: SUN + 16.89 } as const;
/** How loud each of the four is, and how fast. */
const BREATHS = [[.95, 1], [.74, .96], [.52, .91], [.32, .84]] as const;
export const TALES: Record<Panel, Tale> = {
  // It begins in the middle, with his hands. He tears at the chains, as he has for years, and they hold. Something lies under his cell. It says one sentence to him, and lets him see whom it means. He takes what it holds out to him and doesn't ask what it costs. It tells him afterwards, while it is already taking it: an evening by the fire. The dark eats it, and he doesn't even notice. Then nothing holds him any more.
  // From the first press to the first blow on the shore it is half a minute. What came before all this comes back to him later, piece by piece: raid, home, years.
  chain: {
    len: DEAL.dives + 2.1,
    shots: [
      { at: 0, pic: 'cell-fury', fade: .3, drift: 0, play: [goes(0, S['cell-fury'].hangs, 10), once(DEAL.pulls, S['cell-fury'].first, S['cell-fury'].waits), once(DEAL.again, S['cell-fury'].second, S['cell-fury'].waits)] },
      { at: DEAL.cries + .02, pic: 'cell-up', drift: 0, play: [once(DEAL.cries + .02, S['cell-up'].rises, S['cell-up'].roars)] },
      { at: DEAL.years, pic: 'cell-wall', living: ['races'], drift: 0 },
      { at: DEAL.below, pic: 'cell-deep', drift: 0, play: [once(DEAL.below, S['cell-deep'].rises, S['cell-deep'].lies, FILM * 2)] },
      { at: DEAL.says, pic: 'deal-light', fade: .35, drift: 0, play: [goes(DEAL.says, S['deal-light'].hangs, FILM)] },
      { at: DEAL.shows, pic: 'cell-dream', fade: .3, drift: 0, play: [goes(DEAL.shows, S['cell-dream'].glows, FILM)] },
      { at: DEAL.takes + .02, pic: 'deal-reach', drift: 0, play: [once(DEAL.takes + .02, S['deal-reach'].takes, undefined, 36)] },
      { at: DEAL.burns, pic: 'deal-grip', drift: 0, play: [once(DEAL.burns, S['deal-grip'].burns, undefined, 36)] },
      { at: DEAL.gives - .55, pic: 'cell-dream', fade: .25, drift: 0, play: [goes(DEAL.gives - .55, S['cell-dream'].glows, FILM)] },
      { at: DEAL.gives, pic: 'cell-awake', fade: .75, melts: true, drift: 0, play: [once(DEAL.gives, S['cell-awake'].reaches, S['cell-awake'].bent, FILM, 8)] },
      { at: DEAL.free, pic: 'cell-free', drift: 0, play: [goes(DEAL.free, S['cell-free'].strains, 14), once(DEAL.free + .3, S['cell-free'].quick, S['cell-free'].pulls)] },
      { at: DEAL.free + 1.72, pic: 'cell-free2', drift: 0, play: [once(DEAL.free + 1.72, S['cell-free2'].second, S['cell-free2'].raised), once(DEAL.free + 3.1, S['cell-free2'].third)] },
      { at: DEAL.dives, pic: 'cell-dive', drift: 0, play: [once(DEAL.dives, S['cell-dive'].dives, undefined, 44)] },
    ],
    notes: [
      { at: .02, space: .3, cue: 'chains', level: .8, quake: 3 }, { at: .05, loop: 'sea', level: .15, fade: .4 }, { at: .05, loop: 'lap', level: .5, fade: .4 }, { at: DEAL.cries + .08, cue: 'fight', quake: 6 },
      { at: DEAL.years, tune: 'years', fade: .05 }, ...Array.from({ length: 12 }, (_, i): Note => ({ at: DEAL.years + racesAt(i * 3), cue: 'scratch', level: .8, pan: (i * 7 % 11 - 5) / 9 })),
      { at: DEAL.below, tune: '', fade: .06 }, { at: DEAL.below, space: .22, loop: 'void', level: .9, fade: .5 }, { at: DEAL.below, loop: 'lap', level: 0, fade: .3 }, { at: DEAL.below + .05, cue: 'deep' }, { at: DEAL.below + .5, quake: 4 }, { at: DEAL.below + .9, cue: 'gurgle', level: .5 },
      { at: DEAL.says - .1, loop: 'heart', level: .8, fade: .3 }, { at: DEAL.says, loop: 'void', level: .5, fade: .5 }, { at: DEAL.says + .1, voice: 'demon_lives' }, // it says "your girl", and then one sees her, and then the rest of it
      { at: DEAL.shows, loop: 'hearth', level: .7, fade: .4 }, { at: DEAL.shows, cue: 'under', level: .9 },
      { at: DEAL.takes + .06, loop: 'hearth', level: 0, fade: .1 }, { at: DEAL.takes + .5, cue: 'gchain', level: .5, pan: -.3 }, { at: DEAL.grips, cue: 'pact', quake: 15 }, { at: DEAL.grips + .05, loop: 'heart', level: 0, fade: .1 }, { at: DEAL.grips + .1, loop: 'void', level: 1, fade: .3 },
      { at: DEAL.gives - 2.85, voice: 'demon_memory' }, // the last three words of it fall while they go out
      { at: DEAL.burns + .5, cue: 'creak', level: .5 }, { at: DEAL.burns + 1, loop: 'hearth', level: .4, fade: .8 }, // what burns on his arm is already the fire at home
      { at: DEAL.gives - .55, loop: 'hearth', level: .8, fade: .3 }, { at: DEAL.gives, loop: 'void', level: 0, fade: .5 }, { at: DEAL.gives + .1, loop: 'hearth', level: 0, fade: .7 }, { at: DEAL.gives + .2, cue: 'under', level: .7 },
      { at: DEAL.free - .2, loop: 'heart', level: .9, fade: .4 }, { at: DEAL.free, loop: 'lap', level: .3, fade: .3 }, { at: DEAL.free + 1.5, cue: 'gchain', level: .6 }, { at: DEAL.free + 3.4, loop: 'heart', level: 0, fade: .3 },
      { at: DEAL.dives, cue: 'seaplunge', quake: 5 }, { at: DEAL.dives, loop: 'lap', level: 0, fade: .2 }, { at: DEAL.dives, loop: 'abyss', level: .8, fade: .3 }, { at: DEAL.dives + .7, cue: 'gurgle', level: .6 }, { at: DEAL.dives + 1.3, loop: 'abyss', level: 0, fade: .7 },
    ],
    // Three times at the chains, and they hold. The hand. Then the same chains, one after the other, and the floor. The way out is the way it came in: down.
    stops: [{ at: DEAL.pulls, cue: 'chains', quake: 7 }, { at: DEAL.again, cue: 'chains', quake: 8 }, { at: DEAL.cries, cue: 'chains', quake: 9 }, { at: DEAL.takes, cue: 'chains', quake: 3 }, { at: DEAL.free + .3, cue: 'snap', quake: 12 }, { at: DEAL.free + 1.7, cue: 'chainbreak', quake: 10 }, { at: DEAL.free + 3.1, cue: 'burst', quake: 15 }],
  },
  // In the middle of the game with the sticks: all three of them, as he will want to remember it. Nobody has to say that it is a good evening. Every gift takes somebody or something out of this picture (mine).
  yard: {
    len: 4.6, shots: [{ at: 0, pic: 'yard', fade: .35, drift: 0, play: [goes(0, S.yard.plays, FILM)] }],
    notes: [...game(0), { at: 2.2, voice: 'wife_laugh' }],
  },
  // Her bed, at the end of the evening he remembers. He begins the song, she ends it: he has never got any further than the middle. Then the bell rings, and it is far too late for that. Who rings it he sees when he opens his eyes: he stands before the church.
  home: {
    len: 20.6,
    shots: [{ at: 0, pic: 'home-lays', drift: 0, play: [goes(0, S['home-lays'].sits), once(2.2, S['home-lays'].bends, S['home-lays'].bent), once(11.2, S['home-lays'].rises, S['home-lays'].sat)] }, { at: 13.3, pic: 'home', drift: 0, play: [once(13.3, S.home.hears, S.home.looks)] }],
    notes: [
      { at: .1, space: .06, loop: 'hearth', level: .9, fade: 1 }, { at: .1, loop: 'sea', level: .12, fade: 2 }, { at: .2, loop: 'wind', level: .3, fade: 2 }, { at: 1.2, cue: 'creak', level: .6, pan: -.3 }, { at: 2.9, cue: 'cloth', level: .6, pan: -.1 },
      { at: 7.4, voice: 'girl_end' }, { at: 11.4, cue: 'cloth', level: .5, pan: -.1 }, { at: 12.8, cue: 'creak', level: .5, pan: -.5 },
      { at: 14, cue: 'toll', pan: .5, level: .55 }, { at: 14, loop: 'hearth', level: .5, fade: .6, quake: 2 }, { at: 15.1, voice: 'wife_bell' }, { at: 17, cue: 'toll', pan: .5, level: .7, quake: 2 }, { at: 19.2, cue: 'toll', pan: .4, level: .9, quake: 3 }, { at: 19.2, loop: 'hearth', level: 0, fade: 1.2 },
    ],
    // He waits until she lies still. Then he bends over her and hums, as every evening.
    stops: [{ at: 2.2, voice: 'papa_hum0', cue: 'under', level: .75 }],
  },
  // It comes back to him when he picks up her shawl. They take his wife's life and his daughter, and all he can do is watch. One sees him shout and hears nothing of it: only his own blood, the water at his ear, and somebody very far away. How he lost her he sees, and hears, only later, when he has nothing left to look away with (slip).
  raid: {
    len: 20.4 + SHORE,
    shots: [
      { at: 0, pic: 'raid-door', fade: .12, drift: 0, play: [ // the bell has stopped, and somebody stands on the other side. He holds the door with all his weight
        goes(0, S['raid-door'].holds), once(RAID.first, S['raid-door'].blow, S['raid-door'].holds), once(RAID.again, S['raid-door'].bulges, S['raid-door'].strains, FILM, 16), once(RAID.push, S['raid-door'].pushes, S['raid-door'].holds), once(RAID.breaks, S['raid-door'].breaks), once(RAID.down, S['raid-door'].falls)] },
      { at: RAID.comes, pic: 'raid-lifts', drift: 0, play: [once(RAID.comes, S['raid-lifts'].comes, S['raid-lifts'].strains)] }, // she wants to lift it off him, and doesn't see what comes in behind her
      { at: RAID.struck, pic: 'raid-strike', drift: 0, play: [once(RAID.struck, S['raid-strike'].strikes, S['raid-strike'].lies, FILM, 8)] },
      { at: 6.4 + SHORE, pic: 'raid-pinned', drift: 0, play: [goes(6.4 + SHORE, S['raid-pinned'].cries)] },
      { at: 9.32 + SHORE, pic: 'raid-heaves', drift: 0, play: [once(9.32 + SHORE, S['raid-heaves'].heaves, S['raid-heaves'].held)] },
      { at: 12.32 + SHORE, pic: 'raid-pinned', drift: 0, play: [once(12.32 + SHORE, S['raid-pinned'].reaches, S['raid-pinned'].strains), once(13.9 + SHORE, S['raid-pinned'].slammed, S['raid-pinned'].lies, FILM, 8)] },
      { at: 16 + SHORE, pic: 'raid-shawl', fade: 1.2, play: [once(16 + SHORE, S['raid-shawl'].sinks, S['raid-shawl'].lies, 20, 8)] },
    ],
    notes: [
      { at: .05, space: .12, loop: 'hearth', level: .35, fade: .1 }, { at: .05, loop: 'sea', level: .2, fade: .3 }, { at: .1, loop: 'wind', level: 0, fade: .4 }, { at: .25, cue: 'creak', level: .9, pan: -.2 },
      { at: RAID.first + .06, cue: 'body', pitch: .8, quake: 5 }, { at: RAID.first + .06, cue: 'plank', level: .9 }, { at: RAID.first + .35, cue: 'cloth', level: .9 }, { at: RAID.again + .06, cue: 'body', level: 1.15, pitch: .74, quake: 7 }, { at: RAID.again + .06, cue: 'plank', pitch: .9 },
      { at: RAID.breaks + .1, cue: 'doorbreak', quake: 11 }, { at: RAID.breaks + .1, loop: 'hearth', level: 1, fade: .1 }, { at: RAID.breaks + .5, cue: 'body', quake: 8 }, { at: RAID.breaks + .62, cue: 'plank', level: .9, pitch: .8 }, { at: RAID.breaks + .8, cue: 'splint', level: .5, pan: -.4 },
      { at: RAID.breaks + 1.1, cue: 'gurgle', pan: .3 }, { at: RAID.down + .3, cue: 'body', level: .9, quake: 5 }, { at: RAID.down + .3, cue: 'wood', level: 1.2 },
      { at: RAID.comes + .1, cue: 'wife', pan: .3 }, ...[.12, .24, .36].map((d, i): Note => ({ at: RAID.comes + d, cue: 'bare', pan: .5 - i * .1 })), { at: RAID.comes + .46, cue: 'cloth', level: 1.2, pan: .2 }, { at: RAID.comes + 1.9, cue: 'creak', level: .9 }, ...[1.45, 2, 2.6].map((d): Note => ({ at: RAID.comes + d, cue: 'gstep', level: .5, pan: .2 })), { at: RAID.comes + 3.4, cue: 'gchain', level: .5 },
      { at: RAID.struck, cue: 'bswing', level: .8 }, { at: RAID.struck + .09, cue: 'flesh', level: .9, quake: 7 }, { at: RAID.struck + .16, cue: 'plank', level: .9, pitch: .8 }, { at: RAID.struck + .3, deaf: true }, { at: RAID.struck + .3, loop: 'heart', level: 1, fade: .2 }, { at: RAID.struck + 1.2, cue: 'body', level: 1.2, quake: 3 }, { at: RAID.struck + 2.35, voice: 'girl_mama' },
      { at: 6.4 + SHORE, cue: 'chains', quake: 8 }, { at: 6.6 + SHORE, loop: 'sea', level: .8, fade: .4 }, { at: 6.6 + SHORE, loop: 'lap', level: 1, fade: .4 }, { at: 8 + SHORE, voice: 'girl_scream' }, { at: 9.7 + SHORE, cue: 'cloth', level: .9 }, { at: 11.15 + SHORE, cue: 'body', level: .9, quake: 8 }, { at: 12.85 + SHORE, cue: 'cloth', level: .9 }, { at: 14 + SHORE, cue: 'body', level: 1.2, quake: 12 }, // every time they press him down again
      { at: 15 + SHORE, cue: 'toll', level: 1, pan: .4 }, { at: 15.8 + SHORE, loop: 'heart', level: 0, fade: .9 },
      { at: 16 + SHORE, deaf: false }, { at: 16 + SHORE, loop: 'hearth', level: .12, fade: 1.6 }, { at: 16 + SHORE, loop: 'sea', level: 0, fade: 1.6 }, { at: 16 + SHORE, loop: 'lap', level: .9, fade: 1.6 }, { at: 16.4 + SHORE, cue: 'under', level: .8 }, { at: 17.1 + SHORE, tune: 'years', fade: .05 }, // and only now, when nobody is there any more, does somebody begin to play
      { at: 19.4 + SHORE, loop: 'lap', level: 0, fade: .9 }, { at: 19.4 + SHORE, loop: 'hearth', level: 0, fade: .8 },
    ],
    // He presses the door shut, and it is no use. Out there they hold him down. He heaves himself up, and they press him back; he stretches out his hand; and then his face is in the mud.
    stops: [{ at: RAID.push, cue: 'effort', quake: 3, while: { every: 19 / 16, notes: [{ at: .4, cue: 'creak', level: .6 }, { at: .92, cue: 'body', level: 1.1, pitch: .76, quake: 5 }, { at: .92, cue: 'plank', level: .8, pitch: .9 }] } }, { at: 9.3 + SHORE, cue: 'effort', quake: 3 }, { at: 12.3 + SHORE, cue: 'effort', quake: 3 }, { at: 13.9 + SHORE, cue: 'effort', quake: 3 }],
  },
  // Three years. He cuts the first days into the wall himself, and then they come faster than he can count. Once, in all that silence, somebody calls him, and there is nobody. It comes back to him when he passes the cell he hung in.
  years: {
    len: 17.4,
    shots: [
      { at: 0, pic: 'cell-wall', living: ['tally'], drift: -1, fade: .5 },
      { at: 9.1, pic: 'cell', fade: .8, drift: -1, play: [goes(9.1, S.cell.hangs, FILM)] },
      { at: 13.3, pic: 'cell-heard', fade: .5, drift: -1, play: [goes(13.3, S['cell-heard'].sleeps, 8), once(13.8, S['cell-heard'].lifts, S['cell-heard'].looks)] },
    ],
    notes: [
      { at: .05, space: .3 }, { at: .06, tune: 'years', fade: .05 }, { at: .1, loop: 'sea', level: .15, fade: 1 }, { at: .1, loop: 'lap', level: .5, fade: 1 },
      ...Array.from({ length: TALLY.groups }, (_, i): Note => ({ at: tallyAt(i), cue: 'scratch', level: i < 6 ? 1 : .75, pan: (i * 7 % 11 - 5) / 9 })).slice(TALLY.by),
      { at: 9.1, tune: '', fade: .08 }, // three years are one phrase on the harpsichord, and it breaks off
      { at: 9.1, loop: 'sea', level: .06, fade: 1 }, { at: 9.1, loop: 'lap', level: .22, fade: 1 }, { at: 10.8, cue: 'mdrip', level: .7, pan: .2 }, { at: 12.2, voice: 'girl_papa', ghost: true }, // only once, and only he hears it
      { at: 16.4, loop: 'lap', level: 0, fade: .8 }, { at: 16.4, loop: 'sea', level: 0, fade: .8 },
    ],
    stops: Array.from({ length: TALLY.by }, (_, i): Stop => ({ at: tallyAt(i) - .02, cue: 'scratch', quake: 1.5, pan: (i * 7 % 11 - 5) / 9 })),
  },
  // A run begins: he tears himself off the wall once more, and he knows by now how it is done.
  loose: {
    len: 3.6, shots: [{ at: 0, pic: 'cell-free', fade: .24, drift: 0, play: [goes(0, S['cell-free'].strains, 14), once(.3, S['cell-free'].quick, S['cell-free'].pulls, 30)] }, { at: 1.42, pic: 'cell-free2', drift: 0, play: [once(1.42, S['cell-free2'].second, S['cell-free2'].raised, 30), once(2.3, S['cell-free2'].third, undefined, 30)] }],
    notes: [{ at: .02, space: .22, cue: 'chains', quake: 6 }],
    stops: [{ at: .3, cue: 'snap', quake: 12 }, { at: 1.4, cue: 'chainbreak', quake: 10 }, { at: 2.3, cue: 'burst', quake: 15 }],
  },
  // What the bell hid: shackles, and one of them for a child. It has the same mark as the one he still wears. He holds one against the other, and it is the same iron: so they have children there.
  bell: {
    len: 8.4,
    shots: [{ at: 0, pic: 'bell-iron', drift: -1, play: [goes(0, S['bell-iron'].hangs, 10), once(2.8, S['bell-iron'].taps, S['bell-iron'].waits, FILM, 10)] }],
    notes: [
      { at: .05, space: .3, loop: 'sea', level: .25, fade: 1 }, { at: .3, loop: 'wind', level: .2, fade: 1 }, { at: .5, cue: 'under', level: 1.1 }, { at: .9, cue: 'gchain', level: .5 },
      { at: 3.1, loop: 'sea', level: 0, fade: .8 }, { at: 3.1, loop: 'wind', level: 0, fade: .8 }, { at: 3.4, loop: 'heart', level: .9, fade: .6 }, { at: 5.6, cue: 'gchain', level: .4, pitch: .8 }, { at: 7.2, loop: 'heart', level: 0, fade: .8 },
    ],
    stops: [{ at: 2.8, cue: 'tap', level: 1.2, quake: 1 }],
  },
  // Every gift costs him one of them. First his wife, in the doorway: he took the voice of the bell. She calls them in, as every evening, and in the middle of it nobody stands there any more. The two others have noticed nothing: it is the very same game, drawing for drawing.
  mine1: {
    len: 7,
    shots: [{ at: 0, pic: 'yard', drift: 0, play: [goes(0, S.yard.plays, FILM)] }, { at: ROUND, pic: 'yard1', fade: 1.1, melts: true, drift: 0, play: [goes(ROUND, S.yard1.plays, FILM)] }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .35, fade: .6 }, { at: .1, tune: 'once', fade: .05 }, ...game(0), { at: 2.95, voice: 'wife_in' }, { at: ROUND + .05, hush: true }, { at: ROUND + .06, tune: '', fade: .08 }, ...game(ROUND, .5), { at: 6.1, loop: 'sea', level: 0, fade: .8 }],
  },
  // Then the evenings in the yard: he took Morrow's chain.
  mine2: {
    len: 7,
    shots: [{ at: 0, pic: 'yard1', drift: 0, play: [goes(0, S.yard1.plays, FILM)] }, { at: ROUND, pic: 'yard2', fade: 1.1, melts: true, drift: 0, play: [goes(ROUND, S.yard2.plays, FILM)] }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .35, fade: .6 }, ...game(0), { at: 2.7, voice: 'girl_again' }, { at: ROUND + .05, hush: true }, ...hands(ROUND), { at: 6.1, loop: 'sea', level: 0, fade: .8 }],
  },
  // And then her. Nobody says a word this time, because nobody is left there who would know it. His hand still hangs in the air, and then it sinks.
  mine3: {
    len: 10.2,
    shots: [{ at: 0, pic: 'yard2', drift: 0, play: [goes(0, S.yard2.plays, FILM)] }, { at: ROUND, pic: 'yard3', fade: 2.4, melts: true, drift: 0, play: [once(ROUND, S.yard3.lowers, S.yard3.bowed, FILM, 10)] }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .35, fade: .6 }, ...hands(0), { at: 3.4, voice: 'girl_papa' }, { at: ROUND + .1, hush: true }, { at: 8.8, loop: 'sea', level: 0, fade: 1.2 }],
  },
  // The prison in the sea. He goes back in by himself.
  gaol: {
    len: 6.6,
    shots: [{ at: 0, pic: 'gaol-far', drift: -1, play: [goes(0, S['gaol-far'].waves, FILM)] }],
    notes: [
      { at: .05, space: .12, loop: 'sea', level: 1.1, fade: .6 }, { at: .05, loop: 'wind', level: 1.2, fade: .6 }, { at: 1.6, cue: 'thunder', level: .8, pan: -.4 }, { at: 2.3, tune: 'looms', fade: .01 }, { at: 3, cue: 'gchain', level: .7, pan: .4 }, { at: 5.1, cue: 'thunder', level: .5, pan: .5 },
      { at: 5.6, loop: 'sea', level: .8, fade: .8 }, { at: 5.6, loop: 'wind', level: .5, fade: .8 },
    ],
  },
  // He did not. In the black water somebody stands behind him.
  slain: {
    len: 7.4,
    shots: [{ at: 0, pic: 'gaol-mirror', drift: 1, play: [goes(0, S['gaol-mirror'].alone, 10), once(1.6, S['gaol-mirror'].comes, S['gaol-mirror'].there, FILM, 8)] }],
    notes: [
      { at: .05, space: .26, loop: 'gaol', level: .2, fade: 1.5 }, { at: .1, loop: 'lap', level: .5, fade: 1 }, { at: .3, loop: 'void', level: .9, fade: 1.4 }, { at: .8, cue: 'mdrip', level: 1.4, pan: .3 }, { at: 2.2, voice: 'demon_good' }, { at: 5.6, cue: 'sob', level: .5, pan: -.6 }, { at: 6.4, loop: 'void', level: 0, fade: 1 },
    ],
  },
  // Out of the prison. Far out, where the sea ends, a tower burns.
  tower: {
    len: 6.4,
    shots: [{ at: 0, pic: 'gaol-tower', drift: -1, play: [goes(0, S['gaol-tower'].burns, FILM)] }],
    notes: [
      { at: .05, space: .1, loop: 'gaol', level: 0, fade: 1.5 }, { at: .05, loop: 'sea', level: 1, fade: 1.2 }, { at: .05, loop: 'wind', level: 1, fade: 1.2 }, { at: .4, tune: 'drift', fade: 2 }, { at: 2.2, cue: 'thunder', level: .6, pan: .5 }, { at: 3.4, cue: 'vcount', level: .3, pan: .5 }, { at: 4.1, cue: 'vcount', level: .3, pan: .5, pitch: 1.18 }, { at: 5.6, cue: 'thunder', level: .8, pan: .4 },
    ],
  },
  // He kept a plate of iron for everyone who was ever brought here. This one has the hand of a child in it. He shows it, he lets it sink, and nobody says a word.
  plate: {
    len: 6.4,
    shots: [{ at: 0, pic: 'forge-plate', drift: -1, play: [once(0, S['forge-plate'].shows, S['forge-plate'].looks, 20), once(3.6, S['forge-plate'].lowers, S['forge-plate'].waits, 16, 8)] }],
    notes: [
      { at: .05, space: .28, loop: 'forge', level: .7, fade: 1 }, { at: .3, cue: 'vstep', level: .8 }, { at: .8, cue: 'hchain', level: .4, pan: -.4 }, { at: 1.6, loop: 'forge', level: .2, fade: 1 }, { at: 1.8, loop: 'heart', level: .9, fade: .5 }, { at: 3.65, cue: 'gdrag', level: .5 }, { at: 5.6, loop: 'heart', level: 0, fade: .4 },
    ],
  },
  // Down there it is quiet. He could stay. Something bends over him, and it has other plans.
  // The door breaks again as it did then (raid), and with the same sounds. He lies under it and waits, and where somebody came running and cried out there is a hole now, and it is quiet in it. Nobody comes.
  sinks: {
    len: FALLS + 8.4,
    shots: [
      { at: 0, pic: 'deep-sink', drift: -1, play: [once(0, S['deep-sink'].sinks, undefined, 20)] }, { at: FALLS, pic: 'raid-door', drift: 0, play: [once(FALLS, S['raid-door'].breaks), once(FALLS + RAID.down - RAID.breaks, S['raid-door'].falls)] },
      { at: FALLS + NOBODY, pic: 'raid-alone', drift: 0, play: [goes(FALLS + NOBODY, S['raid-alone'].lies, 10)] }, { at: FALLS + NOBODY + 1.4, pic: 'raid-alone', living: ['drains'], drift: 0, play: [goes(FALLS + NOBODY + 1.4, S['raid-alone'].lies, 10)] },
    ],
    notes: [
      { at: .05, space: .3, loop: 'flood', level: 0, fade: .4 }, { at: .05, loop: 'forge', level: 0, fade: .4 }, { at: .05, loop: 'abyss', level: 1.1, fade: 1.5 }, { at: .4, cue: 'under', level: 1.1 }, { at: 1.2, loop: 'heart', level: .7, fade: .5 },
      { at: FALLS - .6, cue: 'toll', level: .4, pan: .3 }, { at: FALLS, loop: 'abyss', level: .12, fade: .2 },
      { at: FALLS + .1, space: .12, cue: 'doorbreak', quake: 10 }, { at: FALLS + .1, loop: 'blaze', level: .9, fade: .1 }, { at: FALLS + .5, cue: 'body', quake: 7 }, { at: FALLS + .62, cue: 'plank', level: .8, pitch: .8 }, { at: FALLS + 1.1, cue: 'gurgle', pan: .3 }, { at: FALLS + NOBODY - .02, cue: 'body', level: .8, quake: 4 },
      { at: FALLS + NOBODY + .1, loop: 'blaze', level: 0, fade: .12 }, { at: FALLS + NOBODY + 1.3, cue: 'lure', level: .8 }, { at: FALLS + NOBODY + 1.3, loop: 'abyss', level: .9, fade: .4 },
      { at: FALLS + 7.2, loop: 'abyss', level: 0, fade: .8 }, { at: FALLS + 7.2, loop: 'blaze', level: .5, fade: .9 },
    ],
  },
  // And with it that night, up to the last thing he felt of her. Every press holds on a little longer (main.ts, GRIP). He never holds on for good.
  slip: {
    len: 90,
    shots: [{ at: 0, pic: 'raid-shore', living: ['grip'], drift: 0 }],
    notes: [{ at: .05, space: .12, loop: 'sea', level: .8, fade: .6 }, { at: .05, loop: 'blaze', level: .35, fade: .6 }, { at: .1, loop: 'heart', level: .9, fade: .3 }, { at: .1, loop: 'many', level: 0, fade: 1 }],
  },
  // Down here somebody has been waiting for him. It has the last thing he still has of her in its hand already, and it offers to take away how much it hurts. This one he keeps.
  deep: {
    len: 18.4,
    shots: [
      { at: 0, pic: 'deep-being', drift: 0, play: [goes(0, S['deep-being'].empty, 8), once(1.2, S['deep-being'].comes, S['deep-being'].there, FILM, 8)] },
      { at: 9.42, pic: 'deep-rises', drift: 0, play: [once(9.42, S['deep-rises'].rises, S['deep-rises'].kneels, FILM, 8)] },
      { at: 13, pic: 'deep-hilt', fade: .25, drift: 0, play: [once(13, S['deep-hilt'].nears, S['deep-hilt'].hovers, 12, 10), once(14.6, S['deep-hilt'].takes, S['deep-hilt'].glows)] },
    ],
    notes: [
      { at: .05, space: .3, loop: 'abyss', level: 1.1, fade: 1.2 }, { at: .05, loop: 'heart', level: 0, fade: 1.6 }, { at: .05, loop: 'blaze', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: 0, fade: 1 },
      { at: .6, cue: 'deep' }, { at: 1, loop: 'void', level: .8, fade: 1.6 }, { at: 1.4, quake: 3 }, { at: 2.6, voice: 'demon_night' },
      { at: 9.42, loop: 'void', level: .1, fade: .3 }, { at: 9.42, loop: 'heart', level: .8, fade: .5 }, { at: 12, loop: 'void', level: 0, fade: 1 }, { at: 13, loop: 'heart', level: 1, fade: .3 }, { at: 15.5, cue: 'eglow', quake: 9 }, { at: 16.6, cue: 'gurgle', level: .7 },
    ],
    // First he says no, and gets up. Then his hand closes around the hilt, by itself no more than anything else does.
    stops: [{ at: 9.4, voice: 'papa_mine', cue: 'under', quake: 5 }, { at: 14.6, cue: 'gcatch', quake: 3 }],
  },
  // She gave everything to find him. And then she had. There is nothing in the water but her own hand.
  found: {
    len: 11.6,
    shots: [{ at: 0, pic: 'storm-found', fade: 1, drift: -1, play: [once(0, S['storm-found'].touches, S['storm-found'].holds, 12, 6), once(7.8, S['storm-found'].weeps, S['storm-found'].wept, 20, 6)] }],
    notes: [
      { at: .05, space: .2, loop: 'gale', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: .5, fade: 1.5 }, { at: .6, loop: 'lap', level: .9, fade: 1.5 }, { at: 1.2, cue: 'yhum', level: .7, pan: -.2 }, { at: 1.3, cue: 'odrip', level: .5, pan: -.1 }, { at: 4, voice: 'veyra_knew' }, { at: 8.4, cue: 'odrip', level: .4, pan: -.1 }, { at: 9.4, cue: 'sob', level: .4, pan: -.1 },
    ],
  },
  // The way home. It is quiet there, and it stays quiet for the rest of his life.
  hollow: {
    len: 14.6,
    shots: [{ at: 0, pic: 'storm-home', fade: 2, drift: 1, play: [goes(0, S['storm-home'].sits, 14), once(8.4, S['storm-home'].looks, S['storm-home'].waits, 16, 6)] }],
    notes: [
      { at: .05, space: .06, loop: 'gale', level: 0, fade: 1.5 }, { at: .05, loop: 'lap', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: .12, fade: 2 }, { at: .4, loop: 'wind', level: .25, fade: 3 }, { at: 3, cue: 'creak', level: .6, pan: .3 }, { at: 8.2, cue: 'creak', level: .4, pan: -.4 }, { at: 12.7, cue: 'thunder', quake: 5 }, { at: 12.75, loop: 'gale', level: 1, fade: .4 },
    ],
  },
  // No wind at all. The boy has seen it first: a small light out on the water. Something very large lies underneath it.
  calm: {
    len: 10.6,
    shots: [{ at: 0, pic: 'storm-calm', fade: 1.6, drift: 0, play: [goes(0, S['storm-calm'].glows, FILM)] }, { at: 7, pic: 'storm-rises', drift: 0, play: [once(7, S['storm-rises'].rises)] }],
    notes: [
      { at: .05, space: .3, loop: 'gale', level: 0, fade: 1.5 }, { at: .05, loop: 'sea', level: .35, fade: 2 }, { at: .6, tune: 'shore', fade: 2 }, { at: 1.4, cue: 'under', level: .7 }, { at: 7.2, cue: 'deep', level: 1, quake: 3 }, { at: 7.6, tune: '', fade: 1.6 },
    ],
  },
  // Behind all that hair somebody very small is asleep. The boy sees it from his boat. The man with the sword sees it too, and it tells him nothing.
  her: {
    len: 6,
    shots: [{ at: 0, pic: 'sea-her', fade: 1.2, drift: 1, play: [goes(0, S['sea-her'].hangs, FILM)] }],
    notes: [
      { at: .05, space: .3, loop: 'stillsea', level: .5, fade: 1.5 }, { at: 1.9, cue: 'boygasp', level: .8, pan: -.7 }, { at: 3, cue: 'odrip', level: .5, pan: .4 },
    ],
  },
  // It has to give back what he paid with, and it all comes home in the order in which it went. What was cut off in the middle of a word (mine) is said to its end.
  back: {
    len: 16.4,
    shots: [
      { at: 0, pic: 'yard3', fade: .8, drift: 0, play: [once(0, S.yard3.lifts)] }, { at: 2.4, pic: 'yard2', fade: 1.6, melts: true, drift: 0, play: [goes(2.4, S.yard2.plays, FILM)] },
      { at: 2.4 + ROUND, pic: 'yard1', fade: 1.4, melts: true, drift: 0, play: [goes(2.4 + ROUND, S.yard1.plays, FILM)] }, { at: 2.4 + ROUND * 2, pic: 'yard', fade: 1.4, melts: true, drift: 0, play: [goes(2.4 + ROUND * 2, S.yard.plays, FILM)] },
    ],
    notes: [
      { at: .05, space: .06, loop: 'stillsea', level: 0, fade: .6 }, { at: .05, loop: 'sea', level: .3, fade: .6 }, { at: .1, loop: 'evening', level: .85, fade: .8 }, ...hands(2.4), { at: 4.4, voice: 'girl_papa' },
      ...game(2.4 + ROUND), { at: 8.6, voice: 'girl_again' }, ...game(2.4 + ROUND * 2), { at: 12.6, voice: 'wife_in' },
      { at: 15.2, hush: true }, { at: 15.2, loop: 'evening', level: 0, fade: .25 }, { at: 15.2, loop: 'sea', level: 0, fade: .25 },
    ],
  },
  // He holds her. And then it comes for what belongs to it: not him, he has paid and paid again. Her.
  hold: {
    len: 17.6 + GROWN,
    shots: [
      { at: 0, pic: 'sea-hold', fade: 1.4, drift: 1, play: [goes(0, S['sea-hold'].stands), once(10.4, S['sea-hold'].closer, S['sea-hold'].held, 20, 10)] },
      { at: 9.4 + GROWN, pic: 'sea-claim', drift: 0, play: [once(9.4 + GROWN, S['sea-claim'].comes)] }, { at: 13.26 + GROWN, pic: 'sea-pulls', drift: 0, play: [once(13.26 + GROWN, S['sea-pulls'].pulls)] },
    ],
    notes: [
      { at: .05, space: .26, loop: 'stillsea', level: .5, fade: 2 }, { at: 1.4, voice: 'papa_here' }, { at: 5.9, voice: 'girl_grow2' }, { at: 8.7, voice: 'papa_much2' }, { at: 5.9 + GROWN, cue: 'sob', level: .35, pan: -.1 }, { at: 7.6 + GROWN, cue: 'deep', level: .9, quake: 4 }, { at: 8.6 + GROWN, loop: 'stillsea', level: 0, fade: .7 }, { at: 9.2 + GROWN, loop: 'void', level: .8, fade: .6 },
      { at: 9.4 + GROWN, space: .42, cue: 'seaplunge', level: .9, quake: 7 }, { at: 9.5 + GROWN, loop: 'abyss', level: .8, fade: .5 }, { at: 9.9 + GROWN, voice: 'demon_mine' }, { at: 9.4 + GROWN + CLAIM.at, cue: 'seagrab', level: 1, quake: 13 }, { at: 9.5 + GROWN + CLAIM.at, cue: 'oclaw', level: .8 }, { at: 9.9 + GROWN + CLAIM.at, voice: 'girl_papa' }, { at: 14.5 + GROWN, cue: 'under', level: .9, quake: 3 },
    ],
  },
  // As on that night somebody pulls at her. As on that night her hand is in his, and as on that night he presses it. This time it doesn't slip. So it has to let go, and gets neither of them; and nobody has anything left that would carry them up. Two hearts, and after a while it is one. What she said when his stone had gone down after hers (cove.ts) he hears once more.
  sink: {
    len: 25.2,
    shots: [
      { at: 0, pic: 'sea-clasp', fade: .5, drift: 0, play: [once(0, S['sea-clasp'].drifts, S['sea-clasp'].touch, 8, 5), once(CLASP.at, S['sea-clasp'].closes, S['sea-clasp'].held, FILM, 8)] },
      { at: 7.4, pic: 'sea-sink', fade: 1.6, drift: 0, play: [goes(7.4, S['sea-sink'].held, 10), once(7.4 + LETS.from, S['sea-sink'].opens)] },
      { at: 13.1, pic: 'sea-leave', drift: 0, play: [once(13.1, S['sea-leave'].leaves)] }, { at: 17.14, pic: 'sea-sways', drift: 0, play: [goes(17.14, S['sea-sways'].sways, FILM)] }, { at: 21.18, pic: 'sea-dark', drift: 0, play: [once(21.18, S['sea-dark'].sinks)] },
    ],
    notes: [
      { at: .05, space: .42, loop: 'abyss', level: .8, fade: .4 }, { at: .05, loop: 'void', level: .7, fade: .4 }, { at: .6, cue: 'gurgle', level: .7 }, { at: 2.4, cue: 'seagrab', level: .6, quake: 4 },
      { at: 4.3, loop: 'void', level: .3, fade: .5 }, { at: 7.4 + LETS.from, cue: 'under', level: .9, quake: 4 }, { at: 7.4 + LETS.open, loop: 'void', level: 0, fade: 1.6 }, { at: 8.6, loop: 'abyss', level: .5, fade: 2 }, ...hearts(6.6), { at: 17, loop: 'abyss', level: .16, fade: 4 }, { at: 19.95, voice: 'girl_alone', ghost: true }, { at: 22.4, loop: 'abyss', level: 0, fade: 2 },
    ],
    stops: [{ at: CLASP.at, cue: 'phuddle', quake: 5, while: { every: 1.1, notes: [{ at: .05, cue: 'beat', level: .9 }, { at: .6, cue: 'cloth', level: .5, quake: 2 }] } }],
  },
  // The last to be left is the one whom nobody has ever asked for his name. He hums it as he has learned it, first from her and then from both of them. Nobody is there any more to end it. What is left of a wooden sword sticks in his belt.
  dawn: {
    len: 24.6,
    shots: [{ at: 0, pic: 'dawn', fade: 2.6, drift: 0, play: [goes(0, S.dawn.holds, 10), once(14.6, S.dawn.floats, S.dawn.far, 14, 8)] }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .32, fade: 2.5 }, { at: 2.6, cue: 'creak', level: .5, pan: -.4 }, { at: 4.2, voice: 'boy_most' }, { at: 20.4, loop: 'sea', level: 0, fade: 4 }],
    stops: [{ at: 14.6, voice: 'boy_last', cue: 'wade' }],
  },
  // What has fought him all this time is open, and somebody sleeps in it as one sleeps at home. The child in his arms is his own. So it seems.
  asleep: {
    len: 3.1, cuts: true, shots: [{ at: 0, pic: 'heart', drift: 0, play: [goes(0, S.heart.sleeps, 8)] }],
    notes: [{ at: .02, space: .3, loop: 'heart', level: .5, fade: .3 }, { at: .02, loop: 'breath', level: .8, fade: .3 }, { at: .02, loop: 'stillsea', level: .2, fade: .3 }],
  },
  // He strikes. Whoever sits there wakes up and looks at him. Then the light that was behind him is gone, and nobody was ever in his arms.
  woke: {
    len: 4.6, cuts: true, shots: [{ at: 0, pic: 'heart', drift: 0, play: [once(0, S.heart.wakes, S.heart.sees, 12, 10), once(WAKES.dies, S.heart.dies, S.heart.gone, 13, 6)] }],
    notes: [{ at: .02, space: .3, loop: 'heart', level: .9, fade: .1 }, { at: .02, loop: 'breath', level: 0, fade: .05 }, { at: .02, loop: 'stillsea', level: 0, fade: .1 }, { at: .1, cue: 'pgasp', level: 1, pitch: .92 }, { at: WAKES.dies, loop: 'heart', level: 0, fade: .9 }, { at: WAKES.dies, cue: 'eend', level: .8 }, { at: WAKES.dies + 1.3, cue: 'cloth', level: .6 }],
  },
  // An arm's length, and then none. She has waited for him. He stands there as one stands with a strange child on one's arm. After a while he holds her all the same.
  embrace: {
    len: 6.6, cuts: true, shots: [{ at: 0, pic: 'sea-hold', drift: 1, play: [goes(0, S['sea-hold'].stands), once(3.1, S['sea-hold'].closer, S['sea-hold'].held, 22, 10)] }],
    notes: [{ at: .02, space: .26, loop: 'stillsea', level: .4, fade: .5 }, { at: .5, voice: 'girl_came' }, { at: 2.4, voice: 'papa_breathe' }, { at: 3.3, cue: 'cloth', level: .6 }, { at: 5.6, cue: 'deep', level: .45 }],
  },
  // Something has him by the legs, and she has him by the hand. She doesn't let go. As long as he holds on, she goes down with him.
  parts: {
    len: LETGO.late, cuts: true, shots: [{ at: 0, pic: 'sea-parts', drift: 0, play: [goes(0, S['sea-parts'].held, 10)] }],
    notes: [
      { at: .02, space: .42, loop: 'abyss', level: .8, fade: .1 }, { at: .02, loop: 'heart', level: .7, fade: .3 }, { at: .02, loop: 'stillsea', level: 0, fade: .1 }, { at: .1, cue: 'seaplunge', level: .9, quake: 6 }, { at: 1.2, cue: 'gurgle', level: .6 }, { at: 2.7, voice: 'girl_papa', ghost: true },
      { at: 4.2, cue: 'seagrab', level: .6, quake: 4 }, { at: 6.4, cue: 'gurgle', level: .7 }, { at: 7.6, cue: 'seagrab', level: .8, quake: 6 }, { at: 9, loop: 'heart', level: 1, fade: 1 }, { at: 10.2, cue: 'seagrab', level: .9, quake: 7 }, { at: 11.4, cue: 'gurgle', level: .8 }, { at: 12.4, cue: 'under', level: .9, quake: 5 },
    ],
  },
  // He hasn't let go of her. So it has both of them, and nobody has anything from that.
  both: {
    len: 5, cuts: true, shots: [{ at: 0, pic: 'sea-dark', drift: 0, play: [once(0, S['sea-dark'].sinks)] }],
    notes: [{ at: .02, loop: 'abyss', level: .5, fade: .3 }, { at: .02, loop: 'heart', level: .4, fade: 1 }, { at: 2.2, loop: 'heart', level: 0, fade: 1.6 }, { at: 3.4, loop: 'abyss', level: 0, fade: 1.2 }],
  },
  // It is his hand that opens. Hers doesn't understand it for a moment.
  lets: {
    len: 8.8, cuts: true, shots: [{ at: 0, pic: 'sea-parts', drift: 0, play: [once(0, S['sea-parts'].opens), once(2.42, S['sea-parts'].parts, undefined, 12), once(5, S['sea-parts'].leaves, S['sea-parts'].gone, 12, 8)] }],
    notes: [{ at: .02, loop: 'heart', level: .35, fade: .6 }, { at: .02, loop: 'abyss', level: .5, fade: 1.4 }, { at: .3, cue: 'cloth', level: .4 }, { at: 2.3, loop: 'heart', level: 0, fade: 1.4 }, { at: 2.5, cue: 'gurgle', level: .4 }, { at: 5.1, cue: 'under', level: .55 }, { at: 6.6, loop: 'abyss', level: .15, fade: 1.4 }],
  },
  // Down there it is quiet. It has him, and it gives him back what he has paid with: she stands in the yard again, the stick is in her hand again, it is evening again. He knows now whom he has let go of. Then it closes around him.
  takes: {
    len: 14.4,
    shots: [
      { at: 0, pic: 'deep-sink', drift: 0, play: [once(0, S['deep-sink'].sinks)] }, { at: HIS.back, pic: 'yard3', drift: 0, play: [once(HIS.back, S.yard3.lifts)] }, { at: HIS.back + HIS.every, pic: 'yard2', fade: .6, melts: true, drift: 0, play: [goes(HIS.back + HIS.every, S.yard2.plays, FILM)] },
      { at: HIS.back + HIS.every * 2, pic: 'yard1', fade: .6, melts: true, drift: 0, play: [goes(HIS.back + HIS.every * 2, S.yard1.plays, FILM)] }, { at: HIS.whole, pic: 'yard', fade: .6, melts: true, drift: 0, play: [goes(HIS.whole, S.yard.plays, FILM)] },
      { at: HIS.sits, pic: 'heart', drift: 0, play: [goes(HIS.sits, S.heart.him, 8)] },
    ],
    notes: [
      { at: .02, space: .42, loop: 'abyss', level: .5, fade: .5 }, { at: 1.9, voice: 'demon_mine' }, { at: 3.6, loop: 'abyss', level: 0, fade: .8 }, { at: HIS.back, space: .08, loop: 'sea', level: .25, fade: .8 }, { at: HIS.back + .1, loop: 'evening', level: .85, fade: 1.2 },
      ...game(HIS.whole), { at: HIS.whole + 1.9, voice: 'girl_again' }, { at: HIS.sits, hush: true }, { at: HIS.sits, loop: 'evening', level: 0, fade: .1 }, { at: HIS.sits, loop: 'sea', level: 0, fade: .1 }, { at: HIS.sits, space: .3, loop: 'breath', level: .8, fade: .4 }, { at: HIS.sits, loop: 'heart', level: .5, fade: .6 }, { at: 13.2, loop: 'breath', level: 0, fade: 1 }, { at: 13.2, loop: 'heart', level: 0, fade: 1 },
    ],
  },
  // She waits: at dawn, in the rain, at night. Only his sword comes back, and that is the morning one has seen since the title, with its song. The marks beside the door go on climbing without him, each in the light of another season, and the hand that cuts them grows with them. Then it takes the sword down.
  grows: {
    len: YEARS.goes + 2.9, cuts: true, wide: 14,
    shots: [
      { at: 0, pic: 'shore', fade: 1.4, drift: 0, play: [goes(0, S.shore.waits, 8.5)] }, { at: YEARS.rains, pic: 'shore', drift: 0, play: [goes(YEARS.rains, S.shore.rains, 11.4)] }, { at: YEARS.nights, pic: 'shore', drift: 0, play: [goes(YEARS.nights, S.shore.nights, 11.4)] },
      { at: YEARS.stands, pic: 'shore', drift: 0, play: [goes(YEARS.stands, S.shore.stands, 11.4)] }, { at: YEARS.hangs, pic: 'door', drift: 0, play: [goes(YEARS.hangs, S.door.small, 11.4)] }, { at: YEARS.climbs, pic: 'door', drift: 0, play: [once(YEARS.climbs, S.door.climbs, undefined, CUTS)] },
      { at: YEARS.takes, pic: 'door', drift: 0, play: [once(YEARS.takes, S.door.takes, undefined, CUTS)] }, { at: YEARS.goes, pic: 'door', drift: 0, play: [goes(YEARS.goes, S.door.opens, 10)] },
    ],
    notes: [
      { at: 0, tune: 'grown' }, { at: .02, space: .06, loop: 'sea', level: .42, fade: 1.2 }, { at: YEARS.rains, loop: 'rain', level: .85, fade: .05 }, { at: YEARS.rains, loop: 'sea', level: .2, fade: .1 }, { at: YEARS.nights, loop: 'rain', level: 0, fade: .1 }, { at: YEARS.nights, loop: 'sea', level: .3, fade: .1 }, { at: YEARS.stands, loop: 'sea', level: .46, fade: .1 },
      { at: YEARS.hangs, space: .12, loop: 'sea', level: 0, fade: .08 }, { at: YEARS.hangs, loop: 'hearth', level: .4, fade: .1 }, ...MARKS.map((n, k): Note => ({ at: YEARS.climbs + (MARKS.slice(0, k).reduce((a, b) => a + b, 0) + (k ? 0 : 1)) / CUTS, cue: 'scratch', level: k ? .74 - k * .02 : .9, pitch: 1.12 - k * .022, pan: -.2 })), { at: YEARS.takes, loop: 'hearth', level: 0, fade: .1 }, { at: YEARS.takes + .08, cue: 'cloth', level: .8, pan: .4 },
      { at: YEARS.takes + 6 / CUTS, tune: '', fade: .05 }, { at: YEARS.takes + 6 / CUTS, cue: 'uclank', level: .85, pitch: .8, quake: 5 }, { at: YEARS.takes + 14 / CUTS, cue: 'ydraw', level: 1.2, pitch: .9 }, { at: YEARS.takes + 16 / CUTS, cue: 'uswing', level: .7, pitch: .8 }, { at: YEARS.goes, space: .06, loop: 'sea', level: .5, fade: .06 }, { at: YEARS.goes, loop: 'gale', level: .28, fade: .5 }, { at: YEARS.goes + .7, cue: 'creak', level: .5, pan: -.5 },
    ],
  },
  // Both of them have waded home. Nobody has killed him, and so nobody has to go down there and take his place: he is an old man who dies at his own door, early in the morning. Nobody says so, and nobody weeps. The first key of the story is the last one, and it does what it did for him all along: it lets him breathe.
  morning: {
    len: MORN.ends, opens: true,
    shots: [
      { at: 0, pic: 'morn-door', fade: 2.2, drift: 0, play: [goes(0, S['morn-door'].stands), once(MORN.turns, S['morn-door'].turns, undefined, 12)] },
      { at: MORN.marks, pic: 'morn-post', drift: 0, play: [once(MORN.marks, S['morn-post'].climbs, S['morn-post'].stays, 4 / NOTE, 6)] }, { at: MORN.cuts, pic: 'morn-meas', drift: 0, play: [once(MORN.cuts, S['morn-meas'].cuts, undefined, 12)] },
      { at: MORN.step, pic: 'morn-step', drift: 0, play: [goes(MORN.step, S['morn-step'].idle0), once(MORN.breaths[0], S['morn-step'].breath1, S['morn-step'].idle1, 12), once(MORN.breaths[1], S['morn-step'].breath2, S['morn-step'].idle2, 12), once(MORN.breaths[2], S['morn-step'].breath3, S['morn-step'].idle3, 12)] },
      { at: MORN.breaths[3] + .02, pic: 'morn-sun', drift: 0, play: [once(MORN.breaths[3] + .02, S['morn-sun'].last, S['morn-sun'].quiet, 12), once(MORN.sun - 1.1, S['morn-sun'].rises, S['morn-sun'].shines, 17.6)] },
      { at: MORN.shore, pic: 'morn-sea', drift: 0, play: [once(MORN.shore, S['morn-sea'].throws, undefined, 12)] }, { at: MORN.post, pic: 'morn-meas', drift: 0, play: [once(MORN.post, S['morn-meas'].again, undefined, 12)] },
      { at: MORN.child, pic: 'title-dawn', drift: 0, play: [goes(MORN.child, S['title-dawn'].shines, FILM)] },
    ],
    notes: [
      { at: .02, space: .14, loop: 'sea', level: .24, fade: 1.6 }, { at: .02, loop: 'stillsea', level: 0, fade: 1 }, { at: .1, cue: 'latch', level: .8, pan: -.2 }, { at: .5, cue: 'creak', level: .5, pan: -.3 }, { at: 1.9, cue: 'mdrip', level: .6, pan: .1 }, { at: 3.1, cue: 'mdrip', level: .45, pan: -.1 }, { at: MORN.turns + .3, cue: 'cloth', level: .5 }, { at: 4.5, cue: 'mdrip', level: .5 },
      { at: MORN.marks, tune: 'once' }, { at: MORN.marks, space: .06, loop: 'sea', level: .13, fade: .1 }, { at: MORN.says, voice: 'papa_much2' },
      { at: MORN.cuts, loop: 'sea', level: .2, fade: .1 }, { at: MORN.cuts + .35, cue: 'cloth', level: .5, pitch: .9, pan: -.2 }, { at: MORN.cuts + 1.25, cue: 'cloth', level: .3, pan: .1 }, { at: MORN.cuts + 1.98, cue: 'scratch', level: .55, pitch: .94, pan: -.2 }, { at: MORN.cuts + 2.54, cue: 'scratch', level: .7, pitch: .9, pan: -.2 }, { at: MORN.cuts + 3.2, cue: 'cloth', level: .35, pan: .4 },
      { at: MORN.step, space: .03, loop: 'sea', level: .5, fade: .1 }, { at: MORN.step, loop: 'wind', level: .14, fade: .4 }, { at: MORN.breaths[2] + 1.6, cue: 'birds', level: .14, pan: .6 },
      { at: MORN.none, loop: 'sea', level: .2, fade: 1.2 }, { at: MORN.none, loop: 'wind', level: 0, fade: 1 },
      { at: MORN.sun, tune: 'morn' }, { at: MORN.sun, loop: 'sea', level: .5, fade: 1.6 }, { at: MORN.sun + .9, cue: 'birds', level: .3, pan: .5 },
      { at: MORN.shore, space: .02, loop: 'sea', level: .75, fade: .08 }, { at: MORN.shore, loop: 'wind', level: .25, fade: .3 }, { at: MORN.shore + .55, cue: 'cloth', level: .4, pan: .4 }, { at: MORN.throws - .74, cue: 'cloth', level: .6, pan: .5 }, { at: MORN.throws - .3, cue: 'dash', level: .5, pitch: .8, pan: .3 }, { at: MORN.throws - .02, cue: 'uswing', level: 1, pitch: .9, pan: .2 }, { at: MORN.throws + .15, cue: 'mdrift', level: .5, pan: -.2 },
      { at: MORN.falls, cue: 'lsplash', level: .75, pan: -.4 }, { at: MORN.falls, cue: 'plop', level: .55, pitch: .6, pan: -.4 },
      { at: MORN.post, space: .06, loop: 'sea', level: .2, fade: .06 }, { at: MORN.post, loop: 'wind', level: 0, fade: .1 }, { at: MORN.post + .05, cue: 'scratch', level: .8, pitch: 1.1, pan: -.2 }, { at: MORN.post + .85, cue: 'cloth', level: .3, pan: .4 }, { at: MORN.post + 1.3, cue: 'giggle', level: .5, pitch: 1.12, pan: -.1 },
      { at: MORN.child, space: .1, loop: 'sea', level: .5, fade: .08 },
    ],
    stops: [...BREATHS.map(([level, pitch], i): Stop => ({ at: MORN.breaths[i], cue: 'voice_papa_breathe', level, pitch, patience: 3.4 })), { at: MORN.none, nothing: 1.3, patience: 5 }],
  },
  // The last fight, the other way round (turned.ts). He has her in his fist, and what he sees is a girl of six who hits him with a stick. Once more, she says. The second time it is a sword.
  twig: {
    len: 4.28, cuts: true, shots: [{ at: 0, pic: 'yard', drift: 0, play: [once(0, S.yard.again)] }],
    notes: [...ROOM, { at: .4, cue: 'clack', level: .6 }, { at: .58, cue: 'cloth' }, { at: .78, cue: 'giggle', level: .9 }, { at: 1.4, voice: 'girl_again' }, { at: 1.7, cue: 'clack', level: .7 }, { at: 2.87, cue: 'clack', level: .9 }, { at: 3.16, cue: 'clack', pitch: 1.06 }],
  },
  // His hand is open, and low. That is how he always held it out to her.
  palm: { len: 3.2, cuts: true, shots: [{ at: 0, pic: 'yard2', drift: 0, play: [once(0, S.yard2.asks, undefined, 16)] }], notes: [...ROOM, { at: .1, cue: 'cloth', level: .5 }, { at: 2.55, cue: 'cloth', level: .7 }] },
  // She is as tall as he is. He holds her as if she weren't.
  arms: {
    len: 6.6, cuts: true, shots: [{ at: 0, pic: 'sea-hold', drift: 1, play: [goes(0, S['sea-hold'].stands), once(1.2, S['sea-hold'].closer, S['sea-hold'].held, 20, 10)] }],
    notes: [{ at: .02, space: .26, loop: 'homeward', level: .8, fade: 1.6 }, { at: 1.3, cue: 'cloth', level: .5 }, { at: 2.4, cue: 'sob', level: .35, pan: -.1 }],
  },
};
for (const t of Object.values(TALES)) t.notes.sort((a, b) => a.at - b.at);
/** Every film any tale needs, in the order of the story. His wall is one drawing, and is scratched while one looks on (paint.ts). */
export const FILMS = [...new Set(Object.values(TALES).flatMap(t => t.shots.filter(s => s.play || s.living?.includes('grip')).map(s => s.pic)))];
/** Which tale follows at once on another, so that its first film is there in time. */
export const NEXT: Partial<Record<Panel, Panel>> = { slip: 'deep', hold: 'sink', parts: 'lets', lets: 'takes' };
