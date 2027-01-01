// What comes when he calls (lent.ts), as it is seen: three lights that swim, a wave that stands up out of the stones, and the beast, of which only the lantern is still warm. All of it has the colours of deep water, so that one always knows what is his and what is lent.
import { cast } from './glow';
import { grain } from './ink';
import { BEAST, BREAKER, type Beast, type Breaker, type Light } from './lent';
import type { View } from './view';
import { STREET, type World } from './world';

/** The sheets: how large a drawing is, how many lie side by side, and where in it the ground is. */
const GHOST = { w: 236, h: 212, cols: 7, x: 108, foot: 190 } as const, WAVE = { w: 192, h: 176, cols: 7, foot: 172 } as const, LURE = { burst: 108, each: 2, n: 12, palm: 56, orb: 26 } as const;
/** The beast, drawing by drawing, and for how many ticks each. Before the white one it opens its jaws, after it it comes apart. */
const SEEN = [4, 3, 3, 3, 3, 3, 2, 2, 3, 7, 2, 3, 4, 5, 4, 4, 4, 4, 4, 4, 4], BITTEN = 10;
/** The wave: how it stands up, how it rolls, and how it falls. */
const RISES = [0, 1, 2, 3, 4, 5, 6], ROLLS = [7, 8, 9, 10, 9, 8], FALLS = [11, 12, 13, 14, 15, 16, 17, 18];
const TONES = ['#eafcf6', '#9fe3dc', '#4fb0b6', '#24798c', '#134a60'] as const, GOLD = ['#fff3c4', '#ffd069', '#f0a13a'] as const;

export class Spectres {
  private bursts: { x: number; s: number; t: number; turn: number }[] = []; private palms: { x: number; s: number; t: number; face: number }[] = []; private wet: { x: number; s: number; t: number }[] = [];
  /** How dark it gets behind everybody while the beast is there. */ dark = 0;
  constructor(private v: View) {}
  fresh() { this.bursts = []; this.palms = []; this.wet = []; this.dark = 0; }
  says(w: World, what: 'palm' | 'burst' | 'crash' | 'bite', x: number, s: number) {
    const v = this.v, y = STREET.top + s;
    if (what === 'palm') { this.palms.push({ x, s, t: -1, face: w.hero.face }); return; }
    if (what === 'burst') { this.bursts.push({ x, s, t: 0, turn: Math.random() < .5 ? 1 : -1 }); for (let i = 0; i < 9; i++) v.bit(x, y, (Math.random() - .5) * 3.4, -Math.random() * 2.4, 22 + Math.random() * 18, i < 3 ? GOLD[i] : TONES[i % 3], .09); return; }
    if (what === 'crash') { v.spray(x, y - 20, 44, [TONES[0], TONES[1], TONES[2]], 0, y); return; }
    for (let i = 0; i < 26; i++) v.bit(x + (Math.random() - .5) * 90, y - 20 - Math.random() * 70, (Math.random() - .5) * 4.5, -Math.random() * 3, 26 + Math.random() * 26, TONES[i % 4], .07);
  }
  tick(w: World) {
    const l = w.lent, b = l.beast, k = l.breaker; for (const q of this.bursts) q.t++; for (const q of this.palms) q.t++; for (const q of this.wet) q.t++;
    this.bursts = this.bursts.filter(q => q.t < LURE.n * LURE.each); this.palms = this.palms.filter(q => q.t < 26); this.wet = this.wet.filter(q => q.t < 46);
    const want = b && b.t < BEAST.bites ? .5 : 0; this.dark += Math.max(-.09, Math.min(.05, want - this.dark));
    if (k && !k.broke && k.t > BREAKER.rises) { this.wet.push({ x: k.x - k.dir * 30, s: k.s, t: 0 }); for (let i = 0; i < 2; i++) this.v.bit(k.x + k.dir * (18 + Math.random() * 34), STREET.top + k.s - 60 - Math.random() * 70, k.dir * (1.5 + Math.random() * 2.5), -Math.random() * 1.6, 18 + Math.random() * 16, TONES[i], .1); }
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
  private wave(w: World, k: Breaker) {
    const c = this.v.g, x = Math.round(k.x - w.cam), y = Math.round(STREET.top + k.s), i = k.broke ? FALLS[Math.min(FALLS.length - 1, Math.floor((k.t - k.broke) / (BREAKER.falls / FALLS.length)))] : k.t <= BREAKER.rises ? RISES[Math.min(RISES.length - 1, Math.floor(k.t / (BREAKER.rises + 1) * RISES.length))] : ROLLS[Math.floor((k.t - BREAKER.rises) / 4) % ROLLS.length];
    cast(c, 'cold', x, y - 50, 110, 80, k.broke ? .5 * Math.max(0, 1 - (k.t - k.broke) / 20) : .5); c.save(); c.imageSmoothingEnabled = false; c.translate(x, y); if (k.dir < 0) c.scale(-1, 1); c.drawImage(this.v.img.breaker, i % WAVE.cols * WAVE.w, Math.floor(i / WAVE.cols) * WAVE.h, WAVE.w, WAVE.h, -WAVE.w / 2, -WAVE.foot, WAVE.w, WAVE.h); c.restore();
  }
  /** The way a light has swum: broad where it is now, and torn where it was. */
  private trail(w: World, l: Light) {
    const i = this.v.ink, n = l.way.length; for (let k = 0; k < n - 1; k++) {
      const [x0, s0] = l.way[k], [x1, s1] = l.way[k + 1], d = Math.max(1, Math.ceil(Math.hypot(x1 - x0, s1 - s0))); for (let q = 0; q < d; q++) {
        const u = (k + q / d) / n, x = x0 + (x1 - x0) * q / d, s = s0 + (s1 - s0) * q / d, r = (1 - u) ** 1.3 * 4.6, a = Math.atan2(s1 - s0, x1 - x0) + Math.PI / 2, sway = Math.sin(u * 9 - l.t * .5 + l.seed) * u * 3;
        for (let p = -r; p <= r; p += .8) { const e = Math.abs(p) / (r + .01); if (u > .3 && grain(x * .19 + l.seed, s * .19 + p) < (u - .3) * 1.05) continue; i.dot(Math.round(x + Math.cos(a) * (p + sway) - w.cam), Math.round(STREET.top + s + Math.sin(a) * (p + sway)), i.color(u < .14 && e < .5 ? GOLD[1] : TONES[Math.min(4, Math.floor(u * 3.2 + e * 1.7 + .6))])); }
      }
    }
  }
  /** Behind everybody: the beast until it bites, and what the wave has left on the stones. */
  behind(w: World) {
    const i = this.v.ink; for (const q of this.wet) for (let k = 0; k < 9; k++) { const g = grain(q.x * .7 + k * 3.1, k + q.s), t = q.t / 46; if (g < .25 + t * .8) continue; const x = Math.round(q.x - w.cam + (k - 4) * 2 + g * 3), y = Math.round(STREET.top + q.s + 1 + (k * 7 % 5) - 1); for (let n = 0; n < 2 + g * 4 * (1 - t); n++) i.dot(x + n, y, i.color(TONES[Math.min(4, 1 + Math.floor(t * 3 + (k & 1)))])); } i.flush(this.v.g);
    const b = w.lent.beast; if (b && this.beast(b)[0] < BITTEN) this.ghost(w, b);
  }
  /** In front of whoever it is for, and behind him. Says whether there was anything, because then he has to be drawn once more. */
  before(w: World) { const b = w.lent.beast, k = w.lent.breaker; if (k) this.wave(w, k); if (b && this.beast(b)[0] >= BITTEN) this.ghost(w, b); return !!(k || b && this.beast(b)[0] >= BITTEN); }
  /** In front of everybody. */
  over(w: World) {
    const c = this.v.g, im = this.v.img.lure; for (const l of w.lent.lights) if (l.wait < 0) { cast(c, 'cold', l.x - w.cam, STREET.top + l.s, 26, 26, .7); this.trail(w, l); } this.v.ink.flush(c); c.imageSmoothingEnabled = false;
    for (const l of w.lent.lights) if (l.wait < 0) { const s = LURE.orb; c.drawImage(im, (Math.floor(l.t / 3) + l.seed) % 8 * s, LURE.burst * 2 + LURE.palm, s, s, Math.round(l.x - w.cam - s / 2), Math.round(STREET.top + l.s - s / 2), s, s); }
    for (const p of this.palms) { const h = w.hero, i = p.t < 10 ? Math.floor(Math.max(0, p.t) / 2) : Math.min(8, 5 + Math.floor((p.t - 10) / 3)), s = LURE.palm; if (p.t > 22 || h.move !== 'lent1') continue; c.drawImage(im, i * s, LURE.burst * 2, s, s, Math.round(h.x - w.cam + p.face * 33 - s / 2), Math.round(STREET.top + h.z - h.y - 40 - s / 2), s, s); }
    for (const b of this.bursts) { const i = Math.floor(b.t / LURE.each), s = LURE.burst; if (i < 7) cast(c, 'cold', b.x - w.cam, STREET.top + b.s, 62, 62, i < 2 ? .4 : .9 - (i - 2) * .16); c.save(); c.imageSmoothingEnabled = false; c.translate(Math.round(b.x - w.cam), Math.round(STREET.top + b.s)); c.scale(b.turn, 1); c.drawImage(im, i % 6 * s, Math.floor(i / 6) * s, s, s, -s / 2, -s / 2, s, s); c.restore(); }
  }
}
