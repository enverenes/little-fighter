// What a stone looks like on its way over the water: its shadow under it, a ring that closes where it is going to touch, and the rings it leaves behind. The rules are in cove.ts.
import type { Ring, Stone } from './cove';
import { Hole } from './hole';
import { FINE, grain } from './ink';
import { COVE } from './kin';
import type { View } from './view';
import { STREET, type World } from './world';

const half = (v: number) => Math.round(v * FINE) / FINE;
/** Flat, seen from the side, near and further and further away; the sun lies on top of it. */
const STONE = [['..oooo..', '.######.', '########', '.######.'], ['.ooo.', '#####', '.###.'], ['oo.', '###']] as const, TINT = { o: '#d99a6a', '#': '#2c2430' } as Record<string, string>;
/** What the water is when something breaks it: where the sun lies on it, where the sky does, and in the hollow. */
const LIGHT = '#ffe6ac', WARM = '#f0a868', COLD = '#3c6a70', DEEP = '#24464e';
/** From how far away the ring closes, and for how many ticks. How long the ones it leaves can be seen. */
const CLOSES = { from: 30, last: 34 } as const, FADES = 118;

export class Stones {
  /** Somebody stood there. Now there is only where she stood. */
  private missing: Hole; private before = 0; private far = 0;
  constructor(private v: View) { this.missing = new Hole(v, 'wife', 'wa0'); }
  fresh() { this.before = this.far = 0; }
  /** How much smaller something is out there. */
  private near(y: number) { return Math.max(.3, (y - 158) / 90); }
  private dash(x: number, y: number, color: string) { const c = this.v.g; c.fillStyle = color; c.fillRect(half(x), half(y), 1, .5); }
  /** A flat ring, in whole pixels: its front half and its back half are different water. */
  private round(x: number, y: number, r: number, back: string, front: string, gaps = 0) {
    const flat = r * .27, n = Math.max(8, Math.ceil(r * 6.5)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (gaps && grain(i * .37, r * .21 + x) < gaps) continue; const s = Math.sin(a); this.dash(x + Math.cos(a) * r - .5, y + s * flat, s > 0 ? front : back); }
  }

  tick(w: World) {
    const m = w.cove; if (!m) return; const v = this.v, r = m.rings; if (r.length > this.before || r.length && r[r.length - 1].t === 1) { const q = r[r.length - 1]; if (q && q.t <= 1) this.breaks(q); } this.before = r.length;
    if (m.part === 'far') this.far++; else this.far = 0; if (this.far > 0 && this.far < 100 && this.far % 3 === 0) { const k = Math.random(), y = 166 + k * 78; v.bit(COVE.sun + (Math.random() - .5) * (14 + k * 26), y, 0, -.08 - Math.random() * .14, 34, this.far % 2 ? LIGHT : '#fff6d8', 0); } // the sun has it
  }
  /** Drops fly up where it hits. */
  private breaks(q: Ring) { const v = this.v, k = this.near(q.y), n = q.big > 1.5 ? 16 : 7; for (let i = 0; i < n; i++) v.bit(q.x + (Math.random() - .5) * 8 * k, q.y, (Math.random() - .5) * .9 * k, -(q.big > 1.5 ? 1.3 : .7) * k * (.4 + Math.random()), 30, [LIGHT, WARM, '#cfe0d4'][i % 3], .05 * Math.max(.5, k)); }

  /** On the water and on the sand, under everybody. */
  under(w: World) {
    const m = w.cove; if (!m) return; const cam = w.cam; for (const q of m.rings) this.ring(q, cam); this.missing.draw(COVE.wife - cam, STREET.top + 14, 1);
    const s = m.stone; if (s) this.one(s, m.at(s), cam, s.whose === 'his' && s.hit === null);
  }
  private ring(q: Ring, cam: number) {
    const k = this.near(q.y), t = q.t; for (const late of q.big > 1.5 ? [0, 14, 30] : [0, 13]) { const a = t - late; if (a <= 0 || a > FADES) continue; const r = (2 + Math.sqrt(a) * (q.big > 1.5 ? 3.7 : 2.5)) * k * Math.max(.6, Math.min(1.2, q.big)); this.round(q.x - cam, q.y, r, a < 40 ? COLD : DEEP, a < 26 ? LIGHT : a < 70 ? WARM : COLD, Math.max(0, a / FADES - .25)); }
  }
  /** The stone, its shadow, and the ring that says when. */
  private one(s: Stone, [x, y, high]: readonly [number, number, number], cam: number, asks: boolean) {
    const c = this.v.g, sx = x - cam, big = y > 236 ? 0 : y > 208 ? 1 : 2, on = y < 257; if (on) { const l = [4, 3, 1.5][big]; c.fillStyle = DEEP; c.globalAlpha = .75; c.fillRect(half(sx - l / 2), half(y), l, .5); c.globalAlpha = 1; }
    const left = s.long - s.t; if (asks && left <= CLOSES.last) { const k = this.near(s.to[1]), r = (4 + Math.max(0, left) / CLOSES.last * CLOSES.from) * k; this.round(s.to[0] - cam, s.to[1], r, left < 12 ? LIGHT : WARM, left < 12 ? '#fffbe6' : LIGHT, left > 24 ? .5 : 0); if (left < 12) this.round(s.to[0] - cam, s.to[1], r + .5, LIGHT, LIGHT); }
    const p = STONE[big], up = y - high - p.length / 4; p.forEach((row, j) => [...row].forEach((q, i) => { if (q !== '.') { c.fillStyle = TINT[q]; c.fillRect(half(sx - row.length / 4 + i / 2), half(up + j / 2), .5, .5); } }));
    if (s.t % 6 < 3 && high > 2) this.dash(sx, up, LIGHT);
  }
}
