// Light, haze, rain and the dark at the rim, laid on in a few flat steps with hard edges.
// Nothing here is smooth and nothing is mixed out of dots. A dot is one unit, two pixels wide. A light that flickers changes between sizes and strengths that differ enough to be seen as steps.
import { cut, FINE, grain, patch } from './ink';

const W = 640, H = 360;
export type Glow = 'cold' | 'warm' | 'fire' | 'blood' | 'violet' | 'dark';
const RGB: Record<Glow, readonly [number, number, number]> = { cold: [120, 220, 235], warm: [255, 214, 150], fire: [255, 128, 40], blood: [255, 66, 52], violet: [176, 140, 255], dark: [0, 0, 0] };
/** How strong it is from the middle to the edge. The dark is cut open with one that has a wide, even middle. */
const FADES = { lamp: [[0, .55], [.34, .24], [.8, .06], [1, 0]], hole: [[0, 1], [.34, .94], [.6, .62], [.82, .24], [1, 0]] } as const;
const STEPS = { lamp: 5, hole: 7 };
const painted = new Map<string, HTMLCanvasElement>();
const board = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const px = (v: number) => Math.round(v * FINE) / FINE;
/** `v` in whole steps, with a hard edge between two of them. */
const step = (v: number, x: number, y: number) => { const f = Math.floor(v); return f + ((v - f - .5) * 1.9 + .5 > cut(x, y) ? 1 : 0); };
function along(l: readonly (readonly [number, number])[], d: number) { for (let i = 1; i < l.length; i++) if (d <= l[i][0]) { const [a, p] = l[i - 1], [b, q] = l[i]; return p + (q - p) * (d - a) / (b - a); } return 0; }

/** One light, `rx` by `ry` units from its middle to its edge. */
function light(kind: Glow, rx: number, ry: number, fade: keyof typeof FADES) {
  const key = `${kind}${fade}${rx},${ry}`, old = painted.get(key); if (old) return old; if (painted.size > 500) painted.clear();
  const c = board(rx * 2, ry * 2), g = c.getContext('2d')!, d = g.createImageData(rx * 2, ry * 2), [r, gr, b] = RGB[kind], n = STEPS[fade], top = FADES[fade][0][1];
  for (let y = 0; y < ry * 2; y++) for (let x = 0; x < rx * 2; x++) { const far = Math.hypot((x + .5 - rx) / rx, (y + .5 - ry) / ry); if (far >= 1) continue; const a = step(along(FADES[fade], far) / top * n, x, y) / n * top; if (a <= 0) continue; const i = (y * rx * 2 + x) * 4; d.data[i] = r; d.data[i + 1] = gr; d.data[i + 2] = b; d.data[i + 3] = Math.round(a * 255); }
  g.putImageData(d, 0, 0); painted.set(key, c); return c;
}
const size = (r: number) => Math.max(3, r < 24 ? Math.round(r / 2) * 2 : r < 90 ? Math.round(r / 5) * 5 : Math.round(r / 15) * 15);
/** Adds a light to what is there. `a`: how strong, in twelfths. */
export function shed(c: CanvasRenderingContext2D, kind: Glow, x: number, y: number, rx: number, ry = rx, a = 1) {
  const k = Math.round(Math.min(1, a) * 12) / 12; if (k <= 0 || x < -rx || x > W + rx) return; const w = size(rx), h = size(ry), was = c.globalCompositeOperation, seen = c.globalAlpha; c.imageSmoothingEnabled = false;
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = seen * k; c.drawImage(light(kind, w, h, 'lamp'), px(x) - w, px(y) - h, w * 2, h * 2); c.globalAlpha = seen; c.globalCompositeOperation = was;
}
/** The light of a lamp or a fire, `rx` by `ry` units. A little of it hangs in the air round the flame. The rest falls on what stands there: that grows brighter and warmer in its own drawing, and what is black stays black. */
const AIR = [[0, .44], [.2, .24], [.42, .08], [.56, 0]] as const, ONTO = [[0, .8], [.28, .72], [.6, .34], [1, 0]] as const, LEVELS = 6, GAIN = 2.4, TURN = .8;
function disc(key: string, rx: number, ry: number, l: readonly (readonly [number, number])[], n: number, top: number, tone: (k: number) => readonly number[]) {
  key += `${rx},${ry}`; const old = painted.get(key); if (old) return old; if (painted.size > 500) painted.clear(); const c = board(rx * 2, ry * 2), g = c.getContext('2d')!, d = g.createImageData(rx * 2, ry * 2), tones = Array.from({ length: n + 2 }, (_, i) => tone(i / n * top));
  for (let y = 0; y < ry * 2; y++) for (let x = 0; x < rx * 2; x++) { const far = Math.hypot((x + .5 - rx) / rx, (y + .5 - ry) / ry); if (far >= 1) continue; const k = step(along(l, far) / top * n, x, y); if (k > 0) d.data.set(tones[k], (y * rx * 2 + x) * 4); }
  g.putImageData(d, 0, 0); painted.set(key, c); return c;
}
export function cast(c: CanvasRenderingContext2D, kind: Glow, x: number, y: number, rx: number, ry = rx, a = 1) {
  const k = Math.round(Math.min(1, a) * 12) / 12; if (k <= 0 || x < -rx || x > W + rx) return; const w = size(rx), h = size(ry), was = c.globalCompositeOperation, seen = c.globalAlpha, most = Math.max(...RGB[kind]), hue = RGB[kind].map(v => v / most);
  const lay = (how: GlobalCompositeOperation, im: HTMLCanvasElement) => { c.globalCompositeOperation = how; c.drawImage(im, px(x) - w, px(y) - h, w * 2, h * 2); }; c.imageSmoothingEnabled = false; c.globalAlpha = seen * k;
  lay('multiply', disc(kind + 'turn', w, h, ONTO, LEVELS, 1, l => [...hue.map(v => Math.round(255 * (1 - l * TURN * .65 * (1 - v)))), 255])); // first out of the colour of the night
  lay('color-dodge', disc(kind + 'onto', w, h, ONTO, LEVELS, 1, l => [...hue.map(v => { const up = l * GAIN * (.3 + .7 * v); return Math.round(255 * up / (1 + up)); }), 255]));
  lay('lighter', disc(kind + 'air', w, h, AIR, 5, AIR[0][1], l => [...RGB[kind], Math.round(255 * l)])); c.globalAlpha = seen; c.globalCompositeOperation = was;
}
/** Her light: a small cold flame in four hard shades. It leans, stretches and draws itself in, and now and then a spark leaves it. */
const WISP = [
  '....1....|....2....|...121...|...131...|...232...|..12321..|..13431..|..13431..|..12321..|...121...|....1....',
  '.........|...1.....|...12....|...121...|...232...|..12321..|..13431..|..13431..|..12321..|...121...|....1....',
  '.........|.........|....1....|...121...|...131...|..12321..|..13431..|..13431..|..12321..|...121...|.........',
  '.........|.....1...|....21...|...121...|...232...|..12321..|..13431..|..13431..|..12321..|...121...|....1....',
].map(f => f.split('|'));
const SHADES = ['', '#1f4d57', '#4b929a', '#a4d6d8', '#f4ffff'];
export function wisp(c: CanvasRenderingContext2D, x: number, y: number, time: number) {
  const l = px(x) - 4.5, t = px(y) - 6.5, f = WISP[[0, 1, 2, 3, 0, 3, 2, 1][Math.floor(time / 7) % 8]]; shed(c, 'cold', x, y + 1, 15, 15, time % 28 < 14 ? .42 : .34);
  f.forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') { c.fillStyle = SHADES[+k]; c.fillRect(l + i, t + j, 1, 1); } }));
  for (let i = 0; i < 3; i++) { const n = Math.floor(time / 52 + i / 3), at = (time / 52 + i / 3) % 1, off = (n * 37 + i * 11) % 9 - 4; c.fillStyle = SHADES[at < .35 ? 3 : at < .7 ? 2 : 1]; c.fillRect(l + 4 + Math.round(off * (.3 + at)), t - Math.floor(at * 16), 1, 1); }
}
/** Takes the dark away around a place. The sheet of the dark is measured in units. */
export function open(g: CanvasRenderingContext2D, x: number, y: number, r: number, a = 1, ry = r) { if (a <= 0 || x < -r || x > W + r) return; const w = size(r), h = size(ry); g.globalAlpha = Math.min(1, a); g.drawImage(light('dark', w, h, 'hole'), Math.round(x) - w, Math.round(y) - h); g.globalAlpha = 1; }

/** The rim of the picture, from nothing in the middle to `most` in the corners. */
export function rim(rgb: readonly [number, number, number], most: number) {
  const c = board(W, H), g = c.getContext('2d')!, d = g.createImageData(W, H), n = 32;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const far = Math.hypot((x + .5) / W * 2 - 1, (y + .5) / H * 2 - 1), a = step(Math.max(0, Math.min(1, (far - .84) / .54)) * n, x, y) / n * most; if (a <= 0) continue; const i = (y * W + x) * 4; d.data[i] = rgb[0]; d.data[i + 1] = rgb[1]; d.data[i + 2] = rgb[2]; d.data[i + 3] = Math.round(a * 255); }
  g.putImageData(d, 0, 0); return c;
}

/** Haze over the ground: long torn wisps in three steps, in the dots of those who fight, seamless along the street. */
const HAZE = 512;
export function haze(rgb: readonly [number, number, number], high: number, seed: number) {
  const wide = HAZE * FINE, tall = high * FINE, c = board(wide, tall), g = c.getContext('2d')!, d = g.createImageData(wide, tall), at = (x: number, y: number, long: number, thin: number, n: number) => { const k = x / wide, u = grain(x / long, n + y / thin); return k < .86 ? u : u + (grain((x - wide) / long, n + y / thin) - u) * (k - .86) / .14; }; // the end runs into the beginning
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
    const v = (y + .5) / tall, body = Math.sin(Math.PI * Math.pow(v, 1.25)), w = at(x, y, 92, 11, seed) * .5 + at(x, y, 37, 5, seed + 9) * .32 + at(x, y, 13, 2.6, seed + 21) * .18, a = step(Math.max(0, body * 1.1 + w * 2.1 - 1.56) * 3.4, x, y);
    if (a <= 0) continue; const i = (y * wide + x) * 4, lit = a > 2 ? 26 : 0; d.data[i] = Math.min(255, rgb[0] + lit); d.data[i + 1] = Math.min(255, rgb[1] + lit); d.data[i + 2] = Math.min(255, rgb[2] + lit); d.data[i + 3] = Math.min(3, a) * 38;
  }
  g.putImageData(d, 0, 0); return c;
}
/** Lets it drift: `at` is how far it has got. */
export function drift(c: CanvasRenderingContext2D, im: HTMLCanvasElement, at: number, y: number, a: number) { c.imageSmoothingEnabled = false; c.globalAlpha = a; const x = ((px(at) % HAZE) + HAZE) % HAZE; for (let i = -1; i * HAZE - x < W; i++) if (i * HAZE + HAZE - x > 0) c.drawImage(im, i * HAZE - x, px(y), HAZE, im.height / FINE); c.globalAlpha = 1; }

/** One streak of rain, a stair of whole dots that leans to the left on its way down. */
export function streak(c: CanvasRenderingContext2D, x: number, y: number, lean: number, long: number, wide = 1) {
  const a = Math.round(Math.abs(lean)), b = Math.max(1, Math.round(long)), n = Math.min(a + 1, b, 9), s = lean < 0 ? 1 : -1; if (n < 2) { patch(c, x, y, wide, b); return; } y = Math.round(y);
  for (let i = 0; i < n; i++) { const from = Math.round(b * i / n); patch(c, x + s * Math.round(a * i / (n - 1)), y + from, wide, Math.round(b * (i + 1) / n) - from); }
}
