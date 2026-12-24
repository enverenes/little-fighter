// Nobody who fights is ever lost: whoever stands behind something tall, or he himself behind somebody large, can still be seen as a line that shows through it. His is cold, theirs is warm.
import { FINE } from './ink';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top, HIS = '#d9ecff', THEIRS = '#ffb08a';
/** How fast such a line comes and goes, and how bright it gets. */
const LINE = { eases: .14, his: .82, theirs: .6 } as const;
/** From this height on something hides somebody, and so much of him has to be behind it. In units. */
const TALL = 34, HALF = .34;
interface Box { l: number; r: number; t: number; b: number }

export class Through {
  private readonly seen = new Map<number, number>();
  constructor(private v: View) {}
  fresh() { this.seen.clear(); }
  /** Where a picture of somebody is on the street. */
  private box(a: Actor, pic: string): Box | null {
    const f = this.v.box(a.who, pic); if (!f) return null; const flip = this.v.turned(a), l = (flip ? f[4] - f[2] : -f[4]) / FINE, y = TOP + a.z - a.y - f[5] / FINE; return { l: a.x + l, r: a.x + l + f[2] / FINE, t: y, b: y + f[3] / FINE };
  }
  /** How much of him is behind it. */
  private under(b: Box, o: Box) { const w = Math.min(b.r, o.r) - Math.max(b.l, o.l), h = Math.min(b.b, o.b) - Math.max(b.t, o.t); return w > 0 && h > 0 ? w * h / ((b.r - b.l) * (b.b - b.t)) : 0; }
  private hidden(w: World, a: Actor, b: Box): boolean {
    const x = (b.l + b.r) / 2, core = { l: a.x - 11, r: a.x + 11, t: b.t, b: b.b };
    if (w.yard) for (const t of w.yard.things) { if (!t.pic || t.back || t.hangs || t.z <= a.z || t.y > 20) continue; const f = this.v.frames.props[t.pic]; if (!f || f[3] / FINE < TALL) continue; const y = TOP + t.z - t.y; if (this.under(core, { l: t.x - f[2] / 4 + 5, r: t.x + f[2] / 4 - 5, t: y - f[3] / 2 + 8, b: y }) > HALF) return true; }
    if (w.stand) for (const c of w.stand.clumps) if (!c.cut && c.z > a.z + 1 && Math.abs(c.x - x) < 46) return true;
    if (a.who === 'hero') for (const o of w.actors) { if (o.z + o.id * .001 <= a.z + 7 || o.hp <= 0 || o.move === 'dying' || w.now(o).gone) continue; const p = this.box(o, w.now(o).pic); if (p && this.under(core, { l: p.l + (p.r - p.l) * .22, r: p.r - (p.r - p.l) * .22, t: p.t + 6, b: p.b }) > HALF) return true; }
    return false;
  }
  over(w: World, cam: number) {
    const v = this.v, c = v.g; for (const a of w.actors) {
      const s = w.now(a), was = this.seen.get(a.id) ?? 0, b = s.gone ? null : this.box(a, s.pic), on = !!b && a.hp > 0 && !w.scene && a.move !== 'lurk' && a.move !== 'dying' && Math.abs(a.x - cam - 320) < 380 && !v.unseen(w, a) && this.hidden(w, a, b), k = was + ((on ? 1 : 0) - was) * LINE.eases;
      if (k < .03) { this.seen.delete(a.id); continue; } this.seen.set(a.id, k); if (!b) continue; c.globalAlpha = Math.round(k * 5) / 5 * (a.who === 'hero' ? LINE.his : LINE.theirs); v.lined(a, v.shows(a, w), a.x - cam, TOP + a.z - a.y, a.who === 'hero' ? HIS : THEIRS); c.globalAlpha = 1;
    }
  }
}
