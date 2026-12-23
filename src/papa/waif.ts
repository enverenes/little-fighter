// The last one. She stands behind the street, up to her waist in the sea, and her hand comes up through the mirror under his feet.
// Before every blow she groans with the voice of one of the four he has killed, so whoever remembers them knows what is coming.
// Half way he hears whose voice it is. From then on no blade can win: it heals her. Her pictures and timing are in child.ts, what she looks like in brine.ts.
import { within } from './pace';
import { herOwnVoice, itIsPapa, letGo } from './scenes';
import type { Actor, Pad, World } from './world';

/** How long her shadow lies under him before the hand comes, in the first half and in the second. */
export const SHADE = { snatch: 52, slap: 44, again: 27, knock: 40, rake: 46, call: 36 } as const;
type Want = 'snatch' | 'slap' | 'knock' | 'rake' | 'call';
/** Whose groan it is, and what she does while she makes it. */
const GROAN: Record<Want, readonly [cue: string | null, body: Body]> = { snatch: [null, 'look'], slap: ['oiron', 'deep'], knock: ['obell', 'lift'], rake: ['ochain', 'reach'], call: ['ostorm', 'scream'] };
/** What can be seen of her behind the street. */
export type Body = 'calm' | 'look' | 'lift' | 'scream' | 'reach' | 'deep' | 'pain' | 'fallen' | 'rise' | 'press' | 'sing' | 'cry' | 'open';
/** So much of him is left when she stops of her own accord. She doesn't know why. */
export const SPARE = 9;
/** How long he has to stand still before the point of the sword goes down, and how long he has to hold his guard before his hand opens. */
export const LAY = { still: 130, open: 84 } as const;
/** The last way: where she waits, how near he has to come, how fast he gets on, how deep he stands at the end, how often she strikes, and how long the shadow warns him. */
export const WAY = { middle: 700, far: 600, near: 108, step: .86, deep: 33, every: 176, warn: 58, back: 34 } as const;

export class Waif {
  /** Where she stands, how she is turned, what she looks like just now and for how long she has. */
  x = 700; face: 1 | -1 = -1; body: Body = 'calm'; since = 0; private till = 0;
  /** How far she has come up out of the sea, 0 to 1, and in how many ticks the rest follows. */
  up = 1; rising = 0;
  /** How far the hand has come up under the mirror, 0 to 1. Zero while it is somewhere else. */
  shade = 0;
  /** He knows who she is. */
  known = false;
  /** Ticks he has been standing there without doing anything, and ticks he has held his guard with the sword lowered. */
  still = 0; laid = 0; /** How often he has cut her since. */ healed = 0;
  /** The last way. `sunk` 0 to 1: how much of him the sea has taken back. */
  way: { t: number; next: number; blows: number; said: number; braced: boolean; from: number; dir: 1 | -1 } | null = null; sunk = 0;
  private want: Want | null = null; private deck: Want[] = []; private last: Want | null = null; private left = 0; private aim = 0; private dir: 1 | -1 = 1; private whispered = 0; private called = 0; private goal: number | null = null; private drowns = false;

  show(b: Body, ticks = 0) { if (this.body !== b) { this.body = b; this.since = 0; } this.till = ticks; }
  /** Everything of hers that isn't the hand. */
  fly(w: World) {
    const a = w.child; if (!a) return; const h = w.hero; this.since++; if (this.till > 0 && --this.till === 0) this.show(this.known ? 'sing' : 'calm');
    if (this.rising > 0 && this.up < 1) this.up = Math.min(1, this.up + 1 / this.rising); if (this.goal !== null) this.x += within(this.goal - this.x, 3.1);
    if (!w.scene && !this.way) { this.x += within((h.x * .6 + 280 - this.x) * .008, .5); if (Math.abs(h.x - this.x) > 60) this.face = h.x > this.x ? 1 : -1; }
    if (this.known && !this.way && !w.scene) this.lay(w, h);
    if (this.shade > 0 && a.move !== 'idle' && !this.way) this.shade = Math.max(0, this.shade - .07);
  }

  /** One tick of thought. */
  think(w: World, a: Actor) {
    const h = w.hero; if (this.way) return;
    if (a.move === 'tremble') { if (--a.wait <= 0) this.sink(w, a, 60); return; }
    if (a.move === 'rake') { a.x += this.dir * 6.4; a.z += within(h.z - a.z, .3); if (++a.aim > 112) this.sink(w, a, 30); return; }
    if (a.move === 'slap' || a.move === 'press' || a.move === 'knock') { if (a.step < 3 && a.move !== 'knock') { a.x += within(h.x - a.face * 14 - a.x, 1.5); a.z += within(h.z - a.z, 1); } return; }
    if (a.move !== 'idle') return;
    if (h.hp <= 0) return;
    if (a.wait > 0) { a.wait--; this.shade = 0; a.x += within(h.x - a.x, 3); a.z += within(h.z - a.z, 1.6); return; }
    if (this.known && this.still > 34) { this.shade = 0; a.wait = 20; return; } // whoever stands there and waits is not somebody she can strike
    if (this.known && h.hp <= SPARE + 1) { this.halt(w, a); return; }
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
    this.want = q; this.shade = .01; this.left = q === 'slap' ? this.known ? 2 : 3 : q === 'knock' ? 2 : 1; this.dir = w.rand() < .5 ? 1 : -1; this.aim = Math.max(w.cam + 90, Math.min(w.cam + 550, h.x + (h.x > w.cam + 320 ? -1 : 1) * 132));
    const [cue, body] = GROAN[q]; this.show(body, q === 'call' ? 190 : q === 'slap' ? 210 : q === 'knock' ? 150 : 96); if (q === 'rake') this.face = this.dir > 0 ? -1 : 1; if (cue) w.cue(cue, q === 'rake' ? (this.dir > 0 ? w.cam + 40 : w.cam + 600) : this.x); w.cue('oshade', a.x);
  }
  private start(w: World, a: Actor, q: Want) {
    const h = w.hero; a.y = 0; a.poise = 0; a.face = h.x > a.x ? 1 : -1;
    if (q === 'rake') { a.face = this.dir; a.aim = 0; this.done(q); w.set(a, 'rake'); return; }
    if (q === 'call') { this.done(q); w.set(a, 'call'); for (let i = 0; i < (this.known ? 3 : 4); i++) w.storm.call(w, i * 36, a, 50, 12); return; }
    if (q === 'slap') { a.face = this.x > a.x ? -1 : 1; this.left--; if (this.left) { w.set(a, 'slap'); this.shade = 0; return; } this.done(q); w.set(a, 'press'); return; }
    if (q === 'knock') { this.done(q); this.left = 1; w.set(a, 'knock'); return; }
    this.done(q); w.set(a, 'snatch');
  }
  private done(q: Want) { this.last = q; this.want = null; this.shade = Math.min(this.shade, .6); }
  /** What follows when a move of the hand has run its course. */
  after(w: World, a: Actor) {
    if (this.way || w.scene) { this.sink(w, a, 0); return; }
    if (a.move === 'slap') { a.move = 'idle'; a.step = 0; a.t = 0; this.shade = .01; w.cue('oshade', a.x); return; }
    if (a.move === 'knock') { if (this.left-- > 0) { a.move = ''; w.set(a, 'knock'); return; } w.set(a, 'drag'); return; }
    this.sink(w, a, this.known ? 78 + w.rand() * 40 : 34 + w.rand() * 36);
  }
  private sink(w: World, a: Actor, wait: number) { a.wait = wait; this.shade = 0; w.set(a, 'idle'); }
  /** What her pictures set loose. */
  act(w: World, a: Actor, pic: string) { if (a.move === 'knock' && pic === 'gh5' && !w.scene) w.rings.push({ x: a.x, z: a.z, r: 20, spent: false }); }

  /** A blow of his has reached her hand. */
  wear(w: World, a: Actor, dmg: number) {
    if (this.known) { // what he takes from her comes back to her, and more
      a.hp = Math.min(a.max, a.hp + dmg * 3); this.still = 0; this.show('cry', 110); if (this.healed++ % 2 === 0) w.cue('ocry', this.x); w.say({ k: 'heal', x: a.x, z: a.z }); if (this.healed % 5 === 3) this.whisper(w); if (a.poise >= 60 && a.move !== 'hurt') { a.poise = 0; a.move = ''; w.set(a, 'hurt'); } return;
    }
    if (w.phase === 1 && a.hp <= a.max / 2) { a.hp = a.max / 2; a.poise = 0; this.quiet(w); this.show('pain'); w.slow = 44; w.flash(.8); a.move = ''; w.set(a, 'leave'); w.play(herOwnVoice()); return; }
    if (a.poise >= 150 && a.move !== 'hurt') this.stagger(w, a);
  }
  stagger(w: World, a: Actor) { if (w.scene || a.move === 'hurt' || this.way) return; this.want = null; this.left = 0; this.shade = 0; a.poise = 0; a.y = 0; a.move = ''; w.set(a, 'hurt'); if (!this.known) this.show('pain', 40); w.storm.still(); }
  /** For his full bar she has to be there. */
  drawn(w: World, a: Actor) { if (a.move !== 'idle' || this.way) return; const h = w.hero; a.x = Math.max(w.cam + 60, Math.min(w.cam + 580, h.x + h.face * 96)); a.z = h.z; this.shade = 0; this.want = null; w.set(a, 'press'); w.stepTo(a, 2); }
  private quiet(w: World) { this.want = null; this.left = 0; this.shade = 0; w.rings = []; w.storm.still(); }

  /* ---------- the sword goes down ---------- */
  private whisper(w: World) { if (w.tick - this.whispered < 420 && this.whispered) return; this.whispered = w.tick; const hers = this.called++ % 2 === 0; w.voice(hers ? 'veyra_put' : 'demon_finish', hers); }
  /** He is somewhere between fighting and not fighting any more. */
  private lay(w: World, h: Actor) {
    if (w.great) return; const calm = /^(idle|guard|hold|lower)$/.test(h.move) && h.y <= 0;
    if (!calm || h.hp <= 0) { this.still = 0; this.laid = 0; return; } if (++this.still === 1 || h.move !== 'lower' && this.still < LAY.still) return;
    if (h.move !== 'lower') { h.vx = 0; w.set(h, 'lower'); w.cue('adrag', h.x, .8); if (!this.drowns) { this.drowns = true; w.voice('demon_drown'); } }
  }
  /** His hands while the sword is lowered: a blow raises it again, the guard opens his fingers. Says whether he has let go. */
  lowered(w: World, h: Actor, p: Pad): boolean {
    if (!p.guard) { this.laid = Math.max(0, this.laid - 2); return false; } if (++this.laid < LAY.open) return false; this.quiet(w); w.play(letGo()); return true;
  }
  /** Her hand is over him, and stays there. */
  private halt(w: World, a: Actor) { const h = w.hero; a.x = h.x + (h.x > w.cam + 320 ? -46 : 46); a.z = h.z; a.face = h.x > a.x ? 1 : -1; a.wait = 110; this.shade = 0; w.set(a, 'tremble'); this.show('press', 120); this.whisper(w); h.hp = Math.min(100, h.hp + 26); }

  /* ---------- the last way ---------- */
  /** She backs away, to the side where there is more sea. */
  back(w: World) { const h = w.hero, dir = h.x < WAY.middle ? 1 : -1; this.goal = h.x + dir * WAY.far; this.face = dir > 0 ? -1 : 1; this.known = true; }
  begin(w: World) {
    const a = w.child!, h = w.hero; if (this.goal === null) this.back(w); this.x = this.goal!; const dir = this.x > h.x ? 1 : -1; this.way = { t: 0, next: 120, blows: 0, said: 0, braced: false, from: h.x, dir }; h.face = dir; this.shade = 0; a.move = ''; a.y = 0; w.set(a, 'idle'); a.wait = 0;
  }
  /** His hands now: on to her, or his arms before his face. There is no way back any more. */
  lead(w: World, h: Actor, p: Pad) {
    const g = this.way!, a = w.child!, d = g.dir; g.t++; h.hp = Math.max(h.hp, 1); const k = Math.max(0, Math.min(1, (h.x - g.from) * d / (WAY.far - WAY.near))), deep = Math.max(this.sunk, k); this.sunk += (deep - this.sunk) * .03; h.z += within(40 - h.z, .5) + (Math.abs(p.z) > .3 ? Math.sign(p.z) * .4 : 0); h.face = d; h.y = 0; h.vx = 0;
    if (g.said === 0 && k > .14) { g.said = 1; w.voice('child_papa'); this.show('look', 150); } if (g.said === 1 && k > .42) { g.said = 2; w.voice('girl_waited'); this.show('cry', 170); } if (g.said === 2 && k > .7) { g.said = 3; w.voice('girl_papa'); this.show('sing', 200); }
    // her hand: every time a little later and a little weaker, and in the end it only hangs there
    if (a.move === 'idle') {
      if (k >= .82) { a.x = this.x - d * 56; a.z = 44; a.face = d > 0 ? -1 : 1; this.shade = 0; w.set(a, 'tremble'); this.show('press'); }
      else if (g.t > g.next) { if (this.shade === 0) { w.cue('oshade', h.x); this.show('press', 90); } this.shade = Math.min(1, this.shade + 1 / WAY.warn); a.x = h.x + d * 24; a.z = h.z - 1; a.face = d > 0 ? -1 : 1; if (this.shade >= 1) { w.set(a, 'snatch'); a.struck = [h.id]; } }
    } else if (a.move === 'snatch' && a.step === 0 && a.t === 2) {
      g.blows++; g.next = g.t + WAY.every + g.blows * 26; this.shade = 0;
      if (g.braced) { w.set(h, 'endure'); h.x -= d * 6; w.cue('block', h.x, .8); w.shake(3); } else { h.move = ''; w.set(h, 'struck'); h.x -= d * Math.max(8, WAY.back - g.blows * 6); w.shake(8); w.say({ k: 'spark', x: h.x, z: h.z, y: 26, dir: -d, kind: 'water', big: true }); }
    }
    if (h.move === 'struck') return; g.braced = p.guard;
    if (p.guard) w.set(h, 'endure'); else if (p.x * d > .2) { w.set(h, 'wade'); h.x += d * WAY.step * (1 - this.sunk * .35); } else w.set(h, 'bare');
    if (k >= 1) { this.way = null; this.sunk = 1; w.set(h, 'bare'); w.play(itIsPapa()); }
  }
}
