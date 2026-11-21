// LF2-style items: light weapons are swung (and thrown on the run or in the air), heavy
// objects are carried overhead and thrown, bottles are thrown, drinks are consumed.
// Data only; the fighter state machine and the game's item physics read it.

export type WeaponKind = 'bat' | 'knife' | 'bottle' | 'stone' | 'box' | 'milk' | 'beer';
export type WeaponClass = 'light' | 'thrown' | 'heavy' | 'drink';

export interface WeaponDef {
  cls: WeaponClass;
  label: string;
  durability: number;   // connected swings / impacts before it breaks
  swingDamage?: number; // light weapons
  throwDamage: number;
  throwVx: number;
  throwVy: number;
  gravity: number;      // flying arc
  breaks: boolean;      // shatters on impact instead of dropping (bottle, box)
  heal?: number;        // drink: HP restored over the whole drink
  mp?: number;          // drink: MP restored over the whole drink
  weight: number;       // arena drop frequency
}

export const WEAPONS: Record<WeaponKind, WeaponDef> = {
  bat:    { cls: 'light', label: 'Bat', durability: 8, swingDamage: 16, throwDamage: 14, throwVx: 10, throwVy: 3, gravity: 0.3, breaks: false, weight: 3 },
  knife:  { cls: 'light', label: 'Knife', durability: 10, swingDamage: 10, throwDamage: 16, throwVx: 13, throwVy: 0.8, gravity: 0.12, breaks: false, weight: 2 },
  bottle: { cls: 'thrown', label: 'Bottle', durability: 1, throwDamage: 14, throwVx: 9, throwVy: 2.5, gravity: 0.3, breaks: true, weight: 2 },
  stone:  { cls: 'heavy', label: 'Stone', durability: 6, throwDamage: 24, throwVx: 7, throwVy: 4.5, gravity: 0.4, breaks: false, weight: 1 },
  box:    { cls: 'heavy', label: 'Crate', durability: 1, throwDamage: 20, throwVx: 7.5, throwVy: 4, gravity: 0.4, breaks: true, weight: 1 },
  milk:   { cls: 'drink', label: 'Milk', durability: 1, throwDamage: 0, throwVx: 0, throwVy: 0, gravity: 0.3, breaks: true, heal: 30, weight: 1 },
  beer:   { cls: 'drink', label: 'Beer', durability: 1, throwDamage: 0, throwVx: 0, throwVy: 0, gravity: 0.3, breaks: true, mp: 50, weight: 1 },
};

export const DRINK_TICKS = 56; // a full drink; interrupted drinks keep what was already swallowed

// Picking up: ATTACK over a loose item grabs the nearest one at your feet. A running fighter also
// reaches a little way ahead (it slides onto the item instead of lunging past it).
export const PICKUP_TICKS = 12;
export const PICKUP_CONTACT = 5;
export const smoothStep = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** Shared timing for the reach, ground contact and lift into the carrying pose. */
export const pickupLift = (t: number) => smoothStep((t - PICKUP_CONTACT) / (PICKUP_TICKS - PICKUP_CONTACT));
export const PICK_REACH = 54;
export const PICK_LANE = 30;
export const PICK_RUN_AHEAD = 26;
const PICK_STATES = new Set(['idle', 'walk', 'run', 'land', 'skid']);

interface Pickable { x: number; z: number; y: number; state: 'ground' | 'flying' }
interface Picker { x: number; z: number; facing: 1 | -1; state: string; weapon: WeaponKind | null; alive: boolean }

/** The item an ATTACK press would pick up right now, or null (busy hands, busy fighter, nothing near). */
export function findPickup<T extends Pickable>(f: Picker, items: T[]): T | null {
  if (f.weapon || !f.alive || !PICK_STATES.has(f.state)) return null;
  const ahead = f.state === 'run' ? PICK_RUN_AHEAD : 0;
  let best: T | null = null, bestD = Infinity;
  for (const it of items) {
    if (it.state !== 'ground' || it.y > 0) continue;
    const dx = (it.x - f.x) * f.facing, dz = it.z - f.z;
    if (dx < -PICK_REACH || dx > PICK_REACH + ahead || Math.abs(dz) > PICK_LANE) continue;
    const d = Math.hypot(Math.max(0, Math.abs(dx) - ahead * (dx > 0 ? 1 : 0)), dz * 1.5);
    if (d < bestD) { best = it; bestD = d; }
  }
  return best;
}

/** Weighted arena drop. `roll` is 0..1. */
export function pickDrop(roll: number): WeaponKind {
  const kinds = Object.keys(WEAPONS) as WeaponKind[];
  const total = kinds.reduce((sum, k) => sum + WEAPONS[k].weight, 0);
  let acc = 0;
  for (const k of kinds) {
    acc += WEAPONS[k].weight / total;
    if (roll < acc) return k;
  }
  return 'bat';
}
