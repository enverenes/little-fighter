// What the open sea looks like: the mirror one walks on, what lies under it, and the last one, who stands behind the street up to her waist in it.
// The rules are in mirror.ts and waif.ts, the pictures of the others in tide.ts.
import { FINE, grain, patch, TONES } from './ink';
import { FINER, way } from './flow';
import { KNEES, type Dead } from './keeper';
import { sunken } from './mirror';
import type { View } from './view';
import { SKIES, WADE } from './turned';
import { BESIDE, WAY, type Body } from './waif';
import { STREET, type Actor, type Place, type World } from './world';

const TOP = STREET.top, W = 640, H = 360, half = (v: number) => Math.round(v * FINE) / FINE, [WHITE, PALE, TEAL, DEEP, LAST] = TONES.sea;
export const onWater = (p: Place) => p === 'sea' || p === 'deep';
/** Which pictures show what she does: where there is more than one, one goes over into the next, again and again. `stay` and `fade` in ticks. */
const POSE: Record<Body, { pics: readonly string[]; stay: number; fade: number }> = {
  calm: { pics: ['ga0', 'ga1', 'ga0', 'ga1', 'ga0', 'ga2'], stay: 96, fade: 46 }, look: { pics: ['ga3'], stay: 99, fade: 20 }, lift: { pics: ['ga4', 'ga1'], stay: 50, fade: 16 }, scream: { pics: ['ga5', 'ga4'], stay: 70, fade: 9 }, reach: { pics: ['ga6'], stay: 99, fade: 14 }, deep: { pics: ['ga7'], stay: 99, fade: 18 },
  pain: { pics: ['gb0'], stay: 99, fade: 5 }, fallen: { pics: ['gb1'], stay: 99, fade: 22 }, rise: { pics: ['gb2'], stay: 99, fade: 34 }, press: { pics: ['gb3'], stay: 99, fade: 16 }, sing: { pics: ['gb4'], stay: 99, fade: 26 }, cry: { pics: ['gb6'], stay: 99, fade: 20 }, open: { pics: ['gb7'], stay: 99, fade: 80 },
  sleeps: { pics: ['gb8', 'gb12'], stay: 74, fade: 80 }, woken: { pics: ['gb9'], stay: 99, fade: 1 }, dims: { pics: ['gb11'], stay: 99, fade: 1 }, dark: { pics: ['gb10'], stay: 99, fade: 1 },
};
/** In these her chest is open: there is light in it, or somebody. */
const TORN = new Set(['gb7', 'gb8', 'gb9', 'gb10', 'gb11', 'gb12']);
/** Bent down she is somewhere else than standing up. On the way there one sees this picture. */
const LOW = new Set(['ga7', 'gb1']), HALF = 'gb2', QUICK = 7;
/** She was filmed as she breathes: so many ticks every drawing of it is seen. If something hurts her or she screams, she doesn't breathe out first (whatever takes no more than `SUDDEN` ticks). */
const EACH = 4, SUDDEN = 9;
/** Where her chest opens, in units above her point: its middle, half its height, half its width. Up to `wide` of the time it grows in `steps` drawings over the picture before, then the open one stands there alone. */
const CHEST = { up: 104, long: 67, half: 31, wide: .86, steps: 15 } as const;
/** Her pictures are so high, in units, how far their point lies below them, and how far behind the street she stands. */
const TALL = 262, FOOT = 11.5, BEHIND = 5;
/** What the light of the morning leaves on the water, near and far. */
const SHEEN: Record<'sea' | 'deep', readonly string[]> = { sea: ['#4e5e7a', '#2b456c', '#7d9cc2', '#c9a86a'], deep: ['#3f425d', '#2a2f54', '#7a7995', '#d58f78'] };
/** The evening in the water: how clear it is, and how thick the strips are. The painting is the shore of the first evening, upside down. */
const EVENING = { clear: .9, strip: 2 } as const;
/** How much light there is in it, as long as somebody is asleep in there. */
const EMBER: Partial<Record<Body, number>> = { sleeps: .6, woken: .74, dims: .3 };
/** How deep those stand in the water who come up out of it, and how tall the tallest of them is, in units. */
const DROWNED = { low: 5, tall: 112 } as const;
/** How deep the boat lies, how high in it he sits, and where his oar goes in on each of the two pictures. */
const BOAT = { low: 6, seat: 8, oar: { bb11: 30, bb12: 14 } as Record<string, number> } as const;
/** What still drifts there: how far along the street, how far down, how long, and which way it lies. */
const PLANKS: Record<'sea' | 'deep', readonly (readonly [x: number, z: number, long: number])[]> = { sea: [[214, 62, 24], [520, 6, 15], [742, 70, 31], [905, 30, 12], [1188, 8, 22], [1330, 66, 16], [1690, 14, 27], [1860, 58, 13], [2060, 72, 30], [2330, 10, 18], [2510, 50, 21]], deep: [[120, 66, 20], [1010, 70, 17], [1290, 12, 25], [1560, 68, 22], [1740, 8, 14], [1985, 71, 29], [2210, 10, 19], [2480, 64, 16], [2730, 6, 27], [3010, 69, 21]] };
/** What falls off him on his way home, heap after heap: what it is, how far beside him it hung, and how high. */
const SHED: readonly (readonly (readonly [name: string, dx: number, up: number])[])[] = [[['anchor', -40, 150], ['hook', 34, 128], ['cuffs', 4, 172]], [['boat', -26, 112], ['skiff', 40, 84]], [['hook', -40, 88], ['anchor', 34, 96], ['shackles', 2, 118], ['hook', 52, 60]], [['lamp', -26, 74], ['lamp', 30, 88], ['lamp', 4, 58], ['lamp', 50, 48]]];
interface Falls { name: string; x: number; y: number; vy: number; wait: number }
interface Ripple { x: number; y: number; age: number; r: number; life: number; seed: number }

/** Where the blade goes down in front of him, how often a ring leaves it, and how far the first one runs and each one after it. */
const LOWERS = { at: 22, every: 13, r: 26, more: 1.1 } as const;

export class Brine {
  private ripples: Ripple[] = []; private falls: Falls[] = []; /** There is evening light in the water. */ private gold = false; private last = new Map<number, number>(); private wake = 0; private pic = 'ga0'; /** How far she has breathed in, and whether she is breathing out again. */ private breath = 0; private outward = false; private from = 'ga0'; private fade = 1; private speed = 1; private side: 1 | -1 = -1; private was: 1 | -1 = -1;
  constructor(private v: View) {}
  fresh() { this.ripples = []; this.falls = []; this.last.clear(); this.pic = this.from = 'ga0'; this.fade = 1; this.breath = 0; this.side = this.was = -1; }
  ripple(x: number, y: number, r: number, life = 46) { this.ripples.push({ x, y, age: 0, r, life, seed: Math.random() * 60 }); }

  tick(w: World) {
    const t = this.v.time; this.ripples = this.ripples.filter(r => ++r.age < r.life); if (!onWater(w.place)) return; this.gold = w.warm > .5; this.drops();
    if (w.lad && !w.lad.away) { const a = w.lad.a, was = this.last.get(a.id) ?? -99; if (Math.abs(a.x - was) > 13) { this.last.set(a.id, a.x); this.ripple(a.x - a.face * 30, TOP + a.z + 3, 40, 60); } else if (t % 96 === 0) this.ripple(a.x, TOP + a.z + 3, 60, 80); } if (w.waif.small && t % 74 === 0) this.ripple(w.waif.small.x, TOP + w.waif.small.z, 26, 70);
    for (const a of w.actors) { // everybody leaves rings where he walks, and small ones where he stands
      if (a.y > 4 || w.now(a).gone) continue; const was = this.last.get(a.id) ?? -99; if (Math.abs(a.x - was) > 19) { this.last.set(a.id, a.x); this.ripple(a.x, TOP + a.z, sunken(a) ? 20 : a.who === 'child' ? 46 : 25); } else if ((t + a.id * 23) % 84 === 0) this.ripple(a.x, TOP + a.z, a.who === 'child' ? 50 : 17, 64);
    }
    const m = w.turned?.man; if (m && (w.turned!.below.hugs || w.turned!.homewards) && t % 5 === 0) this.v.bit(m.x + (Math.random() - .3) * 70, TOP + m.z - Math.random() * 8, (Math.random() - .5) * .25, -.3 - Math.random() * .35, 150, ['#ffe2a8', '#ffc27a', '#fff6d8'][t % 3], -.001); // whoever has come home gives off light
    const s = w.waif; if (!w.child) return; if (s.sinks && s.up > 0 && t % 5 === 0) { this.ripple(s.x + (Math.random() - .5) * 90, TOP - BEHIND, 120 + Math.random() * 90, 80); this.v.spray(s.x + (Math.random() - .5) * 120, TOP - 6, 5, [WHITE, PALE, TEAL], 0, TOP); } if (s.up > 0 && (t % 58 === 0 || Math.abs(s.x - this.wake) > 26)) { this.ripple(s.x + (s.x - this.wake), TOP - BEHIND, 150, 120); this.wake = s.x; } if (s.rising > 0 && s.up < 1 && t % 9 === 0) this.ripple(s.x, TOP - BEHIND, 190, 70);
    const h = w.hero; if (h.move === 'lays' && s.laid > 0 && !w.scene && s.laid % LOWERS.every === 1) this.ripple(h.x + h.face * LOWERS.at, TOP + h.z + 2, LOWERS.r + s.laid * LOWERS.more, 44 + s.laid * .5); // the longer the blade goes down, the farther its rings run
    const p = POSE[s.body], at = p.pics[Math.floor(s.since / p.stay) % p.pics.length]; if (s.sudden) { s.sudden = false; this.pic = this.from = at; this.side = this.was = s.face; this.fade = 1; this.breath = 0; } const leaves = at !== this.pic || s.face !== this.side; if (this.fade < 1) this.fade = Math.min(1, this.fade + this.speed); else if (this.breathes(leaves && p.fade <= SUDDEN, leaves, t)) { /* first she breathes out */ } else if (leaves) { const via = (LOW.has(at) !== LOW.has(this.pic) || s.face !== this.side) && this.pic !== HALF && s.up >= 1; this.from = this.pic; this.was = this.side; this.pic = via ? HALF : at; if (!via) this.side = s.face; this.fade = 0; this.speed = 1 / (via || this.from === HALF && p.fade < 30 ? QUICK : p.fade); }
    if (w.keeper && EMBER[s.body] && t % 6 === 0) this.v.bit(s.x + (Math.random() - .5) * 56, TOP - 14 - Math.random() * 60, (Math.random() - .5) * .3, -.3 - Math.random() * .35, 130, ['#ffe2a8', '#ffc27a', '#fff6d8'][t % 3], -.001); // and sparks go up from him
    if (s.up < 1 && t % 2 === 0) this.v.bit(s.x + (Math.random() - .5) * 150, TOP - BEHIND - Math.random() * TALL * s.up, 0, .6, 40, ['#7fa9b8', '#4d6f80', '#d6fbff'][t % 3], .16); // the sea runs down from her
    if ((s.body === 'open' || s.body === 'sing') && t % 7 === 0) this.v.bit(s.x + (Math.random() - .5) * 70, TOP - 90 - Math.random() * 110, (Math.random() - .5) * .3, -.25 - Math.random() * .3, 130, ['#ffe2a8', '#ffc27a', '#fff6d8'][t % 3], -.001);
  }

  /** That evening, upside down. It has been lying down there all along. */
  evening(w: World, line: number) {
    const warm = w.warm, im = this.v.img['home-deep']; if (warm <= 0 || !im) return; const c = this.v.g, t = this.v.time, was = c.globalAlpha, from = half((w.turned ? w.turned.behind(w.cam) / SKIES.most : w.cam / (w.wide - W)) * (im.width / FINE - W - 8)) + 4, n = EVENING.strip;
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
  /** Everybody he has struck down. They come up out of the sea to their knees and stand there, and when he is with them they go down. Those behind the street are painted before him, those in front of it after him. */
  private drowned(w: World, all: readonly Dead[], near: boolean) {
    const v = this.v, c = v.g; for (const q of all) {
      const x = half(q.x - w.cam), y = TOP + q.z, pic = q.pics[q.down]; if (q.up <= 0 || q.z > 44 !== near || x < -120 || x > W + 120) continue; const k = 1 - (1 - q.up) ** 2, low = Math.round(DROWNED.low + (1 - k) * DROWNED.tall);
      v.shine.mirror(c, 'deep', q.who, pic, x, y, low * .4, v.flipped(q.who, q.face), v.time, 26, .5); c.save(); c.beginPath(); c.rect(x - 130, y - 220, 260, 220); c.clip(); v.standing({ who: q.who, face: q.face } as Actor, pic, x, y + low, 'deep', 1); c.restore(); v.flares.put(c, 'ripple', .8 + (v.time + Math.floor(q.x)) % 40 / 15, x, y, q.pics.length > 2 ? 2 : 1, 'tide');
    }
  }
  /** The boy's boat. He sits in it, and one sees of him what is above its side. */
  skiff(w: World, a: Actor) {
    const v = this.v, c = v.g, i = v.ink, f = v.frames.props.skiff, boat = v.thing('skiff', a.x - w.cam, a.face), t = v.time, x = half(a.x - w.cam), y = half(TOP + a.z + 4 + Math.sin(t / 33) * .8 - Math.sin((w.keeper?.lift ?? 0) * Math.PI) * 9), with1 = w.keeper?.aboard, wd = f[2] / FINE, ht = f[3] / FINE, pic = w.now(a).pic, oar = BOAT.oar[pic]; if (x < -80 || x > W + 80) return;
    const hull = (down: boolean) => { c.save(); c.translate(x, down ? y + ht - BOAT.low : y - ht + BOAT.low); c.scale(a.face, down ? -1 : 1); if (boat) c.drawImage(boat, 1, 1, f[2], f[3], -half(wd / 2), 0, wd, ht); c.restore(); };
    c.save(); c.beginPath(); c.rect(x - 70, y, 140, 34); c.clip(); c.globalAlpha = .34; hull(true); c.restore(); c.globalAlpha = 1;
    c.save(); c.beginPath(); c.rect(x - 90, y - 90, 180, 90); c.clip(); if (with1) v.standing({ who: 'girl', face: -a.face } as Actor, with1, x - a.face * 28, y - BOAT.seat, w.place, 1); v.standing(a, pic, x - a.face * 6, y - BOAT.seat, w.place, 1); hull(false); c.restore();
    if (oar) { const hx = x + a.face * 4, hy = y - 21, ex = x + a.face * oar, ey = y + 3; for (const [d, tone] of [[0, '#7a5c3c'], [1, '#2f2018']] as const) i.line(hx, hy + d, ex, ey + d, i.color(tone)); for (let k = 0; k < 4; k++) i.dot(ex + a.face * (k - 1), ey + 1, i.color(k % 2 ? '#dcecf6' : '#7f9fbe')); }
    for (let n = 0; n < 13; n++) { const turns = (t + n * 11.3) / 62, p = turns % 1, q = grain(n * 4.3 + Math.floor(turns), 3.3) * 2 - 1, l = (4 + grain(n * 2.7, 1.1) * 9) * (1.05 - p); for (let e = 0; e < l; e++) i.dot(x + q * 34 + e, y + 1 + p * 7 + Math.abs(q) * 1.5, i.color(p < .3 ? '#7f9fbe' : p < .65 ? '#46638a' : '#2d4a68')); } i.flush(c);
  }

  /** The water runs past under him, although the painting of it hardly moves: the sun on it belongs to the horizon, not to him. */
  water(w: World, line: number) {
    const c = this.v.g, place = w.place as 'sea' | 'deep', t = this.v.time, cam = w.cam, tones = SHEEN[place], was = c.globalAlpha;
    for (let i = 0; i < 150; i++) {
      const v = grain(i * 5.31, 3.7), y = line + 5 + Math.pow(grain(i * 2.17, i * .73), 1.5) * (H - line - 4), near = Math.min(1, .3 + (y - line) / (TOP - line + 6) * .7), wide = (4 + v * 26) * near, x = ((i * 91.7 - cam * near) % 740 + 740) % 740 - 50, k = grain(t * .017 + i * 3.1, i * 7.7); if (k < .32) continue;
      c.globalAlpha = Math.min(.85, (k - .3) * 1.7); c.fillStyle = tones[Math.abs(x - 320 - (540 - 320) + cam * .2) < 60 && i % 3 === 0 ? 3 : i % 7 === 0 ? 2 : i % 2]; patch(c, x, y, wide, 1); if (i % 3 === 0) patch(c, x + Math.round(wide * .3), y + 1, wide * .4, 1);
    }
    c.globalAlpha = was; for (const [x, z, long] of PLANKS[place]) this.plank(x - cam, TOP + z, long, x);
  }
  private plank(x: number, y: number, long: number, seed: number) {
    if (x < -long - 4 || x > W + 4) return; const i = this.v.ink; for (let k = 0; k < long; k++) { const up = grain(seed, k * .3) > .6 ? 1 : 0; i.dot(x + k, y - 1 - up, i.color(k % 6 < 1 ? '#8a7a5e' : '#5d4d3c')); for (let j = -up; j < 2; j++) i.dot(x + k, y + j, i.color(j < 1 ? '#3d3127' : '#1b171a')); if (grain(k * .5, seed + this.v.time * .03) > .42) i.dot(x + k, y + 2, i.color('#0b1322')); }
  }

  /* ---------- under the figures ---------- */
  under(w: World) {
    const v = this.v, cam = w.cam;
    this.rings(cam, false); if (w.child) this.lurks(w, cam); this.ones(w); if (w.keeper) this.drowned(w, w.keeper.dead, false);
    for (const a of w.actors) if (sunken(a) || a.who === 'lurer' && a.move === 'lunge' && a.step === 0) { const y = TOP + a.z + 5, x = a.x - cam, big = a.move === 'lunge' ? 1 : .75; this.pool(x, y, 34 * big, 9 * big, a.move === 'lunge' ? .75 : .42); v.glimmer(x + a.face * 19, y - 20, 40, .55); v.glimmer(x + a.face * 19, y + 8, 26, .35); }
  }
  /** Those around her lie behind her, all others in front of her. */
  private rings(cam: number, hers: boolean) {
    const { flares, ink } = this.v, tone = this.gold ? 'amber' : 'tide'; for (const r of this.ripples) { if (r.y < TOP !== hers) continue; const k = r.age / r.life; if (r.r < 90) flares.put(this.v.g, 'ripple', k * 6 - .5, r.x - cam, r.y, r.r < 34 ? 1 : 2, tone); else ink.swell(r.x - cam, r.y, r.r * .72, Math.floor(r.age / 4) * 4 / r.life, r.seed, tone); }
    ink.flush(this.v.g);
  }
  /** A dark place under the mirror, in three flat steps. */
  private pool(x: number, y: number, r: number, ry: number, a: number) {
    const c = this.v.g; for (const [part, k] of [[1, .4], [.78, .5], [.5, .7]] as const) { c.fillStyle = `rgba(2,5,14,${a * k})`; const q = r * part, h = ry * part; for (let v = -Math.round(h); v <= h; v++) { const e = Math.round(q * Math.sqrt(Math.max(0, 1 - v * v / (h * h + 1)))); if (e) patch(c, x - e, Math.round(y) + v, e * 2, 1); } }
  }
  /** Her hand, on its way up: five fingers and the palm, always a little larger, and the water that gives way over it. */
  private lurks(w: World, cam: number) {
    const s = w.waif, a = w.child!, k = s.shade, v = this.v, i = v.ink, t = v.time; if (k <= .02 || w.scene && !w.turned && w.keeper?.part !== 'learns') return; const x = a.x - cam, y = TOP + a.z, wild = Math.sin(t / 3) * k * .8;
    if (x < 4 || x > W - 4) { // it comes along the whole street, from out there
      const side = x < 4 ? 1 : -1, edge = side > 0 ? 0 : W; for (let n = 0; n < 60 * k; n++) { const z = grain(n * 3.3, Math.floor(t / 2) * .7) * STREET.depth, far = grain(n * 7.1, t * .21) * 44 * k; i.line(edge + side * far, TOP + z, edge + side * (far + 5 + 12 * k), TOP + z, i.seen(n % 3 ? TEAL : WHITE)); } i.flush(v.g); this.pool(edge, TOP + 37, 60 * k, 40, .7 * k); return;
    }
    const big = .45 + k * .75; this.pool(x, y, 25 * big, 8 * big, .5 + k * .4); for (let f = 0; f < 5; f++) { const q = -2.75 + f * .56 + wild * .05, far = 27 * big; this.pool(x + Math.cos(q) * far, y + Math.sin(q) * far * .34, 9.5 * big, 3.2 * big, .45 + k * .4); }
    // small seas run apart from the place, the nearer she is the faster and the whiter, and at the end the water boils over her knuckles
    for (let n = 0; n < 12 + k * 26; n++) { const long = 34 - k * 16 + grain(n * 2.9, 6.1) * 10, turns = (t + n * 7.3) / long, p = turns % 1, q = grain(n * 5.3 + Math.floor(turns), 1.9) * Math.PI * 2, far = (20 + p * 26) * big, l = (3 + grain(n * 1.7, 2.2) * 6) * (1.1 - p); for (let e = -l / 2; e < l / 2; e++) i.dot(x + Math.cos(q) * far + e, y + Math.sin(q) * far * .32, i.color(p < .22 + k * .2 ? '#dcecf6' : p < .55 ? '#7f9fbe' : '#46638a')); }
    if (k > .6) for (let n = 0; n < (k - .6) * 60; n++) { const long = 13 + grain(n * 3.7, 2.4) * 9, turns = (t + n * 5.1) / long, p = turns % 1, at = grain(n * 2.1 + Math.floor(turns), 7.7) - .5; i.dot(x + at * 58 * big, y + (n % 5 - 2) * 2 - 4 * p * (1 - p) * (5 + 13 * k * grain(n * 1.3, 3.1)), i.color(p < .5 ? '#dcecf6' : '#7f9fbe')); }
    i.flush(v.g);
  }
  /** In a pose that was filmed she breathes in and out as long as she stays; if she wants to leave it, she comes back to where the film began, a drawing a tick. */
  private breathes(sudden: boolean, leaves: boolean, t: number) {
    const drawn = this.v.frames.child, there = (n: number) => `${this.pic}=${n}` in drawn; if (sudden || !there(1)) { this.breath = 0; return false; }
    if (leaves) { this.outward = false; if (this.breath > 0) this.breath--; return this.breath > 0; }
    if (t % EACH === 0) { if (this.breath <= 0) this.outward = false; else if (!there(this.breath + 1)) this.outward = true; this.breath += this.outward ? -1 : 1; } return true;
  }
  /** The drawing she is at: on her way from one pose into the next, never two of her at once. */
  private get shown(): readonly [pic: string, side: 1 | -1] {
    const k = this.fade; if (k >= 1) return [this.breath > 0 ? `${this.pic}=${this.breath}` : this.pic, this.side]; if (TORN.has(this.pic)) return k < CHEST.wide && !TORN.has(this.from) ? [this.from, this.was] : [this.pic, this.side]; if (this.was !== this.side) return k < .5 ? [this.from, this.was] : [this.pic, this.side]; const on = way(this.v.frames.child, this.from, this.pic, FINER), soft = on.length > 7 ? k * k * (3 - 2 * k) : k; return [on.length ? on[Math.min(on.length - 1, Math.floor(soft * on.length))][1] : k < .5 ? this.from : this.pic, this.side];
  }
  /** Her chest opens. A crack with light in it runs up and down, then what she wears is torn aside, drawing after drawing, and threads still hold across it for a while. */
  private tear(x: number, y: number) {
    const k = this.fade; if (!TORN.has(this.pic) || k >= CHEST.wide || TORN.has(this.from)) return; const v = this.v, c = v.g, i = v.ink, s = this.side, n = Math.floor(k / CHEST.wide * CHEST.steps), q = (n + 1) / CHEST.steps, cx = x - 2 * s, wide = Math.pow(Math.max(0, (q - .24) / .76), 1.5), long = Math.min(1, .3 + q * 1.9) * CHEST.long, rows: [number, number, number][] = [];
    for (let e = -Math.floor(long); e <= long; e++) { const u = (e + long) / (2 * long), mid = (grain(e * .11, 4.7) - .5) * 9 * (1 - wide), full = Math.pow(Math.sin(Math.PI * u), .8), hw = full * (.6 + wide * CHEST.half) + (grain(e * .42, n * 3.7) - .35) * 5.2 * full * Math.min(1, wide * 4) * (1 - wide * .7), l = Math.round(cx + mid - hw), r = Math.round(cx + mid + hw + grain(e * .37, n * 5.1) * full * wide * 3); if (r - l >= 1) rows.push([Math.round(y - CHEST.up + e), l, r]); }
    c.save(); c.beginPath(); for (const [ry, l, r] of rows) c.rect(l, ry, r - l, 1); c.clip(); v.grand(this.pic, x, y, s, 1); c.restore();
    for (const [j, [ry, l, r]] of rows.entries()) { const hot = i.color(wide < .12 ? '#fff0c4' : j % 5 ? '#e79a3c' : '#ffd98a'); i.dot(l, ry, hot); i.dot(r - 1, ry, hot); i.dot(l - 1, ry, i.color('#150e10')); i.dot(r, ry, i.color('#150e10')); if (wide < .12) for (let f = l; f < r; f++) i.dot(f, ry, hot); }
    for (let m = 0; m < 11; m++) { const row = rows[Math.floor((.12 + grain(m * 7.3, 1.9) * .74) * rows.length)], snap = .42 + grain(m * 3.1, 8.3) * .5; if (!row || wide < .06) continue; const [ry, l, r] = row, d = (r - l) * .16, tone = i.color(m % 3 ? '#241c1c' : '#4a4032'), sag = (f: number) => ry + Math.round(Math.sin(f * Math.PI) * d + grain(m, f * 6) * .8); if (q < snap) for (let f = 0; f <= 1; f += 1 / Math.max(1, r - l)) i.dot(Math.round(l + f * (r - l)), sag(f), tone); else if (q < snap + .22) for (let f = 0; f < 5 * (1 - (q - snap) / .3); f++) { i.dot(l + Math.round(f * .3), ry + f, tone); i.dot(r - 1 - Math.round(f * .3), ry + f, tone); } }
    i.flush(c);
  }
  /** She herself. */
  behind(w: World) {
    const s = w.waif, v = this.v, c = v.g; if (!w.child) return; this.rings(w.cam, true); if (s.up <= 0) return; const x = s.x - w.cam, y = TOP - BEHIND, low = (1 - s.up) * TALL + Math.round(Math.abs(Math.sin(s.waded / BESIDE.step * Math.PI)) * Math.min(1, Math.abs(s.pace)) * 5); if (x < -140 || x > W + 140) return;
    const [pic, side] = this.shown, jolt = v.jolts.x(w.child); this.pool(x, y + 1, 92, 7, .7);
    if (low < 200) { c.globalAlpha = 1 - w.warm * .85; v.shine.mirror(c, 'deep', 'child', pic, x, y, low * .34, side > 0, v.time, 34); c.globalAlpha = 1; }
    c.save(); c.beginPath(); c.rect(-20, -40, W + 40, y + 40); c.clip(); v.grand(pic, x + jolt * .6, y + low + FOOT, side, 1); this.tear(x + jolt * .6, y + low + FOOT); const left = w.keeper?.stuck; if (left) v.grand('gq0', left.x - w.cam, TOP + KNEES.z + low - (1 - KNEES.up) * TALL, -left.face as 1 | -1, 1); for (const f of this.falls) if (f.wait <= 0) v.props.piece(f.name, f.x - w.cam, f.y); c.restore();
    const i = v.ink, t = v.time; for (let q = -78; q <= 78; q++) { const e = Math.sqrt(1 - (q / 80) ** 2), h = grain(q * .21 + t * .05, t * .03) * (s.sinks ? 11 : 4.4) * e; if (h > 1.5) { const top = Math.round(h * .5) - 1; i.dot(x + q, y - top, i.color(h > 2.8 ? '#dcecf6' : '#7f9fbe')); for (let up = 1; up <= top; up++) i.dot(x + q, y - top + up, i.color(up < 2 ? '#a9c4dc' : '#5f82a6')); if (h > 2.4) i.dot(x + q, y + 1, i.color('#46638a')); } } i.flush(c);
    if (w.keeper) { const on = EMBER[s.body] ?? 0; if (on && TORN.has(this.pic)) { const k = TORN.has(this.from) ? 1 : Math.max(0, (this.fade - .3) / .7), beat = .88 + Math.sin(t / 26) * .12; v.glimmer(x, y + low + FOOT - CHEST.up, 92, on * k * beat); v.glimmer(x, y + 13, 70, on * k * .7 * beat); } return; }
    if (s.body !== 'open' && s.body !== 'sing') return; const open = s.body === 'open', up = 118 - low, on = Math.max(0, Math.min(1, (up + 20) / 80)), glow = (open ? .34 + .28 * this.fade : .34) * (.88 + Math.sin(t / 17) * .12); // the light in her chest goes down with her
    if (on > 0) v.glimmer(x, y - Math.max(up, 0), (open ? 62 + 58 * this.fade : 62) * (.4 + on * .6), glow * on); if (low > 60) v.glimmer(x, y + 12 + low * .06, 84 - low * .22, glow * .8 * Math.min(1, (low - 60) / 60));
  }

  /* ---------- in front of them ---------- */
  /** How deep somebody stands in the water, in units. */
  sunk(a: Actor, w: World) {
    if (a.who === 'echo' || a.who === 'twin') { // up and down the way he comes and goes, beat by beat
      const n = w.beat(a), k = w.into(a), his = a.who === 'twin'; if (a.move === 'rise' && !n) return (1 - k / (his ? 44 : 40)) * 52; if (a.move === 'sink' && n) return n > 1 ? 60 : k / 40 * 52;
      if (a.move === 'dying') { const goes = his ? 4 : 1; if (n >= goes) return n > goes ? 60 : his ? k / 90 * 56 : k / 44 * 52; }
    }
    return a.who === 'hero' ? a.move === 'sink' ? this.v.heat2.has(a, w) : (w.keeper?.sunk ?? w.waif.sunk) * WAY.deep : a.who === 'man' ? w.turned!.sunk * WADE.deep : a === w.waif.small ? WAY.small : 0;
  }
  over(w: World) {
    const v = this.v, i = v.ink, t = v.time; if (w.keeper) this.drowned(w, w.keeper.dead, true);
    for (const a of w.everybody) { const low = this.sunk(a, w); if (low < 1.5 || low > 50) continue; const x = a.x - w.cam, y = TOP + a.z, r = 7 + Math.min(8, low * .28); this.v.flares.put(this.v.g, 'ripple', .8 + (t + Math.floor(a.x)) % 34 / 13, x, y, r > 11 ? 2 : 1, 'tide'); }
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
    if (name === 'osweep') v.spray(ahead(20), y - 8, 40, sea, a.face * 5, y); if (name === 'osink') { v.spray(a.x, y, 24, sea, 0, y); this.ripple(a.x, y, 70, 60); } if (name === 'ohurt') v.bleeds(a, 0, 50, 26, dark);
    if (name === 'nburst') { v.spray(a.x, y, 54, sea, a.face * 2, y); this.ripple(a.x, y, 80, 44); v.flares.add('crown', a.x, y + 1, 2, 'sea'); } if (name === 'nbite') { v.spray(ahead(34), y - 24, 26, sea, a.face * 3.6, y); this.ripple(ahead(30), y, 54, 34); } if (name === 'nslap' || name === 'nback') { v.spray(a.x, y, 26, sea, 0, y); this.ripple(a.x, y, 60, 46); }
    if (name === 'irise' || name === 'idie') { v.spray(a.x, y, 30, sea, 0, y); this.ripple(a.x, y, 56, 60); } if (name === 'ihurt') v.bleeds(a, 0, 30, 16, dark); if (name === 'wade') { v.spray(ahead(6), y, 9, sea, a.face, y); this.ripple(a.x, y, 34, 50); }
    if (name === 'swordlost') { v.spray(ahead(-54), y, 16, sea, 0, y); this.ripple(ahead(-54), y, 60, 60); }
    if (name === 'asmash') { const his = a.who === 'hero', p = ahead(his ? 45 : 56); v.spray(p, y - 2, 70, onWater(w.place) ? sea : his ? ['#ec6252', '#c6262a', '#f8b0a0', '#746a72'] : ['#fff4cf', '#ffc65c', '#8a93a3', '#5b6478'], 0, y); if (onWater(w.place)) v.flares.add('crown', p, y + 2, 4, 'sea'); else if (his) { v.dust(p, y, 14); v.kick(p, y, 1.2); v.kick(p, y, -1.2); } else { v.flares.add('land', p, y + 2, 4, v.dirt); v.flares.add('clash', p, y - 4, 3, 'iron'); }; this.ripple(p, y, 110, 50); }
  }
}
