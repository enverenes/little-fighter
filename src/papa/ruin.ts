// Nobody holds the storm any more, and it takes the bridge. It breaks off behind him, stone by stone, and all he can do is run.
// What it looks like is in crumble.ts.
import { LEVELS } from './hard';
import type { Hit } from './moves';
import { aloft } from './storm';
import { itStops } from './scenes';
import type { Actor, World } from './world';

/** How long the way is, from where he begins again once he has come that far, and where the last arch still stands. */
export const RUIN = { wide: 7560, from: 110, half: 3700, firm: 6960 } as const;
/** How it falls behind him: this far ahead of it he is at ease, and from here on it is as fast as he is. */
const NEAR = 188, FAR = 320;
/** He falls for so many ticks, lies in the dark for so many, and comes back up in so many. What it costs him, and how deep it is. */
export const DROP = { down: 24, dark: 26, up: 40, dmg: 15, deep: 112 } as const;
/** A chain rattles for so many ticks before the falling stones pull it away, and this fast. Under this height it catches him. */
export const CHAIN_PULL = { wait: 40, speed: 7.4, long: 172, up: 16, deep: 10 } as const;
/** An opened hole reaches from the back of the bridge to its front when `z` is missing. `t` runs up to `wait`, then it is open. */
export interface Hole { x0: number; x1: number; z0: number; z1: number; t: number; wait: number; id: number }
export interface Tow { x: number; z: number; t: number; struck: boolean }
/** Something on his way. It begins when he is `near` it. */
type Thing =
  | { k: 'hole'; x: number; w: number; z?: readonly [number, number]; near?: number; wait?: number }
  | { k: 'bolt'; x: number; z: number; near: number; wait?: number }
  | { k: 'chain'; x: number; z: number; near: number }
  | { k: 'bird'; x: number; z: number };
const BACK = [-1, 38] as const, FRONT = [36, 75] as const, LAST = 74;

/** First one thing after the other, then all of it at once. */
export const WAY: readonly Thing[] = [
  { k: 'hole', x: 560, w: 46 }, { k: 'hole', x: 830, w: 90, z: BACK }, { k: 'hole', x: 1040, w: 96, z: FRONT },
  { k: 'hole', x: 1310, w: 50 }, { k: 'hole', x: 1530, w: 50, near: 190, wait: 46 }, { k: 'hole', x: 1760, w: 120, z: FRONT, near: 200, wait: 50 }, { k: 'hole', x: 1960, w: 120, z: BACK, near: 200, wait: 50 },
  { k: 'bolt', x: 2230, z: 40, near: 220 }, { k: 'bolt', x: 2390, z: 18, near: 230 }, { k: 'bolt', x: 2470, z: 58, near: 230 }, { k: 'hole', x: 2640, w: 52 },
  { k: 'bird', x: 2760, z: 30 }, { k: 'hole', x: 2900, w: 130, z: FRONT }, { k: 'bolt', x: 2965, z: 16, near: 230, wait: 40 }, { k: 'hole', x: 3130, w: 54, near: 190, wait: 44 }, { k: 'bird', x: 3220, z: 50 }, { k: 'hole', x: 3330, w: 48 }, { k: 'hole', x: 3440, w: 48 },
  // the second half: what is still tied to the other side is pulled away over the stones
  { k: 'chain', x: 4090, z: 37, near: 250 }, { k: 'hole', x: 4220, w: 50 }, { k: 'chain', x: 4520, z: 18, near: 260 }, { k: 'chain', x: 4560, z: 57, near: 260 },
  { k: 'hole', x: 4700, w: 110, z: BACK }, { k: 'chain', x: 4830, z: 58, near: 260 }, { k: 'hole', x: 4990, w: 52, near: 190, wait: 44 }, { k: 'bolt', x: 5150, z: 22, near: 220, wait: 46 }, { k: 'bolt', x: 5190, z: 54, near: 260, wait: 40 },
  { k: 'hole', x: 5340, w: 130, z: BACK, near: 210, wait: 48 }, { k: 'hole', x: 5520, w: 130, z: FRONT, near: 210, wait: 48 }, { k: 'bird', x: 5600, z: 30 }, { k: 'chain', x: 5760, z: 22, near: 270 }, { k: 'hole', x: 5800, w: 54 },
  { k: 'bolt', x: 5990, z: 37, near: 230, wait: 42 }, { k: 'hole', x: 6120, w: 50, near: 180, wait: 42 }, { k: 'chain', x: 6370, z: 37, near: 270 }, { k: 'hole', x: 6440, w: 48 }, { k: 'hole', x: 6552, w: 48, near: 200, wait: 40 }, { k: 'hole', x: 6664, w: 52 }, { k: 'hole', x: 6790, w: 56, near: 170, wait: 40 },
];

export class Ruin {
  /** Everything to the left of it has fallen. */
  edge: number; holes: Hole[] = []; tows: Tow[] = [];
  /** He has lost the ground under his feet: how long ago, where, and where they throw him back. */
  down: { t: number; x: number; z: number; to: number; at: number } | null = null;
  /** It has begun, it is over, and he has jumped over the first one. */
  loose = false; done = false; leapt = false; falls = 0; private next = 0; private told = false;

  constructor(half: boolean) {
    const from = half ? RUIN.half : RUIN.from; this.edge = from - 420; while (this.next < WAY.length && WAY[this.next].x < from) this.next++;
    for (const t of WAY) if (t.k === 'hole' && t.near === undefined && t.x > from) this.open(t.x, t.w, t.z, 0, true);
  }
  private open(x: number, w: number, z: readonly [number, number] = [-1, LAST + 1], wait = 0, done = false) { this.holes.push({ x0: x, x1: x + w, z0: z[0], z1: z[1], t: done ? wait : 0, wait, id: Math.round(x) }); }
  /** Is there nothing under these feet? */
  over(x: number, z: number, room = 8) { return x < this.edge || this.holes.some(h => h.t >= h.wait && x > h.x0 + room && x < h.x1 - room && z > h.z0 + 1 && z < h.z1 - 1); }
  /** Will there still be ground here in a moment? */
  firm(x: number, z: number, room = 24) { return x > this.edge + 60 && !this.holes.some(h => x > h.x0 - room && x < h.x1 + room && z > h.z0 - 5 && z < h.z1 + 5); }

  /** One tick, for as long as nobody has stopped the world. */
  fly(w: World) {
    const h = w.hero; if (!this.loose || w.over) return;
    if (!this.done && h.x > RUIN.firm + 170 && h.y <= 0 && !this.down && h.hp > 0) { this.done = true; w.storm.still(); w.actors.forEach(a => { if (a !== h) a.gone = true; }); w.play(itStops()); return; }
    for (; this.next < WAY.length; this.next++) { // what is coming
      const t = WAY[this.next], near = t.k === 'bird' ? 200 : t.k === 'hole' ? t.near ?? 0 : t.near; if (h.x < t.x - near) break;
      if (t.k === 'bird') { const b = w.drown(t.x + 40, t.z, 14, 'shrike'); b.wait = 20; } else if (t.k === 'chain') { this.tows.push({ x: t.x, z: t.z, t: 0, struck: false }); w.cue('hchain', t.x, .8); }
      else if (t.k === 'bolt') { const wait = t.wait ?? 54; w.storm.at(t.x, t.z, null, wait, 13); this.open(t.x - 29, 58, [t.z - 21, t.z + 21], wait); } else if (t.near !== undefined) { this.open(t.x, t.w, t.z, t.wait ?? 46); w.cue('rcrack', t.x, 1.2); }
    }
    for (const q of this.holes) if (q.t < q.wait && ++q.t === q.wait) { w.cue('rbreak', (q.x0 + q.x1) / 2); w.shake(5); }
    this.tows = this.tows.filter(c => { if (++c.t === CHAIN_PULL.wait) w.cue('rchain', c.x); if (c.t >= CHAIN_PULL.wait) { c.x -= CHAIN_PULL.speed; this.drag(w, c); } return c.x + CHAIN_PULL.long > h.x - 460; });
    if (w.wave < 1 && h.x > RUIN.half && !this.down) { w.wave = 1; h.hp = Math.min(h.max, h.hp + 30 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: h.z }); }
    this.follow(w, h); this.holes = this.holes.filter(q => q.x1 > this.edge - 40);
    for (const a of w.actors) if (a !== h && a.y <= 0 && !aloft(a) && this.over(a.x, a.z)) a.gone = true;
    if (!this.down && h.y <= 0 && h.hp > 0 && this.over(h.x, h.z)) this.fall(w, h); else if (h.y > 20 && this.holes.some(q => q.t >= q.wait && h.x > q.x0 && h.x < q.x1)) this.leapt = true;
  }
  /** It comes after him: slower when it is close, so that whoever runs can always get away. */
  private follow(w: World, h: Actor) {
    if (this.down || h.move === 'floor') return; const far = h.x - this.edge, v = far > FAR ? 4.4 : far > NEAR ? 2.5 : (1.15 + far / NEAR * 1.25) * LEVELS[w.hard].chase, was = Math.floor(this.edge / 60);
    this.edge = Math.min(RUIN.firm, this.edge + v); const now = Math.floor(this.edge / 60); if (now !== was) { w.cue(now % 3 ? 'rfall' : 'rbreak', this.edge, .9 + now % 4 * .06); w.shake(now % 3 ? 1.6 : 3); }
  }
  private drag(w: World, c: Tow) {
    const h = w.hero; if (c.struck || this.down || h.hp <= 0 || h.x < c.x || h.x > c.x + CHAIN_PULL.long || Math.abs(h.z - c.z) > CHAIN_PULL.deep || h.y > CHAIN_PULL.up || w.now(h).safe) return;
    const hit: Hit = { dmg: 9, from: 0, to: 0, depth: 0, push: 5, lift: 2.6, stop: 6, shake: 5, breaks: true }; c.struck = true; w.hurt(h, hit, { ...h, x: h.x + 20 }, -1);
  }
  private fall(w: World, h: Actor) {
    const was = this.holes.find(q => h.x > q.x0 && h.x < q.x1 && h.z > q.z0 && h.z < q.z1), z = Math.max(8, Math.min(66, h.z)); let to = Math.max(was ? was.x1 + 46 : 0, this.edge + 170); while (!this.firm(to, z)) to += 8;
    this.down = { t: 0, x: h.x, z: h.z, to, at: was ? (was.x0 + was.x1) / 2 : this.edge - 26 }; this.falls++; h.vx = h.vy = 0; h.freeze = 0; h.move = ''; w.set(h, 'thrown'); w.cue('rfall', h.x);
  }
  /** He falls, it is dark, and then something down there throws him back up. It isn't done with him yet. */
  carry(w: World, h: Actor) {
    const d = this.down!; d.t++; h.flash = 0; if (d.t <= DROP.down) { h.y = -DROP.deep * (d.t / DROP.down) ** 2; h.x += (d.at - h.x) * .06; }
    if (d.t === DROP.down) { h.hp -= DROP.dmg * LEVELS[w.hard].wound; w.shake(6); w.rage = Math.min(100, w.rage + 14); } if (h.hp <= 0) { if (d.t === DROP.down + 44) { w.over = true; w.say({ k: 'lost' }); } return; }
    if (d.t === DROP.down + 8) { w.cue('ghands', d.at); if (!this.told) { this.told = true; w.voice('demon_notyet'); } }
    const u = (d.t - DROP.down - DROP.dark) / DROP.up; if (u < 0) return; if (d.t === DROP.down + DROP.dark) { w.cue('eburst', d.at, .8); w.shake(5); }
    h.x = d.at + (d.to - d.at) * u; h.face = 1; h.y = -DROP.deep - 336 * u * u + (336 + DROP.deep) * u; if (u >= 1) { this.down = null; h.y = 0; h.x = d.to; this.edge = Math.min(this.edge, h.x - 250); w.set(h, 'floor'); }
  }
}
