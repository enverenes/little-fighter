// The great cut: the picture itself is what he cuts. Every line he leaves splits it a little further,
// and when he lets go all the pieces fly apart and the sea comes through.
import { GREAT } from './moves';
import type { Line } from './world';

type Point = [number, number];
/** One piece of the split picture and how far it has slipped. */
interface Shard { at: Point[]; dx: number; dy: number; vx: number; vy: number; turn: number; cx: number; cy: number }
interface Wave { x: number; y: number; age: number; dir: number }
const W = 640, H = 360, STEPS = [3, 3, 4, 5, 5, 6, 7, 9], CELL = [160, 173] as const;
/** The pieces reach this far past the screen, so no border shows when they slip. */
const EDGE = 14;
const LAST = STEPS.reduce((a, b) => a + b, 0);

export class GreatCut {
  private shards: Shard[] = []; private cuts = 0; private still = document.createElement('canvas'); private flying = 0; private waves: Wave[] = [];
  constructor(private c: CanvasRenderingContext2D) { this.still.width = W * 2; this.still.height = H * 2; }
  fresh() { this.shards = []; this.cuts = 0; this.flying = 0; this.waves = []; }
  get flood() { return this.waves.length > 0; }
  wave(x: number, y: number, dir: number, late: number) { this.waves.push({ x, y, age: -late, dir }); }
  tick() {
    this.waves = this.waves.filter(w => ++w.age < LAST);
    if (!this.flying) return;
    for (const s of this.shards) { s.dx += s.vx; s.dy += s.vy; s.vy += .22; s.vx *= .985; }
    if (++this.flying > 44) { this.flying = 0; this.shards = []; this.cuts = 0; }
  }
  /** How dark the world is: 0 to 1. */
  static dusk(t: number) { return t < 0 ? 0 : t < GREAT.burst ? Math.min(1, t / 26) : Math.max(0, 1 - (t - GREAT.burst) / 10); }

  /** Splits every piece that a new line runs through, and lets both sides slip along it. */
  split(lines: Line[], cam: number) {
    if (this.cuts > lines.length) { this.flying = 0; this.shards = []; this.cuts = 0; }
    if (!this.shards.length && lines.length) this.shards = [{ at: [[-EDGE, -EDGE], [W + EDGE, -EDGE], [W + EDGE, H + EDGE], [-EDGE, H + EDGE]], dx: 0, dy: 0, vx: 0, vy: 0, turn: 0, cx: 0, cy: 0 }];
    for (; this.cuts < lines.length; this.cuts++) {
      const l = lines[this.cuts], ux = Math.cos(l.a), uy = Math.sin(l.a), x = l.x - cam, side = (p: Point) => (p[0] - x) * -uy + (p[1] - l.y) * ux, next: Shard[] = [];
      for (const s of this.shards) for (const way of [1, -1]) {
        const at: Point[] = [];
        s.at.forEach((p, i) => { const q = s.at[(i + 1) % s.at.length], a = side(p) * way, b = side(q) * way; if (a >= 0) at.push(p); if (a > 0 !== b > 0 && a !== b) { const k = a / (a - b); at.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
        if (at.length > 2) next.push({ ...s, at, dx: s.dx + ux * way * 1.6 - uy * way * .5, dy: s.dy + uy * way * 1.6 + ux * way * .5 });
      }
      this.shards = next;
    }
  }
  /** Keeps the picture as it is now, whole. While he is away it is only ever shown in pieces. */
  private keep() { const g = this.still.getContext('2d')!; g.drawImage(this.c.canvas, 0, 0); }
  burst() {
    if (!this.shards.length) return; this.flying = 1;
    for (const s of this.shards) {
      s.cx = s.at.reduce((a, p) => a + p[0], 0) / s.at.length; s.cy = s.at.reduce((a, p) => a + p[1], 0) / s.at.length;
      const far = Math.hypot(s.cx - W / 2, s.cy - H * .62) || 1; s.vx = (s.cx - W / 2) / far * (3.5 + Math.random() * 4); s.vy = (s.cy - H * .62) / far * (3 + Math.random() * 3) - 2.4; s.turn = (Math.random() - .5) * .05;
    }
  }
  /** The kept picture inside one piece; its outermost pixels are stretched over the rim. */
  private inside(s: Shard) {
    const c = this.c, i = this.still, e = EDGE; c.drawImage(i, 0, 0, W, H);
    if (s.at.some(p => p[0] < 0)) c.drawImage(i, 0, 0, 2, H * 2, -e, 0, e, H); if (s.at.some(p => p[0] > W)) c.drawImage(i, W * 2 - 2, 0, 2, H * 2, W, 0, e, H);
    if (s.at.some(p => p[1] < 0)) c.drawImage(i, 0, 0, W * 2, 2, 0, -e, W, e); if (s.at.some(p => p[1] > H)) c.drawImage(i, 0, H * 2 - 2, W * 2, 2, 0, H, W, e);
  }
  private piece(s: Shard) { const c = this.c; c.beginPath(); s.at.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
  /** Draws the split picture over the whole one. `t` counts from the start of the move. */
  shardsAt(t: number) {
    const c = this.c; if (!this.shards.length) return;
    if (this.flying) {
      const old = Math.max(0, 1 - this.flying / 44);
      for (const s of this.shards) {
        c.save(); c.globalAlpha = Math.min(1, old * 1.6); c.translate(s.cx + s.dx, s.cy + s.dy); c.rotate(s.turn * this.flying); c.translate(-s.cx, -s.cy); this.piece(s);
        c.save(); c.clip(); this.inside(s); c.restore(); c.strokeStyle = 'rgba(214,242,255,.9)'; c.lineWidth = 1; c.stroke(); c.restore();
      }
      c.globalAlpha = 1; return;
    }
    if (!t) return;
    this.keep();
    // light shows through the gaps, a little brighter right before it all gives way
    const swell = t > GREAT.back ? Math.max(0, (t - GREAT.burst + 24) / 24) : .35; c.fillStyle = `rgb(${120 + swell * 120 | 0},${196 + swell * 50 | 0},255)`; c.fillRect(0, 0, W, H);
    const more = 1 + swell * .7;
    for (const s of this.shards) { c.save(); c.translate(s.dx * more, s.dy * more); this.piece(s); c.clip(); this.inside(s); c.restore(); }
  }
  /** The stroke itself, for the few ticks in which it is drawn. */
  strokes(lines: Line[], t: number, cam: number, him: (l: Line, x: number, y: number, a: number) => void) {
    const c = this.c;
    for (const l of lines) {
      const age = t - l.at; if (age > 13) continue;
      const k = age / 13, run = Math.min(1, (age + 1) / 3), fat = age < 3 ? 9 : 9 * Math.pow(1 - k, 1.6), ux = Math.cos(l.a), uy = Math.sin(l.a), x = l.x - cam, long = 760, go = l.face;
      const a = -long * go, b = a + 2 * long * go * run, p = (u: number, v: number): Point => [x + ux * u - uy * v, l.y + uy * u + ux * v];
      c.globalCompositeOperation = 'lighter';
      for (const [f, col] of [[2.6, `rgba(40,120,220,${.4 * (1 - k)})`], [1, `rgba(236,250,255,${1 - k * k})`]] as const) {
        const m = (a + b) / 2, q = [p(a, 0), p(m, -fat * f), p(b, 0), p(m, fat * f)]; c.fillStyle = col; c.beginPath(); q.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath(); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
      if (age < 12) { const [hx, hy] = p((age * 9 - 20) * go, 0); him(l, hx, hy, 1 - age / 12); }
    }
  }
  wavesAt(sheet: HTMLImageElement, cam: number) {
    const c = this.c;
    for (const w of this.waves) {
      if (w.age < 0) continue; let i = 0, left = w.age; while (i < STEPS.length - 1 && left >= STEPS[i]) left -= STEPS[i++];
      c.save(); c.translate(Math.round(w.x - cam + w.dir * w.age * .9), Math.round(w.y)); if (w.dir < 0) c.scale(-1, 1); if (i === 7) c.globalAlpha = 1 - left / STEPS[7];
      c.drawImage(sheet, i * CELL[0], 0, CELL[0], CELL[1], -CELL[0] / 2, -CELL[1] + 6, CELL[0], CELL[1]); c.restore();
    }
  }
}
