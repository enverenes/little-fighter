export type Difficulty = 'easy' | 'normal' | 'hard' | 'crazy';
export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard', 'crazy'];
/** Modes are chosen before fighters; legacy kinds remain for shared simulation. */
export type MatchKind = 'test' | 'story' | 'duel' | '2v2' | '1v3' | 'ffa' | '3v3' | 'stage';
export const MATCHES: MatchKind[] = ['story', 'stage', 'test'];
export type ArenaId = 'harbor' | 'tidegate' | 'saltworks' | 'foundry';
export const ARENAS: ArenaId[] = ['harbor', 'tidegate', 'saltworks', 'foundry'];
export interface Preferences { leftHanded: boolean; largeControls: boolean; haptics: boolean; music: boolean; effects: boolean; trained: boolean; difficulty: Difficulty; match: MatchKind; arena: ArenaId }
const defaults: Preferences = { leftHanded: false, largeControls: false, haptics: true, music: true, effects: true, trained: false, difficulty: 'normal', match: 'story', arena: 'harbor' };
export function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem('little-fighter.preferences') ?? '{}');
    const prefs = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, typeof saved?.[key] === typeof value ? saved[key] : value])) as unknown as Preferences;
    if (!DIFFICULTIES.includes(prefs.difficulty)) prefs.difficulty = defaults.difficulty;
    if (!MATCHES.includes(prefs.match)) prefs.match = defaults.match;
    if (!ARENAS.includes(prefs.arena)) prefs.arena = defaults.arena;
    return prefs;
  } catch { return { ...defaults }; }
}
export const preferences = readPreferences();
export function savePreferences() {
  try { localStorage.setItem('little-fighter.preferences', JSON.stringify(preferences)); } catch { /* Private mode can disable storage. */ }
  window.dispatchEvent(new Event('preferenceschange'));
}
