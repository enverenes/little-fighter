import { CHARACTERS, type CharacterDef, type Command, type MoveSpec } from './characters';
import type { WeaponKind } from './weapons';

export type EnemyKind = 'raider' | 'slinger' | 'bruiser' | 'pikeguard' | 'cinder' | 'warden' | 'glasswitch' | 'regent' | 'sevrin';
export interface EnemyProfile {
  boss?: boolean;
  name: string;
  base: string;
  hp: number;
  speed: number;
  damage: number;
  range: [number, number];
  commands: Command[];
  weapon?: WeaponKind;
  description: string;
}

/** First story enemy family. Dedicated enemy art shares the proven fighter simulation. */
export const STORY_ENEMIES: Record<EnemyKind, EnemyProfile> = {
  raider: {
    name: 'Tide Raider', base: 'kade', hp: 0.42, speed: 0.95, damage: 0.7,
    range: [0, 55], commands: [],
    description: 'A fragile close-range fighter. Closes the lane and attacks in short bursts.',
  },
  slinger: {
    name: 'Reef Slinger', base: 'kaito', hp: 0.34, speed: 0.85, damage: 0.6,
    range: [145, 250], commands: ['D>A'],
    description: 'Holds the back line and throws short stone volleys. Vulnerable when cornered.',
  },
  bruiser: {
    name: 'Breakwater Brute', base: 'bastion', hp: 0.7, speed: 0.68, damage: 0.85,
    range: [0, 70], commands: [],
    description: 'A slower, tougher brawler. Long wind-ups leave room to sidestep.',
  },
  pikeguard: {
    name: 'Salt Pikeguard', base: 'ronin', hp: 0.62, speed: 0.78, damage: 0.8,
    range: [0, 75], commands: ['D^A'],
    description: 'A disciplined spear guard. Long thrusts and a low sweep; punish the recovery.',
  },
  cinder: {
    name: 'Cinder Keeper', base: 'sora', hp: 0.45, speed: 0.8, damage: 0.6,
    range: [130, 230], commands: ['D>A','D^A'],
    description: 'Throws embers and marks the floor for a delayed flare. Close in before the next cast.',
  },
  warden: {
    name: 'Morrow', base: 'bastion', hp: 2.7, speed: 0.74, damage: 1.1, boss: true,
    range: [0, 62], commands: ['D^A','D>J'],
    description: 'Chain Warden. Jump his bell shockwave. Toll of the Chained snaps the outer lanes, then the middle; jump or move between them.',
  },
  glasswitch: {
    name: 'Veyra', base: 'kaito', hp: 2.5, speed: 1.08, damage: 1.0, boss: true,
    range: [0, 55], commands: ['D>A','D>J'],
    description: 'Glass Tempest. Crystal volleys and a travelling kick. When her Shatter Crown forms, get behind her before the five blades fire.',
  },
  regent: {
    name: 'Nacre', base: 'sora', hp: 3.7, speed: 0.8, damage: 1.15, boss: true,
    range: [0, 65], commands: ['D>A','D^A'],
    description: 'Hollow Regent. Seeking pearls and delayed eruptions. Drowned Coronation marks five tiles; leave them before the royal spears descend.',
  },
  sevrin: {
    name: 'Sevrin', base: 'ronin', hp: 3.1, speed: 1.18, damage: 1.05, boss: true,
    range: [0, 60], commands: ['D>A','D^A','D>J'],
    description: 'The Stillhand. An exacting pressure engineer. Sidestep Fault Needle, leave Vice Meridian sideways, avoid the Backpressure tripwire, and escape or jump the contracting edge of Zero Hour.',
  },

};

const CUSTOM_KITS: Partial<Record<EnemyKind, Partial<Record<Command, MoveSpec>>>> = {
  sevrin: {
    'D>A': { name: 'Fault Needle', archetype: 'fault_needle', mp: 24, damage: 20, range: 300, delay: 24, ticks: 12, knockdown: true },
    'D^A': { name: 'Vice Meridian', archetype: 'vice_meridian', mp: 30, damage: 24, range: 220, delay: 28, ticks: 24, knockdown: true },
    'D>J': { name: 'Backpressure', archetype: 'backpressure', mp: 28, damage: 18, delay: 30, lifetime: 160, knockdown: true },
  },
  pikeguard: { 'D^A': { name: 'Salt Sweep', archetype: 'sweep', mp: 20, damage: 11, knockdown: true } },
  cinder: {
    'D>A': { name: 'Lantern Ember', archetype: 'projectile', mp: 12, damage: 10 },
    'D^A': { name: 'Cinder Mark', archetype: 'geyser', mp: 24, damage: 14, range: 240, delay: 42 },
  },
  warden: {
    'D>A': { name: 'Warden’s Lunge', archetype: 'dash_slash', mp: 20, damage: 15, speed: 5, ticks: 12, knockdown: true },
    'D^A': { name: 'Dead Bell', archetype: 'ground_slam', mp: 20, damage: 23, radius: 115, selfStunTicks: 26 },
    'D>J': { name: 'Breakwater Rush', archetype: 'dash_slash', mp: 24, damage: 19, speed: 7, ticks: 16, knockdown: true },
  },
  glasswitch: {
    'D^A': { name: 'Prism Reversal', archetype: 'uppercut', mp: 24, damage: 18, launchVy: 10, knockdown: true },
    'D>A': { name: 'Glass Choir', archetype: 'volley', mp: 18, damage: 9, shots: 3, every: 12, extraMp: 3 },
    'D>J': { name: 'Stormwheel', archetype: 'whirlwind', mp: 28, damage: 7, speed: 3.8, ticks: 32, hitInterval: 12 },
  },
  regent: {
    'D>J': { name: 'Royal Procession', archetype: 'dash_slash', mp: 26, damage: 20, speed: 6, ticks: 18, knockdown: true },
    'D>A': { name: 'Seeking Pearl', archetype: 'homing', mp: 18, damage: 16, passes: 1 },
    'D^A': { name: 'Drowned Court', archetype: 'geyser', mp: 30, damage: 20, range: 380, delay: 48 },
  },
};
export function storyEnemyDef(kind: EnemyKind): CharacterDef {
  const profile = STORY_ENEMIES[kind];
  const base = CHARACTERS.find(c => c.id === profile.base)!;
  return {
    ...base, spriteId: `enemy-${kind}`, ultimateId: profile.boss ? kind as CharacterDef['ultimateId'] : undefined, weaponClass: 'unarmed', name: profile.name, maxHp: Math.round(base.maxHp * profile.hp),
    ...(kind === 'sevrin' ? {color:'#e8dcc4',altColor:'#596f7b',tagline:'The Stillhand · pressure duelist',look:{skin:'#b98966',hair:'#242830',hairStyle:'swept' as const,glove:'#ab7f3c',shoe:'#202731'},stats:{power:4,speed:5,energy:3}} : {}),
    walkSpeed: base.walkSpeed * profile.speed, walkSpeedZ: base.walkSpeedZ * profile.speed,
    runSpeed: base.runSpeed * profile.speed,
    kit: { ...base.kit, ...CUSTOM_KITS[kind] },
    fx: kind === 'sevrin' ? { aura: '#e8b459', accent: '#fff1c4', ghost: '#8b774c' } : kind === 'cinder' ? { aura: '#ffb05c', accent: '#ffe0a0', ghost: '#c85f3a' } : profile.boss ? { aura: kind === 'warden' ? '#90d4c1' : kind === 'regent' ? '#ddd4ff' : '#72f0e0', accent: '#f2eee2', ghost: '#568dab' } : base.fx,
    attackOverrides: {
      ...(kind === 'bruiser' || kind === 'warden' ? { punch1: { startup: 12, recovery: 16, reach: 48 }, punch2: { startup: 14, recovery: 18, reach: 54 } } : {}),
      ...(kind === 'pikeguard' ? { punch1: { startup: 10, active: 4, recovery: 18, reach: 80 }, punch2: { startup: 12, active: 4, recovery: 20, reach: 86 }, sweep: { startup: 18, recovery: 22 } } : {}),
      ...(kind === 'warden' ? { slam: { startup: 36 }, dashatk: { startup: 26, recovery: 28 } } : {}),
      ...(profile.boss ? { special: { startup: 28, recovery: 22 }, cast: { startup: 32, recovery: 30 }, whirl: { startup: 24, recovery: 24 } } : {}),
      ...(kind === 'sevrin' ? { punch1: { startup: 9, reach: 52 }, punch2: { startup: 11, reach: 58 } } : {}),
    },
    mpRegen: profile.boss ? 0.28 : profile.commands.length ? 0.12 : 0,
    lore: profile.boss ? {
      title: kind==='sevrin'?'The Stillhand':kind==='warden'?'The Chain Warden':kind==='glasswitch'?'The Glass Seer':'The Drowned Regent',
      bio:profile.description,
      quote:kind==='sevrin'?'Precision is a courtesy.':kind==='warden'?'The sentence begins.':kind==='glasswitch'?'A perfect fracture.':'Gather all the legions.',
      intro:kind==='sevrin'?'You are already out of time.':kind==='warden'?'The bell tolls for you.':kind==='glasswitch'?'I see every flaw.':'Gather all the legions.',
      win:kind==='sevrin'?'Exactly as measured.':kind==='warden'?'The bell falls silent.':kind==='glasswitch'?'Another flaw corrected.':'The depths remember their king.',
      lose:kind==='sevrin'?'One error... was enough.':kind==='warden'?'Even iron breaks.':kind==='glasswitch'?'I never saw this fracture.':'The tide... recedes.',
    } : base.lore,
    punchDamage: base.punchDamage.map(d => Math.max(3, Math.round(d * profile.damage))) as [number, number],
  };
}

export const STORY_BEATS = [
  'THE CAUSEWAY', 'REEF AMBUSH', 'THE GATEKEEPER', 'BREAKWATER SIEGE', 'THE TIDE LORD',
];
