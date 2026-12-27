// What the Crowned One leaves behind him: lines in the sand, smoke that runs round somebody, and at last a crown. What it does to whoever stands there is in crown.ts.
import { ROUND, SPOT, TEARS, type Crown, type Furrow, type Ring } from './crown';
import { grain } from './ink';
import { FOOT } from './scythe';
import type { View } from './view';
import { STREET, type Beat, type World } from './world';

const TOP = STREET.top, W = 640, ENDS = SPOT.stands - FOOT;
/** Everybody who has stood here before: his line begins somewhere, it swings out this way or that, and it ends at the scythe, like all the others. Where he has to look he looks at the way it will go. */
const OLD: readonly (readonly [x: number, z: number, bend: number])[] = [[2776, 58, -14], [2838, 12, 10], [2912, 40, 22], [2960, 5, 3], [3022, 68, -9], [3068, 22, 26], [3118, 60, 6], [3262, 66, -6], [3318, 8, 12], [3372, 48, -20], [3446, 20, 24], [3520, 62, -12]];
/** Smoke, from the ground up, and what glows at the top of it. */
const SMOKE = ['#06060d', '#0d0d18', '#171626', '#24182a', '#5c161f', '#a92a2c'] as const, SAND = ['#c9a08a', '#8d6f7c', '#5a4a66', '#ffd9a4'], FOAM = ['#ffffff', '#dfe9fb', '#a9bfe6'];
/** So many threads of smoke stand in the ring, and for so long one sees where it has been. */
const THREADS = 620, STAYS = 420;

export class Marks {
  private last: { r: Ring; t: number }[] = []; private reaps: { r: Ring; t: number }[] = []; private jumps: { x: number; y: number; wait: number }[] = []; private n = 0;
  constructor(private v: View) {}
  fresh() { this.last = []; this.reaps = []; this.jumps = []; }

  tick(w: World, c: Crown) {
    const v = this.v, a = c.a, y = TOP + a.z; this.n++; for (const q of this.last) q.t++; this.last = this.last.filter(q => q.t < STAYS); for (const q of this.reaps) q.t++; this.reaps = this.reaps.filter(q => q.t < 17); for (const q of this.jumps) if (--q.wait <= 0) { const up = 1.1 + Math.random() * 1.1; for (let k = 0; k < 3; k++) v.bit(q.x + (Math.random() - .5) * 3, q.y - k, (Math.random() - .5) * .3, -up * (1 - k * .12), 20 + up * 6, k ? '#8f97c4' : '#e8dcec', .11); } this.jumps = this.jumps.filter(q => q.wait > 0);
    if (c.tip !== null) { v.spray(c.tip, TOP + (c.furrows[c.furrows.length - 1]?.z ?? a.z), a.move === 'glide' ? 3 : 2, SAND, a.move === 'glide' ? a.face * .7 : 0, y); if (this.n % 3 === 0) v.bit(c.tip, y - 2, -a.face * (1 + Math.random() * 2), -1 - Math.random() * 1.4, 14, '#ffe9d8', .12); }
    if (a.move === 'glide' && !w.now(a).gone) { for (let i = 0; i < 4; i++) v.bit(a.x - a.face * (10 + Math.random() * 40), y - 6 - Math.random() * 74, -a.face * Math.random(), -.2 - Math.random() * .5, 26 + Math.random() * 18, SMOKE[i % 4], 0); if (this.n % 3 === 0) v.puff(a.x - a.face * 26, y - 20 - Math.random() * 36, 24, 13, 'soot', 0, -a.face * .3, -.2); }
    if (/^(idle|walk|waits|hook|sweep)$/.test(a.move) && this.n % 7 === 0) v.bit(a.x + (Math.random() - .5) * 46, y - 2 - Math.random() * 8, (Math.random() - .5) * .5, -.25 - Math.random() * .3, 40, SMOKE[1 + this.n % 3], 0);
    const r = c.ring; if (r && r.t <= ROUND.runs) { const [x, z] = this.at(r, r.t / ROUND.runs); v.spray(x, TOP + z, 2, SAND, 0, TOP + z); }
  }
  react(b: Beat & { k: 'own' }, w: World, c: Crown) {
    const v = this.v, y = TOP + b.z, face = b.n < 0 ? -1 as const : 1 as const;
    if (b.what === 'rings') { v.howl(b.x, y - 74, 2, 'cold', 16); v.flares.add('glint', b.x + 6, y - 78, 2, 'cold'); }
    if (b.what === 'crown') v.flares.add('glint', b.x - 4, y - 84, 2, 'cold');
    if (b.what === 'drawn') { v.flares.add('land', b.x, y + 1, 3, v.dirt); v.spray(b.x, y, 24, SAND, -.5, y); v.kick(b.x, y, 1.1); v.kick(b.x, y, -1.1); }
    if (b.what === 'point') { v.flares.add('land', b.x, y + 1, 3, v.dirt); v.flares.add('hit', b.x, y - 3, 1, 'iron', face); v.flares.add('glint', b.x - face * 5, y - 12, 1, 'cold', 1, 7); v.spray(b.x, y, 34, SAND, face * .4, y); v.kick(b.x, y, 1.5); v.kick(b.x, y, -1.5); } // and there it stands, behind him, and catches the light
    if (b.what === 'homes') { v.flares.add('hit', b.x, y - 5, 2, 'iron', -face as 1 | -1); v.spray(b.x, y, 10, SAND, -face * .8, y); }
    if (b.what === 'swept') { v.kick(b.x + face * 40, y, face * 1.8); v.kick(b.x + face * 80, y, face * 1.4); }
    if (b.what === 'told') { // the shaft on the ground, once, and everything wet far around jumps up as high as a hand, first near him, then further out
      v.flares.add('land', b.x, y + 1, 4, v.dirt); v.flares.add('crush', b.x, y - 2, 1, 'cold', 1); v.spray(b.x, y, 30, SAND, 0, y); for (const [i, n] of [2, 3, 4].entries()) v.flares.add('ripple', b.x, y + 2, n as 2 | 3 | 4, 'tide', 1, i * 9);
      for (let k = 0; k < 270; k++) { const x = w.cam + Math.random() * W, z = 2 + Math.random() * 84; this.jumps.push({ x, y: TOP + z, wait: 2 + Math.hypot(x - b.x, (z - b.z) * 2.4) / 9 }); }
    }
    if (b.what === 'dives') { v.spray(b.x, y - 26, 44, FOAM, 1.6, y); v.flares.add('crush', b.x, y - 34, 3, 'tide', 1); }
    if (b.what === 'reaped') {
      const r: Ring = { x: b.x, z: b.z, t: ROUND.runs, side: face }; this.last.push({ r, t: 0 }); this.reaps.push({ r, t: 0 }); v.spray(b.x, y - 4, 26, [SMOKE[1], SMOKE[4], SMOKE[5], ...SAND], 0, y); v.flares.add('land', b.x, y + 1, 4, v.dirt);
      for (let k = 0; k < 90; k++) { const [x, z] = this.at(r, k / 90), long = 12 + Math.random() * 12; v.bit(x, TOP + z - Math.random() * 26, (r.x - x) / long * .8, (r.z - z) / long * .8 - .2, long, SMOKE[k % 11 ? k % 4 : 4], 0); }
    }
    if (b.what === 'laid') { v.kick(b.x, y, .8); v.flares.add('glint', b.x + 3, y - 7, 1, 'cold', 1, 14); } void w; void c;
  }

  /* ---------- on the ground ---------- */
  /** A groove, dot by dot: the light falls from the back on its near lip. After a while the water of the ground stands in it, and the evening lies in that. */
  private groove(x: number, y: number, seed: number, t: number, deep: number) {
    const i = this.v.ink; if (!deep) { // so old that the sea has been over it many times: a shallow place, and only here and there a little of its edge
      const u = grain(x * .05 + seed, 4), g = grain(x * .4, seed + 2); if (g > .16) i.dot(x, y, i.color(g > .6 ? '#1e1a37' : '#262242')); if (u > .3 && g > .3) i.dot(x, y + 1, i.color('#292546')); if (u > .52 && grain(x * .8, seed + 5) > .34) i.dot(x, y + 2, i.color('#4f4664')); if (u > .7 && grain(x * .5, Math.floor(this.v.time / 9) * .5 + seed) > .84) i.dot(x, y + 1, i.color('#c79a86')); return;
    } const wet = t > 34 && grain(x * .09 + seed, t * .013) > .42, shines = wet && grain(x * .5, Math.floor(this.v.time / 7) * .6 + seed) > .72; i.dot(x, y - 1, i.color(grain(x * .3, seed) > .5 ? '#1d1936' : '#262140')); i.dot(x, y, i.color(shines ? '#ffd9a0' : wet ? '#434a70' : '#120f24')); if (deep > 1) i.dot(x, y + 1, i.color(wet && !shines ? '#2b2f52' : '#17132c')); if (grain(x * .7, seed + 5) > .3) i.dot(x, y + deep, i.color(grain(x * .23 + seed, 2) > .62 ? '#d3a48c' : '#8a6a78'));
  }
  ground(w: World, c: Crown) {
    const i = this.v.ink, cam = w.cam; for (const [n, [x0, z0, bend]] of OLD.entries()) { const d = Math.sign(ENDS - x0); for (let x = Math.max(x0 * d, (cam - 2) * (d > 0 ? 1 : 0) || -(cam + W + 2)) * d; (ENDS - x) * d > 5; x += d) { if (x < cam - 2 || x > cam + W + 2) { if ((x - (d > 0 ? cam + W : cam)) * d > 2) break; continue; } const u = (x - x0) / (ENDS - x0), z = z0 + (31 - z0) * u + Math.sin(u * Math.PI) * bend; if (grain(x * .06 + n * 7, n) < .36 - u * .22) continue; this.groove(x - cam, TOP + z, n * 3.7, 60, 0); } }
    for (const f of c.furrows) this.line(f, cam); for (const q of this.last) this.round(q.r, cam, q.t); if (c.ring) this.round(c.ring, cam, 0); i.flush(this.v.g);
  }
  private line(f: Furrow, cam: number) { const a = Math.min(f.x0, f.x), b = Math.max(f.x0, f.x), old = Math.max(0, (f.t - STAYS + 130) / 130); for (let x = Math.max(a, cam - 2); x <= Math.min(b, cam + W + 2); x++) { if (old && grain(x * .4, f.z) < old) continue; this.groove(x - cam, TOP + f.z + (grain(x * .11, f.z) - .5) * 1.6, f.z + f.x0 * .01, f.t, 2); } }
  /** Where a thread of it stands: `u` runs from one side of the way out, along the back, to the other. */
  private at(r: Ring, u: number): [number, number] { const o = u * Math.PI * 2; return [r.x + r.side * Math.cos(o) * ROUND.x, r.z - Math.sin(o) * ROUND.z]; }
  private open(r: Ring, x: number, z: number) { return (x - r.x) * r.side > ROUND.x * .5 && Math.abs(z - r.z) < ROUND.gap; }
  private round(r: Ring, cam: number, t: number) { const old = Math.max(0, (t - STAYS + 130) / 130); for (let k = 0; k < THREADS; k++) { const u = k / THREADS; if (u > r.t / ROUND.runs) break; const [x, z] = this.at(r, u); if (this.open(r, x, z) || old && grain(k * .4, 3) < old) continue; this.groove(x - cam, TOP + z, r.x * .1, t, 1); } }

  /* ---------- what stands there ---------- */
  /** His blade goes round once more, and this time inside: from the way out along the back to the front, before and behind whoever stands there. */
  private reaped(r: Ring, t: number, last: number, z: number, cam: number) {
    const i = this.v.ink, head = Math.min(1, t / 6), from = Math.max(0, (t - 3) / 13); for (let k = 0; k < 620; k++) {
      const u = k / 620; if (u < from || u > head) continue; const o = u * Math.PI * 2, pz = r.z - Math.sin(o) * ROUND.z * .9; if (pz <= last || pz > z) continue; const far = head - u + Math.max(0, t - 6) * .012, q = Math.max(0, 1 - far * 1.15) ** .8 * Math.min(1, far * 13 + .12) * Math.min(1, (17 - t) / 8), x = r.x + r.side * Math.cos(o) * ROUND.x * .9 - cam, y = TOP + pz - 21 + Math.sin(o * 2 + .6) * 4, wide = .6 + q * 13;
      for (let j = -Math.floor(wide * .25); j <= wide * .75; j++) { const e = j < 0 ? -j / (wide * .25 + .1) : j / (wide * .75 + .1); if (e > .45 && grain(k * .05 - t * .4, j * .9) < (e - .3) * (1.2 - q * .8)) continue; i.dot(x, y + j, i.color(e < .24 && q > .42 ? '#fbe7dc' : e < .5 ? '#e2383f' : e < .76 ? '#a01a25' : '#4a0d18')); }
    }
  }
  /** Threads of him between where he was and where he is: like the tail of something that has fallen from the sky, long at first, then torn, then nothing. */
  private torn(f: Furrow, cam: number) {
    const i = this.v.ink, old = f.t / TEARS, d = Math.sign(f.x - f.x0), long = Math.abs(f.x - f.x0), seed = f.x0 * .31, wave = this.v.time * .11; for (let y = 2; y < 72; y++) {
      const g = grain(y * .31, seed), off = Math.abs(y - 26) / 46; if (g < .16 + old * .56) continue; const from = long * (off * off * .75 + (grain(y * .9, seed + 4) - .3) * .55 + old * .6), to = long - 2 + (grain(y * .29, seed + 9) - .5) * 16;
      for (let x = Math.max(-14, from); x < to; x++) { const u = grain(x * .07 + y * 2.3, seed + f.t * .06), k = 1 - x / long; if (u < .2 + old * .36 + k * .18) continue; i.dot(f.x0 - cam + x * d, TOP + f.z - y - Math.sin(x * .07 + y * .2 + wave) * 3 * k - old * 6 * g, i.color(SMOKE[u > .78 && g > .78 ? 4 : g > .66 ? 2 : g > .5 ? 1 : 0])); }
    }
  }
  /** The smoke, thread by thread, each where it stands: whoever is inside is inside. */
  upto(w: World, c: Crown, last: number, z: number) {
    const v = this.v, i = v.ink, r = c.ring, cam = w.cam, now = Math.floor(v.time / 3); for (const f of c.torn) if (f.z - 1 > last && f.z - 1 <= z) this.torn(f, cam); for (const q of this.reaps) this.reaped(q.r, q.t, last, z, cam); const l = c.laid; if (l && l.z > last && l.z <= z) { if (c.a.gone) v.standing(c.a, 'He0', c.a.x - cam, TOP + c.a.z, 'ebb', 1); v.standing(c.a, 'Cr0', l.x - cam, TOP + l.z, 'ebb', 1); } if (!r) { i.flush(v.g); return; }
    const done = r.t / ROUND.runs, ends = Math.max(0, (r.t - ROUND.comes) / 14); for (let k = 0; k < THREADS; k++) {
      const u = k / THREADS; if (u > done) break; const [x, pz] = this.at(r, u); if (pz <= last || pz > z || this.open(r, x, pz)) continue; const X = x - cam, Y = TOP + pz, high = (7 + grain(k * .07 + now * .31, now * .23) * 17 + grain(k * .43, now) * 5) * Math.min(1, .25 + (done - u) * 5) * (1 + ends * 1.4), lean = (r.x - x) / ROUND.x * ends * 9 + Math.sin(k * .3 + now * .7) * 1.4;
      for (let y = 0; y < high; y++) { const q = y / high, hot = grain(k * .33, now * .5 + y * .2) > .7; if (q > .55 && grain(k * .6 + y * .3, now * .8) < (q - .5) * .8) continue; i.dot(X + lean * q * q, Y - y, i.color(q > .72 && hot ? SMOKE[q > .88 ? 5 : 4] : SMOKE[Math.min(3, Math.floor(q * 3.4 + grain(k * .2, y * .2) * 1.2))])); }
    }
    if (done < 1) { const [x, pz] = this.at(r, Math.min(1, done)); if (pz > last && pz <= z) for (let k = 0; k < 46; k++) { const b = k / 45, o = -.7 + b * 2.7, wide = 1 + Math.sin(b * Math.PI) * 5; for (let j = 0; j < wide; j++) i.dot(x - cam + Math.cos(o) * (17 - j) * r.side, TOP + pz - 17 - Math.sin(o) * (19 - j), i.color(j < 1 ? '#f4f7ee' : b > .72 ? '#c01a26' : j < 3 ? '#b9c2c6' : '#5d6470')); } }
    const from = r.t - ROUND.runs - 4; if (from > 0 && r.z > last && r.z <= z) { const x0 = c.a.x - cam, k = Math.min(1, from / 24); for (let n = 0; n < 34; n++) { const x = (n - 16.5) * 1.15, high = (Math.cos(x / 22) * 88 * k) * (.6 + grain(n * .31, now * .4) * .5); for (let y = 0; y < high; y++) { const q = y / 88; if (grain(n * .5 + y * .05, y * .16 - now * .5) < .42 + q * .2 - k * .12) continue; i.dot(x0 + x * (1 - q * .45) + Math.sin(y * .12 + now * .5) * 2.2, TOP + r.z - y, i.color(SMOKE[grain(n * .4, y * .1 + now) > .8 ? 4 : Math.min(3, Math.floor(q * 3 + 1))])); } } } // here he will be
    i.flush(v.g);
  }
}
