// The boy from the cell next to his, where the ground has heights. He goes through holes no man gets through, and so he is always there already. Nobody down here looks at him: they have never learned to.
// Each place gives him one thing after another to do. When a blade is swung near him he makes himself small, and goes on when it is quiet. In the streets he is lad.ts.
import type { Actor, World } from './world';

/** What he does next: go there, do something for so many ticks, go into a hole and come out of another, leap somewhere, wait until something is so, or whatever that place wants. */
export type Deed = { to: number; v?: number } | { does: string; for: number; face?: 1 | -1 } | { into: number; x: number; at: number; face?: 1 | -1 } | { hops: number; at: number; for?: number } | { until: (w: World) => boolean; does?: string } | { act: (w: World) => void };
/** How fast he runs and walks. How near a blow makes him hide his face, and for how long. How long it takes him to be in a hole. */
const PACE = { run: 2.95, walk: 1.12 } as const, FEAR = { near: 74, lasts: 46 } as const, SLIPS = 16;

export class Urchin {
  readonly a: Actor; /** Nobody sees him just now. */ hidden = false; /** 0 to 1: how far he is in a hole. */ gone = 0;
  private deeds: Deed[] = []; private t = 0; private fear = 0; private from = { x: 0, at: 0 };
  constructor(private readonly w: World, x: number, at: number, face: 1 | -1 = 1) { this.a = w.person('boy', x, 0, face, 30); this.stands(x, at); w.set(this.a, 'idle'); }
  stands(x: number, at: number) { const a = this.a; a.x = a.lx = x; a.at = at; a.y = 0; a.z = -at; }
  /** One after the other. `now`: whatever he was about to do is forgotten. */
  then(...d: Deed[]) { this.deeds.push(...d); return this; }
  now(...d: Deed[]) { this.deeds = d; this.t = 0; this.hidden = false; this.gone = 0; return this; }
  get idle() { return !this.deeds.length; }
  /** Whether he is afraid just now. */ get afraid() { return this.fear > 0; }
  private next() { this.deeds.shift(); this.t = 0; }

  tick() {
    const w = this.w, a = this.a, h = w.hero, d = this.deeds[0]; w.moves(a);
    if (this.fear > 0) { if (--this.fear) return; w.set(a, 'idle'); }
    if (!this.hidden && !this.gone && a.y <= 0 && w.now(h).hit && Math.abs(h.x - a.x) < FEAR.near && Math.abs(h.at! + h.y - a.at!) < 50 && !(d && 'hops' in d)) { this.fear = FEAR.lasts; a.face = h.x > a.x ? 1 : -1; w.set(a, 'duck'); return; }
    if (!d) return; this.t++;
    if ('act' in d) { d.act(w); this.next(); return; }
    if ('until' in d) { if (d.until(w)) this.next(); else { if (d.does && a.move !== d.does) w.set(a, d.does); if (!this.hidden && Math.abs(h.x - a.x) > 8) a.face = h.x > a.x ? 1 : -1; } return; }
    if ('does' in d) { if (this.t === 1) { if (d.face) a.face = d.face; a.move = ''; w.set(a, d.does); } if (this.t >= d.for) { w.set(a, 'idle'); this.next(); } return; }
    if ('to' in d) { const v = d.v ?? PACE.run, by = d.to - a.x; if (Math.abs(by) <= v) { a.x = a.lx = d.to; w.set(a, 'idle'); this.next(); return; } a.face = by > 0 ? 1 : -1; a.x += a.face * v; a.lx = a.x; const f = w.land?.bend?.(a.x); if (f != null) { a.at = f; a.z = -f; } w.set(a, v > 2 ? 'run' : 'walk'); return; }
    if ('hops' in d) { const n = d.for ?? 26; if (this.t === 1) { this.from = { x: a.x, at: a.at! }; if (Math.abs(d.hops - a.x) > 2) a.face = d.hops > a.x ? 1 : -1; w.set(a, 'hop'); } const u = Math.min(1, this.t / n), at = this.from.at + (d.at - this.from.at) * u; a.x = a.lx = this.from.x + (d.hops - this.from.x) * u; a.at = at; a.z = -at; a.y = Math.sin(u * Math.PI) * 26; a.vy = 0; if (u >= 1) { a.y = 0; a.at = d.at; a.z = -d.at; w.set(a, 'idle'); w.cue('patter', a.x, 1, .6); this.next(); } return; }
    // through a hole: he is in it, and after a while he is somewhere else
    if (this.t === 1) { w.set(a, 'hide'); w.cue('cloth', a.x, 1.2); } this.gone = Math.min(1, this.t / SLIPS); if (this.t === SLIPS) this.hidden = true;
    if (this.t >= SLIPS + d.into) { this.stands(d.x, d.at); if (d.face) a.face = d.face; this.hidden = false; this.gone = 0; w.set(a, 'idle'); w.cue('patter', a.x, 1, .5); this.next(); }
  }
}
