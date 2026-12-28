// Whatever bursts, splashes, strikes or cries out: many pictures one after the other, each size drawn for itself in the dots of those who fight, kept in the sheet as five numbers and coloured by the place.
// A picture is held for a tick or two and stands in the net of the picture. It is never turned, stretched or faded: when it is over it has fallen to pieces.
import { on, type Ink, type Tone } from './ink';

/** A sword in flesh, steel on steel, a heavy blow. On the ground: dust, water, lightning, iron, a step, and the film of water on wet stone, pushed to one side. Then fire, a cry, a spark that jumps, a ring on the water, a closed ring that marks a place, steel that catches the light, lightning from the sky, smoke, and what is in somebody. */
export type Flare = 'hit' | 'clash' | 'crush' | 'land' | 'crown' | 'shock' | 'melt' | 'dust' | 'flame' | 'howl' | 'spark' | 'ripple' | 'ring' | 'glint' | 'bolt' | 'wash' | 'wisp' | 'gush';
/** For how many ticks each picture is seen. */
const HELD: Partial<Record<Flare, number>> = { spark: 1, glint: 1 };
/** How large it is seen: up to a man's chest, as large as a man, twice that, and what only the greatest do. Whoever asks for a size that nobody has drawn sees the next smaller one. */
export type Size = 1 | 2 | 3 | 4;
/** Those that lie on the ground, behind whoever stands there. */
const LOW: ReadonlySet<Flare> = new Set(['land', 'dust', 'ripple', 'ring', 'wash']);
/** Those that look the same from both sides: now one side is left, now the other. */
const EVEN: ReadonlySet<Flare> = new Set(['clash', 'crush', 'land', 'crown', 'shock', 'melt', 'flame']);

type Box = readonly [x: number, y: number, w: number, h: number, ax: number, ay: number];
/** One burst from its first picture to its last. */
type Strip = readonly Box[];
interface Seen { name: Flare; x: number; y: number; strip: string; tone: Tone; face: 1 | -1; age: number; back: boolean; /** Nothing of it is seen beyond this x, on that side. */ till?: readonly [x: number, side: 1 | -1] }

const DRY: ReadonlySet<Flare> = new Set(['dust', 'land']);
/** How wet the ground is: stone or planks with a film of water on them, or water one stands in. */
export type Wet = 'film' | 'water';
export class Flares {
  private all: Seen[] = []; private strips = new Map<string, Strip>(); private sheets = new Map<string, { s: HTMLCanvasElement; at: Strip }>();
  constructor(private sheet: () => HTMLImageElement, private box: (pic: string) => Box | undefined, private ink: Pick<Ink, 'tones' | 'where'>) {}
  /** Where the ground is wet. No dust rises there: out of deep water a crown, and from wet stone only what lies on it, thrown to the side. */
  wet: ((x: number, y: number) => Wet | null) | null = null;
  fresh() { this.all = []; if (this.sheets.size > 60) this.sheets.clear(); }
  /** Something happens at x, y, and runs to the right or to the left. `wait`: only after so many ticks. `back`: behind whoever stands there, so that he is seen against it. */
  add(name: Flare, x: number, y: number, size: Size, tone: Tone, face: 1 | -1 = 1, wait = 0, back = false, till?: Seen['till']) {
    const wet = DRY.has(name) ? this.wet?.(x, y) : null;
    if (wet === 'film') { tone = 'tide'; if (name === 'land') { size = Math.max(1, size - 1) as Size; const out = size * 5; this.all.push({ name: 'wash', x: x - out, y, strip: this.one('wash', size, Math.random()), tone, face: -1, age: -wait, back, till }); x += out; face = 1; } name = 'wash'; }
    else if (wet) { name = size > 1 ? 'crown' : 'ripple'; size = Math.max(1, size - 1) as Size; tone = 'tide'; }
    this.all.push({ name, x, y, strip: this.one(name, size, Math.random()), tone, face: EVEN.has(name) && Math.random() < .5 ? -1 : face, age: -wait, back, till });
  }
  /** What is in somebody leaves the wound at x, y the way the blow goes: up, ahead or down, in strokes of a wet brush. `a`: 0 is ahead, a quarter of a circle less is up. */
  gush(x: number, y: number, size: Size, tone: Tone, face: 1 | -1, a: number, back = false) { if (Math.abs(a) > 1.9) { face = -face as 1 | -1; a = -Math.PI * Math.sign(a) + a; a = -a; } this.all.push({ name: 'gush', x, y, strip: this.one('gush', size, a < -.7 ? 0 : a < .12 ? .4 : .7), tone, face, age: 0, back }); }
  tick() { this.all = this.all.filter(f => ++f.age < this.long(f.name, f.strip)); }
  draw(c: CanvasRenderingContext2D, cam: number, low: boolean) { for (const f of this.all) if (f.age >= 0 && (f.back || LOW.has(f.name)) === low) {
    if (f.till) { const x = Math.round(f.till[0] - cam); c.save(); c.beginPath(); c.rect(f.till[1] > 0 ? x - 200 : x, f.y - 200, 200, 400); c.clip(); } this.show(c, f.strip, Math.floor(f.age / (HELD[f.name] ?? 2)), f.x - cam, f.y, f.tone, f.face); if (f.till) c.restore();
  } }
  /** One picture with its middle, its foot or its root at x, y. `at`: how far along it is, from 0 to 6; a ring goes around once in 6 and never ends. */
  put(c: CanvasRenderingContext2D, name: Flare, at: number, x: number, y: number, size: Size, tone: Tone, face: 1 | -1 = 1) {
    const strip = this.one(name, size, 0), n = this.strip(strip).length, i = Math.floor((at + (name === 'ring' ? 0 : .5)) / 6 * n); this.show(c, strip, name === 'ring' ? (i % n + n) % n : Math.min(n - 1, i), x, y, tone, face);
  }
  /** Smoke, `r` wide, in one of its ways and to one of its sides, each decided by `seed`: ribbons of a dry brush that rise, bend and are drawn out until their threads tear. `k`: from 0 to 1. */
  wisp(c: CanvasRenderingContext2D, x: number, y: number, r: number, k: number, seed: number, tone: Tone) {
    const s = Math.abs(Math.floor(seed)), strip = this.one('wisp', r < 9 ? 1 : r < 14 ? 2 : r < 22 ? 3 : 4, s % 3 / 3), n = this.strip(strip).length; this.show(c, strip, Math.min(n - 1, Math.floor(k * n)), x, y + r * .6, tone, s % 2 ? 1 : -1);
  }
  /** Lightning over the whole height of the picture, one of three: it feels its way down, strikes, dies away, and is crumbs. */
  bolt(c: CanvasRenderingContext2D, which: number, pic: number, x: number, y: number, tone: Tone, face: 1 | -1 = 1) { this.show(c, 'bolt3' + 'abc'[which % 3], pic, x, y, tone, face); }

  private show(c: CanvasRenderingContext2D, strip: string, pic: number, x: number, y: number, tone: Tone, face: 1 | -1) {
    const of = this.toned(strip, tone), f = of?.at[pic]; if (!f) return;
    c.save(); c.translate(on(x), Math.round(y)); if (face < 0) c.scale(-1, 1); c.drawImage(of!.s, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]); c.restore();
  }
  /** How long it lasts, in ticks. */
  private long(name: Flare, strip: string) { return this.strip(strip).length * (HELD[name] ?? 2); }
  /** Each has been drawn in one, two or three ways: which one is seen, `k` from 0 to 1. */
  private one(name: Flare, size: Size, k: number): string { for (let s: number = size; s > 0; s--) { const ways = ['a', 'b', 'c'].filter(q => this.box(`${name}${s}${q}.0`)); if (ways.length) return name + s + ways[Math.floor(k * ways.length)]; } return name + size + 'a'; }
  private strip(of: string): Strip { let l = this.strips.get(of); if (!l) { const n: Box[] = []; for (let b; (b = this.box(`${of}.${n.length}`));) n.push(b); if ((l = n).length) this.strips.set(of, l); } return l; }
  /** A strip in one of the palettes and in the light of this place, painted when it is first needed. */
  private toned(of: string, tone: Tone) {
    const ink = this.ink.tones[tone], key = of + tone + this.ink.where, old = this.sheets.get(key); if (old) return old; const l = this.strip(of); if (!l.length) return undefined;
    let x = 0, y = 0, row = 0, w = 0; const at = l.map(([, , a, b, ax, ay]): Box => { if (x + a > 1024) { x = 0; y += row + 1; row = 0; } const q: Box = [x, y, a, b, ax, ay]; x += a + 1; w = Math.max(w, x); row = Math.max(row, b); return q; });
    const s = document.createElement('canvas'), im = this.sheet(); s.width = w; s.height = y + row; const g = s.getContext('2d', { willReadFrequently: true })!; for (const [i, q] of at.entries()) g.drawImage(im, l[i][0], l[i][1], q[2], q[3], q[0], q[1], q[2], q[3]);
    const d = g.getImageData(0, 0, s.width, s.height), p = new Uint32Array(d.data.buffer);
    for (let i = 0; i < p.length; i++) p[i] = p[i] >>> 24 ? ink[Math.max(0, Math.min(4, 5 - Math.round((p[i] & 255) / 50)))] : 0; g.putImageData(d, 0, 0); const made = { s, at }; this.sheets.set(key, made); return made;
  }
}
