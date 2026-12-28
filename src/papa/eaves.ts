// What the village looks like on the way over its roofs (roofs.ts): the evening over the sea, the hill and its houses, planks on posts, cranes with what hangs from them, and the chimney.
import { CELL } from './land';
import { FEET, H, Scape, W, type Part, type Tint } from './scape';
import { CARGO, GAPS, LOADS, ROTTEN, SEA, STACK, STARS, type Roofs } from './roofs';
import type { View } from './view';
import type { Beat, World } from './world';

/** The colours of the evening. */
const TINT: Tint = {
  name: 'roofs', dark: '#0c0709', shade: 'rgba(12,7,9,.55)', chip: ['#3a2024', '#b56a4a'], grit: ['#8a5646', '#5c3434', '#351f26'], dirt: ['#a86850', '#6b3c3a', '#3a2228'], wood: ['#9a6444', '#6a4032', '#3c2424'], drops: ['#ffd0a0', '#a0584e'],
  air: [255, 170, 110], dust: ['#ffd9a8', '#c9744e'], hue: ['#ffc48c'], sky: '#e8a284', rim: '#ffb070', fire: '#ff8a3a',
  sea: ['#1c1018', 'rgba(52,24,32,.84)', '#ffc48c', '#c4624a', '#8a4440', '#5c3036'], skin: ['rgba(30,14,20,.62)', '#ffd9a8', '#c4624a', '#6b3438', '#a8584a', '#5c3036'],
};
/** The sun over the sea: where it stands in the picture when he comes out of the water, how far it moves with him, and how strong it is. */
const SUN = { x: 470, by: .098, a: .9 } as const;

export class Eaves extends Scape<Roofs> {
  constructor(v: View) { super(v, { rooms: [], sea: SEA, gaps: GAPS, pools: [], rings: [], rotten: ROTTEN, stars: STARS }, TINT); }
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z;
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
    if (b.what === 'brick') { v.flares.add('clash', b.x, y - b.y, 3, 'iron', w.hero.face > 0 ? -1 : 1); v.spray(b.x, y - b.y, 14, TINT.dirt, -w.hero.face * 1.2, y); v.puff(b.x, y - 12, 26, 14, 'smoke'); for (let k = 0; k < 6; k++) v.bit(STACK.x + Math.random() * STACK.w, y - STACK.tall + Math.random() * 60, (Math.random() - .5) * .8, -.4, 90, TINT.grit[k % 3], .12); }
    if (b.what === 'lies') { for (let k = 0; k < 9; k++) v.puff(STACK.x + 60 + k * 42, y + 2, 46, 22, 'smoke'); v.spray(STACK.x + 200, y, 40, TINT.dirt, .4, y + 200); v.flares.add('land', STACK.x + 380, y + 2, 4, 'smoke'); }
    if (b.what === 'knot') v.spray(b.x, y, 8, TINT.wood, 0, y + 300);
    if (b.what === 'bursts') { v.puff(b.x - 26, y + 2, 40, 18, 'smoke'); v.puff(b.x + 26, y + 2, 40, 18, 'smoke'); v.spray(b.x, y - 8, 30, TINT.wood, 0, y); v.flares.add('land', b.x, y + 2, 3, 'smoke'); }
  }
  protected inside() { return 0; }
  protected moon(_n: number, cam: number) { return { x: SUN.x - (cam + 480) * SUN.by, a: SUN.a }; }
  protected open(): Part[] { return [{ n: 0, x: 0, y: 0, w: W, h: H }]; }
  protected lies(_n: number, cam: number, high: number): [name: string, x: number, y: number][] { const x = cam + 480; return [['roofs-far', Math.round(-x * SUN.by), Math.round(-20 + (high - 98) * .05)]]; }

  street(w: World) {
    const c = this.v.g; this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.moving(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  private rope(c: CanvasRenderingContext2D, x: number, y: number, to: number, lean = 0) { const i = this.v.ink, n = Math.round(y - to); for (let q = 0; q <= n; q++) { const u = Math.round(x - lean * (q / n)), k = (q + 400) % 4; i.dot(u, y - q, i.color(k < 2 ? '#8a5a40' : '#4a2c28')); i.dot(u + 1, y - q, i.color(k === 1 ? '#c98a5c' : '#2a1820')); } i.flush(c); }
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, X = (x: number) => Math.round(x - w.cam), Y = (y: number) => FEET - Math.round(y);
    for (const [i, q] of LOADS.entries()) { const s = l.slab('load' + i)!, x = X(s.x + s.w / 2), y = Y(s.top), top = Y(q.top) - 190, lean = s.x + s.w / 2 - q.x; this.rope(c, x, y - 34, top, lean); for (const d of [-1, 1]) { const g = this.v.ink; for (let k = 0; k <= 34; k++) { const u = Math.round(x + d * (k / 34) * (s.w / 2 - 5)); g.dot(u, y - 34 + k, g.color(k % 4 < 2 ? '#8a5a40' : '#3a2224')); } g.flush(c); } const wood = this.box('wood'); this.put(c, 'wood', x - s.w / 2 + 2, y - 2, [i * 31 % 100, 0, s.w - 4, wood[3]]); this.put(c, 'woodend', x - s.w / 2 - 3, y - 2); this.put(c, 'woodend1', x + s.w / 2 - 3, y - 2); }
    this.rots(w, c); this.stars(w, c);
    const g = r.cargo; if (g.down < 0) { const y = Y(g.y); if (g.cut < 0) this.rope(c, X(CARGO.x), y - 60, Y(CARGO.knot)); c.fillStyle = '#4a2c28'; c.fillRect(X(CARGO.x) - 28, y - 60, 56, 60); } else { c.fillStyle = '#4a2c28'; c.fillRect(X(CARGO.x) - 29, Y(CARGO.ground + CARGO.lies), 58, CARGO.lies); }
    const k = r.lean(), px = X(STACK.x + STACK.w), py = Y(STACK.foot); c.save(); c.translate(px, py); c.rotate(k * Math.PI / 2); c.fillStyle = '#5c3434'; c.fillRect(-STACK.w, -STACK.tall, STACK.w, STACK.tall); c.restore();
  }
  over(w: World) { this.water(w, true); }
  signs(): null { return null; }
  front(_w: World) {}
}
