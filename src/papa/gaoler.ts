// How Morrow thinks: the hook that brings him in, the whip, the hooks that run through the room on their chains, and what happens once he is on his knees.
// His pictures and timing are in morrow.ts.
import type { Hit } from './moves';
import { within } from './pace';
import { heldOut, theKey, enough, leavesIt, everyChain, roused } from './scenes';
import type { Actor, World } from './world';

/** The hook at the end of his chain: flies out, holds him, lies there, is hauled back, or has been sent back to its owner. */
export interface Hook { x: number; z: number; y: number; dir: 1 | -1; t: number; way: number; state: 'out' | 'held' | 'down' | 'back' | 'home' }
/** A hook of the room. Its chain trembles over the lane for `wait` ticks, then it races across. */
export interface Runner { z: number; dir: 1 | -1; wait: number; x: number; live: boolean }
/** Where the hook leaves his hand, ahead of his feet and above them. */
export const HAND = { x: 74, y: 86 } as const;
const SPEED = 9.4, REACH = 330, PULL = 5, NEAR = 78, TUGS = 5;
/** How long a chain of the room rattles before its hook comes. Until `AIM` it still follows him. */
export const RATTLE = 62; const AIM = 46, RACE = 11.5;
const GRAB: Hit = { dmg: 9, from: 0, to: 0, depth: 0, push: 0, stop: 8, shake: 6 }, RUN: Hit = { dmg: 12, from: 0, to: 0, depth: 0, push: 5, lift: 2.8, stop: 7, shake: 6, breaks: true };
/** On his knees: blows until it is over, ticks between two that count, how long the blade has to rest before he lays the key down, and how long the father needs to take it. */
export const PLEA = { blows: 5, apart: 26, mercy: 480, takes: 64 } as const;
/** So far from his feet is what he holds out, and so high. And where one stands to take it, give or take. */
export const HOLDS = { x: 50, y: 26, stand: 76, near: 28 } as const;
type Want = 'hook' | 'whip' | 'slam' | 'heave';

export class Gaoler {
  hook: Hook | null = null; runners: Runner[] = [];
  /** Presses left until he has torn himself off the hook. */
  tugs = 0;
  /** On his knees he holds out the key. `still`: ticks since the last blow. */
  plea: { blows: number; still: number; since: number } | null = null;
  /** How it ended. */
  mercy: boolean | null = null;
  private want: Want | null = null; private last: Want | null = null; private since = 0;

  /** One tick of thought. */
  think(w: World, a: Actor) {
    if (this.plea) { this.offers(w, a); return; }
    const h = w.hero, dx = h.x - a.x, gap = Math.abs(dx), dz = w.land ? 0 : h.z - a.z, second = w.phase === 2, face = () => { if (Math.abs(h.x - a.x) > 6) a.face = h.x > a.x ? 1 : -1; };
    if (a.move === 'hook') { if (w.beat(a) < 3) { face(); a.z += within(dz, second ? 1.3 : 1); } return; }
    if ((a.move === 'slam' || a.move === 'whip' || a.move === 'snap') && !w.beat(a)) { face(); a.z += within(dz, second ? 1 : .75); return; }
    if (a.move === 'slam' && w.beat(a) === 1) { a.z += within(dz, .5); return; }
    if (a.move !== 'idle' && a.move !== 'walk') return;
    if (h.hp <= 0) { w.set(a, 'idle'); return; }
    const go = (x: number, z: number, v: number) => { const ax = x - a.x, az = w.land ? 0 : Math.max(6, Math.min(68, z)) - a.z, drum = w.stretch?.drum; if (drum) { a.face = h.x > a.x ? 1 : -1; drum.strides(w, a, a.face * v); w.set(a, 'walk'); return; } if (Math.abs(ax) > 4) a.x += within(ax, v); if (Math.abs(az) > 2) a.z += within(az, v * .7); w.set(a, Math.abs(ax) > 4 || Math.abs(az) > 2 ? 'walk' : 'idle'); };
    if (w.stretch?.drum && w.stretch.drum.sees !== 'fights') { if (w.stretch.drum.sees === 'treads') w.set(a, 'walk'); return; } // he hasn't seen anybody yet, and treads
    if (a.wait > 0) { a.wait--; if (a.wait < 24) face(); if (gap > 150 && a.wait < 40) go(h.x - a.face * 130, h.z, .8); else w.set(a, 'idle'); return; }
    face();
    if (!this.want) {
      const list: Want[] = gap > 150 ? ['hook', 'hook', 'heave', 'slam'] : gap > 92 ? ['hook', 'whip', 'heave', 'slam'] : ['whip', 'slam', 'whip', 'heave'], ok = list.filter(m => m !== this.last && (m !== 'heave' || this.since >= 2));
      this.want = ok[Math.floor(w.rand() * ok.length)] ?? 'slam';
    }
    const q = this.want, v = second ? 1.45 : 1.1;
    if (q === 'heave') this.start(w, a, q);
    else if (q === 'hook') { if (gap > 112 && Math.abs(dz) < 12) this.start(w, a, q); else if (gap <= 112) this.want = 'whip'; else go(a.x, h.z, v); }
    else { const reach = q === 'whip' ? 84 : 68; if (gap < reach && Math.abs(dz) < (q === 'whip' ? 20 : 14)) this.start(w, a, q); else go(h.x - a.face * (reach - 14), h.z, v); }
  }
  private start(w: World, a: Actor, m: Want) { this.last = m; this.want = null; this.since = m === 'heave' ? 0 : this.since + 1; w.set(a, m); }

  /** What follows when a move of his has run its course. */
  after(w: World, a: Actor) {
    const r = w.rand(), second = w.phase === 2;
    if (a.move === 'hook') { w.set(a, this.hook ? 'reach' : 'idle'); return; }
    if (a.move === 'kneel') { w.set(a, 'sinks'); w.play(heldOut()); return; }
    if (a.move === 'give' || a.move === 'struck') { this.holds(w); return; }
    if (a.move === 'whip' && second && r < .5) { this.last = 'slam'; a.face = w.hero.x > a.x ? 1 : -1; w.set(a, 'snap'); return; }
    if (a.move === 'heave' && second) { a.wait = 10; w.set(a, 'idle'); return; } // he comes along with them
    a.wait = a.move === 'hurt' ? 8 : second ? 16 + r * 22 : 32 + r * 30; w.set(a, 'idle');
  }

  /* ---------- what flies ---------- */
  /** On his picture `oa8` the hook leaves his hand. */
  cast(a: Actor) { this.hook = { x: a.x + a.face * HAND.x, z: a.z, y: HAND.y, dir: a.face, t: 0, way: 0, state: 'out' }; }
  /** The chains of the room begin to run: one, and later three, from either side. */
  release(w: World) {
    if (w.stretch?.drum?.heaves(w)) return;
    const first: 1 | -1 = w.rand() < .5 ? 1 : -1; for (let i = 0; i < (w.phase === 2 ? 3 : 1); i++) { const dir = (i % 2 ? -first : first) as 1 | -1; this.runners.push({ z: w.hero.z, dir, wait: RATTLE + i * 38, x: dir > 0 ? w.cam - 30 : w.cam + 670, live: true }); }
  }
  /** One tick of his hook and of every hook that hangs in this room. */
  fly(w: World) {
    const h = w.hero, a = w.morrow; if (!a) return; if (this.hook) { this.swing(w, a, this.hook); if (this.hook && w.land?.bend) this.hook.z = -(w.land.bend(this.hook.x) ?? h.at!); }
    if (h.move === 'dragged' && this.hook?.state !== 'held') w.set(h, 'idle');
    const held = !!w.scene && this.runners.some(r => r.wait > 0 && r.wait <= AIM + 1); // none of them comes while he can't lift a hand
    this.runners = this.runners.filter(r => {
      if (r.wait > 0) { if (r.wait > AIM) r.z = h.z; if (held) return true; if (r.wait === RATTLE) w.cue('grattle', r.dir > 0 ? w.cam + 20 : w.cam + 620); r.wait--; if (!r.wait) { r.x = r.dir > 0 ? w.cam - 30 : w.cam + 670; w.cue('grace', r.x); } return true; }
      r.x += r.dir * RACE;
      if (r.live && Math.abs(r.x - h.x) < 15 && Math.abs(r.z - h.z) < 11 && h.y < 17 && h.hp > 0 && !w.great) {
        const turned = w.parries(r.x - r.dir * 24), by = turned ? h : { ...a, x: r.x - r.dir * 24 }; if (w.hurt(h, RUN, by, r.dir)) { r.live = false; if (turned) { w.cue('gcatch', r.x); r.dir = r.dir > 0 ? -1 : 1; } }
      }
      return r.x > w.cam - 60 && r.x < w.cam + 700;
    });
  }
  private swing(w: World, a: Actor, k: Hook) {
    const h = w.hero; k.t++; if (k.state !== 'home' && !/^(hook|reach|haul)$/.test(a.move)) { this.hook = null; return; }
    if (k.state === 'out') {
      k.x += k.dir * SPEED; k.way += SPEED; k.y = 26 + (HAND.y - 26) * Math.max(0, 1 - k.way / 96);
      if (Math.abs(k.x - h.x) < 14 && Math.abs(k.z - h.z) < 12 && Math.abs(k.y - 26) < 26 && h.y < 28 && h.hp > 0 && !w.great) {
        const turned = w.parries(k.x - k.dir * 20); if (w.hurt(h, GRAB, turned ? h : a, k.dir)) {
          k.t = 0; if (turned) { k.state = 'home'; k.dir = k.dir > 0 ? -1 : 1; return; } if (h.move === 'block') { k.state = 'down'; return; } if (h.hp <= 0) { k.state = 'back'; return; }
          k.state = 'held'; this.tugs = TUGS; h.y = 0; h.vy = 0; h.vx = 0; h.face = k.dir > 0 ? -1 : 1; w.cue('gcatch', h.x); w.set(h, 'dragged'); w.set(a, 'haul'); return;
        }
      }
      if (k.way > REACH) { k.state = 'down'; k.t = 0; w.cue('wstone', k.x); w.chip(k.x, k.z); }
    } else if (k.state === 'held') {
      if (h.move !== 'dragged') { k.state = 'back'; return; } if (h.freeze > 0) return; h.x -= k.dir * PULL; k.x = h.x; k.z = h.z; k.y = 28;
      if (Math.abs(h.x - a.x) < NEAR) { w.set(h, 'idle'); this.hook = null; w.set(a, 'snap'); } // here he is
    } else if (k.state === 'down') { k.y = Math.max(0, k.y - 3); if (k.t > 12) { k.state = 'back'; w.set(a, 'haul'); } }
    else if (k.state === 'back') { if (a.move !== 'haul') w.set(a, 'haul'); const gap = a.x + a.face * 24 - k.x; k.x += within(gap, 9); k.z += (a.z - k.z) * .1; k.y += ((Math.abs(gap) < 80 ? 40 : 2) - k.y) * .14; if (Math.abs(gap) < 10) { this.hook = null; this.after(w, a); } }
    else { k.x += k.dir * 12; k.y += (56 - k.y) * .1; if (Math.abs(k.x - a.x) < 24 || k.t > 60) { this.hook = null; if (k.t <= 60) { w.hurt(a, { dmg: 16, from: 0, to: 0, depth: 0, push: 0, stop: 9, shake: 7, breaks: true }, h, k.dir); if (!this.plea && !w.scene) { a.poise = 0; a.move = ''; w.set(a, 'hurt'); } } } }
  }
  /** He tears at the hook in his coat. Says whether he is off it. */
  struggle(w: World, pull: boolean) {
    if (!pull) return false; this.tugs--; w.cue('mtug', w.hero.x, .9); w.shake(2); if (this.tugs > 0) return false;
    if (this.hook) { this.hook.state = 'back'; this.hook.t = 0; } w.cue('mrip', w.hero.x); w.chip(w.hero.x, w.hero.z); return true;
  }
  /** Everything of his lies still. */
  still(w: World) { this.hook = null; this.runners = []; if (w.hero.move === 'dragged') w.set(w.hero, 'idle'); }

  /* ---------- half of him, and the end ---------- */
  wear(w: World, a: Actor) {
    if (a.hp <= 0 && w.run) { a.hp = 0; a.y = 0; this.still(w); w.slow = 60; w.flash(.8); w.set(a, 'dying'); w.play(leavesIt()); return; } // whoever has met him twenty times doesn't listen any more
    if (a.hp <= 0) { a.hp = 1; a.y = 0; a.poise = 0; this.still(w); this.plea = { blows: 0, still: 0, since: 99 }; a.face = w.hero.x > a.x ? 1 : -1; w.rage = 0; w.slow = 60; w.flash(.8); w.mood = 'cold'; w.set(a, 'kneel'); return; }
    if (w.phase === 1 && a.hp <= a.max / 2) { a.poise = 0; this.still(w); this.want = null; w.phase = 2; w.slow = 26; a.move = ''; w.set(a, 'hurt'); w.play(w.run || w.land ? roused() : everyChain()); return; }
    if (a.poise >= (w.phase === 2 ? 135 : 115) && a.move !== 'hurt') { a.poise = 0; this.hook = null; if (w.hero.move === 'dragged') w.set(w.hero, 'idle'); a.move = ''; w.set(a, 'hurt'); }
  }
  /** Whatever he was about to do when the great blow came is gone. */
  stagger(w: World, a: Actor) { if (this.plea || w.scene || a.hp <= 0 || a.move === 'hurt') return; this.hook = null; this.want = null; a.poise = 0; w.set(a, 'hurt'); }
  /** A blow against somebody who no longer lifts a hand. */
  strike(w: World, a: Actor) {
    const p = this.plea!; p.still = 0; if (this.mercy !== null || p.since < PLEA.apart) return; p.since = 0; p.blows++; w.mood = 'rage'; w.cue('flesh', a.x);
    if (p.blows >= PLEA.blows) { this.mercy = false; w.yard?.drop('offer'); w.slow = 50; w.flash(.7, true); w.set(a, 'dying'); w.play(enough()); return; }
    if (p.blows % 2) w.cue('sob', a.x); a.move = ''; w.set(a, 'struck');
  }
  /** There it is, in his hand. */
  holds(w: World) { const a = w.morrow!; if (!w.yard?.get('offer')) w.yard?.put({ name: 'offer', x: a.x + a.face * HOLDS.stand, z: a.z + 2, how: 'guard', need: PLEA.takes, near: HOLDS.near, looks: a.x, done: q => this.taken(q) }); w.set(a, 'holds'); }
  /** He takes it out of his hand: with the blade lowered, or, if he only stands there, when the other one has waited long enough and lays it down. */
  private offers(w: World, a: Actor) { const p = this.plea!; p.since++; if (this.mercy !== null || a.move === 'kneel' || w.hero.hp <= 0) return; if (++p.still === 110) w.mood = 'cold'; if (p.still >= PLEA.mercy && a.move === 'holds') { this.taken(w, false); } }
  private taken(w: World, his = true) { const a = w.morrow!; this.mercy = true; w.yard?.drop('offer'); w.play(theKey(his)); if (his) { w.yard?.bag.add('key'); w.cue('gkey', a.x); w.cue('mpick', w.hero.x); w.say({ k: 'taken', pic: 'key', x: a.x + a.face * HOLDS.x, z: a.z, y: HOLDS.y - 14 }); } }
}
