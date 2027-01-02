// How the thing under the raft hunts. It is always somewhere, and one mostly sees only the water over it. It bites into the ends of the raft, and as long as its teeth
// are stuck in the wood he can reach it. Twice it takes a piece along. When there is only the middle left it puts out his lantern, and then its own is the only light.
// Its moves are in angler.ts, everything else that happens on the raft in raft.ts.
import { facing } from './angler';
import { RAFT } from './kin';
import { within } from './pace';
import type { Actor, World } from './world';

/** Which end of the raft: -1 the left one, 1 the right one. */
export type End = -1 | 1;
type Want = 'bite' | 'suck' | 'over' | 'tail' | 'heave' | 'lure';
/** How far out from the end it comes up, and how far for the lantern alone. How deep it stands in the street, at the ends and behind them. */
const OUT = 65, NEAR = 36, DEEP = 36, CHIN = 26;
/** How far up it has to come, and how low the lantern hangs over the water. */
const RISES = { side: 150, front: 200, lure: 40 } as const;
/** Ticks between two of its attacks, by how much of it is left: at least so many, and up to so many more. */
const RESTS = [[64, 40], [50, 34], [40, 26]] as const;
/** So long before it comes up one hears where. */
export const TOLD = 42;
/** So much, struck into its throat while it breathes in, and it chokes. And so much, one after the other, makes it let go. */
const CHOKE = 28, FIRM = 128;
export const LIFE = 620;

export class Maw {
  a: Actor | null = null;
  /** Two thirds left, one third left: how many of these it is past, and how many pieces of the raft it still has to take for them. */
  third: 0 | 1 | 2 = 0; owes = 0;
  /** What it does next, and at which end. */
  want: Want = 'bite'; end: End = 1;
  private then: Want = 'bite'; private last: Want | '' = ''; private twice = false; private gulp = 0; private spot = { x: 0, z: DEEP };

  /** It is there now. `once`: he has met it before. */
  comes(w: World, x: number, once = false) {
    const a = this.a = w.spawn('angler', x, DEEP, -1, LIFE); if (once) { this.end = 1; a.wait = 96; return; }
    a.z = CHIN; a.y = -RISES.front; w.set(a, 'loom');
  }
  /** What he meant as a light in a window has shown him its teeth. Now it comes down on him. */
  begins(w: World) { const a = this.a!; a.z = CHIN; a.y = 0; this.spot = { x: a.x, z: CHIN }; w.set(a, 'over'); this.last = 'over'; }
  /** He can't get at it: it is down there. */
  get deep() { const a = this.a; return !!a && a.hp > 0 && (a.move === 'idle' || a.move === 'heave' || a.y < -60); }
  /** How it looks when something strikes it that strikes everybody, from where it is just now. */
  get reels() { return this.spot.z === CHIN ? 'recoil' : 'hurt'; }
  /** It is about to come up here. */
  get told() { const a = this.a; return !!a && a.hp > 0 && a.move === 'idle' && a.wait <= TOLD && a.wait > 0 && this.want !== 'over' && this.want !== 'heave'; }
  private edge(w: World, end = this.end) { return end < 0 ? w.raft!.port : w.raft!.shore; }
  private over(w: World) { return Math.max(w.raft!.lo + 62, Math.min(w.raft!.hi - 62, w.hero.x)); }
  /** Where it has to be for what it wants to do. */
  private goal(w: World) { return this.want === 'over' ? this.over(w) : this.want === 'heave' ? w.hero.x : this.edge(w) + this.end * (this.want === 'lure' ? NEAR : OUT); }

  think(w: World, a: Actor) {
    const h = w.hero;
    if (a.move === 'idle') {
      if (h.hp <= 0) return; a.x += within(this.goal(w) - a.x, 6.5); if (a.wait === TOLD && this.told) { w.cue('creak', this.edge(w)); w.cue('gurgle', this.edge(w), 1.2); }
      if (a.wait > 0) { a.wait--; return; } this.up(w, a); return;
    }
    if (a.move === 'loom') a.x += within(this.over(w) - a.x, 1.6); if (a.move === 'over' && !w.beat(a) && w.into(a) < 15) a.x += within(this.over(w) - a.x, 1.7);
    if (a.move === 'heave' && !a.step) a.x += within(Math.max(w.raft!.lo, Math.min(w.raft!.hi, h.x)) - a.x, 2.35);
    if (a.move === 'suck' && a.step === 1 && h.hp > 0 && !w.great && !w.now(h).safe) h.x += a.face * -1 * (w.phase === 2 ? 1.62 : 1.45) * (/^(guard|hold)$/.test(h.move) ? .42 : 1) * (h.y > 0 ? 1.25 : 1);
  }
  private up(w: World, a: Actor) {
    this.last = this.want; this.then = this.want; this.gulp = 0; a.poise = 0; a.x = this.goal(w); a.face = this.end < 0 ? 1 : -1; a.z = this.want === 'over' ? CHIN : DEEP; this.spot = { x: a.x, z: a.z };
    if (this.want === 'over') { a.y = -RISES.front; w.set(a, 'loom'); } else if (this.want === 'heave') w.set(a, 'heave'); else if (this.want === 'tail') { a.y = -RISES.side; w.set(a, 'tail'); } else if (this.want === 'lure') { a.y = -110; w.set(a, 'lure'); } else { a.y = -RISES.side; w.set(a, 'rise'); }
  }
  /** Down again, and it already knows what it wants. */
  private under(w: World, a: Actor) {
    const h = w.hero, r = w.rand(), lo = this.edge(w, -1), hi = this.edge(w, 1), near: End = h.x - lo < hi - h.x ? -1 : 1; a.y = 0; a.move = ''; w.set(a, 'idle'); this.twice = false;
    this.end = w.rand() < .72 ? near : near < 0 ? 1 : -1;
    if (this.owes) { this.want = 'bite'; this.end = !w.raft!.lost[near < 0 ? 0 : 1] ? near : near < 0 ? 1 : -1; } // it still wants its piece
    else {
      const all: readonly Want[] = this.third === 2 ? ['lure', 'lure', 'lure', 'bite', 'over', 'heave'] : this.third ? ['bite', 'bite', 'suck', 'suck', 'over', 'heave', 'heave', 'tail'] : ['bite', 'bite', 'bite', 'over', 'over', 'tail'];
      const ok = all.filter(m => m !== this.last || m === 'lure'); this.want = ok[Math.floor(r * ok.length)];
    }
    const [least, more] = RESTS[this.third]; a.wait = Math.round(least + w.rand() * more);
  }
  /** What comes after a move that has run its course. */
  after(w: World, a: Actor) {
    const m = a.move, to = (n: string) => { a.move = ''; w.set(a, n); };
    if (m === 'loom') { to(w.scene ? 'glare' : 'over'); return; } if (m === 'rise') { to(this.then === 'suck' ? 'suck' : 'bite'); return; }
    if (m === 'over') { to('crash'); return; } if (m === 'crash' || m === 'recoil') { to('back'); return; }
    if (m === 'bite' || m === 'burst') { to('stuck'); return; }
    if (m === 'stuck' && this.owes && !w.raft!.lost[this.end < 0 ? 0 : 1]) { this.owes--; to('tear'); w.raft!.tears(w, this.end); return; }
    if (m === 'lure') { a.y = 0; a.x = this.edge(w) + this.end * OUT; this.spot.x = a.x; to('burst'); return; }
    if (m === 'tail' && this.third && !this.twice) { this.twice = true; to('tail'); return; }
    if (m === 'slain') { to('sink'); return; } if (m === 'felled') { to('back'); return; }
    if ((m === 'sink' || m === 'back') && a.hp <= 0) { const left = w.hero.x < RAFT.mast; a.x = RAFT.mast + (left ? -128 : 132); a.face = left ? -1 : 1; a.z = CHIN; a.y = -140; to('belly'); return; }
    if (m === 'belly') { a.gone = true; this.a = null; return; }
    if (m === 'stuck' || m === 'suck' || m === 'gasp' || m === 'hurt') { to('sink'); return; }
    this.under(w, a);
  }
  /** A picture of it shows for the first time. */
  act(w: World, a: Actor, pic: string) { if (pic === 'xd10' && w.beat(a) === 1) { const x = this.edge(w) - this.end * 6; w.rings.push({ x, z: 34, r: 14, spent: false }); w.wet(x, 34, 8); } }

  /** How far it is out of the water, and that nobody walks through its teeth. */
  fly(w: World) {
    const a = this.a, h = w.hero; if (!a) return; const n = w.beat(a), k = Math.min(1, w.into(a) / w.long(a)), e = 1 - (1 - k) ** 2;
    if (a.move === 'rise') a.y = -RISES.side * (1 - e); else if (a.move === 'loom') a.y = -RISES.front * (1 - e); else if (a.move === 'sink') a.y = -RISES.side * k * k; else if (a.move === 'back') a.y = -RISES.front * k * k;
    else if (a.move === 'lure') a.y = a.step ? -RISES.lure : -110 + (110 - RISES.lure) * e; else if (a.move === 'tail') a.y = !n ? this.twice ? -40 * (1 - e) : -RISES.side * (1 - Math.min(1, e * 1.5)) : n === 2 ? -120 * k * k : 0;
    else if (a.move === 'glare') { a.y = 0; a.x += within(this.over(w) - a.x, 1.3); } else if (a.move === 'belly') a.y = a.step === 0 ? -140 * (1 - e) : a.step === 2 ? -140 * k * k : 0; else a.y = 0;
    if (h.hp <= 0 || h.y > 40 || a.hp <= 0 || w.mount.on) return;
    if (!facing(a.move) && !/^(idle|heave|tail|lure|belly|tear)$/.test(a.move)) { const x = a.x + a.face * 86; if ((h.x - x) * a.face < 0) h.x += within(x - h.x, 5); } // its mouth is a wall
    if (/^(crash|recoil)$/.test(a.move) && Math.abs(h.x - a.x) < 70 && h.z < 43) h.z += within(43 - h.z, 4);
  }

  /* ---------- what it can take ---------- */
  wear(w: World, a: Actor, dmg: number) {
    const front = facing(a.move); if (a.hp <= 0) { a.hp = 0; a.poise = 0; w.rings = []; w.slow = 60; w.flash(.8); a.move = ''; w.set(a, front ? 'felled' : 'slain'); w.raft!.wins(w); return; }
    const third = a.hp <= a.max / 3 ? 2 : a.hp <= a.max * 2 / 3 ? 1 : 0;
    if (third > this.third) { this.third = third; this.owes++; w.phase = 2; a.poise = 0; w.slow = 26; w.flash(.35); w.rings = []; a.move = ''; w.set(a, front ? 'recoil' : 'hurt'); if (third === 2) w.raft!.dims(w); return; }
    if (a.move === 'lure' || a.move === 'suck' && (this.gulp += dmg) >= CHOKE) { a.poise = 0; a.y = 0; if (a.move === 'lure') { a.x = this.edge(w) + this.end * OUT; this.spot.x = a.x; } a.move = ''; w.slow = 14; w.set(a, 'gasp'); return; }
    if (a.poise >= FIRM && !/^(gasp|hurt|recoil)$/.test(a.move)) { a.poise = 0; a.move = ''; w.set(a, front ? 'recoil' : 'hurt'); }
  }
  /** The great blow has thrown it about. It goes back to where it was, and there it lies. */
  stagger(w: World, a: Actor) { if (w.scene || a.hp <= 0 || /^(idle|heave)$/.test(a.move)) return; const front = this.spot.z === CHIN; a.x = this.spot.x; a.z = this.spot.z; a.y = 0; a.vx = a.vy = 0; a.poise = 0; a.move = ''; w.set(a, front ? 'crash' : 'gasp'); }
}
