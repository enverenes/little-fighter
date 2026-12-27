// Shows the story films (tale.ts). They are drawn in large dots, 320 by 180 of them, four pixels of the screen each, and everything that is done to them lies on the same dots.
// A film has all its drawings on one sheet (reels.ts). Nothing in them is moved by the program: whatever moves has been drawn. One picture goes over into the next in dots and not in shades. Never zooms.
import { grain } from './ink';
import type { Reels } from './reels';
import { STRIPS } from './strips';
import { FILM, NEXT, TALES, TALLY, racesAt, tallyAt, type Living, type Panel, type Shot, type Strip } from './tale';

const W = 640, H = 360, LID = 24;
/** A picture in dots, and how many drawings stand in one row of its sheet. */
export const WIDE = 320, HIGH = 180, ROW = 8;
type Ink2 = CanvasRenderingContext2D;
/** Where each group of strokes stands on the wall, in dots, in the order he scratched them: nearest his hand first. */
const GROUPS: readonly Group[] = [[184,28,15,15],[184,47,15,15],[183,66,15,14],[213,36,15,14],[213,53,15,13],[232,39,14,14],[232,56,14,13],[251,42,14,15],[251,60,15,14],[174,114,18,17],[152,112,17,17],[130,110,18,17],[268,46,13,15],[108,109,18,17],[154,23,16,15],[268,64,13,14],[86,107,18,17],[134,20,16,15],[196,118,15,16],[64,104,18,17],[113,17,17,15],[64,84,17,16],[93,14,16,16],[164,134,17,14],[142,132,17,15],[62,42,18,17],[62,21,18,17],[118,130,18,15],[96,128,17,15],[41,38,17,18],[41,17,17,17],[290,50,13,15],[28,100,18,18],[24,78,17,18],[20,36,17,17],[6,98,17,18]];
/** Their hands slide by one drawing after the other, never more than this many of them in a tick, however hard he pulls. */
const SLIDE = .5;
/** A film that comes next is unpacked this many seconds before the end of a tale. */
const SOON = 3;
/** Pictures come apart in squares of this many dots. */
const SQUARE = 2, COLS = WIDE / SQUARE, ROWS = HIGH / SQUARE;
/** In which order the squares go, 0 to 1: in patches, with a ragged edge. With `last` those around this square go last, and everything far from it goes first. */
const order = (last?: readonly [x: number, y: number]) => {
  const all = Array.from({ length: COLS * ROWS }, (_, i) => { const x = i % COLS, y = i / COLS | 0, rough = grain(x / 11, y / 11) * .5 + grain(x / 4 + 40, y / 4) * .3 + grain(x + .5, y + .5) * .2; return last ? rough * .3 - Math.hypot(x - last[0], (y - last[1]) * 1.3) / 100 : rough; });
  const out = new Float32Array(all.length); all.map((_, i) => i).sort((p, q) => all[p] - all[q]).forEach((at, i) => { out[at] = i / all.length; }); return out;
};
const board = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d')!; };
/** In which order sixteen dots go, four by four, so that at every moment those that are left lie evenly. */
const TURN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const sieves: HTMLCanvasElement[] = [];
/** So many sixteenths of a picture, in black dots. */
function sieve(n: number): HTMLCanvasElement { return sieves[n] ??= (() => { const g = board(WIDE, HIGH); for (let y = 0; y < HIGH; y++) for (let x = 0; x < WIDE; x++) if (TURN[(y & 3) * 4 + (x & 3)] < n) g.fillRect(x, y, 1, 1); return g.canvas; })(); }
type Group = readonly [x: number, y: number, w: number, h: number];
/** Dot number `i` of a stroke in a group, and how many it has. Four strokes stand, the fifth goes across them. */
const long = ([, , w, h]: Group, j: number) => j < 4 ? h - 3 : w - 2, dot = (b: Group, j: number, i: number): [number, number] => { const [l, u, w, h] = b, n = long(b, j); return j < 4 ? [l + 2 + Math.round(j * (w - 6) / 4 + (grain(l + j * 7, u) - .5) * 3 * i / n), u + 1 + i + j % 2] : [l + 1 + i, u + h - 4 - Math.round(i * (h - 7) / n)]; };
/** Five strokes, a dot wide and scratched with a stone. `n`: how many are there, `k`: how far the last of them has got. */
function strokes(g: Ink2, b: Group, n: number, k = 1) {
  for (let j = 0; j < Math.min(5, n); j++) for (let i = 0; i < long(b, j) * (j === n - 1 ? k : 1); i++) { const [x, y] = dot(b, j, i), v = grain(x * 1.7, y * 1.3); if (v < .1) continue; g.fillStyle = v < .38 ? '#686d96' : v < .8 ? '#9fa8c8' : '#d6deea'; g.fillRect(x, y, 1, 1); }
}
/** The tip of the stone in his hand, in dots of its picture. So long he takes for five strokes. */
const STONE = [171, 86] as const, FIVE = .3;

export class Painter {
  private time = 0;
  /** 0 to 1 while the being speaks: the dark comes closer. */
  loud = 0;
  /** Her hand in his, 1 to 0, and for how many seconds she has been gone. */
  grip = 1; lost = 0; private slid = -1;
  constructor(private c: Ink2, private img: Record<string, HTMLImageElement>, private reels: Reels) {}
  fresh() { this.strip = null; this.at = -1; this.slid = -1; }
  /** The sheet on which a picture is put together before it goes to the screen. */
  private g: Ink2 | null = null; private squares: Ink2 | null = null; private patches: Float32Array | null = null; private inward: Record<string, Float32Array> = {}; private close: Record<string, Float32Array> = {};
  /** The squares that have gone when `k` of the picture has, in black. */
  private gone(by: Float32Array, k: number): HTMLCanvasElement {
    const g = this.squares ??= board(COLS, ROWS), d = g.createImageData(COLS, ROWS); for (let i = 0; i < by.length; i++) if (by[i] < k) d.data[i * 4 + 3] = 255; g.putImageData(d, 0, 0); return g.canvas;
  }
  /** Which shot is seen, how long the strip that runs now has waited for a press (what moves in it goes on), and the same of the shot before it: it goes on moving while the new one comes through. */
  private stood = 0; private was = -1; private strip: Strip | null = null; private at = -1; private past: { strip: Strip | null; stood: number } = { strip: null, stood: 0 };
  private now(name: Panel, t: number) { const s = TALES[name].shots; let i = s.length - 1; while (i > 0 && s[i].at > t) i--; return i; }
  /** The strip that runs now. What begins with a press hasn't begun as long as the tale stands still there. */
  private runs(s: Shot, t: number) { const l = s.play; if (!l) return null; let i = l.length - 1; while (i > 0 && l[i].at >= t) i--; return l[i]; }
  /** Which of its drawings is seen. After the last one it comes to rest, or stops there. */
  private drawing(p: Strip | null, t: number, stood: number): number {
    if (!p) return 0; const rate = p.rate ?? FILM, long = Math.max(0, t - p.at + stood) + 1e-6, n = Math.floor(long * rate), all = p.of.length; if (p.round) return p.of[n % all]; if (n < all || !p.rest) return p.of[Math.min(all - 1, n)];
    return p.rest[Math.floor((long - all / rate) * (p.calm ?? rate)) % p.rest.length];
  }
  /** The looser he holds her, the further their hands have slid. Then she is gone, and his goes on reaching. */
  private hands(): number { const { slips, torn, alone } = STRIPS['raid-shore'], n = Math.floor(this.lost * FILM); return this.lost <= 0 ? slips[Math.round(Math.max(0, this.slid))] : n < torn.length ? torn[n] : alone[(n - torn.length >> 1) % alone.length]; }

  /** The film of this moment lies ready. Until it does, the story stands still. */
  ready(name: Panel, t: number) { const l = TALES[name].shots, i = this.now(name, t), next = l[i + 1]?.pic ?? (TALES[name].len - t < SOON && NEXT[name] ? TALES[NEXT[name]!].shots[0].pic : l[i].pic), here = (l[i].fade ?? 0) > t - l[i].at && i ? [l[i - 1].pic, l[i].pic, next] : [l[i].pic, next]; this.reels.want(here.filter(p => !this.img[p])); return !!this.img[l[i].pic] || this.reels.ready(l[i].pic); }
  tick(name: Panel, t: number) {
    this.time++; const i = this.now(name, t), s = TALES[name].shots[i]; if (t < this.was) { this.at = -1; this.slid = -1; } if (i !== this.at) { this.past = { strip: this.strip, stood: this.stood }; this.at = i; this.stood = 0; this.strip = null; } else if (t === this.was) this.stood += 1 / 60; this.was = t;
    const p = this.runs(s, t); if (p !== this.strip) { this.strip = p; this.stood = 0; }
    if (s.living?.includes('grip')) { const to = (1 - Math.max(0, Math.min(1, this.grip))) * (STRIPS['raid-shore'].slips.length - 1); this.slid = this.slid < 0 ? to : this.slid + Math.max(-SLIDE, Math.min(SLIDE, to - this.slid)); }
  }
  /** `quake` shakes the whole picture, by whole dots. */
  draw(name: Panel, t: number, quake: number) {
    const c = this.c, tale = TALES[name], i = this.now(name, t), s = tale.shots[i], seen = i && s.fade ? Math.min(1, (t - s.at) / s.fade) : 1, sy = Math.round((Math.random() - .5) * quake * .8) * 2;
    c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = false;
    if (seen < 1) this.shot(tale.shots[i - 1], s.at, t, sy, 1, this.drawing(this.past.strip, t, this.past.stood));
    this.shot(s, tale.shots[i + 1]?.at ?? tale.len, t, sy, seen, s.living?.includes('grip') ? this.hands() : this.drawing(this.runs(s, t), t, this.stood));
  }
  /** Shuts the picture, 0 to 1, dot by dot. */
  shut(a: number) { const n = Math.round(Math.min(1, a) * 16); if (n <= 0) return; const c = this.c; c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(sieve(n), 0, 0, W, H); }
  /** His hand with the stone scratches the first groups, stroke by stroke. Then it has left the wall, and the years go on without it. */
  private hand(g: Ink2, t: number) {
    let i = 0; while (i < TALLY.by - 1 && t > tallyAt(i) + FIVE) i++; const at = (t - tallyAt(i)) / FIVE, part = Math.max(0, Math.min(4.99, at * 5)), j = Math.floor(part), b = GROUPS[i], [x, y] = dot(b, j, Math.round((part - j) * long(b, j))), off = Math.max(0, at - 1.2) * .7; if (off < 1.2) g.drawImage(this.img['cell-hand'], x - STONE[0] + Math.round(off * off * 120), y - STONE[1] + Math.round(off * off * 90));
  }
  private shot(s: Shot, end: number, t: number, sy: number, seen: number, pic: number) {
    const g = this.g ??= board(WIDE, HIGH), im = this.reels.film(s.pic) ?? this.img[s.pic], has = (l: Living) => !!s.living?.includes(l), k = this.time, long = end - s.at, way = Math.min(LID * 1.7, long * 3.4), y = Math.round(Math.max(-LID, Math.min(LID, -(s.drift ?? 1) * ((t - s.at) / long - .5) * way + sy)) * 2) / 2;
    g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = false; if (!im) return; g.drawImage(im, pic % ROW * WIDE, Math.floor(pic / ROW) * HIGH, WIDE, HIGH, 0, 0, WIDE, HIGH);
    if (has('tally')) { GROUPS.forEach((b, i) => { const part = Math.min(1, (t - tallyAt(i)) / FIVE) * 5; if (part > 0) strokes(g, b, Math.ceil(part), part - Math.ceil(part) + 1); }); this.hand(g, t); }
    if (has('races')) GROUPS.forEach((b, i) => { const part = Math.min(1, (t - s.at - racesAt(i)) / FIVE) * 5; if (part > 0) strokes(g, b, Math.ceil(part), part - Math.ceil(part) + 1); });
    if (has('drains')) g.drawImage(this.gone(this.inward[s.pic] ??= order(HERS[s.pic]), (t - s.at - .7) / (long - 2.4)), 0, 0, WIDE, HIGH);
    if (this.loud > .06 && NEAR[s.pic]) g.drawImage(this.gone(this.close[s.pic] ??= order(NEAR[s.pic]), this.loud * (.34 + [0, 1, 2, 1][k >> 3 & 3] * .008)), 0, 0, WIDE, HIGH); // while it speaks the dark comes in from all sides, and it breathes
    if (seen < 1) { g.globalCompositeOperation = 'destination-in'; g.drawImage(s.melts ? this.gone(this.patches ??= order(), seen) : sieve(Math.round(seen * 16)), 0, 0, WIDE, HIGH); g.globalCompositeOperation = 'source-over'; }
    this.c.drawImage(g.canvas, 0, y, W, H); g.clearRect(0, 0, WIDE, HIGH);
  }
}
/** His wall on a run: as many strokes as he has set out, five to a group. The last one is scratched while one looks on. */
export function scratched(c: Ink2, img: Record<string, HTMLImageElement>, n: number, k: number) {
  const g = wall ??= board(WIDE, HIGH); g.imageSmoothingEnabled = false; g.drawImage(img['cell-wall'], 0, 0, WIDE, HIGH, 0, 0, WIDE, HIGH); if (n > GROUPS.length * 5) n = GROUPS.length * 5, k = 1;
  GROUPS.forEach((b, i) => { const here = n - i * 5; if (here > 0) strokes(g, b, Math.min(5, here), here <= 5 ? k : 1); }); c.imageSmoothingEnabled = false; c.drawImage(g.canvas, 0, 0, W, H);
}
let wall: Ink2 | null = null;
/** Where she is in the pictures the dark eats up, as a square of them: what goes last. */
const HERS: Record<string, readonly [x: number, y: number]> = { 'home-hums': [97, 40], 'raid-alone': [268, 158] };
/** Who hears it in the pictures it speaks over, as a square of them: up to there the dark doesn't come. Where its own light burns there is no other dark. */
const NEAR: Record<string, readonly [x: number, y: number]> = { 'cell-heard': [80, 45], 'gaol-mirror': [80, 46], 'deep-being': [80, 58], 'sea-claim': [80, 34] };
