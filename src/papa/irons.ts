// What the prison looks like from inside (ward.ts): rows of cells right behind him, the well with its galleries in the mist, the highest gallery with its windows over the sea, his own row, and the yard. Everything is the green grey of wet stone and verdigris.
// Only iron that moves or can be used is warm in colour, it is the colour of rust: the doors, the cages, the ball, and the one chain on which all of them hang.
import { BALL } from './ball';
import { CAGE } from './cages';
import { FINE, grain } from './ink';
import { DOOR } from './keys';
import { CELL } from './land';
import { FEET, H, Scape, W, sheet, type Part, type Tint } from './scape';
import { Turned } from './turn';
import type { View } from './view';
import { BLOWS, COURT, DOORS, FLOOR, GATES, HEARTHS, STARS, WAY, WEIGHT, WELL, type Ward } from './ward';
import type { Beat, World } from './world';

/** The colours in there. */
const TINT: Tint = {
  name: 'ward', dark: '#070a0a', shade: 'rgba(7,10,10,.5)', chip: ['#1c2625', '#9fb8ac'], grit: ['#66827b', '#415450', '#1c2625'], dirt: ['#9fb8ac', '#526a64', '#263331'], wood: ['#b85a26', '#8a3a18', '#55200f'], drops: ['#e6eddc', '#66827b'],
  air: [196, 222, 208], dust: ['#e6eddc', '#9fb8ac'], hue: ['#c3d3c5', '#c3d3c5', '#c3d3c5', '#c3d3c5', '#c3d3c5', '#c3d3c5', '#c3d3c5', '#c3d3c5', '#c3d3c5'], sky: '#a6bcb0', rim: '#e6eddc', fire: '#ff9c4a',
  sea: ['#0a100f', 'rgba(8,13,12,.84)', '#c3d3c5', '#526a64', '#32423f', '#1c2625'], skin: ['rgba(8,13,12,.5)', '#e6eddc', '#7f9c93', '#263331', '#9fb8ac', '#526a64'],
};
/** Rust from its shadow to its light: what the falling ball and the torn chains throw off. */
const RUST = ['#d98a45', '#b85a26', '#8a3a18', '#55200f'], PLASTER = ['#8d9c92', '#66746d', '#3b4844'];
/** The rooms: from where to where, on which floor and up to where, in fields; which painting lies behind it, and where that begins, in units. The cells are really there: whoever comes out of one comes out of its door. */
interface Room { readonly x0: number; readonly x1: number; readonly low: number; readonly top: number; readonly name: string; readonly from: number }
const CELLS = 'ward-cells', DEN = 'ward-den';
const ROOMS: readonly Room[] = [
  { x0: -12, x1: 44, low: 6, top: 17, name: CELLS, from: -12 }, { x0: 44, x1: 78, low: 6, top: 12, name: CELLS, from: 40 }, { x0: 44, x1: 78, low: 13, top: 19, name: CELLS, from: 45 }, { x0: 44, x1: 78, low: 20, top: 26, name: CELLS, from: 40.3 },
  { x0: 78, x1: 115, low: -2, top: 68, name: 'ward-far', from: 0 }, { x0: 115, x1: 156, low: 52, top: 67, name: CELLS, from: 110.6 }, { x0: 115, x1: 156, low: 34, top: 52, name: DEN, from: 115 }, { x0: 118, x1: 150, low: 7, top: 30, name: 'ward-yard', from: 0 }, { x0: 115, x1: 118, low: 8, top: 13, name: CELLS, from: 105 }, { x0: 150, x1: 156, low: 8, top: 14, name: CELLS, from: 150 }];
/** The floors of the two tall rooms that are more than one floor high. */
const FLOORS: Readonly<Record<number, number>> = { 5: 58, 6: 40 };
/** The well: how far its far wall goes along with him, sideways and up, and the bridges that hang before it: how far, from where on, and how far apart they lie. */
const FAR = { by: .1, rises: .05, row: 18 } as const, MID = { by: .42, rises: .55, apart: 416, x: -40 } as const;
/** What stands about: which, where, and on which floor. In fields. */
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['rubble', 7, 6], ['rubble', 36.4, 6, true], ['rubble', 76.4, 13], ['rubble', 118.6, 58, true], ['rubble', 141.4, 40], ['rubble', 150, 40, true], ['rubble', 121.6, 8]];
/** The wheels over which the chain runs: at its corners. */
const SPIN = 34;
/** The black things close to the eye: at which place, what, and how far it hangs into the picture or stands in it. */
const NEAR: readonly (readonly [x: number, name: string, seen: number])[] = [[-180, 'near0', 34], [470, 'near1', -96], [1080, 'near2', -64], [1840, 'near2', -70], [2420, 'near1', -84], [3080, 'near2', -58], [3700, 'near0', 32], [4300, 'near1', -90]];

export class Irons extends Scape<Ward> {
  private wheel: Turned | null = null; private laid: HTMLCanvasElement | null = null; private bent = new Map<number, number>();
  constructor(v: View) { super(v, { rooms: [], sea: WELL.sea, gaps: [[WELL.x0, WELL.x1]], pools: [], rings: [], rotten: [], whole: () => true, fills: true, stars: STARS, hearths: HEARTHS }, TINT); }
  fresh() { super.fresh(); this.bent.clear(); }

  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z, r = Math.random;
    if (b.what === 'trickles') for (let k = 0; k < 22; k++) v.bit(b.x + (r() - .5) * 34, y - 24 - r() * 34, (r() - .5) * .4, .2 + r() * .5, 34 + r() * 30, PLASTER[k % 3], .09);
    if (b.what === 'through') { v.spray(b.x, y - 34, 60, [...PLASTER, '#263331'], 0, y); for (let k = 0; k < 14; k++) v.puff(b.x + (r() - .5) * 70, y - 10 - r() * 60, 30 + r() * 34, 12 + r() * 14, 'smoke', 0, (r() - .5) * 1.6, -r() * .5); for (let k = 0; k < 22; k++) { const a = r() * 6.28, q = 1.4 + r() * 3.4; v.bit(b.x, y - 34, Math.cos(a) * q, Math.sin(a) * q - 1, 40 + r() * 40, TINT.grit[k % 3], .16); } }
    if (b.what === 'floor') { v.spray(b.x, y + 6, 70, [...PLASTER, '#263331'], 0, y + 300); for (let k = 0; k < 16; k++) v.puff(b.x + (r() - .5) * 110, y + r() * 60, 40 + r() * 40, 14 + r() * 16, 'smoke', 0, (r() - .5) * .8, .4 + r() * .7); }
    if (b.what === 'torn') { v.spray(b.x, y, 26, RUST, 1.4, y + 200); v.flares.add('clash', b.x, y, 3, 'cold', 1); }
    if (b.what === 'shuts') { v.spray(b.x, y - 3, 16, TINT.dirt, 0, y); for (const d of [-1, 1]) for (let k = 0; k < 3; k++) v.puff(b.x + d * (6 + k * 7), y - 3, 20 + k * 6, 7 + k * 2, 'smoke', 0, d * (.7 - k * .16), -.08); }
    if (b.what === 'rattles') for (let k = 0; k < 9; k++) v.bit(b.x + (r() - .5) * 14, y - b.y + 3, (r() - .5) * .5, r() * .4, 30 + r() * 20, RUST[k % 4], .1);
    if (b.what === 'keys') { for (let k = 0; k < 12; k++) v.bit(b.x, y - 24, (r() - .5) * 2.6, -1 - r() * 1.8, 40, k % 3 ? RUST[k % 4] : '#ffe2a8', .16); v.flares.add('spark', b.x, y - 20, 2, 'amber'); }
    if (b.what === 'opens') { v.puff(b.x, y - 8, 30, 14, 'smoke', 0, 0, -.2); for (let k = 0; k < 10; k++) v.bit(b.x + (r() - .5) * 30, y - 50 - r() * 10, 0, .3, 40, PLASTER[k % 3], .08); }
    if (b.what === 'loose') for (let k = 0; k < 16; k++) v.bit(b.x, y, w.hero.face * (.4 + r() * 2), -r() * 1.8, 30 + r() * 20, RUST[k % 4], .1);
    if (b.what === 'weight') { v.spray(b.x, y - 4, 40, [...PLASTER, '#263331'], 0, y); for (let k = 0; k < 8; k++) v.puff(b.x - 40 + k * 12, y - 3, 30 + r() * 20, 10 + r() * 8, 'smoke', 0, (k - 3.5) * .2, -.12); }
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 4, 'tide'); v.spray(b.x, y, 20, TINT.drops, 0, y + 20); }
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { const u = x / CELL, v = (y + 6) / CELL; const n = ROOMS.findIndex(r => u >= r.x0 && u < r.x1 && v >= r.low - .6 && v < r.top + .6); return n < 0 ? 4 : n; }
  protected moon(n: number) { return n === 4 ? { x: 330, a: .7 } : n === 7 ? { x: 210, a: .7 } : undefined; }
  protected falls(n: number) { const name = ROOMS[n].name; return name === CELLS ? [CELLS, -.35, .95] as const : name === DEN ? [DEN, -.3, .95] as const : undefined; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x * CELL - w.cam))), Y = (y: number) => Math.max(0, Math.min(H, Math.round(FEET + up - y * CELL))), l: Part[] = [];
    ROOMS.forEach((r, n) => { const x = X(r.x0), y = Y(r.top), q = { n, x, y, w: X(r.x1) - x, h: Y(r.low) - y }; if (q.w > 0 && q.h > 0) l.push(q); }); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const r = ROOMS[n], im = this.v.img[r.name], k = im.width / FINE, tall = im.height / FINE; if (n === 4) return [[r.name, Math.round((W - k) / 2 - (cam - 78 * CELL - 40) * FAR.by), Math.round(-FAR.row + (high - 700) * FAR.rises)]]; if (n === 7) return [[r.name, Math.round(118 * CELL - cam), Math.round(FEET + high - COURT.at) - tall + 6]];
    const y = Math.round(FEET + high - (FLOORS[n] ?? r.low) * CELL) - tall, l: [string, number, number][] = []; for (let x = Math.round(r.from * CELL - cam); x < W; x += k) if (x + k > 0) l.push([r.name, x, y]); return l;
  }
  /** Before the far wall of the well hang the old bridges, one over the other. */
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) {
    c.fillStyle = TINT.dark; c.fillRect(0, 0, W, H); super.back(c, n, cam, high); if (n !== 4) return; const m = this.v.img['ward-mid'], k = m.width / FINE, x0 = Math.round(MID.x - (cam - 78 * CELL) * MID.by), up = high * MID.rises; for (let i = Math.floor((up - 200) / MID.apart); i <= (up + H + 400) / MID.apart; i++) { const y = Math.round(FEET + up - i * MID.apart) - m.height / FINE, x = x0; for (let u = x; u < W; u += k) if (u + k > 0) c.drawImage(m, u, y, k, m.height / FINE); }
  }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.holes(w, c); this.round(w, c);
    this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.floor(w, c); for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip); this.doors(w, c); this.rope(w, c);
    this.hearths(w, c); this.stars(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  /** The one chain. It is as long as the whole way, and its links go by; at every corner it runs over a wheel. */
  private links(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, run: number) {
    const [a, b, bw, bh] = this.box('chain'), n = Math.round(Math.abs(x1 - x0) + Math.abs(y1 - y0)), flat = y0 === y1; if (flat && !this.laid) { const g = sheet(bh, bw); g.translate(0, bw); g.rotate(-Math.PI / 2); g.drawImage(this.sheet, a, b, bw, bh, 0, 0, bw, bh); this.laid = g.canvas; }
    const d = flat ? Math.sign(x1 - x0) : Math.sign(y1 - y0), low = flat ? Math.min(x0, x1) : Math.min(y0, y1); let at = (((d > 0 ? run : -run) % bh) + bh) % bh; at = Math.round(at) % bh; for (let k = -at; k < n; k += bh) { const p = Math.max(0, -k), m = Math.min(bh - p, n - k - p); if (m <= 0) continue; if (flat) { const x = low + k + p; if (x > W || x + m < 0) continue; c.drawImage(this.laid!, p, 0, m, bw, x, y0 - (bw >> 1), m, bw); } else { const y = low + k + p; if (y + this.up > H || y + m + this.up < 0) continue; c.drawImage(this.sheet, a, b + p, bw, m, x0 - (bw >> 1), y, bw, m); } }
  }
  private round(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w).round, X = (x: number) => Math.round(x - w.cam); if (X(WELL.x0 * CELL) > W + 60 || X(WELL.x1 * CELL) < -60) return; let run = r.run; WAY.forEach((p, i) => { const q = WAY[(i + 1) % WAY.length]; if (i < WAY.length - 1) this.links(c, X(p[0] * CELL), FEET - Math.round(p[1] * CELL) + 5, X(q[0] * CELL), FEET - Math.round(q[1] * CELL) + 5, run); });
    const b = this.box('wheel'), im = (this.wheel ??= new Turned(() => this.sheet, b, [b[2] >> 1, b[3] >> 1])); WAY.forEach((p, i) => { if (!i || i === WAY.length - 1) return; const [x, y] = [X(p[0] * CELL), FEET - Math.round(p[1] * CELL) + 5]; if (x < -60 || x > W + 60 || y + this.up < -60 || y + this.up > H + 60) return; const a = im.at((run / SPIN) % (Math.PI * 2) * (i & 1 ? 1 : -1)); c.drawImage(a.im, x - a.x, y - a.y); });
    const t = this.time; for (let i = 0; i < r.count; i++) {
      const torn = r.torn.get(i), p = torn ?? r.cage(i), x = X(p.x), y = FEET - Math.round(p.y); if (x < -80 || x > W + 80 || y + this.up < -100 || y + this.up > H + 40) continue; const on = this.rules(w).land.on(w.hero) === r.slab(i), was = this.bent.get(i) ?? 0, sinks = was + ((on ? 2 : 0) - was) * .3; this.bent.set(i, sinks); const name = 'cage' + i % 3, box = this.box(name), q = Math.round(sinks), sways = torn ? 0 : Math.round(Math.sin(t / 31 + i * 1.7) * 1.4);
      if (torn) { const a = (this.tumble ??= new Turned(() => this.sheet, box, [box[2] >> 1, 4])).at(Math.min(1.2, torn.t * .03)); c.drawImage(a.im, x - a.x, y - a.y); continue; }
      const roof = 13; this.put(c, name, x - (box[2] >> 1), y - 3 + q, [0, 0, box[2], roof]); for (let v = roof; v < box[3];) { const o = Math.round(sways * (v - roof) / (box[3] - roof)); let k = 1; while (v + k < box[3] && Math.round(sways * (v + k - roof) / (box[3] - roof)) === o) k++; this.put(c, name, x - (box[2] >> 1) + o, y - 3 + q + v, [0, v, box[2], k]); v += k; }
    }
  }
  private tumble: Turned | null = null;
  /** Where the iron has been: a hole, and as long as it lies there the ball on its chain. */
  private holes(w: World, c: CanvasRenderingContext2D) {
    const t = this.rules(w).ball.t, hole = this.box('hole'), ball = this.box('ball'); for (const [i, b] of BLOWS.entries()) {
      const x = Math.round(b.x - w.cam), y = FEET - b.at; if (t[i] < BALL.tells || x < -90 || x > W + 90) continue; if (b.tears) { if (t[i] > 9000) continue; } else if (!b.breaks) this.put(c, i & 1 ? 'hole' : 'hole1', x - (hole[2] >> 1), y - 34 - (hole[3] >> 1)); if (t[i] > 9000) continue;
      const k = t[i] - BALL.tells, out = k < BALL.flies ? k / BALL.flies : k < BALL.lies ? 1 : 1 - Math.min(1, (k - BALL.lies) / BALL.back), low = k < BALL.flies ? 34 : Math.round(34 - Math.min(1, (k - BALL.flies) / 9) * (34 - (ball[3] >> 1))); if (b.breaks && k >= BALL.flies) { const q = k - BALL.flies, by = y - 34 + Math.round(.16 * q * q); if (by + this.up < H + 40) this.put(c, 'ball', x - (ball[2] >> 1), by - (ball[3] >> 1)); continue; } if (out <= 0) continue; const bx = x, by = y - low; this.links(c, x, y - 40, x, by, k * 2); c.save(); if (out < 1 && k > BALL.lies) { c.beginPath(); c.arc(x, y - 34, 26, 0, 6.3); c.clip(); } this.put(c, 'ball', bx - (ball[2] >> 1), (k > BALL.lies ? y - Math.round((ball[3] >> 1) + (1 - out) * 22) : by) - (ball[3] >> 1)); c.restore();
    }
  }
  /** The floor of the gallery that will not hold. */
  private floor(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x = Math.round(FLOOR.x - w.cam), y = FEET - FLOOR.top; if (x > W + 20 || x < -FLOOR.w - 20) return; if (r.broke >= 0) { for (let k = 0; k < 5 && r.broke < 70; k++) { const q = r.broke, u = x + k * 20, v = y + Math.round(.22 * q * q * (1 + k % 2 * .16)) - 15; if (v + this.up < H + 40) this.put(c, 'top', u, v, [k * 20 + 40, 0, 20, 60 + k % 3 * 14]); }
      const low = FEET - 49 * CELL; c.fillStyle = TINT.dark; c.fillRect(x, y + FLOOR.h - 40, FLOOR.w, low - y - FLOOR.h + 40); for (let u = 0; u < FLOOR.w; u += 2) c.fillRect(x + u, low, 2, Math.round(grain(u >> 2, 7) * 12 + grain(u, 3) * 5)); for (let v = y + FLOOR.h - 40; v < low; v += 2) { const l = Math.round(grain(v >> 3, 11) * 9 + grain(v, 5) * 3), r = Math.round(grain(v >> 3, 19) * 9 + grain(v, 9) * 3); c.fillRect(x - l, v, l, 2); c.fillRect(x + FLOOR.w, v, r, 2); } return; }
    this.put(c, 'top', x, y - 15, [100, 0, FLOOR.w, Math.min(104, this.box('top')[3])]); const u = this.box('under'); this.put(c, 'under', x, y + FLOOR.h - 27, [60, 0, FLOOR.w, u[3]]); c.fillStyle = TINT.dark; c.fillRect(x, y + 60, FLOOR.w, FLOOR.h - 87); const i = this.v.ink; for (const [a, b, n] of [[14, 3, 26], [52, 2, 34], [78, 4, 22]] as const) for (let k = 0, q = a; k < n; k++) { q += (grain(k, a) > .5 ? 1 : 0) * (grain(a, k * 3) > .5 ? 1 : -1); i.dot(x + q, y + b + k, i.color(k % 5 ? '#070a0a' : '#1c2625')); } i.flush(c);
  }
  /** Doors and gates: heavy iron that goes up into the stone. Between two that hang on one chain that chain runs along under the ceiling. */
  private doors(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.locks, X = (x: number) => Math.round(x - w.cam), b = this.box('door');
    for (const i of l.chains.keys()) { const [p, q] = DOORS.filter(d => d.chain === i); if (!q) continue; const x0 = X(Math.min(p.x, q.x)), x1 = X(Math.max(p.x, q.x)); if (x1 < -20 || x0 > W + 20) continue; const y = FEET - p.at - p.h + 7, on = DOORS.indexOf(p); this.links(c, x0, y, x1, y, l.open[on] * 60); for (const x of [x0, x1]) { const g = this.box('gear'); this.put(c, 'gear', x - (g[2] >> 1), y - (g[3] >> 1)); } }
    const one = (x: number, at: number, h: number, up: number, shakes: number) => { const u = X(x); if (u < -30 || u > W + 30) return; const high = Math.max(7, Math.round(h * (1 - up))), top = FEET - at - h; for (let v = 0; v < high;) { const m = Math.min(high - v, b[3]); this.put(c, 'door', u - (b[2] >> 1) + shakes, top + high - v - m, [0, b[3] - m - (v ? 14 : 0) < 0 ? 0 : b[3] - m - (v ? 14 : 0), b[2], m]); v += m; } };
    for (const [i, d] of DOORS.entries()) { const ch = l.chains[d.chain]; one(d.x, d.at, d.h, l.open[i], ch.t < DOOR.rattles && !ch.free ? (this.time & 2 ? 1 : 0) : 0); } for (const k of ['first', 'row', 'foot', 'into', 'out'] as const) { const g = GATES[k]; one(g.x, g.at, g.h, 1 - r.shut[k], 0); }
  }
  /** The stone that holds two gates down, and the rope he can cut. */
  private rope(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x = Math.round(WEIGHT.x - w.cam), b = this.box('weight'); if (x < -80 || x > W + 80) return; const foot = FEET - 40 * CELL, top = foot - 10 * CELL, hangs = top + 34, k = r.cut < 0 ? 0 : Math.min(1, r.cut / WEIGHT.falls) ** 2, y = Math.round(hangs + (foot - b[3] + 4 - hangs) * k), u = x + 26; this.links(c, u, top, u, y + 4, k * 80); this.put(c, 'weight', u - (b[2] >> 1), y);
    const i = this.v.ink, line = (x0: number, y0: number, x1: number, y1: number) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let q = 0; q <= n; q++) { const a = Math.round(x0 + (x1 - x0) * q / n), e = Math.round(y0 + (y1 - y0) * q / n); i.dot(a, e, i.color(q % 4 < 2 ? '#c4a57a' : '#83694b')); i.dot(a + 1, e, i.color('#4d3e2e')); } }; if (r.cut < 0) { line(x, foot - 4, x, top); this.put(c, 'gear', x - (this.box('gear')[2] >> 1), top - 2); } else if (r.cut < 40) line(x + Math.round(Math.sin(r.cut * .4) * 5), Math.min(top + 60, foot - 34 - r.cut * 9), x, top); i.flush(c); const g = this.box('ring'); this.put(c, 'ring', x - (g[2] >> 1), foot - g[3] + 3);
  }

  /* ---------- in front ---------- */
  over(w: World) { this.skin(w); }
  private pressed = 0;
  /** The key for his blade where the rope is that he can cut. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null { const h = w.hero, r = this.rules(w); if (w.scene || h.y > 0 || r.cut >= 0 || h.at !== 40 * CELL || Math.abs(h.x - WEIGHT.x) > 56) { this.pressed = 0; return null; } return ++this.pressed > 20 && this.pressed < 540 ? { keys: ['blade'], now: true } : null; }
  front(w: World) { const c = this.v.g, cam = w.cam; if (this.rules(w).part === 'yard') return; for (const [x, name, seen] of NEAR) { const b = this.box(name), at = Math.round(x - cam * 1.32 + 400); if (at > -b[2] && at < W) this.put(c, name, at, seen < 0 ? -b[3] - seen : H - seen); } }
}
