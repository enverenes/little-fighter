// Whoever goes too fast for the eye leaves himself behind, three or four times over: his own shape in few tones, each time in another colour, the oldest first to come apart.
// He does it when he rolls and when a word of his carries him away; those who are large do it whenever they throw themselves at him. And his shadow (given.ts) is one of them that has its own will.
import { grain } from './ink';
import { isSmall, MOVES, type Who } from './moves';
import type { Frame, View } from './view';
import type { Actor, World } from './world';

/** Dark, half dark, light, and what shines on them. */
export type Hue = readonly [string, string, string, string];
const AZURE: Hue = ['#14365c', '#27689c', '#5cb4dc', '#d8f6ff'], INDIGO: Hue = ['#251c5a', '#4a3a9c', '#7f6cd6', '#d2c8ff'], WINE: Hue = ['#45102e', '#7e1c48', '#bc3c60', '#ffb8b4'];
const PLUM: Hue = ['#2b0f3c', '#5c2486', '#964cc0', '#ecc0ff'], DUSK: Hue = ['#1b1244', '#392a78', '#6450ac', '#c4b8f4'], ROSE: Hue = ['#3e0c30', '#74184e', '#ac3470', '#ffb0cc'];
const MOSS: Hue = ['#0c3430', '#18625a', '#3ca492', '#c8ffe6'], TEAL: Hue = ['#0e2c48', '#1c5478', '#3c8cb0', '#bcecff'], RUST: Hue = ['#48180c', '#8c3414', '#d06c24', '#ffdc98'], BRICK: Hue = ['#400c14', '#7c1a1c', '#b83c2c', '#ffbc94'];
/** His own three, and those of whoever has others than the violet ones. */
const HIS = [AZURE, INDIGO, WINE], THEIRS: Partial<Record<Who, readonly Hue[]>> = { mender: [MOSS, TEAL, INDIGO], sevrin: [RUST, BRICK, ROSE], stoker: [RUST, BRICK, ROSE] }, VIOLET = [PLUM, DUSK, ROSE];
/** The colours of his shadow, and the six its blade leaves in the air (strokes.ts). */
export const SHADE: Hue = ['#1d0f3a', '#43248a', '#7c50d8', '#e6d4ff'], SHADES = ['#ffffff', '#e2ccff', '#a878f4', '#6c3cc8', '#40208c', '#28145c'] as const;
/** In which of his moves, how many ticks lie between two of them, and from which tick on. */
const MINE: Readonly<Record<string, readonly [every: number, from: number]>> = { roll: [5, 3], dash: [3, 4], cut0: [3, 4], cut7: [4, 2], haul6: [3, 10], airspring: [4, 6], skim: [3, 1] };
/** How long one of them hangs there; how fast somebody large has to be, in units a tick, and how far apart they are then; and how many tones of coming apart there are. */
const LIVES = 22, FAST = 4.4, APART = 30, STAGES = 4;
/** Somebody large who strikes tears himself out of what he was a moment ago: how many ticks ago, and how far behind him that is left. */
const TEARS = [[13, 24], [8, 15], [4, 7]] as const;
interface Wraith { who: Who; pic: string; x: number; y: number; face: number; age: number; hue: Hue; lives: number }

export class Wraiths {
  private all: Wraith[] = []; private n = 0; private readonly was = new Map<number, { x: number; y: number; left: number; pics: string[]; blow: string }>(); private readonly made = new Map<string, HTMLCanvasElement>();
  constructor(private readonly v: View) {}
  fresh() { this.all = []; this.was.clear(); }
  leave(who: Who, pic: string, x: number, y: number, face: number, hue: Hue, lives = LIVES) { this.all.push({ who, pic, x, y, face, age: 0, hue, lives }); }
  tick(w: World, top: number) {
    this.all = this.all.filter(q => ++q.age < q.lives); if (w.great || w.sunk || w.rise) return; const h = w.hero;
    if (h.who === 'hero' && !h.freeze) { const m = MINE[h.move]; let t = h.t; if (m) { const l = w.def(h).steps; for (let i = 0; i < h.step; i++) t += l[i].ticks; if (t >= m[1] && (t - m[1]) % m[0] === 0 && !w.now(h).free && (h.move !== 'skim' || Math.abs(h.vx) > 4)) this.leave('hero', this.v.shows(h, w), h.x, top + h.z - h.y, h.face, HIS[this.n++ % 3]); } else this.n = 0; }
    for (const a of w.actors) {
      if (a === h || isSmall(a.who) && a.move !== 'charge' || a.who === 'twin' || a.who === 'child' || a.hp <= 0) continue; const y = a.z - a.y, b = this.was.get(a.id); if (!b) { this.was.set(a.id, { x: a.x, y, left: 0, pics: [], blow: '' }); continue; }
      const far = Math.hypot(a.x - b.x, y - b.y); b.x = a.x; b.y = y; const shut = w.now(a).gone || this.v.unseen(w, a), hues = THEIRS[a.who] ?? VIOLET;
      if (!a.freeze && !shut) { const blow = w.now(a).hit ? a.move : ''; if (blow && blow !== b.blow) for (const [i, [ago, back]] of TEARS.entries()) { const pic = b.pics[b.pics.length - ago]; if (pic) this.leave(a.who, pic, a.x - a.face * back, top + y, a.face, hues[i], LIVES - 4 + i * 3); } b.blow = blow; b.pics.push(this.v.shows(a, w)); if (b.pics.length > 16) b.pics.shift(); }
      if (far < FAST || far > 60 || shut) { b.left = Math.min(b.left, 0); continue; } b.left -= far; if (b.left > 0) continue; b.left = APART; this.leave(a.who, this.v.shows(a, w), a.x, top + y, a.face, hues[this.n++ % 3]);
    }
  }
  /** Behind everybody. */
  draw(cam: number) {
    const c = this.v.g; for (const q of this.all) { const k = q.age / q.lives, at = Math.min(STAGES - 1, Math.floor(k * STAGES)); c.globalAlpha = (q.who === 'hero' ? .92 : .74) - Math.floor(k * 5) * .14; this.one(q.who, q.pic, q.x - cam, q.y, q.face, q.hue, at); } c.globalAlpha = 1;
  }
  /** Somebody as a wraith, with their feet there; `at`: how far they have come apart. */
  one(who: Who, pic: string, x: number, y: number, face: number, hue: Hue, at = 0) {
    const f = this.v.frames[who][pic]; if (!f) return; const im = this.toned(who, pic, f, hue, at), c = this.v.g; c.save(); c.translate(Math.round(x * 2) / 2, Math.round(y * 2) / 2); if (this.v.flipped(who, face)) c.scale(-1, 1); c.drawImage(im, -f[4] / 2, -f[5] / 2, f[2] / 2, f[3] / 2); c.restore();
  }
  /** A drawing in four tones: what is dark on them, what is light, and what shines. Then it is torn along the way they went, a few threads more each time. */
  private toned(who: Who, pic: string, f: Frame, hue: Hue, at: number): HTMLCanvasElement {
    const key = who + pic + hue[0] + at, old = this.made.get(key); if (old) return old; const c = document.createElement('canvas'), [, , w, h] = f; c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; g.drawImage(this.v.leaf(who, f), f[0], f[1], w, h, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = new Uint32Array(d.data.buffer), to = hue.map(s => this.v.ink.color(s));
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
      const q = p[y * w + x], l = ((q & 255) * 3 + (q >> 8 & 255) * 6 + (q >> 16 & 255)) / 10, torn = at && grain(x * .035 + 3, y * .21) * .75 + grain(x * .11, y * .5 + 7) * .25 < at * .2 + .04, t = q >>> 24 < 128 || torn ? 0 : to[l < 24 ? 0 : l < 62 ? 1 : l < 128 ? 2 : 3];
      p[y * w + x] = t; if (x + 1 < w) p[y * w + x + 1] = t; if (y + 1 < h) { p[(y + 1) * w + x] = t; if (x + 1 < w) p[(y + 1) * w + x + 1] = t; }
    }
    g.putImageData(d, 0, 0); this.made.set(key, c); if (this.made.size > 90) this.made.delete(this.made.keys().next().value!); return c;
  }
}
/** What his shadow does until it strikes: it comes out of him and goes where it will stand. How far it has got, 0 to 1. */
export const steps = (wait: number, after: number) => { const k = 1 - Math.max(0, wait) / after; return k * k * (3 - 2 * k); };
/** Its drawing while it goes there. */
export const GOES = MOVES.hero.dash.steps[0].pic;
