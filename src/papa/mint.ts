// How the silver of the drowned looks (coins.ts): old pieces with a square hole, five dots wide, green in the hollows. Each side of its turning is drawn for itself, nothing is squeezed. What flies leaves a stroke of a dry brush behind it that tears while one looks at it.
import { COINS, type Coin, type Purse } from './coins';
import { grain, type Ink } from './ink';
import { STREET, type World } from './world';

/** From the light to the hollow: silver, and iron. */
const SILVER = { h: '#fffbe6', l: '#dccfa4', m: '#a3905f', d: '#5b4a34', o: '#1a130f' } as const, STEEL = { h: '#e9f4ff', l: '#9fb4c8', m: '#5f7288', d: '#33404f', o: '#0c1016' } as const;
/** Once round, in eight pictures. */
const TURN = ['.lhh./lhmml/hm.dl/lmdlm/.lmd.', '.lh./lhml/hm.l/lmdm/.ld.', '.h./lhm/h.l/lmd/.d.', 'h/h/l/l/d', '.l./mhl/m.h/dml/.d.', '.hl./lmhl/l.mh/mdml/.dl.', '.hhl./lmmhl/ld.mh/mldml/.dml.', 'hhhhh/hhhhh/hh.hh/hhhhh/.hhh.'].map(p => p.split('/')), ORDER = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1] as const;
/** It lies there: on its face, seen from the side, and leaning on another one. */
const FLAT = ['.hhl./lhmmd/.ddd.', '.lhh./lm.hl/.mdd.'].map(p => p.split('/'));
/** A splinter of iron from a blade that broke. */
const SPLINTER = ['..h./.hl./.lm./hlm./lmd./.d..', '...../..hh./hllm./.mdd.', 'h.../lh../mlh./.mlh/..ml/...d'].map(p => p.split('/'));
const STROKE = ['#fff8dc', '#e9d9a6', '#b89a5e', '#6f5838', '#3a2d22'] as const, STROKED = ['#f2f9ff', '#b9cede', '#7a90a6', '#46586a', '#232d38'] as const;


export class Mint {
  constructor(private readonly ink: () => Ink) {}
  /** One picture with its middle at x, y, every dot of it one of the picture. */
  private stamp(rows: readonly string[], x: number, y: number, c: Record<string, string>) { const i = this.ink(), l = Math.round(x) - (rows[0].length >> 1), t = Math.round(y) - (rows.length >> 1); rows.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] !== '.') i.dot(l + k, t + j, i.color(c[r[k]])); }); }
  /** What is still on its way, what lies there, and what he left behind when he fell. `back`: what is behind him. */
  draw(w: World, p: Purse, time: number, back: boolean) {
    const cam = w.pane, l = back ? p.here(w) : null; if (l && Math.abs(l.x - cam - 320) < 400) this.heap(l.x - cam, STREET.top - l.at, l.n, time); for (const c of p.coins) if (c.t >= 0 && c.s === 'flies') this.stroke(c, cam, back); for (const c of p.coins) if (c.t >= 0 && c.back === back) this.coin(c, c.x - cam, STREET.top - c.y, time); this.whole(w, p, cam, back);
  }
  /** The last one is in him, and it goes through him once, from his boots to his head: a ring that opens and tears. */
  private whole(w: World, p: Purse, cam: number, back: boolean) {
    const t = p.whole; if (t > 20) return; const i = this.ink(), h = w.hero, u = t / 20, r = 8 + 20 * (1 - (1 - u) ** 2), x = h.x - cam, y = STREET.top - h.at! - h.y - 4 - u * 34, n = Math.ceil(r * 6);
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, s = Math.sin(a); if (s < 0 !== back || grain(a * 5, t * .22) < u * 1.2 - .32) continue; for (let j = 0; j < (u < .6 ? 2 : 1); j++) i.dot(x + Math.cos(a) * r, y + s * r * .3 + j, i.color(STROKE[Math.min(4, Math.floor(u * 3.6) + j)])); }
  }
  private coin(c: Coin, x: number, y: number, time: number) {
    const tones = c.iron ? STEEL : SILVER; if (c.iron) { this.stamp(SPLINTER[c.s === 'lies' ? 1 : Math.floor(c.spin) % 2 * 2], x, y - 3, tones); return; }
    if (c.s === 'lies') { const n = Math.floor(c.spin * 7) % 2, wakes = c.goes - c.t; if (wakes < 5) { this.stamp(TURN[wakes % 2 ? 3 : 2], x, y - 3 - (5 - wakes), tones); return; } this.stamp(FLAT[n], x, y - 2, tones); if ((time + Math.floor(c.spin * 40)) % 46 < 3) { const i = this.ink(); i.dot(x, y - 3, i.color('#fffbe6')); } return; }
    const n = Math.floor(c.spin * 1.6) % ORDER.length; this.stamp(TURN[n === 0 && Math.floor(c.spin) % 3 === 0 ? 7 : ORDER[n]], x, y - 2, tones);
  }
  /** Where it has just been: three dots wide behind it, then two, then one, and torn more and more. It keeps to where it was and never follows. */
  private stroke(c: Coin, cam: number, back: boolean) {
    const i = this.ink(), t = c.trail, tones = c.iron ? STROKED : STROKE, all = [...t, [c.x, c.y, c.back] as const]; let far = 0;
    for (let k = all.length - 1; k > 0; k--) { const [ax, ay, hid] = all[k], [bx, by] = all[k - 1]; if (hid !== back) { far += 3; continue; } const n = Math.max(1, Math.round(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))), steep = Math.abs(by - ay) > Math.abs(bx - ax);
      for (let q = 0; q < n; q++) { const old = (all.length - 1 - k + q / n) / COINS.tail, x = ax + (bx - ax) * q / n, y = ay + (by - ay) * q / n; far++; if (far < 3) continue; const wide = old < .34 ? 3 : old < .62 ? 2 : 1;
        for (let j = 0; j < wide; j++) { if (grain(x * .55 + j * 9, y * .55 + c.goes) < old * 1.05 - .22 + (j === 1 ? 0 : .16)) continue; i.dot(Math.round(x - cam) + (steep ? j : 0), Math.round(STREET.top - y - 2) + (steep ? 0 : j), i.color(tones[Math.min(4, Math.floor(old * 4.2) + (j === 1 || wide === 1 ? 0 : 1))])); } } }
  }
  /** A small heap of it on the ground. It is his, and it knows: now and then a light runs over it, and thin threads of light rise and tear. */
  private heap(x: number, y: number, n: number, time: number) {
    const i = this.ink(), wide = n > 600 ? 3 : n > 150 ? 2 : 1; for (let r = 0; r <= wide; r++) { const row = wide - r; for (let k = -row; k <= row; k++) this.stamp(FLAT[Math.abs(k * 3 + r) % 2], x + k * 4 + (r % 2 ? 1 : 0), y - 1 - r * 2, SILVER); } this.stamp(TURN[1], x + wide * 4 + 4, y - 3, SILVER);
    for (let k = 0; k < 6; k++) { const life = 88, at = (time + k * 31) % life / life, X = x + (grain(k * 3.1, Math.floor((time + k * 31) / life)) - .5) * (14 + wide * 6), up = at * 34, long = Math.round(3 + 6 * Math.sin(at * Math.PI)); for (let j = 0; j < long; j++) if (grain(X * .7, (y - up - j) * .6) > .2 + at * .6) i.dot(X + Math.round(Math.sin((up + j) * .16 + k) * 1.4), y - 5 - up - j, i.color(STROKE[Math.min(4, Math.floor(at * 3.2) + (j < 2 ? 1 : 0))])); }
    const run = time % 96 - 60; if (run >= 0 && run < 16) for (let j = 0; j < 3; j++) i.dot(x - wide * 5 + run * wide * .7 + j, y - 3 - j, i.color('#fffbe6'));
  }
  /** The sign beside the number: the same piece, every dot of it `times` wide, straight on to the screen. */
  sign(c: CanvasRenderingContext2D, x: number, y: number, times: number, pic: number, iron = false) { const rows = iron ? SPLINTER[0] : TURN[ORDER[pic % ORDER.length]], tones: Record<string, string> = iron ? STEEL : SILVER; const l = x - Math.floor(rows[0].length * times / 2), t = y - Math.floor(rows.length * times / 2); rows.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] !== '.') { c.fillStyle = tones[r[k]]; c.fillRect(l + k * times, t + j * times, times, times); } }); }
}

