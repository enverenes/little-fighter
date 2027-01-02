// The sea at the road out to the prison (mole.ts). It breathes: it stands still, it draws back until its bottom lies bare, and then it comes, heaps itself up and runs over the stones, and takes whoever stands lower than its crest.
// Everybody can see and hear when: whoever has watched it once knows how long he has.
import type { Hit } from './moves';
import type { Actor, World } from './world';

/** How long it stands still, draws back, stays away, heaps up; how fast it runs, how far it reaches over the road, how fast it falls back. */
export const BREATH = { rests: 64, draws: 84, out: 236, heaps: 46, runs: 6.4, over: 62, falls: 74 } as const;
/** How high it stands, how low it lies at the end of a breath, and how high it stands around a wave. In units. */
export const TIDE = { high: 240, low: 128, swells: 252 } as const;
/** The last one, that comes after him: how long the sea draws back for it, how far behind him it begins, how fast it is, how much faster while he is far away, and how far over the road it reaches. */
export const GREAT = { draws: 84, behind: 430, least: 150, runs: 2.2, more: 1.5, far: 250, over: 96 } as const;
const WASH: Hit = { dmg: 14, from: 0, to: 0, depth: 0, push: 7.4, lift: 4.6, stop: 6, shake: 9, breaks: true }, FIRST: Hit = { ...WASH, dmg: 7 }, SWEPT: Hit = { ...WASH, dmg: 90 };
/** A wave that runs along the road: where its front is, which way it goes, how high its crest stands, and from where to where it goes. */
export interface Front { x: number; readonly dir: 1 | -1; high: number; t: number; readonly from: number; readonly to: number; readonly top: number; readonly great: boolean }
export type Phase = 'still' | 'rests' | 'draws' | 'out' | 'heaps' | 'runs' | 'falls';

export class Breaker {
  part: Phase = 'still'; t = 0; level: number = TIDE.high; front: Front | null = null; /** Ticks since one has struck against its wall, and where. */ burst: { x: number; y: number; t: number; high: number } | null = null;
  /** How often it has come, and how often it has had him. */ came = 0; had = 0; private wet = new Set<number>(); private from: number = TIDE.high; private readonly sea: Actor;
  constructor(w: World, /** Between where and where it runs along the road, and how high that lies. */ readonly way: { from: number; to: number; at: number }) { this.sea = { ...w.hero, id: -77, who: 'fisher' } as Actor; }
  private turns(p: Phase) { this.part = p; this.t = 0; this.from = this.level; }
  /** Whether it is about to come: then nobody should stand down there. */
  get near() { return this.part === 'heaps' || this.part === 'runs' || this.part === 'out' && this.t > BREATH.out - 60; }
  /** Nobody is there for it any more: it lies still again. */
  calms() { if (this.part !== 'still') { this.front = null; this.turns('still'); } }
  /** The great one, and from where it comes. */
  chases(w: World, to: number, at: number) { this.turns('draws'); this.front = null; this.great = { to, at }; w.cue('seabreath', w.hero.x, .5); w.cue('under', w.hero.x, .6); w.shake(4); }
  private great: { to: number; at: number } | null = null; get chasing() { return !!this.great; }
  /** It has had him, or he is out of its reach. */
  ends() { this.great = null; this.front = null; this.turns('falls'); }
  /** How high the crest of a wave stands over that place: nothing if none is there. */
  crest(x: number) { const f = this.front; if (!f) return 0; const d = (x - f.x) * f.dir; return d > 34 || d < (f.great ? -420 : -190) ? 0 : f.high * (d > 0 ? 1 - d / 60 : f.great ? 1 : 1 + d / 260); }

  /** One tick. `here`: whether anybody is there for whom it would come. `takes`: it has him. */
  tick(w: World, here: boolean, takes: () => void, quench: () => void) {
    const h = w.hero, b = BREATH, ease = (k: number) => k * k * (3 - 2 * k); this.t++; if (this.burst && ++this.burst.t > 90) this.burst = null;
    const to = (low: number, n: number) => { this.level = this.from + (low - this.from) * ease(Math.min(1, this.t / n)); };
    if (this.part === 'still') { to(TIDE.high, 60); this.level += Math.sin(this.t / 41) * .06; if (here) this.turns('rests'); return; } if (!here && !this.great && (this.part === 'rests' || this.part === 'out')) { this.turns('falls'); return; }
    if (this.part === 'rests') { if (this.t > b.rests) { this.turns('draws'); w.cue('seabreath', h.x, .62); w.cue('under', h.x, .7, .8); } }
    else if (this.part === 'draws') { const n = this.great ? GREAT.draws : b.draws; to(TIDE.low, n); if (this.t % 17 === 0) w.cue('wade', h.x + (w.rand() - .5) * 300, .7, .4); if (this.t >= n) { if (this.great) this.rolls(w); else { this.turns('out'); w.cue('creak', h.x, .7, .7); } } }
    else if (this.part === 'out') { if (this.t === b.out - 74) { w.cue('under', h.x, .6); w.shake(2); } if (this.t > b.out) { this.turns('heaps'); w.cue('seasurge', h.x, .72); w.shake(5); this.front = { x: this.way.from, dir: this.way.to > this.way.from ? 1 : -1, high: 0, t: 0, from: this.way.from, to: this.way.to, top: this.way.at + b.over, great: false }; } }
    else if (this.part === 'heaps') { to(TIDE.swells, b.heaps); const f = this.front!; f.t++; f.high = f.top * ease(Math.min(1, this.t / b.heaps)); if (this.t % 9 === 0) w.shake(3); if (this.t >= b.heaps) { this.turns('runs'); this.came++; w.cue('seastroke', f.x, .6); w.shake(8); } }
    else if (this.part === 'runs') this.runs(w, takes, quench);
    else if (this.part === 'falls') { to(TIDE.high, b.falls); if (this.t > b.falls) this.turns(here ? 'rests' : 'still'); }
  }
  /** Behind him the sea stands up. */
  private rolls(w: World) { const h = w.hero, g = this.great!; this.turns('runs'); this.came++; const x = Math.min(h.x - GREAT.least, Math.max(h.x - GREAT.behind, w.cam - 90)); this.front = { x, dir: 1, high: g.at + 20, t: 0, from: x, to: g.to, top: g.at + GREAT.over, great: true }; w.cue('seasurge', h.x, .6); w.cue('groar', h.x, .6, .6); w.shake(10); }
  private runs(w: World, takes: () => void, quench: () => void) {
    const f = this.front!, h = w.hero; f.t++; const gap = (h.x - f.x) * f.dir; f.high += (f.top - f.high) * (f.great ? .06 : .3); f.x += f.dir * (f.great ? GREAT.runs + (gap > GREAT.far ? GREAT.more * Math.min(1, (gap - GREAT.far) / 120) : 0) : BREATH.runs); if (f.great) this.level += (TIDE.swells - this.level) * .05;
    if (f.t % 7 === 0) w.shake(f.great ? 4 : 3); if (f.t % 26 === 0) w.cue('seasurge', f.x, .9 + w.rand() * .2, .7);
    for (const a of [...w.actors]) {
      if (a.hp <= 0 || a.gone || a.move === 'dying') continue; const d = (a.x - f.x) * f.dir, feet = a.at! + a.y; if (d > 16 || d < -60 || feet > this.crest(a.x) - 4 || this.wet.has(a.id)) continue; const his = a === h; this.sea.x = f.x - f.dir * 30; this.sea.face = f.dir; this.sea.at = a.at; this.sea.y = a.y; this.wet.add(a.id);
      if (his) { quench(); w.cue('seaplunge', a.x); w.cue('gurgle', a.x, 1, .7); w.shake(10); w.say({ k: 'own', what: 'washes', x: a.x, z: -a.at!, y: a.y, n: f.dir }); if (h.grip) { h.grip = undefined; h.lets = 30; } w.hurt(a, this.had ? WASH : FIRST, this.sea, f.dir); this.had++; if (f.great) takes(); } else { w.hurt(a, SWEPT, this.sea, f.dir); w.say({ k: 'own', what: 'washes', x: a.x, z: -a.at!, y: a.y, n: f.dir }); }
    }
    if ((f.to - f.x) * f.dir > 0) return; this.burst = { x: f.to, y: Math.min(f.top, f.high), t: 0, high: f.great ? 150 : 110 }; w.cue('seastroke', f.to, .8); w.cue('ohurt', f.to, .7, .5); w.shake(f.great ? 14 : 9); w.say({ k: 'own', what: 'bursts', x: f.to, z: -f.top, y: 0, n: f.great ? 3 : 2 }); this.wet.clear(); this.front = null; this.great = null; this.turns('falls');
  }
  /** Whoever it has had once can be had by the next one again. */
  dries() { this.wet.clear(); }
}
