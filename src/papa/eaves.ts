// What the village looks like on the way over its roofs (roofs.ts): the evening over the sea, the hill and its houses, planks on posts, cranes with what hangs from them, and the chimney.
import { blazes, FRAMES, HOLD } from './blaze';
import { CELL } from './land';
import { FINE, grain } from './ink';
import { FEET, H, Scape, sheet, W, type Part, type Tint } from './scape';
import { CARGO, GAPS, LOADS, ROTTEN, SEA, STACK, STARS, type Roofs } from './roofs';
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
const DECK = 34, POSTS = [[24, 0], [77, 1], [139, 2], [202, 3]] as const, JETTY = [[9, 14], [17, 24], [31, 36], [108, 111]] as const, RACK = [31.6, 34.4] as const;
/** What still burns in the walls behind him: where, in units, and which of the fires. And in the row of ruins: in which of them, and where in its painting. */
const FIRES: readonly (readonly [x: number, y: number, size: 0 | 1 | 2])[] = [[1164, 268, 1], [3096, 268, 1], [3258, 500, 0]];
const ROOFS: readonly (readonly [row: string, x: number, y: number, size: 0 | 1 | 2])[] = [['roofs-row1', 352, 138, 1], ['roofs-row1', 640, 122, 2], ['roofs-row1', 236, 130, 0]];
/** How low the far painting ends, and how much of a row lies under its foot. */
const FAR = 214 + 150, DEEP = 120;
const SIZES = [[20, 26], [34, 46], [58, 64]] as const;

export class Eaves extends Scape<Roofs> {
  constructor(v: View) { super(v, { rooms: [], sea: SEA, gaps: GAPS, pools: [], rings: [], rotten: ROTTEN, stars: STARS, thin: true, whole: x => x < 46, planks: (x, y) => y === 4 && x < 46 ? ['deck', DECK] : undefined }, TINT); }
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z;
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
    if (b.what === 'brick') { v.flares.add('clash', b.x, y - b.y, 3, 'iron', w.hero.face > 0 ? -1 : 1); v.spray(b.x, y - b.y, 14, TINT.dirt, -w.hero.face * 1.2, y); v.puff(b.x, y - 12, 26, 14, 'smoke'); for (let k = 0; k < 6; k++) v.bit(STACK.x + Math.random() * STACK.w, y - STACK.tall + Math.random() * 60, (Math.random() - .5) * .8, -.4, 90, TINT.grit[k % 3], .12); }
    if (b.what === 'lies') { for (let k = 0; k < 9; k++) v.puff(STACK.x + 60 + k * 42, y + 2, 46, 22, 'smoke'); v.spray(STACK.x + 200, y, 40, TINT.dirt, .4, y + 200); v.flares.add('land', STACK.x + 380, y + 2, 4, 'smoke'); }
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
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.posts(w, c); this.insides(w, c); this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.moving(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** What the jetty stands on, down into the sea. */
  private posts(w: World, c: CanvasRenderingContext2D) {
    const post = (n: number, x: number, from: number, to: number) => { const b = this.box('post' + n); if (x < -30 || x > W + 30) return; for (let y = from; y > to; y -= b[3]) this.put(c, 'post' + n, x - (b[2] >> 1), FEET - y, [0, 0, b[2], Math.min(b[3], y - to)]); };
    for (const [a, b] of JETTY) for (const [x, n] of POSTS) if (x < (b - a) * CELL - 6) post(n, Math.round(a * CELL + x - w.cam), 5 * CELL - 28, SEA - 24); for (const [k, x] of RACK.entries()) post(k + 1, Math.round(x * CELL - w.cam), 9 * CELL - 12, 5 * CELL);
  }
  /** The walls behind him: their windows are open, and one sees the evening through them. */
  private insides(w: World, c: CanvasRenderingContext2D) { for (const q of WALLS) { const im = this.v.img[q.name], x = Math.round(q.x - w.cam), wide = im.width / FINE, tall = im.height / FINE; if (x < W && x + wide > 0) c.drawImage(im, x, FEET - q.y - tall, wide, tall); } this.burns(w, c); }
  private fires: HTMLCanvasElement[][] = [];
  /** One fire and its light on what stands behind it, in three flat steps. */
  private burn(c: CanvasRenderingContext2D, at: number, low: number, n: 0 | 1 | 2, k: number) {
    if (!this.fires.length) this.fires = blazes(SIZES, [255, 255, 255, 255, 235, 170, 0]); const im = this.fires[n][(Math.floor((this.time + k * 23) / HOLD)) % FRAMES], big = SIZES[n][1] * .62 + Math.round(Math.sin(this.time / 7 + k) + Math.sin(this.time / 3.1 + k * 2)); c.fillStyle = 'rgba(255,120,48,.07)';
    for (const r of [1.5, 1.05, .7]) { const q = Math.round(big * r); for (let v = -q; v <= q; v++) { const u = Math.round(Math.sqrt(q * q - v * v) * 1.15 + (grain(v * .4, k) - .5) * 5); if (u > 0) c.fillRect(at - u, low - Math.round(big * .5) + v, u * 2, 1); } } c.drawImage(im, at - (im.width >> 1), low - im.height + 2);
  }
  private burns(w: World, c: CanvasRenderingContext2D) { for (const [k, [x, y, n]] of FIRES.entries()) { const at = Math.round(x - w.cam), low = FEET - y; if (at > -90 && at < W + 90 && low + this.up > -20 && low + this.up < H + 90) this.burn(c, at, low, n, k); } }
  /** The row of ruins burns too, where it has not burnt out. */
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { super.back(c, n, cam, high); for (const [name, x, y] of this.lies(n, cam, high)) for (const [k, [row, u, v, size]] of ROOFS.entries()) if (row === name && x + u > -90 && x + u < W + 90) this.burn(c, x + u, y + v, size, k + 9); }
  private rope(c: CanvasRenderingContext2D, x: number, y: number, to: number, lean = 0) { const i = this.v.ink, n = Math.round(y - to); for (let q = 0; q <= n; q++) { const u = Math.round(x - lean * (q / n)), k = (q + 400) % 4; i.dot(u, y - q, i.color(k < 2 ? '#8a5a40' : '#4a2c28')); i.dot(u + 1, y - q, i.color(k === 1 ? '#c98a5c' : '#2a1820')); } i.flush(c); }
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, X = (x: number) => Math.round(x - w.cam), Y = (y: number) => FEET - Math.round(y);
    for (const [i, q] of LOADS.entries()) { const s = l.slab('load' + i)!, x = X(s.x + s.w / 2), y = Y(s.top), top = Y(q.top) - 190, lean = s.x + s.w / 2 - q.x; this.rope(c, x, y - 34, top, lean); for (const d of [-1, 1]) { const g = this.v.ink; for (let k = 0; k <= 34; k++) { const u = Math.round(x + d * (k / 34) * (s.w / 2 - 5)); g.dot(u, y - 34 + k, g.color(k % 4 < 2 ? '#8a5a40' : '#3a2224')); } g.flush(c); } const wood = this.box('wood'); this.put(c, 'wood', x - s.w / 2 + 2, y - 2, [i * 31 % 100, 0, s.w - 4, wood[3]]); this.put(c, 'woodend', x - s.w / 2 - 3, y - 2); this.put(c, 'woodend1', x + s.w / 2 - 3, y - 2); }
    this.rots(w, c); this.stars(w, c);
    const g = r.cargo; if (g.down < 0) { const y = Y(g.y); if (g.cut < 0) this.rope(c, X(CARGO.x), y - 60, Y(CARGO.knot)); c.fillStyle = '#4a2c28'; c.fillRect(X(CARGO.x) - 28, y - 60, 56, 60); } else { c.fillStyle = '#4a2c28'; c.fillRect(X(CARGO.x) - 29, Y(CARGO.ground + CARGO.lies), 58, CARGO.lies); }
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
  over(w: World) { this.water(w, true); }
  /** The first times he hangs on an edge, the key that pulls him up. Whoever has stood before the chimney for a while and does nothing sees the one for his blade. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene) return null; if (h.grip) return h.move === 'hang' && this.climbed < 2 ? { keys: ['up'], now: true } : null; if (h.y > 0) return null;
    if (r.stack.t < 0 && h.at === STACK.foot && Math.abs(h.x - STACK.x - STACK.w / 2) < 60 && !w.foes().some(f => Math.abs(f.at! + f.y - h.at!) < 60 && Math.abs(f.x - h.x) < 170)) return ++this.stood > 150 && this.stood < 510 ? { keys: ['blade'], now: true } : null; return null;
  }
  private climbed = 0; private pulled = false; private stood = 0;
  tick(w: World) { super.tick(w); const pulls = w.hero.move === 'pull'; if (pulls && !this.pulled) this.climbed++; this.pulled = pulls; }
  front(_w: World) {}
}
