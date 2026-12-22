// The story told in painted pictures: what is seen and heard, second by second. No words on screen, ever.
// main.ts turns the clock and plays the beats, view.ts paints the shots.

export type Panel = 'home' | 'raid' | 'cell' | 'deal' | 'bell';

/** What moves inside a picture, besides its slow drift. */
export type Living = 'hands' | 'tally' | 'embers' | 'hearth' | 'drip' | 'rain' | 'bubbles' | 'lure' | 'flicker' | 'ash';
export interface Shot {
  /** When it starts, in seconds. It stays until the next one. */
  at: number;
  pic: string;
  /** Seconds it takes to fade in over the picture before it. Without it the picture simply cuts in. */
  fade?: number;
  /** Which way the picture drifts: 1 to the left, -1 to the right. */
  drift?: 1 | -1;
  /** How far the picture is shifted up, in pixels. 18 shows its middle. */
  up?: number;
  /** From this row down (0 to 1) the picture ripples like water. */
  water?: number;
  living?: Living[];
}
export interface Note {
  at: number;
  cue?: string; voice?: string; loop?: string;
  /** Loudness of a cue or loop. A loop at 0 dies away. */
  level?: number;
  pan?: number;
  /** Seconds a loop takes to reach its loudness. */
  fade?: number;
  /** The voice comes from far away. */
  ghost?: boolean;
  /** How much the place echoes from now on. */
  space?: number;
  flash?: number; quake?: number; red?: boolean;
}
export interface Tale { len: number; shots: Shot[]; notes: Note[] }

/** The wall: 36 groups of strokes appear slowly at first, then faster and faster, like years do. */
export const TALLY = { from: 5.2, to: 14.2, groups: 36 };
export const tallyAt = (i: number) => TALLY.from + (TALLY.to - TALLY.from) * Math.pow(i / TALLY.groups, .55);
/** The hands hold on until `slip`, then lose each other within `over` seconds. */
export const HANDS = { slip: 7.6, over: 2.6 };

export const TALES: Record<Panel, Tale> = {
  // An evening like every other.
  home: {
    len: 19.4,
    shots: [{ at: 0, pic: 'home', living: ['hearth'] }],
    notes: [
      { at: .1, space: .06, loop: 'hearth', level: .9, fade: 1.5 }, { at: .1, loop: 'sea', level: .12, fade: 2 }, { at: .2, loop: 'wind', level: .3, fade: 3 },
      { at: 1.3, voice: 'girl_song' }, { at: 1.9, cue: 'under', level: .75 }, { at: 8.6, cue: 'creak', level: .7, pan: -.5 },
      { at: 10.7, voice: 'girl_papa' }, { at: 12.1, voice: 'papa_hush' },
      { at: 17.4, cue: 'toll', pan: .5, level: .55 }, { at: 17.4, loop: 'hearth', level: 0, fade: 2, quake: 2 },
    ],
  },
  // They take his wife's life and his daughter, and all he can do is watch.
  raid: {
    len: 26.4,
    shots: [
      { at: 0, pic: 'raid-door', living: ['embers', 'flicker'] },
      { at: 4.6, pic: 'raid-shore', living: ['hands', 'rain'], drift: -1 },
      { at: 10.8, pic: 'raid-pinned', living: ['embers', 'flicker'] },
      { at: 15.8, pic: 'raid', living: ['embers', 'flicker'], drift: -1, fade: .5 },
      { at: 20.6, pic: 'raid-shawl', living: ['ash'], fade: 1.6 },
    ],
    notes: [
      { at: .05, space: .12, cue: 'doorbreak', flash: .55, quake: 11 }, { at: .05, loop: 'hearth', level: 1, fade: .1 }, { at: .1, loop: 'sea', level: .3, fade: 1 }, { at: .1, loop: 'wind', level: 0, fade: .4 },
      { at: .8, cue: 'gurgle', pan: .3 }, { at: 1.7, cue: 'wife', quake: 2 }, { at: 3.5, cue: 'flesh', level: .8, quake: 6, flash: .3, red: true },
      { at: 4.6, loop: 'hearth', level: .35, fade: .6 }, { at: 4.6, loop: 'sea', level: .8, fade: .5 }, { at: 4.65, cue: 'thunder', flash: .35, quake: 5 },
      { at: 5, voice: 'papa_no' }, { at: 6.2, cue: 'gurgle', pan: .6, level: .8 },
      { at: 7.6, loop: 'sea', level: .1, fade: .5 }, { at: 7.7, cue: 'under', level: 1.1 }, { at: 8.3, voice: 'girl_scream' },
      { at: 10.8, cue: 'chains', quake: 8, flash: .25 }, { at: 10.8, loop: 'sea', level: .4, fade: .5 }, { at: 10.9, loop: 'hearth', level: .8, fade: .3 },
      { at: 11.4, voice: 'papa_roar', quake: 6 }, { at: 13.1, cue: 'chains', quake: 5 }, { at: 14.2, voice: 'girl_scream', ghost: true },
      { at: 15.8, cue: 'toll', level: .9, quake: 5, flash: .2 }, { at: 16.6, cue: 'thunder', level: .7, pan: .4 }, { at: 18.8, cue: 'toll', level: .5, pan: .4 },
      { at: 20.6, loop: 'hearth', level: .12, fade: 2 }, { at: 20.6, loop: 'sea', level: 0, fade: 2 }, { at: 20.6, loop: 'lap', level: .9, fade: 2 }, { at: 21, cue: 'under', level: .8 },
      { at: 25, loop: 'lap', level: 0, fade: 1.4 }, { at: 25, loop: 'hearth', level: 0, fade: 1 },
    ],
  },
  // Three years: rage, counting, dreaming, emptiness. He says nothing: the scratches on the wall do the counting.
  cell: {
    len: 26.4,
    shots: [
      { at: 0, pic: 'cell-fury', living: ['drip'], up: -14 },
      { at: 4.8, pic: 'cell-wall', living: ['tally'], drift: -1, fade: .5 },
      { at: 15.4, pic: 'cell-dream', living: ['drip'], fade: 1.2, water: .62 },
      { at: 19.4, pic: 'cell-awake', living: ['drip'], fade: 1.6, water: .62 },
      { at: 22.6, pic: 'cell', living: ['drip'], fade: .8, drift: -1 },
    ],
    notes: [
      { at: .05, space: .3, cue: 'chains', quake: 7, flash: .2 }, { at: .1, loop: 'sea', level: .15, fade: 1 }, { at: .1, loop: 'lap', level: .5, fade: 1 },
      { at: .3, cue: 'fight', quake: 3 }, { at: 1.6, cue: 'chains', quake: 6 }, { at: 3.1, cue: 'chains', quake: 5 },
      { at: 6.4, voice: 'papa_weak' }, ...Array.from({ length: TALLY.groups }, (_, i): Note => ({ at: tallyAt(i), cue: 'scratch', level: i < 6 ? 1 : .75, pan: (i * 7 % 11 - 5) / 9 })),
      { at: 15.4, loop: 'hearth', level: .7, fade: 1.6 }, { at: 15.5, cue: 'under', level: .9 }, { at: 15.7, voice: 'girl_hum' },
      { at: 19.2, loop: 'hearth', level: 0, fade: .8 }, { at: 19.6, cue: 'wail', level: .8, pan: .5 },
      { at: 22.8, voice: 'papa_breathe' },
      { at: 25.2, loop: 'lap', level: 0, fade: 1 },
    ],
  },
  // Something has lain under his cell all along, and it has listened. It offers him his revenge, then his daughter. He never asks what it wants back.
  deal: {
    len: 51,
    shots: [
      { at: 0, pic: 'cell-deep', living: ['bubbles', 'lure'] },
      { at: 4.2, pic: 'deal-under', living: ['bubbles', 'lure'], fade: 1.2, drift: -1 },
      { at: 10.4, pic: 'deal-light', living: ['lure', 'drip'], fade: .9 },
      { at: 14.3, pic: 'raid-door', living: ['embers', 'flicker'] },
      { at: 14.75, pic: 'raid-pinned', living: ['embers', 'flicker'] },
      { at: 15.2, pic: 'deal-light', living: ['lure', 'drip'] },
      { at: 21, pic: 'cell-face', living: ['drip'], fade: .9, drift: -1 },
      { at: 25.7, pic: 'cell-heard', living: ['drip'], drift: -1 },
      { at: 30.4, pic: 'deal-hand', living: ['lure', 'drip'], fade: 1.1 },
      { at: 37.6, pic: 'cell-heard', living: ['drip'], fade: .6, drift: -1 },
      { at: 41.2, pic: 'deal-grip', living: ['lure', 'drip'] },
      { at: 48.8, pic: 'cell-free' },
    ],
    notes: [
      { at: .05, space: .22, loop: 'void', level: .9, fade: 2.5 }, { at: .05, loop: 'hearth', level: 0, fade: .5 }, { at: .05, loop: 'lap', level: 0, fade: .5 }, { at: .1, loop: 'sea', level: .1, fade: 1 }, { at: .3, cue: 'deep' }, { at: 1.2, quake: 4 }, { at: 2.2, cue: 'gurgle', level: .5 },
      { at: 5.2, voice: 'demon_years' },
      { at: 10.4, loop: 'lap', level: .35, fade: 1 }, { at: 11.1, voice: 'demon_break' },
      { at: 14.3, cue: 'doorbreak', level: .5, flash: .5, quake: 7, red: true }, { at: 14.75, cue: 'thunder', level: .6, flash: .5, quake: 6, red: true },
      { at: 21, loop: 'void', level: .45, fade: 1.5 }, { at: 22.1, voice: 'papa_daughter' },
      { at: 24.9, voice: 'demon_lives' }, { at: 25.7, loop: 'heart', level: .8, fade: .3 }, { at: 26.9, cue: 'under', level: .9 }, { at: 27, voice: 'girl_hum', ghost: true },
      { at: 30, cue: 'emerge' }, { at: 30.4, loop: 'void', level: 1, fade: 1 }, { at: 30.9, quake: 5 }, { at: 32.6, voice: 'demon_back' },
      { at: 37.6, loop: 'void', level: .12, fade: .5 }, { at: 37.6, loop: 'lap', level: .15, fade: .5 }, { at: 39, voice: 'papa_take' },
      { at: 41.2, cue: 'pact', flash: .9, quake: 15 }, { at: 41.2, loop: 'heart', level: 0, fade: .1 }, { at: 41.2, loop: 'lap', level: 0, fade: .2 }, { at: 41.3, loop: 'void', level: 1, fade: .3 }, { at: 41.7, cue: 'creak', level: .5 },
      { at: 42.9, voice: 'demon_good' }, { at: 45.4, voice: 'demon_up' }, { at: 45.4, loop: 'heart', level: .9, fade: 1 },
      { at: 48.35, cue: 'scream' }, { at: 48.8, cue: 'snap', flash: .8, quake: 14 }, { at: 48.8, loop: 'void', level: 0, fade: .4 }, { at: 48.9, cue: 'chainbreak' }, { at: 48.9, cue: 'burst', level: .8 }, { at: 49.2, loop: 'heart', level: 0, fade: .3 }, { at: 49.7, cue: 'chainbreak', quake: 8, flash: .3 },
    ],
  },
  // What the bell hid: her drawing of the three of them. Somebody has scratched him out, and the being knows why.
  bell: {
    len: 21.4,
    shots: [
      { at: 0, pic: 'bell-found', living: ['rain', 'flicker'] },
      { at: 6.6, pic: 'bell-drawing', living: ['flicker', 'drip'], fade: .9, drift: -1 },
    ],
    notes: [
      { at: .05, space: .3, loop: 'sea', level: .7, fade: 1 }, { at: .05, loop: 'shore', level: 0, fade: 1.5 }, { at: .1, loop: 'boss', level: 0, fade: .5 }, { at: .3, loop: 'wind', level: .4, fade: 1 },
      { at: 1.2, voice: 'papa_found' }, { at: 3.6, cue: 'thunder', level: .6, pan: -.4 }, { at: 5.2, cue: 'wail', level: .5, pan: .6 },
      { at: 6.8, loop: 'sea', level: .25, fade: 1.5 }, { at: 6.9, cue: 'under', level: 1.1 }, { at: 7.4, voice: 'girl_hum', ghost: true },
      { at: 11.6, loop: 'void', level: .7, fade: 1.5 }, { at: 12.2, voice: 'demon_waited' }, { at: 16.6, loop: 'void', level: 0, fade: 1 }, { at: 16.9, voice: 'papa_coming' }, { at: 19.4, cue: 'deep', level: .55 },
    ],
  },
};
for (const t of Object.values(TALES)) t.notes.sort((a, b) => a.at - b.at);
/** Every picture any tale needs, plus the layers that move on top of them. */
export const PICTURES = [...new Set([...Object.values(TALES).flatMap(t => t.shots.map(s => s.pic)), 'raid-hand-man', 'raid-hand-girl', 'cell-years', 'wave'])];
