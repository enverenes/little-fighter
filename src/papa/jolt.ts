// Somebody large does not flinch when he is struck, but one has to see that the blow went in: his whole body gives way and comes back in steps, and if he was only standing or walking he bends over it for a moment. Only the pictures know of it, never the rules.
import { isSmall, MOVES } from './moves';
import type { Actor, World } from './world';

/** How far he gives way, in units: one number for each tick after the blow has let go of both of them. */
const AWAY = [4.5, 4, 3.5, 2.5, 2, 1, .5] as const;
/** For so many ticks after that he is still seen bent over it. */
const BENT = 5;
interface Jolt { dir: number; t: number; part: number; flash: number }

export class Jolts {
  private readonly all = new Map<number, Jolt>();
  fresh() { this.all.clear(); }
  tick(w: World) {
    for (const a of w.actors) {
      if (a.who === 'hero' || isSmall(a.who)) continue; const j = this.all.get(a.id); if (a.flash > 3 && a.flash > (j?.flash ?? 0)) this.all.set(a.id, { dir: Math.sign(a.x - w.hero.x) || w.hero.face, t: 0, part: a.flash > 4 ? 1 : .55, flash: a.flash });
      else if (j) { j.flash = a.flash; if (a.freeze <= 1 && ++j.t > AWAY.length) this.all.delete(a.id); }
    }
  }
  /** How far beside his place he is drawn. */
  x(a: Actor) { const j = this.all.get(a.id); return j && a.hp > 0 ? Math.round((AWAY[Math.min(j.t, AWAY.length - 1)] ?? 0) * j.part * 2) / 2 * j.dir : 0; }
  /** The picture he bends in, as long as he was not about to do something worse. */
  pic(a: Actor): string | null {
    const j = this.all.get(a.id); if (!j || j.t > BENT || a.hp <= 0) return null; const m = MOVES[a.who], d = m[a.move]; return d?.loop && a.move !== 'hurt' && m.hurt && !d.steps.some(s => s.hit || s.safe) ? m.hurt.steps[0].pic : null;
  }
}
