// The other shapes of what the sea lends him (tides.ts), as they are seen. All of it is drawn beforehand, drawing by drawing, with a clean edge and a few flat tones that lie in each other like rings; only the tails of the souls are laid where they really swam.
import { cast } from './glow';
import { Liquid, SEA } from './liquid';
import { SPEAR, SURGE, type Tide } from './tides';
import type { View } from './view';
import { STREET, type World } from './world';

/** The sheets: how large a drawing is, how many lie side by side, and where in it the middle is or the ground. */
const SHEET = { surge: [330, 170, 8, 110, 156], spout: [130, 190, 9, 65, 176], drowned: [140, 120, 11, 70, 106], harpoon: [128, 128, 16, 64, 64], gulls: [80, 80, 12, 40, 40], gather: [112, 112, 9, 56, 56] } as const;
/** When in each of his moves it leaves his hand, and where his hand is then. In the sheet it does so at its twelfth drawing. */
const LEAVES: Readonly<Record<string, readonly [tick: number, x: number, up: number]>> = { lent1: [10, 33, 42], lent2: [20, 6, 74] }, LETS = 12, GATHERS = 26;
const WHITE = [0, 1, 2, 3, 5, 7, 9, 12], OPENS = [0, 1, 2, 4, 6, 8, 10, 13];
const frame = (l: readonly number[], t: number) => { let i = 0; while (i < l.length - 1 && l[i + 1] <= t) i++; return i; };

export class Shoals {
  private ends: { k: 'hit' | 'breaks'; x: number; s: number; a: number; t: number }[] = []; private calls = -1; private move = ''; private at: [number, number] = [0, 0]; private face = 1; private pond = new Liquid(260, 260);
  constructor(private v: View) {}
  fresh() { this.ends = []; this.calls = -1; this.move = ''; }
  on(w: World) { return w.lent.kinds.lights > 0 && w.lent.loan === 'lights' || w.lent.kinds.breaker > 0 && w.lent.loan === 'breaker'; }
  bursts(x: number, s: number, vx: number, vs: number) { const a = Math.atan2(vs, vx) * 180 / Math.PI; this.ends.push({ k: 'hit', x, s, a, t: 0 }, { k: 'breaks', x, s, a, t: -5 }); }
  /** How dark the place behind them is to be: only while it is being drawn together, and until it strikes. */
  get dusk() { return this.calls >= 0 && this.calls < 46 ? .42 : 0; }
  tick(w: World) {
    const h = w.hero, l = LEAVES[h.move]; for (const q of this.ends) q.t++; this.ends = this.ends.filter(q => q.t < 16); for (const q of w.lent.tides.ends) this.ends.push({ ...q, t: 0 });
    if (l && h.move !== this.move && this.on(w)) { this.calls = LETS - l[0]; this.face = h.face; } else if (this.calls > -99) this.calls++; this.move = h.move; if (this.calls > 90) this.calls = -99; if (l) this.at = [h.x + h.face * l[1], h.z - h.y - l[2]];
  }
  private pic(name: keyof typeof SHEET, i: number, x: number, s: number, left = false) {
    const [w, h, n, ax, ay] = SHEET[name], c = this.v.g; c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(x), Math.round(STREET.top + s)); if (left) c.scale(-1, 1); c.drawImage(this.v.img[name], i % n * w, Math.floor(i / n) * h, w, h, -ax, -ay, w, h); c.restore();
  }
  private surge(w: World, q: Tide, front: boolean) { this.pic('surge', Math.min(33, q.t >> 1) + (front ? 34 : 0), q.x - w.cam, q.s, q.dir < 0); }
  behind(w: World) {
    for (const q of w.lent.tides.all) { if (q.t < 0) continue; if (q.k === 'surge') this.surge(w, q, false); }
  }
  /** In front of whoever it is for, and behind him. */
  before(w: World) { let any = false; for (const q of w.lent.tides.all) { if (q.t < 0) continue; any = true; if (q.k === 'surge') this.surge(w, q, true); else if (q.k === 'spout') this.pic('spout', Math.min(26, q.t >> 1), q.x - w.cam, q.s, (q.n & 1) > 0); else if (q.k === 'drowned') this.pic('drowned', Math.min(65, q.t), q.x - w.cam, q.s, (q.n & 1) > 0); } return any; }
  over(w: World) {
    const c = this.v.g, cam = w.cam; if (w.lent.kinds.lights === 1) for (const l of w.lent.lights) if (l.wait < 0) this.soul(w, l);
    for (const q of w.lent.tides.all) if (q.t >= 0) { if (q.k === 'spear') this.spear(w, q); else if (q.k === 'gull') this.gull(w, q); }
    for (const q of this.ends) { if (q.t < 0) continue; const x = q.x - cam; if (q.k === 'hit') { const a = Math.atan2(Math.sin(q.a * Math.PI / 180), Math.abs(Math.cos(q.a * Math.PI / 180))) * 180 / Math.PI, left = Math.cos(q.a * Math.PI / 180) < 0; if (q.t < 5) cast(c, 'cold', x, STREET.top + q.s, 46, 46, .9 - q.t * .15); this.pic('harpoon', 136 + Math.max(0, Math.min(8, Math.round((a + 90) / 22.5))) * 8 + frame(WHITE, q.t), x, q.s, left); } else this.pic('harpoon', 208 + frame(OPENS, q.t), x, q.s); }
    if (this.calls >= 0 && this.calls < GATHERS) { const [x, s] = this.at; cast(c, 'cold', x - cam, STREET.top + s, 40, 40, this.calls < LETS ? .2 + this.calls * .05 : Math.max(0, .9 - (this.calls - LETS) * .09)); this.pic('gather', this.calls, x - cam, s, this.face < 0); }
  }
  /** Where it is turned to, as it lies in the sheet: how far down, and whether to the left. */
  private spear(w: World, q: Tide) {
    const left = Math.cos(q.a * Math.PI / 180) < 0, r = q.a * Math.PI / 180, a = Math.atan2(Math.sin(r), Math.abs(Math.cos(r))) * 180 / Math.PI, i = Math.max(0, Math.min(16, Math.round((a + 90) / 11.25))), x = q.x - w.cam; cast(this.v.g, 'cold', x, STREET.top + q.s, 34, 26, q.st === 'flies' ? .7 : .4);
    const n = q.st === 'flies' ? 119 + i : q.st === 'sticks' ? q.u < 3 || q.u > SPEAR.sticks - 3 ? 34 + i : 51 + i * 4 + (q.u >> 1) % 4 : q.t < 2 ? i * 2 : q.t < 4 ? i * 2 + 1 : q.t < SPEAR.grows ? 34 + i : 51 + i * 4 + (q.t >> 2) % 4; this.pic('harpoon', n, x, q.s, left);
  }
  private gull(w: World, q: Tide) {
    const x = q.x - w.cam, left = q.dir < 0, near = (a: number) => Math.max(0, Math.min(5, Math.round((a + 45) / 22.5))); cast(this.v.g, 'cold', x, STREET.top + q.s, 30, 24, .4); let n: number;
    if (q.st === 'waits' && q.t < 3) n = 86 + Math.floor(q.t / 2) % 10; else if (q.st === 'waits') n = near(q.a) * 10 + Math.floor(q.t / 2 + q.n * 3) % 10; else if (q.st === 'flies') n = (q.u < 3 ? 73 : 60) + Math.max(0, Math.min(12, Math.round((q.a + 90) / 15))); else n = q.u > 19 ? 96 + Math.floor(q.u / 2) % 10 : near(Math.min(60, q.a)) * 10 + Math.floor(q.u / 2 + 1) % 10;
    this.pic('gulls', n, x, q.s, left);
  }
  /** One that could not go to rest: a round head, and behind it what is left of it, along the way it really came. */
  private soul(w: World, l: { x: number; s: number; vx: number; vs: number; t: number; seed: number; way: [number, number][] }) {
    const p = this.pond, c = 130, n = l.way.length, i = this.v.ink, ox = Math.round(l.x - w.cam) - c, oy = Math.round(STREET.top + l.s) - c, dir = Math.sign(l.vx) || 1; cast(this.v.g, 'cold', l.x - w.cam, STREET.top + l.s, 34, 34, .5); p.clear();
    let px = l.x, ps = l.s; for (let k = 0; k < n; k++) { const [x, s] = l.way[k], d = Math.hypot(x - px, s - ps), m = Math.max(1, Math.ceil(d / 3)), a = Math.atan2(s - ps, x - px) + Math.PI / 2; for (let j = 1; j <= m; j++) { const u = (k + j / m) / 13, sway = Math.sin(u * 11 - l.t * .55 + l.seed) * u * 5, lump = .78 + .3 * Math.sin(u * 23 - l.t * .7 + l.seed); p.add(c + px + (x - px) * j / m - l.x + Math.cos(a) * sway, c + ps + (s - ps) * j / m - l.s + Math.sin(a) * sway, 7.2 * (1 - u) ** .75 * (u < .2 ? 1 : lump)); } px = x; ps = s; }
    const grow = Math.min(1, .3 + l.t * .12); p.add(c, c, 8.4 * grow); p.add(c - dir * 3, c - 3 + Math.sin(l.t * .5) * .8, 7 * grow); p.rings((x, y, t) => i.dot(ox + x, oy + y, i.color(SEA[t])), [4.6, 2.6, 1.2]);
    if (grow > .9) { const e = i.color(SEA[4]), hx = ox + c + dir * 2, hy = oy + c - 1; for (const [dx, dy] of [[-3, -1], [-3, 0], [-2, -1], [-2, 0], [2, -1], [2, 0], [3, -1], [3, 0], [0, 3], [1, 3], [0, 4], [1, 4], [0, 5]]) i.dot(hx + dx * dir, hy + dy, e); } i.flush(this.v.g);
  }
  shines(w: World): [x: number, s: number, r: number, m: number][] {
    const out: [number, number, number, number][] = w.lent.tides.all.filter(q => q.t >= 0).map(q => q.k === 'surge' ? [q.x + q.dir * (q.t < SURGE.lands ? 20 : 90), q.s - 50, 110, Math.max(0, Math.min(1, q.t / 10, (SURGE.lasts - q.t) / 16))] : q.k === 'spout' ? [q.x, q.s - 50, 80, Math.max(0, Math.min(1, q.t / 4, (50 - q.t) / 20))] : q.k === 'drowned' ? [q.x, q.s - 24, 62, Math.max(0, Math.min(.9, q.t / 6, (62 - q.t) / 14))] : [q.x, q.s, 48, .85]);
    for (const q of this.ends) if (q.t >= 0) out.push([q.x, q.s, 60, 1 - q.t / 16]); if (this.calls >= 0 && this.calls < GATHERS) out.push([this.at[0], this.at[1], 56, .9]); return out;
  }
}
