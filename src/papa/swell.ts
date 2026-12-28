// What comes up the tower after him, as it looks (surge.ts): two rows of its waves, one behind everybody and one before everybody, and between them the hand.
import { FINGERS, HAND, PALM } from './fathom';
import { FINE } from './ink';
import { CELL } from './land';
import type { Beat, World } from './world';
import { SURGE, type Surge } from './surge';
import type { View } from './view';

const W = 640, H = 360, LINE = 262;
/** In the painting the waves stand so far over the line of the water, and so high is the piece of it that is taken. */
const CREST = 33, PIECE = 132;
/** So far under its line it gets darker, step by step. */
const DEEPER = [[22, .28], [44, .36], [64, .5], [82, .74]] as const;
/** And so wide are the steps of the uneven line it does that along, in units. */
const STEP = 20;
/** So many ticks it takes to heap up, and to be gone; how fast it runs away, how wide it is, and how wide the strips of the painting are that go up with it. */
const HEAP = { up: 6, lasts: 58, runs: 1.7, wide: 34, strip: 2 } as const;
/** Hollows in the walls it runs into as well: from where to where, from which height to which. In fields. */
const HOLLOWS = [[116, 120, 55, 59], [146, 150, 45, 49]] as const;
const FOAM = ['#e8f2fb', '#b9cbe0', '#6d86a6', '#33465f'], STONE = ['#8fa3ba', '#566a84', '#2f3c50'], INK = ['#0b1622', '#1d3350', '#7fa9e0', '#d6e4ec'];

/** The line it gets darker along is nowhere straight. */
const uneven = (u: number, q: number) => Math.round(Math.sin(u * .8 + q) * 5 + Math.sin(u * 2.3 - q * 1.6) * 3);

export class Swell {
  private time = 0; private far: HTMLCanvasElement | null = null; private fist = 0; /** Where something breaks through it, it heaps up, and runs away to both sides. */ private heaps: { x: number; t: number; high: number }[] = [];
  constructor(private v: View) {}
  fresh() { this.time = 0; this.fist = 0; this.heaps = []; }
  /** How much higher than its line it stands there. */
  private lifts(x: number) { let v = 0; for (const q of this.heaps) { const k = Math.min(1, q.t / HEAP.up) * Math.max(0, 1 - q.t / HEAP.lasts) ** 1.4, d = (Math.abs(x - q.x) - q.t * HEAP.runs) / HEAP.wide; v += q.high * k * Math.exp(-d * d); } return Math.round(v); }
  /** The row of the picture its line is in: it breathes. */
  private line(s: Surge) { const t = this.time; return Math.round(LINE - s.level + Math.sin(t / 23) * 2.2 + Math.sin(t / 9.7) * 1.1); }

  tick(w: World, s: Surge, up: number) {
    this.time++; this.heaps = this.heaps.filter(q => ++q.t < HEAP.lasts); if (!s.seen && s.t < SURGE.roars) return; const y = this.line(s), v = this.v, c = s.hand; if (y + up > H + 60) return; const [x0, x1] = s.wide, wide = x1 - x0;
    for (let k = 0; k < (s.brim === null ? 2 : 5); k++) if (Math.random() < .62) v.bit(x0 + 6 + Math.random() * (wide - 12), y - 14 - Math.random() * 12, (Math.random() - .5) * 1.1, -1.2 - Math.random() * (1.4 + Math.max(0, s.speed)), 26 + Math.random() * 22, FOAM[Math.random() * 3 | 0], .1);
    if (this.time % 5 === 0 && s.brim === null) for (const [x, d] of [[SURGE.x0 + 5, 1], [SURGE.x1 - 5, -1]] as const) if (Math.random() < .5) v.spray(x, y - 12, 4, FOAM, d * 1.2, y + 30); // against the walls it goes up
    if (c.s !== 'rests' && this.time % 4 === 0) v.spray(c.x + (Math.random() < .5 ? -1 : 1) * (34 + Math.random() * 16), y - 16, 4, FOAM, 0, y + 30); // it breaks against the wrist
    if (/^(open|shut|holds)$/.test(c.s) && this.time % 4 === 0) v.spray(c.x + (Math.random() - .5) * 120, LINE - c.high + (Math.random() - .3) * 60, 2, FOAM, 0, y);
  }

  /** `front`: before everybody, else behind everybody. */
  draw(w: World, s: Surge, front: boolean, up: number) {
    if (s.t < SURGE.roars) return; const c = this.v.g, y = this.line(s), im = this.v.img['causeway-wave'], X = (x: number) => Math.round(x - w.cam); if (!im || y + up > H + 50) return;
    c.save(); c.beginPath(); const [x0, x1] = s.wide; c.rect(X(x0), -up - 20, x1 - x0, H + 60); for (const [a, b, low, high] of HOLLOWS) c.rect(X(a * CELL), LINE - high * CELL, (b - a) * CELL, (high - low) * CELL); c.clip();
    if (front) { if (s.hand.s === 'holds') this.fingers(w, s); this.crest(w, im, y, this.time * .8, this.time >> 3 & 1); for (const [i, [n, a]] of DEEPER.entries()) { c.fillStyle = `rgba(6,10,20,${a})`; c.beginPath(); for (let u = -5; u * STEP < x1 - x0; u++) { const x = x0 + u * STEP, q = this.time * .02 + i * 1.7; c.rect(X(x), y + n + uneven(u, q), STEP, H + 60); } c.fill(); } }
    else { this.crest(w, this.far ??= this.dusk(im), y - (s.brim === null ? 17 : 36), -this.time * .5 + 190, this.time + 4 >> 3 & 1); if (s.hand.s !== 'rests') this.palm(w, s); }
    c.restore();
  }
  /** No moonlight stands in the water: what of it lies in the air ends where the waves are. */
  dims(g: CanvasRenderingContext2D, w: World, s: Surge, up: number) { if (!s.seen && s.t < SURGE.roars) return; const y = this.line(s) + up; if (y < H + 20) for (let u = 0, [x0, x1] = s.wide; u * STEP < x1 - x0; u++) g.clearRect(Math.round(x0 + u * STEP - w.cam), y - 6 + uneven(u, this.time * .02), STEP, H); }
  /** The same waves, further off: there is less light on them. */
  private dusk(im: CanvasImageSource) { const a = document.createElement('canvas'); a.width = 1280; a.height = 600; const g = a.getContext('2d')!; g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,20,34,.55)'; g.fillRect(0, 0, 1280, 600); return a; }
  private crest(w: World, im: CanvasImageSource, y: number, along: number, row: number) {
    const c = this.v.g, at = ((Math.round(along * FINE) / FINE % W) + W) % W; c.imageSmoothingEnabled = false; for (const x of [-at, W - at]) c.drawImage(im, 0, row * 300, 1280, PIECE * FINE, x, y - CREST, W, PIECE); c.fillStyle = '#070c17'; c.fillRect(-20, y - CREST + PIECE - 1, W + 40, H);
    if (this.heaps.length) for (let x = 0; x < W; x += HEAP.strip) { const q = this.lifts(x + w.cam); if (q < 1) continue; const from = (x + at) % W; c.drawImage(im, from * FINE, row * 300, HEAP.strip * FINE, PIECE * FINE, x, y - CREST - q, HEAP.strip, PIECE); }
  }

  /* ---------- the hand ---------- */
  private lays(w: World, s: Surge) { const q = s.hand, c = this.v.g; c.translate(Math.round(q.x - w.cam + (q.s === 'struck' ? Math.sin(q.t * 1.9) * 3 : 0)) - PALM[0], Math.round(LINE - q.high) - PALM[1]); }
  private palm(w: World, s: Surge) {
    const q = s.hand, c = this.v.g; if (q.s === 'gathers') this.fist = 0; if (q.s === 'holds') this.fist = 1; if (q.s === 'shut') this.fist = q.t < 5 ? 1 : 2; c.save(); this.lays(w, s); c.drawImage(this.v.img['claw-sea'], this.fist * HAND * FINE, 0, HAND * FINE, HAND * FINE, 0, 0, HAND, HAND); c.restore();
  }
  /** The fingers that lie over him. */
  private fingers(w: World, s: Surge) {
    const c = this.v.g; c.save(); this.lays(w, s); c.beginPath(); for (const f of FINGERS) { f.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath(); } c.clip(); c.drawImage(this.v.img['claw-sea'], HAND * FINE, 0, HAND * FINE, HAND * FINE, 0, 0, HAND, HAND); c.restore();
  }

  react(b: Extract<Beat, { k: 'own' }>, w: World) {
    const v = this.v, y = LINE + b.z;
    if (b.what === 'roars') for (let k = 0; k < 3; k++) { const x = SURGE.x0 + 20 + Math.random() * (SURGE.x1 - SURGE.x0 - 40); for (let n = 0; n < 5; n++) v.bit(x + (Math.random() - .5) * 14, y - 210 - Math.random() * 30, (Math.random() - .5) * .5, Math.random() * .8, 70 + Math.random() * 40, STONE[Math.random() * 3 | 0], .07); }
    if (b.what === 'crests') { this.heaps.push({ x: b.x, t: 0, high: b.n > 1 ? 74 : 26 }); for (const d of b.n > 1 ? [-56, -30, 0, 30, 56] : [-14, 14]) v.spray(b.x + d, y - 22, b.n > 1 ? 22 : 13, FOAM, d / 40, y + 40); }
    if (b.what === 'gashes') { const k = b.n ? 0 : 1; v.flares.add('hit', b.x, y - b.y, k ? 4 : 2, 'sea', w.hero.face); if (k) v.howl(b.x, y - b.y, 2, 'sea', 12); v.spray(b.x, y - b.y, k ? 34 : 12, INK, w.hero.face * 1.6, y + 90); }
    if (b.what === 'splash' && b.z <= -SURGE.starts) { this.heaps.push({ x: b.x, t: 0, high: b.n > 2 ? 40 : 22 }); for (const d of [-16, 0, 16]) v.spray(b.x + d, y - 18, b.n > 2 ? 16 : 8, FOAM, d / 22, y + 40); }
    if (b.what === 'hatch') for (let k = 0; k < 9; k++) v.spray(b.x - 48 + k * 12, y - 4, 16, FOAM, (k - 4) * .16, y);
  }
}
