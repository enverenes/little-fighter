// What the road out to the prison looks like (mole.ts): an old bridge of stone in the open sea, under a sky that is torn open in one place, and the prison at its end. Everything there is the grey of wet stone and of bone; the only warm thing is fire, and whatever is in its light.
// The sea isn't a surface but many rows of water, one behind the other as far as the horizon. When it breathes in all of them sink, and what lies at its bottom comes out: pillars, wrecks, and those who stand there.
import { BEACON, Beacon } from './beacon';
import { LICKS, flames } from './blaze';
import { FINE, grain } from './ink';
import { BRAND, LAMP } from './lamps';
import { CELL } from './land';
import { BASKETS, DRAW, HEAP, HEARTHS, ROADS, SEA, STARS, type Mole } from './mole';
import { FEET, H, Scape, W, haloOf, sheet, type Part, type Tint } from './scape';
import { DEAD, type Dead } from './throng';
import { Turned } from './turn';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** The colours of the evening out there. */
const TINT: Tint = {
  name: 'mole', dark: '#08070c', shade: 'rgba(8,7,12,.5)', chip: ['#2b2636', '#ab9fab'], grit: ['#8e8395', '#5c5469', '#2b2636'], dirt: ['#ab9fab', '#73697e', '#393345'], wood: ['#ab9fab', '#5c5469', '#393345'], drops: ['#ece2dc', '#8e8395'],
  air: [214, 200, 206], dust: ['#ece2dc', '#ab9fab'], hue: ['#d8ccd0', '#cabfc4'], sky: '#c0b4bc', rim: '#ece2dc', fire: '#ffab52',
  sea: ['#0f0d15', 'rgba(11,10,17,.8)', '#cabfc4', '#73697e', '#494256', '#2b2636'], skin: ['rgba(11,10,17,.5)', '#ece2dc', '#8e8395', '#393345', '#ab9fab', '#5c5469'],
};
const FOAM = ['#ece2dc', '#cabfc4', '#8e8395', '#5c5469'], ASH = ['#ffd27a', '#ff9a3c', '#c44a1c', '#494256'], INK = ['#08070c', '#17141f', '#393345', '#73697e'];
/** Where the clouds are torn, how far that goes along with him, and how strong it is on him. */
const BREAK = { x: 412, by: .03, a: .72 } as const;
/** In which row the horizon is while he stands on the road, how high the picture lies then, and how much of its way up and down the horizon goes along. How the paintings behind it move with him. In which row of the sky its own horizon is. */
const FAR = { row: 232, high: 296, rises: .2, sky: 375, isle: .05, isleAt: 474, via: .13 } as const;
/** The rows of the sea from the horizon to the road: how far each of them is on the way between the two, which drawing, how fast it runs, and how dark it is. And how high its crests stand over its line. */
const ROWS: readonly (readonly [at: number, name: string, runs: number])[] = [[.07, 'surf2', .05], [.17, 'surf2', -.07], [.3, 'surf1', .1], [.47, 'surf1', -.14], [.68, 'surf0', .22]], CREST = 14;
/** What lies at its bottom further out: the wrecks and the sand, how far they are on that way, and how high that lies. */
const FLATS = { at: .84, y: 140 } as const, WRECKS: readonly (readonly [x: number, name: string])[] = [[120, 'wreck0'], [560, 'wreck1'], [1010, 'wreck2'], [1490, 'wreck0'], [1900, 'wreck1'], [2380, 'wreck2']], SHOAL = { at: .56, y: 176 } as const;
/** What stands about. */
const THINGS: readonly (readonly [name: string, x: number, y: number, flip?: boolean])[] = [['bollard', 1.4, 15], ['boat', -8.6, 15], ['bollard', 18.4, 15], ['winch', 37.6, 15], ['rubble', 43.6, 15], ['rubble', 48.6, 16], ['bollard', 58.2, 15, true], ['rubble', 91, 15], ['boat', 98.6, 7], ['rubble', 118.4, 7], ['bollard', 116, 13], ['winch', 129.4, 15], ['rubble', 162.6, 15], ['bollard', 171, 15], ['rubble', 185, 15], ['winch', 204.6, 15], ['bollard', 216, 15], ['rubble', 226.6, 16], ['rubble', 239, 15, true], ['bollard', 250.6, 22]];
/** Broken pillars at the bottom of the sea, and what is left of the gallery the planks lie on: which, where, and how high they stand. */
const RUINS: readonly (readonly [name: string, x: number, y: number])[] = [['ruin0', 71, 19], ['ruin1', 79, 19], ['ruin2', 88, 19], ['ruin1', 61.6, 19], ['ruin2', 97, 17], ['ruin0', 109.6, 19], ['ruin1', 119, 18]];
/** The black things close to the eye: at which place, what, and how far it stands out of the lower edge. */
const NEAR: readonly (readonly [x: number, name: string, low: number])[] = [[-260, 'near0', 66], [420, 'near2', 116], [1120, 'near1', 140], [1700, 'near3', 78], [2300, 'near2', 122], [3700, 'near0', 70], [4400, 'near3', 84], [5150, 'near1', 146], [5900, 'near2', 118]];
/** The room under the great lamp: from where to where, how low and how high. In units. */
const TOWER = { x0: 139 * CELL, x1: 153 * CELL, low: 15 * CELL, top: 32 * CELL, by: .9 } as const;
/** The flames of a lamp, of a fire basket, and of the driftwood. */
const SIZES = [[9, 13], [20, 30], [34, 54], [44, 86]] as const;
/** How long the sprays of a wave stand, and how fast they go up. */
const SPLASH = { up: 9, stands: 16, lasts: 58 } as const;
/** Along the bridge far away: where its lamps are, in dots of its painting, and how high they hang over its feet. How fast those go who go home there, how far apart. */
/** One of the lamps far away, dot by dot. */
const LAMPLET = [[0, 0, '#fff0c0'], [0, -1, '#fff0c0'], [1, 0, '#ffc860'], [-1, 0, '#ffc860'], [1, -1, '#ffc860'], [-1, -1, '#ffc860'], [0, -2, '#f58a2c'], [0, 1, '#f58a2c'], [2, 0, '#9a3c14'], [-2, 0, '#9a3c14'], [2, -1, '#9a3c14'], [-2, -1, '#9a3c14'], [1, 1, '#9a3c14'], [-1, 1, '#9a3c14']] as const;
/** The arch of the gate, in dots of its painting. */
const GRATE = [161, 206, 132, 166] as const;
const HOME = { lamps: [12, 78, 148, 225, 311, 394], high: 77, post: 9, goes: .42, apart: 17 } as const;
/** Where the middle of a lamp's post is in its piece. */
const POLE = 18;

export class Arches extends Scape<Mole> {
  private level: number = SEA; private bent: Turned | null = null; private fires: HTMLCanvasElement[][] | null = null; private halos: HTMLCanvasElement[] = []; private keyed = 0;
  constructor(v: View) { super(v, { rooms: [], sea: SEA, gaps: [], pools: [], rings: [], whole: () => true, fills: true, rotten: [[228.4, 231.4, 16], [231.8, 234.8, 15]], stars: STARS, hearths: HEARTHS, tops: (x, y) => y < 13 && x > 91 && x < 126 ? 'bed' : undefined }, TINT); }
  fresh() { super.fresh(); this.level = SEA; this.keyed = 0; }
  tick(w: World) { super.tick(w); this.level = this.rules(w).breaker.level; this.spits(w); }

  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z, r = Math.random;
    if (b.what === 'takes') for (let k = 0; k < 26; k++) v.bit(b.x + (r() - .5) * 10, y - 34 + (r() - .5) * 20, b.n * (r() * 2.4 - .6), -r() * 2.2, 22 + r() * 26, ASH[k % 3], .05);
    if (b.what === 'lit') { for (let k = 0; k < 40; k++) { const a = r() * 6.28, q = .6 + r() * 2.4; v.bit(b.x, y - b.y, Math.cos(a) * q, Math.sin(a) * q - .6, 26 + r() * 40, ASH[k % 3], .05); } v.spray(b.x, y - b.y, 8, TINT.drops, 0, y); }
    if (b.what === 'hisses') { for (let k = 0; k < 7; k++) v.puff(b.x - 14 + r() * 28, y - b.y - r() * 16, 40 + r() * 30, 9 + r() * 8, 'smoke', 0, (r() - .5) * .5, -.5 - r() * .5); v.spray(b.x, y - b.y, 10, FOAM, 0, y); }
    if (b.what === 'burns') for (let k = 0; k < 24; k++) v.bit(b.x + (r() - .5) * 26, y + (r() - .5) * 40, (r() - .5) * 1.4, -r() * 2.4, 30 + r() * 40, ASH[k % 3], .02);
    if (b.what === 'breaks') { v.spray(b.x, y - 50, 44, [...TINT.wood, '#c44a1c'], 1.2, y); for (let k = 0; k < 8; k++) v.puff(b.x + (r() - .5) * 60, y - r() * 90, 40 + r() * 34, 12 + r() * 12, 'smoke', 0, (r() - .5) * .6, -.4 - r() * .4); for (let k = 0; k < 30; k++) v.bit(b.x + (r() - .5) * 50, y - r() * 110, (r() - .5) * 2, -r() * 2, 50 + r() * 50, ASH[k % 3], .02); }
    if (b.what === 'slams') { v.spray(b.x, y - 3, 34, TINT.dirt, 0, y); for (let k = 0; k < 9; k++) v.puff(b.x - 110 + k * 16, y - 2, 30 + r() * 24, 8 + r() * 9, 'smoke', 0, (r() - .4) * .8, -.15); }
    if (b.what === 'melts') { for (let k = 0; k < 30; k++) v.bit(b.x + (r() - .5) * 16, y - 4 - r() * 44, b.n * (.3 + r() * 1.9) + (r() - .5) * .7, -r() * 1.6, 28 + r() * 30, INK[k % 4], .13); v.flares.add('melt', b.x, y + 1, 2, 'soot'); }
    if (b.what === 'claws') { v.spray(b.x + b.n * 8, y - b.y, 9, ['#e8323c', '#a81420', '#5a0d16'], b.n * .8, y); v.flares.add('hit', b.x + b.n * 6, y - b.y, 1, 'blood', b.n > 0 ? 1 : -1); }
    if (b.what === 'climbs') { v.spray(b.x, y + 2, 12, FOAM, b.n * .4, y + 14); v.flares.add('ripple', b.x, y + 3, 2, 'tide'); }
    if (b.what === 'washes') { v.spray(b.x, y - b.y - 20, 40, FOAM, b.n * 1.6, y); v.flares.add('crown', b.x, y + 1, 4, 'tide'); }
    if (b.what === 'bursts') for (let k = 0; k < 5; k++) v.spray(b.x + (k - 2) * 16, y + 40 - r() * 60, 18, FOAM, (k - 2) * .5, y + 110);
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 4, 'tide'); v.spray(b.x, y, 22, FOAM, 0, y + 20); }
    if (b.what === 'wakes') { for (let k = 0; k < 50; k++) { const a = r() * 6.28, q = 1 + r() * 3; v.bit(BEACON.x + Math.cos(a) * 18, FEET - BEACON.y + Math.sin(a) * 24, Math.cos(a) * q, Math.sin(a) * q - .5, 40 + r() * 40, k % 4 ? ASH[k % 3] : '#fff0c0', .04); } }
  }
  /** Drops from the edges of the road where a wave has been, sparks from whatever burns. */
  private spits(w: World) {
    const r = this.rules(w), v = this.v, t = this.time, b = r.breaker, on = (x: number) => Math.abs(x - w.cam - W / 2) < W / 2 + 40; if (b.part === 'falls' && b.t < 60) for (const [a, e, y] of ROADS) for (const x of [a * CELL, e * CELL]) if (on(x) && x > 60 * CELL && x < 96 * CELL && Math.random() < .5) v.bit(x + (Math.random() - .5) * 8, FEET - y * CELL + Math.random() * 30, (Math.random() - .5) * .3, .3, 50, FOAM[t % 3], .12);
    const f = b.front; if (f) for (let k = 0; k < (f.great ? 5 : 3); k++) v.bit(f.x + f.dir * (Math.random() * 26 - 8), FEET - f.high + Math.random() * 40, f.dir * (.8 + Math.random() * 2.4), -Math.random() * 2, 30 + Math.random() * 30, FOAM[k % 3], .12);
    for (const [i, q] of r.lamps.all.entries()) if (q.lit >= 0 && on(q.x) && (t + i * 5) % 14 === 0) v.bit(q.x + LAMP.arm + (Math.random() - .5) * 5, FEET - q.at - LAMP.high - 6, (Math.random() - .5) * .3, -.4 - Math.random() * .5, 40, ASH[t % 3], -.004);
    for (const q of BASKETS) if (on(q.x) && t % 7 === 0) v.bit(q.x + (Math.random() - .5) * 14, FEET - q.y - 30 - Math.random() * 12, (Math.random() - .5) * .4, -.5 - Math.random() * .6, 46, ASH[t / 7 % 3 | 0], -.004);
    const heap = r.lamps.tinder[0]; if (heap.t >= 0 && heap.t < heap.lasts) for (let k = 0; k < 2; k++) v.bit(heap.x + (Math.random() - .5) * 52, FEET - HEAP.at - Math.random() * 120, (Math.random() - .5) * .5, -.7 - Math.random(), 50, ASH[k + t % 2], -.006);
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { return x > TOWER.x0 && x < TOWER.x1 && y > TOWER.low - 4 && y < TOWER.top - 20 ? 1 : 0; }
  protected moon(n: number, cam: number) { return n ? undefined : { x: BREAK.x - cam * BREAK.by, a: BREAK.a }; }
  protected falls(n: number) { return n ? ['mole-in', -.5, .86] as const : undefined; }
  protected open(w: World): Part[] {
    const up = this.rules(w).land.high, X = (x: number) => Math.max(0, Math.min(W, Math.round(x - w.cam))), Y = (y: number) => Math.max(0, Math.min(H, Math.round(FEET + up - y))), l: Part[] = [{ n: 0, x: 0, y: 0, w: W, h: H }], x = X(TOWER.x0), y = Y(TOWER.top), r = { n: 1, x, y, w: X(TOWER.x1) - x, h: Y(TOWER.low) - y }; if (r.w > 0 && r.h > 0) l.push(r); return l;
  }
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const img = this.v.img, tall = (s: string) => img[s].height / FINE; if (!n) return [['mole-far', Math.round(-(cam + 240) * BREAK.by), this.horizon(high) - FAR.sky]];
    const mid = (TOWER.x0 + TOWER.x1) / 2 - cam, x = Math.round(W / 2 + (mid - W / 2) * TOWER.by - img['mole-in'].width / FINE / 2); return [['mole-in', x, Math.round(FEET + high - TOWER.low) - tall('mole-in')]];
  }
  private horizon(high: number) { return Math.round(FAR.row + (high - FAR.high) * FAR.rises); }
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) {
    const y0 = this.horizon(high); if (n) { super.back(c, n, cam, high); return; } const l = this.lies(0, cam, high)[0]; if (l[2] > 0) { c.fillStyle = '#17141f'; c.fillRect(0, 0, W, l[2]); } super.back(c, 0, cam, high);
    const isle = this.box('isle'); this.put(c, 'isle', FAR.isleAt - cam * FAR.isle, y0 - isle[3] + 6);
    const near = FEET + high - this.level, row = (at: number, y = near) => Math.round(y0 + (y - y0) * at), swell = this.heaves;
    this.sea(c, ROWS[0], cam, row(ROWS[0][0])); this.away(c, cam, row(.12)); for (let i = 1; i < ROWS.length; i++) { const q = ROWS[i]; if (i === ROWS.length - 1) this.wrecks(c, cam, y0, high); this.sea(c, q, cam, row(q[0]) - Math.round(swell * q[0])); } this.flats(c, cam, y0, high);
  }
  /** The bridge goes on far away, in the haze: the way they came. */
  private away(c: CanvasRenderingContext2D, cam: number, y: number) {
    const im = this.v.img['mole-via'], wide = im.width / FINE, tall = im.height / FINE, from = -(((cam + 240) * FAR.via) % wide), at = this.ends; for (let x = from; x < W; x += wide) if (x + wide > 0) c.drawImage(im, Math.round(x), y - tall + 7, wide, tall); { const g = this.v.ink, dark = g.color('#201c2a'); for (let x = from; x < W; x += wide) for (const q of HOME.lamps) for (let v = 1; v < HOME.post; v++) g.dot(Math.round(x + q), y - HOME.high + v, dark); g.flush(c); } if (at < 0) return;
    // its lamps wake one after the other, and those he has left alone go home under them
    const i = this.v.ink, gate = Math.min(W + 20, Math.round(268 * CELL - cam) - this.box('gate')[2] + 40); let n = 0; for (let x = from + wide * 2; x > -wide; x -= wide) for (let k = HOME.lamps.length - 1; k >= 0; k--) { const u = Math.round(x + HOME.lamps[k]); if (u < -4 || u > W + 4) continue; if (u > gate || at < 24 + n++ * 20) continue; const q = grain(this.time * .13, u) > .5 ? 1 : 0; for (const [dx, dy, col] of LAMPLET) i.dot(u + dx, y - HOME.high + dy, i.color(col)); if (q) i.dot(u, y - HOME.high - 3, i.color('#c4601c')); }
    for (let k = 0; k < this.left; k++) { const u = Math.round(gate + k * HOME.apart + (grain(k, 3) - .5) * 9 - (at - 40) * HOME.goes * (.86 + grain(k, 7) * .28)); if (u < -4 || u > gate) continue; const step = Math.floor(this.time / 14 + k) % 2, high = 8 + Math.floor(grain(k, 5) * 4); for (let v = 0; v < high; v++) i.dot(u, y - HOME.high + HOME.post - 1 - v, i.color('#0f0d15')); for (let v = 1; v < high; v++) if (v !== high - 3) i.dot(u + 1, y - HOME.high + HOME.post - 1 - v, i.color('#0f0d15')); if (k % 3) for (let v = 2; v < high - 3; v++) i.dot(u - 1, y - HOME.high + HOME.post - 1 - v, i.color('#17141f')); i.dot(u + (step ? 1 : -1), y - HOME.high + HOME.post - 1, i.color('#17141f')); } i.flush(c);
  }
  private ends = -1; private left = 0; private heaves = 0;
  /** One row of the water: it runs along, goes up and down a little, and is dark below. */
  private sea(c: CanvasRenderingContext2D, [at, name, runs]: (typeof ROWS)[number], cam: number, y: number, by = at) {
    const [, , bw, bh] = this.box(name), t = this.time, bob = Math.round(Math.sin(t / 37 + at * 21) * (1 + at * 2)), y1 = y - CREST + bob; if (y1 > H + 10) return; for (let x = -((((cam * by + t * runs + at * 977) % bw) + bw) % bw); x < W; x += bw) this.put(c, name, x, y1); const low = y1 + bh; if (low < H) { c.fillStyle = '#0c0a12'; c.fillRect(0, low, W, H - low); }
  }
  private wrecks(c: CanvasRenderingContext2D, cam: number, y0: number, high: number) { const y = Math.round(y0 + (FEET + high - SHOAL.y - y0) * SHOAL.at); for (const [x, n] of WRECKS) { const b = this.box(n), u = Math.round(x - cam * SHOAL.at); if (u < W && u > -b[2]) this.put(c, n, u, y - b[3]); } }
  /** The bottom of the sea goes on behind him, as long as the sea is away. */
  private flats(c: CanvasRenderingContext2D, cam: number, y0: number, high: number) { const y = Math.round(y0 + (FEET + high - FLATS.y - y0) * FLATS.at), b = this.box('flat'); if (this.level > 200 || y > H) return; for (let x = -((cam * FLATS.at % b[2] + b[2]) % b[2]); x < W; x += b[2]) this.put(c, 'flat', x, y - 12); if (y - 12 + b[3] < H) { c.fillStyle = TINT.dark; c.fillRect(0, y - 12 + b[3], W, H); } }
  /** Fire is what everybody is seen by there, as soon as one is near. */
  protected fire(w: World, a: Actor): readonly [number, number] | null { let on = 0, most = 0; for (const q of this.rules(w).shining) { if (q.his && a === w.hero) continue; const k = 1 - Math.hypot(a.x - q.x, ((a.at ?? 0) + a.y + 30 - q.y) * .7) / (q.r * 1.05); if (k > most) { most = k; on = Math.min(1, k * 1.7) * (q.x > a.x ? 1 : -1); } } return most > 0 ? [on, most] : null; }

  /* ---------- what stands there ---------- */
  street(w: World) {
    const c = this.v.g, r = this.rules(w); this.up = Math.round(r.land.high); this.level = r.breaker.level; this.ends = r.ends; this.left = r.throng.left; const b = r.breaker; this.heaves = b.part === 'out' ? Math.max(0, (b.t - 170) / 66) * 16 : b.part === 'heaps' ? 16 : 0;
    this.water(w, false); this.piers(w, c); this.ruins(w, c); this.shafts(w); this.top(w, c); this.things(w, c); this.posts(w, c); this.rots(w, c);
    this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.wood(w, c); this.kindled(w, c); this.hearths(w, c); this.stars(w, c); this.crowd(w, c, false); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** Two rows of it are here: one behind the pillars, and one before everything that stands in it. */
  protected water(w: World, front: boolean) {
    const c = this.v.g, y = FEET - Math.round(this.level); c.save(); c.translate(0, -this.up); if (front) this.sea(c, [1.05, 'surf0', -.42], w.cam, y + this.up + 12, 1.05); else this.sea(c, [1, 'surf0', .34], w.cam, y + this.up, 1); c.restore();
  }
  /** The old bridge carries the road, as far as it still stands. Where it has broken off stones are missing. */
  private piers(w: World, c: CanvasRenderingContext2D) {
    const b = this.box('arch'); for (const [a, e, y, u, open] of ROADS) {
      const x = Math.round(a * CELL - w.cam), wide = (e - a) * CELL, top = FEET - (y - 2) * CELL - 4; if (x > W + 20 || x + wide < -20) continue; c.save(); c.beginPath();
      for (let v = 0, n = 0; v < b[3]; n++) { const high = 7 + Math.floor(grain(n * 1.7, a) * 6), bite = (s: number) => Math.floor(3 + (grain(n * 2.9, a + s * 13) * 15 + Math.min(12, v * .4)) * (v < 8 ? .4 : 1)), l = open & 1 ? bite(1) : 0, r = open & 2 ? bite(2) : 0; c.rect(x + l, top + v, wide - l - r, high); v += high; } c.clip();
      for (let q = 0; q < wide;) { const from = (u + q) % b[2], m = Math.min(wide - q, b[2] - from); this.put(c, 'arch', x + q, top, [from, 0, m, b[3]]); q += m; } c.restore();
    }
  }
  private ruins(w: World, c: CanvasRenderingContext2D) { for (const [n, x, y] of RUINS) { const b = this.box(n), u = Math.round(x * CELL - w.cam) - (b[2] >> 1); if (u < W && u > -b[2]) this.put(c, n, u, FEET - y * CELL + 8); } }
  private piece(c: CanvasRenderingContext2D, n: string, x: number, y: number, flip = false) { const b = this.box(n); if (x < -b[2] || x > W + b[2]) return; if (!flip) { this.put(c, n, x - (b[2] >> 1), y - b[3] + 4); return; } c.save(); c.translate(x, y - b[3] + 4); c.scale(-1, 1); this.put(c, n, -(b[2] >> 1), 0); c.restore(); }
  private things(w: World, c: CanvasRenderingContext2D) { for (const [n, x, y, flip] of THINGS) this.piece(c, n, Math.round(x * CELL - w.cam), FEET - y * CELL, flip); const g = this.box('gate'), x = Math.round(268 * CELL - w.cam) - g[2] + 20, y = FEET - 22 * CELL - g[3] + 6; if (x > W) return;
    // behind its arch there is only the dark, and the grating hangs in it until the last lamp burns
    const [gx, gy, gw, gh] = GRATE, up = Math.round(this.rules(w).opens * (gh - 34)); c.fillStyle = TINT.dark; c.fillRect(x + gx, y + gy, gw, gh); if (up < gh) this.put(c, 'grate', x + gx, y + gy, [0, up, gw, gh - up]); this.put(c, 'gate', x, y); }

  /* ---------- fire ---------- */
  private flick(n: number, late: number) { this.fires ??= flames(SIZES, 2); return this.fires[n][Math.floor((this.time + late) / 3) % LICKS]; }
  private at(c: CanvasRenderingContext2D, n: number, x: number, y: number, late: number) { const im = this.flick(n, late); c.drawImage(im, Math.round(x) - (im.width >> 1), Math.round(y) - im.height + 1); }
  /** What a fire does to what is around it: that gets brighter, in steps. The stones and whatever stands on them get all of it, the sky behind them next to nothing: it is far away. */
  private shed(_c: CanvasRenderingContext2D, x: number, y: number, r: number, k: number) { if (x > -r && x < W + r && y + this.up > -r && y + this.up < H + r && k > 0) this.glows.push([Math.round(x), Math.round(y), r, Math.min(1, k)]); }
  private glows: [x: number, y: number, r: number, k: number][] = []; private readonly glow = sheet(W, H); private readonly mask = sheet(W, H);
  /** All of it at once, over everything of stone and wood that has been painted so far. */
  private kindled(w: World, c: CanvasRenderingContext2D) {
    if (!this.glows.length) return; const g = this.glow, m = this.mask, up = this.up; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighten'; // two lamps side by side don't burn the stones red: each of them has the brighter one
    for (const [x, y, r, k] of this.glows) { const n = Math.max(3, Math.round(r / 12)), s = this.halos[n] ??= haloOf(n * 12); g.globalAlpha = k; g.drawImage(s, x - (s.width >> 1), y + up - (s.height >> 1)); }
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, W, H); m.setTransform(1, 0, 0, 1, 0, up); const was = this.time; this.piers(w, m); this.ruins(w, m); this.things(w, m); this.stones(w, (im, x, y) => m.drawImage(im, x, y)); for (const q of this.rules(w).lamps.all) this.pole(w, m, q.x, q.at); if (this.rules(w).lamps.tinder[0].t < HEAP.burns) this.piece(m, 'heap', Math.round(HEAP.x - w.cam), FEET - HEAP.at); this.time = was;
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(m.canvas, 0, 0); c.save(); c.globalCompositeOperation = 'color-dodge'; c.drawImage(g.canvas, 0, -up, W, H); c.restore(); this.glows = [];
  }
  private pole(w: World, c: CanvasRenderingContext2D, x: number, at: number) { const b = this.box('post'), u = Math.round(x - w.cam); if (u > -60 && u < W + 60) this.put(c, 'post', u - POLE, FEET - at - b[3] + 4); }
  /** The small light right around a flame, in the air. */
  private near(c: CanvasRenderingContext2D, x: number, y: number, r: number, k: number) { for (const [q, a] of [[1, .06], [.72, .07], [.46, .1], [.26, .14]] as const) { const m = Math.round(r * q); c.globalAlpha = a * k; c.fillStyle = '#ff9a3c'; for (let v = -m; v <= m; v++) { const u = Math.round(Math.sqrt(m * m - v * v) + (grain(v * .3, r) - .5) * 5); c.fillRect(Math.round(x) - u, Math.round(y) + v, u * 2 + 1, 1); } } c.globalAlpha = 1; }
  private readonly lags = (i: number) => .9 + Math.sin(this.time / 5 + i) * .05 + Math.sin(this.time / 2.3 + i * 2) * .05;
  private posts(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), post = this.box('post'), glass = this.box('lantern'); for (const [i, q] of r.lamps.all.entries()) { const x = Math.round(q.x - w.cam), y = FEET - q.at; if (x < -220 || x > W + 220) continue; const lx = x + LAMP.arm, ly = y - LAMP.high, on = Math.min(1, q.lit / 14), lean = q.lit < 0 || q.lit > 60 ? Math.round(Math.sin(this.time / 47 + i) * 1.4) : Math.round(Math.sin(q.lit / 5) * 4 * (1 - q.lit / 60));
      if (q.lit >= 0) { this.shed(c, lx, ly, 160, on * this.lags(i)); this.near(c, lx + lean, ly, 22 + Math.round(this.lags(i) * 6), on); } this.put(c, 'post', x - POLE, y - post[3] + 4); this.put(c, q.lit >= 0 ? 'lantern1' : 'lantern', lx - (glass[2] >> 1) + lean, ly - (glass[3] >> 1)); if (q.lit >= 0) this.at(c, 0, lx + lean, ly + 6, i * 17); }
    for (const [i, q] of BASKETS.entries()) { const x = Math.round(q.x - w.cam), y = FEET - q.y; if (x < -170 || x > W + 170) continue; this.shed(c, x, y - 26, 130, this.lags(i + 9)); this.near(c, x, y - 24, 26, this.lags(i + 9)); this.at(c, 1, x + 1, y - 12, i * 23); this.piece(c, 'basket', x, y); this.at(c, 0, x - 5, y - 14, 9 + i * 11); this.at(c, 0, x + 5, y - 13, 31 + i * 7); }
  }
  /** The driftwood, and the bridge somebody has pulled up. */
  private wood(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), [heap, rope] = r.lamps.tinder, X = (x: number) => Math.round(x - w.cam), hx = X(HEAP.x), y = FEET - HEAP.at;
    if (hx > -200 && hx < W + 200) { const t = heap.t; if (t < heap.lasts && t > -2) { if (t >= 0) this.shed(c, hx, y - 60, 180, Math.min(1, t / 20) * this.lags(3)); if (t > 8) this.at(c, 3, hx - 6, y - 26, 5); this.piece(c, 'heap', hx, y); if (t >= 0) { const b = this.box('heap1'); c.globalAlpha = 1; const k = Math.min(1, t / 80), cut = Math.round(b[3] * k); this.put(c, 'heap1', hx - (b[2] >> 1), y - b[3] + 4 + b[3] - cut, [0, b[3] - cut, b[2], cut]); for (const [n, dx, dy, from] of [[1, -14, 4, 0], [2, 8, 10, 8], [1, 20, 30, 18], [2, -12, 44, 28], [1, 6, 78, 42], [2, 2, 60, 56]] as const) if (t > from) this.at(c, n, hx + dx, y - dy, from * 3); } } else if (t >= heap.lasts) this.piece(c, 'embers', hx, y); }
    const bx = X(DRAW.x); if (bx > -180 && bx < W + 40) { const b = this.box('bridge'), t = r.draw, k = t < 0 ? 0 : t < DRAW.falls ? (t / DRAW.falls) ** 2.2 : 1 - Math.exp(-(t - DRAW.falls) / 7) * Math.abs(Math.sin((t - DRAW.falls) * .3)) * .07, turn = (this.bent ??= new Turned(() => this.sheet, b, [0, b[3] - 1])).at(k * Math.PI / 2); c.drawImage(turn.im, bx - turn.x, y - turn.y); const rx = X(DRAW.rope.x), ry = FEET - DRAW.rope.y; if (t < 0) this.line(c, rx + 4, ry, bx + 4, y - b[3] + 6, 5, rope.t); }
  }
  private line(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, sag: number, burnt: number) { const i = this.v.ink, n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1)); for (let q = 0; q <= n; q++) { const k = q / n, x = Math.round(x0 + (x1 - x0) * k), y = Math.round(y0 + (y1 - y0) * k + 4 * sag * k * (1 - k)), hot = burnt >= 0 && k < burnt / 26; for (let d = 0; d < 3; d++) i.dot(x + d, y, i.color(hot ? (grain(q * .7, this.time * .2) > .5 ? '#ff9a3c' : '#c44a1c') : d === 2 ? '#17141f' : (q + d) % 4 === 0 ? '#5c5469' : d ? '#73697e' : '#8e8395')); } i.flush(c); if (burnt >= 0) this.at(c, 0, x0 + 1, y0 + 2, 0); }
  /** The lantern room on the tower, and the great lamp in it. Its light is a beam that goes where it looks. */
  private top(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), q = r.beacon, x = Math.round(BEACON.x - w.cam), y = FEET - 34 * CELL, d = this.box('dome'), l = this.box('lens'), on = q.on < 0 ? 0 : Math.min(1, q.on / BEACON.wakes); if (x < -d[2] || x > W + d[2]) return; const mid = Math.round(146 * CELL - w.cam);
    if (on) this.shed(c, x, FEET - BEACON.y, 230, on * this.lags(5)); this.put(c, on > .3 ? 'lens1' : 'lens', x - (l[2] >> 1), y - l[3] + 4); if (on) this.at(c, on > .3 ? 2 : 1, x, FEET - BEACON.y + 24, 3); this.put(c, 'dome', mid - (d[2] >> 1), y - d[3] + 5);
  }
  /** The beam, from the lamp to where it falls on the road, or out over the sea. */
  private beam(w: World, c: CanvasRenderingContext2D) {
    const q = this.rules(w).beacon; if (q.on < BEACON.wakes) return; const s = q.spot, x0 = BEACON.x - w.cam, y0 = FEET - BEACON.y, on = Math.min(1, (q.on - BEACON.wakes) / 30); let x1: number, y1: number, half: number;
    if (s !== null) { x1 = s - w.cam; y1 = FEET - BEACON.at + 8; half = BEACON.wide * .92; } else { const k = (q.t - Beacon.long) / BEACON.away; x1 = x0 + 1300 - 2600 * k; y1 = FEET - 200; half = 150; }
    const shape = (wide: number, a: number) => { c.globalAlpha = a * on; c.beginPath(); const n = y1 - y0; for (let v = 0; v < n; v += 2) { const k = v / n, x = Math.round(x0 + (x1 - x0) * k + (grain(Math.floor(v / 6), 3) - .5) * 5 * k), m = Math.round(6 + (half * wide - 6) * k); c.rect(x - m, y0 + v, m * 2, 2); } c.fill(); };
    c.save(); c.globalCompositeOperation = 'color-dodge'; c.fillStyle = '#5a4630'; shape(1, .34); shape(.72, .3); shape(.42, .3); c.restore(); if (s !== null) { this.shed(c, x1, y1 - 16, 132, .95 * on); this.kindled(w, c); }
  }

  /* ---------- those who stand there ---------- */
  private readonly drawn = new Map<string, HTMLCanvasElement>(); private counts: Record<string, number> = {};
  /** How many drawings there are of one kind in one way of moving. */
  private many(name: string) { return this.counts[name] ??= (() => { const f = (this.v.frames as unknown as Record<string, Record<string, unknown>>).mole; let n = 0; while (f[name + n]) n++; return n; })(); }
  /** Which drawing of it is to be seen: they sway, they walk, they reach for him, they fall apart. */
  private pose(d: Dead): string {
    const k = 'k' + d.kind, one = k + 's', walk = k + 'w', grab = k + 'r', of = (n: string, i: number) => n + Math.max(0, Math.min(this.many(n) - 1, Math.floor(i))), loop = (n: string, i: number) => n + (((Math.floor(i) % this.many(n)) + this.many(n)) % this.many(n));
    if ((d.does === 'comes' || d.does === 'home') && this.many(walk)) return loop(walk, d.way / 4); if ((d.does === 'reaches' || d.does === 'holds') && this.many(grab)) return d.does === 'holds' ? of(grab, this.many(grab) - 1 - (Math.floor(d.t / 9) % 2)) : of(grab, d.t / DEAD.reaches * this.many(grab)); if (d.does === 'dazed' && this.many(grab)) return of(grab, (1 - d.t / DEAD.dazed) * this.many(grab)); return loop(one, d.t / 9 + d.id * 3);
  }
  /** Somebody of them in one of the steps of light, with the side that looks at it. */
  private shown(name: string, step: number, side: number, wet: boolean): HTMLCanvasElement {
    const key = name + step + side + wet, old = this.drawn.get(key); if (old) return old; const [bx, by, bw, bh] = this.box(name), g = sheet(bw, bh); g.drawImage(this.sheet, bx, by, bw, bh, 0, 0, bw, bh); const im = g.getImageData(0, 0, bw, bh), p = im.data, is = (x: number, y: number) => x >= 0 && y >= 0 && x < bw && y < bh && p[(y * bw + x) * 4 + 3] > 0, k = [.42, .66, .92, 1.12][step], warm = [0, .12, .3, .46][step], out = new Uint8ClampedArray(p);
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const i = (y * bw + x) * 4; if (!p[i + 3]) continue; const low = 1 - Math.max(0, (y - bh * .7) / (bh * .3)) * .4; let r = p[i] * k * low, q = p[i + 1] * k * low, b = p[i + 2] * k * low; const v = (p[i] + p[i + 1] + p[i + 2]) / 765, edge = side && (!is(x + side, y) || !is(x + side * 2, y)) ? 1 : side && !is(x + side * 5, y) ? .5 : 0; if (warm) { const e = warm * (.35 + v * 1.4) * (edge ? 1 + edge * .8 : side && !is(x - side * 3, y) ? .1 : .6); r += 255 * e; q += 150 * e; b += 58 * e; } else if (edge === 1 && y < bh * .5) { r += 26; q += 24; b += 30; } out[i] = Math.min(255, r); out[i + 1] = Math.min(236, q); out[i + 2] = Math.min(205, b); }
    im.data.set(out); g.putImageData(im, 0, 0); if (this.drawn.size > 900) this.drawn.clear(); this.drawn.set(key, g.canvas); return g.canvas;
  }
  /** `front`: those who have hold of him, before him; else everybody else, behind him. */
  private crowd(w: World, c: CanvasRenderingContext2D, front: boolean) {
    const r = this.rules(w), sea = r.breaker.level; for (const d of r.throng.all) {
      if (d.does === 'home' || (d.does === 'holds' && d.side > 0) !== front) continue; const x = Math.round(d.x - w.cam); if (x < -50 || x > W + 50) continue; if (d.does === 'melts' && d.t > DEAD.melts) continue; let near = 0, side = 0; for (const q of r.shining) { const k = 1 - Math.hypot(d.x - q.x, (d.at + 24 - q.y) * .8) / (q.r * 1.15); if (k > near) { near = k; side = q.x > d.x ? 1 : -1; } }
      const step = near <= 0 ? 0 : near < .3 ? 1 : near < .62 ? 2 : 3, name = this.pose(d), b = this.box(name), im = this.shown(name, step, side * d.face, false), y = FEET - d.at, sinks = d.does === 'melts' ? (d.t / DEAD.melts) ** .8 : d.does === 'climbs' ? 1 - Math.min(1, d.t / DEAD.climbs) : 0, low = Math.round(sinks * b[3]); if (sea > d.at + 40 && low <= 0 && sea > d.at + b[3] + 30) continue; c.save(); c.translate(x, y - b[3] + 3 + low); if (d.face < 0) c.scale(-1, 1);
      if (!low) c.drawImage(im, -(b[2] >> 1), 0); else for (let v = 0; v < b[3] - low; v++) { const o = Math.round((grain(v * .4, d.id + this.time * .1) - .5) * 7 * sinks); c.drawImage(im, 0, v, b[2], 1, -(b[2] >> 1) + o, v, b[2], 1); } c.restore();
    }
  }

  /* ---------- in front ---------- */
  over(w: World) {
    const c = this.v.g, r = this.rules(w); const k = r.lamps.left(w), h = w.hero; if (k > 0) { const q = h.x + h.face * 12 - w.cam; this.shed(c, q, FEET - h.at! - h.y - BRAND.high, 46 + 82 * Math.sqrt(k), (.45 + .4 * k) * this.lags(1)); this.kindled(w, c); }
    this.crowd(w, c, true); this.beam(w, c);
    this.breaks(w, c); this.water(w, true); this.bursts(w, c);
  }
  /** A wave runs along the road, over the stones and over him. */
  private breaks(w: World, c: CanvasRenderingContext2D) {
    const f = this.rules(w).breaker.front; if (!f || f.high < 4) return; const n = f.great ? 'wave1' : 'wave', b = this.box(n), at = f.great ? 189 : 146, x = Math.round(f.x - w.cam), y = FEET - Math.round(f.high) - 3;
    // The great one doesn't come alone: behind it stands the next, and the next.
    for (const [q, up] of f.great ? [[2, 14], [1, 7], [0, 0]] : [[0, 0]]) { const o = x - f.dir * q * 134, sway = f.great ? Math.round(Math.sin(this.time / 13 + q * 2) * 3) : 0; if (f.dir > 0 ? o + 90 < 0 || o - at > W : o - 90 > W || o + at < 0) continue; c.save(); c.translate(o, y + up + sway); if (f.dir < 0) c.scale(-1, 1); this.put(c, n, -at, 0); c.fillStyle = '#0f0d15'; c.fillRect(-at, b[3] - 1, b[2], H); c.restore(); }
  }
  /** Where it strikes a wall it goes up. */
  private bursts(w: World, c: CanvasRenderingContext2D) { const q = this.rules(w).breaker.burst; if (!q || q.t > SPLASH.lasts) return; const b = this.box('burst'), t = q.t, k = t < SPLASH.up ? 1 - (1 - t / SPLASH.up) ** 2 : t < SPLASH.stands ? 1 : 1 - ((t - SPLASH.stands) / (SPLASH.lasts - SPLASH.stands)) ** 1.6, x = Math.round(q.x - w.cam) - (b[2] >> 1), y = FEET - q.y + 60, high = Math.round(b[3] * k); if (x > W || x < -b[2]) return; this.put(c, 'burst', x, y - high, [0, 0, b[2], high]); }
  /** The key over his head: his blade, where there is fire to be had or something to be set on fire, and up at a cold hearth. */
  /** For how long he has stood before something that wants to burn and had no fire. */ private lost = 0;
  signs(w: World): { keys: readonly string[]; now?: boolean } | null {
    const h = w.hero, r = this.rules(w); if (w.scene || h.y > 0 || r.ends >= 0 || /^(hurt|thrown|floor|dying|caught)$/.test(h.move)) return null; const at = h.at!, near = (x: number, y: number, far = 58) => Math.abs(h.x - x) < far && Math.abs(at - y) < 26, l = r.lamps;
    // before something that wants fire, with a cold blade: over there one burns
    const wants = w.hot <= 0 && (l.tinder[0].t < 0 && near(HEAP.x, HEAP.at, 86) || l.tinder[1].t < 0 && near(DRAW.rope.x, DRAW.at, 40) || l.took > 0 && l.all.some(q => q.lit < 0 && near(q.x + 10, q.at, 50)) || r.beacon.on < 0 && near(BEACON.x, 34 * CELL, 80));
    const from = wants ? [...l.all.filter(q => q.lit > 12).map(q => [q.x + LAMP.arm, q.at + LAMP.high + 30]), ...BASKETS.map(q => [q.x, q.y + 58]), ...HEARTHS.filter((_, n) => r.hearths.lit[n] >= 0).map(q => [q.x * CELL, q.y * CELL + 74])].filter(([x, y]) => x > w.cam + 14 && x < w.cam + W - 14 && FEET + this.up - y > 40 && FEET + this.up - y < H - 30).sort((a, b) => Math.abs(a[0] - h.x) - Math.abs(b[0] - h.x))[0] : undefined;
    this.lost = from ? this.lost + 1 : 0; if (from && this.lost > 80) this.v.hud.want(this.v.g, { keys: ['attack'], now: true }, Math.round(from[0] - w.cam) * FINE, (FEET + this.up - from[1]) * FINE);
    const cold = l.took < 2 && w.hot <= 0 && l.all.some(q => q.lit > 12 && near(q.x + 10, q.at, l.took ? 58 : 96)), dark = w.hot > 0 && l.all.some(q => q.lit < 0 && near(q.x, q.at)), wood = w.hot > 0 && (l.tinder[0].t < 0 && near(HEAP.x, HEAP.at, 74) || l.tinder[1].t < 0 && near(DRAW.rope.x, DRAW.at) || r.beacon.on < 0 && near(BEACON.x, 34 * CELL, 80));
    if (cold || dark || wood) { if (++this.keyed > (l.took ? 14 : 4) && this.keyed < 700) return { keys: ['blade'], now: true }; } else this.keyed = 0; return this.kindles(w);
  }
  front(w: World) { const c = this.v.g, high = this.rules(w).land.high, cam = w.cam; for (const [x, name, low] of NEAR) { const b = this.box(name), at = Math.round(x - cam * 1.32); if (at > -b[2] && at < W) this.put(c, name, at, Math.round(H - Math.min(b[3], low) + Math.max(0, high - FAR.high) * .3)); } }
}
