// The other side of the wall. He has just seen who she is; now it is those years once more, and whoever plays is her.
// Two cells, and one looks into both of them; the two who sit there can't. She knocks what he used to sing. He hears it. He can't bear it, and one night he shouts, and she doesn't knock any more.
// Then somebody comes for him, and nobody told her. She knocks again, and nobody shouts. That is the whole scene: in the den (den.ts) he finds what she drew, and in the picture before he fell (tale.ts, cell) one has heard the same knocks from his side.
// Whoever does nothing is only shown the key. What it looks like is in candle.ts.
import { within } from './pace';
import { way, type Past, type Shows } from './past';
import { note, NOTES } from './tune';
import type { Actor, Pad, World } from './world';

/** Where the eye is, where she stands to knock, how far she can go, where the light falls in the end, how much further back than a street the two rooms reach, and where he sits: with his back to her wall, and later between his chains. */
export const CELL = { cam: 76, wall: 420, right: 650, light: 531, back: 0, lift: 18, his: 292, chained: 158 } as const;
/** Where she stands to draw each of them, which way she looks, and how many strokes it takes. */
export const DRAWN = { child: { x: 543, face: -1, of: 3 }, father: { x: 473, face: 1, of: 4 } } as const;
/** How near she has to be. How long she is busy with a knock and with a stroke. How many knocks it takes until he shouts. */
const NEAR = 15, KNOCK = 17, STROKE = 26, BEARS = 5;
/** How long it is dark between two nights, and how long she sits against the wall before the night is over. */
const DARK = 76, SITS = 250;
/** The night they came for him, in ticks: the chains, the light from below, she wakes, he pulls, one gives, the other, the floor, and after how long it is quiet enough. */
const TAKEN = { chains: 60, light: 96, wakes: 112, pulls: 134, snap: 178, breaks: 214, floor: 246, falls: 258, quiet: 400 } as const;
/** How the candle burns down after the last drawing, when it goes out, when the moon has left the wall, and when she could knock again. */
const BURNS = { steps: [70, 150], out: 226, moon: 330, last: 350 } as const;
/** Somebody has heard her: when, when the light comes, when she looks up, and when she asks who it is. */
const HEARD = { voice: 84, light: 70, looks: 150, asks: 446, open: 520 } as const;
/** What happened then nobody has to see. When it broke, when somebody screamed, when one sees the cell again, and how long. */
const AFTER = { broke: 46, cry: 118, cell: 196, over: 366 } as const;

type Part = 'taps' | 'glad' | 'child' | 'done' | 'second' | 'shout' | 'alone' | 'sits' | 'third' | 'calls' | 'father' | 'burns' | 'last' | 'voice' | 'light' | 'black' | 'cell' | 'over';

export class Wait implements Past {
  part: Part = 'taps';
  /** Which night it is. How many knocks in all of this night, how many strokes of each drawing. */
  night = 1; knocked = 0; child = 0; father = 0;
  /** How long the candle still is, 5 to 0. Where the patch of moonlight is on its way through the cell, 0 to 1, and how much of it there is. How dark it is between two nights. */
  candle = 5; moon = 0; shine = 1; veil = 1;
  /** The light under his floor, 0 to 1. Whether it has given way. The light that comes to her. */
  below = 0; open = false; comes = 0;
  readonly him: Actor; t = 0;
  private n = 0; private busy = 0; private at: { x: number; face: number } | null = null; private then: (() => void) | null = null; private leaves = -1;

  constructor(w: World) {
    w.quiet = true; const h = w.hero; h.x = 566; h.z = 2; h.face = -1; h.move = ''; w.set(h, 'stand'); w.cam = CELL.cam;
    this.him = w.spawn('dad', CELL.his, 8, -1, 100); w.set(this.him, 'crouches');
  }
  private to(p: Part) { this.part = p; this.n = 0; }
  /** She can knock, or draw, or sit down: nothing else has begun. */
  private get free() { return !this.busy && !this.at && this.leaves < 0; }
  /** What there is to do now, where, and what a press does there. */
  private get wants(): { x: number; face: number; near?: number } | null {
    switch (this.part) { case 'taps': case 'second': case 'calls': case 'last': return { x: CELL.wall, face: -1 }; case 'sits': return { x: CELL.wall + 4, face: 1, near: 40 }; case 'child': return DRAWN.child; case 'father': return DRAWN.father; case 'light': return { x: CELL.light, face: 1 }; default: return null; }
  }
  private near(a: Actor) { const s = this.wants; return !!s && Math.abs(a.x - s.x) < (s.near ?? NEAR); }

  /* ---------- she ---------- */
  lead(w: World, a: Actor, p: Pad) {
    if (this.at) { const s = this.at, dx = s.x - a.x, dz = CELL.back - a.z; if (Math.abs(dx) < .6 && Math.abs(dz) < .6) { a.x = s.x; a.z = CELL.back; a.face = s.face as 1 | -1; this.at = null; const f = this.then; this.then = null; f?.(); return; } a.x += within(dx, 1.3); a.z += within(dz, 1.1); if (Math.abs(dx) > 1) a.face = dx > 0 ? 1 : -1; w.set(a, 'sneak'); return; }
    const s = this.wants; if (this.busy || !s || this.leaves >= 0) return;
    if (this.part !== 'light' && this.near(a) && (w.take('attack') || this.part === 'sits' && p.z > .3)) { this.does(w, a, s); return; }
    const [dx, dz, goes] = way(p); if (!goes) { if (!/^(stand|small|hop|sits|bows|listens)$/.test(a.move)) w.set(a, 'stand'); return; }
    const slow = this.part === 'light' || this.part === 'last'; if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; w.set(a, slow || this.night > 1 ? 'sneak' : 'fly'); const v = slow ? .62 : this.night > 1 ? 1.1 : 1.7;
    a.x = Math.max(CELL.wall, Math.min(CELL.right, a.x + dx * v)); a.z = Math.max(CELL.back, Math.min(46, a.z + dz * v * .6));
  }
  /** First she goes right up to it. */
  private does(w: World, a: Actor, s: { x: number; face: number }) { const go = () => this.acts(w, a); if (Math.abs(a.x - s.x) < .6 && Math.abs(a.z - CELL.back) < .6) { a.face = s.face as 1 | -1; go(); return; } this.at = { x: s.x, face: s.face }; this.then = go; }
  private acts(w: World, a: Actor) {
    if (this.part === 'child' || this.part === 'father') { const who = this.part, n = ++this[who]; a.move = ''; w.set(a, 'draws'); this.busy = STROKE; w.say({ k: 'cue', name: 'scratch', x: a.x, level: .8, pitch: who === 'child' ? 1.35 : 1.15 }); if (n >= DRAWN[who].of) this.to(who === 'child' ? 'done' : 'burns'); return; }
    if (this.part === 'sits') { a.face = 1; w.set(a, 'sits'); this.to('alone'); return; }
    const soft = this.part === 'last'; a.move = ''; w.set(a, 'knocks'); w.say({ k: 'cue', name: 'tap', x: CELL.wall - 16, level: soft ? .3 : 1, pitch: note(this.knocked % NOTES) }); w.say({ k: 'knock', x: CELL.wall - 14, z: CELL.back, y: 60 }); this.knocked++; this.busy = KNOCK;
    if (soft) { this.busy = 60; this.to('voice'); return; }
    if (this.part === 'taps') { if (this.knocked === 1) this.hears(w); if (this.knocked >= NOTES) this.to('glad'); }
    if (this.part === 'second' && this.knocked >= BEARS) this.to('shout');
    if (this.part === 'calls') { this.busy = KNOCK + this.knocked * 9; if (this.knocked >= NOTES) { this.busy = 170; this.to('father'); } }
  }
  /** He lifts his head. That is all he does, and she can't see it. */
  private hears(w: World) { this.him.move = ''; w.set(this.him, 'hears'); w.say({ k: 'cue', name: 'chains', x: this.him.x, level: .35, pitch: 1.1 }); }

  /* ---------- the others, and the nights ---------- */
  mind() { /* he sits where he sits */ }
  fly(w: World) {
    this.t++; const n = ++this.n, h = w.hero; if (this.busy) this.busy--;
    if (this.leaves >= 0) { this.turns(w); return; } if (this.veil > 0 && this.part !== 'black') this.veil = Math.max(0, this.veil - .03);
    switch (this.part) {
      case 'glad': if (n === 30) { h.face = 1; w.set(h, 'hop'); w.say({ k: 'cue', name: 'giggle', x: h.x, level: .6, pitch: 1 }); } if (n > 78) this.to('child'); break;
      case 'done': if (n > 104) this.leaves = 0; break;
      case 'second': if (this.knocked === 1 && this.him.move !== 'hears') this.hears(w); break;
      case 'shout': this.shouts(w, h, n); break;
      case 'alone': this.moon = Math.min(.42, this.moon + .0009); if (n === 100) w.set(h, 'bows'); if (n === 60) w.set(this.him, 'crouches'); if (n > SITS) this.leaves = 0; break;
      case 'third': this.takes(w, h, n); break;
      case 'calls': case 'father': this.moon = Math.min(.54, this.moon + .0003); if (this.part === 'father' && n === 40) w.set(h, 'listens'); break;
      case 'burns': this.burns(w, h, n); break;
      case 'voice': if (n === 40) { h.face = 1; w.set(h, 'bows'); } if (n === HEARD.light) w.say({ k: 'cue', name: 'emerge', x: CELL.light, level: .7, pitch: 1 }); if (n === HEARD.voice) w.voice('demon_him'); if (n > HEARD.light) this.comes = Math.min(.6, this.comes + .0016); if (n === HEARD.looks) w.set(h, 'sits'); if (n === HEARD.asks) { w.set(h, 'stand'); w.voice('girl_papa'); } if (n > HEARD.open) this.to('light'); break;
      case 'light': this.comes = Math.max(this.comes, Math.min(1, 1 - Math.abs(CELL.light - h.x) / 280)); if (Math.abs(h.x - CELL.light) < 5) { this.to('black'); this.veil = 1; h.move = ''; w.set(h, 'hid'); w.cue('pact', h.x); w.flash(.8); w.shake(8); } break;
      case 'black': if (n === AFTER.broke) { w.cue('burst', h.x); w.flash(.5); w.shake(15); } if (n === AFTER.cry) { w.cue('ocry', h.x); w.shake(9); } if (n >= AFTER.cell) { this.comes = 0; this.to('cell'); } break;
      case 'cell': if (n >= AFTER.over - AFTER.cell) { w.say({ k: 'woke' }); this.to('over'); } break;
      default: break;
    }
  }
  /** It is dark, and then it is another night. */
  private turns(w: World) {
    this.leaves++; this.veil = Math.min(1, this.leaves / (DARK * .5)); if (this.leaves < DARK) return; this.leaves = -1; this.night++; this.knocked = 0; const h = w.hero; this.candle = this.night === 2 ? 4 : 3; this.moon = this.night === 2 ? .18 : .46; w.cue('candle', h.x);
    if (this.night === 2) { h.x = 452; h.z = 6; h.face = -1; w.set(h, 'stand'); this.to('second'); return; }
    h.x = CELL.wall + 4; h.z = CELL.back; h.face = 1; w.set(h, 'bows'); this.him.x = CELL.chained; this.him.face = -1; w.set(this.him, 'crouches'); this.to('third');
  }
  /** The same seven every night. In the middle of them he can't bear it any more. */
  private shouts(w: World, h: Actor, n: number) {
    if (n === 9) { w.voice('papa_quiet', true); w.cue('chains', this.him.x); w.shake(6); w.say({ k: 'knock', x: CELL.wall - 14, z: CELL.back, y: 80 }); w.say({ k: 'knock', x: CELL.his + 14, z: CELL.back, y: 52 }); w.set(this.him, 'strains'); this.busy = 0; h.move = ''; w.set(h, 'small'); }
    if (n > 9 && n < 22) h.x += .9; if (n === 54) { this.him.move = ''; w.set(this.him, 'hears'); } if (n > 150) this.to('sits');
  }
  /** What she hears through the wall. Whoever plays sees it. */
  private takes(w: World, h: Actor, n: number) {
    const m = this.him, T = TAKEN; if (n === T.chains) { w.set(m, 'hears'); w.say({ k: 'cue', name: 'chains', x: m.x, level: .7, pitch: 1 }); }
    if (n > T.light && !this.open) this.below = Math.min(1, this.below + .008); if (n === T.wakes) w.set(h, 'sits'); if (n === T.pulls) { w.set(m, 'strains'); w.cue('chains', m.x); }
    if (n > T.pulls && n < T.falls && n % 12 === 0) w.shake(2); if (n === T.snap) { w.cue('snap', m.x); w.flash(.25); w.shake(6); w.set(h, 'stand'); h.face = -1; } if (n === T.breaks) { w.cue('chainbreak', m.x); w.shake(8); w.set(h, 'small'); }
    if (n === T.floor) { w.cue('rbreak', m.x); w.cue('burst', m.x, 1.1); w.flash(.45); w.shake(13); this.open = true; m.gone = true; } if (n === T.falls) w.cue('seaplunge', 130); if (n > T.falls) this.below = Math.max(0, this.below - .006);
    if (n === T.quiet - 70) w.set(h, 'stand'); if (n > T.quiet) { this.candle = 2; this.to('calls'); }
  }
  /** The light goes, one after the other. */
  private burns(w: World, h: Actor, n: number) {
    const B = BURNS; if (n === 44) w.set(h, 'stand'); if ((B.steps as readonly number[]).includes(n)) { this.candle = Math.max(1, this.candle - 1); w.say({ k: 'cue', name: 'candle', x: h.x, level: .5, pitch: 1.1 }); }
    if (n === B.out) { this.candle = 0; w.cue('candle', h.x); } if (n > 90) this.moon = Math.min(1, this.moon + .0017); if (n > B.moon - 90) this.shine = Math.max(0, this.shine - 1 / 90); if (n > B.last) this.to('last');
  }
  after(w: World, a: Actor) { w.set(a, a === w.hero ? this.part === 'calls' || this.part === 'father' ? 'listens' : 'stand' : 'crouches'); }
  landed() { /* nobody jumps here */ }

  /* ---------- for main.ts and view.ts ---------- */
  shows(w: World): Shows | null {
    const s = this.wants, h = w.hero; if (!s || !this.free) return null; const side = h.x > s.x ? 'off' : 'on'; if (this.part === 'light' || !this.near(h)) return { keys: [side], how: 'hold' };
    const part = this.part === 'child' ? this.child / DRAWN.child.of : this.part === 'father' ? this.father / DRAWN.father.of : this.part === 'taps' ? this.knocked / NOTES : undefined; return { keys: [this.part === 'sits' ? 'down' : 'blade'], how: 'press', now: true, part };
  }
  slows() { return false; }
  eye() { return CELL.cam; }
  rests(): readonly [number, number] { return [CELL.light - CELL.cam, 66]; }
  /** Nothing is played to it. Only what is in the room. */
  tune(): readonly [string, number, number] { return ['', 0, 1.5]; }
  /** How loud it is where somebody waits who isn't there, and the water under his floor. */
  get hum() { return this.part === 'voice' || this.part === 'light' ? .8 : this.part === 'black' ? .3 : 0; }
  get wet() { return this.open ? .45 : .12; }
}
