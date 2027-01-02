// Where the water goes over his chest he swims: to every side, slowly, and only as long as he has breath. Out of the water he leaps, or his hands find an edge, and he is on his feet again.
// Where the water is and how high it stands says each place for itself (cistern.ts). What it looks like is in murk.ts.
import { CELL, FLUNG } from './land';
import type { Actor, Pad, World } from './world';

/** Water that lies together: from where to where, in fields, and how high it stands there, in units. That may change. */
export interface Pool { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number; top: number }
/** How fast he swims, along and up, how soon he does what he is told, what a kick with everything he has is worth, how long he needs until the next one, and what it takes out of him. */
export const STROKE = { along: 2, up: 1.75, soft: .1, dart: 6, rest: 30, price: 4, leap: 7.6 } as const;
/** How much air he has, how much every tick takes, what a dead man's last breath gives, what every tick without any costs him, and how fast he fills his chest. Calm, rough, wild. */
export const AIR = { most: 100, takes: [.088, .105, .12], gives: [58, 50, 46], drowns: [.13, .19, .22], fills: 2.6 } as const;
/** From his feet: so deep he has to stand before he swims, so far under the skin of the water his feet are when he floats, so near under it he still gets air, and the room he takes up: from, how tall, how wide to either side. */
export const BODY = { deep: 34, floats: 40, mouth: 52, low: 12, tall: 32, half: 13 } as const;
/** So far beside his way a corner may stand: he slides round it. */
const SLIDES = [7, 14, 22, 30] as const;
/** What he does in the water. Everything else ends there. */
const SWIMS = /^(swims|treads|kicks|scythe|sinks)$/, STRUCK = /^(hurt|thrown|floor|dying|sinks)$/;

export class Swim {
  /** He is in the water; his mouth is over it. */
  on = false; breathes = true; air: number = AIR.most; /** How he lies in it: up is more than nothing. */ lean = 0;
  /** So long nothing can hurt him, and so long until he can kick again. */ soft = 0; private rest = 0; private lifts = 0; /** How long he has been in it, and out of it. */ t = 0; dry = 99; /** So long the water has carried him whom something flung into it: then it lets him go. */ private spun = 0;
  /** Somebody holds him: he doesn't get away by swimming. */ held = false;
  constructor(readonly pools: readonly Pool[]) {}
  /** How high the water stands over that point. Nothing: there is none. */
  top(x: number, y: number): number | null { const p = this.pools.find(q => x >= q.x0 * CELL && x < q.x1 * CELL && y >= q.y0 * CELL - 1 && y < q.y1 * CELL); return p && y < p.top ? p.top : null; }

  /** One tick of him. Says whether he was in the water: then nothing else moves him. */
  leads(w: World, a: Actor, p: Pad): boolean {
    const l = w.land!, feet = a.at! + a.y; if (this.soft > 0) this.soft--; if (this.rest > 0) this.rest--;
    if (!this.on) {
      this.dry++; this.lean = 0; this.air = Math.min(AIR.most, this.air + AIR.fills); this.breathes = true; const top = this.top(a.x, feet + 6); if (top === null || feet + BODY.deep > top || a.hook || a.grip || a.vy > .5 || this.lifts > 0 && this.lifts-- > 0) return false;
      this.on = true; this.t = 0; const fast = Math.max(0, -a.vy); a.vy = -Math.min(3.4, fast * .5); a.vx *= .6; a.falls = 0; a.off = 0; w.cue(fast > 3 ? 'seaplunge' : 'plop', a.x, 1.1, fast > 3 ? .8 : .7); w.say({ k: 'own', what: 'splash', x: a.x, z: -top, y: 0, n: fast > 3 ? 3 : 1 }); if (a.hp > 0) w.set(a, 'treads');
    }
    this.t++; this.spun = a.move === 'thrown' ? this.spun + 1 : 0; if (this.spun > 26) { this.spun = 0; if (a.hp > 0) w.set(a, 'treads'); else { a.hp = 0; w.set(a, 'dying'); } } const top = this.top(a.x, feet + 6) ?? this.top(a.x, feet - 12); if (top === null) { this.leaves(w, a, a.vy > 0 ? 'rise' : 'drop'); return false; }
    const struck = STRUCK.test(a.move), now = w.now(a), busy = struck || !SWIMS.test(a.move) ? struck : (a.move === 'kicks' || a.move === 'scythe') && !now.free; if (!struck && !SWIMS.test(a.move)) w.set(a, 'treads');
    let dx = p.x, dy = -p.z; const far = Math.hypot(dx, dy); if (far > 1) { dx /= far; dy /= far; } const go = far > .16 && !struck && !this.held, weak = this.air <= 0 ? .75 : 1, near = feet > top - BODY.floats - 12;
    if (!struck && !this.held && !busy) {
      if (near && w.take('jump')) { a.y = Math.max(a.y, .1); if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; w.say({ k: 'own', what: 'splash', x: a.x, z: -top, y: 0, n: 1 }); this.leaves(w, a, 'rise'); a.vy = STROKE.leap; a.vx = p.x * 2.55; a.off = 99; w.cue('plop', a.x, 1.3, .6); return true; }
      if ((w.take('guard') || w.take('jump')) && this.rest <= 0) { const ux = go ? dx : a.face, uy = go ? dy : 0; if (Math.abs(ux) > .2) a.face = ux > 0 ? 1 : -1; a.vx = ux * STROKE.dart * weak; a.vy = uy * STROKE.dart * .85 * weak; this.rest = STROKE.rest; this.air = Math.max(0, this.air - STROKE.price); w.set(a, 'kicks'); }
      else if (w.take('attack')) { if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; a.vx += a.face * 1.2; w.set(a, 'scythe'); }
    }
    const steers = struck || this.held ? 0 : a.move === 'kicks' && !now.free ? 0 : a.move === 'scythe' && !now.free ? .5 : 1, soft = struck || a.move === 'kicks' ? .05 : STROKE.soft;
    a.vx += (dx * STROKE.along * weak * steers - a.vx) * soft; a.vy += ((go ? dy * STROKE.up * weak * steers : near ? .5 : -.1) - a.vy) * soft; if (a.move === 'dying') a.vy += (-.35 - a.vy) * .05;
    this.goes(w, a, top, go ? dx : 0, go ? dy : 0); if (!this.on) return true; if (!busy && !struck && (a.move !== 'kicks' && a.move !== 'scythe' || a.move === 'kicks' && w.now(a).free && go /* the arm with the sword comes back while he is swimming on already */)) { if (go && Math.abs(dx) > .2) a.face = dx > 0 ? 1 : -1; const still = !go || this.breathes && dy > -.2 && Math.abs(dx) < .2; w.set(a, still ? 'treads' : 'swims'); }
    const v = Math.hypot(a.vx, a.vy), want = v > .5 && /^(swims|kicks|scythe)$/.test(a.move) ? Math.atan2(a.vy, Math.max(.5, Math.abs(a.vx))) * Math.min(1, v / 1.4) : 0; this.lean += (Math.max(-1.2, Math.min(1.2, want)) - this.lean) * .14;
    this.breath(w, a, top); return true;
  }
  /** His way, as far as no stone stands there. Where the water gets shallow he is on his feet again, and at its skin his hands look for an edge. */
  private goes(w: World, a: Actor, top: number, dx: number, dy: number) {
    const l = w.land!, free = (x: number, y: number) => !l.blocked(x, y + BODY.low, BODY.half, BODY.tall); let x = a.x, y = a.at! + a.y;
    for (const [ux, uy] of [[a.vx, 0], [0, a.vy]]) { const n = Math.ceil(Math.max(Math.abs(ux), Math.abs(uy))); for (let i = 0; i < n; i++) if (free(x + ux / n, y + uy / n)) { x += ux / n; y += uy / n; } else { const past = [1, -1].find(s => s * (ux ? dy : dx) > -.2 && (ux ? free(x, y + s) && SLIDES.some(d => free(x + ux / n, y + s * d)) : free(x + s, y) && SLIDES.some(d => free(x + s * d, y + uy / n)))); if (past && !STRUCK.test(a.move)) { if (ux) { y += past; a.vy = 0; } else { x += past * 1.6; a.vx = 0; } } else { if (ux) a.vx = 0; else a.vy = 0; break; } } }
    if (!free(x, y)) { const out = [2, 4, 7, 11, 16, 22].flatMap(n => [[n, 0], [-n, 0], [0, n], [0, -n]]).find(([u, v]) => free(x + u, y + v)); if (out) { x += out[0]; y += out[1]; } }
    const met = Math.abs(x - a.x) < .3; const high = top - BODY.floats; if (y > high) { y = Math.max(high, y - 2.4); a.vy = Math.min(a.vy, 0); }
    const at = l.under(x, y + 1); if (y < at) y = at; a.x = a.lx = x; a.at = at; a.y = Math.max(0, y - at); a.z = -at; if (a.hp <= 0) return;
    if (top - at < BODY.deep && a.y < 3) { this.leaves(w, a, 'land'); l.stands(a, x, at); return; }
    if (y > high - 6 && met && !this.held && !STRUCK.test(a.move) && Math.abs(w.held.x) > .3) { const s = w.held.x > 0 ? 1 : -1, on = l.under(x + s * 22, y + 62); if (on > y + 8 && on < y + 56 && top - on < BODY.deep && !l.blocked(x + s * 22, on, 9, 50)) { a.face = s; this.lifts = 12; a.y = Math.max(a.y, .1); this.leaves(w, a, 'rise'); a.vy = Math.sqrt(.76 * (on - y + 16)); a.vx = s * 2; a.off = FLUNG; w.cue('plop', a.x, 1.2, .6); w.say({ k: 'own', what: 'splash', x: a.x, z: -top, y: 0, n: 1 }); return; } }
    if (y > high - 6 && !this.held && !STRUCK.test(a.move) && (w.held.x * a.face > .3 || w.held.z < -.4) && l.finds(a)) { this.lifts = 5; this.leaves(w, a, 'float'); a.vx = a.vy = 0; a.y = Math.max(a.y, .1); }
  }
  /** He is out of it. */
  leaves(w: World, a: Actor, move: string) { this.on = false; this.dry = 0; this.held = false; this.lean = 0; if (a.hp > 0) w.set(a, move); }
  /** In and out. When nothing is left the water comes in. */
  private breath(w: World, a: Actor, top: number) {
    if (this.airs(a, top)) { if (!this.breathes && this.air < 70) w.cue('seagasp', a.x, 1, .8); this.breathes = true; this.air = Math.min(AIR.most, this.air + AIR.fills); return; }
    this.breathes = false; if (a.hp <= 0) return; const had = this.air; this.air = Math.max(0, had - AIR.takes[w.hard] * (this.held ? 2 : 1)); if (had > 26 && this.air <= 26) w.cue('gurgle', a.x); if (this.air > 0) return;
    if (had > 0) { w.cue('seachoke', a.x); w.shake(3); } if ((a.hp -= AIR.drowns[w.hard]) <= 0) { a.hp = 0; w.set(a, 'dying'); w.slow = 20; }
  }
  /** More places where there is air besides the skin of the water: a bell, for one. */
  other: ((x: number, y: number) => boolean) | null = null;
  private airs(a: Actor, top: number) { const y = a.at! + a.y; return y + BODY.mouth > top || !!this.other?.(a.x + a.face * 6, y + 46); }
}
