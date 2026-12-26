// The story told in painted pictures: what is seen and heard, second by second. No words on screen, ever.
// main.ts turns the clock and plays the beats, view.ts paints the shots.
import { STRIPS as S } from './strips';
import { HARP, knocks, note, until } from './tune';

export type Panel = 'yard' | 'home' | 'raid' | 'cell' | 'deal' | 'bell' | 'mine1' | 'mine2' | 'mine3' | 'gaol' | 'wall' | 'slain' | 'tower' | 'plate' | 'sinks' | 'slip' | 'deep' | 'found' | 'hollow' | 'calm' | 'her' | 'back' | 'hold' | 'sink' | 'dawn' | 'loose';

/** What moves inside a picture, besides its slow drift. `drains`: the dark eats it from its edges, until nothing is left. */
export type Living = 'grip' | 'tally' | 'embers' | 'hearth' | 'drip' | 'rain' | 'bubbles' | 'lure' | 'ash' | 'drains';
export interface Shot {
  /** When it starts, in seconds. It stays until the next one. */
  at: number;
  pic: string;
  /** Seconds it takes to fade in over the picture before it. Without it the picture simply cuts in. */
  fade?: number;
  /** It doesn't fade in: it eats its way through the picture before it, in small squares. What is not in it any more is gone. */
  melts?: boolean;
  /** Which way the picture drifts: 1 up, -1 down, 0 not at all. */
  drift?: 1 | -1 | 0;
  living?: Living[];
  /** The drawings on its sheet that move it, one strip after the other. Without it the picture is one drawing. */
  play?: readonly Strip[];
}
/** Drawings in a row, from a moment of the tale on. One that begins where the tale waits for a press (Stop) plays when he has pressed: what he does is drawn. `rate`: drawings a second. `round`: over and over again. */
export interface Strip { at: number; of: readonly number[]; rate?: number; round?: boolean }
/** What goes on all the time: fire, water, breath. And what happens once. */
const goes = (at: number, of: readonly number[], rate = 6): Strip => ({ at, of, rate, round: true }), once = (at: number, of: readonly number[], rate = 12): Strip => ({ at, of, rate });
/** The evening in the yard: the light goes on living, and at these moments the two sticks meet. */
const evening = (pic: 'yard' | 'yard1' | 'yard2' | 'yard3', from: number, meet: readonly number[] = []): Strip[] => { const l = S[pic]; return [goes(from, l.glows), ...meet.flatMap((at, i) => 'meets' in l ? [once(at - .21, l.meets, 14), ...(meet[i + 1] ?? 99) - at < .5 ? [] : [goes(at + .29, l.glows)]] : [])]; };
/** He pulls. The left chain goes, the right one goes, and then all the water in the cell. */
const tears = (from: number, left: number, right: number, all: number): Strip[] => { const l = S['cell-free']; return [goes(from, l.strains, 14), once(left, l.first, 14), ...left + .58 < right ? [goes(left + .58, l.pulls, 14)] : [], once(right, l.second, 14), goes(right + .43, l.gathers, 10), once(all, l.third, 14), goes(all + .64, l.stands, 8)]; };
export interface Note {
  at: number;
  cue?: string; voice?: string; loop?: string;
  /** Loudness of a cue or loop. A loop at 0 dies away. */
  level?: number;
  pan?: number;
  /** How fast a cue is played: a knock with this is a note. */
  pitch?: number;
  /** Seconds a loop takes to reach its loudness. */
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
/** Here the picture waits for a press: his hands, not only his eyes. Several of them in a row are several presses. `while`: what goes on for as long as it waits, over and over. */
export interface Stop extends Note { while?: { every: number; notes: readonly Note[] } }
export interface Tale { len: number; shots: Shot[]; notes: Note[]; stops?: Stop[] }

/** The wall: 36 groups of strokes. The first ones he cuts himself, then they come faster and faster, like years do. */
export const TALLY = { from: 4.2, by: 6, every: .34, to: 11.2, groups: 36 };
export const tallyAt = (i: number) => { const own = TALLY.from + TALLY.by * TALLY.every; return i < TALLY.by ? TALLY.from + i * TALLY.every : own + (TALLY.to - own) * Math.pow((i - TALLY.by + 1) / (TALLY.groups - TALLY.by), .62); };
/** So long one still sees the door shut that evening, with the fire behind it. */
const BREAKS = .9;
/** When he has sunk so far that he sees that door break once more (sinks). */
export const FALLS = 5;
/** The hands under the sea drift apart, and then he gets hold of hers: when, in seconds. */
export const CLASP = { at: 4.2 } as const;
/** What comes up under the two of them, in seconds of its picture: when it is there, when it closes, and when it has closed. */
export const CLAIM = { there: 2.5, at: 2.9, shut: 3.1 } as const;
/** So long it takes until she has asked him what she asked him at the door that evening, and he has given her the same answer. She hasn't grown a day down there; up here she was as large as a hill. */
const GROWN = 5.6;
/** And when it has to open again, because he doesn't let go, and when the dark has it back. */
export const LETS = { from: 2.2, open: 3.1, gone: 6 } as const;
/** Two hearts in the same water, hers quicker and lighter than his. They get slower, and in the end they beat as one, until there is nothing left to hear. */
function hearts(from: number): Note[] {
  const out: Note[] = []; let his = from, gap = 1.02; for (let i = 0; i < 11; i++) { const far = i / 10; out.push({ at: his, cue: 'beat', level: 1.05 - far * .75, pitch: 1 - far * .08 }); if (i < 10) out.push({ at: his + gap * (.5 - .46 * Math.min(1, far * 1.25)), cue: 'beat', level: .5 - far * .3, pitch: 1.34 - far * .3, pan: .3 }); his += gap; gap += .07 + far * .16; } return out;
}
/** The hands hold on until `slip`, then lose each other within `over` seconds. */
export const HANDS = { slip: 6.4, over: 2.2 };

export const TALES: Record<Panel, Tale> = {
  // In the middle of the game with the sticks: all three of them, as he will want to remember it. Nobody has to say that it is a good evening. Every gift takes somebody or something out of this picture (mine).
  yard: {
    len: 4.4, shots: [{ at: 0, pic: 'yard', drift: 0, play: evening('yard', 0, [.35, 1, 1.35]) }],
    notes: [{ at: .35, cue: 'clack', level: .9 }, { at: 1, cue: 'clack', level: .8, pitch: 1.06 }, { at: 1.35, cue: 'clack', level: 1 }, { at: 1.8, voice: 'wife_laugh' }],
  },
  // Her bed. He begins the song, she ends it: he has never got any further than the middle. Then the bell rings, and it is far too late for that.
  home: {
    len: 20.6,
    shots: [{ at: 0, pic: 'home', living: ['hearth'], play: [goes(0, S.home.burns), once(2.2, S.home.lays), goes(3, S.home.hums), once(14.3, S.home.hears, 10), goes(15, S.home.looks)] }],
    notes: [
      { at: .1, space: .06, loop: 'hearth', level: .9, fade: 1 }, { at: .1, loop: 'sea', level: .12, fade: 2 }, { at: .2, loop: 'wind', level: .3, fade: 2 }, { at: .8, cue: 'cloth', level: .6, pan: .2 }, { at: 1.6, cue: 'creak', level: .6, pan: -.3 },
      { at: 7.4, voice: 'girl_end' }, { at: 12.8, cue: 'creak', level: .5, pan: -.5 },
      { at: 14, cue: 'toll', pan: .5, level: .55 }, { at: 14, loop: 'hearth', level: .5, fade: .6, quake: 2 }, { at: 15.1, voice: 'wife_bell' }, { at: 17, cue: 'toll', pan: .5, level: .7, quake: 2 }, { at: 19.2, cue: 'toll', pan: .4, level: .9, quake: 3 }, { at: 19.2, loop: 'hearth', level: 0, fade: 1.2 },
    ],
    // He waits until she lies still. Then he hums, as every evening.
    stops: [{ at: 2.2, voice: 'papa_hum0', cue: 'under', level: .75 }],
  },
  // They take his wife's life and his daughter, and all he can do is watch. One sees him shout and hears nothing of it: only his own blood, the water at his ear, and somebody very far away. How he lost her he sees, and hears, only later, when he has nothing left to look away with (slip).
  raid: {
    len: 16.5,
    shots: [
      { at: 0, pic: 'raid-door', drift: 0, play: [goes(0, S['raid-door'].shut, 9)] }, // the bell has stopped, and somebody stands on the other side
      { at: BREAKS, pic: 'raid-door', living: ['embers'], drift: -1, play: [once(BREAKS, S['raid-door'].breaks, 14), goes(BREAKS + .6, S['raid-door'].burns), once(3.7, S['raid-door'].raises), once(4.2, S['raid-door'].strikes, 14), goes(4.65, S['raid-door'].gone)] },
      { at: 5.2, pic: 'raid-pinned', living: ['embers'], play: [goes(5.2, S['raid-pinned'].cries, 9), once(8.3, S['raid-pinned'].heaves, 14), goes(8.95, S['raid-pinned'].cries, 9), once(9, S['raid-pinned'].reaches, 14), goes(9.75, S['raid-pinned'].cries, 9), once(9.8, S['raid-pinned'].slammed, 14), goes(10.3, S['raid-pinned'].lies)] },
      { at: 12.3, pic: 'raid-shawl', living: ['ash'], fade: 1.2, play: [goes(12.3, S['raid-shawl'].drifts, 4), once(14, S['raid-shawl'].sinks, 4)] },
    ],
    notes: [
      { at: .05, space: .12, loop: 'hearth', level: .35, fade: .1 }, { at: .05, loop: 'sea', level: .2, fade: .3 }, { at: .1, loop: 'wind', level: 0, fade: .4 }, { at: .25, cue: 'creak', level: .9, pan: -.2 },
      { at: BREAKS + .02, cue: 'doorbreak', quake: 11 }, { at: BREAKS + .02, loop: 'hearth', level: 1, fade: .1 },
      { at: 1.7, cue: 'gurgle', pan: .3 }, { at: 2.6, cue: 'wife', quake: 2 }, { at: 3.7, cue: 'gchain', level: .5 }, { at: 4.08, cue: 'bswing', level: .7 }, { at: 4.2, cue: 'flesh', level: .8, quake: 6 },
      { at: 5.2, cue: 'chains', quake: 8 }, { at: 5.4, deaf: true }, { at: 5.4, loop: 'heart', level: 1, fade: .2 }, { at: 5.4, loop: 'sea', level: .8, fade: .4 }, { at: 5.4, loop: 'lap', level: 1, fade: .4 }, { at: 6.8, voice: 'girl_scream' }, { at: 8.7, cue: 'body', level: .8, quake: 6 }, { at: 9.1, cue: 'cloth', level: .9 }, { at: 10.05, cue: 'body', level: 1.2, quake: 12 }, // every time they press him down again
      { at: 11.1, cue: 'toll', level: 1, pan: .4 }, { at: 12.1, loop: 'heart', level: 0, fade: .9 },
      { at: 12.3, deaf: false }, { at: 12.3, loop: 'hearth', level: .12, fade: 1.6 }, { at: 12.3, loop: 'sea', level: 0, fade: 1.6 }, { at: 12.3, loop: 'lap', level: .9, fade: 1.6 }, { at: 12.7, cue: 'under', level: .8 },
      { at: 15.5, loop: 'lap', level: 0, fade: .9 }, { at: 15.5, loop: 'hearth', level: 0, fade: .8 },
    ],
    // They hold him down. He heaves himself up, and they press him back; he stretches out his hand; and then his face is in the mud.
    stops: [{ at: 8.3, cue: 'effort', quake: 3 }, { at: 9, cue: 'effort', quake: 3 }, { at: 9.8, cue: 'effort', quake: 3 }],
  },
  // Three years: rage, counting. Then something knocks in the wall, always the same seven knocks. He looks up, he dreams, he can't bear it any more. He makes it stop, and it never comes back.
  cell: {
    len: 37,
    shots: [
      { at: 0, pic: 'cell-fury', living: ['drip'], drift: -1, play: [goes(0, S['cell-fury'].stands, 5), once(1.3, S['cell-fury'].pulls, 14), goes(1.85, S['cell-fury'].stands, 5), once(1.9, S['cell-fury'].tears, 14), goes(2.45, S['cell-fury'].stands, 5), once(2.5, S['cell-fury'].screams, 14), goes(3.1, S['cell-fury'].roars, 8)] },
      { at: 3.4, pic: 'cell-wall', living: ['tally'], drift: -1, fade: .5 },
      { at: 12.2, pic: 'cell', living: ['drip'], fade: .8, drift: -1, play: [goes(12.2, S.cell.hangs, 3)] },
      { at: 16.4, pic: 'cell-heard', living: ['drip'], fade: .5, drift: -1, play: [goes(16.4, S['cell-heard'].down), once(17.3, S['cell-heard'].lifts, 9), goes(18.2, S['cell-heard'].looks)] },
      { at: 20, pic: 'cell-dream', living: ['drip'], fade: 1, drift: 0, play: [goes(20, S['cell-dream'].glows, 8)] },
      { at: 25.6, pic: 'cell-awake', living: ['drip'], fade: .7, melts: true, drift: 0, play: [goes(25.6, S['cell-awake'].reaches), once(27.5, S['cell-awake'].sinks, 6), goes(28.7, S['cell-awake'].hangs)] },
      { at: 30.42, pic: 'cell-fury', living: ['drip'], drift: -1, play: [once(30.42, S['cell-fury'].screams, 14), goes(31, S['cell-fury'].roars, 8), goes(32, S['cell-fury'].stands, 5)] },
      { at: 33.4, pic: 'cell', living: ['drip'], fade: 1.4, drift: 0, play: [goes(33.4, S.cell.hangs, 3)] },
    ],
    notes: [
      { at: .05, space: .3, cue: 'chains', quake: 7 }, { at: .1, loop: 'sea', level: .15, fade: 1 }, { at: .1, loop: 'lap', level: .5, fade: 1 }, { at: .3, cue: 'fight', quake: 3 },
      ...Array.from({ length: TALLY.groups }, (_, i): Note => ({ at: tallyAt(i), cue: 'scratch', level: i < 6 ? 1 : .75, pan: (i * 7 % 11 - 5) / 9 })).slice(TALLY.by),
      { at: 3.4, loop: 'theme', level: .8, fade: 2.4 }, { at: 12.2, loop: 'theme', level: 0, fade: 1.1 }, // three years are one breath of the cello, and it stops when something knocks
      { at: 12.2, loop: 'sea', level: .06, fade: 1 }, { at: 12.2, loop: 'lap', level: .22, fade: 1 }, ...knocks(14, { level: .7, pan: .7 }),
      { at: 20.1, loop: 'hearth', level: .7, fade: 1.4 }, { at: 20.2, cue: 'under', level: .9 }, { at: 20.5, loop: 'evening', level: .8, fade: .1 }, ...HARP.map((at, i): Note => ({ at: 20.7 + at, cue: 'tapwall', pitch: note(i), level: .5, pan: .6 })), // in his dream the knocks are the harp of that evening
      { at: 25.6, loop: 'evening', level: 0, fade: .03 },
      { at: 25.6, loop: 'hearth', level: 0, fade: .2 }, { at: 25.7, loop: 'heart', level: .5, fade: 1.4 }, ...knocks(26.9, { level: 1.15, pan: .7, to: 5, slow: 1 }),
      { at: 30.42, loop: 'heart', level: 0, fade: .3 }, { at: 30.42, loop: 'lap', level: .5, fade: .4 }, { at: 35.8, loop: 'lap', level: 0, fade: 1 },
    ],
    // He pulls at the chains; he cuts the first days into the wall; he reaches for them, and nobody is there; and then it is enough.
    stops: [
      { at: 1.3, cue: 'chains', quake: 7 }, { at: 1.9, cue: 'chains', quake: 8 }, { at: 2.5, cue: 'chains', quake: 9 },
      ...Array.from({ length: TALLY.by }, (_, i): Stop => ({ at: tallyAt(i) - .02, cue: 'scratch', quake: 1.5, pan: (i * 7 % 11 - 5) / 9 })),
      { at: 25.4, cue: 'chains', quake: 7 },
      { at: 30.4, hush: true, voice: 'papa_quiet', cue: 'chains', quake: 13, while: { every: 5.6, notes: knocks(.5, { level: 1.3, pan: .7, slow: 1 }) } },
    ],
  },
  // Something has lain under his cell all along, and it has listened. It says what it costs, and he takes it. The first thing it takes is the end of a song: the harp of that evening breaks off before it. He doesn't even notice.
  deal: {
    len: 37,
    shots: [
      { at: 0, pic: 'cell-deep', living: ['bubbles', 'lure'], drift: 0, play: [goes(0, S['cell-deep'].shines)] },
      { at: 5.6, pic: 'cell-heard', living: ['drip'], drift: -1, fade: .8, play: [goes(5.6, S['cell-heard'].down), once(6.4, S['cell-heard'].lifts, 16), goes(7, S['cell-heard'].looks)] },
      { at: 8.8, pic: 'deal-hand', living: ['drip'], fade: 1, drift: 0, play: [goes(8.8, S['deal-hand'].shut), once(9.8, S['deal-hand'].opens, 9)] },
      { at: 10.95, pic: 'deal-hand', living: ['lure', 'drip'], drift: 0, play: [goes(10.95, S['deal-hand'].open)] },
      { at: 13.4, pic: 'deal-light', living: ['lure', 'drip'], fade: .7, play: [goes(13.4, S['deal-light'].hangs, 4), once(20.7, S['deal-light'].takes)] },
      { at: 22.3, pic: 'deal-grip', living: ['drip'], play: [once(22.3, S['deal-grip'].cracks), goes(23.3, S['deal-grip'].burns)] },
      { at: 24.4, pic: 'home', living: ['drains'], fade: .5, drift: 0, play: [goes(24.4, S.home.burns)] },
      { at: 30.7, pic: 'cell-free', drift: 0, play: tears(30.7, 30.9, 31.5, 32.1) },
      { at: 33.8, pic: 'cell-deep', living: ['bubbles'], drift: 0, play: [once(33.8, S['cell-deep'].dives)] },
    ],
    notes: [
      { at: .05, space: .22, loop: 'void', level: .9, fade: 1.8 }, { at: .05, loop: 'theme', level: 0, fade: .4 }, { at: .05, loop: 'evening', level: 0, fade: .2 }, { at: .05, loop: 'hearth', level: 0, fade: .5 }, { at: .05, loop: 'lap', level: 0, fade: .5 }, { at: .1, loop: 'sea', level: .1, fade: 1 }, { at: .2, cue: 'deep' }, { at: .9, quake: 4 }, { at: 1.4, cue: 'gurgle', level: .5 },
      { at: 1.8, cue: 'lure' }, { at: 2.4, voice: 'demon_lives' }, { at: 5.6, loop: 'void', level: .5, fade: 1 }, { at: 5.7, loop: 'lap', level: .3, fade: 1 }, { at: 5.8, loop: 'heart', level: .8, fade: .3 }, { at: 6, cue: 'under', level: .9 },
      { at: 8.8, loop: 'void', level: 1, fade: 1 }, { at: 9.5, cue: 'emerge' }, { at: 9.9, quake: 5 }, { at: 14, voice: 'demon_memory' },
      { at: 20.4, loop: 'void', level: .15, fade: .5 }, { at: 20.4, loop: 'lap', level: .15, fade: .5 }, { at: 20.72, voice: 'papa_take' },
      { at: 22.3, cue: 'pact', quake: 15 }, { at: 22.3, loop: 'heart', level: 0, fade: .1 }, { at: 22.3, loop: 'lap', level: 0, fade: .2 }, { at: 22.4, loop: 'void', level: 1, fade: .3 }, { at: 22.7, cue: 'creak', level: .5 },
      { at: 24.4, loop: 'void', level: 0, fade: .5 }, { at: 24.4, loop: 'hearth', level: .7, fade: .5 }, { at: 24.4, loop: 'evening', level: .8, fade: .1 }, { at: 24.9, voice: 'girl_lost' }, { at: 27.6, loop: 'evening', level: 0, fade: .9 }, { at: 27, loop: 'hearth', level: 0, fade: 1.6 }, { at: 30.2, loop: 'heart', level: .9, fade: .6 },
      { at: 30.7, loop: 'lap', level: .3, fade: .3 }, { at: 33, loop: 'heart', level: 0, fade: .3 }, { at: 33.8, cue: 'seaplunge', quake: 5 }, { at: 33.8, loop: 'lap', level: 0, fade: .2 }, { at: 33.8, loop: 'abyss', level: .8, fade: .4 }, { at: 34.7, cue: 'gurgle', level: .6 }, { at: 35.8, loop: 'abyss', level: 0, fade: 1 },
    ],
    // He takes the hand himself. Then the chains, one after the other. The way out is the way it came in: down, through the floor. He never sees what is behind his wall.
    stops: [{ at: 20.7, cue: 'chains', quake: 3 }, { at: 30.9, cue: 'snap', quake: 12 }, { at: 31.5, cue: 'chainbreak', quake: 10 }, { at: 32.1, cue: 'burst', quake: 15 }],
  },
  // A run begins: he tears himself off the wall once more.
  loose: {
    len: 2.8, shots: [{ at: 0, pic: 'cell-free', play: tears(0, .3, .8, 1.3) }], notes: [{ at: .02, space: .22, cue: 'chains', quake: 6 }],
    stops: [{ at: .3, cue: 'snap', quake: 12 }, { at: .8, cue: 'chainbreak', quake: 10 }, { at: 1.3, cue: 'burst', quake: 15 }],
  },
  // What the bell hid: a shackle for a child. It has the same mark as the one he wore, so it comes from the same place. He knocks one against the other, and it is a sound he knows.
  bell: {
    len: 17,
    shots: [{ at: 0, pic: 'bell-iron', living: ['drip'], drift: -1, play: [goes(0, S['bell-iron'].burns), ...[2.8, 3.5, 4.2].flatMap(at => [once(at, S['bell-iron'].taps, 14), goes(at + .5, S['bell-iron'].burns)])] }],
    notes: [
      { at: .05, space: .3, loop: 'sea', level: .25, fade: 1 }, { at: .05, loop: 'shore', level: 0, fade: 1 }, { at: .1, loop: 'boss', level: 0, fade: .5 }, { at: .3, loop: 'wind', level: .2, fade: 1 }, { at: .5, cue: 'under', level: 1.1 }, { at: .9, cue: 'gchain', level: .5 },
      { at: 4.3, loop: 'sea', level: 0, fade: .8 }, { at: 4.3, loop: 'wind', level: 0, fade: .8 }, { at: 4.4, loop: 'heart', level: .7, fade: .6 }, ...knocks(4.9, { from: 3, level: 1, pan: .5 }), { at: 9.4, voice: 'papa_wall' }, { at: 13.4, loop: 'heart', level: 1, fade: .4 }, { at: 15.4, loop: 'heart', level: 0, fade: .8 },
    ],
    stops: [0, 1, 2].map((i): Stop => ({ ...knocks(2.8 + i * .7, { cue: 'tap', from: i, to: i + 1, level: 1.1 })[0], quake: 1 })),
  },
  // Every gift costs him one of them. First his wife, in the doorway: he took the voice of the bell. She calls them in, as every evening, and in the middle of it nobody stands there any more.
  mine1: {
    len: 6.6,
    shots: [{ at: 0, pic: 'yard', drift: 0, play: evening('yard', 0) }, { at: 3.4, pic: 'yard1', fade: 1.1, melts: true, drift: 0, play: evening('yard1', 3.4) }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .35, fade: .6 }, { at: .1, loop: 'shore', level: .5, fade: .6 }, { at: 2.6, voice: 'wife_in' }, { at: 3.45, hush: true }, { at: 3.46, loop: 'shore', level: 0, fade: .3 }, { at: 5.7, loop: 'sea', level: 0, fade: .8 }],
  },
  // Then the evenings in the yard: he took Morrow's chain.
  mine2: {
    len: 6.6,
    shots: [{ at: 0, pic: 'yard1', drift: 0, play: evening('yard1', 0, [.7, 1.1, 2.2]) }, { at: 3.5, pic: 'yard2', fade: 1.1, melts: true, drift: 0, play: evening('yard2', 3.5) }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .35, fade: .6 }, { at: .7, cue: 'clack', level: .9 }, { at: 1.1, cue: 'clack', level: .9 }, { at: 2.2, cue: 'clack', level: 1 }, { at: 2.5, voice: 'girl_again' }, { at: 3.55, hush: true }, { at: 5.7, loop: 'sea', level: 0, fade: .8 }],
  },
  // And then her. Nobody says a word this time, because nobody is left there who would know it.
  mine3: {
    len: 9,
    shots: [{ at: 0, pic: 'yard2', drift: 0, play: evening('yard2', 0) }, { at: 2.6, pic: 'yard3', fade: 2.4, melts: true, drift: 0, play: evening('yard3', 2.6) }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .35, fade: .6 }, { at: 2.3, voice: 'girl_papa' }, { at: 2.75, hush: true }, { at: 7.6, loop: 'sea', level: 0, fade: 1.2 }],
  },
  // The prison in the sea. He goes back in by himself.
  gaol: {
    len: 6.6,
    shots: [{ at: 0, pic: 'gaol-far', living: ['rain'], drift: -1, play: [goes(0, S['gaol-far'].waves, 5), once(1.5, S['gaol-far'].bolt, 14), goes(2, S['gaol-far'].waves, 5), once(4.4, S['gaol-far'].bolts, 14), goes(4.9, S['gaol-far'].waves, 5)] }],
    notes: [
      { at: .05, space: .12, loop: 'sea', level: 1.1, fade: .6 }, { at: .05, loop: 'wind', level: 1.2, fade: .6 }, { at: 1.7, cue: 'thunder', level: .8, pan: -.4 }, { at: 3, cue: 'gchain', level: .7, pan: .4 }, { at: 4.9, cue: 'thunder', level: .5, pan: .5 },
      { at: 5.6, loop: 'sea', level: .8, fade: .8 }, { at: 5.6, loop: 'wind', level: .5, fade: .8 },
    ],
  },
  // "I was here the whole time!" She had said that to him once before (hide.ts). The other side of his wall, on the day he made it stop. She has knocked their song for him, and what comes back through the stone is his own voice. After that nobody answered her any more, until somebody did.
  wall: {
    len: 23,
    shots: [
      { at: 0, pic: 'gaol-draw', living: ['drip'], drift: -1, play: [goes(0, S['gaol-draw'].burns), once(1.8, S['gaol-draw'].touches), goes(2.4, S['gaol-draw'].held)] },
      { at: 4.4, pic: 'gaol-wall', living: ['drip'], fade: 1.2, play: [goes(4.4, S['gaol-wall'].sits), ...[0, 1, 2, 3, 4].map(i => once(6.2 + until(i) - .1, S['gaol-wall'].knocks, 14)), once(9.2, S['gaol-wall'].hears, 14), goes(9.8, S['gaol-wall'].screams), once(11.2, S['gaol-wall'].hides, 8), goes(12.4, S['gaol-wall'].hidden)] },
      { at: 17.4, pic: 'gaol-wall', living: ['drip', 'drains'], fade: .2, drift: 0, play: [goes(17.4, S['gaol-wall'].hidden)] },
    ],
    notes: [
      { at: .05, space: .24, loop: 'gaol', level: .3, fade: .8 }, { at: .05, loop: 'sea', level: .4, fade: .8 }, { at: .1, loop: 'lap', level: .2, fade: 1 }, { at: .4, cue: 'under', level: .8 }, { at: 2.4, voice: 'girl_here', ghost: true },
      { at: 4.4, loop: 'gaol', level: 0, fade: 1.2 }, { at: 4.4, loop: 'sea', level: .1, fade: 1.2 }, { at: 4.6, loop: 'lap', level: .4, fade: 1 }, ...knocks(6.2, { cue: 'tap', to: 5, level: 1, pan: .2 }), { at: 9.2, voice: 'papa_quiet2', quake: 3 },
      { at: 9.3, loop: 'lap', level: .12, fade: .5 }, { at: 9.3, loop: 'sea', level: 0, fade: .6 }, { at: 11.4, cue: 'mdrip', level: 1, pan: -.3 }, { at: 14.4, voice: 'girl_papa' },
      { at: 17.4, cue: 'deep', level: .7 }, { at: 17.5, loop: 'void', level: .8, fade: 1.6 }, { at: 18.9, cue: 'gurgle', level: .8, pan: .25 }, { at: 20.2, cue: 'lure', level: .5 }, { at: 21.6, loop: 'void', level: 0, fade: 1.2 }, { at: 21.6, loop: 'lap', level: 0, fade: 1 },
    ],
    // He lays his hand on the small one she has drawn.
    stops: [{ at: 1.8, cue: 'cloth' }],
  },
  // He did not. In the black water somebody stands behind him.
  slain: {
    len: 7.4,
    shots: [{ at: 0, pic: 'gaol-mirror', drift: 1, play: [goes(0, S['gaol-mirror'].still), once(2.4, S['gaol-mirror'].comes, 4), goes(4.4, S['gaol-mirror'].there)] }],
    notes: [
      { at: .05, space: .26, loop: 'gaol', level: .2, fade: 1.5 }, { at: .1, loop: 'lap', level: .5, fade: 1 }, { at: .3, loop: 'void', level: .9, fade: 1.4 }, { at: .8, cue: 'mdrip', level: 1.4, pan: .3 }, { at: 2.2, voice: 'demon_good' }, { at: 5.6, cue: 'sob', level: .5, pan: -.6 }, { at: 6.4, loop: 'void', level: 0, fade: 1 },
    ],
  },
  // Out of the prison. Far out, where the sea ends, a tower burns.
  tower: {
    len: 6.4,
    shots: [{ at: 0, pic: 'gaol-tower', living: ['rain'], drift: -1, play: [goes(0, S['gaol-tower'].burns), ...[1.8, 4.8].flatMap(at => [once(at, S['gaol-tower'].bolt, 14), goes(at + .5, S['gaol-tower'].burns)])] }],
    notes: [
      { at: .05, space: .1, loop: 'gaol', level: 0, fade: 1.5 }, { at: .05, loop: 'sea', level: 1, fade: 1.2 }, { at: .05, loop: 'wind', level: 1, fade: 1.2 }, { at: .4, loop: 'shore', level: .7, fade: 2 }, { at: 1.8, cue: 'thunder', level: .6, pan: .5 }, { at: 3, cue: 'vcount', level: .3, pan: .5 }, { at: 3.7, cue: 'vcount', level: .3, pan: .5, pitch: 1.18 }, { at: 4.8, cue: 'thunder', level: .8, pan: .4 },
    ],
  },
  // He kept a plate of iron for everyone who was ever brought here. This one has the hand of a child in it. He says what he says, and gets no answer.
  plate: {
    len: 8.6,
    shots: [{ at: 0, pic: 'forge-plate', drift: -1, living: ['embers'], play: [goes(0, S['forge-plate'].glows)] }],
    notes: [
      { at: .05, space: .28, loop: 'forge', level: .7, fade: 1 }, { at: .3, cue: 'vstep', level: .8 }, { at: .8, cue: 'hchain', level: .4, pan: -.4 }, { at: 1.3, voice: 'sevrin_dead' }, { at: 5.1, loop: 'forge', level: .2, fade: .6 }, { at: 5.2, loop: 'heart', level: .9, fade: .4 }, { at: 7.8, loop: 'heart', level: 0, fade: .4 },
    ],
  },
  // Down there it is quiet. He could stay. Something bends over him, and it has other plans.
  // The door breaks again as it did then (raid), at the same moment and with the same sounds. Only where somebody stood and cried out there is a hole now, and it is quiet in it.
  sinks: {
    len: 9.8,
    shots: [{ at: 0, pic: 'deep-sink', living: ['bubbles'], drift: -1, play: [once(.8, S['deep-sink'].reaches, 4), goes(2.8, S['deep-sink'].sways, 3)] }, { at: FALLS, pic: 'raid-gone', living: ['embers'], play: [once(FALLS, S['raid-gone'].breaks, 14), goes(FALLS + .6, S['raid-gone'].burns)] }],
    notes: [
      { at: .05, space: .3, loop: 'flood', level: 0, fade: .4 }, { at: .05, loop: 'forge', level: 0, fade: .4 }, { at: .05, loop: 'abyss', level: 1.1, fade: 1.5 }, { at: .4, cue: 'under', level: 1.1 }, { at: 1.2, loop: 'heart', level: .7, fade: .5 },
      { at: FALLS - .6, cue: 'toll', level: .4, pan: .3 }, { at: FALLS, loop: 'abyss', level: .12, fade: .2 },
      { at: FALLS + .05, space: .12, cue: 'doorbreak', quake: 10 }, { at: FALLS + .05, loop: 'blaze', level: .9, fade: .1 }, { at: FALLS + .8, cue: 'gurgle', pan: .3 }, { at: FALLS + 1.6, loop: 'blaze', level: 0, fade: .12 }, { at: FALLS + 1.7, cue: 'lure', level: .8 }, { at: FALLS + 1.7, loop: 'abyss', level: .9, fade: .2 },
      { at: FALLS + 3.5, loop: 'abyss', level: 0, fade: .8 }, { at: FALLS + 3.5, loop: 'blaze', level: .5, fade: .9 },
    ],
  },
  // And with it that night, up to the last thing he felt of her. Every press holds on a little longer (main.ts, GRIP). He never holds on for good.
  slip: {
    len: 90,
    shots: [{ at: 0, pic: 'raid-shore', living: ['grip', 'embers'], drift: -1 }],
    notes: [{ at: .05, space: .12, loop: 'sea', level: .8, fade: .6 }, { at: .05, loop: 'blaze', level: .35, fade: .6 }, { at: .1, loop: 'heart', level: .9, fade: .3 }, { at: .1, loop: 'many', level: 0, fade: 1 }],
  },
  // Down here somebody has been waiting for him. It has the last thing he still has of her in its hand already, and it offers to take away how much it hurts. This one he keeps.
  deep: {
    len: 17.4,
    shots: [
      { at: 0, pic: 'deep-being', living: ['bubbles'], play: [goes(0, S['deep-being'].still), once(1.4, S['deep-being'].bends, 8), goes(4, S['deep-being'].bent), once(9.4, S['deep-being'].defies, 14), goes(10, S['deep-being'].firm)] },
      { at: 12.6, pic: 'deep-hilt', fade: .25, living: ['bubbles'], play: [goes(12.6, S['deep-hilt'].open), once(13.6, S['deep-hilt'].takes, 14), goes(14.3, S['deep-hilt'].glows)] },
    ],
    notes: [
      { at: .05, space: .3, loop: 'abyss', level: 1.1, fade: 1.2 }, { at: .05, loop: 'heart', level: 0, fade: 1.6 }, { at: .05, loop: 'blaze', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: 0, fade: 1 },
      { at: .6, cue: 'deep' }, { at: 1, loop: 'void', level: .8, fade: 1.6 }, { at: 1.4, quake: 3 }, { at: 2.6, voice: 'demon_night' },
      { at: 9.42, loop: 'void', level: .1, fade: .3 }, { at: 9.42, loop: 'heart', level: .8, fade: .5 }, { at: 11.6, loop: 'void', level: 0, fade: 1 }, { at: 12.6, loop: 'heart', level: 1, fade: .3 }, { at: 15.2, cue: 'gurgle', level: .7 },
    ],
    // First he says no. Then his hand closes around the hilt, by itself no more than anything else does.
    stops: [{ at: 9.4, voice: 'papa_mine', cue: 'under', quake: 5 }, { at: 13.6, cue: 'eglow', quake: 9 }],
  },
  // She gave everything to find him. And then she had.
  found: {
    len: 11.6,
    shots: [{ at: 0, pic: 'storm-found', fade: 1, drift: -1, play: [goes(0, S['storm-found'].kneels, 4), once(7.8, S['storm-found'].holds, 6), goes(9, S['storm-found'].held, 4)] }],
    notes: [
      { at: .05, space: .2, loop: 'gale', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: .5, fade: 1.5 }, { at: .6, loop: 'lap', level: .9, fade: 1.5 }, { at: 1.2, cue: 'yhum', level: .7, pan: -.2 }, { at: 4, voice: 'veyra_knew' }, { at: 9.4, cue: 'sob', level: .4, pan: -.1 },
    ],
  },
  // The way home. It is quiet there, and it stays quiet for the rest of his life.
  hollow: {
    len: 14.6,
    shots: [{ at: 0, pic: 'storm-home', fade: 2, living: ['ash'], drift: 1, play: [goes(0, S['storm-home'].sits), once(8.4, S['storm-home'].looks, 5)] }],
    notes: [
      { at: .05, space: .06, loop: 'gale', level: 0, fade: 1.5 }, { at: .05, loop: 'lap', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: .12, fade: 2 }, { at: .4, loop: 'wind', level: .25, fade: 3 }, { at: 3, cue: 'creak', level: .6, pan: .3 }, { at: 8.2, cue: 'creak', level: .4, pan: -.4 }, { at: 12.7, cue: 'thunder', quake: 5 }, { at: 12.75, loop: 'gale', level: 1, fade: .4 },
    ],
  },
  // No wind at all. The boy has seen it first: a small light out on the water. Something very large lies underneath it.
  calm: {
    len: 10.6,
    shots: [{ at: 0, pic: 'storm-calm', fade: 1.6, drift: 1, play: [goes(0, S['storm-calm'].glows, 6), once(8.4, S['storm-calm'].stirs, 6)] }],
    notes: [
      { at: .05, space: .3, loop: 'gale', level: 0, fade: 1.5 }, { at: .05, loop: 'sea', level: .35, fade: 2 }, { at: .6, loop: 'shore', level: .7, fade: 3 }, { at: 1.4, cue: 'under', level: .7 }, { at: 8.4, cue: 'deep', level: 1, quake: 3 }, { at: 8.8, loop: 'shore', level: 0, fade: 1.6 },
    ],
  },
  // Behind all that hair somebody very small is asleep. The boy sees it from his boat. The man with the sword sees it too, and it tells him nothing.
  her: {
    len: 6,
    shots: [{ at: 0, pic: 'sea-her', fade: 1.2, drift: 1, play: [goes(0, S['sea-her'].hangs, 3)] }],
    notes: [
      { at: .05, space: .3, loop: 'stillsea', level: .5, fade: 1.5 }, { at: 1.9, cue: 'boygasp', level: .8, pan: -.7 }, { at: 3, cue: 'odrip', level: .5, pan: .4 },
    ],
  },
  // It has to give back what he paid with, and it all comes home in the order in which it went. What was cut off in the middle of a word (mine) is said to its end.
  back: {
    len: 16.4,
    shots: [
      { at: 0, pic: 'yard3', fade: .8, drift: 0, play: evening('yard3', 0) }, { at: 2.6, pic: 'yard2', fade: 1.6, melts: true, drift: 0, play: evening('yard2', 2.6) },
      { at: 6.6, pic: 'yard1', fade: 1.4, melts: true, drift: 0, play: evening('yard1', 6.6, [7.4, 7.8, 8.6]) }, { at: 10, pic: 'yard', fade: 1.4, melts: true, drift: 0, play: evening('yard', 10) },
    ],
    notes: [
      { at: .05, space: .06, loop: 'stillsea', level: 0, fade: .6 }, { at: .05, loop: 'sea', level: .3, fade: .6 }, { at: .1, loop: 'evening', level: .85, fade: .8 }, { at: 4, voice: 'girl_papa' },
      { at: 7.4, cue: 'clack', level: .9 }, { at: 7.8, cue: 'clack', level: .9 }, { at: 8.6, cue: 'clack', level: 1 }, { at: 8.9, voice: 'girl_again' }, { at: 12.8, voice: 'wife_in' },
      { at: 15.2, hush: true }, { at: 15.2, loop: 'evening', level: 0, fade: .25 }, { at: 15.2, loop: 'sea', level: 0, fade: .25 },
    ],
  },
  // He holds her. And then it comes for what belongs to it: not him, he has paid and paid again. Her.
  hold: {
    len: 14.8 + GROWN,
    shots: [{ at: 0, pic: 'sea-hold', fade: 1.4, drift: 1, play: [goes(0, S['sea-hold'].holds), once(10.4, S['sea-hold'].closer, 5), goes(12, S['sea-hold'].held)] }, { at: 9.4 + GROWN, pic: 'sea-claim', drift: 0, living: ['bubbles'], play: [once(9.4 + GROWN, S['sea-claim'].rises, 5), once(9.4 + GROWN + CLAIM.at, S['sea-claim'].shuts, 14), once(9.4 + GROWN + CLAIM.shut + .3, S['sea-claim'].pulls, 6)] }],
    notes: [
      { at: .05, space: .26, loop: 'stillsea', level: .5, fade: 2 }, { at: 1.4, voice: 'papa_here' }, { at: 5.9, voice: 'girl_grow2' }, { at: 8.7, voice: 'papa_much2' }, { at: 5.9 + GROWN, cue: 'sob', level: .35, pan: -.1 }, { at: 7.6 + GROWN, cue: 'deep', level: .9, quake: 4 }, { at: 8.6 + GROWN, loop: 'stillsea', level: 0, fade: .7 }, { at: 9.2 + GROWN, loop: 'void', level: .8, fade: .6 },
      { at: 9.4 + GROWN, space: .42, cue: 'seaplunge', level: .9, quake: 7 }, { at: 9.5 + GROWN, loop: 'abyss', level: .8, fade: .5 }, { at: 9.9 + GROWN, voice: 'demon_mine' }, { at: 9.4 + GROWN + CLAIM.at, cue: 'seagrab', level: 1, quake: 13 }, { at: 9.5 + GROWN + CLAIM.at, cue: 'oclaw', level: .8 }, { at: 9.9 + GROWN + CLAIM.at, voice: 'girl_papa' },
    ],
  },
  // As on that night somebody pulls at her. As on that night her hand is in his, and as on that night he presses it. This time it doesn't slip. So it has to let go, and gets neither of them; and nobody has anything left that would carry them up. Two hearts, and after a while it is one. What she said when his stone had gone down after hers (cove.ts) he hears once more.
  sink: {
    len: 25,
    shots: [{ at: 0, pic: 'sea-clasp', fade: .5, drift: 0, living: ['bubbles'], play: [once(0, S['sea-clasp'].apart, 2), goes(4.05, S['sea-clasp'].reach, 4), once(CLASP.at, S['sea-clasp'].closes, 14), goes(CLASP.at + .6, S['sea-clasp'].held, 3)] }, { at: 7.4, pic: 'sea-sink', fade: 1.6, drift: 0, play: [goes(7.4, S['sea-sink'].held, 3), once(7.4 + LETS.from, S['sea-sink'].opens, 6), goes(7.4 + LETS.gone, S['sea-sink'].sways, 5)] }],
    notes: [
      { at: .05, space: .42, loop: 'abyss', level: .8, fade: .4 }, { at: .05, loop: 'void', level: .7, fade: .4 }, { at: .6, cue: 'gurgle', level: .7 }, { at: 2.4, cue: 'seagrab', level: .6, quake: 4 },
      { at: 4.3, loop: 'void', level: .3, fade: .5 }, { at: 7.4 + LETS.from, cue: 'under', level: .9, quake: 4 }, { at: 7.4 + LETS.open, loop: 'void', level: 0, fade: 1.6 }, { at: 8.6, loop: 'abyss', level: .5, fade: 2 }, ...hearts(6.6), { at: 17, loop: 'abyss', level: .16, fade: 4 }, { at: 19.95, voice: 'girl_alone', ghost: true }, { at: 22.4, loop: 'abyss', level: 0, fade: 2 },
    ],
    stops: [{ at: CLASP.at, cue: 'phuddle', quake: 5, while: { every: 1.1, notes: [{ at: .05, cue: 'beat', level: .9 }, { at: .6, cue: 'cloth', level: .5, quake: 2 }] } }],
  },
  // The last to be left is the one whom nobody has ever asked for his name. He hums it as he has learned it, first from her and then from both of them. Nobody is there any more to end it. What is left of a wooden sword sticks in his belt.
  dawn: {
    len: 24.6,
    shots: [{ at: 0, pic: 'dawn', fade: 2.6, drift: 0, play: [goes(0, S.dawn.holds), once(14.6, S.dawn.floats, 6)] }],
    notes: [{ at: .05, space: .05, loop: 'sea', level: .32, fade: 2.5 }, { at: 2.6, cue: 'creak', level: .5, pan: -.4 }, { at: 4.2, voice: 'boy_most' }, { at: 20.4, loop: 'sea', level: 0, fade: 4 }],
    stops: [{ at: 14.6, voice: 'boy_last', cue: 'wade' }],
  },
};
for (const t of Object.values(TALES)) t.notes.sort((a, b) => a.at - b.at);
/** Every picture any tale needs, and what is laid over one of them: her hand as the sea takes it, his own hand on the wall. */
export const PICTURES = [...new Set([...Object.values(TALES).flatMap(t => t.shots.map(s => s.pic)), 'raid-hand-girl', 'cell-hand', 'wave'])];
