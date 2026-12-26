// What it looks like when he is lightning: the light he goes in, what is left of him where he was, the line his blade leaves through everybody, and the thunder that opens it.
// Everything is set in whole dots and flat colours, and drawn anew for every picture. Nothing fades: it gets thinner and falls to pieces. The rules are in flash.ts.
import { flies } from './flash';
import { shed } from './glow';
import { grain } from './ink';
import { ROWS, SKY, Smite, lasts } from './smite';
import { VIOLET } from './strokes';
import type { View } from './view';
import { STREET, type Beat, type World } from './world';

const TOP = STREET.top;
/** Light to dark: the storm's own, what the sea makes of it for his double, and the blade. */
const STORM = ['#fffaff', '#e2d2ff', '#a884f4', '#6a49bd', '#2b2060'], SEA = ['#f2fffb', '#b5f0e6', '#4fb0b6', '#24798c', '#134a60'], BLADE = ['#fff6ee', '#ff9a86', '#e23b36', '#96141f', '#4d0813'];
/** The drawings of one bolt after the first, which is a single broad stroke. For how many ticks each is seen, how wide every tone of it is from the outermost to the white in the middle, how much is missing, and whether it has arms. */
const FIRST = 3, PICS = [[2, 11, 9, 6, 4, 0, 1], [2, 8, 6, 4, 2, 0, 1], [2, 0, 5, 3, 2, .1, 1], [3, 0, 3, 2, 1, .32, 1], [3, 0, 2, 1, 0, .55, 0], [3, 1, 0, 0, 0, .72, 0]] as const, LIFE = FIRST + PICS.reduce((n, p) => n + p[0], 0);
/** How high above the ground the blade goes through them, at its beginning and at its end, the first, the second and the third time: no line lies on another. It is there as soon as he stands still. */
const CUTS = [[33, 21], [40, 12], [48, 11]] as const, SHOWS = 4, GROWS = 4;
/** What stays of him where he was: which tone after so many ticks. Strip by strip it flies after him. */
const LEFT = [0, 0, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4], STRIP = 2;

type Spot = readonly [x: number, y: number];
/** `drawn`: it is the one out of the sheet. */
interface Bolt { a: Spot; b: Spot; foot: number; seed: number; age: number; tone: readonly string[]; thin: boolean; drawn?: boolean }
/** One from the sky into somebody. */
interface Fall { x: number; y: number; row: 'once' | 'more'; turned: boolean; age: number }
interface Rip { x: number; y: number; face: 1 | -1; dir: 1 | -1; age: number; seed: number }
/** `rent`: since when it is torn, -1 if it isn't. */
interface Line { a: Spot; b: Spot; age: number; rent: number; seed: number }
interface Gash { x: number; y: number; turn: number; big: boolean; age: number }

export class Bolts {
  private all: Bolt[] = []; private rips: Rip[] = []; private lines: Line[] = []; private gashes: Gash[] = []; private falls: Fall[] = []; private n = 0;
  /** For how long he has been there again. */
  private since = 99;
  /** One small crack of light along his blade, and one that jumps off it: from where to where, from his feet. */
  private arc: number[] | null = null; private time = 0;
  /** Whether his lightning is the one out of the drawn sheet, or the one that is set here dot by dot. To be compared: key 8 (main.ts). */
  sheet = true; private smite: Smite;
  constructor(private v: View) { this.smite = new Smite(v); }
  /** The tones he is lightning in. */
  private get storm(): readonly string[] { return this.sheet ? SKY : STORM; }
  fresh() { this.all = []; this.rips = []; this.lines = []; this.gashes = []; this.falls = []; this.arc = null; this.since = 99; }

  /** From there to there. */
  goes(b: Extract<Beat, { k: 'flit' }>, twin: boolean) {
    const g0 = TOP + b.z, g1 = TOP + (b.toZ ?? b.z), dir = b.to < b.x ? -1 : 1, seed = ++this.n * 7.3 % 61, his = b.n !== undefined, a: Spot = [b.x, g0 - b.y], to: Spot = [b.to - (his ? dir * 6 : 0), g1 - (b.toY ?? b.y)];
    const u = b.over, m: Spot | null = u ? [u.x, TOP + u.z - u.y] : null, foot = (g0 + g1) / 2, drawn = his && this.sheet, tone = twin ? SEA : drawn ? SKY : STORM, thin = !his && !twin; for (const [p, q] of m ? [[a, m], [m, to]] : [[a, to]]) this.all.push({ a: p, b: q, foot, seed, age: 0, tone, thin, drawn });
    this.v.hush = Math.max(this.v.hush, his ? .42 : .3); if (!his) return;
    this.since = 0; this.rips.push({ x: b.x, y: a[1] + 26, face: b.face ?? 1, dir, age: 0, seed }); const air = drawn ? 'tide' : 'storm'; this.v.flares.add('shock', b.x, g0, 2, air, dir === 1 ? -1 : 1, 0, true); this.v.flares.add('shock', b.to, g1, 2, air, dir, 3, true);
    if (!b.met) return; const [p, q] = CUTS[(b.n! - 1) % 3], high = b.y > 40;
    this.lines.push({ a: m ? [m[0] - dir * 84, m[1] + 26 - p] : [b.x + dir * 8, high ? a[1] : g0 - p], b: m ? [m[0] + dir * 84, m[1] + 26 - q] : [b.to - dir * 8, g1 - (high ? 14 : q)], age: 0, rent: -1, seed });
  }
  /** It thunders. */
  rends() { for (const l of this.lines) if (l.rent < 0) l.rent = 0; }
  /** Somebody comes apart where the line went through him. Whoever has been cut more than once is struck from above as well. */
  opens(b: Extract<Beat, { k: 'opens' }>) {
    const y = TOP + b.z - b.y, g = TOP + b.z, turn = [.14, .4, .56][(b.n - 1) % 3] * b.dir; this.gashes.push({ x: b.x, y, turn, big: b.big, age: 0 }); this.v.hush = Math.max(this.v.hush, b.big ? .6 : .4); if (this.sheet) { if (b.big) this.falls.push({ x: b.x, y: g, row: b.n > 1 ? 'more' : 'once', turned: ++this.n % 2 > 0, age: 0 }); return; } if (!b.big || b.n < 2) return;
    const seed = ++this.n * 7.3 % 61; this.all.push({ a: [b.x + (grain(seed, 3.1) - .5) * 90, -16], b: [b.x, g - 1], foot: g, seed, age: FIRST - 1, tone: STORM, thin: false }); this.v.flares.add('shock', b.x, g, b.n > 2 ? 3 : 2, 'storm', b.dir, 1, true);
  }

  tick(w: World) {
    this.all = this.all.filter(b => ++b.age < (b.drawn ? lasts(ROWS.way) : LIFE)); this.falls = this.falls.filter(f => ++f.age < lasts(ROWS[f.row])); this.rips = this.rips.filter(s => ++s.age < LEFT.length); this.gashes = this.gashes.filter(g => ++g.age < 13); this.since++;
    for (const l of this.lines) { l.age++; if (l.rent >= 0) l.rent++; else if (w.flight.wait < 0 && l.age > 5) l.rent = 0; } this.lines = this.lines.filter(l => l.rent < 11);
    if (++this.time % 4 === 0) { const h = w.hero, full = (w.rage >= 100 || this.since < 44 && this.since > 14) && !w.great && h.who === 'hero' && w.arm === 'sword' && !h.freeze && /^(idle|walk|run|guard|hold)$/.test(h.move), a = full && this.v.steel(w), b = a && this.v.steel(w); this.arc = a && b ? [...a, ...b, ++this.n * 5.3 % 61] : null; }
    if (w.flight.wait > 0) this.v.hush = Math.max(this.v.hush, .3); // as long as it hasn't thundered the place holds its breath
  }

  /** On the ground and behind whoever stands there. */
  under(w: World) {
    const v = this.v, cam = w.cam;
    for (const b of this.all) { const k = 1 - b.age / LIFE, x = (b.a[0] + b.b[0]) / 2 - cam, far = Math.abs(b.b[0] - b.a[0]) / 2; for (const [rx, ry, p] of [[far + 46, 25, .5], [far + 10, 13, .75]]) shed(v.g, b.tone === STORM ? 'violet' : 'cold', x, b.foot, rx, ry, k * p * (b.thin ? .6 : 1)); }
    for (const f of this.falls) { const k = 1 - f.age / 20; for (const [rx, ry, p] of [[130, 34, .5], [64, 17, .8]]) shed(v.g, 'cold', f.x - cam, f.y, rx, ry, k * p); }
    for (const s of this.rips) this.rip(s, cam);
  }
  /** In front of them all. */
  over(w: World) {
    const v = this.v, i = v.ink, cam = w.cam, h = w.hero, now = this.all[this.all.length - 1], met = now && now.age < 5 && now.tone !== SEA && !now.thin ? w.flight.torn.filter(c => !w.now(c.b).gone) : [];
    const seen = (dark: boolean) => { for (const { b } of met) { const pic = v.shows(b, w), y = TOP + b.z - b.y; if (dark) v.sprite(b.who, pic, b.x - cam, y, b.face, this.storm[4]); v.lined(b, pic, b.x - cam, y, this.storm[now.age < 3 ? 0 : 2]); } };
    if (now && now.age >= FIRST) seen(now.age < 4); for (const b of this.all) this.bolt(b, cam); i.flush(v.g); if (now && now.age < FIRST) seen(true); // for one moment one sees them against it
    if (w.flight.wait > 0 && this.since > 6) for (const { b } of w.flight.torn) if (!w.now(b).gone) this.crackles(b.x - cam, TOP + b.z - b.y, b.face, w.tall(b), w.tall(b) > 80 ? 3 : 1, b.id);
    for (const l of this.lines) this.line(l, cam); for (const f of this.falls) this.smite.falls(v.g, f.x - cam, f.y, ROWS[f.row], f.age, f.turned); for (const g of this.gashes) this.gash(g, cam); i.flush(v.g); if (!w.great) this.charged(w);
    if (!flies(h) || w.now(h).gone || w.beat(h) < 2) return; const pic = v.shows(h, w), x = h.x - cam, y = TOP + h.z - h.y, t = this.since; if (w.beat(h) === 2) { v.sprite('hero', pic, x, y, h.face, this.storm[t < 5 ? 0 : 1]); return; }
    if (t < 13) v.lined(h, pic, x, y, this.storm[t < 7 ? 1 : t < 10 ? 2 : 3]); if (t < 28 && !(t > 18 && t % 6 > 3)) { this.crackles(x, y, h.face, 48, t < 14 ? 2 : 1); i.flush(v.g); }
  }

  /** The same on a small sheet, for the page that shows what he can do. `t`: for how long he has been gone; before that it is less than nothing. The place goes after him as it does in the game. */
  small(c: CanvasRenderingContext2D, pic: string, t: number) {
    const v = this.v, far = 112, y = 76, seed = 4.4, x = 51 - Math.round(t < 0 ? 0 : far * (1 - Math.pow(1 - Math.min(1, t / 13), 2))), to = x + far, rent = t - 24, he = t < 0 ? x : to;
    if (t >= 0 && t < LEFT.length) this.rip({ x, y, face: 1, dir: 1, age: t, seed }, 0, c); if (t < 0 || t > 5) v.figure(c, 'hero', pic, he, y, 1, VIOLET); if (t < 0) return;
    if (t < LIFE) this.bolt({ a: [x, y - 26], b: [to - 6, y - 26], foot: y, seed, age: t, tone: STORM, thin: false }, 0); if (rent < 11) this.line({ a: [x + 8, y - 33], b: [to - 8, y - 21], age: t, rent: Math.max(-1, rent), seed }, 0); v.ink.flush(c);
    if (t > 2 && t < 6) v.sprite('hero', pic, he, y, 1, STORM[t < 5 ? 0 : 1], c);
  }

  /** A crooked way from one end to the other: broken somewhere in the middle, and both halves again, each time by less. */
  private way(a: Spot, b: Spot, seed: number, wild: number, short = 13): Spot[] {
    const l: Spot[] = [a]; const breaks = (p: Spot, q: Spot, by: number, s: number) => {
      const dx = q[0] - p[0], dy = q[1] - p[1], long = Math.hypot(dx, dy); if (long < short) { l.push(q); return; }
      const u = .34 + grain(s * 3.17, s * .71) * .32, r = grain(s * 1.73, s * 2.39) - .5, off = (r < 0 ? -1 : 1) * (.35 + Math.abs(r) * 1.7) * by, m: Spot = [p[0] + dx * u - dy / long * off, p[1] + dy * u + dx / long * off]; breaks(p, m, by * .56, s * 1.9 + 3.1); breaks(m, q, by * .56, s * 1.7 + 11.3);
    }; breaks(a, b, wild, seed + 1.37); return l;
  }
  private bolt(b: Bolt, cam: number) {
    if (b.drawn) { this.smite.way(b.a, b.b, cam, b.age, b.seed % 2 > 1); return; }
    const c = b.tone, dx = b.b[0] - b.a[0], dy = b.b[1] - b.a[1], long = Math.hypot(dx, dy) || 1, ux = dx / long, uy = dy / long; if (b.age < FIRST && !b.thin) { this.stroke(b, cam, long, ux, uy); return; }
    let k = 0, t = Math.max(0, b.age - FIRST); while (t >= PICS[k][0]) t -= PICS[k++][0]; const p = PICS[k], gaps = p[5], seed = b.seed + (k < 2 ? k * 13.7 : 27.1), l = this.way(b.a, b.b, seed, Math.min(20, 7 + long * .07) * (b.thin ? .6 : 1)), arms: Spot[][] = [];
    if (p[6]) for (let q = 1, last = 0; q < l.length - 1; q++) { const s = seed + q * 4.9; if (q - last < 2 || grain(s, 5.3) < .4) continue; last = q; const turn = (grain(s, 17.9) > .5 ? 1 : -1) * (.5 + grain(q * 3.9, s) * .75), far = (15 + grain(s * 1.3, 2.7) * 38) * (b.thin ? .5 : 1), x = ux * Math.cos(turn) - uy * Math.sin(turn), y = ux * Math.sin(turn) + uy * Math.cos(turn); arms.push(this.way(l[q], [l[q][0] + x * far, Math.min(b.foot + 5, l[q][1] + y * far)], s, 8, 9)); }
    for (let q = 1; q < 5; q++) { const wide = b.thin ? Math.min(3 - (q >> 1), p[q]) : p[q]; if (!wide) continue; const tone = c[4 - q]; this.trace(l, cam, wide, false, tone, gaps, seed); if (q > 1 || k > 3) for (const a of arms) this.trace(a, cam, Math.max(1, Math.round(wide * .55)), true, tone, gaps, seed); }
  }
  /** The first that is seen of it: one broad stroke, pointed where he comes out, and everything along its edges swept back. */
  private stroke(b: Bolt, cam: number, long: number, ux: number, uy: number) {
    const i = this.v.ink, c = b.tone.map(s => i.color(s)), late = b.age > 0 ? 1 : 0, edge = (s: number, o: number) => { const at = s / (31 + o * 8) + grain(s * .031 + o * 7, b.seed) * 2.6 + o * .41 + late * .35, n = Math.floor(at), up = at - n; return .38 + .62 * up * (.3 + .7 * grain(n * 2.3 + o * 9, b.seed + o)); };
    for (let s = 0; s <= long; s += .7) {
      const u = s / long, wide = 17 * (u < .84 ? .16 + .84 * Math.pow(u / .84, .8) : Math.sqrt((1 - u) / .16)) * (late ? .86 : 1), x = b.a[0] - cam + ux * s, y = b.a[1] + uy * s;
      for (const side of [-1, 1]) { const w = wide * edge(s, side > 0 ? 1 : 0); for (let v = 0; v <= w; v += .7) { const d = w - v; i.dot(Math.round(x - uy * v * side), Math.round(y + ux * v * side), c[d < 1.1 ? 3 : d < 2.4 ? 2 : d < 3.7 ? 1 : 0]); } }
    }
  }
  /** All his rage is there, or he has just been lightning: small ones run along the blade. */
  private charged(w: World) {
    if (!this.arc) return; const h = w.hero, [ax, ay, bx, by, s] = this.arc, x = Math.round(h.x - w.cam), y = Math.round(TOP + h.z - h.y), f = h.face, a = grain(s, 3.3) * 6.3, far = 9 + grain(3.3, s) * 12;
    this.crack([x + f * ax, y + ay - 2], [x + f * bx, y + by + 1], '#ffffff', s); this.crack([x + f * bx, y + by], [x + f * bx + Math.cos(a) * far, y + by + Math.sin(a) * far], grain(s, s) > .6 ? BLADE[2] : '#dcebf5', s + 7); this.v.ink.flush(this.v.g);
  }
  private crack(a: Spot, b: Spot, tone: string, seed: number) { this.trace(this.way(a, b, seed, Math.max(3, Math.hypot(b[0] - a[0], b[1] - a[1]) * .22), 6), 0, 1, false, tone, 0, seed); }
  /** One of its lines. An arm gets thinner towards its end; what is missing is missing in pieces. */
  private trace(l: readonly Spot[], cam: number, wide: number, arm: boolean, color: string, gaps: number, seed: number) {
    const i = this.v.ink, c = i.color(color); let far = 0; const whole = l.slice(1).reduce((n, p, q) => n + Math.hypot(p[0] - l[q][0], p[1] - l[q][1]), 0) || 1;
    for (let q = 1; q < l.length; q++) {
      const [ax, ay] = l[q - 1], [bx, by] = l[q], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))), long = Math.hypot(bx - ax, by - ay);
      for (let s = 0; s <= n; s++) { const at = far + long * s / n; if (gaps && grain(at * .15 + seed, seed * 1.7) < gaps) continue; const m = Math.max(1, Math.round(arm ? wide * (1.2 - at / whole) : wide * Math.min(1, (at + 3) / 22, (whole - at + 3) / 14))), x = Math.round(ax - cam + (bx - ax) * s / n), y = Math.round(ay + (by - ay) * s / n), o = m >> 1; for (let v = 0; v < m; v++) for (let u = 0; u < m; u++) if (m < 4 || (u && u < m - 1) || (v && v < m - 1)) i.dot(x + u - o, y + v - o, c); }
      far += long;
    }
  }
  /** His own shape, in strips, each as fast as it likes. */
  private rip(s: Rip, cam: number, c = this.v.g) {
    const v = this.v, f = v.box('hero', 'D30'), high = f[3] / 2, top = Math.round(s.y - f[5] / 2), tone = this.storm[LEFT[s.age]], t = Math.max(0, s.age - 1); if (s.x - cam < -120 || s.x - cam > 760) return;
    for (let k = 0; k * STRIP < high; k++) { if (grain(k * 1.37, s.seed + 9.1) * 1.15 < (s.age - 4) / 9) continue; const off = s.dir * Math.round(Math.pow(t, 1.35) * (.25 + grain(k * 2.71, s.seed) * 2.6)); c.save(); c.beginPath(); c.rect(-40, top + k * STRIP, 720, STRIP); c.clip(); v.sprite('hero', 'D30', Math.round(s.x - cam) + off, Math.round(s.y), s.face, tone, c); c.restore(); }
  }
  /** Where the blade went: straight as nothing else here is, thick in the middle and sharp at both ends. It runs after him, a light goes along it, and then it waits. Torn, its pieces drift apart. */
  private line(l: Line, cam: number) {
    const i = this.v.ink, dx = l.b[0] - l.a[0], dy = l.b[1] - l.a[1], n = Math.ceil(Math.abs(dx)) || 1, r = l.rent, C = BLADE.map(s => i.color(s)), t = l.age - SHOWS, ends = r < 0 ? Math.min(1, (t + 1) / GROWS) : 1, run = (t - GROWS) / 6; if (t < 0 && r < 0) return;
    for (let s = 0; s <= n * ends; s++) {
      const u = s / n, x = Math.round(l.a[0] - cam + dx * u), y = Math.round(l.a[1] + dy * u), thick = 1 - Math.pow(Math.abs(u * 2 - 1), 3);
      if (r < 0) { const lit = Math.abs(u - run) < .05 || ends < 1 && u > ends - .12; if (thick > .3) { i.dot(x, y + 1, C[lit ? 0 : 2]); if (thick > .8 || lit) i.dot(x, y - 1, C[lit ? 0 : 2]); } i.dot(x, y, C[0]); continue; }
      const piece = Math.floor(s / 13 + grain(l.seed, 2) * 3), g = grain(piece * 3.7, l.seed); if (g < r * .085 || s % 13 < r * .8) continue; const off = Math.round((piece % 2 ? 1 : -1) * r * (.25 + g * .5)); i.dot(x, y + off, C[r < 3 ? 0 : r < 6 ? 1 : r < 8 ? 2 : 3]); if (thick > .35 && r < 7) i.dot(x, y + off + 1, C[r < 4 ? 2 : 3]);
    }
  }
  /** The wound opens: broad and white at first, then long and thin and red, and then only crumbs of it. */
  private gash(g: Gash, cam: number) {
    const i = this.v.ink, C = BLADE.map(s => i.color(s)), t = g.age, k = g.big ? 1 : .72, x = Math.round(g.x - cam), y = Math.round(g.y); if (t < 3) i.needle(x, y, g.turn, 96 * k, (t < 2 ? 14 : 10) * k, C[0], C[2]); else if (t < 5) i.needle(x, y, g.turn, 118 * k, 6 * k, C[0], C[2]); else if (t < 8) i.needle(x, y, g.turn, 128 * k, 3 * k, C[1], C[2], .3); else i.needle(x, y, g.turn, 130 * k, 2, C[2], C[3], .4 + (t - 8) * .09);
  }
  /** Small ones run over somebody: over him until there is nothing left of it, and over whoever it holds still until it thunders. */
  private crackles(x: number, y: number, face: number, tall: number, n: number, seed = 0) {
    const q = this.since >> 1, k0 = tall / 48; for (let k = 0; k < n; k++) { const s = (q * 5.9 + k * 13.1 + seed * 3.7) % 63, ax = x - face * (grain(s, 1.3) * 34 - 8) * Math.min(1.6, k0), ay = y - 4 - grain(1.7, s) * 38 * k0, turn = grain(s, s) * 6.3, far = 9 + grain(s, 8.1) * 11; this.trace(this.way([ax, ay], [ax + Math.cos(turn) * far, ay + Math.sin(turn) * far * .7], s, 5, 5), 0, 1, false, this.storm[k ? 1 : 0], 0, s); }
  }
}
