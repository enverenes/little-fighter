// What a place with heights looks like (land.ts), whatever stands there: black stone with lit edges, planks, rings on chains, water in the gaps and on the ground, old iron, the light that falls on everybody out of the paintings behind them.
// The picture goes up and down there: `up` is how far. Everything but the backdrops and what is closest to the eye is painted where it is, in the measure of the street, and view.ts moves it.
// Each place says in a `Lay` what lies where and in a `Tint` what colours it has, and adds what only it has (spire.ts, eaves.ts).
import { BLOOD, flames, licks } from './blaze';
import type { Trove } from './trove';
import { tone, type Lit } from './dress';
import type { Hearth, Hearths } from './hearths';
import { within } from './hook';
import { DEEP, FINE, grain } from './ink';
import { CELL, type Land, type Room } from './land';
import { DARK, HOLDS } from './level';
import type { Look } from './stretch';
import type { Thorn, Thorns } from './thorns';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

export const W = 640, H = 360, FEET = STREET.top;
/** One piece of the wall that is painted at once: so many fields across and up. */
const PIECE = { w: 16, h: 9 } as const;
/** So far above the line he walks on the strip of the ground begins, with its grass; so far the stones themselves; and so far they stick out at a side. */
/** How far under the skin of the sea it gets darker each time. */ const FATHOMS = [9, 16, 24, 33, 43, 54, 66] as const;
const LIP = 15, STEP = 7; export const SIDE = 5; /** In this row of the strip the front of its stones begins. */ const FRONT = 21;
/** Of each piece so much more is painted on every side. The broken edge under a ceiling begins so far up in the stone. */
const PAD = 24, UNDER = 27;
export type Box = readonly [x: number, y: number, w: number, h: number];
/** A painting as light: how bright it is behind every eight dots, and what hangs in its air where the light comes in. */
interface Glare { w: number; h: number; l: Float32Array; air: HTMLCanvasElement | null }
/** Still water in the picture: from where to where, in one or several parts, where the stones of a bank stand in it, its line, how high the picture of it is, how dark it gets further down and in which colour, and how the backdrop lies in it. */
export interface Pool { x0: number; x1: number; parts: readonly (readonly [number, number])[]; ends: readonly number[]; y: number; high: number; dark: number; tone?: string; sky: readonly [number, number]; /** How much of the mirror is left, 1: all of it. */ thin?: number }
/** A room, and the part of the picture in which it is seen. */
export interface Part { n: number; x: number; y: number; w: number; h: number }
const LEAST = .36;
export const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; return g; };

/** What the picture has to know of the rules of such a place. */
export interface Rules { readonly land: Land; readonly fell: number; readonly hearths: Hearths; readonly thorns: Thorns; readonly rot: readonly { t: number; gone: number }[]; readonly found: readonly number[]; readonly trove: Trove | null; sea(x: number): number }
/** What lies where. The rooms, the gaps with water, the still water and the rotten planks in fields, how high the sea stands and the rings and what lies hidden in units. `lying`: for each still water where the horizon of what lies in it is, how much smaller that lies there, and how dark the water is. */
export interface Lay {
  readonly rooms: readonly Room[]; readonly sea: number; readonly gaps: readonly (readonly [x0: number, x1: number])[]; readonly pools: readonly { x0: number; x1: number; y: number }[]; readonly lying?: readonly (readonly [far: number, by: number, dark: number])[];
  readonly rings: readonly { x: number; y: number; /** How high the iron is that its chain hangs from. */ from?: number }[]; readonly rotten: readonly (readonly [x0: number, x1: number, top: number])[]; readonly stars: readonly { x: number; y: number }[]; readonly hearths?: readonly Hearth[];
  /** Where a step in the ground is one piece of stone, and nothing that stands on it. */ whole?(cx: number): boolean;
  /** Walls two fields thick have a piece of their own, `pillar`. */ readonly thin?: boolean;
  /** Inside, its stone isn't black: it goes on course by course, `fill`, two fields high. */ readonly fills?: boolean;
  /** What the planks are made of that begin in that field, and from which dot of that piece on. Otherwise wood. Without a name: something else is drawn there that carries him. */ planks?(from: number, cy: number): readonly [name: string, at: number] | undefined;
  /** What lies on top of the stone in that field, if it isn't the ground of the place: another piece. */ tops?(cx: number, cy: number): string | undefined;
  /** Stone for his feet only: what stands there has a drawing of its own. */ own?(cx: number, cy: number): boolean;
}
/** Its colours. `name`: the sheet with its pieces. */
export interface Tint {
  /** The black in the stone, what lies over the stones beside a doorway, and a small stone that has come off with the light on it. */ readonly name: string; readonly dark: string; readonly shade: string; readonly chip: readonly [string, string];
  /** What breaks off an edge, out of a wall and off a plank. What sprays from his boots. */ readonly grit: string[]; readonly dirt: string[]; readonly wood: string[]; readonly drops: string[];
  /** The light in the air, its dust, and what falls on somebody in each room, from above, along his edge, and from a fire. */ readonly air: readonly [number, number, number]; readonly dust: readonly [string, string]; readonly hue: readonly string[]; readonly sky: string; readonly rim: string; readonly fire: string;
  /** The sea: its depth, the veil over whoever goes under, its crest, its skin, and marks near under it and further down. Still water: its dark line, three lights on it, two in it. */ readonly sea: readonly [string, string, string, string, string, string]; readonly skin: readonly [string, string, string, string, string, string];
}

export abstract class Scape<R extends Rules> implements Look {
  protected readonly walls = new Map<string, HTMLCanvasElement | null>(); protected splinters: { i: number; t: number }[] = []; protected time = 0;
  constructor(protected v: View, protected readonly lay: Lay, protected readonly tint: Tint) {}
  fresh() { this.splinters = []; for (const q of this.rung) q.t = 999; this.lit.clear(); }
  /** The stone of this place where it breaks: its light, its body in two tones, its black. */ get rock(): readonly [string, string, string, string] { return [this.tint.chip[1], this.tint.grit[0], this.tint.grit[1], this.tint.dark]; }
  protected rules(w: World) { return w.stretch as unknown as R; }
  protected box(name: string): Box { return (this.v.frames as unknown as Record<string, Record<string, Box>>)[this.tint.name][name]; }
  protected get sheet() { return this.v.img[this.tint.name]; }
  /** A piece of the sheet, one dot of it one unit of the picture. */
  protected put(g: CanvasRenderingContext2D, name: string, x: number, y: number, part?: Box) { const [a, b, w, h] = this.box(name), [p, q, m, n] = part ?? [0, 0, w, h]; g.drawImage(this.sheet, a + p, b + q, m, n, Math.round(x), Math.round(y), m, n); }
  tick(w: World) { this.time++; this.splinters = this.splinters.filter(s => ++s.t < 80); for (const q of this.rung) q.t++; this.lights(w); this.sparks(w); }
  /** Whatever can happen in any of these places. */
  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v, y = FEET + b.z;
    if (b.what === 'ring') { Object.assign(this.rung[b.n], { t: 0, dir: w.hero.face }); v.flares.add('hit', b.x, y, 2, 'cold', w.hero.face); v.spray(b.x, y, 7, ['#ffffff', '#cfeaff', '#87add5'], 0, y + 240); }
    if (b.what === 'tread') { for (const s of [-1, 1] as const) v.flares.add('wash', b.x + s * 5, y + 2, b.n > 1 ? 2 : 1, 'tide', s); if (b.n > 1) v.flares.add('crown', b.x, y + 1, 2, 'tide'); else v.spray(b.x, y - 1, 4, this.tint.drops, w.hero.face * .4, y); }
    if (b.what === 'nailed') { const s = this.rules(w).thorns.all[b.n].way || w.hero.face; v.flares.add('hit', b.x, y - b.y, 4, 'blood', s); v.flares.add('crush', b.x, y - b.y, 2, 'blood', s); v.spray(b.x, y - b.y, 26, GORE, s * 2.2, y + 40); v.spray(b.x, y - b.y, 10, GORE, -s * .8, y + 40); }
    if (b.what === 'falls') { const f = w.hero.face; for (let k = 0; k < 2; k++) v.bit(w.hero.x + f * (34 + k), y - 25 + k * 2, 0, .2, 18, k ? '#e8323c' : '#a81420', .14); this.drips.push([w.hero.x + f * 34, y, 18]); }
    if (b.what === 'stirs') this.stir = 0; if (b.what === 'drowns') for (let k = 0; k < 4; k++) v.puff(b.x - 18 + k * 12, y - 20 - k % 2 * 14, 50 + k * 8, 16, 'smoke', 0, (k - 1.5) * .15, -.7);
    if (b.what === 'catches') { for (let k = 0; k < 34; k++) v.bit(b.x + (Math.random() - .5) * 30, y - 6 - Math.random() * 24, (Math.random() - .5) * 1.9, -.8 - Math.random() * 2.2, 40 + Math.random() * 50, k % 3 ? '#ff5a48' : '#ffd9c0', .012); v.puff(b.x - 6, y - 50, 46, 13, 'smoke', 0, .1, -.5); v.puff(b.x + 8, y - 60, 56, 16, 'smoke', 0, -.1, -.6); }
    if (b.what === 'drips') v.spray(b.x, y - b.y, 2, GORE, 0, y + 30);
    if (b.what === 'bites') { v.flares.add('hit', b.x, y - b.y, 2, 'blood', w.hero.face); v.spray(b.x, y - b.y, 14, GORE, 0, y + 20); }
    if (b.what === 'springs') { v.flares.add('clash', b.x, y - b.y, 3, 'cold', w.hero.face); v.spray(b.x, y - b.y, 16, ['#ffffff', '#cfeaff', '#ffd48a', '#87add5'], 0, y); }
    if (b.what === 'grit') for (let k = 0; k < b.n * 2; k++) v.bit(b.x - w.hero.face * (2 + Math.random() * 10), y + 1 + Math.random() * 4, (Math.random() - .5) * .7 - w.hero.face * .25, -Math.random() * .6, 34 + Math.random() * 30, this.tint.grit[k % 3], .1);
    if (b.what === 'chips') { // steel on stone: sparks fly back at him, and a few pieces come off the wall
      const f = w.hero.face, u = y - b.y; v.flares.add('clash', b.x - f * 2, u, b.n > 1 ? 3 : 2, 'cold', 1, 0, false, [b.x + f * 3, f]); v.spray(b.x - f * 4, u, 6 + b.n * 5, ['#ffffff', '#ffe2a8', '#ffb45a', '#cfeaff'], -f * 1.3, y); v.puff(b.x - f * 5, u + 4, 20 + b.n * 6, 6 + b.n * 4, 'smoke');
      for (let k = 0; k < 4 + b.n * 4; k++) v.bit(b.x - f * (2 + Math.random() * 4), u + (Math.random() - .5) * 16, -f * (.3 + Math.random() * 1.1), -Math.random() * 1.6, 34 + Math.random() * 26, this.tint.grit[k % 3], .14);
    }
    if (b.what === 'rot') { this.splinters.push({ i: b.n, t: 0 }); v.spray(b.x, y, 9, this.tint.wood, 0, y + 300); }
    if (b.what === 'crack') { v.spray(b.x + 8, y - 40, 22, this.tint.dirt, 1, y); v.puff(b.x + 6, y - 24, 40, 20, 'smoke'); v.puff(b.x + 14, y - 50, 46, 16, 'smoke'); }
  }
  bare(w: World, x: number, y: number) { return this.wet(w, x, y) || this.hollow(w, x, y); }
  /** No ground is there, and nothing else: whatever falls there falls on. */
  gap(w: World, x: number, y: number) { return !this.wet(w, x, y) && this.hollow(w, x, y); }
  protected hollow(w: World, x: number, y: number) { return this.rules(w).land.under(x, FEET - y + 2, 1) < FEET - y - 3; }

  /* ---------- what each place says for itself ---------- */
  /** In which room something is. Which rooms are to be seen, and where each of them ends in the picture. Which paintings lie behind a room, and where in the picture. */
  protected abstract inside(x: number, y: number): number; protected abstract open(w: World): Part[]; protected abstract lies(n: number, cam: number, high: number): [name: string, x: number, y: number][];
  /** What a room gets its light from: a moon or a sun that stands there in the picture, or whatever is bright in its painting, and which way that light falls. */
  protected moon(_n: number, _cam: number): { x: number; a: number } | undefined { return undefined; } protected falls(_n: number): readonly [name: string, x: number, y: number] | undefined { return undefined; }
  /** A fire close to somebody: how strong it is on him, on the right if it is more than nothing, and how much of the dark it takes away. What else lies between the light and the eye. */
  protected fire(_w: World, _a: Actor, _n: number): readonly [on: number, takes: number] | null { return null; } protected dims(_g: CanvasRenderingContext2D, _w: World) {}
  abstract street(w: World): boolean; abstract signs(w: World): ReturnType<NonNullable<Look['signs']>>; abstract over(w: World): void; abstract front(w: World): void;

  /* ---------- behind everything ---------- */
  /** The backdrops of the rooms that are in the picture. They move with him, but less than the stone does. */
  far(w: World) { const c = this.v.g, high = this.rules(w).land.high; for (const r of this.open(w)) this.within(c, r, () => { this.back(c, r.n, w.cam, high); const veil = this.veil(r.n); if (veil) { c.globalAlpha = veil[1]; c.fillStyle = veil[0]; c.fillRect(r.x, r.y, r.w, r.h); c.globalAlpha = 1; } }); }
  /** Where a wall is right behind everybody, and painted as sharply as they are, it has to step back: the air of the room lies on it, and not on them. */
  protected veil(_n: number): readonly [color: string, much: number] | null { return null; }
  protected within(c: CanvasRenderingContext2D, r: Part, paint: () => void) { c.save(); c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip(); paint(); c.restore(); }
  protected back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) { for (const [name, x, y] of this.lies(n, cam, high)) { const im = this.v.img[name]; c.drawImage(im, x, y, im.width / FINE, im.height / FINE); } }

  /* ---------- the light ---------- */
  protected readonly glares = new Map<string, Glare>(); protected readonly lit = new Map<number, { n: number; l: number; r: number; dark: number; fire: number }>(); protected haze = sheet(W, H);
  /** Reads a painting once: means of eight by eight dots, and the shafts in three flat steps, drawn out the way the light falls. */
  protected glare(n: number): Glare {
    const [name, dx, dy] = this.falls(n)!; let g = this.glares.get(name); if (g) return g; const im = this.v.img[name], w = im.width / FINE, h = im.height / FINE, s = sheet(w, h); s.drawImage(im, 0, 0, w, h); const d = s.getImageData(0, 0, w, h), p = d.data, l = new Float32Array(w * h); for (let i = 0; i < l.length; i++) l[i] = (p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11) / 255;
    const W8 = Math.ceil(w / 8), H8 = Math.ceil(h / 8), m = new Float32Array(W8 * H8), k = new Float32Array(W8 * H8); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y >> 3) * W8 + (x >> 3); m[i] += l[y * w + x]; k[i]++; } for (let i = 0; i < m.length; i++) m[i] /= k[i];
    // along the way the light falls, a little across it: what is bright there for long is a shaft of light, a single bright stone isn't
    const at = (x: number, y: number) => { const u = Math.max(0, Math.min(W8 - 1.001, x / 8 - .5)), v = Math.max(0, Math.min(H8 - 1.001, y / 8 - .5)), a = Math.floor(u), b = Math.floor(v), i = b * W8 + a, p = u - a, q = v - b; return (m[i] * (1 - p) + m[i + 1] * p) * (1 - q) + (m[i + W8] * (1 - p) + m[i + W8 + 1] * p) * q; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let t = -4; t <= 4; t++) v += at(x + dx * t * 11, y + dy * t * 11); v /= 9; const step = v > .4 ? 3 : v > .3 ? 2 : v > .215 ? 1 : 0, i = (y * w + x) * 4; [p[i], p[i + 1], p[i + 2]] = this.tint.air; p[i + 3] = step * 17; }
    s.putImageData(d, 0, 0); this.glares.set(name, g = { w: W8, h: H8, l: m, air: s.canvas }); return g;
  }
  /** How bright it is behind that point of the picture, on the mean over so many dots to every side. */
  protected bright(n: number, cam: number, high: number, x: number, y: number, rx: number, ry: number) {
    const g = this.glare(n); let sum = 0, k = 0; for (const [, px, py] of this.lies(n, cam, high)) for (let v = Math.floor((y - ry - py) / 8); v <= (y + ry - py) / 8; v++) for (let u = Math.floor((x - rx - px) / 8); u <= (x + rx - px) / 8; u++) if (u >= 0 && v >= 0 && u < g.w && v < g.h) { sum += g.l[v * g.w + u]; k++; } return k ? sum / k : 0;
  }
  /** What falls on everybody from the left and from the right, and how dark it is where he stands: before something lighter he is a shadow, but in front of the black he is none, there the last of the light still finds one edge of him. It takes a moment to change. */
  protected lights(w: World) {
    const cam = w.cam, high = this.rules(w).land.high; for (const a of w.everybody) {
      const n = this.inside(a.x, (a.at ?? 0) + a.y), x = a.x - cam, y = FEET + high - (a.at ?? 0) - a.y - 34; if (x < -90 || x > W + 90 || y < -90 || y > H + 90) { this.lit.delete(a.id); continue; } let l = 0, r = 0, dark = 0; const m = this.moon(n, cam);
      if (m) { const k = Math.max(-1, Math.min(1, (m.x - x) / 150)); r = m.a * (.5 + k / 2); l = m.a * (.5 - k / 2); } else { const here = this.bright(n, cam, high, x, y, 14, 26), of = (v: number) => Math.max(0, Math.min(1, (v - .13) * 3.4)); l = of(Math.max(here * .8, this.bright(n, cam, high, x - 52, y - 16, 34, 30))); r = of(Math.max(here * .8, this.bright(n, cam, high, x + 52, y - 16, 34, 30))); dark = Math.max(0, Math.min(1, (.2 - Math.max(here, l * .24, r * .24)) * 7)) * Math.max(0, Math.min(.5, (here - .07) * 6)); if (Math.max(l, r) < LEAST) { if (l >= r) l = LEAST; else r = LEAST; } }
      let fire = 0; const near = this.fire(w, a, n) ?? this.warmed(w, a); if (near) { fire = near[0]; dark *= 1 - near[1]; }
      const s = this.lit.get(a.id); if (!s) this.lit.set(a.id, { n, l, r, dark, fire }); else { s.n = n; s.fire += (fire - s.fire) * .2; s.l += (l - s.l) * .16; s.r += (r - s.r) * .16; s.dark += (dark - s.dark) * .12; } }
  }
  /** The lights on somebody, in steps, so that he isn't painted anew all the time. */
  lamps(a: Actor): Lit[] | null { const s = this.lit.get(a.id); if (!s) return null; const c = this.tint.hue[s.n], l: Lit[] = []; for (const [side, v] of [[-1, s.l], [1, s.r]] as const) { const q = Math.round(v * 3) / 3; if (q > 0) l.push({ color: c, side, a: q }); } const f = Math.round(Math.abs(s.fire) * 3) / 3, up = this.moon(s.n, 0) ? 1 : Math.round(Math.max(s.l, s.r) * 2.4) / 3, sky = f > .6 ? Math.max(0, up - 2 / 3) : up; if (sky > 0) l.push({ color: this.tint.sky, side: 0, a: Math.min(1, sky), edge: this.tint.rim }); if (f > 0) l.push({ color: this.tint.fire, side: s.fire > 0 ? 1 : -1, a: f, fills: f * .75 }); return l; } // close to a fire it is the fire he is seen by
  /** The moon in the air, over everybody it reaches, but never over the stone. And the dust that drifts through it. */
  protected shafts(w: World) {
    const c = this.v.g, l = this.rules(w).land, high = l.high, rooms = this.open(w).filter(r => this.falls(r.n)); if (!rooms.length) return; const g = this.haze; g.globalCompositeOperation = 'copy'; g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    for (const r of rooms) this.within(g, r, () => { for (const [, x, y] of this.lies(r.n, w.cam, high)) g.drawImage(this.glare(r.n).air!, x, y); }); g.globalCompositeOperation = 'destination-out'; this.stones(w, (p, x, y) => g.drawImage(p, x, y + Math.round(high))); g.globalCompositeOperation = 'source-over'; this.dims(g, w); c.drawImage(g.canvas, 0, 0, W, H);
    const i = this.v.ink, t = this.time; for (let k = 0; k < 70; k++) { const x = ((grain(k * 3.7, 1.3) * 1500 + Math.sin(t / 170 + k) * 26 + t * (.05 + k % 5 * .02) - w.cam * .9) % W + W) % W, y = ((grain(1.9, k * 2.9) * 900 + t * (.04 + k % 7 * .015) + Math.sin(t / 90 + k * 2) * 7 + high * .9) % H + H) % H, r = rooms.find(q => x >= q.x && x < q.x + q.w && y >= q.y), b = r ? this.bright(r.n, w.cam, high, x, y, 3, 3) : 0; if (b > .24 && Math.sin(t / 34 + k * 1.7) > -.3) i.dot(x, y, i.color(b > .42 || k % 6 === 0 ? this.tint.dust[0] : this.tint.dust[1])); } i.flush(c);
  }
  /** How much of somebody is only a dark shape there: in the nave and in the shaft one sees him well only where the moon comes in. */
  dim(_: World, a: Actor) { return Math.round((this.lit.get(a.id)?.dark ?? 0) * 10) / 10; }
  /** Old spears. `front`: only the nearer row of them, over whoever hangs on them. */
  protected spears(c: CanvasRenderingContext2D, t: Thorn, i: number, cam: number, front: boolean) {
    const n = (t.way ? 'spike' : 'thorn') + (front ? 'f' : ''), b = this.box(n), x = Math.round(t.x - cam), y = FEET - t.y; if (x < -90 || x > W + 90 || y + this.up < -60 || y + this.up > H + 60) return;
    if (!t.way) this.put(c, n, x, y - b[3] + 3); else if (t.way > 0) this.put(c, n, x + SIDE - 3, y - b[3]); else { c.save(); c.translate(x - SIDE + 3, y - b[3]); c.scale(-1, 1); this.put(c, n, 0, 0); c.restore(); }
    const k = (this.time + i * 71) % 230; if (!front && k < 14) { const p = Math.floor((this.time + i * 71) / 230) % 4; this.v.flares.put(c, 'glint', k / 2.6, t.way ? x + t.way * (b[2] - 2) : x + 8 + p * 15, t.way ? y - 8 - p * 10 : y - b[3] + 8, 1, 'cold'); }
  }

  /* ---------- the stone ---------- */
  /** Every piece of it that is in the picture, and where. */
  protected stones(w: World, put: (im: HTMLCanvasElement, x: number, y: number) => void) {
    const up = Math.round(this.rules(w).land.high), x0 = Math.floor((w.cam - 30) / (PIECE.w * CELL)), x1 = Math.floor((w.cam + W + 30) / (PIECE.w * CELL)), low = up + FEET - H, y0 = Math.floor((low - 40) / (PIECE.h * CELL)), y1 = Math.floor((low + H + 40) / (PIECE.h * CELL));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const im = this.wall(w, x, y); if (im) put(im, Math.round(x * PIECE.w * CELL - w.cam) - PAD, FEET - (y + 1) * PIECE.h * CELL - PAD); }
  }
  /** One piece of it, painted once: black inside, its edges lit, planks. */
  protected wall(w: World, px: number, py: number) {
    const key = px + ',' + py; let im = this.walls.get(key); if (im !== undefined) return im; const l = this.rules(w).land, g = sheet(PIECE.w * CELL + PAD * 2, PIECE.h * CELL + PAD * 2), at = (cx: number, cy: number) => this.lay.own?.(cx, cy) || this.lay.pools.some(p => cy < p.y && cx >= p.x0 && cx < p.x1) ? ' ' : l.cell(Math.max(l.left, cx), cy), X = (cx: number) => PAD + (cx - px * PIECE.w) * CELL, Y = (cy: number) => PAD + ((py + 1) * PIECE.h - cy - 1) * CELL; let any = false; // Y: the upper edge of that field
    const each = (f: (cx: number, cy: number, x: number, y: number, k: string) => void) => { for (let cy = py * PIECE.h - 3; cy < (py + 1) * PIECE.h + 3; cy++) for (let cx = px * PIECE.w - 2; cx < (px + 1) * PIECE.w + 2; cx++) { const k = cy < 0 ? at(cx, 0) === '#' ? '#' : ' ' : at(cx, cy); if (k !== ' ') { any = true; f(cx, cy, X(cx), Y(cy), k); } } };
    const edge = (s: number, cy: number, x: number, y: number) => { const b = this.box('side'), v = ((-cy * CELL) % b[3] + b[3]) % b[3], m = Math.min(CELL, b[3] - v), of = s < 0 ? 'side' : 'back'; g.save(); g.translate(s < 0 ? x - SIDE : x + CELL + SIDE, y); if (s > 0) g.scale(-1, 1); this.put(g, of, 0, 0, [0, v, b[2], m]); if (m < CELL) this.put(g, of, 0, m, [0, 0, b[2], CELL - m]); g.restore(); };
    // the dark behind a doorway or in a hollow, and the stones at its sides, which hardly get any light
    each((cx, cy, x, y, k) => { if (k !== ':') return; g.fillStyle = this.tint.dark; g.fillRect(x, y, CELL, CELL); for (const s of [-1, 1]) if (at(cx + s, cy) === ' ') edge(s, cy, x, y); });
    if (any) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = this.tint.shade; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = this.tint.dark; each((cx, cy, x, y, k) => { if (k === '#') g.fillRect(x, y, CELL, CELL); });
    if (this.lay.fills) each((cx, cy, x, y, k) => { if (k !== '#') return; const f = this.box('fill'), u = (cx * CELL % f[2] + f[2]) % f[2], n = f[3] / CELL, v = (((-cy - 1) % n + n) % n) * CELL, m = Math.min(CELL, f[2] - u); this.put(g, 'fill', x, y, [u, v, m, CELL]); if (m < CELL) this.put(g, 'fill', x + m, y, [0, v, CELL - m, CELL]); });
    const stone = (cx: number, cy: number) => cy < 0 ? at(cx, 0) === '#' : at(cx, cy) === '#', under = this.box('under'), top = this.box('top');
    // a wall that is only two fields thick is a piece of its own, if the place has one
    const thin = this.lay.thin && this.box('pillar'), wall = (cx: number, cy: number) => !!thin && stone(cx, cy) && !stone(cx - 1, cy) && stone(cx + 1, cy) && !stone(cx + 2, cy);
    each((cx, cy, x, y, k) => { if (k !== '#') return; if (wall(cx, cy) && thin) { const v = ((-cy * CELL) % thin[3] + thin[3]) % thin[3]; this.put(g, 'pillar', x + CELL - (thin[2] >> 1), y, [0, v, thin[2], CELL]); } else if (!wall(cx - 1, cy)) for (const s of [-1, 1]) if (!stone(cx + s, cy)) edge(s, cy, x, y); });
    each((cx, cy, x, y, k) => { if (k !== '#' || stone(cx, cy - 1) || cy <= 0) return; const u = (cx * CELL % under[2] + under[2]) % under[2], m = Math.min(CELL, under[2] - u); this.put(g, 'under', x, y + CELL - UNDER, [u, 0, m, under[3]]); if (m < CELL) this.put(g, 'under', x + m, y + CELL - UNDER, [0, 0, CELL - m, under[3]]); });
    each((cx, cy, x, y, k) => { if (k !== '#' || stone(cx, cy + 1)) return; let deep = 1; while (deep < 4 && stone(cx, cy - deep)) deep++; const kind = this.lay.tops?.(cx, cy) ?? 'top', top = this.box(kind), h = Math.min(top[3], wall(cx, cy) || wall(cx - 1, cy) ? LIP + 24 : (this.lay.fills ? Math.min(deep, 2) : deep) * CELL + LIP), u = (cx * CELL % top[2] + top[2]) % top[2], m = Math.min(CELL, top[2] - u), out = [stone(cx - 1, cy) ? 0 : SIDE, stone(cx + 1, cy) ? 0 : SIDE];
      this.put(g, kind, x, y - LIP, [u, 0, m, h]); if (m < CELL) this.put(g, kind, x + m, y - LIP, [0, 0, CELL - m, h]);
      if (out[0]) this.put(g, 'end', x - SIDE, y - STEP - 1); if (out[1]) { g.save(); g.translate(x + CELL + SIDE, y - STEP - 1); g.scale(-1, 1); this.put(g, 'end1', 0, 0); g.restore(); } });
    // whatever stands on the ground stands behind its front edge: under it the ground goes on. A step up is ground itself
    each((cx, cy, x, y, k) => { if (k !== '#' || !stone(cx, cy + 1) || this.lay.whole?.(cx)) return; const open = (s: number) => { for (let n = 1; n < 9; n++) { if (!stone(cx + s * n, cy)) return false; if (!stone(cx + s * n, cy + 1)) return true; } return false; }; if (stone(cx, cy + 4) ? !open(-1) && !open(1) : !open(-1) || !open(1)) return;
      const u = (cx * CELL % top[2] + top[2]) % top[2], m = Math.min(CELL, top[2] - u), h = top[3] - FRONT; this.put(g, 'top', x, y - LIP + FRONT, [u, FRONT, m, h]); if (m < CELL) this.put(g, 'top', x + m, y - LIP + FRONT, [0, FRONT, CELL - m, h]);
      for (let q = 0; q < CELL; q++) { const n = cx * CELL + q, deep = Math.floor(grain(n * .19, cy * 3.7) * 5); g.fillStyle = this.tint.dark; g.fillRect(x + q, y - LIP + FRONT, 1, deep); } // and it doesn't end like cut with a knife: its shadow is torn, small stones have come off it
      for (let n = 0; n < 2; n++) { const v = grain(cx * 3.1 + n * 5.7, cy * 1.9); if (v < .4) continue; const q = Math.floor(grain(cx * 7.3 + n * 2.9, cy) * 15), long = 3 + Math.floor(v * 4), at = y - LIP + FRONT + Math.floor(v * 7) - 2; g.fillStyle = this.tint.dark; g.fillRect(x + q - 1, at + 1, long + 2, 2); g.fillStyle = this.tint.chip[0]; g.fillRect(x + q, at, long, 2); g.fillStyle = this.tint.chip[1]; g.fillRect(x + q + (n ? 0 : 1), at - 1, long - 2 + n, 1); } });
    each((cx, cy, x, y, k) => { if (k !== '=') return; let from = cx; while (at(from - 1, cy) === '=') from--; const [name, u0] = this.lay.planks?.(from, cy) ?? ['wood', from * 37 + cy * 61]; if (!name) return; const wood = this.box(name), u = ((cx - from) * CELL + u0) % wood[2], m = Math.min(CELL, wood[2] - u); this.put(g, name, x, y - 2, [u, 0, m, wood[3]]); if (m < CELL) this.put(g, name, x + m, y - 2, [0, 0, CELL - m, wood[3]]); if (from === cx) this.put(g, name + 'end', x + 1 - this.box(name + 'end')[2], y - 2); if (at(cx + 1, cy) !== '=') this.put(g, name + 'end1', x + CELL - 1, y - 2); });
    if (any) this.trodden(g, each);
    im = any ? g.canvas : null; this.walls.set(key, im); return im;
  }
  /** Where he can stand has to be seen before anything else. Stone has its bright edge from its painter; wood and tiles get theirs here: the upper row of them lies in the light, the next one half in it, and here and there a dot is worn away. */
  private trodden(g: CanvasRenderingContext2D, each: (f: (cx: number, cy: number, x: number, y: number, k: string) => void) => void) {
    const w = g.canvas.width, h = g.canvas.height, d = g.getImageData(0, 0, w, h), p = d.data, rim = tone(this.tint.rim), of = (i: number) => p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11, most = (rim[0] * .3 + rim[1] * .59 + rim[2] * .11) * .8; let some = false;
    each((cx, cy, x, y, k) => { if (k !== '=') return; for (let q = 0; q < CELL; q++) { const u = x + q; if (u < 0 || u >= w) continue; let v = Math.max(0, y - 4); while (v < y + 6 && v < h && p[(v * w + u) * 4 + 3] < 128) v++; if (v >= y + 6 || v >= h - 2) continue; some = true; const n = (cx * CELL + q) * .23, worn = grain(n, cy * 1.7) > .82; for (const [r, by] of worn ? [[1, .5]] : [[0, .78], [1, .4]]) { const i = ((v + r) * w + u) * 4; if (p[i + 3] < 128 || of(i) > most) continue; for (let j = 0; j < 3; j++) p[i + j] += (rim[j] - p[i + j]) * by; } } });
    if (some) g.putImageData(d, 0, 0);
  }
  /** How far the picture has been moved up just now. */
  protected up = 0;
  /** From its lower end up to where it is fixed. `lean`: how far its lower end is out of the line under that. */
  protected chain(c: CanvasRenderingContext2D, x: number, y: number, to: number, lean = 0) {
    const b = this.box('chain'); if (Math.abs(lean) < .5) { for (let q = y - b[3]; q > to - b[3]; q -= b[3]) if (q < H + 4 - this.up && q > -b[3] - 4 - this.up) this.put(c, 'chain', x - (b[2] >> 1), q); return; }
    const top = Math.round(to), low = Math.round(y), off = (r: number) => Math.round(lean * (1 - (r - top) / (low - top))); for (let r = low; r > top;) { const row = ((r - low) % b[3] + b[3] - 1) % b[3], o = off(r); let n = 1; while (n <= row && r - n > top && off(r - n) === o) n++; if (r - n < H + 4 - this.up && r > -4 - this.up) this.put(c, 'chain', x - o - (b[2] >> 1), r - n, [0, row - n + 1, b[2], n]); r -= n; }
  }
  /** For each iron ring: ticks since he has last hung on it, and which way he went. And how high the stone is that it hangs from. */
  protected readonly rung = this.lay.rings.map(() => ({ t: 999, dir: 1, up: 0 })); protected roofs: number[] = [];
  /** They hang on chains out of the dark. The one he would reach from where he is glints. */
  protected rings(w: World, c: CanvasRenderingContext2D) {
    const l = this.rules(w).land, near = w.gifts.has('chain') && !w.hero.hook && !w.scene ? within(l, w.hero) : -1; if (!this.roofs.length) this.roofs = this.lay.rings.map(r => { if (r.from) return r.from; let y = Math.floor(r.y / CELL) + 1; while (y < l.rows && l.cell(Math.floor(r.x / CELL), y) !== '#') y++; return y * CELL; });
    for (const [i, r] of this.lay.rings.entries()) { const q = this.rung[i], x = r.x - w.cam, y = FEET - r.y - (q.up = l.rings[i].y < 0 ? Math.min(400, q.up + 3) : 0), lean = q.t < 200 ? Math.sin(q.t * .19) * 9 * Math.exp(-q.t / 55) * q.dir : 0, b = this.box('ring'); if (x < -30 || x > W + 30 || q.up >= 400) continue; /* one that is no use to him any more is drawn up out of the picture */ { const roof = FEET - this.roofs[i]; c.save(); c.beginPath(); c.rect(-20, roof, W + 40, 2000); c.clip(); this.chain(c, x + lean, y - 9, roof, lean); c.restore(); } /* no link of it over what it hangs from */ this.put(c, 'ring', x + lean - b[2] / 2, y - 12); if (i === near) this.v.flares.put(c, 'glint', this.time % 44 / 2.6, x + lean + 3, y - 4, 2, 'cold'); }
  }
  /** The rotten planks: they tremble before they give way, and fall in two. */
  protected rots(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), k = this.box('rot'); for (const [i, q] of r.rot.entries()) { const s = r.land.slab('rot' + i)!, shakes = q.t > HOLDS - 16 ? (this.time & 2 ? 1 : -1) : 0; if (!s.on) continue; const x = Math.round(s.x - w.cam + s.w / 2 - k[2] / 2) + shakes, y = Math.round(FEET - s.top) - 9 + (q.t >= 0 ? 1 : 0), t = q.t - CHIPS; if (t < 0) this.put(c, 'rot', x, y); else { this.put(c, 'rot', x + CHIP, y, [CHIP, 0, k[2] - CHIP, k[3]]); this.put(c, 'rot', x, y + 1 + t * t * .3, [0, 0, CHIP, k[3]]); } // first a corner of it goes
      if (q.t >= 0) { const g = this.v.ink, far = Math.min(1, q.t / (HOLDS - 8)); for (let d = 0; d < 15 * far; d++) { const u = Math.round((grain(d * .9, i * 5.1) - .5) * 5); g.dot(x + k[2] / 2 + u, y + 6 + d, g.color(this.tint.dark)); g.dot(x + k[2] / 2 + u + 1, y + 6 + d, g.color(this.tint.dark)); if (d < 3) g.dot(x + k[2] / 2 + u + 2, y + 6 + d, g.color(this.tint.wood[2] ?? this.tint.wood[0])); } g.flush(c); } } // and it tears in the middle, from above
    for (const s of this.splinters) { const [a, e, t] = this.lay.rotten[s.i], fall = s.t * s.t * .16, x = (a + e) / 2 * CELL - w.cam, y = FEET - t * CELL; this.put(c, 'rot', x - k[2] / 2 + CHIP, y + fall, [CHIP, 0, k[2] / 2 - 2 - CHIP, k[3]]); this.put(c, 'rot', x + 3, y + fall * 1.2, [k[2] / 2 + 2, 0, k[2] / 2 - 2, k[3]]); }
  }
  /* ---------- the fires he wakes ---------- */
  private burning: HTMLCanvasElement[][][] = []; private halo: HTMLCanvasElement[] = []; /** Ticks since something stirred in the ashes. */ private stir = 999;
  /** What such a fire does to somebody beside it. */
  private warmed(w: World, a: Actor): readonly [number, number] | null { const [k, side] = this.rules(w).hearths.warms(a.x, (a.at ?? 0) + a.y); return k > 0 ? [Math.min(1, k * 1.6) * side, k] : null; }
  /** Driftwood in a ring of stones. As long as it is cold it is no more than that; then flames stand in it, first red and small, and everything around it that is there takes on their light. */
  protected hearths(w: World, c: CanvasRenderingContext2D) {
    const q = this.rules(w).hearths, b = this.box('hearth'); if (!q.all.length) return; if (!this.burning.length) { this.burning = [BLOOD, undefined].map(of => flames(this.v, FLAMES, of)); this.halo = [.88, 1, 1.12].map(k => haloOf(Math.round(118 * k))); }
    for (const [i, f] of q.all.entries()) {
      const x = Math.round(f.x * CELL - w.cam), y = FEET - f.y * CELL + 3, t = q.lit[i]; if (x < -150 || x > W + 150 || y + this.up < -40 || y + this.up > H + 150) continue; const near = x > -60 && x < W + 60;
      if (t >= 0) { const s = this.halo[Math.round(1 + Math.sin(this.time / 5 + i) * .6 + Math.sin(this.time / 2.3 + i * 2) * .6)], k = Math.min(1, t / 20); c.save(); c.globalCompositeOperation = 'color-dodge'; c.globalAlpha = k; c.drawImage(s, x - (s.width >> 1), y - 24 - (s.height >> 1)); c.restore(); }
      if (!near) continue; const red = t < 44 ? 0 : 1, at = (n: number, dx: number, dy: number, late: number) => { const im = licks(this.burning[red][n], this.time + late); c.drawImage(im, x + dx - (im.width >> 1), y - dy - im.height + 1); };
      if (t >= 0) at(t < 10 ? 1 : t < 22 ? 2 : 3, 0, 8, 0); this.put(c, 'hearth', x - (b[2] >> 1), y - b[3] + 1); if (t >= 0) { at(1, -3, 5, 31); if (t > 6) at(0, 11, 4, 13); if (t > 14) at(0, -15, 4, 47); }
      else if (this.stir < 200 && q.at === i) { const g = this.v.ink; for (let n = 0; n < Math.min(16, this.stir / 3); n++) if (grain(n * 2.3, Math.floor(this.time / 6 + n) * .7) > .4) g.dot(x - 9 + grain(n * 3.1, 2) * 16, y - 6 - grain(1.7, n * 2.2) * 12, g.color(n % 3 ? '#d8262c' : '#ff7a52')); g.flush(c); }
    }
  }
  /** The key for it, over the wood: always by a cold one, and by one that burns until he has sat down a few times. */
  protected kindles(w: World): { keys: readonly string[]; now: boolean } | null { const q = this.rules(w).hearths, i = q.near(w); return i >= 0 && (q.lit[i] < 0 || this.sat < 3) ? { keys: ['up'], now: true } : null; }
  private sat = 0;
  /** Sparks go up out of them, and now and then one of them flies far. */
  /** Where the drops come down, and in how many ticks. */ private drips: [number, number, number][] = [];
  private sparks(w: World) { this.stir++; this.drips = this.drips.filter(d => { if (--d[2]) return true; for (let k = 0; k < 3; k++) this.v.bit(d[0] + (k - 1) * 2, d[1] - 2, (k - 1) * .5 + (Math.random() - .5) * .3, -.7 - Math.random() * .5, 14, k % 2 ? '#e8323c' : '#7a0f1a', .12); return false; }); const q = this.rules(w).hearths, v = this.v; if (q.sat === 1) this.sat++; for (const [i, f] of q.all.entries()) if (q.lit[i] >= 0 && Math.abs(f.x * CELL - w.cam - W / 2) < W / 2 + 40 && this.time % 6 === i % 6) v.bit(f.x * CELL + (Math.random() - .5) * 26, FEET - f.y * CELL - 18 - Math.random() * 26, (Math.random() - .5) * .5, -.5 - Math.random() * .8, 44 + Math.random() * 46, q.lit[i] < 60 && Math.random() < .5 ? '#ff5a48' : SPARKS[Math.floor(Math.random() * SPARKS.length)], -.004); }
  /** What lies hidden: a float of glass with a small flame in it. */
  /** A word he has not given yet: three floats of glass on one cord, and in each of them a flame of its own. */
  private words(w: World, c: CanvasRenderingContext2D) {
    const t = this.rules(w).trove; if (t) for (const [i, q] of t.all.entries()) if (q.what === 'word' && t.got[i] < 0) { this.v.wisps.rises(w, q.x * CELL - w.cam, FEET - q.y * CELL - 22, q.x); const X = Math.round(q.x * CELL - w.cam), Y = FEET - Math.round(q.y * CELL); c.fillStyle = '#5d4c34'; for (const [x0, y0, x1, y1] of [[-1, 40, 0, 58], [-13, 21, -1, 50], [12, 24, 0, 52]]) for (let r = 0; r <= y1 - y0; r++) { const u = r / (y1 - y0); c.fillRect(X + Math.round(x0 + (x1 - x0) * u * u + Math.sin(this.time / 40) * (1 - u)), Y - y0 - r, 1, 1); }
      for (const [n, [dx, dy]] of ([[-13, 16], [12, 19], [-1, 34]] as const).entries()) { const [x, y, a, b, ax, ay] = this.v.frames.oath[`glass${Math.floor(this.time / 8 + n * 5) % 6 ? 0 : 1}`] as number[], o = Math.round(Math.sin(this.time / 34 + n * 2.1) * 2); c.drawImage(this.v.img.oath, x, y, a, b, X + dx - ax, Y - dy - ay + o, a, b); } }
  }
  protected stars(w: World, c: CanvasRenderingContext2D) { this.words(w, c);  const found = this.rules(w).found; for (const [i, s] of this.lay.stars.entries()) if (found[i] < 0) { this.v.wisps.rises(w, s.x - w.cam, FEET - s.y - 22, s.x); const [x, y, a, b, ax, ay] = this.v.frames.oath[`glass${Math.floor(this.time / 9 + i * 3) % 7 ? 0 : 1}`] as number[], sway = Math.round(Math.sin(this.time / 38 + i) * 2); c.drawImage(this.v.img.oath, x, y, a, b, Math.round(s.x - w.cam) - ax + sway, FEET - s.y - 24 - ay + Math.round(Math.sin(this.time / 22 + i) * 2), a, b); } }
  /** A candle burns, dot by dot, never twice the same, with a little light around it. */
  protected flame(c: CanvasRenderingContext2D, x: number, y: number, n: number) {
    const i = this.v.ink, t = this.time, k = grain(t * .11 + n * 7, n * 3), high = 5 + Math.round(k * 4), lean = Math.round((grain(n * 5, t * .07) - .5) * 3); for (const [r, a] of [[13, .1], [8, .13]] as const) { c.globalAlpha = a; c.fillStyle = '#ff9a3c'; const q = r + (k > .55 ? 1 : 0); for (let v = -q; v <= q; v++) { const u = Math.round(Math.sqrt(q * q - v * v)); c.fillRect(Math.round(x) - u, Math.round(y) - 3 + v, u * 2 + 1, 1); } } c.globalAlpha = 1;
    for (let v = 0; v < high; v++) { const f = v / high, wide = v === 0 ? 0 : f < .55 ? 1 : 0, off = Math.round(lean * f * f); for (let u = -wide; u <= wide; u++) i.dot(x + u + off, y - v, i.color(v === 0 ? '#7fa9e0' : u ? '#ff8a2a' : f < .6 ? '#fff4c0' : f < .85 ? '#ffc65c' : '#ff8a2a')); } i.flush(c);
  }

  /* ---------- the water ---------- */
  /** Whether there is water under that point of the street, and not stone. */
  wet(w: World, x: number, y: number) { return this.rules(w).sea(x) > FEET - y + 4 || this.lay.pools.some(p => Math.abs(FEET - y - p.y * CELL) < 8 && x > p.x0 * CELL && x < p.x1 * CELL); }
  /** The still water, if it is in the picture: from where to where, and how high it stands in the street. `sky`: how the backdrop lies in it, how much smaller and from which row up. What is far away stands on its head under its own horizon, what is near under its own feet. */
  pool(w: World): Pool | null {
    for (const [i, p] of this.lay.pools.entries()) { const x0 = Math.max(0, Math.round(p.x0 * CELL - w.cam)), x1 = Math.min(W, Math.round(p.x1 * CELL - w.cam)), y = FEET - p.y * CELL, high = H - y - this.up; if (x1 <= x0 || high <= 0 || high >= DEEP) continue; const [far, by, dark] = this.lay.lying![i]; const at = (n: number) => Math.round(n * CELL - w.cam); return { x0, x1, parts: [[x0, x1]], ends: [at(p.x0), at(p.x1) - SIDE - 1], y, high, dark, sky: far ? [by, 2 * far - y - this.up] as const : [1, y + this.up] as const }; } return null;
  }
  /** Its skin: a broken line of light, and short glints that wander. It stands over the soles of whoever walks in it. */
  protected skin(w: World) {
    const p = this.pool(w); if (!p) return; const c = this.v.g, t = this.time, X = Math.round(w.cam); c.fillStyle = this.tint.skin[0]; for (const [a, b] of p.parts) c.fillRect(a, p.y - 1, b - a, 2);
    for (const [a, b] of p.parts) for (let x = a; x < b; x++) { const k = grain((x + X) * .07 + t * .01, t * .017); c.fillStyle = k > .56 ? this.tint.skin[1] : k > .42 ? this.tint.skin[2] : this.tint.skin[3]; c.fillRect(x, p.y - 1, 1, 1); for (const [n, d, s] of GLINT) if (n < p.high && grain((x + X) * d + t * s, n * 1.7 + t * .006) > .7) { c.fillStyle = n < 12 ? this.tint.skin[4] : this.tint.skin[5]; c.fillRect(x, p.y + n, 1, 1); } }
    // at its two ends the stones of the bank stand in it
    for (const x of p.ends) { c.save(); c.beginPath(); c.rect(x, p.y - STEP, SIDE + 1, p.high + STEP); c.clip(); this.stones(w, (im, u, v) => c.drawImage(im, u, v, im.width, im.height)); c.restore(); }
  }
  /** The sea in the gaps. `front`: over whoever goes under. */
  protected water(w: World, front: boolean) {
    const c = this.v.g, y = FEET - this.lay.sea, t = this.time, [deep, veil, crest, skin, near, far] = this.tint.sea; for (const [a, b] of this.lay.gaps) { const x0 = Math.round(a * CELL - w.cam), x1 = Math.round(b * CELL - w.cam); if (x1 < 0 || x0 > W) continue;
      if (!front) { c.fillStyle = deep; c.fillRect(x0, y, x1 - x0, 120); continue; } c.fillStyle = veil; c.fillRect(x0, y + 1, x1 - x0, 120); this.fathoms(c, Math.max(0, x0), Math.min(W, x1), y, Math.round(w.cam)); for (let x = x0; x < x1; x++) { const X = x + Math.round(w.cam), k = grain(X * .09 + t * .012, t * .02), up = k > .6 ? 1 : 0; c.fillStyle = k > .52 ? crest : skin; c.fillRect(x, y - up, 1, 1); if (grain(X * .13 - t * .01, 7 + t * .008) > .63) { c.fillStyle = near; c.fillRect(x, y + 5, 1, 1); } if (grain(X * .1 + t * .006, 3 + t * .006) > .66) { c.fillStyle = far; c.fillRect(x, y + 11, 1, 1); } } }
  }
  /** The deeper, the darker, step by step, down to the black in the stone beside it: so no gap ends like a pane of glass. The steps are torn a little, and wander. */
  protected fathoms(c: CanvasRenderingContext2D, x0: number, x1: number, y: number, cam: number) {
    c.globalAlpha = .3; c.fillStyle = this.tint.dark; for (const d of FATHOMS) { let from = x0, was = -1; for (let x = x0; x <= x1; x++) { const up = x === x1 ? -2 : Math.floor(grain((x + cam) * .045 + d * 3 + this.time * .004, d) * 5); if (up === was) continue; if (was >= 0) c.fillRect(from, y + d - was, x - from, 120); from = x; was = up; } } c.globalAlpha = 1;
  }
  /** What runs along the ground when the bell strikes it: a crest to either side, and nothing in between. */
  wave(x: number, y: number, r: number, k: number) {
    const i = this.v.ink, c = i.tones.sea; for (const s of [-1, 1]) for (let u = 0; u < 22; u++) { const at = x + s * (r - u); if (r - u < 0 || at < -4 || at > W + 4) continue; const up = Math.floor(Math.max(0, grain(at * .4, r * .2) * .7 + (1 - Math.abs(u - 5) / 17) * .8 - .45) * 22 * k); for (let v = 0; v <= up; v++) i.dot(at, y + 1 - v, c[v === up ? 0 : v > up * .55 ? 1 : 2]); i.dot(at, y + 2, c[3]); }
  }
  /** It is dark for a moment when the water has him. */
  light(w: World) { const f = this.rules(w).fell; if (f < 0) return; const c = this.v.g, k = f < DARK.in ? f / DARK.in : 1 - (f - DARK.in) / DARK.out; c.globalAlpha = Math.round(Math.max(0, Math.min(1, k)) * 6) / 6; c.fillStyle = '#02040a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
}
/** How large the flames of a fire by the way are, in dots, and what flies up out of them. */
const FLAMES = ['fire1', 'fire3', 'fire4', 'fire5'] as const, SPARKS = ['#ffd27a', '#ff9a3c', '#f58a2c', '#c44a1c'] as const;
/** The light of a fire on what stands around it: in steps, uneven like stone. It only makes brighter what is there, so that nothing hangs in the air. */
export const haloOf = (r: number): HTMLCanvasElement => { const g = sheet(r * 2, r * 2), d = g.createImageData(r * 2, r * 2); for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const k = 1 - Math.hypot(x - r, (y - r) * 1.15) / r + (grain(Math.floor(x / 3) * 1.7, Math.floor(y / 2) * 2.3) - .5) * .13, s = Math.ceil(Math.max(0, k) * 6) / 6; if (s > 0) d.data.set([Math.round(158 * s ** .7), Math.round(98 * s ** .8), Math.round(34 * s), 255], (y * r * 2 + x) * 4); } g.putImageData(d, 0, 0); return g.canvas as HTMLCanvasElement; };
/** Rotten wood: when its corner goes, and how much of it that is. */
const CHIPS = 6, CHIP = 13;
/** On still water: in which row under its skin, how long, and how fast they wander. */
const GLINT = [[4, .1, .012], [9, .08, -.009], [17, .06, .008], [28, .05, -.006], [42, .04, .005]] as const;
/** What runs out of somebody. */
export const GORE = ['#7d1420', '#b3202c', '#4a0d16'];
