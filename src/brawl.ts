import type { EnemyKind } from './story-enemies';
import { CHARACTERS, type CharacterDef } from './characters';
import type { Fighter } from './fighter';
import type { Difficulty, MatchKind } from './preferences';

// Local LF2-style battles: team layouts, the stage mode's waves, and the numbers the result screen
// shows. The Game runs them; this module only decides who fights where.

export const MATCH_LABEL: Record<MatchKind, string> = { test: 'Character test', duel: '1 v 1', '2v2': '2 v 2', '1v3': '1 v 3', ffa: 'Free-for-all', '3v3': '3 v 3', story: 'Story', stage: 'Endless' };
export const MATCH_HINT: Record<MatchKind, string> = {
  test: 'Choose any fighter · unlimited health and energy · practice dummy or sparring bot',
  duel: 'Rounds against one bot',
  '2v2': 'You and a bot partner against two',
  '1v3': 'You against a gang of three',
  ffa: 'Four fighters, everyone for themselves',
  '3v3': 'Two teams of three',
  story: 'Five acts · free captive allies · relics · four bosses to unlock',
  stage: 'Survival · mixed enemy waves · recurring champions and bosses',
};

export type Role = 'hero' | 'wraith' | 'champion' | 'boss';

export interface Slot {
  def: CharacterDef;
  team: number;
  human: boolean;
  x: number; z: number; facing: 1 | -1;
  color?: string;
  role: Role;
}

// Team colours for rings and name tags: you are gold; your side is blue; rivals red, then green and violet
export const YOU_COLOR = '#ffd75e';
export const TEAM_COLORS = ['#65ceff', '#ff8d88', '#9dff8a', '#d59bff'];

const LANES = [372, 418, 462];

/** Characters for the other slots: every fighter once before anyone repeats, in a shuffled order. */
function pickOthers(you: CharacterDef, n: number, rand: () => number): CharacterDef[] {
  const pool = CHARACTERS.filter((c) => c.id !== you.id);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  const out: CharacterDef[] = [];
  for (let i = 0; i < n; i++) out.push(i < pool.length ? pool[i] : CHARACTERS[Math.floor(rand() * CHARACTERS.length)]);
  return out;
}

/** Who fights in a local brawl: you first, then your allies, then everyone else. */
export function brawlSlots(kind: MatchKind, you: CharacterDef, rand: () => number): Slot[] {
  const sizes: Record<Exclude<MatchKind, 'test' | 'story' | 'duel' | 'stage'>, number[]> = { '2v2': [2, 2], '1v3': [1, 3], ffa: [1, 1, 1, 1], '3v3': [3, 3] };
  if (kind === 'story' || kind === 'test' || kind === 'duel' || kind === 'stage') return [{ def: you, team: 0, human: true, x: 420, z: 418, facing: 1, role: 'hero' }];
  const teams = sizes[kind];
  const others = pickOthers(you, teams.reduce((a, b) => a + b, 0) - 1, rand);
  const slots: Slot[] = [];
  // Two sides face off across the causeway; a free-for-all starts from the four corners
  const corners: Array<[number, number, 1 | -1]> = [[540, 385, 1], [1060, 385, -1], [540, 455, 1], [1060, 455, -1]];
  teams.forEach((size, team) => {
    for (let i = 0; i < size; i++) {
      const def = slots.length === 0 ? you : others.shift()!;
      let x: number, z: number, facing: 1 | -1;
      if (kind === 'ffa') [x, z, facing] = corners[team];
      else {
        facing = team === 0 ? 1 : -1;
        x = (team === 0 ? 560 : 1040) - facing * (i % 2) * 60;
        z = size === 1 ? LANES[1] : LANES[[1, 0, 2][i % 3]];
      }
      slots.push({ def, team, human: slots.length === 0, x, z, facing, role: 'hero' });
    }
  });
  // A repeated character wears its alternate colours so the two read apart
  const seen = new Set<string>();
  for (const s of slots) { if (seen.has(s.def.id)) s.color = s.def.altColor; seen.add(s.def.id); }
  return slots;
}

// ---- Stage mode: waves of Tide Wraiths, then a champion, then the Tide Lord ------------------

export interface WaveSpawn { role: 'wraith' | 'champion' | 'boss'; enemy?: EnemyKind }
const mob = (enemy: EnemyKind): WaveSpawn => ({ role: 'wraith', enemy });
export const WAVES: WaveSpawn[][] = [
  [mob('raider'), mob('raider'), mob('raider')],
  [mob('raider'), mob('slinger'), mob('raider'), mob('slinger')],
  [mob('bruiser'), mob('raider'), mob('slinger'), { role: 'champion', enemy: 'pikeguard' }],
  [mob('raider'), mob('bruiser'), mob('slinger'), mob('raider'), mob('bruiser'), mob('slinger')],
  [{ role: 'boss', enemy: 'warden' }, mob('cinder'), mob('pikeguard')],
];
/** Opening story encounters lead into an endless, bounded queue of mixed enemies. */
export function endlessWave(number: number): WaveSpawn[] {
  const wave = Math.max(1, Math.floor(number));
  if (wave <= WAVES.length) return WAVES[wave - 1].map(s => ({ ...s }));
  const kinds: EnemyKind[] = ['raider', 'slinger', 'pikeguard', 'bruiser', 'cinder'];
  const count = Math.min(24, 5 + Math.floor(wave / 2));
  const queue: WaveSpawn[] = Array.from({ length: count }, (_, i) => mob(kinds[(i + wave) % kinds.length]));
  if (wave % 5 === 0) queue[0] = { role: 'boss', enemy: (['warden', 'glasswitch', 'regent', 'sevrin'] as EnemyKind[])[(Math.floor(wave / 5) - 1) % 4] };
  else if (wave % 3 === 0) queue[Math.floor(count / 2)] = { role: 'champion', enemy: 'pikeguard' };
  return queue;
}
export const waveHealthScale = (wave: number): number => 1 + Math.min(1.5, Math.max(0, wave - 5) * 0.045);
export const STAGE_MAX_ON_SCREEN = 4;

/** A spectre of a fighter risen from the tide: fragile, no energy for specials, softer fists. */
export function wraithDef(d: CharacterDef): CharacterDef {
  return { ...d, name: `${d.name}'s Wraith`, maxHp: Math.round(d.maxHp * 0.42), mpRegen: 0, punchDamage: [Math.max(3, Math.round(d.punchDamage[0] * 0.8)), Math.max(4, Math.round(d.punchDamage[1] * 0.8))] };
}

/** The last wave's Tide Lord: a full fighter with a much longer health bar. */
export function bossDef(d: CharacterDef): CharacterDef {
  return { ...d, maxHp: Math.round(d.maxHp * 1.8), mpRegen: d.mpRegen * 1.3 };
}

/** Wraiths fight a notch easier than the difficulty you picked; champions at it. */
export const WRAITH_LEVEL: Record<Difficulty, Difficulty> = { easy: 'easy', normal: 'easy', hard: 'normal', crazy: 'hard' };

/** 1 v 3 is a hero against a gang: its members carry this share of their usual health. */
export const GANG_HP: Record<Difficulty, number> = { easy: 0.55, normal: 0.7, hard: 0.85, crazy: 1 };

// ---- Bots in a crowd ---------------------------------------------------------------------------

type Rivals = (a: Fighter, b: Fighter) => boolean;

/**
 * Each bot chooses a nearby rival independently. Keep a small preference for its current foe
 * so it does not flip between two targets every tick; crowds may all chase the same fighter.
 */
export function pickTarget(f: Fighter, fighters: Fighter[], rivals: Rivals, targets: Map<Fighter, Fighter>): Fighter | null {
  const open = fighters.filter((o) => o !== f && o.alive && rivals(f, o));
  if (!open.length) { targets.delete(f); return null; }
  const score = (o: Fighter) => Math.hypot(o.x - f.x, (o.z - f.z) * 2);
  let best = open[0];
  for (const o of open) if (score(o) < score(best)) best = o;
  const cur = targets.get(f);
  if (cur && open.includes(cur) && score(cur) < score(best) + 110) best = cur;
  targets.set(f, best);
  return best;
}

// ---- Result screen ---------------------------------------------------------------------------

export interface FighterStats { kills: number; damage: number; taken: number; mp: number; picks: number }
export const emptyStats = (): FighterStats => ({ kills: 0, damage: 0, taken: 0, mp: 0, picks: 0 });

export interface ResultRow { id: string; name: string; label: string; team: number; you: boolean; alive: boolean; color: string; stats: FighterStats }
export interface BattleResult {
  retryable?: boolean;
  kind: MatchKind;
  outcome: 'win' | 'lose' | 'draw' | 'clear';
  title: string;
  subtitle: string;
  seconds: number;
  rows: ResultRow[];
  wave?: number;     // stage: waves cleared
  wraiths?: number;  // stage: spectres sent back to the sea
  storySummary?: {score:number;challenges:number;relics:number;difficulty:string;rescues:number;allies:number};
}
