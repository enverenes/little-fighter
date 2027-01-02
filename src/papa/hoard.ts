// The Collector. He has given away everything he ever remembered, and since then he lives on what others have lost. He has so many voices that he fights with them.
// His back is the hardest shell of them all. What hurts him is when one of his voices gets away from him.
// Twice he tries on the father what has never failed him: once the best piece he has, and it does nothing at all, and he can't understand why. And once a child that calls for somebody else, and that one works.
// His moves are in conch.ts, everything else that happens in the market in market.ts.
import { MART } from './kin';
import { within } from './pace';
import { hisOwn } from './scenes';
import type { Actor, Pad, World } from './world';

type Want = 'voice' | 'both' | 'sweep' | 'slam' | 'curl' | 'throw' | 'smash' | 'hers' | 'lure';
/** One of the shells he throws: from where, to where, and how long it is on its way. */
export interface Thrown { x0: number; z0: number; x: number; z: number; t: number; long: number; turn: number }
export const LIFE = 760;
/** Ticks between two of his attacks, by how much of him is left: at least so many, and up to so many more. */
const RESTS = [[62, 34], [52, 30], [42, 26]] as const;
/** So much, one after the other, makes him drop what he is doing. How fast the shell rolls, and half of its width. For how many ticks he doesn't notice that somebody is behind him. What is left of a blow on his back. */
const FIRM = 130, ROLLS = 8.6, HALF = 64, TURNS = 30, BACK = .3;
/** How high they fly out of his hands, how high the arc is, and from how near the splinters hurt. */
export const TOSS = { hand: 58, arc: 84 } as const; const SPLIT = { x: 21, z: 11, y: 26 } as const;
/** The small voice in his hands: how long it calls, how hard it pulls, from where he can get hold of him and not before, and how long he has to stand fast. */
const LURE = { long: 210, pull: .64, near: 96, grace: 54, firm: 120, again: 1100 } as const;
/** Strangers' voices he strikes with, each of them once: then it is only noise. The one he looks for himself isn't among them (scenes.ts, `hisOwn`). */
const LINES = ['lost_piece', 'lost_eyes', 'lost_lamp'] as const;

/** Only while his hand pulls does the house come along: so far with the drawing that is seen after this tick. `now`: that one has begun already. */
const pulls = (w: World, a: Actor, now: boolean) => { if (a.move !== 'walk') return 0; const { heaves, steps } = w.def(a); return now ? a.t ? 0 : heaves![a.step] : a.t + 1 < steps[a.step].ticks ? 0 : heaves![(a.step + 1) % steps.length]; };

export class Hoard {
  a: Actor;
  /** Two thirds left, one third left: how many of these he is past. */
  third: 0 | 1 | 2 = 0;
  shells: Thrown[] = [];
  /** For how long he has already stood fast against the small voice, and how often he has. */
  firm = 0; held = 0;
  /** Where he is on his way to while a scene runs. */
  goes: number | null = null;
  /** What he is going to do next, if it is already clear. */
  want: Want | null = null;
  private last: Want | '' = ''; private bounces = 0; private behind = 0; private lured = -9999; private n = 0; private lines = 0;

  constructor(w: World) { this.a = w.spawn('collector', MART.heap, 14, 1, LIFE); w.set(this.a, 'shut'); }
  /** What somebody once said, and doesn't remember. */
  line(): typeof LINES[number] | null { return LINES[this.lines++] ?? null; }
  /** He calls him, and his legs don't ask him whether they should go. */
  get calls() { return this.a.move === 'lure' && this.a.step === 1; }
  legs(w: World, p: Pad): Pad {
    const h = w.hero, a = this.a; if (!this.calls || h.hp <= 0 || h.y > 0) return p; if (p.guard && Math.abs(p.x) < .3 && Math.abs(p.z) < .3) return p; const dx = a.x + a.face * 74 - h.x, dz = a.z - h.z;
    return { ...p, jump: false, guard: false, x: Math.max(-1, Math.min(1, p.x * .4 + (Math.abs(dx) > 6 ? Math.sign(dx) * LURE.pull : 0))), z: Math.max(-1, Math.min(1, p.z * .4 + (Math.abs(dz) > 4 ? Math.sign(dz) * .4 : 0))) };
  }

  /* ---------- what he does ---------- */
  think(w: World, a: Actor) {
    const h = w.hero; this.n++; if (a.move === 'lure') { this.sings(w, a); return; }
    if (/^(voice|both)$/.test(a.move) && !w.beat(a) && w.into(a) < 18) { const k = w.ears.of(a) ?? h; a.z += within(k.z - a.z, .5); return; }
    if (a.move !== 'idle' && a.move !== 'walk') return; if (h.hp <= 0) { w.set(a, 'idle'); return; }
    const dx = h.x - a.x, gap = Math.abs(dx), sees = dx * a.face >= 0; if (sees) this.behind = 0; else if (++this.behind > TURNS) { this.behind = 0; a.face = a.face > 0 ? -1 : 1; w.cue('chime', a.x); return; }
    if (a.wait > 0) { a.wait--; if (sees && gap > 170) { w.set(a, 'walk'); a.x += a.face * pulls(w, a, false); a.z += within(h.z - a.z, .42); } else w.set(a, 'idle'); return; }
    this.strikes(w, a, sees ? gap : -gap);
  }
  private strikes(w: World, a: Actor, gap: number) {
    const r = w.rand(), last = this.last, pick = (all: readonly Want[]) => { const ok = all.filter(m => m !== last); return ok[Math.floor(r * ok.length)]; }; let m = this.want; this.want = null;
    if (!m) { // whoever stands behind him is left standing there: he draws in his head and rolls away
      if (gap < 0) { if (gap > -90 && r < .5) { a.wait = 14; return; } m = 'curl'; }
      else if (gap < 122) m = pick(this.third === 2 ? ['sweep', 'slam', 'slam', 'smash', 'smash', 'curl'] : this.third ? ['sweep', 'sweep', 'slam', 'slam', 'smash', 'curl'] : ['sweep', 'sweep', 'slam', 'slam', 'curl']);
      else m = this.third === 2 && this.n - this.lured > LURE.again && r < .5 ? 'lure' : pick(this.third === 2 ? ['both', 'voice', 'throw', 'throw', 'curl', 'curl'] : this.third ? ['voice', 'both', 'throw', 'throw', 'curl', 'curl'] : ['voice', 'voice', 'throw', 'curl']);
    }
    this.last = m; a.poise = 0; if (m === 'curl') { this.bounces = this.third; a.face = w.hero.x > a.x ? 1 : -1; } if (m === 'lure') { this.lured = this.n; this.firm = 0; } w.set(a, m);
  }
  private rests(w: World, a: Actor) { const [least, more] = RESTS[this.third]; a.wait = Math.round(least + w.rand() * more); w.set(a, 'idle'); }
  after(w: World, a: Actor) {
    const m = a.move, to = (n: string) => { a.move = ''; w.set(a, n); }; if (a.hp <= 0) return;
    if (w.scene) { to('idle'); return; } if (m === 'slam') { to('stuck'); return; } if (m === 'smash') { to('shiver'); return; } if (m === 'hers') { to('gasp'); return; }
    if (m === 'curl') { to('roll'); return; }
    this.rests(w, a);
  }
  /** A picture of him shows for the first time. */
  act(w: World, a: Actor, pic: string) {
    const h = w.hero; if (w.scene) return;
    if ((a.move === 'voice' && pic === 'xe4' || a.move === 'both' && pic === 'xe4') && a.hp > 0) w.yard?.later(8, q => { const l = /^(voice|both)$/.test(a.move) ? this.line() : null; if (l) q.voice(l, true); });
    if (a.move === 'hers' && pic === 'xe5') w.voice('wife_laugh'); if (a.move === 'lure' && pic === 'xf4') w.voice('lost_dark', true);
    if (pic === 'xe9' && a.move === 'slam') { w.rings.push({ x: a.x + a.face * 74, z: a.z, r: 24, spent: false }); w.pounds(a.x + a.face * 70, a.z); } if (pic === 'xf9' && a.move === 'smash') { w.rings.push({ x: a.x + a.face * 88, z: a.z, r: 30, spent: false }); w.say({ k: 'shards', x: a.x + a.face * 88, z: a.z, y: 14, n: 46 }); }
    if (pic === 'xf6' && a.move === 'throw') { const n = 3 + this.third, k = w.ears.of(a) ?? h; for (let i = 0; i < n; i++) { const own = !i, x = own ? k.x : h.x + (i % 2 ? 1 : -1) * (34 + i * 22 + w.rand() * 22); this.shells.push({ x0: a.x + a.face * 76, z0: a.z, x: Math.max(MART.lo + 12, Math.min(MART.hi - 12, x)), z: own ? k.z : 8 + w.rand() * 60, t: -i * 5, long: 52 + i * 4, turn: i }); } }
  }
  /** Something small in his hands, and it calls. */
  private sings(w: World, a: Actor) {
    const h = w.hero, stands = h.move === 'guard' || h.move === 'hold'; if (!a.step || h.hp <= 0) return; if (stands) this.firm++;
    a.face = h.x > a.x ? 1 : -1; if (a.t > LURE.grace && !stands && Math.abs(h.x - a.x) < LURE.near && Math.abs(h.z - a.z) < 20 && h.y <= 0 && this.firm < LURE.firm) { a.move = ''; w.set(a, 'snatch'); return; }
    if (a.t < LURE.long && this.firm < LURE.firm) return; a.move = ''; if (this.firm >= LURE.firm) { this.held++; w.set(a, 'gasp'); } else this.rests(w, a); // his feet have not moved
  }

  /** The house that rolls, and what is in the air. */
  fly(w: World) {
    const a = this.a, h = w.hero; if (this.goes !== null) { const d = this.goes - a.x; if (Math.abs(d) < 2) this.goes = null; else { a.x += within(d, pulls(w, a, true)); w.set(a, 'walk'); } }
    if (a.move === 'roll' && a.hp > 0) { a.x += a.face * ROLLS; const lo = MART.lo + HALF, hi = MART.hi - HALF; if (a.x <= lo || a.x >= hi) { a.x = Math.max(lo, Math.min(hi, a.x)); w.shake(9); w.kick(a.face, 4.5); if (this.bounces-- > 0) { a.face = a.face > 0 ? -1 : 1; a.struck = []; a.z += within(h.z - a.z, 26); w.cue('rcrack', a.x); w.pounds(a.x, a.z); } else { a.face = a.face > 0 ? -1 : 1; a.move = ''; w.set(a, 'crash'); } } }
    this.shells = this.shells.filter(s => {
      if (++s.t < s.long) return true; w.cue('shellbreak', s.x, 1.25 + s.turn * .06); w.say({ k: 'shards', x: s.x, z: s.z, y: 4, n: 12 });
      if (h.hp > 0 && h.y < SPLIT.y && Math.abs(h.x - s.x) < SPLIT.x && Math.abs(h.z - s.z) < SPLIT.z) w.hurt(h, { dmg: 7, from: 0, to: 0, depth: 0, push: 3, stop: 5, shake: 4 }, a, h.x > s.x ? 1 : -1); return false;
    });
  }

  /* ---------- what he can take ---------- */
  /** Nothing gets through the shell on his back, unless he lies there with everything open. */
  soft(w: World, b: Actor, by: Actor) { if (by.who !== 'hero' || (by.x - b.x) * b.face > -8 || /^(stuck|shiver|crash|gasp|hurt)$/.test(b.move)) return 1; w.cue('wstone', b.x); w.say({ k: 'spark', x: b.x - b.face * 40, z: b.z, y: 40, dir: -b.face, kind: 'stone', big: false }); return BACK; }
  wear(w: World, a: Actor) {
    if (a.hp <= 0) { a.hp = 0; a.poise = 0; a.vx = 0; this.shells = []; w.rings = []; w.slow = 60; w.flash(.8); w.say({ k: 'quiet' }); a.move = ''; w.set(a, 'falls'); w.play(hisOwn()); return; }
    const third = a.hp <= a.max / 3 ? 2 : a.hp <= a.max * 2 / 3 ? 1 : 0;
    if (third > this.third) { this.third = third; this.want = third === 1 ? 'hers' : 'lure'; w.phase = 2; a.poise = 0; a.vx = 0; w.slow = 26; w.flash(.35); w.rings = []; a.move = ''; w.set(a, 'split'); return; }
    if (a.poise >= FIRM && !/^(hurt|crash|gasp|split)$/.test(a.move)) { a.poise = 0; a.move = ''; w.set(a, 'hurt'); }
  }
  /** One of his voices has got away. It hurts him more than any blow. */
  robbed(w: World, x: number) { const a = this.a; if (!w.up || a.hp <= 0 || a.move === 'roll' || a.move === 'split') return; a.face = x > a.x ? 1 : -1; a.poise = 0; a.move = ''; w.set(a, 'hurt'); }
  /** The great blow has thrown him about. */
  stagger(w: World, a: Actor) { if (w.scene || a.hp <= 0 || /^(shut|dying)$/.test(a.move)) return; a.y = 0; a.vx = a.vy = 0; a.poise = 0; a.move = ''; w.set(a, 'crash'); }
}
