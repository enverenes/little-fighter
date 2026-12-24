// How the drowned think, and the harpoon that flies between them and him. Their pictures and timing are in drowned.ts.
import { jailer, wretch } from './cells';
import { listener } from './ears';
import { mower, reaps } from './reaper';
import { husk, ladler } from './foundry';
import { echo, lurer } from './mirror';
import type { Hit, Small } from './moves';
import { busy, lane, toward, turnTo } from './pace';
import { shrike, warden } from './storm';
import type { Actor, World } from './world';

/** One tick of thought each. */
export const MINDS: Record<Small, (w: World, a: Actor) => void> = {
  /** Hangs back, comes in, tears at him with the hook. */
  fisher(w, a) {
    const h = w.hero; if (a.move !== 'walk') return;
    const gap = Math.abs(h.x - a.x), dz = h.z - a.z; turnTo(a, h);
    if (a.wait <= 0 && gap < 66 && gap > 10 && Math.abs(dz) < 10 && busy(w) < (w.wave > 0 ? 2 : 1)) { w.set(a, 'hook'); return; }
    const hang = a.wait > 0 ? 84 + a.id % 3 * 16 : 50; toward(a, h.x - a.face * hang, a.wait > 0 ? lane(a, h) : h.z, a.wait > 0 ? .7 : 1.3);
  },
  /** Runs around him in a wide circle, then sinks to the ground, and that is the only warning. */
  hound(w, a) {
    const h = w.hero, dz = h.z - a.z;
    if (a.move === 'spring') { turnTo(a, h); a.z += Math.sign(dz) * Math.min(.7, Math.abs(dz)); return; }
    if (a.move !== 'walk' && a.move !== 'stand') return;
    const gap = Math.abs(h.x - a.x); turnTo(a, h);
    if (a.wait <= 0 && gap > 62 && gap < 150 && Math.abs(dz) < 16 && busy(w) < 2) { w.set(a, 'spring'); return; }
    const far = 112 + a.id % 3 * 14, x = h.x + a.side * far, z = a.wait > 0 ? lane(a, h) : h.z, way = Math.abs(x - a.x) + Math.abs(Math.max(4, Math.min(70, z)) - a.z);
    if (way < (a.move === 'stand' ? 34 : 7)) { w.set(a, 'stand'); return; }
    w.set(a, 'walk'); a.face = x > a.x ? 1 : -1; toward(a, x, z, 2.5);
  },
  /** Wants a long empty stretch of street between them, and a straight line. */
  whaler(w, a) {
    const h = w.hero, dz = h.z - a.z;
    if (a.move === 'cast' && a.step === 0) { turnTo(a, h); a.z += Math.sign(dz) * Math.min(.8, Math.abs(dz)); return; }
    if (a.move !== 'walk') return;
    const gap = Math.abs(h.x - a.x); turnTo(a, h);
    if (gap < 56 && gap > 8 && Math.abs(dz) < 11 && a.wait < 50 && busy(w) < 3) { w.set(a, 'stab'); return; }
    if (a.wait <= 0 && gap > 105 && gap < 330 && Math.abs(dz) < 7 && !w.bolts.length && busy(w) < 3) { w.set(a, 'cast'); return; }
    const wall = a.x < w.cam + 46 || a.x > w.cam + 594, x = gap > 230 ? h.x - a.face * 215 : gap < 150 && !wall ? h.x - a.face * 190 : a.x; toward(a, x, a.wait > 30 ? lane(a, h) : h.z, 1.05);
  },
  /** A wall that walks. He turns slowly: whoever gets behind him has a moment. */
  bearer(w, a) {
    const h = w.hero, dx = h.x - a.x, dz = h.z - a.z, gap = Math.abs(dx);
    if (a.move === 'charge' && a.step === 0 && a.t < 20) { a.z += Math.sign(dz) * Math.min(.55, Math.abs(dz)); return; }
    if (a.move !== 'walk') return;
    if (dx * a.face < 0 && ++a.poise > 30) { a.poise = 0; a.face = a.face > 0 ? -1 : 1; }
    if (dx * a.face < 0) return; a.poise = 0;
    if (a.wait <= 0 && Math.abs(dz) < 11 && busy(w) < 2) {
      if (gap < 54) { w.set(a, 'chop'); return; }
      if (gap > 110 && gap < 260 && w.rand() < .03) { w.set(a, 'charge'); return; }
    }
    toward(a, h.x - a.face * (a.wait > 0 ? 78 : 42), h.z, a.wait > 0 ? .5 : .72);
  },
  jailer, wretch, ladler, husk, shrike, warden, echo, lurer, listener, mower,
};
/** What each of them does when a move has run its course. */
export function after(w: World, a: Actor) {
  const r = w.rand();
  if (a.move === 'spring') { turnTo(a, w.hero); a.vx = a.face * 5.1; a.vy = 3.5; a.y = .1; w.set(a, 'leap'); return; }
  if (a.who === 'mower' && reaps(w, a)) return; if (a.move === 'cast') { w.set(a, 'haul'); return; } if (a.move === 'hang') { a.aim = 0; w.set(a, 'swoop'); return; }
  if (a.who === 'lurer' && /^(lunge|hurt|open|floor)$/.test(a.move)) { w.set(a, 'drag'); return; } // it has to get back into the water first
  if (a.move === 'skid' || a.move === 'swoop') a.side = a.x > w.hero.x ? 1 : -1;
  a.wait = ({ hook: 40 + r * 60, skid: 55 + r * 80, stab: 40 + r * 30, haul: 70 + r * 60, charge: 70 + r * 50, chop: 46 + r * 40, open: 14, lash: 26 + r * 44, call: 90 + r * 60, lunge: 40 + r * 40, scoop: 78 + r * 60, jab: 34 + r * 30, swing: 62 + r * 46, smash: 74 + r * 50, swoop: 56 + r * 60, fling: 80 + r * 70, plant: 170 + r * 80, cut: 44 + r * 46, ward: 6, drag: 84 + r * 70, scream: 92 + r * 70, claw: 48 + r * 44, shear: 66 + r * 60, block: Math.max(a.wait, 6), hurt: 10 + r * 22 } as Record<string, number>)[a.move] ?? 8 + r * 26;
  w.set(a, 'walk');
}

/* ---------- the harpoon ---------- */
export interface Bolt {
  by: Actor; x: number; z: number; y: number; dir: 1 | -1; t: number; way: number;
  /** Flies out, holds him, lies on the stones, is hauled back, or has been thrown back by his blade. */
  state: 'out' | 'held' | 'down' | 'back' | 'home';
}
const SPEED = 7.6, REACH = 350, IRON: Hit = { dmg: 11, from: 0, to: 0, depth: 0, push: 0, stop: 8, shake: 5 };
export const loose = (a: Actor): Bolt => ({ by: a, x: a.x + a.face * 34, z: a.z, y: 37, dir: a.face, t: 0, way: 0, state: 'out' });
/** One tick of everything that flies. */
export function fly(w: World) {
  const h = w.hero;
  w.bolts = w.bolts.filter(b => {
    const a = b.by; b.t++;
    // struck down with the rope still in his hands: the harpoon turns to water like everything else of his
    if (b.state !== 'home' && a.move !== 'cast' && a.move !== 'haul') { if (a.daze <= 0) { w.wet(b.x, b.z, b.y); return false; } }
    if (b.state === 'out') {
      b.x += b.dir * SPEED; b.way += SPEED; b.y -= .16;
      if (Math.abs(b.x - h.x) < 13 && Math.abs(b.z - h.z) < 11 && Math.abs(h.y) < 34 && h.hp > 0) {
        const turned = w.parries(b.x - b.dir * 20);
        if (w.hurt(h, IRON, turned ? h : a, b.dir)) { b.t = 0; b.state = turned ? 'home' : h.move === 'block' ? 'down' : 'held'; if (turned) b.dir = b.dir > 0 ? -1 : 1; else if (b.state === 'held') h.face = b.dir > 0 ? -1 : 1; return true; }
      }
      if (b.way > REACH || b.y <= 3) { b.state = 'down'; b.t = 0; b.y = 0; w.cue('wstone', b.x); w.chip(b.x, b.z); }
    } else if (b.state === 'held') { // he is pulled in like a catch
      if (h.freeze > 0) return true;
      if (h.move !== 'hurt' || b.t > 40 || Math.abs(h.x - a.x) < 46) { b.state = 'back'; return true; }
      h.x -= b.dir * 4.2; b.x = h.x; b.z = h.z;
    } else if (b.state === 'down') { b.y = Math.max(0, b.y - 3); if (b.t > 16) b.state = 'back'; }
    else if (b.state === 'back') {
      const dx = a.x + a.face * 30 - b.x; b.x += Math.sign(dx) * Math.min(6.6, Math.abs(dx)); b.z += (a.z - b.z) * .08; b.y += ((Math.abs(dx) < 70 ? 24 : 1) - b.y) * .12;
      if (Math.abs(dx) < 8 && a.daze <= 0) { if (a.move === 'haul') after(w, a); return a.move === 'cast'; }
    } else {
      b.x += b.dir * 10; b.y = 34;
      if (a.hp <= 0 || b.t > 60) { w.wet(b.x, b.z, b.y); return false; }
      if (Math.abs(b.x - a.x) < 14) { w.hurt(a, { dmg: 30, from: 0, to: 0, depth: 0, push: 6, lift: 3, stop: 8, shake: 6, breaks: true }, h, b.dir); return false; }
    }
    return true;
  });
}
