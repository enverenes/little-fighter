// Somebody large does not flinch when he is struck, but one has to see that the blow went in: his whole body gives way and comes back in steps, and if he was only standing or walking he bends over it for a moment, as far as somebody has drawn that way: nobody snaps from one picture into another. Only the pictures know of it, never the rules.
import { isSmall, MOVES } from './moves';
import type { Actor, World } from './world';

/** How far he gives way, in units: one number for each tick after the blow has let go of both of them. */
const AWAY = [4.5, 4, 3.5, 2.5, 2, 1, .5] as const;
/** So far he bends over it on the way to how he looks when he is really struck down, and for so many ticks after the blow he stays there; and in so many he straightens up again. */
const BENDS = .5, BENT = 2, RISES = 7;
/** The great shadow is many times as large as they are: its cuts throw them so far, and they come back in so many ticks, while everything else stands still. */
const THROWS = 15, BACK = 21;
interface Jolt { dir: number; t: number; part: number; flash: number; great: boolean }

export class Jolts {
  private readonly all = new Map<number, Jolt>();
  fresh() { this.all.clear(); }
  tick(w: World) {
    for (const a of w.actors) {
      if (a.who === 'hero' || isSmall(a.who)) continue; const j = this.all.get(a.id); if (a.flash > 3 && a.flash > (j?.flash ?? 0)) this.all.set(a.id, { dir: Math.sign(a.x - w.hero.x) || w.hero.face, t: 0, part: a.flash > 4 ? 1 : .55, flash: a.flash, great: w.great?.kind === 'shade' });
      else if (j) { j.flash = a.flash; if ((j.great || a.freeze <= 1) && ++j.t > (j.great ? BACK : BENT + RISES)) this.all.delete(a.id); }
    }
  }
  /** How far beside his place he is drawn. */
  x(a: Actor) { const j = this.all.get(a.id); return j && a.hp > 0 ? Math.round((j.great ? THROWS * (1 - j.t / BACK) ** 1.6 : (AWAY[j.t] ?? 0) * j.part) * 2) / 2 * j.dir : 0; }
  /** The picture he bends in, as long as he was not about to do something worse. `bends`: the drawing so far along the way from how he stands to how he is when he is struck down (0 to 1). */
  pic(a: Actor, bends: (a: Actor, to: string, p: number) => string | null): string | null {
    const j = this.all.get(a.id); if (!j || a.hp <= 0) return null; const m = MOVES[a.who], d = m[a.move]; if (!d?.loop || a.move === 'hurt' || !m.hurt || d.steps.some(s => s.hit || s.safe)) return null;
    return bends(a, m.hurt.steps[0].pic, BENDS * j.part * (1 - Math.max(0, j.t - BENT) / ((j.great ? BACK - BENT : RISES) + 1)));
  }
}
