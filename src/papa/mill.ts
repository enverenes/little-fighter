// The hall where everything falls on a count: one, two, three. Hammers as wide as the street, moulds that come along a belt, and those who fight under all of it.
// Whoever counts along gets through. What it looks like is in press.ts, the great hammer at its end is in ram.ts.
import { bar, BEAT, crush, DROP, hammer, height, MILL, type Hammer } from './hammer';
import { crowds, LEVELS } from './hard';
import type { Hit } from './moves';
import { Ram } from './ram';
import { oneIsSmall, ramWakes } from './scenes';
import type { Actor, Wave, World } from './world';

/** So far the belt runs back from one count to the next, and what comes along it. As it keeps to the count, a mould gets past the last two hammers and always ends under the second. */
export const BELT = { step: 58.8, half: 36, deep: 20, high: 17, lanes: [19, 56], lean: .5 } as const;
/** The belt runs askew under the street: how much later it begins and ends for somebody at this depth. */
export const askew = (z: number) => (41 - z) * BELT.lean;
export const HAMMERS: readonly Hammer[] = [
  // all of them on three: he only has to see it once
  hammer(430, 2), hammer(760, 2), hammer(912, 2), hammer(1130, 2),
  // one after the other, as fast as he runs
  ...Array.from({ length: 8 }, (_, i) => hammer(1400 + i * 142, (i % 3) as 0 | 1 | 2)),
  // small ones, and those who come don't look up
  hammer(2590, 2, 20), hammer(2740, 2, 54), hammer(2890, 2, 20), hammer(3270, 0, 20), hammer(3440, 2), hammer(3610, 1, 54),
  // and the ground runs the other way: each one falls two counts after the one before
  hammer(4130, 2), hammer(4330, 1), hammer(4530, 0), hammer(4730, 2),
];
/** A ladle hangs over a gap between two hammers and tips on this count. */
export interface Cup { x: number; z: number; on: 0 | 1 | 2 }
export const CUPS: readonly Cup[] = [{ x: 1755, z: 38, on: 0 }, { x: 2039, z: 54, on: 2 }, { x: 2323, z: 26, on: 1 }];
/** So long the iron runs out of it, and so long it burns on the plates. */
export const POUR = { runs: 16, burns: 74 } as const;
/** A mould on the belt. In a hot one somebody is being made. */
export interface Mould { x: number; z: number; hot: boolean; hit: number }
const BRAWLS: readonly Wave[] = [
  { at: 2700, foes: [[180, 36, 0, 'husk'], [-190, 56, 60], [-210, 20, 90], [215, 56, 330, 'husk'], [-230, 40, 420, 'jailer']] },
  { at: 3400, foes: [[215, 20, 0, 'ladler'], [150, 54, 40, 'husk'], [-220, 36, 200, 'husk'], [230, 60, 420, 'ladler'], [-235, 20, 520, 'jailer'], [190, 40, 700, 'husk']] },
];
const SEAR: Hit = { dmg: 8, from: 0, to: 0, depth: 0, push: 4.4, lift: 2.4, stop: 5, shake: 4, breaks: true };
const COUNT = ['sevrin_one', 'sevrin_two', 'sevrin_three'] as const;

export class Mill {
  /** Ticks since the first count, and how many there are between two of them. */
  clock: number; readonly k: number;
  readonly hammers = HAMMERS.map(p => ({ ...p })); moulds: Mould[] = []; readonly ram = new Ram();
  /** Everything stands still: he has seen something. */
  still = false; seen: boolean;
  /** How often somebody still counts aloud, and whether he is in the middle of it. In the beginning, and again where it matters most; in between the hammers do it. */
  private tell = 1; private aloud = false; private made = 0;
  private brawls: readonly Wave[]; private fought: number; private queue: { foe: Wave['foes'][number]; in: number }[] = [];

  constructor(w: World, part: number, intro: boolean) {
    this.k = BEAT[w.hard]; this.clock = intro ? -70 : -20; this.seen = part > 3; this.fought = part > 2 ? 2 : 0; this.brawls = crowds(BRAWLS, w.hard); this.hang();
    if (part > 3) this.ram.wake(w, true);
  }
  get long() { return this.k * 3; }
  /** Which count it is, 0 to 2, and how long ago it was. */
  get n() { return Math.floor(this.clock / this.k) % 3; }
  private hang() { const l = this.long; for (const p of this.hammers) { p.c = this.clock < 0 ? DROP.lies + DROP.up : (((this.clock - p.on * this.k) % l) + l) % l; p.h = height(p.c, l); } }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const h = w.hero; if (w.over) return; this.ram.fly(w); if (this.ram.a) return;
    if (!this.still) { this.clock++; this.hang(); if (this.clock >= 0 && this.clock % this.k === 0) this.count(w, h); for (const p of this.hammers) if (this.clock >= 0) { if (p.c === 0) { crush(w, p); this.split(w, p); } else if (p.h < DROP.clear && p.c < this.long - DROP.fall) bar(w, p); } this.belt(w, h); }
    const here = MILL.from.reduce((n, x, i) => i < 4 && h.x > x ? i : n, 0); if (here > w.wave) { w.wave = here; this.tell = here > 2 ? 1 : 0; this.mend(w, h); }
    this.brawl(w, h); if (w.scene || h.hp <= 0) return;
    if (!this.seen && h.x > MILL.sees && h.y <= 0) { this.seen = true; w.play(oneIsSmall()); } else if (this.seen && h.x > MILL.wakes) w.play(ramWakes());
  }
  private mend(w: World, h: Actor) { h.hp = Math.min(h.max, h.hp + 26 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: h.z }); }
  /** One of the three. Whatever falls on it is louder than whatever is only being drawn up. */
  private count(w: World, h: Actor) {
    const n = this.n, near = [...this.hammers].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)), falls = near.find(p => p.on === n && Math.abs(p.x - h.x) < 430);
    if (falls) { const far = Math.abs(falls.x - h.x); w.cue('cslam', falls.x, falls.big ? 1 : 1.24); w.shake(far < 180 ? 6 : 3); if (far < 180) w.kick(1, falls.big ? 3 : 2.2, 1); } else if (Math.abs(near[0].x - h.x) < 500) w.cue('clift', near[0].x, n ? 1.12 : 1);
    if (n === 0 && this.tell > 0) this.aloud = true; if (this.aloud) { w.voice(COUNT[n], true); if (n === 2) { this.aloud = false; this.tell--; } }
    for (const c of CUPS) if (c.on === n && Math.abs(c.x - h.x) < 420) { w.cue('cpour', c.x); w.slag.burn(c.x, c.z, 18, POUR.burns); }
    if (n === 1 && h.x > MILL.belt[0] - 340 && h.x < MILL.belt[1] - 40) for (let i = this.made ? 1 : 3; i > 0; i--) { const m = this.made++; this.moulds.push({ x: MILL.belt[1] + 30 - (i - 1) * BELT.step * 3, z: BELT.lanes[m % 2], hot: m % 3 !== 1, hit: 0 }); }
  }

  /* ---------- the belt ---------- */
  private belt(w: World, h: Actor) {
    const [from, to] = MILL.belt, run = BELT.step / this.k; for (const a of w.actors) if (a.y <= 0 && a.x > from + askew(a.z) && a.x < to + askew(a.z) && a.move !== 'dying') a.x -= run;
    this.moulds = this.moulds.filter(m => {
      m.x -= run; if (m.hit > 0) m.hit--; if (m.x < from + askew(m.z) - 6) { w.cue('umould', m.x); return false; } const dx = h.x - m.x;
      if (Math.abs(dx) > BELT.half + 8 || Math.abs(h.z - m.z) > BELT.deep || h.y > BELT.high || h.hp <= 0 || w.scene || w.great) return true;
      if (!m.hot) { if (!/^(thrown|floor)$/.test(h.move)) h.x = m.x + (dx < 0 ? -1 : 1) * (BELT.half + 8); return true; }
      if (!m.hit && Math.abs(dx) < BELT.half + 2 && !w.now(h).safe) { m.hit = 50; if (w.hurt(h, SEAR, { ...h, id: -1, who: 'ram', x: h.x - h.face * 20 }, dx < 0 ? -1 : 1)) w.cue('burnt', h.x); } return true;
    });
  }
  /** A hammer comes down on a mould. */
  private split(w: World, p: Hammer) {
    this.moulds = this.moulds.filter(m => { if (Math.abs(m.x - p.x) > p.half) return true; if (m.hot) { w.say({ k: 'melt', x: m.x, z: m.z, cold: false }); w.cue('lsplash', m.x); w.slag.burn(m.x, m.z, 22, 90); } else { w.cue('ucrack', m.x); for (const s of [-1, 1] as const) w.say({ k: 'spark', x: m.x, z: m.z, y: 12, dir: s, kind: 'iron', big: true }); } return false; });
  }

  /* ---------- those who fight under them ---------- */
  private brawl(w: World, h: Actor) {
    const f = this.brawls[this.fought]; if (!f || w.scene || h.hp <= 0) return;
    if (!w.locked) { if (h.x > f.at) { w.locked = true; w.weary(0); this.queue = f.foes.map(foe => ({ foe, in: 8 + foe[2] })); } return; }
    for (const q of this.queue) if (--q.in === 0) w.drown(w.cam + 320 + q.foe[0], q.foe[1], undefined, q.foe[3], q.foe[4]); this.queue = this.queue.filter(q => q.in > 0);
    if (!this.queue.length && !w.foes().length) { w.locked = false; this.fought++; this.mend(w, h); }
  }
  /** Where the picture begins. He has to see what hangs in front of him. */
  eye(w: World) {
    const f = this.brawls[this.fought]; if (this.ram.a || w.locked && !f) return MILL.wide - 640; return Math.max(0, Math.min(MILL.wide - 640, w.locked && f ? f.at - 280 : w.hero.x - 262));
  }
}
