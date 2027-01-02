// What it looks like under the prison (cistern.ts): the same stone as up there, but most of it stands in black water. Whatever is under its skin is the same picture once more, in the few colours the water leaves of it.
// The skin is only a broken line. The light that comes through it hangs under it in torn stripes, and the deeper he goes the less of it there is. What helps him down here is what moves: bubbles, and the last breath of the dead.
import { CRANE, GATES, HEARTHS, LAIR, LOCK, STANDS, STARS, STONE, VALVE, type Cistern } from './cistern';
import { DOME } from './dome';
import type { Lit } from './dress';
import type { Size } from './flare';
import { FINE, grain } from './ink';
import { CELL } from './land';
import { FEET, H, Scape, W, sheet, type Part, type Tint } from './scape';
import { Serpent } from './serpent';
import { AIR } from './swim';
import { Turned } from './turn';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** The rooms: from where to where, on which floor and up to where, in fields; which water stands in it; its painting, how it lies there, and from which floor on. `wall`: it goes along with the stone and is laid one beside the other. Otherwise it is far away and as large as the window. */
interface Room { readonly x0: number; readonly x1: number; readonly low: number; readonly top: number; readonly pool: number; readonly name: string; readonly wall?: readonly (readonly [floor: number, from: number])[] }
const CELLS = 'ward-cells', DEN = 'ward-den';
const ROOMS: readonly Room[] = [
  { x0: -12, x1: 50, low: 22, top: 54, pool: 1, name: CELLS, wall: [[42, -12], [30, -20], [18, -12]] }, { x0: 50, x1: 88, low: 0, top: 61, pool: 1, name: 'cistern-far' }, { x0: 88, x1: 107, low: 17, top: 61, pool: 1, name: 'cistern-far' },
  { x0: 88, x1: 107, low: 0, top: 16, pool: 0, name: DEN, wall: [[5.4, 74], [-4.2, 60]] }, { x0: 107, x1: 139.2, low: 0, top: 62, pool: 2, name: 'cistern-lock' }, { x0: 139.2, x1: 158, low: 49, top: 58, pool: -1, name: CELLS, wall: [[49, 110.6]] },
  { x0: 158, x1: 190, low: 31, top: 62, pool: 3, name: 'cistern-lair' }, { x0: 190, x1: 204, low: 49, top: 58, pool: -1, name: CELLS, wall: [[49, 160.6]] }, { x0: 150, x1: 158, low: 31, top: 49, pool: 3, name: CELLS, wall: [[35, 146]] }, { x0: 190, x1: 198, low: 31, top: 49, pool: 3, name: CELLS, wall: [[35, 186]] }];
const N = ROOMS.length;
/** A far wall goes along with him by so much, sideways and up. */
const FAR = { by: .12, rises: .1 } as const;
/** What the water leaves of a picture, from its black to its light; and how light a painting far behind may still be in it. */
const WET = ['#03080c', '#06141b', '#0b2630', '#123c48', '#1f5a66', '#357f88', '#5fa9a8', '#9ed2c4', '#d8f2df'] as const, FAINT = 5;
const DRY = '#c3d3c5', DEEP = '#9ed2c4';
const TINT: Tint = {
  name: 'cistern', dark: '#070a0a', shade: 'rgba(7,10,10,.5)', chip: ['#1c2625', '#9fb8ac'], grit: ['#66827b', '#415450', '#1c2625'], dirt: ['#9fb8ac', '#526a64', '#263331'], wood: ['#b85a26', '#8a3a18', '#55200f'], drops: ['#e6eddc', '#66827b'],
  air: [196, 222, 208], dust: ['#e6eddc', '#9fb8ac'], hue: [...ROOMS.map(() => DRY), ...ROOMS.map(() => DEEP)], sky: '#a6bcb0', rim: '#e6eddc', fire: '#ff9c4a',
  sea: ['#0a100f', 'rgba(8,13,12,.84)', '#c3d3c5', '#526a64', '#32423f', '#1c2625'], skin: ['rgba(8,13,12,.5)', '#e6eddc', '#7f9c93', '#263331', '#9fb8ac', '#526a64'],
};
/** Where light comes down through the water: at which field, in which pool, how broad it is there and how deep it goes. */
const RAYS: readonly (readonly [x: number, pool: number, wide: number, long: number])[] = [[12, 1, 44, 120], [27, 1, 70, 210], [41, 1, 56, 230], [59, 1, 60, 260], [71, 1, 90, 340], [79.4, 1, 46, 240], [99.4, 0, 60, 90], [114, 2, 50, 260], [123, 2, 84, 340], [133.6, 2, 52, 240], [163, 3, 60, 250], [174, 3, 110, 300], [186, 3, 56, 240]];
/** It gets darker with every so many units of depth, by so much, but never darker than that. */
const DEPTH = { every: 74, by: .065, most: .44, tall: 900 } as const;
/** What grows and lies there: which, where, on which floor or under which ceiling. In fields. */
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['rubble', 1.4, 44], ['rubble', 24.6, 30, true], ['rubble', 47.6, 30], ['rubble', 69, 2, true], ['rubble', 92.8, 8], ['rubble', 113, 2], ['rubble', 128.6, 2, true], ['rubble', 144, 50], ['rubble', 166, 32], ['rubble', 181.6, 32, true], ['grass', 18.6, 30], ['grass', 51.4, 30, true], ['grass', 64.4, 20], ['grass', 87.6, 19], ['grass', 74, 2], ['grass', 87, 2, true], ['grass', 109.6, 2], ['grass', 117, 2, true], ['grass', 125.4, 2], ['grass', 161.4, 32], ['grass', 186.6, 32, true], ['mussels', 28, 30], ['mussels', 57.6, 20, true], ['mussels', 90, 19], ['mussels', 105.4, 2], ['mussels', 133, 2, true], ['mussels', 171, 32], ['mussels', 178.6, 32, true], ['bucket', 40.6, 30], ['bucket', 83.4, 2], ['bucket', 121, 2, true], ['bucket', 136, 15]];
/** What hangs from the vaults and sways a little: where, from which stone, and which of them. */
const HANGS: readonly (readonly [x: number, y: number, name: string])[] = [[29.4, 37, 'hang1'], [42.6, 37, 'hang0'], [58.4, 27, 'hang2'], [66.2, 27, 'hang1'], [71.6, 27, 'hang0'], [76.4, 14, 'hang2'], [80.6, 14, 'hang0'], [85.6, 25, 'hang1'], [89.4, 25, 'hang2'], [95.4, 15, 'hang0'], [100.6, 15, 'hang2'], [112.6, 21, 'hang2'], [115.2, 40, 'hang0'], [130.6, 13, 'hang2'], [135.4, 13, 'hang0']];
const NEAR: readonly (readonly [x: number, name: string, seen: number])[] = [[-140, 'near0', 62], [420, 'near1', -110], [900, 'near2', -104], [1500, 'near3', 44], [2300, 'near2', -96], [2900, 'near0', 58], [3500, 'near1', -92], [4000, 'near3', 40]];
interface Bubble { x: number; at: number; r: number; t: number; seed: number }
const STEEL = ['#e6eddc', '#9fb8ac', '#526a64'];

export class Murk extends Scape<Cistern> {
  /** Just now everything is painted as it is under water. */ private drenched = false; private readonly wets = new Map<CanvasImageSource, HTMLCanvasElement>(); private rays: HTMLCanvasElement[] = []; private deep: HTMLCanvasElement | null = null;
  private bubbles: Bubble[] = []; private breath = 0; private mote = 0; private valve: Turned | null = null; private bells: [Turned, Turned] | null = null; private readonly laid = new Map<string, Turned>(); private readonly serpent: Serpent;
  constructor(v: View) { super(v, { rooms: [], sea: -999, gaps: [], pools: [], rings: [], rotten: [], whole: () => true, fills: true, stars: STARS, hearths: HEARTHS }, TINT); this.serpent = new Serpent(v); }
  fresh() { super.fresh(); this.bubbles = []; this.breath = 30; }

  /* ---------- the same under water ---------- */
  /** A picture once more in the colours of the water: how light each dot is says which of them it gets. */
  private soak(im: HTMLCanvasElement | HTMLImageElement, most = WET.length - 1): HTMLCanvasElement {
    let m = this.wets.get(im); if (m) return m; const g = sheet(im.width, im.height); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height), p = d.data, ramp = WET.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255, c = ramp[Math.min(most, l < .045 ? 0 : l < .1 ? 1 : l < .17 ? 2 : l < .27 ? 3 : l < .4 ? 4 : l < .54 ? 5 : l < .7 ? 6 : l < .86 ? 7 : 8)]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
    g.putImageData(d, 0, 0); this.wets.set(im, m = g.canvas as HTMLCanvasElement); return m;
  }
  /** Whatever happens there happens in the water. */
  wet(w: World, x: number, y: number) { return this.rules(w).swim.top(x, FEET - y + 2) !== null; }
  protected get sheet(): HTMLImageElement { const im = this.v.img[TINT.name]; return this.drenched ? this.soak(im) as unknown as HTMLImageElement : im; }
  /** The waters that are in the picture: each part of a room that stands in one, in the measure of the street. */
  private waters(w: World): { x: number; y: number; w: number; h: number; pool: number }[] {
    const r = this.rules(w), l: { x: number; y: number; w: number; h: number; pool: number }[] = []; for (const q of ROOMS) { if (q.pool < 0) continue; const x0 = Math.max(-40, Math.round(q.x0 * CELL - w.cam)), x1 = Math.min(W + 40, Math.round(q.x1 * CELL - w.cam)), y = FEET - Math.min(q.top * CELL, Math.round(r.pools[q.pool].top)), low = FEET - q.low * CELL; if (x1 > x0 && low > y && y + this.up < H && low + this.up > 0) l.push({ x: x0, y, w: x1 - x0, h: low - y, pool: q.pool }); } return l;
  }
  /** Paints something once more as it is under water, wherever there is some. */
  private drowned(w: World, c: CanvasRenderingContext2D, paint: () => void) { this.drenched = true; for (const q of this.waters(w)) this.within(c, { n: 0, ...q }, paint); this.drenched = false; }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { const u = x / CELL, v = (y + 6) / CELL, n = Math.max(0, ROOMS.findIndex(r => u >= r.x0 && u < r.x1 && v >= r.low - .6 && v < r.top + .6)); return n + (this.soaked && y + 30 < this.soaked(x, y) ? N : 0); }
  private soaked: ((x: number, y: number) => number) | null = null;
  protected falls(n: number) { return [ROOMS[n % N].name, -.35, .95] as const; }
  protected open(w: World): Part[] {
    const r = this.rules(w), up = r.land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x * CELL - w.cam))), Y = (at: number) => Math.max(0, Math.min(H, Math.round(FEET + up - at))), l: Part[] = [];
    ROOMS.forEach((q, n) => { const x = X(q.x0), k = X(q.x1) - x; if (k <= 0) return; const top = Y(q.top * CELL), low = Y(q.low * CELL), skin = q.pool < 0 ? low : Math.max(top, Math.min(low, Y(r.pools[q.pool].top))); if (skin > top) l.push({ n, x, y: top, w: k, h: skin - top }); if (low > skin) l.push({ n: n + N, x, y: skin, w: k, h: low - skin }); }); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const r = ROOMS[n % N], im = this.v.img[r.name], k = im.width / FINE, tall = im.height / FINE, l: [string, number, number][] = [];
    if (!r.wall) return [[r.name, Math.round((W - k) / 2 - (cam + W / 2 - (r.x0 + r.x1) / 2 * CELL) * FAR.by), Math.round((H - tall) / 2 + (high - (r.low + r.top) / 2 * CELL + 82) * FAR.rises)]];
    for (const [floor, from] of r.wall) { const y = Math.round(FEET + high - floor * CELL) - tall; if (y > H || y + tall < 0) continue; for (let x = Math.round(from * CELL - cam); x < W; x += k) if (x + k > 0) l.push([r.name, x, y]); } return l;
  }
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) {
    c.fillStyle = n < N ? TINT.dark : WET[0]; c.fillRect(0, 0, W, H); for (const [name, x, y] of this.lies(n, cam, high)) { const im = this.v.img[name]; c.drawImage(n < N ? im : this.soak(im, FAINT), x, y, im.width / FINE, im.height / FINE); }
  }
  far(w: World) {
    this.soaked ??= (x, y) => this.rules(this.of ?? w).swim.top(x, y + 4) ?? -9999; this.of = w; super.far(w); const c = this.v.g, r = this.rules(w), up = Math.round(r.land.high);
    for (const p of this.open(w)) { if (p.n < N) continue; const q = ROOMS[p.n - N], top = Math.round(FEET + up - r.pools[q.pool].top); this.within(c, p, () => this.sinks(c, w.cam, top, q.pool)); }
  }
  private of: World | null = null;
  /** Under the skin: the light in it, and the dark under that. */
  private sinks(c: CanvasRenderingContext2D, cam: number, top: number, pool: number) {
    if (!this.rays.length) this.rays = RAYS.map(([, , wide, long], i) => this.ray(wide, long, i)); this.deep ??= this.dark();
    RAYS.forEach(([x, p], i) => { if (p !== pool) return; const im = this.rays[i], u = Math.round(x * CELL - cam) - (im.width >> 1); if (u > W || u + im.width < 0) return; c.globalAlpha = Math.round((.4 + Math.sin(this.time / 53 + i * 1.9) * .15 + Math.sin(this.time / 31 + i) * .1) * 8) / 8; c.drawImage(im, u, top); }); c.globalAlpha = 1;
    const at = ((Math.round(cam) % W) + W) % W; for (const x of [-at, W - at]) c.drawImage(this.deep, x, top); if (top + DEPTH.tall < H) { c.globalAlpha = DEPTH.most; c.fillStyle = WET[0]; c.fillRect(0, top + DEPTH.tall, W, H); c.globalAlpha = 1; }
  }
  /** One light that falls through the water: strokes of a dry brush beside each other, each as long as its colour lasts. */
  private ray(wide: number, long: number, seed: number) {
    const lean = .34, g = sheet(wide + Math.ceil(long * lean) + 8, long), i = this.v.ink, a = i.color(WET[4]), b = i.color(WET[5]), d = g.createImageData(g.canvas.width, long), p = new Uint32Array(d.data.buffer);
    for (let s = 0; s < wide; s++) { const edge = Math.min(1, Math.min(s, wide - s) / (wide * .3)), own = long * (.35 + grain(s * .21, seed * 7.3) * .8) * (.4 + edge * .6), tone = grain(s * .33, seed * 3.1 + 40); if (tone < .3 + (1 - edge) * .34) continue; for (let y = 0; y < Math.min(long, own); y++) { const k = y / own; if (grain(s * .8, y * .045 + seed) < .2 + k * k * .55) continue; const x = Math.round(s + (long - y) * lean * .0 + y * lean * .6 + (g.canvas.width - wide) * .1); p[y * g.canvas.width + Math.min(g.canvas.width - 1, x)] = tone > .62 && k < .55 ? b : a; } }
    g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement;
  }
  /** The dark further down comes in steps, and no step has a straight edge. */
  private dark() {
    const g = sheet(W, DEPTH.tall), d = g.createImageData(W, DEPTH.tall), p = d.data, turn = (x: number, k: number, s: number) => { const u = x / W; return grain(x * k, s) * (1 - u) + grain((x - W) * k, s) * u; }; // it goes on at its other end
    for (let x = 0; x < W; x++) { const off = turn(x, .021, 5) * 46 + turn(x, .11, 9) * 11, torn = turn(x, .5, 3); for (let y = 0; y < DEPTH.tall; y++) { const v = (y + off - 40) / DEPTH.every, step = Math.floor(v) + (v % 1 > .9 && torn > .55 ? 1 : 0), a = Math.max(0, Math.min(DEPTH.most, step * DEPTH.by)); const i = (y * W + x) * 4; p[i] = 3; p[i + 1] = 8; p[i + 2] = 12; p[i + 3] = Math.round(a * 255); } }
    g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement;
  }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g, r = this.rules(w); this.up = Math.round(r.land.high); const put = (im: HTMLCanvasElement, x: number, y: number) => c.drawImage(this.drenched ? this.soak(im) : im, x, y, im.width, im.height), all = () => { this.stones(w, put); for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip); for (const [x, y, n] of HANGS) this.hangs(c, Math.round(x * CELL - w.cam), FEET - y * CELL - 4, n, x); this.gates(w, c); this.crane(w, c); this.stone(w, c); this.wheel(w, c); this.drain(w, c); };
    all(); this.drowned(w, c, all); this.hearths(w, c); this.stars(w, c); this.lairs(w); this.drowned(w, c, () => this.souls(w, c)); this.bell(w, c, 0); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  /** The great drain in its wall, with the bars it has bent. */
  private drain(w: World, c: CanvasRenderingContext2D) { const b = this.box('drain'), x = Math.round(LAIR.drain - w.cam); if (x > -b[2] && x < W + b[2]) this.put(c, 'drain', x - (b[2] >> 1), FEET - LAIR.floor - LAIR.mouth - (b[3] >> 1)); }
  /** Weed: every row of it goes a little later than the one above, further down further out. */
  private hangs(c: CanvasRenderingContext2D, x: number, y: number, n: string, seed: number) { const b = this.box(n); if (x < -b[2] || x > W + b[2] || y + this.up > H || y + b[3] + this.up < 0) return; for (let v = 0; v < b[3]; v += 3) { const far = Math.round(Math.sin(this.time / 46 + seed - v * .035) * (v / b[3]) ** 1.4 * 5); this.put(c, n, x - (b[2] >> 1) + far, y + v, [0, v, b[2], Math.min(3, b[3] - v)]); } }
  /** Heavy iron that goes up into the stone. */
  private iron(c: CanvasRenderingContext2D, x: number, at: number, h: number, down: number) { if (x < -30 || x > W + 30) return; const b = this.box('door'), high = Math.max(7, Math.round(h * down)), top = FEET - at - h; for (let v = 0; v < high;) { const m = Math.min(high - v, b[3]), from = Math.max(0, b[3] - m - (v ? 14 : 0)); this.put(c, 'door', x - (b[2] >> 1), top + high - v - m, [0, from, b[2], m]); v += m; } }
  private gates(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), X = (x: number) => Math.round(x - w.cam); for (const k of ['foot', 'high', 'out'] as const) { const g = GATES[k]; this.iron(c, X(g.x), g.at, g.h, r.shut[k]); }
    LAIR.bars.forEach((x, i) => { const s = r.eel.shut[i]; if (s > .01) { const top = STANDS.lair + 260, h = top - LAIR.floor - LAIR.clear; this.iron(c, X(x), LAIR.floor + LAIR.clear, h, s); } });
  }
  /** The chain over its wheel under the ceiling, and where its other end is made fast. */
  private crane(w: World, c: CanvasRenderingContext2D) {
    const d = this.rules(w).dome, x = Math.round(CRANE.x - w.cam), tie = Math.round(CRANE.tied.x - w.cam), top = FEET - CRANE.top; if (x < -140 || tie > W + 40) return; const g = this.box('gear'), s = this.box('ring'), hangs = d.state === 'hangs', y = FEET - Math.round(d.y) - DOME.high - 30;
    if (hangs) { this.chain(c, x, y, top, Math.round(d.lean * 60)); this.chain(c, tie, FEET - 44 * CELL - 8, top); } else if (d.t < 50 && d.rested === 0) this.chain(c, x, Math.min(y, top + 200 - d.t * 6), top); for (let k = tie; k < x; k += 3) c.fillStyle = k % 2 ? '#1c2625' : '#0a100f', c.fillRect(k, top - 4 + (k % 9 < 6 ? 0 : 1), 3, 4); for (const u of [x, tie]) this.put(c, 'gear', u - (g[2] >> 1), top - (g[3] >> 1)); this.put(c, 'ring', tie - (s[2] >> 1), FEET - 44 * CELL - s[3] + 3);
  }
  /** What holds the gate at the bottom of the shaft down. */
  private stone(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x = Math.round(STONE.x - w.cam), b = this.box('weight'), foot = FEET - 19 * CELL, roof = FEET - 25 * CELL, k = r.cut < 0 ? 0 : Math.min(1, r.cut / STONE.falls) ** 1.6; if (x < -60 || x > W + 60) return; const y = Math.round(FEET - STONE.y + 6 + (foot - b[3] + 4 - (FEET - STONE.y + 6)) * k); if (r.cut < 0) this.chain(c, x, y + 4, roof); else if (r.cut < 200) this.chain(c, x, roof + 34, roof, Math.sin(r.cut / 9) * 7 * Math.exp(-r.cut / 60)); this.put(c, 'weight', x - (b[2] >> 1), y);
  }
  /** The wheel at the bottom of the chamber. */
  private wheel(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x = Math.round(VALVE.x - w.cam), y = FEET - VALVE.y; if (x < -60 || x > W + 60) return; const b = this.box('valve'); this.valve ??= new Turned(() => this.v.img[TINT.name], b, [b[2] >> 1, b[3] >> 1]); const a = this.valve.at((r.turned * 5.2) % (Math.PI / 2)), im = this.drenched ? this.turnedWet(a.im) : a.im; c.drawImage(im, x - a.x, y - a.y);
  }
  /** Something that turns is a new picture every time: only the last one is kept. */
  private readonly last = new Map<HTMLCanvasElement, HTMLCanvasElement>();
  private turnedWet(im: HTMLCanvasElement) { let m = this.last.get(im); if (m) return m; if (this.last.size > 24) { for (const k of this.last.keys()) this.wets.delete(k); this.last.clear(); } this.last.set(im, m = this.soak(im)); return m; }
  /** The bell with the air in it. `front`: the half of it that is between him and the eye. */
  private bell(w: World, c: CanvasRenderingContext2D, front: 0 | 1) {
    const d = this.rules(w).dome, x = Math.round(d.x - w.cam), y = FEET - Math.round(d.y); if (x < -90 || x > W + 90 || y + this.up < -60 || y + this.up > H + 120) return; const names = ['bellb', 'bell'] as const, b = this.box(names[front]); this.bells ??= names.map(n => { const q = this.box(n); return new Turned(() => this.v.img[TINT.name], q, [q[2] >> 1, 10]); }) as [Turned, Turned];
    const a = this.bells[front].at(d.lean), ox = x - a.x, oy = y - b[3] + 10 - a.y; c.drawImage(a.im, ox, oy); this.drowned(w, c, () => c.drawImage(this.turnedWet(a.im), ox, oy)); if (front && d.state !== 'hangs' && d.state !== 'falls') this.airs(d.x - w.cam, y, d.lean);
  }
  /** The air under it ends in a skin of its own, which trembles. */
  private airs(x: number, y: number, lean: number) { const i = this.v.ink; for (let u = -DOME.half + 7; u <= DOME.half - 7; u++) { const k = grain(u * .3 + this.time * .03, this.time * .02); if (k > .36) i.dot(Math.round(x + u), Math.round(y - 5 + lean * u * .5 + Math.sin(u * .3 + this.time * .07)), i.color(WET[k > .62 ? 8 : 6])); } i.flush(this.v.g); }
  /** A last breath on its way up: no ball but a cap, domed above and torn off flat below, whose skin never holds still. Taken or burst it goes apart into threads that rise. */
  private gasp(x: number, y: number, q: number, t: number, spent: number) {
    const i = this.v.ink, lit = i.color(WET[8]), pale = i.color(WET[7]), dim = i.color(WET[5]);
    if (spent) { if (spent < 12) for (let k = 0; k < 7; k++) { const a = Math.PI * (1.08 + k * .14), far = q * .7 + spent * (1.1 + (k * 7 % 4) * .22), long = Math.max(0, 4 - (spent >> 2)); for (let u = 0; u < long; u++) if ((u + k) % 4 !== 3) i.dot(x + Math.cos(a + u * .06) * (far + u), y + Math.sin(a + u * .06) * (far + u) - spent * .5, u > 1 ? lit : pale); } return; }
    const wide = q * (1 + Math.sin(t / 8) * .08), high = q * (.86 - Math.sin(t / 8) * .08), at = (a: number, r: number) => { const up = Math.sin(a) < 0, w = 1 + (grain(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2 + t * .05) - .5) * .34; return [x + Math.cos(a) * wide * r * w, y + Math.sin(a) * (up ? high : q * .34) * r * w] as const; };
    for (let n = Math.ceil(q * 7), k = 0; k < n; k++) { const a = k / n * Math.PI * 2, g = grain(a * 2.4 + t * .013, t * .021), up = Math.sin(a) < .12; if (g < (up ? .3 : .52)) continue; const [X, Y] = at(a, 1); i.dot(X, Y, up ? g > .5 ? lit : pale : dim); if (up && Math.cos(a) < -.1 && g > .42) { const [U, V] = at(a, .84); i.dot(U, V, pale); } if (up && Math.cos(a) > .5 && g > .56) { const [U, V] = at(a, .8); i.dot(U, V, dim); } }
    for (let k = 0; k < 4; k++) { const [U, V] = at(Math.PI * 1.22 + k * .13, .58); i.dot(U, V, i.color('#e6eddc')); }
    for (let k = 0; k < 5; k++) { const g = (t * .5 + k * 6.3) % 22; i.dot(x + Math.sin(k * 2.4 + t * .06) * (q * .5 - g * .1), y + q * .5 + g, g < 9 ? pale : dim); }
  }
  /** Those in their chains. Where the water has gone from under them they lie on the ground. */
  private souls(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w); for (const q of r.bound.souls) {
      if (q.x < w.cam - 90 || q.x > w.cam + W + 90) continue; const letter = q.who ? 'sb' : 'sa', still = q.state === 'sleeps' || q.state === 'dazed', at = q.state === 'free' ? 3 : still ? (q.t >> 5) % 4 < 2 ? 0 : 1 : 2, f = this.v.frames.sunk[letter + at], sway = still ? Math.round(Math.sin(q.t / 38 + q.id) * 3) : 0, x = Math.round(q.x - w.cam) + sway, y = FEET - Math.round(q.at), low = FEET - q.y; if (y + this.up < -120 || y + this.up > H + 120) continue;
      if (q.state !== 'free') this.chain(c, Math.round(q.x - w.cam), low + 3, y + 5, sway); else if (q.t < 70) this.chain(c, Math.round(q.x - w.cam), low + 3, Math.min(low, FEET - q.y - q.long + q.t * q.t * .05), Math.round(Math.sin(q.t / 6) * 5));
      const lay = Math.max(0, Math.min(1, 1 - (q.at - q.y) / 26)), key = letter + at, fades = q.state === 'free' ? Math.max(0, Math.min(1, (190 - q.t) / 90)) : 1; c.globalAlpha = Math.ceil(fades * 5) / 5;
      let t = this.laid.get(key); if (!t) this.laid.set(key, t = new Turned(() => this.v.img.sunk, f as unknown as readonly [number, number, number, number], [f[4] / FINE, f[5] / FINE], FINE)); const a = t.at(lay * 1.42 * (q.id & 1 ? 1 : -1)); if (at === 2 && q.face > 0) { c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(this.turnedWet(a.im), -a.x, -a.y); c.restore(); } else c.drawImage(this.turnedWet(a.im), x - a.x, y - a.y); c.globalAlpha = 1;
    }
  }
  /** Where that thing lives: its face in the drain, or its body on its way. */
  private lairs(w: World) { const r = this.rules(w), e = r.eel, line = FEET - LAIR.floor; if (e.x < -500) return; if (/^(peers|sucks|snaps|gasps)$/.test(e.state)) this.serpent.face(w, e, LAIR.drain - w.cam, line - LAIR.mouth); else if (/^(rushes|hangs|tears|held)$/.test(e.state)) this.serpent.body(w, e, line, e.far); }

  /* ---------- the light on somebody ---------- */
  lamps(a: Actor): Lit[] | null { const l = super.lamps(a), s = this.lit.get(a.id); if (!l || !s || s.n < N) return l; return [...l.map(q => ({ ...q, color: q.color === TINT.fire ? q.color : q.side ? WET[7] : WET[6], ...(q.edge ? { edge: WET[5] } : {}) })), { color: WET[4], side: 0, a: .6, fills: .6 }]; }
  /** How somebody lies in the water, 0: upright. */
  leans(w: World, a: Actor) { const s = this.rules(w).swim; return a === w.hero && s.on ? s.lean : 0; }

  /* ---------- one tick ---------- */
  private blow(x: number, at: number, n: number, wide = 6, big = 2.4) { for (let i = 0; i < n && this.bubbles.length < 240; i++) this.bubbles.push({ x: x + (Math.random() - .5) * wide, at: at + (Math.random() - .5) * wide, r: .6 + Math.random() ** 2 * big, t: Math.random() * 20, seed: Math.random() * 99 }); }
  tick(w: World) {
    super.tick(w); const r = this.rules(w), h = w.hero, s = r.swim, e = r.eel, y = h.at! + h.y + 28; this.mote += .1;
    this.bubbles = this.bubbles.filter(b => { b.t++; b.at += .45 + b.r * .22; b.x += Math.sin(b.t * .11 + b.seed) * .32; if (e.state === 'sucks') b.x += (LAIR.drain - b.x) * .012; const top = s.top(b.x, b.at); return top !== null && b.at < top - 2 && b.t < 700 && !r.dome.airs(b.x, b.at) && r.land.cell(Math.floor(b.x / CELL), Math.floor(b.at / CELL)) !== '#'; });
    if (s.on) {
      if (h.hp > 0 && !s.breathes && --this.breath <= 0) { const full = s.air / AIR.most; if (s.air > 0) this.blow(h.x + h.face * 22 * Math.cos(s.lean), y + 6 + 20 * Math.sin(s.lean), 1 + Math.round(full * 4), 5, 1 + full * 1.6); this.breath = s.air > 0 ? 34 + full * 26 : 90; }
      if (h.move === 'kicks' && this.time % 2 === 0) this.blow(h.x - h.face * 20, y - 4, 1, 9, 1.4); if (s.held && this.time % 5 === 0) this.blow(h.x, y, 1);
    }
    if (e.x > -500 && e.state === 'rushes' && !e.far) for (let i = 0; i < 2; i++) { const n = Math.random() * Serpent.long | 0; this.blow(e.x - e.dir * n * 8, LAIR.floor + e.high(n) + e.thick(n) * .7, 1, 10, 1.6); }
    if (e.state === 'aims' && !e.far) { const x = w.cam + (e.dir > 0 ? 0 : W), k = Math.min(1, e.t / 60); for (let i = 0; i < 3; i++) this.v.bit(x + e.dir * Math.random() * 60, FEET - LAIR.floor - 20 - Math.random() * 230, e.dir * (1.5 + Math.random() * 4.5 * k), (Math.random() - .5) * .8, 26 + Math.random() * 26, [WET[5], WET[4], WET[6]][i], 0); }
    if (e.state === 'sucks') for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2, q = 90 + Math.random() * 190, x = Math.cos(a) * q, v = Math.sin(a) * q * .6; this.v.bit(LAIR.drain + x, FEET - LAIR.floor - LAIR.mouth + v, -x / 26, -v / 26, 24, [WET[7], WET[5], WET[8]][i % 3], 0); }
    for (const b of r.bound.breaths) if (!b.spent && this.time % 14 === 0) this.blow(b.x, b.y + 6, 1, 9, .8); for (const q of r.bound.souls) if (q.state === 'free' && q.t > 70 && q.t % 3 === 0) this.v.bit(q.x + (Math.random() - .5) * 26, FEET - q.at - Math.random() * 60, (Math.random() - .5) * .3, -.4 - Math.random() * .5, 60, [WET[8], WET[7], WET[8]][q.t % 9 / 3 | 0], -.003);
    if (r.dome.state === 'sinks' && this.time % 3 === 0) this.blow(r.dome.x + (Math.random() - .5) * 44, r.dome.y - 2, 1, 6, 2.6); else if (r.dome.state === 'rests' && this.time % 60 === 0) this.blow(r.dome.x + 20, r.dome.y + 4, 1, 4, 1.4);
    // the chamber runs out: it falls from every ledge, and draws a hole over the drain
    const p = r.pools[2]; if (p.top < STANDS.full - 4 && Math.abs(LOCK.x0 * CELL + 280 - w.cam - W / 2) < 640) for (let k = r.runs ? 5 : 2; k--;) { const cx = LOCK.x0 + Math.random() * 28 | 0, top = p.top / CELL, cy = Math.ceil(top + 1 + Math.random() * 14); if (cy < 60 && /[#=]/.test(r.land.cell(cx, cy)) && r.land.cell(cx, cy - 1) === ' ') this.v.bit((cx + Math.random()) * CELL, FEET - cy * CELL + (r.land.cell(cx, cy) === '=' ? 6 : 1), 0, .4, 70, k % 2 ? '#9fb8ac' : '#526a64', .1); }
  }
  /** What can happen in the water. */
  react(b: Beat, w: World) {
    super.react(b, w); const v = this.v, r = this.rules(w), h = w.hero, y = h.at! + h.y + 28;
    if (b.k === 'cue') { const x = b.x ?? h.x;
      if (b.name === 'seahurt') { this.blow(h.x, y, 16, 20, 3.2); v.gore.cloud('blood', h.x, FEET - y, 60); } if (b.name === 'seachoke' || b.name === 'seaplunge' && Math.abs(x - h.x) < 4) this.blow(h.x, y - 10, b.name === 'seaplunge' ? 50 : 26, b.name === 'seaplunge' ? 40 : 24, 3); if (b.name === 'seadart') this.blow(h.x - h.face * 14, y, 7, 14, 1.8); if (b.name === 'seacut') this.blow(h.x + h.face * 34, y, 5, 40, 1.6);
      if (b.name === 'seaair') this.blow(x, y - 8, 14, 30, 1.8); if (b.name === 'seabreath') this.blow(x, y - 10, 10, 20, 2); if ((b.name === 'eelbite' || b.name === 'eelcry') && r.eel.x > -500) { const e = r.eel, ex = e.x + e.dir * 40; this.blow(ex, LAIR.floor + e.y, 14, 40, 3); if (b.name === 'eelcry') v.howl(ex, FEET - LAIR.floor - e.y, 3, 'sea', 16); }
      if (b.name === 'eelhurt') v.gore.cloud('blood', h.x + h.face * 34, FEET - LAIR.floor - r.eel.y, 70); return; }
    if (b.k !== 'own') return; const at = FEET + b.z;
    if (b.what === 'splash') { v.flares.add('crown', b.x, at + 3, Math.min(4, b.n + 1) as Size, 'tide'); for (const s of [-1, 1] as const) v.flares.add('wash', b.x + s * (6 + b.n * 4), at + 2, Math.min(3, b.n + 1) as Size, 'tide', s); v.spray(b.x, at, 6 + b.n * 8, TINT.drops, 0, at + 6); this.blow(b.x, -b.z - 14, 6 + b.n * 7, 14 + b.n * 9, 2.6); }
    if (b.what === 'rings') { this.blow(b.x, -b.z + 24, 10, 40, 2); v.howl(b.x, at - 24, 2, 'sea', 14); v.flares.add('clash', b.x - h.face * 24, at - 26, 2, 'cold', 1, 0, false, [b.x, h.face]); }
    if (b.what === 'silt') { for (let k = 0; k < 6 * b.n; k++) v.puff(b.x + (Math.random() - .5) * 60, at - 3 - Math.random() * 5, 40 + Math.random() * 40, 8 + Math.random() * 10, 'tide', 0, (Math.random() - .5) * 1.1, -.1 - Math.random() * .2); this.blow(b.x, -b.z + 6, 12, 60, 2.6); }
    if (b.what === 'valve') { this.blow(b.x, -b.z, 10, 30, 2); v.flares.add('clash', b.x - h.face * 12, at, 3, 'cold', 1, 0, false, [b.x, h.face]); v.spray(b.x, at, 10, STEEL, -h.face, at + 40); }
  }

  /* ---------- over him ---------- */
  over(w: World) {
    const c = this.v.g, i = this.v.ink, r = this.rules(w), t = this.time; this.bell(w, c, 1);
    for (const q of this.waters(w)) { // the skin, wherever there is air over it, and what of the light runs along under it
      const top = Math.round(r.pools[q.pool].top); if (FEET - top !== q.y) continue; const cy = Math.floor(top / CELL); for (let x = Math.max(0, q.x); x < Math.min(W, q.x + q.w); x++) {
        const X = x + Math.round(w.cam); if (r.land.cell(Math.floor(X / CELL), cy) === '#') continue; const k = grain(X * .07 + t * .011, t * .017), n = grain(X * .31 - t * .02, 8 + t * .01), lift = Math.sin(X * .045 + t * .04) + Math.sin(X * .11 - t * .027) > 1.1 ? 1 : 0;
        if (k > .3) i.dot(x, q.y - lift, i.color(k > .64 ? '#e6eddc' : k > .48 ? WET[7] : WET[6])); else i.dot(x, q.y, i.color(WET[4])); if (n > .5) i.dot(x, q.y + 1 - lift, i.color(WET[n > .72 ? 6 : 4])); if (grain(X * .16 + t * .009, 31) > .6) i.dot(x, q.y + 4, i.color(WET[5])); if (grain(X * .13 - t * .007, 57) > .66) i.dot(x, q.y + 9, i.color(WET[4])); if (k > .7) i.dot(x, q.y - 3, i.color('#263331'));
      } }
    for (const b of r.bound.breaths) this.gasp(b.x - w.cam + Math.sin(b.t / 17) * 2, FEET - b.y, Math.min(11, 4 + b.t * .35), b.t, b.spent);
    for (const b of this.bubbles) { const x = b.x - w.cam, y = FEET - b.at; if (x < -6 || x > W + 6) continue; if (b.r < 1.1) i.dot(x, y, i.color(WET[7])); else for (let k = 0, n = Math.ceil(b.r * 4); k <= n; k++) { const a = Math.PI * (1.02 + k / n * .9 + Math.sin(b.t * .13 + b.seed) * .06); if ((k + (b.seed * 7 | 0) + (b.t >> 4)) % 5 === 4) continue; i.dot(x + Math.cos(a) * b.r, y + Math.sin(a) * b.r * .8, i.color(WET[k < n * .55 ? 8 : 6])); } }
    for (let k = 0; k < 60; k++) { const near = .8 + (k % 5) * .1, x = ((grain(k * 3.7, 1.3) * 1900 + Math.sin(this.mote * .3 + k) * 9 - w.cam * near) % W + W) % W, y = ((grain(1.9, k * 2.9) * 1300 + this.mote * near + Math.sin(this.mote * .2 + k * 2) * 6 + this.up * near) % H + H) % H - this.up; if (r.swim.top(x + w.cam, FEET - y) !== null && r.land.cell(Math.floor((x + w.cam) / CELL), Math.floor((FEET - y) / CELL)) !== '#') i.dot(x, y, i.color(WET[k % 4 ? 4 : 5])); }
    i.flush(c);
  }
  private readonly pressed = [0, 0, 0];
  /** The key for his blade beside whatever he can cut or strike here. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w), y = h.at! + h.y + 30; if (w.scene || h.hp <= 0) return null; const near = (x: number, at: number, far = 60) => Math.abs(h.x - x) < far && Math.abs(y - at) < 60, all = [r.dome.state === 'hangs' && near(CRANE.tied.x, CRANE.tied.y), r.cut < 0 && near(STONE.x, STONE.y), !r.runs && r.pools[2].top > STANDS.full - 40 && near(VALVE.x, VALVE.y)];
    let on = r.swim.held; all.forEach((q, i) => { this.pressed[i] = q ? this.pressed[i] + 1 : 0; if (q && this.pressed[i] > 24 && this.pressed[i] < 540) on = true; }); return on ? { keys: ['blade'], now: true } : null;
  }
  front(w: World) { const c = this.v.g, r = this.rules(w); if (r.part === 'lair') return; for (const [x, name, seen] of NEAR) { const b = this.box(name), at = Math.round(x - w.cam * 1.32 + 400); if (at > -b[2] && at < W) this.put(c, name, at, seen < 0 ? -b[3] - seen : H - seen); } }
}
