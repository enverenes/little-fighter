// What he has paid with lies down there. In the second half of the last fight it can be seen: an evening, upside down in the water, and he in it as he was, with a stick for a sword.
// Opposite him stands somebody with a smaller stick. She does whatever he does, a little later, as she always did (eve.ts), and what she does down there the great hand does up here, because it is hers.
// So nobody can win this. What he can do is what he did that evening when her mother called: lay it down. What it looks like is in brine.ts.
import { LATE } from './eve';
import { MOVES, type Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** Where she stays, how fast she gets there, and how many ticks before her stick the hand is on its way: they come down together. */
const APART = 62, SWIFT = 2.3, RISE = 9;
/** Everything of his that has an edge is a cut to her. */
const CUT = /^(cut|quick|slam|dash|stab|dive|skim|toss|knell|throw|graze|flit|hail|air|haul|yank|heave|recall)/;
/** For so many ticks after his own blow two blades still meet, and so many ticks belong to one meeting. */
const MEETS = 9, ONCE = 14;
/** She laughs, but not every time: so many ticks lie between. And so often she has to have copied him, or so long they have to have stood there, before he can lay it down: who hasn't seen what she does doesn't know what he does. */
const FUN = 250, KNOWS = { deeds: 3, ticks: 960 } as const;
/** How long he takes to lay his stick down, when she does it too, and how long she takes. */
const LAYS = 34, HERS = [51, 77, 103] as const;
/** For how long she only looks at him after he has hurt her. */
const SAD = 104;
/** How high she hops, and for how long. */
const HOP = { ticks: 30, high: 22 } as const;
/** How far to the front he stands at most, so that all of him has room in the water: in a fight, and when somebody only looks on. */
const ROOM = { fight: 32, scene: 11 } as const;
type Does = 'cut' | 'crouch' | 'guard';

export class Once {
  /** How much of that evening can be seen, 0 to 1. It comes by itself once it has begun. */
  warm = 0; begun = false;
  /** She, as she was. Only the water shows her. `up`: how high she is in the air. */
  readonly girl: Actor; up = 0;
  /** How often stick has met stick. For how many ticks his has been lying there, -1 before that, and since when they hold each other. */
  met = 0; down = -1; held = -1; private deeds = 0; private stood = 0; private fun = -FUN;
  private echo: { at: number; does: Does; rises: boolean }[] = []; private was = ''; private age = 0; private cuts = 0; private last = -99; private hop = -1; private runs = false; private sad = 0; private asked = 0; private asks = -9999; private calls = 0; private tumbles = 0;

  constructor(w: World) { this.girl = w.person('girl', w.hero.x + 330, w.hero.z, -1, 100); }

  get known() { return this.deeds >= KNOWS.deeds || this.stood > KNOWS.ticks; }
  /** Who hears it every few seconds doesn't hear it any more. */
  private again(w: World) { if (this.calls > 2 || w.tick - this.asks < 840) return; this.asks = w.tick; this.calls++; w.voice('girl_again', true); }
  /** One tick, whether they fight or not. */
  tick(w: World) {
    const h = w.hero, g = this.girl; if (this.begun && this.warm < 1) this.warm = Math.min(1, this.warm + .007); if (!this.begun) return; const room = w.scene || w.waif.bare >= 0 ? ROOM.scene : ROOM.fight; if (h.z > room) h.z -= Math.min(h.z - room, .9); g.z = h.z;
    if (this.hop >= 0) { const u = ++this.hop / HOP.ticks; this.up = HOP.high * 4 * u * (1 - u); if (u >= 1) { this.hop = -1; this.up = 0; w.set(g, 'land'); } }
    if (this.down >= 0) this.lies(w, h, g); else if (w.scene) this.comes(w, h, g); else { this.stood++; this.watches(w, h); this.copies(w, h, g); }
    if (this.held < 0) w.moves(g); else this.held++;
  }
  /** She runs up to him out of the evening, and hers is in her hand already. */
  private comes(w: World, h: Actor, g: Actor) {
    const d = h.x + (g.x > h.x ? 1 : -1) * APART - g.x; if (Math.abs(d) > 4) { g.face = d > 0 ? 1 : -1; g.x += within(d, 2.9); w.set(g, 'run'); } else if (g.move === 'run') { this.turns(h); w.set(g, 'cheer'); this.again(w); }
  }
  private turns(h: Actor) { this.girl.face = h.x > this.girl.x ? 1 : -1; }

  /* ---------- the old game ---------- */
  /** What he has just begun. */
  private watches(w: World, h: Actor) {
    const now = h.step * 1000 + h.t, fresh = h.move !== this.was || now < this.age; this.was = h.move; this.age = now; if (!fresh) return;
    const does: Does | null = CUT.test(h.move) ? 'cut' : h.move === 'crouch' ? 'crouch' : h.move === 'guard' ? 'guard' : null; if (does) this.echo.push({ at: w.tick + LATE, does, rises: false });
  }
  private copies(w: World, h: Actor, g: Actor) {
    if (this.sad > 0) { this.echo = []; if (--this.sad === 18) w.set(g, 'take'); if (!this.sad && this.asked++ < 2) this.again(w); return; }
    const a = w.child!; for (const e of this.echo) if (!e.rises && w.tick >= e.at - RISE) { e.rises = true; this.hand(w, a, h, e.does); }
    if (a.move === 'ward' && !/^(guard|hold|block)$/.test(h.move)) w.set(a, 'dip');
    const busy = this.hop >= 0 || /^(cut|back)$/.test(g.move) && g.step * 6 + g.t < 11 || g.move === 'pushed' && g.t < 14;
    while (this.echo.length && this.echo[0].at <= w.tick) { const e = this.echo.shift()!; if (busy) continue; this.deeds++; this.turns(h); if (e.does === 'crouch') { this.hop = 0; w.set(g, 'rise'); } else { g.move = ''; w.set(g, e.does === 'cut' ? this.cuts++ % 2 ? 'back' : 'cut' : 'guard'); } }
    if (busy || !/^(idle|run|guard)$/.test(g.move)) return; if (g.move === 'guard') { if (/^(guard|hold|block|lower)$/.test(h.move)) return; w.set(g, 'idle'); }
    // she stays where his can just reach hers, on the side on which there is more water
    const side = g.x >= h.x ? 1 : -1, to = h.x + side * APART, d = to - g.x; if (to < 30 || to > w.wide - 30) { g.x += within(h.x - side * APART - g.x, SWIFT * 2); w.set(g, 'run'); return; }
    if (Math.abs(d) > (g.move === 'run' ? 2 : 12)) { g.x += within(d, Math.min(SWIFT, .5 + Math.abs(d) * .05)); if (Math.abs(d) > 40) g.face = d > 0 ? 1 : -1; else this.turns(h); w.set(g, 'run'); return; }
    this.turns(h); w.set(g, 'idle');
  }
  /** The same up here, and it is as big as a house. */
  private hand(w: World, a: Actor, h: Actor, does: Does) {
    if (/^(hurt|tremble)$/.test(a.move)) return; const g = this.girl, dir = h.x > g.x ? 1 : -1; a.x = g.x + dir * 8; a.z = g.z; a.y = 0; a.face = dir; a.poise = 0; a.struck = [];
    if (does === 'cut') { if (a.move === 'again' && a.step > 2) { w.stepTo(a, 1); a.t = -3; } else if (a.move !== 'again') { a.move = ''; w.set(a, 'again'); } return; }
    if (a.move === 'again') return; a.move = ''; w.set(a, does === 'crouch' ? 'hop' : 'ward');
  }
  /** Something has cut her. She doesn't cry. She stands there with nothing in her hand, and looks at him; and after a while she picks it up again. */
  hurts(w: World) { if (this.down >= 0 || this.sad > 0) return; this.echo = []; this.hop = -1; this.up = 0; this.sad = SAD; this.turns(w.hero); w.set(this.girl, 'stand'); }
  /** Stick on stick: his blade is on its way or before him, and so is hers. Then nobody is hurt. Says whether that is what happened. */
  meets(w: World, b: Actor, by: Actor, hit: Hit): boolean {
    const h = w.hero, a = w.child!, facing = (a.x - h.x) * h.face >= -6; if (a.move !== 'again' || this.sad > 0) return false; if (b === a && (hit.breaks || a.step < 2 || a.step > 4)) return false; if (w.tick - this.last < ONCE) return true; // what he does with all his strength breaks through, and it hurts her
    if (b !== a) { const guard = /^(guard|hold|block)$/.test(h.move); if (!facing || !guard && !this.swings(h)) return false; }
    this.last = w.tick; this.met++; const x = (h.x + a.x) / 2; by.freeze = Math.max(by.freeze, 4); b.freeze = Math.max(b.freeze, 4); w.cue('clack', x); w.shake(1.5); w.kick(h.face, 1.4); w.say({ k: 'spark', x, z: h.z, y: 28, dir: h.face, kind: 'wood', big: true });
    if (w.tick - this.fun > FUN) { this.fun = w.tick; if (this.hop < 0 && this.tumbles++ % 2 === 0) { this.turns(h); w.set(this.girl, 'pushed'); } } if (b === a) w.stepTo(a, 2); return true; // thrown up again, and it comes down again
  }
  /** Is his blade still out? */
  private swings(h: Actor) { if (!CUT.test(h.move)) return false; const s = MOVES.hero[h.move].steps; let t = h.t, last = 0, at = 0; s.forEach((q, i) => { if (i < h.step) t += q.ticks; at += q.ticks; if (q.hit) last = at; }); return t <= last + MEETS; }

  /* ---------- his lies on the ground ---------- */
  lays(w: World) { this.down = 0; this.echo = []; this.hop = -1; this.up = 0; w.set(this.girl, 'idle'); }
  /** She looks at it, and lays hers down as well, as she does everything. Then she waits. */
  private lies(w: World, h: Actor, g: Actor) {
    const t = ++this.down; if (t === HERS[0]) { this.turns(h); w.set(g, 'lay'); } if (t === HERS[2]) w.set(g, 'stand');
    if (!this.runs) return; const d = h.x + (g.x > h.x ? 1 : -1) * 14 - g.x; this.turns(h); if (Math.abs(d) > 3) { g.x += within(d, 2.4); w.set(g, 'fly'); } else if (this.held < 0) this.held = 0;
  }
  /** Into his arms. */
  run() { this.runs = true; }
  /** Where the two sticks lie, once they do. */
  get lying(): readonly [name: 'stick' | 'twig', x: number, face: number][] { const h = this.hers > this.his ? 1 : -1, out: [('stick' | 'twig'), number, number][] = []; if (this.down > LAYS) out.push(['stick', this.his + 22 * h, h]); if (this.down > HERS[1]) out.push(['twig', this.hers - 13 * h, -h]); return out; }
  private his = 0; private hers = 0;
  /** Where that was. */
  marks(x: number) { this.his = x; this.hers = this.girl.x; }

  /** What comes after a move of hers. */
  after(w: World, g: Actor) { if (g.move === 'lay') { w.set(g, 'empty'); return; } w.set(g, this.down > HERS[2] ? 'stand' : 'idle'); }
  /** Which picture shows him, down there. He does with a stick what he does up here with everything he has. */
  him(w: World, time: number): string {
    const h = w.hero, m = h.move, laid = w.waif.laid; if (this.down >= 0) return this.down < LAYS ? 'db9' : this.runs ? 'db11' : 'db10'; if (m === 'lays') return laid > 24 ? 'db9' : 'da0';
    if (h.y > 0) return 'db7'; if (/^(crouch|land|roll|floor|hurt|struck)/.test(m)) return 'db6'; if (/^(guard|hold|block|endure)$/.test(m)) return 'db8'; if (/^(walk|run|wade)$/.test(m)) return 'ds' + ((Math.floor(h.x * h.face / 4.25) % 12 + 12) % 12);
    if (CUT.test(m)) { const s = MOVES.hero[m].steps, first = s.findIndex(q => q.hit), last = s.length - 1 - [...s].reverse().findIndex(q => q.hit); return first < 0 ? 'da9' : h.step < first ? 'da8' : h.step <= last ? 'da9' : w.beat(h) <= (s[last].beat ?? last) + 3 ? 'da10' : 'da11'; }
    return time % 128 < 70 ? 'da0' : 'da1';
  }
}
