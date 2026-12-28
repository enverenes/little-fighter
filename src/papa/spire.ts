// What the climb of the bell tower looks like (belfry.ts): the backdrops of its four rooms, the stone itself with its lit edges and the black inside it, planks, chains, water.
// Here the picture goes up and down: `rise` is how far. Everything but the backdrops and what is closest to the eye is painted where it is, in the measure of the street, and view.ts moves it.
import { CRACK, DARK as SHUT, HOLDS, LAMP, LEVER, POOLS, RINGS, ROOMS, ROTTEN, SEA, STARS, TOP, WHEEL, type Belfry } from './belfry';
import { BELL, type Bell } from './bells';
import { NESTS } from './birds';
import { DEEP, FINE, grain } from './ink';
import type { Lit } from './dress';
import { FLIT } from './flash';
import { PREY, prey, within } from './hook';
import { CELL } from './land';
import type { Look } from './stretch';
import { GRASP, SURGE } from './surge';
import { Swell } from './swell';
import type { Thorn } from './thorns';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

const W = 640, H = 360, FEET = STREET.top;
/** One piece of the wall that is painted at once: so many fields across and up. */
const PIECE = { w: 16, h: 9 } as const;
/** So far above the line he walks on the strip of the ground begins, with its grass; so far the stones themselves; and so far they stick out at a side. */
const LIP = 15, STEP = 7, SIDE = 5, /** In this row of the strip the front of its stones begins. */ FRONT = 21;
/** The dark in the stone, and the colours of the planks from their lit edge down. */
const DARK = '#05070d';
type Box = readonly [x: number, y: number, w: number, h: number];
/** A painting as light: how bright it is behind every eight dots, and what hangs in its air where the moon comes in. */
interface Glare { w: number; h: number; l: Float32Array; air: HTMLCanvasElement | null }
/** A room, and the part of the picture in which it is seen. */
interface Part { n: number; x: number; y: number; w: number; h: number }
/** In which room something is. */
const inside = (x: number, y: number) => y >= ROOMS[0].y0 * CELL ? 0 : x < ROOMS[1].x1 * CELL ? 1 : x < ROOMS[2].x1 * CELL ? 2 : 3;
/** What each room gets its light from: a moon that stands there in the picture, or whatever is bright in its painting, and which way that light falls. */
const MOON = { 0: { x: 257, a: .85 }, 1: { x: 230, a: .8 } } as Record<number, { x: number; a: number }>, FALLS = { 2: ['belfry-nave', .8, .62], 3: ['belfry-shaft', 0, 1] } as Record<number, readonly [name: string, x: number, y: number]>;
const LEAST = .36, HUE = ['#dfe6f2', '#c9d6ea', '#c4d8f0', '#c2d4e8'] as const;
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; return g; };

export class Spire implements Look {
  /** Nothing stays lying where there is no ground. */
  private readonly walls = new Map<string, HTMLCanvasElement | null>(); private splinters: { i: number; t: number }[] = []; private time = 0;
  private readonly swell: Swell;
  constructor(private v: View) { this.swell = new Swell(v); }
  fresh() { this.swell.fresh(); this.leaps = false; this.splinters = []; this.shards = []; for (const q of this.rung) q.t = 999; this.lit.clear(); this.glare(2); this.glare(3); }
  private rules(w: World) { return w.stretch as unknown as Belfry; }
  private box(name: string): Box { return (this.v.frames as unknown as Record<string, Record<string, Box>>).belfry[name]; }
  private get sheet() { return this.v.img.belfry; }
  /** A piece of the sheet, one dot of it one unit of the picture. */
  private put(g: CanvasRenderingContext2D, name: string, x: number, y: number, part?: Box) { const [a, b, w, h] = this.box(name), [p, q, m, n] = part ?? [0, 0, w, h]; g.drawImage(this.sheet, a + p, b + q, m, n, Math.round(x), Math.round(y), m, n); }

  tick(w: World) { this.time++; const r = this.rules(w), pulls = w.hero.move === 'pull'; if (pulls && !this.pulled) this.climbed++; this.pulled = pulls; this.swell.tick(w, r.surge, Math.round(r.land.high)); this.pace += ((r.ride === 1 ? .075 : r.ride === 3 ? -.04 : .0035) - this.pace) * (r.ride === 1 ? .12 : .05); this.works += this.pace; this.splinters = this.splinters.filter(s => ++s.t < 80); for (const q of this.shards) this.flies(q); for (const q of this.rung) q.t++; this.lights(w); const h = w.hero; this.leaps = !w.flown && this.shown < 300 && w.gifts.has('storm') && w.rage >= FLIT.price && !h.hook && !h.grip && h.y > 40 && h.vy < 3.4 && /^(rise|float|drop)$/.test(h.move) && (h.at! < SEA || h.y > 110); if (this.leaps) this.shown++; if (r.part === 2 && this.time % 3 === 0) this.v.bit(w.cam + Math.random() * W, FEET - TOP - 200 - Math.random() * 80, .5, .4, 200, '#9fb6d6', 0); }
  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v, y = FEET + b.z; this.swell.react(b, w);
    if (b.what === 'tread') { v.flares.add('ripple', b.x, y + 2, b.n > 1 ? 3 : 2, 'tide'); if (b.n > 1) v.flares.add('crown', b.x, y + 1, 2, 'tide'); else v.spray(b.x, y - 1, 4, ['#cfe0f0', '#5f82a6'], w.hero.face * .4, y); }
    if (b.what === 'splash' && b.z > -SURGE.starts) { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
    if (b.what === 'ring') { this.told++; Object.assign(this.rung[b.n], { t: 0, dir: w.hero.face }); v.flares.add('hit', b.x, y, 2, 'cold', w.hero.face); v.spray(b.x, y, 7, ['#ffffff', '#cfeaff', '#87add5'], 0, y + 240); }
    if (b.what === 'pin') { this.flew++; const f = w.hero.face; v.flares.add('hit', b.x, y + 4, 3, 'cold', f); v.spray(b.x, y + 4, 12, ['#7d1420', '#b3202c', '#4a0d16'], f * .5, y + 300); for (let k = 0; k < 22; k++) v.bit(b.x + (Math.random() - .5) * 26, y + (Math.random() - .5) * 20, (Math.random() - .5) * 3.2, -Math.random() * 2.2 + .3, 70 + Math.random() * 60, FEATHERS[k % 4], .035); }
    if (b.what === 'nailed') { const s = this.rules(w).thorns.all[b.n].way || w.hero.face; v.flares.add('hit', b.x, y - b.y, 4, 'blood', s); v.flares.add('shock', b.x, y - b.y, 3, 'cold', s); v.spray(b.x, y - b.y, 26, GORE, s * 2.2, y + 40); v.spray(b.x, y - b.y, 10, GORE, -s * .8, y + 40); }
    if (b.what === 'drips') v.spray(b.x, y - b.y, 2, GORE, 0, y + 30);
    if (b.what === 'bites') { v.flares.add('hit', b.x, y - b.y, 2, 'blood', w.hero.face); v.spray(b.x, y - b.y, 14, GORE, 0, y + 20); }
    if (b.what === 'springs') { v.flares.add('clash', b.x, y - b.y, 3, 'cold', w.hero.face); v.spray(b.x, y - b.y, 16, ['#ffffff', '#cfeaff', '#ffd48a', '#87add5'], 0, y); }
    if (b.what === 'grit') for (let k = 0; k < b.n * 2; k++) v.bit(b.x - w.hero.face * (2 + Math.random() * 10), y + 1 + Math.random() * 4, (Math.random() - .5) * .7 - w.hero.face * .25, -Math.random() * .6, 34 + Math.random() * 30, STONES[k % 3], .1);
    if (b.what === 'chips') { // steel on stone: sparks fly back at him, and a few pieces come off the wall
      const f = w.hero.face, u = y - b.y; v.flares.add('clash', b.x - f * 2, u, b.n > 1 ? 3 : 2, 'cold', 1, 0, false, [b.x + f * 3, f]); v.spray(b.x - f * 4, u, 6 + b.n * 5, ['#ffffff', '#ffe2a8', '#ffb45a', '#cfeaff'], -f * 1.3, y); v.puff(b.x - f * 5, u + 4, 20 + b.n * 6, 6 + b.n * 4, 'smoke');
      for (let k = 0; k < 4 + b.n * 4; k++) v.bit(b.x - f * (2 + Math.random() * 4), u + (Math.random() - .5) * 16, -f * (.3 + Math.random() * 1.1), -Math.random() * 1.6, 34 + Math.random() * 26, STONES[k % 3], .14);
    }
    if (b.what === 'weight') { v.puff(b.x - 34, y + 4, 34, 14, 'smoke'); v.puff(b.x + 34, y + 4, 34, 14, 'smoke'); v.spray(b.x, y + 6, b.n > 1 ? 14 : 8, ['#8fa3ba', '#566a84', '#2f3c50'], 0, y + 300); }
    if (b.what === 'gives' || b.what === 'link' || b.what === 'lands' || b.what === 'rings' || b.what === 'breaks') { this.bell(b.what, b.x, y, b.y, w); return; }
    if (b.what === 'rot') { this.splinters.push({ i: b.n, t: 0 }); v.spray(b.x, y, 9, ['#8a6a48', '#5f4731', '#3a2a1e'], 0, y + 300); }
    if (b.what === 'crack') { v.spray(b.x + 8, y - 40, 22, ['#8fa3ba', '#566a84', '#2f3c50'], 1, y); v.puff(b.x + 6, y - 24, 40, 20, 'smoke'); v.puff(b.x + 14, y - 50, 46, 16, 'smoke'); }
  }
  bare(w: World, x: number, y: number) { return this.wet(w, x, y) || this.hollow(w, x, y); }
  /** No ground is there, and nothing else: whatever falls there falls on. */
  gap(w: World, x: number, y: number) { return !this.wet(w, x, y) && this.hollow(w, x, y); }
  private hollow(w: World, x: number, y: number) { return this.rules(w).land.under(x, FEET - y + 2, 1) < FEET - y - 3; }

  /* ---------- behind everything ---------- */
  /** The backdrops of the rooms that are in the picture. They move with him, but less than the stone does. */
  far(w: World) { const c = this.v.g, high = this.rules(w).land.high; for (const r of this.open(w)) this.within(c, r, () => this.back(c, r.n, w.cam, high)); }
  /** Which rooms are to be seen and where each of them ends in the picture: they lie side by side behind their walls, and the bells hang over the shaft. */
  private open(w: World): Part[] {
    const at = (n: number) => Math.max(0, Math.min(W, Math.round(n * CELL - w.cam))), up = Math.max(0, Math.min(H, Math.round(FEET + this.rules(w).land.high - ROOMS[0].y0 * CELL))), l: Part[] = [];
    if (up < H) for (let n = 1; n < 4; n++) { const x = n > 1 ? at(ROOMS[n].x0) : 0, e = n < 3 ? at(ROOMS[n].x1) : W; if (e > x) l.push({ n, x, y: up, w: e - x, h: H - up }); } if (up > 0) l.push({ n: 0, x: 0, y: 0, w: W, h: up }); return l;
  }
  private within(c: CanvasRenderingContext2D, r: Part, paint: () => void) { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); paint(); c.restore(); }
  private back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { for (const [name, x, y] of this.lies(n, cam, high)) { const im = this.v.img[name]; c.drawImage(im, x, y, im.width / FINE, im.height / FINE); } }
  /** Which paintings lie behind a room, and where in the picture. */
  private lies(n: number, cam: number, high: number): [name: string, x: number, y: number][] {
    const img = this.v.img, r = ROOMS[n], x = cam - r.x0 * CELL, wide = (s: string) => img[s].width / FINE, tall = (s: string) => img[s].height / FINE, round = (l: [string, number, number][]) => l.map(([s, a, b]) => [s, Math.round(a), Math.round(b)] as [string, number, number]);
    if (n === 1) return round([['belfry-far', -x * .06, 0], ['belfry-ruin', -x * .17, (high - 130) * .1]]);
    if (n === 2) return round([['belfry-nave', -x / ((r.x1 - r.x0) * CELL - W) * (wide('belfry-nave') - W), Math.min(0, H - tall('belfry-nave') + (high - 98) * .45)]]);
    if (n === 3) { const h = tall('belfry-shaft'), y = ((high - 98) * .5 % h + h) % h, l: [string, number, number][] = []; for (let q = y - h; q < H; q += h) if (q + h > 0) l.push(['belfry-shaft', (W - wide('belfry-shaft')) / 2 - Math.min(0, x) * .8, q]); return round(l); }
    return round([['belfry-top', (W - wide('belfry-top')) / 2, 0]]);
  }

  /* ---------- the light ---------- */
  private readonly glares = new Map<string, Glare>(); private readonly lit = new Map<number, { n: number; l: number; r: number; dark: number; fire: number }>(); private haze = sheet(W, H);
  /** Reads a painting once: means of eight by eight dots, and the shafts in three flat steps, drawn out the way the light falls. */
  private glare(n: number): Glare {
    const [name, dx, dy] = FALLS[n]; let g = this.glares.get(name); if (g) return g; const im = this.v.img[name], w = im.width / FINE, h = im.height / FINE, s = sheet(w, h); s.drawImage(im, 0, 0, w, h); const d = s.getImageData(0, 0, w, h), p = d.data, l = new Float32Array(w * h); for (let i = 0; i < l.length; i++) l[i] = (p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11) / 255;
    const W8 = Math.ceil(w / 8), H8 = Math.ceil(h / 8), m = new Float32Array(W8 * H8), k = new Float32Array(W8 * H8); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y >> 3) * W8 + (x >> 3); m[i] += l[y * w + x]; k[i]++; } for (let i = 0; i < m.length; i++) m[i] /= k[i];
    // along the way the light falls, a little across it: what is bright there for long is a shaft of light, a single bright stone isn't
    const at = (x: number, y: number) => { const u = Math.max(0, Math.min(W8 - 1.001, x / 8 - .5)), v = Math.max(0, Math.min(H8 - 1.001, y / 8 - .5)), a = Math.floor(u), b = Math.floor(v), i = b * W8 + a, p = u - a, q = v - b; return (m[i] * (1 - p) + m[i + 1] * p) * (1 - q) + (m[i + W8] * (1 - p) + m[i + W8 + 1] * p) * q; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let t = -4; t <= 4; t++) v += at(x + dx * t * 11, y + dy * t * 11); v /= 9; const step = v > .4 ? 3 : v > .3 ? 2 : v > .215 ? 1 : 0, i = (y * w + x) * 4; p[i] = 176; p[i + 1] = 204; p[i + 2] = 236; p[i + 3] = step * 17; }
    s.putImageData(d, 0, 0); this.glares.set(name, g = { w: W8, h: H8, l: m, air: s.canvas }); return g;
  }
  /** How bright it is behind that point of the picture, on the mean over so many dots to every side. */
  private bright(n: number, cam: number, high: number, x: number, y: number, rx: number, ry: number) {
    const g = this.glare(n); let sum = 0, k = 0; for (const [, px, py] of this.lies(n, cam, high)) for (let v = Math.floor((y - ry - py) / 8); v <= (y + ry - py) / 8; v++) for (let u = Math.floor((x - rx - px) / 8); u <= (x + rx - px) / 8; u++) if (u >= 0 && v >= 0 && u < g.w && v < g.h) { sum += g.l[v * g.w + u]; k++; } return k ? sum / k : 0;
  }
  /** What falls on everybody from the left and from the right, and how dark it is where he stands: before something lighter he is a shadow, but in front of the black he is none, there the last of the light still finds one edge of him. It takes a moment to change. */
  private lights(w: World) {
    const cam = w.cam, high = this.rules(w).land.high; for (const a of w.everybody) {
      const n = inside(a.x, (a.at ?? 0) + a.y), x = a.x - cam, y = FEET + high - (a.at ?? 0) - a.y - 34; if (x < -90 || x > W + 90 || y < -90 || y > H + 90) { this.lit.delete(a.id); continue; } let l = 0, r = 0, dark = 0; const m = MOON[n];
      if (m) { const k = Math.max(-1, Math.min(1, (m.x - x) / 150)); r = m.a * (.5 + k / 2); l = m.a * (.5 - k / 2); } else { const here = this.bright(n, cam, high, x, y, 14, 26), of = (v: number) => Math.max(0, Math.min(1, (v - .13) * 3.4)); l = of(Math.max(here * .8, this.bright(n, cam, high, x - 52, y - 16, 34, 30))); r = of(Math.max(here * .8, this.bright(n, cam, high, x + 52, y - 16, 34, 30))); dark = Math.max(0, Math.min(1, (.2 - Math.max(here, l * .24, r * .24)) * 7)) * Math.max(0, Math.min(.5, (here - .07) * 6)); if (Math.max(l, r) < LEAST) { if (l >= r) l = LEAST; else r = LEAST; } }
      let fire = 0; if (n === 2) { const s = this.rules(w).land.slab('lamp')!, d = s.x + s.w / 2 - a.x, far = Math.hypot(d, (s.top - (a.at ?? 0) - a.y - 30) * .8); if (far < 190) { const k = Math.min(1, (190 - far) / 110); fire = Math.abs(d) < 46 ? k * .7 : k * Math.sign(d); dark *= 1 - k; } } // the candles
      const s = this.lit.get(a.id); if (!s) this.lit.set(a.id, { n, l, r, dark, fire }); else { s.n = n; s.fire += (fire - s.fire) * .2; s.l += (l - s.l) * .16; s.r += (r - s.r) * .16; s.dark += (dark - s.dark) * .12; } }
  }
  /** The lights on somebody, in steps, so that he isn't painted anew all the time. */
  lamps(a: Actor): Lit[] | null { const s = this.lit.get(a.id); if (!s) return null; const c = HUE[s.n], l: Lit[] = []; for (const [side, v] of [[-1, s.l], [1, s.r]] as const) { const q = Math.round(v * 3) / 3; if (q > 0) l.push({ color: c, side, a: q }); } const up = MOON[s.n] ? 1 : Math.round(Math.max(s.l, s.r) * 2.4) / 3; if (up > 0) l.push({ color: '#d2deec', side: 0, a: Math.min(1, up), edge: '#dbe8f6' }); const f = Math.round(Math.abs(s.fire) * 3) / 3; if (f > 0) l.push({ color: '#ff9c4a', side: s.fire > 0 ? 1 : -1, a: f }); return l; }
  /** The moon in the air, over everybody it reaches, but never over the stone. And the dust that drifts through it. */
  private shafts(w: World) {
    const c = this.v.g, l = this.rules(w).land, high = l.high, rooms = this.open(w).filter(r => FALLS[r.n]); if (!rooms.length) return; const g = this.haze; g.globalCompositeOperation = 'copy'; g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    for (const r of rooms) this.within(g, r, () => { for (const [, x, y] of this.lies(r.n, w.cam, high)) g.drawImage(this.glare(r.n).air!, x, y); }); g.globalCompositeOperation = 'destination-out'; this.stones(w, (p, x, y) => g.drawImage(p, x, y + Math.round(high))); g.globalCompositeOperation = 'source-over'; this.swell.dims(g, w, this.rules(w).surge, Math.round(high)); c.drawImage(g.canvas, 0, 0, W, H);
    const i = this.v.ink, t = this.time; for (let k = 0; k < 70; k++) { const x = ((grain(k * 3.7, 1.3) * 1500 + Math.sin(t / 170 + k) * 26 + t * (.05 + k % 5 * .02) - w.cam * .9) % W + W) % W, y = ((grain(1.9, k * 2.9) * 900 + t * (.04 + k % 7 * .015) + Math.sin(t / 90 + k * 2) * 7 + high * .9) % H + H) % H, r = rooms.find(q => x >= q.x && x < q.x + q.w && y >= q.y), b = r ? this.bright(r.n, w.cam, high, x, y, 3, 3) : 0; if (b > .24 && Math.sin(t / 34 + k * 1.7) > -.3) i.dot(x, y, i.color(b > .42 || k % 6 === 0 ? '#e4f0ff' : '#8fa8c6')); } i.flush(c);
  }

  /* ---------- the stone ---------- */
  /** All of it that is in the picture, in the measure of the street. */
  street(w: World) {
    const c = this.v.g;
    this.up = Math.round(this.rules(w).land.high); this.water(w, false); this.gears(w, c); this.chains(w, c); this.rings(w, c); this.swell.draw(w, this.rules(w).surge, false, this.up); this.stones(w, (im, x, y) => c.drawImage(im, x, y, im.width, im.height)); this.moving(w, c); return true;
  }
  /** Every piece of it that is in the picture, and where. */
  private stones(w: World, put: (im: HTMLCanvasElement, x: number, y: number) => void) {
    const up = Math.round(this.rules(w).land.high), x0 = Math.floor((w.cam - 30) / (PIECE.w * CELL)), x1 = Math.floor((w.cam + W + 30) / (PIECE.w * CELL)), low = up + FEET - H, y0 = Math.floor((low - 40) / (PIECE.h * CELL)), y1 = Math.floor((low + H + 40) / (PIECE.h * CELL));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const im = this.wall(w, x, y); if (im) put(im, Math.round(x * PIECE.w * CELL - w.cam) - PAD, FEET - (y + 1) * PIECE.h * CELL - PAD); }
  }
  /** One piece of it, painted once: black inside, its edges lit, planks. */
  private wall(w: World, px: number, py: number) {
    const key = px + ',' + py; let im = this.walls.get(key); if (im !== undefined) return im; const l = this.rules(w).land, g = sheet(PIECE.w * CELL + PAD * 2, PIECE.h * CELL + PAD * 2), at = (cx: number, cy: number) => POOLS.some(p => cy < p.y && cx >= p.x0 && cx < p.x1) ? ' ' : l.cell(Math.max(l.left, cx), cy), X = (cx: number) => PAD + (cx - px * PIECE.w) * CELL, Y = (cy: number) => PAD + ((py + 1) * PIECE.h - cy - 1) * CELL; let any = false; // Y: the upper edge of that field
    const each = (f: (cx: number, cy: number, x: number, y: number, k: string) => void) => { for (let cy = py * PIECE.h - 3; cy < (py + 1) * PIECE.h + 3; cy++) for (let cx = px * PIECE.w - 2; cx < (px + 1) * PIECE.w + 2; cx++) { const k = cy < 0 ? at(cx, 0) === '#' ? '#' : ' ' : at(cx, cy); if (k !== ' ') { any = true; f(cx, cy, X(cx), Y(cy), k); } } };
    const edge = (s: number, cy: number, x: number, y: number) => { const b = this.box('side'), v = ((-cy * CELL) % b[3] + b[3]) % b[3], m = Math.min(CELL, b[3] - v), of = s < 0 ? 'side' : 'back'; g.save(); g.translate(s < 0 ? x - SIDE : x + CELL + SIDE, y); if (s > 0) g.scale(-1, 1); this.put(g, of, 0, 0, [0, v, b[2], m]); if (m < CELL) this.put(g, of, 0, m, [0, 0, b[2], CELL - m]); g.restore(); };
    // the dark behind a doorway or in a hollow, and the stones at its sides, which hardly get any light
    each((cx, cy, x, y, k) => { if (k !== ':') return; g.fillStyle = DARK; g.fillRect(x, y, CELL, CELL); for (const s of [-1, 1]) if (at(cx + s, cy) === ' ') edge(s, cy, x, y); });
    if (any) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(5,7,13,.58)'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = DARK; each((cx, cy, x, y, k) => { if (k === '#') g.fillRect(x, y, CELL, CELL); });
    const stone = (cx: number, cy: number) => cy < 0 ? at(cx, 0) === '#' : at(cx, cy) === '#', under = this.box('under'), top = this.box('top');
    each((cx, cy, x, y, k) => { if (k === '#') for (const s of [-1, 1]) if (!stone(cx + s, cy)) edge(s, cy, x, y); });
    each((cx, cy, x, y, k) => { if (k !== '#' || stone(cx, cy - 1) || cy <= 0) return; const u = (cx * CELL % under[2] + under[2]) % under[2], m = Math.min(CELL, under[2] - u); this.put(g, 'under', x, y + CELL - UNDER, [u, 0, m, under[3]]); if (m < CELL) this.put(g, 'under', x + m, y + CELL - UNDER, [0, 0, CELL - m, under[3]]); });
    each((cx, cy, x, y, k) => { if (k !== '#' || stone(cx, cy + 1)) return; let deep = 1; while (deep < 4 && stone(cx, cy - deep)) deep++; const h = Math.min(top[3], deep * CELL + LIP), u = (cx * CELL % top[2] + top[2]) % top[2], m = Math.min(CELL, top[2] - u), out = [stone(cx - 1, cy) ? 0 : SIDE, stone(cx + 1, cy) ? 0 : SIDE];
      this.put(g, 'top', x, y - LIP, [u, 0, m, h]); if (m < CELL) this.put(g, 'top', x + m, y - LIP, [0, 0, CELL - m, h]);
      if (out[0]) this.put(g, 'end', x - SIDE, y - STEP - 1); if (out[1]) { g.save(); g.translate(x + CELL + SIDE, y - STEP - 1); g.scale(-1, 1); this.put(g, 'end1', 0, 0); g.restore(); } });
    // whatever stands on the ground stands behind its front edge: under it the ground goes on
    each((cx, cy, x, y, k) => { if (k !== '#' || !stone(cx, cy + 1)) return; const open = (s: number) => { for (let n = 1; n < 9; n++) { if (!stone(cx + s * n, cy)) return false; if (!stone(cx + s * n, cy + 1)) return true; } return false; }; if (!open(-1) && !open(1)) return;
      const u = (cx * CELL % top[2] + top[2]) % top[2], m = Math.min(CELL, top[2] - u), h = top[3] - FRONT; this.put(g, 'top', x, y - LIP + FRONT, [u, FRONT, m, h]); if (m < CELL) this.put(g, 'top', x + m, y - LIP + FRONT, [0, FRONT, CELL - m, h]);
      for (let q = 0; q < CELL; q++) { const n = cx * CELL + q, deep = Math.floor(grain(n * .19, cy * 3.7) * 5); g.fillStyle = DARK; g.fillRect(x + q, y - LIP + FRONT, 1, deep); } // and it doesn't end like cut with a knife: its shadow is torn, small stones have come off it
      for (let n = 0; n < 2; n++) { const v = grain(cx * 3.1 + n * 5.7, cy * 1.9); if (v < .4) continue; const q = Math.floor(grain(cx * 7.3 + n * 2.9, cy) * 15), long = 3 + Math.floor(v * 4), at = y - LIP + FRONT + Math.floor(v * 7) - 2; g.fillStyle = DARK; g.fillRect(x + q - 1, at + 1, long + 2, 2); g.fillStyle = '#26313c'; g.fillRect(x + q, at, long, 2); g.fillStyle = '#7f93a6'; g.fillRect(x + q + (n ? 0 : 1), at - 1, long - 2 + n, 1); } });
    const wood = this.box('wood'); each((cx, cy, x, y, k) => { if (k !== '=') return; let from = cx; while (at(from - 1, cy) === '=') from--; const u = ((cx - from) * CELL + from * 37 + cy * 61) % wood[2], m = Math.min(CELL, wood[2] - u); this.put(g, 'wood', x, y - 2, [u, 0, m, wood[3]]); if (m < CELL) this.put(g, 'wood', x + m, y - 2, [0, 0, CELL - m, wood[3]]); if (from === cx) this.put(g, 'woodend', x - 5, y - 2); if (at(cx + 1, cy) !== '=') this.put(g, 'woodend1', x + CELL - 1, y - 2); });
    im = any ? g.canvas : null; this.walls.set(key, im); return im;
  }
  /** How far the picture has been moved up just now. */
  private up = 0;
  /** From its lower end up to where it is fixed. `lean`: how far its lower end is out of the line under that. */
  private chain(c: CanvasRenderingContext2D, x: number, y: number, to: number, lean = 0) {
    const b = this.box('chain'); if (Math.abs(lean) < .5) { for (let q = y - b[3]; q > to - b[3]; q -= b[3]) if (q < H + 4 - this.up && q > -b[3] - 4 - this.up) this.put(c, 'chain', x - (b[2] >> 1), q); return; }
    const top = Math.round(to), low = Math.round(y), off = (r: number) => Math.round(lean * (1 - (r - top) / (low - top))); for (let r = low; r > top;) { const row = ((r - low) % b[3] + b[3] - 1) % b[3], o = off(r); let n = 1; while (n <= row && r - n > top && off(r - n) === o) n++; if (r - n < H + 4 - this.up && r > -4 - this.up) this.put(c, 'chain', x - o - (b[2] >> 1), r - n, [0, row - n + 1, b[2], n]); r -= n; }
  }
  /** For each iron ring: ticks since he has last hung on it, and which way he went. And how high the stone is that it hangs from. */
  private readonly rung = RINGS.map(() => ({ t: 999, dir: 1 })); private roofs: number[] = [];
  /** They hang on chains out of the dark. The one he would reach from where he is glints. */
  private rings(w: World, c: CanvasRenderingContext2D) {
    const l = this.rules(w).land, near = w.gifts.has('chain') && !w.hero.hook && !w.scene ? within(l, w.hero) : -1; if (!this.roofs.length) this.roofs = RINGS.map(r => { let y = Math.floor(r.y / CELL) + 1; while (y < l.rows && l.cell(Math.floor(r.x / CELL), y) !== '#') y++; return y * CELL; });
    for (const [i, r] of RINGS.entries()) { const q = this.rung[i], x = r.x - w.cam, y = FEET - r.y, lean = q.t < 200 ? Math.sin(q.t * .19) * 9 * Math.exp(-q.t / 55) * q.dir : 0, b = this.box('ring'); if (x < -30 || x > W + 30) continue; this.chain(c, x + lean, y - 9, FEET - this.roofs[i], lean); this.put(c, 'ring', x + lean - b[2] / 2, y - 12); if (i === near) this.v.flares.put(c, 'glint', this.time % 44 / 2.6, x + lean + 3, y - 4, 2, 'cold'); }
  }
  /** What hangs from far above hangs behind the stone. */
  private chains(w: World, c: CanvasRenderingContext2D) { const wt = this.rules(w).land.slab('weight')!; for (const x of [14, wt.w - 14]) this.chain(c, wt.x + x - w.cam, FEET - wt.top - 1, FEET - 60 * CELL); }
  /** What moves or has its own life: the lamp on its chain, the great weight, the gate, the rotten planks, the lever, the hollow in the wall, the hatch. */
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, cam = w.cam, S = (id: string) => l.slab(id)!, X = (x: number) => x - cam, Y = (y: number) => FEET - y;
    const lamp = S('lamp'), mid = Math.round(X(lamp.x + lamp.w / 2)), hung = Math.round(Y(lamp.top)) - PLATE; this.chain(c, mid, hung + 2, Y(22 * CELL), lamp.x + lamp.w / 2 - LAMP.x); this.put(c, 'lamp', mid - 65, hung); for (const [n, [x, y]] of CANDLES.entries()) this.flame(c, mid - 65 + x, hung + y, n);
    this.wheel(w, c); this.irons(w, c); for (const [i, t] of r.thorns.all.entries()) this.spears(c, t, i, cam, false); const wt = S('weight'), wb = this.box('weight'); this.put(c, 'weight', X(wt.x + wt.w / 2) - wb[2] / 2, Y(wt.top) - 5);
    const gate = S('gate'); if (gate.on) { const g = this.box('gate'), h = Math.max(0, Math.min(g[3], gate.top - 5 * CELL)), hid = Math.max(0, gate.top - 9 * CELL); this.put(c, 'gate', X(gate.x + gate.w / 2) - g[2] / 2, Y(9 * CELL), [0, hid, g[2], Math.max(1, Math.min(g[3] - hid, h))]); }
    for (const [i, q] of r.rot.entries()) { const s = S('rot' + i), k = this.box('rot'), shakes = q.t > HOLDS - 16 ? (this.time & 2 ? 1 : -1) : 0; if (s.on) this.put(c, 'rot', X(s.x + s.w / 2) - k[2] / 2 + shakes, Y(s.top) - 9 + (q.t >= 0 ? 1 : 0)); }
    for (const s of this.splinters) { const [a, e, t] = ROTTEN[s.i], k = this.box('rot'), fall = s.t * s.t * .16; this.put(c, 'rot', X((a + e) / 2 * CELL) - k[2] / 2, Y(t * CELL) + fall, [0, 0, k[2] / 2 - 2, k[3]]); this.put(c, 'rot', X((a + e) / 2 * CELL) + 3, Y(t * CELL) + fall * 1.2, [k[2] / 2 + 2, 0, k[2] / 2 - 2, k[3]]); }
    const on = r.lever >= 0 ? 'lever1' : 'lever0', lv = this.box(on); this.put(c, on, X(LEVER.x) - lv[2] / 2, Y(LEVER.y) - lv[3] + 2);
    if (S('crack').on) { const k = this.box('crack'); this.put(c, 'crack', X(CRACK.x) - SIDE, Y(CRACK.y) - k[3]); } for (const [i, s] of STARS.entries()) if (r.found[i] < 0) { const y = Math.round(Math.sin(this.time / 22 + i) * 2), g = this.v.ink; for (const [dx, dy, col] of STAR) g.dot(X(s.x) + dx, Y(s.y) - 24 + y + dy, g.color(col)); g.flush(c); }
    const hatch = S('hatch'), hb = this.box('hatch'); this.put(c, 'hatch', X(hatch.x + hatch.w / 2) - hb[2] / 2, Y(hatch.top) - 2); for (const [i, b] of r.bells.all.entries()) this.hangs(c, i, b, X(b.x), Y(TOP)); this.rubble(c, cam);
  }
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
  private bell(what: string, x: number, floor: number, high: number, w: World) {
    const v = this.v, [, , wide, tall] = this.box('bell'); if (what === 'gives') { for (let n = 0; n < 3; n++) v.bit(x + (Math.random() - .5) * 34, floor - high - tall - Math.random() * 8, (Math.random() - .5) * .3, .4 + Math.random(), 60, ['#8fa3ba', '#566a84', '#2f3c50'][n], .09); return; }
    if (what === 'link') { v.flares.add('hit', x, floor - high - tall - 20, 2, 'cold'); v.spray(x, floor - high - tall - 20, 10, ['#ffffff', '#87add5', '#566a84'], 0, floor); return; }
    if (what === 'lands') { v.flares.add('land', x, floor + 2, 4, 'smoke'); v.kick(x - 20, floor, -2); v.kick(x + 20, floor, 2); v.dust(x, floor, 16); v.spray(x, floor - 3, 36, ['#8fa3ba', '#566a84', '#2f3c50', '#c9d6ea'], 0, floor); v.howl(x, floor - 44, 4, 'cold', 16); v.hush = .5; return; }
    if (what === 'rings') { v.howl(x, floor - 46, 4, 'cold', 12); v.flares.add('clash', x - w.hero.face * 24, floor - 34, 3, 'cold', w.hero.face); return; }
    v.flares.add('crush', x, floor - high - 40, 3, 'cold'); v.flares.add('land', x, floor + 2, 3, 'smoke'); v.spray(x, floor - high - 40, 40, ['#8a8b86', '#5c5f61', '#34383f', '#c9d6ea'], 0, floor); for (const [i, q] of this.pieces().entries()) { const dx = q.x + q.s.width / 2 - wide / 2, dy = q.y + q.s.height / 2 - tall / 2; this.shards.push({ i, x: x - wide / 2 + q.x, y: floor - high - tall + q.y, vx: dx * .07 + (Math.random() - .5) * 1.4, vy: dy * .03 - 2.2 - Math.random() * 1.6, low: floor - 3 + Math.floor(Math.random() * 7) }); }
  }
  /** One of them as it hangs, sways or stands there, its broken chain, and the shadow of what is coming down. */
  private hangs(c: CanvasRenderingContext2D, i: number, b: Bell, x: number, floor: number) {
    const [, , wide, tall] = this.box('bell'), up = 380, whole = b.s === 'hangs' || b.s === 'gives', sway = b.s === 'gives' ? Math.round(Math.sin(b.t * .9) * Math.min(3, .6 + b.t / 14)) : 0;
    if (whole) this.chain(c, x + sway, floor - b.y - tall + 6, floor - up, sway); else { const t = b.s === 'falls' ? b.t : b.s === 'stands' ? b.t + 24 : 200, lean = Math.sin(t * .13 + i) * 13 * Math.exp(-t / 70); this.chain(c, x + lean, floor - HOOKS[i], floor - up, lean); }
    if (b.s === 'gives' || b.s === 'falls') { const k = b.s === 'falls' ? 1 : .35 + b.t / BELL.gives * .5; for (const [r, a] of [[34, .3], [24, .34]] as const) { c.fillStyle = `rgba(3,5,11,${a})`; for (let v = -4; v <= 4; v++) { const u = Math.round(r * k * Math.sqrt(1 - (v / 4.6) ** 2)); c.fillRect(Math.round(x) - u, Math.round(floor) - 2 + v, u * 2, 1); } } }
    if (b.s === 'falls' || b.s === 'gone') return; const at = Math.round(x + sway + (b.s === 'stands' && b.rung < 26 && b.rung & 2 ? 1 : 0) - wide / 2), top = Math.round(floor - b.y - tall + (b.s === 'stands' ? 2 : 0)); this.put(c, 'bell', at, top); if (b.struck) this.cracks(c, at, top, b.struck);
  }
  /** It cracks where it is struck, further every time. */
  private cracks(c: CanvasRenderingContext2D, x: number, y: number, n: number) { const i = this.v.ink; for (let k = 0; k < n; k++) { let u = [22, 47, 35][k], v = [84, 82, 30][k]; for (let q = 0; q < 26 + k * 6; q++) { i.dot(x + u, y + v, i.color('#07090e')); if (q % 3) i.dot(x + u + 1, y + v, i.color('#a9b6c4')); v -= grain(q * 2.3, k * 5) > .28 ? 1 : 0; u += Math.round((grain(q * 1.9, k * 7 + 3) - .5) * 2.6); } } i.flush(c); }
  /** A candle burns, dot by dot, never twice the same, with a little light around it. */
  private flame(c: CanvasRenderingContext2D, x: number, y: number, n: number) {
    const i = this.v.ink, t = this.time, k = grain(t * .11 + n * 7, n * 3), high = 5 + Math.round(k * 4), lean = Math.round((grain(n * 5, t * .07) - .5) * 3); for (const [r, a] of [[13, .1], [8, .13]] as const) { c.globalAlpha = a; c.fillStyle = '#ff9a3c'; const q = r + (k > .55 ? 1 : 0); for (let v = -q; v <= q; v++) { const u = Math.round(Math.sqrt(q * q - v * v)); c.fillRect(Math.round(x) - u, Math.round(y) - 3 + v, u * 2 + 1, 1); } } c.globalAlpha = 1;
    for (let v = 0; v < high; v++) { const f = v / high, wide = v === 0 ? 0 : f < .55 ? 1 : 0, off = Math.round(lean * f * f); for (let u = -wide; u <= wide; u++) i.dot(x + u + off, y - v, i.color(v === 0 ? '#7fa9e0' : u ? '#ff8a2a' : f < .6 ? '#fff4c0' : f < .85 ? '#ffc65c' : '#ff8a2a')); } i.flush(c);
  }
  /** Whether there is water under that point of the street, and not stone. */
  wet(w: World, x: number, y: number) { return this.rules(w).sea(x) > FEET - y + 4 || POOLS.some(p => Math.abs(FEET - y - p.y * CELL) < 8 && x > p.x0 * CELL && x < p.x1 * CELL); }
  /** The still water, if it is in the picture: from where to where, and how high it stands in the street. `sky`: how the backdrop lies in it, how much smaller and from which row up. What is far away stands on its head under its own horizon, what is near under its own feet. */
  pool(w: World) {
    for (const [i, p] of POOLS.entries()) { const x0 = Math.max(0, Math.round(p.x0 * CELL - w.cam)), x1 = Math.min(W, Math.round(p.x1 * CELL - w.cam)), y = FEET - p.y * CELL, high = H - y - this.up; if (x1 <= x0 || high <= 0 || high >= DEEP) continue; const [far, by, dark] = LYING[i]; const at = (n: number) => Math.round(n * CELL - w.cam); return { x0, x1, ends: [at(p.x0), at(p.x1) - SIDE - 1], y, high, dark, sky: far ? [by, 2 * far - y - this.up] as const : [1, y + this.up] as const }; } return null;
  }
  /** Its skin: a broken line of light, and short glints that wander. It stands over the soles of whoever walks in it. */
  private skin(w: World) {
    const p = this.pool(w); if (!p) return; const c = this.v.g, t = this.time, X = Math.round(w.cam); c.fillStyle = 'rgba(12,26,46,.62)'; c.fillRect(p.x0, p.y - 1, p.x1 - p.x0, 2);
    for (let x = p.x0; x < p.x1; x++) { const k = grain((x + X) * .07 + t * .01, t * .017); c.fillStyle = k > .56 ? '#d9e8ff' : k > .42 ? '#7f9fc8' : '#3c5677'; c.fillRect(x, p.y - 1, 1, 1); for (const [n, d, s] of GLINT) if (n < p.high && grain((x + X) * d + t * s, n * 1.7 + t * .006) > .7) { c.fillStyle = n < 12 ? '#6f8fb8' : '#3a5474'; c.fillRect(x, p.y + n, 1, 1); } }
    // at its two ends the stones of the bank stand in it
    for (const x of p.ends) { c.save(); c.beginPath(); c.rect(x, p.y - STEP, SIDE + 1, p.high + STEP); c.clip(); this.stones(w, (im, u, v) => c.drawImage(im, u, v, im.width, im.height)); c.restore(); }
  }
  /** The sea in the gaps. `front`: over whoever goes under. */
  private water(w: World, front: boolean) {
    const c = this.v.g, y = FEET - SEA, t = this.time; if (w.cam > 46 * CELL) return; for (const [a, b] of [[13, 17], [31, 43]] as const) { const x0 = Math.round(a * CELL - w.cam), x1 = Math.round(b * CELL - w.cam); if (x1 < 0 || x0 > W) continue;
      if (!front) { c.fillStyle = '#0a1626'; c.fillRect(x0, y, x1 - x0, 120); continue; } c.fillStyle = 'rgba(16,38,64,.82)'; c.fillRect(x0, y + 1, x1 - x0, 120); for (let x = x0; x < x1; x++) { const X = x + Math.round(w.cam), k = grain(X * .09 + t * .012, t * .02), up = k > .6 ? 1 : 0; c.fillStyle = k > .52 ? '#cfe2ff' : '#6f93c4'; c.fillRect(x, y - up, 1, 1); if (grain(X * .13 - t * .01, 7 + t * .008) > .63) { c.fillStyle = '#4b6f9f'; c.fillRect(x, y + 5, 1, 1); } if (grain(X * .1 + t * .006, 3 + t * .006) > .66) { c.fillStyle = '#35557f'; c.fillRect(x, y + 11, 1, 1); } } }
  }
  /** How much of somebody is only a dark shape there: in the nave and in the shaft one sees him well only where the moon comes in. */
  dim(_: World, a: Actor) { return Math.round((this.lit.get(a.id)?.dark ?? 0) * 10) / 10; }
  /** Old spears. `front`: only the nearer row of them, over whoever hangs on them. */
  private spears(c: CanvasRenderingContext2D, t: Thorn, i: number, cam: number, front: boolean) {
    const n = (t.way ? 'spike' : 'thorn') + (front ? 'f' : ''), b = this.box(n), x = Math.round(t.x - cam), y = FEET - t.y; if (x < -90 || x > W + 90 || y + this.up < -60 || y + this.up > H + 60) return;
    if (!t.way) this.put(c, n, x, y - b[3] + 3); else if (t.way > 0) this.put(c, n, x + SIDE - 3, y - b[3]); else { c.save(); c.translate(x - SIDE + 3, y - b[3]); c.scale(-1, 1); this.put(c, n, 0, 0); c.restore(); }
    const k = (this.time + i * 71) % 230; if (!front && k < 14) { const p = Math.floor((this.time + i * 71) / 230) % 4; this.v.flares.put(c, 'glint', k / 2.6, t.way ? x + t.way * (b[2] - 2) : x + 8 + p * 15, t.way ? y - 8 - p * 10 : y - b[3] + 8, 1, 'cold'); }
  }
  over(w: World) { const th = this.rules(w).thorns.all; for (const i of new Set(w.actors.flatMap(a => a.nailed ? [a.nailed.n] : []))) this.spears(this.v.g, th[i], i, w.cam, true); this.water(w, true); this.skin(w); this.swell.draw(w, this.rules(w).surge, true, this.up); for (const b of this.rules(w).bells.all) if (b.s === 'falls') { const [, , wide, tall] = this.box('bell'); this.put(this.v.g, 'bell', b.x - w.cam - wide / 2, FEET - TOP - b.y - tall); } }
  /** The first times he is near a ring the two keys for it stand over his head, over a depth the one that takes him further, and at the lever the one for his blade. */
  signs(w: World): { keys: readonly string[]; now?: boolean; how?: 'mash'; part?: number } | null {
    const h = w.hero, r = this.rules(w); if (w.scene || h.hook) return null; if (h.taken) return { keys: ['blade'], how: 'mash', now: true, part: r.surge.tugs / GRASP.tugs[w.hard] }; if (h.grip) return h.move === 'hang' && this.climbed < 2 ? { keys: ['up'], now: true } : null; if (this.leaps) return { keys: ['leap'], now: true }; if (this.flew < 2 && w.gifts.has('chain') && h.y <= 0 && prey(w, r.land, h)?.move === 'hang') return { keys: ['shield', 'leap'], now: true }; if (h.y > 0 || w.foes().some(f => Math.abs(f.at! + f.y - h.at!) < 60 && Math.abs(f.x - h.x) < 170)) return null;
    if (r.lever < 0 && Math.abs(h.x - LEVER.x) < 44 && Math.abs(h.at! - LEVER.y) < 4) return { keys: ['blade'], now: true };
    return this.told < 2 && this.says < SAYS && w.gifts.has('chain') && (RINGS[within(r.land, h)]?.y ?? 0) - h.at! > 110 && ++this.says ? { keys: ['shield', 'leap'], now: true } : null;
  }
  /** How often he has gone over an edge. */ private climbed = 0; private pulled = false;
  /** How often he has hung on a ring. For how long he has been shown that he can leap once more in the air, over a depth, and whether he is just now. */
  private told = 0; /** For how long the keys for a ring have been shown him. */ private says = 0; /** How often he has come down on a bird. */ private flew = 0; private shown = 0; private leaps = false;
  /** What runs along the ground when the bell strikes it: a crest to either side, and nothing in between. */
  wave(x: number, y: number, r: number, k: number) {
    const i = this.v.ink, c = i.tones.sea; for (const s of [-1, 1]) for (let u = 0; u < 22; u++) { const at = x + s * (r - u); if (r - u < 0 || at < -4 || at > W + 4) continue; const up = Math.floor(Math.max(0, grain(at * .4, r * .2) * .7 + (1 - Math.abs(u - 5) / 17) * .8 - .45) * 22 * k); for (let v = 0; v <= up; v++) i.dot(at, y + 1 - v, c[v === up ? 0 : v > up * .55 ? 1 : 2]); i.dot(at, y + 2, c[3]); }
  }
  /** It is dark for a moment when the water has him. */
  light(w: World) { const f = this.rules(w).fell; if (f < 0) return; const c = this.v.g, k = f < SHUT.in ? f / SHUT.in : 1 - (f - SHUT.in) / SHUT.out; c.globalAlpha = Math.round(Math.max(0, Math.min(1, k)) * 6) / 6; c.fillStyle = '#02040a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  /** What passes close to the eye, in the measure of the picture. */
  front(w: World) { this.shafts(w); const c = this.v.g, cam = w.cam, high = this.rules(w).land.high; if (cam < ROOMS[2].x0 * CELL) for (const [x, name, low, up = 0] of NEAR) { const b = this.box(name), at = x - cam * 1.32; if (at > -b[2] && at < W) this.put(c, name, at, (low === null ? -up : H - b[3] + low) + (high - 130) * 1.2); } }
}
/** Whoever has seen the keys for so many pictures knows them, whether he has tried them or not: from then on only the gleam on the ring tells him, and dying doesn't make him a beginner again. */
const SAYS = 360;
/** What breaks off an edge. */
const STONES = ['#6d7f97', '#46566d', '#2f3c50'];
/** Of each piece so much more is painted on every side. The broken edge under a ceiling begins so far up in the stone. */
const PAD = 24, UNDER = 27;
/** What hangs and stands in front of everything on the shore: at which place, what, how far its foot lies under the picture, or its beginning over it. */
const NEAR: readonly (readonly [x: number, name: string, low: number | null, high?: number])[] = [[-700, 'leaves', 24], [-168, 'branch', null, 14], [300, 'grass', 66], [470, 'branch', null, 6], [760, 'rail', 104], [1010, 'grass', 62], [1190, 'bush', 96], [1290, 'branch', null, 20], [1500, 'grass', 60]];
/** In the picture of the lamp: the row of the plate he stands on, and where its candles end. */
const PLATE = 101, CANDLES = [[11, 95], [29, 105], [97, 99], [121, 91]] as const;
/** On still water: in which row under its skin, how long, and how fast they wander. */
/** For each still water: where the horizon of what lies in it is, how much smaller that lies there, and how dark the water is. */
const LYING = [[240, 1.5, .7], [0, 1, 1]] as const;
const GLINT = [[4, .1, .012], [9, .08, -.009], [17, .06, .008], [28, .05, -.006], [42, .04, .005]] as const;
/** Where each wheel lies in its sheet: from which row on, how wide a picture is, how many lie beside each other, how many there are from one spoke to the next, and how many spokes it has. */
const ROUND = { big: [0, 204, 8, 40, 6], small: [1020, 104, 15, 40, 3], wheel: [1332, 176, 9, 48, 5] } as const;
/** The clockwork: what, where in fields, how near it is (1: as near as the planks), what drives it, how fast and which way round, and how far it is turned so that its teeth meet those of the other. */
const GEARS: readonly { name: 'big' | 'small'; x: number; y: number; near: number; of: 'weight' | 'wheel'; speed: number; turn?: number }[] = [
  { name: 'big', x: 126, y: 14, near: .7, of: 'weight', speed: -.6 }, { name: 'big', x: 143, y: 30, near: .7, of: 'weight', speed: .5 }, { name: 'big', x: 139.6, y: 24.4, near: .88, of: 'weight', speed: 1 },
  { name: 'big', x: 141, y: 52, near: .7, of: 'wheel', speed: .6 }, { name: 'big', x: 124.4, y: 48.6, near: .88, of: 'wheel', speed: -1 }, { name: 'big', x: 126.4, y: 70, near: .7, of: 'wheel', speed: .7 },
];
/** What flies about when he comes down on one of the birds. */
const FEATHERS = ['#8c8376', '#5c564c', '#37342e', '#1d1e1b'] as const, /** and what runs out of them. */ GORE = ['#7d1420', '#b3202c', '#4a0d16'];
/** So high over the floor each of their chains breaks. Into so many pieces a bell goes, three beside each other. */
const HOOKS = [246, 262, 240] as const, PIECES = 12;
/** A small light, dot by dot. */
const STAR: readonly (readonly [number, number, string])[] = [[0, 0, '#ffffff'], [1, 0, '#fff3c8'], [-1, 0, '#fff3c8'], [0, 1, '#fff3c8'], [0, -1, '#fff3c8'], [2, 0, '#ffcf6a'], [-2, 0, '#ffcf6a'], [0, 2, '#ffcf6a'], [0, -2, '#ffcf6a'], [0, 3, '#d98a3a'], [0, -3, '#d98a3a']];
