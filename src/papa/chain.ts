// The chain he took from Morrow. What is small comes to him; whoever is bigger than he is, he goes to. What it looks like is in iron.ts.
import { isSmall, type Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** What a throw costs of his bar, and how far it carries. */
export const CHAIN = { price: 15, reach: 236, daze: 58 } as const;
/** Where it leaves his hand, ahead of his feet and above them. */
export const FIST = { x: 31, y: 37 } as const;
const SPEED = 15, HAUL = 9.5, FLIGHT = 11.5, BITE: Hit = { dmg: 6, from: 0, to: 0, depth: 0, push: 0, stop: 5, shake: 4, breaks: true }, LANDING: Hit = { dmg: 15, from: 0, to: 0, depth: 0, push: 3, stop: 9, shake: 7, breaks: true };
export interface Link { x: number; z: number; y: number; dir: 1 | -1; t: number; way: number; foe: Actor | null; state: 'out' | 'held' | 'ride' | 'back' | 'hauls' | 'swings' }

/** GREAT PULL (sworn.ts): so far, in so many ticks, whoever is bigger than he is comes to him, and so much of his footing that costs him. SWING: so long whoever hangs on the chain goes round him, how wide, what whoever stands in the way gets, and what he gets himself. */
export const PULLED = { far: 86, ticks: 11, shakes: 42 } as const, SWUNG = { ticks: 26, wide: 62, high: 58 } as const, INTO: Hit = { dmg: 17, from: 0, to: 0, depth: 0, push: 5, lift: 3.4, stop: 5, shake: 6, breaks: true };

export class Chain {
  private struck: number[] = [];
  link: Link | null = null;
  throw(a: Actor) { this.link = { x: a.x + a.face * FIST.x, z: a.z, y: FIST.y, dir: a.face, t: 0, way: 0, foe: null, state: 'out' }; }
  /** One tick of it. */
  fly(w: World) {
    const k = this.link, h = w.hero; if (!k || h.hook) return; k.t++;
    if (!/^(toss|reach|reel|ride)$/.test(h.move) && k.state !== 'swings') { this.link = null; return; }
    if (k.state === 'out') {
      const near = w.foes().filter(f => (f.x - k.x) * k.dir > -8 && Math.abs(f.z - k.z) < 30 && f.y < 60 && !w.now(f).safe).sort((a, b) => Math.abs(a.x - k.x) - Math.abs(b.x - k.x))[0];
      if (near) k.z += within(near.z - k.z, 1.6); k.x += k.dir * SPEED; k.way += SPEED; k.y += ((near ? near.y + (near.who === 'wretch' || near.who === 'hound' ? 12 : 30) : 34) - k.y) * .16;
      if (near && Math.abs(near.x - k.x) < 17 && Math.abs(near.z - k.z) < 15) {
        k.foe = near; k.t = 0; w.cue('hcatch', near.x); w.hurt(near, BITE, h, k.dir); if (this.link !== k) return; if (near.hp <= 0) { this.home(w, k); return; }
        if (isSmall(near.who)) { k.state = 'held'; w.set(h, 'reel'); } else if (w.given.has(w, 'hook') && w.land && near.who !== 'mender') { k.state = 'hauls'; w.set(h, 'reel'); w.cue('hchain', h.x, .8); w.shake(5); } else { k.state = 'ride'; w.set(h, 'ride'); } return;
      }
      if (w.land?.stone(k.x, k.y - k.z)) { w.cue('dclang', k.x, 1.2, .8); w.chip(k.x - k.dir * 8, k.z); w.shake(3); this.home(w, k); return; } // it strikes against stone
      if (k.way > CHAIN.reach) { w.chip(k.x, k.z); this.home(w, k); }
    } else if (k.state === 'held') {
      const f = k.foe!, gap = f.x - h.x; if (f.hp <= 0 || f.gone || f.move === 'dying') { this.home(w, k); return; }
      f.freeze = 0; f.daze = Math.max(f.daze, 3); f.vy = 0; f.vx = 0; if (!w.land) { f.y = 0; f.z += within(h.z - f.z, 1.5); }
      if (Math.abs(gap) > 48) { const by = Math.min(HAUL, Math.abs(gap) - 47); if (!w.land) f.x -= Math.sign(gap) * by; else if (!w.land.draws(f, h, by)) { f.daze = CHAIN.daze; w.cue('body', f.x); this.home(w, k); return; } } else if (w.land && w.given.has(w, 'whirl')) { k.state = 'swings'; k.t = 0; k.dir = f.x > h.x ? 1 : -1; this.struck = [f.id]; w.set(h, 'cut3'); w.cue('aspin', h.x); } else { f.daze = CHAIN.daze; f.face = f.x > h.x ? -1 : 1; w.cue('daze', f.x); this.link = null; w.set(h, 'idle'); if (w.land && f.y < 14) { f.y = 0; if (f.move === 'thrown') { f.move = ''; w.set(f, 'hurt'); } } } // he stands before him, if there is ground
      k.x = f.x; k.z = f.z; k.y = f.y + (f.who === 'wretch' || f.who === 'hound' ? 14 : 30);
    } else if (k.state === 'hauls') { // he sets his heels against the stones, and what is on the hook has to come
      const f = k.foe!; if (f.hp <= 0 || f.gone || f.move === 'dying' || k.t > PULLED.ticks) { if (f.hp > 0 && f.move !== 'dying') { w.shakes(f, PULLED.shakes); w.cue('body', f.x); } this.home(w, k); return; }
      if (Math.abs(f.x - h.x) > 64) w.land!.draws(f, h, PULLED.far / PULLED.ticks); if (k.t % 4 === 1) w.chip(f.x, f.z); k.x = f.x - k.dir * 14; k.z = f.z;
    } else if (k.state === 'swings') { // once round him, over his head, and off
      const f = k.foe!, u = k.t / SWUNG.ticks, g = Math.PI * 2 * u, x = h.x + k.dir * Math.cos(g) * SWUNG.wide, y = Math.max(0, Math.sin(g * .5) * SWUNG.high); if (f.gone || f.hp <= 0) { this.home(w, k); return; }
      f.at = h.at; f.z = h.z; f.vy = 0; f.vx = 0; f.freeze = 0; f.daze = Math.max(f.daze, 3); if (!w.land!.stone(x, h.at! + y + 14)) f.x = f.lx = x; f.y = y; k.x = f.x; k.z = f.z; k.y = y + 26;
      for (const o of w.foes()) if (!this.struck.includes(o.id) && o.hp > 0 && Math.abs(o.x - f.x) < 26 + w.half(o) && Math.abs(w.land!.apart(f, o)) < 56) { this.struck.push(o.id); w.hurt(o, INTO, h, Math.sign(o.x - h.x) || 1); }
      if (k.t >= SWUNG.ticks) { this.link = null; f.daze = 0; f.y = Math.max(f.y, 1); w.hurt(f, INTO, h, k.dir); }
    } else if (k.state === 'ride') { // too heavy to be moved: he flies along his own chain
      const f = k.foe!, gap = f.x - h.x, stop = f.who === 'mender' ? 40 : 58; h.y = Math.max(h.y, .1) + (17 - h.y) * .3; h.vy = 0; h.z += within(f.z - h.z, 2.4); k.x = f.x - k.dir * 14; k.z = f.z;
      if (Math.abs(gap) > stop && k.t < 40) h.x += k.dir * FLIGHT; else { h.y = 0; h.vy = 0; this.link = null; w.set(h, 'touch'); if (f.hp > 0 && f.move !== 'bow') w.hurt(f, LANDING, h, k.dir); }
    } else { const gap = h.x + h.face * FIST.x - k.x; k.x += within(gap, 19); k.z += (h.z - k.z) * .2; k.y += (FIST.y - k.y) * .12; if (Math.abs(gap) < 14) { this.link = null; w.set(h, 'idle'); } }
  }
  private home(w: World, k: Link) { k.state = 'back'; k.foe = null; w.set(w.hero, 'reel'); }
}
