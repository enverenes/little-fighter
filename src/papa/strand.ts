// The sea has gone out, as far as anybody can see. What it looks like: a bed of sand under the last light, everything that has gone down there, and the wave. The rules are in ebb.ts.
import { BIRD, BOAT, CHAIN, KEPT, LEFT, MAST, SEEN, SHORE, SPOTS, WAY, type Ebb as Rules } from './ebb';
import { Marks } from './furrows';
import { shed } from './glow';
import { FINE, grain, laid, LONG } from './ink';
import type { Who } from './moves';
import type { Look } from './stretch';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

const W = 640, H = 360, TOP = STREET.top, LINE = 222, half = (n: number) => Math.round(n * FINE) / FINE;
/** Where the sky ends in the painting, and where the sun has gone down, both in units. */
const EDGE = 143, SUN = 565;
/** Who has lost it, and who stands there with them. */
const WITH: Record<string, readonly [own: string, at: number, who: Who, pic: string, dx: number, face: 1 | -1]> = { mender: ['nc0', -152, 'searcher', 'xa16', 58, -1], collector: ['xf2', -190, 'wife', 'wb9', 100, 1], veyra: ['yc1', -114, 'boy', 'ba1', 34, -1], sevrin: ['sd0', -112, 'boy', 'ba1', 118, -1] };
/** From the darkest dot of a drawing to the lightest, once it is nothing but light. */
const GOLD = [[58, 30, 34], [122, 66, 44], [190, 116, 62], [240, 176, 98], [255, 222, 154], [255, 246, 214]] as const;
/** The same for whoever is under water. */
const DARK = [[6, 9, 24], [8, 13, 34], [11, 19, 48], [17, 31, 74], [36, 62, 124], [112, 146, 206]] as const;
const ITEM = { mender: 'boat1', collector: 'conch', veyra: 'quills', sevrin: 'mould' } as const;
const FOAM = ['#ffffff', '#dfe9fb', '#a9bfe6', '#7c8cb0'], DEEP = ['#282e4d', '#222743', '#1b2037', '#0f1a3a'];
/** The ship they run through: where, and which of the drawings. */
export const SHIP: readonly (readonly [name: string, x: number, flip: boolean])[] = [['rib1', 5460, false], ['rib3', 5550, true], ['rib2', 5635, false], ['rib4', 5730, true], ['rib1', 5825, false], ['rib2', 5915, true], ['rib3', 5995, false]];
/** What else lies around at the back. Nobody has kept this place for ever: the last one before him still reaches for the light. */
export const LIES: readonly (readonly [name: string, x: number, z: number])[] = [['hook', 300, -4], ['anchor', 1186, 3], ['stubs', 760, -6], ['skull', 1641, -8], ['bones', 2205, -8], ['mt', 540, -8], ['m2', 2752, -9], ['skiff', 4080, -7], ['mt', 4200, -9], ['chest', 4600, -7], ['hull', 5320, -9], ['kegs', 5520, -6], ['chest', 5850, -5], ['kegs', 6230, -7], ['m2', 6520, -9], ['boat1', 6620, -6], ['stubs', 6980, -6], ['mt', 7150, -9], ['hull', 7460, -9], ['heap', 7600, -5], ['skiff', 7830, -6], ['stubs', 8050, -5]];
/** Where one of them comes up out of the sand right before one's eyes, and where a gull sits on the fingers of the last one: dots from the left, and from the top of the picture. */
const GRASP = 1310, PERCH = { x: BIRD, y: 25 } as const;
/** The last light comes from behind and almost along the ground: so long is a shadow for everything that stands up straight, and how dark it is from its foot to its end. */
const CAST = { long: .52, most: 92, dark: '#0f0b22', a: .5, ends: [[.55, 1], [.8, .6], [1, .3]] } as const;
/** What has stood here for years has sand around its foot. */
const BANK = ['#6f566d', '#4a3d5c', '#382f52', '#2a2444'] as const;
/** Behind the crest the wave falls off again: how long and how high that back is, and in how many drawings. */
const BACK = { w: 290, h: 128, n: 4 } as const;
interface Sheet { can: HTMLCanvasElement; g: CanvasRenderingContext2D; /** How often it was asked for, when last, when this round began, and where the front was then. */ n: number; last: number; t: number; x: number }
/** A gull that sits, and how its wings go. */
const SITS = ['..ww.....', 'oowwl....', '..wwwg...', '..wwgggk.', '...wggkkk', '....b....'] as const, PLUME = { w: '#e6d3cf', l: '#ffe2ae', g: '#94809a', k: '#2c2340', o: '#d98a40', b: '#a86a44' } as const, WINGS = [[-1, -3, -4, -5, -5, -5, -4], [0, -1, -2, -2, -2, -1, -1], [0, 1, 2, 3, 4, 4, 5], [-1, -1, -1, 0, 0, 1, 2]] as const;
interface Gull { x: number; y: number; vx: number; vy: number; at: number }

export class Ebb implements Look {
  private gulls: Gull[] = []; private at = -99; private hit = -999; private thanks = -999; private over0 = -999; private front = -999;
  private marks = new Marks(this.v);
  constructor(private v: View) {}
  fresh() { this.marks.fresh(); this.backs(); this.sheets.clear(); this.gulls = Array.from({ length: 15 }, (_, i) => ({ x: 380 + i * 31 + grain(i, 3) * 40, y: LINE - 6 - grain(i, 8) * 26, vx: 0, vy: 0, at: i * 7 })); this.hit = this.thanks = this.over0 = this.front = -999; }
  private e(w: World) { return w.stretch as Rules; }
  /** Is the sea so near that one sees it break? */
  private comes(e: Rules) { return e.part === 'run' || e.part === 'boat' || e.part === 'under' || e.part === 'crown' && e.crown!.half; }
  private sheets = new Map<string, Sheet>();
  /** Water is drawn anew a few times a second and not at every tick, as somebody would who draws it by hand: whole every `on` pictures, or, `cut`, one strip of it in each, so that no picture takes longer than the others. */
  private sheet(key: string, w: number, h: number, on: number, x: number, draw: (x0: number, x1: number, t: number) => void, cut = false): Sheet {
    const now = this.v.time; let q = this.sheets.get(key); const fresh = !q || now - q.last > 12 || now < q.last; if (!q) { const can = document.createElement('canvas'); can.width = Math.ceil(w * FINE); can.height = Math.ceil(h * FINE); const g = can.getContext('2d')!; g.setTransform(FINE, 0, 0, FINE, 0, 0); g.imageSmoothingEnabled = false; this.sheets.set(key, q = { can, g, n: cut ? 0 : this.sheets.size % on, last: now, t: now, x }); }
    const part = q.n++ % on; q.last = now; if (part === 0 || fresh) { q.t = now; q.x = x; } const [x0, x1] = fresh || !cut ? [0, w] : [Math.floor(part * w / on), Math.floor((part + 1) * w / on)]; if (fresh || cut || part === 0) { q.g.clearRect(x0, 0, x1 - x0, h); draw(x0, x1, q.t); this.v.ink.flush(q.g); } return q;
  }
  /** The back of the wave, in dots: foam on its ridge, veins of foam running down with it. */
  private backs(): HTMLCanvasElement {
    const old = this.gilded.get('back'); if (old) return old; const o = document.createElement('canvas'), wd = BACK.w * FINE, ht = BACK.h * FINE; o.width = wd; o.height = ht * BACK.n; const g = o.getContext('2d')!, d = g.createImageData(wd, ht * BACK.n), px = new Uint32Array(d.data.buffer), i = this.v.ink, tones = DEEP.map(q => i.color(q)), pale = FOAM.map(q => i.color(q)), mid = i.color('#3b446b'), dark = i.color('#0b1330');
    for (let f = 0; f < BACK.n; f++) for (let x = 0; x < wd; x++) {
      const u = (wd - x) / FINE, top = 116 / (1 + (u / 74) ** 1.7) * Math.min(1, (BACK.w - u) / 60 + .1) + (grain(x * .045, f * 1.7) - .3) * 11 + grain(x * .19 + f * 5, 9) * 4, y0 = Math.max(0, Math.round(ht - top * FINE)); for (let y = y0; y < ht; y++) {
        const k = (y - y0) / FINE, vein = grain(x * .03 + k * .035 + f * .8, k * .16 - u * .012 + 7), fine = grain(x * .37, y * .41 + f * 9), c = k < 1 ? (fine > .25 ? pale[0] : pale[1]) : k < 3.5 ? (fine > .3 + k * .09 ? pale[1] : pale[3]) : k < 8 && fine > .4 + k * .05 ? pale[k < 5 ? 2 : 3] : Math.abs(vein - .5) < .016 && fine > .35 ? pale[k < 40 ? 2 : 3] : Math.abs(vein - .5) < .045 ? mid : vein < .3 ? dark : tones[Math.min(3, Math.floor(k / 30 + fine * .5))];
        px[(f * ht + y) * wd + x] = c;
      }
    } g.putImageData(d, 0, 0); this.gilded.set('back', o); return o;
  }
  private gilded = new Map<string, HTMLCanvasElement>();
  /** Somebody as light: every dot of the drawing on the ramp above. */
  private gild(who: Who, pic: string, ramp: readonly (readonly [number, number, number])[] = GOLD): HTMLCanvasElement | null {
    const key = who + pic + (ramp === GOLD ? '' : 'dark'), old = this.gilded.get(key), f = this.v.frames[who]?.[pic], im = this.v.img[who]; if (old) return old; if (!f || !im?.complete || !im.width) return null; const o = document.createElement('canvas'); o.width = f[2]; o.height = f[3]; const g = o.getContext('2d')!; g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); const d = g.getImageData(0, 0, f[2], f[3]), p = d.data;
    for (let i = 0; i < p.length; i += 4) { if (p[i + 3] < 128) { p[i + 3] = 0; continue; } const c = ramp[Math.min(5, Math.floor((p[i] * .3 + p[i + 1] * .55 + p[i + 2] * .15) / 30) + 1)]; p[i] = c[0]; p[i + 1] = c[1]; p[i + 2] = c[2]; p[i + 3] = 255; } g.putImageData(d, 0, 0); this.gilded.set(key, o); return o;
  }
  /** One of its own pieces, its foot at x, y. */
  private put(name: string, x: number, y: number, flip = false) { const f = this.v.frames.ebb?.[name], c = this.v.g; if (!f || x < -f[2] / FINE || x > W + f[2] / FINE) return; c.save(); c.translate(half(x), half(y)); if (flip) c.scale(-1, 1); c.drawImage(this.v.img.ebb, f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); c.restore(); }

  tick(w: World) {
    const e = this.e(w), v = this.v, t = v.time; for (const g of this.gulls) if (g.vx || g.vy) { g.x += g.vx; g.y += g.vy; g.vy = Math.max(-1.5, g.vy - .012); } this.front = e.front;
    if (e.part === 'calm' && t % 9 === 0) v.bit(w.cam + Math.random() * W, TOP + Math.random() * 70, 1.4 + Math.random(), -.02, 60, '#8d6f7c', 0); // sand that the wind takes along
    if (e.crown) this.marks.tick(w, e.crown); if (e.part !== 'under' && this.comes(e)) { const x = e.front, near = x > w.cam - 60; if (near) for (let i = 0; i < 5; i++) v.bit(x - 20 + Math.random() * 40, TOP - 40 + Math.random() * 116, 1.5 + Math.random() * 3.4, -1.6 - Math.random() * 1.8, 26 + Math.random() * 20, FOAM[i % 3], .14); if (w.hero.move === 'run' && w.hero.y <= 0 && t % 3 === 0 && e.wet(w.hero.x, w.hero.z)) v.spray(w.hero.x - 6, TOP + w.hero.z - 2, 3, [FOAM[2], FOAM[3], '#ffd9a0'], -1, TOP + w.hero.z); }
    for (const q of e.left) if (q.home > 0 && q.home < 60 && q.home % 16 === 2) v.flares.add('ripple', q.x, TOP + q.z, 2, 'tide');
  }
  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v, y = TOP + b.z, he = this.e(w).crown; if (he) this.marks.react(b, w, he); if (b.what === 'splash') { v.spray(b.x, y - 1, 9, [FOAM[1], FOAM[2], '#ffd9a0'], 0, y); v.flares.add('ripple', b.x, y, 1, 'amber'); }
    if (b.what === 'gulls') for (const [i, g] of this.gulls.entries()) { g.vx = 1.1 + grain(i, 5) * 1.3; g.vy = -.35 - grain(i, 6) * .5; } if (b.what === 'home') { v.spray(b.x, y, 12, [FOAM[1], FOAM[2], FOAM[3]], 0, y); }
    if (b.what === 'trip') { v.spray(b.x, y - 3, 8, ['#c9a08a', '#7a6276', '#4a3f62'], b.n > 1 ? 1 : .6, y); v.flares.add('hit', b.x, y - 6, 1, 'iron'); }
    if (b.what === 'mast') { for (let i = -4; i <= 4; i++) v.spray(b.x + i * 13, y, 5, ['#c9a08a', '#7a6276', '#ffd9a4'], 0, y); v.flares.add('crush', b.x, y - 4, 3, 'cold'); }
    if (b.what === 'foam') { this.hit = v.time; if (b.n > 1) this.thanks = v.time; v.spray(b.x, y - 10, 34, [...FOAM], 3, y); v.flares.add('crush', b.x, y - 16, 3, 'tide'); } if (b.what === 'hand') { v.glimmer(b.x - w.cam, y - 20, 50, .8); v.flares.add('glint', b.x - 8, y - 22, 2, 'amber'); } if (b.what === 'over') this.over0 = v.time;
  }

  /* ---------- far away ---------- */
  /** The sun has gone down behind everybody, and it still draws a line around the side that is turned to it. */
  hung() { return [{ x: SUN, color: '#ff9e62', reach: 1400, power: .8 }]; }
  far(w: World, pan: number) {
    const e = this.e(w), c = this.v.g, i = this.v.ink, t = this.v.time; if (e.part === 'after' || e.part === 'under' && e.t > 9) { c.drawImage(this.v.img['sea-far'], pan, 0, 1080, 225); return; }
    this.flock(); const k = e.near; if (k <= 0) return; const run = e.part === 'crown' ? 0 : e.part === 'run' ? Math.max(0, Math.min(1, (w.hero.x - SHORE.from) / (SHORE.boat - SHORE.from))) : 1, to = EDGE + 2 + run * (LINE - EDGE - 6), high = 2 + k * 7 + run * 24;
    for (let y = EDGE - Math.round(high - 4 * run); y < to - 3 - run * 5; y++) { const d = (y - EDGE) / 79; c.fillStyle = y < EDGE - high * .5 ? '#384066' : y < EDGE ? '#2b3152' : DEEP[Math.min(3, Math.floor(d * 4))]; c.fillRect(0, y, W, 1); } // the water that has already come back
    const Y0 = 90, sh = this.sheet('far', W, LINE + 8 - Y0, 5, 0, (x0, x1, t) => {
      const swell = (x: number) => Math.sin(x * .023 + t * .011) * 3.2 + Math.sin(x * .061 - t * .017) * 2.1 + Math.sin(x * .143 + t * .03) * 1.1; for (let x = x0; x < x1; x++) {
        const n = grain(Math.floor(x / 3), 7) * 3 + grain(x * .7 + Math.floor(t / 5), 3) * 3 + swell(x), top = EDGE - high + n * (.25 + run * .9) - 1; for (let y = top + 3 + run * 5; y < EDGE + 4; y++) { const col = Math.floor(x * 1.3), g = grain(col * 1.7, (y - top) * .16 - t / 26 + grain(col, 5) * 9), low = (y - top) / 26; if (g > .8 + low * .12) i.dot(x, y - Y0, i.color(g > .9 + low * .06 ? FOAM[2] : '#58658d')); else if (g < .2) i.dot(x, y - Y0, i.color('#1e223d')); }
        for (let j = 0; j < 2 + run * 5; j++) if (j < 1 || grain(x * 2, j * 3 + (t >> 2)) > .3 + j * .11) i.dot(x, top + j - Y0, i.color(j < 1 ? '#fff6e2' : j < 3 ? FOAM[1] : FOAM[2])); const tongue = swell(x * 1.7 + 90) * (.5 + run * 1.6), low = to + tongue + (grain(Math.floor(x / 4), 11) - .5) * 3; for (let y = to - 4 - run * 6; y < low - 2; y++) i.dot(x, y - Y0, i.color(DEEP[Math.max(0, Math.min(3, Math.floor((y - EDGE) / 20)))])); for (let j = -2; j < 1.5; j++) if (grain(x * 1.7, j * 5 + (t >> 2)) > .25) i.dot(x, low + j - Y0, i.color(j > .5 ? '#fff6e2' : FOAM[1]));
      }
      for (let k = 0; k < 8; k++) { const y0 = EDGE + 9 + (k / 7) ** 1.25 * (to - EDGE - 16); if (to - EDGE < 22) break; for (let u = x0; u < x1; u++) { const y = y0 + Math.sin(u * (.07 - k * .004) + k * 2.3 + t * .04) * (.7 + k * .28) + Math.sin(u * .17 + k * 5) * .5, g = grain(u * (.075 - k * .004) + k * 9 + t * .01, k * 4.1 + t * .005); if (g < .46 || y > to - 4) continue; i.dot(u, y - Y0, i.color(g > .82 ? FOAM[1] : g > .7 ? FOAM[3] : '#434e74')); if (g > .9) i.dot(u, y + 1 - Y0, i.color(FOAM[3])); for (let j = 1; j < 2 + k * .16; j++) if (grain(u * .4, j * 3 + k) > .34) i.dot(u, y + j - Y0, i.color('#171b32')); } }
      for (let n = 0; n < 90; n++) { const y = EDGE + 1 + grain(n, 4) * (to - EDGE - 2), x = ((grain(n, 9) * 900 + t * (.2 + (y - EDGE) * .02) + pan) % (W + 40) + W + 40) % (W + 40) - 20, sun = Math.abs(x - SUN - pan) < 30 + (y - EDGE); if (y >= to) continue; const l = 2 + (y - EDGE) * .16; for (let j = 0; j < l; j++) if (x + j >= x0 && x + j < x1) i.dot(x + j, y - Y0, i.color(sun ? '#ffcf8a' : n % 3 ? '#434e74' : FOAM[2])); }
    }, true); c.drawImage(sh.can, 0, Y0, W, LINE + 8 - Y0);
    const x = e.front - w.cam; if (x > 40) { for (let y = Math.round(to) - 2; y < LINE; y++) { const a = Math.min(W + 4, x - 40 - (LINE - y) * 2.6 + Math.sin(y * .5 + t * .07) * 4 + (grain(y * .7, Math.floor(t / 5)) - .5) * 14); if (a <= 0) continue; c.fillStyle = DEEP[y < LINE - 40 ? 2 : y < LINE - 14 ? 1 : 0]; c.fillRect(0, y, half(a), 1); for (let k = 0; k < 9; k++) if (grain(k * .9 + (t >> 2), y * 1.3) > .2 + k * .08) i.dot(a - k, y, i.color(k < 3 ? '#ffffff' : FOAM[2])); if (y % 5 === 0) for (let u = 0; u < a - 10; u++) if (grain(u * .06 + y, t * .01 + y * .3) > .66) i.dot(u, y + Math.sin(u * .11 + y) * .8, i.color(y % 2 ? FOAM[2] : '#4c587f')); } i.flush(c); }
  }
  /** The one that has sat down on a bony finger. When somebody comes it opens its wings, lets itself fall and is off over the sand, smaller and smaller. */
  private gull(e: Rules, cam: number) {
    const i = this.v.ink, u = e.bird, x0 = PERCH.x - cam, dot = (x: number, y: number, c: string) => i.dot(x, y, i.color(c)); if (x0 < -260 || x0 > W + 60 || u > 170) return;
    if (u < 9) { const looks = this.v.time % 190 < 24 ? 1 : 0, y = PERCH.y - 6; for (const [n, row] of SITS.entries()) for (const [k, ch] of [...row].entries()) if (ch !== '.') dot(x0 - 4 + (n < 2 ? k + looks : k), y + n, PLUME[ch as keyof typeof PLUME]); if (u > 3) for (let k = 1; k < 7; k++) for (const f of [-1, 1]) dot(x0 + f * k, y + 2 - Math.round(k * .9), k < 5 ? PLUME.w : PLUME.k); i.flush(this.v.g); return; }
    const k = u - 9, x = x0 + k * 1.15 + k * k * .006, y = PERCH.y - 4 + Math.sin(Math.min(1, k / 34) * Math.PI) * 13 - k * .02 + k * k * .0022, far = k > 90 ? 2 : k > 40 ? 1 : 0, wing = WINGS[k < 12 ? 2 : Math.floor(k / 5) % 4], long = [7, 5, 3][far]; for (let n = 1; n <= long; n++) { const lift = Math.round(wing[Math.min(6, Math.floor(n * 7 / long) - 1)] * long / 7); for (const f of [-1, 1]) dot(x + f * n, y + lift, n > long - 2 && far < 2 ? PLUME.k : f > 0 ? PLUME.w : PLUME.g); } dot(x, y, PLUME.w); if (far < 2) { dot(x + 1, y, PLUME.w); dot(x + 2, y, PLUME.w); dot(x + 3, y, PLUME.o); dot(x - 1, y + 1, PLUME.g); dot(x, y + 1, PLUME.g); } i.flush(this.v.g);
  }
  /** Birds: first they stand far out on the sand, then all of them go at once. */
  private flock() {
    const i = this.v.ink, t = this.v.time, white = i.color('#f4e6dc'), grey = i.color('#b79aa4'); for (const g of this.gulls) { const x = g.x + this.v.pan * .9, y = g.y; if (x < -8 || x > W + 8 || y < -8) continue; if (!g.vx) { const pecks = (t + g.at * 13) % 260 < 26 ? 1 : 0; i.dot(x, y, white); i.dot(x + 1, y, grey); i.dot(x - 1, y - 1 + pecks, white); continue; }
      const f = Math.floor((t + g.at) / 5) % 4, up = [-1.5, -.5, 1, -.5][f]; for (let k = 1; k <= 3; k++) { const q = k / 3; i.dot(x - k, y + up * q, k < 3 ? white : grey); i.dot(x + k, y + up * q, k < 3 ? white : grey); } i.dot(x, y, white); } i.flush(this.v.g);
  }

  /* ---------- the ground ---------- */
  street(w: World, line: number) {
    const e = this.e(w), c = this.v.g; if (e.part === 'after' || e.part === 'under' && e.t > 9) { c.drawImage(this.v.img['sea-floor'], this.v.pan, 225, 1080, H - 225); this.calm(w); return true; }
    const im = this.v.img['ebb-floor'], cam = w.cam; for (const x of laid(cam)) c.drawImage(im, half(x), line, LONG, H - line);
    const i = this.v.ink, t = this.v.time, x0 = SUN + this.v.pan; for (let n = 0; n < 130; n++) { const y = line + 1 + grain(n, 5) ** 1.4 * 118, wide = 14 + (y - line) * .55, x = x0 + (grain(n, 13) - .5) * 2 * wide - ((cam * .9) % 7) * .1, k = grain(n * 3.1, Math.floor(t / 6) * .37); if (k < .45) continue; const l = 1.5 + grain(n, 21) * 6; for (let j = 0; j < l; j++) i.dot(x + j, y, i.color(k > .85 ? '#ffe2a8' : k > .65 ? '#e6a878' : '#a87a78')); } i.flush(c); return true;
  }
  /** Afterwards: not a wrinkle, and what light there is. */
  private calm(w: World) { const i = this.v.ink, t = this.v.time; for (let n = 0; n < 120; n++) { const y = 228 + grain(n, 5) ** 1.3 * 128, near = Math.min(1, .3 + (y - 225) / 60), x = ((n * 91.7 - w.cam * near) % 740 + 740) % 740 - 50, k = grain(t * .012 + n * 3.1, n * 7.7), l = (3 + grain(n, 8) * 22) * near; if (k < .42) continue; for (let j = 0; j < l; j++) i.dot(x + j, half(y), i.color(n % 7 === 0 ? '#7d9cc2' : n % 2 ? '#4e5e7a' : '#2b456c')); } i.flush(this.v.g); }

  under(w: World) {
    const e = this.e(w), c = this.v.g, cam = w.cam, t = this.v.time; this.at = -99; if (e.part === 'after' || e.part === 'under' && e.t > 9) return; const shakes = e.near > 0;
    for (const q of SPOTS) if (q.does === 'splash') this.pool(q.x - cam, TOP + q.z, 46, 13, q.x, shakes); for (const q of LEFT) this.pool(q.pool + 26 - cam, TOP + q.z + 2, 40, 13, q.x, shakes); for (const q of WAY) if (q.k === 'pool') this.pool(q.x + q.w / 2 - cam, TOP + (q.z0 + q.z1) / 2, q.w / 2 + 3, (q.z1 - q.z0) / 2, q.x, shakes); this.v.ink.flush(c); this.casts(w, e);
    for (const [n, [name, x, flip]] of SHIP.entries()) { this.put(name, x - cam, TOP + 4, flip); this.bank(x - cam + (flip ? 1 : -1) * 12, TOP + 3, 24, n + 5); }
    for (const [name, x, z] of LIES) this.put(name, x - cam, TOP + z, x % 20 === 0 && name !== 'boat1'); this.gull(e, cam); for (const m of WAY) if (m.k === 'mast' && !e.masts.some(q => q.x === m.x) && m.x > w.hero.x + MAST.near - 20) this.put('m2', m.x - cam, TOP - 2);
    for (const m of e.masts) { if (m.t >= MAST.wait) continue; const k = m.t / MAST.wait, sway = Math.round(Math.sin(m.t * (.5 + k)) * (1 + k * 2)); this.put('m2', m.x - cam + sway, TOP - 2); const x = m.x - cam, y = TOP + m.z, i = this.v.ink, wide = MAST.half * Math.min(1, .3 + k); for (let u = -wide; u <= wide; u++) for (let r = -5; r <= 5; r++) { const d = (u / wide) ** 2 + (r / 5.5) ** 2; if (d > 1) continue; const edge = d > .82; if (edge ? t % 8 < 4 || k < .3 : grain(u * 2, r * 3) < .35 + k * .6) i.dot(x + u, y + r, i.color(edge ? k > .6 ? '#ffb27a' : '#c98a78' : '#17142a')); } i.flush(c); }
    if (e.crown) this.marks.ground(w, e.crown); if (this.comes(e)) this.flood(w, e.front - cam); if (e.carried > 0 && w.hero.hp > 0) for (const [dx, pic] of [[-20, 'ha4'], [4, 'ha6'], [22, 'ha5']] as const) this.v.figure(c, 'hands' as Who, pic, w.hero.x - cam + dx, TOP + w.hero.z + 4 + Math.max(0, e.carried - 34) * 1.4, dx > 0 ? -1 : 1);
  }
  private low: CanvasRenderingContext2D | null = null;
  /** One shadow, row by row: it starts where something stands and runs away from where the sun has gone down, wider and wider. `up`: so high its foot is over the ground. */
  private cast(im: CanvasImageSource, f: readonly number[], x: number, y: number, flip: boolean, up = 0) {
    const g = this.low!, sun = SUN + this.v.pan, tall = f[5] / FINE * CAST.long, first = Math.round(up * CAST.long), n = Math.min(CAST.most, Math.round(tall), H - Math.round(y) - first), wd = f[2] / FINE, left = flip ? x - wd + f[4] / FINE : x - f[4] / FINE; if (left > W + 200 || left + wd < -200) return;
    for (let j = 0; j < n; j++) { const at = first + j, k = 1 + at / (y - EDGE), row = f[5] - (Math.floor(j / CAST.long) + 1) * FINE, x0 = Math.round(sun + (left - sun) * k), wide = Math.round(wd * k); if (row < 0 || x0 > W || x0 + wide < 0) continue; g.globalAlpha = CAST.ends.find(q => j / tall <= q[0])?.[1] ?? .3; if (!flip) { g.drawImage(im, f[0], f[1] + row, f[2], 1, x0, Math.round(y) + at - LINE, wide, 1); continue; } g.save(); g.translate(x0 + wide, 0); g.scale(-1, 1); g.drawImage(im, f[0], f[1] + row, f[2], 1, 0, Math.round(y) + at - LINE, wide, 1); g.restore(); }
  }
  /** Everybody's and everything's at once, so that two of them on top of each other are no darker than one. */
  private casts(w: World, e: Rules) {
    const v = this.v, cam = w.cam, g = this.low ??= (() => { const o = document.createElement('canvas'); o.width = W; o.height = H - LINE; return o.getContext('2d')!; })(); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H - LINE); const own = v.frames.ebb, im = v.img.ebb, lay = (name: string, x: number, y: number, flip = false) => { const f = own?.[name]; if (f && im) this.cast(im, f, x, y, flip); };
    for (const [name, x, flip] of SHIP) lay(name, x - cam, TOP + 4, flip); for (const [name, x, z] of LIES) lay(name, x - cam, TOP + z, x % 20 === 0 && name !== 'boat1'); for (const q of KEPT) lay(ITEM[q.of as keyof typeof ITEM], q.x - cam, TOP + (q.of === 'sevrin' ? 0 : 6)); if (e.part !== 'under') lay('skiff', SHORE.boat + 14 - cam, TOP + 40);
    for (const q of WAY) if (q.k === 'block') lay(q.pic, q.x - cam, TOP + q.z + 3, q.x % 20 === 0); else if (q.k === 'mast' && !e.masts.some(m => m.x === q.x && m.t >= MAST.wait)) lay('m2', q.x - cam, TOP - 2);
    for (const a of w.actors) { if (w.now(a).gone || v.unseen(w, a)) continue; const pic = v.shows(a, w), f = v.frames[a.who]?.[pic]; if (f) this.cast(v.leaf(a.who, f), f, a.x - cam, TOP + a.z, v.flipped(a.who, a.face), a.y); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = CAST.dark; g.fillRect(0, 0, W, H - LINE); const c = v.g; c.globalAlpha = CAST.a; c.drawImage(g.canvas, 0, LINE); c.globalAlpha = 1;
  }
  /** Sand that has gathered around a foot: its upper edge still has light, on this side it lies in its own shade. */
  private bank(x: number, y: number, wide: number, seed: number) {
    if (x < -wide - 4 || x > W + wide + 4) return; const key = 'bank' + wide + ',' + seed, old = this.gilded.get(key), h = 13; let o = old; if (!o) {
      o = document.createElement('canvas'); o.width = wide * 2; o.height = h; const g = o.getContext('2d')!; for (let i = 0; i < wide * 2; i++) { const u = (i + .5 - wide) / wide, high = Math.sqrt(Math.max(0, 1 - u * u)), top = Math.round(7 - high * (5 + grain(seed, 4) * 2) - (grain(i * .24, seed) - .5) * 2.4), end = Math.round(7 + high * 4.6 + (grain(i * .2, seed + 5) - .5) * 2); for (let r = Math.max(0, top); r < Math.min(h, end); r++) { const k = (r - top) / Math.max(1, end - top); g.fillStyle = BANK[r === top && grain(i * .5, seed + 9) > .3 ? 0 : k < .3 ? 1 : k + (grain(i * .3, r * .8 + seed) - .5) * .3 < .74 ? 2 : 3]; g.fillRect(i, r, 1, 1); } }
      this.gilded.set(key, o);
    } this.v.g.drawImage(o, half(x) - wide, Math.round(y) - 7, wide * 2, h);
  }
  /** Standing water: the evening lies in it. */
  private pool(x: number, y: number, rx: number, ry: number, seed: number, shakes: boolean) {
    if (x < -rx - 8 || x > W + rx + 8) return; const i = this.v.ink, c = this.v.g, X0 = rx + 3, Y0 = Math.ceil(ry) + 2, sh = this.sheet('pool' + seed, X0 * 2, Y0 * 2, 5, 0, () => { const t = this.v.time, sun = SUN + this.v.pan; for (let r = -ry; r <= ry; r++) {
      const q = Math.sqrt(1 - (r / ry) ** 2), l = rx * q * (.86 + grain(r * .3, seed) * .2), a = rx * q * (.86 + grain(r * .3, seed + 9) * .2), wob = shakes ? Math.round(Math.sin(r * 1.9 + t * .55) * .8) : 0, k = Math.max(0, Math.min(1, (y + r - LINE) / 130)); for (let u = -l; u <= a; u++) {
        const edge = u < -l + 1.5 || u > a - 1.5 || r <= -ry + .5 || r >= ry - .5, X = X0 + u, Y = Y0 + r; if (edge) { i.dot(X, Y, i.color(r > 0 ? '#c79a86' : '#241f3e')); continue; } const s = grain(Math.floor((u + wob * 6 + grain(Math.floor(r * 2), seed) * 40) * .07) + seed, Math.floor(r * 2) * .9), near = Math.abs(x + u - sun), ring = shakes ? Math.sin(Math.sqrt((u / 3.2) ** 2 + r * r) * 1.15 - t * .3 + grain(Math.floor(u / 9), Math.floor(r) + seed) * 1.1) : 0;
        i.dot(X, Y, i.color(near < 40 && grain(Math.floor(u * .6) + (t >> 3), r * 2) > .35 + near * .016 ? '#ffd9a0' : r < -ry + 2 ? '#171a3a' : ring > .9 && grain(Math.floor(u / 5), r + (t >> 4)) > .34 ? '#7c86a8' : ring < -.92 ? '#1f2139' : s > .8 ? '#665775' : s > .55 ? '#393e5b' : k < .5 ? '#323755' : '#282c47'));
      } } }); c.drawImage(sh.can, half(x - X0), half(y - Y0), sh.can.width / FINE, sh.can.height / FINE);
  }
  /** Where the water already is. Its edge is never straight, and what is nearer to the eye is further ahead. */
  private edge(y: number, x: number) { const t = this.v.time; return x + (y - TOP - 30) * .3 + Math.sin(y * .16 + t * .09) * 5 + (grain(Math.floor(y / 2), Math.floor(t / 5)) - .5) * 9; }
  private flood(w: World, x: number) {
    const c = this.v.g, i = this.v.ink, t = this.v.time; if (x < -70) return; for (let y = LINE; y < H; y++) { const a = Math.min(W + 4, this.edge(y, x)); if (a <= 0) continue; c.fillStyle = DEEP[Math.min(3, Math.floor((y - LINE) / 35))]; c.fillRect(0, y, half(a), 1); }
    const sh = this.sheet('flood', W, H - LINE, 3, x, () => {
      for (let y = LINE; y < H; y++) { const a = this.edge(y, x); if (a <= 0) continue; for (let k = 0; k < 26; k++) { const g = grain(k * .9 + (t >> 2), y * 1.3); if (g > .2 + k * .032) i.dot(a - k, y - LINE, i.color(k < 3 ? '#ffffff' : k < 9 ? FOAM[1] : k < 17 ? FOAM[2] : FOAM[3])); } if (grain(y, t >> 2) > .6) for (let k = 0; k < 5; k++) if (grain(k, y + t) > .5) i.dot(a + k * 1.6, y - LINE, i.color(FOAM[2])); }
      for (let k = 0; k < 13; k++) { const y0 = LINE + 3 + (k / 12) ** 1.35 * (H - LINE - 12), high = 1.4 + k * .5; for (let u = 0; u < W; u++) { const y = y0 + Math.sin(u * (.052 - k * .0024) + k * 2.1 + t * .05) * high + Math.sin(u * .13 + k * 3 + t * .08) * high * .4; if (u > this.edge(y, x) - 14) break; const g = grain(u * .05 + k * 7 + t * .012, k * 3.3 + t * .006), f = grain(u * .7, k + (t >> 3)); if (g < .34) continue; i.dot(u, y - LINE, i.color(g > .72 ? FOAM[0] : g > .6 ? FOAM[2] : '#4c587f')); if (g > .72 && f > .3) i.dot(u, y + 1 - LINE, i.color(FOAM[g > .8 && f > .5 ? 3 : 1])); for (let j = g > .72 ? 2 : 1; j < 2 + k * .22; j++) if (grain(u * .4, j * 3 + k) > .3 + j * .08) i.dot(u, y + j - LINE, i.color('#0b1330')); } }
    }); c.drawImage(sh.can, half(x - sh.x), LINE, W, H - LINE);
  }
  /** The wave itself: a wall, and in front of it one crest after another breaks. Row by row, so that whoever stands between them stands between them. */
  private wall(w: World, x: number, row: number) {
    const c = this.v.g, t = this.v.time, y = [TOP - 6, TOP + 22, TOP + 50, TOP + 82][row], at = this.edge(y, x) - 58; if (at < -150) return; const F = [1, 2, 3, 4, 5, 4], im = this.v.img.wave, b = this.backs(), n = Math.floor((t + row * 11) / 8) % BACK.n; if (at > 0) c.drawImage(b, 0, n * BACK.h * FINE, BACK.w * FINE, BACK.h * FINE, half(at - 44 - BACK.w), half(y - BACK.h + 6), BACK.w, BACK.h);
    for (const [dx, off] of [[-118, 3], [-30, 0]] as const) { const k = F[Math.floor((t + row * 13 + off * 9) / 7) % F.length], X = at + dx + row * 4; if (X < -170 || X > W + 90) continue; c.drawImage(im, k * 160 * FINE, 0, 160 * FINE, 173 * FINE, half(X - 80), half(y - 167 + row * 6), 160, 173); }
  }

  /* ---------- what stands in the street ---------- */
  upto(w: World, z: number) {
    const e = this.e(w), last = this.at, cam = w.cam, v = this.v, c = v.g, i = v.ink; if (z <= last) return; this.at = z; const now = (q: number) => q > last && q <= z; if (e.part === 'after' || e.part === 'under' && e.t > 9) { if (now(36)) this.skiff(w.lad!.a, cam, w, e.part === 'under'); return; }
    for (const [n, q] of KEPT.entries()) if (now(-3)) this.kept(q.of, q.x - cam, e.seen[n]);
    for (const q of e.left) if (now(q.z - 1) && q.home < 46) { const a = { who: 'wretch', face: 1 } as Actor, pic = q.held ? Math.floor(q.t / 13) % 2 ? 'ta5' : 'ta4' : Math.floor((q.t + q.x) / 64) % 2 ? 'ta7' : 'tb6', x = q.x - cam, y = TOP + q.z; if (x < -60 || x > W + 60) continue; c.save(); c.beginPath(); c.rect(x - 70, y - 60, 140, 60 + (q.home ? 1 : 12)); c.clip(); v.standing(a, pic, x, y + q.home * .5, 'ebb', 1); c.restore(); }
    for (const q of WAY) { const x = q.x - cam; if (q.k === 'block' && now(q.z)) { this.put(q.pic, x, TOP + q.z + 3, q.x % 20 === 0); } if (q.k === 'chain' && x > -60 && x < W + 60) this.chain(x, Math.max(-8, last), Math.min(84, z), q.x); }
    for (const m of e.masts) if (m.t >= MAST.wait && now(m.z)) this.put('fell', m.x - cam, TOP + m.z + 12); if (e.part !== 'under' && now(35)) { this.put('skiff', SHORE.boat + 14 - cam, TOP + 40, false); this.put('rubble', SHORE.boat + 58 - cam, TOP + 42); }
    if (e.crown) this.marks.upto(w, e.crown, last, z); if (this.comes(e)) { const x = e.front - cam; for (const [row, at] of [-7, 18, 46, 78].entries()) if (now(at)) this.wall(w, x, row); } void i;
  }
  /** The boat, on water again, and the boy in it. Out there it looks the same (brine.ts). */
  private skiff(a: Actor, cam: number, w: World, bare: boolean) {
    const v = this.v, c = v.g, i = v.ink, f = v.frames.props.skiff, t = v.time, x = half((bare ? SHORE.boat + 14 : a.x) - cam), y = half(TOP + 38 + Math.sin(t / 33) * .8), wd = f[2] / FINE, ht = f[3] / FINE, pic = w.now(a).pic, oar = bare ? 0 : ({ bb11: 30, bb12: 14 } as Record<string, number>)[pic], face = bare ? 1 : a.face, boat = v.thing('skiff', x, face); if (x < -80 || x > W + 80) return;
    const hull = (down: boolean) => { c.save(); c.translate(x, down ? y + ht - 6 : y - ht + 6); c.scale(face, down ? -1 : 1); if (boat) c.drawImage(boat, 1, 1, f[2], f[3], -half(wd / 2), 0, wd, ht); c.restore(); }; c.save(); c.beginPath(); c.rect(x - 70, y, 140, 34); c.clip(); c.globalAlpha = .34; hull(true); c.restore(); c.globalAlpha = 1;
    c.save(); c.beginPath(); c.rect(x - 90, y - 90, 180, 90); c.clip(); if (!bare) v.standing(a, pic, x - face * 6, y - 8, 'sea', 1); hull(false); c.restore(); if (oar) { const hx = x + a.face * 4, hy = y - 21, ex = x + a.face * oar, ey = y + 3; for (const [d, tone] of [[0, '#1b1512'], [.5, '#7a5c3c'], [1, '#3d2b1e']] as const) i.line(hx, hy + d, ex, ey + d, i.color(tone)); for (let k = 0; k < 4; k++) i.dot(ex + a.face * (k - 1), ey + 1, i.color(k % 2 ? '#dcecf6' : '#7f9fbe')); } i.flush(c); v.flares.put(c, 'ring', t / 13, x, y, 2, 'tide');
  }
  private kept(of: string, x: number, seen: number) {
    if (x < -150 || x > W + 150) return; const c = this.v.g, y = TOP + (of === 'sevrin' ? 0 : 6), k = seen ? Math.round(Math.max(0, Math.min(1, seen / 16, (SEEN - seen) / 40)) * 6) / 6 : 0; this.put(ITEM[of as keyof typeof ITEM], x, y); const t = this.v.time; if (!seen && t % 140 < 34) this.v.flares.put(c, 'glint', t % 140 / 6 - .5, x + (of === 'collector' ? 22 : of === 'sevrin' ? 4 : 0), y - (of === 'sevrin' ? 128 : of === 'mender' ? 30 : 26), 1, 'amber');
    if (k <= 0) return; const [own, by, who, pic, dx, face] = WITH[of], gold = (a: Who, p: string, ax: number, ay: number, f: 1 | -1) => { const im = this.gild(a, p), q = this.v.frames[a]?.[p]; if (!im || !q) return; c.save(); c.translate(half(ax), half(ay)); if ((this.v as unknown as { flipped(who: Who, face: number): boolean }).flipped(a, f)) c.scale(-1, 1); c.drawImage(im, -q[4] / FINE, -q[5] / FINE, im.width / FINE, im.height / FINE); c.restore(); };
    shed(c, 'warm', x + by / 2, y - 34, 120, 70, k * .5); c.globalAlpha = k * .9; gold(of as Who, own, x + by, y + 2, 1); gold(who, pic, x + by + dx, of === 'sevrin' ? y - 34 : y + 3, face); c.globalAlpha = 1; if (seen > SEEN - 70) for (let n = 0; n < 5; n++) if (seen % 3 === 0) this.v.bit(x + this.v.cam + by * Math.random() + 20, y - Math.random() * 70, 1.6 + Math.random() * 1.6, -.2 - Math.random() * .3, 60, ['#ffe0a0', '#ffc070', '#d89a60'][n % 3], 0);
  }
  /** From an iron at the back to one in front of the picture, as high as his shins. */
  private chain(x: number, from: number, to: number, seed: number) {
    const i = this.v.ink, t = this.v.time, at = (z: number): [number, number] => { const u = (z + 8) / 92; return [x + 14 - u * 28, TOP + z - CHAIN.high * (1 - Math.sin(u * Math.PI) * .42) - Math.sin(t / 23 + seed) * .4]; }; if (from <= -8 && to > -8) this.put('hook', x + 20, TOP - 4, true);
    for (let z = Math.ceil(from); z < to; z++) { const [X, Y] = at(z), k = (z % 8 + 8) % 8; for (let u = -2; u <= 2; u++) i.dot(X + u, TOP + z + 1, i.color('#1b1730')); if (k < 5) { const o = k % 4 ? 2 : 1; for (const f of [-1, 1]) { i.dot(X + f * (o + 1), Y, i.color('#0d0c1c')); i.dot(X + f * o, Y, i.color(f < 0 ? '#c08e78' : '#6a5468')); } if (!(k % 4)) i.dot(X, Y, i.color(k ? '#4a3c56' : '#ffcf96')); } else { i.dot(X - 1, Y, i.color('#0d0c1c')); i.dot(X, Y, i.color('#b88c78')); i.dot(X + 1, Y, i.color('#2a2342')); } } i.flush(this.v.g); if (to >= 84 || from < 60 && to > 60) this.put('hook', x - 16, TOP + 92, false);
  }

  /* ---------- in front of everybody ---------- */
  over(w: World) {
    const e = this.e(w), cam = w.cam, t = this.v.time, c = this.v.g, i = this.v.ink; if (e.part !== 'after' && !(e.part === 'under' && e.t > 9)) { this.put('grasp', (GRASP - cam - 320) * 1.3 + 320, H + 12); for (const [n, x] of [5500, 5750, 5980].entries()) this.put(n % 2 ? 'rib4' : 'rib1', (x - cam - 320) * 1.3 + 320, H + 70, n % 2 === 0); }
    if (e.part === 'under') this.below(e.t);
    if (e.part === 'after' && e.t < 60) { const k = 1 - e.t / 60; for (let n = 0; n < 70 * k; n++) { const x = grain(n, 2) * W, y = ((grain(n, 6) * H + t * (2 + n % 5)) % H), l = 2 + grain(n, 15) * 7; for (let j = 0; j < l; j++) i.dot(half(x), y + j, i.color(FOAM[n % 3 + 1])); } i.flush(c); } // it runs off them
    if (e.part === 'after' && e.t < 260 && e.t % 3 === 0) this.v.bit(cam + Math.random() * W, Math.random() * 180, 0, 1.6 + Math.random(), 60, ['#9fc0ea', '#7c8cb0', '#ffe0b0'][e.t % 9 / 3 | 0], .08); void w;
  }
  /** Under water, for two and a half seconds: the two of them in the boat, and everything that it takes along. No sound but a heart. */
  private below(t: number) {
    const c = this.v.g, i = this.v.ink, last = BOAT.over - 46, up = Math.max(0, (t - last) / 46), a = t < 8 ? t / 8 : 1 - Math.max(0, (up - .55) / .45); c.globalAlpha = Math.round(Math.max(0, a) * 8) / 8;
    const sh = this.sheet('below', W, H, 8, 0, (x0, x1) => { for (let x = x0; x < x1; x++) for (let y = 0; y < H; y++) { const u = x + y * .42, ray = grain(u * .021 + 3, t * .011) * (1 - y / 330), k = y / H - ray * (.55 + up * .9) - up * .55 + (grain(x * .9, y * .9) - .5) * .14; i.dot(x, y, i.color(k < -.34 ? '#6f83a9' : k < -.14 ? '#434e74' : k < .04 ? '#343e63' : k < .24 ? DEEP[0] : k < .46 ? DEEP[1] : k < .72 ? DEEP[2] : '#0b1330')); } }, true); c.drawImage(sh.can, 0, 0, W, H);
    const x = SHORE.boat + 14 - (SHORE.boat - 350), y = half(262 + Math.sin(t / 17) * 3 + Math.min(1, up * 1.6) ** 2 * 38 - Math.max(0, 1 - t / 40) ** 2 * 60), one = (who: Who, pic: string, ax: number, ay: number, face: 1 | -1) => { const im = this.gild(who, pic, DARK), q = this.v.frames[who]?.[pic]; if (!im || !q) return; c.save(); c.translate(half(ax), half(ay)); if ((this.v as unknown as { flipped(who: Who, face: number): boolean }).flipped(who, face)) c.scale(-1, 1); c.drawImage(im, -q[4] / FINE, -q[5] / FINE, im.width / FINE, im.height / FINE); c.restore(); };
    one('hero', 'Ha20', x - 12, y - 11, 1); one('boy', 'ba11', x + 16, y - 13, -1); one('ebb' as Who, 'skiff', x, y, 1);
    for (let n = 0; n < 34; n++) { const b = n < 14, sx = b ? x - 50 + grain(n, 3) * 100 : grain(n, 3) * W, v = .7 + grain(n, 9) * 1.5, yy = ((b ? 252 : grain(n, 5) * (H + 60)) - t * v + up * up * 170) % (H + 60), q = yy < -30 ? yy + H + 60 : yy, s0 = 1 + Math.floor(grain(n, 14) * 3), X = sx + Math.sin(t * .09 + n) * 3; for (let g = 0; g < 6.3; g += .7 / s0) i.dot(X + Math.cos(g) * s0, q + Math.sin(g) * s0, i.color(g > 3.6 && g < 5.4 ? '#dfe9fb' : FOAM[3])); if (s0 > 1) i.dot(X - s0 * .4, q - s0 * .4, i.color('#ffffff')); }
    const rush = Math.max(0, 1 - t / 46); for (let n = 0; n < 900 * rush; n++) { const yy = grain(n, 6) * H, l = 4 + grain(n, 15) ** 2 * 46, q = ((grain(n, 2) * 760 + t * (9 + (n % 7) * 2.3)) % 760) - 60, tone = i.color(FOAM[n % 7 === 0 ? 0 : n % 3 === 0 ? 1 : n % 2 ? 3 : 2]); for (let j = 0; j < l; j++) if (grain(j * .7, n) > .3) i.dot(q + j, half(yy + Math.sin(j * .12 + n + t * .1) * 2.5), tone); }
    i.flush(c); c.globalAlpha = 1;
  }
  signs(w: World) {
    const e = this.e(w), h = w.hero; if (w.scene || h.hp <= 0) return null; if (e.part === 'calm') { const q = e.lies(h); return q ? { keys: ['blade'], how: 'hold' as const, now: !q.held, part: q.held ? Math.max(0, 1 - (q.pool - q.x) / 90) : 0 } : null; }
    if (e.part === 'boat') return { keys: ['shield'], how: 'hold' as const, now: true, part: Math.min(1, e.grip / 20) }; if (e.part !== 'run') return null;
    if (e.fallen >= 0 && !e.led) return { keys: ['blade'], how: 'hold' as const, now: Math.abs(h.x - w.lad!.a.x) < 42, part: e.pull / 34 }; const c = WAY.find(q => q.k === 'chain' && q.x > h.x && q.x - h.x < 120); return c && h.y <= 0 && (c.x < 4100 || c.x > 5790 && c.x < 5820) ? { keys: ['leap'], now: c.x - h.x < 48 } : null;
  }
}
