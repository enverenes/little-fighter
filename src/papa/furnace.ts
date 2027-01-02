// How the freezing stoker thinks. Everything he does costs him heat, and he gets it from the heaps of coal along the wall. Whoever scatters them leaves him
// standing in the cold. His pictures and timing are in stoker.ts, what his fire looks like is in lone.ts.
import { within } from './pace';
import { fireGoesOut, stuffsItBack } from './scenes';
import type { Actor, World } from './world';

/** A heap of coal: so many shovels are left in it. `t` counts up to the next load that comes down the chute when nothing is left. */
export interface Heap { x: number; z: number; n: number; t: number; hit: number }
export const LOADS = 3;
/** Ticks until a new load comes down. */
const CHUTE = 900;
/** The most he can hold, first and later, and how long he can do nothing when it is gone. */
const FULL = [3, 4] as const, CHILL = [100, 72] as const;
/** What it costs. The shovel alone costs nothing. */
const COST: Partial<Record<Want, number>> = { fling: 1, suck: 2 };
/** So much, struck into the open door, and he chokes on it. */
export const CHOKE = 28;
/** Where he stands to shovel, seen from the heap. */
const REACH = 52;
type Want = 'sweep' | 'fling' | 'suck' | 'coil' | 'feed';

/** What is in him when it begins. */
const START = 2;

export class Furnace {
  heat = START; heaps: Heap[] = [];
  /** The heap he has his shovel in. */
  at: Heap | null = null;
  private want: Want | null = null; private last: Want | null = null; private chill = 0; private lonely = 0; private gulp = 0;

  /** Three heaps along the wall. */
  pile(xs: readonly number[], z = 7) { this.heaps = xs.map(x => ({ x, z, n: LOADS, t: 0, hit: 0 })); }
  private nearest(a: Actor) { return this.heaps.filter(p => p.n > 0).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0]; }

  /** One tick of thought. */
  think(w: World, a: Actor) {
    const h = w.hero, dx = h.x - a.x, gap = Math.abs(dx), dz = w.land ? 0 : h.z - a.z, second = w.phase === 2; a.x = Math.max(w.cam + 40, Math.min(w.cam + 600, a.x));
    const face = () => { if (Math.abs(h.x - a.x) > 6) a.face = h.x > a.x ? 1 : -1; };
    if (/^(sweep|fling|coil)$/.test(a.move)) { if (!w.beat(a) && w.into(a) < 18) { face(); a.z += within(dz, second ? 1 : .8); } return; }
    if (a.move === 'suck') { if (!w.beat(a)) face(); if (w.into(a) < 40) a.z += within(dz, .4); return; }
    if (a.move === 'bound') { a.z += within(dz, .6); return; }
    if (!/^(idle|walk|shiver)$/.test(a.move)) return; if (h.hp <= 0) { w.set(a, 'idle'); return; }
    if (this.heat <= 0) { // out of the cold he comes only with coal
      if (this.chill > 0) { this.chill--; face(); w.set(a, 'shiver'); return; } const p = this.nearest(a); if (p) { this.fetch(w, a, p, second ? 1.6 : 1.3); return; }
      w.set(a, 'shiver'); if (++this.lonely > 200) { this.lonely = 0; this.heat = 1; } return;
    }
    if (a.wait > 0) { a.wait--; if (a.wait < 24) face(); if (gap > 170 && a.wait < 40) this.go(w, a, h.x - a.face * 140, h.z, .9); else w.set(a, 'idle'); return; }
    if (this.want === 'feed') { const p = this.nearest(a); if (p && this.heat < FULL[w.phase - 1]) { this.fetch(w, a, p, second ? 1.6 : 1.3); return; } this.want = null; }
    face(); if (!this.want) {
      const all: Want[] = gap > 170 ? ['fling', 'suck', 'coil', 'fling'] : gap > 84 ? ['suck', 'sweep', 'coil', 'fling'] : ['sweep', 'sweep', 'coil', 'suck'], ok = all.filter(m => (COST[m] ?? 0) <= this.heat && (m !== this.last || m === 'sweep' && gap < 84 && w.rand() < .5)); this.want = ok[Math.floor(w.rand() * ok.length)] ?? 'sweep';
    }
    const q = this.want, reach = q === 'sweep' ? 74 : q === 'suck' ? 190 : q === 'coil' ? 220 : 290; if (gap < reach && gap > (q === 'fling' ? 60 : 0) && Math.abs(dz) < (q === 'sweep' ? 14 : q === 'suck' ? 26 : 60)) this.start(w, a, q); else if (q === 'fling' && gap <= 60) this.want = 'sweep'; else this.go(w, a, h.x - a.face * (reach - 14), h.z, second ? 1.4 : 1.1);
  }
  private go(w: World, a: Actor, x: number, z: number, v: number) { const ax = Math.max(w.cam + 40, Math.min(w.cam + 600, x)) - a.x, az = w.land ? 0 : Math.max(6, Math.min(68, z)) - a.z, far = Math.abs(ax) > 4 || Math.abs(az) > 2; if (Math.abs(ax) > 4) a.x += within(ax, v); if (Math.abs(az) > 2) a.z += within(az, v * .7); w.set(a, far ? 'walk' : 'idle'); return far; }
  /** To the coal, with his back to everything else. */
  private fetch(w: World, a: Actor, p: Heap, v: number) {
    const side = a.x > p.x ? 1 : -1, x = p.x + side * REACH, to = x < w.cam + 44 || x > w.cam + 596 ? p.x - side * REACH : x; if (this.go(w, a, to, p.z + 5, v)) { if (Math.abs(to - a.x) > 6) a.face = to > a.x ? 1 : -1; return; }
    a.face = p.x > a.x ? 1 : -1; this.at = p; this.want = null; w.set(a, 'feed');
  }
  private start(w: World, a: Actor, m: Want) { this.last = m; this.want = null; this.gulp = 0; this.heat -= m === 'suck' ? 0 : COST[m] ?? 0; w.set(a, m); }

  /** What follows when a move of his has run its course. */
  after(w: World, a: Actor) {
    const r = w.rand(), h = w.hero, second = w.phase === 2, full = FULL[w.phase - 1];
    if (a.move === 'feed') { this.heat = Math.min(full, this.heat + 1); this.lonely = 0; const p = this.at; if (p) p.n = Math.max(0, p.n - 1); if (p && p.n > 0 && this.heat < full && (second || Math.abs(h.x - a.x) > 80)) { a.move = ''; w.set(a, 'feed'); return; } this.at = null; w.set(a, 'close'); return; }
    if (a.move === 'suck') { this.heat -= COST.suck!; w.set(a, 'blast'); return; }
    if (a.move === 'coil') { a.vx = within(h.x + h.vx * 8 - a.x, 230) / 37; a.vy = 6.1; a.y = .1; w.set(a, 'bound'); return; }
    if (a.move === 'blast' && second && r < .4) { a.face = h.x > a.x ? 1 : -1; w.set(a, 'coil'); return; }
    if (this.heat <= 0 && a.move !== 'close') this.chill = CHILL[w.phase - 1]; else if (this.heat <= 1 && a.move !== 'close' && r < .55 && this.nearest(a)) this.want = 'feed';
    a.wait = a.move === 'hurt' || a.move === 'spilt' ? 8 : a.move === 'close' ? 10 : second ? 14 + r * 22 : 30 + r * 30; w.set(a, 'idle');
  }

  /* ---------- the coal and the fire ---------- */
  /** What the blows of the others do to him beside his wounds: deeper into the open door. */
  soft(a: Actor, by: Actor) { return a.move === 'suck' && (by.x - a.x) * a.face > 0 ? 1.7 : 1; }
  /** The shovel has thrown: one coal for where he stands, and one for either side of it. */
  fling(w: World, a: Actor) { const n = w.phase === 2 ? 2 : 1; for (let i = -n; i <= n; i++) { w.slag.toss(w, a); const b = w.slag.blobs[w.slag.blobs.length - 1]; const x = b.to[0] + i * 54; b.to = [x, w.land ? -w.land.under(x, w.hero.at! + 20, 6, false) : Math.max(4, Math.min(70, b.to[1] + (i % 2 ? 15 : 0) * (a.id % 2 ? 1 : -1)))]; b.long += Math.abs(i) * 7; b.high += i * 6; b.from = [a.x + a.face * 56, a.z, 84]; } }
  /** All of him has come down. */
  landed(w: World, a: Actor) { w.set(a, 'crash'); w.rings.push({ x: a.x, z: a.z, r: 30, spent: false }); if (w.phase === 2) for (const s of [-1, 1]) w.slag.burn(a.x + s * 58, a.z + 2, 17, 170); }
  /** One tick of the heaps, of the wind in front of his door and of what he leaves behind him. */
  fly(w: World) {
    if (!this.heaps.length) return; const a = w.stoker, h = w.hero, hit = w.now(h).hit;
    for (const p of this.heaps) {
      if (p.hit > 0) p.hit--; if (p.n <= 0) { if (a?.hp !== 0 && ++p.t > CHUTE) { p.t = 0; p.n = LOADS; w.cue('tcoal', p.x); w.shake(3); this.dust(w, p); } continue; }
      if (hit && !p.hit && !w.scene && !w.great && h.y < 30 && (p.x - h.x) * h.face > hit.from - 16 && (p.x - h.x) * h.face < hit.to + 16 && Math.abs(p.z - h.z) < hit.depth + 4) { p.hit = 18; p.n--; h.freeze = Math.max(h.freeze, 3); w.cue('tcoal', p.x); w.shake(3); this.dust(w, p); }
    }
    if (!a || a.hp <= 0 || w.scene) return;
    if (a.move === 'suck' && w.beat(a) === 1 && h.hp > 0 && !w.great && (h.x - a.x) * a.face > 24 && !w.now(h).safe) { const far = Math.abs(h.x - a.x); if (far < 330) { h.x -= a.face * (w.phase === 2 ? 1.95 : 1.6) * (/^(guard|hold)$/.test(h.move) ? .4 : 1) * (h.y > 0 ? 1.25 : 1); h.z += within(a.z - h.z, .5); } }
    if (w.phase === 2 && this.heat > 1 && a.move === 'walk' && w.tick % 24 === 0) w.slag.burn(a.x - a.face * 20, a.z, 11, 100);
  }
  private dust(w: World, p: Heap) { w.say({ k: 'spark', x: p.x, z: p.z, y: 12, dir: 0, kind: 'coal', big: false }); }

  /* ---------- half of him, and the end ---------- */
  wear(w: World, a: Actor, dmg: number) {
    if (a.hp <= 0) { a.hp = 0; a.y = 0; a.vx = a.vy = 0; this.heat = 0; w.rings = []; w.slag.still(); w.slow = 60; w.flash(.8); w.set(a, 'dying'); w.play(fireGoesOut(!!w.run)); return; }
    if (w.phase === 1 && a.hp <= a.max / 2) { a.y = 0; a.vx = a.vy = 0; a.poise = 0; this.want = null; this.at = null; w.phase = 2; w.slow = 24; w.rings = []; w.slag.still(); a.move = ''; w.set(a, 'hurt'); w.play(stuffsItBack()); return; }
    if (a.move === 'suck') { this.gulp += dmg; if (this.gulp >= CHOKE) { this.gulp = 0; this.heat = Math.max(0, this.heat - 1); a.poise = 0; a.move = ''; w.set(a, 'hurt'); w.cue('tcoal', a.x); w.say({ k: 'spark', x: a.x + a.face * 30, z: a.z, y: 46, dir: a.face, kind: 'coal', big: true }); return; } }
    if (a.move === 'feed' && dmg >= 9) { if (this.at) this.at.n = Math.max(0, this.at.n - 1); this.at = null; a.move = ''; w.set(a, 'spilt'); return; }
    if (a.poise >= (w.phase === 2 ? 130 : 115) && a.y <= 0 && a.move !== 'hurt') { a.poise = 0; this.at = null; a.move = ''; w.set(a, 'hurt'); }
  }
  /** The first thing he does: he opens his door to whoever is still warm, and he has saved something for it. */
  opens(w: World) { const a = w.stoker!; this.heat = START + COST.suck!; a.move = ''; w.set(a, 'suck'); }
  /** Whatever he was about to do when the great blow came is gone. */
  stagger(w: World, a: Actor) { if (w.scene || a.hp <= 0 || a.move === 'hurt') return; this.want = null; this.at = null; a.y = 0; a.vx = a.vy = 0; a.poise = 0; w.set(a, 'hurt'); }
  /** He has everything back inside, and more than was good for him. */
  settle(w: World) { const a = w.stoker!; this.heat = FULL[1]; this.chill = 0; a.poise = 0; a.wait = 18; a.move = ''; w.set(a, 'idle'); }
}
