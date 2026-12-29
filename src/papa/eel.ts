// What has eaten in this cellar for three years. It is blind: it comes to where it hears him, and by the time it is there it can no longer stop.
// Two old gates hang over the place where it lives. Whoever has one of them between himself and those jaws can watch it bite into the iron and hang there.
import { BARS, EEL } from './breath';
import { within } from './pace';
import type { Actor, World } from './world';

/** `gone`: nobody sees it. `aims`: the silt trembles on one side. `rushes`, and after that it is gone again, or it `hangs` in the iron until it `tears` itself out. `peers`: its face in the drain, then it `sucks`, `snaps` and `gasps`. `held`: at the very end. */
export type State = 'gone' | 'aims' | 'rushes' | 'hangs' | 'tears' | 'peers' | 'sucks' | 'snaps' | 'gasps' | 'held';
/** How long nobody hears it, how well it still finds him on the way, how fast it draws the water in, and how long it needs to get its breath back. Calm, rough, wild. */
const RESTS = [92, 66, 46] as const, FINDS = [0, .3, .52] as const, DRAWS = [1.75, 2, 2.2] as const, GASPS = [150, 120, 100] as const;
/** The drain in ticks: it looks, it draws, it closes. */
export const MOUTH = { peers: 46, sucks: 150, snaps: 16, near: 44 } as const;
/** Bites while it hangs there: so many ticks from one to the next, and so many of them with its mouth open. */
export const SNAP = { every: 56, open: 22 } as const;
const PARTS = Math.round(EEL.long / EEL.step);
/** Where it lives: its two gates and how much room there is below them, the drain, how high the water stands over its ground. How high he is over it, what it does to him, what it breathes out, and what happens when nothing is left of its strength. */
export interface Nest { readonly bars: readonly [number, number]; readonly clear: number; readonly drain: number; readonly mouth: number; readonly top: number; high(h: Actor): number; /** It draws the water in, and him with it. */ draws(h: Actor, dx: number, dy: number): void; hurt(w: World, dmg: number, vx: number, vy: number): boolean; exhale(w: World, x: number, y: number): void; last(w: World): void; }

export class Eel {
  readonly a: Actor; state: State = 'gone'; t = 0; bands: number = EEL.bands;
  /** Where its collar is, where it looks, how high every part of it swims, and how far it has got between two of them. */
  x = -999; y = 90; dir: 1 | -1 = 1; spine: number[] = []; private bit = 0; private sway = 0; private whip = 6.5;
  /** Far behind the pillars, where it does nothing to anybody. */
  far = false;
  /** How far each of the two gates is down, 0 to 1, and which one hangs in its way. */
  shut = [0, 0]; private down = 0; private due = 0; private hung = 0;
  /** Ticks since it bit, and since something bit into the iron. */
  bitten = 99; private count = 0; private twice = false; private same = 0; private hits = 0; caught = 0; passed = 0;
  /** How far behind its collar it was cut last: 0 is the head. */
  struck = 0;

  constructor(w: World, private s: Nest) { this.a = w.spawn('eel', -999, 37, -1, EEL.band * EEL.bands); }
  private to(state: State) { this.state = state; this.t = 0; }
  /** It has heard him. */
  begin() { this.shut[this.down] = 1; this.to('gone'); this.t = -20; }
  /** How thick it is so many parts behind its collar. */
  thick(i: number) { return EEL.thick * Math.max(.12, i < PARTS * .45 ? 1 : 1 - (i / PARTS - .45) * 1.5); }
  /** How high it is there. It never lies still. */
  high(i: number) {
    const s = this.spine, at = Math.max(0, i - this.bit / EEL.step), n = Math.floor(at), a = s[Math.min(s.length - 1, n)] ?? this.y, b = s[Math.min(s.length - 1, n + 1)] ?? a, y = i ? a + (b - a) * (at - n) : this.y; return y + Math.sin(this.sway - i * .38) * Math.min(1, i / 9) * this.whip;
  }
  /** Comes through once. `far`: only behind the pillars. */
  pass(w: World, dir: 1 | -1, far = false) { this.far = far; this.dir = dir; this.to('aims'); if (far) this.launch(w, w.hero); else w.cue('eelcry', w.hero.x - dir * 360, .84); }
  /** Lets it come slowly, for the last time. */
  comes(w: World) { this.far = false; this.dir = -1; this.x = w.cam + 716; this.y = 118; this.spine = Array(PARTS + 2).fill(this.y); this.to('held'); w.set(this.a, 'rush'); w.cue('eelcry', this.x); }
  /** Pulls it so far back, and down. */
  drag(by: number, down: number) { this.x += by; this.y -= down; this.spine = this.spine.map((v, i) => v - down * Math.max(.2, 1 - i / PARTS)); }
  private launch(w: World, h: Actor) {
    this.x = this.dir > 0 ? w.cam - 84 : w.cam + 724; this.y = this.far ? 128 : Math.max(30, Math.min(this.s.top - 22, this.s.high(h))); this.spine = Array(PARTS + 2).fill(this.y); this.bit = 0; this.bitten = 99; this.to('rushes'); w.set(this.a, 'idle'); w.set(this.a, 'rush'); if (!this.far) w.shake(4);
  }

  fly(w: World, h: Actor) {
    const a = this.a, loose = this.state === 'hangs' || this.state === 'held'; this.t++; this.bitten++; this.sway += loose ? .34 : .2; this.whip += ((loose ? 15 : 6.5) - this.whip) * .08; if (this.hits > 0) this.hits--;
    for (const i of [0, 1]) { const to = w.up && this.bands > 0 && i === this.down ? 1 : 0, was = this.shut[i]; if (w.scene && !w.up) continue; this.shut[i] += within(to - was, 1 / BARS.falls); if (was < 1 && this.shut[i] >= 1) { w.cue('seagate', this.s.bars[i], 1.12); w.shake(4); } }
    if (this.state === 'aims' && (!w.scene || this.far)) { if (this.t % 9 === 0) w.shake(1 + this.t / 40); if (this.t >= Math.round(EEL.aims[w.hard] * (this.twice ? .62 : this.bands === 1 && w.up ? .86 : 1))) this.launch(w, h); }
    else if (this.state === 'rushes') this.rushes(w, h); else if (this.state === 'hangs') this.hangs(w, h); else if (this.state === 'tears') this.tears(w);
    else if (w.up && !w.scene && h.hp > 0) this.thinks(w, h);
    a.x = this.x + this.dir * 24; a.y = this.y; a.face = this.dir;
  }
  /** Nobody sees it. It listens. */
  private thinks(w: World, h: Actor) {
    const a = this.a, mouth = this.s.drain;
    if (this.state === 'gone') {
      if (this.bands <= 0) { this.s.last(w); return; } if (this.t < RESTS[w.hard]) return; this.count++; if (this.bands < EEL.bands && this.count % 3 === 0) { this.twice = false; this.dir = 1; this.x = mouth; this.y = this.s.mouth; this.down = this.due; this.to('peers'); w.set(a, 'peer'); w.shake(3); return; }
      let d: 1 | -1 = w.rand() < .5 ? 1 : -1; if (d === this.dir && ++this.same > 1) d = -d as 1 | -1; if (d !== this.dir) this.same = 0; this.twice = false; this.pass(w, d);
    } else if (this.state === 'peers') { if (this.t > MOUTH.peers) { this.to('sucks'); w.set(a, 'swallow'); } }
    else if (this.state === 'sucks') {
      const dx = mouth - h.x, dy = this.s.mouth - this.s.high(h), d = Math.hypot(dx, dy) || 1, iron = this.s.bars.some((x, i) => this.shut[i] > .6 && (x - h.x) * (x - mouth) < 0 && this.s.high(h) > this.s.clear), v = DRAWS[w.hard] * Math.min(1, .35 + this.t / 110) * (iron ? .5 : 1);
      if (this.t % 12 === 0) w.shake(2); if (this.t % 46 === 40) w.cue('seasurge', mouth); if (d < MOUTH.near) { this.to('snaps'); w.set(a, 'snap'); this.s.hurt(w, Math.round(EEL.bites[w.hard] * 1.3), -Math.sign(dx || 1) * 5, 2.6); w.shake(9); return; }
      { const k = /^(dart|kicks)$/.test(h.move) ? .5 : 1; this.s.draws(h, dx / d * v * k, dy / d * v * .8 * k); } if (this.t > MOUTH.sucks) { this.to('snaps'); w.set(a, 'snap'); w.shake(6); }
    } else if (this.state === 'snaps') { if (this.t > MOUTH.snaps) { this.to('gasps'); w.set(a, 'peer'); this.s.exhale(w, mouth + (h.x > mouth ? 34 : -34), this.s.mouth + 26); } }
    else if (this.state === 'gasps') { if (this.t > GASPS[w.hard]) this.leaves(w); }
  }
  private leaves(w: World) { this.to('gone'); this.x = -999; w.set(this.a, 'idle'); }
  /** Nothing holds it up. On its way it still hears him a little. */
  private rushes(w: World, h: Actor) {
    const v = this.far ? 3.1 : EEL.slow[w.hard], ahead = (h.x - this.x) * this.dir, was = this.x; if (!this.far && ahead > 150) this.y = Math.max(28, Math.min(this.s.top - 20, this.y + within(this.s.high(h) - this.y, FINDS[w.hard])));
    this.x += this.dir * v; for (this.bit += v; this.bit >= EEL.step; this.bit -= EEL.step) { this.spine.unshift(this.y); this.spine.length = PARTS + 2; }
    if (!this.far && h.hp > 0) this.meets(w, h);
    if (w.up && this.bands > 0 && !this.far) for (const i of [0, 1]) { const at = this.s.bars[i] + this.dir * 7; if (this.shut[i] > .6 && this.y > this.s.clear - 6 && (was - at) * (this.x - at) <= 0) { this.x = at; this.hung = i; this.caught++; this.to('hangs'); w.set(this.a, 'hung'); w.cue('seagate', at, .9); w.shake(11); w.kick(this.dir, 5); w.say({ k: 'spark', x: at, z: 37, y: this.y, dir: this.dir, kind: 'iron', big: true }); return; } }
    if (this.dir > 0 ? this.x < w.cam + 660 + EEL.long : this.x > w.cam - 20 - EEL.long) return; this.passed++; this.far = false; this.down = this.due;
    if (w.up && this.bands === 1 && !this.twice) { this.twice = true; this.dir = -this.dir as 1 | -1; this.to('aims'); w.cue('eelcry', this.x, .84); return; } this.leaves(w);
  }
  /** Its jaws, or the rest of it. */
  private meets(w: World, h: Actor) {
    const ahead = (h.x - this.x) * this.dir, dy = this.s.high(h) - this.y;
    if (ahead > -8 && ahead < EEL.jaws && Math.abs(dy) < 28) { if (this.s.hurt(w, EEL.bites[w.hard], this.dir * 5.4, dy > 0 ? 2.4 : -2.4)) { this.bitten = 0; w.cue('eelbite', h.x); } return; }
    const i = Math.round(-ahead / EEL.step); if (i < 1 || i > PARTS) return; const off = this.s.high(h) - this.high(i); if (Math.abs(off) < this.thick(i) + 9) this.s.hurt(w, EEL.grazes[w.hard], this.dir * 2.6, off > 0 ? 2.6 : -2.6);
  }
  /** Its collar is caught between two bars. */
  private hangs(w: World, h: Actor) {
    const n = this.t % SNAP.every; if (n === SNAP.every - SNAP.open) w.set(this.a, 'rush'); if (n === 0) { w.set(this.a, 'hung'); this.bitten = 0; w.cue('eelbite', this.x); const ahead = (h.x - this.x) * this.dir; if (ahead > 26 && ahead < EEL.jaws + 14 && Math.abs(this.s.high(h) - this.y) < 27) this.s.hurt(w, EEL.bites[w.hard], this.dir * 4.6, this.s.high(h) > this.y ? 1.8 : -1.8); }
    if (this.t % 31 === 7) w.shake(3); if (this.t >= EEL.hangs[w.hard]) this.rips(w);
  }
  /** It tears itself out backwards, and the gate goes up with it. The other one comes down when it has been past once more, near its end at once. */
  private rips(w: World) { this.to('tears'); w.set(this.a, 'idle'); w.set(this.a, 'torn'); w.shake(8); w.kick(-this.dir, 3.4); w.cue('seagate', this.s.bars[this.hung], 1.3); this.due = 1 - this.hung; this.down = this.bands === 1 ? this.due : -1; }
  private tears(w: World) {
    const v = 6.6; this.x -= this.dir * v; for (this.bit -= v; this.bit < 0; this.bit += EEL.step) { this.y = this.spine.shift() ?? this.y; this.spine.push(this.spine[this.spine.length - 1] ?? this.y); }
    if (this.dir > 0 ? this.x > w.cam - 90 : this.x < w.cam + 730) return; this.leaves(w);
  }
  /** Can his blade get at it? Only its head counts for much. */
  cut(w: World, h: Actor): boolean {
    if (this.far || this.hits > 0 || !w.up || this.bands <= 0) return false; const px = h.x + h.face * 24, front = /^(peers|gasps)$/.test(this.state), at = front ? this.x : this.x + this.dir * 26;
    if (front ? Math.hypot(px - at, this.s.high(h) - this.y) < 52 : this.state === 'hangs' && Math.abs(px - at) < 48 && Math.abs(this.s.high(h) - this.y) < 42) { this.struck = 0; this.wound(w, h, 24); return true; }
    if (this.state !== 'rushes' && this.state !== 'hangs') return false; const i = Math.round((this.x - px) * this.dir / EEL.step); if (i < 1 || i > PARTS || Math.abs(this.s.high(h) - this.high(i)) > this.thick(i) + 26) return false; this.struck = i; this.wound(w, h, this.state === 'hangs' ? 9 : 6); return true;
  }
  private wound(w: World, h: Actor, dmg: number) {
    const a = this.a, least = (this.bands - 1) * EEL.band; this.hits = 9; a.hp = Math.max(least, a.hp - dmg * w.keen); a.flash = 5; w.cue('eelhurt', a.x, .94 + w.rand() * .12); w.shake(dmg > 9 ? 5 : 2); w.kick(h.face, 1.8 + dmg / 7.5); w.say({ k: 'spark', x: h.x + h.face * 30, z: 37, y: (this.s.high(h) + this.y) / 2, dir: h.face, kind: 'blood', big: dmg > 9 });
    if (a.hp > least) return; this.bands--; if (this.bands === 1) w.phase = 2; w.flash(.3); w.shake(12); w.kick(h.face, 6); w.cue('eelcry', a.x, .8); if (this.state === 'hangs') this.rips(w); else if (this.state !== 'rushes') this.leaves(w);
  }
}
