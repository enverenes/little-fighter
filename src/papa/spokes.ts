// What it looks like where the chain comes from (tread.ts): the row under his own, the hall with the scales, and the wheel, so large that one never sees more of it than where it touches the ground.
// Its floor is one long painted beam, bent dot by dot along its way (drum.ts). When it has torn itself loose it rolls past everything he has seen of the prison, and what it breaks through falls in from above.
import { DRUM } from './drum';
import { FINE, grain } from './ink';
import { CELL } from './land';
import { DROPS, WAY } from './loose';
import { FEET, H, Scape, W, type Part, type Tint } from './scape';
import { CELL_DOOR, HEAP, HEARTHS, HOLES, PANS, SHUT, STARS, WALL, WHEEL, type Tread } from './tread';
import { Turned } from './turn';
import type { View } from './view';
import type { Beat, World } from './world';

/** The colours in there: those of the prison. */
const TINT: Tint = {
  name: 'tread', dark: '#070a0a', shade: 'rgba(7,10,10,.5)', chip: ['#1c2625', '#9fb8ac'], grit: ['#66827b', '#415450', '#1c2625'], dirt: ['#9fb8ac', '#526a64', '#263331'], wood: ['#b85a26', '#8a3a18', '#55200f'], drops: ['#e6eddc', '#66827b'],
  air: [196, 222, 208], dust: ['#e6eddc', '#9fb8ac'], hue: ['#c3d3c5', '#c3d3c5', '#c3d3c5', '#c3d3c5'], sky: '#a6bcb0', rim: '#e6eddc', fire: '#ff9c4a',
  sea: ['#0a100f', 'rgba(8,13,12,.84)', '#c3d3c5', '#526a64', '#32423f', '#1c2625'], skin: ['rgba(8,13,12,.5)', '#e6eddc', '#7f9c93', '#263331', '#9fb8ac', '#526a64'],
};
const PLASTER = ['#8d9c92', '#66746d', '#3b4844'], RUST = ['#d98a45', '#b85a26', '#8a3a18', '#55200f'];
/** Rooms, in fields: from where to where, on which floor and up to where, which painting lies behind, and where it begins. */
interface Room { readonly x0: number; readonly x1: number; readonly low: number; readonly top: number; readonly name: string; readonly from: number }
const CELLS = 'ward-cells', DEN = 'ward-den';
const ROOMS: readonly Room[] = [{ x0: -8, x1: 34, low: 14, top: 27, name: CELLS, from: -11.2 }, { x0: 34, x1: 66, low: 7, top: 50, name: 'tread-far', from: 34 }, { x0: 66, x1: 80.6, low: 32, top: 39, name: DEN, from: 64 }, { x0: 80, x1: 112, low: 0, top: 56, name: 'tread-pit', from: 80 }];
const FLOORS: Readonly<Record<number, number>> = { 0: 20 };
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['rubble', 1.6, 20], ['rubble', 30, 20, true], ['rubble', 62, 32], ['rubble', 77, 32, true], ['rubble', 42.6, 7], ['stump', 11.4, 20], ['heap', 33.4, 20], ['balls', 35.2, 32, true], ['stump', 66, 32, true], ['heap', 72.6, 32], ['balls', 50.4, 7]];
/** What it rolls past, one after the other: which painting, how fast that goes by, and how high it lies. */
const PASSES: readonly (readonly [name: string, by: number, up: number])[] = [['tread-pit', .3, 0], ['tread-way', .5, 0], ['ward-far', .3, 60], ['tread-way', .5, 0], ['tread-far', .3, 90], ['tread-port', .12, 0]];
/** How wide the torn edge of a wall is that goes by, and how far to the right of the middle the wheel meets one. How high the floor of the beam lies in its picture. */
const EDGE = 98, AHEAD = 330, TOP = 7;

/** The sea under the quay: how high it stands seen from the wheel, and from where to where, in fields. There is none until he comes to it. */
const SEA = { at: -999, gaps: [] as [number, number][] };

export class Spokes extends Scape<Tread> {
  private readonly beams = new Map<number, Turned>(); private readonly ends = new Map<-1 | 1, Turned>(); private readonly balls = new Map<number, Turned>(); private crushed = 0;
  constructor(v: View) { super(v, { rooms: [], get sea() { return SEA.at; }, get gaps() { return SEA.gaps; }, pools: [], rings: [], rotten: [], whole: () => true, fills: true, stars: STARS, hearths: HEARTHS }, TINT); }
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z, r = Math.random;
    if (b.what === 'breach') { v.spray(b.x, y - 50, 60, [...PLASTER, '#263331'], 1, y); for (let k = 0; k < 10; k++) v.puff(b.x + (r() - .5) * 60, y - r() * 90, 30 + r() * 26, 12 + r() * 12, 'smoke', 0, (r() - .3) * 1.4, -r() * .3); v.flares.add('crush', b.x + 10, y, 3, 'smoke', 1); }
    if (b.what === 'shuts') { v.spray(b.x, y - 3, 16, TINT.dirt, 0, y); for (const d of [-1, 1]) for (let k = 0; k < 3; k++) v.puff(b.x + d * (6 + k * 7), y - 3, 20 + k * 6, 7 + k * 2, 'smoke', 0, d * (.7 - k * .16), -.08); }
    if (b.what === 'ball') { v.spray(b.x + 26, y, 10, RUST, 0, y); v.flares.add('clash', b.x + 26, y + 6, 1, 'cold', 1); }
    if (b.what === 'spills') { v.spray(b.x, y, 26, [...RUST, ...PLASTER], 0, y + 10); for (let k = 0; k < 5; k++) v.puff(b.x - 40 + k * 20, y + 8, 24, 9, 'smoke', 0, (k - 2) * .3, -.1); }
    if (b.what === 'topples') { v.flares.add('land', b.x, y, 3, 'smoke'); v.spray(b.x, y - 6, 30, [...TINT.wood, ...PLASTER], 0, y); }
    if (b.what === 'link' || b.what === 'loose') { v.spray(b.x + (r() - .5) * 200, y - 200, 24, RUST, 0, y); v.flares.add('clash', b.x + (r() - .5) * 160, y - 180, 3, 'amber', 1); }
    if (b.what === 'wall') { for (let k = 0; k < 40; k++) v.bit(b.x + 60 + r() * 30, y - r() * 250, -1.5 - r() * 5, (r() - .5) * 3, 50 + r() * 40, [...PLASTER, '#263331'][k % 4], .16); for (let k = 0; k < 12; k++) v.puff(b.x + 40 - r() * 60, y - 20 - r() * 220, 40 + r() * 30, 14 + r() * 16, 'smoke', 0, -1.6 - r() * 1.6, -r() * .2); }
    if (b.what === 'trickle') for (let k = 0; k < 7; k++) v.bit(b.x + (r() - .5) * 12, y + r() * 60, (r() - .5) * .3, 2.4 + r() * 2, 60, PLASTER[k % 3], .1);
    if (b.what === 'lands') { v.spray(b.x, y - 4, 18, [...PLASTER, '#263331'], 0, y); v.flares.add('land', b.x, y, 2, 'smoke'); }
    if (b.what === 'bursts') { v.spray(b.x, y - 10, 30, [...PLASTER, '#263331', '#1c2625'], 0, y); v.flares.add('crush', b.x, y, 1, 'smoke', 1); }
    if (b.what === 'sea') { v.flares.add('crown', b.x, y + 20, 4, 'tide'); v.spray(b.x, y, 80, TINT.drops, 0, y + 60); }
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { const u = x / CELL, v = (y + 6) / CELL; const n = ROOMS.findIndex(r => u >= r.x0 && u < r.x1 && v >= r.low - .6 && v < r.top + .6); return n < 0 ? 3 : n; }
  protected moon(n: number) { return n === 1 ? { x: 300, a: .7 } : n === 3 ? { x: 330, a: .8 } : undefined; }
  protected falls(n: number) { const name = ROOMS[n].name; return name === CELLS ? [CELLS, -.35, .95] as const : name === DEN ? [DEN, -.3, .95] as const : undefined; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x * CELL - w.cam))), Y = (y: number) => Math.max(0, Math.min(H, Math.round(FEET + up - y * CELL))), l: Part[] = [];
    ROOMS.forEach((r, n) => { const x = X(r.x0), y = Y(r.top), q = { n, x, y, w: X(r.x1) - x, h: Y(r.low) - y }; if (q.w > 0 && q.h > 0) l.push(q); }); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const r = ROOMS[n], im = this.v.img[r.name], k = im.width / FINE, tall = im.height / FINE; if (n === 1 || n === 3) return [[r.name, Math.round((W - k) / 2 - (cam - r.x0 * CELL) * .1), Math.round((H - tall) / 2 + (n === 1 ? (high - 420) * .12 : 0))]];
    const y = Math.round(FEET + high - (FLOORS[n] ?? r.low) * CELL) - tall, l: [string, number, number][] = []; for (let x = Math.round(r.from * CELL - cam); x < W; x += k) if (x + k > 0) l.push([r.name, x, y]); return l;
  }
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { c.fillStyle = TINT.dark; c.fillRect(0, 0, W, H); super.back(c, n, cam, high); }
  /** Everything it rolls past, and the torn edges of the walls it has gone through. */
  private passes(w: World, c: CanvasRenderingContext2D) {
    const l = this.rules(w).loose; if (!l) return; const x = (i: number) => i < 0 ? -9999 : i >= WAY.walls.length ? 9999 : Math.round(WHEEL.x - w.cam + AHEAD + WAY.walls[i] - l.far), y0 = -this.up;
    PASSES.forEach(([name, by, up], i) => { const from = Math.max(0, x(i - 1)), to = Math.min(W, x(i)); if (to <= from) return; const im = this.v.img[name], k = im.width / FINE, tall = im.height / FINE; c.save(); c.beginPath(); c.rect(from, y0, to - from, H); c.clip(); c.fillStyle = TINT.dark; c.fillRect(from, y0, to - from, H); const last = i === PASSES.length - 1, sinks = Math.round(l.fall * .3), off = last ? -(k - W) * Math.max(0, Math.min(1, (l.far - WAY.walls[i - 1] + AHEAD) / (WAY.long - WAY.walls[i - 1] + AHEAD + 160))) : -((l.far * by) % (k * 2)); for (let u = off, n = 0; u < W; u += k, n++) { if (u + k <= 0) continue; c.save(); c.translate(Math.round(u), y0 + Math.round((H - tall) / 2) - up - sinks); if (n & 1) { c.translate(k, 0); c.scale(-1, 1); } c.drawImage(im, 0, 0, k, tall); c.restore(); if (last) break; } c.restore(); });
    WAY.walls.forEach((_, i) => { const u = x(i); if (u < -EDGE || u > W + EDGE) return; c.save(); c.translate(u, y0 - 2); if (i & 1) c.scale(-1, 1); this.put(c, 'breach', -96, 0); c.restore(); });
  }

  /* ---------- the wheel ---------- */
  /** Its beams go up to where the axle is, high over the picture. */
  private spokes(w: World, c: CanvasRenderingContext2D) {
    const d = this.rules(w).drum, b = this.box('spoke'), x0 = Math.round(WHEEL.x - w.cam), low = FEET - WHEEL.y, top = -this.up; if (x0 < -DRUM.r - 40 || x0 > W + DRUM.r + 40) return;
    for (let n = 0; n < DRUM.boards; n++) { const a = d.around((n + .5) * Math.PI * 2 / DRUM.boards); if (Math.abs(a) > 1.25) continue; const cos = Math.cos(a), tan = Math.tan(a), from = Math.round(DRUM.r * (1 - cos)) + 6, wide = Math.round(b[2] / cos); for (let y = from; ; y++) { const Y = low - y; if (Y < top) break; if (Y > top + H) continue; const s = Math.round((DRUM.r - y) / cos), v = Math.max(0, Math.min(b[3] - 1, b[3] - (DRUM.r - s))), X = Math.round(x0 + (DRUM.r - y) * tan) - (wide >> 1); if (X > W || X + wide < 0) continue; c.drawImage(this.sheet, b[0], b[1] + v, b[2], 1, X, Y, wide, 1); } }
  }
  /** The floor in it, bent dot by dot, and the beams across it. */
  private rim(w: World, c: CanvasRenderingContext2D) {
    const d = this.rules(w).drum, b = this.box('rim'), x0 = WHEEL.x - w.cam, low = FEET - WHEEL.y; if (x0 < -DRUM.r - 40 || x0 > W + DRUM.r + 40) return; let from = -1, u0 = 0, y0 = 0; const flush = (to: number) => { if (from >= 0) c.drawImage(this.sheet, b[0] + u0, b[1], to - from, b[3], from, y0 - TOP, to - from, b[3]); from = -1; };
    for (let x = 0; x <= W; x++) { const e = x - x0; if (x === W || Math.abs(e) >= DRUM.r - 2) { flush(x); continue; } const a = Math.asin(e / DRUM.r), u = ((Math.round((a - d.turned) * DRUM.r) % b[2]) + b[2]) % b[2], y = low - Math.round(d.rim(x + w.cam) - WHEEL.y), torn = d.torn.some(q => Math.abs(d.around(q) - a) * DRUM.r < DRUM.hole / 2 - 3 + grain(x * .4, q) * 9); if (torn) { flush(x); continue; } if (from >= 0 && y === y0 && u === u0 + x - from) continue; flush(x); from = x; u0 = u; y0 = y; }
    const e = this.box('torn'); for (const q of d.torn) for (const side of [-1, 1] as const) { const a = d.around(q) + side * (DRUM.hole / 2 - 7) / DRUM.r; if (Math.abs(a) > 1.2) continue; let t = this.ends.get(side); if (!t) this.ends.set(side, t = new Turned(() => this.sheet, e, [side < 0 ? 2 : 10, TOP])); const X = WHEEL.x + Math.sin(a) * DRUM.r, at = t.at(-a), x = Math.round(X - w.cam), y = low - Math.round(DRUM.r * (1 - Math.cos(a))); c.save(); c.translate(x, y); if (side < 0) c.scale(-1, 1); const im = side < 0 ? t.at(a) : at; c.drawImage(im.im, -im.x, -im.y); c.restore(); }
    const g = this.box('beam'); for (const q of d.boards()) { let t = this.beams.get(q.n); if (!t) this.beams.set(q.n, t = new Turned(() => this.sheet, g, [g[2] >> 1, g[3] - 5])); const at = t.at(-q.a); c.drawImage(at.im, Math.round(q.x - w.cam) - at.x, FEET - Math.round(q.y) - at.y); }
  }
  /** The street it rolls along, up to the edge of the quay, and what is crushed under it. */
  private ground(w: World, c: CanvasRenderingContext2D) {
    const l = this.rules(w).loose, x0 = Math.round(WHEEL.x - w.cam); if (!l) return; const y = FEET - WHEEL.y + 40 - Math.round(l.fall), b = this.box('top'), end = x0 + 40 + Math.round(WAY.long - l.far); if (end > 0 && y > -this.up - b[3]) { const o = Math.round(l.far) % b[2]; c.save(); c.beginPath(); c.rect(0, -this.up, Math.min(W, end), H); c.clip(); for (let u = -o; u < Math.min(W, end); u += b[2]) { const f = this.box('fill'); for (let v = y + 18; v < H - this.up; v += f[3]) this.put(c, 'fill', u, v); this.put(c, 'top', u, y); } c.restore(); if (end < W + 40) { const e = this.box('side'); c.save(); c.translate(end + 5, y); c.scale(-1, 1); this.put(c, 'side', 0, 0, [0, 0, e[2], Math.min(e[3], H - this.up - y)]); c.restore(); } }
    if (l.v > 1 && l.over < 0 && this.time % 3 === 0) { const v = this.v, r = Math.random; v.bit(w.cam + x0 - 20 + r() * 60, y + 12, -l.v * .6 - r() * 2, -r() * 2.4, 26 + r() * 20, [...PLASTER, '#263331'][this.crushed++ % 4], .16); }
    SEA.at = l.far > WAY.long - 400 ? WHEEL.y - 10 - DROPS.deep + Math.round(l.fall) : -999; SEA.gaps = [[(w.cam + Math.max(0, l.over < 0 ? end : 0)) / CELL, (w.cam + W) / CELL + 1]]; this.water(w, false);
  }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); SEA.at = -999; SEA.gaps = []; this.passes(w, c); this.spokes(w, c); this.pans(w, c, false); this.ground(w, c); this.rim(w, c);
    if (this.rules(w).loose) { this.rocks(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true; }
    this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.wallIt(w, c); this.holes(w, c); for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip); this.doors(w, c); this.pans(w, c, true); this.lever(w, c);
    this.hearths(w, c); this.stars(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  /** The wall that is thinner than the others, with one crack more after each blow. */
  private wallIt(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x = Math.round(WALL.x - w.cam), top = FEET - CELL_DOOR.at - CELL_DOOR.h - CELL, foot = FEET - CELL_DOOR.at; if (x < -60 || x > W + 60) return; const half = WALL.thick >> 1, b = this.box('side'), i = this.v.ink;
    if (r.open >= 0) { for (const s of [-1, 1]) this.piece(c, 'rubble', x + s * 26, foot, s < 0); return; }
    c.fillStyle = TINT.dark; c.fillRect(x - half, top, WALL.thick, foot - top); const f = this.box('fill'); for (let v = top; v < foot; v += f[3]) this.put(c, 'fill', x - half, v, [40, 0, WALL.thick, Math.min(f[3], foot - v)]); this.put(c, 'side', x - half - 5, top, [0, 0, 20, foot - top]); c.save(); c.translate(x + half + 5, top); c.scale(-1, 1); this.put(c, 'side', 0, 0, [0, 30, 20, Math.min(b[3] - 30, foot - top)]); c.restore();
    for (let k = 0; k <= r.blows; k++) { let u = x - half + 2, v = foot - 44 + k * 7 - (k & 1) * 22; for (let n = 0; n < 9 + r.blows * 6; n++) { u += grain(n, k * 5.1) > .35 ? 1 : 0; v += grain(n * .7, k * 3.3) > .5 ? 1 : -1; if (u > x + half) break; i.dot(u, v, i.color(TINT.dark)); if (n % 3) i.dot(u, v + 1, i.color('#526a64')); } } i.flush(c);
  }
  /** Holes no man gets through. */
  private holes(w: World, c: CanvasRenderingContext2D) { const b = this.box('duct'); for (const h of HOLES) { const x = Math.round(h.x - w.cam); if (x > -40 && x < W + 40) this.put(c, 'duct', x - (b[2] >> 1), FEET - h.y - b[3]); } }
  private doors(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), b = this.box('door'); for (const [k, g] of [['cell', CELL_DOOR], ['back', SHUT]] as const) { const u = Math.round(g.x - w.cam); if (u < -30 || u > W + 30) continue; const high = Math.max(7, Math.round(g.h * r.shut[k])), top = FEET - g.at - g.h; for (let v = 0; v < high;) { const m = Math.min(high - v, b[3]); this.put(c, 'door', u - (b[2] >> 1), top + high - v - m, [0, Math.max(0, b[3] - m - (v ? 14 : 0)), b[2], m]); v += m; } }
  }
  private lever(w: World, c: CanvasRenderingContext2D) { this.piece(c, 'lever', Math.round(25.9 * CELL - w.cam), FEET - 20 * CELL); }
  /** Two pans on one chain: the half that lies behind him, and what is in it. */
  private pans(w: World, c: CanvasRenderingContext2D, front: boolean) {
    const s = this.rules(w).scales, b = this.box('panb'), g = this.box('ball'), y1 = FEET - PANS.top; if (PANS.left - w.cam > W + 80 || PANS.right - w.cam < -160) return;
    for (const [q, n] of [[s.left, s.balls], [s.right, 0]] as const) { const x = Math.round(q.x + q.w / 2 - w.cam), y = FEET - Math.round(q.top); if (!front) { this.chain(c, x, y - 55, y1); continue; } this.put(c, 'panb', x - (b[2] >> 1), y - 58); for (let k = 0; k < n; k++) this.put(c, 'ball', x - 40 + k * 20, y - g[3] + 5 - (k & 1) * 4); }
    if (front) for (let k = 0; k < 5 - s.balls; k++) this.put(c, 'ball', Math.round(HEAP - 60 - w.cam) + (k % 3) * 24 + (k > 2 ? 12 : 0), FEET - 32 * CELL - g[3] + 3 - (k > 2 ? 21 : 0));
  }
  /** And the half before him: he stands in it up to the ankles. */
  private bowls(w: World, c: CanvasRenderingContext2D) { if (this.rules(w).loose || PANS.left - w.cam > W + 80 || PANS.right - w.cam < -160) return; const s = this.rules(w).scales, b = this.box('pan'); for (const q of [s.left, s.right]) this.put(c, 'pan', Math.round(q.x + q.w / 2 - w.cam) - (b[2] >> 1), FEET + this.up - Math.round(q.top) - 8); }
  /** What has fallen in. */
  private rocks(w: World, c: CanvasRenderingContext2D) { const l = this.rules(w).loose; if (!l) return; const b = this.box('rock'); for (const s of l.stones) { if (s.state === 'waits' || s.state === 'burst') continue; let t = this.balls.get(s.n); if (!t) this.balls.set(s.n, t = new Turned(() => this.sheet, b, [b[2] >> 1, b[3] >> 1])); const at = t.at(s.spin % (Math.PI * 2)); c.drawImage(at.im, Math.round(s.x - w.cam) - at.x, FEET - Math.round(s.y) - 13 - at.y); } }

  /* ---------- in front ---------- */
  over(w: World) { this.skin(w); if (SEA.at > -900) this.water(w, true); }
  signs(w: World): { keys: readonly string[]; now?: boolean } | null { const h = w.hero, r = this.rules(w); return !w.scene && r.open < 0 && h.y <= 0 && Math.abs(h.x - WALL.x) < 60 && r.blows === 0 && this.time > 60 ? { keys: ['blade'], now: true } : null; }
  front(w: World) { this.bowls(w, this.v.g); }
}
