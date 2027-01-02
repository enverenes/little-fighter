// The chain has run out, and the wheel has torn itself off its axle. It rolls through the prison, straight on, through one wall after another, down to the sea, and he is still in it.
// What it breaks through falls in from above and is carried along by the floor like himself. Now and then a piece of the floor stays behind.
import { DRUM, type Drum } from './drum';
import type { Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** How far it is to the water, and where the walls are that stand in its way. How fast it goes at first and at last. */
export const WAY = { long: 4700, walls: [420, 1180, 1960, 2760, 3560], from: 1.5, most: 2.95, gains: .006 } as const;
/** After which walls a piece of its floor is missing, and who falls in after which. */
const TORN = [1, 2, 3] as const, COMES: Readonly<Record<number, readonly ('wretch' | 'jailer')[]>> = { 1: ['wretch'], 2: ['wretch', 'wretch'], 3: ['jailer'] };
/** Stones: how many a wall sends down, how long dust trickles before each, how hard one meets him. */
const STONES = { each: [2, 3, 5, 6, 6], warns: 38, apart: 24, r: 13 } as const, FALLS: Hit = { dmg: 12, from: 0, to: 0, depth: 0, push: 3.6, lift: 2.6, stop: 6, shake: 6, breaks: true }, ROLLS: Hit = { ...FALLS, dmg: 6, push: 3, lift: 2.2 };
/** It goes over the edge of the quay: how long everybody floats in the air, and when it is over. */
export const DROPS = { floats: 58, over: 170, /** How deep it goes down to the water. */ deep: 190 } as const;

/** A stone: it trickles, falls, lies on the floor and goes along with it, or has burst. */
export interface Stone { readonly n: number; x: number; y: number; vy: number; t: number; state: 'waits' | 'falls' | 'rolls' | 'burst'; met: boolean; spin: number }

export class Loose {
  /** How far it has rolled, how fast it does, and since when. */ far = 0; v = 0; t = 0; /** Through how many walls it has gone, and ticks since the last one. */ through = 0; since = 999;
  readonly stones: Stone[] = []; /** Ticks since it went over the edge. */ over = -1; private made = 0;
  constructor(private readonly drum: Drum) {}
  tick(w: World) {
    const d = this.drum, h = w.hero; this.t++; this.since++;
    if (this.over >= 0) { this.drops(w); return; }
    this.v = Math.min(WAY.most, Math.max(WAY.from, this.v) + WAY.gains); if (this.t < 60) this.v = WAY.from * this.t / 60; this.far += this.v; d.rolls(-this.v); if (this.t % 9 === 0) w.shake(1.4);
    const wall = WAY.walls[this.through]; if (wall !== undefined && this.far >= wall) this.breaks(w, this.through++);
    if (this.far >= WAY.long) { this.over = 0; w.cue('pcrash', d.x, .5); w.cue('ground', d.x, .6); w.shake(16); for (const s of this.stones) s.state = 'burst'; return; }
    for (const s of this.stones) this.stone(w, h, s); for (let i = this.stones.length - 1; i >= 0; i--) if (this.stones[i].state === 'burst' && this.stones[i].t > 20) this.stones.splice(i, 1);
    for (const a of w.actors) if (a !== h && !a.gone && (a.x < d.x - 318 || a.at! + a.y < d.y - 40)) { a.gone = true; a.hp = 0; w.cue('body', a.x, .8, .6); }
  }
  /** Straight through the masonry. */
  private breaks(w: World, n: number) {
    const d = this.drum; this.since = 0; w.cue('pcrash', d.x + 200, .7 + n * .04); w.cue('rbreak', d.x + 120); w.cue('ground', d.x, .62); w.shake(15); w.say({ k: 'own', what: 'wall', x: d.x + 260, z: -d.y, y: 0, n });
    const many = STONES.each[n], at = w.hero.x; for (let i = 0; i < many; i++) { const x = i === 1 ? at + 26 : d.x + (w.rand() - .32) * 330; this.stones.push({ n: this.made++, x: Math.max(d.x - 170, Math.min(d.x + 236, x)), y: d.y + 330, vy: 0, t: -(20 + i * STONES.apart), state: 'waits', met: false, spin: 0 }); }
    if ((TORN as readonly number[]).includes(n)) d.tears(-d.turned - 2.1); // it comes around from behind, so that he sees it first
    for (const [i, who] of (COMES[n] ?? []).entries()) { const x = d.x + 60 + i * 110, a = w.person(who, x, 0, -1, who === 'jailer' ? 34 : 14); w.actors.push(a); a.x = a.lx = x; a.at = d.rim(x); a.z = -a.at; a.y = 300 + i * 90; a.vy = -2; a.move = ''; w.set(a, 'thrown'); }
  }
  private stone(w: World, h: Actor, s: Stone) {
    const d = this.drum; s.t++;
    if (s.state === 'waits') { if (s.t >= 0 && s.t % 7 === 0) w.say({ k: 'own', what: 'trickle', x: s.x, z: -(d.y + 300), y: 0, n: s.n }); if (s.t >= STONES.warns) { s.state = 'falls'; s.t = 0; w.cue('rfall', s.x, 1.1, .6); } return; }
    if (s.state === 'burst') return; const near = Math.abs(h.x - s.x) < STONES.r + 9, up = h.at! + h.y;
    if (s.state === 'falls') { s.vy = Math.min(9, s.vy + .34); s.y -= s.vy; s.spin += .1; if (near && s.y < up + 56 && s.y > up + 8 && this.meets(w, h, s, FALLS)) return; const f = d.floor(s.x); if (f !== null && s.y <= f) { s.y = f; s.state = 'rolls'; s.t = 0; w.cue('rcrack', s.x, .9); w.shake(4); w.say({ k: 'own', what: 'lands', x: s.x, z: -f, y: 0, n: s.n }); } else if (s.y < d.y - 60) { s.state = 'burst'; s.t = 99; } return; }
    const slope = Math.sin(Math.asin(Math.max(-1, Math.min(1, (s.x - d.x) / DRUM.r)))), by = d.run * .94 - within(slope * 3, 1.1); s.x += by; s.spin += by / STONES.r; const f = d.floor(s.x); if (f === null) { if (Math.abs(s.x - d.x) > 320) { s.state = 'burst'; s.t = 99; return; } s.state = 'falls'; s.vy = 1; return; } s.y = f;
    const hit = w.now(h).hit, q = (s.x - h.x) * h.face; if (hit && !h.freeze && q > hit.from - 14 && q < hit.to + 14 && Math.abs(up - s.y) < 46) { this.bursts(w, s); w.rage = Math.min(100, w.rage + 3); return; }
    if (near && up < s.y + STONES.r * 1.6 && !s.met) this.meets(w, h, s, ROLLS); if (!near) s.met = false; if (s.x < d.x - 300) { s.state = 'burst'; s.t = 99; }
  }
  private meets(w: World, h: Actor, s: Stone, hit: Hit) { if (s.met || h.hp <= 0) return false; s.met = true; if (!w.hurt(h, hit, { ...h, x: s.x + (s.x < h.x ? -10 : 10) }, h.x < s.x ? -1 : 1)) return false; this.bursts(w, s); return true; }
  private bursts(w: World, s: Stone) { s.state = 'burst'; s.t = 0; w.cue('rcrack', s.x, 1.1); w.say({ k: 'own', what: 'bursts', x: s.x, z: -s.y, y: 0, n: s.n }); }
  /** How far it has fallen since it went over the edge, and in the water: how deep it lies, up and down. */
  get fall() { const n = this.over; return n < 0 ? 0 : n < DROPS.floats ? DROPS.deep * (n / DROPS.floats) ** 2 : DROPS.deep + 30 * Math.exp(-(n - DROPS.floats) / 34) * Math.sin((n - DROPS.floats) / 11); }
  /** Over the edge. For a moment nothing is heavy, and then there is the sea. */
  private drops(w: World) {
    const d = this.drum, h = w.hero, n = ++this.over; d.rolls(-WAY.most * Math.max(0, 1 - n / DROPS.floats)); this.v = n < DROPS.floats ? 5.2 : Math.max(.3, this.v * .975); this.far += this.v;
    if (n < DROPS.floats && h.hp > 0) { h.y = Math.max(h.y, 0) + Math.max(0, 1.5 - n * .012); h.vy = 0; h.off = 99; if (h.move !== 'float') w.set(h, 'float'); if ([-14, 0, 14].some(q => d.floor(h.x + q) === null)) h.x = h.lx = h.x + Math.sign(d.x - h.x) * 2.2; if (n === 8) w.cue('boygasp', h.x + 40, 1, .7); }
    if (n === DROPS.floats) { w.cue('seaplunge', d.x, .6); w.cue('seasurge', d.x); w.cue('wood', d.x, .6); w.shake(18); w.say({ k: 'own', what: 'sea', x: d.x, z: -d.y, y: 0, n: 1 }); }
    if (n > DROPS.floats && d.floor(h.x) === null && h.at! + h.y < d.rim(h.x) - 26) { h.y = d.rim(h.x) - 26 - h.at!; h.vy = 0; if (h.hp > 0 && h.move !== 'float') w.set(h, 'float'); } // the sea carries him
    if (n === DROPS.over && !w.over && h.hp > 0) { w.over = true; w.say({ k: 'cleared' }); }
  }
}
