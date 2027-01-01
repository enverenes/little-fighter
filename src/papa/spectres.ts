// What comes when he calls (lent.ts), as it is seen: three small fish of light, a wave with claws that stands up out of the stones, and the beast, of which only the lantern is still warm. All of it has the colours of deep water, so that one always knows what is his and what is lent.
import { cast } from './glow';
import { grain } from './ink';
import { BEAST, BREAKER, type Beast, type Breaker, type Light } from './lent';
import { Shoals } from './shoals';
import type { View } from './view';
import { STREET, type World } from './world';

/** The sheets: how large a drawing is, how many lie side by side, and where in it the ground is. */
const GHOST = { w: 236, h: 212, cols: 7, x: 108, foot: 190 } as const, WAVE = { w: 256, h: 136, cols: 8, x: 90, foot: 128, each: 2, n: 38, falls: 23 } as const, LURE = { burst: 128, each: 2, n: 12, ways: 5, palm: 56, fish: 64, cols: 24, beats: 6 } as const, HOOP = { w: 120, h: 80, x: 60, y: 26, each: 2, n: 10 } as const;
/** The beast, drawing by drawing, and for how many ticks each. Before the white one it opens its jaws, after it it comes apart. */
const SEEN = [4, 3, 3, 3, 3, 3, 2, 2, 3, 7, 2, 3, 4, 5, 4, 4, 4, 4, 4, 4, 4], BITTEN = 10;
const TONES = ['#eafcf6', '#9fe3dc', '#4fb0b6', '#24798c', '#134a60'] as const, GOLD = ['#fff3c4', '#ffd069', '#f0a13a'] as const;

export class Spectres {
  private bursts: { x: number; s: number; t: number; /** Which of the ways the water is torn out, and whether to the left. */ row: number; left: boolean }[] = []; private goes: { x: number; s: number; vx: number; vs: number; t: number; seed: number; way: [number, number][] }[] = []; private palms: { x: number; s: number; t: number; face: number }[] = []; private wet: { x: number; s: number; t: number }[] = [];
  /** Those that swim, and those that swam only just now. */ private swam: Light[] = [];
  /** What came up under his boots when he leapt out of the air. */ private hoops: { x: number; s: number; t: number }[] = [];
  /** How dark it gets behind everybody while the beast is there. */ dark = 0;
  /** Its other shapes. */ private shoals: Shoals;
  constructor(private v: View) { this.shoals = new Shoals(v); }
  fresh() { this.shoals.fresh(); this.bursts = []; this.swam = []; this.goes = []; this.palms = []; this.wet = []; this.hoops = []; this.dark = 0; }
  says(w: World, what: 'palm' | 'burst' | 'crash' | 'bite' | 'hoop', x: number, s: number, vx = 1, vs = 0) {
    const v = this.v, y = STREET.top + s;
    if (w.lent.kinds.lights === 1 && what === 'burst') { this.shoals.bursts(x, s, vx, vs); return; }
    if (what === 'palm') { if (w.lent.kinds.lights) return; this.palms.push({ x, s, t: -1, face: w.hero.face }); return; }
    if (what === 'hoop') { this.hoops.push({ x, s, t: -1 }); for (let i = 0; i < 9; i++) v.bit(x + (Math.random() - .5) * 26, y + 3, (Math.random() - .5) * 3.4, .6 + Math.random() * 1.8, 18 + Math.random() * 18, TONES[i % 3], .12); return; }
    if (what === 'burst') {
      const up = Math.atan2(-vs, Math.abs(vx)) * 180 / Math.PI, was = this.swam.find(l => l.x === x && l.s === s); this.bursts.push({ x, s, t: 0, row: Math.max(0, Math.min(LURE.ways - 1, Math.round(up / 30) + 2)), left: vx < 0 }); this.goes.push({ x, s, vx, vs, t: 0, seed: was?.seed ?? 0, way: was ? [...was.way] : [] });
      for (let i = 0; i < 7; i++) v.bit(x, y, vx * (.2 + Math.random() * .5) + (Math.random() - .5) * 2, vs * .4 - Math.random() * 2, 20 + Math.random() * 18, i < 2 ? GOLD[i] : TONES[i % 3], .1); return;
    }
    if (what === 'crash') { for (let i = 0; i < 16; i++) v.bit(x + (Math.random() - .5) * 50, y - 6 - Math.random() * 14, (Math.random() - .4) * 5, -2.5 - Math.random() * 4, 26 + Math.random() * 22, TONES[i % 3], .2); return; }
    for (let i = 0; i < 26; i++) v.bit(x + (Math.random() - .5) * 90, y - 20 - Math.random() * 70, (Math.random() - .5) * 4.5, -Math.random() * 3, 26 + Math.random() * 26, TONES[i % 4], .07);
  }
  tick(w: World) {
    const l = w.lent, b = l.beast, k = l.breaker; this.swam = [...l.lights, ...this.swam.filter(q => !l.lights.includes(q))].slice(0, 6); for (const q of this.bursts) q.t++; for (const q of this.goes) { q.t++; q.way.unshift([q.x, q.s]); q.way.length = Math.min(q.way.length, 13 - Math.floor(q.t / 2)); q.x += q.vx; q.s += q.vs; q.vx *= .95; q.vs = q.vs * .84 - .62; } for (const q of this.palms) q.t++; for (const q of this.wet) q.t++; for (const q of this.hoops) q.t++; this.hoops = this.hoops.filter(q => q.t < HOOP.n * HOOP.each);
    this.bursts = this.bursts.filter(q => q.t < LURE.n * LURE.each); this.goes = this.goes.filter(q => q.t < 20); this.palms = this.palms.filter(q => q.t < 26); this.wet = this.wet.filter(q => q.t < 46);
    this.shoals.tick(w); const want = b && b.t < BEAST.bites ? .5 : this.shoals.dusk; this.dark += Math.max(-.09, Math.min(.05, want - this.dark));
    if (k && !k.broke && k.t > BREAKER.rises) { this.wet.push({ x: k.x - k.dir * 30, s: k.s, t: 0 }); if (k.t % 2) this.v.bit(k.x + k.dir * (26 + Math.random() * 22), STREET.top + k.s - 50 - Math.random() * 30, k.dir * (2.5 + Math.random() * 2.5), -Math.random() * .8, 14 + Math.random() * 12, TONES[k.t % 3], .16); }
  }
  /** How it is drawn so many ticks after he called: which drawing, and how far it has come. */
  private beast(b: Beast): [pic: number, ahead: number, up: number] {
    let i = 0, t = b.t; while (i < SEEN.length - 1 && t >= SEEN[i]) t -= SEEN[i++]; const near = Math.min(1, b.t / 19), back = i === 9 ? -7 * Math.min(1, t / 4) : 0, leaps = i >= BITTEN ? 1 : 0, rest = i > BITTEN ? 1 - (1 - Math.min(1, (b.t - BEAST.bites) / 12)) ** 2 : 0;
    return [i, -46 + 52 * (1 - (1 - near) ** 2) + back + leaps * 44 + rest * 10, i < 5 ? Math.round((1 - near) * 12) : 0];
  }
  private ghost(w: World, b: Beast) {
    const c = this.v.g, [i, ahead, down] = this.beast(b), x = Math.round(b.x - w.cam + b.dir * ahead), y = Math.round(STREET.top + b.s + down); if (b.t < 1) return; const lx = x + b.dir * 84, ly = y - 166;
    if (i < BITTEN + 4) cast(c, 'fire', lx, ly + (i > 7 ? 2 : 0), 46 + Math.floor(this.v.time / 4) % 3 * 3, 46, i < 2 ? .9 : .6); if (i > 2 && i < 16) cast(c, 'cold', x + b.dir * 20, y - 70, 120, 90, i === BITTEN ? 1 : .35);
    c.save(); c.imageSmoothingEnabled = false; c.translate(x, y); if (b.dir < 0) c.scale(-1, 1); c.drawImage(this.v.img.beast, i % GHOST.cols * GHOST.w, Math.floor(i / GHOST.cols) * GHOST.h, GHOST.w, GHOST.h, -GHOST.x, -GHOST.foot, GHOST.w, GHOST.h); c.restore();
  }
  /** One long film: it stands up out of the stones, leans, throws its lip forward, and falls. If a wall is in its way it falls sooner. */
  private wave(w: World, k: Breaker) {
    const c = this.v.g, x = Math.round(k.x - w.cam - (k.cut ? k.dir * Math.min(66, (k.t - k.broke) * 7) : 0)), y = Math.round(STREET.top + k.s), i = k.broke ? Math.min(WAVE.n - 1, WAVE.falls + Math.floor((k.t - k.broke) / WAVE.each)) : Math.min(WAVE.falls - 1, Math.floor(k.t / WAVE.each)), u = k.broke ? k.t - k.broke : 0;
    cast(c, 'cold', x + k.dir * (20 + Math.min(u, 12) * 4), y - (u ? 24 : 62), 74, 56, u ? .5 * Math.max(0, 1 - u / 20) : Math.min(.4, k.t * .04)); c.save(); c.imageSmoothingEnabled = false; c.translate(x, y); if (k.dir < 0) c.scale(-1, 1); c.drawImage(this.v.img.breaker, i % WAVE.cols * WAVE.w, Math.floor(i / WAVE.cols) * WAVE.h, WAVE.w, WAVE.h, -WAVE.x, -WAVE.foot, WAVE.w, WAVE.h); c.restore();
  }
  /** One of the little ones, turned the way it swims. */
  private fish(w: World, l: { x: number; s: number; vx: number; vs: number; t: number; seed: number }) {
    const c = this.v.g, s = LURE.fish, up = Math.atan2(-l.vs, Math.abs(l.vx) + .001), j = Math.round((up + Math.PI / 2) / Math.PI * 16) * LURE.beats + (Math.floor(l.t / 2) + l.seed) % LURE.beats; c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(l.x - w.cam), Math.round(STREET.top + l.s)); if (l.vx < 0) c.scale(-1, 1);
    c.drawImage(this.v.img.lure, j % LURE.cols * s, LURE.burst * LURE.ways + LURE.palm + Math.floor(j / LURE.cols) * s, s, s, -s / 2, -s / 2, s, s); c.restore();
  }
  /** The way it has swum: thin behind its veil, and torn where it was. */
  private trail(w: World, l: { t: number; seed: number; way: [number, number][] }) {
    const i = this.v.ink, n = l.way.length; for (let k = 0; k < n - 1; k++) {
      const [x0, s0] = l.way[k], [x1, s1] = l.way[k + 1], d = Math.max(1, Math.ceil(Math.hypot(x1 - x0, s1 - s0))); for (let q = 0; q < d; q++) {
        const u = (k + q / d) / n; if (u < .16) continue; const x = x0 + (x1 - x0) * q / d, s = s0 + (s1 - s0) * q / d, r = (1 - u) ** 1.2 * 3.1, a = Math.atan2(s1 - s0, x1 - x0) + Math.PI / 2, sway = Math.sin(u * 9 - l.t * .5 + l.seed) * u * 3;
        for (let p = -r; p <= r; p += .8) { const e = Math.abs(p) / (r + .01); if (u > .3 && grain(x * .19 + l.seed, s * .19 + p) < (u - .3) * 1.05) continue; i.dot(Math.round(x + Math.cos(a) * (p + sway) - w.cam), Math.round(STREET.top + s + Math.sin(a) * (p + sway)), i.color(TONES[Math.min(4, Math.floor(u * 3.2 + e * 1.4 + 1.1))])); }
      }
    }
  }
  /** Behind everybody: the beast until it bites, and what the wave has left on the stones. */
  behind(w: World) {
    this.shoals.behind(w);
    for (const q of this.hoops) { const c = this.v.g, i = Math.max(0, Math.floor(q.t / HOOP.each)), x = Math.round(q.x - w.cam), y = Math.round(STREET.top + q.s); if (i < 6) cast(c, 'cold', x, y + 6, 38, 22, .5 - i * .08); c.imageSmoothingEnabled = false; c.drawImage(this.v.img.hoop, i * HOOP.w, 0, HOOP.w, HOOP.h, x - HOOP.x, y - HOOP.y, HOOP.w, HOOP.h); }
    const i = this.v.ink; for (const q of this.wet) for (let k = 0; k < 9; k++) { const g = grain(q.x * .7 + k * 3.1, k + q.s), t = q.t / 46; if (g < .25 + t * .8) continue; const x = Math.round(q.x - w.cam + (k - 4) * 2 + g * 3), y = Math.round(STREET.top + q.s + 1 + (k * 7 % 5) - 1); for (let n = 0; n < 2 + g * 4 * (1 - t); n++) i.dot(x + n, y, i.color(TONES[Math.min(4, 2 + Math.floor(t * 3 + (k & 1)))])); } i.flush(this.v.g);
    const b = w.lent.beast; if (b && this.beast(b)[0] < BITTEN) this.ghost(w, b);
  }
  /** In front of whoever it is for, and behind him. Says whether there was anything, because then he has to be drawn once more. */
  before(w: World) { const b = w.lent.beast, k = w.lent.breaker; if (k) this.wave(w, k); if (b && this.beast(b)[0] >= BITTEN) this.ghost(w, b); return this.shoals.before(w) || !!(k || b && this.beast(b)[0] >= BITTEN); }
  /** Where it is dark what comes to him is the only light beside his own: where it is, how wide and how bright it shines. */
  shines(w: World): [x: number, s: number, r: number, m: number][] {
    const { breaker: k, beast: b } = w.lent, out: [number, number, number, number][] = [...w.lent.lights.filter(l => l.wait < 0), ...this.goes].map(l => [l.x, l.s, 46, .85 * (l.t < 900 ? Math.min(1, (20 - Math.min(20, this.goes.includes(l as never) ? l.t : 0)) / 8) : 0)]); for (const q of this.bursts) out.push([q.x, q.s, 64, 1 - q.t / (LURE.n * LURE.each)]); for (const q of this.hoops) out.push([q.x, q.s, 52, .8 * (1 - Math.max(0, q.t) / (HOOP.n * HOOP.each))]);
    if (k) { const u = k.broke ? k.t - k.broke : 0; out.push([k.x + k.dir * (14 + Math.min(u, 10) * (k.cut ? -1 : 6)), k.s - (u > 6 ? 30 : 48), 92, Math.min(1, k.t / 10) * Math.max(0, 1 - Math.max(0, u - 12) / 16)]); } if (b) { const [i, ahead] = this.beast(b), m = Math.min(1, b.t / 12) * Math.max(0, Math.min(1, (BEAST.lasts - b.t) / 22)); out.push([b.x + b.dir * (ahead + 84), b.s - 166, 80, m], [b.x + b.dir * (ahead + 20), b.s - 70, i > 2 ? 128 : 70, m]); } return [...out, ...this.shoals.shines(w)];
  }
  /** In front of everybody. */
  over(w: World) {
    this.shoals.over(w); const c = this.v.g, im = this.v.img.lure, swim = w.lent.kinds.lights ? [] : w.lent.lights.filter(l => l.wait < 0); for (const l of [...swim, ...this.goes]) { if (l.t < 15 || swim.includes(l as Light)) cast(c, 'cold', l.x - w.cam, STREET.top + l.s, 20, 20, .42); this.trail(w, l); } this.v.ink.flush(c); c.imageSmoothingEnabled = false;
    for (const p of this.palms) { const h = w.hero, i = p.t < 10 ? Math.floor(Math.max(0, p.t) / 2) : Math.min(8, 5 + Math.floor((p.t - 10) / 3)), s = LURE.palm; if (p.t > 22 || h.move !== 'lent1') continue; c.drawImage(im, i * s, LURE.burst * LURE.ways, s, s, Math.round(h.x - w.cam + p.face * 33 - s / 2), Math.round(STREET.top + h.z - h.y - 40 - s / 2), s, s); }
    for (const b of this.bursts) { const i = Math.floor(b.t / LURE.each), s = LURE.burst; if (i < 7) cast(c, 'cold', b.x - w.cam, STREET.top + b.s, 34, 34, i < 2 ? .6 : .5 - (i - 2) * .1); c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(b.x - w.cam), Math.round(STREET.top + b.s)); if (b.left) c.scale(-1, 1); c.drawImage(im, i * s, b.row * s, s, s, -s / 2, -s / 2, s, s); c.restore(); }
    for (const l of swim) this.fish(w, l); for (const l of this.goes) if (l.t < 15) this.fish(w, l);
  }
}
