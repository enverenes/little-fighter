// What the climb of the bell tower looks like (belfry.ts): the backdrops of its four rooms, the lamp, the great weight, the wheel and the bells. The stone itself, the light and the water are in scape.ts.
import { CRACK, DROPS, HEARTHS, KNELL, LAMP, LEVER, POOLS, RINGS, ROOMS, ROTTEN, SEA, STARS, TOP, WHEEL, type Belfry } from './belfry';
import { BELL, type Bell } from './bells';
import { NESTS } from './birds';
import { FINE, grain } from './ink';
import { FLIT } from './flash';
import { PREY, prey, within } from './hook';
import { CELL } from './land';
import { FEET, GORE, H, Scape, SIDE, W, sheet, type Part, type Tint } from './scape';
import { GRASP, SURGE } from './surge';
import { Swell } from './swell';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** In which room something is. */
const inside = (x: number, y: number) => y >= ROOMS[0].y0 * CELL ? 0 : x < ROOMS[1].x1 * CELL ? 1 : x < ROOMS[2].x1 * CELL ? 2 : 3;
/** What each room gets its light from: a moon that stands there in the picture, or whatever is bright in its painting, and which way that light falls. */
const MOON = { 0: { x: 257, a: .85 }, 1: { x: 230, a: .8 } } as Record<number, { x: number; a: number }>, FALLS = { 2: ['belfry-nave', .8, .62], 3: ['belfry-shaft', 0, 1] } as Record<number, readonly [name: string, x: number, y: number]>;
/** The colours of the tower, blue as the night over it. */
const TINT: Tint = {
  name: 'belfry', dark: '#05070d', shade: 'rgba(5,7,13,.58)', chip: ['#26313c', '#7f93a6'], grit: ['#6d7f97', '#46566d', '#2f3c50'], dirt: ['#8fa3ba', '#566a84', '#2f3c50'], wood: ['#8a6a48', '#5f4731', '#3a2a1e'], drops: ['#cfe0f0', '#5f82a6'],
  air: [176, 204, 236], dust: ['#e4f0ff', '#8fa8c6'], hue: ['#dfe6f2', '#c9d6ea', '#c4d8f0', '#c2d4e8'], sky: '#d2deec', rim: '#dbe8f6', fire: '#ff9c4a',
  sea: ['#0a1626', 'rgba(16,38,64,.82)', '#cfe2ff', '#6f93c4', '#4b6f9f', '#35557f'], skin: ['rgba(12,26,46,.62)', '#d9e8ff', '#7f9fc8', '#3c5677', '#6f8fb8', '#3a5474'],
};

export class Spire extends Scape<Belfry> {
  private readonly swell: Swell;
  constructor(v: View) { super(v, { rooms: ROOMS, sea: SEA, gaps: [[13, 17], [31, 43]], pools: POOLS, lying: LYING, rings: RINGS, rotten: ROTTEN, stars: STARS, hearths: HEARTHS }, TINT); this.swell = new Swell(v); }
  fresh() { super.fresh(); this.swell.fresh(); this.leaps = false; this.shards = []; this.glare(2); this.glare(3); }

  tick(w: World) { super.tick(w); const r = this.rules(w), pulls = w.hero.move === 'pull'; if (pulls && !this.pulled) this.climbed++; this.pulled = pulls; if (w.hero.hook?.tears) this.tore++; if (r.lever > 30 && w.hero.at! < LEVER.y - CELL) this.down = true; this.swell.tick(w, r.surge, Math.round(r.land.high)); this.pace += ((r.ride === 1 ? .075 : r.ride === 3 ? -.04 : .0035) - this.pace) * (r.ride === 1 ? .12 : .05); this.works += this.pace; for (const q of this.shards) this.flies(q); const h = w.hero; this.leaps = !w.flown && this.shown < 300 && w.gifts.has('storm') && w.rage >= FLIT.price && !h.hook && !h.grip && h.y > 40 && h.vy < 3.4 && /^(rise|float|drop)$/.test(h.move) && (h.at! < SEA || h.y > 110); if (this.leaps) this.shown++; if (r.part === 2 && this.time % 3 === 0) this.v.bit(w.cam + Math.random() * W, FEET - TOP - 200 - Math.random() * 80, .5, .4, 200, '#9fb6d6', 0); }
  react(b: Beat, w: World) {
    super.react(b, w); if (b.k !== 'own') return; const v = this.v, y = FEET + b.z; this.swell.react(b, w);
    if (b.what === 'splash' && b.z > -SURGE.starts) { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
    if (b.what === 'ring') { this.told++; Object.assign(this.rung[b.n], { t: 0, dir: w.hero.face }); v.flares.add('hit', b.x, y, 2, 'cold', w.hero.face); v.spray(b.x, y, 7, ['#ffffff', '#cfeaff', '#87add5'], 0, y + 240); }
    if (b.what === 'pin') { this.flew++; const f = w.hero.face; v.flares.add('hit', b.x, y + 4, 3, 'cold', f); v.spray(b.x, y + 4, 12, ['#7d1420', '#b3202c', '#4a0d16'], f * .5, y + 300); for (let k = 0; k < 22; k++) v.bit(b.x + (Math.random() - .5) * 26, y + (Math.random() - .5) * 20, (Math.random() - .5) * 3.2, -Math.random() * 2.2 + .3, 70 + Math.random() * 60, FEATHERS[k % 4], .035); }
    if (b.what === 'weight') { v.puff(b.x - 34, y + 4, 34, 14, 'smoke'); v.puff(b.x + 34, y + 4, 34, 14, 'smoke'); v.spray(b.x, y + 6, b.n > 1 ? 14 : 8, ['#8fa3ba', '#566a84', '#2f3c50'], 0, y + 300); }
    if (b.what === 'lamp') { this.falls2(b.n, b.x, y, w); return; }
    if (b.what === 'knell') { v.howl(b.x, y - 26, 3, 'cold', 12); for (let k = 0; k < 14; k++) v.bit(CRACK.x + (Math.random() - .5) * 8, y - 10 - Math.random() * 74, (Math.random() - .5) * .5, Math.random() * .6, 50 + Math.random() * 40, DIRT[k % 3], .1); return; }
    if (b.what === 'gives' || b.what === 'link' || b.what === 'lands' || b.what === 'rings' || b.what === 'breaks') { this.bell(b.what, b.x, y, b.y, w, b.n); return; }
  }

  /* ---------- behind everything ---------- */
  protected inside(x: number, y: number) { return inside(x, y); }
  protected moon(n: number) { return MOON[n]; } protected falls(n: number) { return FALLS[n]; } protected dims(g: CanvasRenderingContext2D, w: World) { this.swell.dims(g, w, this.rules(w).surge, Math.round(this.rules(w).land.high)); }
  /** The candles in the nave. */
  protected fire(w: World, a: Actor, n: number): readonly [number, number] | null { const r = this.rules(w); if (n !== 2 || r.lain >= 0) return null; const s = r.land.slab('lamp')!, d = s.x + s.w / 2 - a.x, far = Math.hypot(d, (s.top - (a.at ?? 0) - a.y - 30) * .8); if (far >= 190) return null; const k = Math.min(1, (190 - far) / 110); return [Math.abs(d) < 46 ? k * .7 : k * Math.sign(d), k]; }
  /** Which rooms are to be seen and where each of them ends in the picture: they lie side by side behind their walls, and the bells hang over the shaft. */
  protected open(w: World): Part[] {
    const at = (n: number) => Math.max(0, Math.min(W, Math.round(n * CELL - w.cam))), up = Math.max(0, Math.min(H, Math.round(FEET + this.rules(w).land.high - ROOMS[0].y0 * CELL))), l: Part[] = [];
    if (up < H) for (let n = 1; n < 4; n++) { const x = n > 1 ? at(ROOMS[n].x0) : 0, e = n < 3 ? at(ROOMS[n].x1) : W; if (e > x) l.push({ n, x, y: up, w: e - x, h: H - up }); } if (up > 0) l.push({ n: 0, x: 0, y: 0, w: W, h: up }); return l;
  }
  /** Which paintings lie behind a room, and where in the picture. */
  protected lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const img = this.v.img, r = ROOMS[n], x = cam - r.x0 * CELL, wide = (s: string) => img[s].width / FINE, tall = (s: string) => img[s].height / FINE, round = (l: [string, number, number][]) => l.map(([s, a, b]) => [s, Math.round(a), Math.round(b)] as [string, number, number]);
    if (n === 1) return round([['belfry-far', -x * .06, 0], ['belfry-ruin', -x * .17, (high - 130) * .1]]);
    if (n === 2) return round([['belfry-nave', -x / ((r.x1 - r.x0) * CELL - W) * (wide('belfry-nave') - W), Math.min(0, H - tall('belfry-nave') + (high - 98) * .45)]]);
    if (n === 3) { const h = tall('belfry-shaft'), y = ((high - 98) * .5 % h + h) % h, l: [string, number, number][] = []; for (let q = y - h; q < H; q += h) if (q + h > 0) l.push(['belfry-shaft', (W - wide('belfry-shaft')) / 2 - Math.min(0, x) * .8, q]); return round(l); }
    return round([['belfry-top', (W - wide('belfry-top')) / 2, 0]]);
  }

  /* ---------- the stone ---------- */
  /** All of it that is in the picture, in the measure of the street. */
  street(w: World) {
    const c = this.v.g;
    this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.gears(w, c); this.chains(w, c); this.rings(w, c); this.swell.draw(w, this.rules(w).surge, false, this.up); this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.moving(w, c); this.v.props.back(w); this.v.props.upto(w, 999); return true;
  }
  /** What hangs from far above hangs behind the stone. */
  private chains(w: World, c: CanvasRenderingContext2D) { const wt = this.rules(w).land.slab('weight')!; for (const x of [14, wt.w - 14]) this.chain(c, wt.x + x - w.cam, FEET - wt.top - 1, FEET - 60 * CELL); }
  /** What moves or has its own life: the lamp on its chain, the great weight, the gate, the rotten planks, the lever, the hollow in the wall, the hatch. */
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, cam = w.cam, S = (id: string) => l.slab(id)!, X = (x: number) => x - cam, Y = (y: number) => FEET - y;
    this.lamp(c, w, cam); this.leads(c, r, cam);
    this.wheel(w, c); this.irons(w, c); for (const [i, t] of r.thorns.all.entries()) if (!r.thorns.bent.has(t)) this.spears(c, t, i, cam, false); const wt = S('weight'), wb = this.box('weight'); this.put(c, 'weight', X(wt.x + wt.w / 2) - wb[2] / 2, Y(wt.top) - 5);
    const gate = S('gate'); this.opens(c, r, cam); if (gate.on) { const g = this.box('gate'), h = Math.max(0, Math.min(g[3], gate.top - 5 * CELL)), hid = Math.max(0, gate.top - 9 * CELL); this.put(c, 'gate', X(gate.x + gate.w / 2) - g[2] / 2, Y(9 * CELL), [0, hid, g[2], Math.max(1, Math.min(g[3] - hid, h))]); }
    this.rots(w, c); this.hearths(w, c);
    const on = r.lever >= 0 ? 'lever1' : 'lever0', lv = this.box(on); this.put(c, on, X(LEVER.x) - lv[2] / 2, Y(LEVER.y) - lv[3] + 2);
    if (S('crack').on) { const k = this.box('crack'); this.put(c, 'crack', X(CRACK.x) - SIDE, Y(CRACK.y) - k[3]); } this.old(c, r, cam); this.stars(w, c);
    const hatch = S('hatch'), hb = this.box('hatch'); this.put(c, 'hatch', X(hatch.x + hatch.w / 2) - hb[2] / 2, Y(hatch.top) - 2); for (const [x, top] of [[128 * CELL - 5, 72 * CELL], [hatch.x + 1, TOP], [hatch.x + hatch.w - 5, TOP]] as const) this.band(c, Math.round(X(x)), Math.round(Y(top))); for (const [i, b] of r.bells.all.entries()) this.hangs(c, i, b, X(b.x), Y(TOP)); const near = w.gifts.has('chain') && !w.hero.hook ? r.hung(w, w.hero) : null; if (near) this.v.flares.put(c, 'glint', this.time % 44 / 2.6, X(near.x) + 9, Y(near.y) - 12, 2, 'cold'); this.rubble(c, cam);
  }
  /* ---------- the lamp, the old bell, the lever and its chain ---------- */
  /** The lamp hangs, trembles, falls with the whole of its chain, and lies there. The chain comes down after it. */
  private lamp(c: CanvasRenderingContext2D, w: World, cam: number) {
    const r = this.rules(w), s = r.land.slab('lamp')!, roof = FEET - 22 * CELL, mid = Math.round(s.x + s.w / 2 - cam), falls = r.gives > DROPS.holds;
    if (r.lain < 0) { const hung = Math.round(FEET - s.top) - PLATE; this.chain(c, mid, hung + 2, falls ? roof + (LAMP.top - s.top) : roof, falls ? Math.sin(this.time * .5) * 3 : s.x + s.w / 2 - LAMP.x); this.put(c, 'lamp', mid - 65, hung); for (const [n, [x, y]] of CANDLES.entries()) this.flame(c, mid - 65 + x, hung + y, n); return; }
    const b = this.box('wreck'), x = Math.round(LAMP.x - cam), y = FEET - 5 * CELL, top = roof + LAMP.top - DROPS.low + r.lain * 9 + r.lain * r.lain * .12; if (top < y - b[3]) this.chain(c, x + 6, y - 18, top, Math.sin(r.lain * .7) * 7); this.put(c, 'wreck', x - (b[2] >> 1), y - b[3] + 4);
    if (r.lain < 260 && this.time % 9 === 0) this.v.puff(LAMP.x + SMOKES[this.time / 9 % SMOKES.length | 0], y - b[3] * .6, 46, 4, 'smoke', 0, .1, -.5);
  }
  private falls2(n: number, x: number, y: number, w: World) {
    const v = this.v, roof = FEET - 22 * CELL; if (n === 0) { for (let k = 0; k < 5; k++) v.bit(x + (Math.random() - .5) * 30, roof + 2 + Math.random() * 8, (Math.random() - .5) * .4, .4 + Math.random(), 90, DIRT[k % 3], .09); return; }
    if (n === 1) { v.spray(x, roof + 4, 16, ['#ffffff', '#ffd48a', '#87add5', '#566a84'], 0, y); v.puff(x, roof + 8, 40, 12, 'smoke'); for (let k = 0; k < 12; k++) v.bit(x + (Math.random() - .5) * 26, roof + 2 + Math.random() * 8, (Math.random() - .5) * 1.4, Math.random() * 1.4, 90, DIRT[k % 3], .14); return; }
    const f = FEET - 5 * CELL; v.flares.add('crown', x, f + 2, 4, 'tide'); v.flares.add('crown', x - 40, f + 2, 3, 'tide'); v.flares.add('crown', x + 40, f + 2, 3, 'tide'); v.flares.add('ripple', x, f + 4, 4, 'tide'); v.spray(x, f - 6, 34, this.tint.drops, 0, f); v.spray(x, f - 14, 18, ['#ffffff', '#ffe2a8', '#ffb45a', '#cfeaff'], w.hero.face * .3, f); v.kick(x - 24, f, -2); v.kick(x + 24, f, 2);
  }
  /** An old bell has come down before the wall that has cracked. Now and then something of the moon runs over it. */
  private old(c: CanvasRenderingContext2D, r: Belfry, cam: number) {
    const b = this.box('oldbell'), x = Math.round(KNELL.x - cam) + (r.rung < 26 && r.rung & 2 ? 1 : 0), y = FEET - KNELL.y; if (x < -60 || x > W + 60) return; this.put(c, 'oldbell', x - (b[2] >> 1), y - b[3] + 4); const k = this.time % 150; if (r.crack < 0 && k < 16) this.v.flares.put(c, 'glint', k / 2.6, x - 8, y - b[3] + 16, 2, 'cold');
  }
  /** From the lever a chain leads down to the gate. When it is pulled a light runs along it, link by link, so that one sees where it goes. */
  private way: [number, number][] = [];
  private leads(c: CanvasRenderingContext2D, r: Belfry, cam: number) {
    if (LEVER.x - cam < -140 || LEVER.x - cam > W + 60) return; if (!this.way.length) { const x0 = LEVER.x + 5, y0 = LEVER.y - 8, x1 = 115 * CELL + 12, y1 = 9 * CELL + 2; for (let y = y0; y > y1 + 14; y--) this.way.push([x0, y]); const n = x1 - x0; for (let u = 0; u <= n; u++) this.way.push([x0 + u, Math.round(y1 + 14 - Math.sin(u / n * Math.PI / 2) * 12 - Math.sin(u / n * Math.PI) * 5)]); }
    const i = this.v.ink, pulled = Math.min(14, Math.max(0, r.lever)), head = r.lever < 0 || r.lever > 90 ? -99 : r.lever * 3.2; for (const [n, [x, y]] of this.way.entries()) { const k = (n + pulled) % 6, lit = head - n, px = Math.round(x - cam), py = FEET - y, down = n < this.way.length - (115 * CELL + 12 - LEVER.x - 5) - 1, hue = lit >= 0 && lit < 9 ? '#ffffff' : lit >= 0 && lit < 30 ? '#a9cdf2' : k < 2 ? '#7f95ab' : k < 4 ? '#4a6079' : '#26364a'; i.dot(px, py, i.color(hue)); if (k < 4 || lit >= 0 && lit < 30) for (const o of lit >= 0 && lit < 14 ? [-1, 1] : [1]) down ? i.dot(px + o, py, i.color(lit >= 0 && lit < 14 ? '#cfe4ff' : k < 2 ? '#4a6079' : '#1a2635')) : i.dot(px, py + o, i.color(lit >= 0 && lit < 14 ? '#cfe4ff' : k < 2 ? '#4a6079' : '#1a2635')); } i.flush(c);
    if (head > 0 && head < this.way.length) { const [x, y] = this.way[Math.floor(head)]; this.v.cold(x - cam, FEET - y, 22, .55); this.v.bit(x, FEET - y, (Math.random() - .5) * .8, -Math.random() * .6, 14, '#cfeaff', .08); }
  }
  /** Behind the gate the moon comes down the shaft. As soon as it goes up, that light lies on the floor before it. */
  private opens(c: CanvasRenderingContext2D, r: Belfry, cam: number) {
    const g = r.land.slab('gate')!, high = Math.round(g.on ? Math.max(0, Math.min(4 * CELL, g.top - 9 * CELL)) : 4 * CELL), x = Math.round(114 * CELL - cam), y = FEET - 5 * CELL; if (!high || x < -140 || x > W + 80) return; const [a, b, d] = this.tint.air;
    c.fillStyle = `rgba(${a},${b},${d},.28)`; c.fillRect(x, y - high, 6 * CELL, high); c.fillStyle = `rgba(${a},${b},${d},.3)`; for (let v = 0; v < high; v++) { const u = Math.round((1 - v / (4 * CELL)) * 34 + grain(v * .4, 3) * 3); c.fillRect(x + 6 * CELL - 40 - u, y - v - 1, 40 + u, 1); }
    for (let v = 0; v < 5; v++) { const long = Math.round((high / (4 * CELL)) * (88 - v * 13)); c.fillStyle = `rgba(${a},${b},${d},.26)`; c.fillRect(x - long, y - 3 + v, long, 1); }
  }
  /** Iron on the end of a plank: pale, so that one sees where it ends, and where it goes on. */
  private band(c: CanvasRenderingContext2D, x: number, y: number) { const i = this.v.ink; for (let v = -2; v < 9; v++) for (let u = 0; u < 4; u++) i.dot(x + u, y + v, i.color(v === -2 ? '#eef6ff' : u === 0 ? '#b9cde2' : u === 3 ? '#4a6079' : v === 2 && u === 1 ? '#1a2635' : '#8ba1b8')); i.flush(c); }
  /* ---------- what turns ---------- */
  /** How far the clockwork behind the great weight has turned, and how fast it does just now. */
  private works = 0; private pace = 0;
  /** One wheel out of its sheet, as far around as it is, its hub at x, y. `dark`: only its shape. */
  private round(c: CanvasRenderingContext2D, name: keyof typeof ROUND, x: number, y: number, a: number, dark = false) {
    const [top, d, cols, n, m] = ROUND[name], arc = Math.PI * 2 / m, i = Math.floor(((a % arc + arc) % arc) / arc * n), px = Math.round(x - d / 2), py = Math.round(y - d / 2); if (px > W || px < -d || py + this.up > H || py + this.up < -d) return;
    c.drawImage(dark ? this.shades() : this.v.img['belfry-wheels'], i % cols * d, top + Math.floor(i / cols) * d, d, d, px, py, d, d);
  }
  /** The same sheet as nothing but shapes: what turns further back. */
  private shaded: HTMLCanvasElement | null = null;
  private shades() { if (this.shaded) return this.shaded; const im = this.v.img['belfry-wheels'], g = sheet(im.width, ROUND.wheel[0]); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0c1420'; g.fillRect(0, 0, im.width, ROUND.wheel[0]); return this.shaded = g.canvas; }
  /** The clockwork of the tower, behind the planks: it moves less than they do, the further back the less. When the weight goes up it races. */
  private gears(w: World, c: CanvasRenderingContext2D) {
    const mid = w.cam + W / 2, high = this.up + 82; for (const g of GEARS) { const x = W / 2 + (g.x * CELL - mid) * g.near, y = H / 2 - this.up - (g.y * CELL - high) * g.near, a = (g.of === 'weight' ? this.works : this.rules(w).turned) * g.speed + (g.turn ?? 0); if (this.v.img['belfry-wheels']) this.round(c, g.name, x, y, a, g.near < .8); }
  }
  /** The irons in the wall on which the birds sit: a bar, its stay, and a few links at its end. If his chain would carry to one of them just now, it shows. */
  private irons(w: World, c: CanvasRenderingContext2D) {
    const i = this.v.ink, C = (h: string) => i.color(h); for (const [k, n] of NESTS.entries()) { const s = -n.face, wall = Math.round((s > 0 ? 146 : 120) * CELL - w.cam), x = Math.round(n.x * CELL - w.cam), y = FEET - Math.round(n.y * CELL), end = x - s * 15; if (y + this.up < -40 || y + this.up > H + 40) continue;
      for (let q = end; (wall - q) * s > 0; q += s) { i.dot(q, y, C(q % 7 === 3 ? '#5f7690' : '#8ba1b8')); i.dot(q, y + 1, C('#41556c')); i.dot(q, y + 2, C('#1a2635')); } for (let r = -2; r <= 4; r++) for (let q = 0; q < 3; q++) i.dot(end - s * q, y + r - 1, C(r < 0 ? '#9db3c9' : r < 3 ? '#4a6079' : '#1a2635'));
      const deep = 19, long = Math.abs(wall - x) + 3; for (let q = 0; q <= 26; q++) { const u = q / 26, px = Math.round(wall - s * long * u), py = y + 2 + Math.round(deep * (1 - Math.sin(u * Math.PI / 2))); i.dot(px, py, C('#5f7690')); i.dot(px, py + 1, C('#26364a')); i.dot(px + s, py + 1, C('#26364a')); } i.flush(c);
      this.chain(c, end - s, y + 4 + 15 + k * 4, y + 4, Math.sin(this.time / 43 + k * 2) * 2); }
    const f = w.gifts.has('chain') && !w.hero.hook && !w.scene ? prey(w, this.rules(w).land, w.hero) : undefined; if (f) this.v.flares.put(c, 'glint', this.time % 44 / 2.6, f.x - w.cam + 3, FEET - f.at! - f.y - PREY.chest, 2, 'cold');
  }
  /** The wheel he can ride on. Its seats hang under its rim, always level. */
  private wheel(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), x = WHEEL.x - w.cam, y = FEET - WHEEL.y; if (y + this.up < -150 || y + this.up > H + 150 || x < -150 || x > W + 150) return; this.round(c, 'small', x, y, -r.turned * 2, false); this.round(c, 'wheel', x, y, r.turned); const i = this.v.ink, wood = this.box('wood');
    for (let k = 0; k < WHEEL.n; k++) { const s = r.land.slab('seat' + k)!, sx = Math.round(s.x - w.cam), sy = FEET - s.top, px = sx + s.w / 2; for (const side of [-1, 1]) for (let q = 0; q <= WHEEL.hangs; q++) i.dot(px + side * Math.round(q / WHEEL.hangs * (s.w / 2 - 6)), sy - WHEEL.hangs + q, i.color(q % 3 ? '#2a3646' : '#7d93ab')); i.flush(c); this.put(c, 'wood', sx + 2, sy - 2, [k * 31 % 120, 0, s.w - 4, wood[3]]); this.put(c, 'woodend', sx - 3, sy - 2); this.put(c, 'woodend1', sx + s.w - 3, sy - 2); }
  }
  /* ---------- the bells on top (bells.ts) ---------- */
  /** What has broken off a bell flies and lies where it has fallen. */
  private shards: { i: number; x: number; y: number; vx: number; vy: number; low: number }[] = []; private cuts: { s: HTMLCanvasElement; x: number; y: number }[] = [];
  private flies(q: Spire['shards'][number]) { if (!q.vx && !q.vy) return; q.x += q.vx; q.y += q.vy; q.vy += .34; const im = this.cuts[q.i].s; if (q.y + im.height < q.low) return; q.y = q.low - im.height; if (q.vy > 2.4) { q.vy *= -.28; q.vx *= .5; } else q.vx = q.vy = 0; }
  private rubble(c: CanvasRenderingContext2D, cam: number) { for (const q of this.shards) { const im = this.cuts[q.i].s; c.drawImage(im, Math.round(q.x - cam), Math.round(q.y), im.width, im.height); } }
  /** The picture of a bell falls into pieces once: every dot belongs to the nearest of a few points. */
  private pieces() {
    if (this.cuts.length) return this.cuts; const [x, y, w, h] = this.box('bell'), g = sheet(w, h); g.drawImage(this.sheet, x, y, w, h, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), at = Array.from({ length: PIECES }, (_, i) => [(i % 3 + .2 + grain(i * 3.1, 2) * .7) / 3 * w, (Math.floor(i / 3) + .15 + grain(i * 1.7, 9) * .7) / (PIECES / 3) * h]);
    const own = new Uint8Array(w * h); for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) { let best = 1e9; for (const [i, [a, b]] of at.entries()) { const far = Math.hypot(u - a, (v - b) * 1.1) + grain(u * .7, v * .7 + i) * 3; if (far < best) { best = far; own[v * w + u] = i; } } }
    for (let i = 0; i < PIECES; i++) { let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) if (own[v * w + u] === i && d.data[(v * w + u) * 4 + 3]) { x0 = Math.min(x0, u); x1 = Math.max(x1, u + 1); y0 = Math.min(y0, v); y1 = Math.max(y1, v + 1); } if (x1 <= x0) continue; const s = sheet(x1 - x0, y1 - y0), q = s.createImageData(x1 - x0, y1 - y0); for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) if (own[v * w + u] === i) for (let k = 0; k < 4; k++) q.data[((v - y0) * (x1 - x0) + u - x0) * 4 + k] = d.data[(v * w + u) * 4 + k]; s.putImageData(q, 0, 0); this.cuts.push({ s: s.canvas, x: x0, y: y0 }); }
    return this.cuts;
  }
  /** What one of them does: dust before its chain breaks, the floor when it lands, sound when it is struck, pieces at the end. */
  private bell(what: string, x: number, floor: number, high: number, w: World, say = 0) {
    const v = this.v, [, , wide, tall] = this.box('bell'); if (what === 'gives') { for (let n = 0; n < 3; n++) v.bit(x + (Math.random() - .5) * 34, floor - high - tall - Math.random() * 8, (Math.random() - .5) * .3, .4 + Math.random(), 60, ['#8fa3ba', '#566a84', '#2f3c50'][n], .09); if (say % 10) v.flares.add('glint', x, floor - high - tall - 16, 3, 'cold'); if (Math.random() < .5) v.dust(x + (Math.random() - .5) * 36, floor, 1); return; }
    if (what === 'link') { v.flares.add('hit', x, floor - high - tall - 20, 2, 'cold'); v.spray(x, floor - high - tall - 20, 10, ['#ffffff', '#87add5', '#566a84'], 0, floor); return; }
    if (what === 'lands') { v.flares.add('land', x, floor + 2, 4, 'smoke'); v.kick(x - 20, floor, -2); v.kick(x + 20, floor, 2); v.dust(x, floor, 16); v.spray(x, floor - 3, 36, ['#8fa3ba', '#566a84', '#2f3c50', '#c9d6ea'], 0, floor); v.howl(x, floor - 44, 4, 'cold', 16); v.hush = .5; return; }
    if (what === 'rings') { v.howl(x, floor - 46, 4, 'cold', 12); v.flares.add('clash', x - w.hero.face * 24, floor - 34, 3, 'cold', w.hero.face); return; }
    v.flares.add('crush', x, floor - high - 40, 3, 'cold'); v.flares.add('land', x, floor + 2, 3, 'smoke'); v.spray(x, floor - high - 40, 40, ['#8a8b86', '#5c5f61', '#34383f', '#c9d6ea'], 0, floor); for (const [i, q] of this.pieces().entries()) { const dx = q.x + q.s.width / 2 - wide / 2, dy = q.y + q.s.height / 2 - tall / 2; this.shards.push({ i, x: x - wide / 2 + q.x, y: floor - high - tall + q.y, vx: dx * .07 + (Math.random() - .5) * 1.4, vy: dy * .03 - 2.2 - Math.random() * 1.6, low: floor - 3 + Math.floor(Math.random() * 7) }); }
  }
  /** One of them as it hangs, sways or stands there, its broken chain, and the shadow of what is coming down. */
  private hangs(c: CanvasRenderingContext2D, i: number, b: Bell, x: number, floor: number) {
    const [, , wide, tall] = this.box('bell'), up = 380, whole = b.s === 'hangs' || b.s === 'gives', sway = b.s === 'gives' ? Math.round(Math.sin(b.t * .9) * Math.min(3, Math.max(.6, .6 + b.t / 14))) : 0;
    if (whole) this.chain(c, x + sway, floor - b.y - tall + 6, floor - up, sway); else { const t = b.s === 'falls' ? b.t : b.s === 'stands' ? b.t + 24 : 200, lean = Math.sin(t * .13 + i) * 13 * Math.exp(-t / 70); this.chain(c, x + lean, floor - HOOKS[i], floor - up, lean); }
    if (b.s === 'gives' || b.s === 'falls') { const k = b.s === 'falls' ? 1 : Math.max(.2, .35 + b.t / BELL.gives * .5); for (const [r, a] of [[34, .3], [24, .34]] as const) { c.fillStyle = `rgba(3,5,11,${a})`; for (let v = -4; v <= 4; v++) { const u = Math.round(r * k * Math.sqrt(1 - (v / 4.6) ** 2)); c.fillRect(Math.round(x) - u, Math.round(floor) - 2 + v, u * 2, 1); } } }
    if (b.s === 'falls' || b.s === 'gone') return; const at = Math.round(x + sway + (b.s === 'stands' && b.rung < 26 && b.rung & 2 ? 1 : 0) - wide / 2), top = Math.round(floor - b.y - tall + (b.s === 'stands' ? 2 : 0)); this.put(c, 'bell', at, top); if (b.struck) this.cracks(c, at, top, b.struck);
  }
  /** It cracks where it is struck, further every time. */
  private cracks(c: CanvasRenderingContext2D, x: number, y: number, n: number) { const i = this.v.ink; for (let k = 0; k < n; k++) { let u = [22, 47, 35][k], v = [84, 82, 30][k]; for (let q = 0; q < 26 + k * 6; q++) { i.dot(x + u, y + v, i.color('#07090e')); if (q % 3) i.dot(x + u + 1, y + v, i.color('#a9b6c4')); v -= grain(q * 2.3, k * 5) > .28 ? 1 : 0; u += Math.round((grain(q * 1.9, k * 7 + 3) - .5) * 2.6); } } i.flush(c); }
  over(w: World) { const th = this.rules(w).thorns.all; for (const i of new Set(w.actors.flatMap(a => a.nailed ? [a.nailed.n] : []))) this.spears(this.v.g, th[i], i, w.cam, true); this.water(w, true); this.skin(w); this.swell.draw(w, this.rules(w).surge, true, this.up); for (const b of this.rules(w).bells.all) if (b.s === 'falls') { const [, , wide, tall] = this.box('bell'); this.put(this.v.g, 'bell', b.x - w.cam - wide / 2, FEET - TOP - b.y - tall); } }
  /** The first times he is near a ring the two keys for it stand over his head, over a depth the one that takes him further, and at the lever the one for his blade. */
  signs(w: World): { keys: readonly string[]; now?: boolean; how?: 'mash'; part?: number } | null {
    const h = w.hero, r = this.rules(w); if (w.scene || h.hook) return null; const wood = this.kindles(w); if (wood) return wood; if (h.taken) return { keys: ['blade'], how: 'mash', now: true, part: r.surge.tugs / GRASP.tugs[w.hard] }; if (h.grip) return h.move === 'hang' && this.climbed < 2 ? { keys: ['up'], now: true } : null; if (this.leaps) return { keys: ['leap'], now: true }; if (this.flew < 2 && w.gifts.has('chain') && h.y <= 0 && prey(w, r.land, h)?.move === 'hang') return { keys: ['shield', 'leap'], now: true }; if (h.y > 0 || w.foes().some(f => Math.abs(f.at! + f.y - h.at!) < 60 && Math.abs(f.x - h.x) < 170)) return null;
    if (r.lever < 0 && Math.abs(h.x - LEVER.x) < 44 && Math.abs(h.at! - LEVER.y) < 4) return { keys: ['blade'], now: true }; if (r.crack < 0 && r.rung > 60 && Math.abs(h.x - KNELL.x) < 46 && Math.abs(h.at! - KNELL.y) < 4 && h.y <= 0) return { keys: ['blade'], now: true };
    if (r.lever > 30 && r.lever < 999 && !this.down && this.drops < SAYS && Math.abs(h.at! - LEVER.y) < 4 && h.y <= 0 && ++this.drops) return { keys: ['down', 'leap'], now: true }; if (this.tore < 1 && this.says < SAYS && w.gifts.has('chain') && r.hung(w, h) && h.y <= 0 && ++this.says) return { keys: ['shield', 'leap'], now: true };
    return this.told < 2 && this.says < SAYS && w.gifts.has('chain') && (RINGS[within(r.land, h)]?.y ?? 0) - h.at! > 110 && ++this.says ? { keys: ['shield', 'leap'], now: true } : null;
  }
  /** How often he has gone over an edge. */ private climbed = 0; private pulled = false;
  /** How often he has hung on a ring. For how long he has been shown that he can leap once more in the air, over a depth, and whether he is just now. */
  private told = 0; /** For how long the keys for a ring have been shown him. */ private says = 0; /** How often he has come down on a bird. */ private flew = 0; /** He has torn at a bell. He has gone down from the lever to the gate. */ private tore = 0; private down = false; private drops = 0; private shown = 0; private leaps = false;
  /** What passes close to the eye, in the measure of the picture. */
  front(w: World) { this.shafts(w); const c = this.v.g, cam = w.cam, high = this.rules(w).land.high; if (cam < ROOMS[2].x0 * CELL) for (const [x, name, low, up = 0] of NEAR) { const b = this.box(name), at = x - cam * 1.32; if (at > -b[2] && at < W) this.put(c, name, at, (low === null ? -up : H - b[3] + low) + (high - 130) * 1.2); } }
}
/** Whoever has seen the keys for so many pictures knows them, whether he has tried them or not: from then on only the gleam on the ring tells him, and dying doesn't make him a beginner again. */
const SAYS = 360;
/** What hangs and stands in front of everything on the shore: at which place, what, how far its foot lies under the picture, or its beginning over it. */
const NEAR: readonly (readonly [x: number, name: string, low: number | null, high?: number])[] = [[-700, 'leaves', 24], [-168, 'branch', null, 14], [300, 'grass', 66], [470, 'branch', null, 6], [760, 'rail', 104], [1010, 'grass', 62], [1190, 'bush', 96], [1290, 'branch', null, 20], [1500, 'grass', 60]];
/** What trickles out of old stone. Where in the wreck of the lamp its candles still smoke. */
const DIRT = ['#8fa3ba', '#566a84', '#2f3c50'] as const, SMOKES = [-44, 12, 38, -18] as const;
/** In the picture of the lamp: the row of the plate he stands on, and where its candles end. */
const PLATE = 101, CANDLES = [[11, 95], [29, 105], [97, 99], [121, 91]] as const;
/** For each still water: where the horizon of what lies in it is, how much smaller that lies there, and how dark the water is. */
const LYING = [[240, 1.5, .7], [0, 1, 1]] as const;
/** Where each wheel lies in its sheet: from which row on, how wide a picture is, how many lie beside each other, how many there are from one spoke to the next, and how many spokes it has. */
const ROUND = { big: [0, 204, 8, 40, 6], small: [1020, 104, 15, 40, 3], wheel: [1332, 176, 9, 48, 5] } as const;
/** The clockwork: what, where in fields, how near it is (1: as near as the planks), what drives it, how fast and which way round, and how far it is turned so that its teeth meet those of the other. */
const GEARS: readonly { name: 'big' | 'small'; x: number; y: number; near: number; of: 'weight' | 'wheel'; speed: number; turn?: number }[] = [
  { name: 'big', x: 126, y: 14, near: .7, of: 'weight', speed: -.6 }, { name: 'big', x: 143, y: 30, near: .7, of: 'weight', speed: .5 }, { name: 'big', x: 139.6, y: 24.4, near: .88, of: 'weight', speed: 1 },
  { name: 'big', x: 141, y: 52, near: .7, of: 'wheel', speed: .6 }, { name: 'big', x: 124.4, y: 48.6, near: .88, of: 'wheel', speed: -1 }, { name: 'big', x: 126.4, y: 70, near: .7, of: 'wheel', speed: .7 },
];
/** What flies about when he comes down on one of the birds. */
const FEATHERS = ['#8c8376', '#5c564c', '#37342e', '#1d1e1b'] as const;
/** So high over the floor each of their chains breaks. Into so many pieces a bell goes, three beside each other. */
const HOOKS = [246, 262, 240] as const, PIECES = 12;
