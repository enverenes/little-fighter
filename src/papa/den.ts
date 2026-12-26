// His own cell, the one next to it, and the one after that. He comes back up through the floor he went down through, and this time he is the one who knocks.
// Nobody answers. He breaks the wall, three years too late, and sees it from her side. Then somebody knocks back after all, from the other wall.
// How the rooms look is in rooms.ts, who lives in the last one in lad.ts, what is said there in scenes.ts.
import { DEN, LIGHTS } from './kin';
import { Lad } from './lad';
import { HOLE } from './rooms';
import { within } from './pace';
import { climbsOut, theSame, whoKnocked } from './scenes';
import { note, NOTES, until } from './tune';
import type { Actor, World } from './world';

/** Blows each wall takes. How many knocks he gives the second one before somebody else goes on with it. */
const BLOWS = [5, 3] as const, BEGINS = 3;
/** How deep in the hole he begins. Ticks nobody answers him. Ticks until it begins on the other side, and between two times it does. How fast the light comes into a room. How long nobody comes between two fights. */
const DEEP = 92, SILENCE = 210, HEARS = 212, AGAIN = 470, DAWNS = 1 / 54, LULL = 190;

export type Part = 'up' | 'knock' | 'silence' | 'strike' | 'hers' | 'calls' | 'answers' | 'boy' | 'song' | 'same' | 'fight' | 'free';

export class Den {
  part: Part; t = 0;
  /** Which of the two walls are down, how many blows each of them has taken, and how far the light has come into each of the three rooms, 0 to 1. */
  readonly open: [boolean, boolean]; readonly blows: [number, number] = [0, 0]; readonly lit: [number, number, number];
  /** How deep he still is in the hole he comes out of. */
  low = 0;
  /** And how far behind the street, until he has both feet on it. */
  back = 0;
  private lull = 0; private calling = 0; private saw = false;

  constructor(w: World, wave: number, intro: boolean) {
    const late = wave > 0; this.open = [late, late]; this.lit = late ? [1, 1, 1] : [1, 0, 0]; this.part = late ? 'fight' : 'knock'; w.quiet = true; w.mood = 'cold';
    if (late) { w.lad = new Lad(w, DEN.bunk, 0, -1); w.yard!.later(70, q => this.comes(q, wave)); return; }
    if (intro) { this.part = 'up'; this.low = DEEP; this.back = HOLE.back; w.hero.z = 0; w.play(climbsOut()); } this.asks(w, 0, NOTES);
  }
  private to(p: Part) { this.part = p; this.t = 0; }
  most(i: 0 | 1) { return BLOWS[i]; }
  /** Where the wall stands that he has in front of him, and how far to the right anybody can go. */
  private face(i: 0 | 1) { return DEN.walls[i] - DEN.thick - 10; }
  edge() { return this.open[0] ? this.open[1] ? DEN.wide - 22 : this.face(1) : this.face(0); }

  /** One knock for every press, and every knock is the next note of what she knocked. */
  private asks(w: World, i: 0 | 1, need: number) {
    const x = this.face(i); w.yard!.put({ name: 'knock', x, how: 'mash', need, near: 40, pose: 'rap', each: (q, me, n) => { q.cue('tap', x + 14, note(Math.max(1, n) - 1)); q.say({ k: 'knock', x: x + 12, z: q.hero.z, y: 40 }); }, done: q => {
      if (i) { this.to('answers'); q.yard!.later(26, r => this.goes(r, BEGINS, NOTES)); q.yard!.later(26 + Math.round((until(NOTES - 1) - until(BEGINS)) * 60) + 46, r => this.breaks(r, 1)); }
      else { this.to('silence'); q.yard!.later(SILENCE, r => { this.breaks(r, 0); r.mood = 'rage'; }); }
    } });
  }
  /** Somebody else knocks, behind the second wall. */
  private goes(w: World, from: number, to: number) { for (let i = from; i < to; i++) w.yard!.later(1 + Math.round((until(i) - until(from)) * 60), q => { if (this.open[1]) return; q.say({ k: 'cue', name: 'tap', x: this.face(1) + 40, pitch: note(i), level: .85 }); q.say({ k: 'knock', x: this.face(1) + 14, z: 8, y: 34 }); }); }
  /** Now his blade does it. */
  private breaks(w: World, i: 0 | 1) {
    this.to('strike'); const x = this.face(i); w.yard!.put({ name: 'wall', x: x + 6, how: 'strike', need: BLOWS[i], near: 34, each: (q, me, n) => { this.blows[i] = n; q.cue('rcrack', x, .9 + n * .05); q.cue('effort', q.hero.x); q.shake(4 + n * 1.5); q.say({ k: 'spark', x: x + 6, z: q.hero.z, y: 36, dir: -1, kind: 'stone', big: true }); }, done: q => this.falls(q, i) });
  }
  private falls(w: World, i: 0 | 1) {
    const x = DEN.walls[i]; this.open[i] = true; this.blows[i] = BLOWS[i]; w.cue('rbreak', x); w.cue('rfall', x + 20); w.cue('burst', x, .8); w.shake(14); w.flash(.35); w.say({ k: 'breach', x }); w.mood = 'hope';
    if (i) { this.to('boy'); w.lad = new Lad(w, DEN.boy, 10, -1); w.lad.does(w, 'start'); w.play(whoKnocked()); return; }
    this.to('hers'); w.yard!.put({ name: 'draws', x: DEN.draws, z: 0, y: 30, back: true, near: 40, waits: () => this.t < 60, done: q => { q.cue('under', q.hero.x); q.yard!.later(26, r => r.say({ k: 'seen', pic: 'wall' })); q.yard!.later(28, () => this.to('calls')); } });
  }
  /** He has heard the same song from him, up to the same note. */
  sings(w: World) { this.to('song'); const a = w.lad!.a; w.yard!.put({ name: 'song', x: a.x - 34, z: a.z + 6, near: 110, pose: 'lower', waits: q => q.hero.move === 'climb', done: q => { this.to('same'); q.play(theSame()); } }); }

  /** One tick, after everything else. */
  fly(w: World) {
    this.t++; const h = w.hero; for (const i of [1, 2] as const) if (this.open[i - 1]) this.lit[i] = Math.min(1, this.lit[i] + DAWNS);
    for (const t of w.yard!.things) if (t.name === 'knock' || t.name === 'wall') t.z = h.z; // a wall is everywhere along the street
    if (h.move === 'climb') { const on = w.beat(h), t = w.into(h); this.low = Math.max(0, on ? 5 - t : DEEP - t * 1.5); this.back = on ? HOLE.back * (1 - t / 18) : HOLE.back; } else this.low = this.back = 0;
    if (this.part === 'up' && !w.scene) this.to('knock');
    if (this.part === 'hers' && !this.saw && h.x > DEN.walls[0] + 60 && this.t > 50) { this.saw = true; w.mood = 'cold'; }
    if (this.part === 'fight' && !w.locked) { if (++this.lull === LULL) { w.cue('jdoor', DEN.door); w.rush(w.wave + 1); } } else this.lull = 0;
    if (this.part === 'calls') {
      if (this.t === 1) { w.set(h, 'idle'); h.face = -1; }
      for (let i = 0; i < 4; i++) { if (this.t === LIGHTS.his + i * LIGHTS.step) w.say({ k: 'cue', name: 'chime', x: DEN.tall, level: .4, pitch: .7 + i * .1 }); if (i < 3 && this.t === LIGHTS.hers + i * LIGHTS.step) w.say({ k: 'cue', name: 'scratch', x: DEN.tall, level: .3, pitch: 1.3 + i * .12 }); } // she has gone on with what he began
      if (this.t < HEARS) return;
      if (this.calling-- <= 0) { this.calling = AGAIN; w.mood = 'hope'; this.goes(w, 0, NOTES); } if (this.t === HEARS + 24) h.face = 1; if (this.t === HEARS + 300) this.asks(w, 1, BEGINS);
    }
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
    return this.open[1] ? Math.max(this.part === 'boy' ? 330 : -90, Math.min(most, free)) : Math.max(-165, Math.min(176, free));
  }
  /** Nobody walks through a wall. */
  holds(a: Actor) { a.x = within(Math.max(26, Math.min(this.edge(), a.x)) - a.x, 99) + a.x; }
}
