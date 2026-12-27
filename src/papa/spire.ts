// What the climb of the bell tower looks like (belfry.ts): the backdrops of its four rooms, the stone itself with its lit edges and the black inside it, planks, chains, water.
// Here the picture goes up and down: `rise` is how far. Everything but the backdrops and what is closest to the eye is painted where it is, in the measure of the street, and view.ts moves it.
import { CRACK, DARK as SHUT, HOLDS, LEVER, ROOMS, ROTTEN, SEA, TOP, type Belfry } from './belfry';
import { FINE, grain } from './ink';
import { CELL } from './land';
import type { Look } from './stretch';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

const W = 640, H = 360, FEET = STREET.top;
/** One piece of the wall that is painted at once: so many fields across and up. */
const PIECE = { w: 16, h: 9 } as const;
/** So far the stones of the ground stand higher than the line he walks on, and so far their edge at a side sticks out. */
const LIP = 7, SIDE = 5;
/** The dark in the stone, and the colours of the planks from their lit edge down. */
const DARK = '#05070d';
type Box = readonly [x: number, y: number, w: number, h: number];
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; return g; };

export class Spire implements Look {
  /** Nothing stays lying where there is no ground. */
  private readonly walls = new Map<string, HTMLCanvasElement | null>(); private room = -1; private was = -1; private mix = 1; private splinters: { i: number; t: number }[] = []; private time = 0;
  constructor(private v: View) {}
  fresh() { this.room = this.was = -1; this.mix = 1; this.splinters = []; }
  private rules(w: World) { return w.stretch as unknown as Belfry; }
  private box(name: string): Box { return (this.v.frames as unknown as Record<string, Record<string, Box>>).belfry[name]; }
  private get sheet() { return this.v.img.belfry; }
  /** A piece of the sheet, one dot of it one unit of the picture. */
  private put(g: CanvasRenderingContext2D, name: string, x: number, y: number, part?: Box) { const [a, b, w, h] = this.box(name), [p, q, m, n] = part ?? [0, 0, w, h]; g.drawImage(this.sheet, a + p, b + q, m, n, Math.round(x), Math.round(y), m, n); }

  tick(w: World) { this.time++; const r = this.rules(w), h = w.hero, now = ROOMS.findIndex(o => h.x >= o.x0 * CELL && h.x < o.x1 * CELL && h.at! + h.y >= o.y0 * CELL && h.at! + h.y < o.y1 * CELL); if (now >= 0 && now !== this.room) { this.was = this.room; this.room = now; this.mix = this.was < 0 ? 1 : 0; } this.mix = Math.min(1, this.mix + .05); this.splinters = this.splinters.filter(s => ++s.t < 80); if (r.part === 2 && this.time % 3 === 0) this.v.bit(w.cam + Math.random() * W, FEET - TOP - 200 - Math.random() * 80, .5, .4, 200, '#9fb6d6', 0); }
  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v, y = FEET + b.z;
    if (b.what === 'splash') { v.flares.add('crown', b.x, y + 6, b.n > 2 ? 4 : 3, 'tide'); v.flares.add('ripple', b.x, y + 8, 3, 'tide'); }
    if (b.what === 'rot') { this.splinters.push({ i: b.n, t: 0 }); v.spray(b.x, y, 9, ['#8a6a48', '#5f4731', '#3a2a1e'], 0, y + 300); }
    if (b.what === 'crack') { v.spray(b.x + 8, y - 40, 22, ['#8fa3ba', '#566a84', '#2f3c50'], 1, y); v.puff(b.x + 6, y - 24, 40, 20, 'smoke'); v.puff(b.x + 14, y - 50, 46, 16, 'smoke'); }
  }
  bare(w: World, x: number, y: number) { return this.rules(w).land.under(x, FEET - y + 2, 1) < FEET - y - 3; }

  /* ---------- behind everything ---------- */
  /** The backdrop of the room he is in. It moves with him, but less than the stone does. */
  far(w: World) {
    const c = this.v.g, high = this.rules(w).land.high; if (this.was >= 0 && this.mix < 1) this.back(c, this.was, w.cam, high); if (this.room >= 0) { c.globalAlpha = this.was >= 0 ? Math.floor(this.mix * 6) / 6 : 1; this.back(c, this.room, w.cam, high); c.globalAlpha = 1; }
  }
  private back(c: CanvasRenderingContext2D, n: number, cam: number, high: number) {
    const img = this.v.img, r = ROOMS[n], x0 = r.x0 * CELL, at = (im: HTMLImageElement, x: number, y: number) => c.drawImage(im, Math.round(x), Math.round(y), im.width / FINE, im.height / FINE);
    if (n === 1) { at(img['belfry-far'], -(cam - x0) * .06, 0); at(img['belfry-ruin'], -(cam - x0) * .17, (high - 130) * .1); }
    else if (n === 2) { const im = img['belfry-nave'], room = (r.x1 - r.x0) * CELL - W; at(im, -(cam - x0) / room * (im.width / FINE - W), Math.min(0, H - im.height / FINE + (high - 98) * .45)); }
    else if (n === 3) { const im = img['belfry-shaft'], h = im.height / FINE, y = ((high - 98) * .5 % h + h) % h; for (let q = y - h; q < H; q += h) if (q + h > 0) at(im, (W - im.width / FINE) / 2, q); }
    else at(img['belfry-top'], (W - img['belfry-top'].width / FINE) / 2, 0);
  }

  /* ---------- the stone ---------- */
  /** All of it that is in the picture, in the measure of the street. */
  street(w: World) {
    const c = this.v.g, l = this.rules(w).land, up = Math.round(l.high), x0 = Math.floor((w.cam - 30) / (PIECE.w * CELL)), x1 = Math.floor((w.cam + W + 30) / (PIECE.w * CELL)), low = up + FEET - H, y0 = Math.floor((low - 40) / (PIECE.h * CELL)), y1 = Math.floor((low + H + 40) / (PIECE.h * CELL));
    this.water(w, false); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const im = this.wall(w, x, y); if (im) c.drawImage(im, Math.round(x * PIECE.w * CELL - w.cam) - PAD, FEET - (y + 1) * PIECE.h * CELL - PAD, im.width, im.height); }
    this.moving(w, c); return true;
  }
  /** One piece of it, painted once: black inside, its edges lit, planks. */
  private wall(w: World, px: number, py: number) {
    const key = px + ',' + py; let im = this.walls.get(key); if (im !== undefined) return im; const l = this.rules(w).land, g = sheet(PIECE.w * CELL + PAD * 2, PIECE.h * CELL + PAD * 2), at = (cx: number, cy: number) => l.cell(cx, cy), X = (cx: number) => PAD + (cx - px * PIECE.w) * CELL, Y = (cy: number) => PAD + ((py + 1) * PIECE.h - cy - 1) * CELL; let any = false; // Y: the upper edge of that field
    const each = (f: (cx: number, cy: number, x: number, y: number, k: string) => void) => { for (let cy = py * PIECE.h - 3; cy < (py + 1) * PIECE.h + 3; cy++) for (let cx = px * PIECE.w - 2; cx < (px + 1) * PIECE.w + 2; cx++) { const k = cy < 0 ? cx >= 0 && at(cx, 0) === '#' ? '#' : ' ' : at(cx, cy); if (k !== ' ') { any = true; f(cx, cy, X(cx), Y(cy), k); } } };
    g.fillStyle = DARK; each((cx, cy, x, y, k) => { if (k === '#') g.fillRect(x, y, CELL, CELL); });
    const stone = (cx: number, cy: number) => cy < 0 ? at(cx, 0) === '#' : at(cx, cy) === '#', side = this.box('side'), under = this.box('under'), top = this.box('top');
    each((cx, cy, x, y, k) => { if (k !== '#') return; const v = ((-cy * CELL) % side[3] + side[3]) % side[3], m = Math.min(CELL, side[3] - v);
      for (const s of [-1, 1]) if (!stone(cx + s, cy)) { const e = s < 0 ? x - SIDE : x + CELL + SIDE; g.save(); g.translate(e, y); if (s > 0) g.scale(-1, 1); this.put(g, 'side', 0, 0, [0, v, side[2], m]); if (m < CELL) this.put(g, 'side', 0, m, [0, 0, side[2], CELL - m]); g.restore(); } });
    each((cx, cy, x, y, k) => { if (k !== '#' || stone(cx, cy - 1) || cy <= 0) return; const u = (cx * CELL % under[2] + under[2]) % under[2], m = Math.min(CELL, under[2] - u); this.put(g, 'under', x, y + CELL - UNDER, [u, 0, m, under[3]]); if (m < CELL) this.put(g, 'under', x + m, y + CELL - UNDER, [0, 0, CELL - m, under[3]]); });
    each((cx, cy, x, y, k) => { if (k !== '#' || stone(cx, cy + 1)) return; let deep = 1; while (deep < 4 && stone(cx, cy - deep)) deep++; const h = Math.min(top[3], deep * CELL + LIP + (stone(cx, cy - deep) ? 0 : 0)), u = (cx * CELL % top[2] + top[2]) % top[2], m = Math.min(CELL, top[2] - u), out = [stone(cx - 1, cy) ? 0 : SIDE, stone(cx + 1, cy) ? 0 : SIDE];
      this.put(g, 'top', x, y - LIP, [u, 0, m, h]); if (m < CELL) this.put(g, 'top', x + m, y - LIP, [0, 0, CELL - m, h]);
      if (out[0]) this.put(g, 'end', x - SIDE, y - LIP); if (out[1]) { const e = this.box('end'); g.save(); g.translate(x + CELL + SIDE, y - LIP); g.scale(-1, 1); this.put(g, 'end', 0, 0); g.restore(); void e; } });
    const wood = this.box('wood'); each((cx, cy, x, y, k) => { if (k !== '=') return; const a = at(cx - 1, cy) !== '=', b = at(cx + 1, cy) !== '=', u = (cx * 7 % 11) * CELL % (wood[2] - CELL); this.put(g, 'wood', x, y - 2, [u, 0, CELL, wood[3]]); if (a) this.put(g, 'woodend', x - 4, y - 2); if (b) { g.save(); g.translate(x + CELL + 4, y - 2); g.scale(-1, 1); this.put(g, 'woodend', 0, 0); g.restore(); } });
    im = any ? g.canvas : null; this.walls.set(key, im); return im;
  }
  /** What moves or has its own life: the lamp on its chain, the great weight, the gate, the rotten planks, the lever, the hollow in the wall, the hatch. */
  private moving(w: World, c: CanvasRenderingContext2D) {
    const r = this.rules(w), l = r.land, cam = w.cam, S = (id: string) => l.slab(id)!, X = (x: number) => x - cam, Y = (y: number) => FEET - y;
    const chain = (x: number, y: number, to: number) => { const b = this.box('chain'); for (let q = y - b[3]; q > to - b[3]; q -= b[3]) this.put(c, 'chain', x - b[2] / 2, q); };
    const lamp = S('lamp'), b = this.box('lamp'), mid = X(lamp.x + lamp.w / 2); chain(mid, Y(lamp.top) + 4, Y(22 * CELL)); this.put(c, 'lamp', mid - b[2] / 2, Y(lamp.top) - 5);
    const wt = S('weight'), wb = this.box('weight'); chain(X(wt.x + 16), Y(wt.top) + 4, Y(wt.top + 330)); chain(X(wt.x + wt.w - 16), Y(wt.top) + 4, Y(wt.top + 330)); this.put(c, 'weight', X(wt.x + wt.w / 2) - wb[2] / 2, Y(wt.top) - LIP);
    const gate = S('gate'); if (gate.on) { const g = this.box('gate'), h = Math.max(0, Math.min(g[3], gate.top - 5 * CELL)), hid = Math.max(0, gate.top - 9 * CELL); this.put(c, 'gate', X(gate.x + gate.w / 2) - g[2] / 2, Y(9 * CELL), [0, hid, g[2], Math.max(1, Math.min(g[3] - hid, h))]); }
    for (const [i, q] of r.rot.entries()) { const s = S('rot' + i), k = this.box('rot'), shakes = q.t > HOLDS - 16 ? (this.time & 2 ? 1 : -1) : 0; if (s.on) this.put(c, 'rot', X(s.x + s.w / 2) - k[2] / 2 + shakes, Y(s.top) - 2 + (q.t >= 0 ? 1 : 0)); }
    for (const s of this.splinters) { const [a, e, t] = ROTTEN[s.i], k = this.box('rot'), fall = s.t * s.t * .16; this.put(c, 'rot', X((a + e) / 2 * CELL) - k[2] / 2, Y(t * CELL) + fall, [0, 0, k[2] / 2 - 2, k[3]]); this.put(c, 'rot', X((a + e) / 2 * CELL) + 3, Y(t * CELL) + fall * 1.2, [k[2] / 2 + 2, 0, k[2] / 2 - 2, k[3]]); }
    const on = r.lever >= 0 ? 'lever1' : 'lever0', lv = this.box(on); this.put(c, on, X(LEVER.x) - lv[2] / 2, Y(LEVER.y) - lv[3] + 2);
    if (S('crack').on) { const k = this.box('crack'); this.put(c, 'crack', X(CRACK.x) - SIDE, Y(CRACK.y) - k[3]); } if (r.found < 0) { const y = Math.round(Math.sin(this.time / 22) * 2), g = this.v.ink; for (const [dx, dy, col] of STAR) g.dot(X(148.2 * CELL) + dx, Y(CRACK.y) - 24 + y + dy, g.color(col)); g.flush(c); }
    const hatch = S('hatch'), hb = this.box('hatch'); this.put(c, hatch.plank ? 'hatch' : 'hatch', X(hatch.x + hatch.w / 2) - hb[2] / 2, Y(hatch.top) - 3); const bell = this.box('bell'); for (const x of [126, 134, 142]) { chain(X(x * CELL), Y(TOP + 196), Y(TOP + 330)); this.put(c, 'bell', X(x * CELL) - bell[2] / 2, Y(TOP + 200)); }
  }
  /** The sea in the gaps. `front`: over whoever goes under. */
  private water(w: World, front: boolean) {
    const c = this.v.g, y = FEET - SEA, t = this.time; if (w.cam > 46 * CELL) return; for (const [a, b] of [[13, 17], [31, 43]] as const) { const x0 = Math.round(a * CELL - w.cam), x1 = Math.round(b * CELL - w.cam); if (x1 < 0 || x0 > W) continue;
      if (!front) { c.fillStyle = '#0a1626'; c.fillRect(x0, y, x1 - x0, 120); continue; } c.fillStyle = 'rgba(16,38,64,.82)'; c.fillRect(x0, y + 1, x1 - x0, 120); for (let x = x0; x < x1; x++) { const X = x + Math.round(w.cam), k = grain(X * .09 + t * .012, t * .02), up = k > .6 ? 1 : 0; c.fillStyle = k > .52 ? '#cfe2ff' : '#6f93c4'; c.fillRect(x, y - up, 1, 1); if (grain(X * .13 - t * .01, 7 + t * .008) > .63) { c.fillStyle = '#4b6f9f'; c.fillRect(x, y + 5, 1, 1); } if (grain(X * .1 + t * .006, 3 + t * .006) > .66) { c.fillStyle = '#35557f'; c.fillRect(x, y + 11, 1, 1); } } }
  }
  /** How much of somebody is only a dark shape there: in the nave and in the shaft one sees him well only where the moon comes in. */
  dim(w: World, a: Actor) {
    const h = (a.at ?? 0) + a.y; if (this.room === 2) { const x = a.x / CELL - h / CELL * .9; return LIGHT.reduce((k, [p, q]) => Math.min(k, Math.max(0, Math.min(1, Math.max(p - x, x - q) / 2.5))), 1) * .5; }
    if (this.room === 3) return Math.max(0, Math.min(1, (Math.abs(a.x / CELL - 133) - 5) / 5)) * .42; return 0;
  }
  over(w: World) { this.water(w, true); }
  /** What runs along the ground when the bell strikes it: a crest to either side, and nothing in between. */
  wave(x: number, y: number, r: number, k: number) {
    const i = this.v.ink, c = i.tones.sea; for (const s of [-1, 1]) for (let u = 0; u < 22; u++) { const at = x + s * (r - u); if (r - u < 0 || at < -4 || at > W + 4) continue; const up = Math.floor(Math.max(0, grain(at * .4, r * .2) * .7 + (1 - Math.abs(u - 5) / 17) * .8 - .45) * 22 * k); for (let v = 0; v <= up; v++) i.dot(at, y + 1 - v, c[v === up ? 0 : v > up * .55 ? 1 : 2]); i.dot(at, y + 2, c[3]); }
  }
  /** It is dark for a moment when the water has him. */
  light(w: World) { const f = this.rules(w).fell; if (f < 0) return; const c = this.v.g, k = f < SHUT.in ? f / SHUT.in : 1 - (f - SHUT.in) / SHUT.out; c.globalAlpha = Math.round(Math.max(0, Math.min(1, k)) * 6) / 6; c.fillStyle = '#02040a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  /** What passes close to the eye, in the measure of the picture. */
  front(w: World) { const c = this.v.g, cam = w.cam, high = this.rules(w).land.high; if (this.room === 1) for (const [x, name, y] of NEAR) { const b = this.box(name), at = x - cam * 1.32; if (at > -b[2] && at < W) this.put(c, name, at, y === 0 ? H - b[3] + 20 + (high - 130) * 1.2 : -8 + (high - 130) * 1.2); } }
}
/** Of each piece so much more is painted on every side. The broken edge under a ceiling begins so far up in the stone. */
const PAD = 24, UNDER = 9;
/** In fields: from where to where the moon lies on the floor of the nave. */
const LIGHT = [[74, 79], [84, 90], [101, 107]] as const;
/** What hangs and stands in front: at which place, what, and whether it hangs from above. */
const NEAR: readonly (readonly [x: number, name: string, y: 0 | 1])[] = [[-40, 'leaves', 0], [420, 'branch', 1], [760, 'leaves', 0], [1120, 'branch', 1], [1500, 'leaves', 0]];
/** A small light, dot by dot. */
const STAR: readonly (readonly [number, number, string])[] = [[0, 0, '#ffffff'], [1, 0, '#fff3c8'], [-1, 0, '#fff3c8'], [0, 1, '#fff3c8'], [0, -1, '#fff3c8'], [2, 0, '#ffcf6a'], [-2, 0, '#ffcf6a'], [0, 2, '#ffcf6a'], [0, -2, '#ffcf6a'], [0, 3, '#d98a3a'], [0, -3, '#d98a3a']];
