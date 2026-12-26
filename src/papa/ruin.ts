// Nobody holds the storm any more, and it takes the bridge. It breaks off behind them, stone by stone, and all they can do is run.
// Half way the stones give under the boy, and once again he holds a hand he can't hold. This time something offers to help.
// What it looks like is in crumble.ts.
import { LEVELS } from './hard';
import { FLIT } from './quill';
import type { Hit } from './moves';
import { aloft } from './storm';
import type { Actor, World } from './world';

/** How long the way is, from where he begins again once he has come that far, where the last arch still stands, from where on it is his to hold, and where it breaks off on the other side. */
export const RUIN = { wide: 8480, from: 110, half: 4014, firm: 7840, arch: 8060, end: 8398 } as const;
/** Here the stones give way under the boy: where, how wide the gap is, and in which lane he hangs. How near the father has to come. How many ticks he has him by the hand before it speaks, and how long it speaks. */
export const HANG = { x: 3800, wide: 156, z: 38, near: 60, holds: 270, says: 112 } as const;
const CALM = /^(idle|walk|run|land|guard|hold)$/;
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
  // the second half: what is still tied to the other side is pulled away over the stones, and some of the gaps are so wide that only the storm carries him over
  { k: 'hole', x: 4236, w: 146 }, { k: 'chain', x: 4560, z: 37, near: 250 }, { k: 'hole', x: 4690, w: 150 }, { k: 'chain', x: 5010, z: 18, near: 260 }, { k: 'chain', x: 5050, z: 57, near: 260 },
  { k: 'hole', x: 5190, w: 110, z: BACK }, { k: 'chain', x: 5320, z: 58, near: 260 }, { k: 'hole', x: 5480, w: 156, near: 210, wait: 44 }, { k: 'bolt', x: 5770, z: 22, near: 220, wait: 46 }, { k: 'bolt', x: 5810, z: 54, near: 260, wait: 40 },
  { k: 'hole', x: 5960, w: 130, z: BACK, near: 210, wait: 48 }, { k: 'hole', x: 6140, w: 130, z: FRONT, near: 210, wait: 48 }, { k: 'bird', x: 6220, z: 30 }, { k: 'hole', x: 6410, w: 164 }, { k: 'chain', x: 6700, z: 22, near: 270 }, { k: 'hole', x: 6740, w: 54 },
  { k: 'bolt', x: 6930, z: 37, near: 230, wait: 42 }, { k: 'hole', x: 7060, w: 150, near: 190, wait: 42 }, { k: 'chain', x: 7330, z: 37, near: 270 }, { k: 'hole', x: 7360, w: 48 }, { k: 'hole', x: 7472, w: 48, near: 200, wait: 40 }, { k: 'hole', x: 7596, w: 168 },
];

/** He has the boy by the hand, or is on his way to him. `t`: since the stones gave. `held`, `says`, `took`: ticks since he has his hand, since it has begun to speak, and since he has said yes. `grip`: how much of the hand is left, 1 to 0. */
export interface Hang { t: number; held: number; says: number; took: number; grip: number }

export class Ruin {
  /** Everything to the left of it has fallen. */
  edge: number; holes: Hole[] = []; tows: Tow[] = [];
  /** The boy hangs over the sea. */
  hang: Hang | null = null;
  /** The last arch: from here there is no further, and they all come here. */
  arch: boolean;
  /** He has lost the ground under his feet: how long ago, where, and where they throw him back. */
  down: { t: number; x: number; z: number; to: number; at: number } | null = null;
  /** It has begun, it is over, and he has jumped over the first one. */
  loose = false; done = false; leapt = false; falls = 0; private next = 0; private told = false;

  /** `part`: from the beginning, from behind the great gap, or on the last arch. */
  constructor(part: number) {
    const from = part > 1 ? RUIN.arch : part ? RUIN.half : RUIN.from; this.arch = this.done = part > 1; this.edge = this.arch ? RUIN.firm : from - 420; while (this.next < WAY.length && WAY[this.next].x < from) this.next++;
    for (const t of WAY) if (t.k === 'hole' && t.near === undefined && t.x > from) this.open(t.x, t.w, t.z, 0, true); if (part === 1) this.open(HANG.x, HANG.wide, undefined, 0, true); this.open(RUIN.end, 260, undefined, 0, true);
  }
  private open(x: number, w: number, z: readonly [number, number] = [-1, LAST + 1], wait = 0, done = false) { this.holes.push({ x0: x, x1: x + w, z0: z[0], z1: z[1], t: done ? wait : 0, wait, id: Math.round(x) }); }
  /** Is there nothing under these feet? */
  over(x: number, z: number, room = 8) { return x < this.edge || this.holes.some(h => h.t >= h.wait && x > h.x0 + room && x < h.x1 - room && z > h.z0 + 1 && z < h.z1 - 1); }
  /** Will there still be ground here in a moment? */
  firm(x: number, z: number, room = 24) { return x > this.edge + 60 && !this.holes.some(h => x > h.x0 - room && x < h.x1 + room && z > h.z0 - 5 && z < h.z1 + 5); }

  /** A lane that holds from here to there, as far as anybody can see. */
  good(w: World, from: number, to: number, z: number) {
    return !this.holes.some(q => (q.z0 > 0 || q.z1 < 74) && q.x1 > from - 6 && q.x0 < to && z > q.z0 - 7 && z < q.z1 + 7) && !w.storm.falls.some(f => f.t < f.wait && Math.abs(f.x - (from + to) / 2) < (to - from) / 2 + f.r && Math.abs(f.z - z) < f.r * .4 + 5) && !this.tows.some(c => !c.struck && Math.abs(c.z - z) < CHAIN_PULL.deep + 3 && c.x < to + 60 && c.x + CHAIN_PULL.long > from);
  }

  /** One tick, for as long as nobody has stopped the world. */
  fly(w: World) {
    const h = w.hero; if (w.over) return; if (this.arch) { this.stands(w, h); return; } if (!this.loose) return;
    if (this.hang) { this.hangs(w, this.hang); return; } if (w.wave < 1 && w.lad && w.lad.a.x > HANG.x + 6) { this.gives(w); return; }
    if (h.x > RUIN.arch && h.y <= 0 && !this.down && h.hp > 0) { this.arch = this.done = true; w.storm.still(); w.actors.forEach(a => { if (a !== h) a.gone = true; }); h.hp = Math.min(h.max, h.hp + 40 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: h.z }); w.gather(); return; }
    for (; this.next < WAY.length; this.next++) { // what is coming
      const t = WAY[this.next], near = t.k === 'bird' ? 200 : t.k === 'hole' ? t.near ?? 0 : t.near; if (h.x < t.x - near) break;
      if (t.k === 'bird') { const b = w.drown(t.x + 40, t.z, 14, 'shrike'); b.wait = 20; } else if (t.k === 'chain') { this.tows.push({ x: t.x, z: t.z, t: 0, struck: false }); w.cue('hchain', t.x, .8); }
      else if (t.k === 'bolt') { const wait = t.wait ?? 54; w.storm.at(t.x, t.z, null, wait, 13); this.open(t.x - 29, 58, [t.z - 21, t.z + 21], wait); } else if (t.near !== undefined) { this.open(t.x, t.w, t.z, t.wait ?? 46); w.cue('rcrack', t.x, 1.2); }
    }
    for (const q of this.holes) if (q.t < q.wait && ++q.t === q.wait) { w.cue('rbreak', (q.x0 + q.x1) / 2); w.shake(5); }
    this.tows = this.tows.filter(c => { if (++c.t === CHAIN_PULL.wait) w.cue('rchain', c.x); if (c.t >= CHAIN_PULL.wait) { c.x -= CHAIN_PULL.speed; this.drag(w, c); } return c.x + CHAIN_PULL.long > h.x - 460; });
    if (w.gifts.has('storm')) w.rage = Math.max(w.rage, FLIT.price); // out here there is enough of it for everybody
    this.follow(w, h); this.holes = this.holes.filter(q => q.x1 > this.edge - 40);
    for (const a of w.actors) if (a !== h && a.y <= 0 && !aloft(a) && this.over(a.x, a.z)) a.gone = true;
    if (!this.down && h.y <= 0 && h.hp > 0 && !(h.move === 'flit' && w.beat(h) < 3) && this.over(h.x, h.z)) this.fall(w, h); else if (h.y > 20 && this.holes.some(q => q.t >= q.wait && h.x > q.x0 && h.x < q.x1)) this.leapt = true;
  }
  /** The last arch doesn't fall. But whoever is thrown off it does, and so does he if he steps back too far. */
  private stands(w: World, h: Actor) {
    const off = (a: Actor) => a.y <= 0 && this.over(a.x, a.z, 4); for (const a of w.actors) if (a !== h && !aloft(a) && a.move !== 'rise' && off(a)) { a.gone = true; w.cue('rfall', a.x, 1.2); w.say({ k: 'spark', x: a.x, z: a.z, y: 10, dir: 0, kind: 'water', big: true }); }
    if (!this.down && h.hp > 0 && !w.scene && !(h.move === 'flit' && w.beat(h) < 3) && off(h)) this.fall(w, h);
  }

  /* ---------- the boy ---------- */
  /** The stones give under him. He turns round and gets hold of what is left of them. */
  private gives(w: World) {
    const l = w.lad!; this.hang = { t: 0, held: -1, says: -1, took: -1, grip: 1 }; this.open(HANG.x, HANG.wide, undefined, 0, true); this.tows = []; w.storm.still(); w.actors.forEach(a => { if (a !== w.hero) a.gone = true; });
    l.does(w, 'hang', -1); l.a.x = HANG.x + 7; l.a.z = HANG.z; w.cue('rbreak', HANG.x + 60); w.cue('rfall', HANG.x + 90); w.cue('boygasp', HANG.x); w.shake(10);
  }
  private hangs(w: World, g: Hang) {
    const h = w.hero, l = w.lad!.a; g.t++; const slack = g.held < 0 ? 5 : (1 - g.grip) * 6; if (g.took < 11) l.y = -27 * Math.min(1, g.t / 9) - slack; if (g.held < 0 && g.t % 150 === 90) w.cue('boygasp', l.x); if (g.t % 47 === 0) { w.cue('rfall', this.edge, .9); w.shake(2); }
    if (g.held < 0) { this.edge = Math.min(Math.max(this.edge, h.x - 330), HANG.x - 250); if (h.x > HANG.x - 12) { h.x = HANG.x - 12; h.vx = Math.min(0, h.vx); } if (h.y <= 0 && h.hp > 0 && h.x > HANG.x - HANG.near && CALM.test(h.move)) { g.held = 0; w.mood = 'cold'; w.set(l, 'dangle'); w.cue('cloth', h.x); } }
  }
  /** His hands while he holds him. Every press pulls, and it isn't enough. It has not been enough before. Then it offers to help, and it waits until he says yes. */
  holds(w: World, h: Actor) {
    const g = this.hang!, tug = w.take('attack') || w.take('jump') || w.take('guard'); g.held++; h.vx = 0; h.y = 0; h.vy = 0;
    if (g.took >= 0) { this.crosses(w, h, g); return; } h.x += (HANG.x - 15 - h.x) * .2; h.z += (HANG.z - 2 - h.z) * .2; h.face = 1; w.set(h, 'catch');
    if (g.held === 24) w.voice('boy_hold');
    if (g.says < 0) { g.grip = Math.max(.24, g.grip - .0022 - g.held * .000014); if (tug) { g.grip = Math.min(1, g.grip + .1 * Math.max(0, 1 - g.held / 230)); w.cue('cloth', h.x, 1.2); w.cue('effort', h.x); w.shake(2); } if (g.held > HANG.holds) { g.says = 0; w.say({ k: 'quiet' }); w.voice('demon_falls'); } return; }
    g.says++; g.grip = Math.max(.04, g.grip - .0005); w.slow = Math.max(w.slow, 2); if (g.says % 64 === 40) w.cue('boygasp', HANG.x); if (tug && g.says > HANG.says) { g.took = 0; w.gifts.add('storm'); w.say({ k: 'won', gift: 'storm' }); w.storm.strikes(h.x, h.z, 1, 0); w.flash(1); w.shake(14); }
  }
  /** Through the lightning, both of them. What it has cost he sees on the other side, or he doesn't. */
  private crosses(w: World, h: Actor, g: Hang) {
    const l = w.lad!; g.took++; if (g.took === 6) w.set(h, 'flit'); if (g.took > 6 && h.move === 'flit' && w.beat(h) === 2 && l.a.y < 0) { l.a.x = h.x + 38; l.a.y = 0; l.a.z = h.z - 4; l.does(w, 'duck', -1); w.lead = null; }
    if (g.took === 62) w.say({ k: 'mine', n: 3 }); if (g.took === 84) l.does(w, 'start', -1); if (g.took < 150) return;
    this.hang = null; l.free(); w.wave = 1; this.edge = h.x - 340; h.hp = Math.min(h.max, h.hp + 30 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: h.z }); w.set(h, 'idle');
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
    const was = this.holes.find(q => h.x > q.x0 && h.x < q.x1 && h.z > q.z0 && h.z < q.z1), z = Math.max(8, Math.min(66, h.z)); let to = Math.max(was ? was.x1 + 46 : 0, this.edge + 170); if (this.arch) to = was ? RUIN.end - 90 : this.edge + 90; else while (!this.firm(to, z)) to += 8;
    this.down = { t: 0, x: h.x, z: h.z, to, at: was ? (was.x0 + was.x1) / 2 : this.edge - 26 }; this.falls++; h.vx = h.vy = 0; h.freeze = 0; h.move = ''; w.set(h, 'thrown'); w.cue('rfall', h.x);
  }
  /** He falls, it is dark, and then something down there throws him back up. It isn't done with him yet. */
  carry(w: World, h: Actor) {
    const d = this.down!; d.t++; h.flash = 0; if (d.t <= DROP.down) { h.y = -DROP.deep * (d.t / DROP.down) ** 2; h.x += (d.at - h.x) * .06; }
    if (d.t === DROP.down) { h.hp -= DROP.dmg * LEVELS[w.hard].wound; w.shake(6); w.rage = Math.min(100, w.rage + 14); } if (h.hp <= 0) { if (d.t === DROP.down + 44) { w.over = true; w.say({ k: 'lost' }); } return; }
    if (d.t === DROP.down + 8) { w.cue('ghands', d.at); if (!this.told) { this.told = true; w.voice('demon_notyet'); } }
    const u = (d.t - DROP.down - DROP.dark) / DROP.up; if (u < 0) return; if (d.t === DROP.down + DROP.dark) { w.cue('eburst', d.at, .8); w.shake(5); }
    h.x = d.at + (d.to - d.at) * u; h.face = 1; h.y = -DROP.deep - 336 * u * u + (336 + DROP.deep) * u; if (u >= 1) { this.down = null; h.y = 0; h.x = d.to; if (!this.arch) this.edge = Math.min(this.edge, h.x - 250); w.set(h, 'floor'); }
  }
}
