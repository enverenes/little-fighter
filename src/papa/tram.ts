// Rails through a hollow mountain, and three wagons on them that nobody has braked for a hundred years.
// The floor of the train is ground like any other (land.ts, bend), only that it goes by itself: whoever stands on it goes with it, and whoever leaps off it takes its speed along until his feet touch something else.
// What hangs in the way can be leaped over or cut down. What stands on the rails is run down. And on the second way the great iron face comes sliding after them. What it all looks like is in lode.ts.
import { CELL, FLUNG, type Land } from './land';
import type { Hit, Small } from './moves';
import type { Actor, World } from './world';

/** One way, in fields: the rails from point to point, where pieces of them are missing, where the train stands and how it ends. */
export interface Line {
  readonly points: readonly (readonly [x: number, y: number])[]; readonly gaps: readonly (readonly [x0: number, x1: number])[]; /** Where the front of the train is before it goes, and how fast it goes where it is level. */ readonly stands: number; readonly pace: number; readonly end: 'buffers' | 'edge';
  /** The upper rails: from where to where, and where the lever stands that leads on to them. */ readonly fork?: { readonly lever: number; readonly points: readonly (readonly [x: number, y: number])[] };
  readonly tubs: readonly number[]; readonly blocks: readonly number[]; /** Who waits on a plank over the rails until the train goes by under him. */ readonly hops: readonly { readonly who: Small; readonly x: number; readonly y: number }[]; /** Where he comes to himself again if he falls: the last one he has passed. */ readonly rests: readonly (readonly [x: number, y: number])[];
  /** Where the iron face breaks through the rock, once the train is so far. */ readonly face?: { readonly x: number; readonly from: number };
}
/** A wagon: how long it is and how far from the next, how high its floor lies over the rails, and how many there are. */
export const CAR = { w: 70, gap: 9, high: 32, n: 3 } as const;
/** How high it flies where rails are missing. How fast it goes at least and at most, how much a slope does, and how softly it changes. What is left of its speed after it has run into something. */
export const RUNS = { hop: 56, least: 2.8, most: 5.7, slope: 6, eases: .022, crash: .34 } as const;
/** What hangs in the way: from how far over the wagon's floor to how far, half as wide as it is, and what it does. */
export const TUB = { low: 15, high: 50, half: 19 } as const;
/** The iron face: half as long as it is and how high, how far it falls back when it is struck, when it has bitten, and what is left of its speed when something lies in its way. How much faster than the train it is, and from how far on it no longer hurries. */
export const FACE = { half: 52, high: 136, struck: 40, bites: 210, trips: .4, faster: .85, near: 70, breaks: 34 } as const;
const PSEUDO = (a: Actor): Actor => ({ ...a, id: -1, who: 'ram', move: 'idle', struck: [] }), RAMS: Hit = { dmg: 44, from: 0, to: 0, depth: 0, push: 6.5, lift: 4.6, stop: 3, shake: 5, breaks: true }, KNOCKS: Hit = { dmg: 10, from: 0, to: 0, depth: 0, push: 1.6, lift: 2, stop: 5, shake: 5, breaks: true }, JARS: Hit = { ...KNOCKS, dmg: 7, push: -2.6 }, BITES: Hit = { ...KNOCKS, dmg: 14, push: 4.6, lift: 4.8, shake: 9 };
/** So far a barricade sticks out towards the train. */
const REACHES = 38;
/** How long somebody is in the air on his way down on to the train, and how high he leaps. */
const HOP = { long: 26, high: 16 } as const;

/** A tub on its chain. `t`: ticks since it was cut down. */
export interface Tub { x: number; y: number; vy: number; t: number; s: 'hangs' | 'flies' | 'lies' | 'gone'; readonly met: Set<number> }
export interface Block { readonly x: number; t: number; /** The train has run into it. */ crash: boolean }
/** Somebody up there: ticks since he has leaped. */
interface Waits { readonly a: Actor; t: number; readonly from: readonly [number, number]; done: boolean }
export type Chase = 'far' | 'breaks' | 'comes' | 'falls' | 'gone';

export class Tram {
  /** Where the front of the train is, how fast it goes, and what it does. */ front: number; v = 0; s: 'stands' | 'rolls' | 'ends' | 'gone' = 'stands'; t = 0; cars: number = CAR.n;
  /** The lever has been struck: it takes the upper rails. */ up = false; /** How deep it has fallen over the end. */ private drop = 0;
  readonly tubs: Tub[]; readonly blocks: Block[]; private waits: Waits[] = [];
  /** Who goes with it although his feet are in the air. */ readonly with = new Set<number>(); /** He was on it a moment ago. */ aboard = false;
  /** The face behind it. */ readonly face = { s: 'far' as Chase, x: 0, v: 0, t: 0, drop: 0, hit: 99 }; private blow = ''; private alone = 0;
  constructor(readonly line: Line, private readonly land: Land) { this.front = line.stands * CELL; this.tubs = line.tubs.map(x => ({ x: x * CELL, y: 0, vy: 0, t: -1, s: 'hangs', met: new Set() })); this.blocks = line.blocks.map(x => ({ x: x * CELL, t: -1, crash: false })); }
  /** It has been here before him: the train stands at the end of its way, or lies under it. */
  arrived() { this.front = this.to; this.s = this.line.end === 'edge' ? 'gone' : 'ends'; if (this.line.face) this.face.s = 'gone'; for (const u of this.tubs) u.s = 'gone'; for (const b of this.blocks) b.t = 999; for (const q of this.waits) q.done = true; }
  get from() { return this.line.points[0][0] * CELL; } get to() { return this.line.points[this.line.points.length - 1][0] * CELL; }
  get long() { return this.cars * (CAR.w + CAR.gap) - CAR.gap; } get rear() { return this.front - this.long; }
  /** The middle of a wagon, the first one is in front. */ mid(i: number) { return this.front - CAR.w / 2 - i * (CAR.w + CAR.gap); }

  /* ---------- the rails ---------- */
  private static along(p: readonly (readonly [number, number])[], x: number) { const q = x / CELL; if (q <= p[0][0]) return p[0][1] * CELL; for (let i = 1; i < p.length; i++) if (q <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return (b + (d - b) * (q - a) / (c - a)) * CELL; } return p[p.length - 1][1] * CELL; }
  private static round(p: readonly (readonly [number, number])[], x: number) { let y = 0; for (const d of [-24, -12, 0, 12, 24]) y += Tram.along(p, x + d); return y / 5; }
  private forked(x: number) { const f = this.line.fork; return !!f && x > f.points[0][0] * CELL && x < f.points[f.points.length - 1][0] * CELL; }
  /** How high the rails lie there, the upper ones if `up`. */
  rail(x: number, up = false) { return Tram.round(up && this.forked(x) ? this.line.fork!.points : this.line.points, x); }
  gap(x: number, up = false) { return up && this.forked(x) ? undefined : this.line.gaps.find(([a, b]) => x > a * CELL && x < b * CELL); }
  /** Where the train goes: along the rails, over what is missing, and down where they end. */
  way(x: number) { const y = this.rail(x, this.up), g = this.gap(x, this.up); if (this.line.end === 'edge' && x > this.to) return y - ((x - this.to) / 128) ** 2 * 120 - this.drop; if (!g) return y; const u = (x / CELL - g[0]) / (g[1] - g[0]), a = this.rail(g[0] * CELL), b = this.rail(g[1] * CELL); return a + (b - a) * u + 4 * RUNS.hop * u * (1 - u); }
  top(x: number) { return this.way(x) + CAR.high; }
  holds(x: number) { return this.s !== 'gone' && x > this.rear - 5 && x < this.front + 5; }
  /** The ground for somebody whose feet are there: the train, or the rails under it. */
  floor(x: number, feet: number): number | null {
    const on = this.s === 'gone' ? null : this.holds(x) ? this.top(x) : null; if (on !== null && on <= feet + 14) return on; if (this.s !== 'gone' && on === null && x > this.rear - 14 && x < this.front + 14 && feet > this.way(x) + 14) return null;
    if (x < this.from || x > this.to) return null; let best: number | null = null; for (const up of [true, false]) { if (up && !this.forked(x) || this.gap(x, up)) continue; const y = this.rail(x, up); if (y <= feet + 14 && (best === null || y > best)) best = y; } return best !== null && feet - best < 900 ? best : null;
  }

  /* ---------- one tick ---------- */
  /** Who waits up there for it. */
  readonly posts = (w: World, life: (who: Small) => number) => { for (const q of this.line.hops) { if (q.x * CELL < w.hero.x) continue; const a = w.person(q.who, q.x * CELL, 0, -1, life(q.who)); w.actors.push(a); this.land.stands(a, q.x * CELL, q.y * CELL); w.set(a, 'stand'); this.waits.push({ a, t: -1, from: [q.x * CELL, q.y * CELL], done: false }); } };
  has(a: Actor) { return this.waits.some(q => q.a === a && !q.done); }
  /** Whether his feet are on it. */
  bears(a: Actor) { return a.y <= 0 && !a.grip && !a.taken && this.holds(a.x) && Math.abs(a.at! - this.top(a.x)) < 1.5; }
  tick(w: World) {
    this.t++; const h = w.hero; if (this.s === 'gone') { this.chases(w, h); this.comes(w); return; }
    const on = w.actors.filter(a => this.bears(a)); for (const a of w.actors) if (on.includes(a)) this.with.add(a.id); else if (a.y <= 0 || a.grip || a.hook || a.taken || a.hp <= 0 && a === h) this.with.delete(a.id); const was = this.aboard; this.aboard = on.includes(h); if (this.aboard && !was) w.cue('plank', h.x, .8, .5);
    if (this.s === 'rolls') { this.rolls(w, h); this.goes(w, on, this.v); this.meets(w, h); if (this.t % 34 === 0 && Math.abs(this.front - h.x) < 600) w.say({ k: 'cue', name: 'gwheel', x: this.front, pitch: .8 + this.v * .12, level: .35 + this.v * .07 }); }
    else if (this.s === 'ends' && this.line.end === 'edge') { this.drop += this.v * 1.1; this.v = Math.min(11, this.v + .3); if (this.drop > 520) this.s = 'gone'; }
    this.hops(w); this.tumbles(w); this.chases(w, h); this.comes(w);
  }
  /** Everybody on it goes with it, and so does whoever has only just leaped off. */
  private goes(w: World, on: readonly Actor[], by: number) {
    this.front += by; for (const a of w.actors) if (on.includes(a)) { a.x += by; const y = this.top(a.x); a.at = y; a.z = -y; a.lx = a.x; a.px = (a.px ?? a.x) + by; a.pz = a.z; } else if (this.with.has(a.id) && a.y > 0 && !this.land.blocked(a.x + by, a.at! + a.y)) { a.x += by; a.lx = a.x; a.px = (a.px ?? a.x) + by; }
  }
  private rolls(w: World, h: Actor) {
    const x = this.front - this.long / 2, slope = (this.way(x + 60) - this.way(x - 60)) / 120, want = Math.max(RUNS.least, Math.min(RUNS.most, this.line.pace - slope * RUNS.slope)); this.v += (want - this.v) * RUNS.eases;
    for (const g of this.line.gaps) { if (this.up && this.forked(g[0] * CELL)) continue; const a = g[0] * CELL, b = g[1] * CELL; if (this.front >= a && this.front - this.v < a) w.cue('creak', a, .8); if (this.front >= b && this.front - this.v < b) { w.cue('pcrash', b, 1.2, .6); w.cue('dclang', b, .7); w.shake(7); w.say({ k: 'own', what: 'lands', x: b, z: -this.way(b), y: 0, n: 1 }); } }
    const end = this.to; if (this.front < end) return; if (this.line.end === 'edge') { if (this.rear > end - 60) { this.s = 'ends'; w.cue('gheave', end, .6); } return; }
    this.s = 'ends'; this.v = 0; this.front = end; w.cue('pcrash', end, .8); w.cue('dclang', end, .6); w.shake(12); w.kick(1, 5, 1); w.say({ k: 'own', what: 'buffers', x: end, z: -this.way(end - 8), y: 0, n: 1 });
    for (const a of w.actors) if (this.bears(a)) { if (a === h) { h.y = 1; h.vy = 5.2; h.vx = 3; h.off = FLUNG; w.set(h, 'rise'); } else w.hurt(a, { ...KNOCKS, dmg: 14, push: 5, lift: 3.4 }, PSEUDO(a), 1); }
  }
  /** What stands or hangs in its way. */
  private meets(w: World, h: Actor) {
    const f = this.front; for (const a of w.actors) {
      if (this.with.has(a.id) || a.taken || a.gone || a.hp <= 0 || a.grip || a.x < f - 16 || a.x > f + this.v + 8) continue; const y = this.way(a.x); if (Math.abs(a.at! + a.y - y) > 20) continue;
      if (a === h) { if (/^(dying)$/.test(h.move)) continue; const feet = Math.max(h.at! + h.y, y) + 1; h.at = this.land.under(h.x, feet); h.y = feet - h.at; h.vy = 7.4; h.vx = -1.4; h.off = FLUNG; h.x -= 4; this.with.add(h.id); w.set(h, 'rise'); w.cue('wood', h.x, .8); w.shake(4); }
      else if (w.hurt(a, RAMS, PSEUDO(a), 1)) { w.cue('body', a.x, .7); w.cue('wood', a.x, .7); w.shake(5); this.v *= .93; }
    }
    for (const u of this.tubs) if (u.s === 'hangs') { const low = this.top(u.x) + TUB.low, high = low + TUB.high - TUB.low; for (const a of w.actors) { if (u.met.has(a.id) || a.hp <= 0 || a.taken || !this.with.has(a.id) || Math.abs(a.x - u.x) > TUB.half + 7) continue; const y = a.at! + a.y; if (y > high || y + 48 < low || a === h && (w.now(h).safe || w.great)) continue; u.met.add(a.id); if (w.hurt(a, a === h ? KNOCKS : { ...RAMS, push: 3 }, PSEUDO({ ...a, x: u.x + 30 }), -1)) { w.cue('dclang', u.x, .8); w.say({ k: 'own', what: 'tub', x: u.x, z: -low, y: 0, n: 0 }); } } }
    for (const b of this.blocks) if (b.t >= 0) b.t++; else if (f > b.x - 10 && f < b.x + 60) { b.t = 0; b.crash = true; this.v *= RUNS.crash; this.breaks(w, b, 2); w.cue('pcrash', b.x, .7); w.shake(11); w.kick(1, 5, 1); for (const a of w.actors) if (this.bears(a)) w.hurt(a, a === h ? JARS : { ...KNOCKS, push: 4 }, PSEUDO(a), a === h ? -1 : 1); }
  }
  private breaks(w: World, b: Block, n: number) { w.cue('pcrash', b.x, 1.1); w.cue('wood', b.x, .8); w.cue('rbreak', b.x, 1.1, .6); w.say({ k: 'own', what: 'block', x: b.x, z: -this.way(b.x), y: 0, n }); }
  /** Whether his blade does something there. Once with every blow. */
  strikes(w: World, h: Actor, hit: Hit | undefined, cuts: (x: number, at: number) => boolean): boolean {
    const key = h.move + w.beat(h); if (!hit) { this.blow = ''; return false; } if (h.freeze > 0 || key === this.blow) return false; const met = () => { this.blow = key; h.freeze = Math.max(h.freeze, 4); w.shake(3); return true; };
    if (this.s === 'stands' && this.aboard && cuts(this.front - 16, this.top(this.front - 16))) { this.s = 'rolls'; this.t = 0; this.v = .4; w.cue('dclang', this.front, .8); w.cue('gchain', this.front, .8); w.cue('gheave', this.front, .9); w.say({ k: 'own', what: 'brake', x: this.front - 16, z: -this.top(this.front - 16), y: 20, n: 1 }); return met(); }
    const f = this.line.fork; if (f && !this.up && this.front < f.points[0][0] * CELL - 6 && cuts(f.lever * CELL, this.rail(f.lever * CELL) + CAR.high + 4)) { this.up = true; w.cue('dclang', f.lever * CELL, 1.1); w.cue('gheave', f.lever * CELL, 1.2); w.say({ k: 'own', what: 'lever', x: f.lever * CELL, z: -this.rail(f.lever * CELL) - 44, y: 0, n: 1 }); return met(); }
    for (const u of this.tubs) if (u.s === 'hangs' && cuts(u.x, this.top(u.x) + 6)) { u.s = 'flies'; u.t = 0; u.y = this.top(u.x) + TUB.low; u.vy = 5.6; w.cue('dclang', u.x, .9); w.cue('chainsnap', u.x, 1.1, .8); w.say({ k: 'own', what: 'tub', x: u.x, z: -u.y, y: 0, n: 1 }); return met(); }
    for (const b of this.blocks) if (b.t < 0 && (cuts(b.x, this.way(b.x) + 25) || cuts(b.x - REACHES, this.way(b.x) + 25))) { b.t = 0; this.breaks(w, b, 1); return met(); }
    const e = this.face; if (e.s === 'comes' && cuts(e.x + FACE.half, this.way(e.x + FACE.half) + 27)) { e.x -= FACE.struck; e.v = Math.max(1.5, e.v - 1.4); e.hit = 0; w.cue('dclang', e.x, .55); w.cue('cband', e.x, 1.1, .5); w.say({ k: 'own', what: 'struck', x: e.x + FACE.half + FACE.struck, z: -this.way(e.x), y: 56, n: 1 }); return met(); }
    return false;
  }
  /** What he has cut down flies over his head and comes to lie on the rails behind the train. */
  private tumbles(w: World) {
    for (const u of this.tubs) { if (u.s !== 'flies' && u.s !== 'gone') continue; u.t++; if (u.s === 'gone') continue; u.vy -= .34; u.y += u.vy; u.x -= .5; const y = this.rail(u.x); if (u.y <= y && u.vy < 0 && !this.holds(u.x)) { if (this.gap(u.x)) { if (u.y < y - 500) u.s = 'gone'; continue; } u.y = y; u.s = 'lies'; w.cue('pcrash', u.x, .9, .7); w.say({ k: 'own', what: 'tub', x: u.x, z: -y, y: 0, n: 2 }); } }
  }
  /** They leap when it goes by under them. */
  private hops(w: World) {
    for (const q of this.waits) { const a = q.a; if (q.done) continue; if (a.gone || a.hp <= 0) { q.done = true; a.taken = undefined; continue; }
      if (q.t < 0) { if (this.s !== 'rolls' || this.front < q.from[0] + 50 || this.rear > q.from[0] - 30 || Math.abs(a.x - q.from[0]) > 40) continue; q.t = 0; a.taken = true; w.set(a, 'stand'); w.cue('cloth', a.x, .7); }
      const u = ++q.t / HOP.long, to = this.rear + this.long * (this.waits.indexOf(q) % 2 ? .3 : .55); a.x = a.lx = a.px = q.from[0] + (to - q.from[0]) * u; const y = q.from[1] + (this.top(to) - q.from[1]) * u * u + 4 * HOP.high * u * (1 - u); a.at = this.top(a.x); a.y = Math.max(.1, y - a.at); a.z = -a.at; a.vx = a.vy = 0; a.face = w.hero.x > a.x ? 1 : -1;
      if (u >= 1) { q.done = true; a.taken = undefined; a.x = a.lx = a.px = to; a.at = this.top(to); a.z = a.pz = -a.at; a.y = 0; a.wait = 26; this.with.add(a.id); w.set(a, 'stand'); w.cue('body', a.x, 1.1, .6); w.shake(3); w.say({ k: 'own', what: 'lands', x: a.x, z: -a.at, y: 0, n: 0 }); }
    }
  }

  /* ---------- what comes after it ---------- */
  private chases(w: World, h: Actor) {
    const e = this.face, f = this.line.face; if (!f) return; e.t++; e.hit++;
    if (e.s === 'far') { if (this.s === 'rolls' && this.rear > f.from * CELL) { e.s = 'breaks'; e.t = 0; e.x = f.x * CELL; w.cue('ground', e.x, .7); w.cue('rcrack', e.x, .7); w.shake(7); } return; }
    if (e.s === 'breaks') { if (e.t === 10 || e.t === 22) { w.cue('rcrack', e.x, .8); w.shake(5); w.say({ k: 'own', what: 'cracks', x: e.x, z: -this.rail(e.x), y: 60, n: e.t }); } if (e.t >= FACE.breaks) { e.s = 'comes'; e.t = 0; e.v = 3; w.cue('rfall', e.x, .6); w.cue('cslam', e.x, .7); w.shake(14); w.say({ k: 'own', what: 'bursts', x: e.x, z: -this.rail(e.x), y: 60, n: 1 }); } return; }
    if (e.s === 'gone') return; if (e.s === 'falls') { e.v = Math.min(12, e.v + .34); e.drop += e.v; if (e.t < 60) e.x += 2.4; return; }
    const end = this.to, gap = this.rear - e.x - FACE.half, want = this.s === 'rolls' ? Math.max(this.v, RUNS.least) + Math.max(FACE.faster, Math.min(3.2, (gap - FACE.near) * .012)) : 4.6; e.v += (want - e.v) * .035; e.x += e.v; if (e.t % 26 === 0) { w.say({ k: 'cue', name: 'gheave', x: e.x, pitch: .5, level: Math.max(.2, 1 - Math.abs(e.x - h.x) / 700) }); w.shake(gap < 160 ? 2.5 : 1); }
    for (const u of this.tubs) if (u.s === 'lies' && e.x + FACE.half > u.x && e.x < u.x) { u.s = 'gone'; u.t = 0; e.v *= FACE.trips; e.x -= 10; w.cue('pcrash', u.x, .8); w.cue('dclang', u.x, .6); w.shake(6); w.say({ k: 'own', what: 'tub', x: u.x, z: -this.rail(u.x), y: 0, n: 3 }); }
    for (const a of w.actors) if (a !== h && !a.gone && a.hp > 0 && a.y < 40 && Math.abs(a.x - e.x) < FACE.half && Math.abs(a.at! - this.way(a.x)) < 40 && !this.with.has(a.id)) w.hurt(a, { ...RAMS, dmg: 90 }, PSEUDO(a), 1);
    if (!this.with.has(h.id) && h.hp > 0 && h.y < 60 && Math.abs(h.x - e.x) < FACE.half && Math.abs(h.at! - this.way(h.x)) < 40 && w.hurt(h, BITES, PSEUDO({ ...h, x: h.x - 30 }), 1)) h.off = FLUNG;
    if (this.s === 'rolls' && this.rear > this.from && gap <= 0) this.bites(w, h);
    if (e.x > end + 20) { e.s = 'falls'; e.t = 0; e.v = 2; w.cue('rfall', end, .6); w.shake(12); }
  }
  /** It takes the last wagon, as long as there is more than one. */
  private bites(w: World, h: Actor) {
    const e = this.face, end = this.rear, had = this.cars; e.v = Math.max(1.2, this.v - 2.2); w.shake(13); w.cue('pcrash', end, .7); w.cue('cslam', end, .8); w.say({ k: 'own', what: 'bites', x: end + 30, z: -this.way(end + 30), y: 0, n: had });
    if (had > 1) { this.cars--; e.x -= 30; } else e.x -= FACE.bites; this.v = Math.min(RUNS.most, this.v + .8);
    for (const a of w.actors) if (this.with.has(a.id) && a.hp > 0 && a.x < end + CAR.w + 12) { if (a !== h) { w.hurt(a, { ...RAMS, dmg: 90 }, PSEUDO(a), -1); continue; } if (w.now(h).safe) { h.x = Math.max(h.x, this.rear + 14); continue; } h.x = Math.max(h.x, this.rear + 6); if (h.y <= 0) { h.at = this.top(h.x); h.z = -h.at; } h.lx = h.x; w.hurt(h, BITES, PSEUDO({ ...h, x: h.x - 30 }), 1); }
  }

  /* ---------- the next one ---------- */
  /** The rails are never empty for long: whoever has fallen off hears the next train come. */
  private comes(w: World) {
    const h = w.hero, x = h.x, lost = !this.with.has(h.id) && !this.aboard && h.y <= 0 && h.hp > 0 && x < this.to - (this.line.end === 'edge' ? 176 : 60) && x > this.from - 700 && this.near(h) && (this.s === 'gone' || this.s === 'ends' && this.line.end === 'edge' || this.s === 'rolls' && this.rear > x + 130);
    this.alone = lost ? this.alone + 1 : 0; if (this.alone < 80) return; this.alone = 0; const first = x < this.line.stands * CELL + 40; this.cars = CAR.n; this.up = false; this.drop = 0; this.with.clear(); this.t = 0; const e = this.face; if (e.s !== 'far') { e.s = 'comes'; e.x = Math.max(this.line.face!.x * CELL, x - 1100); e.v = 3; e.drop = 0; }
    if (first) { this.front = this.line.stands * CELL; this.s = 'stands'; this.v = 0; if (e.s !== 'far') e.s = 'far'; } else { this.front = Math.max(this.from + this.long + 4, x - 430); this.s = 'rolls'; this.v = 3.4; w.cue('gwheel', this.front, .7); w.cue('gheave', this.front, .9); }
  }
  /** Whether his feet are where the rails are. */
  near(a: Actor) { const y = a.at! + a.y, r = this.rail(a.x); return y > r - 90 && y < r + 260; }
}
