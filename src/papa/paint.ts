// Paints the story pictures (tale.ts): a slow drift up or down behind the two black bars, a pixel at a time, crossfades, and small living things on top. Never zooms.
import { Films } from './film';
import { shed, streak } from './glow';
import { grain } from './ink';
import { CLAIM, CLASP, HANDS, LETS, TALES, tallyAt, type Living, type Panel, type Shot } from './tale';

const W = 640, H = 360, PX = W / 1280, LID = 24;
interface Speck { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; color: string; fall: number }
/** Where each group of strokes stands on the wall, in the order he scratched them: nearest his hand first. */
const GROUPS: readonly (readonly [number, number, number, number])[] = [[604,440,92,72],[528,412,80,84],[576,500,68,72],[408,388,108,100],[644,528,84,64],[504,520,80,76],[624,204,64,68],[324,480,96,72],[644,140,84,64],[564,120,76,72],[648,664,64,56],[484,648,92,76],[240,448,96,80],[804,644,68,80],[252,224,84,84],[332,144,92,84],[460,92,88,64],[268,624,124,96],[504,40,84,56],[212,144,100,68],[676,12,52,60],[192,604,88,84],[1112,384,64,60],[828,32,56,68],[140,204,92,80],[348,16,104,116],[596,-4,68,44],[896,24,68,68],[228,56,100,72],[1140,200,56,64],[4,340,104,88],[68,588,112,92],[116,104,104,84],[116,16,112,72],[1220,112,48,60],[-4,40,92,100]];
/** Pictures come apart in squares of this many pixels. */
const SQUARE = 8, COLS = 1280 / SQUARE, ROWS = 720 / SQUARE;
/** In which order the squares go, 0 to 1: in patches, with a ragged edge. With `last` those around this square go last, and everything far from it goes first. */
const order = (last?: readonly [x: number, y: number]) => {
  const all = Array.from({ length: COLS * ROWS }, (_, i) => { const x = i % COLS, y = i / COLS | 0, rough = grain(x / 11, y / 11) * .5 + grain(x / 4 + 40, y / 4) * .3 + grain(x + .5, y + .5) * .2; return last ? rough * .3 - Math.hypot(x - last[0], (y - last[1]) * 1.3) / 100 : rough; });
  const out = new Float32Array(all.length); all.map((_, i) => i).sort((p, q) => all[p] - all[q]).forEach((at, i) => { out[at] = i / all.length; }); return out;
};
const half = (v: number) => Math.round(v * 2) / 2;
const ease = (k: number) => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
const pick = <T>(l: readonly T[]) => l[Math.random() * l.length | 0];

export class Painter {
  private specks: Speck[] = []; private time = 0;
  /** 0 to 1 while the being speaks: its light burns brighter, and any other light goes low. */
  loud = 0;
  /** Her hand in his, 1 to 0, and for how many seconds she has been gone. */
  grip = 1; lost = 0;
  /** The paintings that have a film. */
  readonly films = new Films(['raid-door', 'cell-fury', 'cell-free', 'ship-far']);
  constructor(private c: CanvasRenderingContext2D, private img: Record<string, HTMLImageElement>) {}
  fresh() { this.specks = []; }
  private squares: HTMLCanvasElement | null = null; private sheet: HTMLCanvasElement | null = null; private patches: Float32Array | null = null; private inward: Record<string, Float32Array> = {};
  /** The squares that have gone when `k` of the picture has, in black. */
  private gone(by: Float32Array, k: number): HTMLCanvasElement {
    const m = this.squares ??= Object.assign(document.createElement('canvas'), { width: COLS, height: ROWS }), g = m.getContext('2d')!, d = g.createImageData(COLS, ROWS); for (let i = 0; i < by.length; i++) if (by[i] < k) d.data[i * 4 + 3] = 255; g.putImageData(d, 0, 0); return m;
  }
  /** A picture that has only come through in those squares. */
  private through(im: CanvasImageSource, k: number): HTMLCanvasElement {
    const m = this.gone(this.patches ??= order(), k), s = this.sheet ??= Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }), g = s.getContext('2d')!;
    g.globalCompositeOperation = 'copy'; g.imageSmoothingEnabled = false; g.drawImage(m, 0, 0, 1280, 720); g.globalCompositeOperation = 'source-in'; g.drawImage(im, 0, 0, 1280, 720); return s;
  }
  /** How long this picture has waited for a press. What moves in it goes on. */
  private stood = 0; private was = -1;
  private now(name: Panel, t: number) { const s = TALES[name].shots; let i = s.length - 1; while (i > 0 && s[i].at > t) i--; return i; }

  tick(name: Panel, t: number) {
    this.time++; if (t === this.was) this.stood += 1 / 60; this.was = t; const s = TALES[name].shots[this.now(name, t)], has = (l: Living) => !!s.living?.includes(l), k = this.time;
    if (t - s.at < 1 / 60) { this.specks = []; this.stood = 0; }
    const put = (x: number, y: number, vx: number, vy: number, life: number, color: string, size = 1, fall = 0) => this.specks.push({ x, y, vx, vy, age: 0, life, size, color, fall });
    if (has('embers') && k % 2 === 0) put(Math.random() * 700, 330 + Math.random() * 40, -.6 - Math.random(), -1 - Math.random() * 1.6, 150, pick(['#ff8a3c', '#ffc873', '#ff8a3c']), Math.random() < .3 ? 2 : 1, -.004);
    if (has('hearth') && k % 34 === 0) put(470 + Math.random() * 60, 236, -.1 - Math.random() * .2, -.4 - Math.random() * .4, 90, '#ffb15c', 1, -.002);
    if (has('drip') && k % 19 === 0) put(60 + Math.random() * 520, 20, 0, 1, 90, '#a8d4e0', 1, .12);
    if (has('ash') && k % 4 === 0) put(Math.random() * 720, 10, -.25 - Math.random() * .3, .35 + Math.random() * .4, 420, pick(['#8d8a86', '#5d5a58', '#c56a3a']));
    if (has('bubbles') && k % 5 === 0) put(150 + Math.random() * 340, 330, (Math.random() - .5) * .2, -.5 - Math.random() * .9, 260, pick(['#9fd6e6', '#5d8fa6']), Math.random() < .25 ? 2 : 1);
    if (has('hands') && t > HANDS.slip && t < HANDS.slip + .7) for (let i = 0; i < 4; i++) put(330 + Math.random() * 60, 196 + Math.random() * 16, (Math.random() - .3) * 2.4, -Math.random() * 2, 36, pick(['#d6fbff', '#8fb7d8']), Math.random() < .4 ? 2 : 1, .12);
    if (has('claims') && t - s.at > CLAIM.at && t - s.at < CLAIM.at + .5) for (let i = 0; i < 6; i++) put(270 + Math.random() * 100, 130 + Math.random() * 60, (Math.random() - .5) * 2.2, -.6 - Math.random() * 2, 120, pick(['#9fd6e6', '#5d8fa6', '#d6fbff']), Math.random() < .4 ? 2 : 1, -.004);
    if (has('lets') && t - s.at > LETS.from && t - s.at < LETS.open && k % 2) put(280 + Math.random() * 90, 230 + Math.random() * 50, (Math.random() - .5) * .8, -.5 - Math.random(), 200, pick(['#9fd6e6', '#5d8fa6']), 1);
    this.specks = this.specks.filter(b => { b.x += b.vx; b.y += b.vy; b.vy += b.fall; return ++b.age < b.life && b.y < 340; });
  }
  /** `quake` shakes the whole picture. */
  draw(name: Panel, t: number, quake: number) {
    const c = this.c, tale = TALES[name], i = this.now(name, t), s = tale.shots[i];
    c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.imageSmoothingEnabled = false;
    const sy = (Math.random() - .5) * quake * 1.4, seen = s.fade ? Math.min(1, (t - s.at) / s.fade) : 1;
    if (seen < 1 && i) this.shot(tale.shots[i - 1], s.at, t, sy);
    c.globalAlpha = s.melts ? 1 : ease(seen); this.shot(s, tale.shots[i + 1]?.at ?? tale.len, t, sy, s.melts ? seen : 1); c.globalAlpha = 1;
    if (this.loud > .02 && !s.living?.includes('lure')) { c.fillStyle = `rgba(2,4,10,${.4 * this.loud})`; c.fillRect(0, 0, W, H); }
    for (const b of this.specks) { c.globalAlpha = Math.min(1, (b.life - b.age) / 12) * seen; c.fillStyle = b.color; c.fillRect(half(b.x), half(b.y), b.size, b.size); } c.globalAlpha = 1;
  }
  /** The great hand under the sea, one of its three drawings: open, closing, shut. `top` in pixels of the picture. */
  private claw(i: number, top: number, x: number, y: number) { this.c.drawImage(this.img['sea-claw'], i * 680, 0, 680, 680, x + 150, half(y + top * PX), 340, 340); }
  private pair(top: number, x: number, y: number) { this.c.drawImage(this.img['sea-pair'], x + 260, half(y + top * PX), 120, 130); }
  private shot(s: Shot, end: number, t: number, sy: number, come = 1) {
    const c = this.c, long = end - s.at, way = Math.min(LID * 1.7, long * 3.4), part = (t - s.at) / long, a = c.globalAlpha, w = W, h = H;
    const x = 0, y = half(Math.max(-LID, Math.min(LID, -(s.drift ?? 1) * (part - .5) * way + sy))), im = this.img[s.pic], has = (l: Living) => !!s.living?.includes(l), k = this.time;
    const seen = this.films.at(s.pic, t - s.at + this.stood) ?? im; c.drawImage(come < 1 ? this.through(seen, come) : seen, x, y, w, h);
    if (s.gleam) { // the light on the water: short glints that come and go
      const [l, u, wd, ht, color] = s.gleam; c.globalCompositeOperation = 'lighter'; c.fillStyle = color;
      for (let i = 0; i < 46; i++) { const long = 40 + i * 7 % 50, at = k / long + i * .618, turn = Math.floor(at), v = grain(i * 9.13, turn * 5.77 + i * 1.9), deep = Math.max(0, Math.min(1, v * 1.5 - .25)); c.globalAlpha = a * Math.sin((at - turn) * Math.PI) * .55; c.fillRect(half(x + (l + wd * Math.max(0, Math.min(1, grain(turn * 7.31 + i * 3.7, i) * 1.7 - .35))) * PX), half(y + (u + ht * deep) * PX), 2 + deep * 5 + i % 3, .5 + (deep > .6 ? .5 : 0)); }
      c.globalAlpha = a; c.globalCompositeOperation = 'source-over';
    }
    if (has('hands') || has('grip')) {
      const his = has('grip'), held = his ? 1 - this.grip : Math.min(1, (t - s.at) / (HANDS.slip - s.at)), k2 = Math.max(0, (his ? this.lost : t - HANDS.slip) / HANDS.over), away = Math.pow(Math.min(1.25, k2), 1.7), shiver = k2 > 0 ? .3 : .5 + held;
      const pull = held * (his ? 11 : 5), mx = pull * (his ? .5 : 1) + Math.min(1, k2 * 2) * 10 + (Math.random() - .5) * shiver, gx = pull + away * 190 + (Math.random() - .5) * shiver, gy = Math.sin(k / 21) * 1.2 + away * 20;
      c.drawImage(this.img['raid-hand-girl'], x + gx, y + gy, w, h); c.drawImage(this.img['raid-hand-man'], x + mx, y + Math.sin(k / 26) * .8, w, h);
    }
    if (has('clasp')) { // down there, in the dark. They are pulled apart again; and then his hand closes, and it stays closed
      const e = CLASP, apart = Math.min(1, Math.max(0, (t - s.at - e.from) / (e.at - s.at - e.from))), k2 = t > e.at ? Math.min(1, (t - e.at) / e.closes) : 0, ease2 = k2 * k2 * (3 - 2 * k2), wide = 26 + apart * 46 + Math.sin(k / 34) * 2.4, gx = wide * (1 - ease2) - 85 * ease2, mx = -wide * .28 * (1 - ease2) + 12 * ease2, sway = Math.sin(k / 47) * 1.6;
      c.drawImage(this.img['sea-hand-girl'], half(x + gx), half(y + 5 * (1 - ease2) - 8 * ease2 + sway), w, h); c.drawImage(this.img['sea-hand-man'], half(x + mx), half(y - 3 * (1 - ease2) + sway * .8), w, h);
    }
    if (has('claims')) { // the two of them up in the light, and under them, out of the dark, what she has sold herself to
      const e = t - s.at, up = ease(e / CLAIM.there), shut = ease((e - CLAIM.at) / (CLAIM.shut - CLAIM.at)), down = Math.max(0, e - CLAIM.shut), pulls = 34 * shut + 46 * down * down, py = 104 + Math.min(26, e * 9) + Math.sin(k / 47) * 2 + pulls;
      if (e < CLAIM.at) { this.claw(0, 720 - 392 * up, x, y); this.pair(py, x, y); } else { this.pair(py, x, y); this.claw(e < CLAIM.shut ? 1 : 2, e < CLAIM.shut ? 268 : 216 + pulls, x, y); }
    }
    if (has('lets')) { // and it opens again
      const e = t - s.at, sinks = Math.max(0, e - LETS.open) / (LETS.gone - LETS.open); if (sinks < 1) this.claw(e < LETS.from ? 2 : e < LETS.open ? 1 : 0, e < LETS.from ? 372 : e < LETS.open ? 420 + (e - LETS.from) * 40 : 500 + sinks * sinks * 90 + sinks * 130, x, y);
    }
    if (has('tally')) GROUPS.forEach((g, i) => {
      const seen = Math.min(1, (t - tallyAt(i)) / .3); if (seen <= 0) return;
      const l = Math.max(0, g[0]), u = Math.max(0, g[1]), wd = (g[0] + g[2] - l) * seen, ht = g[1] + g[3] - u; if (wd > 1) c.drawImage(this.img['cell-years'], l, u, wd, ht, x + l * PX, y + u * PX, wd * PX, ht * PX);
    });
    if (has('lure')) { const p = .5 + Math.sin(k / 17) * .3 + Math.sin(k / 41) * .2, [lx, ly] = LURE[s.pic], r = 70 + this.loud * 26; shed(c, s.pic.startsWith('ship') ? 'cold' : 'warm', x + lx * PX, y + ly * PX, r, r, p * .55 + this.loud * .4); }
    if (has('flicker')) { c.fillStyle = `rgba(255,120,40,${.05 + Math.sin(k / 5) * .02 + Math.sin(k / 13) * .02})`; c.fillRect(0, 0, W, H); }
    if (has('hearth')) { c.fillStyle = `rgba(255,150,60,${.035 + Math.sin(k / 9) * .012 + Math.sin(k / 23) * .015})`; c.fillRect(0, 0, W, H); }
    if (has('drains')) c.drawImage(this.gone(this.inward[s.pic] ??= order(HERS[s.pic]), (t - s.at - .7) / (long - 2.4)), x, y, w, h);
    if (has('rain')) { for (let i = 0; i < 90; i++) { const v = 8 + i % 5, rx = ((i * 97.3 - k * 2.4) % 700 + 700) % 700 - 30, ry = (i * 53.7 + k * v) % 400 - 20; c.fillStyle = i % 3 ? '#4d6484' : '#93abc9'; streak(c, rx, ry, 3, i % 3 ? 7 : 12); } }
  }
}
/** His wall on a run: as many strokes as he has set out, five to a group. The last one is scratched while one looks on. */
export function scratched(c: CanvasRenderingContext2D, img: Record<string, HTMLImageElement>, n: number, k: number) {
  c.drawImage(img['cell-wall'], 0, 0, W, H); if (n > GROUPS.length * 5) n = GROUPS.length * 5, k = 1;
  GROUPS.forEach((g, i) => {
    const l = Math.max(0, g[0]), u = Math.max(0, g[1]), wide = g[0] + g[2] - l, high = g[1] + g[3] - u;
    for (let j = 0; j < 5 && i * 5 + j < n; j++) { const part = i * 5 + j === n - 1 ? k : 1, x = l + wide * j / 5, tall = high * part; if (tall > 1) c.drawImage(img['cell-years'], x, u, wide / 5, tall, x / 2, u / 2, wide / 10, tall / 2); }
  });
}
/** Where she is in the pictures the dark eats up, as a square of them: what goes last. */
const HERS: Record<string, readonly [x: number, y: number]> = { home: [108, 47], 'gaol-wall': [97, 39] };
/** The being's small warm light, or the lantern in the ship, in pixels of each picture. */
const LURE: Record<string, readonly [x: number, y: number]> = { 'cell-deep': [631, 293], 'deal-light': [596, 313], 'deal-hand': [668, 148], 'deal-grip': [680, 275], 'ship-far': [753, 399], 'ship-light': [767, 474] };
