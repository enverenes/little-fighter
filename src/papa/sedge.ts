// What the reeds look like: the wind runs through them, their tips shake where somebody sits, they fall where a blade goes through, and birds fly up. The rules are in reeds.ts.
import { FINE, grain, patch } from './ink';
import { settle } from './shine';
import type { Clump } from './stand';
import type { Frame, View } from './view';
import { STREET, type World } from './world';

const TOP = STREET.top, half = (v: number) => Math.round(v * FINE) / FINE;
/** Years earlier, on a golden evening (hide.ts). */
const GOLD = ['#f0d68c', '#dcb966', '#b9934a', '#fff0bc', '#8a6c34'];
const STRAWS = ['#a89a58', '#7d7440', '#565330', '#b08a54', '#3d3f28'], RUST = ['#76391e', '#582b16', '#3c1f11', '#7c3319', '#2b170e'];
/** What is left of their color when the sky burns. */
const DUSK = '#b4604c', LOW = '#80848e';
/** A gust comes every so many ticks, and runs that fast. */
const GUST = { every: 620, fast: 4.6 } as const;
/** They are only thin where he is, so far around his chest. */
const THIN = { x: 36, y: 37, up: 27 } as const;
/** For how many ticks each picture of a fall is seen, and which it is. */
const FALLS = [['r6', 4], ['r7', 5], ['r8', 6]] as const;
/** Where its lantern is in each picture: in front of its feet, and above them. */
const LAMP: Record<string, readonly [number, number]> = { xa0: [32, 20], xa1: [30, 20], xa2: [31, 19], xa3: [27, 19], xa4: [33, 55], xa12: [32, 20], xa13: [30, 20], xa14: [31, 19], xa15: [27, 19], xa16: [33, 55], xa5: [14, 13], xa6: [37, 6], xa7: [34, 4], xa8: [18, 22] };
/** And the shoe in its hand. */
const SHOE = [27, 38] as const;
/** A small bird from the side, with its wings up, level and down. */
const WINGS = [['#..#...', '.#.#...', '.o##b..', '...##..'], ['.......', '#o###b.', '..##...'], ['.......', '..###b.', '.##o...', '#..#...']];
const FEATHER: Record<string, string> = { '#': '#10181b', o: '#26343a', b: '#3d4a44' };
interface Bird { x: number; y: number; vx: number; vy: number; t: number; late: number }

export class Sedge {
  private birds: Bird[] = []; private order: Clump[] = []; private at = 0; private red = false; private late = false; private gold = false; private green = false; private readonly copies = new Map<string, HTMLCanvasElement>();
  constructor(private v: View) {}
  fresh() { this.birds = []; this.order = []; }
  /** Some of them fall there, and so many birds have sat in them. */
  falls(x: number, z: number, dir: number, birds: number) {
    const v = this.v, y = TOP + z, STRAW = this.straws; v.spray(x, y - 24, 15, STRAW, dir * 1.6, y); for (let i = 0; i < 5; i++) v.bit(x + (Math.random() - .5) * 60, y - 40 - Math.random() * 40, dir * (.3 + Math.random() * .7), .1 + Math.random() * .3, 60 + Math.random() * 50, STRAW[i % 4], .004);
    for (let i = 0; i < birds; i++) this.birds.push({ x: x + (Math.random() - .5) * 60, y: y - 30 - Math.random() * 40, vx: (i % 3 ? dir : -dir) * (.7 + Math.random() * 1.5), vy: -1.1 - Math.random() * .8, t: Math.random() * 20 | 0, late: i * 3 });
  }
  private get straws() { return this.gold ? GOLD : this.red ? RUST : STRAWS; }
  tick(w: World) {
    for (const b of this.birds) { if (b.late > 0) { b.late--; continue; } b.t++; b.x += b.vx; b.y += b.vy; b.vy -= .012; b.vx *= 1.004; } this.birds = this.birds.filter(b => b.y > -20); const r = w.stand; if (!r) return;
    for (const c of r.clumps) if (!c.cut && c.stirs > 0 && c.stirs % 9 === 1) this.v.bit(c.x + (Math.random() - .5) * 60, TOP + c.z - 70 - Math.random() * 20, (Math.random() - .5) * .8, .1, 44, this.straws[Math.random() * 4 | 0], .01);
  }
  /** How far the wind bends them just now: a gust runs over them from the left, and in between they swing by themselves. */
  private bent(x: number) { const t = this.v.time, g = ((t - x / GUST.fast) % GUST.every + GUST.every) % GUST.every; if (g < 92) return g < 9 ? 'r1' : g < 50 ? 'r2' : g < 62 ? 'r1' : g < 80 ? 'r3' : 'r0'; const q = (t + x * 1.9) % 230; return q < 44 ? 'r1' : q > 118 && q < 150 ? 'r3' : 'r0'; }
  /** Which picture it is now, and whether it is seen from the other side. */
  private pic(c: Clump): [string, boolean] {
    if (c.cut) { let t = c.cut; for (const [n, long] of FALLS) { if (t <= long) return [n, c.dir < 0]; t -= long; } return ['r9', c.dir < 0]; }
    if (c.opens > 0) return ['r5', false]; if (c.stirs > 0) { const k = Math.floor(this.v.time / 4) % 4; return [['r4', 'r1', 'r4', 'r3'][k], k > 1]; } return [this.bent(c.x), false];
  }

  /* ---------- between everybody else ---------- */
  under(w: World) {
    const r = w.stand; this.at = 0; this.red = w.place === 'village' && !w.empty; this.late = w.empty; this.gold = !!w.hide; this.green = w.place === 'reeds' && !w.hide; if (!r) { this.order = []; return; } const v = this.v, c = v.g; this.order = r.clumps.filter(q => Math.abs(q.x - w.cam - 320) < 440).sort((a, b) => a.z - b.z);
    c.fillStyle = '#04080a'; for (const q of this.order) this.mud(q, w.cam); c.globalAlpha = 1;
    const s = w.reeds?.seeker, l = s && LAMP[w.now(s.a).pic]; if (s && !s.hidden && l) v.cold(s.a.x + s.a.face * l[0] - w.cam, TOP + s.a.z, 44, .34);
  }
  /** They stand in a round of mud, darkest in the middle, with an edge the water has eaten into. */
  private mud(q: Clump, cam: number) {
    const c = this.v.g, y = Math.round(TOP + q.z) - 3, cut = q.cut > 15; for (const [n, high, a] of cut ? [[42, 6, .2], [32, 4, .16]] : [[52, 8, .24], [42, 5, .3]]) { c.globalAlpha = a; for (let i = -high; i <= high; i++) { const r = n * Math.sqrt(1 - (i / (high + 1)) ** 2), l = r + (grain(i * 1.7, q.x) - .5) * 9, k = r + (grain(i * 1.7, q.x + 5) - .5) * 9; patch(c, q.x - cam - l, y + i, l + k, 1); } }
  }
  /** Everything that stands further back than `depth`, and has not been drawn yet. */
  upto(w: World, depth: number) { while (this.at < this.order.length && this.order[this.at].z <= depth) this.one(w, this.order[this.at++]); }
  private one(w: World, q: Clump) {
    const v = this.v, c = v.g, h = w.hero, x = q.x - w.cam, y = TOP + q.z, [pic, flip] = this.pic(q), f = v.frames.sedge[pic]; const before = !q.cut && q.z > h.z + 1 && Math.abs(q.x - h.x) < 50 && h.hp > 0; // he can be seen through them
    if (before) this.around(h.x - w.cam, TOP + h.z - h.y - THIN.up, thin => this.put(f, x, y, flip, thin, false)); else this.put(f, x, y, flip, false, q.cut > 15); if (q.cut) return; const s = w.reeds?.seeker;
    if (s?.part === 'in' && s.a.z === q.z && Math.abs(s.a.x - q.x) < 9) { const k = .5 + (grain(v.time * .13, 7) - .5) * .3; v.cold(x + 8, y - 21, 22, k); v.cold(x + 8, y - 21, 50, k * .5); }
    if (q.by && q.stirs > 0 && v.time % 23 > 4) { c.fillStyle = '#c9f5e4'; for (const d of [-4, 2]) patch(c, x + d, y - 33, 2, 1); c.fillStyle = '#7aa399'; for (const d of [-4, 2]) patch(c, x + d, y - 32, 2, 1); }
  }
  /** Draws something twice: thin inside a ragged spot around here, and as it is everywhere else. */
  private around(x: number, y: number, draw: (thin: boolean) => void) {
    const c = this.v.g, spot = new Path2D(), rest = new Path2D(); for (let j = -THIN.y; j < THIN.y; j++) { const e = half(THIN.x * Math.sqrt(1 - (j / THIN.y) ** 2) + (grain(j * 1.3, 4) - .5) * 7); if (e > 0) spot.rect(half(x) - e, half(y) + j, e * 2, 1); }
    rest.rect(-60, -60, 800, 520); rest.addPath(spot); c.save(); c.clip(spot); draw(true); c.restore(); c.save(); c.clip(rest, 'evenodd'); draw(false); c.restore();
  }
  private put(f: Frame, x: number, y: number, flip: boolean, thin: boolean, low: boolean) {
    const c = this.v.g, img = this.sheet(thin, low), w = f[2] / FINE, h = f[3] / FINE, ax = f[4] / FINE, top = half(y - f[5] / FINE); if (!flip) { c.drawImage(img, f[0], f[1], f[2], f[3], half(x - ax), top, w, h); return; }
    c.save(); c.translate(half(x), 0); c.scale(-1, 1); c.drawImage(img, f[0], f[1], f[2], f[3], -half(ax), top, w, h); c.restore();
  }
  /** The same drawings, but only every second dot of them, or as they look on the ground, where no light gets to them, or under the red sky of the village, or there in the night. */
  private sheet(thin: boolean, low: boolean): HTMLImageElement | HTMLCanvasElement {
    const from = this.v.img[this.gold ? 'sedge-gold' : 'sedge'], how = (this.red ? 'red' : this.late ? 'late' : this.green ? 'green' : '') + (thin ? 'thin' : low ? 'low' : ''), key = this.gold && how ? 'gold' + how : how; if (!key) return from; const done = this.copies.get(key); if (done) return done;
    const m = document.createElement('canvas'), g = (m.width = from.width, m.height = from.height, m.getContext('2d')!); g.drawImage(this.late || this.green ? settle(from, m.width, m.height, this.late ? 'late' : 'reeds') : from, 0, 0);
    for (const tone of [this.red && DUSK, low && LOW]) if (tone) { g.globalCompositeOperation = 'multiply'; g.fillStyle = tone; g.fillRect(0, 0, m.width, m.height); } g.globalCompositeOperation = 'destination-in'; g.drawImage(from, 0, 0);
    if (thin) { const p = document.createElement('canvas'), d = (p.width = p.height = 2, p.getContext('2d')!); d.fillStyle = '#fff'; d.fillRect(0, 0, 1, 1); d.fillRect(1, 1, 1, 1); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.createPattern(p, 'repeat')!; g.fillRect(0, 0, m.width, m.height); }
    this.copies.set(key, m); return m;
  }

  /* ---------- in the air ---------- */
  over(w: World) {
    const v = this.v, c = v.g, r = w.reeds; if (r) {
      const s = r.seeker, l = LAMP[w.now(s.a).pic]; if (!s.hidden && l) { const x = s.a.x + s.a.face * l[0] - w.cam, y = TOP + s.a.z - l[1], k = .82 + (grain(v.time * .11, 3) - .5) * .2; v.cold(x, y, 13, k); v.cold(x, y, 40, k * .5); if (s.part === 'looks') v.cold(w.hero.x + w.hero.face * 8 - w.cam, TOP + w.hero.z - 36, 30, .4); if (w.now(s.a).pic === 'xa5') v.cold(s.a.x + s.a.face * SHOE[0] - w.cam, TOP + s.a.z - SHOE[1], 12, .26); }
      const t = w.yard?.get('twig'); if (t) v.cold(t.x - w.cam, TOP + t.z - t.y - 10, 24, .5 + (grain(v.time * .11, 3) - .5) * .16);
      for (let i = 0; i < 16; i++) { const on = (v.time + i * 57) % 170; if (on > 60) continue; const x = ((i * 131.7 - w.cam * (.8 + i % 3 * .1) + Math.sin(v.time / 60 + i) * 16) % 680 + 680) % 680 - 20, y = 196 + i * 37 % 130 + Math.sin(v.time / 43 + i * 2) * 7; c.fillStyle = on > 12 && on < 46 ? '#f0ec9e' : '#8d8c4e'; patch(c, x, y, 1, 1); }
    }
    for (const b of this.birds) { if (b.late > 0) continue; const p = WINGS[Math.floor(b.t / 4) % 4 === 3 ? 1 : Math.floor(b.t / 4) % 4], x = half(b.x - w.cam), y = half(b.y), left = b.vx < 0; p.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const q = FEATHER[row[i]]; if (!q) continue; c.fillStyle = q; patch(c, x + (left ? 6 - i : i) - 3, y + j - 2, 1, 1); } }); }
  }
}
