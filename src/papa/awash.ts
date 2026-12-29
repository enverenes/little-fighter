// What the drowned town looks like (tideway.ts): roofs and upper windows in pale fog, and everything once more on its head in the black water. The only colour in it is what burns.
// The water is a mirror as long as he is over it. When he goes under it the mirror goes, and one sees how far down the houses reach.
// The lanterns are all alike, and that is the point: the last one is cut out of the drawing of the thing it hangs on.
import { facing } from './angler';
import type { Lit } from './dress';
import type { Size } from './flare';
import { LIGHTS } from './gullet';
import { DEEP as MIRROR, FINE, grain } from './ink';
import { rattles } from './kick';
import { CELL } from './land';
import { Lantern } from './lantern';
import { FEET, H, Scape, sheet, W, type Part, type Pool, type Tint } from './scape';
import { RAFT } from './skiff';
import { ARENA, GATE, HEARTHS, HOUSE, LURE, POSTS, SEA, SHORE, STARS, WINCH, type Tideway } from './tideway';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** The colours there: fog, wet wood, wet stone. And those under water. */
const TINT: Tint = {
  name: 'tideway', dark: '#0b0c10', shade: 'rgba(11,12,16,.5)', chip: ['#2d333d', '#a2abb0'], grit: ['#869199', '#535d68', '#2d333d'], dirt: ['#bcc3c5', '#6b7680', '#2d333d'], wood: ['#86827c', '#4b4b4e', '#23242a'], drops: ['#f4f2ea', '#a2abb0'],
  air: [230, 234, 232], dust: ['#f4f2ea', '#bcc3c5'], hue: ['#d3d7d6', '#d3d7d6', '#d3d7d6', '#a0b1b2'], sky: '#bcc3c5', rim: '#f4f2ea', fire: '#ffa850',
  sea: ['#14161c', 'rgba(14,16,20,.8)', '#f4f2ea', '#869199', '#535d68', '#2d333d'], skin: ['rgba(11,12,16,.45)', '#f4f2ea', '#a2abb0', '#3e4651', '#bcc3c5', '#6b7680'],
};
const WET = ['#05070a', '#0c1117', '#151d25', '#212d36', '#33434d', '#4d616a', '#71868c', '#a0b1b2', '#d8e0dc'] as const, FOAM = ['#f4f2ea', '#d3d7d6', '#a2abb0', '#6b7680'], SPLIT = ['#aca69c', '#656462', '#35363b', '#d3d7d6'];
const TOWN = 'tideway-far', MIST = 'tideway-mist', LOFT = 'tideway-loft', UNDER = 'tideway-under', ROW = 'tideway-row';
/** The last wall of the town. Behind it there is only fog. And the room of the winch. In fields. */
const ARCH = 180, ROOM = { x0: 101, x1: 108, y0: 25, y1: 30 } as const;
/** In which row of the painting the water of the town, and of the open sea, begins. How much the backdrops and the row of roofs before them move. */
const LINES = { [TOWN]: 322, [MIST]: 302 } as Readonly<Record<string, number>>, BY = { far: .03, mist: .04, row: .42 } as const;
/** The fronts of the houses: which, from where, where their roof begins, and where they stand on a beam over the water instead of in it. In fields. */
const FRONTS: readonly (readonly [name: string, x: number, wide: number, top: number, low?: number])[] = [['front0', 33, 9, 18], ['front1', 57, 9, 20], ['front2', 156, 7, 17], ['front1', 100, 8, 24, 14], ['front2', 177, 6, 34, 16]];
/** What only stands there: on which side of the water line, and in what. */
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['rubble', -13.4, 12], ['rubble', 274, 12, true], ['boat', 27.4, 9.4], ['boat', 116.2, 9.2, true], ['boat', 172.4, 9.5], ['cask', -11, 12], ['crate', -8.6, 12], ['cock', 40.4, 18], ['cock', 58.2, 20, true], ['cock', 161.6, 17], ['heap', 268.6, 12], ['cask', 97.6, 25], ['crate', 107, 25, true]];
/** Close to the eye, nearly black: chimneys and torn washing that go by under him. From where, which, and how much of it can be seen. */
const NEAR: readonly (readonly [x: number, name: string, seen: number])[] = [[-200, 'near0', 82], [700, 'near1', 100], [1500, 'near2', 74], [2300, 'near0', 70], [3000, 'near1', 92], [3800, 'near2', 66]];
/** In the drawing of the raft his feet are in this row. How far from a pole its lantern hangs. How far the light of one reaches. */
/** In the drawing of the leaning house its eaves are in this row: there he walks when it lies. */
const EAVE = 141;
const DECK = 8, ARM = 42, SHINES = 150;
/** So fast the mirror goes when he dives. */
const DIVES = .09;
interface Wisp { x: number; y: number; long: number; high: number; v: number; seed: number }

const HAZE = { wide: 92, high: 58 } as const;
/** One of four ways the strands lie. `adds`: what the light puts on top, else what it takes out of the grey. */
const hazeOf = (n: number, adds: boolean) => {
  const g = document.createElement('canvas'); g.width = HAZE.wide * 2; g.height = HAZE.high * 2; const c = g.getContext('2d')!, d = c.createImageData(g.width, g.height);
  for (let y = 0; y < g.height; y++) for (let x = 0; x < g.width; x++) { const e = Math.hypot((x - HAZE.wide) / HAZE.wide, (y - HAZE.high) / HAZE.high), t = 1 - e + (grain(x * .045 + n * .35, y * .19 + n * 3) - .5) * .8 * Math.min(1, e * 2.2), s = e >= 1 ? 0 : Math.ceil(Math.max(0, Math.min(1, t)) * 5 - .6) / 5; if (s <= 0) continue; d.data.set(adds ? [Math.round(56 * s * s), Math.round(26 * s * s), 0, 255] : [255, Math.round(255 - 36 * s), Math.round(255 - 88 * s), 255], (y * g.width + x) * 4); }
  c.putImageData(d, 0, 0); return g;
};

export class Awash extends Scape<Tideway> {
  private readonly lantern = new Lantern(this.v); /** How much one sees of what is under the water, 0 to 1. */ private dive = 0; private drenched = false; private readonly wets = new Map<CanvasImageSource, HTMLCanvasElement>(); private bubbles: { x: number; at: number; r: number; t: number; seed: number }[] = [];
  private readonly wisps: Wisp[] = Array.from({ length: 12 }, (_, k) => ({ x: grain(k * 3.7, 1) * 1500, y: SEA + 3 + (k % 4) * 9 + grain(k, 7) * 20, long: 130 + grain(k * 1.9, 4) * 220, high: 5 + grain(k, 9) * 13, v: .05 + (k % 5) * .035, seed: k * 13.7 })); private night = sheet(W, H); private spots: HTMLCanvasElement[] = [];
  constructor(v: View) { super(v, { rooms: [], sea: -999, gaps: [], pools: [], rings: [], rotten: [], whole: () => true, fills: true, stars: STARS, hearths: HEARTHS, tops: (_, cy) => cy >= 16 && cy < 24 ? 'tiles' : undefined, own: (cx, cy) => FRONTS.some(([, x, wide, top, low = 0]) => cx >= x && cx < x + wide && cy < top && cy >= low) }, TINT); }
  fresh() { super.fresh(); this.bubbles = []; this.dive = 0; }

  /* ---------- under water ---------- */
  /** A picture once more in the colours of the water. */
  private soak(im: HTMLCanvasElement | HTMLImageElement): HTMLCanvasElement {
    let m = this.wets.get(im); if (m) return m; const g = sheet(im.width, im.height); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height), p = d.data, ramp = WET.map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255, c = ramp[l < .05 ? 0 : l < .11 ? 1 : l < .19 ? 2 : l < .3 ? 3 : l < .44 ? 4 : l < .6 ? 5 : l < .76 ? 6 : l < .9 ? 7 : 8]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; }
    g.putImageData(d, 0, 0); this.wets.set(im, m = g.canvas as HTMLCanvasElement); return m;
  }
  protected get sheet(): HTMLImageElement { const im = this.v.img[TINT.name]; return this.drenched ? this.soak(im) as unknown as HTMLImageElement : im; }
  wet(w: World, x: number, y: number) { return this.rules(w).swim.top(x, FEET - y + 2) !== null; }
  /** The mirror: from quay to quay, and as high as there is room under it. */
  pool(w: World): Pool | null {
    if (this.dive >= 1) return null; const x0 = Math.max(0, Math.round(-w.cam) + 5), x1 = Math.min(W, Math.round(SHORE - w.cam) - 5), y = FEET - SEA, high = Math.min(MIRROR - 1, H - y - this.up); if (x1 <= x0 || high <= 0) return null;
    return { x0, x1, parts: [[x0, x1]], ends: [], y, high, dark: 1.5, tone: '11,12,16', sky: [1, y + this.up], thin: 1 - Math.round(this.dive * 5) / 5 };
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { const u = x / CELL, v = y / CELL; return u > ROOM.x0 - 1 && u < ROOM.x1 + 1 && v > ROOM.y0 - 1 && v < ROOM.y1 + 1 ? 2 : this.dive > .5 && y < SEA - 12 ? 3 : u < ARCH ? 0 : 1; }
  protected moon(n: number) { return n < 2 ? { x: n ? 330 : 380, a: .62 } : undefined; }
  protected falls(n: number) { return n === 2 ? [LOFT, -.35, .95] as const : n === 3 ? [UNDER, -.2, .98] as const : undefined; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x * CELL - w.cam))), Y = (y: number) => Math.max(0, Math.min(H, Math.round(FEET + up - y * CELL))), l: Part[] = [], add = (n: number, x0: number, x1: number, top: number, low: number) => { if (x1 > x0 && low > top) l.push({ n, x: x0, y: top, w: x1 - x0, h: low - top }); };
    add(0, 0, X(ARCH), 0, H); add(1, X(ARCH), W, 0, H); add(2, X(ROOM.x0), X(ROOM.x1), Y(ROOM.y1), Y(ROOM.y0)); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    if (!n && cam + W / 2 > ROOM.x0 * CELL && !this.v.img[TOWN + '+']) { const a = this.v.img[TOWN], g = document.createElement('canvas'); g.width = a.width; g.height = a.height; const q = g.getContext('2d')!; q.translate(a.width, 0); q.scale(-1, 1); q.drawImage(a, 0, 0); (this.v.img as Record<string, CanvasImageSource>)[TOWN + '+'] = g; } // behind the wall one looks up the street from its other end
    const name = !n && cam + W / 2 > ROOM.x0 * CELL ? TOWN + '+' : [TOWN, MIST, LOFT, UNDER][n], im = this.v.img[name], k = im.width / FINE, tall = im.height / FINE, line = Math.round(FEET + 206 - SEA) - (LINES[[TOWN, MIST][n]] ?? 0);
    if (n === 2) return [[name, Math.round(104.5 * CELL - cam - k / 2), Math.round(FEET + high - ROOM.y0 * CELL) - tall + 60]]; if (n === 3) { const l: [string, number, number][] = [], y = Math.round(FEET + high - SEA) - 30; for (let x = -Math.round((((cam + 400) * .5) % k + k) % k); x < W; x += k) l.push([name, x, y]); return l; }
    return [[name, Math.max(W - k, Math.min(0, Math.round((W - k) / 2 - (cam - (n ? 4400 : 1700)) * (n ? BY.mist : BY.far)))), line + Math.round((high - 206) * (high > 206 ? .3 : .85))]];
  }
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) {
    if (n === 2) { c.fillStyle = TINT.dark; c.fillRect(0, 0, W, H); } super.back(c, n, cam, high); if (n) return;
    // the roofs across the street
    const im = this.v.img[ROW], k = im.width / FINE, tall = im.height / FINE, y = Math.round(FEET + 206 - SEA + (high - 206) * .7) - tall + 1, x0 = Math.floor(cam * BY.row / k) - 1; for (let i = x0; i * k - cam * BY.row < W; i++) { const x = Math.round(i * k - cam * BY.row); if (x + k < 0) continue; c.save(); c.translate(x, y); if (i & 1) { c.translate(k, 0); c.scale(-1, 1); } c.drawImage(im, 0, 0, k, tall); c.restore(); }
  }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.stands(w, c); if (this.dive > 0) this.sunk(w, c);
    if (this.rules(w).part === 'bait') this.looms(w, c); this.hearths(w, c); this.stars(w, c); this.raft(w, c); this.beast(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** Stone and wood, over the water or under it. */
  private stands(w: World, c: CanvasRenderingContext2D) {
    this.poles(w, c); this.fronts(w, c); this.stacks(w, c); this.stones(w, (im, x, y) => c.drawImage(this.drenched ? this.soak(im) : im, x, y, im.width, im.height)); this.house(w, c); this.gate(w, c); this.winch(w, c); for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip);
  }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  /** Something as long as it has to be, out of one piece. */
  private long(c: CanvasRenderingContext2D, n: string, x: number, top: number, low: number) { const b = this.box(n); for (let y = top; y < low; y += b[3]) this.put(c, n, x, y, [0, 0, b[2], Math.min(b[3], low - y)]); }
  private fronts(w: World, c: CanvasRenderingContext2D) {
    for (const [n, x, wide, top, low] of FRONTS) {
      const u = Math.round(x * CELL - w.cam), b = this.box(n), at = u + ((wide * CELL - b[2]) >> 1), y = FEET - top * CELL; if (u > W || at + b[2] < 0) continue; if (low) { const foot = FEET - low * CELL; this.put(c, n, at, y, [0, b[3] - Math.min(b[3], foot - y), b[2], Math.min(b[3], foot - y)]); this.put(c, 'raft', at - 4, foot - 9, [16, 20, b[2] + 8, 18]); continue; }
      this.put(c, n, at, y); if (this.drenched) for (let v = y + b[3]; v < FEET; v += 120) this.put(c, n, at, v, [0, b[3] - 124, b[2], 120]);
    }
  }
  /** Whether a lantern still burns: out there in the fog they go out behind him. */
/** What a lantern makes of the fog round it: no disc, but torn strands of it that have taken on the colour of the flame. */
  private mists(c: CanvasRenderingContext2D, x: number, y: number, n: number, k: number) {
    if (!this.hazes.length) this.hazes = [0, 1, 2, 3].map(i => [hazeOf(i, false), hazeOf(i, true)] as const); const [dims, lifts] = this.hazes[((this.time >> 4) + n) & 3], u = Math.round(x) - HAZE.wide, v = Math.round(y) - HAZE.high;
    c.save(); c.globalAlpha = k; c.globalCompositeOperation = 'multiply'; c.drawImage(dims, u, v); c.globalCompositeOperation = 'lighter'; c.drawImage(lifts, u, v); c.restore();
  }
  private hazes: (readonly [HTMLCanvasElement, HTMLCanvasElement])[] = [];
  private burns(w: World, i: number) { const r = this.rules(w); return i < 11 || r.part === 'way' && r.skiff.mid < POSTS[i][0] * CELL + 90; }
  private poles(w: World, c: CanvasRenderingContext2D) {
    const b = this.box('pole'), a = this.box('arm'); for (const [i, [x, y]] of POSTS.entries()) { const u = Math.round(x * CELL - w.cam), v = FEET - Math.round(y * CELL); if (u < -80 || u > W + 80) continue; const px = u - ARM - (b[2] >> 1); this.long(c, 'pole', px, v - 40, FEET); this.put(c, 'arm', px + b[2] - 2, v - 13 - a[3]); if (!this.drenched) this.lamp(c, u, v, this.burns(w, i), i); else this.piece(c, 'foot', px + (b[2] >> 1), FEET, !!(i & 1)); }
  }
  /** One lantern. The dot at x, y is the middle of its glass. */
  private lamp(c: CanvasRenderingContext2D, x: number, y: number, burns: boolean, n: number) {
    const b = this.box('lamp'), k = .82 + Math.sin(this.time / 7 + n * 2) * .05 + Math.sin(this.time / 2.7 + n) * .03; if (burns) this.mists(c, x, y, n, k); this.put(c, burns ? 'lamp' : 'lamp0', x - (b[2] >> 1), y - 20); if (burns) this.v.warmth(x, y, 15, k);
  }
  private stacks(w: World, c: CanvasRenderingContext2D) { const b = this.box('stack'); for (const q of this.rules(w).stacks) { const x = Math.round(q.x - w.cam), gone = q.gone < 0 ? 0 : Math.min(1, q.gone / 34); if (x < -60 || x > W + 60) continue; const y = FEET - ARENA.top + Math.round(gone * gone * 96); this.long(c, 'stack', x - (b[2] >> 1), y, y + b[3]); if (this.drenched) this.long(c, 'stack', x - (b[2] >> 1), y + 40, FEET); } }
  /** The house that has come to lie over the way, and what still holds it. */
  private house(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), s = r.land.slab('house')!, x = Math.round(s.x + s.w / 2 - w.cam), b = this.box('ruin'), y = FEET - Math.round(s.top) - EAVE; if (x < -200 || x > W + 200) return; const t = r.broken < 0 ? 0 : Math.min(1, r.broken / HOUSE.lasts), shakes = r.broken > 0 && r.broken < HOUSE.lasts ? Math.round((grain(this.time * .7, 3) - .5) * 3) : 0, lean = (.07 + t * .05) * (1 - t * .3);
    for (let v = 0; v < b[3]; v += 2) { if (y + v > FEET + 8) break; const off = Math.round((380 - t * (380 - EAVE) - v) * lean) + shakes; this.put(c, 'ruin', x - (b[2] >> 1) - off, y + v, [0, v, b[2], 2]); }
    if (!this.drenched) return; const p = this.box('prop'), u = Math.round(HOUSE.prop.x - w.cam); if (r.broken < 0) { for (let v = 0; v < p[3]; v += 2) this.put(c, 'prop', u - (p[2] >> 1) + Math.round((p[3] - v) * .22) + (r.blows && v < 90 ? r.blows : 0), FEET - 20 - p[3] + v, [0, v, p[2], 2]); for (let k = 0; k < r.blows * 7; k++) this.v.ink.dot(u + 14 + (k % 7) - 3 + (k >> 3), FEET - HOUSE.prop.y + (k % 5) - 2, this.v.ink.color(k % 3 ? '#a0b1b2' : '#05070a')); this.v.ink.flush(c); } else this.piece(c, 'rubble', u, FEET - 20);
  }
  private gate(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), b = this.box('door'), u = Math.round(GATE.x - w.cam); if (u < -30 || u > W + 30) return; const high = Math.max(9, Math.round(GATE.h * r.shut.gate)), top = FEET - GATE.at - GATE.h; for (let v = 0; v < high;) { const m = Math.min(high - v, b[3]); this.put(c, 'door', u - (b[2] >> 1), top + high - v - m, [0, Math.max(0, b[3] - m - (v ? 14 : 0)), b[2], m]); v += m; }
  }
  /** The winch over it. Its rope goes down through the floor, until he has cut it. */
  private winch(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x = Math.round(WINCH.x - w.cam), foot = FEET - 25 * CELL, i = this.v.ink; if (x < -90 || x > W + 90 || this.drenched) return; const y = FEET - WINCH.y, cut = r.rope >= 0, fall = cut ? r.rope * r.rope * .3 : 0; for (let v = y - 90 - (cut ? Math.min(300, r.rope * 5) : 0); v < y - 8; v++) i.dot(x + (v % 6 < 3 ? 0 : 1), v, i.color(v % 6 < 2 ? '#a2abb0' : '#535d68')); for (let v = y + 8 + fall; v < foot + 6; v++) i.dot(x + (v % 6 < 3 ? 0 : 1), v, i.color(v % 6 < 2 ? '#a2abb0' : '#535d68')); i.flush(c); this.piece(c, 'winch', x, foot);
  }
  /** Everything under the skin once more, in its colours, and the dark further down. */
  private sunk(w: World, c: CanvasRenderingContext2D) {
    const top = FEET - SEA, x0 = Math.max(0, Math.round(-w.cam)), x1 = Math.min(W, Math.round(SHORE - w.cam)), high = H - top - this.up; if (high <= 0) return; c.save(); c.beginPath(); c.rect(x0, top, x1 - x0, high); c.clip(); c.globalAlpha = Math.round(this.dive * 5) / 5; for (const [name, x, y] of this.lies(3, w.cam, this.up)) { const im = this.v.img[name]; c.drawImage(im, x, y - this.up, im.width / FINE, im.height / FINE); }
    this.drenched = true; this.stands(w, c); this.drenched = false; c.globalAlpha = 1; if (this.dive > .5) this.fathoms(c, x0, x1, top + 60, Math.round(w.cam)); c.restore();
  }
  /** What the two of them stand on. It leans under them, row by row of dots. */
  private raft(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), s = r.skiff, b = this.box('raft'), x0 = Math.round(s.mid - RAFT.wide / 2 - w.cam), y = FEET - Math.round(s.slab.top) - DECK; if (x0 > W || x0 + b[2] < 0) return; const m = this.box('mast'), tip = (u: number) => Math.round((u - RAFT.wide / 2) * s.lean);
    const at = RAFT.wide / 2 + 6; this.put(c, 'mast', x0 + at - 4 - Math.round(s.lean * 60), y + DECK - m[3] + 3 + tip(at)); if (r.carries) this.lamp(c, x0 + at + 45, y + DECK - 60, true, 31);
    for (let u = 0; u < b[2]; u += 4) { const i = u < RAFT.end ? 0 : u >= RAFT.wide - RAFT.end ? 1 : -1, t = i < 0 ? 0 : s.torn[i as 0 | 1]; if (t > 90) continue; const drift = i ? 1 : -1; this.put(c, 'raft', x0 + u + (t ? drift * Math.round(t * .8) : 0), y + tip(u) + (t ? Math.round(t * t * .014 + (i ? u - 160 : 80 - u) * t * .006) : 0), [u, 0, 4, b[3]]); }
    for (const i of [0, 1] as const) if (s.lost[i]) { const u = i ? RAFT.wide - RAFT.end : RAFT.end, ink = this.v.ink; for (let k = 0; k < 9; k++) { const long = 2 + Math.floor(grain(k * 1.7, i + 3) * 9); for (let n = 0; n < long; n++) ink.dot(x0 + u + (i ? n : -n - 1), y + 10 + k * 3 + tip(u) + (n & 1), ink.color(n > long - 3 ? '#aca69c' : k & 1 ? '#4b4b4e' : '#23242a')); } ink.flush(c); }
  }

  /* ---------- the thing itself ---------- */
  /** First a lantern in the fog like all the others. Then there are two eyes over it. Then all of it is there. */
  private looms(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), a = r.beast.a, x = Math.round(a.x - w.cam), y = FEET + a.z - a.y, pic = this.v.shows(a, w); if (r.seen < 1) { c.globalAlpha = Math.round(Math.max(r.eyes * .22, r.seen) * 6) / 6; this.v.sprite(a.who, pic, x, y, a.face, r.seen > .5 ? '#3e4651' : '#869199'); c.globalAlpha = 1; }
    if (r.eyes > 0 && r.seen < 1) for (const e of [-61, 58]) { const k = Math.round(r.eyes * 4), i = this.v.ink; for (let v = -4; v <= 4; v++) for (let u = -4; u <= 4; u++) if (u * u + v * v < 4 + k * 3 && Math.abs(v) <= k) i.dot(x + e + u, y - 104 + v, i.color(u * u + v * v < 4 ? '#f4f2ea' : '#d3d7d6')); i.flush(c); }
  }
  private beast(w: World, c: CanvasRenderingContext2D) {
    const v = this.v, r = this.rules(w), a = r.beast.a, x = Math.round(a.x - w.cam); if (r.part === 'way' || r.part === 'bait' && r.seen < 1) { const u = Math.round(LURE.x - w.cam); if (u > -60 && u < W + 60) this.lamp(c, u, FEET - LURE.y, true, 77); if (r.part === 'way') return; }
    if (r.part === 'bait' && r.seen < .7 || w.now(a).gone || r.beast.lights.length) return; const pic = v.shows(a, w), [rx, ry] = rattles(a), X = x + rx + v.jolts.x(a), Y = FEET + a.z - a.y + ry;
    c.save(); c.beginPath(); c.rect(-20, -this.up - 60, W + 40, FEET - SEA + this.up + 63); c.clip(); if (r.seen < 1) c.globalAlpha = Math.round(r.seen * 5) / 5; v.standing(a, pic, X, Y, 'tideway', 1); v.welts.light(a, pic, X, Y); v.welts.over(a, w, X, Y); c.restore();
    if (a.move !== 'belly') this.lantern.shines(w, a, X, Y, r.beast.dark, r.beast.wary > 0 ? .35 : 1, (u, v, k) => this.mists(this.v.g, u, v, 5, k));
  }
  /** Three lights lie on the water, and one of them breathes slower than the others. */
  private three(w: World) { const b = this.rules(w).beast; for (const [i, q] of b.lights.entries()) { const x = Math.round(q.x - w.cam), y = FEET - SEA - 9 + Math.round(Math.sin(this.time / (q.its ? 21 : 9) + i * 2) * (q.its ? 3 : 2)), k = Math.min(1, q.t / 20) * (q.t > LIGHTS.lasts - 30 ? .7 + .3 * Math.sin(this.time) : 1); this.v.warmth(x, y, q.its ? 74 : 58, k * .8); this.v.warmth(x, y, 20, k); if (k > .4) this.v.sprite('lurer', 'ia0', x, FEET - SEA + 6, x < W / 2 ? 1 : -1); } }

  /* ---------- the light ---------- */
  /** Everything that burns: where, and how far one sees by it. In the measure of the street. */
  private lamps_(w: World) {
    const r = this.rules(w), l: { x: number; y: number; r: number }[] = []; POSTS.forEach(([x, y], i) => { if (this.burns(w, i)) l.push({ x: x * CELL, y: y * CELL, r: SHINES }); }); const b = r.beast, a = b.a, t = r.part === 'fight' && a.hp > 0 ? this.lantern.at(a, w) : null;
    if (r.part === 'way' || r.part === 'bait') l.push({ x: LURE.x, y: LURE.y, r: SHINES }); if (t && !b.lights.length && a.y > -90) l.push({ x: a.x + a.face * t[0], y: a.at! + a.y + t[1], r: 170 }); for (const q of b.lights) l.push({ x: q.x, y: SEA + 9, r: 96 }); if (r.carries) l.push({ x: r.skiff.mid + 51, y: r.skiff.slab.top + 60, r: SHINES }); for (const q of w.actors) if (q.who === 'lurer' && q.hp > 0) l.push({ x: q.x, y: q.at! + q.y + 12, r: 60 }); return l;
  }
  protected fire(w: World, a: Actor): readonly [number, number] | null { let on = 0, most = 0; for (const q of this.lamps_(w)) { const k = 1 - Math.hypot(a.x - q.x, ((a.at ?? 0) + a.y + 30 - q.y) * .7) / q.r; if (k > most) { most = k; on = Math.min(1, k * 1.5) * (q.x > a.x ? 1 : -1); } } return most > 0 ? [on, most] : null; }
  lamps(a: Actor): Lit[] | null { const l = super.lamps(a), s = this.lit.get(a.id); if (!l || !s || s.n !== 3) return l; return [...l.map(q => ({ ...q, color: q.color === TINT.fire ? q.color : q.side ? WET[7] : WET[6], ...(q.edge ? { edge: WET[5] } : {}) })), { color: WET[4], side: 0, a: .5, fills: .5 }]; }
  leans(w: World, a: Actor) { const s = this.rules(w).swim; return a === w.hero && s.on ? s.lean : 0; }
  /** When it has put out everything there is only what burns itself, and a little around him. */
  light(w: World) {
    const dark = this.rules(w).beast.dark; if (dark > .03) { if (!this.spots.length) this.spots = [40, 64, 90, 120, 160].map(r => spot(r)); const g = this.night, y0 = FEET + this.up; g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.fillStyle = `rgba(6,7,11,${Math.round(dark * 8) / 8 * .9})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; const h = w.hero, all = [...this.lamps_(w).map(q => [q.x, q.y, q.r] as const), [h.x, h.at! + h.y + 30, 70] as const, [this.rules(w).imp.a.x, SEA + 34, 42] as const]; for (const [x, y, r] of all) { const s = this.spots[r < 52 ? 0 : r < 77 ? 1 : r < 105 ? 2 : r < 155 ? 3 : 4]; g.drawImage(s, Math.round(x - w.cam) - (s.width >> 1), Math.round(y0 - y) - (s.height >> 1)); } this.v.g.drawImage(g.canvas, 0, 0, W, H); } super.light(w);
  }

  /* ---------- what moves ---------- */
  private blow(x: number, at: number, n: number, wide = 6, big = 2.4) { for (let i = 0; i < n && this.bubbles.length < 160; i++) this.bubbles.push({ x: x + (Math.random() - .5) * wide, at: at + (Math.random() - .5) * wide, r: .6 + Math.random() ** 2 * big, t: Math.random() * 20, seed: Math.random() * 99 }); }
  tick(w: World) {
    super.tick(w); const r = this.rules(w), s = r.swim, h = w.hero, deep = H - (FEET - SEA) - Math.round(r.land.high) >= MIRROR - 2; this.dive = s.on || deep ? Math.min(1, this.dive + DIVES) : Math.max(0, this.dive - DIVES);
    if (s.on && h.hp > 0 && !s.breathes && this.time % 38 === 0) this.blow(h.x + h.face * 22 * Math.cos(s.lean), h.at! + h.y + 36 + 20 * Math.sin(s.lean), 4, 5, 2.4); this.bubbles = this.bubbles.filter(b => { b.t++; b.at += .5 + b.r * .22; b.x += Math.sin(b.t * .12 + b.seed) * .3; return b.at < SEA - 2 && b.t < 400; });
    const v = this.v, sk = r.skiff; if (Math.abs(sk.v) > .6) { const front = sk.v > 0 ? sk.hi : sk.lo, k = Math.abs(sk.v); if (this.time % 3 === 0) v.bit(front + Math.sign(sk.v) * 2, FEET - SEA, sk.v * .5 + (Math.random() - .5) * .8, -.5 - Math.random() * k * .5, 16, FOAM[this.time % 4], .12); if (this.time % 16 === 0) v.flares.add('ripple', front, FEET - SEA + 3, 2, 'smoke'); }
    if (r.beast.told) { const x = r.beast.edge() + r.beast.end * (10 + Math.random() * 66); v.bit(x, FEET - SEA + 1, (Math.random() - .5) * .3, -.4 - Math.random() * .9, 22, FOAM[this.time % 4], .04); if (this.time % 9 === 0) v.flares.add('ripple', x, FEET - SEA + 3, 2, 'smoke'); }
    if (r.broken > 20 && r.broken < HOUSE.lasts + 20 && this.time % 2 === 0) { const x = HOUSE.x + Math.random() * HOUSE.w; v.bit(x, FEET - SEA - Math.random() * 90, (Math.random() - .5) * .6, .6 + Math.random(), 60, SPLIT[this.time % 4], .1); v.puff(HOUSE.x + (Math.random() < .5 ? 0 : HOUSE.w), FEET - SEA - 4, 30, 9 + Math.random() * 9, 'smoke', 0, (Math.random() - .5), -.3); }
  }
  react(b: Beat, w: World) {
    super.react(b, w); const v = this.v, r = this.rules(w), line = FEET - SEA, R = Math.random, a = r.beast.a;
    if (b.k === 'cue') {
      const x = b.x ?? w.hero.x; if (b.name === 'seaplunge') { v.spray(x, line - 4, 40, FOAM, 0, line); v.flares.add('crown', x, line + 2, 3, 'smoke'); if (Math.abs(x - w.hero.x) < 4 && r.swims) this.blow(x, w.hero.at! + w.hero.y + 24, 40, 34, 3); } if (b.name === 'emerge') { v.spray(x, line - 8, 60, FOAM, 0, line); v.flares.add('crown', x, line + 3, 4, 'smoke'); v.flares.add('ripple', x, line + 4, 4, 'smoke'); }
      if (Math.abs(a.x - x) > .5) return; const front = facing(a.move), mouth = front ? a.x : a.x + a.face * 78, deck = FEET - r.skiff.slab.top; if (b.name === 'mawsnap') { v.spray(mouth, deck - 6, 40, [...SPLIT, ...FOAM], -a.face * 1.6, deck); v.kick(mouth, deck, -a.face); } if (b.name === 'mawslap') { v.spray(a.x, deck - 4, 80, FOAM, 0, deck); for (const s of [-1, 1]) { v.kick(a.x + s * 50, deck, s * 1.5); v.flares.add('crown', a.x + s * 96, line + 2, 3, 'smoke'); } }
      if (b.name === 'mawtear') v.spray(r.beast.edge(), deck, 70, [...SPLIT, ...FOAM], a.face * -2, deck + 10); if (b.name === 'mawcry') v.howl(front ? a.x : a.x + a.face * 40, FEET + a.z - a.y - 84, 4, 'smoke', 16); if (b.name === 'mawhurt') v.bleeds(a, front ? 0 : 40, 70, 34, ['#0b0c10', '#23242a', '#4d1218', '#7d1420']); return;
    }
    if (b.k !== 'own') return; const y = FEET + b.z;
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 3, Math.min(4, b.n + 1) as Size, 'smoke'); for (const s of [-1, 1] as const) v.flares.add('wash', b.x + s * (6 + b.n * 4), y + 2, Math.min(3, b.n + 1) as Size, 'smoke', s); v.spray(b.x, y, 6 + b.n * 8, FOAM, 0, y + 6); this.blow(b.x, SEA - 14, 6 + b.n * 7, 14 + b.n * 9, 2.6); }
    if (b.what === 'knocks') { v.spray(b.x, y + 4, 14, [...SPLIT, ...FOAM], -b.n, y + 10); v.flares.add('land', b.x, y + 8, 2, 'smoke'); }
    if (b.what === 'prop') { this.blow(b.x, -b.z, 14, 26, 2.4); for (let k = 0; k < 14; k++) v.bit(b.x + (R() - .5) * 14, y - 30 + R() * 30, (R() - .5) * 1.8, (R() - .6) * 1.4, 50 + R() * 40, SPLIT[k % 4], .02); v.flares.add('hit', b.x + 6, y - 24, 2, 'smoke', w.hero.face); }
    if (b.what === 'rope') { v.spray(b.x, y, 14, SPLIT, 0, y + 40); v.flares.add('clash', b.x, y, 2, 'cold', w.hero.face); }
    if (b.what === 'sinks') { for (const s of [-1, 1]) { v.flares.add('ripple', b.x + s * (HOUSE.w / 2 + R() * 30), y + 3, 4, 'smoke'); v.spray(b.x + s * HOUSE.w / 2, y, 10, FOAM, s, y + 4); } }
    if (b.what === 'chin') { v.spray(b.x, y, 40, [...SPLIT, ...FOAM], 0, y); v.flares.add('land', b.x, y, 3, 'smoke'); }
    if (b.what === 'torn') { v.spray(b.x, y, 90, SPLIT, b.n * 2, y + 10); v.spray(b.x, y, 40, FOAM, 0, y + 10); v.flares.add('crown', b.x, line + 2, 4, 'smoke'); }
    if (b.what === 'chimney') { v.spray(b.x, y, 70, ['#869199', '#535d68', '#2d333d', '#a2abb0'], 0, line); for (let k = 0; k < 7; k++) v.puff(b.x + (R() - .5) * 60, y + R() * 50, 40 + R() * 20, 12 + R() * 10, 'smoke', 0, (R() - .5), -.3); v.flares.add('crush', b.x, y + 20, 3, 'smoke', 1); v.flares.add('crown', b.x, line + 2, 4, 'smoke'); }
  }

  /* ---------- in front ---------- */
  over(w: World) {
    const c = this.v.g, i = this.v.ink, r = this.rules(w), t = this.time, y = FEET - SEA, x0 = Math.max(0, Math.round(-w.cam) + 5), x1 = Math.min(W, Math.round(SHORE - w.cam) - 5), X0 = Math.round(w.cam); this.three(w);
    if (this.dive < .5) this.skin(w); else for (let x = x0; x < x1; x++) { const X = x + X0, k = grain(X * .07 + t * .011, t * .017), n = grain(X * .31 - t * .02, 8 + t * .01), up = Math.sin(X * .045 + t * .04) + Math.sin(X * .11 - t * .027) > 1.1 ? 1 : 0; i.dot(x, y - (k > .3 ? up : 0), i.color(k > .64 ? '#f4f2ea' : k > .48 ? WET[7] : k > .3 ? WET[6] : WET[4])); if (n > .5) i.dot(x, y + 1 - up, i.color(WET[n > .72 ? 6 : 4])); if (grain(X * .16 + t * .009, 31) > .6) i.dot(x, y + 4, i.color(WET[5])); if (grain(X * .13 - t * .007, 57) > .66) i.dot(x, y + 9, i.color(WET[4])); }
    for (const b of this.bubbles) { const x = b.x - w.cam, v = FEET - b.at; if (x < -6 || x > W + 6) continue; if (b.r < 1.1) i.dot(x, v, i.color(WET[7])); else for (let k = 0, n = Math.ceil(b.r * 4); k <= n; k++) { const a = Math.PI * (1.02 + k / n * .9 + Math.sin(b.t * .13 + b.seed) * .06); if ((k + (b.seed * 7 | 0) + (b.t >> 4)) % 5 !== 4) i.dot(x + Math.cos(a) * b.r, v + Math.sin(a) * b.r * .8, i.color(WET[k < n * .55 ? 8 : 6])); } }
    const q = r.beast.wave; if (q) { const far = Math.abs(q.x - q.from), top = FEET - r.skiff.slab.top + 6; i.surge(q.from - w.cam, top, far, Math.max(0, 1 - far / 340), 'smoke', 3); }
    i.flush(c); this.fog(w, c); if (this.rules(w).swim.on) return;
  }
  /** What lies on the water: torn strands of fog that drift. */
  private fog(w: World, c: CanvasRenderingContext2D) {
    const i = this.v.ink; if (this.dive > .5) return; const pale = [i.color('#a2abb0'), i.color('#869199'), i.color('#6b7680')]; for (const q of this.wisps) { const at = (((q.x + this.time * q.v * 2 - w.cam * .8) % 1400) + 1400) % 1400 - 380; if (at > W || at + q.long < 0) continue; 
      const all = 2 + Math.round(q.high / 4), y = FEET - Math.round(q.y); // every strand swells and thins out as a dry brush does, and none of them is straight
      for (let j = 0; j < all; j++) { const from = grain(q.seed, j * 2.3) * .35 * q.long, to = q.long * (.7 + grain(j * 3.1, q.seed) * .3); for (let u = from - from % 2; u < to; u += 2) { const X = Math.round(at + u); if (X < -2 || X > W) continue; const end = Math.max(0, 1 - Math.min(u - from, to - u) / 46), k = grain(u * .05 + q.seed, j * 1.9 + this.time * .004) - .5 - end * .3; if (k < 0) continue; const v = y - j * 4 + Math.round(Math.sin((u + q.seed * 9) * .026 + j * .7) * 1.7), tone = pale[k > .2 ? 0 : k > .1 ? 1 : 2]; i.dot(X, v, tone); i.dot(X + 1, v, tone); if (k > .12) { i.dot(X, v + 1, pale[1]); i.dot(X + 1, v + 1, pale[1]); } if (k > .27) i.dot(X, v - 1, pale[2]); } }
    } i.flush(c);
  }
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene || h.hook || h.y > 0 || h.hp <= 0) return null; const wood = this.kindles(w); if (wood) return wood; if (r.part === 'way' && !r.knows && this.time > 90 && r.hung(w, h)) return { keys: ['shield', 'leap'], now: true };
    if (r.rope < 0 && h.at === 25 * CELL && Math.abs(h.x - WINCH.x) < 54) return { keys: ['blade'], now: true }; return null;
  }
  front(w: World) { if (this.dive > .3 || this.rules(w).part !== 'way') return; const c = this.v.g; for (const [x, name, seen] of NEAR) { const b = this.box(name), at = Math.round(x - w.cam * 1.32 + 400); if (at > -b[2] && at < W) this.put(c, name, at, H - seen); } }
}
/** A hole in the dark, in steps, its edge torn. */
const spot = (r: number): HTMLCanvasElement => { const g = sheet(r * 2, r * 2), d = g.createImageData(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const k = 1 - Math.hypot(x - r, y - r) / r + (grain(Math.floor(x / 3) * 1.7, Math.floor(y / 2) * 2.3) - .5) * .12, s = Math.min(1, Math.ceil(Math.max(0, k) * 6) / 4); if (s > 0) d.data[(y * r * 2 + x) * 4 + 3] = Math.round(255 * s); } g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement; };
