// How Sevrin thinks. He counts: whoever comes at him with the same kind of blow a third time is taken out of the air and thrown over his shoulder.
// And what happens when he is losing: dark hands come out of the floor and take the father. His pictures and timing are in sevrin.ts.
import type { Hit } from './moves';
import { within } from './pace';
import { counted, leavesIt, mercy, roused } from './scenes';
import type { Actor, World } from './world';

const TOSS: Hit = { dmg: 14, from: 0, to: 0, depth: 0, push: 9, lift: 4.4, stop: 6, shake: 8, breaks: true };
/** From where he can take a blow out of the air: standing, walking, showing his fingers, or getting his hammer back up. */
const READY = /^(idle|walk|one|two|three)$/, LOOSE = new Set(['sa11', 'sb3', 'sb3b', 'sb7', 'sb7b', 'sc7']);
/** Where his fist is, ahead of his feet and above them, and the way over his shoulder. */
const FIST = { x: 33, y: 26 } as const;
/** For so many ticks somebody can stand higher than he does. */
const OVER = 84;
type Want = 'slam' | 'sweep' | 'pour' | 'shout';

/** The hands under the floor. `depth` 0 to 1: how far down he is. He can pull against them, and it only takes longer. */
export class Grasp {
  t = 0; depth = 0; pulls = 0;
  /** Ticks since only the sword was left. */
  after = 0;
  constructor(readonly x: number, readonly z: number) {}
}
/** In ticks: how long Sevrin reels back, and how far (in units), when the hands come, when they close, how long he goes under by himself, and what one pull is worth. */
export const DRAG = { reel: 26, room: 128, come: 84, close: 58, down: 430, pull: .026, most: .4 } as const;

export class Smith {
  /** The kind of blow he is counting, and how many of it he has had in a row. */
  kind = ''; count = 0;
  /** For whoever paints the marks over his head: how many, of what, and ticks since the last change. */
  marks = 0; of = ''; age = 999; grasp: Grasp | null = null;
  private deed = 0; private show = false; private want: Want | null = null; private last: Want | null = null; private said = -999; private held = 0; 
  /** Where his fire will run. */
  lane = 0; private over = 0;

  /** One tick of thought. */
  think(w: World, a: Actor) {
    const h = w.hero, dx = h.x - a.x, gap = Math.abs(dx), dz = w.land ? 0 : h.z - a.z, second = w.phase === 2, face = () => { if (Math.abs(h.x - a.x) > 6) a.face = h.x > a.x ? 1 : -1; };
    if (this.grasp || a.move === 'bow' || w.land && !w.up) return; this.over = w.land && h.at! > a.at! + 30 ? this.over + 1 : 0; // where there are heights he begins only when he is called
    if (a.move === 'catch') { this.hold(w, a); return; }
    if (a.move === 'slam' && w.beat(a) < 2) { if (!w.beat(a)) face(); a.z += within(dz, second ? 1 : .8); return; }
    if (a.move === 'sweep' && !w.beat(a)) { face(); a.z += within(dz, .7); return; }
    if (a.move === 'pour' && !w.beat(a)) { face(); this.lane = h.z; return; }
    if (a.move !== 'idle' && a.move !== 'walk') return;
    if (h.hp <= 0) { w.set(a, 'idle'); return; }
    const go = (x: number, z: number, v: number) => { const ax = x - a.x, az = w.land ? 0 : Math.max(6, Math.min(68, z)) - a.z; if (Math.abs(ax) > 4) a.x += within(ax, v); if (Math.abs(az) > 2) a.z += within(az, v * .7); w.set(a, Math.abs(ax) > 4 || Math.abs(az) > 2 ? 'walk' : 'idle'); };
    if (a.wait > 0) {
      a.wait--; if (a.wait < 24) face(); if (this.show && a.wait > 4 && a.move === 'idle') { this.show = false; face(); w.set(a, this.count === 2 ? 'two' : 'one'); return; }
      if (gap > 150 && a.wait < 40) go(h.x - a.face * 130, h.z, .8); else w.set(a, 'idle'); return;
    }
    face();
    if (this.over > OVER) { this.over = 0; this.start(w, a, 'shout'); return; } // whoever stands over him too long has the iron fall on him
    if (!this.want) {
      const list: Want[] = gap > 160 ? second ? ['shout', 'slam', 'slam'] : ['pour', 'pour', 'slam'] : gap > 96 ? second ? ['shout', 'slam', 'sweep'] : ['pour', 'slam', 'sweep'] : ['slam', 'sweep', 'sweep', 'slam'], ok = list.filter(m => m !== this.last);
      this.want = ok[Math.floor(w.rand() * ok.length)] ?? 'slam';
    }
    const q = this.want, v = second ? 1.5 : 1.15;
    if (q === 'pour' || q === 'shout') { if (q === 'shout' || gap > 92) this.start(w, a, q); else this.want = 'sweep'; return; }
    const reach = q === 'sweep' ? 78 : 70; if (gap < reach && Math.abs(dz) < (q === 'sweep' ? 20 : 14)) this.start(w, a, q); else go(h.x - a.face * (reach - 14), h.z, v);
  }
  private start(w: World, a: Actor, m: Want) { this.last = m; this.want = null; w.set(a, m); }
  /** What follows when a move of his has run its course. */
  after(w: World, a: Actor) {
    const r = w.rand(), second = w.phase === 2, h = w.hero;
    if ((a.move === 'slam' && r < .5 || a.move === 'sweep' && r < .35) && second && Math.abs(h.x - a.x) < 130) { const m = a.move === 'slam' ? 'sweep' : 'slam'; this.last = m; a.face = h.x > a.x ? 1 : -1; w.set(a, m); return; }
    a.wait = a.move === 'hurt' ? 8 : a.move === 'catch' ? 24 : /^(one|two|three)$/.test(a.move) ? 6 : second ? 15 + r * 20 : 30 + r * 28; w.set(a, 'idle');
  }
  /** What leaves his hands on certain pictures. */
  act(w: World, a: Actor, pic: string) {
    if (pic === 'sa9' && !w.scene && w.def(a).steps[a.step - 1]?.pic !== pic) w.rings.push({ x: a.x + a.face * 62, z: a.z, r: 22, spent: false });
    if (pic === 'sb6') w.slag.fuse(a, this.lane); if (pic === 'sd5' && !w.scene) for (let i = 0; i < 4; i++) w.slag.loosen(w, 20 + i * 26);
    if (pic === 'sc6') this.throw(w, a);
  }

  /* ---------- counting ---------- */
  /** Something of the father's reaches him. Says whether he was waiting for it: then it does nothing at all. */
  meet(w: World, a: Actor): boolean {
    const h = w.hero, d = w.deed; if (!d.kind || w.great || w.scene || a.move === 'hurt' || a.move === 'catch') return false; if (d.n === this.deed) return false; this.deed = d.n;
    if (d.kind === this.kind) this.count++; else { this.kind = d.kind; this.count = 1; } this.age = 0; this.of = d.kind;
    const ready = (READY.test(a.move) || LOOSE.has(w.now(a).pic)) && h.y < 60;
    if (this.count > 2 && !ready) this.count = 2; // his hands are full: he will remember it
    this.marks = this.count;
    w.cue('vcount', a.x, [1, 1.18, 1.42][this.count - 1]);
    if (this.count < 3) { this.show = true; if (this.count === 2) { w.voice('sevrin_two'); this.said = w.tick; } else if (w.tick - this.said > 420) { w.voice('sevrin_one'); this.said = w.tick; } return false; }
    this.count = 0; this.kind = ''; this.show = false; w.voice('sevrin_three'); this.said = w.tick;
    if (w.hot > 0 && d.kind !== 'bell') { w.cue('ehit', a.x); w.cue('vcatch', a.x); w.shake(7); a.poise = 0; a.move = ''; w.set(a, 'hurt'); return false; } // he closes his hand around a blade that burns
    if (d.kind === 'bell') { w.cue('vcatch', a.x); w.shake(4); w.set(a, 'three'); return true; }
    a.face = h.x > a.x ? 1 : -1; this.want = null; w.chain.link = null; h.vx = h.vy = 0; h.freeze = 0; h.face = a.face > 0 ? -1 : 1; this.held = 0; w.set(a, 'catch'); w.set(h, 'seized'); w.say({ k: 'spark', x: a.x + a.face * 30, z: a.z, y: 70, dir: a.face, kind: 'iron', big: true }); w.shake(6); return true;
  }
  private hold(w: World, a: Actor) {
    const h = w.hero; if (h.move !== 'seized') return; this.beside(w, h, a); const k = Math.min(1, ++this.held / 9); h.x += (a.x + a.face * FIST.x - h.x) * k; h.y += (FIST.y - h.y) * k; if (!w.land) h.z += (a.z + 1 - h.z) * k; h.vy = 0;
  }
  /** On one floor with him, wherever he stood. */
  private beside(w: World, h: Actor, a: Actor) { if (w.land && h.at !== a.at) { h.y += h.at! - a.at!; h.at = a.at; h.z = -a.at!; } }
  private throw(w: World, a: Actor) { const h = w.hero; if (h.move !== 'seized') return; h.x = a.x - a.face * 22; h.y = 66; h.move = ''; w.set(h, 'idle'); w.hurt(h, TOSS, { ...a, x: a.x }, -a.face); }

  /* ---------- half of him, and the end ---------- */
  wear(w: World, a: Actor) {
    if (w.run && w.phase === 1 && a.hp <= a.max / 2) { a.poise = 0; this.quiet(w); w.phase = 2; w.slow = 26; a.move = ''; w.set(a, 'hurt'); w.play(roused()); return; }
    if (w.phase === 1 && a.hp <= a.max / 2) { a.hp = a.max / 2; a.poise = 0; this.quiet(w); w.slow = 40; w.flash(.7); w.set(a, 'bow'); this.grasp = new Grasp(0, 0); return; }
    if (a.hp <= 0) { a.hp = 0; a.y = 0; this.quiet(w); w.slow = 70; w.flash(1); w.set(a, 'dying'); w.play(w.run ? leavesIt() : mercy()); return; }
    if (a.poise >= (w.phase === 2 ? 135 : 115) && a.move !== 'hurt') { a.poise = 0; this.want = null; if (w.hero.move === 'seized') w.set(w.hero, 'idle'); a.move = ''; w.set(a, 'hurt'); }
  }
  stagger(w: World, a: Actor) { if (this.grasp || w.scene || a.hp <= 0 || a.move === 'hurt') return; this.want = null; a.poise = 0; w.set(a, 'hurt'); }
  private quiet(w: World) { this.want = null; this.marks = 0; this.show = false; this.count = 0; this.kind = ''; w.slag.still(); w.rings = []; if (w.hero.move === 'seized') w.set(w.hero, 'idle'); }

  /** The floor opens under him. `pull`: he fights it. */
  drag(w: World, pull: boolean) {
    const g = this.grasp, h = w.hero, a = w.sevrin; if (!g || !a || h.hp <= 0 || w.mount.on) return; g.t++; if (g.t <= DRAG.come) this.beside(w, h, a);
    if (g.t <= DRAG.reel) { // the last blow drives them apart: the floor needs room
      const dir = a.x >= h.x ? 1 : -1; a.face = dir > 0 ? -1 : 1; const need = Math.max(0, DRAG.room - Math.abs(a.x - h.x)) / (DRAG.reel + 1 - g.t), to = Math.max(w.cam + 60, Math.min(w.cam + 580, a.x + dir * need)); h.x -= dir * (need - Math.abs(to - a.x)); a.x = to;
    }
    else if (g.t < DRAG.come && Math.abs(a.x - h.x) < DRAG.room - 8) h.x = a.x + a.face * (DRAG.room - 8); // he keeps his distance
    if (g.t === 30) w.mood = 'cold'; if (g.t === 40) { w.cue('deep', h.x); w.shake(3); }
    if (g.t < DRAG.come) return;
    if (g.t === DRAG.come) { h.hp = Math.max(h.hp, 30); h.y = 0; h.vx = h.vy = 0; w.hot = 0; w.great = null; (g as { x: number }).x = h.x = Math.max(w.cam + 70, Math.min(w.cam + 570, h.x)); (g as { z: number }).z = h.z; w.set(h, 'sink'); w.shake(6); return; }
    if (g.t < DRAG.come + DRAG.close) return;
    if (g.depth < 1) {
      if (pull && g.pulls < DRAG.most) { g.pulls += DRAG.pull; g.depth = Math.max(.04, g.depth - DRAG.pull); w.cue('mtug', h.x, .8 + g.depth * .3); w.shake(2); }
      this.deeper(w, g, 1 / DRAG.down); if (this.level(g.depth) > 1 && a.move === 'bow') w.set(a, 'watch'); return;
    }
    g.after++; if (g.after === 90) w.voice('sevrin_sleep'); if (g.after === 230) w.set(a, 'away'); if (g.after === 350) { w.over = true; w.say({ k: 'end' }); }
  }
  /** A little further down, until only the sword is left. */
  deeper(w: World, g: Grasp, by: number) {
    const h = w.hero, was = this.level(g.depth); g.depth = Math.min(1, g.depth + by); const now = Math.max(was, this.level(g.depth)); if (now > w.beat(h)) w.stepTo(h, w.def(h).steps.findIndex(s => s.beat === now)); if (g.depth >= 1) { w.set(h, 'gone'); w.cue('gdrag', h.x); w.shake(3); }
  }
  /** Which beat of `sink` it is at a depth. He never gets back to an earlier one: pulling only lifts him. */
  private level(d: number) { return d < .1 ? 0 : d < .28 ? 1 : d < .46 ? 2 : d < .66 ? 3 : d < .86 ? 4 : 5; }
  /** He comes back up through the floor. */
  rise(w: World) { w.play(counted()); }
}
