// The story told in painted pictures: what is seen and heard, second by second. No words on screen, ever.
// main.ts turns the clock and plays the beats, view.ts paints the shots.

export type Panel = 'home' | 'raid' | 'cell' | 'deal' | 'ship' | 'bell' | 'gaol' | 'stairs' | 'lifted' | 'wall' | 'spared' | 'slain' | 'tower' | 'forge' | 'anvil' | 'plate' | 'sinks' | 'slip' | 'deep' | 'rise' | 'mercy' | 'storm' | 'quill' | 'nest' | 'found' | 'hollow' | 'laid' | 'calm' | 'boat' | 'her' | 'waited' | 'hold' | 'sink' | 'loose';

/** What moves inside a picture, besides its slow drift. */
export type Living = 'hands' | 'grip' | 'tally' | 'embers' | 'hearth' | 'drip' | 'rain' | 'bubbles' | 'lure' | 'flicker' | 'ash';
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
  /** How far everything in it goes down while one looks, in the same pixels. Then nothing drifts sideways. */
  fall?: number;
  /** Water that catches light: left, top, width and height in pixels of the picture, and the colour of the light. */
  gleam?: readonly [x: number, y: number, w: number, h: number, color: string];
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
      { at: 15.4, pic: 'cell-dream', living: ['drip'], fade: 1.2, gleam: [860, 470, 340, 240, '#ffb45a'] },
      { at: 19.4, pic: 'cell-awake', living: ['drip'], fade: 1.6, gleam: [180, 470, 820, 240, '#7fa8ff'] },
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
  // Something has lain under his cell all along, and it has listened. It whispers twice. He never asks what the price is.
  deal: {
    len: 33.8,
    shots: [
      { at: 0, pic: 'cell-deep', living: ['bubbles', 'lure'] },
      { at: 5.4, pic: 'cell-face', living: ['drip'], fade: 1, drift: -1 },
      { at: 9.2, pic: 'cell-heard', living: ['drip'], drift: -1 },
      { at: 14.2, pic: 'deal-hand', living: ['lure', 'drip'], fade: 1.1 },
      { at: 22.4, pic: 'deal-light', living: ['lure', 'drip'], fade: .9 },
      { at: 26.6, pic: 'deal-grip', living: ['lure', 'drip'] },
      { at: 31.6, pic: 'cell-free' },
    ],
    notes: [
      { at: .05, space: .22, loop: 'void', level: .9, fade: 2.5 }, { at: .05, loop: 'hearth', level: 0, fade: .5 }, { at: .05, loop: 'lap', level: 0, fade: .5 }, { at: .1, loop: 'sea', level: .1, fade: 1 }, { at: .3, cue: 'deep' }, { at: 1.2, quake: 4 }, { at: 2.2, cue: 'gurgle', level: .5 },
      { at: 3.6, cue: 'lure' }, { at: 5.4, loop: 'void', level: .5, fade: 1.5 }, { at: 5.6, loop: 'lap', level: .3, fade: 1 }, { at: 6.6, voice: 'demon_lives' },
      { at: 9.2, loop: 'heart', level: .8, fade: .3 }, { at: 9.9, cue: 'under', level: .9 }, { at: 10, voice: 'girl_hum', ghost: true },
      { at: 13.8, cue: 'emerge' }, { at: 14.2, loop: 'void', level: 1, fade: 1 }, { at: 14.7, quake: 5 }, { at: 16.4, voice: 'demon_price' },
      { at: 22.4, loop: 'void', level: .15, fade: .5 }, { at: 22.4, loop: 'lap', level: .15, fade: .5 }, { at: 24.2, voice: 'papa_take' },
      { at: 26.6, cue: 'pact', flash: .9, quake: 15 }, { at: 26.6, loop: 'heart', level: 0, fade: .1 }, { at: 26.6, loop: 'lap', level: 0, fade: .2 }, { at: 26.7, loop: 'void', level: 1, fade: .3 }, { at: 27.1, cue: 'creak', level: .5 },
      { at: 28, voice: 'demon_good' }, { at: 29.2, loop: 'heart', level: .9, fade: 1 },
      { at: 31.15, cue: 'scream' }, { at: 31.6, cue: 'snap', flash: .8, quake: 14 }, { at: 31.6, loop: 'void', level: 0, fade: .4 }, { at: 31.7, cue: 'chainbreak' }, { at: 31.7, cue: 'burst', level: .8 }, { at: 32, loop: 'heart', level: 0, fade: .3 }, { at: 32.5, cue: 'chainbreak', quake: 8, flash: .3 },
    ],
  },
  // A run begins: he tears himself off the wall once more.
  loose: {
    len: 3, shots: [{ at: 0, pic: 'cell-free' }],
    notes: [{ at: .02, space: .22, cue: 'snap', flash: .8, quake: 14 }, { at: .1, cue: 'chainbreak' }, { at: .1, cue: 'burst', level: .8 }, { at: .3, cue: 'scream', level: .7 }, { at: .9, cue: 'chainbreak', quake: 8, flash: .3 }],
  },
  // Somebody hums in the stranded ship. The light in there throws a shadow that no child has.
  ship: {
    len: 12.6,
    shots: [
      { at: 0, pic: 'ship-far', living: ['lure'], drift: -1 },
      { at: 5.4, pic: 'ship-light', living: ['lure', 'drip'], fade: 1.1 },
    ],
    notes: [
      { at: .05, space: .12, loop: 'sea', level: 1.1, fade: 1 }, { at: .05, loop: 'wind', level: 1.2, fade: 1 }, { at: 1.3, cue: 'creak', level: 1.3, pan: .4 }, { at: 3.4, cue: 'creak', level: .7, pan: .1 }, { at: 3.8, loop: 'hull', level: .7, fade: 2 },
      { at: 5.4, space: .2 }, { at: 5.4, loop: 'sea', level: .16, fade: 1.2 }, { at: 5.4, loop: 'wind', level: .15, fade: 1.2 }, { at: 5.7, cue: 'under', level: .9 }, { at: 6, voice: 'girl_hum' }, { at: 7.2, cue: 'mdrip', level: 1.4, pan: -.4 },
      { at: 10.6, cue: 'mclimb', level: .7, pan: .3 }, { at: 10.8, quake: 2 }, { at: 11.2, cue: 'mdrip', level: 1.4, pan: .5 },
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
  // The prison in the sea. He goes back in by himself.
  gaol: {
    len: 12.4,
    shots: [
      { at: 0, pic: 'gaol-far', living: ['rain'], drift: -1, gleam: [520, 430, 300, 260, '#ffb45a'] },
      { at: 5.8, pic: 'gaol-cell', living: ['drip'], fade: 1.1, gleam: [380, 400, 420, 300, '#ffb45a'] },
    ],
    notes: [
      { at: .05, space: .12, loop: 'sea', level: 1.1, fade: 1 }, { at: .05, loop: 'wind', level: 1.2, fade: 1 }, { at: .9, cue: 'thunder', level: .8, pan: -.4 }, { at: 2.8, cue: 'gchain', level: .7, pan: .4 }, { at: 4.2, cue: 'thunder', level: .5, pan: .5 },
      { at: 5.8, space: .3 }, { at: 5.8, loop: 'sea', level: .14, fade: 1.2 }, { at: 5.8, loop: 'wind', level: .1, fade: 1.2 }, { at: 5.9, loop: 'gaol', level: .9, fade: 1.5 }, { at: 6, loop: 'lap', level: .4, fade: 1 }, { at: 6.3, cue: 'jdoor', level: .6 },
      { at: 8, voice: 'papa_breathe' }, { at: 10.3, cue: 'jkeys', level: .4, pan: .6 },
    ],
  },
  // Behind the last cell stairs go down, and they end in black water. Somebody hums underneath it. Nobody makes him go.
  stairs: {
    len: 15.2,
    shots: [{ at: 0, pic: 'gaol-stairs', living: ['drip'], drift: 1, gleam: [470, 180, 380, 330, '#7fe6e0'] }],
    notes: [
      { at: .05, space: .3, loop: 'gaol', level: .45, fade: 1 }, { at: .05, loop: 'lap', level: .7, fade: 1 }, { at: .2, loop: 'hearth', level: .3, fade: 1 }, { at: .8, cue: 'step', level: .8, pan: -.2 }, { at: 1.7, cue: 'step', level: .7, pan: -.15 }, { at: 2.6, cue: 'wade', level: .7, pan: -.1 },
      { at: 3.9, cue: 'under', level: 1 }, { at: 4.2, voice: 'girl_hum', ghost: true }, { at: 7.4, cue: 'gurgle', level: .7, pan: .3 }, { at: 8.6, cue: 'wade', level: .8 }, { at: 10.2, voice: 'papa_breathe' },
      { at: 12.6, cue: 'seaplunge', level: 1.2, quake: 5 }, { at: 12.7, loop: 'lap', level: 0, fade: .3 }, { at: 12.7, loop: 'gaol', level: 0, fade: .3 }, { at: 12.7, loop: 'hearth', level: 0, fade: .3 }, { at: 12.8, loop: 'sunk', level: 1, fade: .6 }, { at: 13.2, loop: 'heart', level: .5, fade: .6 },
    ],
  },
  // They carry him up, all of them, and then let go of him.
  lifted: {
    len: 15.8,
    shots: [{ at: 0, pic: 'gaol-lifted', living: ['drip'], up: 2, fall: 18, gleam: [0, 330, 1280, 34, '#c4f6ff'] }],
    notes: [
      { at: .05, space: .3, loop: 'sunk', level: .35, fade: .3 }, { at: .05, loop: 'heart', level: .9, fade: .2 }, { at: .1, cue: 'seagasp', level: 1.3, flash: .5, quake: 4 }, { at: .3, loop: 'lap', level: .6, fade: .8 }, { at: .3, loop: 'gaol', level: .4, fade: 1.5 }, { at: 2.7, cue: 'seachoke', level: .6 },
      { at: 4.6, cue: 'seachoir', level: 1, pan: -.2 }, { at: 5.2, loop: 'heart', level: 0, fade: 3 }, { at: 6.4, voice: 'papa_breathe' }, { at: 8.2, cue: 'seachoir', level: .8, pan: .3 }, { at: 9.4, cue: 'chains', level: .5, pan: .4 }, { at: 9.8, loop: 'sunk', level: 0, fade: 2 },
      { at: 10.6, cue: 'under', level: .9 }, { at: 11, voice: 'girl_hum', ghost: true }, { at: 14.2, cue: 'wade', level: .9 },
    ],
  },
  // On the other side of his wall. For three years he thought he had dreamed her voice.
  wall: {
    len: 25.6,
    shots: [
      { at: 0, pic: 'gaol-draw', living: ['flicker'], drift: -1 },
      { at: 8.4, pic: 'gaol-wall', living: ['drip'], fade: 1.3, gleam: [20, 470, 520, 230, '#7fa8ff'] },
      { at: 18, pic: 'gaol-rage', living: ['drip'], fade: .5 },
    ],
    notes: [
      { at: .05, space: .24, loop: 'gaol', level: .35, fade: 1 }, { at: .05, loop: 'hearth', level: .45, fade: 1 }, { at: .1, loop: 'lap', level: .2, fade: 1 }, { at: 1.4, cue: 'under', level: 1 }, { at: 3.4, voice: 'papa_her' },
      { at: 8.4, loop: 'gaol', level: 0, fade: 1.2 }, { at: 8.6, loop: 'lap', level: .5, fade: 1 }, { at: 8.6, loop: 'hearth', level: .6, fade: 1 }, { at: 9.2, voice: 'girl_hum' }, { at: 9.4, cue: 'under', level: .9 },
      { at: 14.6, cue: 'gstep', level: .6, pan: .7 }, { at: 15.5, cue: 'gstep', level: .8, pan: .55 }, { at: 16.2, cue: 'sob', level: .8, pan: .5 }, { at: 16.9, cue: 'jkeys', level: .9, pan: .5 }, { at: 17.9, loop: 'hearth', level: 0, fade: .2 },
      { at: 18, cue: 'gchain', level: 1.2, flash: .3, quake: 5, pan: .4 }, { at: 18.1, loop: 'lap', level: .15, fade: .3 }, { at: 18.2, loop: 'heart', level: .9, fade: .5 }, { at: 18.3, loop: 'void', level: .5, fade: 2 }, { at: 20.4, cue: 'gwheel', level: .8, pan: .5 }, { at: 22.6, cue: 'groar', level: .7, pan: .5, quake: 4 },
      { at: 24.6, loop: 'heart', level: 0, fade: .8 }, { at: 24.6, loop: 'void', level: 0, fade: .8 },
    ],
  },
  // He let him live. Tied to the key is a strip of her shawl.
  spared: {
    len: 9.6,
    shots: [{ at: 0, pic: 'gaol-key', living: ['drip'], drift: -1, gleam: [560, 470, 600, 230, '#cfe2ff'] }],
    notes: [
      { at: .05, space: .26, loop: 'gaol', level: .3, fade: 1.5 }, { at: .1, loop: 'lap', level: .4, fade: 1 }, { at: .6, cue: 'gkey', level: .8 }, { at: 1.6, cue: 'under', level: 1 }, { at: 2.8, voice: 'papa_breathe' }, { at: 5.2, voice: 'girl_hum', ghost: true }, { at: 6.8, cue: 'gchain', level: .4, pan: .5 },
    ],
  },
  // He did not. In the black water somebody stands behind him.
  slain: {
    len: 9.6,
    shots: [{ at: 0, pic: 'gaol-mirror', living: ['drip'], drift: 1, gleam: [80, 120, 700, 560, '#8fa8c8'] }],
    notes: [
      { at: .05, space: .26, loop: 'gaol', level: .2, fade: 1.5 }, { at: .1, loop: 'lap', level: .5, fade: 1 }, { at: .8, loop: 'void', level: .9, fade: 2 }, { at: 1.2, cue: 'mdrip', level: 1.4, pan: .3 }, { at: 3.4, voice: 'demon_good' }, { at: 5.6, cue: 'gkey', level: .6 }, { at: 7.4, cue: 'sob', level: .5, pan: -.6 }, { at: 8.4, loop: 'void', level: 0, fade: 1 },
    ],
  },
  // Out of the prison. Far out, where the sea ends, a tower burns.
  tower: {
    len: 11.8,
    shots: [{ at: 0, pic: 'gaol-tower', living: ['rain'], drift: -1, gleam: [420, 420, 820, 270, '#ff9a4e'] }],
    notes: [
      { at: .05, space: .1, loop: 'gaol', level: 0, fade: 1.5 }, { at: .05, loop: 'sea', level: 1, fade: 1.2 }, { at: .05, loop: 'wind', level: 1, fade: 1.2 }, { at: .4, loop: 'shore', level: .7, fade: 2 }, { at: 1.8, cue: 'thunder', level: .6, pan: .5 }, { at: 4.4, voice: 'girl_hum', ghost: true }, { at: 8.6, cue: 'thunder', level: .8, pan: .4 },
    ],
  },
  // The burning tower is a foundry. What they pour into iron there was alive once.
  forge: {
    len: 14.6,
    shots: [
      { at: 0, pic: 'forge-far', drift: -1, living: ['ash'], gleam: [600, 390, 420, 180, '#ff9a4e'] },
      { at: 6.4, pic: 'forge-mould', fade: 1.1, living: ['flicker'], gleam: [300, 560, 520, 140, '#ff9a4e'] },
    ],
    notes: [
      { at: .05, space: .1, loop: 'sea', level: 1.1, fade: 1 }, { at: .05, loop: 'wind', level: .8, fade: 1 }, { at: 1.4, cue: 'vcount', level: .35, pan: .5 }, { at: 1.6, loop: 'forge', level: .35, fade: 3 }, { at: 2.7, cue: 'vcount', level: .35, pan: .5 }, { at: 4, cue: 'vcount', level: .4, pan: .5 },
      { at: 6.4, space: .26 }, { at: 6.4, loop: 'sea', level: .08, fade: 1 }, { at: 6.4, loop: 'wind', level: 0, fade: 1 }, { at: 6.4, loop: 'forge', level: 1.1, fade: 1 }, { at: 7.3, cue: 'lscoop', level: .8, pan: .2 }, { at: 8.4, cue: 'lsplash', level: .7 }, { at: 8.9, cue: 'ugroan', level: .8 }, { at: 11.2, cue: 'umould', level: .7, pan: -.2 }, { at: 12.6, cue: 'ustep', level: .5, pan: .6 },
    ],
  },
  // For three years it held him by the wrist. Now he holds it.
  anvil: {
    len: 13.8,
    shots: [
      { at: 0, pic: 'forge-anvil', living: ['embers', 'flicker'] },
      { at: 7.6, pic: 'forge-blade', fade: .3, living: ['drip'], gleam: [560, 520, 620, 160, '#ffb45a'] },
    ],
    notes: [
      { at: .05, space: .22, loop: 'forge', level: .9, fade: 1 }, { at: .3, cue: 'chains', level: .6 }, { at: 1.4, cue: 'anvil', flash: .25, quake: 5 }, { at: 2.9, cue: 'anvil', flash: .25, quake: 5 }, { at: 4.3, cue: 'anvil', flash: .3, quake: 6 }, { at: 5.1, voice: 'papa_breathe' }, { at: 6.4, cue: 'anvil', flash: .3, quake: 7 },
      { at: 7.6, cue: 'quench', flash: .5, quake: 4 }, { at: 7.7, loop: 'forge', level: .4, fade: 1 }, { at: 9.2, cue: 'under', level: 1 }, { at: 9.6, voice: 'girl_hum', ghost: true }, { at: 12.4, cue: 'qcut' }, { at: 12.7, cue: 'qcut' },
    ],
  },
  // He kept a plate of iron for everyone who was ever brought here. This one has the hand of a child in it.
  plate: {
    len: 12.6,
    shots: [{ at: 0, pic: 'forge-plate', drift: 1, living: ['flicker', 'embers'] }],
    notes: [
      { at: .05, space: .28, loop: 'forge', level: .7, fade: 1.2 }, { at: .6, cue: 'vstep', level: .8 }, { at: 1.8, cue: 'hchain', level: .4, pan: -.4 }, { at: 2.6, cue: 'vcount', level: .5 }, { at: 3.6, voice: 'sevrin_dead' }, { at: 7.6, loop: 'forge', level: .2, fade: .6 }, { at: 7.7, loop: 'heart', level: .9, fade: .4 }, { at: 9.4, voice: 'papa_liar' }, { at: 11.6, loop: 'heart', level: 0, fade: .4 },
    ],
  },
  // Down there it is quiet. He could stay. Something bends over him, and it has other plans.
  sinks: {
    len: 8.8,
    shots: [{ at: 0, pic: 'deep-sink', living: ['bubbles'], drift: -1 }],
    notes: [
      { at: .05, space: .3, loop: 'flood', level: 0, fade: .4 }, { at: .05, loop: 'forge', level: 0, fade: .4 }, { at: .05, loop: 'abyss', level: 1.1, fade: 1.5 }, { at: .4, cue: 'under', level: 1.1 }, { at: 1.2, loop: 'heart', level: .7, fade: .5 }, { at: 3.4, voice: 'girl_hum', ghost: true },
      { at: 6.6, cue: 'toll', level: .4, pan: .3 }, { at: 7, loop: 'blaze', level: .5, fade: 1.6 }, { at: 7.2, loop: 'abyss', level: 0, fade: 1.6 },
    ],
  },
  // And with it that night, up to the last thing he felt of her. Every press holds on a little longer (main.ts, GRIP). He never holds on for good.
  slip: {
    len: 90,
    shots: [{ at: 0, pic: 'raid-shore', living: ['grip', 'embers'], drift: -1 }],
    notes: [{ at: .05, space: .12, loop: 'sea', level: .8, fade: .6 }, { at: .05, loop: 'blaze', level: .35, fade: .6 }, { at: .1, loop: 'heart', level: .9, fade: .3 }, { at: .1, loop: 'many', level: 0, fade: 1 }, { at: 1, voice: 'girl_papa' }],
  },
  // Down here somebody has been waiting for him.
  deep: {
    len: 15.4,
    shots: [
      { at: 0, pic: 'deep-being', living: ['bubbles'] },
      { at: 8.6, pic: 'deep-hilt', fade: .25, living: ['bubbles'] },
    ],
    notes: [
      { at: .05, space: .3, loop: 'abyss', level: 1.1, fade: 1.2 }, { at: .05, loop: 'heart', level: 0, fade: 1.6 }, { at: .05, loop: 'blaze', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: 0, fade: 1 },
      { at: .8, cue: 'deep' }, { at: 1.4, loop: 'void', level: .8, fade: 2 }, { at: 1.8, quake: 3 }, { at: 4.6, voice: 'demon_notyet' },
      { at: 8.6, cue: 'eglow', flash: .7, quake: 9 }, { at: 8.7, loop: 'void', level: .2, fade: 1 }, { at: 8.8, loop: 'heart', level: 1, fade: .3 }, { at: 10.2, voice: 'girl_song', ghost: true }, { at: 12.6, cue: 'gurgle', level: .7 },
    ],
  },
  // Every press is a stroke of his arms (main.ts, CLIMB). Nobody pulls him up.
  rise: {
    len: 90,
    shots: [{ at: 0, pic: 'deep-rise', living: ['bubbles'] }],
    notes: [{ at: .05, loop: 'abyss', level: 1, fade: .5 }, { at: .05, loop: 'heart', level: 1, fade: .3 }, { at: .1, loop: 'void', level: .2, fade: 1 }],
  },
  // He gives him the plate. The hand in it is small, and it is not the hand of somebody who died.
  mercy: {
    len: 12.4,
    shots: [{ at: 0, pic: 'forge-end', living: ['drip'], drift: -1, gleam: [60, 420, 1100, 270, '#a9c8e6'] }],
    notes: [
      { at: .05, space: .28, loop: 'flood', level: .5, fade: 1 }, { at: 1.8, voice: 'sevrin_mercy' }, { at: 6.4, cue: 'under', level: 1 }, { at: 7, voice: 'girl_hum', ghost: true }, { at: 11, cue: 'vcrack', level: .5 },
    ],
  },
  // The last bridge, and a storm at the end of it that has wings.
  storm: {
    len: 12.6,
    shots: [{ at: 0, pic: 'forge-storm', living: ['rain'], drift: -1, gleam: [60, 520, 700, 180, '#b9b4ff'] }],
    notes: [
      { at: .05, space: .12, loop: 'flood', level: 0, fade: 1.5 }, { at: .05, loop: 'sea', level: 1.1, fade: 1.2 }, { at: .05, loop: 'wind', level: 1.4, fade: 1.2 }, { at: 1.4, cue: 'thunder', flash: .5, quake: 4, pan: .3 }, { at: 4.2, voice: 'girl_scream', ghost: true }, { at: 4.4, cue: 'thunder', flash: .35, quake: 3, pan: .4 }, { at: 7.4, voice: 'papa_breathe' }, { at: 9.8, cue: 'thunder', flash: .6, quake: 6, pan: .2 }, { at: 10.4, cue: 'wail', level: .9, pan: .4 },
    ],
  },
  // He pulls their feathers out of his own shoulder. They are made of iron, and he can use iron.
  quill: {
    len: 9.4,
    shots: [{ at: 0, pic: 'storm-quill', living: ['rain'], drift: 1, gleam: [860, 360, 420, 340, '#b48cff'] }],
    notes: [
      { at: .05, space: .12, loop: 'gale', level: .7, fade: 1 }, { at: .05, loop: 'sea', level: .5, fade: 1 }, { at: .9, voice: 'papa_breathe' }, { at: 3.6, cue: 'kclaw', level: .8 }, { at: 3.65, cue: 'hurt', level: .8 }, { at: 5.2, cue: 'thunder', flash: .4, quake: 3, pan: .5 }, { at: 6.3, cue: 'xcatch', level: 1 }, { at: 7.2, cue: 'xcatch', level: .8 }, { at: 8.4, cue: 'ycry', level: .3, pan: .5 },
    ],
  },
  // At the end of the bridge somebody has built a nest.
  nest: {
    len: 9.8,
    shots: [{ at: 0, pic: 'storm-plea', living: ['rain'], drift: -1, gleam: [80, 470, 900, 230, '#b48cff'] }],
    notes: [
      { at: .05, space: .16, loop: 'gale', level: 1, fade: 1 }, { at: .05, loop: 'sea', level: .8, fade: 1 }, { at: 1.4, cue: 'thunder', flash: .5, quake: 4, pan: .4 }, { at: 2.6, cue: 'yhum', level: .8, pan: .2 }, { at: 6, cue: 'ydraw', level: .9, pan: .2 }, { at: 7.2, cue: 'thunder', flash: .35, quake: 3, pan: -.3 },
    ],
  },
  // What she found. Nobody says what it is, and he doesn't ask.
  found: {
    len: 13.2,
    shots: [{ at: 0, pic: 'storm-found', fade: 1.6, drift: -1, gleam: [880, 140, 160, 520, '#cfd8e8'] }],
    notes: [
      { at: .05, space: .2, loop: 'gale', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: .5, fade: 1.5 }, { at: .6, loop: 'lap', level: .9, fade: 1.5 }, { at: 2.4, cue: 'yhum', level: .7, pan: -.2 }, { at: 6.6, cue: 'sob', level: .4, pan: -.1 }, { at: 8.8, cue: 'under', level: .9 }, { at: 9.2, voice: 'girl_hum', ghost: true },
    ],
  },
  // The way home. It is quiet there, and it stays quiet for the rest of his life.
  hollow: {
    len: 14.6,
    shots: [{ at: 0, pic: 'storm-home', fade: 2, living: ['ash'], drift: 1 }],
    notes: [
      { at: .05, space: .06, loop: 'gale', level: 0, fade: 1.5 }, { at: .05, loop: 'lap', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: .12, fade: 2 }, { at: .4, loop: 'wind', level: .25, fade: 3 }, { at: 3, cue: 'creak', level: .6, pan: .3 }, { at: 5.2, voice: 'papa_breathe' }, { at: 8.2, cue: 'creak', level: .4, pan: -.4 }, { at: 10.4, voice: 'girl_papa', ghost: true }, { at: 12.7, cue: 'thunder', flash: .8, quake: 5 }, { at: 12.75, loop: 'gale', level: 1, fade: .4 },
    ],
  },
  // Her hand lies on his blade. She tells him how it ends, and he doesn't understand her yet.
  laid: {
    len: 14.4,
    shots: [{ at: 0, pic: 'storm-end', fade: 1.2, living: ['drip'], drift: -1, gleam: [560, 560, 640, 150, '#ffb98a'] }],
    notes: [
      { at: .05, space: .16, loop: 'gale', level: .3, fade: 1.5 }, { at: .05, loop: 'sea', level: .5, fade: 1 }, { at: 2.2, voice: 'veyra_put' }, { at: 7.4, cue: 'yfall', level: .7 }, { at: 9, cue: 'yspark', level: .8 }, { at: 9.8, cue: 'ybolt', level: 1, flash: .6, quake: 6 }, { at: 10.6, loop: 'gale', level: 1.1, fade: .8 }, { at: 11.8, cue: 'kshriek', level: .8, pan: -.6 }, { at: 12.8, cue: 'kshriek', level: .8, pan: .6 },
    ],
  },
  // No wind at all. A small light out on the water, and something very large underneath it.
  calm: {
    len: 16.4,
    shots: [{ at: 0, pic: 'storm-calm', fade: 2.4, drift: 1, gleam: [420, 250, 760, 330, '#ffc27a'] }],
    notes: [
      { at: .05, space: .3, loop: 'gale', level: 0, fade: 1.5 }, { at: .05, loop: 'sea', level: .35, fade: 2 }, { at: .6, loop: 'shore', level: .7, fade: 3 }, { at: 3.4, voice: 'girl_song', ghost: true }, { at: 3.9, cue: 'under', level: .7 }, { at: 13, cue: 'deep', level: 1, quake: 3 }, { at: 13.6, loop: 'shore', level: 0, fade: 2 },
    ],
  },
  // His own boat has waited for him out there all this time. He takes the anchor with him.
  boat: {
    len: 12.4,
    shots: [{ at: 0, pic: 'sea-boat', fade: 2, drift: -1, gleam: [120, 420, 1000, 260, '#ffd08a'] }],
    notes: [
      { at: .05, space: .16, loop: 'stillsea', level: .8, fade: 1.5 }, { at: .05, loop: 'shore', level: 0, fade: 1 }, { at: .05, loop: 'sea', level: .15, fade: 2 }, { at: 1.6, cue: 'creak', level: .8, pan: .3 }, { at: 3.2, voice: 'papa_breathe' }, { at: 5.6, cue: 'adrag', level: .9, pan: .2 }, { at: 6.4, cue: 'creak', level: .6, pan: .2 }, { at: 8.2, cue: 'adrag', level: 1 }, { at: 8.4, cue: 'effort', level: .8 }, { at: 10.2, voice: 'girl_hum', ghost: true },
    ],
  },
  // Behind all that hair somebody very small is asleep.
  her: {
    len: 10.4,
    shots: [{ at: 0, pic: 'sea-her', fade: 2.2, drift: 1, gleam: [430, 160, 420, 400, '#ffe2a8'] }],
    notes: [
      { at: .05, space: .3, loop: 'stillsea', level: .5, fade: 1.5 }, { at: 5.2, voice: 'girl_papa' }, { at: 6.6, cue: 'odrip', level: .5, pan: .4 }, { at: 7.4, voice: 'papa_breathe' },
    ],
  },
  // She has counted the days too. Then it came to her as well, and it said the same word it said to him.
  waited: {
    len: 21.4,
    shots: [{ at: 0, pic: 'sea-wait', fade: 2.4, drift: 1, gleam: [90, 60, 240, 300, '#cfe0ff'] }, { at: 10.6, pic: 'sea-took', fade: 1.6, drift: -1 }],
    notes: [
      { at: .05, space: .22, loop: 'stillsea', level: 0, fade: 1.5 }, { at: .1, loop: 'sea', level: .4, fade: 2 }, { at: 1.6, cue: 'scratch', level: .8, pan: .2 }, { at: 2.5, cue: 'scratch', level: .8, pan: .22 }, { at: 3.3, cue: 'scratch', level: .8, pan: .24 }, { at: 4.4, cue: 'scratch', level: .7, pan: .2 }, { at: 5.4, voice: 'girl_waited' }, { at: 7.6, cue: 'scratch', level: .5, pan: .2 }, { at: 9.4, cue: 'deep', level: .8 },
      { at: 10.4, loop: 'void', level: .8, fade: 1.2 }, { at: 11.4, cue: 'emerge', level: .7 }, { at: 13.2, voice: 'girl_papa', ghost: true }, { at: 15.6, voice: 'demon_good' }, { at: 18.6, cue: 'pact', level: 1, flash: .7, quake: 6 }, { at: 18.7, loop: 'void', level: 0, fade: .8 }, { at: 18.8, loop: 'sea', level: 0, fade: 1.2 }, { at: 19.4, cue: 'under', level: 1 },
    ],
  },
  // The hand that couldn't strike him closes around the two of them.
  hold: {
    len: 13.6,
    shots: [{ at: 0, pic: 'sea-hold', fade: 2.6, drift: 1, gleam: [200, 330, 880, 260, '#ffb98a'] }],
    notes: [{ at: .05, space: .26, loop: 'stillsea', level: .5, fade: 2 }, { at: 3.6, voice: 'girl_came' }, { at: 6.4, cue: 'osob', level: .35 }, { at: 9.2, voice: 'papa_breathe' }],
  },
  // It keeps its word: whoever gives it back goes down. He has known that, and he doesn't let go of her.
  sink: {
    len: 23,
    shots: [{ at: 0, pic: 'sea-sink', fade: 3.4, up: 58, fall: 80, gleam: [420, 0, 440, 420, '#bfe6ff'] }],
    notes: [{ at: .05, space: .42, loop: 'stillsea', level: 0, fade: 2 }, { at: .2, cue: 'under', level: 1 }, { at: .4, loop: 'flood', level: .45, fade: 3 }, { at: 4.6, voice: 'girl_song', ghost: true }, { at: 15, loop: 'flood', level: 0, fade: 5 }, { at: 16.4, loop: 'hush', level: 0, fade: 6 }],
  },
};
for (const t of Object.values(TALES)) t.notes.sort((a, b) => a.at - b.at);
/** Every picture any tale needs, plus the layers that move on top of them. */
export const PICTURES = [...new Set([...Object.values(TALES).flatMap(t => t.shots.map(s => s.pic)), 'raid-hand-man', 'raid-hand-girl', 'cell-years', 'wave'])];
