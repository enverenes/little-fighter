// How the two think who live under the mirror of the drowned village. Their moves are in tide.ts.
import { busy, lane, toward, turnTo, within } from './pace';
import type { Actor, World } from './world';

/** Whoever is in one of these moves lies under the water, and only a heavy blow reaches him there. */
export const sunken = (a: Actor) => a.who === 'lurer' && (a.move === 'walk' || a.move === 'rise');
/** The father's own blows, as somebody sees them who knows them all. */
const COMING = /^(cut1|cut2|quick1|quick2|throw1|dash|stab|graze|haul1|haul2|slam|haul3)$/;

/** Himself. He keeps the distance he would keep, cuts where he would cut, and raises the blade when he sees his own blow coming. */
export function echo(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z, gap = Math.abs(h.x - a.x);
  if ((a.move === 'cut' || a.move === 'smash' || a.move === 'charge') && !w.beat(a)) { turnTo(a, h); a.z += within(dz, .7); return; }
  if (a.move === 'smash' && w.beat(a) < 2) { a.z += within(dz, .5); return; }
  if (a.move !== 'walk') return; turnTo(a, h);
  if (gap < 104 && Math.abs(dz) < 20 && COMING.test(h.move) && w.beat(h) < 3 && a.aim !== w.deed.n) { a.aim = w.deed.n; if (w.rand() < .42) { w.set(a, 'ward'); return; } } // once for each thing he begins
  if (a.wait <= 0 && Math.abs(dz) < 13 && busy(w) < 2) {
    if (gap < 62) { w.set(a, w.rand() < .62 ? 'cut' : 'smash'); return; }
    if (gap > 96 && gap < 210 && w.rand() < .045) { w.set(a, 'charge'); return; }
  }
  toward(a, h.x - a.face * (a.wait > 0 ? 96 + a.id % 3 * 14 : 50), a.wait > 0 ? lane(a, h) : h.z, a.wait > 0 ? 1.1 : 1.7);
}
/** A light on the water that keeps coming nearer. */
export function lurer(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z, gap = Math.abs(h.x - a.x);
  if (a.move === 'lunge' && a.step === 0) { if (a.t < 17) { turnTo(a, h); a.z += within(dz, .9); } return; }
  if (a.move !== 'walk') return; turnTo(a, h);
  if (a.wait <= 0 && gap > 34 && gap < 86 && Math.abs(dz) < 13 && busy(w) < 2) { w.set(a, 'lunge'); return; }
  toward(a, h.x - a.face * (a.wait > 0 ? 128 + a.id % 3 * 16 : 62), a.wait > 0 ? lane(a, h) : h.z, a.wait > 0 ? 1.2 : 1.45);
}
