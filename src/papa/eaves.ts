// What the village looks like on the way over its roofs (roofs.ts): the evening over the sea, the hill and its houses, planks on posts, cranes with what hangs from them, and the chimney.
import { flames, LICKS, lit } from './blaze';
import { CELL } from './land';
import { FINE, grain } from './ink';
import { FEET, H, Scape, sheet, W, type Part, type Tint } from './scape';
import { CARGO, DOOR, GAPS, HIS, LOADS, ROTTEN, SEA, STACK, STARS, type Roofs } from './roofs';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** The colours of the evening. */
const TINT: Tint = {
  name: 'roofs', dark: '#0c0709', shade: 'rgba(12,7,9,.55)', chip: ['#3a2024', '#b56a4a'], grit: ['#8a5646', '#5c3434', '#351f26'], dirt: ['#a86850', '#6b3c3a', '#3a2228'], wood: ['#9a6444', '#6a4032', '#3c2424'], drops: ['#ffd0a0', '#a0584e'],
  air: [255, 170, 110], dust: ['#ffd9a8', '#c9744e'], hue: ['#ffc48c', '#ffb478'], sky: '#e8a284', rim: '#ffb070', fire: '#ff8a3a',
  sea: ['#1c1018', 'rgba(52,24,32,.84)', '#ffc48c', '#c4624a', '#8a4440', '#5c3036'], skin: ['rgba(30,14,20,.62)', '#ffd9a8', '#c4624a', '#6b3438', '#a8584a', '#5c3036'],
};
/** The sun over the sea: where it stands in the picture when he comes out of the water, how far it moves with him, and how strong it is, outside and through the windows of a burnt house. */
const SUN = { x: 838, by: .098, a: [.9, .5] } as const;
/** What stands between the sea and him: how far each of the two rows moves with him, sideways and up, and how high its foot stands in the picture when he comes out of the water. */
const HILL = { by: .22, up: .16, foot: 322 } as const, ROW = { by: .5, up: .5, foot: 306 } as const;
/** The nearer row: which ruins, and from where on, in its own measure. */
const ROWS: readonly (readonly [name: string, x: number])[] = [['roofs-row2', 262], ['roofs-row1', 960], ['roofs-row3', 1850], ['roofs-row4', 2600]];
/** The inside walls of the burnt houses, right behind him. In units: where they begin, and how high they stand. In fields: from where to where he is inside, and up to which height. */
const WALLS = [{ name: 'roofs-in1', x: 1090, y: 200, in: [54, 69, 10, 22] }, { name: 'roofs-in2', x: 3018, y: 200, in: [150, 168, 10, 29] }] as const;
/** The jetty: from which dot of its boards on each piece of it begins, where its posts stand under it, and which picture of a post. From where to where its pieces go, in fields, and the poles of the rack over one of them. */
const DECK = 34, POSTS = [[24, 0], [77, 1], [139, 2], [202, 3]] as const, JETTY = [[9, 14], [17, 24], [31, 36], [108, 111]] as const, RACK = [31.6, 34.4] as const, /** The posts of the doors under the two house walls. */ FRAMED = [1086, 1116, 3010, 3036] as const;
/** What still burns in the walls behind him: where, in units, and which of the fires. And in the row of ruins: in which of them, and where in its painting. */
const FIRES: readonly (readonly [x: number, y: number, size: 0 | 1 | 2])[] = [[1164, 268, 1], [3258, 500, 0]];
const ROOFS: readonly (readonly [row: string, x: number, y: number, size: 0 | 1 | 2])[] = [['roofs-row1', 352, 138, 1], ['roofs-row1', 640, 122, 2], ['roofs-row1', 236, 130, 0]];
/** Crates, each in the two fields in which he can stand on them. */
const CRATES = [[49, 10], [60, 10]] as const;
/** A crane: in its picture, where the rope comes down from the wheel, where its two legs begin and end that can be made longer, and how high the wheel is over its foot. */
const CRANE = { wheel: 246, legs: [111, 129], up: 143, foot: 194 } as const;
/** The cranes: at which place the rope hangs, how high they stand, which way the arm points, and how much longer their legs are. */
const CRANES = [{ x: LOADS[0].x, y: 10 * CELL, face: -1, tall: 0 }, { x: LOADS[1].x, y: 29 * CELL, face: 1, tall: 0 }, { x: LOADS[2].x, y: 24 * CELL, face: -1, tall: 84 }] as const;
/** The arm he walks on: where its picture begins, how high it lies, where its leg stands under it. */
const ARM = { x: 72 * CELL - 4, y: 23 * CELL, leg: 45 } as const;
/** Which planks are what: the beams of the houses, what is left of their roofs, and from which dot on. */
const BEAMS: Readonly<Record<string, readonly [string, number]>> = { '56,14': ['beam', 0], '51,15': ['beam', 150], '153,13': ['beam', 96], '160,17': ['beam', 8], '56,18': ['ridge', 60], '61,22': ['ridge', 24], '152,24': ['ridge', 100], '159,28': ['ridge', 40], '72,22': ['', 0] };
/** The front of the second house, between its edges: where it begins, and how high. */
const FACE = [84 * CELL + 17, 27 * CELL - 30] as const;
/** What stands and hangs about. Its foot, or the knot it hangs from, in units. */
const THINGS = [{ name: 'cart', x: 126.4 * CELL, y: 10 * CELL }, { name: 'trap', x: 32.5 * CELL, y: 9 * CELL - 12, hangs: true }] as const;
/** The black things close to the eye: at which place, what, how far its foot lies under the picture, or its beginning over it. */
const NEAR: readonly (readonly [x: number, name: string, low: number | null, high?: number])[] = [
  [-560, 'rail', 96], [-120, 'grass', 70], [310, 'rail', 118], [700, 'branch', null, 22], [1180, 'grass', 74], [1560, 'bush', 112], [2050, 'grass', 70], [2440, 'rail', 112], [2900, 'bush', 118], [3330, 'grass', 72], [3560, 'leaves', 60], [4080, 'bush', 100], [4560, 'grass', 66], [4900, 'branch', null, 10], [5280, 'grass', 70], [5480, 'bush', 104], [5900, 'grass', 64]];
/** How low the far painting ends, and how much of a row lies under its foot. */
const FAR = 214 + 150, DEEP = 120;
const SIZES = [[13, 24], [21, 36], [34, 50]] as const, /** The wind comes from the sea and blows them so far to the side. */ WIND = -7;

export class Eaves extends Scape<Roofs> {
  constructor(v: View) { super(v, { rooms: [], sea: SEA, gaps: GAPS, pools: [], rings: [], rotten: ROTTEN, stars: STARS, thin: true, whole: x => x < 46, own: (x, y) => CRATES.some(([a, b]) => (x === a || x === a + 1) && y >= b && y < b + 2), planks: (x, y) => y === 4 && x < 46 || y === 8 ? ['deck', DECK] : BEAMS[x + ',' + y] }, TINT); }
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z;
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
    if (b.what === 'brick') { v.flares.add('clash', b.x, y - b.y, 3, 'iron', w.hero.face > 0 ? -1 : 1); v.spray(b.x, y - b.y, 14, TINT.dirt, -w.hero.face * 1.2, y); v.puff(b.x, y - 12, 26, 14, 'smoke'); for (let k = 0; k < 6; k++) v.bit(STACK.x + Math.random() * STACK.w, y - STACK.tall + Math.random() * 60, (Math.random() - .5) * .8, -.4, 90, TINT.grit[k % 3], .12); }
    if (b.what === 'lies') { for (let k = 0; k < 14; k++) { const far = k % 4 > 0; v.puff(far ? STACK.x + STACK.w + STACK.tall - 34 + Math.random() * 80 : STACK.x + STACK.w - 20 + Math.random() * 26, y + 3 - Math.random() * 5, 20 + Math.random() * 34, 7 + Math.random() * (far ? 24 : 8), k % 3 ? 'soot' : 'smoke', Math.random() * 3, (Math.random() - .3) * .6, -Math.random() * .3); }
      for (let k = 0; k < 26; k++) v.bit(STACK.x + STACK.w + Math.random() * STACK.tall, y - Math.random() * 6, (Math.random() - .5) * .8, .2 + Math.random(), 90, TINT.grit[k % 3], .14); v.spray(STACK.x + 200, y, 40, TINT.dirt, .4, y + 200); v.flares.add('land', STACK.x + 380, y + 2, 4, 'smoke'); }
    if (b.what === 'knot') v.spray(b.x, y, 8, TINT.wood, 0, y + 300);
    if (b.what === 'bursts') { v.puff(b.x - 26, y + 2, 40, 18, 'smoke'); v.puff(b.x + 26, y + 2, 40, 18, 'smoke'); v.spray(b.x, y - 8, 30, TINT.wood, 0, y); v.flares.add('land', b.x, y + 2, 3, 'smoke'); }
  }
  protected inside(x: number, y: number) { return WALLS.some(q => x > q.in[0] * CELL && x < q.in[1] * CELL && y >= q.in[2] * CELL - 2 && y < q.in[3] * CELL) ? 1 : 0; }
  protected moon(n: number, cam: number) { return { x: SUN.x - (cam + 480) * SUN.by, a: SUN.a[n] }; }
  protected open(): Part[] { return [{ n: 0, x: 0, y: 0, w: W, h: H }]; }
  /** Whoever stands near one of the fires has its light on him. */
  protected fire(w: World, a: Actor): readonly [number, number] | null { let best = 0, side = 0; for (const [x, y, n] of FIRES) { const far = 70 + n * 40, d = x - a.x, k = 1 - Math.hypot(d, (y - (a.at ?? 0) - a.y) * .9) / far; if (k > best) { best = k; side = Math.abs(d) < 14 ? .7 : Math.sign(d); } } void w; return best ? [Math.min(1, best * 1.5) * side, best] : null; }
  /** The evening, the hill with its houses, and the row of ruins that stands nearer. */
  protected lies(_n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const x = cam + 480, h = high - 98, img = this.v.img, tall = (s: string) => img[s].height / FINE, wide = (s: string) => img[s].width / FINE, l: [string, number, number][] = [['roofs-far', Math.round(-x * SUN.by), Math.round(FAR - tall('roofs-far') + h * .06)]];
    const mid = wide('roofs-mid'); for (let q = -120 - x * HILL.by; q < W; q += mid) if (q + mid > 0) l.push(['roofs-mid', Math.round(q), Math.round(HILL.foot + DEEP - tall('roofs-mid') + h * HILL.up)]);
    for (const [name, at] of ROWS) { const q = Math.round(at - x * ROW.by); if (q < W && q + wide(name) > 0) l.push([name, q, Math.round(ROW.foot + DEEP - tall(name) + h * ROW.up)]); } return l;
  }
  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.posts(w, c); this.insides(w, c); this.built(w, c); this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); { const b = this.box('face'), x = Math.round(FACE[0] - w.cam); if (x > -b[2] && x < W) this.put(c, 'face', x, FEET - FACE[1]); } this.moving(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** What the jetty stands on, down into the sea. */
  private posts(w: World, c: CanvasRenderingContext2D) {
    const post = (n: number, x: number, from: number, to: number) => { const b = this.box('post' + n); if (x < -30 || x > W + 30) return; for (let y = from; y > to; y -= b[3]) this.put(c, 'post' + n, x - (b[2] >> 1), FEET - y, [0, 0, b[2], Math.min(b[3], y - to)]); };
    for (const [a, b] of JETTY) for (const [x, n] of POSTS) if (x < (b - a) * CELL - 6) post(n, Math.round(a * CELL + x - w.cam), 5 * CELL - 28, SEA - 24); for (const [k, x] of RACK.entries()) post(k + 1, Math.round(x * CELL - w.cam), 9 * CELL - 12, 5 * CELL); for (const [k, x] of FRAMED.entries()) post(k & 1, Math.round(x - w.cam), 14 * CELL + 4, 10 * CELL - 4);
  }
  /** The cranes, the houses that somebody has lived in, and what stands and hangs about. */
  private built(w: World, c: CanvasRenderingContext2D) {
    const [, , cw, ch] = this.box('crane'), legs = (x: number, low: number, n: number, part: (y: number, a: number, b: number) => void) => { void x; const [a, b] = CRANE.legs; part(low - ch + a, a, ch); for (let y = low - ch + a, left = n; left > 0;) { const m = Math.min(b - a, left); y -= m; part(y, b - m, b); left -= m; } };
    for (const q of CRANES) { const x = Math.round(q.x - w.cam), low = FEET - q.y + ch - CRANE.foot; if (x < -cw - 40 || x > W + cw + 40) continue; c.save(); c.translate(x, 0); if (q.face < 0) c.scale(-1, 1); legs(x, low, q.tall, (y, a, b) => this.put(c, 'crane', -CRANE.wheel, y, [0, a, cw, b - a])); this.put(c, 'crane', -CRANE.wheel, low - ch - q.tall, [0, 0, cw, CRANE.legs[0]]); c.restore(); }
    const arm = Math.round(ARM.x - w.cam), jib = this.box('jib'); if (arm > -jib[2] - 40 && arm < W + 40) { const low = FEET - 10 * CELL + ch - CRANE.foot, need = low - (FEET - ARM.y + jib[3] - 8) - (ch - CRANE.legs[0]); legs(arm, low, need, (y, a, b) => this.put(c, 'crane', arm + ARM.leg - 60, y, [0, a, 130, b - a])); this.put(c, 'jib', arm, FEET - ARM.y - 2); }
    for (const q of THINGS) { const b = this.box(q.name), x = Math.round(q.x - w.cam); if (x > -b[2] && x < W) this.put(c, q.name, x, FEET - q.y - ('hangs' in q ? 0 : b[3] - 6)); }
    for (const [name, at, y] of [['home', DOOR.x, 10 * CELL], ['own', HIS.house, HIS.top]] as const) { const x = Math.round(at - w.cam) - SILL[name][0]; if (x < W && x > -this.box(name)[2]) this.put(c, name, x, FEET - y - SILL[name][1]); }
    for (const [a, b] of CRATES) { const x = Math.round((a + 1) * CELL - w.cam), q = this.box('crates'); if (x > -40 && x < W + 40) this.put(c, 'crates', x - (q[2] >> 1), FEET - (b + 2) * CELL - 4); }
  }
  /** The walls behind him: their windows are open, and one sees the evening through them. */
  private insides(w: World, c: CanvasRenderingContext2D) { for (const q of WALLS) { const im = this.v.img[q.name], x = Math.round(q.x - w.cam), wide = im.width / FINE, tall = im.height / FINE; if (x < W && x + wide > 0) c.drawImage(im, x, FEET - q.y - tall, wide, tall); } this.burns(w, c); }
  private fires: HTMLCanvasElement[][] = []; private readonly glows = new Map<number, HTMLCanvasElement[]>();
  /** One fire and its light on what stands behind it: `im` is that, and `u`, `v` where the fire's foot is in it. */
  private burn(c: CanvasRenderingContext2D, at: number, low: number, n: 0 | 1 | 2, k: number, name: string, u: number, v: number) {
    if (!this.fires.length) this.fires = flames(SIZES, WIND); let q = this.glows.get(k); if (!q) this.glows.set(k, q = [.9, 1, 1.1].map(r => lit(this.v.img[name], FINE, u, v - SIZES[n][1] * .4, Math.round((46 + n * 26) * r), grain)));
    const s = q[Math.round(1 + Math.sin(this.time / 5 + k) * .7 + Math.sin(this.time / 2.3 + k * 2) * .7)]; c.drawImage(s, at - (s.width >> 1), Math.round(low - SIZES[n][1] * .4) - (s.height >> 1)); const im = this.fires[n][Math.floor((this.time + k * 23) / 3) % LICKS]; c.drawImage(im, at - (im.width >> 1), low - im.height + 1);
  }
  private burns(w: World, c: CanvasRenderingContext2D) { for (const [k, [x, y, n]] of FIRES.entries()) { const at = Math.round(x - w.cam), low = FEET - y; if (at > -90 && at < W + 90 && low + this.up > -20 && low + this.up < H + 90) { const q = WALLS[x > 2000 ? 1 : 0]; this.burn(c, at, low, n, k, q.name, x - q.x, this.v.img[q.name].height / FINE - (y - q.y)); } } }
  /** The row of ruins burns too, where it has not burnt out. */
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { super.back(c, n, cam, high); for (const [name, x, y] of this.lies(n, cam, high)) for (const [k, [row, u, v, size]] of ROOFS.entries()) if (row === name && x + u > -90 && x + u < W + 90) this.burn(c, x + u, y + v, size, k + 9, name, u, v); }
  private rope(c: CanvasRenderingContext2D, x: number, y: number, to: number, lean = 0) { const i = this.v.ink, n = Math.round(y - to); for (let q = 0; q <= n; q++) { const u = Math.round(x - lean * (q / n)), k = (q + 400) % 4; i.dot(u, y - q, i.color(k < 2 ? '#8a5a40' : '#4a2c28')); i.dot(u + 1, y - q, i.color(k === 1 ? '#c98a5c' : '#2a1820')); } i.flush(c); }
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, X = (x: number) => Math.round(x - w.cam), Y = (y: number) => FEET - Math.round(y);
    for (const [i, q] of LOADS.entries()) { const s = l.slab('load' + i)!, x = X(s.x + s.w / 2), y = Y(s.top), top = Y(CRANES[i].y + CRANE.up + CRANES[i].tall), lean = s.x + s.w / 2 - q.x; this.rope(c, x, y - 34, top, lean); for (const d of [-1, 1]) { const g = this.v.ink; for (let k = 0; k <= 34; k++) { const u = Math.round(x + d * (k / 34) * (s.w / 2 - 5)); g.dot(u, y - 34 + k, g.color(k % 4 < 2 ? '#8a5a40' : '#3a2224')); } g.flush(c); } const wood = this.box('beam'); this.put(c, 'beam', x - s.w / 2 + 2, y - 2, [70 + i * 9, 0, s.w - 4, Math.min(14, wood[3])]); this.put(c, 'beamend', x - s.w / 2 - 3, y - 2, [0, 0, 6, 15]); this.put(c, 'beamend1', x + s.w / 2 - 3, y - 2, [0, 0, 6, 18]); }
    this.rots(w, c); this.stars(w, c); for (const [i, t] of r.thorns.all.entries()) this.spears(c, t, i, w.cam, false);
    const g = r.cargo; if (g.down < 0) { const y = Y(g.y); if (g.cut < 0) this.rope(c, X(CARGO.x), y - 74, Y(CARGO.knot) + 14); const b = this.box('net'); this.put(c, 'net', X(CARGO.x) - (b[2] >> 1), y - b[3]); } else { const b = this.box('heap'); this.put(c, 'heap', X(CARGO.x) - (b[2] >> 1), Y(CARGO.ground) + 5 - b[3]); }
    this.chimney(w, c);
  }
  /** The chimney as it stands there, dot by dot. */
  private whole: ImageData | null = null; private leans = { a: -1, im: null as HTMLCanvasElement | null };
  /** It stands, leans, falls over its right foot, and lies over the water. Every dot of it is turned by itself, so that none of them gets another size. */
  private chimney(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), s = r.stack, foot = FEET - STACK.foot, px = Math.round(STACK.x + STACK.w - w.cam); if (px < -440 || px > W + 60) return; if (s.down) { this.put(c, 'bridge', px - 1, foot - 39); return; }
    const [, , bw, bh] = this.box('stack'), k = r.lean(), off = Math.round((bw - STACK.w) / 2); if (!k) this.put(c, 'stack', px - STACK.w - off, foot - bh + 2); else {
      if (!this.whole) { const g = sheet(bw, bh), [x, y] = this.box('stack'); g.drawImage(this.sheet, x, y, bw, bh, 0, 0, bw, bh); this.whole = g.getImageData(0, 0, bw, bh); }
      const a = Math.round(k * 220) / 220 * Math.PI / 2, wide = bh + 90, tall = bh + 60; if (this.leans.a !== a) {
        const g = sheet(wide, tall), d = g.createImageData(wide, tall), p = d.data, q = this.whole.data, cos = Math.cos(a), sin = Math.sin(a), ox = 60, oy = tall - 30;
        for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) { const u = x - ox, v = y - oy, sx = Math.round(u * cos + v * sin) + bw - off, sy = Math.round(-u * sin + v * cos) + bh - 2; if (sx < 0 || sy < 0 || sx >= bw || sy >= bh) continue; const i = (sy * bw + sx) * 4; if (!q[i + 3]) continue; const o = (y * wide + x) * 4; p[o] = q[i]; p[o + 1] = q[i + 1]; p[o + 2] = q[i + 2]; p[o + 3] = 255; }
        g.putImageData(d, 0, 0); this.leans = { a, im: g.canvas };
      } c.drawImage(this.leans.im!, px - 60, foot - tall + 30);
    }
    // what his sword has taken out of its foot
    const i = this.v.ink, left = px - STACK.w - off + 3; if (s.t < 20) for (let n = 0; n < s.n; n++) for (let y = 0; y < 7 + n * 2; y++) { const deep = 9 + n * 7 - Math.abs(y - 3 - n) * 2 + Math.floor(grain(y * 1.7, n * 5) * 6); for (let x = 0; x < deep; x++) i.dot(left + x, foot - 26 + y - n * 2, i.color(x > deep - 2 ? '#442227' : '#0a0609')); } i.flush(c);
  }
  over(w: World) { const th = this.rules(w).thorns.all; for (const i of new Set(w.actors.flatMap(a => a.nailed ? [a.nailed.n] : []))) this.spears(this.v.g, th[i], i, w.cam, true); this.water(w, true); }
  /** The first times he hangs on an edge, the key that pulls him up. Whoever has stood before the chimney for a while and does nothing sees the one for his blade. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene) return null; if (h.grip) return h.move === 'hang' && this.climbed < 2 ? { keys: ['up'], now: true } : null; if (h.y > 0) return null;
    if (r.stack.t < 0 && h.at === STACK.foot && Math.abs(h.x - STACK.x - STACK.w / 2) < 60 && !w.foes().some(f => Math.abs(f.at! + f.y - h.at!) < 60 && Math.abs(f.x - h.x) < 170)) return ++this.stood > 150 && this.stood < 510 ? { keys: ['blade'], now: true } : null; return null;
  }
  private climbed = 0; private pulled = false; private stood = 0;
  /** While it comes down stones come off it, the more the further out, soot falls out of its mouth, and it grinds dust out of its own foot. */
  private crumbles(r: Roofs) {
    const v = this.v, s = r.stack, a = r.lean() * Math.PI / 2, x = STACK.x + STACK.w, y = FEET - STACK.foot, by = 1 + s.t / STACK.falls * 3; if (s.t % 7 === 1) v.puff(x - 12 + Math.random() * 20, y + 2, 26, 12, 'smoke');
    if (s.t % 5 === 3) v.puff(x + Math.sin(a) * (STACK.tall - 8), y - Math.cos(a) * (STACK.tall - 8), 22, 16, 'soot');
    for (let k = 0; k < 2; k++) { const far = STACK.tall * (.3 + Math.random() * .7), side = -Math.random() * STACK.w; v.bit(x + Math.sin(a) * far + Math.cos(a) * side, y - Math.cos(a) * far + Math.sin(a) * side, Math.cos(a) * by * far / STACK.tall, Math.sin(a) * by * .5 - .5, 80, TINT.grit[(s.t + k) % 3], .14); }
  }
  tick(w: World) { super.tick(w); const r = this.rules(w); if (r.stack.t > 4 && !r.stack.down) this.crumbles(r); const pulls = w.hero.move === 'pull'; if (pulls && !this.pulled) this.climbed++; this.pulled = pulls; }
  front(w: World) { const c = this.v.g, cam = w.cam, high = this.rules(w).land.high; for (const [x, name, low, up = 0] of NEAR) { const b = this.box(name), at = Math.round(x - cam * 1.32); if (at > -b[2] && at < W) this.put(c, name, at, Math.round(low === null ? -up + (high - 98) * 1.2 : Math.max(H - b[3] + 6, H - b[3] + low + (high - 98) * 1.2))); } }
}
/** In the pictures of the two houses: where the way in is, and the ground before it. */
const SILL = { home: [129, 150], own: [148, 230] } as const;
