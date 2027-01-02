// An iron ring over a depth, and the chain he won from Morrow: he throws it there, it takes him up, and he leaves the ring with all of its speed. Only where the ground has heights (land.ts).
// Whoever flies there is a ring too (birds.ts): he comes down on its back with the blade, and leaps from it.
// What the chain looks like is in iron.ts. Where the rings hang belongs to the place.
import { FLUNG, HALF, type Land } from './land';
import type { Hit } from './moves';
import type { Actor, Pad, World } from './world';

/** How far the chain carries, for how many ticks he throws it, and how fast it flies. How fast he goes at first, what he gains in a tick, and how fast at most. With what he leaves the ring, up and to the side. How far over his feet his hands are. From which slope on he goes up it with both hands over his head. */
export const HOOK = { reach: 240, throws: 4, flies: 30, from: 5, more: 1.6, most: 13, up: 6.8, on: 2.9, hands: 50, steep: 1.5 } as const;
/** Somebody who flies: how high over its claws the chain takes hold of it, how high over them he stands on it, how far under him it may be while he is in the air himself, for how many ticks he stays on its back, and with what he leaves it. */
export const PREY = { chest: 24, back: 19, under: 30, holds: 3, up: 7.7, rage: 16 } as const;
const PIN: Hit = { dmg: 40, from: 0, to: 0, depth: 0, push: .5, stop: 10, shake: 7, breaks: true };
/** `ring`: which one, or none, but `foe`. `way`: how far the chain has flown. `v`: how fast he goes. `on`: it holds. `over`: for so long he has been on somebody's back. */
export interface Hooked { ring: number; foe?: Actor; x: number; y: number; t: number; way: number; v: number; on: boolean; over: number; /** Not a ring but something heavy that only just hangs: he stays where he is and tears it down. */ tears?: () => void }
const FROM = /^(idle|walk|run|land|guard|hold|roll|rise|float|drop|eddy|clings|hang)$/, ALOFT = /^(walk|hang|swoop|perch|starts)$/;

/** The ring he would reach from here: ahead of him, over him, and no stone between. The nearest one. */
export function within(l: Land, a: Actor): number {
  const y = (a.at ?? 0) + a.y + HOOK.hands; let best = -1, far: number = HOOK.reach; for (const [i, r] of l.rings.entries()) { const dx = (r.x - a.x) * a.face, dy = r.y - y, d = Math.hypot(dx, dy); if (d >= far || dy < 14 || dx < -26 || r.y < (l.tide?.(r.x) ?? -999) + 8 || !l.clear(a.x, y, r.x, r.y)) continue; best = i; far = d; } return best;
}
/** Whoever flies within his reach: ahead of him and over him, or anywhere before him while he is in the air himself. The nearest one. */
export function prey(w: World, l: Land, a: Actor): Actor | undefined {
  const y = (a.at ?? 0) + a.y + HOOK.hands; let best: Actor | undefined, far: number = HOOK.reach; for (const f of w.actors) { if (f.who !== 'shrike' || f.hp <= 0 || !ALOFT.test(f.move)) continue; const up = (f.at ?? 0) + f.y + PREY.chest, dx = (f.x - a.x) * a.face, dy = up - y, d = Math.hypot(dx, dy); if (d >= far || dy < (a.y > 0 ? -PREY.under : 14) || dx < -26 || !l.clear(a.x, y, f.x, up)) continue; best = f; far = d; } return best;
}
/** Guard and leap, if there is a ring, or somebody with wings. Says whether he throws. */
export function casts(w: World, l: Land, h: Actor, p: Pad): boolean {
  if (h.hook || !p.guard || !w.gifts.has('chain') || !FROM.test(h.move)) return false; if (Math.abs(p.x) > .3) h.face = p.x > 0 ? 1 : -1; const i = within(l, h), f = prey(w, l, h), b = i < 0 && !f ? w.stretch?.hung?.(w, h) : null; if (i < 0 && !f && !b || !w.take('jump')) return false;
  w.roped = true; if (b) { w.take('guard'); h.face = b.x < h.x - 4 ? -1 : b.x > h.x + 4 ? 1 : h.face; h.vx = 0; h.hook = { ring: -1, x: b.x, y: b.y, t: 0, way: 0, v: 0, on: false, over: 0, tears: b.pulls }; w.set(h, 'casts'); return true; }
  const y = (h.at ?? 0) + h.y + HOOK.hands, q = f && { x: f.x, y: (f.at ?? 0) + f.y + PREY.chest }, foe = !!q && (i < 0 || Math.hypot(q.x - h.x, q.y - y) < Math.hypot(l.rings[i].x - h.x, l.rings[i].y - y)), r = foe ? q! : l.rings[i]; w.take('guard'); h.grip = undefined; h.face = r.x < h.x - 4 ? -1 : r.x > h.x + 4 ? 1 : h.face; h.vx = h.vy = 0; if (h.y <= 0) h.y = .1; h.hook = { ring: foe ? -1 : i, foe: foe ? f : undefined, x: r.x, y: r.y, t: 0, way: 0, v: HOOK.from, on: false, over: 0 }; w.set(h, 'casts'); return true;
}
/** One tick on it, instead of a step. */
export function pulls(w: World, l: Land, a: Actor) {
  if (a.hook!.tears) { tears(w, a); return; } const f = a.hook!.foe; if (f && !rides(w, l, a, f)) return;
  const k = a.hook!, feet = a.at! + a.y, dx = k.x - a.x, dy = k.y - feet - HOOK.hands, d = Math.hypot(dx, dy); k.t++; if (!/^(casts|soars|hoist)$/.test(a.move)) { a.hook = undefined; if (f?.move === 'held') w.set(f, 'walk'); return; }
  if (!k.on) {
    if (k.t <= HOOK.throws) return; k.way += HOOK.flies; if (k.way < d) return; k.on = true; w.set(a, Math.abs(dy) > Math.abs(dx) * HOOK.steep ? 'hoist' : 'soars'); w.cue('dclang', k.x, 1.7, .55); w.shake(3); if (f) { f.vx = 0; f.flash = 4; f.move = ''; w.set(f, 'held'); w.cue('khurt', f.x); } else w.say({ k: 'own', what: 'ring', x: k.x, z: -k.y, y: 0, n: k.ring }); return;
  }
  if (w.take('jump') || d <= k.v + 10) { if (f && d < 60) pins(w, l, a, f); else leaves(w, a, k.ring >= 0 && l.rings[k.ring].dir || Math.sign(dx) || a.face); return; }
  k.v = Math.min(HOOK.most, k.v + HOOK.more); let x = a.x + dx / d * k.v, y = feet + dy / d * k.v; if (l.blocked(x, y, HALF - 2, 44)) { if (!l.blocked(a.x, y, HALF - 2, 44)) x = a.x; else if (!l.blocked(x, feet, HALF - 2, 44)) y = feet; else { leaves(w, a, a.face); return; } }
  if (Math.hypot(x - a.x, y - feet) < k.v * .35 && k.t > 14) { leaves(w, a, a.face); return; } a.x = a.lx = x; a.at = l.under(x, y, HALF - 2); a.y = Math.max(.1, y - a.at); a.z = -a.at;
}
/** What hangs there comes down to him, not he up to it. */
function tears(w: World, a: Actor) {
  const k = a.hook!, d = Math.hypot(k.x - a.x, k.y - a.at! - HOOK.hands); a.vx = 0; k.t++; if (!/^(casts|reel)$/.test(a.move)) { a.hook = undefined; return; }
  if (!k.on) { if (k.t <= HOOK.throws || (k.way += HOOK.flies) < d) return; k.on = true; w.set(a, 'reel'); w.cue('clack', k.x, .8); w.cue('dclang', k.x, 1.5, .8); w.shake(3); return; } if (++k.over === 7) { k.tears!(); w.shake(6); w.kick(-a.face, 3); } if (k.over > 18) { a.hook = undefined; w.set(a, 'idle'); }
}
/** What there is to it if it lives: it goes on flying until the chain has it, then it beats its wings against it and is drawn down to him. Says whether he goes on as he would to a ring. */
function rides(w: World, l: Land, a: Actor, f: Actor): boolean {
  const k = a.hook!; if (k.over) { if (++k.over > PREY.holds) leaves(w, a, Math.abs(w.held.x) > .3 ? Math.sign(w.held.x) : a.face, PREY.up); return false; }
  if (f.gone || f.hp <= 0 || k.on && f.move !== 'held') { a.hook = undefined; w.set(a, 'drop'); return false; }
  if (k.on) { const y = f.at! + f.y - 1.6, x = f.x + (k.t % 4 < 2 ? 1.4 : -1.4); if (!l.blocked(f.x, y, 15, 30)) f.y -= 1.6; if (!l.blocked(x, f.at! + f.y, 15, 30)) f.x = x; } k.x = f.x; k.y = f.at! + f.y + PREY.chest; return true;
}
/** He is there: over it, down on its back, and the blade goes through. */
function pins(w: World, l: Land, a: Actor, f: Actor) {
  const k = a.hook!, y = f.at! + f.y + PREY.back; if (!l.blocked(f.x, y, HALF - 2, 44)) { a.x = a.lx = f.x; a.at = l.under(f.x, y, HALF - 2); a.y = Math.max(.1, y - a.at); a.z = -a.at; }
  k.over = 1; w.set(a, 'pins'); w.hurt(f, PIN, a, a.face); f.vy = -2.5; w.rage = Math.min(100, w.rage + PREY.rage); w.cue('xstick', f.x); w.cue('kdie', f.x, 1.1); w.say({ k: 'own', what: 'pin', x: f.x, z: -f.at! - f.y - PREY.chest, y: 0, n: 0 });
}
/** He lets go, and has all of it in his leap. After that he can be gone in the air once more, but not by the press that has already been this leap. */
function leaves(w: World, a: Actor, dir: number, up: number = HOOK.up) { w.take('jump'); a.hook = undefined; a.vy = up; a.vx = dir * HOOK.on; a.off = FLUNG; a.lets = 6; w.flight.n = 0; w.set(a, 'rise'); w.cue('flip', a.x); w.cue('cloth', a.x, 1.2); }
