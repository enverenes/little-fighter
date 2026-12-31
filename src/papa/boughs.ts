// What he once made for her cradle, out of driftwood and floats, as he sees it in the fire: it hangs over black water, on the right the house, and with every word he gives there is less of the house. Everything stands on a board of 320 by 180 dots of its own.
import { cels } from './cels';
import { MOVES } from './moves';
import { across, type Limb, type Oath } from './sworn';
import { LIMBS, VOWS, WOOD, type Float, type Vows } from './vows';
import type { View } from './view';
import { grain } from './ink';
import { ARMED } from './two';

const W = 320, H = 180, SEA = 113, HOUSE = 186, BALL = { x: 100, y: 146, r: 32, feet: 168 } as const, R = 8.7;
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
/** In the great float he does what he looks at, over and over: which drawings, each so many ticks, and at which tick of it something happens around him. */
/** One drawing of it: for how long, whether it strikes, how far he goes in it and how high he is. */
type Cel = readonly [pic: string, ticks: number, hits?: boolean, goes?: number, up?: number];
interface Shows { readonly pics: readonly Cel[]; readonly long: number; readonly at: number }
const of = (move: string, from = 0, to = 1) => { const s = MOVES.hero[move].steps, l = s.slice(Math.floor(s.length * from), Math.ceil(s.length * to)); return l.map((q): Cel => [q.pic, q.ticks, !!q.hit, q.move ?? 0]); }, /** He waits with the sword low behind him: upright he would be higher than the glass. */ rest = (n: number) => cels('I1-95/2').slice(0, Math.round(n / 3)).map((p): Cel => [p, 3]);
const shows = (at: number, ...l: (readonly Cel[])[]): Shows => { const pics = l.flat(); return { pics, long: pics.reduce((n, q) => n + q[1], 0), at }; }, until = (move: string, n = 40) => { let t = n; for (const s of MOVES.hero[move].steps) { if (s.hit) return t; t += s.ticks; } return t; };
/** Where the first blow of it lands, and out of a move only the part before he stands again. */
const hits = (...m: string[]): Shows => shows(until(m[0]), rest(40), ...m.map((q, i) => i < m.length - 1 ? MOVES.hero[q].steps.filter(k => !k.free).map((k): Cel => [k.pic, k.ticks, !!k.hit, k.move ?? 0]) : of(q)), rest(50));
const UP = 21, air = (...m: string[]) => shows(0, rest(40), of('crouch'), cels('J16-19 J20-24/2').map((p, i, l): Cel => [p, 2, false, 0, Math.round(UP * (1 - (1 - (i + 1) / l.length) ** 2))]), ...m.map((q, k) => of(q).map(([p, t, hit], i, l): Cel => [p, t, hit, 0, k < m.length - 1 ? UP : Math.round(UP * Math.min(1, 2.6 * (1 - (i + 1) / l.length)))])), of('land'), rest(50));
const SHOWS: Record<Oath, Shows> = {
  breath: shows(40, rest(40), of('roll'), rest(60)), counter: shows(0, rest(40), of('roll', 0, .6), of('dash'), rest(50)), great: shows(until('howl'), rest(40), of('howl'), rest(60)), ghost: hits('cut1', 'cut2'), wing: air('air1', 'air1', 'air1'),
  turned: shows(56, rest(40), of('guard'), of('block'), of('cut1'), rest(50)), steady: shows(46, rest(40), of('slam'), rest(50)), blood: hits('cut1', 'cut2'), rises: shows(0, rest(40), of('floor'), of('wake'), rest(60)), hook: shows(40 + of('toss').reduce((n, q) => n + q[1], 0), rest(40), of('toss'), of('reel'), rest(50)), whirl: shows(40 + of('toss').reduce((n, q) => n + q[1], 0), rest(40), of('toss'), of('reel'), of('cut3'), rest(50)), trail: hits('cut2'), ring: shows(0, rest(40), of('knell'), rest(50)),
  heavy: shows(0, rest(40), of('slam'), rest(50)), round: hits('cut3', 'cut8'), kindled: shows(56, rest(40), of('guard'), of('block'), of('cut1'), rest(50)), fifth: hits('cut4', 'cut9'), twice: air('dive', 'dive2'), spring: air('dive', 'crash', 'dive'), lunge: shows(0, rest(20), of('run'), of('cut0'), rest(50)), parting: hits('cut1', 'cut7'),
  tremor: hits('haul4'), mill: hits('haul5', 'haul5', 'haul5'), crush: hits('haul3'), gather: hits('haul1', 'haul2', 'haul3'), fetch: hits('yank'), hitch: hits('haul6'), bulwark: shows(56, rest(40), of('guard'), of('block'), rest(60)), answer: hits('haul1', 'haul2'),
  bleed: hits('quick1', 'quick2', 'quick3', 'quick4'), numb: hits('quick2'), burst: hits('quick4'), swift: hits('quick1', 'cut3'), four: air('skim', 'skim', 'skim', 'skim'), hop: air('skim', 'float', 'skim'), flicker: shows(0, rest(40), of('roll'), of('roll'), rest(50)), through: shows(0, rest(40), of('roll'), rest(60)),
};

/** What is played in the great float: how many dots it is across, where they stand, where he begins and who stands across from him. Some of it is nobody's business but his own; and some of it begins with a blow of the other one. */
const STAGE = { size: 128, floor: 107, his: 42, other: 94 } as const, ALONE = new Set<Oath>(['rises', 'great', 'trail', 'ring']), MEETS = new Set<Oath>(['breath', 'turned', 'steady', 'kindled', 'bulwark', 'answer']);

/** In the glass there is a little light on everything, most of it from above and from the left: his hair would be lost in the dark otherwise. */
const lifts = (p: number, edge: boolean) => { let r = p & 255, g = p >> 8 & 255, b = p >> 16 & 255; const l = r * .3 + g * .59 + b * .11, k = Math.max(0, 1 - l / 60) * (edge ? 1 : .42); r += 34 * k; g += 48 * k; b += 58 * k; return (255 << 24 | Math.min(255, Math.round(b)) << 16 | Math.min(255, Math.round(g)) << 8 | Math.min(255, Math.round(r))) >>> 0; };

export class Boughs {
  private readonly board: HTMLCanvasElement; private readonly c: CanvasRenderingContext2D; private readonly d: ImageData; private readonly a: Uint32Array; private readonly small: CanvasRenderingContext2D; private readonly stage: CanvasRenderingContext2D;
  private bits = new Map<string, { w: number; h: number; x: number; y: number; p: Uint32Array }>(); private films: (Uint32Array | null)[] = []; private order: Record<'wife' | 'girl', Float32Array> | null = null; private time = 0; private light = 1;
  constructor(private readonly v: View) { const make = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }; this.board = make(W, H); this.c = this.board.getContext('2d')!; this.d = this.c.createImageData(W, H); this.a = new Uint32Array(this.d.data.buffer); this.small = make(160, 110).getContext('2d', { willReadFrequently: true })!; this.stage = make(STAGE.size, STAGE.size).getContext('2d', { willReadFrequently: true })!; this.stage.imageSmoothingEnabled = false; }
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
    this.shows(q); this.words(q, at); return at;
  }
  /** The words he can still give: small flames over the water. The one he is about to give goes up to its float, and around it light closes that comes out of the house. */
  private words(q: Vows, at: { x: number; y: number }) {
    const t = this.time / 60, home = (n: number) => [146 + n % 4 * 12, 128 - n % 2 * 6 + (n > 3 ? 14 : 0)] as const, flame = (x: number, y: number) => this.put(`flame${Math.floor(t * 9 + x) % 3}`, x - 3, y - 4 + 1.4 * Math.sin(t * 2.3 + x));
    for (let n = 0; n < (q.limb === 'all' ? Math.min(8, q.owes) : 0); n++) { const [x, y] = home(n); if (n === q.owes - 1 && q.held > 0) { const u0 = Math.min(1, q.part / .34), u = u0 * u0 * (3 - 2 * u0), v = 1 - u; flame(v * v * x + 2 * u * v * (at.x + 26) + u * u * at.x, v * v * y + 2 * u * v * (at.y + 34) + u * u * (at.y + 1)); } else { this.shine(x, .35, y + 10); flame(x, y); } }
    if (q.held > 0) {
      for (let k = 0; k < 150; k++) if (k / 150 <= q.part) { const g = -Math.PI / 2 + 2 * Math.PI * k / 150; for (const r of [10.7, 11.5]) this.dot(Math.round(at.x) + r * Math.cos(g), Math.round(at.y) + r * Math.sin(g), RING[q.part - k / 150 < .07 ? 1 : r < 11 ? 2 : 3]); }
      for (let i = 0; i < 90; i++) { const from = i / 90 * .72, u = (q.part - from) / (.2 + .1 * noise(i, 3)); if (u < 0 || u > 1.1) continue; const x0 = 215 + noise(i, 1) * 88, y0 = 40 + noise(i, 2) * 64; for (let k = 3; k >= 0; k--) { let v = u - k * .05; if (v < 0 || v > 1) continue; v = v * v * (3 - 2 * v) * .55 + v * v * .45; const o = 1 - v, bx = x0 - 45, by = y0 - 28 + noise(i, 4) * 58, cx = at.x + 28 + noise(i, 5) * 32, cy = at.y - 26 + noise(i, 6) * 48; this.dot(o ** 3 * x0 + 3 * o * o * v * bx + 3 * o * v * v * cx + v ** 3 * at.x, o ** 3 * y0 + 3 * o * o * v * by + 3 * o * v * v * cy + v ** 3 * at.y, SPARK[k === 3 ? 0 : k === 2 ? 1 : k === 1 ? 2 : i % 3 ? 3 : 4]); } }
    }
    if (q.caught >= 0 && q.caught < 34) { const u = q.caught / 60, r = u < .034 ? 11.6 : 10.6; if (u < .1) for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) { const d = Math.hypot(i, j); if (d <= r && !(u >= .066 && d < 8.8)) this.dot(at.x + i, at.y + j, RING[u < .034 ? 1 : 0]); } for (let k = 0; k < 16; k++) { const g = k * 2.4, s = (34 + 20 * noise(k, 5)) * u; if (u < .32 + .2 * noise(k, 6)) this.dot(at.x + (10 + s) * Math.cos(g), at.y + (10 + s) * Math.sin(g) + 60 * u * u, SPARK[u < .12 ? 4 : u < .28 ? 3 : 1]); } }
  }
  /** The great float: what he would be able to do is seen in it. */
  private shows(q: Vows) {
    const { x: cx, y: cy, r, feet } = BALL, s = SHOWS[q.pick.id], t = q.since % s.long; this.put('ball', this.bit('ball').x, this.bit('ball').y);
    const u = t - s.at, inside = (px: number, py: number, k: number) => { if (Math.hypot(px - cx, py - cy) < r - 2 && py <= feet) this.dot(px, py, k); };
    if (q.pick.id === 'breath') for (let k = 0; k < 13; k++) { const fast = (t < s.at ? t * 1.6 : s.at * 1.6 + Math.min(u, 70) * .16 + Math.max(0, u - 70) * 1.6), py = cy - r + (noise(k, 2) * 60 + fast) % 58, px = cx - 26 + k * 4.2; inside(px, py, WET[1]); inside(px, py + 1, WET[0]); if (t < s.at || u > 70) inside(px, py - 1, WET[2]); }
    if ((q.pick.id === 'turned' || q.pick.id === 'kindled' || q.pick.id === 'steady') && u >= 0 && u < 22) { const side = q.pick.id === 'steady' ? -1 : 1; for (let m = 0; m < 9; m++) { const g = (m / 8 - .5) * 2.4 + (side < 0 ? Math.PI : 0), v = u * (1.1 + noise(m, 5)); inside(cx + side * 9 + Math.cos(g) * v, cy + 1 + Math.sin(g) * v + u * u * .03, u < 5 ? SPARK[4] : u < 12 ? SPARK[3] : SPARK[1]); } }
    if (q.pick.id === 'great' && u >= 0 && u < 56) for (let m = 0; m < 30; m++) { const v = u - noise(m, 7) * 26; if (v > 0 && v < 30) inside(cx - 26 + noise(m, 8) * 52, feet - v * (1 + noise(m, 9)), SPARK[v < 10 ? 4 : v < 20 ? 3 : 1]); }
    this.put('rim', this.bit('rim').x, this.bit('rim').y);
  }
  /** Himself in it, as big as he is outside and with the light of his blows, and somebody to show it on. Whoever is shown has the same dots as everywhere else in the game. */
  private plays(q: Vows, seen: number) {
    const id = q.pick.id, s = SHOWS[id], t = q.since % s.long, c = this.stage, v = this.v, N = STAGE.size, floor = STAGE.floor; let i = 0, n = 0, x: number = STAGE.his, last = -99; const heft = (pic: string) => q.limb === 'anchor' && v.frames.hero[pic + '~'] ? pic + '~' : pic;
    const until = (to: number) => { i = n = 0; x = STAGE.his; last = -99; for (;;) { const [, long, hits, goes] = s.pics[i], in_ = Math.min(long, to - n); x = Math.max(16, Math.min(N - 30, x + (goes ?? 0) * in_ / long)); if (hits) last = n; if (i >= s.pics.length - 1 || n + long > to) return; n += long; i++; } };
    c.clearRect(0, 0, N, N); const foe = (pic: string, at: number) => v.sprite('fisher', pic, at, floor, -1, '', c), cel = (move: string, at: number) => { const l = MOVES.fisher[move].steps; let k = 0; while (k < l.length - 1 && at >= l[k].ticks) at -= l[k++].ticks; return l[k].pic; };
    if (!ALONE.has(id)) {
      until(t); const since = t - last, strikes = MEETS.has(id) ? s.at - MOVES.fisher.hook.steps.slice(0, MOVES.fisher.hook.steps.findIndex(k => k.hit)).reduce((m, k) => m + k.ticks, 0) : 999, pulled = id === 'hook' || id === 'whirl' ? Math.max(0, Math.min(1, (t - s.at) / 24)) : 0;
      foe(id === 'crush' ? cel('floor', 0) : t >= strikes && t < s.at + 30 ? cel('hook', t - strikes) : since < 20 || pulled > 0 && pulled < 1 ? cel('hurt', since < 20 ? since : 6) : 'fs0', STAGE.other + 14 * (1 - pulled) * (id === 'hook' || id === 'whirl' ? 1 : 0));
    }
    if (id === 'ghost') { until(Math.max(0, t - 15)); const [pic] = s.pics[i]; if (t - 15 > s.at - 14 && t - 15 < s.long - 50) for (const [see, tone] of [[.78], [.5, '#5e1626']] as [number, string?][]) { c.globalAlpha = see; v.sprite('hero', pic, N - 8, floor, -1, tone, c); } c.globalAlpha = 1; }
    until(t); const [pic, , , , up] = s.pics[i]; v.figure(c, 'hero', heft(pic), Math.round(x), floor - (up ?? 0)); if ((id === 'hook' || id === 'whirl') && t > s.at + 2 && t < s.at + 26) { const a = Math.round(x) + 30, b = STAGE.other + 6 - Math.round(14 * (t - s.at) / 24); for (let k = a; k < b; k += 4) { c.fillStyle = k / 4 % 2 < 1 ? '#aeb6bd' : '#6f7a86'; c.fillRect(k, floor - 38 + Math.round(3 * Math.sin((k - a) / Math.max(1, b - a) * Math.PI)), 3, 2); } }
    const im = c.getImageData(0, 0, N, N), d = new Uint32Array(im.data.buffer), was = d.slice(), R2 = (BALL.r - 2) * 2;
    for (let y = 0; y < N; y++) for (let k = 0; k < N; k++) { const o = y * N + k; if (Math.hypot(k + .5 - N / 2, y + .5 - N / 2) >= R2) { d[o] = 0; continue; } if (y <= floor + 1) { if (was[o] >>> 24 > 128) d[o] = lifts(was[o], (was[o - N] ?? 0) >>> 24 < 129 || (was[o - 1] ?? 0) >>> 24 < 129); continue; } const p = was[(2 * floor + 2 - y) * N + k]; d[o] = p >>> 24 > 128 && noise(k >> 1, (y >> 1) + Math.floor(this.time / 10)) > .45 ? (255 << 24 | (p >> 16 & 255) >> 2 << 16 | (p >> 8 & 255) >> 2 << 8 | (p & 255) >> 2) >>> 0 : 0; }
    c.putImageData(im, 0, 0); const g = v.g; g.globalAlpha = seen; g.drawImage(c.canvas, BALL.x * 4 - N, BALL.y * 4 - N, N * 2, N * 2); g.globalAlpha = 1;
  }
  /** Over the whole screen, as far as it is there already: it comes out of the fire. */
  draw(q: Vows, fire: readonly [x: number, y: number]) {
    this.time++; const at = this.paint(q), o = q.open; if (o < 1) { const far = o * 380, a = this.a; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x - fire[0] / 2, y - fire[1] / 2) + (grain(Math.floor(x / 2) * 1.7, Math.floor(y / 2) * 2.3) - .5) * 26; if (d > far) a[y * W + x] = d < far + 5 && o > 0 ? SPARK[d < far + 2 ? 3 : 1] : 0; } }
    this.c.putImageData(this.d, 0, 0); const g = this.v.g; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(this.board, 0, 0, W * 4, H * 4); if (o > .8) this.plays(q, Math.min(1, (o - .8) * 5));
    if (o < 1 || q.going >= 0) return; const hud = this.v.hud, tone = (st: string) => st === 'lit' ? '#ffce7a' : st === 'open' ? '#efe4c6' : '#7d776c';
    for (const [i, l] of q.limbs.entries()) { hud.put(g, l === q.limb ? 'box1' : 'box', 24 + i * 47, 470); hud.icon(g, PIECES[l], 24 + i * 47 + 22, 491); }
    hud.text(g, NAMES[q.pick.id], 26, 540, 2, tone(q.state(q.pick))); if (q.limb !== 'all') { hud.sum(g, 84, 574, q.purse.iron, 3, 0, false, true); if (q.state(q.pick) === 'open') hud.sum(g, Math.round(at.x) * 4 + (q.pick.side ? 74 : 104), Math.round(at.y + 25) * 4 - 26, q.iron, 3, 0, false, true, q.rich ? '#ffce7a' : '#d8574a'); } const again = q.ropes > 0 && q.sworn.length > 0; if (again) { hud.icon(g, 'i_chain', 46, 640); hud.text(g, String(q.ropes), 66, 633, 2, '#efe4c6'); }
    // the keys last: they leave the picture as they found it
    if (again) hud.want(g, { keys: ['rage'], how: 'hold', now: false, part: q.untied / VOWS.unties }, 116, 658); if (q.limbs.length > 1) hud.want(g, { keys: ['swap'], now: false }, 24 + q.limbs.length * 47 + 24, 508);
    if (q.may && q.t > VOWS.comes + 20) hud.want(g, { keys: ['attack'], how: 'hold', now: true, part: q.part }, Math.round(at.x) * 4, Math.round(at.y + 25) * 4);
    else if (!q.rich && (q.caught < 0 ? q.t > 90 : q.caught > VOWS.looks)) hud.want(g, { keys: ['jump'], now: true }, 154 * 4, 160 * 4);
  }
}
