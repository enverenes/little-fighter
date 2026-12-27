// What the open sea looks like: the mirror one walks on, what lies under it, and the last one, who stands behind the street up to her waist in it.
// The rules are in mirror.ts and waif.ts, the pictures of the others in tide.ts.
import { FINE, grain, TONES } from './ink';
import { way } from './flow';
import { sunken } from './mirror';
import type { View } from './view';
import { WADE } from './turned';
import { LAY, WAY, type Body } from './waif';
import { STREET, type Actor, type Place, type World } from './world';

const TOP = STREET.top, W = 640, H = 360, half = (v: number) => Math.round(v * FINE) / FINE, [WHITE, PALE, TEAL, DEEP, LAST] = TONES.sea;
export const onWater = (p: Place) => p === 'sea' || p === 'deep';
/** Which pictures show what she does: where there is more than one, one goes over into the next, again and again. `stay` and `fade` in ticks. */
const POSE: Record<Body, { pics: readonly string[]; stay: number; fade: number }> = {
  calm: { pics: ['ga0', 'ga1', 'ga0', 'ga1', 'ga0', 'ga2'], stay: 96, fade: 46 }, look: { pics: ['ga3'], stay: 99, fade: 20 }, lift: { pics: ['ga4', 'ga1'], stay: 50, fade: 16 }, scream: { pics: ['ga5', 'ga4'], stay: 70, fade: 9 }, reach: { pics: ['ga6'], stay: 99, fade: 14 }, deep: { pics: ['ga7'], stay: 99, fade: 18 },
  pain: { pics: ['gb0'], stay: 99, fade: 5 }, fallen: { pics: ['gb1'], stay: 99, fade: 22 }, rise: { pics: ['gb2'], stay: 99, fade: 34 }, press: { pics: ['gb3'], stay: 99, fade: 16 }, sing: { pics: ['gb4'], stay: 99, fade: 26 }, cry: { pics: ['gb6'], stay: 99, fade: 20 }, open: { pics: ['gb7'], stay: 99, fade: 80 },
};
/** Bent down she is somewhere else than standing up. On the way there one sees this picture. */
const LOW = new Set(['ga7', 'gb1']), HALF = 'gb2', QUICK = 7;
/** Where her chest opens, in units above her point: its middle, half its height, half its width. Up to `wide` of the time it grows in `steps` drawings over the picture before, then the open one stands there alone. */
const CHEST = { pic: 'gb7', up: 104, long: 67, half: 31, wide: .86, steps: 15 } as const;
/** Her pictures are so high, in units, how far their point lies below them, and how far behind the street she stands. */
const TALL = 262, FOOT = 11.5, BEHIND = 5;
/** What the light of the morning leaves on the water, near and far. */
const SHEEN: Record<'sea' | 'deep', readonly string[]> = { sea: ['#4e5e7a', '#2b456c', '#7d9cc2', '#c9a86a'], deep: ['#3f425d', '#2a2f54', '#7a7995', '#d58f78'] };
/** The evening in the water: how clear it is, and how thick the strips are. The painting is the shore of the first evening, upside down. */
const EVENING = { clear: .9, strip: 2 } as const;
/** How deep the boat lies, how high in it he sits, and where his oar goes in on each of the two pictures. */
const BOAT = { low: 6, seat: 8, oar: { bb11: 30, bb12: 14 } as Record<string, number> } as const;
/** What still drifts there: how far along the street, how far down, how long, and which way it lies. */
const PLANKS: Record<'sea' | 'deep', readonly (readonly [x: number, z: number, long: number])[]> = { sea: [[214, 62, 24], [520, 6, 15], [742, 70, 31], [905, 30, 12], [1188, 8, 22], [1330, 66, 16], [1690, 14, 27], [1860, 58, 13], [2060, 72, 30], [2330, 10, 18], [2510, 50, 21]], deep: [[120, 66, 20], [1010, 70, 17], [1290, 12, 25], [1560, 68, 22], [1740, 8, 14], [1985, 71, 29], [2210, 10, 19], [2480, 64, 16], [2730, 6, 27], [3010, 69, 21]] };
/** What falls off him on his way home, heap after heap: what it is, how far beside him it hung, and how high. */
const SHED: readonly (readonly (readonly [name: string, dx: number, up: number])[])[] = [[['anchor', -40, 150], ['hook', 34, 128], ['cuffs', 4, 172]], [['boat', -26, 112], ['skiff', 40, 84]], [['hook', -40, 88], ['anchor', 34, 96], ['shackles', 2, 118], ['hook', 52, 60]], [['lamp', -26, 74], ['lamp', 30, 88], ['lamp', 4, 58], ['lamp', 50, 48]]];
interface Falls { name: string; x: number; y: number; vy: number; wait: number }
interface Ripple { x: number; y: number; age: number; r: number; life: number; seed: number }

export class Brine {
  private ripples: Ripple[] = []; private falls: Falls[] = []; /** There is evening light in the water. */ private gold = false; private last = new Map<number, number>(); private pic = 'ga0'; private from = 'ga0'; private fade = 1; private speed = 1; private side: 1 | -1 = -1; private was: 1 | -1 = -1;
  constructor(private v: View) {}
  fresh() { this.ripples = []; this.falls = []; this.last.clear(); this.pic = this.from = 'ga0'; this.fade = 1; this.side = this.was = -1; }
  ripple(x: number, y: number, r: number, life = 46) { this.ripples.push({ x, y, age: 0, r, life, seed: Math.random() * 60 }); }

  tick(w: World) {
    const t = this.v.time; this.ripples = this.ripples.filter(r => ++r.age < r.life); if (!onWater(w.place)) return; this.gold = w.warm > .5; this.drops();
    if (w.lad && !w.lad.away) { const a = w.lad.a, was = this.last.get(a.id) ?? -99; if (Math.abs(a.x - was) > 13) { this.last.set(a.id, a.x); this.ripple(a.x - a.face * 30, TOP + a.z + 3, 40, 60); } else if (t % 96 === 0) this.ripple(a.x, TOP + a.z + 3, 60, 80); } if (w.waif.small && t % 74 === 0) this.ripple(w.waif.small.x, TOP + w.waif.small.z, 26, 70);
    for (const a of w.actors) { // everybody leaves rings where he walks, and small ones where he stands
      if (a.y > 4 || w.now(a).gone) continue; const was = this.last.get(a.id) ?? -99; if (Math.abs(a.x - was) > 19) { this.last.set(a.id, a.x); this.ripple(a.x, TOP + a.z, sunken(a) ? 20 : a.who === 'child' ? 46 : 25); } else if ((t + a.id * 23) % 84 === 0) this.ripple(a.x, TOP + a.z, a.who === 'child' ? 50 : 17, 64);
    }
    const m = w.turned?.man; if (m && (w.turned!.below.hugs || w.turned!.homewards) && t % 5 === 0) this.v.bit(m.x + (Math.random() - .3) * 70, TOP + m.z - Math.random() * 8, (Math.random() - .5) * .25, -.3 - Math.random() * .35, 150, ['#ffe2a8', '#ffc27a', '#fff6d8'][t % 3], -.001); // whoever has come home gives off light
    const s = w.waif; if (!w.child) return; if (s.sinks && s.up > 0 && t % 5 === 0) { this.ripple(s.x + (Math.random() - .5) * 90, TOP - BEHIND, 120 + Math.random() * 90, 80); this.v.spray(s.x + (Math.random() - .5) * 120, TOP - 6, 5, [WHITE, PALE, TEAL], 0, TOP); } if (s.up > 0 && t % 58 === 0) this.ripple(s.x, TOP - BEHIND, 150, 120); if (s.rising > 0 && s.up < 1 && t % 9 === 0) this.ripple(s.x, TOP - BEHIND, 190, 70);
    const p = POSE[s.body], at = p.pics[Math.floor(s.since / p.stay) % p.pics.length]; if (this.fade < 1) this.fade = Math.min(1, this.fade + this.speed); else if (at !== this.pic || s.face !== this.side) { const via = (LOW.has(at) !== LOW.has(this.pic) || s.face !== this.side) && this.pic !== HALF && s.up >= 1; this.from = this.pic; this.was = this.side; this.pic = via ? HALF : at; if (!via) this.side = s.face; this.fade = 0; this.speed = 1 / (via || this.from === HALF && p.fade < 30 ? QUICK : p.fade); }
    if (s.up < 1 && t % 2 === 0) this.v.bit(s.x + (Math.random() - .5) * 150, TOP - BEHIND - Math.random() * TALL * s.up, 0, .6, 40, ['#7fa9b8', '#4d6f80', '#d6fbff'][t % 3], .16); // the sea runs down from her
    if ((s.body === 'open' || s.body === 'sing') && t % 7 === 0) this.v.bit(s.x + (Math.random() - .5) * 70, TOP - 90 - Math.random() * 110, (Math.random() - .5) * .3, -.25 - Math.random() * .3, 130, ['#ffe2a8', '#ffc27a', '#fff6d8'][t % 3], -.001);
  }

  /** That evening, upside down. It has been lying down there all along. */
  evening(w: World, line: number) {
    const warm = w.warm, im = this.v.img['home-deep']; if (warm <= 0 || !im) return; const c = this.v.g, t = this.v.time, was = c.globalAlpha, from = half(w.cam / (w.wide - W) * (im.width / FINE - W - 8)) + 4, n = EVENING.strip;
    c.globalAlpha = EVENING.clear * warm; for (let y = 0, k = 0; y < H - line; y += n, k++) c.drawImage(im, (from + half(Math.sin(t / 21 + k * .9) * (.3 + y * .012))) * FINE, y * FINE, W * FINE, n * FINE, 0, line + y, W, n); c.globalAlpha = was;
  }
  /** Something falls off him, and the sea takes it back. */
  shed(n: number, x: number) { for (const [i, [name, dx, up]] of (SHED[n] ?? []).entries()) this.falls.push({ name, x: x + dx, y: TOP - BEHIND - up, vy: 0, wait: i * 11 }); }
  private drops() {
    this.falls = this.falls.filter(f => { if (f.wait-- > 0) return true; f.vy += .3; f.y += f.vy; if (f.y < TOP - BEHIND + 6) return true; this.v.spray(f.x, TOP - BEHIND, 34, [WHITE, PALE, TEAL], 0, TOP); this.v.flares.add('crown', f.x, TOP - BEHIND + 1, 2, 'sea'); this.ripple(f.x, TOP - BEHIND, 110, 80); return false; });
  }
  /** The two of them in the last fight. Whoever stands up here doesn't see it. */
  private two(w: World) {
    const b = w.turned!.below; if (b.warm <= 0) return; const v = this.v, a = w.turned!.man ?? w.child!;
    for (const [name, x] of b.lying) { v.g.globalAlpha = b.warm * .9; v.props.piece(name, x - w.cam, TOP + a.z + 2, true); } v.g.globalAlpha = 1;
    for (const s of b.seen(w, a, v.time)) v.below(s.who, s.pic, s.x - w.cam, TOP + s.z, s.up, s.face, b.warm);
  }
  /** The two of them. Nobody stands up here where they stand. */
  private ones(w: World) {
    if (w.turned) { this.two(w); return; }
    const s = w.waif.once; if (!s?.begun || s.warm <= 0) return; const v = this.v, h = w.hero, g = s.girl, y = TOP + h.z;
    for (const [name, x] of s.lying) { v.g.globalAlpha = s.warm * .9; v.props.piece(name, x - w.cam, y + 2, true); } v.g.globalAlpha = 1;
    if (s.held >= 0) { v.below('pair', 'pb11', h.x - w.cam, y, 0, g.x > h.x ? 1 : -1, s.warm); return; } // and up she goes
    v.below('dad', s.him(w, v.time), h.x - w.cam, y, h.y, h.face, s.warm); v.below('girl', w.now(g).pic, g.x - w.cam, y, s.up, g.face, s.warm);
  }
  /** The boy's boat. He sits in it, and one sees of him what is above its side. */
  skiff(w: World, a: Actor) {
    const v = this.v, c = v.g, i = v.ink, f = v.frames.props.skiff, t = v.time, x = half(a.x - w.cam), y = half(TOP + a.z + 4 + Math.sin(t / 33) * .8), wd = f[2] / FINE, ht = f[3] / FINE, pic = w.now(a).pic, oar = BOAT.oar[pic]; if (x < -80 || x > W + 80) return;
    const hull = (down: boolean) => { c.save(); c.translate(x, down ? y + ht - BOAT.low : y - ht + BOAT.low); c.scale(a.face, down ? -1 : 1); c.drawImage(v.img.props, f[0], f[1], f[2], f[3], -half(wd / 2), 0, wd, ht); c.restore(); };
    c.save(); c.beginPath(); c.rect(x - 70, y, 140, 34); c.clip(); c.globalAlpha = .34; hull(true); c.restore(); c.globalAlpha = 1;
    c.save(); c.beginPath(); c.rect(x - 90, y - 90, 180, 90); c.clip(); v.standing(a, pic, x - a.face * 6, y - BOAT.seat, w.place, 1); hull(false); c.restore();
    if (oar) { const hx = x + a.face * 4, hy = y - 21, ex = x + a.face * oar, ey = y + 3; for (const [d, tone] of [[0, '#1b1512'], [.5, '#7a5c3c'], [1, '#3d2b1e']] as const) i.line(hx, hy + d, ex, ey + d, i.color(tone)); for (let k = 0; k < 4; k++) i.speck(ex + a.face * (k - 1), ey + 1, i.color(k % 2 ? '#dcecf6' : '#7f9fbe')); }
    i.flush(c); v.flares.put(c, 'ripple', 2 + (Math.floor(t / 13) & 1), x, y, 2, 'tide');
  }

  /** The water runs past under him, although the painting of it hardly moves: the sun on it belongs to the horizon, not to him. */
  water(w: World, line: number) {
    const c = this.v.g, place = w.place as 'sea' | 'deep', t = this.v.time, cam = w.cam, tones = SHEEN[place], was = c.globalAlpha;
    for (let i = 0; i < 150; i++) {
      const v = grain(i * 5.31, 3.7), y = line + 5 + Math.pow(grain(i * 2.17, i * .73), 1.5) * (H - line - 4), near = Math.min(1, .3 + (y - line) / (TOP - line + 6) * .7), wide = (4 + v * 26) * near, x = ((i * 91.7 - cam * near) % 740 + 740) % 740 - 50, k = grain(t * .017 + i * 3.1, i * 7.7); if (k < .32) continue;
      c.globalAlpha = Math.min(.85, (k - .3) * 1.7); c.fillStyle = tones[Math.abs(x - 320 - (540 - 320) + cam * .2) < 60 && i % 3 === 0 ? 3 : i % 7 === 0 ? 2 : i % 2]; const px = Math.round(x * FINE) / FINE, py = Math.round(y * FINE) / FINE; c.fillRect(px, py, Math.round(wide * FINE) / FINE, 1 / FINE); if (i % 3 === 0) c.fillRect(px + Math.round(wide * .3), py + 1 / FINE, Math.round(wide * .4 * FINE) / FINE, 1 / FINE);
    }
    c.globalAlpha = was; for (const [x, z, long] of PLANKS[place]) this.plank(x - cam, TOP + z, long, x);
  }
  private plank(x: number, y: number, long: number, seed: number) {
    if (x < -long - 4 || x > W + 4) return; const i = this.v.ink; for (let k = 0; k < long; k += .5) { const up = Math.round(grain(seed, k * .3) * 1.4) / 2; i.speck(x + k, y - 1 - up, i.color(k % 6 < .5 ? '#8a7a5e' : '#5d4d3c')); for (let j = 0; j < 4; j++) i.speck(x + k, y - .5 - up + j / 2, i.color(j < 2 ? '#3d3127' : '#1b171a')); if (grain(k * .5, seed + this.v.time * .03) > .42) i.speck(x + k, y + 2.5, i.color('#0b1322')); }
  }

  /* ---------- under the figures ---------- */
  under(w: World) {
    const v = this.v, cam = w.cam;
    this.rings(cam, false); if (w.child) this.lurks(w, cam); this.ones(w);
    for (const a of w.actors) if (sunken(a) || a.who === 'lurer' && a.move === 'lunge' && a.step === 0) { const y = TOP + a.z + 5, x = a.x - cam, big = a.move === 'lunge' ? 1 : .75; this.pool(x, y, 34 * big, 9 * big, a.move === 'lunge' ? .75 : .42); v.warmth(x + a.face * 19, y - 20, 40, .55); v.warmth(x + a.face * 19, y + 8, 26, .35); }
  }
  /** Those around her lie behind her, all others in front of her. */
  private rings(cam: number, hers: boolean) {
    const { flares, ink } = this.v, tone = this.gold ? 'amber' : 'tide'; for (const r of this.ripples) { if (r.y < TOP !== hers) continue; const k = r.age / r.life; if (r.r < 90) flares.put(this.v.g, 'ripple', Math.min(5, Math.floor(k * 6)), r.x - cam, r.y, r.r < 34 ? 1 : 2, tone); else ink.swell(r.x - cam, r.y, r.r * .72, Math.floor(r.age / 4) * 4 / r.life, r.seed, tone); }
    ink.flush(this.v.g);
  }
  /** A dark place under the mirror, in three flat steps. */
  private pool(x: number, y: number, r: number, ry: number, a: number) {
    const c = this.v.g; for (const [part, k] of [[1, .4], [.78, .5], [.5, .7]] as const) { c.fillStyle = `rgba(2,5,14,${a * k})`; const q = r * part, h = ry * part; for (let v = -Math.round(h * FINE); v <= h * FINE; v++) { const e = Math.round(q * FINE * Math.sqrt(Math.max(0, 1 - v * v / (h * h * FINE * FINE + 1)))) / FINE; c.fillRect(Math.round(x * FINE) / FINE - e, Math.round(y * FINE) / FINE + v / FINE, e * 2, 1 / FINE); } }
  }
  /** Her hand, on its way up: five fingers and the palm, always a little larger, and a ring that closes around the place. */
  private lurks(w: World, cam: number) {
    const s = w.waif, a = w.child!, k = s.shade, v = this.v, i = v.ink, t = v.time; if (k <= .02 || w.scene && !w.turned) return; const x = a.x - cam, y = TOP + a.z, wild = Math.sin(t / 3) * k * .8;
    if (x < 4 || x > W - 4) { // it comes along the whole street, from out there
      const side = x < 4 ? 1 : -1, edge = side > 0 ? 0 : W; for (let n = 0; n < 60 * k; n++) { const z = grain(n * 3.3, Math.floor(t / 2) * .7) * STREET.depth, far = grain(n * 7.1, t * .21) * 44 * k; i.line(edge + side * far, TOP + z, edge + side * (far + 5 + 12 * k), TOP + z, i.color(n % 3 ? TEAL : WHITE)); } i.flush(v.g); this.pool(edge, TOP + 37, 60 * k, 40, .7 * k); return;
    }
    const big = .45 + k * .75; this.pool(x, y, 25 * big, 8 * big, .5 + k * .4); for (let f = 0; f < 5; f++) { const q = -2.75 + f * .56 + wild * .05, far = 27 * big; this.pool(x + Math.cos(q) * far, y + Math.sin(q) * far * .34, 9.5 * big, 3.2 * big, .45 + k * .4); }
    v.flares.put(v.g, 'ripple', k > .72 ? 3 : 4, x, y, 2, k > .72 && t % 4 < 2 ? 'smoke' : 'sea');
  }
  /** The drawing she is at: on her way from one pose into the next, never two of her at once. */
  private get shown(): readonly [pic: string, side: 1 | -1] {
    const k = this.fade; if (k >= 1) return [this.pic, this.side]; if (this.pic === CHEST.pic) return k < CHEST.wide ? [this.from, this.was] : [this.pic, this.side]; if (this.was !== this.side) return k < .5 ? [this.from, this.was] : [this.pic, this.side]; const on = way(this.v.frames.child, this.from, this.pic); return [on.length ? on[Math.min(on.length - 1, Math.floor(k * on.length))] : k < .5 ? this.from : this.pic, this.side];
  }
  /** Her chest opens. A crack with light in it runs up and down, then what she wears is torn aside, drawing after drawing, and threads still hold across it for a while. */
  private tear(x: number, y: number) {
    const k = this.fade; if (this.pic !== CHEST.pic || k >= CHEST.wide || this.from === this.pic) return; const v = this.v, c = v.g, i = v.ink, s = this.side, n = Math.floor(k / CHEST.wide * CHEST.steps), q = (n + 1) / CHEST.steps, cx = x - 2 * s, wide = Math.pow(Math.max(0, (q - .24) / .76), 1.5), long = Math.min(1, .3 + q * 1.9) * CHEST.long, rows: [number, number, number][] = [];
    for (let e = -long; e <= long; e += .5) { const u = (e + long) / (2 * long), mid = (grain(e * .11, 4.7) - .5) * 9 * (1 - wide), full = Math.pow(Math.sin(Math.PI * u), .8), hw = full * (.6 + wide * CHEST.half) + (grain(e * .42, n * 3.7) - .35) * 5.2 * full * Math.min(1, wide * 4) * (1 - wide * .7), l = half(cx + mid - hw), r = half(cx + mid + hw + grain(e * .37, n * 5.1) * full * wide * 3); if (r - l >= .5) rows.push([half(y - CHEST.up + e), l, r]); }
    c.save(); c.beginPath(); for (const [ry, l, r] of rows) c.rect(l, ry, r - l, .5); c.clip(); v.grand(CHEST.pic, x, y, s, 1); c.restore();
    for (const [j, [ry, l, r]] of rows.entries()) { const hot = i.color(wide < .12 ? '#fff0c4' : j % 5 ? '#e79a3c' : '#ffd98a'); i.speck(l, ry, hot); i.speck(r - .5, ry, hot); i.speck(l - .5, ry, i.color('#150e10')); i.speck(r, ry, i.color('#150e10')); if (wide < .12) for (let f = l; f < r; f += .5) i.speck(f, ry, hot); }
    for (let m = 0; m < 11; m++) { const row = rows[Math.floor((.12 + grain(m * 7.3, 1.9) * .74) * rows.length)], snap = .42 + grain(m * 3.1, 8.3) * .5; if (!row || wide < .06) continue; const [ry, l, r] = row, d = (r - l) * .16, tone = i.color(m % 3 ? '#241c1c' : '#4a4032'), sag = (f: number) => ry + half(Math.sin(f * Math.PI) * d + grain(m, f * 6) * .8); if (q < snap) for (let f = 0; f <= 1; f += .5 / Math.max(1, r - l)) i.speck(l + f * (r - l), sag(f), tone); else if (q < snap + .22) for (let f = 0; f < 5 * (1 - (q - snap) / .3); f += .5) { i.speck(l + f * .3, ry + f, tone); i.speck(r - .5 - f * .3, ry + f, tone); } }
    i.flush(c);
  }
  /** She herself. */
  behind(w: World) {
    const s = w.waif, v = this.v, c = v.g; if (!w.child) return; this.rings(w.cam, true); if (s.up <= 0) return; const x = s.x - w.cam, y = TOP - BEHIND, low = (1 - s.up) * TALL; if (x < -140 || x > W + 140) return;
    const [pic, side] = this.shown, jolt = v.jolts.x(w.child); this.pool(x, y + 1, 92, 7, .7);
    if (low < 200) { c.globalAlpha = 1 - w.warm * .85; v.shine.mirror(c, 'deep', 'child', pic, x, y, low * .34, side > 0, v.time, 34); c.globalAlpha = 1; }
    c.save(); c.beginPath(); c.rect(-20, -40, W + 40, y + 40); c.clip(); v.grand(pic, x + jolt * .6, y + low + FOOT, side, 1); this.tear(x + jolt * .6, y + low + FOOT); for (const f of this.falls) if (f.wait <= 0) v.props.piece(f.name, f.x - w.cam, f.y); c.restore();
    const i = v.ink, t = v.time; for (let q = -78; q <= 78; q += .5) { const e = Math.sqrt(1 - (q / 80) ** 2), h = grain(q * .21 + t * .05, t * .03) * (s.sinks ? 11 : 4.4) * e; if (h > 1.5) { i.speck(x + q, y + 1.5 - h * .5, i.color(h > 2.8 ? '#dcecf6' : '#7f9fbe')); if (h > 4.4) for (let up = 1; up < h * .5; up += .5) i.speck(x + q, y + 1.5 - h * .5 + up, i.color(up < 2 ? '#a9c4dc' : '#5f82a6')); if (h > 2.4) i.speck(x + q, y + 2, i.color('#46638a')); } } i.flush(c);
    if (s.body !== 'open' && s.body !== 'sing') return; const open = s.body === 'open', up = 118 - low, on = Math.max(0, Math.min(1, (up + 20) / 80)), glow = (open ? .34 + .28 * this.fade : .34) * (.88 + Math.sin(t / 17) * .12); // the light in her chest goes down with her
    if (on > 0) v.warmth(x, y - Math.max(up, 0), (open ? 62 + 58 * this.fade : 62) * (.4 + on * .6), glow * on); if (low > 60) v.warmth(x, y + 12 + low * .06, 84 - low * .22, glow * .8 * Math.min(1, (low - 60) / 60));
  }

  /* ---------- in front of them ---------- */
  /** How deep somebody stands in the water, in units. */
  sunk(a: Actor, w: World) {
    if (a.who === 'echo' || a.who === 'twin') { // up and down the way he comes and goes, beat by beat
      const n = w.beat(a), k = w.into(a), his = a.who === 'twin'; if (a.move === 'rise' && !n) return (1 - k / (his ? 44 : 40)) * 52; if (a.move === 'sink' && n) return n > 1 ? 60 : k / 40 * 52;
      if (a.move === 'dying') { const goes = his ? 4 : 1; if (n >= goes) return n > goes ? 60 : his ? k / 90 * 56 : k / 44 * 52; }
    }
    return a.who === 'hero' ? a.move === 'sink' ? this.v.heat2.has(a, w) : w.waif.sunk * WAY.deep : a.who === 'man' ? w.turned!.sunk * WADE.deep : a === w.waif.small ? WAY.small : 0;
  }
  over(w: World) {
    const v = this.v, i = v.ink, t = v.time;
    for (const a of w.everybody) { const low = this.sunk(a, w); if (low < 1.5 || low > 50) continue; const x = a.x - w.cam, y = TOP + a.z, r = 7 + Math.min(8, low * .28); this.v.flares.put(this.v.g, 'ripple', 1 + (Math.floor(t / 11 + a.x * .05) & 1), x, y, r > 11 ? 2 : 1, 'tide'); }
    const h = w.hero; if (h.move === 'lays' && w.waif.laid > 0 && !w.scene) { const x = h.x - w.cam, y = TOP + h.z - 65, n = 22, on = w.waif.laid / LAY.open; for (let k = 0; k < n; k++) { const q = -Math.PI / 2 + k / n * Math.PI * 2, c = i.color(k / n < on ? '#fff0c8' : '#2b3a55'); i.dot(x + Math.cos(q) * 16, y + Math.sin(q) * 16, c); } }
    i.flush(v.g);
  }

  /* ---------- what it sounds like, as far as one can see it ---------- */
  splash(name: string, x: number, w: World) {
    const v = this.v, sea = [WHITE, PALE, TEAL, DEEP], dark = ['#0b1720', '#1c3a48', LAST, '#6a6a5c'], her = w.waif, low = (1 - her.up) * TALL, there = her.up > .4; // what she cries comes from where her head is by now, and from nowhere once that is under
    if (name === 'obell') { if (there) v.howl(her.x, TOP - 176 + low, 4, 'sea', 22); return; }
    if (name === 'oiron') { for (let k = 0; k < 4; k++) this.ripple(her.x, TOP - BEHIND, 90 + k * 40, 50 + k * 10); v.spray(her.x, TOP - 20, 60, sea, 0, TOP); return; }
    if (name === 'ostorm') { if (there) v.howl(her.x, TOP - 210 + low, 4, 'storm', 18); return; }
    if (name === 'ocry' && w.child) { if (there) v.howl(her.x, TOP - 170 + low, 4, her.known ? 'iron' : 'sea', 16); return; }
    const a = w.actors.find(q => Math.abs(q.x - x) < .01 && w.now(q).cue?.includes(name)); if (!a) return; const y = TOP + a.z, ahead = (n: number) => a.x + a.face * n;
    if (name === 'orise') { v.spray(a.x, y, 60, sea, 0, y); v.flares.add('crown', a.x, y + 1, 3, 'sea'); this.ripple(a.x, y, 90, 50); }
    if (name === 'oslam') { const p = a.move === 'knock' ? a.x : ahead(24); v.spray(p, y, 80, sea, 0, y); v.flares.add('crown', p, y + 2, 4, 'sea'); for (const r of [80, 130, 180]) this.ripple(p, y, r, 40 + r * .2); }
    if (name === 'osweep') v.spray(ahead(20), y - 8, 40, sea, a.face * 5, y); if (name === 'osink') { v.spray(a.x, y, 24, sea, 0, y); this.ripple(a.x, y, 70, 60); } if (name === 'ohurt') v.spray(a.x, y - 50, 26, dark, -a.face, y);
    if (name === 'nburst') { v.spray(a.x, y, 54, sea, a.face * 2, y); this.ripple(a.x, y, 80, 44); v.flares.add('crown', a.x, y + 1, 2, 'sea'); } if (name === 'nbite') v.flares.add('hit', ahead(20), y - 26, 2, 'cold', a.face); if (name === 'nslap' || name === 'nback') { v.spray(a.x, y, 26, sea, 0, y); this.ripple(a.x, y, 60, 46); }
    if (name === 'irise' || name === 'idie') { v.spray(a.x, y, 30, sea, 0, y); this.ripple(a.x, y, 56, 60); } if (name === 'ihurt') v.spray(a.x, y - 30, 16, dark, -a.face, y); if (name === 'wade') { v.spray(ahead(6), y, 9, sea, a.face, y); this.ripple(a.x, y, 34, 50); }
    if (name === 'swordlost') { v.spray(ahead(-54), y, 16, sea, 0, y); this.ripple(ahead(-54), y, 60, 60); }
    if (name === 'asmash') { const his = a.who === 'hero', p = ahead(his ? 45 : 56); v.spray(p, y - 2, 70, onWater(w.place) ? sea : his ? ['#ec6252', '#c6262a', '#f8b0a0', '#746a72'] : ['#fff4cf', '#ffc65c', '#8a93a3', '#5b6478'], 0, y); if (onWater(w.place)) v.flares.add('crown', p, y + 2, 4, 'sea'); else if (his) { v.dust(p, y, 14); v.kick(p, y, 1.2); v.kick(p, y, -1.2); } else { v.flares.add('land', p, y + 2, 4, v.dirt); v.flares.add('clash', p, y - 4, 3, 'iron'); }; this.ripple(p, y, 110, 50); }
  }
}
