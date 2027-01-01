// What he has, what comes at him, and which key helps: forged iron, worn keys and small signs, drawn in the pixels of the screen and not in the units of the fight.
import { AIR } from './breath';
import { CHAIN } from './chain';
import { FINE } from './ink';
import type { Ask, Held } from './hands';
import { isSmall } from './moves';
import { FLIT } from './flash';
import { Feats } from './feats';
import { gleam } from './gleam';
import type { View } from './view';
import { threat } from './warn';
import { ARMED, TURN } from './two';
import { Buoys, isBit, type Float } from './buoys';
import { LENT } from './lent';
import { EMBER, PEAL, STREET, type Actor, type Arm, type Pad, type World } from './world';

const PW = 1280, PH = 720;
/** A small alphabet, five dots across and seven down: every number is one row. It is only ever seen on a key. */
const LETTERS: Record<string, readonly number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], 0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12], ',': [0, 0, 0, 0, 12, 4, 8], '.': [0, 0, 0, 0, 0, 12, 12], '-': [0, 0, 0, 31, 0, 0, 0], ';': [0, 12, 12, 0, 12, 4, 8],
  '%': [25, 26, 2, 4, 8, 11, 19], ' ': [0, 0, 0, 0, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '!': [4, 14, 14, 14, 4, 0, 4], up: [4, 14, 31, 4, 4, 4, 0], down: [0, 4, 4, 4, 31, 14, 4], left: [0, 4, 12, 31, 12, 4, 0], right: [0, 4, 6, 31, 6, 4, 0], enter: [1, 1, 5, 13, 31, 12, 4], space: [0, 0, 0, 0, 17, 17, 31],
};
/** The four ways are drawn larger than a letter: on a key as small as this a thin arrow would be read as a plus. */
const ARROWS: Record<string, readonly number[]> = { right: [8, 12, 126, 127, 126, 12, 8], left: [8, 24, 63, 127, 63, 24, 8], up: [8, 28, 62, 127, 28, 28, 28], down: [28, 28, 28, 127, 62, 28, 8] };
/** The buttons of a controller are told apart by colour as well. */
const BUTTONS: Record<string, string> = { A: '#8fd06a', B: '#e2606a', X: '#6aa8e8', Y: '#f0c65a' };
/** What stands for a thing he does, when a finger on glass does it. */
const DOES: Record<Ask, string> = { attack: 'i_blade', jump: 'i_leap', guard: 'i_shield', rage: 'i_rage', swap: 'i_swap', left: 'i_left', right: 'i_right', up: 'i_up', down: 'i_down', skip: 'i_play' };
/** Three rows of colour for a bar: where the light falls on it, its body and its foot. */
type Fill = readonly [string, string, string];
const HP: Fill = ['#dc4a3e', '#a11622', '#5a0a15'], PALE: Fill = ['#fff3d6', '#e8d9b0', '#b39a6a'], EMBERS: Fill = ['#e8ab5a', '#ad5722', '#602a13'], FULL: Fill = ['#fff6cc', '#ffb340', '#d9601e'], BREATH: Fill = ['#d6fbff', '#6a95a4', '#1b5668'], OWED: Fill = ['#ffbe78', '#c8742c', '#6e3a18'];
const LORDS: Record<string, readonly [Fill, Fill]> = {
  angler: [['#ffdf9a', '#c98532', '#5c3512'], ['#a8f5ee', '#649797', '#125257']], collector: [['#f0d6c6', '#a87866', '#583a36'], ['#ffe6b8', '#cf9250', '#6e4224']], crowned: [['#f3e7c4', '#a9905c', '#4b3b22'], ['#dfe9fb', '#7c8cb0', '#2b3152']],
  giant: [['#cfc28a', '#8a8258', '#4c4732'], ['#a8f5ee', '#649797', '#125257']], mender: [['#a4dcc0', '#4f8a78', '#274a42'], ['#a8f5ee', '#649797', '#125257']], morrow: [['#e0a06a', '#96542f', '#4f2817'], ['#ffc070', '#d04a1c', '#6a1d0c']], sevrin: [['#dcc2a2', '#8a7362', '#463a32'], ['#ffc070', '#d04a1c', '#6a1d0c']],
  veyra: [['#c2b7db', '#685c84', '#372f48'], ['#d2bee8', '#7955aa', '#3f2a5d']], child: [['#bcd4ea', '#53789a', '#294058'], ['#ffeab8', '#d09a48', '#7a5220']], twin: [['#9ae0ee', '#2f6a82', '#16384a'], ['#a8f5ee', '#649797', '#125257']], yoke: [['#c4c08c', '#74744c', '#3c3c26'], ['#c4c08c', '#74744c', '#3c3c26']],
  ram: [['#cabcac', '#786e68', '#3c3634'], ['#ffc070', '#d04a1c', '#6a1d0c']], eel: [['#becaa5', '#637157', '#303e26'], ['#becaa5', '#637157', '#303e26']], stoker: [['#ccac98', '#7a6054', '#3e302a'], ['#ffc070', '#d04a1c', '#6a1d0c']],
};
const LONG = new Set(['yoke', 'stoker', 'mender']);
/** For so many ticks it is seen that there isn't enough in him for what he asked. */
const LACKS = 26;
/** With which move he uses what hangs there. */
const USES: Record<string, string> = { lent1: 'lent', lent2: 'lent', lent3: 'lent', howl: 'great', knell: 'bell', toss: 'chain', kindle: 'ember', flit: 'storm' };
type Box = readonly [x: number, y: number, w: number, h: number];
/** What he is shown to do: the keys in the order his fingers need them. The first ones stay down when several belong together. */
export interface Want { keys: readonly Ask[]; how?: 'press' | 'hold' | 'mash'; /** What it is for. */ sign?: string; /** What he does it with: a thing of his, shown on a plate of its own. */ thing?: string; /** 0 to 1: how much of it is done. */ part?: number; /** This is the moment. */ now?: boolean; /** One or the other, not both at once. */ either?: boolean }

export class Hud {
  /** What his hands are on, what is written on the keys, and what is pressed at this moment. */
  held: Held = 'keys'; caps: Record<Ask, string> = { attack: 'A', jump: 'S', guard: 'D', rage: 'F', swap: 'E', left: 'left', right: 'right', up: 'up', down: 'down', skip: 'enter' }; pad: Pad | null = null;
  /** What he was asked for since the last picture: a hand on glass sees its own buttons light up. */
  asked: readonly Ask[] = [];
  /** For how long somebody small still shows how much is left of him. */
  private sore = new Map<number, number>(); private bob = 0; readonly buoys: Buoys;
  /** How often he has used what hangs there: the keys for it are only shown until he knows them. And how much life he had a tick ago. */
  private used: Record<string, number> = {}; private was = ''; private had = 0;
  constructor(private v: View) { this.buoys = new Buoys(v); }
  fresh() { this.sore.clear(); this.count = -1; this.slides = 0; this.buoys.fresh(); this.had = 0; }
  tick(w: World) { this.bob++; this.buoys.tick(); const h = w.hero; if (h.hp < this.had - 1) this.buoys.knocks(-h.face); this.had = h.hp; if (h.move !== this.was) { const of = USES[h.move]; if (of) this.used[of] = (this.used[of] ?? 0) + 1; this.was = h.move; } if (w.two.since === 1) this.used.swap = (this.used.swap ?? 0) + 1; if (w.lent.turned === 1) this.used.next = (this.used.next ?? 0) + 1; for (const a of w.actors) if (a.flash > 0 && a.who !== 'hero' && isSmall(a.who)) this.sore.set(a.id, 100); for (const [id, n] of this.sore) if (n <= 1) this.sore.delete(id); else this.sore.set(id, n - 1); }

  /* ---------- pieces ---------- */
  private box(name: string) { return this.v.frames.ui[name] as unknown as Box; }
  /** A piece with its upper left corner at x, y. */
  put(c: CanvasRenderingContext2D, name: string, x: number, y: number) { const b = this.box(name); c.drawImage(this.v.img.ui, b[0], b[1], b[2], b[3], Math.round(x), Math.round(y), b[2], b[3]); }
  /** A sign with its middle at x, y. */
  icon(c: CanvasRenderingContext2D, name: string, x: number, y: number, times = 1) { if (isBit(name)) return this.buoys.icon(c, name, x, y, times); const b = this.box(name); if (b) c.drawImage(this.v.img.ui, b[0], b[1], b[2], b[3], Math.round(x - b[2] * times / 2), Math.round(y - b[3] * times / 2), b[2] * times, b[3] * times); }
  /** A frame as wide as it has to be: both ends as they were forged, and the straight iron between them as often as it takes. */
  private frame(c: CanvasRenderingContext2D, name: string, x: number, y: number, wide: number, left: number, right: number) {
    const b = this.box(name), im = this.v.img.ui, mid = b[2] - left - right; c.drawImage(im, b[0], b[1], left, b[3], x, y, left, b[3]);
    for (let at = left; at < wide - right; at += mid) { const n = Math.min(mid, wide - right - at); c.drawImage(im, b[0] + left, b[1], n, b[3], x + at, y, n, b[3]); }
    c.drawImage(im, b[0] + b[2] - right, b[1], right, b[3], x + wide - right, y, right, b[3]);
  }
  private fill(c: CanvasRenderingContext2D, x: number, y: number, wide: number, high: number, part: number, f: Fill) { const w = Math.round(wide * Math.max(0, Math.min(1, part))); if (w <= 0) return; const t = high > 9 ? 3 : 2, d = high > 9 ? 4 : 2; c.fillStyle = f[1]; c.fillRect(x, y, w, high); c.fillStyle = f[0]; c.fillRect(x, y, w, t); c.fillStyle = f[2]; c.fillRect(x, y + high - d, w, d); }
  /** One letter, or an arrow. */
  letter(c: CanvasRenderingContext2D, s: string, x: number, y: number, times: number, color: string) { const g = LETTERS[s] ?? LETTERS['-']; c.fillStyle = color; for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (g[j] >> 4 - i & 1) c.fillRect(Math.round(x) + i * times, Math.round(y) + j * times, times, times); }
  /** A short word in the menu by the fire. Says where it ends. */
  text(c: CanvasRenderingContext2D, s: string, x: number, y: number, times: number, color: string) { for (const q of s) { if (q === '>') { this.letter(c, 'right', x, y, times, color); } else if (q !== ' ') this.letter(c, q, x, y, times, color); x += (q === ' ' ? 4 : q === '.' ? 5 : 6) * times; } return x; }
  /** What is written on a key, with its middle at x: one letter, one sign, or the two of a button at the shoulder of a controller. */
  private word(c: CanvasRenderingContext2D, s: string, x: number, y: number, times: number, color: string) { if (LONGER(s)) { this.letter(c, s[0], x - 5.5 * times, y, times, color); this.letter(c, s[1], x + .5 * times, y, times, color); } else if (ARROWS[s]) { c.fillStyle = color; const l = Math.round(x - 3.5 * times), t = Math.round(y); ARROWS[s].forEach((g, j) => { for (let i = 0; i < 7; i++) if (g >> 6 - i & 1) c.fillRect(l + i * times, t + j * times, times, times); }); } else this.letter(c, s, x - 2.5 * times, y, times, color); }
  /** A key with its middle at x and its foot at y. */
  cap(c: CanvasRenderingContext2D, ask: Ask, x: number, y: number, small = false, down = false, part = 0, lit = true) {
    const glass = this.held === 'glass', pad = this.held === 'pad' && ask !== 'left' && ask !== 'right' && ask !== 'up' && ask !== 'down', name = (glass ? small ? 'box' : 'slot' : pad ? 'pad' : 'key') + (small && !glass ? 'S' : ''), b = this.box(name), im = this.v.img.ui, l = Math.round(x - b[2] / 2), t = Math.round(y - b[3]); if (!lit) c.globalAlpha *= .45;
    if (glass) { this.put(c, down ? name + '1' : name, l, t); this.icon(c, DOES[ask], x, t + b[3] / 2, small ? 1 : 1); if (!lit) c.globalAlpha /= .45; return; }
    const sink = down ? small ? 4 : 7 : 0, foot = small ? 6 : 9; if (part > 0) this.rim(c, l, t + sink, b[2], b[3] - sink, part);
    c.drawImage(im, b[0], b[1], b[2], b[3] - foot - sink, l, t + sink, b[2], b[3] - foot - sink); c.drawImage(im, b[0], b[1] + b[3] - foot, b[2], foot, l, t + b[3] - foot, b[2], foot);
    const s = this.caps[ask], n = small || LONGER(s) ? 2 : 3, face = pad ? small ? 9 : 15 : small ? 10 : 16; this.word(c, s, l + b[2] / 2, t + sink + Math.round(face - 3.5 * n), n, pad ? BUTTONS[s] ?? '#f0ead8' : '#3a2a1e'); if (!lit) c.globalAlpha /= .45;
  }
  /** A key as a picture of its own, for the page around. `--u` is one pixel of the screen the game is drawn for. */
  drawn(ask: Ask, on: Held, caps: Record<Ask, string>, small = false) {
    const was = this.held, had = this.caps, e = document.createElement('canvas'), way = /^(left|right|up|down)$/.test(ask); this.held = on === 'pad' ? 'pad' : 'keys'; this.caps = caps; const b = this.box((this.held === 'pad' && !way ? 'pad' : 'key') + (small ? 'S' : '')); e.width = b[2]; e.height = b[3]; e.className = 'cap'; e.style.width = `calc(${b[2]}*var(--k,1)*var(--u))`; e.style.height = `calc(${b[3]}*var(--k,1)*var(--u))`;
    this.cap(e.getContext('2d')!, ask, b[2] / 2, b[3], small); this.held = was; this.caps = had; return e;
  }
  /** A bright rim that closes around a key while it is held. */
  private rim(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, part: number) { const long = (w + h) * 2 + 16, n = Math.round(long * Math.min(1, part)); c.fillStyle = '#ffe9a8'; for (let i = 0; i < n; i++) { let q = i, px = x - 4, py = y - 4; const W = w + 5, H = h + 5; if (q < W) px += q; else if ((q -= W) < H) { px += W; py += q; } else if ((q -= H) < W) { px += W - q; py += H; } else py += H - (q - W); c.fillRect(px, py, 3, 3); } }

  /* ---------- what he is shown to do ---------- */
  /** Over his head, or wherever it is wanted: the keys, and above them what they are for. In pixels, `y` is their foot. */
  want(c: CanvasRenderingContext2D, q: Want, x: number, y: number) {
    this.asked = q.keys; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; const t = this.bob, keys = q.keys, glass = this.held === 'glass', gap = 22, wide = keys.reduce((n, k) => n + this.box(glass ? 'slot' : this.held === 'pad' && !/^(left|right|up|down)$/.test(k) ? 'pad' : 'key')[2], 0) + gap * (keys.length - 1);
    x = Math.round(Math.max(wide / 2 + 12, Math.min(PW - wide / 2 - 12, x))); y = Math.round(Math.max(118, y)); let at = x - wide / 2;
    for (const [i, k] of keys.entries()) {
      const w = this.box(glass ? 'slot' : this.held === 'pad' && !/^(left|right|up|down)$/.test(k) ? 'pad' : 'key')[2], last = i === keys.length - 1, beat = q.how === 'mash' ? t % 12 < 6 : q.how === 'hold' ? t % 90 > 12 : last ? t % 44 < 12 : t % 44 < 30 && t % 44 >= 0, real = this.pad && (k === 'attack' ? this.pad.attack : k === 'jump' ? this.pad.jump : k === 'guard' ? this.pad.guard : k === 'rage' ? this.pad.rage : k === 'swap' ? this.pad.swap : k === 'left' ? this.pad.x < -.3 : k === 'right' ? this.pad.x > .3 : k === 'up' ? this.pad.z < -.3 : k === 'down' ? this.pad.z > .3 : false);
      this.cap(c, k, at + w / 2, y, false, !!real || !q.now && beat, last ? q.now && !q.part ? 1 : q.part ?? 0 : 0); at += w; if (!last) { if (!q.either) { this.letter(c, '+', at + gap / 2 - 5, y - 32, 2, '#0b0f18'); this.letter(c, '+', at + gap / 2 - 6, y - 33, 2, '#f4ead2'); } at += gap; }
    }
    if (q.sign && !glass) this.icon(c, q.sign, x, y - 66 - (q.now ? 3 : 0)); if (q.thing) { const b = this.box('slot'), t2 = y - 50 - b[3]; this.put(c, 'slot', x - b[2] / 2, t2); this.icon(c, q.thing, x, t2 + b[3] / 2); } c.setTransform(FINE, 0, 0, FINE, 0, 0);
  }
  /** The same over somebody's head. */
  /** How far the picture has been moved up, where the ground has heights. */
  up = 0;
  over(a: Actor, w: World, q: Want, high = 66) { this.want(this.v.g, q, (a.x - w.cam) * FINE, (STREET.top + this.up + a.z - a.y - high) * FINE + Math.round(Math.sin(this.bob / 14) * 2)); }

  /* ---------- the fight ---------- */
  /** Whoever is about to strike him gleams (gleam.ts). */
  warn(w: World) {
    if (w.turned) return; // it is his own hand
    if (w.scene || w.great || w.hero.hp <= 0) return;
    for (const a of w.actors) {
      if (a === w.hero || !this.sees(a)) continue; const n = threat(a, w); if (n) gleam(this.v, a, w, n.help, n.wait);
    }
  }
  /** Something is missing here: what, and that it doesn't open without it. In pixels, `y` is its foot. */
  lack(c: CanvasRenderingContext2D, sign: string, x: number, y: number) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; const b = this.box('slot'), l = Math.round(x - b[2] / 2), t = Math.round(y - b[3]); this.put(c, 'slot', l, t); const a = c.globalAlpha; c.globalAlpha = a * (this.bob % 60 < 40 ? .85 : .35); this.icon(c, sign, x, t + b[3] / 2); c.globalAlpha = a; this.icon(c, 'i_lock', x + b[2] / 2 - 4, t + b[3] - 6); c.setTransform(FINE, 0, 0, FINE, 0, 0);
  }
  /** In the dark nobody is warned of what he can't see. */
  sees: (a: Actor) => boolean = () => true;
  private foes(c: CanvasRenderingContext2D, w: World) {
    for (const a of w.actors) { const n = this.sore.get(a.id); if (!n || a.hp <= 0 || a.grim || !this.sees(a)) continue; const x = Math.round((a.x - w.cam) * FINE) - 24, y = Math.round((STREET.top + this.up + a.z - a.y - TALL(a) + 10) * FINE); c.fillStyle = '#0b0c10'; c.fillRect(x - 2, y - 2, 52, 10); c.fillStyle = '#4a4744'; c.fillRect(x - 1, y - 1, 50, 8); c.fillStyle = '#141216'; c.fillRect(x, y, 48, 6); this.fill(c, x, y, 48, 6, a.hp / a.max, HP); }
  }
  /** `hp` and `boss`: how much was left a moment ago. `see`: 1 in the fight, 0 in a scene. */
  gauges(w: World, hp: number, boss: number, all: number) {
    const see = all * (1 - Feats.hold(w.great)); // something great has the picture to itself: only what is left of the other one stays
    if (all < .05 || w.stretch?.leads) return; const c = this.v.g, h = w.hero; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; this.foes(c, w); const up = Math.round((1 - see) * -170);
    // his blade, his life, and what burns in him
    const b = this.buoys, life = Math.round(262 * Math.min(1.8, h.max / 100) / 2) * 2, X = 92, L = 30 + up, Y = L + 4, share = (n: number) => Math.round(life * Math.max(0, Math.min(1, n)) / 2) * 2; b.stick(c, 'life', X - 8, L, life + 16); this.fill(c, X, Y, life, 12, hp / h.max, PALE);
    if (w.owed.left > .3 && (w.owed.wait > 24 || this.bob % 8 > 2)) { this.fill(c, X, Y, life, 12, (h.hp + w.owed.left) / h.max, OWED); const to = X + share((h.hp + w.owed.left) / h.max), from = X + share(h.hp / h.max); c.fillStyle = '#fff0c8'; c.fillRect(Math.max(from, to - 2), Y, Math.min(2, to - from), 12); if (this.bob % 16 < 8) c.fillRect(from, Y, to - from, 2); } this.fill(c, X, Y, life, 12, h.hp / h.max, h.hp < 28 && this.bob % 20 < 8 ? ['#ffd0c8', '#f0485a', '#a5132f'] : HP);
    if (w.owed.shine) { const a = share((h.hp - w.owed.gave) / h.max), b = share(h.hp / h.max); c.save(); c.beginPath(); c.rect(X + a, Y, b - a, 12); c.clip(); this.fill(c, X, Y, life, 12, 1, w.owed.shine > 8 ? PALE : FULL); c.restore(); }
    c.fillStyle = 'rgba(8,6,10,.55)'; for (let i = 25; i < h.max; i += 25) c.fillRect(X + share(i / h.max), Y, 2, 12); b.binds(c, 'life', X - 8, L, life + 16);
    const air = w.sunk?.air ?? w.stretch?.air ?? null, burns = air !== null || w.knows('great') || w.gifts.size > 0 || w.lent.here(w); // what burns in him is only shown once it is good for something
    const R = L + 27, deep = air !== null ? air / AIR.most : w.rage / 100, full = air === null && !w.rise && w.rage >= 100, WIDE = 180; if (burns) {
      b.stick(c, 'rage', X - 8, R, WIDE + 16); this.fill(c, X, R + 4, WIDE, 6, Math.round(deep * WIDE / 2) * 2 / WIDE, air !== null ? deep < .26 && this.bob % 20 < 10 ? ['#ffffff', '#e8fdff', '#8fd0d2'] : BREATH : full ? this.bob % 16 < 8 ? FULL : ['#ffffff', '#ffd27a', '#f08a2c'] : EMBERS);
      if (w.hot > 0) { c.fillStyle = '#ffeaa4'; c.fillRect(X, R + 8, Math.round(WIDE * w.hot / EMBER.burns / 2) * 2, 2); }
      if (air === null && w.lent.here(w)) { const at = X + Math.round(WIDE * w.lent.price / 200) * 2, has = X + Math.round(WIDE * deep / 2) * 2; if (w.lent.lack < LACKS && this.bob % 8 < 5) { c.fillStyle = '#d8574a'; c.fillRect(has, R + 4, at - has, 6); } c.fillStyle = w.rage >= w.lent.price ? '#5a2410' : '#e8c386'; c.fillRect(at, R + 4, 2, 6); } // so much the sea wants for it
      b.binds(c, 'rage', X - 8, R, WIDE + 16);
    }
    if (air === null && !w.rise && !w.turned) this.hangs(c, w, X + 26, burns ? R + 16 : L + 24, full); b.large(c, 54, up, air !== null ? 'i_air' : w.stretch?.unarmed ? '' : ARMED[w.arm], w.two.since); // in the well there is nothing in it
    if (w.run) { c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = see; this.v.lights.carried(w, w.run, w.scars!); c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0); }
    if (w.land && !w.run && !this.counted) this.silver(c, w); this.lord(c, w, boss, Math.round((1 - all) * 100)); c.setTransform(FINE, 0, 0, FINE, 0, 0);
  }
  /** What he has, in the corner where nothing else is: only while something comes or goes. The number runs after what has reached him, and the piece beside it turns with every one that does. */
  /** It is seen somewhere else just now. */ counted = false; private count = -1; private slides = 0; private spins = 0;
  private silver(c: CanvasRenderingContext2D, w: World) {
    const p = w.purse, to = p.shown; if (this.count < 0) this.count = to; const d = to - this.count; if (d) { this.count += Math.sign(d) * Math.max(1, Math.round(Math.abs(d) * .16)); if (Math.abs(to - this.count) < 1) this.count = to; } this.slides = Math.max(0, Math.min(1, this.slides + (p.shows > 0 || d ? .12 : -.06))); if (!this.slides) return; if (p.rang < 12) this.spins++; else if (this.spins % 12) this.spins++;
    this.sum(c, PW - 78, 27 - Math.round((1 - this.slides) ** 2 * 70), this.count, 3, Math.floor(this.spins / 1.5), p.rang < 5);
  }
  /** A number with the silver before it, its right end at x. */
  sum(c: CanvasRenderingContext2D, x: number, y: number, n: number, times: number, pic = 0, lit = false, iron = false, color = '#efe4c6') { const s = String(n), wide = s.length * 6 * times - times, l = x - wide; for (const [i, q] of [...s].entries()) { this.letter(c, q, l + i * 6 * times + 2, y + 2, times, '#0b0a0c'); this.letter(c, q, l + i * 6 * times, y, times, lit ? '#fffdf0' : color); } this.v.mint.sign(c, l - 6 * times, y + Math.floor(7 * times / 2), times + (lit ? 1 : 0), pic, iron); return l - 10 * times; }
  /** The frame, but not over what fills it. */
  private frameHoles(c: CanvasRenderingContext2D, name: string, x: number, y: number, wide: number, left: number, right: number, [hx, hy, hw, hh]: Box) { const b = this.box(name); c.save(); c.beginPath(); c.rect(x, y, wide, hy); c.rect(x, y + hy + hh, wide, b[3] - hy - hh); c.rect(x, y + hy, hx, hh); c.rect(x + hx + hw, y + hy, wide - hx - hw, hh); c.clip(); this.frame(c, name, x, y, wide, left, right); c.restore(); }
  /** The small keys under a box, close together, with their middle at x and their upper edge at y: the same worn keys as over his head. */
  private under(c: CanvasRenderingContext2D, keys: readonly Ask[], x: number, y: number, lit: boolean) { const wide = this.wide(keys); let at = x - wide / 2; for (const k of keys) { const n = this.small(k); this.cap(c, k, at + n / 2, y + 28, true, false, 0, lit); at += n + 1; } }
  private small(k: Ask) { return this.box(this.held === 'pad' && !/^(left|right|up|down)$/.test(k) ? 'padS' : 'keyS')[2]; }
  private wide(keys: readonly Ask[]) { return keys.reduce((n, k) => n + this.small(k) + 1, -1); }
  /** What hangs from it: the blade on his back, which can follow a blow of the other one as soon as its glass is full, what the sea lends him, and whatever else he can let loose. */
  private hangs(c: CanvasRenderingContext2D, w: World, x: number, y: number, full: boolean) {
    const knows = (of: string, n = 2) => (this.used[of] ?? 0) >= n, list: { f: Float; keys: readonly Ask[] | null }[] = [], lent = w.lent, t = w.two;
    if (t.spare) list.push({ f: { sign: ARMED[t.spare], part: 1 - t.rest / TURN.again, ready: !t.rest, pale: true, taken: t.since }, keys: knows('swap', 3) ? null : ['swap'] });
    if (lent.loan && lent.here(w)) list.push({ f: { sign: LENT[lent.loan].sign, part: w.rage / lent.price, ready: w.rage >= lent.price, taken: lent.turned, lacks: lent.lack < LACKS }, keys: !knows('lent', 3) ? full && w.knows('great') ? ['up', 'rage'] : ['rage'] : lent.all.length > 1 && !knows('next') ? ['up', 'swap'] : null });
    if (w.knows('great')) list.push({ f: { sign: 'i_rage', part: w.rage / 100, ready: full }, keys: knows('great', 1) || !full ? null : ['rage'] });
    for (const [gift, price, sign, keys] of [['bell', PEAL.price, 'i_bell', ['guard', 'attack']], ['chain', CHAIN.price, 'i_chain', ['guard', 'jump']], ['ember', EMBER.price, 'i_flame', ['guard', 'rage']], ['storm', FLIT.price, 'i_bolt', ['guard', 'right', 'jump']]] as const) if (w.gifts.has(gift)) list.push({ f: { sign, part: w.rage / price, ready: w.rage >= price && !(gift === 'ember' && w.hot > 0) }, keys: knows(gift) ? null : keys });
    for (const [i, { f, keys }] of list.entries()) { const wide = keys && this.held !== 'glass' ? Math.max(50, this.wide(keys)) : 50, at = x + Math.round((wide - 50) / 2), foot = this.buoys.small(c, at, y, i, [4, 8, 2, 6][i % 4], f); if (keys && f.ready && this.held !== 'glass') this.under(c, keys, at, foot - 2, true); x += wide + 10; }
  }
  /** He has just taken the other one in his hand: for a moment it hangs over him. */
  takes(a: Actor, w: World) {
    const loan = w.lent.turned < w.two.since, n = loan ? w.lent.turned : w.two.since; if (n > 26 || n > 20 && n % 4 < 2 || this.v.lesson) return; const c = this.v.g, x = Math.round((a.x - w.cam) * FINE), y = Math.round((STREET.top + this.up + a.z - a.y - 70) * FINE) - Math.min(14, n * 3); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; this.buoys.small(c, x, y - 66, 9, 0, { sign: loan ? LENT[w.lent.loan!].sign : ARMED[w.arm], part: 1, ready: true, pale: true }); c.setTransform(FINE, 0, 0, FINE, 0, 0);
  }
  /** What he can let loose, one box each, with room between them, and the keys for it under it. What is not ready yet is dark, and a line under it shows how far it is. */
  private powers(c: CanvasRenderingContext2D, w: World, x: number, y: number, full: boolean) {
    const list: [sign: string, ready: boolean, keys: readonly Ask[], part: number][] = w.knows('great') ? [['i_rage', full, ['rage'], w.rage / 100]] : []; for (const [gift, price, sign, keys] of [['bell', PEAL.price, 'i_bell', ['guard', 'attack']], ['chain', CHAIN.price, 'i_chain', ['guard', 'jump']], ['ember', EMBER.price, 'i_flame', ['guard', 'rage']], ['storm', FLIT.price, 'i_bolt', ['guard', 'right', 'jump']]] as const) if (w.gifts.has(gift)) list.push([sign, w.rage >= price && !(gift === 'ember' && w.hot > 0), keys, w.rage / price]);
    for (const [sign, ready, keys, part] of list) {
      const wide = this.held === 'glass' ? 44 : Math.max(44, this.wide(keys)), l = x + Math.round((wide - 44) / 2); this.put(c, ready ? 'box1' : 'box', l, y); if (!ready) c.globalAlpha = .42; this.icon(c, sign, l + 22, y + 20); c.globalAlpha = 1;
      if (!ready && part < 1) { c.fillStyle = '#0e0f13'; c.fillRect(l + 6, y + 34, 32, 4); c.fillStyle = '#d9702a'; c.fillRect(l + 7, y + 35, Math.round(30 * Math.max(0, part)), 2); }
      if (this.held !== 'glass') this.under(c, keys, x + wide / 2, y + 45, ready); x += wide + 15;
    }
  }
  /** Whoever keeps the place: thorns, and an eye that lights up when it gets serious. */
  private lord(c: CanvasRenderingContext2D, w: World, was: number, down: number) {
    const b = w.boss; if (!b || b.hp <= 0) return; const wide = LONG.has(b.who) ? 430 : 535, x = Math.round((PW - wide) / 2), y = PH - 80 + down, inner = wide - 112, tones = LORDS[b.who] ?? LORDS.giant, serious = w.phase === 2, f = tones[serious ? 1 : 0];
    c.fillStyle = '#0e0f13'; c.fillRect(x + 54, y + 35, inner + 4, 15); this.fill(c, x + 56, y + 36, inner, 13, was, PALE); this.fill(c, x + 56, y + 36, inner, 13, b.hp / b.max, f); if (b.who === 'ram' || b.who === 'eel' || b.who === 'angler' || b.who === 'collector') { c.fillStyle = '#0b0c10'; for (const u of [1, 2]) c.fillRect(x + 56 + Math.round(inner * u / 3) - 2, y + 36, 4, 13); }
    const F = this.box('boss'), half = Math.floor(F[2] / 2), side = Math.floor((wide - 116) / 2), im = this.v.img.ui; c.save(); c.beginPath(); c.rect(x, y, wide, 36); c.rect(x, y + 49, wide, 40); c.rect(x, y + 36, 56, 13); c.rect(x + 56 + inner, y + 36, 60, 13); c.clip();
    c.drawImage(im, F[0], F[1], side, F[3], x, y, side, F[3]); c.drawImage(im, F[0] + half - 58, F[1], 116, F[3], x + side, y, 116, F[3]); c.drawImage(im, F[0] + F[2] - (wide - side - 116), F[1], wide - side - 116, F[3], x + side + 116, y, wide - side - 116, F[3]); c.restore();
    if (!serious || this.bob % 40 < 32) { const cx = x + Math.round(wide / 2) - 1, cy = y + 20; c.fillStyle = f[2]; c.fillRect(cx - 5, cy - 4, 11, 9); c.fillRect(cx - 4, cy - 5, 9, 11); c.fillStyle = f[1]; c.fillRect(cx - 3, cy - 3, 7, 7); c.fillStyle = f[0]; c.fillRect(cx - 1, cy - 2, 3, 3); }
  }
}
/** LB, RB: the only things written on a key that are longer than one sign. */
const LONGER = (s: string) => s.length === 2 && !LETTERS[s];
/** How high above his feet a sign for somebody hangs, in units. */
const HIGH: Partial<Record<Actor['who'], number>> = { giant: 122, morrow: 118, sevrin: 118, stoker: 106, yoke: 106, ram: 150, mender: 98, veyra: 96, child: 84, husk: 82, bearer: 76, whaler: 74, jailer: 72, warden: 74, hound: 46, wretch: 42, lurer: 52, shrike: 44, eel: 60, angler: 202, listener: 74, mower: 66, collector: 150, crowned: 116 };
const TALL = (a: Actor) => a.who === 'angler' && a.move === 'heave' ? 58 : HIGH[a.who] ?? 66;
