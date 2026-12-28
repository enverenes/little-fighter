// How the prison thinks: the jailer who drags him about and opens doors, and the wretches who hold on to his legs. Their moves are in gaol.ts.
import { busy, lane, toward, turnTo, within } from './pace';
import type { Actor, World } from './world';

/** Presses it takes to shake them off, what every further pair of arms adds, and ticks after which they let go by themselves. */
const TUGS = 3, MORE = 2, HELD = 200;
/** No more doors open while so many of them are crawling about. */
const CROWD = 4;

/** Comes along the ground, slowly, and never stops coming. */
export function wretch(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z;
  if (a.move === 'cling') { if (h.move !== 'gripped') fling(w, a); else { a.x = h.x + a.side * 15; a.z = h.z + (a.id % 2 ? 2 : -2); a.face = a.side > 0 ? -1 : 1; } return; }
  if (a.move === 'lunge') {
    if (a.step === 0) { turnTo(a, h); a.z += within(dz, .6); } else if (a.step === 1) w.grip.catch(w, a);
    return;
  }
  if (a.move !== 'walk') return;
  const gap = Math.abs(h.x - a.x); turnTo(a, h);
  if (a.wait <= 0 && gap < 46 && Math.abs(dz) < 9 && h.y < 8 && w.actors.filter(o => o.move === 'lunge').length < 3) { w.set(a, 'lunge'); return; }
  toward(a, h.x - a.face * 24, h.z + (a.id % 3 - 1) * (gap > 90 ? 18 : 5), gap > 150 ? 1.35 : .86);
}
/** Its arms are shaken off, and it flies back along the street. */
function fling(w: World, a: Actor) { a.hp -= 5; a.y = .1; a.vy = 2.9; a.vx = a.side * 2.6; w.set(a, 'flung'); }

/** Keeps the length of his chain between them. */
export function jailer(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z;
  if (a.move === 'lash' && a.step === 0) { turnTo(a, h); a.z += within(dz, .7); return; }
  if (a.move !== 'walk') return;
  const gap = Math.abs(h.x - a.x), wall = a.x < w.cam + 46 || a.x > w.cam + 594; turnTo(a, h);
  if (a.wait <= 0 && gap > 22 && gap < 106 && Math.abs(dz) < 8 && h.y < 20 && busy(w) < 3) { w.set(a, 'lash'); return; }
  if (a.wait < 30 && a.poise < 2 && gap > 96 && w.rand() < .02 && w.actors.filter(o => o.who === 'wretch').length < CROWD) { a.poise++; w.set(a, 'call'); return; }
  toward(a, gap > 118 ? h.x - a.face * 100 : gap < 74 && !wall ? h.x - a.face * 104 : a.x, a.wait > 30 ? lane(a, h) : h.z, 1.15);
}
/** The keys have turned: two doors in the wall are open. */
export function doors(w: World, a: Actor) { if (w.land) { w.stretch?.keyed?.(w, a); return; } for (const s of [-1, 1]) w.drown(a.x + a.face * 30 + s * (58 + w.rand() * 30), 5 + w.rand() * 12, undefined, 'wretch'); }

/** Arms around his legs. */
export class Grip {
  /** Presses left until he is free, and how long they have had him. */
  tugs = 0; private held = 0;
  /** Does it get hold of him? A blade held in its way keeps it off, and nobody catches the air. */
  catch(w: World, a: Actor) {
    const h = w.hero, ahead = (h.x - a.x) * a.face; if (h.hp <= 0 || ahead < -8 || ahead > 40 || Math.abs(h.z - a.z) > 11 || h.y > 7 || w.now(h).safe || w.great) return;
    if ((a.x - h.x) * h.face >= 0 && /^(guard|hold|block)$/.test(h.move)) { w.set(h, 'block'); a.vx = -a.face * 4; a.move = ''; w.set(a, 'hurt'); w.shake(2); return; }
    a.side = a.x > h.x ? 1 : -1; a.vx = 0; w.set(a, 'cling'); w.shake(3);
    if (h.move === 'gripped') { this.tugs += MORE; return; } this.tugs = TUGS; this.held = 0; h.vx = 0; w.set(h, 'gripped');
  }
  /** He tears himself loose. Says whether he is out. */
  struggle(w: World, pull: boolean) {
    const h = w.hero, on = w.actors.filter(a => a.move === 'cling'); if (pull) { this.tugs--; w.cue('mtug', h.x, .8 + this.tugs * .06); w.shake(2); h.x += this.tugs % 2 ? 2 : -2; }
    if (++this.held % 36 === 0 && on.length) { h.hp = Math.max(1, h.hp - 2 * on.length); h.flash = 3; w.cue('body', h.x, 1.3); }
    if (on.length && this.tugs > 0 && this.held < HELD) return false; on.forEach(a => fling(w, a)); if (on.length) { w.cue('whirl', h.x); w.shake(4); } return true;
  }
}
