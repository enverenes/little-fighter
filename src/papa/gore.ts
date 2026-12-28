// Blood: square dots and nothing else. It leaves the wound as strings that tear into drops on their way. Every drop falls,
// and where it comes down it stays: a few flat dots on the stones, which dry, grow dark and go out one after the other.
// Everything is told in units, and one dot is one unit. Nothing is ever turned, stretched or faded.
import { grain, type Ink } from './ink';

/** What somebody has in him: blood, the sea, or fire. Light to dark; the lightest is only ever one dot on something large. */
export const INSIDE = {
  blood: ['#f08a78', '#d62a34', '#a81826', '#700d1a', '#430816'],
  sea: ['#e6f2ec', '#a8ccc7', '#6b9799', '#3d6065', '#263f45'],
  fire: ['#fff0b4', '#ffb340', '#e2621e', '#8c3a1c', '#4a1c14'],
} as const;
export type Inside = keyof typeof INSIDE;
/** Blood is red under every moon and fire shines by itself, but the sea has the light of the place. */
const seen = (ink: Ink, of: Inside, t: number) => of === 'sea' ? ink.seen(INSIDE.sea[t]) : ink.color(INSIDE[of][t]);
/** A light cut, a heavy blow, what ends a man, and what ends something as large as a house. */
export type Force = 1 | 2 | 3 | 4;
/** Strings, single dots, clots, and for how long the wound goes on giving. */
const GIVES: Record<Force, readonly [strings: number, dots: number, clots: number, long: number]> = { 1: [3, 40, 5, 4], 2: [6, 84, 11, 5], 3: [8, 130, 18, 7], 4: [13, 240, 34, 9] };
/** It bursts out, the air holds it back at once, and from then on it only falls. */
const BURST = 7, HELD = .82, FREE = .985, DOWN = .2;

/** What flies, drawn dot by dot: `.` nothing, otherwise which of the five colours. A clot has two pictures and changes between them, because it wobbles. */
const FLYING = [
  [['2'], ['2']],
  [['12', '23'], ['1', '2', '3']],
  [['.12.', '1223', '.33.'], ['.1.', '122', '223', '.3.']],
  [['..12..', '.01223', '122233', '.2333.', '...4..'], ['.112.', '10223', '12233', '22334', '.33..', '..4..']],
] as const;
/** And what is left of it on the ground, which one sees from the side: flat. */
const LYING = [
  [['2'], ['23'], ['3']],
  [['.22', '333.'], ['2233'], ['322', '.33']],
  [['.2222.', '32222333', '..333..'], ['22222.3', '.33333.'], ['.2223.', '3222233.3', '.3333.']],
  [['...22222...', '.2212222233..3', '322222222333.', '..3333333...'], ['..222222.33.', '3221222222233', '.333222333...', '...3333....2']],
] as const;

interface Drop { x: number; y: number; vx: number; vy: number; floor: number; size: 0 | 1 | 2 | 3; tone: number; age: number; of: Inside; back: boolean; lands: boolean; floats: number }
interface Strand { x: number; y: number; a: number; v: number; bend: number; left: number; long: number; way: number; floor: number; of: Inside; back: boolean; lands: boolean }
interface Stain { x: number; y: number; tone: number; age: number; dries: number; gone: number; of: Inside }

/** So many dots lie on the ground at most; the oldest go first. */
const MOST = 1900;
const wild = (a: number, b: number) => a + Math.random() * (b - a);

export class Gore {
  drops: Drop[] = []; private strings: Strand[] = []; private ground = new Map<number, Stain>();
  /** So far in front of somebody's feet there is still ground for it to fall on. */
  strip = 99;
  fresh() { this.drops = []; this.strings = []; this.ground.clear(); this.thrown.clear(); }
  get stains() { return this.ground.size; }
  /** Everything that hangs in the water stays behind when the picture goes up. */
  sinks(by: number) { if (by) for (const d of this.drops) d.y += by; }

  /** Somebody is struck, and it leaves him at x, y, on the way the blow went; a little of it comes back out of the wound, `wide` behind that. `floor`: where he stands. `lands`: whether there is a ground for it to stay on. */
  burst(of: Inside, x: number, y: number, floor: number, way: number, force: Force, lands = true, wide = 0) {
    const [strings, dots, clots, long] = GIVES[force], hard = .8 + force * .16, both = !way, side = () => both ? Math.random() < .5 ? 1 : -1 : way > 0 ? 1 : -1, deep = () => floor + wild(-5, Math.min(this.strip, 9 + force * 2));
    for (let i = 0; i < strings; i++) { const s = side(); this.strings.push({ x: x + wild(-2, 2), y: y + wild(-4, 4), a: -1.2 + (i + Math.random() * .8) / strings * 1.5, v: wild(5, 9.5) * hard, bend: wild(-.05, .05), left: long + Math.floor(wild(0, 3)), long, way: s, floor: deep(), of, back: i % 3 === 2, lands }); }
    for (let i = 0; i < dots; i++) { const a = wild(-1.7, .75), v = (1.6 + Math.random() ** 1.3 * 9.4) * hard, home = Math.random() < .16, s = home ? -side() : side(); this.drops.push({ x: x + wild(-3, 3) - (home ? wide * s * -1 : 0), y: y + wild(-5, 5), vx: Math.cos(a) * v * s, vy: Math.sin(a) * v, floor: deep(), size: Math.random() < .3 ? 1 : 0, tone: this.tone(), age: 0, of, back: Math.random() < .35, lands, floats: 0 }); }
    for (let i = 0; i < clots; i++) { const a = wild(-1.35, .1), v = wild(2.5, 8.5) * hard; this.drops.push({ x: x + wild(-2, 3) * side(), y: y + wild(-4, 4), vx: Math.cos(a) * v * side(), vy: Math.sin(a) * v, floor: deep(), size: force > 2 && i % 3 === 0 ? 3 : 2, tone: 0, age: 0, of, back: i % 3 === 1, lands, floats: 0 }); }
  }
  /** Out of something as large as a house, beside the blade that has gone in from above: up, and on both sides down again. `lean`: more to the one side. */
  jet(of: Inside, x: number, y: number, floor: number, force: 1 | 2 | 3, lean = 0) {
    const n = 2 + force * 2, hard = .62 + force * .2, deep = () => floor + wild(-4, Math.min(this.strip, 8 + force * 2));
    for (let i = 0; i < n; i++) this.strings.push({ x: x + wild(-3, 3), y, a: -1.57 + lean + ((i + Math.random()) / n - .5) * 1.25, v: wild(4.4, 8) * hard, bend: wild(-.05, .05), left: 3 + force + Math.floor(wild(0, 3)), long: 4 + force, way: 1, floor: deep(), of, back: i % 3 === 1, lands: true });
    for (let i = 0; i < 14 + force * 18; i++) { const a = -1.57 + lean + wild(-.95, .95), v = wild(1.6, 7.4) * hard; this.drops.push({ x: x + wild(-4, 4), y: y + wild(-2, 1), vx: Math.cos(a) * v, vy: Math.sin(a) * v, floor: deep(), size: Math.random() < .34 ? 1 : 0, tone: this.tone(), age: 0, of, back: Math.random() < .3, lands: true, floats: 0 }); }
    for (let i = 0; i < force * 3 - 1; i++) { const a = -1.57 + lean + wild(-.8, .8), v = wild(2.4, 6) * hard; this.drops.push({ x: x + wild(-3, 3), y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, floor: deep(), size: force > 2 && i % 3 === 0 ? 3 : 2, tone: 0, age: 0, of, back: i % 3 === 1, lands: true, floats: 0 }); }
  }
  /** Out of a cut in something large, the way the blade goes on: `a` is ahead at 0 and up a quarter of a circle before that. */
  spurt(of: Inside, x: number, y: number, floor: number, way: number, a: number, force: Force | 0) {
    const n = 1 + force * 2, hard = .7 + force * .15, deep = () => floor + wild(-3, Math.min(this.strip, 9 + force * 2)), side = way > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) this.strings.push({ x: x + wild(-2, 2), y: y + wild(-3, 3), a: a + ((i + Math.random()) / n - .5) * .9, v: wild(4.6, 8.6) * hard, bend: wild(-.05, .05), left: 2 + force + Math.floor(wild(0, 3)), long: 3 + force, way: side, floor: deep(), of, back: false, lands: true });
    for (let i = 0; i < 6 + force * 14; i++) { const q = a + wild(-.7, .7), v = wild(1.4, 7.6) * hard; this.drops.push({ x: x + wild(-3, 3), y: y + wild(-4, 4), vx: Math.cos(q) * v * side, vy: Math.sin(q) * v, floor: deep(), size: Math.random() < .3 ? 1 : 0, tone: this.tone(), age: 0, of, back: false, lands: true, floats: 0 }); }
    for (let i = 0; i < force * 3 - 1; i++) { const q = a + wild(-.5, .5), v = wild(2.4, 6.6) * hard; this.drops.push({ x: x + wild(-2, 2), y: y + wild(-2, 2), vx: Math.cos(q) * v * side, vy: Math.sin(q) * v, floor: deep(), size: force > 2 && i % 3 === 0 ? 3 : 2, tone: 0, age: 0, of, back: false, lands: true, floats: 0 }); }
  }
  /** One drop that falls from him. */
  drip(of: Inside, x: number, y: number, floor: number) { this.drops.push({ x, y, vx: 0, vy: 0, floor, size: Math.random() < .3 ? 1 : 0, tone: 1, age: 0, of, back: false, lands: true, floats: 0 }); }
  /** Under water nothing falls: it hangs there as a cloud, spreads and is gone. */
  cloud(of: Inside, x: number, y: number, n: number, vx = 0) {
    for (let i = 0; i < n; i++) { const a = wild(0, Math.PI * 2), v = Math.random() ** 1.6 * 1.9; this.drops.push({ x: x + wild(-4, 4), y: y + wild(-3, 3), vx: Math.cos(a) * v + vx * Math.random(), vy: Math.sin(a) * v * .8, floor: 9999, size: Math.random() < .34 ? 1 : 0, tone: this.tone(), age: 0, of, back: Math.random() < .4, lands: false, floats: Math.floor(wild(34, 96)) }); }
  }
  private tone() { const r = Math.random(); return r < .2 ? 1 : r < .7 ? 2 : 3; }

  /** One tick. `bare`: there is no ground there any more. `rain`: it washes the stones. `gap`: there is nothing at all, and it falls on. */
  tick(bare?: (x: number, y: number) => boolean, rain = false, gap?: (x: number, y: number) => boolean) {
    for (const s of this.strings) {
      const k = s.left / s.long, v = s.v * (.3 + .7 * Math.min(1, k)); s.a += s.bend;
      for (let i = 0; i < 3; i++) { const vx = Math.cos(s.a) * v * s.way + wild(-.1, .1), vy = Math.sin(s.a) * v + wild(-.1, .1); this.drops.push({ x: s.x + vx * i / 3, y: s.y + vy * i / 3, vx, vy, floor: s.floor + wild(-1.5, 1.5), size: s.left === s.long && !i ? 2 : k > .5 && i < 2 ? 1 : 0, tone: i ? 2 : 1, age: 0, of: s.of, back: s.back, lands: s.lands, floats: 0 }); }
      s.left--;
    }
    this.strings = this.strings.filter(s => s.left > 0);
    this.drops = this.drops.filter(d => {
      d.age++; d.x += d.vx; d.y += d.vy;
      if (d.floats) { d.vx *= .94; d.vy = d.vy * .94 - .006; if (d.age > d.floats * .5 && d.size) d.size = 0; return d.age < d.floats; }
      const k = d.age < BURST ? HELD : FREE; d.vx *= k; d.vy = d.vy * k + DOWN; if (d.y < d.floor || d.vy < 0) return d.age < 240; if (gap && d.floor < 9000 && gap(d.x, d.floor)) { d.floor = 9999; d.lands = false; return true; }
      if (d.lands) this.lies(d); if (d.size > 1) for (let i = 0; i < d.size; i++) this.small.push({ ...d, y: d.floor - 1, vx: d.vx * wild(.2, .8) + wild(-.5, .5), vy: -wild(.5, 1.5), size: 0, tone: 2, age: 0 }); return false;
    });
    if (this.small.length) { this.drops.push(...this.small); this.small = []; }
    for (const [k, s] of this.ground) if ((s.age += rain ? 3 : 1) > s.gone || bare && s.age % 6 === 0 && bare(s.x, s.y)) this.ground.delete(k);
  }
  private small: Drop[] = [];
  /** It has come down and stays, longer in the direction it flew. */
  private lies(d: Drop) {
    if (d.of !== 'blood' && !d.size) return; // water is gone at once where it is only a drop
    const all = LYING[d.size], pic = all[Math.floor(Math.random() * all.length)], back = d.vx < 0, wide = pic[0].length, x0 = Math.round(d.x) - (wide >> 1), y0 = Math.round(d.floor), wet = d.of !== 'blood', stays = wet ? wild(50, 130) : wild(1100, 2600);
    pic.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const t = row[back ? row.length - 1 - i : i]; if (t !== '.') this.stain(x0 + i, y0 + j, wet ? Math.max(3, +t) : +t, d.of, stays * wild(.6, 1.25)); } });
    const fast = Math.abs(d.vx); if (d.size && fast > 1.2) for (let i = 0, n = d.size + (fast > 2.4 ? 1 : 0); i < n; i++) this.stain(Math.round(d.x + Math.sign(d.vx) * (wide * .5 + 1 + Math.random() * fast * 3)), y0 + (Math.random() < .5 ? 0 : 1), 3, d.of, stays * wild(.4, 1));
  }
  private stain(x: number, y: number, tone: number, of: Inside, gone: number) {
    const k = (x + 512) * 1024 + y, was = this.ground.get(k); if (was) { was.tone = Math.min(was.tone, tone); was.age = 0; was.gone = gone; return; }
    this.ground.set(k, { x, y, tone, age: 0, dries: wild(40, 260), gone, of }); if (this.ground.size > MOST) this.ground.delete(this.ground.keys().next().value!);
  }

  private thrown = new Map<number, [x: number, y: number, tone: number, far: number][]>();
  /** Thrown over pale paper with the sweep of the blade, always the same way for the same one: strings that tear, clots at their ends, and dots ahead of them. `grow`: how much of it has arrived, 0 to 1. */
  paper(ink: Ink, x: number, y: number, face: number, big: number, grow: number, seed: number) {
    let all = this.thrown.get(seed * 8 + big); if (!all) { let q = seed * 7919 + 77; const r = (a = 0, b = 1) => { q = q * 16807 % 2147483647; return a + q / 2147483647 * (b - a); }, cells = new Map<number, [number, number, number, number]>(), dot = (u: number, v: number, t: number, d: number) => { u = Math.round(u); v = Math.round(v); cells.set((u + 900) * 2000 + v, [u, v, t, d]); }; all = [];
      const clot = (u: number, v: number, n: 1 | 2 | 3, d: number) => FLYING[n][r() < .5 ? 0 : 1].forEach((row, j) => [...row].forEach((t, i) => { if (t !== '.') dot(u + i, v + j, Math.max(1, +t), d); }));
      for (let i = 0; i < 15; i++) { // a string is thick where it left him, runs thin at once, and then tears into drops, the farther the smaller
        const a = -1.2 + (i + r(.05, .95)) / 15 * 1.6, main = i % 3 === 1, long = (main ? r(88, 138) : r(34, 84)) * big * (1.1 - .4 * Math.abs(a + .4)), wide = (main ? r(3.4, 5.4) : r(2.2, 4)) * big, c = Math.cos(a), s = Math.sin(a), own = r(0, 90);
        for (let d = 0; d < long * 1.3; d += .5) {
          const k = d / long, full = Math.max(0, Math.min(1, (grain(d / 6 + own, i * 3.7) + .5 - 1.1 * k) / .3)), h = wide * Math.max(.16, (1 - Math.min(1, k)) ** 1.7) * (.6 + .7 * grain(d / 9 + own, i * 5.1 + 9)) * (.35 + .65 * full) * (full > 0 ? 1 : 0), off = (grain(d / 40 + own, i + 50) - .5) * 9 * k; if (h < .3) continue;
          for (let o = -h; o <= h; o += .7) { const e = o / h; dot(c * d - s * (o + off), s * d + c * (o + off) + d * d * .0021, h > 2.2 && e < -.5 && grain(d / 5, i + 20) > .52 ? 2 : h > 1.6 && e > .5 ? 4 : 3, d); } // light from above, dark below
        }
        if (main) for (let q = 0; q < 3; q++) { const d = long * (1.08 + q * .15 + r(0, .12)); clot(c * d + r(-3, 3), s * d + d * d * .0021 + r(-3, 3), q ? r() < .5 ? 1 : 2 : 3, d); }
      }
      for (let i = 0; i < 46 * big; i++) { const a = r(-1.4, .55), d = r(24, 70) + r() ** 1.6 * 150 * big; if (r() < .3) clot(Math.cos(a) * d, Math.sin(a) * d + d * d * .002, 1, d); else for (let q = 0, n = 1 + Math.floor(r(0, 3)); q < n; q++) dot(Math.cos(a) * (d + q), Math.sin(a) * (d + q) + d * d * .002, 3, d); }
      all.push(...cells.values()); this.thrown.set(seed * 8 + big, all); }
    const far = grow * 260 * big; for (const [u, v, t, d] of all) if (d < far) ink.dot(Math.round(x) + u * face, Math.round(y) + v, ink.color(INSIDE.blood[t]));
  }

  /** The ground leans: what is still wet runs a little way to the lower side, dot by dot. */
  leans(dir: number) { for (const s of [...this.ground.values()]) if (s.age < s.dries * 5 && Math.random() < .1) this.stain(s.x + dir, s.y, Math.min(4, s.tone + (Math.random() < .5 ? 1 : 0)), s.of, s.gone); }
  /** What lies on the ground. It is dark after a while. */
  lying(ink: Ink, cam: number) { for (const s of this.ground.values()) { const x = s.x - cam; if (x > -3 && x < 643) ink.dot(x, s.y, seen(ink, s.of, Math.min(4, s.tone + (s.age > s.dries * 5 ? 2 : s.age > s.dries ? 1 : 0)))); } }
  /** What is in the air, behind them or in front of them. */
  flying(ink: Ink, cam: number, back: boolean) {
    for (const d of this.drops) {
      if (d.back !== back || d.floats && d.floats - d.age < 12 && d.age % 4 < 2) continue; const c = (t: number) => seen(ink, d.of, t), x = Math.round(d.x) - cam, y = Math.round(d.y);
      const t = Math.max(1, Math.min(4, d.tone + (d.floats && d.age > d.floats * .45 ? 1 : d.age < 6 ? -1 : 0))); if (!d.size) { ink.dot(x, y, c(t)); continue; } // fresh it is bright
      if (d.size === 1) { const flat = Math.abs(d.vx) > Math.abs(d.vy), s = d.vx < 0 ? 1 : -1, up = d.vy < 0 ? 1 : -1; ink.dot(x, y, c(t)); ink.dot(flat ? x + s : x, flat ? y : y + up, c(Math.min(4, t + 1))); continue; } // two dots, the darker one behind
      const pic = FLYING[d.size][d.age >> 2 & 1], left = d.vx < 0; pic.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const t = row[left ? row.length - 1 - i : i]; if (t !== '.') ink.dot(x + i - (row.length >> 1), y + j - (pic.length >> 1), c(+t)); } });
    }
  }
}
