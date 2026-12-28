// The raft, the sea it drifts on, and everything that belongs to neither of them: whoever climbs up out of it, what bites into the wood, and a light that comes nearer.
// The rules are in raft.ts and maw.ts.
import { facing } from './angler';
import { PEAK } from './gleam';
import { cast } from './glow';
import { hand } from './hand';
import { FINE, grain, patch, TONES } from './ink';
import { rattles } from './kick';
import { RAFT } from './kin';
import { settle } from './shine';
import type { Skin } from './skins';
import type { View } from './view';
import { AHEAD, threat } from './warn';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top, W = 640, H = 360, half = (v: number) => Math.round(v * FINE) / FINE, [WHITE, PALE, TEAL, DEEP] = TONES.sea;
/** The upper edge of the raft on the screen, and the row where the water begins in front of it. */
const BACK = 254, LINE = 344;
/** Where the moon and the burning tower are in the painting, and how far it moves on the way, by itself and with him. */
const MOON = 166, TOWER = 981, FAR = { way: 380, cam: 60 } as const;
/** The mast stands a little behind everybody. Where its lantern hangs, seen from its foot. */
const MAST = { y: 270, lamp: 32, high: 73 } as const;
/** Where her wooden sword is: in front of the hole the mast stands in, and in the boy's hand. */
const HOLE = { x: 6, y: 2 } as const, HAND: Record<string, readonly [number, number]> = { bb8: [1, 8.5], ba0: [5, 9.5], ba1: [5, 9.5] };
/** So much of its picture is water that stands around it. Nothing of that belongs on the planks. */
const WATER = 15;
/** From how far below somebody who climbs up behind the raft is in front of its edge. */
const EDGE = 9;
/** What moves over it on the water: every so many ticks one more streak of foam, how long that lives, how far the two sides of it run apart, and how much of the water it lifts. */
const WAKE = { every: 2, lives: 60, apart: .11, wide: 30 } as const;
/** What it draws in with its breath: so many threads of water set out every tick, from so near to so far before its throat, and so long they are on the way. Where its throat is, seen from its feet. */
const DRAWS = { each: 3, near: 70, far: 330, lives: 34, throat: 36, high: 84 } as const;
/** A row of the raft's picture is a joint between two planks if so much of it is so dark, and only above its front beam. */
const JOINT = { dark: 110, much: .5, above: 72 } as const;
/** Colours of splintered wood. */
const WOOD = ['#9a7a52', '#5e4630', '#c9a877', '#39291c'];
/** So many bright dots are a lantern that burns; with fewer it is just going out. They are no farther from its middle than this. */
const BURNS = 90, PANE = 13, bright = (p: number) => p >>> 24 > 127 && (p & 255) > 180 && (p & 255) - (p >> 16 & 255) > 100;

/** What still stands out of the sea on the way, the roofs and masts of those who lived there: where on that way, which it is, how near it passes, and whether it is seen from the other side. After `WAY` units it begins again. */
const LOST_ROOFS = [[90, 'd_mast', .29, 1], [330, 'd_roof', .33, 1], [560, 'd_posts', .27, 1], [700, 'd_mast2', .36, 1], [1010, 'd_cock', .3, 1], [1240, 'd_mast', .34, -1], [1480, 'd_posts', .37, -1], [1640, 'd_roof', .27, -1]] as const, WAY = 1760;

export class Boards {
  /** How far the water has run past under them. */
  private flow = 0; private cam = 0;
  /** How high the raft lies on the water just now. Everything on it goes along. */
  bob = 0;
  private wake: { x: number; side: number; t: number; long: number }[] = []; private drawn: { x: number; z: number; t: number; seed: number; thick: boolean }[] = [];
  constructor(private v: View) {}
  fresh() { this.flow = 0; this.wake = []; this.drawn = []; }
  /** Where the painting of the sky starts: it moves with the way they have come more than with him. */
  pan(w: World) { return half(-(w.raft!.way * FAR.way + w.cam / (RAFT.wide - W) * FAR.cam)); }

  tick(w: World) {
    const v = this.v, r = w.raft!, t = v.time, a = r.maw.a; if (r.part !== 'free') this.flow += r.part === 'maw' ? .3 : .55; const heavy = a && /^(crash|stuck|bite)$/.test(a.move) ? a.move === 'crash' ? 2.5 : 1.5 : 0;
    this.bob += ((Math.sin(t / 46) * .9 + Math.sin(t / 29) * .5 + heavy) * (r.quay >= 1 ? .3 : 1) - this.bob) * .12;
    if (t % 6 === 0) { const x = r.lo - 14 + Math.random() * (r.hi - r.lo + 28); v.bit(x, LINE - Math.random() * 3, (Math.random() - .5) * .5, -.5 - Math.random() * .5, 22, [PALE, TEAL, WHITE][t / 6 % 3], .06); }
    if (r.shine !== null && t % 14 === 0 && r.shine > .55) { const [x, y] = this.window(w); v.bit(x + (Math.random() - .5) * 26, y + 8 + Math.random() * 22, 0, -.12, 70, '#ffd58a', 0); }
    for (const m of this.wake) m.t++; this.wake = this.wake.filter(m => m.t < WAKE.lives); if (a && this.below(a) && t % WAKE.every === 0) { const n = t / WAKE.every; this.wake.push({ x: a.x + (grain(n * 3.1, 1.7) - .5) * WAKE.wide, side: n % 2 ? 1 : -1, t: 0, long: 4 + grain(n * 1.9, 5.3) * 9 }); }
    for (const d of this.drawn) d.t++; this.drawn = this.drawn.filter(d => d.t < DRAWS.lives);
    if (!a) return; const x = a.x, side = r.maw.end, edge = side < 0 ? r.port : r.shore;
    if (r.maw.told) for (let i = 0; i < 2; i++) v.bit(edge + side * (8 + Math.random() * 70), TOP + 26 + Math.random() * 40, (Math.random() - .5) * .3, -.3 - Math.random() * .7, 26, [WHITE, PALE, TEAL][i], .01);
    if (a.move === 'idle' && a.hp > 0 && t % 4 === 0) v.bit(x + (Math.random() - .5) * 60, 249 + Math.random() * 5, 0, -.35, 20, [PALE, TEAL][t / 4 % 2], .02);
    if (a.move === 'suck' && a.step === 1 && a.t < 96) { for (let i = 0; i < DRAWS.each; i++) this.drawn.push({ x: a.x + a.face * (DRAWS.near + Math.random() * (DRAWS.far - DRAWS.near)), z: -14 + Math.random() * 98, t: 0, seed: Math.random() * 90, thick: Math.random() < .35 }); const h = w.hero; if (t % 7 === 0 && h.y <= 0 && !w.now(h).safe) v.flares.add('wash', h.x - a.face * 8, TOP + h.z, 1, 'tide', -a.face as 1 | -1); }
    if (a.move === 'suck' && a.step === 1 && t % 2) { const far = 60 + Math.random() * 250; v.bit(a.x + a.face * (80 + far), TOP - 6 + Math.random() * 74, -a.face * (3 + Math.random() * 3), -.4, 18 + far / 8, '#8a7a5e', 0); }
    if (a.move === 'heave' && a.step === 1) { v.bit(x + (Math.random() - .5) * 74, TOP + 12 + Math.random() * 52, (Math.random() - .5) * .5, -1.6 - Math.random() * 2.2, 26, [WHITE, PALE, TEAL][t % 3], .14); }
    if (/^(rise|loom|hurt|gasp|glare|over)$/.test(a.move) && t % 2 === 0) v.bit(a.x + (Math.random() - .5) * 110, TOP + a.z - 60 - Math.random() * 90, 0, .5, 40, [PALE, TEAL, '#d6fbff'][t % 3], .15); // the sea runs down from it
  }

  /* ---------- the water ---------- */
  /** The painted sea, and light that runs over it. It belongs to the horizon, and the rows in front pass by faster. */
  sea(w: World, line: number) {
    const v = this.v, c = v.g, t = v.time, pan = v.pan, was = c.globalAlpha; this.cam = w.cam; c.drawImage(v.img['raft-floor'], pan, line, 1080, H - line); v.shine.glitter(c, 'raft', 'floor', x => x + pan, t);
    for (let i = 0; i < 190; i++) {
      const far = Math.pow(grain(i * 2.17, i * .73), 1.35), y = line + 2 + far * (H - line - 3), near = .22 + far * .78, wide = (4 + grain(i * 5.31, 3.7) * 30) * near, x = ((i * 91.7 - (this.flow + w.cam * .8) * near) % 760 + 760) % 760 - 60, k = grain(t * .019 + i * 3.1, i * 7.7); if (k < .34) continue;
      const moon = Math.abs(x - MOON - pan) < 14 + far * 46 && i % 2 === 0, fire = Math.abs(x - TOWER - pan) < 12 + far * 50 && i % 2 === 0;
      c.globalAlpha = Math.min(.9, (k - .32) * (moon || fire ? 2.4 : 1.3)); c.fillStyle = moon ? '#dbe8ff' : fire ? '#ff9a4e' : i % 7 === 0 ? '#7fa3c4' : i % 2 ? '#2d4a68' : '#1d3450'; patch(c, x, y, wide, 1); if (i % 3 === 0) patch(c, x + wide * .3, y + 1, wide * .4, 1);
    }
    c.globalAlpha = was; this.roofs(w, line);
  }
  /** Drowned roofs and masts go by, each with its own broken picture under it and foam where it comes out of the water. */
  private roofs(w: World, line: number) {
    const v = this.v, c = v.g, i = v.ink, t = v.time, was = c.globalAlpha; for (const [at, name, near, face] of LOST_ROOFS) {
      const f = v.frames.raft[name], go = (this.flow + w.cam * .8) * near, x = half(((at - go) % WAY + WAY) % WAY - 160), y = Math.round(line + 2 + (near - .22) / .78 * (H - line - 3)), wide = f[2] / FINE, high = f[3] / FINE; if (x < -wide || x > W + wide) continue;
      const put = (dx: number, sy: number, rows: number, to: number) => { c.save(); c.translate(x + dx, 0); if (face < 0) c.scale(-1, 1); c.drawImage(v.img.raft, f[0], f[1] + sy, f[2], rows, half(-wide / 2), to, wide, rows / FINE); c.restore(); };
      put(0, 0, f[3], y - high); for (let k = 0; k < 13; k++) { c.globalAlpha = was * (.5 - k * .034); put(Math.round(Math.sin(t / 19 + k * 1.3) * (.5 + k * .16)), Math.max(0, f[3] - (k + 1) * 4), 2, y + k * 2); } c.globalAlpha = was; // it lies upside down in the water, in strips
      for (let q = -wide / 2 - 3; q < wide / 2 + 3; q++) { const n = grain(q * .23 + at + t * .021, t * .017 + near * 40); if (n > .5) { i.dot(x + q, y - (n > .7 ? 1 : 0), i.color(n > .72 ? '#a9c0e4' : '#5b7298')); if (n > .8) i.dot(x + q, y, i.color('#39496c')); } }
    }
    i.flush(c);
  }
  private below(a: Actor) { return a.hp > 0 && (a.move === 'idle' || a.move === 'heave'); }
  /** The way it swims, seen from above: its lantern down there, broken by the waves, and the foam that runs apart behind it. */
  private swims(w: World, front: boolean) {
    const v = this.v, c = v.g, a = w.raft!.maw.a, t = v.time, y = front ? LINE + 7 : BACK - 9; if (!a && !this.wake.length) return;
    c.save(); c.beginPath(); if (front) c.rect(-20, LINE, W + 40, 40); else c.rect(-20, 220, W + 40, 54); c.clip();
    if (a && this.below(a)) {
      const x = a.x - this.cam, low = (.5 + Math.sin(t / 15) * .08) * (a.move === 'heave' ? .5 : 1); cast(c, 'warm', x, y, 52, 13, low); cast(c, 'warm', x, y, 25, 7, low);
      for (let n = 0; n < 17; n++) { const at = grain(n * 3.3, Math.floor(t / 7 + n * .37) * .7) * (.5 + low); if (at < .3) continue; const far = (grain(n * 7.7, 2.1) - .5) * 2, l = (2 + at * 9) * (1 - Math.abs(far) * .55); c.fillStyle = at > .62 && Math.abs(far) < .5 ? '#ffe2a4' : at > .45 ? '#d98c3e' : '#80502c'; patch(c, x + far * 30 + Math.sin(t / 13 + n) * 2 - l / 2, y + (n % 9 - 4) * 1.3, l, 1); }
    }
    for (const m of this.wake) { const k = m.t / WAKE.lives, l = m.long * (k < .15 ? .3 + k * 4.7 : 1.15 - k); if (l < 1) continue; c.fillStyle = k < .14 ? '#dcecf6' : k < .4 ? '#8fb0d0' : k < .7 ? '#4f7096' : '#2d4a68'; patch(c, m.x - this.cam - l / 2, y + m.side * (1.5 + m.t * WAKE.apart), l, 1); }
    c.restore();
  }
  private open: Record<string, [y: number, from: number, to: number][]> = {};
  /** The joints between the planks of a piece of the raft: which of their dots are really open. */
  private joints(name: string) {
    if (this.open[name]) return this.open[name]; const f = this.v.frames.raft[name], wide = f[2] / FINE, c = document.createElement('canvas'); c.width = f[2]; c.height = f[3]; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(this.v.img.raft, -f[0], -f[1]);
    const px = g.getImageData(0, 0, f[2], f[3]).data, dark = (x: number, y: number) => { const p = (y * FINE * f[2] + x * FINE) * 4; return px[p + 3] > 128 && px[p] + px[p + 1] + px[p + 2] < JOINT.dark; }, out: [number, number, number][] = [];
    for (let y = 4; y < JOINT.above; y++) { let much = 0, from = -1; for (let x = 0; x < wide; x++) if (dark(x, y)) much++; if (much < wide * JOINT.much) continue; for (let x = 0; x <= wide; x++) { const o = x < wide && dark(x, y); if (o && from < 0) from = x; if (!o && from >= 0) { if (x - from > 1) out.push([y, from, x]); from = -1; } } }
    return this.open[name] = out;
  }
  /** It is right under the wood: its lantern shines up through the joints, and in the end the water comes with it. `k`: how near it is. */
  private glows(w: World, x: number, k: number) {
    const v = this.v, r = w.raft!, i = v.ink, t = v.time, y0 = TOP + 34, wide = 30 + k * 44, high = 17 + k * 30;
    for (const n of ['left', 'mid', 'right']) {
      if (n === 'left' && r.lost[0] || n === 'right' && r.lost[1]) continue; const f = v.frames.raft[n], ox = Math.round(RAFT.from - this.cam - f[4] / FINE), oy = Math.round(BACK - f[5] / FINE);
      for (const [row, from, to] of this.joints(n)) { const y = oy + row, e = 1 - ((y - y0) / high) ** 2; if (e <= 0) continue; const long = wide * Math.sqrt(e); for (let q = Math.max(Math.ceil(x - long), ox + from); q < Math.min(x + long, ox + to); q++) { const lit = (1 - Math.hypot((q - x) / wide, (y - y0) / high)) * (.55 + k * .95) + (grain(q * .17 + t * .04, y + t * .03) - .5) * .4; if (lit > .1) i.dot(q, y, i.color(lit > .74 ? '#fff0c0' : lit > .5 ? '#ffb45a' : lit > .28 ? '#b5622a' : '#643420')); } }
    }
    if (k > .4) cast(v.g, 'warm', x, y0, wide, high * .7, (k - .3) * .62); for (let n = 0; n < k * 46 - 8; n++) { const long = 15 + grain(n * 2.3, 8.1) * 12, p = (t + grain(n * 5.9, 3.3) * long) % long / long, turn = Math.floor((t + grain(n * 5.9, 3.3) * long) / long), q = x + (grain(n * 1.7 + turn, 4.4) - .5) * wide * 1.7, y = y0 + (n % 4 - 1.5) * 14; i.dot(q, y - 4 * p * (1 - p) * (5 + k * 20 * grain(n * 3.7, turn)), i.color(p < .5 ? '#a9c0e4' : '#5b7298')); }
    i.flush(v.g);
  }
  /** Where the sea licks at the wood: a restless white seam. */
  private seam(from: number, to: number, y: number, seed: number) {
    const i = this.v.ink, t = this.v.time; for (let x = Math.round(from); x < to; x++) { const h = grain(x * .16 + seed + t * .03, t * .021 + seed) * 4 * (.78 + grain(x * .83, seed + Math.floor(t / 11)) * .3); if (h > 1.75) i.dot(x, y - (h > 2.6 ? 1 : 0), i.color(h > 2.95 ? '#dcecf6' : h > 2.2 ? '#7f9fbe' : '#46638a')); if (h > 2.6) i.dot(x, y, i.color('#46638a')); }
  }

  /* ---------- behind everybody ---------- */
  private planks: HTMLCanvasElement | null = null;
  /** The wood lies in the night like everything else out here; what is warm on it comes from the lantern. */
  private wood() { if (this.planks) return this.planks; const im = this.v.img.raft, c = settle(im, im.width, im.height, 'raft'), g = c.getContext('2d')!; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(9,14,30,.34)'; g.fillRect(0, 0, c.width, c.height); return this.planks = c; }
  private piece(name: string, dx = 0, dy = 0) { const f = this.v.frames.raft[name]; this.v.g.drawImage(this.wood(), f[0], f[1], f[2], f[3], half(RAFT.from - this.cam - f[4] / FINE + dx), half(BACK - f[5] / FINE + dy), f[2] / FINE, f[3] / FINE); }
  /** `seen`: how much of the wood is left in the picture while one of his great blows paints a world of its own. `dim`: how dark everything is that isn't alive. */
  under(w: World, seen: number, dim: number) {
    const v = this.v, c = v.g, r = w.raft!, i = v.ink, a = r.maw.a, dark = (x: number, y: number, wide: number, high: number) => { if (dim > .02) { c.fillStyle = `rgba(4,6,14,${dim})`; c.fillRect(x, y, wide, high); } }; dark(-12, -12, W + 24, H + 24);
    this.quay(w); this.swims(w, false); this.shines(w); if (a && this.behind(a, w)) this.beast(w, a, 1 - seen); for (const q of w.actors) if (this.hangs(w, q)) this.climber(q, w, 1 - seen);
    c.globalAlpha = seen; this.seam(r.port - this.cam - 2, r.shore - this.cam + 2, BACK - 1, 3); i.flush(c);
    for (const [n, side] of [[0, -1], [1, 1]] as const) if (r.lost[n]) { const t = r.torn[n]; if (t < 240) { c.save(); c.beginPath(); c.rect(-20, 200, W + 40, LINE - 200 - Math.max(0, t - 60) * .3); c.clip(); const x = (n ? (RAFT.right + RAFT.to) / 2 : (RAFT.from + RAFT.left) / 2) - this.cam + side * (6 + t * .8), y = BACK + 45 + t * .24; c.translate(half(x), half(y)); c.rotate(side * Math.min(.3, Math.floor(t / 5) * .008)); c.translate(-half(x), -half(y)); this.piece(n ? 'right' : 'left', side * (6 + t * .8), t * .24); c.restore(); } } else this.piece(n ? 'right' : 'left');
    this.piece('mid'); if (r.lost[0]) this.piece('sl'); if (r.lost[1]) this.piece('sr'); dark(r.port - this.cam, BACK, r.shore - r.port, LINE - BACK); this.mast(w); const lies = w.yard?.get('lamp'); if (lies && !lies.gone) this.light(lies.x - this.cam, TOP + lies.z - 33); c.globalAlpha = 1;
    if (a && this.below(a) && !(a.move === 'heave' && a.step) && a.x > r.lo - 20 && a.x < r.hi + 20) this.glows(w, a.x - this.cam, a.move === 'heave' ? .12 + a.t / 170 : .06);
    if (a?.move === 'heave' && a.step === 1) { const x = a.x - this.cam; this.glows(w, x, .45 + a.t / 47); } if (a?.move === 'over' && !w.beat(a) || a?.move === 'loom') v.falls(a.x - this.cam, TOP + a.z + 6, a.move === 'loom' ? 30 : 40 + a.t);
  }
  /** The lantern of the beast, by itself. It has never gone out. */
  private light(x: number, y: number, near = 1) { const v = this.v, l = v.frames.raft.lamp, k = .8 + Math.sin(v.time / 8) * .06; v.warmth(x, y + 20, 46, k * near); v.g.drawImage(v.img.raft, l[0], l[1], l[2], l[3], half(x - l[4] / FINE), half(y), l[2] / FINE, l[3] / FINE); v.warmth(x, y + 20, 18, k * near); }
  /** Mast, sail and lantern. */
  private mast(w: World) {
    const v = this.v, c = v.g, r = w.raft!, m = v.frames.raft.mast, l = v.frames.raft.lamp, x = RAFT.mast - this.cam + (r.jolt > 9 ? 1 : r.jolt > 0 ? .5 : 0), t = v.time, sway = half(Math.sin(t / 41) * 1.4 + (r.jolt ? Math.sin(r.jolt * .9) * 1.6 : 0)), lx = x + MAST.lamp + sway, ly = MAST.y - MAST.high, was = c.globalAlpha;
    c.fillStyle = '#0d0a0c'; for (let n = -3; n < 3; n++) { const e = 13 * Math.sqrt(1 - (n + .5) ** 2 / 9); patch(c, RAFT.mast - this.cam + 2 - e, MAST.y + n, e * 2, 1); } // the hole it stands in
    c.drawImage(v.img.raft, m[0], m[1], m[2], m[3], half(x - m[4] / FINE), MAST.y - m[5] / FINE, m[2] / FINE, m[3] / FINE); c.drawImage(v.img.raft, l[0], l[1], l[2], l[3], half(lx - l[4] / FINE), half(ly), l[2] / FINE, l[3] / FINE);
    if (r.wood === 'driven' || r.wood === 'broken') v.props.piece(r.wood === 'driven' ? 'twig3' : 'twig5', RAFT.mast - this.cam + HOLE.x, MAST.y + HOLE.y + (r.wood === 'driven' && r.hits ? 1.5 : 0));
    if (r.lamp) { const flick = Math.sin(t / 7) * .03 + Math.sin(t / 3.1) * .02; cast(c, 'fire', lx, ly + 20, 56, 56, .42 + flick); cast(c, 'warm', lx, ly + 20, 24, 24, .5 + flick); c.save(); c.beginPath(); c.rect(r.port - this.cam, BACK, r.shore - r.port, LINE - BACK); c.clip(); cast(c, 'fire', lx, TOP + 22, 132, 42, .5); cast(c, 'warm', lx, TOP + 16, 66, 20, .6); c.restore(); }
    else { const o = v.shine.over('raft', 'lamp', '#070a11'); if (o) { c.globalAlpha = was * .72; c.drawImage(o, half(lx - l[4] / FINE), half(ly), l[2] / FINE, l[3] / FINE); c.globalAlpha = was; } }
  }
  /** Where the light over the water is on the screen, and how large: it comes from where the sea ends. */
  private window(w: World): [x: number, y: number, k: number] { const k = w.raft!.shine ?? 0, e = 1 - (1 - k) ** 2; return [930 + (RAFT.light - 930) * e, 224 + (TOP - RAFT.high - 224) * e + Math.sin(this.v.time / 33) * 1.6 * e, k]; }
  /** Somebody has left a light on. First it is only a spark, then four small panes, then one could touch it. */
  private shines(w: World) {
    if (w.raft!.shine === null) return; const v = this.v, c = v.g, t = v.time, [wx, y, k] = this.window(w), x = half(wx - this.cam), warm = .85 + Math.sin(t / 9) * .06 + Math.sin(t / 3.7) * .03;
    for (let n = 0; n < 9 + k * 16; n++) { const at = grain(n * 3.3, Math.floor(t / 7 + n) * .7), low = y + 10 + n * (1.6 + k * 1.1); if (low > BACK + 4 || at < .35) continue; c.globalAlpha = (at - .2) * (1 - n / 30); c.fillStyle = n % 3 ? '#ffb45a' : '#ffe2a4'; const wide = (2 + at * 9) * (.4 + k); patch(c, x - wide / 2 + Math.sin(t / 11 + n) * 1.5, low, wide, 1); } c.globalAlpha = 1;
    v.warmth(x, y, 14 + k * 62, (.35 + k * .5) * warm); if (k > .82) { const l = v.frames.raft.lamp; c.drawImage(v.img.raft, l[0], l[1], l[2], l[3], half(x - l[4] / FINE), half(y - 17), l[2] / FINE, l[3] / FINE); v.warmth(x, y, 26, .7 * warm); return; }
    const s = k < .22 ? 1 : k < .42 ? 2 : k < .62 ? 3 : 4; c.fillStyle = '#ffd98e'; patch(c, x - s, y - s, s * 2, s * 2); if (s > 1) { c.fillStyle = '#fff4cf'; patch(c, x - s + 1, y - s + 1, s - 1, s - 1); c.fillStyle = '#5a3414'; patch(c, x, y - s, 1, s * 2); patch(c, x - s, y, s * 2, 1); }
  }
  /** Iron plates, chains, and the end of the sea. */
  private quay(w: World) {
    const r = w.raft!; if (r.quay <= 0) return; const v = this.v, c = v.g, e = 1 - (1 - r.quay) ** 2, x = half(r.shore + (1 - e) * 430 - this.cam + 1), im = v.img['foundry-floor'], wide = 520; if (x > W) return;
    c.drawImage(im, 40, 26, wide * FINE, 178, x, BACK - 4, wide, 89); c.fillStyle = '#0a0c12'; c.fillRect(x, LINE - 5, wide, 30); c.fillStyle = '#343a46'; c.fillRect(x, LINE - 5, wide, 1); for (let k = 6; k < wide; k += 22) { c.fillStyle = '#4b5260'; patch(c, x + k, LINE + 1, 2, 2); c.fillStyle = '#1b1f29'; patch(c, x + k, LINE + 3, 2, 1); }
    c.fillStyle = '#05070c'; c.fillRect(x - 2, BACK - 4, 2, 110); c.fillStyle = '#59616f'; c.fillRect(x, BACK - 4, 1, 88); v.props.piece('winch', x + 74, BACK + 8); v.props.piece('lamp', x + 196, BACK + 6); v.props.piece('anchor', x + 268, BACK + 22); this.seam(x, x + wide, LINE + 9, 11);
  }

  /* ---------- it, and those who climb ---------- */
  /** It is on the far side of the raft. */
  private behind(a: Actor, w: World) { return /^(loom|glare|back|belly)$/.test(a.move) || a.move === 'over' && !w.beat(a); }
  /** Somebody who has only his hands on the wood so far, on the far side. */
  hangs(w: World, a: Actor) { return !!w.raft!.climbs.get(a.id)?.back && a.y < -EDGE; }
  /** What the picture of a figure has to be cut off at, and whether it is drawn here at all. Says true if there is nothing left to do. */
  takes(w: World, a: Actor, dusk: number): boolean {
    if (a.who === 'angler') { if (!this.behind(a, w)) this.beast(w, a, dusk); return true; } if (this.hangs(w, a)) return true; const up = w.raft!.climbs.get(a.id); if (!up || up.back) return false; this.climber(a, w, dusk); return true;
  }
  private climber(a: Actor, w: World, dusk: number) {
    const v = this.v, c = v.g, s = w.now(a), x = a.x - this.cam, y = TOP + a.z - a.y, front = !w.raft!.climbs.get(a.id)!.back; if (s.gone) return; c.save(); c.beginPath(); c.rect(x - 90, y - 150, 180, (front ? LINE + 1 : BACK + 14) - y + 150); c.clip(); v.standing(a, v.shows(a, w), x, y, 'raft', 1 - Math.min(1, dusk)); c.restore(); if (front) v.flares.put(c, 'ripple', .8 + v.time % 28 / 10, x, LINE + 1, 2, 'tide');
  }
  /** It itself. Beyond the wood it stands in the sea up to its teeth, and what of it lies on the planks lies on them. */
  private beast(w: World, a: Actor, dusk: number) {
    const v = this.v, c = v.g, r = w.raft!; if (w.now(a).gone) return; const pic = v.shows(a, w), [rx, ry] = rattles(a), x = a.x - this.cam + rx + v.jolts.x(a), y = TOP + a.z - a.y + ry, foot = TOP + a.z;
    const one = () => { v.standing(a, pic, x, y, 'raft', 1 - Math.min(1, dusk)); if (dusk > 0) { c.globalAlpha = Math.min(1, dusk * .62); v.sprite(a.who, pic, x, y, a.face, '#0a1424'); c.globalAlpha = 1; } v.welts.light(a, pic, half(x), half(y)); v.welts.over(a, w, half(x), half(y)); };
    const cut = (l: number, t: number, wide: number, high: number) => { c.save(); c.beginPath(); c.rect(l, t, wide, high); c.clip(); one(); c.restore(); };
    if (a.move === 'over' && w.beat(a) || /^(crash|recoil|felled)$/.test(a.move)) one(); else if (this.behind(a, w)) cut(-20, -60, W + 40, foot + 62);
    else { const side = r.maw.end, edge = (side < 0 ? r.port : r.shore) - this.cam, out = foot + 5; if (side < 0) { cut(-300, -60, edge + 300, out + 60); cut(edge, -60, 700, foot - WATER + 60); } else { cut(edge, -60, 700, out + 60); cut(-60, -60, edge + 60, foot - WATER + 60); } this.shadow(a, x, foot, edge, side); }
    const g = this.lantern(a, w); if (g && a.hp > 0) { const full = this.brims(a, w), lit = (.8 + Math.sin(v.time / 8) * .06) * (1 - full * .6); if (r.dark > .3) v.warmth(x + a.face * g[0], y - g[1] + 12, 118, lit * .5); v.warmth(x + a.face * g[0], y - g[1], a.move === 'lure' ? 62 : 46, lit); v.warmth(x + a.face * g[0], y - g[1], 20, lit); if (full > 0) { cast(c, 'blood', x + a.face * g[0], y - g[1], 62, 62, full * .85); this.fills(a, w, g, full, x, y); } }
  }
  private readonly burns = new Map<string, readonly [number, number] | null>();
  /** Where its lantern burns in the drawing that is to be seen: so far in front of it and so high. Nothing where it is under water, or has gone out. */
  private lantern(a: Actor, w: World): readonly [number, number] | null {
    const pic = this.v.shows(a, w), old = this.burns.get(pic); if (old !== undefined) return old; const s = this.v.skins.get(a.who, pic); if (!s) return null; let n = 0, x = 0, y = 0;
    for (let i = 0; i < s.px.length; i++) if (bright(s.px[i])) { n++; x += i % s.w; y += Math.floor(i / s.w); }
    const g = n < BURNS ? null : [Math.round(x / n) - s.ax, s.ay - Math.round(y / n)] as const; this.burns.set(pic, g); return g;
  }
  /** How full of blood its lantern is, from 0 to 1: it rises in there before the fish strikes, and it is up to the brim when there is just time enough to get away. */
  private brims(a: Actor, w: World) { const n = w.turned || w.scene || w.great || w.hero.hp <= 0 ? null : threat(a, w); return n ? Math.min(1, (AHEAD - n.wait) / (AHEAD - PEAK)) : 0; }
  private readonly panes = new Map<string, readonly (readonly [number, number])[]>();
  /** The dots of its glass in the drawing that is to be seen, from the middle of the light: whatever is not the dark iron between two bright dots of a row. */
  private pane(pic: string, s: Skin, g: readonly [number, number]) {
    const old = this.panes.get(pic); if (old) return old; const all: [number, number][] = [], c = s.ax + g[0], r = s.ay - g[1], at = (x: number, y: number) => x < 0 || x >= s.w || y < 0 || y >= s.h ? 0 : s.px[y * s.w + x], lit = (x: number, y: number) => bright(at(x, y));
    for (let y = -PANE; y <= PANE; y++) for (let x = -PANE; x <= PANE; x++) { const p = at(c + x, r + y); if (lit(c + x, r + y) || p >>> 24 > 127 && (p & 255) > 100 && [1, 2, 3, 4, 5].some(n => lit(c + x - n, r + y)) && [1, 2, 3, 4, 5].some(n => lit(c + x + n, r + y))) all.push([x, y]); }
    this.panes.set(pic, all); return all;
  }
  /** Fills it so far: a lighter brim that washes to and fro, and the flame still glows through. */
  private fills(a: Actor, w: World, g: readonly [number, number], full: number, x: number, y: number) {
    const v = this.v, pic = v.shows(a, w), s = v.skins.get(a.who, pic); if (!s) return; const i = v.ink, all = this.pane(pic, s, g), flip = v.flipped(a.who, a.face) ? -1 : 1, low = Math.max(...all.map(d => d[1])) + 1, line = low - full * (low - Math.min(...all.map(d => d[1])) + 1), [, brim, red, deep, dark] = TONES.blood;
    for (const [dx, dy] of all) { const d = dy - line - Math.sin(v.time / 5 + dx * .5) * .9, far = Math.hypot(dx, dy * .8); if (d >= 0) i.dot(Math.round(x) + flip * (g[0] + dx) - (flip < 0 ? 1 : 0), Math.round(y) - g[1] + dy, i.color(d < 1.2 || far < 2.6 ? brim : far < 6 ? red : far < 11 ? deep : dark)); } i.flush(v.g);
  }
  /** What lies on the planks throws a shadow on them. */
  private shadow(a: Actor, x: number, foot: number, edge: number, side: number) {
    const mouth = x + a.face * 84, far = (mouth - edge) * -side; if (far < 4 || a.y < -6) return; const c = this.v.g; c.fillStyle = 'rgba(0,0,0,.34)'; for (let n = 0; n < 3; n++) { const long = far - n * 6; if (long > 0) patch(c, side < 0 ? edge : edge - long, foot - WATER + n, long, 1); }
  }

  /** The sea and the wet off the planks run to it in threads, faster and faster, and at the end up over its teeth. */
  private breath(w: World) {
    const a = w.raft!.maw.a; if (!a || !this.drawn.length) return; const i = this.v.ink, tone = i.tones.sea, mouth = a.x + a.face * DRAWS.throat, way = -a.face;
    for (const d of this.drawn) {
      const u = d.t / DRAWS.lives, all = Math.abs(mouth - d.x), head = all * u ** 1.9, long = Math.min(head, 5 + all / DRAWS.lives * 1.9 * u ** .9 * 2.4), dim = u < .4 ? 2 : u < .62 ? 1 : 0, up = (go: number) => TOP + d.z + (a.z - d.z) * go / all - DRAWS.high * Math.exp(-((Math.max(0, all - go - 16) / 50) ** 1.7)); let was = up(head);
      for (let k = 0; k < long; k++) { const go = head - k, y = up(go), p = k / long; if (grain(k * .16 + d.seed, d.seed * 1.7 + d.t * .05) > .24 + p * .4) { i.line(d.x + way * (go + 1) - this.cam, was, d.x + way * go - this.cam, y, tone[Math.min(3, dim + (p < .16 ? 0 : p < .45 ? 1 : p < .75 ? 2 : 3))]); if (d.thick && p < .6) i.dot(d.x + way * go - this.cam, y + 1, tone[Math.min(3, dim + (p < .3 ? 1 : 2))]); } was = y; }
    }
    i.flush(this.v.g);
  }

  /* ---------- in front of everybody ---------- */
  over(w: World, seen: number) {
    const v = this.v, c = v.g, r = w.raft!, i = v.ink, h = w.hero; this.swims(w, true); this.breath(w); this.hers(w); if (r.carries) this.light(h.x - this.cam + h.face * 14, TOP + h.z - h.y - 44 + Math.sin(v.time / 9) * (Math.abs(h.vx) > .3 || /^(run|walk)$/.test(h.move) ? 1.2 : .3), .4); c.globalAlpha = seen; this.seam(r.port - this.cam, r.shore - this.cam, LINE, 7); i.flush(c); c.globalAlpha = 1;
  }
  /** What is left of her wooden sword goes from hand to hand. */
  private hers(w: World) {
    const v = this.v, r = w.raft!, h = w.hero, l = w.lad; if (r.wood === 'held') { const [ahead, up] = hand(v.shows(h, w)), x = h.x - this.cam + h.face * ahead, y = TOP + h.z - up; v.warmth(x, y - 8, 17, .55); v.props.piece('twig4', x, y); } const lies = r.part === 'free' ? null : w.yard?.get('hilt'); if (lies && !r.kept) v.warmth(lies.x - this.cam, TOP + lies.z - lies.y - 3, 14, .45);
    if (!r.kept || !l || !/^(asks|told)$/.test(r.part)) return; const at = HAND[w.now(l.a).pic]; if (at) v.warmth(l.a.x - this.cam + l.a.face * at[0], TOP + l.a.z - at[1] - 3, 11, .35); if (at) v.props.piece(l.a.face < 0 ? 'twig2' : 'twig6', l.a.x - this.cam + l.a.face * at[0], TOP + l.a.z - at[1]);
  }
  /** What throws light on whoever is on the raft, besides the moon and the fire far away. Where: in the painting, because the other lights hang there. */
  hung(w: World): { x: number; color: string; reach: number; power: number; fire?: boolean }[] {
    const r = w.raft!, at = -w.cam - this.v.pan, all = r.lamp ? [{ x: RAFT.mast + MAST.lamp + at, color: '#ffbe6e', reach: 210, power: .85, fire: true }] : [], a = r.maw.a; if (r.carries) all.push({ x: w.hero.x + w.hero.face * 14 + at, color: '#ffbe6e', reach: 170, power: .9, fire: true }); if (r.shine) all.push({ x: RAFT.light + at, color: '#ffd58a', reach: 60 + r.shine * 260, power: r.shine * .9, fire: true });
    const g = a && a.hp > 0 && !w.now(a).gone ? this.lantern(a, w) : null; if (a && g) all.push({ x: a.x + a.face * g[0] + at, color: '#ffd07a', reach: 230, power: .95, fire: true }); return all;
  }
  /** Where it is bright while everything else is dark: x and y on the screen, how far, and how bright. */
  lamps(w: World): [x: number, y: number, r: number, m: number][] {
    const r = w.raft!, a = r.maw.a, h = w.hero, t = this.v.time, all: [number, number, number, number][] = [[h.x - w.cam, TOP + h.z - h.y - 22, 66, .84]]; if (w.lad) all.push([w.lad.a.x - w.cam, TOP + w.lad.a.z - 16, 24, .4]);
    if (!a) return all; const s = w.now(a), g = s.gone ? null : this.lantern(a, w), x = a.x - w.cam, y = TOP + a.z - a.y; if (a.move === 'idle') all.push([x, BACK - 4, 34, .4], [x, LINE + 8, 30, .4]); if (a.move === 'heave') all.push([x, TOP + 36, 30 + (a.step ? 26 : 0), a.step ? .8 : .3]);
    if (!s.gone && g) { const k = Math.sin(t / 8) * 3; all.push([x + a.face * g[0], y - g[1], (a.move === 'lure' ? 78 : 108) + k, .96]); if (a.move !== 'lure') all.push([x, y - 74, 84, .62]); } else if (!s.gone) all.push([x, y - 60, 92, facing(a.move) ? .7 : .6]);
    return all;
  }

  /* ---------- what it sounds like, as far as one can see it ---------- */
  react(name: string, x: number, w: World) {
    const v = this.v, r = w.raft!, a = r.maw.a, sea = [WHITE, PALE, TEAL, DEEP], floor = TOP + 36; if (name === 'seaplunge') { v.spray(x, LINE - 20, 60, sea, 0, LINE); v.flares.add('crown', x, LINE - 6, 3, 'sea'); return; } if (name === 'wade' && !w.scene) { v.spray(x, BACK, 12, sea, 0, BACK + 30); return; }
    if (name === 'splint') { v.spray(x + HOLE.x, MAST.y, 26, WOOD, 1.2, MAST.y + 10); return; } if (name === 'wood' && w.raft!.loose && w.raft!.jolt) { v.spray(x, MAST.y + 2, 5, WOOD, 0, MAST.y + 8); return; }
    if (name === 'raftbump') { v.spray(r.shore, LINE, 40, [...sea, '#8a93a3'], 0, LINE + 6); v.kick(r.shore, TOP + 60, 1.2); return; } if (!a || Math.abs(a.x - x) > .01) return; const front = facing(a.move), end = r.maw.end, edge = end < 0 ? r.port : r.shore, bx = front || a.move === 'heave' || a.move === 'belly' ? a.x : edge + end * 46, y = front || a.move === 'belly' ? BACK - 2 : floor, mouth = a.x + a.face * 78;
    if (name === 'emerge') { v.spray(bx, y, 90, sea, 0, y + 4); v.spray(bx, y - 30, 50, sea, 0, y + 4); v.flares.add('crown', bx, y + 2, 4, 'sea'); v.flares.add('crown', bx - 40, y + 2, 3, 'sea', 1, 4); v.flares.add('crown', bx + 40, y + 2, 3, 'sea', 1, 7); }
    if (name === 'osink') { v.spray(bx, y, 40, sea, 0, y + 4); v.flares.add('crown', bx, y + 2, 3, 'sea'); }
    if (name === 'mawsnap') { const leap = front ? 0 : a.face * (w.now(a).move ?? 0), px = (front ? a.x : mouth) + leap, py = front ? TOP + a.z + 4 : floor, late = leap ? 3 : 0; // its jaws come down where it lands, not where it leapt from; the planks burst up between its teeth, and the sea comes with it
      v.spray(px, py - 6, 50, WOOD, -a.face * .8, py); v.spray(px, py - 20, 30, sea, a.face * 2, py); v.flares.add('crush', px, py - 5, 3, 'wood', 1, late); for (const d of front ? [-58, 52] : [-a.face * 34]) v.flares.add('crown', px + d, py + 2, 2, 'sea', 1, late + 1); v.kick(px, py, 1.5); v.kick(px, py, -1.5); v.hush = .5; }
    if (name === 'mawslap') { const px = edge - end * 8; v.spray(px, floor - 4, 80, sea, -end * 3, floor); v.flares.add('crown', px, floor + 2, 4, 'sea'); v.flares.add('land', px, floor + 2, 4, v.dirt); v.kick(px, floor, 1.6); v.kick(px, floor, -1.6); v.hush = .4; }
    if (name === 'spurt') { for (const d of [-34, 0, 34]) { v.spray(a.x + d, floor + d * .3, 44, sea, 0, floor + 8); v.flares.add('crown', a.x + d, floor + d * .3 + 2, d ? 3 : 4, 'sea', 1, Math.abs(d) / 12); } v.spray(a.x, floor - 4, 26, WOOD, 0, floor); v.kick(a.x, floor, 1.6); v.kick(a.x, floor, -1.6); v.hush = .4; }
    if (name === 'mawtear') { v.spray(edge, floor, 90, WOOD, end * 2, floor + 10); v.spray(edge, floor - 20, 60, sea, 0, floor + 10); for (let n = 0; n < 6; n++) v.puff(edge + (Math.random() - .5) * 50, BACK + 14 + n * 14, 40 + Math.random() * 20, 9 + Math.random() * 7, 'sea', Math.random() * 6, end * .5, -.3); v.flares.add('crown', edge, floor + 2, 4, 'sea'); v.hush = .5; }
    if (name === 'plank') v.spray(front ? a.x : mouth, floor - 4, 12, WOOD, 0, floor); if (name === 'mawcry') v.howl(front ? a.x : a.x + a.face * 40, y - 84, 4, 'sea', 16); if (name === 'mawhurt') v.bleeds(a, front ? 0 : 40, 70, 34, ['#0b1720', '#1c3a48', '#2c5a6c', '#a8ccc7']);
  }
}
