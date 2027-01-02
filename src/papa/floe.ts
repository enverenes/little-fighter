// The frozen sea: the snow and the thin ice, what cracks and what opens, those who have stopped there, the fires in the boats, and the cold that grows into the picture from its corners.
// The rules are in frost.ts.
import { DIP, FIELD, LAST, OPEN, RIME, type Field, type Frost as Rules, type Still } from './frost';
import { cut, FINE, grain, patch } from './ink';
import { MOVES, type Who } from './moves';
import type { Look } from './stretch';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

const TOP = STREET.top, W = 640, H = 360, LINE = 226, half = (v: number) => Math.round(v * FINE) / FINE;
/** One field in dots. */
const FW = FIELD.w * FINE, FH = Math.round(FIELD.d * FINE), KINDS = 9;
/** From the darkest to the brightest: ice around somebody, black water, and the light of a fire on snow. */
const RIME_TONES = [[52, 82, 112], [92, 128, 158], [142, 178, 201], [196, 220, 233], [240, 248, 251]] as const, FLAME = ['#fff6d2', '#ffd57e', '#ff9f3c', '#e0601f', '#9a3a1c'] as const;
/** Where the open hand of the last one is, from his feet. */
const PALM = { x: -16, y: 29 } as const;

type Draw = { z: number; paint: () => void };
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c.getContext('2d', { willReadFrequently: true })!; };
/** A sheet painted dot by dot. */
const dots = (w: number, h: number, f: (x: number, y: number) => readonly [number, number, number, number?] | null) => { const g = sheet(w, h), d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (c) { const i = (y * w + x) * 4; d.data[i] = c[0]; d.data[i + 1] = c[1]; d.data[i + 2] = c[2]; d.data[i + 3] = c[3] ?? 255; } } g.putImageData(d, 0, 0); return g.canvas; };
const tone = (k: number): readonly [number, number, number] => { const n = Math.max(0, Math.min(RIME_TONES.length - 1.001, k * (RIME_TONES.length - 1))), i = Math.floor(n), u = n - i, a = RIME_TONES[i], b = RIME_TONES[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };

/** How wide a pane of ice is, in dots. */
const PANE = 17;

export class Frost implements Look {
  private made = new Map<string, HTMLCanvasElement>(); private flakes: { x: number; y: number; v: number; d: number }[] = []; private list: Draw[] = []; private next = 0; private wind = 0; private rings: { x: number; y: number; t: number }[] = []; private blast = 0; private swept = 0; private ahead = 0; private edge = -1; private lit = 0;
  constructor(private v: View) {}
  fresh() { this.ahead = 0; this.flakes = []; this.rings = []; this.edge = -1; this.wind = 0; this.lit = 0; if (this.made.size > 160) this.made.clear(); }
  private rules(w: World) { return w.stretch as unknown as Rules; }
  private once(key: string, make: () => HTMLCanvasElement) { let c = this.made.get(key); if (!c) this.made.set(key, c = make()); return c; }

  /* ---------- pictures made once ---------- */
  /** Cracks in one field: 1 a few, 2 many, 3 it is about to go. `snow`: they show through it. */
  private cracks(kind: number, n: number, snow: boolean) {
    return this.once(`crack${kind}${n}${snow}`, () => {
      const g = sheet(FW + 24, FH + 16), a = snow ? '#5b87a6' : '#e6f5fb', b = snow ? '#8fb2c9' : '#7fb4cc', cx = 12 + FW * (.35 + grain(kind, 3) * .3), cy = 8 + FH * (.35 + grain(kind, 7) * .3), put = (x: number, y: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
      const run = (x: number, y: number, at: number, long: number, deep: number) => { for (let i = 0; i < long; i++) { at += (grain(x * 1.7 + i, y * 2.3 + kind) - .5) * .55; x += Math.cos(at); y += Math.sin(at) * .5; if (x < 0 || y < 0 || x > FW + 23 || y > FH + 15) return; put(x, y, a); if (deep === 0) put(x, y + 1, b); if (deep < 2 && i > 8 && grain(i * 3.1 + kind, at * 9) > .955) run(x, y, at + (grain(i, kind) > .5 ? .9 : -.9), long * .45, deep + 1); } };
      const many = n === 1 ? 4 : n === 2 ? 7 : 10; for (let i = 0; i < many; i++) run(cx, cy, i / many * Math.PI * 2 + grain(kind, i) * .7, n === 1 ? 17 + grain(i, kind) * 14 : n === 2 ? 34 + grain(i, kind) * 20 : 62, 0);
      if (n > 1) for (const r of n > 2 ? [12, 24, 38] : [15]) for (let q = 0; q < r * 6; q++) { const u = q / (r * 6) * Math.PI * 2; if (grain(Math.floor(u * 5) + kind, r) > .38) put(cx + Math.cos(u) * r, cy + Math.sin(u) * r * .5, b); } return g.canvas;
    });
  }
  /** How open it is at one dot of a field, from 0 to 1. Fields that lie next to each other become one water, and its edge is torn. `mask`: which of the nine around here are open. */
  private wet(col: number, row: number, mask: number, u: number, v: number) {
    const line = (t: number, step: number, seed: number) => { const i = Math.floor(t / step), k = t / step - i; return grain(i, seed) * (1 - k) + grain(i + 1, seed) * k - .5; }, X = col * FW + u, Y = row * FH + v, side = u < FW / 2 ? col : col + 1, end = v < FH / 2 ? row : row + 1;
    const p = (u + line(Y, 9, side * 3.7) * 30 + line(Y, 3, side * 1.9 + 60) * 7) / FW + .5, q = (v + line(X, 21, end * 5.3 + 7) * 19 + line(X, 5, end * 2.9 + 80) * 6) / FH + .5, i = Math.floor(p), j = Math.floor(q), k = p - i, l = q - j, at = (dc: number, dr: number) => dc < -1 || dc > 1 || dr < -1 || dr > 1 ? 0 : mask >> (dr + 1) * 3 + dc + 1 & 1;
    return (at(i - 1, j - 1) * (1 - k) + at(i, j - 1) * k) * (1 - l) + (at(i - 1, j) * (1 - k) + at(i, j) * k) * l;
  }
  /** One field of the water: black, behind it the edge of the ice with its thickness. `thin` 1: it still shines through from below, 2 to 5: it closes again. */
  private pond(col: number, row: number, mask: number, thin = 0) {
    return this.once(`pond${col},${row},${mask},${thin}`, () => dots(FW, FH, (x, y) => {
      const e = this.wet(col, row, mask, x, y), X = col * FW + x, Y = row * FH + y; if (e < .36) return thin || e < .3 ? null : grain(X * 1.3, Y * 3.1) > .3 ? [240, 249, 252] : [178, 208, 224];
      if (thin === 1) return cut(X, Y) < Math.min(.62, (e - .3) * 2) ? grain(Math.floor(X / 7), Math.floor(Y / 2)) > .6 ? [120, 164, 188] : [78, 124, 152] : null; if (thin) { const n = thin % 10 - 1, k = grain(Math.floor((X + Y * 2) / 26), Math.floor(Y / 4)) * .6 + grain(Math.floor(X / 6), Math.floor(Y / 2)) * .4; return cut(X + 1, Y + 2) > n / 4 + (k - .5) * .5 && n < 4 ? null : thin > 9 ? k > .62 ? [58, 112, 138] : [30, 72, 98] : k > .6 ? n > 2 ? [232, 243, 248] : [176, 210, 224] : n > 2 ? [194, 220, 232] : [120, 168, 192]; }
      const deep = 5 + grain(Math.floor(X / 3), 4) * 5; for (let d = 1; d < deep; d++) if (this.wet(col, row, mask, x, y - d) < .36) return d < 2 ? [240, 250, 253] : d < deep * .55 ? [152, 204, 220] : cut(X, Y) < .6 ? [84, 146, 172] : [44, 98, 126];
      const k = grain(Math.floor(X / 6), Math.floor(Y / 2)) * .5 + grain(X * .11, Y * .4) * .3; return k > .62 && cut(X, Y) < (k - .62) * 3 ? [30, 66, 88] : [6, 17, 29];
    }));
  }
  private piece(kind: number) { const w = 14 + Math.floor(grain(kind, 1) * 20), h = 7 + Math.floor(grain(kind, 2) * 5); return this.once(`floe${kind}`, () => dots(w, h + 3, (x, y) => { const u = (x - w / 2) / (w / 2), v = (y - h / 2) / (h / 2), r = Math.abs(u) * .8 + Math.abs(v) * .75 + (grain(Math.floor(x / 3) + kind * 7, Math.floor(y / 2)) - .5) * .3; if (r > .92) { const o = (y - 3 - h / 2) / (h / 2); return Math.abs(u) * .8 + Math.abs(o) * .75 < .86 ? [96, 150, 176] : null; } return v < -.2 || cut(x, y) < .5 ? [246, 251, 253] : [208, 228, 238]; })); }
  /** Somebody as he stands there now: his own drawing turned to ice, with snow on everything that looks up and with icicles under what hangs. `coat` 0: only the ice, for one who is still inside. */
  private iced(who: Who, pic: string, coat = 1): HTMLCanvasElement | null {
    const f = this.v.frames[who][pic]; if (!f) return null; return this.once(`ice${who}${pic}${coat}`, () => {
      const [, , w, h, ax, ay] = f, g = sheet(w, h + 8), face: 1 | -1 = this.v.turned({ who, face: 1 } as Actor) ? -1 : 1; g.imageSmoothingEnabled = false; g.setTransform(FINE, 0, 0, FINE, 0, 0); this.v.figure(g, who, pic, ax / FINE, ay / FINE, face); g.setTransform(1, 0, 0, 1, 0, 0);
      const s = g.getImageData(0, 0, w, h + 8), d = s.data, on = new Uint8Array(w * (h + 8)); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 100 ? 1 : 0; const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h + 8 && on[y * w + x] === 1;
      for (let y = 0; y < h + 8; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; if (!on[y * w + x]) { if (coat && y > h * .3 && grain(x * 5.7, who.length) > .72) { let up = 0; while (up < 6 && !at(x, y - up - 1)) up++; if (up < 2 + grain(x, 5) * 5 && at(x, y - up - 1) && !at(x, y + 9)) { d[i] = 206; d[i + 1] = 230; d[i + 2] = 240; d[i + 3] = 255; } } continue; }
        const L = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) / 255 * (/^(dad|wife|pair)$/.test(who) ? .62 : 1), bare = !at(x, y - 1) ? 0 : !at(x, y - 2) ? 1 : !at(x, y - 3) ? 2 : !at(x, y - 4) ? 3 : 9, rim = !at(x - 1, y) || !at(x + 1, y) || !at(x, y + 1);
        let c = tone(Math.min(1, .1 + L ** .62 * .84)); if (coat && bare < 2 + grain(Math.floor(x / 4), 3) * 2.4 && y < h * .86) c = bare < 1 ? [255, 255, 255] : [238, 246, 250]; else if (rim) c = [44, 74, 104]; else if (grain(x * .9 + 3, y * 1.7) > .965) c = [250, 254, 255]; else if ((x + y * 2 + 5) % 31 === 0 && L > .2) c = [232, 245, 250]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
      }
      g.putImageData(s, 0, 0); return g.canvas;
    });
  }
  /** Snow lies on it, everything else stays as it was. */
  private snowed(name: string) {
    return this.once('snow' + name, () => { const f = (this.v.frames as unknown as Record<string, Record<string, number[]>>).props[name], g = sheet(f[2], f[3]); g.drawImage(this.v.img.props, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); const s = g.getImageData(0, 0, f[2], f[3]), d = s.data, w = f[2], on = (x: number, y: number) => y >= 0 && d[(y * w + x) * 4 + 3] > 100, top = new Int16Array(w).fill(-1); for (let x = 0; x < w; x++) for (let y = 0; y < f[3]; y++) if (on(x, y)) { top[x] = y; break; }
      for (let x = 0; x < w; x++) for (let y = 0; y < f[3]; y++) { const i = (y * w + x) * 4; if (!on(x, y)) continue; const k = y - top[x], deep = 4 + grain(Math.floor(x / 5), 2) * 7; if (k < deep) { const c = k < deep - 2 ? [250, 252, 253] : [196, 216, 230]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } else { d[i] = d[i] * .7 + 44; d[i + 1] = d[i + 1] * .74 + 52; d[i + 2] = d[i + 2] * .8 + 62; } } g.putImageData(s, 0, 0); return g.canvas; });
  }
  /** Snow that has gathered around somebody's feet. */
  private drift(kind: number, wide: number) { return this.once(`drift${kind}${wide}`, () => dots(wide * 2, 20, (x, y) => { const u = (x - wide) / wide, top = 20 - (1 - u * u) * (11 + grain(kind, 1) * 5) + (grain(Math.floor(x / 5) + kind * 3, 6) - .5) * 4; if (y < top || Math.abs(u) > .97) return null; return y < top + 2 ? [255, 255, 255] : y - top > 7 && cut(x, y) < .5 ? [204, 221, 233] : [234, 242, 247]; })); }
  /** What a fire does to the snow around it. */
  private pool() { return this.once('pool', () => dots(300, 92, (x, y) => { const r = Math.hypot((x - 150) / 150, (y - 46) / 46); return cut(x, y) < (1 - r) * .95 ? r < .3 ? [255, 226, 160] : [252, 208, 150] : null; })); }

  /* ---------- the ground ---------- */
  street(w: World) {
    const c = this.v.g, r = this.rules(w), cam = half(w.cam); c.drawImage(this.v.img['frost-way'], cam * FINE, 0, W * FINE, (H - LINE) * FINE, 0, LINE, W, H - LINE); this.fields(w, r, cam); this.steps(r, cam); for (const f of r.fires) if (f.t >= 0) { const x = f.x - cam; if (x > -90 && x < 730) { c.globalAlpha = f.t < 40 ? .4 : this.v.time % 14 < 7 ? .8 : .95; c.drawImage(this.pool(), half(x - 75), TOP + f.z - 20, 150, 46); c.globalAlpha = 1; } }
    this.v.shine.hung = r.fires.filter(f => f.t > 10).map(f => ({ x: f.x - cam - this.v.pan, color: '#ffb45e', reach: 150, power: .95, fire: true })); this.stands(w, r, cam); return true;
  }
  private fields(w: World, r: Rules, cam: number) {
    const c = this.v.g, a = Math.max(0, Math.floor(cam / FIELD.w) - 1), b = Math.min(FIELD.cols - 1, Math.ceil((cam + W) / FIELD.w) + 1), all: { f: Field; k: number; x: number; y: number; row: number; col: number }[] = [];
    for (let row = 0; row < 3; row++) for (let col = a; col <= b; col++) { const f = r.fields[row * FIELD.cols + col]; if (f.s) all.push({ f, k: (col * 7 + row * 3) % KINDS, x: col * FIELD.w - cam, y: TOP + row * FIELD.d, row, col }); }
    const put = (im: HTMLCanvasElement, x: number, y: number) => c.drawImage(im, half(x), half(y), im.width / FINE, im.height / FINE), giving = (f: Field) => f.s === 3 && f.t > 6 && (f.hid >= 0 || r.late);
    const lay = (is: (f: Field) => boolean, thin: (f: Field) => number, first = 0) => { for (let row = -1; row < 4; row++) for (let col = a; col <= b; col++) { let mask = 0; for (let k = 0; k < 9; k++) { const q = col + k % 3 - 1, z = row + Math.floor(k / 3) - 1; if (z >= 0 && z < 3 && q >= 0 && q < FIELD.cols && is(r.fields[z * FIELD.cols + q])) mask |= 1 << k; } if (!mask) continue; let n = -1; for (let k = 0; k < 9; k++) if (mask >> k & 1) n = Math.max(n, thin(r.fields[(row + Math.floor(k / 3) - 1) * FIELD.cols + col + k % 3 - 1])); if (n < 0) continue; if (first) { if (this.made.has(`pond${col},${row},${mask},${n}`)) continue; this.pond(col, row, mask, n); if (--first < 1) return; continue; } c.drawImage(this.pond(col, row, mask, n), half(col * FIELD.w - cam), half(TOP) + row * FH / FINE, FW / FINE, FH / FINE); } }, closes = (more: number) => (f: Field) => f.t + more > OPEN - 120 ? Math.min(5, 2 + Math.floor((f.t + more - OPEN + 120) / 30)) + (f.hid < 0 ? 10 : 0) : -1;
    if (all.some(q => q.f.s === 3)) { if (all.some(q => q.f.s === 3 && q.f.t < 7)) lay(f => f.s === 3 && (f.hid >= 0 || r.late), () => 1, 4); else lay(f => f.s > 2, () => 0, 2); } // made while it still holds
    if (all.some(q => giving(q.f))) lay(giving, () => 1);
    for (const q of all) if (q.f.s < 4) { const hid = q.f.hid >= 0, n = q.f.s, shake = n === 3 && q.f.t % 6 < 3 ? .5 : 0; put(this.cracks(q.k, n, hid && q.f.t < 16), q.x - 6 + shake, q.y - 4); if (n === 3 && this.v.time % 3 === 0) this.v.bit(q.col * FIELD.w + Math.random() * FIELD.w, q.y + Math.random() * FIELD.d, (Math.random() - .5) * .7, -.5 - Math.random(), 16, '#eaf6fb', .09); }
    const holes = all.filter(q => q.f.s === 4); if (holes.length) lay(f => f.s === 4, () => 0);
    for (const q of holes) for (let i = 0; i < 3; i++) { const kind = q.k * 3 + i, im = this.piece(kind), u = grain(kind, 11), v = grain(kind, 13), rise = q.f.t < 24 ? (q.f.t - 24) * .2 : 0, x = q.x + 8 + u * (FIELD.w - 30) + Math.sin((this.v.time + kind * 40) / 90) * 2.5, y = q.y + 6 + v * (FIELD.d - 15) + Math.round(Math.sin((this.v.time + kind * 31) / 26)) * .5 - rise; put(im, x, y); }
    if (holes.some(q => q.f.t > OPEN - 120)) lay(f => f.s === 4, closes(0)); if (holes.some(q => q.f.t > OPEN - 134)) lay(f => f.s === 4, closes(14), 2);
    for (const g of this.rings) { const k = g.t / 34, e = 8 + k * 20; for (let i = 0; i < 40; i++) if ((i + (g.t >> 2)) % 5) this.v.ink.dot(g.x - cam + Math.cos(i / 40 * 6.283) * e, g.y + Math.sin(i / 40 * 6.283) * e * .36, this.v.ink.color(k < .5 ? '#cfe9f4' : '#6fa3bd')); } this.v.ink.flush(c);
  }
  /** The boy's feet, one after the other. */
  private steps(r: Rules, cam: number) {
    const c = this.v.g; for (const [i, p] of r.prints.entries()) { const x = half(p.x - cam), y = half(TOP + p.z + (i % 2 ? 1.5 : -1.5)); if (x < -4 || x > 644) continue; const f = r.fields[r.index(p.x, p.z)]; if (f?.s === 4) continue; c.fillStyle = '#6f97b4'; patch(c, x - 2, y - 1, 4, 2); patch(c, x + 2, y - 1, 1, 1); c.fillStyle = '#fdfeff'; patch(c, x - 2, y + 1, 5, 1); }
  }

  /* ---------- who and what stands there ---------- */
  private stands(w: World, r: Rules, cam: number) {
    const all: Draw[] = []; this.next = 0; const seen = (x: number) => x > cam - 120 && x < cam + W + 120;
    for (const [i, s] of r.still.entries()) if (!s.gone && seen(s.x)) all.push({ z: s.z, paint: () => this.stopped(s, i, cam) });
    for (const s of r.sunk) if (seen(s.x)) all.push({ z: s.z, paint: () => { const down = s.t < 12 ? s.t * 1.6 : s.t < 90 ? 19 + (s.t - 12) * .28 + Math.sin(s.t / 5) * 1.5 : 41 + (s.t - 90) * 1.1, c = this.v.g, y = TOP + s.z; c.save(); c.beginPath(); c.rect(-10, -10, W + 20, half(y) + 11); c.clip(); this.v.sprite(s.who, s.pic, s.x - cam + (s.t < 90 ? Math.sin(s.t / 7) * 1.5 : 0), y + down, s.face); c.restore(); } });
    for (const f of r.fires) if (seen(f.x)) all.push({ z: f.z, paint: () => this.boat(f.x - cam, TOP + f.z, f.t) });
    const last = { who: 'dad', pic: 'db10', x: LAST.x, z: LAST.z, face: -1, t: -1 } as Still; if (seen(last.x)) all.push({ z: last.z, paint: () => { this.stopped(last, 77, cam); if (r.bids >= 2) { const f = (this.v.frames as unknown as Record<string, Record<string, number[]>>).props.bread; this.v.g.drawImage(this.v.img.props, f[0], f[1], f[2], f[3], half(LAST.x + PALM.x - cam - f[2] / 4), half(TOP + LAST.z - PALM.y - f[3] / FINE + 1), f[2] / FINE, f[3] / FINE); } } });
    const h = w.hero, k = r.rime ? r.rime.k : r.dip || r.free ? 0 : Math.max(0, (r.cold - 62) / 38) * .34; if (k > .02 && h.hp > 0) all.push({ z: h.z + .01, paint: () => this.crust(w, h, k, cam, r.rime?.hit ?? 99) }); this.list = all.sort((a, b) => a.z - b.z);
  }
  upto(_w: World, z: number) { while (this.next < this.list.length && this.list[this.next].z <= z) this.list[this.next++].paint(); }
  /** He stands on clear ice: there the wind has left no snow at his feet. */
  private dark(s: Still) { return s.x > 17 * FIELD.w && s.x < 25 * FIELD.w || s.x > 31 * FIELD.w && s.x < 42.5 * FIELD.w; }
  /** One of those who have stopped, with snow over his feet or up to his chest in the ice. */
  private stopped(s: Still, i: number, cam: number) {
    const v = this.v, c = v.g, walk = MOVES[s.who].walk?.steps, pic = s.pic ?? walk?.[(i * 5 + 3) % walk.length].pic ?? ''; const im = this.iced(s.who, pic), f = v.frames[s.who][pic]; if (!im || !f) return; const near = s.t > 34 ? 1 : 0, x = half(s.x - cam) + (s.t >= 0 && s.t % (near ? 4 : 8) < 2 ? .5 : 0), y = half(TOP + s.z), low = s.low ?? 0, flip = v.turned({ who: s.who, face: s.face } as Actor);
    c.save(); if (low) { c.beginPath(); c.rect(-10, -10, W + 20, y + 10); c.clip(); } c.translate(x, y + low); if (flip) c.scale(-1, 1); c.drawImage(im, -f[4] / FINE, -f[5] / FINE, im.width / FINE, im.height / FINE); c.restore();
    if (s.t > 20) { const n = Math.min(3, 1 + Math.floor((s.t - 20) / 18)); c.globalAlpha = .9; const cr = this.cracks(i % KINDS, Math.min(2, n), true); c.drawImage(cr, 30, 0, 60, cr.height, x - 14, y - 46, 30, cr.height / 2); if (n > 1) c.drawImage(cr, 20, 0, 60, cr.height, x - 16, y - 30, 30, cr.height / 2); c.globalAlpha = 1; }
    if (this.dark(s)) return; const wide = low ? 24 : Math.min(38, f[2] / FINE * .5 + 5), d = this.drift(i % 5, Math.round(wide)); c.drawImage(d, half(x - wide), y - 7, wide * 2, 10);
  }
  private boat(x: number, y: number, t: number) {
    const v = this.v, c = v.g, im = this.snowed('skiff'), wide = im.width / FINE; c.save(); c.translate(half(x), 0); c.drawImage(im, 0, 0, im.width, im.height - 12, -wide / 2, half(y - 30), wide, (im.height - 12) / FINE); c.restore();
    // a basket of iron that hangs between two oars
    c.fillStyle = '#1c2430'; c.fillRect(half(x) - 9, half(y) - 41, 18, 1); c.fillRect(half(x) - 7, half(y) - 34, 14, 1); for (const d of [-9, -4.5, 0, 4.5, 8.5]) patch(c, x + d, y - 41, 1, 8); c.fillStyle = '#6c7a8c'; patch(c, x - 9, y - 42, 18, 1); for (const d of [-15, 14]) { c.fillStyle = '#4a4038'; for (let i = 0; i < 26; i++) patch(c, x + d * (1 - i / 60), y - 22 - i, 1, 1); }
    if (t < 0) { c.fillStyle = '#f6fafc'; patch(c, x - 7, y - 43, 14, 2); c.fillStyle = '#39332f'; for (const [d, h] of [[-5, 3], [-1, 4], [3, 3]]) patch(c, x + d, y - 41 - h, 2, h); return; }
    const big = Math.min(1, t / 26), tick = v.time; for (let i = -8; i <= 8; i++) { const e = 1 - (i / 9) ** 2, high = (6 + e * 17 + (grain(i * 3.3, Math.floor(tick / 4)) - .3) * 9 * e) * big; for (let d = 0; d < high; d++) { const k = d / high, sway = Math.round(Math.sin(tick / 7 + d / 4 + i) * k * 2); if (grain(i * 7 + d * 3, Math.floor(tick / 5)) > 1.08 - k * .28) continue; c.fillStyle = FLAME[Math.min(4, Math.floor(k * 3.4 + Math.abs(i) / 4.4))]; c.fillRect(half(x) + i + sway, half(y) - 41 - d, 1, 1); } }
    if (tick % 9 === 0) v.bit(x + v.cam + (Math.random() - .5) * 10, y - 54, (Math.random() - .3) * .5, -.7 - Math.random() * .6, 60, tick % 2 ? '#ffb45a' : '#7d8b9c', -.003);
  }
  /** The ice that climbs up on himself, dot by dot, from his feet. */
  private crust(w: World, h: Actor, k: number, cam: number, hit: number) {
    const v = this.v, c = v.g, pic = v.shows(h, w), im = this.iced('hero', pic, 0), f = v.frames.hero[pic]; if (!im || !f) return; const tall = f[5] + 2, x = half(h.x - cam) + (hit < 5 ? (hit % 2 ? .5 : -.5) : 0), y = half(TOP + h.z - h.y), flip = v.turned(h); c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
    for (let i = 0; i < f[2]; i += 2) { const top = tall * k * 1.06 + (grain(Math.floor(i / 6) * 2.1, 4) - .6) * 13 * Math.min(1, k * 5) + (grain(i, 9) - .5) * 5, from = Math.max(0, Math.round(f[5] - top)), long = f[5] + 1 - from; if (long > 0) c.drawImage(im, i, from, 2, long, -(f[4] - i) / FINE, -(f[5] - from) / FINE, 1, long / FINE); } c.restore();
  }

  /* ---------- what moves ---------- */
  tick(w: World) {
    const v = this.v, r = this.rules(w), h = w.hero, t = v.time; this.wind += (1 + Math.sin(t / 310) * .55 - this.wind) * .02; if (!this.flakes.length) for (let i = 0; i < 190; i++) this.flakes.push({ x: Math.random() * 700, y: Math.random() * H, v: .5 + Math.random() * .7, d: i % 3 }); const still = r.rime ? Math.max(.12, 1 - r.rime.k) : 1, b = r.blast, near = r.gust >= 0 && !b ? Math.min(1, r.gust / 60) : 0;
    for (const f of this.flakes) { f.y += f.v * (.6 + f.d * .35) * still; f.x -= (.9 + f.d * .6) * (this.wind + near * 1.2 + b * 8) * still - Math.sin((t + f.y * 3) / 40) * .25; if (f.y > H + 3) { f.y = -4; f.x = Math.random() * 700; } if (f.x < -2e4) f.x += 14e3; } this.blast = b; this.swept += 3 + b * 9;
    if (b > .3 && t % 2 === 0) v.bit(w.cam + 640 + Math.random() * 30, TOP + Math.random() * 90, -7 - Math.random() * 4, (Math.random() - .5) * .2, 90, t % 4 ? '#ffffff' : '#c6dae8', 0); if (b > .4 && !r.dip && !r.lee(h.x, h.z) && t % 3 === 0) v.bit(h.x + 4, TOP + h.z - Math.random() * 46, -3 - Math.random() * 2, -.2, 14, '#ffffff', .02);
    for (const g of this.rings) g.t++; this.rings = this.rings.filter(g => g.t < 34); if (this.lit > 0) this.lit--; else if (Math.random() < .0022) this.lit = 9;
    const q = this.ahead++; if (q < 28) { if (q % 2) this.needles((q >> 1) + 1); else if (q < 10) this.veil((q >> 1) + 1); else if (q === 10) this.flash(); }
    const want = r.rime ? Math.min(1, .3 + r.rime.k * .8) : r.free ? 0 : Math.max(0, (r.cold - 24) / 76); this.edge = this.edge < 0 ? want : this.edge + Math.max(-.02, Math.min(.02, want - this.edge));
    if (r.dip) { if (t % 5 === 0) { this.rings.push({ x: r.dip.x + (Math.random() - .5) * 20, y: TOP + r.dip.z, t: 6 }); v.bit(r.dip.x + (Math.random() - .5) * 18, TOP + r.dip.z, 0, -.5, 16, '#cfe9f4', 0); } return; }
    // his breath, the slower the colder he is, and the boy's
    const slow = r.rime ? 150 : 78 + Math.round(r.cold * .7), puff = (x: number, y: number, face: number, n: number) => { for (let i = 0; i < n; i++) v.bit(x + face * (3 + Math.random() * 3), y + (Math.random() - .5) * 2, face * (.35 + Math.random() * .4) - .25 * this.wind, -.1 - Math.random() * .16, 26 + Math.random() * 22, i % 2 ? '#f8fcfe' : '#a9c4d8', -.002); }; if (h.hp > 0 && t % slow === 0 && !(r.rime && r.rime.k > .9)) puff(h.x + h.face * 6, TOP + h.z - h.y - 41, h.face, h.move === 'run' ? 5 : 8); const l = w.lad; if (l && !l.away && t % 66 === 20) puff(l.a.x + l.a.face * 4, TOP + l.a.z - 26, l.a.face, 4);
    if (/^(run|roll|land|dash)$/.test(h.move) && t % 7 === 0 && h.y <= 0 && !(r.isThin(r.index(h.x, h.z)) && r.fields[r.index(h.x, h.z)].hid < 0)) for (let i = 0; i < 3; i++) v.bit(h.x - h.face * 6 + (Math.random() - .5) * 8, TOP + h.z, -h.face * Math.random() * .8, -.5 - Math.random() * .8, 18, '#ffffff', .07);
  }
  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v, y = TOP + b.z - b.y, throwUp = (n: number, wide: number, up: number, colors: readonly string[], fall = .13) => { for (let i = 0; i < n; i++) v.bit(b.x + (Math.random() - .5) * wide, y + (Math.random() - .5) * wide * .2, (Math.random() - .5) * wide * .06, -up * (.3 + Math.random() * .8), 26 + Math.random() * 26, colors[i % colors.length], fall); }, ice = ['#ffffff', '#dff1f8', '#a5cfe0', '#6fa3bd'], sea = ['#dff3fa', '#9ac4d6', '#3f7390', '#16354a'];
    if (b.what === 'crack') throwUp(5 + b.n * 4, 34, 1.4 + b.n * .3, ice); else if (b.what === 'breaks') { throwUp(26, 46, 3, sea); throwUp(14, 46, 2.6, ice); } else if (b.what === 'splash') { throwUp(24 * b.n, 14 + b.n * 9, 3.4 + b.n * .8, sea); for (const t of [0, -8, -16]) this.rings.push({ x: b.x, y: TOP + b.z, t }); }
    else if (b.what === 'climbs') { throwUp(26, 24, 2.6, sea); } else if (b.what === 'dust') throwUp(b.n * 3, 20, .7, ice, .06); else if (b.what === 'out') { throwUp(24 * b.n, 26, 3.2, ice, .16); v.flares.add('shock', b.x, TOP + b.z, 1, 'cold'); } else if (b.what === 'fire') { v.flares.add('flame', b.x, y - 24, 1, 'iron'); throwUp(18, 10, 2.2, FLAME, .05); } else if (b.what === 'bites') throwUp(6, 12, .8, ice, .04); void w;
  }
  /** Now and then the storm out there lights up: only its own bright dots, fewer and fewer of them towards its edge. */
  private flash() { return this.once('flash', () => { const g = sheet(600, 270); g.drawImage(this.v.img['frost-far'], 1500, 0, 600, 270, 0, 0, 600, 270); const p = g.getImageData(0, 0, 600, 270), d = p.data; for (let y = 0; y < 270; y++) for (let x = 0; x < 600; x++) { const i = (y * 600 + x) * 4, k = 1.3 - Math.hypot((x - 310) / 270, (y - 80) / 175) * 1.35 + (d[i] + d[i + 1] + d[i + 2] - 480) / 700; if (cut(x, y) > k) d[i + 3] = 0; } g.putImageData(p, 0, 0); return g.canvas; }); }
  far(_w: World, pan: number) { if (!this.lit || this.lit % 4 === 0) return; const c = this.v.g; c.globalCompositeOperation = 'lighter'; c.globalAlpha = .3; c.drawImage(this.flash(), half(pan) + 750, 0, 300, 135); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  /** The air is full of it: whole sheets of snow that the wind tears off the ground, frayed where they end, and denser further down. */
  private veil(n: number) {
    return this.once(`veil${n}`, () => {
      const soft = (f: number) => f * f * (3 - 2 * f), air = (u: number, v: number, many: number, k: number) => { const i = Math.floor(u), j = Math.floor(v), s = soft(u - i), t = soft(v - j), at = (a: number, b: number) => grain(((a % many) + many) % many + k, b + k * 3); return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }, least = .72 - n * .03;
      return dots(W, H, (x, y) => { const lean = x + y * 1.1 + Math.sin(y / 23) * 14, k = air(lean / W * 5, y / 38, 5, 1) * .5 + air(lean / W * 13, y / 13, 13, 7) * .3 + air(lean / W * 40, Math.floor(y / 2) * .8, 40, 19) * .2 + (Math.abs(y - 290) > 50 ? .02 : -.02); return k > least + .09 ? [255, 255, 255, 232] : k > least + .035 ? [232, 241, 247, 190] : k > least ? [198, 216, 230, 120] : null; });
    });
  }
  over(w: World) {
    const i = this.v.ink, white = i.color('#ffffff'), blue = i.color('#9dbbd2'), cam = w.cam, b = this.blast, n0 = Math.round(b * 5); if (n0) { const c = this.v.g, im = this.veil(n0), at = Math.round(this.swept) % W; c.drawImage(im, -at, 0, W, H); c.drawImage(im, W - at, 0, W, H); } for (const [n, f] of this.flakes.entries()) { const x = ((f.x - cam * (.5 + f.d * .35)) % 700 + 700) % 700 - 30, c = n % 5 < 3 ? white : blue; if (b > .2) { const long = (1 + f.d * 2) * b; for (let q = 0; q < long; q++) i.dot(x + q, f.y, c); } else i.dot(x, f.y, f.d ? c : blue); }
  }

  /* ---------- the cold in the picture ---------- */
  /** The panes the ice is made of: which one every dot belongs to. */
  private panes: Uint16Array | null = null;
  private broken(): Uint16Array {
    if (this.panes) return this.panes; const all = this.panes = new Uint16Array(W * H), cols = Math.ceil(W / PANE) + 2; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = Math.floor(x / PANE), r = Math.floor(y / PANE); let best = 1e9, at = 0; for (let v = r - 1; v <= r + 1; v++) for (let u = c - 1; u <= c + 1; u++) { const dx = (u + .15 + grain(u, v + 40) * .7) * PANE - x, dy = (v + .15 + grain(u + 60, v) * .7) * PANE - y, d = Math.abs(dx) + Math.abs(dy) * 1.2 + Math.abs(dx + dy) * .5; if (d < best) { best = d; at = (v + 1) * cols + u + 1; } } all[y * W + x] = at; } return all;
  }
  /** Ice from every edge, the further the colder: flat panes, a bright line where they end, and needles that grow out of them. */
  private needles(n: number) {
    return this.once(`needles${n}`, () => {
      const k = n / 14, far = k * 74, all = this.broken(), cols = Math.ceil(W / PANE) + 2, there = new Map<number, boolean>();
      const holds = (id: number) => { let is = there.get(id); if (is === undefined) { const u = id % cols - 1, v = Math.floor(id / cols) - 1, x = (u + .15 + grain(u, v + 40) * .7) * PANE, y = (v + .15 + grain(u + 60, v) * .7) * PANE, e = Math.min(x, W - 1 - x, (y < H / 2 ? y : H - 1 - y) * 1.25), corner = Math.max(0, 1 - Math.hypot(Math.min(x, W - 1 - x) / 190, Math.min(y, H - 1 - y) / 120)); there.set(id, is = e - far * (.12 + corner * .75) + (grain(u, v) - .5) * 12 * k < 0); } return is; };
      const is = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || holds(all[y * W + x]), g = dots(W, H, (x, y) => { const id = all[y * W + x]; if (!holds(id)) return null; const open = !is(x - 1, y) || !is(x, y - 1), under = !is(x + 1, y) || !is(x, y + 1), seam = x + 1 < W && all[y * W + x + 1] !== id || y + 1 < H && all[y * W + W + x] !== id, h = grain(id % cols, id * .37); return open || seam && h > .4 ? [255, 255, 255] : under ? [143, 182, 204] : h > .78 ? [243, 250, 253] : h > .34 ? [217, 235, 244] : [191, 218, 232]; }).getContext('2d')!, put = (x: number, y: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
      const grow = (x: number, y: number, a: number, long: number, deep: number) => { for (let i = 0; i < long; i++) { x += Math.cos(a); y += Math.sin(a); if (x < 0 || y < 0 || x >= W || y >= H) return; put(x, y, deep ? '#cfe6f1' : '#ffffff'); if (deep < 2 && i % (deep ? 5 : 7) === 4 && i < long * .86) for (const s of [-1, 1]) grow(x, y, a + s * 1.05, (long - i) * (deep ? .3 : .42), deep + 1); } };
      for (let q = 0; q < 74; q++) { const u = grain(q, 1), side = q % 4, x = side === 0 ? u * W : side === 1 ? u * W : side === 2 ? 0 : W - 1, y = side === 0 ? 0 : side === 1 ? H - 1 : u * H, corner = Math.max(0, 1 - Math.hypot(Math.min(x, W - x) / 260, Math.min(y, H - y) / 170)), long = far * (.25 + corner * 1.1) * (.5 + grain(q, 2) * .8); if (long > 3) grow(x, y, side === 0 ? 1.57 + (u - .5) * -1.1 : side === 1 ? -1.57 + (u - .5) * 1.1 : side === 2 ? (y < H / 2 ? .5 : -.5) : y < H / 2 ? 2.64 : -2.64, long, 0); }
      return g.canvas;
    });
  }
  light(w: World) {
    const r = this.rules(w), c = this.v.g, n = Math.round(Math.max(0, this.edge) * 14); if (r.dip) { const d = r.dip.t, a = d < 8 ? d / 8 : d > DIP.up - 8 ? Math.max(0, (DIP.up - d) / 8) : 1; c.globalAlpha = Math.round(a * 4) / 4 * .72; c.fillStyle = '#06131f'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } if (n > 0) c.drawImage(this.needles(n), 0, 0, W, H);
  }
  signs(w: World) {
    const r = this.rules(w), h = w.hero; if (w.locked || h.hp <= 0 || r.dip) return null; if (r.rime) return r.rime.t > RIME.begins ? { keys: ['blade'], how: 'mash' as const, now: true, part: r.rime.n / RIME.pulls } : null; const f = r.fires.find(q => q.t < 0 && Math.abs(q.x - h.x) < 58); return f && h.z < 46 ? { keys: ['blade'], now: true } : null;
  }
}
