// What the ship of the raiders looks like from inside and from its masts (hulk.ts): the night over the reeds, the hold with its bilge, the wall with the guns, the rigging, and everything she has slung through it. Only what is hers is warm in colour: whatever is knotted out of hemp here gives way, throws, holds or falls.
import { FINE, grain } from './ink';
import { ANCHOR, BORE, CASKS, GAPS, HALL, HEARTHS, HOIST, LASH, RINGS, SEA, SPARS, STARS, TRAPS, UNDER, WEBS, type Hulk } from './hulk';
import { GUN } from './gun';
import { CELL } from './land';
import { MOVES } from './moves';
import { FEET, H, Scape, W, type Part, type Pool, type Tint } from './scape';
import { Turned } from './turn';
import type { View } from './view';
import type { Sling } from './webs';
import type { Actor, Beat, World } from './world';

/** The colours of the night in there. */
const TINT: Tint = {
  name: 'hulk', dark: '#070a12', shade: 'rgba(7,10,18,.5)', chip: ['#21262f', '#8ea3b6'], grit: ['#6d7d8f', '#414a57', '#21262f'], dirt: ['#8ea3b6', '#535f6e', '#2a303a'], wood: ['#8ea3b6', '#535f6e', '#2a303a'], drops: ['#d6e9f2', '#6d7d8f'],
  air: [170, 198, 222], dust: ['#e2f3fa', '#8ea3b6'], hue: ['#c6d8e6', '#b4cbdc', '#b4cbdc'], sky: '#a4b8c8', rim: '#e2f3fa', fire: '#ff9c4a',
  sea: ['#0a0f18', 'rgba(8,13,22,.84)', '#b4cbdc', '#5f7488', '#414a57', '#2a303a'], skin: ['rgba(8,13,22,.5)', '#d6e9f2', '#7c93a8', '#343b47', '#8ea3b6', '#535f6e'],
};
/** What her ropes are made of, from their shadow to their light. */
const HEMP = ['#17130f', '#4d3e2e', '#83694b', '#c4a57a'] as const, THREADS = ['#c4a57a', '#83694b', '#4d3e2e', '#a3855f'];
/** Where the night is lightest when he begins, how far that goes along with him, and how strong it is on him. How low the sky ends, and how much of his climb it goes along with. */
const GLOW = { x: 518, by: .12, a: .8 } as const, FAR = { rises: .15 } as const;
/** From where to where there are boards behind him: the hold and the deck with the guns. Outside of that he sees the sky. In units. */
const HOLDS = { x0: -20, x1: 105 * CELL, top: 20 * CELL } as const, ARMED = { x0: 34 * CELL, x1: 105 * CELL, low: 21 * CELL, top: 30 * CELL } as const, WALL = { by: .82, bilge: SEA } as const;
/** Where the masts stand, in units, and which of them is seen from the other side. In the picture: where a mast's middle is, and in which row its foot. */
const MASTS: readonly (readonly [x: number, at: number, flip: boolean])[] = [[14.5 * CELL, 21 * CELL, false], [58.5 * CELL, 31 * CELL, true], [HALL.from - 8, HALL.at, false], [HALL.to + 10, HALL.at, true]], MAST = [152, 550] as const;
/** The yards are only what is left of them: which piece lies there, by the field it begins in. */
const YARDS: Readonly<Record<string, readonly [string, number]>> = { '13,29': ['spar', 10], '13,37': ['spar', 40], '27,36': ['spar', 70], '13,45': ['wood', 60], '55,39': ['spar', 0], '49,13': ['wood', 90], '74,12': ['wood', 20] };
/** Rags and ropes under them, and how far the wind moves those. */
const RAGS: readonly (readonly [name: string, x: number, y: number, far: number])[] = [['rag1', 316, 748, 5], ['rag0', 562, 728, 4], ['block', 404, 748, 3], ['rag0', 1106, 788, 4], ['rag1', 1160, 788, 5], ['block', 548, 728, 2], ['rag1', 270, 588, 3]];
/** Where her nets are tied: to the left, and to the right. */
const TIES: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [
  [[14.3 * CELL, 172], [21.4 * CELL, 214]], [[30.4 * CELL, 262], [39.6 * CELL, 392]], [[85.6 * CELL, 238], [92.6 * CELL, 392]], [[-8, 556], [272, 592]], [[404, 752], [552, 734]], [[284, 884], [284, 890]]];
/** Lamps of theirs that still burn: where, and from how high they hang. */
const LAMPS: readonly (readonly [x: number, y: number, from: number])[] = [[9.4 * CELL, 236, 398], [66 * CELL, 250, 398], [60.5 * CELL, 500, 598]];
/** What stands about. */
const THINGS: readonly (readonly [name: string, x: number, y: number])[] = [['cask', 57.4 * CELL, 100], ['cask', 35.2 * CELL, 100], ['cask', 91.6 * CELL, 100], ['cask', 25 * CELL, 420], ['cask', 27.2 * CELL, 420], ['cask', 26.1 * CELL, 450], ['cask', 51.6 * CELL, 620], ['chest', 82 * CELL, 420], ['cask', 78.6 * CELL, 260]];
/** The black things close to the eye: at which place, what, and how far it hangs into the picture or stands in it. */
const NEAR: readonly (readonly [x: number, name: string, low: number])[] = [[-420, 'near2', 84], [150, 'near0', -104], [1010, 'near2', 96], [1560, 'near0', -112], [2080, 'near2', 100]];
/** How long a mast's rope lives on after it has been cut, and how long the light of a hole takes to come. */
const LIMP = 26, COMES = 10;

export class Keel extends Scape<Hulk> {
  constructor(v: View) { super(v, { rooms: [], sea: SEA, gaps: GAPS, pools: [], rings: RINGS, rotten: [], stars: STARS, hearths: HEARTHS, own: (x, y) => x < -1 && y < 5 || x === -2 && y > 9 || x > 20 && x < 30 && y > 3 && y < 12 || x > 39 && x < 46 && y > 4 && y < 9, planks: (x, y) => YARDS[x + ',' + y] }, TINT); }
  fresh() { super.fresh(); this.glare(1); this.glare(2); this.pressed = 0; }
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z;
    if (b.what === 'flings') for (let k = 0; k < 10; k++) v.bit(b.x + (Math.random() - .5) * 60, y - Math.random() * 6, (Math.random() - .5) * 1.4, -Math.random() * 1.8, 40, THREADS[k % 4], .1);
    if (b.what === 'opens' || b.what === 'lash' || b.what === 'ropes') for (let k = 0; k < 34; k++) { const f = w.hero.face, q = Math.random(); v.bit(b.x + (Math.random() - .5) * 8, y - b.y + (Math.random() - .5) * 14, f * (.2 + q * 2.6) - (k % 5 ? 0 : f * 2), -Math.random() * 2.2, 26 + Math.random() * 40, THREADS[k % 4], .08); if (k < 3) v.puff(b.x + f * k * 5, y - b.y - k * 3, 20 + k * 6, 7, 'smoke', 0, f * .3, -.1); }
    if (b.what === 'noose' || b.what === 'ragged') v.spray(b.x, y - b.y - 20, 16, THREADS, 0, y); if (b.what === 'drops') v.spray(b.x, y - b.y - 30, 14, ['#b3202c', '#7d1420', '#4a0d16'], 0, y);
    if (b.what === 'trickle') for (let k = 0; k < 7; k++) v.bit(b.x + (Math.random() - .5) * 12, y + 26 + Math.random() * 40, (Math.random() - .5) * .3, .4 + Math.random(), 60, TINT.dirt[k % 3], .09);
    if (b.what === 'pierces') { v.spray(b.x, y + 34, 16, TINT.wood, 0, FEET - UNDER.at); v.puff(b.x, y + 40, 26, 12, 'smoke'); } if (b.what === 'sticks') { v.spray(b.x, y - 2, 20, TINT.wood, 0, y); for (const d of [-1, 1]) v.puff(b.x + d * 5, y - 3, 22, 8, 'smoke', 0, d * .5, -.1); }
    if (b.what === 'rolls') v.puff(b.x, y - 4, 26, 6 + b.n, 'smoke', 0, .5, -.1);
    if (b.what === 'bursts') { v.spray(b.x, y - 50, 46, TINT.wood, -2.2, y); for (let k = 0; k < 12; k++) v.puff(b.x + (Math.random() - .5) * 40, y - Math.random() * 170, 30 + Math.random() * 30, 10 + Math.random() * 12, 'smoke', 0, -Math.random(), 0); for (let k = 0; k < 14; k++) v.bit(b.x, y - 20 - Math.random() * 130, -1 - Math.random() * 4, -Math.random() * 2, 80, TINT.wood[k % 3], .16); }
    if (b.what === 'stops') { v.puff(b.x, y - 6, 30, 16, 'smoke'); v.spray(b.x, y - 4, 14, TINT.wood, -.6, y); } if (b.what === 'bobs') v.flares.add('ripple', b.x, y + 6, 3, 'tide');
    if (b.what === 'anchor') { v.flares.add('crown', b.x, y + 6, 4, 'tide'); v.flares.add('ripple', b.x, y + 8, 4, 'tide'); v.spray(b.x, y, 40, TINT.drops, 0, y + 20); } if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { return x > HOLDS.x0 && y < HOLDS.top ? 1 : x > ARMED.x0 && y < ARMED.top ? 2 : 0; }
  protected moon(n: number, cam: number) { return n ? undefined : { x: GLOW.x - (cam + 160) * GLOW.by, a: GLOW.a }; }
  protected falls(n: number) { return n === 1 ? ['hulk-hold', -.45, .9] as const : n === 2 ? ['hulk-guns', -.4, .9] as const : undefined; }
  protected veil(n: number) { return n ? ['#0b1119', .32] as const : null; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x - w.cam))), Y = (y: number) => Math.max(0, Math.min(H, Math.round(FEET + up - y))), l: Part[] = [{ n: 0, x: 0, y: 0, w: W, h: H }];
    for (const [n, x0, x1, top, low] of [[1, HOLDS.x0, HOLDS.x1, HOLDS.top, 0], [2, ARMED.x0, ARMED.x1, ARMED.top, ARMED.low - CELL]] as const) { const x = X(x0), y = Y(top), r = { n, x, y, w: X(x1) - x, h: (n === 1 ? H : Y(low)) - y }; if (r.w > 0 && r.h > 0) l.push(r); } return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const img = this.v.img, wide = (s: string) => img[s].width / FINE, tall = (s: string) => img[s].height / FINE; if (!n) return [['hulk-far', Math.round(-(cam + 160) * GLOW.by), Math.round(H - tall('hulk-far') + (high - 60) * FAR.rises)]];
    const name = n === 1 ? 'hulk-hold' : 'hulk-guns', k = wide(name), y = Math.round(FEET + high - (n === 1 ? WALL.bilge : ARMED.low - CELL)) - tall(name), l: [string, number, number][] = []; for (let x = -(((cam + 160) * WALL.by) % k); x < W; x += k) if (x + k > 0) l.push([name, Math.round(x), y]); return l;
  }
  protected fire(_w: World, _a: Actor): readonly [number, number] | null { return null; }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.rigs(w, c); this.beams(w, c); this.hangs(w, c); this.heaps(w, c);
    this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.moving(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** The bilge is a mirror, black and still. */
  protected water(w: World, front: boolean) { if (!front) super.water(w, false); }
  pool(w: World): Pool | null {
    const y = FEET - SEA, high = H - y - this.up; if (high <= 0 || high >= 128) return null; const at = (n: number) => Math.round(n * CELL - w.cam), parts = GAPS.map(([a, b]) => [Math.max(0, at(a)), Math.min(W, at(b))] as const).filter(([a, b]) => b > a); if (!parts.length) return null;
    return { x0: parts[0][0], x1: parts[parts.length - 1][1], parts, ends: [], y, high, dark: .8, tone: '5,9,16', sky: [1, y + this.up] };
  }
  /** Masts, their ropes, and her net between the last two of them. */
  private rigs(w: World, c: CanvasRenderingContext2D) {
    const X = (x: number) => Math.round(x - w.cam), img = this.v.img, net = img['hulk-net'], nx = X((HALL.from + HALL.to) / 2) - Math.round(net.width / FINE / 2); if (nx < W && nx + net.width / FINE > 0) c.drawImage(net, nx, FEET - HALL.at - 334, net.width / FINE, net.height / FINE);
    const m = img['hulk-masts'], wide = m.width / FINE, tall = m.height / FINE; for (const [x, at, flip] of MASTS) { const u = X(x); if (u < -wide || u > W + wide) continue; c.save(); c.translate(u, FEET - at - MAST[1]); if (flip) c.scale(-1, 1); c.drawImage(m, -MAST[0], 0, wide, tall); c.restore(); }
    this.rope(c, X(560), FEET - 742, X(290), FEET - 936, 8, 1); this.rope(c, X(664), FEET - 742, X(1170), FEET - 1130, 10, 1); this.rope(c, X(290), FEET - 960, X(1170), FEET - 1150, 60, 1);
    for (const [n, x, y, far] of RAGS) { const u = X(x), b = this.box(n); if (u < -b[2] - 20 || u > W + 20) continue; this.sways(c, n, u, FEET - y, far, x); }
  }
  /** It hangs from its first row, and the wind has the rest of it. */
  private sways(c: CanvasRenderingContext2D, n: string, x: number, y: number, far: number, seed: number) { const [, , bw, bh] = this.box(n), t = this.time, off = (r: number) => Math.round((Math.sin(t / 53 + seed) + .5 * Math.sin(t / 21 + seed - r / 14)) * far * (r / bh) ** 1.4); for (let r = 0; r < bh;) { const o = off(r); let k = 1; while (r + k < bh && off(r + k) === o) k++; this.put(c, n, x + o, y + r, [0, r, bw, k]); r += k; } }
  /** A rope between two points: it sags, and it is twisted out of short pieces. `hers`: whether it is one of those that are lighter. */
  private rope(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, sag = 0, thick = 2, hers = false) {
    const i = this.v.ink, n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)), flat = Math.abs(x1 - x0) > Math.abs(y1 - y0), [d, m, l] = hers ? [HEMP[1], HEMP[2], HEMP[3]] : thick > 1 ? ['#12161f', '#343b47', '#535f6e'] : ['#0c1018', '#12161f', '#12161f']; for (let q = 0; q <= n; q++) { const k = q / n, x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k + 4 * sag * k * (1 - k)), s = q % 4; if (x < -4 || x > W + 4 || y < -this.up - 4 || y > H - this.up + 4) continue; i.dot(x, y, i.color(s < 2 ? l : m)); if (thick > 1) i.dot(flat ? x : x + 1, flat ? y + 1 : y, i.color(s === 1 ? m : d)); } i.flush(c);
  }
  /** Where her needle has been the night comes in, and it falls straight down. */
  private beams(w: World, c: CanvasRenderingContext2D) {
    const n = this.rules(w).needle, y0 = FEET - UNDER.top + 2, y1 = FEET - UNDER.at - 2; for (const q of n.holes) { const x = Math.round(q.x - w.cam), k = Math.min(1, q.t / COMES); if (x < -12 || x > W + 12) continue; c.fillStyle = '#b4cbdc'; for (const [half, a] of [[4, .07], [2, .12], [1, .2]] as const) { c.globalAlpha = a * k; c.fillRect(x - half, y0, half * 2, y1 - y0); } c.globalAlpha = .32 * k; c.fillRect(x - 6, y1, 12, 1); c.fillRect(x - 9, y1 + 1, 18, 2); c.fillRect(x - 5, y1 + 3, 10, 1); c.globalAlpha = 1; }
    if (n.part === 'rests' || n.part === 'warns' || n.part === 'over') return; const b = this.box('needle'), x = Math.round(n.x - w.cam), tip = FEET - UNDER.top + 16 + Math.round(n.down * (UNDER.top - UNDER.at - 14)), shakes = n.part === 'sticks' && n.t < 12 ? (n.t & 2 ? 1 : -1) : 0; c.save(); c.beginPath(); c.rect(0, FEET - UNDER.top + 10, W, H); c.clip(); this.put(c, 'needle', x - (b[2] >> 1) + shakes, tip - b[3]); c.restore();
  }
  /** What hangs behind the decks on ropes and chains: lamps, the anchor, the grating. */
  private hangs(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, X = (x: number) => Math.round(x - w.cam); for (const [x, y, from] of LAMPS) { const b = this.box('lamp'), u = X(x) + Math.round(Math.sin(this.time / 41 + x) * 1.6); if (u < -40 || u > W + 40) continue; this.rope(c, X(x), FEET - from, u, FEET - y - b[3] + 3, 0, 1); this.put(c, 'lamp', u - (b[2] >> 1), FEET - y - b[3]); }
    if (r.fallen < 900) { const x = X(ANCHOR.x) , y = FEET - ANCHOR.y + Math.round(r.fallen), b = this.box('anchor'); if (x > -90 && x < W + 90) { c.save(); c.beginPath(); c.rect(0, -this.up, W, FEET - SEA + this.up); c.clip(); this.chain(c, x, y + 4, FEET - 20.6 * CELL); this.put(c, 'anchor', x - (b[2] >> 1), y); c.restore(); } }
    const s = l.slab('grate')!, gx = X(s.x), gy = FEET - s.top; if (gx < W + 20 && gx > -s.w - 20) { for (const d of [5, s.w - 6]) this.chain(c, gx + d, gy + 4, FEET - 30 * CELL); const k = r.loose, x = X(LASH.x) - 4, y = FEET - LASH.y; if (k < 0) { this.rope(c, x, y, x, FEET - 30 * CELL, 0, 2, true); this.rope(c, x, y, x + 7, y + 22, 0, 2, true); this.knot(c, x, y); } else if (k < LIMP) this.rope(c, x + Math.round(Math.sin(k) * 5), y - k * 16, x, FEET - 30 * CELL, 0, 2, true); }
  }
  private knot(c: CanvasRenderingContext2D, x: number, y: number) { const i = this.v.ink; for (let v = -4; v < 5; v++) for (let u = -3; u < 4; u++) if (Math.abs(u) + Math.abs(v) < 6) i.dot(x + u, y + v, i.color(HEMP[Math.abs(u) + Math.abs(v) > 4 ? 0 : (u + v & 3) === 0 ? 1 : u < 0 && v < 1 ? 3 : 2])); i.flush(c); }
  /** The ship's side, what they had taken, and what stands about. */
  private heaps(w: World, c: CanvasRenderingContext2D) {
    const X = (x: number) => Math.round(x - w.cam); if (X(0) > -80) { c.fillStyle = TINT.dark; c.fillRect(X(-320), FEET - 88, 300, 200); const m = this.box('mud'); for (let x = -20 - m[2]; x > -480; x -= m[2]) this.put(c, 'mud', X(x), FEET - 5 * CELL - 15); const b = this.box('hull'), x = X(-71), low = FEET - 206; for (let y = FEET - 31 * CELL; y < low; y += b[3]) this.put(c, 'hull', x, y, [0, 0, b[2], Math.min(b[3], low - y)]); for (const d of [15, 38]) this.put(c, 'bulk0', x + d, low - 3); this.put(c, 'torn', X(-44), FEET - 206); }
    if (X(400) < W && X(620) > 0) { c.fillStyle = TINT.dark; c.fillRect(X(420), FEET - 90, 180, 200); const b = this.box('stack'); this.put(c, 'stack', X(510) - (b[2] >> 1), FEET - 240 - 7); } if (X(780) < W && X(940) > 0) for (const [d, k] of [[0, 140], [1, 180]]) this.put(c, 'chest', X(800 + d), FEET - k - 5);
    for (const [n, x, y] of THINGS) { const b = this.box(n), u = X(x) - (b[2] >> 1); if (u < W && u > -b[2]) this.put(c, n, u, FEET - y - b[3] + 3); }
  }
  private readonly limp = WEBS.map(() => null as Turned | null);
  /** One of her nets: it gives way under him, more in the middle than where it is tied; once it is cut it hangs down from its other end, and swings there. */
  private sling(w: World, c: CanvasRenderingContext2D, q: Sling, i: number) {
    const e = q.web, x = Math.round(e.x - w.cam), y = FEET - e.top, n = 'sling' + Math.round(e.w), b = this.box(n), [l, r] = TIES[i]; if (x < -e.w - 160 || x > W + 160) return; const X = (u: number) => Math.round(u - w.cam);
    if (q.cut >= 0) { const s = e.knot === 1 ? 1 : -1, t = q.cut, a = Math.PI / 2 * (t < 12 ? (t / 12) ** 2 : 1 - Math.exp(-(t - 12) / 30) * Math.sin((t - 12) * .16) * .28), at = (this.limp[i] ??= new Turned(() => this.sheet, b, [s > 0 ? 2 : b[2] - 3, 3])).at(s * a), k = s > 0 ? x + 2 : x + e.w - 3; c.drawImage(at.im, k - at.x, y - at.y); this.rope(c, k, y + 2, X((s > 0 ? l : r)[0]), FEET - (s > 0 ? l : r)[1], 0, 2, true); return; }
    const off = (u: number) => Math.round(q.sag * Math.min(1, 5.5 * Math.min(u, 1 - u))), swing = Math.sin(this.time / 47 + i) * .6; this.rope(c, x + 2, y + 1, X(l[0]), FEET - l[1], 0, 2, true); this.rope(c, x + e.w - 3, y + 1, X(r[0]), FEET - r[1], 0, 2, true);
    for (let u = 0; u < b[2];) { const o = off(u / b[2]); let k = 1; while (u + k < b[2] && off((u + k) / b[2]) === o) k++; this.put(c, n, x + u, y - 3 + o + (swing > .5 ? 1 : 0), [u, 0, k, b[3]]); u += k; } if (e.knot) this.knot(c, e.knot > 0 ? x + e.w - 5 : x + 5, y + 1);
  }
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, X = (x: number) => Math.round(x - w.cam), Y = (y: number) => FEET - Math.round(y); for (const [k, cask] of r.casks.entries()) { const s = l.slab('cask' + k)!, b = this.box('cask'), x = X(cask.x + CASKS.w / 2); if (x > -40 && x < W + 40) this.put(c, 'cask', x - (b[2] >> 1), Y(s.top) - 4); }
    if (X(290) > -60 && X(290) < W + 60) { const b = this.box('post'); this.put(c, 'post', X(TIES[0][0][0]) - (b[2] >> 1) - 2, FEET - 100 - b[3] + 4); } for (const [i, q] of r.slings.entries()) this.sling(w, c, q, i);
    { const x = X(BORE.wall) - 2, top = FEET - UNDER.top; if (x > -40 && x < W) { if (r.gun.broken < 0) this.put(c, 'bulk', x, top); else { this.put(c, 'bulk0', x, top); this.put(c, 'bulk1', x, FEET - BORE.at - this.box('bulk1')[3] + 4); } } }
    { const g = r.gun, b = this.box('gun'), x = X(g.x), jolts = g.part === 'rolls' && Math.floor(g.way / 9) % 2 ? 1 : 0; if (x > -90 && x < W + 90) { this.put(c, 'gun', x - GUN.nose + 1, FEET - BORE.at - b[3] + 4 - jolts); const o = g.rope, u = X(o.x), q = this.box('post'); this.put(c, 'post', u + 26 - (q[2] >> 1), FEET - BORE.at - 36, [0, 0, q[2], 38]); if (g.part === 'waits') { this.rope(c, x + GUN.tail - 4, FEET - BORE.at - 14, u + 26, FEET - BORE.at - 30, 4, 2, true); this.knot(c, u, FEET - o.y - 2); } else this.rope(c, u + 26, FEET - BORE.at - 30, u + 22, FEET - BORE.at - 3, 0, 2, true); this.knot(c, u + 26, FEET - BORE.at - 30); } }
    { const s = l.slab('grate')!, b = this.box('grate'), x = X(s.x + s.w / 2) - (b[2] >> 1); if (x < W && x > -b[2]) this.put(c, 'grate', x, Y(s.top) - 3); }
    for (const [i, q] of SPARS.entries()) { const s = l.slab('load' + i)!, b = this.box('spar'), x = X(s.x + s.w / 2), y = Y(s.top); if (x < -160 || x > W + 160) continue; for (const d of [-1, 1]) this.rope(c, x + d * (s.w / 2 - 8), y, X(q.x) + d * 14, FEET - q.top - 420, 0, 2); this.put(c, 'spar', x - s.w / 2, y - 2, [0, 0, s.w, b[3]]); this.put(c, 'sparend', x - s.w / 2 - 8, y - 2); this.put(c, 'sparend1', x + s.w / 2 - 1, y - 2); }
    for (const [i, q] of r.nooses.entries()) { const t = TRAPS[i], x = X(q.x), y = FEET - t.y, beam = FEET - t.beam - 12; if (x < -60 || x > W + 60) continue;
      if (q.part === 'lies') { this.v.lies(x, y + 1, 25, 5, 2.4 + i); this.v.ink.flush(c); this.rope(c, x + 18, y - 2, x + 34, y - 24, 6, 1, true); this.rope(c, x + 34, y - 24, x + 30, beam, 0, 1, true); }
      else if (q.part === 'holds' && q.who) { const him = q.who === 'hero', turn = him ? w.snare.tugs : Math.floor(q.t / 34) % 3 + 2, d = MOVES[q.who].hurt, pic = him ? w.now(w.hero).pic : d.steps[Math.min(1, d.steps.length - 1)].pic, face = him ? w.hero.face : q.face, fx = him ? X(w.hero.x) : x, fy = Math.round(y - q.lift), k = this.v.crest(pic, face, turn, q.who); this.rope(c, fx + k.x, fy + k.y, X(t.x), beam, 0, 2, true); if (!him) this.v.netted(q.who, pic, q.face, x, fy, turn, 'hulk'); this.knot(c, fx + k.x, fy + k.y); }
      else { this.rope(c, X(t.x) + Math.round(Math.sin(this.time / 37) * 3), beam + 44, X(t.x), beam, 0, 2, true); this.v.lies(x, y + 1, 17, 4, 1.1); this.v.ink.flush(c); } }
    this.rings(w, c); this.hearths(w, c); this.stars(w, c);
  }

  /* ---------- in front ---------- */
  over(w: World) { this.skin(w); for (const [x, y] of LAMPS) { const u = x - w.cam; if (u > -80 && u < W + 80) { const k = .5 + (grain(this.time * .09, x) - .5) * .14; this.v.cold(u, FEET - y - 14, 12, k); this.v.cold(u, FEET - y - 14, 46, k * .5); } } }
  private pressed = 0;
  /** The key for his blade, over his head: where a net is only lashed, where the anchor's rope is tied, and where the gun's is. */
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene || h.y > 0 || /^(hurt|thrown|floor|dying|caught)$/.test(h.move)) return null; const at = h.at!, near = (x: number, y: number) => Math.abs(h.x - x) < 56 && Math.abs(at - y) < 24;
    const now = r.hoist === 'waits' && near(LASH.x - 40, HOIST.low) || r.gun.part === 'waits' && near(r.gun.rope.x, BORE.at) || r.needle.part === 'sticks' && near(r.needle.x, UNDER.at); if (!now) { this.pressed = 0; return null; } return ++this.pressed > (r.needle.part === 'sticks' ? 3 : 24) && this.pressed < 540 ? { keys: ['blade'], now: true } : null;
  }
  front(w: World) { const c = this.v.g, high = this.rules(w).land.high, cam = w.cam; if (this.rules(w).part === 'net') return; for (const [x, name, low] of NEAR) { const b = this.box(name), at = Math.round(x - cam * 1.32); if (at > -b[2] && at < W) this.put(c, name, at, low < 0 ? low : Math.round(H - b[3] + low + (high - 98) % 200 * .1)); } }
}
