// The last one. She stands behind the street, up to her waist in the sea, and her hand comes up through the mirror under his feet.
// Before every blow she groans with the voice of one of the four he has killed, so whoever remembers them knows what is coming.
// Half way she calls him. From then on no blade can win: it heals her, and her hand only does what somebody much smaller does in the water down there (once.ts). When he has laid the sword down, she is all that is left to go to.
// Her pictures and timing are in child.ts, what she looks like in brine.ts.
import { Once } from './once';
import { letGo, theyMeet } from './scenes';
import { within } from './pace';
import type { Actor, Pad, World } from './world';

/** How long her shadow lies under him before the hand comes, in the first half and in the second. */
export const SHADE = { snatch: 52, slap: 44, again: 27, knock: 40, rake: 46, call: 36 } as const;
type Want = 'snatch' | 'slap' | 'knock' | 'rake' | 'call';
/** Whose groan it is, and what she does while she makes it. */
const GROAN: Record<Want, readonly [cue: string | null, body: Body]> = { snatch: [null, 'look'], slap: ['oiron', 'deep'], knock: ['obell', 'lift'], rake: ['ochain', 'reach'], call: ['ostorm', 'scream'] };
/** What can be seen of her behind the street. */
export type Body = 'calm' | 'look' | 'lift' | 'scream' | 'reach' | 'deep' | 'pain' | 'fallen' | 'rise' | 'press' | 'sing' | 'cry' | 'open' | 'sleeps' | 'woken' | 'dims' | 'dark';
/** So much of him is left when she stops of her own accord. She doesn't know why. */
export const SPARE = 9;
/** How long he has to stand still before the point of the sword goes down, and how long he has to hold his guard before his hand opens. */
export const LAY = { still: 130, open: 84 } as const;
/** How near its body comes to him and how far away it stays, how close to the end of the place it goes, and how long one of its steps is. */
export const BESIDE = { near: 150, far: 215, edge: 110, step: 56 } as const;
/** The last way: how far from him she stands, how near he has to come, how fast he gets on, how deep he and she stand in it at the end, and in how many ticks what was around her has gone under. */
export const WAY = { far: 470, near: 34, step: .92, deep: 33, small: 13, sinks: 230 } as const;
/** So many times his blade has to have hurt her, or met her stick, until he is shown what else he can do. */
const SEES = { hurt: 2, met: 8 } as const;

export class Waif {
  /** Where she stands, how she is turned, what she looks like just now and for how long she has. */
  x = 700; face: 1 | -1 = -1; body: Body = 'calm'; since = 0; private till = 0;
  /** How far she has come up out of the sea, 0 to 1, and in how many ticks the rest follows. */
  up = 1; rising = 0; /** So much of it is to be seen when it is down on its knees. */ knees = 1;
  /** How far the hand has come up under the mirror, 0 to 1. Zero while it is somewhere else. */
  shade = 0;
  /** He knows who she is. */
  known = false;
  /** The second half: he and she as they were, in the water. */
  once: Once | null = null;
  /** Ticks he has been standing there without doing anything, and ticks he has held his guard with the sword lowered. */
  still = 0; laid = 0; /** How often he has cut her since. */ healed = 0;
  /** For how many ticks he has stood there with nothing in his hands, waiting for the evening to end as it always did. -1 before that. */
  bare = -1;
  /** Nothing is left of her but herself, out there in the water. `look`: what one sees instead of him. */
  small: Actor | null = null; look: number | null = null; sinks = false;
  /** The last way. `sunk` 0 to 1: how much of him the sea has taken back. */
  way: { t: number; said: number; from: number; dir: 1 | -1 } | null = null; sunk = 0;
  private want: Want | null = null; private deck: Want[] = []; private last: Want | null = null; private left = 0; private aim = 0; private dir: 1 | -1 = 1; private whispered = 0; private drowns = false; private cried = -99;

  /** How far it has waded, and how fast it goes just now. */
  waded = 0; pace = 0;
  /** Where it wants to stand: beside him, never behind him, so that he has the light at his back and not its body. It only goes over to his other side when there is no room left on this one. */
  stands(w: World, h: Actor) {
    const room = (s: number) => s > 0 ? w.wide - BESIDE.edge - h.x : h.x - BESIDE.edge; let side = this.x >= h.x ? 1 : -1; if (room(side) < BESIDE.near - 40) side = -side;
    const far = (this.x - h.x) * side; return far < BESIDE.near ? h.x + side * BESIDE.near : far > BESIDE.far ? h.x + side * BESIDE.far : this.x;
  }
  /** One tick on its way there. */
  wades(w: World, to: number, most: number) { this.pace += within(within((to - this.x) * .07, most) - this.pace, most * .06); const n = Math.floor(this.waded / BESIDE.step); this.x += this.pace; this.waded += Math.abs(this.pace); if (Math.floor(this.waded / BESIDE.step) !== n) w.cue('wade', this.x, .5, .55); }

  /** From here on he knows that somebody is in there. */
  begins(w: World) { this.known = true; this.once = new Once(w); this.show('sing'); }
  /** The bar is hers only as long as there is something to win. */
  get beyond() { return this.bare >= 0 || !!this.small; }

  show(b: Body, ticks = 0) { if (this.body !== b) { this.body = b; this.since = 0; } this.till = ticks; }
  /** While one saw something else it has happened: no way over to it any more. */
  sudden = false;
  /** Everything of hers that isn't the hand. */
  fly(w: World) {
    const a = w.child; if (!a) return; const h = w.hero; this.since++; if (this.till > 0 && --this.till === 0) this.show(this.known ? 'sing' : 'calm');
    if (this.sinks) this.up = Math.max(0, this.up - 1 / WAY.sinks); else if (this.rising > 0 && this.up < 1) this.up = Math.min(1, this.up + 1 / this.rising); else if (this.up > this.knees) this.up = Math.max(this.knees, this.up - 1 / WAY.sinks); if (this.small) { w.moves(this.small); if (!w.keeper) this.floats(w); return; }
    if (w.turned || w.keeper) return; if (!w.scene) { this.wades(w, this.stands(w, h), 1.1); if (Math.abs(h.x - this.x) > 60) this.face = h.x > this.x ? 1 : -1; if (this.bare >= 0) this.bare++; else if (this.once?.known) this.lay(w, h); }
    this.once?.tick(w); if (this.shade > 0 && a.move !== 'idle') this.shade = Math.max(0, this.shade - .07);
  }

  /** One tick of thought. */
  think(w: World, a: Actor) {
    const h = w.hero; if (this.beyond) return;
    if (this.known) { if (a.move === 'tremble') { if (--a.wait <= 0) w.set(a, 'dip'); } else if (a.move === 'idle' && h.hp <= SPARE + 1) this.halt(w, a); return; }
    if (a.move === 'rake') { a.x += this.dir * 6.4; a.z += within(h.z - a.z, .3); if (++a.aim > 112) this.sink(w, a, 30); return; }
    if (a.move === 'slap' || a.move === 'press' || a.move === 'knock') { if (a.step < 3 && a.move !== 'knock') { a.x += within(h.x - a.face * 14 - a.x, 1.5); a.z += within(h.z - a.z, 1); } return; }
    if (a.move !== 'idle') return;
    if (h.hp <= 0) return;
    if (a.wait > 0) { a.wait--; this.shade = 0; a.x += within(h.x - a.x, 3); a.z += within(h.z - a.z, 1.6); return; }
    if (!this.want) this.pick(w, a);
    const q = this.want!, long = q === 'slap' && this.left < 3 ? SHADE.again : SHADE[q]; this.shade = Math.min(1, this.shade + 1 / long);
    if (q === 'rake') { a.x = this.dir > 0 ? w.cam - 30 : w.cam + 670; a.z = within(h.z - 37, 30) + 37; }
    else if (q === 'call') { a.x += within(this.aim - a.x, 9); a.z += within(38 - a.z, 2); }
    else if (this.shade < .8) { a.x += within(h.x - a.x, 4.6); a.z += within(h.z - a.z, 2.2); }
    if (this.shade >= 1) this.start(w, a, q);
  }
  private pick(w: World, a: Actor) {
    // like a hand of cards: all five come round before one of them comes again
    if (!this.deck.length) this.deck = ['snatch', 'slap', 'knock', 'rake', 'call']; const ok = this.deck.filter(m => m !== this.last), q = ok[Math.floor(w.rand() * ok.length)] ?? this.deck[0], h = w.hero; this.deck = this.deck.filter(m => m !== q);
    this.want = q; this.shade = .01; this.left = q === 'slap' ? 3 : q === 'knock' ? 2 : 1; this.dir = w.rand() < .5 ? 1 : -1; this.aim = Math.max(w.cam + 90, Math.min(w.cam + 550, h.x + (h.x > w.cam + 320 ? -1 : 1) * 132));
    const [cue, body] = GROAN[q]; this.show(body, q === 'call' ? 190 : q === 'slap' ? 210 : q === 'knock' ? 150 : 96); if (q === 'rake') this.face = this.dir > 0 ? -1 : 1; if (cue) w.cue(cue, q === 'rake' ? (this.dir > 0 ? w.cam + 40 : w.cam + 600) : this.x); w.cue('oshade', a.x);
  }
  private start(w: World, a: Actor, q: Want) {
    const h = w.hero; a.y = 0; a.poise = 0; a.face = h.x > a.x ? 1 : -1;
    if (q === 'rake') { a.face = this.dir; a.aim = 0; this.done(q); w.set(a, 'rake'); return; }
    if (q === 'call') { this.done(q); w.set(a, 'call'); for (let i = 0; i < 4; i++) w.storm.call(w, i * 36, a, 50, 12); return; }
    if (q === 'slap') { a.face = this.x > a.x ? -1 : 1; this.left--; if (this.left) { w.set(a, 'slap'); this.shade = 0; return; } this.done(q); w.set(a, 'press'); return; }
    if (q === 'knock') { this.done(q); this.left = 1; w.set(a, 'knock'); return; }
    this.done(q); w.set(a, 'snatch');
  }
  private done(q: Want) { this.last = q; this.want = null; this.shade = Math.min(this.shade, .6); }
  /** What follows when a move of the hand has run its course. */
  after(w: World, a: Actor) {
    if (this.known || w.scene) { this.sink(w, a, 0); return; }
    if (a.move === 'slap') { a.move = 'idle'; a.step = 0; a.t = 0; this.shade = .01; w.cue('oshade', a.x); return; }
    if (a.move === 'knock') { if (this.left-- > 0) { a.move = ''; w.set(a, 'knock'); return; } w.set(a, 'drag'); return; }
    this.sink(w, a, 34 + w.rand() * 36);
  }
  private sink(w: World, a: Actor, wait: number) { a.wait = wait; this.shade = 0; w.set(a, 'idle'); }
  /** What her pictures set loose. */
  act(w: World, a: Actor, pic: string) { if (a.move === 'knock' && pic === 'gh5' && !w.scene) w.rings.push({ x: a.x, z: a.z, r: 20, spent: false }); }

  /** A blow of his has reached her hand. */
  wear(w: World, a: Actor, dmg: number) {
    if (this.known) { // what he takes from her comes back to her, and more
      a.hp = Math.min(a.max, a.hp + dmg * 3); this.still = 0; this.show('cry', 110); if (w.tick - this.cried > 40) { this.cried = w.tick; this.healed++; w.cue('ocry', this.x); if (this.healed === 2 || this.healed % 5 === 0) this.whisper(w); } w.say({ k: 'heal', x: a.x, z: a.z }); this.once?.hurts(w); if (a.move !== 'hurt') { a.poise = 0; a.y = 0; a.move = ''; w.set(a, 'hurt'); } return;
    }
    if (w.phase === 1 && a.hp <= a.max / 2) { a.hp = a.max / 2; a.poise = 0; this.quiet(w); this.show('pain'); w.slow = 44; w.flash(.8); a.move = ''; w.set(a, 'leave'); w.mirrors(true); return; }
    if (a.poise >= 150 && a.move !== 'hurt') this.stagger(w, a);
  }
  stagger(w: World, a: Actor) { if (w.scene || a.move === 'hurt' || this.beyond) return; this.want = null; this.left = 0; this.shade = 0; a.poise = 0; a.y = 0; a.move = ''; w.set(a, 'hurt'); if (!this.known) this.show('pain', 40); else this.once?.hurts(w); w.storm.still(); }
  /** For his full bar she has to be there. */
  drawn(w: World, a: Actor) { if (a.move !== 'idle' || this.beyond) return; const h = w.hero; a.x = Math.max(w.cam + 60, Math.min(w.cam + 580, h.x + h.face * 96)); a.z = h.z; this.shade = 0; this.want = null; w.set(a, 'press'); w.stepTo(a, 2); }
  private quiet(w: World) { this.want = null; this.left = 0; this.shade = 0; w.rings = []; w.storm.still(); }

  /* ---------- the sword goes down ---------- */
  /** What another mother told him, for whoever goes on striking. */
  private whisper(w: World) { if (w.tick - this.whispered < 600 && this.whispered) return; this.whispered = w.tick; w.voice('veyra_put', true); }
  /** He has tried it often enough: now he is shown the key with which that evening ended. */
  get sees() { return this.healed >= SEES.hurt || (this.once?.met ?? 0) >= SEES.met; }
  /** He is somewhere between fighting and not fighting any more. */
  private lay(w: World, h: Actor) {
    if (w.great) return; const calm = /^(idle|guard|hold|lays)$/.test(h.move) && h.y <= 0;
    if (!calm || h.hp <= 0) { this.still = 0; this.laid = 0; return; } this.still += this.sees && h.move === 'hold' ? 4 : 1; if (this.still === 1 || h.move !== 'lays' && this.still < LAY.still) return;
    if (h.move !== 'lays') { h.vx = 0; w.set(h, 'lays'); w.cue('adrag', h.x, .8); if (!this.drowns) { this.drowns = true; w.voice('demon_drown'); } }
  }
  /** His hands while the sword is lowered: a blow raises it again, the guard opens his fingers. Says whether he has let go. */
  lowered(w: World, h: Actor, p: Pad): boolean {
    if (!p.guard) { this.laid = Math.max(0, this.laid - 2); return false; } if (++this.laid < LAY.open) return false; this.quiet(w); w.play(letGo()); return true;
  }
  /** Her hand is over him, and stays there. */
  private halt(w: World, a: Actor) { const h = w.hero; a.x = h.x + (h.x > w.cam + 320 ? -46 : 46); a.z = h.z; a.face = h.x > a.x ? 1 : -1; a.wait = 110; w.set(a, 'tremble'); this.show('press', 120); this.whisper(w); h.hp = Math.min(100, h.hp + 26); }

  /* ---------- the last way ---------- */
  /** What was around her is still there. Under it, up to her waist in the sea, stands somebody who is nine years old by now, and hasn't grown a day. */
  waits(w: World) { const h = w.hero; this.known = true; this.x = h.x + WAY.far; this.face = -1; this.show('open'); this.small = w.person('girl', this.x, 40, -1, 100); w.set(this.small, 'stand'); this.look = this.x; w.set(h, 'bare'); }
  /** Her boat has come along with her. He has to go past it. */
  private floats(w: World) { const y = w.yard; if (!y) return; const b = y.get('little'); if (b) b.y = Math.sin(w.tick / 27) > .2 ? 1 : 0; else y.put({ name: 'little', pic: 'toy', x: this.small!.x + this.face * WAY.far * .42, z: 57, still: true, stays: true }); }
  begin(w: World) { const h = w.hero; this.look = null; this.way = { t: 0, said: 0, from: h.x, dir: this.small!.x > h.x ? 1 : -1 }; h.face = this.way.dir; }
  /** To her. Nothing stands in his way any more, and nothing carries him. */
  lead(w: World, h: Actor, p: Pad) {
    const g = this.way!, d = g.dir, k = Math.max(0, Math.min(1, (h.x - g.from) * d / (WAY.far - WAY.near))); g.t++; h.hp = Math.max(h.hp, 1); this.sunk += (Math.max(this.sunk, .12 + k * .88) - this.sunk) * .03; h.z += within(40 - h.z, .5); h.face = d; h.y = 0; h.vx = 0;
    if (g.said === 0 && k > .13) { g.said = 1; w.voice('papa_coming'); } if (g.said === 1 && k > .47) { g.said = 2; w.set(this.small!, 'reach'); } if (g.said === 2 && k > .78) { g.said = 3; w.voice('girl_papa'); }
    if (p.x * d > .2) { w.set(h, 'wade'); h.x += d * WAY.step * (1 - this.sunk * .42); } else w.set(h, 'bare');
    if (k >= 1) { this.way = null; this.sunk = 1; w.play(theyMeet()); }
  }
}
