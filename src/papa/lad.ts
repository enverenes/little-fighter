// The boy from the next cell. He goes where the father goes. When there is fighting he makes himself small, and from down there he sees what comes from behind, and calls.
// Nobody looks at him: those who drowned have never learned to. On the open sea he has a boat (brine.ts draws it). How he looks is in kin.ts.
import { stretchOf } from './stretches';
import { LEVELS } from './hard';
import { MART, RAFT } from './kin';
import type { Maw } from './maw';
import { within } from './pace';
import { HANG, RUIN } from './ruin';
import { threat } from './warn';
import type { Actor, World } from './world';

/** How far behind he falls until he runs after him, and how near he comes. How fast he is. */
const FAR = 74, NEAR = 40, PACE = { walk: 1.12, run: 2.95 } as const;
/** From how near a blow makes him hide his face. Ticks between two warnings. How far he sees. */
const FEAR = 58, CALLS = 330, EYES = 200;
/** Where he says it in words, once each time. Everywhere else he whistles, and by then it is clear what that means. */
const SPEAKS: ReadonlySet<string> = new Set(['wheel', 'raft', 'sea']);
/** After so many ticks without a step he sits down. */
const TIRED = 420;

/** How far ahead of him he runs when the bridge falls, and in how many ticks he clears a gap. */
const AHEAD = 108, CLEARS = 26;

/** Where he is with him from the first step on: from Morrow's hall to the end of the sea. The smith's tower he doesn't see from inside: he stays at its gate. */
export const along = (w: World) => !w.run && (w.place === 'wheel' || w.place === 'cells' && w.out !== null || w.place === 'bridge' || w.place === 'pier' || w.place === 'raft' || w.place === 'shells' || !!stretchOf(w.place)?.boy || afloat(w));
/** There he rows. How far ahead of the father, how far behind at the very end, and how fast in calm water, in a fight, and then. */
export const afloat = (w: World) => !w.run && (w.place === 'sea' || w.place === 'deep');
const ROWS = { ahead: 172, behind: 178, calm: 2.75, loud: 1.7, late: .46 } as const;

export class Lad {
  readonly a: Actor;
  /** He goes along, he brings something, or a scene tells him what to do. `away`: he isn't here just now. */
  told = false; away = false;
  /** He has seen what this man can do, and stays a little further away from him. */
  shy = false;
  private aim: { x: number; z: number; v: number; then: string } | null = null;
  /** Over a gap: from where, to where, and since when. */
  private over: { from: number; to: number; t: number } | null = null;
  private calls = 60; private said = false; private gift = 0; private late = 0; private still = 0; private side = 0; private goes = false; private off = false; /** For so many ticks he still runs because the man has just been running. */ private haste = 0;
  /** How often he has warned him, and how often he has brought him something. */
  warned = 0; gave = 0;

  constructor(w: World, x: number, z = 8, face: 1 | -1 = 1) { this.a = w.person('boy', x, z, face, 30); }

  /* ---------- what scenes ask of him ---------- */
  /** He walks there, and then does this. */
  go(x: number, z: number, then = 'idle', v: number = PACE.walk) { this.told = true; this.aim = { x, z, v, then }; }
  /** He does this where he stands. */
  does(w: World, move: string, face?: 1 | -1) { this.told = true; this.aim = null; if (face) this.a.face = face; this.a.move = ''; w.set(this.a, move); }
  /** There is something heavy to be lifted, and he takes hold of it next to him, with all he has. */
  lift(w: World, x: number) { if (Math.abs(x - this.a.x) > 40) { if (this.aim?.then !== 'pull') this.go(x + (this.a.x < x ? -30 : 30), 3, 'pull', PACE.run); } else if (!this.aim && this.a.move !== 'pull') this.does(w, 'pull', x > this.a.x ? 1 : -1); }
  /** He does what he likes again. */
  free() { this.told = false; this.aim = null; this.still = 0; }
  /** Where he hides when it begins: over there, on this side of the street. */
  stay(side: 1 | -1) { this.side = side; }
  /** After a fight he comes with a piece of bread. It is worth as much as the rest he would have had without him. */
  bring(hp: number) { this.gift = hp; this.late = 0; }

  /* ---------- one tick ---------- */
  tick(w: World) {
    if (w.keeper?.rows(w, this)) return; if (this.away) return; const a = this.a; if (this.calls > 0) this.calls--;
    if (afloat(w)) { if (this.told) { if (!w.scene) this.free(); } else this.sails(w); w.moves(a); return; }
    if (this.told) this.led(w); else if (w.stretch?.boy?.(w, this)) { /* that place knows what he does */ } else if (w.ruin && !w.gale && !w.scene && w.hero.hp > 0) this.flees(w); else if (w.hero.hp <= 0) { if (a.move === 'sad' || this.step(w, w.hero.x - Math.sign(w.hero.x - a.x || 1) * 26, w.hero.z, PACE.run)) { a.face = w.hero.x > a.x ? 1 : -1; w.set(a, 'sad'); } } else if (w.scene && !(w.boss && w.boss.hp > 0)) { if (/^(run|walk)$/.test(a.move)) w.set(a, 'idle'); } else if (w.locked || w.foes().length) { this.pays(w); this.hides(w); } else if (this.gift) this.brings(w); else this.follows(w);
    w.moves(a);
  }
  /** What comes after a move that has run its course. */
  after(w: World) { w.set(this.a, 'idle'); }
  /** One step toward a point of the street. Says whether he is there. */
  step(w: World, x: number, z: number, v: number) {
    const a = this.a, dx = x - a.x, dz = z - a.z, far = Math.abs(dx) > 4 || Math.abs(dz) > 3; if (!far) return true; if (Math.abs(dx) > 5) a.face = dx > 0 ? 1 : -1;
    w.set(a, v > 1.8 ? 'run' : 'walk'); const len = Math.hypot(dx, dz), k = Math.min(1, v / len); a.x += dx * k; a.z += within(dz * k, v * .7); return false;
  }
  /** The same for a place that moves with the picture or with somebody: he doesn't run after every hand's breadth of it, only when it has left him behind, and then all the way. */
  keeps(w: World, x: number, z: number, v: number, slack = 26) { const a = this.a; if (!this.off && Math.abs(x - a.x) < slack && Math.abs(z - a.z) < 12) return true; this.off = !this.step(w, x, z, v); return !this.off; }
  private led(w: World) { const g = this.aim; if (!g || !this.step(w, g.x, g.z, g.v)) return; this.aim = null; this.a.move = ''; w.set(this.a, g.then); }
  private follows(w: World) {
    const a = this.a, h = w.hero; if (/^(give|whistle|call|pull|start)$/.test(a.move)) return; const dx = h.x - a.x, gap = Math.abs(dx), z = Math.max(4, h.z - 12);
    if (w.yard?.through) { this.step(w, w.yard.through.at.x + (dx > 0 ? -16 : 16), 2, PACE.walk); return; }
    this.haste = h.move === 'run' ? 24 : this.haste - 1; const wide = this.shy ? 1.9 : 1; if (gap > FAR * wide) this.goes = true; else if (gap < NEAR * wide) this.goes = false;
    this.side = 0; if (this.goes) { this.still = 0; this.step(w, h.x - Math.sign(dx) * (NEAR * wide - 8), z, gap > (a.move === 'run' ? 88 : 120) * wide || this.haste > 0 ? PACE.run : PACE.walk); return; }
    if (++this.still === TIRED) w.set(a, 'sit'); if (/^(walk|run|hide|duck)$/.test(a.move)) w.set(a, 'idle'); if (a.move === 'idle' && this.still % 60 === 0) a.face = dx > 0 ? 1 : -1;
  }
  /** The bridge falls, and he runs ahead. He is small, and he knows a good stone when he sees one: whoever does what he does gets through. */
  private flees(w: World) {
    const a = this.a, h = w.hero, r = w.ruin!, g = this.over; if (g) { const u = ++g.t / CLEARS; a.x = g.from + (g.to - g.from) * u; a.y = 112 * u * (1 - u); a.vy = 0; if (u >= 1) { a.y = 0; this.over = null; w.set(a, 'run'); } return; }
    if (r.down) { w.gapes(a); a.face = h.x > a.x ? 1 : -1; if (a.x < r.edge + 70) a.x = r.edge + 70; return; }
    const q = r.holes.filter(o => o.z0 <= 0 && o.z1 >= 74 && o.x1 > a.x + 2).sort((x, y) => x.x0 - y.x0)[0], wide = !!q && q.x1 - q.x0 > 70;
    if (q && a.x > q.x0 - 14 && (!wide || h.x > q.x1)) { if (wide) { w.say({ k: 'flit', x: a.x, z: a.z, y: 14, to: h.x + 34 }); a.x = h.x + 34; a.z = h.z; return; } this.over = { from: a.x, to: q.x1 + 18, t: 0 }; a.face = 1; w.set(a, 'hop'); return; } // where he can't get over he is taken along
    const lanes = [14, 26, 37, 48, 62].filter(z => r.good(w, a.x + 6, a.x + 150, z)), z = lanes.sort((x, y) => Math.abs(x - a.z) - Math.abs(y - a.z))[0] ?? a.z, to = Math.min(Math.max(h.x + AHEAD, r.edge + 90), wide ? q!.x0 - 16 : 1e9, w.wave < 1 && h.x > HANG.x - 420 ? HANG.x + 40 : 1e9);
    if (this.keeps(w, to, z, PACE.run, 14)) { a.face = h.x > a.x ? 1 : -1; if (/^(run|walk)$/.test(a.move)) w.set(a, 'idle'); }
  }
  /** One of them has to know where they are going, and the other one doesn't any more. When it gets loud he lies down in his boat. At the end he rows after them as fast as he can, and it isn't fast enough. */
  private sails(w: World) {
    const a = this.a, h = w.hero, last = !!w.waif.small, loud = w.locked || w.foes().length > 0, lo = w.cam + 56, hi = w.cam + 584; a.z = 2; a.y = 0; if (/^(whistle|call|give|start)$/.test(a.move)) return;
    if (this.gift && !loud) { const hp = this.gift; if (Math.abs(h.x - a.x) > 320) { this.pays(w); return; } this.gift = 0; this.gave++; a.face = h.x > a.x ? 1 : -1; w.set(a, 'give'); w.say({ k: 'taken', pic: 'bread', x: a.x + a.face * 14, z: a.z, y: 24 }); w.yard!.later(22, q => this.heals(q, hp)); return; } // he throws it over to him
    if (!loud) this.side = 0; else { if (!this.side) this.side = a.x - lo < hi - a.x ? -1 : 1; if (!w.child && this.warns(w)) return; }
    const to = last ? h.x - ROWS.behind : loud ? w.child ? Math.max(40, w.cam + 48) : this.side < 0 ? lo : hi : Math.min(h.x + ROWS.ahead, w.wide - 64), d = to - a.x;
    if (Math.abs(d) > (a.move === 'row' ? 3 : 20)) { a.x += within(d, Math.min(last ? ROWS.late : loud ? ROWS.loud : ROWS.calm, .3 + Math.abs(d) * .05)); a.face = d > 0 ? 1 : -1; w.set(a, 'row'); return; }
    if (loud) { a.face = w.child ? 1 : this.side < 0 ? 1 : -1; const near = Math.min(...[...w.foes(), h].map(f => Math.hypot(f.x - a.x, (f.z - a.z) * 1.6))); this.cowers(w, near); } else if (++this.still % 60 === 0 || a.move === 'row') { a.face = last || h.x < a.x - 20 && this.still > 240 ? h.x > a.x ? 1 : -1 : 1; w.set(a, 'sit'); }
  }
  /** Along the wall, as far from it all as he gets. */
  private hides(w: World) {
    if (w.raft) { this.clings(w, w.raft.maw); return; }
    const a = this.a, h = w.hero; this.still = 0; if (/^(whistle|call)$/.test(a.move)) return; const lo = Math.max(30, w.cam + 30, (w.ruin?.edge ?? 0) + 40), hi = Math.min(w.ruin ? RUIN.end - 26 : w.wide - 40, w.cam + 610), boss = !!w.boss, near = Math.min(...[...w.foes(), h].map(f => Math.hypot(f.x - a.x, (f.z - a.z) * 1.6)));
    if (!this.side || !boss && near < FEAR * .6 && a.move === 'duck' && a.t > 40) this.side = this.side ? -this.side : a.x - lo < hi - a.x ? -1 : 1;
    if (this.warns(w)) return; const x = w.market?.part === 'hoard' ? MART.hi + 14 : boss && !w.locked ? this.side < 0 ? 32 : w.wide - 34 : this.side < 0 ? lo : hi; if (!this.keeps(w, x, 0, PACE.run)) return; a.face = this.side < 0 ? 1 : -1; this.cowers(w, near);
  }
  /** Whoever comes near makes him cover his eyes, and he only looks again when they are well away. */
  private cowers(w: World, near: number) { const a = this.a, does = near < FEAR + (a.move === 'duck' ? 14 : 0) ? 'duck' : 'hide'; if (a.move !== does) w.set(a, does); }
  /** On the raft there is only the mast. From there he sees first where the water lifts, and he points at it. */
  private clings(w: World, m: Maw) {
    const a = this.a; this.still = 0; if (m.told) { if (a.move !== 'point' || a.face !== m.end) { a.face = m.end; a.move = ''; w.set(a, 'point'); } return; } if (/^(whistle|call|point)$/.test(a.move) || this.warns(w)) return;
    if (!this.step(w, RAFT.mast + (this.side || 1) * 18, RAFT.back + 2, PACE.run)) return; const near = Math.min(...[...w.foes(), w.hero].map(f => Math.hypot(f.x - a.x, (f.z - a.z) * 1.6))); a.face = this.side < 0 ? 1 : -1; this.cowers(w, near);
  }
  /** Somebody is about to strike him from behind. */
  private warns(w: World) {
    if (this.calls > 0 || w.great) return false; const a = this.a, h = w.hero, f = w.foes().find(q => (q.x - h.x) * h.face < -12 && Math.abs(q.x - h.x) < EYES && threat(q, w)); if (!f) return false;
    this.calls = CALLS; this.warned++; a.face = f.x > a.x ? 1 : -1; if (!this.said && SPEAKS.has(w.place)) { this.said = true; w.set(a, 'call'); w.voice('boy_behind'); } else w.set(a, 'whistle'); return true;
  }
  /** Runs up to him and holds it out. */
  private brings(w: World) {
    const a = this.a, h = w.hero; if (a.move === 'give') return; if (++this.late > 420) { this.pays(w); return; }
    if (!this.step(w, h.x - Math.sign(h.x - a.x || 1) * 26, Math.max(2, h.z - 4), PACE.run) && Math.hypot(h.x - a.x, h.z - a.z) > 34) return; a.face = h.x > a.x ? 1 : -1; w.set(a, 'give'); this.gave++; w.say({ k: 'taken', pic: 'bread', x: a.x + a.face * 14, z: a.z, y: 24 }); const hp = this.gift; this.gift = 0; w.yard!.later(22, q => this.heals(q, hp));
  }
  /** There was no time for it: it does him good all the same. */
  private pays(w: World) { if (this.gift) { this.heals(w, this.gift); this.gift = 0; } }
  private heals(w: World, hp: number) { const h = w.hero; if (h.hp <= 0) return; h.hp = Math.min(h.max, h.hp + hp); w.say({ k: 'mend', x: h.x, z: h.z }); }
}
/** What a rest is worth after a fight. */
export const rests = (w: World) => 28 * LEVELS[w.hard].heal;
