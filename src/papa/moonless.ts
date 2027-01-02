// What the cell and the way out of it look like (pit.ts): stone of a deep blue that is nearly black, one pale light from far above, and black water with the same stone in it once more. The only thing that is warm is a small light down there, and then the evening over the sea.
// His two chains are painted here, from the irons on his wrists to the rings in the walls: they hang as long as he hangs, and are straight as rods when he pulls.
import type { Lit } from './dress';
import { FINE, grain } from './ink';
import { CELL } from './land';
import { HANGS, STANDS, type Pit } from './pit';
import { FEET, H, Scape, sheet, W, type Part, type Tint } from './scape';
import { AIR } from './swim';
import { Turned } from './turn';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** The rooms: from where to where and how high, in fields; which water stands in them (-1: none); their painting. `wall`: on which floors it goes along with the stone. `up`: how far a far painting is moved up. */
interface Room { readonly x0: number; readonly x1: number; readonly low: number; readonly top: number; readonly pool: number; readonly name: string; readonly wall?: readonly (readonly [floor: number, from: number])[]; readonly up?: number }
const FAR = 'pit-far', CELLS = 'pit-cells', HALL = 'pit-hall', EVENING = 'roofs-far';
const ROOMS: readonly Room[] = [
  { x0: -6, x1: 30, low: 43, top: 62, pool: 2, name: FAR, up: 26 }, { x0: 9, x1: 17, low: 28, top: 43, pool: 2, name: FAR, up: 26 }, { x0: 37, x1: 43, low: 28, top: 33, pool: 0, name: CELLS, wall: [[21, -8]] }, { x0: 71, x1: 77, low: 29, top: 33, pool: 1, name: CELLS, wall: [[21, -8]] }, { x0: 6, x1: 55, low: 8, top: 43, pool: 2, name: CELLS, wall: [[33, -20], [21, -8], [9, -16]] },
  { x0: 55, x1: 93, low: 5, top: 29, pool: 2, name: HALL }, { x0: 93, x1: 100, low: 5, top: 29, pool: 2, name: HALL }, { x0: 93, x1: 130, low: 29, top: 63, pool: 2, name: CELLS, wall: [[46, 84], [34, 90], [58, 74]] }, { x0: 130, x1: 152, low: 28, top: 67, pool: 2, name: EVENING, up: 40 }];
/** Where there is air under the skin of the sea: from where to where and up to where, in fields, and how high the water stands there. */
const AIRS = [[37, 43, STANDS.first, 32], [71, 77, STANDS.second, 32]] as const;
const N = ROOMS.length, PACE = { by: .12, rises: .1 } as const;
/** What the water leaves of a picture, from its black to its light; and how light a painting far behind may still be in it. */
const WET = ['#03040f', '#070b20', '#0d1636', '#14234f', '#1e386e', '#305690', '#5484b4', '#93bcd8', '#dcecf0'] as const, FAINT = 5;
const DRY = '#aeb2da', DEEP = '#7fa4d0', GOLD = ['#fff3c4', '#ffd070', '#e0943c', '#8a4a24'];
const TINT: Tint = {
  name: 'pit', dark: '#07061a', shade: 'rgba(7,6,26,.5)', chip: ['#18153c', '#aeb2da'], grit: ['#7a79b8', '#504c92', '#252153'], dirt: ['#aeb2da', '#504c92', '#252153'], wood: ['#7a79b8', '#37326f', '#18153c'], drops: ['#dfe6f4', '#7a79b8'],
  air: [174, 178, 226], dust: ['#dfe6f4', '#7a79b8'], hue: [...ROOMS.map((_, i) => i === N - 1 ? '#ec8c60' : DRY), ...ROOMS.map(() => DEEP)], sky: '#8f92c8', rim: '#dfe6f4', fire: '#ffc060',
  sea: ['#03040f', 'rgba(5,6,20,.84)', '#aeb2da', '#504c92', '#252153', '#18153c'], skin: ['rgba(5,6,20,.5)', '#dfe6f4', '#7a79b8', '#252153', '#aeb2da', '#504c92'],
};
/** Where light comes down through the water: at which field, in which pool, how broad it is there and how deep it goes. */
const RAYS: readonly (readonly [x: number, pool: number, wide: number, long: number])[] = [[13, 2, 110, 470], [40, 0, 50, 90], [74, 1, 60, 230], [97, 2, 96, 620], [134, 2, 120, 260], [144, 2, 90, 220]];
/** It gets darker with every so many units of depth, by so much, but never darker than that. */
const DEPTH = { every: 74, by: .05, most: .4, tall: 900 } as const;
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['rubble', 26.4, 44], ['bucket', 1, 44], ['rubble', 21, 21], ['grass', 12, 24], ['rubble', 46, 21, true], ['grass', 39.6, 21], ['mussels', 26, 21], ['bucket', 33.6, 21], ['rubble', 49.2, 9], ['grass', 53.4, 9, true], ['mussels', 49, 20], ['rubble', 59, 6], ['grass', 64.6, 9], ['grass', 70, 6], ['mussels', 74, 6], ['grass', 79, 12, true], ['rubble', 81.4, 12], ['grass', 86, 6, true], ['rubble', 96, 6, true], ['mussels', 91, 6], ['rubble', 105, 46], ['bucket', 119.6, 46], ['grass', 102, 40], ['rubble', 121.6, 56, true]];
const HANGINGS: readonly (readonly [x: number, y: number, name: string])[] = [[20, 28, 'hang1'], [26.4, 28, 'hang0'], [35, 28, 'hang2'], [45.6, 28, 'hang1'], [57.4, 29, 'hang2'], [61, 29, 'hang0'], [67, 22, 'hang1'], [70.2, 29, 'hang2'], [80, 29, 'hang0'], [83.6, 29, 'hang1'], [87.4, 19, 'hang2'], [91.4, 29, 'hang0'], [103, 52, 'hang0'], [113, 54, 'hang2'], [118.6, 54, 'hang1']];
const NEAR: readonly (readonly [x: number, name: string, seen: number])[] = [[300, 'near1', -110], [900, 'near0', 62], [1500, 'near2', -100], [2100, 'near3', 46], [2700, 'near1', -92]];
/** In the drawing of the great thing: where its light burns, and how high it lies over its middle. */
const BEAST = { lamp: [443, 42], mid: 190 } as const;
/** What a small flame does to black water: it doesn't end anywhere, it only gets too weak for one stroke after the other. */
const glowOf = (r: number, seed: number) => { const g = sheet(r * 2, r * 2), d = g.createImageData(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const far = 1 - Math.hypot(x - r, (y - r) * 1.12) / r, k = far + (grain(x * .09 + seed, y * .34) - .5) * .5 * Math.min(1, (1 - far) * 1.6), s = far <= 0 ? 0 : Math.floor(Math.max(0, Math.min(1, k)) * 7) / 7; if (s > 0) d.data.set([Math.round(168 * s ** 1.7), Math.round(104 * s ** 1.8), Math.round(38 * s ** 1.9), 255], (y * r * 2 + x) * 4); } g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement; };
interface Bubble { x: number; at: number; r: number; t: number; seed: number }

export class Moonless extends Scape<Pit> {
  private drenched = false; private readonly wets = new Map<CanvasImageSource, HTMLCanvasElement>(); private rays: HTMLCanvasElement[] = []; private deep: HTMLCanvasElement | null = null; private gold: HTMLCanvasElement[] = [];
  private bubbles: Bubble[] = []; private breath = 0; private mote = 0; private readonly laid = new Map<string, Turned>();
  constructor(v: View) { super(v, { rooms: [], sea: -999, gaps: [], pools: [], rings: [], rotten: [], whole: () => true, fills: true, stars: [] }, TINT); }
  fresh() { super.fresh(); this.bubbles = []; this.breath = 30; }

  /* ---------- the same under water ---------- */
  /** A picture once more in the colours of the water: how light each dot is says which of them it gets. */
  private soak(im: HTMLCanvasElement | HTMLImageElement, most = WET.length - 1): HTMLCanvasElement {
    let m = this.wets.get(im); if (m) return m; const g = sheet(im.width, im.height); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height), p = d.data, ramp = WET.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255, c = ramp[Math.min(most, l < .035 ? 0 : l < .065 ? 1 : l < .1 ? 2 : l < .16 ? 3 : l < .25 ? 4 : l < .38 ? 5 : l < .58 ? 6 : l < .8 ? 7 : 8)]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
    g.putImageData(d, 0, 0); this.wets.set(im, m = g.canvas as HTMLCanvasElement); return m;
  }
  /** Something that turns is a new picture every time: only the last ones are kept. */
  private readonly last = new Set<HTMLCanvasElement>();
  private turnedWet(im: HTMLCanvasElement) { if (!this.last.has(im)) { if (this.last.size > 24) { for (const k of this.last) this.wets.delete(k); this.last.clear(); } this.last.add(im); } return this.soak(im); }
  wet(w: World, x: number, y: number) { return this.rules(w).swim.top(x, FEET - y + 2) !== null; }
  protected get sheet(): HTMLImageElement { const im = this.v.img[TINT.name]; return this.drenched ? this.soak(im) as unknown as HTMLImageElement : im; }
  /** The waters that are in the picture, in the measure of the street. */
  private waters(w: World): { x: number; y: number; w: number; h: number; pool: number }[] {
    const l: { x: number; y: number; w: number; h: number; pool: number }[] = []; for (const q of ROOMS) { const x0 = Math.max(-40, Math.round(q.x0 * CELL - w.cam)), x1 = Math.min(W + 40, Math.round(q.x1 * CELL - w.cam)), y = FEET - Math.min(q.top * CELL, this.tops[q.pool]), low = FEET - q.low * CELL; if (x1 > x0 && low > y && y + this.up < H && low + this.up > 0) l.push({ x: x0, y, w: x1 - x0, h: low - y, pool: q.pool }); } return l;
  }
  private readonly tops = [STANDS.first, STANDS.second, STANDS.open];
  private drowned(w: World, c: CanvasRenderingContext2D, paint: () => void) {
    this.drenched = true; c.save(); c.beginPath(); c.rect(-40, FEET - STANDS.open, Math.round(100 * CELL - w.cam) + 40, 3000); c.rect(Math.round(127 * CELL - w.cam), FEET - STANDS.open, 3000, 3000); for (const [x0, x1, y0, y1] of AIRS) c.rect(Math.round(x0 * CELL - w.cam), FEET - y1 * CELL, (x1 - x0) * CELL, y1 * CELL - y0); c.clip('evenodd'); paint(); c.restore(); this.drenched = false;
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { const u = x / CELL, v = (y + 6) / CELL, n = Math.max(0, ROOMS.findIndex(r => u >= r.x0 && u < r.x1 && v >= r.low - .6 && v < r.top + .6)); return n + (y + 30 < this.tops[ROOMS[n].pool] ? N : 0); }
  protected falls(n: number) { return [ROOMS[n % N].name, -.1, .95] as const; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x * CELL - w.cam))), Y = (at: number) => Math.max(0, Math.min(H, Math.round(FEET + up - at))), l: Part[] = [];
    ROOMS.forEach((q, n) => { const x = X(q.x0), k = X(q.x1) - x; if (k <= 0) return; const top = Y(q.top * CELL), low = Y(q.low * CELL), skin = Math.max(top, Math.min(low, Y(this.tops[q.pool]))); if (skin > top) l.push({ n, x, y: top, w: k, h: skin - top }); if (low > skin) l.push({ n: n + N, x, y: skin, w: k, h: low - skin }); }); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const o = ROOMS[n % N], r = n >= N && o.name === EVENING ? { ...o, name: HALL, up: -60 } : o, im = this.v.img[r.name], k = im.width / FINE, tall = im.height / FINE, l: [string, number, number][] = [];
    if (!r.wall) return [[r.name, Math.round((W - k) / 2 - (cam + W / 2 - (r.x0 + r.x1) / 2 * CELL) * PACE.by), Math.round((H - tall) / 2 + (high - (r.low + r.top) / 2 * CELL + 82) * PACE.rises) + (r.up ?? 0)]];
    for (const [floor, from] of r.wall) { const y = Math.round(FEET + high - floor * CELL) - tall; if (y > H || y + tall < 0) continue; for (let x = Math.round(from * CELL - cam); x < W; x += k) if (x + k > 0) l.push([r.name, x, y]); } return l;
  }
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { c.fillStyle = n < N ? TINT.dark : WET[0]; c.fillRect(0, 0, W, H); for (const [name, x, y] of this.lies(n, cam, high)) { const im = this.v.img[name]; c.drawImage(n < N ? im : this.soak(im, FAINT), x, y, im.width / FINE, im.height / FINE); } }
  far(w: World) {
    super.far(w); const c = this.v.g, up = Math.round(this.rules(w).land.high); for (const p of this.open(w)) { if (p.n < N) continue; const q = ROOMS[p.n - N]; this.within(c, p, () => { this.sinks(c, w.cam, Math.round(FEET + up - this.tops[q.pool]), q.pool); if (q.name === HALL) this.beast(w, c, up); }); }
  }
  /** Under the skin: the light in it, and the dark under that. */
  private sinks(c: CanvasRenderingContext2D, cam: number, top: number, pool: number) {
    if (!this.rays.length) this.rays = RAYS.map(([, , wide, long], i) => this.ray(wide, long, i)); this.deep ??= this.dark();
    RAYS.forEach(([x, p], i) => { if (p !== pool) return; const im = this.rays[i], u = Math.round(x * CELL - cam) - (im.width >> 1); if (u > W || u + im.width < 0) return; c.globalAlpha = Math.round((.4 + Math.sin(this.time / 53 + i * 1.9) * .15 + Math.sin(this.time / 31 + i) * .1) * 8) / 8; c.drawImage(im, u, top); }); c.globalAlpha = 1;
    const at = ((Math.round(cam) % W) + W) % W; for (const x of [-at, W - at]) c.drawImage(this.deep, x, top); if (top + DEPTH.tall < H) { c.globalAlpha = DEPTH.most; c.fillStyle = WET[0]; c.fillRect(0, top + DEPTH.tall, W, H); c.globalAlpha = 1; }
  }
  /** One light that falls through the water: strokes of a dry brush beside each other, each as long as its colour lasts. */
  private ray(wide: number, long: number, seed: number) {
    const lean = .2, g = sheet(wide + Math.ceil(long * lean) + 8, long), i = this.v.ink, a = i.color(WET[4]), b = i.color(WET[5]), d = g.createImageData(g.canvas.width, long), p = new Uint32Array(d.data.buffer);
    for (let s = 0; s < wide; s++) { const edge = Math.min(1, Math.min(s, wide - s) / (wide * .3)), own = long * (.35 + grain(s * .21, seed * 7.3) * .8) * (.4 + edge * .6), tone = grain(s * .33, seed * 3.1 + 40); if (tone < .3 + (1 - edge) * .34) continue; for (let y = 0; y < Math.min(long, own); y++) { const k = y / own; if (grain(s * .8, y * .045 + seed) < .2 + k * k * .55) continue; const x = Math.round(s + y * lean * .6 + (g.canvas.width - wide) * .1); p[y * g.canvas.width + Math.min(g.canvas.width - 1, x)] = tone > .62 && k < .55 ? b : a; } }
    g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement;
  }
  /** The dark further down comes in steps, and no step has a straight edge. */
  private dark() {
    const g = sheet(W, DEPTH.tall), d = g.createImageData(W, DEPTH.tall), p = d.data, turn = (x: number, k: number, s: number) => { const u = x / W; return grain(x * k, s) * (1 - u) + grain((x - W) * k, s) * u; };
    for (let x = 0; x < W; x++) { const off = turn(x, .021, 5) * 46 + turn(x, .11, 9) * 11, torn = turn(x, .5, 3); for (let y = 0; y < DEPTH.tall; y++) { const v = (y + off - 40) / DEPTH.every, step = Math.floor(v) + (v % 1 > .9 && torn > .55 ? 1 : 0); p.set([3, 4, 15, Math.round(Math.max(0, Math.min(DEPTH.most, step * DEPTH.by)) * 255)], (y * W + x) * 4); } }
    g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement;
  }
  /** What goes past behind him. Its body goes along with every stroke of its tail, further back further out. */
  private beast(w: World, c: CanvasRenderingContext2D, up: number) {
    const b = this.rules(w).beast; if (!b) return; const im = this.v.img['pit-body'], [x, y] = this.at(w, b.x, b.t, up); if (x > W || x + im.width < 0) return;
    for (let u = 0; u < im.width; u += 4) { const k = 1 - u / im.width, off = Math.round(Math.sin(b.t / 34 + k * 2.6) * k * k * 26); c.drawImage(im, u, 0, 4, im.height, x + u, y + off, 4, im.height); } this.shines(c, x + BEAST.lamp[0], y + BEAST.lamp[1], 2);
  }
  private at(w: World, x: number, t: number, up: number) { return [Math.round(x - w.cam) - 240, Math.round(FEET + up - 16.5 * CELL - Math.sin(t / 90) * 14) - BEAST.mid] as const; }
  /** A small warm light in the black. */
  private shines(c: CanvasRenderingContext2D, x: number, y: number, n: number, k = 1) {
    if (!this.gold.length) this.gold = [44, 74, 112].flatMap(r => [glowOf(r, 0), glowOf(r, 5)]); const h = this.gold[n * 2 + (Math.sin(this.time / 7) + Math.sin(this.time / 2.9) > .5 ? 1 : 0)]; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.ceil(k * 5) / 5 * .8; c.drawImage(h, x - (h.width >> 1), y - (h.height >> 1)); c.restore(); if (k < .3) return;
    const i = this.v.ink, r = n > 1 ? 4 : 3; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const d = Math.hypot(u, v) + (grain(u * .9 + this.time * .07, v * .9) - .5) * 1.4; if (d < r * .9) i.dot(x + u, y + v, i.color(GOLD[d < r * .42 ? 0 : d < r * .7 ? 1 : 2])); } i.flush(c);
  }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g, r = this.rules(w); this.up = Math.round(r.land.high); const put = (im: HTMLCanvasElement, x: number, y: number) => c.drawImage(this.drenched ? this.soak(im) : im, x, y, im.width, im.height), all = () => { this.stones(w, put); for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip); for (const [x, y, n] of HANGINGS) this.hangs(c, Math.round(x * CELL - w.cam), FEET - y * CELL - 4, n, x); };
    all(); this.drowned(w, c, all); this.drowned(w, c, () => this.souls(w, c)); this.irons(w, c); const q = r.lure; if (q.k > 0) this.shines(c, Math.round(q.x - w.cam), FEET - Math.round(q.y + Math.sin(this.time / 40) * 4), 1, q.k); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  /** Weed: every row of it goes a little later than the one above, further down further out. */
  private hangs(c: CanvasRenderingContext2D, x: number, y: number, n: string, seed: number) { const b = this.box(n); if (x < -b[2] || x > W + b[2] || y + this.up > H || y + b[3] + this.up < 0) return; for (let v = 0; v < b[3]; v += 3) { const far = Math.round(Math.sin(this.time / 46 + seed - v * .035) * (v / b[3]) ** 1.4 * 5); this.put(c, n, x - (b[2] >> 1) + far, y + v, [0, v, b[2], Math.min(3, b[3] - v)]); } }
  /** His chains. Links lie one behind the other on a line that hangs through; the harder he pulls the straighter it is, and it trembles. Broken, each half falls back against its wall and swings out. */
  private irons(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), t = r.broke; HANGS.rings.forEach((ring, i) => {
      const s = i ? 1 : -1, X = Math.round(ring - w.cam), Y = FEET - HANGS.ring; if (X < -60 || X > W + 60 && HANGS.x + 40 - w.cam > W) return; this.put(c, 'ring', X - 18, Y - 19); if (t < 0) { const [hx, hy] = this.hand(w, s); this.links(c, X, Y + 8, hx, hy, 34 * (1 - r.pulled) ** 1.4, r.pulled > .25 ? r.pulled : 0); return; }
      const long = 190, a = Math.min(1, t / 26) ** 1.8, swing = t < 400 ? Math.sin(t * .07) * Math.exp(-t / 110) * .5 : 0, turn = (1 - a) * 1.2 + swing; this.links(c, X, Y + 8, X - s * Math.sin(turn) * long, Y + 8 + Math.cos(turn) * long, 4 * (1 - a), 0); }); this.v.ink.flush(c);
  }
  /** Where his wrist is in the drawing that is to be seen. */
  private hand(w: World, s: 1 | -1): readonly [number, number] { const h = w.hero, q = PULLED[Math.min(PULLED.length - 1, h.move === 'tears' ? h.step : 0)], dx = q[s < 0 ? 0 : 2], dy = q[s < 0 ? 1 : 3]; return [Math.round(h.x - w.cam) + dx, FEET - Math.round(h.at! + h.y) - dy]; }
  private links(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, sag: number, tense: number) {
    const i = this.v.ink, far = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(far / 7), at = (k: number) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * (sag + (tense ? Math.sin(this.time * 1.9 + k * 9) * tense * .9 : Math.sin(this.time / 50) * 1.2))] as const, ux = (x1 - x0) / far, uy = (y1 - y0) / far, dark = i.color('#07061a'), mid = i.color('#37326f'), lit = i.color('#8f92c8'), pale = i.color('#dfe6f4');
    for (let k = 0; k < n; k++) { const [x, y] = at((k + .5) / n), flat = k & 1; for (let u = -4; u <= 4; u++) for (let v = -2; v <= 2; v++) { const e = (u / 4.4) ** 2 + (v / (flat ? 1.2 : 2.6)) ** 2; if (e > 1 || !flat && Math.abs(u) < 2 && Math.abs(v) < 1) continue; i.dot(Math.round(x + ux * u - uy * v), Math.round(y + uy * u + ux * v), v > 0 ? dark : v < 0 ? grain(k, 3) > .7 && u < 0 ? pale : lit : mid); } } i.flush(c);
  }
  /** Those in their chains. */
  private souls(w: World, c: CanvasRenderingContext2D) {
    for (const q of this.rules(w).bound.souls) {
      if (q.x < w.cam - 90 || q.x > w.cam + W + 90) continue; const letter = q.who ? 'sb' : 'sa', still = q.state === 'sleeps' || q.state === 'dazed', at = still ? (q.t >> 5) % 4 < 2 ? 0 : 1 : 2, key = letter + at, f = this.v.frames.sunk[key], sway = still ? Math.round(Math.sin(q.t / 38 + q.id) * 3) : 0, x = Math.round(q.x - w.cam) + sway, y = FEET - Math.round(q.at), low = FEET - q.y; if (y + this.up < -120 || y + this.up > H + 120) continue;
      this.chain(c, Math.round(q.x - w.cam), low + 3, y + 5, sway); let t = this.laid.get(key); if (!t) this.laid.set(key, t = new Turned(() => this.v.img.sunk, f as unknown as readonly [number, number, number, number], [f[4] / FINE, f[5] / FINE], FINE)); const a = t.at(0);
      if (at === 2 && q.face > 0) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(this.turnedWet(a.im), -a.x, -a.y); c.restore(); } else c.drawImage(this.turnedWet(a.im), x - a.x, y - a.y);
    }
  }

  /* ---------- the light on somebody ---------- */
  lamps(a: Actor): Lit[] | null { const l = super.lamps(a), s = this.lit.get(a.id); if (!l || !s || s.n < N) return l; return [...l.map(q => ({ ...q, color: q.color === TINT.fire ? q.color : q.side ? WET[7] : WET[6], ...(q.edge ? { edge: WET[5] } : {}) })), { color: WET[4], side: 0, a: .6, fills: .6 }]; }
  protected fire(w: World, a: Actor): readonly [number, number] | null {
    const r = this.rules(w), x = a.x, y = (a.at ?? 0) + a.y + 34, from = (fx: number, fy: number, far: number, k = 1) => { const d = Math.hypot(fx - x, fy - y), q = Math.max(0, 1 - d / far) * k; return q > 0 ? [Math.min(1, q * 1.5) * (fx > x ? 1 : -1), q] as const : null; }; if (r.beast) { const up = r.land.high, [bx, by] = this.at(w, r.beast.x, r.beast.t, up); return from(bx + BEAST.lamp[0] + w.cam, FEET + up - by - BEAST.lamp[1], 240); } return r.lure.k > 0 ? from(r.lure.x, r.lure.y, 150, r.lure.k) : null;
  }
  leans(w: World, a: Actor) { const s = this.rules(w).swim; return a === w.hero && s.on ? s.lean : 0; }

  /* ---------- one tick ---------- */
  private blow(x: number, at: number, n: number, wide = 6, big = 2.4) { for (let i = 0; i < n && this.bubbles.length < 240; i++) this.bubbles.push({ x: x + (Math.random() - .5) * wide, at: at + (Math.random() - .5) * wide, r: .6 + Math.random() ** 2 * big, t: Math.random() * 20, seed: Math.random() * 99 }); }
  tick(w: World) {
    super.tick(w); const r = this.rules(w), h = w.hero, s = r.swim, y = h.at! + h.y + 28; this.mote += .1;
    this.bubbles = this.bubbles.filter(b => { b.t++; b.at += .45 + b.r * .22; b.x += Math.sin(b.t * .11 + b.seed) * .32; const top = s.top(b.x, b.at); return top !== null && b.at < top - 2 && b.t < 700 && r.land.cell(Math.floor(b.x / CELL), Math.floor(b.at / CELL)) !== '#'; });
    if (s.on) { if (h.hp > 0 && !s.breathes && --this.breath <= 0) { const full = s.air / AIR.most; if (s.air > 0) this.blow(h.x + h.face * 22 * Math.cos(s.lean), y + 6 + 20 * Math.sin(s.lean), 1 + Math.round(full * 4), 5, 1 + full * 1.6); this.breath = s.air > 0 ? 34 + full * 26 : 90; } if (h.move === 'kicks' && this.time % 2 === 0) this.blow(h.x - h.face * 20, y - 4, 1, 9, 1.4); if (s.held && this.time % 5 === 0) this.blow(h.x, y, 1); }
    if (r.lure.k > 0 && this.time % 16 === 0) this.blow(r.lure.x, r.lure.y, 1, 8, 1); if (r.beast && this.time % 3 === 0) this.blow(r.beast.x - 200 + Math.random() * 380, 14 * CELL, 1, 90, 2.2); for (const q of r.bound.souls) if (q.state === 'holds' && this.time % 7 === 0) this.blow(q.x, q.at + 60, 1, 9, 1.4);
    if (r.broke < 0 && this.time % 50 === 0) this.v.bit(HANGS.x + (Math.random() - .5) * 30, FEET - HANGS.at - 4, 0, .1, 30, '#7a79b8', .1);
  }
  react(b: Beat, w: World) {
    super.react(b, w); const v = this.v, h = w.hero, y = h.at! + h.y + 28;
    if (b.k === 'cue') { const x = b.x ?? h.x; if (b.name === 'seachoke' || b.name === 'seaplunge' && Math.abs(x - h.x) < 4) this.blow(h.x, y - 10, b.name === 'seaplunge' ? 50 : 26, b.name === 'seaplunge' ? 40 : 24, 3); if (b.name === 'seadart') this.blow(h.x - h.face * 14, y, 7, 14, 1.8); if (b.name === 'seagrab') this.blow(h.x, y, 16, 30, 2.4); return; }
    if (b.k !== 'own') return; const at = FEET + b.z;
    if (b.what === 'splash') { const k = b.n; for (const s of [-1, 1] as const) v.flares.add('wash', b.x + s * (5 + k * 3), at + 2, k > 1 ? 2 : 1, 'tide', s); if (k > 1) v.flares.add('crown', b.x, at + 1, k > 2 ? 3 : 2, 'tide'); v.spray(b.x, at - 1, 6 + k * 8, TINT.drops, 0, at); }
    if (b.what === 'gives') { const s = b.x < HANGS.x ? 1 : -1; for (let k = 0; k < 6 + b.n * 5; k++) v.bit(b.x + s * Math.random() * 12, at - 8 + Math.random() * 20, s * Math.random() * .8, Math.random() * .4, 50 + Math.random() * 40, TINT.grit[k % 3], .1); if (b.n > 1) v.spray(b.x + s * 8, at, 3 + b.n * 2, ['#fff3c4', '#ffd070', '#e0943c'], s, at + 200); v.puff(b.x + s * 8, at + 6, 26 + b.n * 6, 10, 'smoke', 0, s * .2, .2); }
    if (b.what === 'tears') for (const s of [-1, 1] as const) { const x = h.x + s * HANGS.hands, u = at - HANGS.high; v.flares.add('clash', x, u, 4, 'cold', s); v.spray(x, u, 26, ['#ffffff', '#fff3c4', '#ffd070', '#e0943c'], s * 1.6, FEET - STANDS.open); for (let k = 0; k < 7; k++) v.bit(x + s * Math.random() * 20, u + (Math.random() - .5) * 10, s * (Math.random() * 2.2 - .4), -1 - Math.random() * 2, 70, k % 2 ? '#8f92c8' : '#37326f', .16); const q = HANGS.rings[s > 0 ? 1 : 0]; v.puff(q - s * 12, FEET - HANGS.ring, 60, 22, 'smoke', 0, -s * .3, .2); v.spray(q - s * 10, FEET - HANGS.ring, 16, TINT.dirt, -s, FEET - 44 * CELL); }
  }

  /* ---------- over him ---------- */
  over(w: World) {
    const c = this.v.g, i = this.v.ink, r = this.rules(w), t = this.time;
    for (const q of this.waters(w)) { const top = this.tops[q.pool]; if (FEET - top !== q.y) continue; const cy = Math.floor(top / CELL); for (let x = Math.max(0, q.x); x < Math.min(W, q.x + q.w); x++) {
      const X = x + Math.round(w.cam); if (r.land.cell(Math.floor(X / CELL), cy) === '#') continue; const k = grain(X * .07 + t * .011, t * .017), n = grain(X * .31 - t * .02, 8 + t * .01), lift = Math.sin(X * .045 + t * .04) + Math.sin(X * .11 - t * .027) > 1.1 ? 1 : 0;
      if (k > .3) i.dot(x, q.y - lift, i.color(k > .64 ? '#dfe6f4' : k > .48 ? WET[7] : WET[6])); else i.dot(x, q.y, i.color(WET[4])); if (n > .5) i.dot(x, q.y + 1 - lift, i.color(WET[n > .72 ? 6 : 4])); if (grain(X * .16 + t * .009, 31) > .6) i.dot(x, q.y + 4, i.color(WET[5])); if (grain(X * .13 - t * .007, 57) > .66) i.dot(x, q.y + 9, i.color(WET[4])); } }
    for (const b of this.bubbles) { const x = b.x - w.cam, y = FEET - b.at; if (x < -6 || x > W + 6) continue; if (b.r < 1.1) i.dot(x, y, i.color(WET[7])); else for (let k = 0, n = Math.ceil(b.r * 4); k <= n; k++) { const a = Math.PI * (1.02 + k / n * .9 + Math.sin(b.t * .13 + b.seed) * .06); if ((k + (b.seed * 7 | 0) + (b.t >> 4)) % 5 === 4) continue; i.dot(x + Math.cos(a) * b.r, y + Math.sin(a) * b.r * .8, i.color(WET[k < n * .55 ? 8 : 6])); } }
    for (let k = 0; k < 60; k++) { const near = .8 + (k % 5) * .1, x = ((grain(k * 3.7, 1.3) * 1900 + Math.sin(this.mote * .3 + k) * 9 - w.cam * near) % W + W) % W, y = ((grain(1.9, k * 2.9) * 1300 + this.mote * near + Math.sin(this.mote * .2 + k * 2) * 6 + this.up * near) % H + H) % H - this.up; if (r.swim.top(x + w.cam, FEET - y) !== null && r.land.cell(Math.floor((x + w.cam) / CELL), Math.floor((FEET - y) / CELL)) !== '#') i.dot(x, y, i.color(WET[k % 4 ? 4 : 5])); }
    i.flush(c);
  }
  /** The key for his hands: as long as he hangs, and when somebody holds him. */
  signs(w: World) { const r = this.rules(w); return w.scene || w.hero.hp <= 0 ? null : r.broke < 0 ? { keys: ['blade'], how: 'hold' as const, part: r.pulled, now: true } : r.swim.held ? { keys: ['blade'], how: 'mash' as const, now: true } : null; }
  front(w: World) { const c = this.v.g; if (w.cam < 300) return; for (const [x, name, seen] of NEAR) { const b = this.box(name), at = Math.round(x - w.cam * 1.32 + 400); if (at > -b[2] && at < W) this.put(c, name, at, seen < 0 ? -b[3] - seen : H - seen); } }
}
/** In each drawing in which he pulls: how far to the side his wrists are, and how high over his feet. */
const PULLED: readonly (readonly [lx: number, ly: number, rx: number, ry: number])[] = [[-20, 55, 20, 55], [-22, 55, 20, 55], [-23, 55, 21, 55], [-24, 55, 20, 55], [-25, 55, 19, 55], [-25, 55, 19, 55], [-26, 55, 18, 55], [-27, 55, 17, 55], [-28, 55, 16, 55], [-28, 55, 16, 55], [-29, 55, 15, 55], [-30, 55, 14, 55], [-30, 55, 14, 55], [-31, 55, 13, 55], [-33, 55, 12, 55], [-33, 54, 13, 55], [-35, 54, 12, 54], [-36, 53, 11, 54], [-36, 49, 11, 50], [-36, 38, 11, 39]];
