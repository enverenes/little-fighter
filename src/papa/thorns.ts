// Old iron: the spears of a broken fence, on the ground and out of the walls of the tower (belfry.ts). Nobody goes into them by himself. But whoever is thrown there hangs there, and that is worth more than ten cuts.
// They don't ask who it is: the man bleeds on them too. Only if he comes down on them with his blade first they throw him up again, higher than his own legs can.
import { isSmall } from './moves';
import { CELL, FLUNG, LEAP, type Land } from './land';
import type { Actor, World } from './world';

/** On the ground from x to x + w (way 0), or out of the wall at x, from y up to y + h, their points towards `way`. In units. */
export interface Thorn { readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly way: 0 | 1 | -1 }
const ground = (x: number, y: number): Thorn => ({ x: x * CELL, y: y * CELL, w: 66, h: 26, way: 0 }), wall = (x: number, y: number, way: 1 | -1): Thorn => ({ x: x * CELL, y: y * CELL, w: 28, h: 50, way });
/** On the pillar on the shore, under the lamp of the nave, at the foot of the shaft, behind the door-bearer on his ledge, behind the jailer under the wheel. */
export const THORNS: readonly Thorn[] = [wall(52, 5.4, -1), ground(94.4, 5), wall(146, 5.4, -1), wall(120, 33.4, 1), wall(120, 62.4, 1)];
/** What they take from him, how they throw him back, for how many ticks he doesn't rule himself then and for how many they leave him alone; how deep one has to come into them, on the ground and at a wall; how high they throw a blade that comes down on them. For how long somebody hangs there before he falls apart, and what that gives the man. */
const THORN = { dmg: 12, up: 6, off: 4.4, away: 2.6, numb: 16, rests: 36, low: 11, deep: 16, leaps: 8.4, hangs: 100, rage: 14 } as const;
/** Who has just been struck, and can't choose where he goes. */
const KNOCKED = /^(hurt|thrown|flung|open|floor|tumble|bound|reel|drag|pulled)$/;

export class Thorns {
  /** Those that something heavy has come down on. */ readonly bent = new Set<Thorn>();
  private rest = 0; constructor(readonly all: readonly Thorn[] = THORNS) {}
  /** Nobody sets his foot there of his own will. */
  readonly sharp = (x: number, at: number) => this.all.some(t => !this.bent.has(t) && (t.way ? (x - t.x) * t.way < THORN.deep + 11 && (x - t.x) * t.way > -4 && at < t.y + t.h && at + 40 > t.y : at === t.y && x > t.x - 5 && x < t.x + t.w + 5));
  /** Whether so much of somebody is in them that it goes through. */
  private meets(t: Thorn, a: Actor) { const feet = a.at! + a.y, d = (a.x - t.x) * t.way; return t.way ? d > -8 && d < 9 + THORN.deep && feet < t.y + t.h - 3 && feet + 44 > t.y : feet < t.y + THORN.low && feet > t.y - 10 && a.x > t.x + 2 && a.x < t.x + t.w - 2; }

  tick(w: World, l: Land) {
    const h = w.hero; if (this.rest > 0) this.rest--;
    for (const a of w.actors) {
      if (a.nailed) { this.hangs(w, l, a); continue; } if (a === h || a.hp <= 0 || a.gone || !isSmall(a.who)) continue;
      const t = this.all.find(q => !this.bent.has(q) && this.meets(q, a) && (!q.way || KNOCKED.test(a.move) && a.vx * q.way < .3)); if (t) this.takes(w, a, t);
    }
    if (h.hp <= 0 || this.rest || h.grip || h.hook || w.great || w.scene) return; const t = this.all.find(q => !this.bent.has(q) && this.meets(q, h)); if (t) this.bites(w, h, t);
  }
  /** It goes through him, and he stays there. */
  private takes(w: World, a: Actor, t: Thorn) {
    const feet = a.at! + a.y, dir = t.way ? -t.way : a.vx < 0 ? -1 : 1; if (!KNOCKED.test(a.move)) a.move = 'hurt'; // no door is in the way of iron that comes from behind
    a.hp = Math.min(a.hp, 1); w.hurt(a, { dmg: 60, from: 0, to: 0, depth: 0, push: 0, stop: 11, shake: 9, breaks: true }, w.hero, dir); a.hp = 0; a.daze = 0; a.plan = []; a.vx = a.vy = 0; if (t.way) a.face = t.way; a.move = ''; w.set(a, 'thrown'); w.stepTo(a, w.def(a).steps.length - 1);
    a.nailed = { t: 0, n: this.all.indexOf(t), x: t.way ? t.x + t.way * 21 : Math.max(t.x + 14, Math.min(t.x + t.w - 14, a.x)), y: t.way ? Math.max(t.y - 2, Math.min(t.y + t.h - 30, feet)) : t.y + 4 };
    w.cue('skewer', a.x); w.cue('xstick', a.x, .8, .8); w.rage = Math.min(100, w.rage + THORN.rage); w.say({ k: 'own', what: 'nailed', x: a.x, z: -feet, y: 22, n: this.all.indexOf(t) });
  }
  /** He slides a little further on to it, twitches, and hangs still. After a while nothing holds him together any more. */
  private hangs(w: World, l: Land, a: Actor) {
    const k = a.nailed!; if (a.freeze > 0) return; k.t++; const y = a.at! + a.y; a.x += (k.x - a.x) * .3; if (k.t > 14 && k.t < 60 && k.t % 21 < 6) a.x = Math.round(k.x) + (k.t >> 1 & 1); const to = y + (k.y - y) * .22; a.lx = a.x; a.at = l.under(a.x, to, 9); a.y = Math.max(.1, to - a.at); a.z = -a.at; a.vx = a.vy = 0;
    if (k.t < THORN.hangs - 10 && k.t % 17 === 5) w.say({ k: 'own', what: 'drips', x: a.x, z: -a.at, y: a.y + 10, n: k.n });
    if (k.t > THORN.hangs) { a.nailed = undefined; a.move = ''; w.set(a, 'dying'); }
  }
  private bites(w: World, h: Actor, t: Thorn) {
    const n = this.all.indexOf(t); if (!t.way && (h.move === 'plunge' || h.move === 'crash' && !h.step && h.t < 3)) { // steel on iron, however fast he has come down
      h.y = Math.max(h.y, t.y + 14 - h.at!); h.vy = THORN.leaps; h.vx = w.held.x * LEAP.run; h.off = FLUNG; h.freeze = Math.max(h.freeze, 6); w.flight.n = 0; this.rest = 10; w.set(h, 'rise'); w.kick(h.face, 3.4, 1); w.shake(4); w.cue('dclang', h.x, 1.2); w.cue('flip', h.x); w.say({ k: 'spark', x: h.x, z: -t.y, y: 18, dir: h.face, kind: 'iron', big: true }); w.say({ k: 'own', what: 'springs', x: h.x, z: -t.y, y: 18, n }); return;
    }
    const side = t.way || (h.x < t.x + t.w / 2 ? -1 : 1); if (/^(guard|hold|block)$/.test(h.move)) w.set(h, 'idle'); if (!w.hurt(h, { dmg: THORN.dmg, from: 0, to: 0, depth: 0, push: 0, stop: 7, shake: 6, breaks: true }, h, side)) return;
    this.rest = THORN.rests; w.cue('xstick', h.x, .9); w.say({ k: 'own', what: 'bites', x: h.x, z: -t.y, y: 14, n }); if (h.hp <= 0) return;
    h.y = Math.max(h.y, .1); h.vy = t.way ? THORN.off : THORN.up; h.vx = side * THORN.away; h.off = FLUNG; h.numb = THORN.numb; h.move = ''; w.set(h, 'rise');
  }
}
