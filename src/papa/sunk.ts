// Under the cells everything stands under water. He has no time down there, he has only air.
// It is in his chest, under the gratings of the yard, and in those who drowned here in their chains: whoever cuts one loose gets his last breath for it.
// The numbers are in breath.ts, the thing that lives behind the drain is in eel.ts, what all of it looks like is in silt.ts.
import { AIR, BARS, DEPTH, PASSES, POCKETS, SHADOW, SOULS, STROKE, STUMPS, SUNK, TIDE, TIDES } from './breath';
import { Eel } from './eel';
import { found } from './ends';
import { LEVELS } from './hard';
import { within } from './pace';
import { herBoat, itHears, theyHold } from './scenes';
import type { Actor, Pad, World } from './world';

/** Somebody in his chain. Freed he goes up; those who come back at the end hold on to something else. */
export interface Soul { x: number; high: number; y: number; who: 0 | 1; wakes: boolean; id: number; state: 'sleeps' | 'stares' | 'holds' | 'dazed' | 'free' | 'grips'; t: number; face: 1 | -1 }
/** The last breath of one of them, on its way up. */
export interface Breath { x: number; y: number; t: number; gives: number; spent: number }

/** From how far somebody who can't rest sees him, from how far he gets hold of him and how long he needs for it, and how hard he holds. Calm, rough, wild. */
const EYES = 104, HANDS = 31, SLOW = [40, 26, 20] as const, HOLDS = [3, 4, 5] as const;
/** What he can't change his mind in. */
const FIXED = new Set(['hurt', 'dying', 'drift', 'held']);

export class Sunk {
  air: number = AIR.most; souls: Soul[]; breaths: Breath[] = []; readonly eel: Eel;
  /** Ticks since the weight fell and the gate went up, and since he took her boat. -1 before that. */
  gate = -1; boat = -1;
  /** How hard the sea pushes in just now, 0 to 1, and how near it is to it. */
  flow = 0; swell = 0; private tide = 0;
  /** How dark it is, how far his body leans, and whether he has his head out of the water. */
  murk = 0; lean = 0; breathes = false;
  /** Where a scene wants him, and how fast. */
  to: { x: number; y: number; v?: number } | null = null;
  /** They pull it back into the dark, and they carry him: how long ago that began. */
  back = -1; lift = -1;
  /** How often he was held and hurt, how many he has cut loose, and whether anybody still has to show him how. */
  holds = 0; wounds = 0; freed = 0;
  private pull = 0; private rest = 0; private soft = 0; private next = 0; private seen: boolean; private done = false; private healed = new Set<number>(); private was = 0;

  constructor(w: World, readonly part: number) {
    const from = SUNK.from[part]; w.hero.y = part ? 128 : 150; w.hero.z = 37; this.was = w.hero.x;
    this.souls = SOULS.filter(s => s[0] > from - 40).map(([x, high, who, wakes], i) => ({ x, high, y: high, who, wakes: !!wakes, id: i, state: 'sleeps', t: i * 37, face: -1 }));
    if (part) this.freed = 1; if (part > 1) this.gate = 200; if (part > 3) this.boat = 200; this.seen = from > SHADOW; while (this.next < PASSES.length && PASSES[this.next][0] < from) this.next++; this.murk = this.gloom(from);
    this.eel = new Eel(w, { bars: BARS.at as unknown as readonly [number, number], clear: BARS.clear, drain: SUNK.drain, mouth: DEPTH.drain, top: DEPTH.top, high: h => h.y, draws: (h, dx, dy) => { h.x += dx; h.y += dy; }, hurt: (q, dmg, vx, vy) => this.hurt(q, dmg, vx, vy), exhale: (q, x, y) => this.exhale(q, x, y), last: q => q.play(theyHold()) }); if (part > 3) { w.locked = w.up = true; this.eel.begin(); }
  }
  /** In some places light falls down to him, in the others there is none. */
  private gloom(x: number) { const lit = POCKETS.reduce((d, p) => Math.min(d, Math.abs(p - x)), 999); return Math.max(.1, Math.min(1, (lit - 250) / 210)); }
  /** Air over his head, if there is any. */
  pocket(x: number) { return POCKETS.find(p => Math.abs(p - x) < 38); }
  /** The chain that holds the gate down. */
  get weighs() { return this.gate < 0; }
  /** Behind a broken pillar nothing pushes him. */
  sheltered(a: Actor) { return a.y < 114 && STUMPS.some(s => s - a.x > -6 && s - a.x < 62); }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const h = w.hero; if (w.over) return; if (this.gate >= 0) this.gate++; if (this.boat >= 0 && this.boat++ === 0 && !w.finds.includes('toy')) found(w, 'toy'); if (this.lift >= 0) this.lift++; if (this.back >= 0) this.back++; if (this.soft > 0) this.soft--; if (this.rest > 0) this.rest--;
    this.murk += ((this.eel.bands === 1 && w.up ? .8 : this.gloom(h.x)) - this.murk) * .02;
    const n = SUNK.from.findIndex(x => x > h.x), here = Math.min(3, (n < 0 ? SUNK.from.length : n) - 1); if (here > w.wave) w.wave = here;
    this.drowned(w, h); this.rising(w, h); this.eel.fly(w, h); this.last(w); if (w.scene || h.move === 'dying') { this.flow *= .95; this.swell *= .95; return; }
    this.breathe(w, h); this.current(w, h);
    if (!this.seen && h.x > SHADOW) { this.seen = true; this.eel.pass(w, -1, true); }
    const p = PASSES[this.next]; if (p && h.x > p[0] && this.eel.state === 'gone') { this.next++; this.eel.pass(w, p[1] > 0 ? -1 : 1); }
    if (this.boat < 0 && this.breathes && Math.abs(h.x - SUNK.boat) < 40) w.play(herBoat());
    if (!w.up && !this.done && h.x > SUNK.sees) { this.done = true; w.wave = 4; w.play(itHears()); }
  }
  /** In and out. When nothing is left the water comes in. */
  private breathe(w: World, h: Actor) {
    const at = this.pocket(h.x), up = !!at && h.y > DEPTH.air - 7;
    if (up) {
      if (!this.breathes && this.air < 86) w.set(h, 'gasp'); this.breathes = true; this.air = Math.min(AIR.most, this.air + 2.4);
      if (!this.healed.has(at!)) { this.healed.add(at!); if (h.hp < h.max) { h.hp = Math.min(h.max, h.hp + 24 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: 0 }); } } return;
    }
    this.breathes = false; const had = this.air; this.air = Math.max(0, had - AIR.takes[w.hard] * (h.move === 'held' ? 2 : 1)); if (had > 26 && this.air <= 26) w.cue('gurgle', h.x);
    if (this.air > 0) return; if (had > 0) { w.cue('seachoke', h.x); w.shake(3); }
    if ((h.hp -= AIR.drowns[w.hard]) <= 0) { h.hp = 0; w.set(h, 'dying'); }
  }
  /** The tide comes in through the old drains, always against him. It can be heard before it can be felt. */
  private current(w: World, h: Actor) {
    const at = TIDES.find(([x0, x1]) => h.x > x0 - 20 && h.x < x1), long = TIDE.calm + TIDE.swell + TIDE.run; if (!at) { this.tide = TIDE.calm - 30; this.flow *= .95; this.swell *= .95; return; }
    const t = ++this.tide % long; if (t === TIDE.calm) w.cue('seasurge', h.x + 240); const runs = t >= TIDE.calm + TIDE.swell;
    this.swell += ((t >= TIDE.calm ? 1 : 0) - this.swell) * .04; this.flow += ((runs ? 1 : 0) - this.flow) * (runs ? .09 : .06); if (this.flow < .02) return;
    if (!this.sheltered(h)) h.x -= TIDE.push[w.hard] * this.flow; for (const b of this.breaths) b.x -= this.flow * 1.4;
  }
  /** Those who hang here. Some of them have not found any rest. */
  private drowned(w: World, h: Actor) {
    for (const s of this.souls) {
      s.t++; if (s.state === 'free') { s.y += Math.min(1.1, s.t * .02); continue; } if (s.state === 'grips' || w.scene) continue;
      const dx = h.x - s.x, dy = h.y - (s.high + 34), near = Math.abs(dx) < EYES && Math.abs(dy) < 74; if (!s.wakes || h.hp <= 0) continue;
      if (s.state === 'sleeps') { if (near) { s.state = 'stares'; s.t = 0; w.cue('seaeyes', s.x); } }
      else if (s.state === 'stares') {
        if (!near) { if (Math.abs(dx) > EYES + 40) s.state = 'sleeps'; continue; } s.face = dx > 0 ? 1 : -1; const reach = Math.abs(dx) < HANDS && Math.abs(dy) < 50; if (!reach) { s.t = Math.max(0, s.t - 2); continue; }
        if (s.t > SLOW[w.hard] && this.soft <= 0 && h.move !== 'held') { s.state = 'holds'; s.t = 0; this.pull = 0; this.holds++; h.vx = h.vy = 0; w.cue('seagrab', s.x); w.shake(5); w.set(h, 'held'); }
      } else if (s.state === 'holds') { if (h.move !== 'held') { s.state = 'dazed'; s.t = 0; } else { h.x += within(s.x - s.face * -16 - h.x, 1.2); h.y += within(s.high + 26 - h.y, .8); } }
      else if (s.state === 'dazed' && s.t > 150) { s.state = 'stares'; s.t = 0; }
    }
    this.souls = this.souls.filter(s => s.state !== 'free' || s.t < 210);
  }
  /** Last breaths go up, slowly, and burst under the ceiling if nobody takes them. */
  private rising(w: World, h: Actor) {
    for (const b of this.breaths) {
      b.t++; if (b.spent) { b.spent++; continue; } b.y += Math.min(.42, b.t * .02); const d = Math.hypot(b.x - h.x, b.y - h.y - 6); if (d < 64 && !w.scene && h.hp > 0) { b.x += (h.x - b.x) * .05; b.y += (h.y + 6 - b.y) * .05; }
      if (d < 25 && h.hp > 0) { b.spent = 1; this.air = Math.min(AIR.most, this.air + b.gives); w.cue('seaair', b.x); w.flash(.12); } else if (b.y > DEPTH.top + 4) { b.spent = 1; w.cue('gurgle', b.x); }
    }
    this.breaths = this.breaths.filter(b => b.spent < 22);
  }
  /** All those he has cut loose, along its neck. */
  grip(w: World) { [[-6, 44, 0], [34, -40, 1], [74, 40, 1], [116, -42, 0], [160, 38, 0]].forEach(([x, y, who], i) => this.souls.push({ x: w.cam + 716 + x, high: 0, y: -70 - i * 14, who: who as 0 | 1, wakes: true, id: 40 + i, state: 'grips', t: 0, face: -1 })); this.held = [[-6, -44], [34, -34], [74, -46], [116, -34], [160, -44]]; }
  private held: number[][] = [];
  /** It comes for the last time, they hang themselves on it, and it doesn't get any further. */
  private last(w: World) {
    const e = this.eel; if (e.state !== 'held') return; const n = w.scene?.t ?? 0; if (this.back >= 0) e.drag(1.2 + this.back * .02, .5); else { const v = n < 262 ? 1.95 : Math.max(0, 1.95 * (1 - (n - 262) / 84)); e.drag(-v, 0); }
    this.souls.filter(s => s.state === 'grips').forEach((s, i) => { const [ox, oy] = this.held[i], tx = e.x + ox + 8, ty = e.high(Math.max(0, Math.round(ox / 8))) + oy; s.x += within(tx - s.x, 6); s.y += (ty - s.y) * .045; });
  }
  /** Something breathed out. */
  exhale(w: World, x: number, y: number, gives: number = AIR.gives[w.hard]) { this.breaths.push({ x, y, t: 0, gives, spent: 0 }); }

  /* ---------- what happens to him ---------- */
  /** Says whether it really hurt him. */
  hurt(w: World, dmg: number, vx: number, vy: number): boolean {
    const h = w.hero; if (w.scene || w.over || this.soft > 0 || h.hp <= 0) return false; this.soft = 46; this.wounds++; h.hp -= dmg; this.air = Math.max(0, this.air - 7); h.vx = vx; h.vy = vy; h.freeze = 5; h.flash = 5;
    w.say({ k: 'spark', x: h.x, z: h.z, y: h.y, dir: vx > 0 ? 1 : -1, kind: 'blood', big: dmg > 9 }); w.shake(dmg > 9 ? 9 : 4); w.kick(vx > 0 ? 1 : -1, 2.8 + dmg / 7); w.set(h, h.hp > 0 ? 'hurt' : 'dying'); if (h.hp <= 0) h.hp = 0; return true;
  }
  /** What his blade reaches: a chain, a weight, or that thing. */
  private slice(w: World, a: Actor) {
    const ahead = (x: number) => (x - a.x) * a.face > -18 && (x - a.x) * a.face < 52; let met = false;
    for (const s of this.souls) if (s.state !== 'free' && s.state !== 'grips' && ahead(s.x) && a.y > s.high - 36 && a.y < s.high + 74) { this.loose(w, s); met = true; }
    if (this.gate < 0 && ahead(SUNK.weight) && a.y > 96) { this.gate = 0; met = true; w.cue('seachain', SUNK.weight); w.cue('seagate', SUNK.gate); w.shake(7); w.say({ k: 'spark', x: SUNK.weight, z: a.z, y: a.y, dir: a.face, kind: 'iron', big: true }); }
    if (this.eel.cut(w, a)) met = true; if (met) a.freeze = 4;
  }
  private loose(w: World, s: Soul) {
    const held = s.state === 'holds'; s.state = 'free'; s.t = 0; this.freed++; w.cue('seachain', s.x); w.cue('seabreath', s.x); w.cue('seachoir', s.x, .94 + this.freed % 4 * .05); w.shake(2); w.say({ k: 'spark', x: s.x, z: 37, y: s.high, dir: w.hero.face, kind: 'iron', big: false }); this.exhale(w, s.x, s.high + 58); if (held) w.set(w.hero, 'idle');
  }

  /* ---------- what he can do ---------- */
  lead(w: World, a: Actor, p: Pad) {
    let dx = p.x, dy = -p.z; const k = STROKE; if (w.scene) { dx = dy = 0; const g = this.to; if (g) { const ex = g.x - a.x, ey = g.y - a.y, d = Math.hypot(ex, ey), v = Math.min(1, d / 46) * (g.v ?? .8); if (d > 3) { dx = ex / d * v; dy = ey / d * v; } } }
    const len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; } const go = len > .16, fixed = FIXED.has(a.move), darts = a.move === 'dart' && !a.step, cuts = a.move === 'cut' && !w.now(a).free, weak = this.air <= 0 ? .8 : 1;
    if (a.move === 'held') { if (w.take('attack') || w.take('jump') || w.take('guard')) { this.pull++; w.shake(2); w.cue('cloth', a.x, 1.1); if (this.pull >= HOLDS[w.hard]) { this.soft = 60; a.vx = (a.x > (this.souls.find(s => s.state === 'holds')?.x ?? a.x + a.face) ? 1 : -1) * 2.4; w.set(a, 'swim'); } } }
    else if (!fixed && !darts && !w.scene) {
      const free = !cuts && !(a.move === 'dart' && !w.now(a).free);
      if (free && (w.take('guard') || w.take('jump'))) { if (this.rest <= 0) { const n = go ? len > 1 ? 1 : len : 1, ux = go ? dx / n : a.face, uy = go ? dy / n : 0; if (Math.abs(ux) > .2) a.face = ux > 0 ? 1 : -1; a.vx = ux * k.dart * weak; a.vy = uy * k.dart * .86 * weak; this.rest = k.rest; this.air = Math.max(0, this.air - k.price); w.set(a, 'dart'); } }
      else if (free && w.take('attack')) { if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; a.vx += a.face * 1.1; a.aim = 0; w.set(a, 'cut'); }
    }
    if (a.move === 'cut' && a.step === 2 && !a.aim) { a.aim = 1; this.slice(w, a); }
    const steers = fixed ? 0 : a.move === 'dart' && !a.step ? 0 : cuts ? .5 : 1, soft = fixed || a.move === 'dart' ? .05 : k.soft;
    a.vx += (dx * k.along * weak * steers - a.vx) * soft; a.vy += ((dy * k.up * weak * steers - (go || w.scene || this.breathes ? 0 : .09)) - a.vy) * soft; if (a.move === 'dying' || a.move === 'drift' && this.lift < 0) a.vy += within(-.2 - a.vy, .03); if (this.lift >= 0) a.vy = Math.min(1.5, this.lift * .012);
    this.was = a.x; a.x += a.vx; a.y += a.vy; this.walls(w, a);
    if (!FIXED.has(a.move) && (a.move !== 'cut' && a.move !== 'dart' || w.now(a).free)) { if (go && Math.abs(dx) > .2) a.face = dx > 0 ? 1 : -1; this.poses(w, a, go, dy); }
    const v = Math.hypot(a.vx, a.vy), want = v > .5 && !/^(gasp|drink|drift|dying)$/.test(a.move) ? Math.atan2(a.vy, Math.max(.5, Math.abs(a.vx))) * Math.min(1, v / 1.4) : 0; this.lean += (Math.max(-1.2, Math.min(1.2, want)) - this.lean) * .12;
  }
  private poses(w: World, a: Actor, go: boolean, dy: number) {
    if (a.move === 'cut' && w.now(a).free && !go) return; if (this.breathes && dy > -.2 && Math.abs(a.vx) < 1) { if (a.move !== 'gasp' && a.move !== 'drink') w.set(a, this.air < 86 ? 'gasp' : 'drink'); return; }
    if (go) { w.set(a, 'swim'); return; } if (a.move === 'gasp') return; w.set(a, this.air <= 0 ? 'choke' : 'idle');
  }
  /** The ground, the ceiling, the ends of the cellar, and iron that hangs in his way. */
  private walls(w: World, a: Actor) {
    const top = this.pocket(a.x) !== undefined ? DEPTH.air : DEPTH.top; if (a.y > top && this.lift < 0) { a.y = Math.max(top, a.y - 1.6); a.vy = Math.min(0, a.vy); } if (a.y < DEPTH.low) { a.y = DEPTH.low; a.vy = Math.max(0, a.vy); }
    const lo = w.locked ? SUNK.lair[0] + 18 : 24, hi = w.locked ? SUNK.lair[1] - 18 : SUNK.wide - 24; a.x = Math.max(lo, Math.min(hi, a.x)); if (this.gate < 40 && a.x > SUNK.gate - 15) { a.x = SUNK.gate - 15; a.vx = Math.min(0, a.vx); }
    if (w.locked && !w.scene) BARS.at.forEach((x, i) => { if (this.eel.shut[i] > .6 && a.y > BARS.clear - 4 && Math.abs(a.x - x) < 13) { a.x = x + (this.was >= x ? 13 : -13); a.vx = 0; } });
  }
  /** What comes after a move that has run its course. */
  after(w: World, a: Actor) {
    if (a !== w.hero) return; if (a.move === 'dying') { a.step = w.def(a).steps.length - 1; a.t = 0; if (!w.over) { w.over = true; w.say({ k: 'lost' }); } return; } w.set(a, a.move === 'gasp' ? 'drink' : 'idle');
  }
  /** What has to be in the picture: more of what lies ahead of him. */
  eye(w: World) { return w.locked ? SUNK.lair[0] : Math.max(0, Math.min(SUNK.wide - 640, w.hero.x - 320 + w.way * 44)); }
}
/** For the tests and the odds. */
export const mercy = { eyes: EYES, hands: HANDS, slow: SLOW, holds: HOLDS } as const;
