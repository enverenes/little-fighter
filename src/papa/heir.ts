// She who comes for him. The sword is his, and everything she can do with it she has seen him do.
// Nothing in here moves her. It only presses the keys with which he was moved for so long, and `steer` in world.ts does the rest: so she rolls as he rolled, and she is hurt as he was hurt.
import { MOVES } from './moves';
import { coming, helps } from './warn';
import type { Actor, Pad, World } from './world';

/** How far from the hand she waits for her moment, how near she has to be for a cut, and how much room she leaves herself behind her. `slack`: whoever goes goes a good step farther than she would have to, or she would set off anew at every hand's breadth. */
const KEEPS = { near: 106, far: 160, cut: 47, room: 60, slack: 24 } as const;
/** How she gets to it: on foot, out of a roll, or from above. */
type Way = 'runs' | 'thrusts' | 'falls' | 'heaves';
type Does = 'waits' | 'comes' | 'cuts' | 'leaves';
type Keys = 'attack' | 'jump' | 'guard' | 'rage' | 'swap';
type Hands = { -readonly [K in keyof Pad]: Pad[K] };
/** Here nothing can be decided. */
const DOWN = /^(hurt|thrown|floor|getup|dying|wake|caught|gripped)$/;

export class Heir {
  does: Does = 'waits'; private t = 100; private way: Way = 'runs'; private most = 3; private rolled = false; private p: Hands = blank(); private was: Hands = blank();
  /** The blow she has judged last, whether she has seen it in time, how early she moves, and whether she trusts his shield with it. */
  private judged = ''; private sees = true; private early = 9; private stops = false; private moment = -1; /** What follows when she has got away from it: out of the roll or out of the air. */ private answers = false;

  /** She stands in its way home, to the right of it. */ private front = false; /** She is on her way: from it, or to it, and that one running. */ private goes: -1 | 0 | 1 = 0; private quick = false;

  /** Which keys she has pressed, this tick. `sure`: how many blows out of a hundred she sees coming, in hundredths. `wild`: how little she waits. `front`: it goes to the right, and she always gets in front of it again. */
  mind(w: World, a: Actor, sure: number, wild = 1, front = false): Pad {
    this.front = front; this.was = this.p; this.p = blank(); this.t--; const h = w.hero; if (h.hp <= 0) return this.p; if (DOWN.test(h.move)) { this.does = 'leaves'; this.rolled = false; this.t = 70; return this.p; }
    const far = Math.abs(h.x - a.x), side = h.x >= a.x ? 1 : -1; if (this.answers && this.pays(h, far, side)) return this.p; if (this.saves(w, a, sure)) return this.p; if (h.y > 0) { this.above(h, side); return this.p; }
    if (this.does === 'waits') this.waits(w, a, h, far, side, wild); else if (this.does === 'comes') this.comes(w, a, h, far, side); else if (this.does === 'cuts') this.cuts(w, a, h, far, side); else this.leaves(w, a, h, far, side, wild); return this.p;
  }
  /** Nobody asks anything of her. */
  rests(): Pad { this.was = this.p; this.p = blank(); this.does = 'waits'; this.t = 40; this.answers = false; return this.p; }
  /** Somebody stands there, and he isn't larger than she. `strikes`: she still can't help it. */
  faces(w: World, m: Actor, strikes: boolean): Pad {
    this.rests(); const h = w.hero; if (DOWN.test(h.move) || !strikes) return this.p; const far = Math.abs(h.x - m.x), side = h.x >= m.x ? 1 : -1; this.p.z = Math.abs(m.z - h.z) > 5 ? Math.sign(m.z - h.z) * .5 : 0; if (far > KEEPS.cut) { this.p.x = -side; return this.p; } this.p.x = -side * .24; this.press('attack'); return this.p;
  }
  /** She lets it come, and only sees to it that she is in front of it. */
  yields(w: World, a: Actor): Pad { this.rests(); const h = w.hero; if (!DOWN.test(h.move) && h.x < a.x + KEEPS.near + (this.goes < 0 ? KEEPS.slack : 0)) { this.goes = -1; this.p.x = 1; this.p.z = Math.abs(h.z - a.z) < 14 && h.x < a.x + 20 ? .5 : 0; } else this.goes = 0; return this.p; }
  /** A key counts only when it goes down. */
  private press(k: Keys) { if (!this.was[k]) this.p[k] = true; }
  private turnsTo(h: Actor, side: number) { if (h.face !== -side) this.p.x = -side * .24; }

  /** It has struck beside her, and she is on her way already. */
  private pays(h: Actor, far: number, side: number): boolean {
    if (h.move === 'roll') { if (h.step < 9 || far > 150) return h.step < 9 ? false : (this.answers = false); this.p.x = -side; this.press('attack'); if (this.p.attack) { this.answers = false; this.does = 'cuts'; this.way = 'runs'; this.most = 2; this.t = 70; } return true; }
    if (h.y > 0) { if (h.vy > 1.6 || far > 96) return false; this.p.x = -side; this.press('attack'); if (this.p.attack) { this.answers = false; this.does = 'leaves'; this.rolled = false; this.t = 60; } return true; }
    if (!/^(crouch|guard|hold|block)$/.test(h.move)) this.answers = false; return false;
  }

  /* ---------- what comes at her ---------- */
  private judge(w: World, name: string, sure: number): boolean { if (this.judged !== name) { this.judged = name; this.sees = w.rand() < sure; this.early = 7 + Math.floor(w.rand() * 7); this.stops = w.rand() < .55; } return this.sees; }
  private then(w: World, often: number) { this.answers = w.rand() < often; }
  /** Says whether there is something she has to do something about now. */
  private saves(w: World, a: Actor, sure: number): boolean {
    const h = w.hero, p = this.p, away = h.x >= a.x ? 1 : -1, n = w.turned!.blow; if (h.y > 0 || h.move === 'roll' || h.move === 'crouch') return false;
    if (a.move === 'under' && Math.abs(a.x - h.x) < 58 && Math.abs(a.z - h.z) < 32) { if (!this.judge(w, 'shade' + n, sure + .12)) return false; if (w.waif.shade > .85) this.rolls(w, h, away, h.z > 37 ? -1 : 1); else { p.x = this.inside(w, h, away); p.z = h.z > a.z ? .5 : -.5; } return true; } // the shadow under her
    const c = coming(a); if (c && this.reached(a, h)) {
      if (!this.judge(w, a.move + n, sure)) return false; const help = helps(c.hit);
      if (help === 'jump') { if (c.wait > 11) return false; this.press('jump'); p.x = 0; this.then(w, .6); return true; }
      if (help === 'guard' && this.stops && !/^(cut|slam|dash)/.test(h.move)) { if (c.wait > this.early) return false; if (h.face !== -away && c.wait > 2) { p.x = -away * .24; return true; } p.guard = true; return true; }
      if (c.wait > this.early + 3) return false; this.rolls(w, h, w.rand() < .3 ? -away : away, 0); this.then(w, .7); return true;
    }
    if (this.p.guard) return true; if (/^(guard|hold|block)$/.test(h.move) && w.now(a).hit) { p.guard = true; return true; } // until it is over
    for (const r of w.rings) { const d = Math.hypot(h.x - r.x, (h.z - r.z) / .3) - r.r; if (!r.spent && d > 6 && d < 27 && this.judge(w, 'ring' + n, sure + .15)) { this.press('jump'); return true; } }
    for (const f of w.storm.falls) { const left = f.wait - f.t; if (f.t > 0 && left > 1 && left < 17 && Math.abs(f.x - h.x) < f.r + 8 && Math.abs(f.z - h.z) < 20 && this.judge(w, 'fall' + f.x, sure + .1)) { this.rolls(w, h, h.x >= f.x ? 1 : -1, h.z > 37 ? -.6 : .6); return true; } }
    return false;
  }
  /** Does it come down where she stands, with everything it still goes forward until then? */
  private reached(a: Actor, h: Actor): boolean {
    const s = MOVES.child[a.move].steps; let go = 0, i = a.step; while (i < s.length && !s[i].hit) go += s[i++].move ?? 0; const hit = s[i]?.hit; if (!hit) return false; while (s[i]?.hit) go += s[i++].move ?? 0;
    const far = (h.x - a.x) * a.face; return far > hit.from - 22 && far < hit.to + go + 24 && Math.abs(h.z - a.z) < hit.depth + 12;
  }
  private inside(w: World, h: Actor, dir: number): number { return h.x + dir * KEEPS.room < 24 || h.x + dir * KEEPS.room > w.wide - 24 ? -dir : dir; }
  private rolls(w: World, h: Actor, dir: number, z: number) { this.p.x = this.inside(w, h, dir); this.p.z = z; this.press('guard'); }
  /** In the air, with the sword over her head or without. */
  private above(h: Actor, side: number) { if (this.does !== 'comes' || this.way !== 'falls') return; this.p.x = -side; if (h.vy < 2.2 && /^(rise|float|drop|eddy)$/.test(h.move)) { this.press('attack'); if (this.p.attack) { this.does = 'leaves'; this.rolled = false; this.t = 60; } } }

  /* ---------- what she wants ---------- */
  /** The hand has struck, and it hasn't come back yet. */
  private opens(a: Actor): boolean { if (a.move === 'winces') return true; const s = MOVES.child[a.move].steps; return !coming(a) && !s[a.step].hit && s.some((q, i) => i < a.step && !!q.hit); }
  private waits(w: World, a: Actor, h: Actor, far: number, side: number, wild: number) {
    const p = this.p, n = w.turned!.blow; if (this.front && h.x < a.x + KEEPS.near * .7) { p.x = 1; p.z = Math.abs(h.z - a.z) < 14 ? .4 : 0; return; } if (this.opens(a) && this.moment !== n) { this.moment = n; if (far < 190 && w.rand() < .62 * wild || a.move === 'winces') { this.sets(w, far); return; } }
    if (this.t <= 0 && !/^(under|wards)$/.test(a.move)) { this.sets(w, far); return; }
    if (far < KEEPS.near + (this.goes < 0 ? KEEPS.slack : 0)) { this.goes = -1; p.x = this.inside(w, h, side); p.z = h.z > 37 ? -.3 : .3; return; }
    if (far > KEEPS.far - (this.goes > 0 ? KEEPS.slack : 0)) { this.quick = far > KEEPS.far + (this.goes > 0 && this.quick ? 0 : 70); this.goes = 1; p.x = -side * (this.quick ? 1 : .5); return; } this.goes = 0;
    this.turnsTo(h, side); if (p.x) return; const beat = Math.floor(w.tick / 46) % 4; if (beat === 1 || beat === 3) p.z = (beat === 1) === h.z < 56 && h.z > 18 ? .42 : h.z <= 18 ? .42 : -.42; // up and down the street, and she never takes her eyes off it
  }
  /** She has made up her mind. */
  private sets(w: World, far: number) { const r = w.rand(), up = /^(wards|shields)$/.test(w.child!.move); this.does = 'comes'; this.t = 130; this.rolled = false; this.way = up ? 'heaves' : far > 92 && r < .3 ? 'thrusts' : far > 60 && r > .82 ? 'falls' : 'runs'; this.most = 2 + Math.floor(w.rand() * 3); }
  private comes(w: World, a: Actor, h: Actor, far: number, side: number) {
    const p = this.p, dz = a.z - h.z; if (this.t <= 0 || a.move === 'under') { this.does = 'leaves'; this.t = 50; this.rolled = true; return; }
    if (this.way === 'thrusts') { if (h.move === 'roll') { p.x = -side; if (h.step > 6) { this.press('attack'); if (p.attack) { this.does = 'leaves'; this.t = 60; this.rolled = false; } } return; } if (far < 178 && far > 84) { p.x = -side; p.z = Math.abs(dz) > 6 ? Math.sign(dz) * .5 : 0; this.press('guard'); return; } if (far <= 84) this.way = 'runs'; }
    if (this.way === 'falls' && far < 112 && far > 48 && Math.abs(dz) < 14) { p.x = -side; this.press('jump'); return; }
    if (far < KEEPS.cut && Math.abs(dz) < 15) { this.does = 'cuts'; this.t = 110; this.cuts(w, a, h, far, side); return; }
    p.x = far < KEEPS.cut - 6 ? 0 : -side; p.z = Math.abs(dz) > 5 ? Math.max(-1, Math.min(1, dz / 9)) : 0;
  }
  private cuts(w: World, a: Actor, h: Actor, far: number, side: number) {
    const p = this.p, n = Number(/^cut(\d)$/.exec(h.move)?.[1] ?? 0); p.x = -side * .24; if (this.t <= 0 || far > KEEPS.cut + 34 && !n) { this.does = 'leaves'; this.t = 60; this.rolled = false; return; }
    if (this.way === 'heaves') { p.attack = true; if (h.move === 'slam' || this.t < 80) { this.does = 'leaves'; this.t = 60; this.rolled = false; } return; } // held, until all of it is in one blow
    if (n >= this.most) { if (w.now(h).free) { this.does = 'leaves'; this.t = 60; this.rolled = false; } return; } this.press('attack');
  }
  private leaves(w: World, a: Actor, h: Actor, far: number, side: number, wild: number) {
    if (h.move === 'roll') { this.rolled = true; return; } if (!w.now(h).free && !/^(idle|walk|run|land)$/.test(h.move)) return;
    const to = this.front ? 1 : side; if (!this.rolled && far < KEEPS.near) { this.rolls(w, h, to, h.z > 37 ? -.4 : .4); return; } if (far < KEEPS.near && this.t > -40) { this.p.x = this.inside(w, h, to); return; }
    this.does = 'waits'; this.t = Math.round((34 + w.rand() * 60) / wild);
  }
}
const blank = (): Hands => ({ x: 0, z: 0, attack: false, jump: false, guard: false, rage: false, swap: false });
