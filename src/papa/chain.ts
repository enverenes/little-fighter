// The chain he took from Morrow. What is small comes to him; whoever is bigger than he is, he goes to. What it looks like is in iron.ts.
import { isSmall, type Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** What a throw costs of his bar, and how far it carries. */
export const CHAIN = { price: 15, reach: 236, daze: 58 } as const;
/** Where it leaves his hand, ahead of his feet and above them. */
export const FIST = { x: 31, y: 37 } as const;
const SPEED = 15, HAUL = 9.5, FLIGHT = 11.5, BITE: Hit = { dmg: 6, from: 0, to: 0, depth: 0, push: 0, stop: 5, shake: 4, breaks: true }, LANDING: Hit = { dmg: 15, from: 0, to: 0, depth: 0, push: 3, stop: 9, shake: 7, breaks: true };
export interface Link { x: number; z: number; y: number; dir: 1 | -1; t: number; way: number; foe: Actor | null; state: 'out' | 'held' | 'ride' | 'back' }

export class Chain {
  link: Link | null = null;
  throw(a: Actor) { this.link = { x: a.x + a.face * FIST.x, z: a.z, y: FIST.y, dir: a.face, t: 0, way: 0, foe: null, state: 'out' }; }
  /** One tick of it. */
  fly(w: World) {
    const k = this.link, h = w.hero; if (!k || h.hook) return; k.t++;
    if (!/^(toss|reach|reel|ride)$/.test(h.move)) { this.link = null; return; }
    if (k.state === 'out') {
      const near = w.foes().filter(f => (f.x - k.x) * k.dir > -8 && Math.abs(f.z - k.z) < 30 && f.y < 60 && !w.now(f).safe).sort((a, b) => Math.abs(a.x - k.x) - Math.abs(b.x - k.x))[0];
      if (near) k.z += within(near.z - k.z, 1.6); k.x += k.dir * SPEED; k.way += SPEED; k.y += ((near ? near.y + (near.who === 'wretch' || near.who === 'hound' ? 12 : 30) : 34) - k.y) * .16;
      if (near && Math.abs(near.x - k.x) < 17 && Math.abs(near.z - k.z) < 15) {
        k.foe = near; k.t = 0; w.cue('hcatch', near.x); w.hurt(near, BITE, h, k.dir); if (this.link !== k) return; if (near.hp <= 0) { this.home(w, k); return; }
        if (isSmall(near.who)) { k.state = 'held'; w.set(h, 'reel'); } else { k.state = 'ride'; w.set(h, 'ride'); } return;
      }
      if (w.land?.stone(k.x, k.y - k.z)) { w.cue('dclang', k.x, 1.2, .8); w.chip(k.x - k.dir * 8, k.z); w.shake(3); this.home(w, k); return; } // it strikes against stone
      if (k.way > CHAIN.reach) { w.chip(k.x, k.z); this.home(w, k); }
    } else if (k.state === 'held') {
      const f = k.foe!, gap = f.x - h.x; if (f.hp <= 0 || f.gone || f.move === 'dying') { this.home(w, k); return; }
      f.freeze = 0; f.daze = Math.max(f.daze, 3); f.vy = 0; f.vx = 0; if (!w.land) { f.y = 0; f.z += within(h.z - f.z, 1.5); }
      if (Math.abs(gap) > 48) { const by = Math.min(HAUL, Math.abs(gap) - 47); if (!w.land) f.x -= Math.sign(gap) * by; else if (!w.land.draws(f, h, by)) { f.daze = CHAIN.daze; w.cue('body', f.x); this.home(w, k); return; } } else { f.daze = CHAIN.daze; f.face = f.x > h.x ? -1 : 1; w.cue('daze', f.x); this.link = null; w.set(h, 'idle'); if (w.land && f.y < 14) { f.y = 0; if (f.move === 'thrown') { f.move = ''; w.set(f, 'hurt'); } } } // he stands before him, if there is ground
      k.x = f.x; k.z = f.z; k.y = f.y + (f.who === 'wretch' || f.who === 'hound' ? 14 : 30);
    } else if (k.state === 'ride') { // too heavy to be moved: he flies along his own chain
      const f = k.foe!, gap = f.x - h.x, stop = f.who === 'mender' ? 40 : 58; h.y = Math.max(h.y, .1) + (17 - h.y) * .3; h.vy = 0; h.z += within(f.z - h.z, 2.4); k.x = f.x - k.dir * 14; k.z = f.z;
      if (Math.abs(gap) > stop && k.t < 40) h.x += k.dir * FLIGHT; else { h.y = 0; h.vy = 0; this.link = null; w.set(h, 'touch'); if (f.hp > 0 && f.move !== 'bow') w.hurt(f, LANDING, h, k.dir); }
    } else { const gap = h.x + h.face * FIST.x - k.x; k.x += within(gap, 19); k.z += (h.z - k.z) * .2; k.y += (FIST.y - k.y) * .12; if (Math.abs(gap) < 14) { this.link = null; w.set(h, 'idle'); } }
  }
  private home(w: World, k: Link) { k.state = 'back'; k.foe = null; w.set(w.hero, 'reel'); }
}
