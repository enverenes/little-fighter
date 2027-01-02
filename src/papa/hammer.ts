// One drop hammer: when it falls, whom it crushes, and whom it only stops. The hall full of them is in mill.ts, the great one at its end in ram.ts.
import type { Hard } from './hard';
import type { Hit, Move } from './moves';
import type { Actor, World } from './world';

/** Ticks from one count to the next. Calm, rough, wild. */
export const BEAT: readonly [number, number, number] = [66, 56, 51];
/** It falls for so many ticks, lies for so many, needs so many to go up again, and hangs this high. Under `clear` nobody gets through below it. */
export const DROP = { fall: 8, lies: 26, up: 30, high: 150, clear: 52 } as const;
const SLAM: Hit = { dmg: 20, from: 0, to: 0, depth: 0, push: 4, lift: 3.2, stop: 7, shake: 9, breaks: true };
/** What is left of anybody else. */
const FLAT = 74;

/** How long the hall is, the five places he remembers, the belt, the row of moulds and from where he sees it, and where the great hammer wakes. */
export const MILL = { wide: 5960, from: [60, 1290, 2480, 3830, 5420], belt: [3900, 4860], row: [4936, 5030, 5124, 5206], sees: 5096, wakes: 5330 } as const;
/** Where the gate is, and how much of a wound a band takes. `turns`: how much faster the count goes with each band that is gone. */
export const RAM = { gate: 5700, band: 120, bands: 3, turns: [1, .92, .84], lift: 26, again: 50, high: 168 } as const;
/** What moves the great one has: it is iron, it only hangs, and later it breaks. */
export const ram: Record<string, Move> = {
  idle: { loop: true, steps: [{ pic: 'ra0', ticks: 190, cue: ['chains'] }] },
  cracked: { loop: true, steps: [{ pic: 'ra1', ticks: 190, cue: ['chains'] }] },
  hurt: { loop: true, steps: [{ pic: 'ra1', ticks: 60, cue: ['uclank'] }] },
  broken: { loop: true, steps: [{ pic: 'ra2', ticks: 900, cue: ['cband'], safe: true }] },
};
export interface Hammer {
  x: number; z: number;
  /** How far it reaches along the street and across it. */
  half: number; deep: number;
  big: boolean;
  /** It falls on one, two or three. */
  on: 0 | 1 | 2;
  /** Ticks since it came down last, and how high it hangs. */
  c: number; h: number;
}
/** A big one takes the whole street, a small one only the back or the front of it. */
export const hammer = (x: number, on: Hammer['on'], z?: number): Hammer => ({ x, z: z ?? 37, half: z === undefined ? 52 : 37, deep: z === undefined ? 40 : 18, big: z === undefined, on, c: 60, h: DROP.high });
/** How high it hangs `c` ticks after it came down, when it comes down every `long` ticks. */
export function height(c: number, long: number) {
  if (c < DROP.lies) return 0; const up = (c - DROP.lies) / DROP.up, down = (c - long + DROP.fall) / DROP.fall;
  return down > 0 ? DROP.high * (1 - down * down) : up < 1 ? DROP.high * up * up * (3 - 2 * up) : DROP.high;
}
/** Does it stand over this place? */
export const covers = (p: Hammer, x: number, z: number, room = 0) => Math.abs(x - p.x) < p.half + room && Math.abs(z - p.z) < p.deep;

/** Whoever strikes here is made of iron: nobody can throw it back, and it doesn't feel anything. */
const iron = (a: Actor): Actor => ({ ...a, id: -1, who: 'ram', move: 'idle', x: a.x - a.face * 20, struck: [] });
/** It has come down. It makes no difference to it who stands there. */
export function crush(w: World, p: Hammer) {
  const hit: string[] = []; for (const a of w.actors) {
    if (a.who === 'ram' || a.hp <= 0 || a.y > DROP.clear || a.move === 'dying' || a.move.startsWith('flit') || !covers(p, a.x, a.z, 4)) continue; const dir = a.x < p.x ? -1 : 1;
    if (a.who !== 'hero') { const had = a.hp; a.daze = 0; a.hp = 1; if (w.hurt(a, { ...SLAM, dmg: FLAT }, iron(a), dir)) hit.push(a.who); else a.hp = had; continue; }
    if (w.great || w.scene) continue; if (a.move === 'roll') w.set(a, 'idle'); if (!w.hurt(a, SLAM, iron(a), dir)) continue; hit.push(a.who); a.vx = dir * Math.max(3, (p.half + 16 - Math.abs(a.x - p.x)) / 17); // thrown out from under it
  }
  return hit;
}
/** As long as it is down it is a wall. */
export function bar(w: World, p: Hammer) {
  for (const a of w.actors) if (a.who !== 'ram' && a.y < DROP.clear && covers(p, a.x, a.z, 9) && !/^(thrown|floor|flung|dying|flit\w*)$/.test(a.move)) a.x = p.x + (a.x < p.x ? -1 : 1) * (p.half + 9);
}
