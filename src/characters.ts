// Data-driven character definitions — the spiritual successor of LF2's .dat files.
// A character is stats + a kit of three command moves. Every move is built from
// a reusable melee/movement archetype and reads from the character's own frames.

import type { AttackSpec, FighterState } from './fighter';

export const HERO_IDS = ['ronin','kaito','bastion','kade','sora','isana'] as const;
export type HeroId = typeof HERO_IDS[number];
export type Command = 'D>A' | 'D^A' | 'D>J';
export const COMMAND_LABEL: Record<Command, string> = { 'D>A': 'D ► A', 'D^A': 'D ▲ A', 'D>J': 'D ► J' };

export type Archetype =
  | 'dash_slash'      // fast forward dash with an active slash (passThrough = iai)
  | 'uppercut'        // rising strike that launches
  | 'multi_hit'       // 2-3 rapid slashes stepping forward
  | 'blink_strike'    // teleport behind the opponent, then strike
  | 'ironclad_reversal' // absorb one hit, then retaliate with an armored radial blast
  | 'counter_stance'  // brief guard; a hit taken during it is negated and answered
  | 'ground_slam'     // overhead strike that knocks down everyone in a radius
  | 'whirlwind'       // spinning attack hitting both sides repeatedly
  | 'armored_charge'  // long wind-up heavy strike with super armor
  | 'leap_slam'       // forward jump ending in a downward strike + shockwave
  | 'dive_kick'       // quick forward hop, then a diving strike that hits on the way down
  | 'flurry'          // many very fast stationary hits, the last one launches
  | 'projectile'
  | 'sweep'           // fast low cut that cannot be blocked
  // LF2-style signature mechanics
  | 'volley'          // hold attack to keep throwing (Davis / Henry rapid fire)
  | 'cyclone'         // travelling tornado that drags enemies in; hold attack to keep spinning
  | 'fire_rush'       // armored charge that leaves a burning trail (Firen's blaze run)
  | 'homing'          // a spirit that hunts the nearest enemy and strikes twice (Dennis's chase ball)
  | 'mirror'          // allied water reflections that independently pursue enemies
  | 'geyser'          // an ice column erupts under the enemy ahead (Freeze's icicles)
  | 'fault_needle'    // pressure cut travelling along a fixed marked seam
  | 'vice_meridian'   // two jaws contract along the depth axis
  | 'backpressure'    // physical retreat leaves a proximity tripwire
  | 'harpoon';        // a harpoon on a line: a hooked rival is reeled in straight into a catch

export interface MoveSpec {
  empowered?: boolean;
  ultimate?: boolean;
  name: string;
  archetype: Archetype;
  mp: number;
  damage: number;          // per hit
  knockdown?: boolean;
  speed?: number;          // dash_slash / whirlwind drift (px per tick)
  ticks?: number;          // dash_slash / whirlwind duration
  passThrough?: boolean;   // dash_slash: hits from either side (iai)
  launchVy?: number;       // uppercut
  hits?: number;           // multi_hit
  stepPx?: number;         // multi_hit: forward step per hit
  finisherKnockdown?: boolean; // multi_hit: last slash knocks down (default true)
  invulnTicks?: number;    // blink_strike
  windowTicks?: number;    // counter_stance
  radius?: number;         // ground_slam / leap_slam
  selfStunTicks?: number;  // ground_slam: extra recovery
  hitInterval?: number;    // whirlwind
  chargeTicks?: number;    // armored_charge
  distance?: number;       // leap_slam / dive_kick forward distance
  segTicks?: number;       // multi_hit / flurry: ticks per hit
  anim?: FighterState;     // which of the character's animations to show (optional)
  knockVx?: number;        // knockdown push velocity override
  fall?: number;           // fall points per hit override
  guard?: number;          // guard points per blocked hit override
  shots?: number;          // volley: darts in a full volley
  every?: number;          // volley: ticks between darts while attack is held
  extraMp?: number;        // volley: MP per extra volley dart or added multi-hit strike
  pull?: number;           // cyclone: radius that drags enemies in
  holdTicks?: number;      // cyclone: extra spin while attack is held
  drain?: number;          // cyclone: MP per extra tick of spin
  passes?: number;         // homing: strikes before it fades
  clones?: number;         // mirror: how many
  lifetime?: number;       // mirror: ticks each clone lasts
  range?: number;          // geyser: how far ahead it can erupt; harpoon: length of the line
  delay?: number;          // geyser: telegraph before the eruption
}

export interface Look {
  skin: string;
  hair: string;
  hairStyle: 'spiky' | 'swept';
  glove: string;
  shoe: string;
}

export interface CharacterDef {
  id: string;
  /** Optional visual identity for story enemies sharing a combat kit. */
  spriteId?: string;
  /** A unique signature independent of the shared movement kit. */
  ultimateId?: 'warden' | 'glasswitch' | 'regent' | 'sevrin';
  name: string;
  tagline: string;
  color: string;
  altColor: string; // used when both players pick the same character
  look: Look;
  maxHp: number;
  mpRegen: number;
  walkSpeed: number;
  walkSpeedZ: number;
  runSpeed: number;
  punchDamage: [number, number]; // punch1, punch2
  stats: { power: number; speed: number; energy: number }; // 1–5, select screen
  kit: Record<Command, MoveSpec>;
  // Per-move tweaks to the shared frame data (e.g. a sword's longer reach)
  attackOverrides?: Partial<Record<FighterState, Partial<AttackSpec>>>;
  fx: { aura: string; accent: string; ghost: string }; // effect palette
  weaponClass: 'katana' | 'saber' | 'greatsword' | 'shortblade' | 'harpoon' | 'unarmed';
  lore: {
    title: string; bio: string; quote: string; intro: string; win: string; lose: string;
    rivalry?: { target: string; line: string };
  };
}

export const WORLD = {
  name: 'The Sundered Coast',
  arena: 'Kessai Tidegate',
  tagline: 'A stolen bell. A coast worth coming home to.',
  premise: 'After the Salt War, the Tidebrand was reforged into the harbor bell’s bronze heart. Its note keeps the drowned resonators silent. When Nacre steals that heart, dockside fighter Kade must bring the coast together before the black tide takes their homes.',
  arenaLore: 'A cracked stone causeway between two toppled torii pillars, walkable only at low tide. The salt rings on the pillars mark how high the sea will be when the fight is over.',
  howToPlay: [
    'Arrows move; up and down change your lane. Tap a direction twice to run.',
    'A attacks (tap again to combo). S jumps. Tap D just before a hit to guard — sweeps still land.',
    'Walk into a dizzy opponent to grab: A strikes, S throws (hold a direction to aim). Tap buttons or flick the stick to break free.',
    'Run + D rolls. S while knocked flying lands on your feet. Up/down in a jump drifts across lanes.',
    'Specials work mid-jump and out of a punch; A after a shot fires again. Milk heals, beer refills MP.',
    'Specials: tap D, then a direction, then A or S. Each costs MP; MP refills over time.',
    'Zero their health before the tide comes in. Win untouched for a PERFECT.',
  ],
};

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'ronin',
    name: 'Ronin',
    tagline: 'Wandering swordsman',
    weaponClass: 'katana',
    fx: { aura: '#ff4d6a', accent: '#ffd0d8', ghost: '#ff4d6a' },
    lore: {
      title: "The Debt-Keeper",
      bio: "Once the Salt War's finest duelist, Ronin broke his oath to save a village. He has mistaken survival for a debt ever since. Captured defending Harbor Road, he finds an unexpected reason to stay when Kade cuts him free: people who ask for his company, not his sacrifice.",
      quote: "The blade remembers. I do not.",
      intro: "Draw, or walk away. Your choice.",
      win: "Stay down. The tide is kinder than I am.",
      lose: "So. The debt outlives me.",
      rivalry: { target: "bastion", line: "Your order sent boys to die at the Salt War, Bastion. I buried them. Now step aside." },
    },
    color: '#8b2a3a',
    altColor: '#4a2a6b',
    look: { skin: '#e6c3a3', hair: '#2a1a22', hairStyle: 'swept', glove: '#3a2a2a', shoe: '#2a1a22' },
    maxHp: 105,
    mpRegen: 0.13,
    walkSpeed: 2.2,
    walkSpeedZ: 1.4,
    runSpeed: 4.8,
    punchDamage: [6, 8],
    stats: { power: 4, speed: 4, energy: 3 },
    kit: {
      'D>A': { name: 'Iai Slash', archetype: 'dash_slash', mp: 28, damage: 22, speed: 9, ticks: 14, knockdown: true, passThrough: true },
      'D^A': { name: 'Parry Stance', archetype: 'counter_stance', mp: 22, damage: 26, windowTicks: 24, knockdown: true },
      'D>J': { name: 'Shadow Step', archetype: 'blink_strike', mp: 60, damage: 26, invulnTicks: 12, knockdown: true },
    },
    attackOverrides: {
      // Sword reach measured from the slash pixels; longer active window so the
      // visible arc and the hit window match
      // One wind-up key in the pack, so the startup is 6 ticks: the raised blade reads
      punch1:  { reach: 102, startup: 6, active: 6, recovery: 6 },
      punch2:  { reach: 107, startup: 6, active: 6, recovery: 8, stepPx: 1.4 },
      finisher: { reach: 107 },
      runatk:  { reach: 107 },
      jumpatk: { reach: 102 },
      uppercut: { reach: 81 },
      dashatk: { reach: 92 },
      swing:   { reach: 107 },
    },
  },
  {
    id: 'kaito',
    name: 'Kaito',
    tagline: 'Swift blade of the coast',
    weaponClass: 'saber',
    fx: { aura: '#4de3ff', accent: '#e0fbff', ghost: '#4de3ff' },
    lore: {
      title: "The Storm Runner",
      bio: "Raised on fishing skiffs, Kaito learned to read waves before letters. His grandmother kept the truth that the Tidebrand became the harbor bell, and made him promise silence. As the stolen heart awakens the old sea road, he must decide whom that silence protects.",
      quote: "Faster than the tide.",
      intro: "Catch me if you can, slowpoke!",
      win: "Told you. Nobody outruns the storm.",
      lose: "Tide got me. Not fair...",
      rivalry: { target: "kade", line: "You swing like a drunk on a deck, Kade. Let me show you footwork." },
    },
    color: '#2f4bd6',
    altColor: '#1f8a7a',
    look: { skin: '#e6c3a3', hair: '#1a1a2e', hairStyle: 'spiky', glove: '#e8ecf5', shoe: '#e8ecf5' },
    maxHp: 95,
    mpRegen: 0.14,
    walkSpeed: 2.5,
    walkSpeedZ: 1.55,
    runSpeed: 5.3,
    punchDamage: [5, 7],
    stats: { power: 3, speed: 5, energy: 4 },
    kit: {
      'D>A': { name: 'Storm Darts', archetype: 'volley', mp: 18, damage: 6, shots: 6, every: 7, extraMp: 5 },
      'D^A': { name: 'Sky Slash', archetype: 'uppercut', mp: 24, damage: 18, launchVy: 10, knockdown: true },
      'D>J': { name: 'Cyclone', archetype: 'cyclone', mp: 30, damage: 5, speed: 2.2, ticks: 48, hitInterval: 8, pull: 130, holdTicks: 60, drain: 0.4, knockdown: true },
    },
    attackOverrides: {
      // Sword reach measured from the slash pixels; longer active window so the
      // visible arc and the hit window match
      // One wind-up key in the pack, so the startup is 6 ticks: the raised blade reads
      punch1:  { reach: 93, startup: 6, active: 6, recovery: 6 },
      punch2:  { reach: 95, startup: 6, active: 6, recovery: 8 },
      finisher: { reach: 95 },
      runatk:  { reach: 95 },
      jumpatk: { reach: 93 },
      uppercut: { reach: 74 },
      dashatk: { reach: 84 },
      swing:   { reach: 95 },
    },
  },
  {
    id: 'bastion',
    name: 'Bastion',
    tagline: 'Ironclad champion',
    weaponClass: 'greatsword',
    fx: { aura: '#ffb347', accent: '#fff1c8', ghost: '#ffb347' },
    lore: {
      title: "The Last Wall of Hallow Keep",
      bio: "The last knight of the Hallowed Wall, Bastion inherited an oath to guard the Tidebrand long after the sword became the harbor bell. He served the coast by obeying its gates and laws. Chained for opening Morrow's prison cells, he finally begins to ask whom a wall should shelter.",
      quote: "Steel holds. Steel endures.",
      intro: "The Wall stands. Come and break yourself.",
      win: "The Wall holds. It always holds.",
      lose: "The Keep... forgive me.",
      rivalry: { target: "ronin", line: "You broke your oath to save them, Ronin. Show me what the oath should have meant." },
    },
    color: '#6e7f96',
    altColor: '#8a5a3a',
    look: { skin: '#d9c2a8', hair: '#3a3a44', hairStyle: 'swept', glove: '#4a4f5c', shoe: '#2e3140' },
    maxHp: 130,
    mpRegen: 0.11,
    walkSpeed: 1.8,
    walkSpeedZ: 1.2,
    runSpeed: 3.9,
    punchDamage: [8, 11],
    stats: { power: 5, speed: 2, energy: 2 },
    kit: {
      'D>A': { name: 'Furnace Rush', archetype: 'fire_rush', mp: 35, damage: 20, ticks: 36, speed: 6.4, knockdown: true },
      'D^A': { name: 'Earthbreaker', archetype: 'ground_slam', mp: 26, damage: 20, radius: 90, selfStunTicks: 10, knockdown: true },
      'D>J': { name: 'Ironclad Reversal', archetype: 'ironclad_reversal', mp: 45, damage: 28, windowTicks: 36, radius: 115, knockdown: true },
    },
    attackOverrides: {
      // Overhead cleave lands close; the two-handed thrust reaches far. Heavy normals:
      // the 2nd cleave (~53 fall) dizzies, the 3rd drops.
      punch1:  { reach: 40, active: 6, recovery: 10, fall: 30, guard: 30, stepPx: 0.6 },
      punch2:  { reach: 90, active: 6, recovery: 12, stepPx: 1.6 },
      finisher: { reach: 90 },
      runatk:  { reach: 90 },
      jumpatk: { reach: 40 },
      charge:  { reach: 96 },
      swing:   { reach: 90 },
    },
  },
  {
    id: 'kade',
    name: 'Kade',
    tagline: 'Bare-knuckle brawler',
    weaponClass: 'unarmed',
    fx: { aura: '#b5ff3d', accent: '#f0ffd0', ghost: '#b5ff3d' },
    lore: {
      title: "The Falcon of the Docks",
      bio: "Kade knows every dockside brawl and every family on Harbor Road. Mara, the bell keeper, still sends him to mend what his fights break. When raiders steal the bell's heart, proving himself stops being enough. The Falcon of the Docks must learn to bring people home.",
      quote: "Talk less. Swing more.",
      intro: "Hah! Finally, someone worth hitting!",
      win: "Haha! Who's next? Come on!",
      lose: "Ugh... lucky shot, that's all.",
      rivalry: { target: "kaito", line: "Pretty footwork, fish boy. Race you back to the harbor when this is done." },
    },
    color: '#6b8a2e',
    altColor: '#8a2e6b',
    look: { skin: '#c98b5a', hair: '#1a1410', hairStyle: 'spiky', glove: '#c98b5a', shoe: '#3a3a2a' },
    maxHp: 90,
    mpRegen: 0.15,
    walkSpeed: 2.7,
    walkSpeedZ: 1.6,
    runSpeed: 5.6,
    punchDamage: [5, 6],
    stats: { power: 3, speed: 5, energy: 3 },
    kit: {
      'D>A': { name: 'Falcon Dive', archetype: 'dive_kick', mp: 26, damage: 20, distance: 130, knockdown: true },
      'D^A': { name: 'Hundred Fangs', archetype: 'flurry', mp: 26, damage: 4, hits: 5, segTicks: 9, stepPx: 9, launchVy: 9, knockdown: true },
      'D>J': { name: 'Falcon Spirit', archetype: 'homing', mp: 30, damage: 14, passes: 2, knockdown: true },
    },
    attackOverrides: {
      punch1:  { reach: 43, active: 5, recovery: 6, stepPx: 1.8 },
      punch2:  { reach: 50, active: 5, recovery: 8, stepPx: 1.8 },
      finisher: { reach: 45 },
      runatk:  { reach: 50 },
      jumpatk: { reach: 50 },
      sweep:   { reach: 53 },
      swing:   { reach: 80 },
      multihit: { reach: 47 },
      dive: { reach: 66, laneReach: 44 },
    },
  },
  {
    id: 'sora', name: 'Sora', tagline: 'The quiet current', weaponClass: 'unarmed',
    color: '#28606a', altColor: '#963c43', fx: { aura: '#5abdad', accent: '#bde5d0', ghost: '#28606a' },
    look: { skin: '#cd9671', hair: '#242335', hairStyle: 'swept', glove: '#bf8a49', shoe: '#242335' },
    maxHp: 100, mpRegen: .14, walkSpeed: 2.4, walkSpeedZ: 1.5, runSpeed: 5.1,
    punchDamage: [5,7], stats: { power: 3, speed: 4, energy: 5 },
    lore: { title: 'The Quiet Current', bio: 'A tidegate keeper who channels the coast’s rhythm through her wrapped hands. Sora spent years holding back failing seals alone. Captured helping the foundry workers escape, she must learn that trusting others with the burden is another way to keep the coast safe.', quote: 'Breathe. Then move.', intro: 'Let the noise fall away.', win: 'The current carries on.', lose: 'Even the tide must retreat.' },
    kit: {
      'D>A': { name: 'Tide Mirror', archetype: 'mirror', mp: 40, damage: 0, clones: 2, lifetime: 360 },
      'D^A': { name: 'Frost Geyser', archetype: 'geyser', mp: 26, damage: 16, range: 260, delay: 16, knockdown: true },
      'D>J': { name: 'Jade Pulse', archetype: 'projectile', mp: 28, damage: 18 },
    },
    attackOverrides: { punch1: { reach: 42, startup: 7, active: 5, recovery: 7 }, punch2: { reach: 46, startup: 8, active: 5, recovery: 8 }, finisher: { reach: 48 }, runatk: { reach: 46 }, jumpatk: { reach: 46 }, uppercut: { reach: 45 }, multihit: { reach: 44 }, swing: { reach: 70 } },
  },
  {
    id: 'isana',
    name: 'Isana',
    tagline: 'Harpooner of the deep',
    weaponClass: 'harpoon',
    fx: { aura: '#9b7bff', accent: '#e6dcff', ghost: '#8f7bff' },
    lore: {
      title: 'The Leviathan Hunter',
      bio: "The last harpooner of the Kessai fleet lost her father when a broken tide seal woke the leviathan beneath his ship. Isana followed the legend of the Tidebrand seeking a weapon for revenge. At Nacre's sanctum, the stolen bell offers her a harder choice: chase the dead, or protect those still waiting on shore.",
      quote: 'The sea takes. I take back.',
      intro: 'Hold still. The line does the rest.',
      win: "Reeled in. Who's next?",
      lose: 'The line... snapped...',
      rivalry: { target: 'kaito', line: 'Your family knew what the bell was, Kaito. No more secrets while our boats are sinking.' },
    },
    color: '#573678',
    altColor: '#2e6b5c',
    look: { skin: '#8f5b3c', hair: '#a2a6be', hairStyle: 'swept', glove: '#c4b9a2', shoe: '#583822' },
    maxHp: 110,
    mpRegen: 0.13,
    walkSpeed: 2.2,
    walkSpeedZ: 1.4,
    runSpeed: 4.9,
    punchDamage: [6, 9],
    stats: { power: 4, speed: 3, energy: 3 },
    kit: {
      'D>A': { name: 'Harpoon Line', archetype: 'harpoon', mp: 26, damage: 8, range: 300, speed: 13 },
      'D^A': { name: 'Whalefall', archetype: 'leap_slam', mp: 30, damage: 22, distance: 150, radius: 95, knockdown: true },
      'D>J': { name: 'Keelbreaker', archetype: 'sweep', mp: 22, damage: 17, knockdown: true },
    },
    attackOverrides: {
      // Reach measured from the harpoon point and its smear on the rig (1 native px = 1.2 world units)
      punch1:  { reach: 76, startup: 5, active: 5, recovery: 8, stepPx: 1.2 },
      punch2:  { reach: 64, startup: 6, active: 5, recovery: 10, stepPx: 1.4 },
      finisher: { reach: 66 },
      runatk:  { reach: 92 },
      jumpatk: { reach: 56 },
      swing:   { reach: 72 },
      // Harpoon Line: the throw leaves the hand on tick 10; the pose then holds until the line is back
      special: { startup: 10, active: 4, recovery: 10 },
      // Keelbreaker: plant the harpoon, then snap the current upward in front of her.
      sweep:   { reach: 108, startup: 12, active: 6, recovery: 16, bothSides: false, ignoreBlock: false, knockVx: 2, launchVy: 8 },
    },
  },
];

// Cast mechanics are shared by local/online simulation in ultimates.ts.
export const ULTIMATES: Record<string, {name:string}> = {
  sora: {name:'Jade Prison'}, ronin: {name:'Crimson Requiem'},
  kaito: {name:'Heaven Splitter'}, bastion: {name:'Fault Line'}, isana: {name:'Undertow'},
  warden: {name:'Toll of the Chained'}, glasswitch: {name:'Shatter Crown'}, regent: {name:'Drowned Coronation'},
  sevrin: {name:'Zero Hour'},
};
export const ultimateName = (id: string) => id === 'kade' ? 'Falcon Ascension' : ULTIMATES[id].name;
