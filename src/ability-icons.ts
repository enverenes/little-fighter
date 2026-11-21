import type { Archetype, MoveSpec } from './characters';

// Authored, resolution-independent control art. Each silhouette describes an
// action rather than the keyboard sequence used to perform it.
const drawings = {
  fist: '<path d="M9 17V9a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-6a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v9l-4 7H11l-6-8a2 2 0 0 1 3-3l3 3"/><path d="M12 23h9"/>',
  blade: '<path d="m9 23 13-16 5-3-1 6-14 15M7 19l7 7M5 27l5-5"/><path d="m15 17 8-9"/>',
  parry: '<path d="M7 8v9c0 5 5 9 9 11 4-2 9-6 9-11V8l-9-4-9 4Z"/><path d="m10 22 13-14M10 17l6 6"/>',
  shadow: '<path d="m16 5 10 5v12l-10 5-5-3M16 5l-5 3M16 11l5 3v6l-5 3"/><path d="M4 11h7M2 16h9M5 21h6"/>',
  darts: '<path d="m12 9 12-5-5 12-2-5-5-2ZM6 18l12-5-5 12-2-5-5-2Z"/><path d="m4 27 5-5M22 22l5-5"/>',
  risingBlade: '<path d="m12 26 1-14 4-8 3 8-4 14M8 22l13 1"/><path d="M24 22c5-7 2-15-1-18M6 18c-2-4-1-7 1-10"/>',
  cyclone: '<path d="M7 7c8-5 20-2 18 2-2 4-17 4-18 7s15 1 15 4-10 3-9 6c0 1 3 2 5 2"/><path d="M5 12h5M24 25h3"/>',
  flame: '<path d="M16 3c3 7 10 10 10 17a10 10 0 0 1-20 0c0-4 2-7 5-10 0 4 2 5 3 5 3-4 2-8 2-12Z"/><path d="M17 17c3 3 4 4 4 7a5 5 0 0 1-10 0c0-2 2-4 3-5 0 3 2 3 3-2Z"/>',
  fracture: '<path d="M16 4v13M11 13l5 5 5-5M4 23l7-3 5 4 6-4 6 3M11 26l-3 3M21 26l3 3"/>',
  armor: '<path d="m16 4 10 4v9c0 5-6 9-10 11-4-2-10-6-10-11V8l10-4Z"/><path d="m15 10-4 7h5l-1 6 7-10h-6l2-3"/>',
  falconDive: '<path d="m5 5 11 6 11-6-6 13-5-3-5 3L5 5ZM16 15v12M11 23l5 4 5-4"/><path d="m6 18 3 6M26 18l-3 6"/>',
  flurry: '<path d="M12 20v-9a2 2 0 0 1 4 0v4-7a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v9l-4 7h-7l-5-8 4 1Z"/><path d="M4 7h5M2 12h6M3 25h5"/>',
  falcon: '<path d="m3 11 10 3 3-7 3 7 10-3-6 9-5-1-2 8-2-8-5 1-6-9Z"/><path d="M14 11h4M7 7l3 2M25 7l-3 2"/>',
  mirror: '<path d="M13 5 6 9v15l7 4V5ZM19 5l7 4v15l-7 4V5Z"/><path d="M10 12v8M22 12v8M15 3h2M15 29h2"/>',
  ice: '<path d="m6 27 2-13 5 5 3-16 5 16 4-6 2 14H6ZM16 9v15M9 21l4 6M23 21l-3 6"/>',
  pulse: '<circle cx="16" cy="16" r="5"/><path d="M8 9a10 10 0 0 0 0 14M24 9a10 10 0 0 1 0 14M11 3h10M11 29h10"/>',
  harpoon: '<path d="m7 26 16-17M18 9l9-5-4 10M23 9l4 5M7 26c-3 3-5-1-3-3"/><path d="M18 24c6 6 11 1 8-3"/>',
  whale: '<path d="M5 17c4-1 7-6 12-7 5-1 9 2 10 6-4 2-7 7-13 7-5 0-7-3-9-6ZM5 17l-2-6 5 3M5 17l-2 6 6-4M19 14h1"/><path d="M12 27h12"/>',
  sweep: '<path d="M5 10c8 12 16 11 23 3M5 16c5 10 15 12 23 4M12 7l7 7M16 5l5 7"/>',
  needle: '<path d="m4 22 21-14 3-4-7 2-17 16ZM10 27l5-5 4 3 8-7"/>',
  vice: '<path d="M4 6h8v5H8v10h4v5H4V6ZM28 6h-8v5h4v10h-4v5h8V6Z"/><path d="m13 13 3 3-3 3M19 13l-3 3 3 3"/>',
  trap: '<path d="M4 22h24M6 22l3-7 4 7 3-7 3 7 4-7 3 7M9 26h14"/><path d="m12 5 4 3 4-3M16 8v4"/>',
  bell: '<path d="M7 23h18l-3-5v-7a6 6 0 0 0-12 0v7l-3 5ZM13 27h6M16 3V1"/><path d="M4 12v6M28 12v6"/>',
  prism: '<path d="m16 3 11 13-11 13L5 16 16 3ZM16 3l-4 13 4 13 4-13-4-13ZM5 16h22"/>',
  crown: '<path d="m5 10 6 5 5-10 5 10 6-5-3 15H8L5 10ZM9 28h14"/><path d="M12 21h8"/>',
  guard: '<path d="m16 4 10 4v9c0 5-6 9-10 11-4-2-10-6-10-11V8l10-4Z"/><path d="m11 16 4 4 7-8"/>',
  jump: '<circle cx="17" cy="6" r="2"/><path d="m9 13 6-3 5 4 5-1M15 10l-2 9 7 2 1 6M13 19l-5 4-4-1"/>',
  throw: '<path d="M5 25c4-12 10-15 19-12M19 8l6 5-6 5"/><path d="m4 23 6 4M9 26l2-3"/><circle cx="25" cy="5" r="3"/>',
  drink: '<path d="M12 4h8v5l4 5v13H8V14l4-5V4ZM12 2h8M9 17h14"/><path d="M13 22h6M16 19v6"/>',
  pickup: '<path d="M12 4v10M8 11l4 4 4-4M4 22l7 5h14l3-4-2-2H15l-5-5-3 1 5 6"/>',
  pause: '<path d="M11 6v20M21 6v20"/>',
  ultimate: '<path d="m16 3 4 9 9 4-9 4-4 9-4-9-9-4 9-4 4-9Z"/><path d="M6 4v4M4 6h4M26 24v4M24 26h4"/>',
} as const;

export type ControlIcon = keyof typeof drawings;
export function controlIcon(icon: ControlIcon): string {
  return `<svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${drawings[icon]}</svg>`;
}

const archetypeIcons: Record<Archetype, ControlIcon> = {
  dash_slash: 'blade', uppercut: 'risingBlade', multi_hit: 'blade', blink_strike: 'shadow',
  ironclad_reversal: 'armor', counter_stance: 'parry', ground_slam: 'fracture', whirlwind: 'cyclone',
  armored_charge: 'armor', leap_slam: 'fracture', dive_kick: 'falconDive', flurry: 'flurry',
  projectile: 'pulse', sweep: 'sweep', volley: 'darts', cyclone: 'cyclone', fire_rush: 'flame',
  homing: 'falcon', mirror: 'mirror', geyser: 'ice', fault_needle: 'needle', vice_meridian: 'vice',
  backpressure: 'trap', harpoon: 'harpoon',
};

const namedArt: Record<string, { name: string; icon?: ControlIcon }> = {
  'Parry Stance': { name: 'Parry' }, 'Ironclad Reversal': { name: 'Ironclad' },
  'Hundred Fangs': { name: 'Fangs' }, 'Falcon Spirit': { name: 'Spirit', icon: 'falcon' },
  'Harpoon Line': { name: 'Harpoon' }, 'Whalefall': { name: 'Whalefall', icon: 'whale' },
  'Earthbreaker': { name: 'Earthbreak' }, 'Backpressure': { name: 'Back pressure' }, 'Vice Meridian': { name: 'Meridian' },
  'Warden’s Lunge': { name: 'Lunge' }, 'Breakwater Rush': { name: 'Breakwater', icon: 'sweep' },
  'Dead Bell': { name: 'Dead Bell', icon: 'bell' }, 'Glass Choir': { name: 'Glass Choir', icon: 'prism' },
  'Prism Reversal': { name: 'Prism', icon: 'prism' }, 'Royal Procession': { name: 'Procession', icon: 'crown' },
  'Seeking Pearl': { name: 'Pearl', icon: 'pulse' }, 'Drowned Court': { name: 'Court', icon: 'crown' },
  'Lantern Ember': { name: 'Ember', icon: 'flame' }, 'Cinder Mark': { name: 'Cinder', icon: 'flame' },
};

export function abilityPresentation(move: MoveSpec): { name: string; icon: ControlIcon } {
  const art = namedArt[move.name];
  return { name: art?.name ?? move.name, icon: art?.icon ?? archetypeIcons[move.archetype] };
}
