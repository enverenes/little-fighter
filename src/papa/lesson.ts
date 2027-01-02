// The first time he needs something, the key for it hangs over his head, and time waits for him a little.
// Whoever has done it once is never shown it again. Nobody explains anything.
import { ARMED } from './two';
import { LENT } from './lent';
import { threat } from './warn';
import type { World } from './world';

export const LESSONS = ['walk', 'depth', 'cut', 'roll', 'guard', 'heavy', 'rage', 'leap', 'long', 'firm', 'back', 'turn', 'mount', 'lean', 'lent'] as const;
export type Lesson = typeof LESSONS[number];
/** The stretches on which he is taught: where his way begins, and the tower, for whoever comes to it first. */
const FIRST: ReadonlySet<string> = new Set(['roofs', 'belfry']);
/** So high he comes with a short press at most, and so high only if he holds the key. */
const SHORT = 58, LONG = 72;
/** For how many ticks altogether somebody is reminded who doesn't do it. After that he is left in peace. */
const PATIENCE = 900;
/** Everything he does with a blade, whichever it is. The heavy one only counts when he has held the key for it, not at the end of a row of blows. */
const CUT = /^(cut\d|slam|quick\d|throw\d|haul\d|dash|stab|graze|skim|hail|heave|dive)$/, HELD = /^(cut1|quick1|haul1|throw\d)$/;
/** So many cuts, and so many times the door has rung, until it is clear. */
const CUTS = 3, CLANGS = 2;
/** Whoever lies, hangs or is held can press what he likes: then no key is shown. */
const HELPLESS = /^(hurt|thrown|floor|dying|stuck|gasp|crash|kneel|held|caught|gripped|dragged|seized|sink|wake|under)$/;
/** How close a blow has to be before time slows down for it, in ticks. */
const CLOSE = 22;
/** So near is a blow when he is shown how to throw it back: pressed now, it is right. */
const MEET = 11;

export interface Shown { of: Lesson; keys: readonly string[]; how?: 'press' | 'hold' | 'mash'; /** What it is for or what he does it with, on a plate of its own, if the key alone doesn't say it. */ thing?: string; /** This is the moment. */ now: boolean }

export class Lessons {
  /** What he is shown right now. */
  shown: Shown | null = null;
  private seen: Partial<Record<Lesson, number>> = {}; private from: World | null = null; private x = 0; private z = 0; private deep = 0; private cuts = 0; private clangs = 0; private was = ''; /** How high he is just now at most, and how often he has fallen short. */ private top = 0; private short = 0;
  constructor(readonly learned: Lesson[]) {}
  private knows(l: Lesson) { return this.learned.includes(l); }
  /** Looks once a tick. Says whether he has just learned something. */
  watch(w: World): boolean {
    const h = w.hero, before = this.learned.length, learn = (l: Lesson) => { if (!this.knows(l)) this.learned.push(l); };
    if (this.from !== w) { this.from = w; this.x = h.x; this.z = h.z; this.deep = 0; this.was = h.move; this.top = 0; }
    this.shown = null; if (w.run || w.past || w.night || w.sunk || w.rise || w.stretch && !FIRST.has(w.place) || w.ruin || w.mill || w.waif.once || w.waif.beyond || w.keeper?.free || w.scene || w.over || (w.den || w.raft || w.lift || w.market) && w.quiet || h.hp <= 0) { this.x = h.x; this.z = h.z; return false; }
    // what he does, whether he was asked for it or not
    if (Math.abs(h.x - this.x) > 90) learn('walk'); this.deep += Math.abs(h.z - this.z); this.z = h.z; if (this.deep > 30 && !w.land) learn('depth');
    if (h.move !== this.was) { if (CUT.test(h.move) && ++this.cuts >= CUTS) learn('cut'); if (h.move === 'roll') learn('roll'); if (h.move === 'block') learn('guard'); if ((h.move === 'slam' || h.move === 'haul3' && this.was === 'haul1') && HELD.test(this.was)) learn('heavy'); this.was = h.move; }
    if (w.owed.times > 1) learn('back'); if (w.two.times) learn('turn'); if (w.mount.times > 1) learn('mount');
    if (w.great) learn('rage'); if (w.market?.hoard.held) learn('firm'); if (w.heel?.firm) learn('lean'); if (w.lent.calls) learn('lent'); if (h.y > 40 && w.land && h.vy > 0) learn('leap');
    if (w.land) { // a short press is half a leap: only whoever has fallen short is told to hold it
      if (h.y > 0) this.top = Math.max(this.top, h.y); else if (this.top) { const [a, b] = w.land.reach(h.x, h.at!); if (this.top < SHORT && this.top > 14 && (h.face > 0 ? b - h.x : h.x - a) < 30) this.short++; this.top = 0; }
      if (h.y > LONG && h.vy > 0) learn('long'); if (w.beats.some(b => b.k === 'own' && b.what === 'splash' && b.n === 3)) this.short++;
    }
    if (h.y > 12 && (w.heel?.casks.some(c => c.v > 0 && Math.abs(c.x - h.x) < 40) || w.rings.some(r => Math.abs(Math.abs(h.x - r.x) - r.r) < 40))) learn('leap'); this.clangs += w.beats.filter(b => b.k === 'cue' && b.name === 'dclang').length;
    if (HELPLESS.test(h.move) || w.great) return this.learned.length > before;
    // what he needs next. How he gets onto whoever staggers is shown over its back every time (view.ts); at first there is more time for it
    if (w.mount.on) return this.learned.length > before; if (!this.knows('mount') && w.mount.ready(w)) { w.slow = Math.max(w.slow, 2); if ((this.seen.mount = (this.seen.mount ?? 0) + 3) > PATIENCE) learn('mount'); return this.learned.length > before; }
    const foes = w.foes().filter(f => !f.meek), near = foes.filter(f => Math.abs(f.x - h.x) < 120 && Math.abs(f.z - h.z) < 30), blow = near.map(f => ({ f, n: threat(f, w) })).filter(q => q.n).sort((a, b) => a.n!.wait - b.n!.wait)[0], ring = w.rings.find(r => !r.spent && Math.abs(h.x - r.x) - r.r > 0 && Math.abs(h.x - r.x) - r.r < 70);
    const ask = (of: Lesson, keys: readonly string[], now = false, how?: Shown['how'], thing?: string) => { if (this.shown || this.knows(of)) return; this.shown = { of, keys, now, how, thing }; if (now) w.slow = Math.max(w.slow, 2); if ((this.seen[of] = (this.seen[of] ?? 0) + (now ? 3 : 1)) > PATIENCE) learn(of); };
    if (w.market?.hoard.calls) ask('firm', ['shield'], false, 'hold'); if (w.heel?.comes(w) && !/^(guard|hold|block)$/.test(h.move)) ask('leap', ['leap'], true); if (w.heel?.calls) ask('lean', ['shield'], false, 'hold'); if (ring) ask('leap', ['leap'], true); if (w.rage >= 100 && foes.length && w.knows('great')) ask('rage', ['flame'], false);
    if (blow && blow.n!.wait <= CLOSE && blow.n!.help !== 'jump') { if (!this.knows('roll') || blow.n!.help === 'roll') ask('roll', ['shield', blow.f.x > h.x ? 'on' : 'off'], true); else if ((blow.f.x - h.x) * h.face > 0) { if (!w.land) ask('guard', ['shield'], true, 'hold'); else if (blow.n!.wait <= MEET) ask('guard', ['shield'], true); } }
    if (w.lent.may(w) && w.rage >= w.lent.price && near.some(f => f.hp > 20) && h.y <= 0 && !(w.rage >= 100 && w.knows('great'))) ask('lent', ['flame'], false, undefined, LENT[w.lent.loan!].sign);
    if (this.clangs >= CLANGS && w.knows('heavy') && near.some(f => f.who === 'bearer')) ask('heavy', ['blade'], false, 'hold');
    if (near.length && w.owed.left > 2) ask('back', ['blade'], false, 'mash', 'i_heart'); if (w.two.spare && !w.two.rest && near.length && w.locked && this.knows('cut')) ask('turn', ['turn'], w.two.hit < 16, undefined, ARMED[w.two.spare]);
    if (near.length && (w.locked || w.land)) ask('cut', ['blade'], false, 'mash'); if (!foes.length || !near.length) { ask('walk', ['on']); if (this.knows('walk') && !w.land && !(w.surf && w.quiet)) ask('depth', ['up', 'down']); }
    if (w.land && h.y <= 0 && !h.grip && !(w.surf && !w.surf.taken)) { const [a, b] = w.land.reach(h.x, h.at!), edge = h.face > 0 ? b - h.x : h.x - a; if (edge < 46) { if (this.short) ask('long', ['leap'], false, 'hold'); ask('leap', ['leap']); } }
    return this.learned.length > before;
  }
}
