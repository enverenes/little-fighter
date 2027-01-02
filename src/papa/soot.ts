// What the tower that burns looks like (works.ts): the quay under the launder in the fog, the hall with the river of iron, the oven he sits in front of, the shaft with the hammers, and the room of the greatest under the broken roof.
// Everything is soot and worn iron, almost without a colour. Only what is hot has one, and only what the sea touches is pale.
import { LICK } from './blaze';
import { CRUST } from './crust';
import { cast } from './glow';
import { GATE, STONE, WHEEL } from './hoist';
import { FINE, grain } from './ink';
import { CELL } from './land';
import { MAUL, RUNS } from './maul';
import { FEET, H, Scape, W, sheet, type Part, type Tint } from './scape';
import { hangs, STAMP } from './stamps';
import { Turned } from './turn';
import type { View } from './view';
import { BEHIND, HAMMERS, HEARTHS, LADLE, LEAK, LEAKS, LEVEL, LOFT, SEAL, SHOWER, SHOWERS, STARS, VALVES, type Works } from './works';
import type { Actor, Beat, World } from './world';

/** The colours in there. */
const TINT: Tint = {
  name: 'works', dark: '#080707', shade: 'rgba(8,7,7,.5)', chip: ['#24201d', '#b3a89a'], grit: ['#7c7268', '#504942', '#24201d'], dirt: ['#b3a89a', '#645c53', '#302b27'], wood: ['#968b7f', '#504942', '#24201d'], drops: ['#ebe3d4', '#7c7268'],
  air: [226, 214, 196], dust: ['#ebe3d4', '#b3a89a'], hue: ['#cfc5b6', '#d8c0a0', '#ffb070', '#cfc5b6', '#cfc5b6', '#cfc5b6'], sky: '#b8ab9b', rim: '#ebe3d4', fire: '#ff9a40',
  sea: ['#0c0b0a', 'rgba(9,8,8,.84)', '#cfc5b6', '#645c53', '#3f3933', '#24201d'], skin: ['rgba(9,8,8,.5)', '#ebe3d4', '#968b7f', '#302b27', '#b3a89a', '#645c53'],
};
/** From white to almost black, as it cools. */
const HOT = ['#fffbe6', '#ffc860', '#f79a2e', '#dd6a18', '#a83c10'], SEA = ['#ebe3d4', '#bccac0', '#93a39b', '#657570'], LEAD = ['#cfc5b6', '#968b7f', '#ffc860'];
/** The rooms, in fields, and the painting behind each. The first is outside. */
/** The oven's mouth in its painting, and the fires in it: [where its foot is, which of its pictures comes first, seen the other way round]. */
const MOUTH = { x: 222, y: 226, cell: [114, 172], fires: [[270, 404, 3, false], [424, 404, 20, true], [346, 402, 11, false]] } as const;
const ROOMS: readonly (readonly [x0: number, x1: number, low: number, top: number, name: string])[] = [[-60, 24, -9, 90, 'works-far'], [44, 94, 0, 40, 'works-hall'], [104, 136, 9, 27, 'works-oven'], [140, 172, 9, 58, 'works-well'], [176, 208, 36, 56, 'works-loft'], [184, 200, 4, 36, 'works-well']];
/** What stands about: which, where, on which floor. In fields. */
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['barrow', -41.6, 12], ['coal1', 4.6, 12], ['coal', 20.6, 12, true], ['tongs', 46, 12], ['anvil', 65.6, 9], ['coal1', 88.4, 9], ['brazier', 92, 9], ['barrow', 101, 9, true], ['rubble', 142.6, 9], ['anvil', 170, 9], ['tongs', 156.4, 18], ['coal', 141.8, 27, true], ['barrow', 157, 36], ['brazier', 174, 36], ['rubble', 197, 4], ['rubble', 188, 4, true]];
/** What hangs on chains: from where to where, how high, and what it hangs from. */
const HUNG: readonly (readonly [x0: number, x1: number, y: number, roof: number])[] = [[8, 12, 15, 44], [72, 79, 16, 40], [88, 92, 18, 40], [107, 113, 13, 27], [127, 133, 13, 27], [117, 123, 16, 27]];
/** The launder over the quay: from where to where, and how high its foot is. The pipes with the sea in them, and how high they lie. */
const RUN = { from: -25.6 * CELL, to: 24 * CELL, at: 446 } as const, PIPE = 40, STREAM = 7;
/** How far the river's picture stands over its line. How fast it goes by, in dots a tick. */
const OVER = 13, DRIFTS = .22, PICS = 8, HOLDS = 7;
/** In such steps its light fades beyond the hall. */
const FADES = 17;
/** Where the bands lie over the face, the last to go first. */
const BANDS = [20, 66, 103] as const;
const NEAR: readonly (readonly [x: number, name: string, seen: number])[] = [[-760, 'near0', -108], [560, 'near1', 50], [1290, 'near0', -98], [2120, 'near1', 44], [3560, 'near0', -104], [4460, 'near1', 40]];

export class Soot extends Scape<Works> {
  private crank: Turned | null = null; private glow: HTMLCanvasElement | null = null; /** When each gallery and the floor broke is in the rules. When each lump of the greatest began to fall is, too. */
  constructor(v: View) { super(v, { rooms: [], sea: 150, gaps: [[-31, -27], [-16, -12]], pools: [], rings: [], rotten: [], whole: () => true, fills: true, stars: STARS, hearths: HEARTHS }, TINT); }

  /* ---------- what happens ---------- */
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, x = b.x, y = FEET + b.z, r = Math.random;
    if (b.what === 'melts') { v.flares.add('crown', x, y - 1, b.n > 2 ? 4 : 3, 'iron'); v.flares.add('melt', x, y, b.n > 2 ? 4 : 3, 'iron'); for (let k = 0; k < 26; k++) v.bit(x + (r() - .5) * 20, y - 2, (r() - .5) * 3.6, -1.6 - r() * 4.2, 26 + r() * 34, HOT[k % 5], .17); for (let k = 0; k < 3; k++) v.puff(x + (k - 1) * 10, y - 16, 34 + k * 6, 11, 'soot', 0, (k - 1) * .3, -.7); }
    if (b.what === 'valve') { v.flares.add('clash', x - 6, y - 34, 2, 'iron', w.hero.face); v.spray(x, y - 34, 14, SEA, 0, y); }
    if (b.what === 'lead') { const u = y - 10; v.flares.add('melt', x - 8, u, 2, 'iron'); for (let k = 0; k < 26; k++) v.bit(x - 8 - r() * 5, u - 20 - r() * 56, -r() * .7, r() * .5, 34 + r() * 40, LEAD[k % 3], .1); for (let k = 0; k < 3; k++) v.puff(x - 12, u - 30 - k * 18, 30 + k * 6, 9, 'smoke', 0, -.3, -.5); }
    if (b.what === 'douse') { for (let k = 0; k < 7; k++) v.puff(x + (k - 3) * 9, y - 30 - r() * 44, 40 + r() * 26, 13 + r() * 6, 'amber', 0, (k - 3) * .22, -.6 - r() * .5); v.flares.add('crown', x, y, 3, 'tide'); v.spray(x, y - 60, 30, SEA, 0, y); }
    if (b.what === 'stamps') { const half = b.n / 2; for (const s of [-1, 1]) { v.kick(x + s * half * .8, y, s * 1.6); for (let k = 0; k < 7; k++) v.bit(x + s * (half - 4 + r() * 6), y - 1, s * (.6 + r() * 2.4), -r() * 2, 24 + r() * 22, k % 4 ? TINT.grit[k % 3] : HOT[2], .16); } if (b.n > 190) for (const s of [-1, 1] as const) { v.flares.add('wash', x + s * 48, y + 1, 4, 'smoke', s); v.flares.gush(x + s * 46, y, 3, 'smoke', s, -1.1); v.flares.add('land', x + s * 40, y + 1, 3, 'smoke', s, 3); } }
    if (b.what === 'gate') { v.spray(x, y - 3, 22, TINT.dirt, 0, y); for (const s of [-1, 1]) v.kick(x + s * 8, y, s * 1.5); }
    if (b.what === 'gallery') { for (let k = 0; k < 40; k++) v.bit(x + (r() - .5) * 136, y + r() * 14, (r() - .5) * 2.4, -r() * 2.4, 40 + r() * 34, TINT.grit[k % 3], .17); for (let k = 0; k < 5; k++) v.puff(x + (k - 2) * 26, y, 34 + r() * 16, 13, 'soot', 0, (k - 2) * .2, .2); }
    if (b.what === 'floor') { for (let k = 0; k < 90; k++) v.bit(x + (r() - .5) * 310, y + r() * 20, (r() - .5) * 2.4, -r() * 2.6, 50 + r() * 50, k % 9 ? TINT.grit[k % 3] : HOT[k % 5], .15); for (let k = 0; k < 14; k++) v.puff(x + (r() - .5) * 290, y + r() * 50, 44 + r() * 40, 15 + r() * 10, 'soot', 0, (r() - .5) * .8, .3 + r() * .7); }
  }
  fresh() { super.fresh(); this.burnt = -1; }
  tick(w: World) {
    const cold = !w.stoker || w.stoker.hp <= 0; this.burnt = this.burnt < 0 ? cold ? 1 : 0 : Math.max(0, Math.min(1, this.burnt + (cold ? .004 : -.02)));
    super.tick(w); const r = this.rules(w), v = this.v, t = this.time, R = Math.random, seen = (x: number, more = 60) => x > w.cam - more && x < w.cam + W + more, bit = (x: number, y: number, k: number) => v.bit(x, y, (R() - .5) * .5, -.4 - R() * .9, 50 + R() * 60, HOT[1 + k % 4], -.004);
    if (t % 4 === 0) { const x = w.cam + R() * W; if (x > 45 * CELL && x < 93 * CELL && !r.land.stone(Math.floor(x / CELL), Math.floor(LEVEL / CELL)) && !this.set(r, x)) bit(x, FEET - LEVEL + 3, t >> 2); } // what flies up off the river
    for (const [i, x] of LEAKS.entries()) { const q = r.leak(i), foot = FEET - 240; if (q < 0 || !seen(x)) continue; if (q >= 30 && q < LEAK.drips + 26 && q % 12 === 0) for (let k = 0; k < 5; k++) v.bit(x + (R() - .5) * 4, foot - 2, (R() - .5) * 2.4, -.6 - R() * 1.4, 16, HOT[k], .16); if (q === LEAK.drips + STREAM) { v.flares.add('crown', x, foot, 3, 'iron'); v.flares.add('melt', x, foot, 2, 'iron'); } if (q > LEAK.drips + STREAM && q < LEAK.drips + LEAK.falls && q % 3 === 0) { v.bit(x, foot - 3, (R() - .5) * 4, -1 - R() * 2.6, 24 + R() * 20, HOT[q % 5], .18); if (q % 9 === 0) v.flares.add('crown', x + (R() - .5) * 8, foot, 2, 'iron'); } }
    for (const [i, q] of VALVES.entries()) { const k = r.crust.water(i); if (!k || r.crust.t[i] < 9) continue; const x = q.from + 6 + R() * (q.to - q.from - 12); if (!seen(x)) continue; if (t % 2 === 0) v.puff(x, FEET - LEVEL - 9, 40 + R() * 34, 9 + R() * 9, 'amber', 0, (R() - .5) * .5, -.7 - R() * .7); if (t % 5 === 0) v.flares.add('crown', x, FEET - LEVEL + 1, 2, 'tide'); if (t % 3 === 0) bit(x, FEET - LEVEL, t); }
    for (const [i, q] of SHOWERS.entries()) { const k = r.rains[i]; if (k < STREAM || k > SHOWER.lasts || !seen(q.falls)) continue; const x = q.falls + (R() - .5) * SHOWER.half * 1.9; if (t % 4 === 0) v.flares.add('crown', x, FEET - SEAL.at, 1, 'tide'); if (t % 9 === 0) v.puff(x, FEET - SEAL.at - 6, 34 + R() * 20, 8 + R() * 6, 'amber', 0, 0, -.5); v.bit(x, FEET - SEAL.at - 2, (R() - .5) * 2, -R() * 1.6, 18, SEA[t % 4], .16); }
    if (r.melted > 0 && r.melted < 60 && seen(SEAL.x)) for (let k = 0; k < 2; k++) v.bit(SEAL.x - 8 + R() * 3, FEET - SEAL.at - R() * 90, 0, .4 + R(), 40, LEAD[(t + k) % 3], .1);
    for (const [i, s] of HAMMERS.entries()) { const k = r.stamps.near(i); if (k > .55 && seen(s.x) && t % 5 === 0) v.bit(s.x + (R() - .5) * 26, FEET - s.at - r.stamps.h[i] - 50 - R() * 60, 0, .3, 40, TINT.grit[t % 3], .1); }
    const m = r.maul; if (seen(m.a.x) && m.sure > .15 && t % 3 === 0) v.bit(m.a.x + (R() - .5) * 70, FEET - LOFT.at - m.a.y - MAUL.tall - R() * 30, 0, .3 + R(), 46, k3(t) ? TINT.grit[t % 3] : HOT[2], .11); const q = m.runs; if (q >= 0 && q < RUNS.drips && q % 12 === 4) v.bit(m.a.x + (R() - .5) * 8, FEET - LOFT.at - 370, 0, .5, 60, HOT[q % 2], .17); if (q > RUNS.drips && q < RUNS.drips + RUNS.pours) { const y = FEET - LOFT.at - m.a.y - MAUL.tall; v.bit(m.a.x, y, (R() - .5) * 5, -1 - R() * 2.6, 30, HOT[t % 5], .18); if (t % 6 === 0) v.flares.add('crown', m.a.x + (R() - .5) * 12, y + 2, 2, 'iron'); }
    if (r.part === 'maul' && m.state === 'lies' && m.bands < MAUL.bands && t % 7 === 0) v.puff(m.a.x + (R() - .5) * 60, FEET - LOFT.at - 90, 40, 9, 'soot', 0, 0, -.6);
  }
  /** Whether a crust lies over the river there. */
  private set(r: Works, x: number) { return VALVES.some((v, i) => x > v.from && x < v.to && r.crust.hard(i) > .3); }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { const u = x / CELL, v = y / CELL; if (u < 34) return 0; if (u < 99) return 1; if (u < 138) return 2; if (u < 174) return 3; return v < 34 ? 5 : 4; }
  protected moon(n: number) { return n === 4 ? undefined : { x: n === 2 ? 305 : 330, a: n === 2 ? .66 : .6 }; }
  protected falls(n: number) { return n === 4 ? ['works-loft', -.12, .99] as const : undefined; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x * CELL - w.cam))), Y = (y: number) => Math.max(0, Math.min(H, Math.round(FEET + up - y * CELL))), l: Part[] = [];
    ROOMS.forEach(([x0, x1, low, top], n) => { const x = X(x0), y = Y(top), q = { n, x, y, w: X(x1) - x, h: Y(low) - y }; if (q.w > 0 && q.h > 0) l.push(q); }); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const [x0, x1, , , name] = ROOMS[n], im = this.v.img[name], k = im.width / FINE, tall = im.height / FINE, mid = n ? (x0 + x1) / 2 * CELL - W / 2 : -500, by = n === 1 ? .12 : .1, x = Math.max(W - k, Math.min(0, Math.round((W - k) / 2 - (cam - mid) * by)));
    const y = n === 0 ? H - tall + (high - 218) * .3 : n === 1 ? -150 + (high - 150) * .3 : n === 2 ? FEET + high - 180 - 454 : n === 3 ? H - tall + (high - 200) * .165 : n === 4 ? -164 + (high - 750) * .4 : H - tall + 30; return [[name, x, Math.round(n === 1 || n === 2 || n === 4 ? y : Math.max(H - tall, Math.min(0, y)))]];
  }

  /** What is under the last floor one only sees when that is gone. */
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { if (n === 5 && !this.gone) { c.fillStyle = TINT.dark; c.fillRect(0, 0, W, H); } else { super.back(c, n, cam, high); if (n === 2) this.furnace(c, cam, high); } }
  private gone = false; private burnt = 0;
  /** What burns behind the bars, filmed: three fires, each at another moment of its own, the coal and the bars before them. When nobody feeds it any more it sinks into the coal. */
  private furnace(c: CanvasRenderingContext2D, cam: number, high: number) {
    const [[, x, y]] = this.lies(2, cam, high), im = this.v.img['works-blaze'], [bw, bh] = MOUTH.cell, t = Math.floor(this.time / LICK), b = this.box('bars'); c.save(); c.beginPath(); c.rect(x + MOUTH.x, y + MOUTH.y, b[2], b[3]); c.clip();
    for (const [u, v, from, flip] of MOUTH.fires) { const i = (t + from) % 32, w = Math.round(Math.max(0, this.burnt) * 84); c.save(); c.translate(x + u, y + v - bh + w); if (flip) c.scale(-1, 1); c.drawImage(im, i % 8 * bw, (i >> 3) * bh, bw, bh, -bw / 2, 0, bw, bh); c.restore(); } this.put(c, 'bars', x + MOUTH.x, y + MOUTH.y); c.restore();
  }

  /* ---------- what stands there ---------- */
  far(w: World) { const r = this.rules(w); this.gone = r.part === 'over' && r.maul.t > 90; super.far(w); }
  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.launder(w, c); this.pipes(w, c); this.chains(w, c); this.river(w, c); this.stamping(w, c);
    this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.gleams(w, c); for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip); this.winch(w, c); this.doors(w, c); this.ladle(w, c); this.valves(w, c); this.floor(w, c); this.greatest(w, c);
    this.hearths(w, c); this.stars(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  /** Something that falls and never ends: the same strands go by, downwards. From where to where, how fast, and how wide of it one sees. */
  private strands(c: CanvasRenderingContext2D, n: 'pour' | 'spill', x: number, top: number, low: number, run: number, wide = 99, off = 0) {
    const b = this.box(n), m = Math.min(b[2], wide), u = Math.max(0, Math.min(b[2] - m, ((b[2] - m) >> 1) + off)); for (let y = Math.round(top), k = ((-Math.round(run) % b[3]) + b[3]) % b[3]; y < low;) { const h = Math.min(b[3] - k, Math.round(low) - y); if (h <= 0) break; this.put(c, n, x - (m >> 1), y, [u, k, m, h]); y += h; k = 0; }
  }
  /** One drop of it, with the thread it draws after it. */
  private drop(x: number, y: number, long: number) { const g = this.v.ink; for (let k = 0; k < long; k++) if (k < 3 || grain(k * .9, x) > .3) g.dot(x, y - 3 - k, g.color(HOT[k < 3 ? 1 : k < long * .6 ? 2 : 3])); for (let v = -3; v < 3; v++) for (let u = v < -1 ? 0 : -1; u <= (v === 2 ? 0 : 1); u++) g.dot(x + u, y + v, g.color(HOT[u ? 1 : 0])); }
  /** A stream with a front and an end of its own: both run out into a few thin strands. */
  private stream(c: CanvasRenderingContext2D, x: number, top: number, low: number, run: number, head: boolean, foot: boolean) {
    const n = 26, a = head ? Math.min(low, top + n) : top, b = foot ? Math.max(a, low - n) : low, s = Math.floor(run / 27); this.strands(c, 'pour', x, a, b, run);
    for (const [on, y0, d] of [[head, a, -1], [foot, b, 1]] as const) if (on) for (let q = -8; q <= 8; q++) { const long = Math.round((1 - Math.abs(q) / 11) * 12 + (grain(q * .8 + d * 9, s) - .3) * 34); if (long > 0) this.strands(c, 'pour', x + q, d < 0 ? y0 - long : y0, d < 0 ? y0 : Math.min(y0 + long, low + 6), d < 0 ? run - long : run + b - a, 1, q); }
  }
  /** The trough over the quay. Where it is worn through it runs over. */
  private launder(w: World, c: CanvasRenderingContext2D) {
    const X = (x: number) => Math.round(x - w.cam), b = this.box('launder'), foot = FEET - RUN.at; if (X(RUN.to) < -20) return; const top = foot - 42; for (let x = RUN.from; x < RUN.to; x += b[2]) { const u = X(x), m = Math.min(b[2], RUN.to - x); if (u > W || u + b[2] < 0) continue; for (const d of [6, 58]) this.chain(c, u + d, top + 4, top - 90); this.put(c, 'launder', u, top, [0, 0, m, b[3]]); } const e = this.box('launder1'); this.put(c, 'launder1', X(RUN.from) - e[2] + 2, top);
    for (const [i, x] of LEAKS.entries()) { const u = X(x), s = this.box('spout'); if (u < -40 || u > W + 40) continue; const t = this.rules(w).leak(i) - LEAK.drips, from = top + 7, low = FEET - 240 + 3; this.put(c, 'spout', u - (s[2] >> 1), top); if (t >= 0 && t < LEAK.falls + STREAM) this.stream(c, u, t > LEAK.falls ? from + (low - from) * (t - LEAK.falls) / STREAM : from, Math.min(low, from + (low - from) * t / STREAM), this.time * 9, t > LEAK.falls, t < STREAM); if (t < 0) for (let k = 0; k < 4; k++) { const d = t + LEAK.drips - k * 12, v = from + 6 + .16 * d * d; if (d >= 0 && v < low - 6) this.drop(u + (k % 3 - 1) * 3, Math.round(v), Math.round(4 + d * .4)); } this.v.ink.flush(c); }
  }
  /** The old main with the sea in it, along the wall: where it is open it falls on the river, or on him. */
  private pipes(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), X = (x: number) => Math.round(x - w.cam), b = this.box('pipe'), lay = (from: number, to: number, y: number) => { for (let x = from; x < to; x += b[2] - 3) if (X(x) < W && X(x) > -b[2]) this.put(c, 'pipe', X(x), y - 11, [0, 0, Math.min(b[2], Math.ceil(to - x)), b[3]]); };
    for (const [i, v] of VALVES.entries()) { const y = FEET - v.y - PIPE, x0 = Math.min(v.x, v.from), x1 = Math.max(v.x, v.to), k = r.crust.water(i), t = r.crust.t[i]; if (X(x1) < -20 || X(x0) > W + 20) continue; for (let x = v.from + 20; x < v.to; x += 96) this.chain(c, X(x), y - 4, FEET - 40 * CELL);
      if (k > 0) for (let q = 0, x = v.from + 9; x < v.to - 6; q++, x += 4 + grain(q * 3.1, i) ** 1.6 * 24) { const s = grain(q * 7.7, i * 3.3); if (s * .9 > k) continue; const far = Math.min(1, (t - s * 9) / (9 + i * 7)); if (far > 0) this.strands(c, 'spill', X(x), y + 6 + (k < 1 && t > CRUST.pours / 2 ? (1 - k) * 60 : 0), y + 6 + (FEET - LEVEL - y - 4) * far, this.time * 8 + q * 61, 5 + Math.round(grain(q * 2.3, i * 7) ** 2 * 21)); } lay(x0, x1, y); }
    for (const [i, v] of SHOWERS.entries()) { const y = FEET - v.y - PIPE, t = r.rains[i], d = Math.sign(v.falls - v.x); if (X(v.falls) < -90 || X(v.falls) > W + 90) continue; if (t >= 0 && t < SHOWER.lasts + STREAM) for (let q = -2; q <= 2; q++) { const s = grain(q * 5.1, i * 2.7), far = Math.min(1, (t - s * 5) / STREAM), dry = Math.max(0, (t - SHOWER.lasts + s * 14) / STREAM); if (far > 0 && dry < 1) this.strands(c, 'spill', X(v.falls) + q * 13, y + 6 + Math.max(0, dry) * 130, y + 6 + (FEET - SEAL.at - y - 4) * far, this.time * 8 + q * 47, 12 + Math.round(s * 12)); } lay(Math.min(v.x, v.falls + d * SHOWER.half), Math.max(v.x, v.falls + d * SHOWER.half), y); }
  }
  private valves(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), b = this.box('valve'), one = (x: number, y: number, open: boolean) => { const u = Math.round(x - w.cam); if (u < -40 || u > W + 40) return; this.put(c, 'valve', u - (b[2] >> 1), FEET - y - PIPE - 22); if (!open && this.time % 96 < 14) this.v.flares.put(c, 'glint', this.time % 96 / 2.6, u + 8, FEET - y - PIPE - 12, 1, 'amber'); }; for (const [i, v] of VALVES.entries()) one(v.x, v.y, r.crust.t[i] >= 0); for (const [i, v] of SHOWERS.entries()) one(v.x, v.y, r.rains[i] >= 0);
  }
  private chains(w: World, c: CanvasRenderingContext2D) { for (const [x0, x1, y, roof] of HUNG) for (const x of [x0 * CELL + 8, x1 * CELL - 8]) { const u = Math.round(x - w.cam); if (u > -8 && u < W + 8) this.chain(c, u, FEET - y * CELL + 2, FEET - roof * CELL); } }
  /** The river, the black that sets on it, and how that breaks again. */
  private river(w: World, c: CanvasRenderingContext2D) {
    const x0 = Math.max(0, Math.round(44 * CELL - w.cam)), x1 = Math.min(W, Math.round(94 * CELL - w.cam)); if (x1 <= x0) return; const r = this.rules(w), y = FEET - LEVEL, name = 'melt' + Math.floor(this.time / HOLDS) % PICS, b = this.box(name), at = Math.round(w.cam - this.time * DRIFTS); c.fillStyle = TINT.dark; c.fillRect(x0, y - OVER + 8, x1 - x0, 200);
    for (let x = -((at % b[2]) + b[2]) % b[2]; x < x1; x += b[2]) { const p = Math.max(0, x0 - x), m = Math.min(b[2], x1 - x) - p; if (m > 0) this.put(c, name, x + p, y - OVER, [p, 0, m, b[3]]); }
    const s = this.box('slag'); for (const [i, v] of VALVES.entries()) { const hard = r.crust.hard(i), t = r.crust.t[i]; if (hard <= 0) continue; const cracks = r.crust.cracks(i), sinks = t > CRUST.sets + CRUST.bears ? (1 - hard) * 24 : 0, long = v.to - v.from, u0 = Math.round(v.from - w.cam); if (u0 > W || u0 + long < 0) continue;
      for (let q = 0, x = 0; x < long; q++) { const wide = Math.min(long - x, 11 + Math.floor(grain(q * 4.7, i * 9.1) * 19)), sets = t < CRUST.sets ? hard * 1.35 - grain(q * 6.3, i * 2.1) : 1; if (sets > 0) { const bob = cracks > .3 ? Math.round(Math.sin(this.time * .3 + q * 2) * cracks * 1.4) : 0, deep = Math.round(sets < .3 ? (1 - sets / .3) * 7 : 0), a = Math.round((v.from + x) % s[2]), m = Math.min(wide, s[2] - a), Y = Math.round(y - CRUST.thick - 5 + deep + bob + sinks * (1 + grain(q * 2.9, 5) * .7)), high = Math.max(2, s[3] - deep - Math.round(sinks)); this.put(c, 'slag', u0 + x, Y, [a, 0, m, high]); if (m < wide) this.put(c, 'slag', u0 + x + m, Y, [0, 0, wide - m, high]); } x += wide; }
      if (cracks > 0) { const g = this.v.ink; for (let q = 0; q < long / 17; q++) { let x = u0 + 9 + q * 17 + Math.floor(grain(q * 3.3, i) * 9); const all = Math.floor((s[3] - 6) * Math.max(0, cracks * 1.5 - grain(q * 8.1, 2) * .5)); for (let d = 0; d < all; d++) { x += grain(d * .7, q * 5.5) > .62 ? 1 : grain(d * .9, q * 7.1) > .62 ? -1 : 0; const Y = y - CRUST.thick + 21 - d; g.dot(x, Y, g.color(HOT[d < all * .4 ? 1 : 2])); if (cracks > .5 && d < all * .7) g.dot(x + 1, Y, g.color(HOT[3])); } } g.flush(c); } }
  }
  /** What the river does to everything around it: it only makes brighter what is there. */
  private gleams(w: World, c: CanvasRenderingContext2D) {
    const X = (x: number) => Math.round(x - w.cam), from = 44 * CELL, to = 94 * CELL; if (X(to) < -FADES * 6 || X(from) > W + FADES * 6) return; const im = this.glow ??= risesOf(), a = ((Math.round(w.cam) % 640) + 640) % 640, k = .84 + Math.round(Math.sin(this.time / 9) * 1.4) * .05;
    const part = (x0: number, x1: number, on: number) => { if (x1 <= 0 || x0 >= W) return; c.save(); c.beginPath(); c.rect(x0, -this.up, x1 - x0, H); c.clip(); c.globalCompositeOperation = 'color-dodge'; c.globalAlpha = k * on; for (const x of [-a, 640 - a]) c.drawImage(im, x, FEET - LEVEL - 170); c.restore(); };
    part(X(from), X(to), 1); for (let q = 0; q < 6; q++) { const on = (6 - q) / 7; part(X(to) + q * FADES, X(to) + (q + 1) * FADES, on); part(X(from) - (q + 1) * FADES, X(from) - q * FADES, on); } // through the doorways it reaches a little further, and less with every step
  }

  /* ---------- iron that moves ---------- */
  private winch(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), X = (x: number) => Math.round(x - w.cam), x = X(WHEEL.x), b = this.box('winch'), y = FEET - WHEEL.at + 4 - b[3], roof = FEET - 540; if (x < -120 || x > W + 420) return; this.chain(c, x + 30, y + 34, roof); this.put(c, 'winch', x - 37, y); const k = this.box('crank'), a = (this.crank ??= new Turned(() => this.sheet, k, [k[2] >> 1, k[3] >> 1])).at(r.hoist.up * 25 % (Math.PI * 2)); c.drawImage(a.im, x - a.x, y + 36 - a.y);
    const s = r.hoist.stone, q = this.box('stone'), u = X(STONE.x), v = FEET - Math.round(s.top) - 37; this.chain(c, u, v + 6, roof); this.put(c, 'stone', u - (q[2] >> 1), v);
  }
  private doors(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), one = (n: string, x: number, at: number, h: number, up: number, shakes = 0) => { const u = Math.round(x - w.cam); if (u < -30 || u > W + 30) return; const b = this.box(n), high = Math.max(7, Math.round(h * (1 - up))), top = FEET - at - h; for (let v = 0; v < high;) { const m = Math.min(high - v, b[3]); this.put(c, n, u - (b[2] >> 1) + shakes, top + high - v - m, [0, Math.max(0, b[3] - m - (v ? 14 : 0)), b[2], m]); v += m; } };
    one('gate', GATE.x, GATE.at, GATE.h, r.hoist.up, r.turning && this.time % 9 < 2 ? 1 : 0); one('door', SEAL.x, SEAL.at, SEAL.h, 1 - r.shut.seal); one('door', BEHIND.x, BEHIND.at, BEHIND.h, 1 - r.shut.behind);
    if (r.melted >= 34) return; const u = Math.round(SEAL.x - w.cam), b = this.box('lead'); if (u < -40 || u > W + 40) return; for (const [i, y] of [96, 70, 47, 26].entries()) { if (i % 2 < r.lead && r.lead) { if (r.melted < 0 && i % 2 === 0) continue; } const run = r.melted > 0 ? r.melted * (1 + i * .3) : 0; if (y - run < 6) continue; this.put(c, 'lead', u - 14, FEET - SEAL.at - y + run, [(i * 23) % (b[2] - 28), 0, 28, b[3]]); }
  }
  /** What travels over the river. What is in it has a skin already, and that bears him. */
  private ladle(w: World, c: CanvasRenderingContext2D) {
    const s = this.rules(w).land.slab('ladle')!, x = Math.round(s.x + s.w / 2 - w.cam), y = FEET - LADLE.top, b = this.box('ladle'), on = this.rules(w).land.on(w.hero) === s ? 1 : 0; if (x < -60 || x > W + 60) return; this.chain(c, x, y - 40 + on, FEET - 40 * CELL); this.put(c, 'ladle', x - (b[2] >> 1), y - 44 + on); this.put(c, 'slag', x - 27, y - 4 + on, [84, 0, 54, 10]); const g = this.v.ink; for (let u = -26; u < 27; u++) if (grain(u * .4, this.time * .02) > .5) g.dot(x + u, y + 6 + on, g.color(HOT[grain(u * .7, this.time * .05) > .5 ? 1 : 3])); g.flush(c);
  }
  /** One hammer: its foot at y, and its shaft as far up as the stone over it. */
  private hammer(c: CanvasRenderingContext2D, n: 'hammer' | 'hammer1', x: number, y: number, roof: number) { const b = this.box(n), left = x - (b[2] >> 1), body = n === 'hammer' ? 118 : 74, cut = n === 'hammer' ? 54 : 36, long = body - cut - 4; this.put(c, n, left, y - b[3] + body, [0, body, b[2], b[3] - body]); for (let v = y - b[3] + body; v > roof; v -= long) { const m = Math.min(long, v - roof); this.put(c, n, left, v - m, [0, cut + long - m, b[2], m]); } }
  private stamping(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), X = (x: number) => Math.round(x - w.cam); for (const [i, s] of HAMMERS.entries()) { const u = X(s.x); if (u < -70 || u > W + 70) continue; const near = r.stamps.near(i), shakes = near > .5 && this.time % 4 < 2 ? 1 : 0; this.hammer(c, 'hammer', u + shakes, FEET - s.at - Math.round(r.stamps.h[i]) + 3, FEET - [26, 35, 58][i] * CELL); }
    const m = r.maul; for (const [i, s] of LOFT.sides.entries()) { const u = X(s.x); if (u < -60 || u > W + 60) continue; const next = m.which === i && m.state === 'up' ? m.t - m.k : -99, gone = m.broke[i] < 0 ? 0 : Math.min(260, m.broke[i] * 3), h = next > -STAMP.fall && next <= 0 ? 118 * (1 - ((next + STAMP.fall) / STAMP.fall) ** 2) : hangs(m.side[i] + 34, 118, 9999), shakes = next > -40 && next < 0 && this.time % 4 < 2 ? 1 : 0; this.hammer(c, 'hammer1', u + shakes, FEET - s.at - Math.round(h + gone) + 3, FEET - 56 * CELL); }
  }
  /** The floor under the greatest, and the galleries beside it. */
  private floor(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), X = (x: number) => Math.round(x - w.cam), b = this.box('top'), x = X(LOFT.floor[0]), wide = LOFT.floor[1] - LOFT.floor[0], y = FEET - LOFT.at, m = r.maul, t = r.part === 'over' ? m.t : -1; if (x > W + 20 || x < -wide - 20) return; const n = 8, one = wide / n;
    for (let k = 0; k < n; k++) { const q = t - 90 - Math.abs(k - 3.5) * 3, off = q > 0 ? Math.round(.24 * q * q) : t > 20 ? Math.round(Math.max(0, t - 20) / 70 * (3 - Math.abs(k - 3.5) * .7)) + (this.time + k * 3) % 7 % 2 * (t > 50 ? 1 : 0) : 0; if (y + off + this.up < H + 40) this.put(c, 'top', x + k * one, y - 15 + off, [40 + k * one, 0, one, t < 0 ? 40 : b[3]]); }
    const g = this.v.ink; if (t > 8 && t < 100) for (let k = 0; k < 7; k++) { let u = x + wide / 2 + (k - 3) * 16, v = y - 6; const all = Math.min(70, (t - 8) * 1.4), d = Math.sign(k - 3 || 1); for (let q = 0; q < all; q++) { u += grain(q * .4, k * 3.7) > .4 ? d : 0; v += grain(q * .5, k * 5.1) > .7 ? 1 : 0; if (v > y + 7) break; g.dot(u, v, g.color(q % 9 === 4 ? HOT[2] : TINT.dark)); g.dot(u, v + 1, g.color(TINT.dark)); } } g.flush(c);
    for (const [i, s] of m.galleries.entries()) { const u = X(i ? 201 * CELL : 176 * CELL), v = FEET - 40 * CELL - 2, B = this.box('wood'), all = 140, q = m.broke[i]; if (q < 0) { this.put(c, 'wood', u, v, [i * 60, 0, all, B[3]]); if (i) this.put(c, 'woodend', u - 5, v); else this.put(c, 'woodend1', u + all - 1, v); if (s.on) for (const d of [i ? 8 : all - 9]) this.chain(c, u + d, v + 2, FEET - 56 * CELL); continue; } if (q < 60) for (let k = 0; k < 5; k++) this.put(c, 'wood', u + k * 28 + Math.round((k - 2) * q * .2), v + Math.round(.2 * q * q * (1 + k % 3 * .12)), [i * 60 + k * 28, 0, 27, B[3] - 6]); }
  }
  /** The greatest of them: a face that sleeps, and the bands that hold it together, one over its mouth. */
  private greatest(w: World, c: CanvasRenderingContext2D) {
    const m = this.rules(w).maul, a = m.a, x = Math.round(a.x - w.cam), roof = FEET - 56 * CELL, face = this.box('face0'), left = x - (face[2] >> 1); if (x < -90 || x > W + 90) return; const foot = FEET - LOFT.at + 3;
    if (m.state === 'broken') { const t = m.t, free = (k: number) => Math.min(Math.max(0, a.y) + k, .22 * t * t); for (const [i, dx, k] of [[2, 0, 0], [0, -1, 47], [1, 1, 47]] as const) { const y = foot - face[3] - Math.round(a.y) + Math.round(free(k)), off = Math.round(dx * Math.min(26, t * .9)); if (y + this.up < H + 20) this.put(c, 'lump' + i, left + off, y); } this.chain(c, x, foot - 130 - Math.min(400, t * 6), roof); return; }
    const y = foot - Math.round(a.y) - face[3], sure = m.sure, shakes = sure > .3 && this.time % 4 < 2 ? 1 : 0, u = left + shakes; for (const d of [-34, 0, 34]) this.chain(c, x + d + shakes, y + 8, roof); const q = m.runs; if (q > RUNS.drips - 5 && q < RUNS.drips + RUNS.pours) { const k = Math.min(1, (q - RUNS.drips + 5) / 6); this.stream(c, x, y - 260, y - 260 + 268 * k, this.time * 9, false, k < 1); }
    if (m.t === 0 && a.y === 0 && m.state === 'sleeps') return; this.put(c, 'face' + (MAUL.bands - Math.max(1, m.bands)), u, y); for (let k = 0; k < m.bands; k++) this.put(c, 'strap', u, y + BANDS[k]); if (a.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5; this.put(c, 'face0', u, y); c.restore(); }
  }

  /* ---------- in front ---------- */
  /** The fire on whoever is near it: from the river, from what falls, and out of the oven. */
  protected fire(w: World, a: Actor, n: number): readonly [number, number] | null {
    const r = this.rules(w), y = (a.at ?? 0) + a.y; let k = 0, side = 1; if (n === 1) { k = Math.max(0, Math.min(1, 1.15 - (y - LEVEL) / 250)) * .9; side = a.x < 53 * CELL || a.x > 62 * CELL && a.x < 65 * CELL ? 1 : -1; } if (n === 2) { k = .5; side = a.x < 119.6 * CELL ? 1 : -1; }
    if (n === 0) for (const [i, x] of LEAKS.entries()) { const t = r.leak(i), d = Math.abs(a.x - x); if (t < LEAK.drips || d > 130) continue; const q = (1 - d / 130) * Math.max(0, Math.min(1, (LEAK.drips + LEAK.falls + 20 - t) / 20)); if (q > k) { k = q; side = x > a.x ? 1 : -1; } } if (n === 4 && r.maul.runs > RUNS.drips) { const d = r.maul.a.x - a.x; k = Math.max(0, .9 - Math.abs(d) / 170); side = d > 0 ? 1 : -1; } return k > .05 ? [k * side, k * .7] : null;
  }
  over(w: World) { const c = this.v.g, r = this.rules(w); for (const [i, x] of LEAKS.entries()) { const t = r.leak(i) - LEAK.drips; if (t > STREAM && t < LEAK.falls && Math.abs(x - w.cam - W / 2) < W) cast(c, 'fire', x - w.cam, FEET - 240, 60, 16, .5); } this.water(w, true); this.skin(w); }
  private pressed = 0; private dived = 0;
  /** The key for his blade at the first valve. And where the lead is only scratched by a cold blade: what he can do at the edge of the river. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene || h.hp <= 0) return null; if (r.crust.t[0] < 0 && h.y <= 0 && Math.abs(h.x - VALVES[0].x) < 34 && h.at === 9 * CELL) return ++this.pressed > 24 && this.pressed < 540 ? { keys: ['blade'], now: true } : null; this.pressed = 0;
    if (r.melted < 0 && w.hot <= 0 && r.cold > 0 && h.x > 82 * CELL && h.x < 88 * CELL) return ++this.dived < 1500 ? { keys: h.y > 0 ? ['down', 'blade'] : ['leap'], now: true } : null; return null;
  }
  front(w: World) { this.shafts(w); const c = this.v.g, cam = w.cam; for (const [x, name, seen] of NEAR) { const b = this.box(name), at = Math.round(x - cam * 1.32 + 400); if (at > -b[2] && at < W) this.put(c, name, at, seen < 0 ? -b[3] - seen : H - seen); } }
}
const k3 = (t: number) => t % 4 > 0;
/** The light over the river: in steps, uneven like stone, strongest at its line. */
const risesOf = (): HTMLCanvasElement => { const wide = 640, high = 220, g = sheet(wide, high), d = g.createImageData(wide, high); for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) { const e = x / wide * Math.PI * 2, far = y < 170 ? (170 - y) / 170 : (y - 170) / 50, k = 1 - far + (grain(Math.floor(x / 3) * 1.7, Math.floor(y / 2) * 2.3) - .5) * .12 + Math.sin(e * 3) * .05 + Math.sin(e * 7 + 1) * .04, s = Math.ceil(Math.max(0, Math.min(1, k)) * 6) / 6; if (s > 0) d.data.set([Math.round(150 * s ** .9), Math.round(78 * s), Math.round(22 * s), 255], (y * wide + x) * 4); } g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement; };
