// What hangs in the game of its films, of its voices and of what he remembers. They are being made anew outside, picture by picture and line by line. Until one of them is here the game goes straight past its place: from one street into the next, and nobody says a word.
// To hang one in, its name goes into the list. Everything around it (tale.ts, scenes.ts, past.ts) has stayed where it was.
import type { Panel } from './tale';

/** The films. */
export const HUNG: ReadonlySet<Panel> = new Set<Panel>([]);
/** Whoever is heard: only his breath. */
const SPEAKS: ReadonlySet<string> = new Set(['papa_breathe']);
/** Whether he walks through what he remembers. The evening with the wooden swords isn't one of those: it is played, and it stays. */
export const DREAMS = false;
/** Whether what happens in the streets is played out in full, or only the stretches in which somebody comes and goes (Scene.brief). */
export const WHOLE = false;
/** What something in the deep answers with instead of a voice. */
export const GROAN = { name: 'osob', pitch: .6 } as const;
export const speaks = (name: string) => SPEAKS.has(name);
