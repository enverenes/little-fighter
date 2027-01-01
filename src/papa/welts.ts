// What a blow does to whoever it goes into, as far as one can see it; the rules know nothing of it. For two pictures there is nothing of them but light and lines, and then the light runs together into the cut, as if it drained away there.
// On somebody large the cut itself stays, on the way the blade went over the body: it goes along with every move of it, gapes, and closes again from both ends. And what is inside flies the way the blade goes.
import { INSIDE, type Inside } from './gore';
import { grain } from './ink';
import { isSmall } from './moves';
import { type Dot, type Skin, solid, Spot } from './skins';
import type { View } from './view';
import type { Actor, Beat, World } from './world';

/** For so many ticks all of them is light, and then only what lies this near to the cut, one number for each tick. On somebody of his own size it is half as much. */
const WHOLE = 2, NEAR = [15, 8, 4, 2] as const;
/** The light, the half light and the lines, and how much of a drawing is each of the two darker ones. Where the light ends it is one step darker for so many dots. */
const BLEACHED = ['#fbfff4', '#b4c3c6', '#3c4a58'] as const, DARK = .16, DIM = .46, ENDS = 2;
/** After the light the body doesn't have its own colours back at once. It cools, as iron does: pale first, then deep, and each time in flat tones, in its light, its half light and its lines; for so many ticks each, and on somebody large for half as long. */
const COOLS: Readonly<Record<'steel' | 'fire' | 'deep', readonly (readonly [ticks: number, ...tones: string[]])[]>> = { steel: [[3, '#f4c4b8', '#c0766c', '#43232a'], [5, '#d23a34', '#8c1d24', '#2b0b13']], fire: [[3, '#ffe39a', '#f0a23a', '#5a2414'], [5, '#e8641e', '#96330f', '#2e0f0a']], /* what the sea does to them, without his blade */ deep: [[2, '#c8f6ee', '#5cb2b8', '#1a4c5e'], [3, '#2f95a8', '#15586e', '#08222e']] };
/** What the deep does to somebody it has taken in: his half light and his lines are its own. */
const SOAKED = ['#1d5566', '#04111f'] as const;
/** Somebody as large as a house doesn't glow all over: only so many dots around the cut, fewer with each tick. */
const AROUND = [38, 31, 23, 14] as const;
const LASTS = COOLS.steel.reduce((n, c) => n + c[0], 0);
/** A light of his blade turns around a point so far above his feet. Where it is this bright it is the blade itself. */
const TURNS = -26, BRIGHT = 150;
/** What he holds or has thrown as far ahead as this reaches them by itself, without any light. */
const THROWN = 40;
/** Whoever stands closer than the edge reaches is cut by what lies farther in. */
const INWARD = [1, .88, .76, .64, .52] as const;
/** For so many ticks after it has landed a blow is still going through him; so long the cut is hot, so long it gapes, and then it closes. */
const GOES = 9, HOT = 12, GAPES = 22, CLOSES = 46;
/** What glows in a cut in somebody with a fire inside, until it has gone out. */
const EMBERS = ['#fff0b4', '#ffc65a', '#f08a2c', '#c4501e', '#7d2c18', '#3f1a14', '#22100e'] as const;
/** Which way each of his blows leaves the wound: 0 is ahead of him, a quarter of a circle less is up. */
const WAYS: Readonly<Record<string, number>> = { cut1: -1.2, cut2: .3, cut3: -.2, cut4: -.6, cut0: .05, cut5: .05, cut7: -.2, cut8: -.2, cut9: .1, dive2: -.2, haul4: -.6, haul5: -.15, ends1: -1.3, ends2: -1.25, ends3: -1.5, haul6: -.15, haul7: -.15, cut6: -1.25, slam: -.6, dash: .1, dive: -1.35, plunge: -1.5, crash: -1.5, quick1: .35, quick2: -1.25, quick3: -2.8, quick4: .1, skim: -.5, air1: -.15, air2: -.9, air3: -1.3, air4: -.5, air5: .1, airup: -1.25, stab: -1.15, haul1: -.35, haul2: -.15, haul3: -.6, haulup: -1.3, heave: -1.35, quake: -1.3 };

/** How far from the cut everything is, in thirds of a dot, for a drawing and some of the air around it. */
interface Reach { readonly w: number; readonly h: number; readonly d: Uint16Array }
const AIR = 24;
interface Welt {
  t: number; flash: number; /** The sea has struck them, and not he. */ cold?: boolean; readonly big: boolean; /** For how long the blade is still going through. */ goes: number;
  /** The way of the blade, dot by dot in the drawing in which it was seen, and where that is in all the others. */ spot: Spot; dots: readonly Dot[]; reach: Reach | null; /** Whether anything of it stays. */ readonly stays: boolean; readonly of: Inside; readonly seed: number;
  /** Where that is just now, beside and above their feet, and which way they were struck. */ place: Dot; readonly dir: number;
}
/** Where a blow has gone in, on the picture; whether into somebody large; and which way it goes on. */
export interface Struck { x: number; y: number; big: boolean; way: number; /** How far up their body, 0 to 1. */ high: number }

export class Welts {
  private readonly all = new Map<number, Welt>(); private readonly rims = new Map<string, readonly Dot[]>(); private readonly pale = new Map<string, Uint8Array>();
  private readonly pen = document.createElement('canvas').getContext('2d')!; private sheet: ImageData | null = null;
  constructor(private v: View) {}
  fresh() { this.all.clear(); this.pale.clear(); }

  /** The outer edge of a light, dot by dot around him: where the point of the blade has been. Crumbs beside it don't count. */
  private rim(pic: string): readonly Dot[] {
    const old = this.rims.get(pic); if (old) return old; const f = this.v.frames.glow[pic], l: Dot[] = []; this.rims.set(pic, l);
    if (!f) { const s = this.v.skins.get('hero', pic); if (s) for (let c = s.w - 1; c > s.ax + THROWN && !l.length; c--) for (let r = 0; r < s.h && !l.length; r++) if (solid(s, c, r)) l.push([c - s.ax, r - s.ay]); return l; }
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!; c.width = f[2]; c.height = f[3]; g.drawImage(this.v.img.glow, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); const p = new Uint32Array(g.getImageData(0, 0, f[2], f[3]).data.buffer), far: [number, number, number][] = [];
    for (let y = 0; y < f[3]; y++) for (let x = 0; x < f[2]; x++) { const q = p[y * f[2] + x]; if (q >>> 24 < 128 || (q >> 16 & 255) < BRIGHT) continue; const u = x - f[4], v = y - f[5], a = Math.floor((Math.atan2(v - TURNS, u) + Math.PI) * 28.6), d = Math.hypot(u, v - TURNS); if (!far[a] || far[a][0] < d) far[a] = [d, u, v]; }
    let run: Dot[] = []; const ends = () => { if (run.length > 7) l.push(...run); run = []; }; for (const q of far) { if (!q) continue; const b = run[run.length - 1]; if (b && Math.hypot(b[0] - q[1], b[1] - q[2]) > 7) ends(); run.push([q[1], q[2]]); } ends();
    if (!l.length) for (let x = Math.max(0, f[4]); x < f[2]; x++) { let n = 0, sum = 0; for (let y = 0; y < f[3]; y++) { const q = p[y * f[2] + x]; if (q >>> 24 > 127 && (q >> 16 & 255) >= BRIGHT) { n++; sum += y; } } if (n) l.push([x - f[4], Math.round(sum / n) - f[5]]); } // a thrust: all of it is one line
    return l;
  }
  /** Which dots of somebody the blade goes over in this drawing of him. */
  private lies(h: Actor, pic: string, b: Actor, shown: string): Dot[] {
    const v = this.v, rim = this.rim(pic), s = v.skins.get(b.who, shown); if (!rim.length || !s) return []; const flip = v.flipped(b.who, b.face), up = h.z - h.y - b.z + b.y, ahead = Math.sign(b.x - h.x) === h.face && Math.abs(b.x - h.x) > 14, off = v.drift.off(b); let most: Dot[] = [];
    for (const k of INWARD) {
      const l: Dot[] = []; for (const [u, q] of rim) { if (ahead && u < 0) continue; const x = Math.round(u * k), dx = Math.floor(h.x + (h.face > 0 ? x : -x - 1) - b.x - off + .5), c = flip ? s.ax - 1 - dx : s.ax + dx, r = Math.round((q - TURNS) * k + TURNS + up) + s.ay; if (solid(s, c, r)) l.push([c, r]); }
      if (l.length > most.length) most = l; if (most.length > 7) break;
    } return most;
  }
  /** The dot of somebody nearest to a place beside and above their feet. */
  private touches(s: Skin, c: number, r: number): Dot {
    for (let d = 0; d < 40; d++) for (let k = -d; k <= d; k++) for (const [u, v] of [[k, -d], [k, d], [-d, k], [d, k]]) if (solid(s, c + u, r + v)) return [c + u, r + v]; return [c, r];
  }
  private welt(b: Actor, shown: string, dots: readonly Dot[], stays: boolean, goes: number, of: Inside, dir: number): Welt { const at = dots[dots.length >> 1]; return { t: 0, flash: b.flash, big: !isSmall(b.who), goes, spot: new Spot(this.v.skins, b.who, shown, at), dots, reach: null, stays, of, seed: Math.random() * 90, place: this.beside(b, shown, at), dir }; }
  /** A dot of one of their drawings, counted from their feet as they stand on the picture. */
  private beside(b: Actor, shown: string, [c, r]: Dot): Dot { const s = this.v.skins.get(b.who, shown); return s ? [this.v.flipped(b.who, b.face) ? s.ax - 1 - c : c - s.ax, r - s.ay] : [0, 0]; }
  /** Where somebody bleeds and which way, as long as the last wound is open. */
  where(a: Actor): { x: number; y: number; dir: number } | null { const q = this.all.get(a.id); return q && q.t < GAPES ? { x: a.x + this.v.drift.off(a) + q.place[0] + .5, y: 262 + a.z - a.y + q.place[1], dir: q.dir } : null; }

  /** Somebody is struck by him, says the beat. The rules only know about where; here it is seen. */
  lands(w: World, q: Extract<Beat, { k: 'spark' }>): Struck {
    const v = this.v, h = w.hero, b = w.actors.find(a => a !== h && a.flash >= 4 && a.z === q.z && Math.abs(a.x - q.dir * w.half(a) * .6 - q.x) < .51), y = 262 + q.z - q.y, way = WAYS[h.move] ?? -.5, shown = b && v.shows(b, w), s = b && v.skins.get(b.who, shown!); if (!b || !s) return { x: q.x, y, big: false, way, high: .5 };
    const big = !isSmall(b.who) && !/^(echo|twin|child|ram)$/.test(b.who), flip = v.flipped(b.who, b.face), l = w.now(h).hit ? this.lies(h, w.now(h).pic, b, shown!) : []; if (!l.length) { // it doesn't reach them in this drawing: then where they are nearest to its point, or where the rules say
      const tip = this.rim(w.now(h).pic).reduce<Dot | null>((m, d) => !m || d[0] > m[0] ? d : m, null), dx = tip ? Math.round(h.x + tip[0] * h.face - b.x - v.drift.off(b)) : Math.round(q.x - b.x), up = tip ? h.y - h.z + b.z - b.y - tip[1] : q.y - b.y; l.push(this.touches(s, flip ? s.ax - 1 - dx : s.ax + dx, s.ay - Math.round(up)));
    }
    const [c, r] = l[l.length >> 1]; this.all.set(b.id, this.welt(b, shown!, l, big && l.length > 3, big ? GOES : 0, q.kind === 'fire' || b.who === 'stoker' ? 'fire' : 'sea', q.dir || h.face)); return { x: b.x + v.drift.off(b) + (flip ? s.ax - 1 - c : c - s.ax) + .5, y: 262 + b.z - b.y + r - s.ay, big, way, high: 1 - r / s.ay };
  }
  /** Something has gone into somebody at just this dot. */
  pricks(b: Actor, shown: string, at: Dot, dir: number) { this.all.set(b.id, this.welt(b, shown, [at], false, 0, 'sea', dir)); }

  tick(w: World) {
    const h = w.hero, v = this.v;
    for (const a of w.actors) {
      const q = this.all.get(a.id), s = a !== h && a.flash > 3 && a.flash > (q?.flash ?? 0) && (!q || q.t > 1) ? v.skins.get(a.who, v.shows(a, w)) : null; if (s) { this.all.set(a.id, this.welt(a, v.shows(a, w), [this.touches(s, s.ax, s.ay - Math.round(w.tall(a) * .55))], false, 0, 'sea', h.face)); if (w.lent.wet(w, a)) this.all.get(a.id)!.cold = true; continue; }
      if (!q) continue; q.flash = a.flash; if (q.goes > 0 && h.freeze <= 0) { q.goes--; this.on(h, a, q, w); }
      if (++q.t > (q.stays ? CLOSES : WHOLE + LASTS)) { this.all.delete(a.id); continue; } if (q.t < GAPES) { const pic = v.shows(a, w); q.place = this.beside(a, pic, q.spot.near(pic)); }
    }
    for (const id of this.all.keys()) if (!w.actors.some(a => a.id === id)) this.all.delete(id);
  }
  /** The blade goes on through them, and what is inside goes with it. */
  private on(h: Actor, a: Actor, q: Welt, w: World) {
    const v = this.v, shown = v.shows(a, w), s = v.skins.get(a.who, shown), l = this.lies(h, v.shows(h, w), a, shown); if (!s || l.length <= q.dots.length || l.length < 4) return; const flip = v.flipped(a.who, a.face), x = (c: number) => a.x + v.drift.off(a) + (flip ? s.ax - 1 - c : c - s.ax) + .5, y = (r: number) => 262 + a.z - a.y + r - s.ay;
    const at = q.spot.in(shown), far = ([c, r]: Dot) => at ? Math.hypot(c - at[0], r - at[1]) : 0, first = l[0], last = l[l.length - 1], [to, from] = far(first) > far(last) ? [first, l[Math.min(l.length - 1, 6)]] : [last, l[Math.max(0, l.length - 7)]];
    v.gore.spurt(q.of, x(to[0]), y(to[1]), 262 + a.z, h.face, Math.atan2(to[1] - from[1], (x(to[0]) - x(from[0])) * h.face), 0); q.spot = new Spot(v.skins, a.who, shown, l[l.length >> 1]); q.dots = l; q.reach = null;
  }

  /** A drawing with too much light on it: what is bright has gone white, and only the lines are left. For each dot 1, 2 or 3, and 0 where there is nothing. */
  private bleached(a: Actor, pic: string, s: Skin): Uint8Array {
    const key = a.who + pic, old = this.pale.get(key); if (old) return old; const p = s.px, l = new Uint8Array(p.length), n = new Uint32Array(256), of = (q: number) => ((q & 255) * 3 + (q >> 8 & 255) * 6 + (q >> 16 & 255)) / 10 | 0; let all = 0; for (const q of p) if (q >>> 24 > 127) { n[of(q)]++; all++; }
    let dark = 0, dim = 0, sum = 0; for (let i = 0; i < 256; i++) { sum += n[i]; if (sum < all * DARK) dark = i; if (sum < all * DIM) dim = i; } for (let i = 0; i < p.length; i++) if (p[i] >>> 24 > 127) { const o = of(p[i]); l[i] = o <= dark ? 3 : o <= dim ? 2 : 1; }
    if (this.pale.size > 60) this.pale.delete(this.pale.keys().next().value!); this.pale.set(key, l); return l;
  }
  private reaches(q: Welt, s: Skin): Reach {
    const w = s.w + AIR * 2, h = s.h + AIR * 2, d = new Uint16Array(w * h).fill(9999); for (const [c, r] of q.dots) d[(r + AIR) * w + c + AIR] = 0;
    for (let y = 1; y < h; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) d[i] = Math.min(d[i], d[i - 1] + 3, d[i - w] + 3, d[i - w - 1] + 4, d[i - w + 1] + 4);
    for (let y = h - 2; y >= 0; y--) for (let x = w - 2, i = y * w + w - 2; x > 0; x--, i--) d[i] = Math.min(d[i], d[i + 1] + 3, d[i + w] + 3, d[i + w + 1] + 4, d[i + w - 1] + 4);
    return q.reach = { w, h, d };
  }
  /** What they are painted in so many ticks after the light, or nothing once they have cooled down. */
  private cools(q: Welt, t: number): readonly string[] | null { let n = q.big ? t * 2 : t; for (const [ticks, ...tones] of COOLS[q.cold ? 'deep' : q.of === 'fire' ? 'fire' : 'steel']) { if (n < ticks) return tones; n -= ticks; } return null; }
  /** Whoever is under water has its colours wherever no light falls on him. */
  soaks(a: Actor, pic: string, x: number, y: number) {
    const v = this.v, s = v.skins.get(a.who, pic); if (!s) return; const out = this.clean(s), wide = this.pen.canvas.width, l = this.bleached(a, pic, s), tone = [0, 0, ...SOAKED.map(b => v.ink.color(b))]; for (let r = 0, i = 0; r < s.h; r++) for (let k = r * wide, n = 0; n < s.w; n++) out[k++] = tone[l[i++]]; this.lays(a, s, x, y);
  }
  private clean(s: Skin) { const g = this.pen, c = g.canvas; if (!this.sheet || c.width < s.w || c.height < s.h) { c.width = Math.max(c.width, s.w); c.height = Math.max(c.height, s.h); this.sheet = g.createImageData(c.width, c.height); } return new Uint32Array(this.sheet.data.buffer); }
  private lays(a: Actor, s: Skin, x: number, y: number) { const v = this.v, p = v.g; this.pen.putImageData(this.sheet!, 0, 0, 0, 0, s.w, s.h); p.save(); p.imageSmoothingEnabled = false; p.translate(x, y); if (v.flipped(a.who, a.face)) p.scale(-1, 1); p.drawImage(this.pen.canvas, 0, 0, s.w, s.h, -s.ax, -s.ay, s.w, s.h); p.restore(); }
  /** The light on somebody whose feet are painted at x, y. */
  light(a: Actor, pic: string, x: number, y: number) {
    const q = this.all.get(a.id), t = q ? q.t - WHOLE : 99, v = this.v; if (!q || t >= LASTS || a.move === 'dying' && a.freeze <= 0 && t >= 0) return; const s = v.skins.get(a.who, pic); if (!s) return;
    const out = this.clean(s), wide = this.pen.canvas.width, l = this.bleached(a, pic, s), tone = [0, ...BLEACHED.map(b => v.ink.color(b)), 0], from = q.spot.at, cool = t < 0 ? null : this.cools(q, t), under = cool ? [0, ...cool.map(b => v.ink.color(b))] : [0, 0, 0, 0]; if (t >= NEAR.length && !cool) return;
    if (t < 0) for (let r = 0, i = 0; r < s.h; r++) for (let k = r * wide, n = 0; n < s.w; n++) out[k++] = tone[l[i++]];
    else {
      const at = q.spot.near(pic), was = v.skins.get(a.who, q.spot.pic); if (!was) return; const f = q.reach ?? this.reaches(q, was), dc = AIR - at[0] + from[0], dr = AIR - at[1] + from[1], R = (NEAR[t] ?? -99) * (q.big ? 1 : .5) * 3;
      for (let r = 0, i = 0; r < s.h; r++) for (let k = r * wide, n = 0; n < s.w; n++, i++) { const u = n + dc, o = r + dr, d = l[i] && u >= 0 && o >= 0 && u < f.w && o < f.h ? f.d[o * f.w + u] : 9999; const warm = !q.big || d < (AROUND[t] ?? 0) * 3 * (.55 + grain(n * .11 + q.seed, r * .11) * .9); if (d > R * 1.5 + 9) { out[k++] = warm ? under[l[i]] : 0; continue; } const e = R * (.5 + grain(n * .13 + q.seed, r * .13 + t * 5)) - d; out[k++] = e > ENDS * 3 ? tone[l[i]] : e > 0 && l[i] < 3 ? tone[l[i] + 1] : warm ? under[l[i]] : 0; }
    }
    this.lays(a, s, x, y);
  }
  /** The cut itself, on the body it is in: a tear, not a line. It runs along the way of the blade, but leaves it by a dot here and there, hangs together by a thread now and then, gapes most in the middle and runs out thin at both ends. */
  over(a: Actor, w: World, x: number, y: number) {
    const q = this.all.get(a.id); if (!q?.stays) return; const v = this.v, i = v.ink, { spot, dots, of, seed } = q, pic = v.shows(a, w), s = v.skins.get(a.who, pic), at = s && spot.in(pic); if (!s || !at) return;
    const n = dots.length, [dc, dr] = [at[0] - spot.at[0], at[1] - spot.at[1]], flip = v.flipped(a.who, a.face), tone = (t: number) => of === 'sea' ? i.seen(INSIDE.sea[t]) : i.color(INSIDE[of][t]), shut = Math.max(0, (q.t - GAPES) / (CLOSES - GAPES)), burns = of === 'fire', cold = Math.max(0, (q.t - HOT) / (CLOSES - HOT)) * (EMBERS.length - 2);
    const put = (c: number, r: number, color: number) => { if (solid(s, c, r)) i.dot(x + (flip ? s.ax - 1 - c : c - s.ax), y - s.ay + r, color); }, ember = (k: number) => i.color(EMBERS[Math.max(0, Math.min(EMBERS.length - 1, Math.round(k)))]);
    let was: Dot | null = null; dots.forEach(([c0, r0], k) => { // from one dot of it to the next, so that nothing is missing in between
      const off = Math.abs(k - (n - 1) / 2) / (n / 2); if (off > 1 - shut) { was = null; return; } const a0 = dots[Math.max(0, k - 3)], a1 = dots[Math.min(n - 1, k + 3)], tx = a1[0] - a0[0], ty = a1[1] - a0[1], across: Dot = Math.abs(ty) > Math.abs(tx) ? [1, 0] : [0, 1], rag = Math.round((grain(Math.floor(k / 4) * 1.7 + seed, 3.1) - .5) * 2.6);
      const c = c0 + dc + across[0] * rag, r = r0 + dr + across[1] * rag, b: Dot = was ?? [c, r], m = Math.max(1, Math.abs(c - b[0]), Math.abs(r - b[1])); was = [c, r]; if (m > 9) return; if (q.t >= HOT && off > .2 && grain(Math.floor(k / 3) * 2.3 + seed, 9.7) > .8) return;
      const gap = off < .3 && q.t < GAPES + 8 ? 2 : off < .78 ? 1 : 0; for (let j = 1; j <= m; j++) {
        const cc = Math.round(b[0] + (c - b[0]) * j / m), rr = Math.round(b[1] + (r - b[1]) * j / m), [u, o] = across, own = grain(cc * .5 + seed, rr * .4);
        if (q.t < HOT) { put(cc, rr, i.color('#fbfff4')); if (gap) put(cc + u, rr + o, tone(1)); continue; }
        if (burns) { const heat = cold + off * 1.6 + own * 1.2; put(cc, rr, ember(heat)); if (gap) { put(cc + u, rr + o, ember(heat + (gap > 1 ? 0 : 1))); put(cc - u, rr - o, ember(heat + 2.4)); } if (gap > 1) put(cc + u * 2, rr + o * 2, ember(heat + 2)); continue; }
        put(cc, rr, i.color('#0b1218')); if (gap > 1) put(cc + u, rr + o, i.color('#0b1218')); put(cc + u * (gap + (gap ? 0 : 1)), rr + o * (gap + (gap ? 0 : 1)), tone(own > .62 ? 1 : 3)); if (gap > 1 && own > .45) put(cc - u, rr - o, tone(3));
      }
    });
    i.flush(v.g);
  }
}
