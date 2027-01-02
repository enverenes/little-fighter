// Whoever the sea has kept stands on the road out to the prison (mole.ts), and on the bottom under it. They aren't enemies: for three years they have been waiting for somebody to light the lamps again, so that they find home.
// In the light they stand still and look at it, and he can walk between them. In the dark all they have is what is warm: they come, they take hold of him, and the more of them hold him the heavier he gets. Whoever strikes one of them has the others against him, light or not.
// And in the end, when the lamps burn, they go home. Those he has left.
import { CELL, type Land } from './land';
import { shines, type Light } from './lamps';
import type { Actor, World } from './world';

/** So near he has to be until one of them hears him in the dark; how fast they come, from the slowest to the quickest; so near one of them has to be to take hold of him, and how long its arms need for that. How much slower he is for each that holds him, at most how many can, how often it hurts and how much. For how long they don't know the light after one of them has been struck, and how far around that. For how long one that he has shaken off is dazed. So long after one has fallen apart it comes up over the edge again, if it is dark there, how long it needs for that, and how far away from him. */
export const DEAD = { hears: 175, goes: [.62, .98], near: 21, reaches: 20, slows: .24, most: 3, hurts: 52, dmg: 4, wild: 300, around: 150, dazed: 58, high: 46, melts: 46, back: 300, climbs: 44, away: 130 } as const;
export type Does = 'stands' | 'comes' | 'reaches' | 'holds' | 'dazed' | 'melts' | 'climbs' | 'home';
export interface Dead { readonly id: number; readonly kind: number; x: number; readonly at: number; face: 1 | -1; does: Does; t: number; /** Ticks in which it doesn't care for any light. */ wild: number; /** How brightly it stands in the light, going up and down softly. */ lit: number; readonly speed: number; readonly from: number; readonly to: number; /** He has struck it down once. */ struck: boolean; /** On which side of him it hangs. */ side: 1 | -1; /** How far its feet have gone, for its drawings. */ way: number }
/** Where they stand: from field to field, on which one, and how many. */
export type Bed = readonly [x0: number, x1: number, y: number, n: number];
export const KINDS = 11;
const mix = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

export class Throng {
  readonly all: Dead[] = []; /** How many of them he has struck down. */ slain = 0; private free = 0;
  constructor(l: Land, beds: readonly Bed[]) {
    let id = 0; for (const [x0, x1, y, n] of beds) for (let i = 0; i < n; i++) { const x = (x0 + (i + .5 + (mix(id * 3 + 1) - .5) * .7) / n * (x1 - x0)) * CELL, at = y * CELL, [a, b] = l.reach(x, at, 8); id++; this.all.push({ id, kind: Math.floor(mix(id * 7 + 5) * KINDS), x, at, face: mix(id * 5) < .5 ? 1 : -1, does: 'stands', t: Math.floor(mix(id) * 200), wild: 0, struck: false, lit: 0, speed: DEAD.goes[0] + (DEAD.goes[1] - DEAD.goes[0]) * mix(id * 11), from: a, to: b, side: 1, way: mix(id * 13) * 40 }); }
  }
  /** Those who have hold of him. */
  get holds() { return this.all.filter(d => d.does === 'holds').length; }
  /** How much of his pace is left to him. */
  get pace() { return Math.max(.3, 1 - Math.min(DEAD.most, this.holds) * DEAD.slows); }
  private does(d: Dead, s: Does) { d.does = s; d.t = 0; }
  /** One tick for everybody who is near enough to be seen. `sea`: how high it stands: under it they only stand. */
  tick(w: World, lights: readonly Light[], sea: number) {
    const h = w.hero, feet = h.at! + h.y, hit = w.now(h).hit, lost = h.hp <= 0 || !!w.scene || !!w.great, his = shines(lights, h.x, feet + 20) > 0, rolls = !!w.now(h).safe && /^(roll|dash)$/.test(h.move); let cut = 0; if (this.free > 0) this.free--;
    for (const d of this.all) {
      if (d.does === 'home') { d.t++; continue; } if (Math.abs(d.x - h.x) > 760) continue; d.t++; const light = shines(lights, d.x, d.at + 24); d.lit += ((light > 0 ? Math.min(1, .35 + light) : 0) - d.lit) * .08; if (d.wild > 0) d.wild--; if (d.does === 'melts') { if (d.t > DEAD.back && !lost && light <= 0 && sea < d.at) this.climbs(w, d, h, lights); continue; } if (d.does === 'climbs') { if (d.t > DEAD.climbs) this.does(d, 'stands'); continue; }
      const dx = h.x - d.x, far = Math.abs(dx), same = Math.abs(h.at! - d.at) < 4, under = sea > d.at + 30, near = !lost && !under && same && far < DEAD.hears && h.x > d.from - 30 && h.x < d.to + 30, wants = near && (d.wild > 0 || light <= 0 && !his);
      // his blade
      if (hit && !h.freeze && !under && cut < 4 && Math.abs(feet - d.at) < DEAD.high && dx * -h.face > hit.from - 10 && dx * -h.face < hit.to + 6) { this.strikes(w, d, h.face); cut++; continue; }
      if (d.does === 'holds') { if (lost || !same || h.y > 26 || rolls || under) { this.does(d, 'dazed'); continue; } d.x = h.x + d.side * 13; d.face = d.side > 0 ? -1 : 1; if (d.t % DEAD.hurts === DEAD.hurts - 1) { h.hp -= DEAD.dmg; h.flash = 5; w.shake(2); w.cue('flesh', d.x, .8, .7); w.cue('tgrab', d.x, .8, .5); w.say({ k: 'own', what: 'claws', x: h.x, z: -h.at!, y: 26, n: d.side }); if (h.hp <= 0) { h.hp = 0; w.set(h, 'dying'); w.slow = 30; } } continue; }
      if (d.does === 'dazed') { if (d.t > DEAD.dazed) this.does(d, 'stands'); continue; }
      if (d.does === 'reaches') { if (d.t < DEAD.reaches) continue; if (wants && far < DEAD.near + 9 && h.y < 20 && this.holds < DEAD.most && !w.now(h).safe && this.free <= 0) { this.does(d, 'holds'); d.side = dx > 0 ? -1 : 1; w.cue('tgrab', d.x, .9 + mix(d.id) * .2); w.cue('cloth', h.x); w.shake(2); } else this.does(d, 'dazed'); continue; }
      if (!wants) { if (d.does === 'comes') this.does(d, 'stands'); if (d.t % 40 === 1) this.looks(d, lights, h, his || light > 0); continue; }
      if (d.does === 'stands') { this.does(d, 'comes'); d.face = dx > 0 ? 1 : -1; if (mix(d.id + w.tick) < .3) w.cue('tmoan', d.x, .8 + mix(d.id) * .3, .5); }
      d.face = dx > 0 ? 1 : -1; if (far < DEAD.near && h.y < 24) { this.does(d, 'reaches'); w.cue('cloth', d.x, .8, .5); continue; }
      const v = d.speed * (d.wild > 0 ? 1.25 : 1); d.x = Math.max(d.from, Math.min(d.to, d.x + d.face * v)); d.way += v;
    }
    // nobody stands in somebody else
    const l = this.all.filter(d => (d.does === 'comes' || d.does === 'stands' && d.t > 60) && Math.abs(d.x - h.x) < 420); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], e = b.x - a.x; if (a.at !== b.at || Math.abs(e) > 13) continue; const p = (e < 0 ? -1 : 1) * .3; a.x = Math.max(a.from, a.x - p); b.x = Math.min(b.to, b.x + p); }
  }
  /** Where the light is they turn to it; whoever stands beside him while his blade burns looks at that. */
  private looks(d: Dead, lights: readonly Light[], h: Actor, any: boolean) { let x: number | null = null, best = 0; for (const q of lights) { const k = 1 - Math.hypot(d.x - q.x, d.at + 24 - q.y) / (q.r * 2.2); if (k > best) { best = k; x = q.x; } } if (x === null) { if (!any) return; x = h.x; } if (Math.abs(x - d.x) > 6) d.face = x > d.x ? 1 : -1; }
  /** Out of the sea there always comes another one. */
  private climbs(w: World, d: Dead, h: Actor, lights: readonly Light[]) { d.t = DEAD.back - 50; const x = h.x + (h.face || 1) * (DEAD.away + mix(d.id + w.tick) * 170); if (Math.abs(h.at! - d.at) > 4 || x < d.from + 8 || x > d.to - 8 || shines(lights, x, d.at + 24) > 0) return; d.x = x; d.face = h.x > x ? 1 : -1; d.wild = 0; this.does(d, 'climbs'); w.cue('emerge', x, .9, .6); w.say({ k: 'own', what: 'climbs', x, z: -d.at, y: 0, n: d.face }); }
  private strikes(w: World, d: Dead, way: 1 | -1) {
    const h = w.hero; d.struck = true; this.does(d, 'melts'); d.face = way > 0 ? -1 : 1; this.slain++; this.free = 20; w.cue('flesh', d.x, .9 + mix(d.id) * .2); w.cue('tdie', d.x, .9 + mix(d.id) * .25, .7); w.kick(way, 2.4, 0); w.rage = Math.min(100, w.rage + 3); h.freeze = Math.max(h.freeze, 3); w.say({ k: 'own', what: 'melts', x: d.x, z: -d.at, y: 26, n: way });
    for (const q of this.all) if (q !== d && q.does !== 'melts' && q.does !== 'climbs' && q.at === d.at && Math.abs(q.x - d.x) < DEAD.around) q.wild = DEAD.wild;
  }
  /** Something else has them: a wave that washes over that place, a great blow. */
  sweeps(w: World, x0: number, x1: number, low: number, high: number) { for (const d of this.all) if (d.x > x0 && d.x < x1 && d.at >= low && d.at < high && d.does !== 'melts' && d.does !== 'home') { this.does(d, 'melts'); w.say({ k: 'own', what: 'melts', x: d.x, z: -d.at, y: 20, n: 0 }); } }
  /** The lamps burn. Whoever is left goes home. */
  get left() { return this.all.filter(d => !d.struck).length; }
}
