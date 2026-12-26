// His own cell, the one next to it, and the last one, with the door. He comes back up through the floor he went down through, because of a shackle that was made for a child.
// Behind his wall a child is crying. He breaks the wall, and it is a boy, who hides from him. The way out is behind the next one, and by then they have been heard.
// How the rooms look is in rooms.ts, who lives there in lad.ts, what happens between the two of them in scenes.ts.
import { DEN } from './kin';
import { Lad } from './lad';
import { HOLE } from './rooms';
import { within } from './pace';
import { climbsOut, somebodyComes, someoneSmall } from './scenes';
import type { Actor, World } from './world';

/** Blows each wall takes. */
const BLOWS = [5, 3] as const;
/** How deep in the hole he begins. Ticks until he hears it for the first time, and from one time to the next. How fast the light comes into a room. How long nobody comes between two fights. */
const DEEP = 92, FIRST = 40, SOBS = 200, DAWNS = 1 / 54, LULL = 190;

export type Part = 'up' | 'cries' | 'strike' | 'boy' | 'out' | 'fight' | 'free';

export class Den {
  part: Part; t = 0;
  /** Which of the two walls are down, how many blows each of them has taken, and how far the light has come into each of the three rooms, 0 to 1. */
  readonly open: [boolean, boolean]; readonly blows: [number, number] = [0, 0]; readonly lit: [number, number, number];
  /** How deep he still is in the hole he comes out of. */
  low = 0;
  /** And how far behind the street, until he has both feet on it. */
  back = 0;
  private lull = 0;

  constructor(w: World, wave: number, intro: boolean) {
    const late = wave > 0; this.open = [late, late]; this.lit = late ? [1, 1, 1] : [1, 0, 0]; this.part = late ? 'fight' : 'cries'; w.quiet = true; w.mood = 'cold';
    if (late) { w.lad = new Lad(w, DEN.bunk, 0, -1); w.yard!.later(70, q => this.comes(q, wave)); return; }
    if (intro) { this.part = 'up'; this.low = DEEP; this.back = HOLE.back; w.hero.z = 0; w.play(climbsOut()); } this.breaks(w, 0);
  }
  private to(p: Part) { this.part = p; this.t = 0; }
  most(i: 0 | 1) { return BLOWS[i]; }
  /** Where the wall stands that he has in front of him, and how far to the right anybody can go. */
  private face(i: 0 | 1) { return DEN.walls[i] - DEN.thick - 10; }
  edge() { return this.open[0] ? this.open[1] ? DEN.wide - 22 : this.face(1) : this.face(0); }

  /** A wall, and his blade. After the first blow nobody cries behind it any more. */
  private breaks(w: World, i: 0 | 1) {
    const x = this.face(i); w.yard!.put({ name: 'wall', x: x + 6, how: 'strike', need: BLOWS[i], near: 34, each: (q, me, n) => { if (this.part === 'cries') { this.to('strike'); q.say({ k: 'cue', name: 'boygasp', x: DEN.bed, level: .6 }); } this.blows[i] = n; q.cue('rcrack', x, .9 + n * .05); q.cue('effort', q.hero.x); q.shake(4 + n * 1.5); q.say({ k: 'spark', x: x + 6, z: q.hero.z, y: 36, dir: -1, kind: 'stone', big: true }); }, done: q => this.falls(q, i) });
  }
  private falls(w: World, i: 0 | 1) {
    const x = DEN.walls[i]; this.open[i] = true; this.blows[i] = BLOWS[i]; w.cue('rbreak', x); w.cue('rfall', x + 20); w.cue('burst', x, .8); w.shake(14); w.flash(.35); w.say({ k: 'breach', x }); w.mood = 'hope';
    if (i) { w.play(somebodyComes()); return; }
    this.to('boy'); w.lad = new Lad(w, DEN.bed, 0, -1); w.lad.does(w, 'duck'); w.play(someoneSmall());
  }
  /** He knows what is behind the next wall. */
  leads(w: World) { this.to('out'); this.breaks(w, 1); }

  /** One tick, after everything else. */
  fly(w: World) {
    this.t++; const h = w.hero; for (const i of [1, 2] as const) if (this.open[i - 1]) this.lit[i] = Math.min(1, this.lit[i] + DAWNS);
    for (const t of w.yard!.things) if (t.name === 'wall') t.z = h.z; // a wall is everywhere along the street
    if (h.move === 'climb') { const on = w.beat(h), t = w.into(h); this.low = Math.max(0, on ? 5 - t : DEEP - t * 1.5); this.back = on ? HOLE.back * (1 - t / 18) : HOLE.back; } else this.low = this.back = 0;
    if (this.part === 'up' && !w.scene) this.to('cries');
    if (this.part === 'cries' && this.t % SOBS === FIRST) w.say({ k: 'cue', name: 'sob', x: DEN.bed, level: .5 });
    if (this.part === 'fight' && !w.locked) { if (++this.lull === LULL) { w.cue('jdoor', DEN.door); w.rush(w.wave + 1); } } else this.lull = 0;
  }
  /** Those who heard the wall come through the door. */
  comes(w: World, wave = 1) { this.to('fight'); w.quiet = false; w.mood = 'cold'; w.cue('jdoor', DEN.door); w.shake(3); w.lad!.stay(-1); w.rush(wave); }
  /** Where they come in: by the door, or out of the hole and from behind. */
  enters(w: World, a: Actor, right: boolean) { a.x = right ? DEN.door - 8 : w.cam + 26; a.z = right ? 2 : a.z; a.face = right ? -1 : 1; if (right) { a.move = ''; w.set(a, 'walk'); } }
  /** The last of them lies still, and the door is open. */
  won(w: World) { this.to('free'); w.quiet = true; w.locked = false; w.mood = 'hope'; w.yard!.put({ name: 'way', how: 'go', back: true, near: 28, stays: true, far: DEN.door, x: DEN.door }); }

  /** What is in the picture: his cell alone in the dark, then two of them, then everything. */
  eye(w: World) {
    const h = w.hero, free = h.x - 320 + h.face * 26, most = DEN.wide - 640; if (!this.open[0]) return -165; if (w.locked || this.part === 'fight') return most;
    return this.open[1] ? Math.max(-90, Math.min(most, free)) : Math.max(-165, Math.min(176, free));
  }
  /** Nobody walks through a wall. */
  holds(a: Actor) { a.x = within(Math.max(26, Math.min(this.edge(), a.x)) - a.x, 99) + a.x; }
}
