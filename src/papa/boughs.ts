// What he once made for her cradle, out of driftwood and floats, as he sees it in the fire: it hangs over black water, on the right the house, and with every word he gives there is less of the house. Everything stands on a board of 320 by 180 dots of its own.
import { across, type Limb, type Oath } from './sworn';
import { LIMBS, VOWS, WOOD, type Float, type Vows } from './vows';
import { STREET } from './world';
import type { View } from './view';
import { grain } from './ink';
import { ARMED } from './two';
import { Rehearsal } from './rehearse';
import { FINE } from './ink';

const W = 320, H = 180, SEA = 113, HOUSE = 186, R = 8.7;
/** The water over which he sees himself do what he looks at: where it lies on the screen and how large it is, in dots of the screen, how much of the ground is seen under his boots, and how much air there is at least over his head. */
const SEEN = { x: 262, y: 440, w: 488, h: 272, low: 50, over: 34, /** And so much more as long as he is in the air: a blade goes over his head up there. */ air: 74 } as const, FEET = 62;
/** The sign on each of them, where it isn't called what the word is, and what it is called on the board. */
const SIGN: Partial<Record<Oath, string>> = { steady: 'fast', tremor: 'split', kindled: 'flame', lunge: 'edge', fetch: 'catch', bulwark: 'wall' };
const NAMES: Record<Oath, string> = {
  breath: 'SLOW TIME', counter: 'ROLL STRIKE', ghost: 'SHADOW', wing: 'AIR HOLD', turned: 'THROW BACK', steady: 'UNSHAKEN', blood: 'BLOOD BACK', rises: 'SECOND LIFE', hook: 'GREAT PULL', whirl: 'CHAIN SWING', trail: 'FIRE TRAIL', ring: 'BELL WALL', great: 'GREAT BLOW',
  heavy: 'HEAVY BLOW', round: 'FULL TURN', kindled: 'LIT PARRY', fifth: 'FIFTH BLOW', twice: 'SECOND TURN', spring: 'REBOUND', lunge: 'LONG THRUST', parting: 'BACKSTEP CUT', tremor: 'TREMOR', mill: 'MILLWHEEL', crush: 'CRUSH', gather: 'MOMENTUM', fetch: 'THROW AND PULL', hitch: 'GRAPPLE', bulwark: 'BULWARK', answer: 'ANSWER',
  bleed: 'BLEED', numb: 'BACKSTAB', burst: 'BLOOD BURST', swift: 'SWIFT SWORD', four: 'FOUR CUTS', hop: 'LEAPFROG', flicker: 'TWIN ROLL', through: 'ROLL THROUGH',
};
/** The pieces there are, small, in the corner. */
const PIECES: Record<Limb, string> = { all: 'i_spiral', sword: ARMED.sword, anchor: ARMED.anchor, shard: ARMED.shard };
const ink = (s: string) => (255 << 24 | parseInt(s.slice(5, 7), 16) << 16 | parseInt(s.slice(3, 5), 16) << 8 | parseInt(s.slice(1, 3), 16)) >>> 0, inks = (...l: string[]) => l.map(ink);
const ROPE = inks('#150e14', '#33222a', '#5a3d36', '#8a6246', '#c0935e', '#e8c386'), GLOWS = inks('#ffc04e', '#ef8d2c', '#8a3414', '#3a1712'), SPARK = inks('#6e2413', '#b84a18', '#ef8d2c', '#ffc04e', '#fff0b4'), RIPPLE = inks('#0c1022', '#161a35'), RING = inks('#ffe9b0', '#fff7cf', '#ffc04e', '#ef8d2c'), WET = inks('#a9d4c6', '#4a8088', '#24505a');
const noise = (x: number, y: number) => { const q = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return q - Math.floor(q); };
/** How the picture on the water ends: in torn rows, further in on the one and less on the next. */
const torn = (x: number, y: number) => { const { w, h } = SEEN, k = grain(x * .011, y * .16) * .7 + grain(x * .05 + 9, y * .31) * .3, side = Math.min(x, w - x) / 46, up = Math.min(y / 26, (h - y) / 34); return Math.min(side, up) - k; };

export class Boughs {
  private readonly board: HTMLCanvasElement; private readonly c: CanvasRenderingContext2D; private readonly d: ImageData; private readonly a: Uint32Array; private readonly small: CanvasRenderingContext2D; private readonly stage: CanvasRenderingContext2D; private readonly edge: HTMLCanvasElement; private shown: Rehearsal | null = null; private top = 0;
  private bits = new Map<string, { w: number; h: number; x: number; y: number; p: Uint32Array }>(); private films: (Uint32Array | null)[] = []; private order: Record<'wife' | 'girl', Float32Array> | null = null; private time = 0; private light = 1;
  constructor(private readonly v: View) { const make = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }; this.board = make(W, H); this.c = this.board.getContext('2d')!; this.d = this.c.createImageData(W, H); this.a = new Uint32Array(this.d.data.buffer); this.small = make(160, 110).getContext('2d', { willReadFrequently: true })!; this.stage = make(SEEN.w, SEEN.h).getContext('2d')!; this.stage.imageSmoothingEnabled = false; this.edge = make(SEEN.w, SEEN.h);
    const g = this.edge.getContext('2d')!; for (let y = 0; y < SEEN.h; y += 4) for (let x = 0; x < SEEN.w; x += 4) { const k = torn(x, y); if (k > 0) { g.fillStyle = k < .1 ? 'rgba(0,0,0,.55)' : '#000'; g.fillRect(x, y, 4, 4); } } }
  /** One tick of what he sees there, as long as the board is wholly there. False: nothing is to be seen, and the world outside is what it was. */
  sees(q: Vows): boolean {
    const v = this.v, s = this.shown; if (q.open < 1) { if (s) { this.shown = null; v.fresh(); } return false; } if (!s) { v.fresh(); this.shown = new Rehearsal(q.pick.id, SEEN.w / FINE); this.top = 0; return true; }
    if (s.of !== q.pick.id) { s.shows(q.pick.id); v.fresh(); this.top = 0; } else if (s.tick()) { v.fresh(); this.top = 0; } else for (const b of s.w.beats) s.w.painted(() => v.react(b, s.w)); this.top += (Math.min(0, SEEN.h - SEEN.low - SEEN.over - (s.w.hero.y + FEET) * FINE - Math.min(1, s.w.hero.y / 40) * SEEN.air) - this.top) * (s.t < 2 ? 1 : .24); s.w.painted(() => v.tick(s.w, null, 0)); return true;
  }
  /** He has turned away from it. */
  leaves() { if (this.shown) { this.shown = null; this.v.fresh(); } return false; }
  /** A piece of the sheet, as dots. */
  private bit(name: string) {
    let b = this.bits.get(name); if (b) return b; const [x, y, w, h, ax, ay] = this.v.frames.oath[name] as number[], c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(this.v.img.oath, x, y, w, h, 0, 0, w, h);
    b = { w, h, x: ax, y: ay, p: new Uint32Array(g.getImageData(0, 0, w, h).data.buffer) }; this.bits.set(name, b); return b;
  }
  private put(name: string, x: number, y: number) { const b = this.bit(name), a = this.a; x = Math.round(x); y = Math.round(y); for (let j = 0; j < b.h; j++) { const Y = y + j; if (Y < 0 || Y >= H) continue; for (let i = 0; i < b.w; i++) { const X = x + i, p = b.p[j * b.w + i]; if (X >= 0 && X < W && p >>> 24) a[Y * W + X] = p; } } }
  private dot(x: number, y: number, c: number) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) this.a[y * W + x] = c; }
  /** What he remembers: the pictures of that evening. */
  private film(n: number): Uint32Array { n %= 70; const had = this.films[n]; if (had) return had; const im = this.v.img['cell-dream'], cols = Math.round(im.width / W), g = this.small.canvas.ownerDocument.createElement('canvas'); g.width = W - HOUSE; g.height = H; const c = g.getContext('2d', { willReadFrequently: true })!; c.drawImage(im, n % cols * W + HOUSE, Math.floor(n / cols) * H, W - HOUSE, H, 0, 0, W - HOUSE, H); return this.films[n] = new Uint32Array(c.getImageData(0, 0, W - HOUSE, H).data.buffer); }
  /** In which order somebody goes: the face last. */
  private goes(name: 'wife' | 'girl', x: number, y: number) { const b = this.bit(name), o = new Float32Array(b.w * b.h), at = (i: number, j: number) => { const X = b.x + i, Y = b.y + j; return Y > 108 ? Math.hypot(X - x, (216 - Y - y) * .8) * .9 + 4 : Math.hypot(X - x, (Y - y) * .8); }; let far = 1; for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) if (b.p[j * b.w + i] >>> 24) far = Math.max(far, at(i, j)); for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) o[j * b.w + i] = Math.max(0, 1 - at(i, j) / far) * .82 + grain(i * 1.7, j * 2.3) * .18; return o; }
  /** Dot by dot somebody turns to light. 0: still there, 1: gone. */
  private fades(name: 'wife' | 'girl', p: number) {
    if (p <= 0) return; this.order ??= { wife: this.goes('wife', 254, 38), girl: this.goes('girl', 284, 75) }; const b = this.bit(name), o = this.order[name], q = p * 1.12;
    for (let j = 0; j < b.h; j++) { const Y = b.y + j, roll = p >= 1 && Y >= 110 ? Math.round((.6 + .02 * (Y - 109)) * Math.sin(Y * .83 + this.time * .045)) : 0; for (let i = 0; i < b.w; i++) { const n = j * b.w + i, c = b.p[n]; if (!(c >>> 24)) continue; const k = q - o[n]; if (k <= 0) continue; const X = b.x + i, was = this.a[Y * W + X]; if (k > .07) { const m = b.p[j * b.w + Math.max(0, Math.min(b.w - 1, i + roll))]; this.a[Y * W + X] = m >>> 24 ? m : c; } else this.a[Y * W + X] = k > .035 ? SPARK[grain(X, Y) > .4 ? 2 : 3] : ((was & 255) + (was >> 8 & 255)) > 150 ? RING[0] : GLOWS[2]; } }
  }
  /** The house, and how much light is left in it: it goes in steps, from the fire outwards. */
  private house(level: number) {
    const f = this.film(Math.floor(this.time * .4)), a = this.a, w = W - HOUSE; for (let y = 0; y < H; y++) { const x0 = y < SEA - 4 ? Math.round(3 * Math.sin(y * .37) + 2 * Math.sin(y * 1.3)) : Math.round(6 * noise(1, y)) - 2; for (let i = Math.max(0, x0); i < w; i++) {
      const x = HOUSE + i, s = Math.min(3, Math.floor((Math.hypot(x - 300, (y - 68) * (y > 108 ? .4 : 1)) + 3 * Math.sin(y * .21 + x * .13)) / 22)) / 3, k = 1 - (1 - level) * (.35 + .85 * Math.max(0, s)), p = f[y * w + i], r = p & 255, g = p >> 8 & 255, b = p >> 16 & 255; a[y * W + x] = (255 << 24 | Math.round(b * k / 3) * 3 << 16 | Math.round(g * k * .97 / 3) * 3 << 8 | Math.round(r * k / 3) * 3) >>> 0; } }
  }
  /** A light over black water, broken into rows. */
  private shine(x: number, strong: number, y0: number = SEA) { const t = this.time / 60; for (let y = Math.max(SEA, Math.round(y0)); y < H; y++) { const d = (y - SEA) / (H - SEA), w = 1.4 + 2.6 * d + 1.6 * Math.sin(y * 1.9 + t * 5 + x), n = noise(Math.round(x), y + Math.floor(t * 7) * 3); if (n < .32 + .25 * d) continue; const c = GLOWS[Math.min(3, Math.floor(d * 2.4 + n * 1.6 + (1 - strong) * 2))], o = 1.8 * Math.sin(y * .9 + t * 4 + x * .3) * (.4 + d); for (let i = Math.trunc(x + o - w); i <= Math.trunc(x + o + w); i++) this.dot(i, y, c); } }
  /** Two strands, from here to there. */
  private cord(x0: number, y0: number, x1: number, y1: number, lit = 1) { for (let y = Math.round(y0); y <= Math.round(y1); y++) { const x = Math.round(x0 + (x1 - x0) * (y - y0) / Math.max(1, y1 - y0)), k = (y - y0) % 3.4 < 1.9 ? 3 : 2; this.dot(x - 1, y, ROPE[k + lit - 2]); this.dot(x, y, ROPE[k + lit]); this.dot(x + 1, y, ROPE[k + lit - 1]); } }
  /** He has given it up: the glass is blind. */
  private dims(x: number, y: number) { x = Math.round(x); y = Math.round(y); for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { if (Math.hypot(i, j) > 9.4 || x + i < 0 || x + i >= W || y + j < 0 || y + j >= H) continue; const n = (y + j) * W + x + i, c = this.a[n]; this.a[n] = (255 << 24 | Math.round((c >> 16 & 255) * .55) << 16 | Math.round((c >> 8 & 255) * .55) << 8 | Math.round((c & 255) * .6)) >>> 0; } }
  private float(sign: string, state: 'lit' | 'open' | 'far', x: number, y: number) { this.put(state === 'lit' ? `lit-${sign}${Math.floor(this.time / 9 + x) % 2}` : `${state}-${sign}`, Math.round(x) - 10, Math.round(y) - 14); }

  /** One picture of it. */
  private paint(q: Vows) {
    const a = this.a, t = this.time / 60, sworn = q.sworn.length, p = q.part, level = 1 - .028 * Math.min(18, sworn + p); this.light += (level - this.light) * .1; a.set(this.bit('wall').p); this.house(this.light);
    const gone = (n: number) => sworn >= n ? 1 : sworn === n - 1 ? p : 0; this.fades('wife', gone(7)); this.fades('girl', gone(15));
    for (let j = 0; j < 46; j++) { const y = 112 + Math.floor(noise(j, 3) * 66), x = noise(j, 7) * HOUSE, l = 3 + Math.floor(noise(j, 11) * 13), s = Math.sin(t * 1.3 + j * 1.7); if (s > -.2) for (let i = Math.max(0, Math.floor(x + s * 3)); i < Math.min(HOUSE, Math.floor(x + s * 3) + Math.floor(l * (.6 + .4 * s))); i++) this.dot(i, y, RIPPLE[j % 3 ? 0 : 1]); }
    const kick = q.caught >= 0 && q.caught < 90 ? 2.6 * Math.exp(-q.caught / 32) * Math.sin(q.caught / 8) : 0, sway = (b: number, n: number) => n * Math.sin(t * 1.1 + b * 1.9), all: { f: Float; x: number; y: number }[] = [], shakes = q.held > 0 ? 1.4 * p * Math.sin(this.time * 1.7) : q.untied > 0 ? 1.6 * q.untied / VOWS.unties * Math.sin(this.time * 1.9) : 0, comes = Math.min(1, q.turned / 14), down = Math.round((1 - comes) * (1 - comes) * -96);
    this.put('top', this.bit('top').x, this.bit('top').y);
    for (const [b, x] of WOOD.x.entries()) {
      let px: number = x, py = 12 + Math.min(0, down); const s = sway(b, 1.2) + kick * (Math.abs(q.pick.x - x) < 20 ? 1 : .45); for (const [r, y] of WOOD.y.entries()) {
        const two = q.floats.filter(f => f.fork.col === b && f.fork.row === r); if (!two.length) continue; const X = x + s * (r + 1) * .55, Y = y + down, open = two.some(f => q.state(f) !== 'far') ? 1 : 0; this.cord(px, py, X, Y - 3, open); this.put(`fork${(b + r) % 3}`, Math.round(X) - 22, Math.round(Y) - 6); px = X; py = Y + 4;
        for (const f of two) { const st = q.state(f), w = sway(b * 2 + f.side + r * 3 + 4, .7), hangs = st === 'shut' ? 3 : 0, fx = X + (f.side ? WOOD.half : -WOOD.half) + w + (q.pick === f || q.untied > 0 ? shakes : 0), fy = Y + WOOD.low + hangs; this.cord(X + (f.side ? WOOD.half : -WOOD.half), Y + 3, fx, fy - R, st === 'far' || st === 'shut' ? 0 : 1); all.push({ f, x: fx, y: fy }); }
      }
    }
    for (const a of all) { const st = q.state(a.f), sign = SIGN[a.f.id] ?? a.f.id; if (st === 'lit') this.shine(a.x, a.y > 60 ? .75 : .55); this.float(sign, st === 'shut' ? 'far' : st, a.x, a.y); if (st === 'shut') this.dims(a.x, a.y); if (st === 'lit') this.put('knot', a.x - 3, a.y - 14 - (q.last === a.f.id && q.caught >= 0 ? Math.max(0, 5 - q.caught / 2.2) : 0)); }
    const at = all.find(a => a.f === q.pick)!; if (q.going < 0) for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const r = Math.hypot(i, j); if (r > R && r <= R + 1.15) this.dot(Math.round(at.x) + i, Math.round(at.y) + j, q.state(q.pick) === 'shut' ? ROPE[2] : RING[0]); }
    this.words(q, at); return at;
  }
  /** The words he can still give: small flames over the water. The one he is about to give goes up to its float, and around it light closes that comes out of the house. */
  private words(q: Vows, at: { x: number; y: number }) {
    const t = this.time / 60, home = (n: number) => [10 + n % 4 * 12, 149 - n % 2 * 3 + (n > 3 ? 9 : 0)] as const, flame = (x: number, y: number) => this.put(`flame${Math.floor(t * 9 + x) % 3}`, x - 3, y - 4 + 1.4 * Math.sin(t * 2.3 + x));
    for (let n = 0; n < (q.limb === 'all' ? Math.min(8, q.owes) : 0); n++) { const [x, y] = home(n); if (n === q.owes - 1 && q.held > 0) { const u0 = Math.min(1, q.part / .34), u = u0 * u0 * (3 - 2 * u0), v = 1 - u; flame(v * v * x + 2 * u * v * (at.x + 26) + u * u * at.x, v * v * y + 2 * u * v * (at.y + 34) + u * u * (at.y + 1)); } else { this.shine(x, .35, y + 10); flame(x, y); } }
    if (q.held > 0) {
      for (let k = 0; k < 150; k++) if (k / 150 <= q.part) { const g = -Math.PI / 2 + 2 * Math.PI * k / 150; for (const r of [10.7, 11.5]) this.dot(Math.round(at.x) + r * Math.cos(g), Math.round(at.y) + r * Math.sin(g), RING[q.part - k / 150 < .07 ? 1 : r < 11 ? 2 : 3]); }
      for (let i = 0; i < 90; i++) { const from = i / 90 * .72, u = (q.part - from) / (.2 + .1 * noise(i, 3)); if (u < 0 || u > 1.1) continue; const x0 = 215 + noise(i, 1) * 88, y0 = 40 + noise(i, 2) * 64; for (let k = 3; k >= 0; k--) { let v = u - k * .05; if (v < 0 || v > 1) continue; v = v * v * (3 - 2 * v) * .55 + v * v * .45; const o = 1 - v, bx = x0 - 45, by = y0 - 28 + noise(i, 4) * 58, cx = at.x + 28 + noise(i, 5) * 32, cy = at.y - 26 + noise(i, 6) * 48; this.dot(o ** 3 * x0 + 3 * o * o * v * bx + 3 * o * v * v * cx + v ** 3 * at.x, o ** 3 * y0 + 3 * o * o * v * by + 3 * o * v * v * cy + v ** 3 * at.y, SPARK[k === 3 ? 0 : k === 2 ? 1 : k === 1 ? 2 : i % 3 ? 3 : 4]); } }
    }
    if (q.caught >= 0 && q.caught < 34) { const u = q.caught / 60, r = u < .034 ? 11.6 : 10.6; if (u < .1) for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const d = Math.hypot(i, j); if (d <= r && !(u >= .066 && d < 8.8)) this.dot(at.x + i, at.y + j, RING[u < .034 ? 1 : 0]); } for (let k = 0; k < 16; k++) { const g = k * 2.4, s = (34 + 20 * noise(k, 5)) * u; if (u < .32 + .2 * noise(k, 6)) this.dot(at.x + (10 + s) * Math.cos(g), at.y + (10 + s) * Math.sin(g) + 60 * u * u, SPARK[u < .12 ? 4 : u < .28 ? 3 : 1]); } }
  }
  /** Himself, on the water: a piece of the game as it is, torn at its edges. The eye goes up with him when he leaps. */
  private plays() {
    const s = this.shown; if (!s) return; const v = this.v, g = v.g, c = this.stage, w = s.w, h = w.hero; v.bare = true; w.painted(() => v.draw(w)); v.bare = false;
    const ground = (STREET.top + h.z + w.land!.high) * FINE, head = ground - (h.y + FEET) * FINE, base = ground + SEEN.low - SEEN.h, x = Math.max(0, Math.min(W * 4 - SEEN.w, Math.round((s.x0 - w.pane) * FINE / 2) * 2)), y = Math.max(0, Math.min(H * 4 - SEEN.h, Math.round((base + this.top) / 2) * 2));
    c.globalCompositeOperation = 'copy'; c.globalAlpha = 1; c.drawImage(g.canvas, x, y, SEEN.w, SEEN.h, 0, 0, SEEN.w, SEEN.h); if (s.bleeds) { const bx = Math.round((h.x - s.x0) * FINE / 2) * 2 - 26, by = Math.max(12, Math.round((head - y) / 2) * 2 - 8); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#0c0a10'; c.fillRect(bx - 2, by - 2, 56, 8); c.fillStyle = '#c8262c'; c.fillRect(bx, by, Math.round(26 * Math.max(0, h.hp) / h.max) * 2, 4); }
    c.globalCompositeOperation = 'destination-in'; c.drawImage(this.edge, 0, 0);
  }
  /** Over the whole screen, as far as it is there already: it comes out of the fire. */
  draw(q: Vows, fire: readonly [x: number, y: number]) {
    this.time++; this.plays(); const at = this.paint(q), o = q.open; if (o < 1) { const far = o * 380, a = this.a; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - fire[0] / 2, y - fire[1] / 2) + (grain(Math.floor(x / 2) * 1.7, Math.floor(y / 2) * 2.3) - .5) * 26; if (d > far) a[y * W + x] = d < far + 5 && o > 0 ? SPARK[d < far + 2 ? 3 : 1] : 0; } }
    this.c.putImageData(this.d, 0, 0); const g = this.v.g; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(this.board, 0, 0, W * 4, H * 4); if (this.shown) { g.globalAlpha = Math.floor(this.shown.light * 5) / 5; g.drawImage(this.stage.canvas, SEEN.x, SEEN.y); g.globalAlpha = 1; }
    if (o < 1 || q.going >= 0) return; const hud = this.v.hud, tone = (st: string) => st === 'lit' ? '#ffce7a' : st === 'open' ? '#efe4c6' : '#7d776c';
    for (const [i, l] of q.limbs.entries()) { hud.put(g, l === q.limb ? 'box1' : 'box', 24 + i * 47, 470); hud.icon(g, PIECES[l], 24 + i * 47 + 22, 491); }
    hud.text(g, NAMES[q.pick.id], 26, 540, 2, tone(q.state(q.pick))); if (q.limb !== 'all') { hud.sum(g, 84, 574, q.purse.iron, 3, 0, false, true); if (q.state(q.pick) === 'open') hud.sum(g, Math.round(at.x) * 4 + (q.pick.side ? 74 : 104), Math.round(at.y + 25) * 4 - 26, q.iron, 3, 0, false, true, q.rich ? '#ffce7a' : '#d8574a'); } const again = q.ropes > 0 && q.sworn.length > 0; if (again) { hud.icon(g, 'i_chain', 46, 640); hud.text(g, String(q.ropes), 66, 633, 2, '#efe4c6'); }
    // the keys last: they leave the picture as they found it
    if (again) hud.want(g, { keys: ['rage'], how: 'hold', now: false, part: q.untied / VOWS.unties }, 116, 658); if (q.limbs.length > 1) hud.want(g, { keys: ['swap'], now: false }, 24 + q.limbs.length * 47 + 24, 508);
    if (q.may && q.t > VOWS.comes + 20) hud.want(g, { keys: ['attack'], how: 'hold', now: true, part: q.part }, Math.round(at.x) * 4, Math.round(at.y + 25) * 4);
    else if (!q.rich && (q.caught < 0 ? q.t > 90 : q.caught > VOWS.looks)) hud.want(g, { keys: ['jump'], now: true }, 52 * 4, 166 * 4);
  }
}
