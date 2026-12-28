// How the three ideas for his full bar look (their rules are in ulti.ts). Each one takes the whole picture away and leaves a few flat tones,
// so for two or three seconds the fight is a painting: the hand of the deep, one cut on pale paper, the shadow behind him.
import { Colossus } from './colossus';
import { cut, FINE, grain, TONES } from './ink';
import { isSmall } from './moves';
import { TIMES, type Feat } from './ulti';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const W = 640, H = 360, CLAW = 340, TOP = STREET.top, half = (v: number) => Math.round(v * FINE) / FINE;
/** Where the hand comes through the water. */
/** Where the sea begins around the arm, and how far it bends down in front of it. */
const SEA = 322, WATER = SEA, DIP = 8;
/** The small light that swims ahead of what comes up. */
const LURE = ['#fff6dc', '#ffd48a', '#b9824a', '#5c4333', '#262532'];
/** So long until a slit has shut. */
const SHUTS = 20;
const WAVE = { ticks: [3, 3, 4, 5, 5, 6, 7, 9], w: 160, h: 173 } as const, WAVES = WAVE.ticks.reduce((a, b) => a + b, 0);
/** Those two stand over everybody else. */
const big = (a: Actor) => a.who === 'giant' || a.who === 'morrow' || a.who === 'sevrin' || a.who === 'stoker';
const part = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const soft = (k: number) => 1 - (1 - k) ** 3;
const NIGHT = ['#060a14', '#0a1120', '#0f1a2e', '#16253d', '#1f3450', '#2b4866'], DUSK = ['#0b0f1a', '#151d2e', '#232f47', '#374862', '#536885', '#7b92ab'], PAPER = ['#aab6c1', '#b6c1ca', '#c3ccd4', '#d0d8de', '#dde3e6', '#e9edec'];

export class Feats {
  private waves: { x: number; y: number; age: number; dir: number }[] = []; private giant!: Colossus; /** Where the great blade has gone through somebody. */ private slits: { x: number; y: number; a: number; long: number; age: number }[] = [];
  constructor(private v: View) {}
  private clawBlack!: HTMLCanvasElement;
  prepare() { this.clawBlack = this.v.tint(this.v.img.claw, '#0a0c12'); this.giant = new Colossus(this.v.img.shade, this.v.shade); this.giant.prepare(); }
  fresh() { this.waves = []; this.slits = []; this.giant.fresh(); }
  /** How far the street has given way to the painting, 0 to 1. */
  static hold(f: Feat | null) {
    if (!f) return 0; const T = TIMES[f.kind], [a, b] = f.kind === 'hand' ? [6, 44] : f.kind === 'line' ? [8, 34] : [2, 22]; return Math.min(part(f.t, a, b), 1 - part(f.t, Math.max(T.free, f.kind === 'shade' ? 162 : 0), T.over - 2));
  }
  tick(w: World | null) {
    this.waves = this.waves.filter(s => ++s.age < WAVES); this.slits = this.slits.filter(s => ++s.age < SHUTS);
    const f = w?.great; if (!w || !f) return;
    const v = this.v, x = f.x, h = w.hero, up = w.land ? Math.round(w.land.high) : 0, SEA = WATER - up; // where the ground has heights the painting stays where it is, and the world is moved under it
    if (f.kind === 'hand') {
      const T = TIMES.hand;
      if (f.t === T.up) { v.spray(x, SEA - 8, 70, ['#d8ecff', '#8ea5c2', '#eaf6ff'], 0, SEA); this.splash(x, 30); }
      if (f.t > T.up && f.t < T.shut && f.t % 3 === 0) v.spray(x + (Math.random() - .5) * 190, 60 - up + Math.random() * 120, 3, ['#9fc4ea', '#6d82a1'], 0, SEA);
      if (f.t === T.shut || (T.squeeze as readonly number[]).includes(f.t)) { for (const s of [1, -1] as const) for (const [o, y] of [[14, 134], [40, 122]]) { v.flares.gush(x + s * o, y - up, o > 20 || f.t === T.shut ? 3 : 2, 'blood', s, o > 20 ? -.2 : -.6); if (o > 20) v.gore.burst('blood', x + s * o, y - up, SEA, s, 1, false); } }
      if (f.t === T.sink) this.splash(x, 0); if (f.t === T.sink + 14) { this.splash(x, 46); v.spray(x, SEA - 8, 60, ['#d8ecff', '#8ea5c2', '#eaf6ff'], 0, SEA); }
    }
    if (f.kind === 'line' && f.t === TIMES.line.fall) for (const a of w.actors) if (a !== h && a.move !== 'dying') {
      const y = TOP + a.z - (big(a) ? 62 : 27); v.flares.gush(a.x + h.face * 8, y, big(a) ? 3 : 2, 'blood', h.face, -.4); v.flares.gush(a.x - h.face * 4, y + 6, big(a) ? 3 : 2, 'blood', -h.face as 1 | -1, -.1); v.gore.burst('blood', a.x + h.face * 8, y, TOP + a.z, h.face, big(a) ? 2 : 1);
    }
    if (f.kind === 'shade') {
      const [gx, gy, face] = this.place(w), [a, b, c] = TIMES.shade.blows; this.giant.tick(f.t, gx, gy, face); if (f.t % 4 === 0 && f.t < 160) for (const d of [-96, 88]) v.puff(gx + d + (Math.random() - .5) * 50, gy - up - 2, 24 + Math.random() * 12, 9 + Math.random() * 6, 'night', Math.random() * 40, -face * .6, -.5);
      if (f.t < 34 && f.t % 2) v.spray(gx + (Math.random() - .5) * 190, gy - up - 4, 3, ['#d8ecff', '#8ea5c2', '#26294c'], 0, gy - up);
      if (f.t === c) { for (let i = 0; i < 4; i++) this.waves.push({ x: x + h.face * (i * 78 - 60), y: TOP + 48, age: -i * 4, dir: h.face }); v.spray(x, TOP - up + 40, 70, ['#d8ecff', '#8ea5c2', '#5b6478'], 0, TOP - up + 44); v.flares.add('crown', x, TOP - up + 44, 4, 'abyss'); v.flares.add('land', x, TOP - up + 46, 4, 'night'); }
      if (f.t === a || f.t === b) for (const o of w.actors) if (o !== h && !w.now(o).gone && o.move !== 'dying' && Math.abs(o.x - w.cam - W / 2) < W / 2 + 40) this.slits.push({ x: o.x, y: TOP + o.z - o.y - (isSmall(o.who) ? 30 : 58), a: (f.t === a ? -1.16 : -.4) * face, long: isSmall(o.who) ? 120 : 210, age: 0 });
    }
  }
  private splash(x: number, wide: number) { for (const d of [-1, 1]) for (let i = 0; i < 2; i++) this.waves.push({ x: x + d * (34 + wide + i * 58), y: SEA + 4 + i * 5, age: -i * 5, dir: d }); }
  private slope(face: number) { return -.16 * face; }

  /* ---------- shared brushes ---------- */
  private washes = new Map<string, HTMLCanvasElement>();
  /** Few flat tones from the top of the picture to the horizon and a second set below it, with torn edges. */
  private wash(name: string, line: number, up: readonly string[], down: readonly string[], see: number) {
    const c = this.v.g, key = name + line; let q = this.washes.get(key);
    if (!q) {
      const w = (W + 24) * FINE, h = (H + 24) * FINE; q = document.createElement('canvas'); q.width = w; q.height = h; const g = q.getContext('2d')!, d = g.createImageData(w, h), px = new Uint32Array(d.data.buffer), tones = [up, down].map(l => l.map(s => this.v.ink.color(s)));
      for (let j = 0; j < h; j++) { const y = j / FINE, sky = y - 12 < line, t = tones[sky ? 0 : 1], k = sky ? Math.max(0, (y - 12) / line) ** 1.35 : ((y - 12 - line) / (H + 12 - line)) ** .7;
        for (let i = 0; i < w; i++) { const x = i / FINE, u = k * (t.length - 1) + (sky ? (grain(x * .017, y * .075) - .5) * 1.7 * (1 - k * .8) : (grain(x * .02, y * .3) - .5) * .7); px[j * w + i] = t[Math.max(0, Math.min(t.length - 1, Math.round(u)))]; } }
      g.putImageData(d, 0, 0); this.washes.set(key, q);
    }
    c.save(); c.globalAlpha *= see; c.drawImage(q, -12, -12, W + 24, H + 24); c.restore();
  }
  /** The arm stands in the water: what one sees of it ends in the curve that the sea draws around something round. */
  private claw(pose: number, x: number, sunk: number, sheet: CanvasImageSource = this.v.img.claw, wide = 68) {
    const c = this.v.g, high = Math.round(CLAW - sunk); if (high <= 0) return; c.save(); c.beginPath(); c.rect(x - CLAW, SEA - CLAW * 2, CLAW * 2, CLAW * 2); for (let e = 0; e < DIP; e += .5) { const r = half(wide * Math.sqrt(1 - (e / DIP) ** 2)); c.rect(x - r, SEA + e, r * 2, .5); } c.clip();
    c.drawImage(sheet, pose * CLAW * FINE, 0, CLAW * FINE, high * FINE, Math.round(x - CLAW / 2), SEA + DIP - high, CLAW, high); c.restore();
  }
  /** And there it whitens: a torn bright line close to the arm, small crests that climb it, rings that run out and fall apart. */
  private foam(x: number, wide: number, see: number) {
    const i = this.v.ink, t = this.v.time; for (let n = 3; n >= 0; n--) {
      const k = n ? (t * .009 + n / 3) % 1 : 0, r = wide * (1.02 + k * .8), ry = DIP * (1.02 + k * 1.6), gap = n ? .4 + k * .45 : .16, near = i.color(k < .35 ? '#a8c4e8' : k < .7 ? '#6c7f9d' : '#37415c');
      for (let a = -.42, last = -1e4; a <= Math.PI + .42; a += .3 / r) { const px = Math.round(x + Math.cos(a) * r); if (px === last) continue; last = px; const g = grain(a * (n ? 6 : 11) + n * 7.1, t * (n ? .01 : .05)); if (g < gap || !n && see < .4) continue; const py = Math.round(SEA + Math.sin(a) * ry + (n ? 0 : (grain(a * 23, t * .07) - .5) * 2)); i.dot(px, py, n ? near : i.color(g > .45 ? '#f2faff' : '#a8c4e8')); if (!n) { i.dot(px, py + 1, i.color(g > .55 ? '#a8c4e8' : '#5c6b8c')); if (g > .62) i.dot(px, py - 1, i.color('#dcebfa')); } }
    }
    for (let m = 0; m < 23; m++) { const a = -.12 + (m + grain(m * 5.3, 2.1) * .8) / 23 * (Math.PI + .24), s = (t * .021 + grain(m * 1.9, 7.7) * 3) % 1, h = Math.sin(s * Math.PI) * (3 + grain(m * 3.7, 5.5) * 13) * see, bx = x + Math.cos(a) * wide * 1.02, by = SEA + Math.sin(a) * DIP + 1.5, lean = Math.cos(a) * .55 + (grain(m * 8.1, 3.3) - .5) * .5; if (h < 1.5) continue;
      for (let up = 0; up <= h; up++) { const u = up / h, hw = (1 - u) ** 1.4 * (1.2 + h * .2), mx = bx + lean * up * (.5 + u * .8); for (let q = -Math.round(hw); q <= hw; q++) { const rim = Math.abs(q) > hw - 1 || u > .8; if (rim || grain(q * 1.9 + m, up * 1.1 - t * .05) > .62) i.dot(mx + q, by - up, i.color(rim ? u > .45 ? '#f2faff' : '#a8c4e8' : '#6c7f9d')); else i.dot(mx + q, by - up, i.color('#101d36')); } }
      if (s > .45 && s < .9) i.dot(bx + lean * h * 1.6, by - h - 2 - (s - .45) * 9, i.color('#dcebfa')); }
    i.flush(this.v.g);
  }
  /** Returns whether there were any, because he stands in front of them. */
  drawWaves(cam: number) {
    const c = this.v.g; for (const s of this.waves) {
      if (s.age < 0) continue; let i = 0, left = s.age; while (i < 7 && left >= WAVE.ticks[i]) left -= WAVE.ticks[i++];
      c.save(); c.translate(Math.round(s.x - cam + s.dir * s.age * .9), Math.round(s.y)); if (s.dir < 0) c.scale(-1, 1); if (i === 7) c.globalAlpha = 1 - left / WAVE.ticks[7];
      c.drawImage(this.v.img.wave, i * WAVE.w * FINE, 0, WAVE.w * FINE, WAVE.h * FINE, -WAVE.w / 2, -WAVE.h + 6, WAVE.w, WAVE.h); c.restore();
    }
    return this.waves.length > 0;
  }

  /** Everything that lies behind the figures. */
  back(w: World, f: Feat, line: number) {
    const c = this.v.g, k = Feats.hold(f), see = w.land ? 1 : .9; if (k <= 0) return; // walls would be seen through it, a sky and a street are not
    if (f.kind === 'hand') { c.save(); c.globalAlpha = k; this.wash('hand', line, NIGHT, ['#0c1628', '#091120', '#070d19'], see); c.restore(); this.water(w, f, line, k); }
    else if (f.kind === 'line') this.paper(w, f, line, k);
    else { c.save(); c.globalAlpha = k; this.wash('shade', line, DUSK, ['#2a374d', '#1c263a', '#111827'], see); c.restore(); this.shadow(w, f, k); }
  }
  /** Black water runs out from the blade over the whole street. Under it a small light swims to them. */
  private water(w: World, f: Feat, line: number, k: number) {
    const T = TIMES.hand, v = this.v, c = v.g, h = w.hero, x0 = h.x + h.face * 50 - w.cam, y0 = TOP + h.z, r = (f.t - T.plant) * 17, gx = f.x - w.cam; if (r <= 0) return;
    c.save(); c.globalAlpha = k; c.beginPath(); c.rect(-12, line, W + 24, H - line + 12); c.clip(); c.beginPath(); c.ellipse(x0, y0, r, r * .3, 0, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#03060d'; c.fillRect(-12, line, W + 24, H - line + 12);
    // what stands on it stands in it too, upside down
    c.globalAlpha = k * .42; for (const a of w.actors) if (!w.now(a).gone) { c.save(); c.translate(0, (TOP + a.z) * 2 + 1); c.scale(1, -1); v.sprite(a.who, v.shows(a, w), a.x - w.cam, TOP + a.z - a.y, a.face, '#0a1424'); c.restore(); }
    c.globalAlpha = k;
    for (let i = 0; i < 90; i++) { const y = line + 2 + (i * 37 % (H - line)), deep = (y - line) / (H - line), long = 4 + deep * 34 * grain(i * 3.1, 7), x = ((i * 113.7 + Math.sin(v.time / 50 + i) * 9 - w.cam * (.6 + deep * .4)) % 700 + 700) % 700 - 30; c.fillStyle = i % 5 ? '#0e1c33' : '#29486e'; c.fillRect(Math.round(x), y, Math.round(long), 1); }
    const go = soft(part(f.t, T.call, T.up - 4)), near = part(f.t, T.call + 14, T.up + 6);
    if (near > 0 && f.t < T.sink) { c.fillStyle = '#000'; for (let i = -16; i <= 16; i++) { const q = Math.round(118 * near * Math.sqrt(1 - i * i / 272)); c.fillRect(gx - q, 306 + i, q * 2, 1); } } // something large comes up under them
    if (f.t > T.call && f.t < T.up + 4) { const x = Math.round(x0 + (gx - x0) * go), y = Math.round(y0 + 10 + (308 - y0 - 10) * go), R = 44 + Math.sin(v.time / 5) * 3, L = LURE.map(q => v.ink.color(q)), at = v.time >> 2;
      for (let j = -15; j <= 15; j++) for (let i = -46; i <= 46; i++) { const d = Math.hypot(i / R, j / R * 2.9), n = grain(i * .11 + at * .7, j * 1.7 + 40) * .75 + grain(i * .4, j * 2.3 + at) * .25, lit = d * (1.05 + d * .5) + (n - .5) * 1.1; if (d < 1 && lit < .92) v.ink.dot(x + i, y + j, L[d < .1 ? 0 : Math.max(1, Math.min(4, Math.floor(lit * 4.6 + 1)))]); } // seen through water, which breaks it into threads
      v.ink.flush(c); }
    c.restore();
    if (r < 700) { v.ink.surge(x0, y0, r, Math.max(.25, 1 - r / 640), 'abyss'); v.ink.flush(c); }
    if (f.t > T.up && f.t < T.sink + 20) { v.flares.put(c, 'ring', f.t / 7, gx, SEA - 1, 4, 'cold'); }
    if (f.t >= T.up && f.t < T.shut - 3) { const up = soft(part(f.t, T.up, T.up + 15)); this.claw(0, gx + (f.t > T.up + 15 ? v.time >> 2 & 1 : 0), CLAW * (1 - up), this.v.img.claw, 34 + 34 * up); this.foam(gx, 34 + 34 * up, .5 + up * .5); }
  }
  /** Pale paper, one dark sun, and nobody moves. */
  private paper(w: World, f: Feat, line: number, k: number) {
    const v = this.v, c = v.g, T = TIMES.line, h = w.hero, x0 = h.x - w.cam, y0 = TOP + h.z - 30, r = k * k * 740; c.save(); if (k < 1) { c.beginPath(); c.arc(x0, y0, r, 0, Math.PI * 2); c.clip(); }
    this.wash('line', line, PAPER, ['#d3d9dd', '#c6cdd3', '#b3bcc4'], w.land ? 1 : .86);
    const sx = Math.round(W / 2 + (f.x - w.cam - W / 2) * .35), sy = line - 84; c.fillStyle = '#f7f8f6'; for (let i = -68; i <= 68; i++) { const q = Math.round(Math.sqrt(68 * 68 - i * i)); c.fillRect(sx - q, sy + i, q * 2, 1); } // a moon as pale as the paper
    c.fillStyle = '#9aa5af'; for (const a of w.actors) if (!w.now(a).gone) { const wide = big(a) ? 62 : 30, y = Math.round(TOP + a.z); for (let i = -2; i <= 2; i++) c.fillRect(Math.round(a.x - w.cam) - wide + i * i * 4, y + i, (wide - i * i * 4) * 2, 1); }
    if (f.t >= T.fall) for (const a of w.actors) if (a !== h && a.move !== 'dying') { // the paper takes the colour
      v.gore.paper(v.ink, a.x - w.cam, TOP + a.z - (big(a) ? 62 : 27), h.face, big(a) ? 1.7 : 1, soft(part(f.t, T.fall, T.fall + 8)), a.id);
    }
    v.ink.flush(c); c.fillStyle = '#20242c'; for (let i = 0; i < 26; i++) { const slow = f.t > T.cut && f.t < T.fall ? T.cut + (f.t - T.cut) * .12 : f.t, x = ((i * 97.3 - slow * (.5 + i % 3 * .3)) % 680 + 680) % 680 - 20, y = (i * 53.7 + slow * (.6 + i % 4 * .22)) % 380 - 10; c.fillRect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, 1); } // ash
    c.restore();
  }
  /** The moon that stands behind it, in a ring or two of haze, so the black body always has something bright at its back. */
  private moon(x: number, y: number, see: number) {
    const R = 128; if (!this.disc) {
      const D = R * 2 * FINE, q = this.disc = document.createElement('canvas'); q.width = q.height = D; const g = q.getContext('2d')!, d = g.createImageData(D, D), px = new Uint32Array(d.data.buffer), tones = ['#d3dde6', '#b9c8d6', '#93a9c0', '#6f88a5'].map(s => this.v.ink.color(s));
      for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { const x = i / FINE, y = j / FINE, r = Math.hypot(x - R, y - R), n = grain(x * .05, y * .05), u = r < 82 ? (n > .56 ? 1 : 0) + (r > 78 ? 1 : 0) : 2 + (r - 82) / 22; if (r < R - 1) px[j * D + i] = tones[Math.min(3, Math.floor(u + (r < 82 ? 0 : cut(i >> 1, j >> 1))))]; }
      g.putImageData(d, 0, 0);
    }
    const c = this.v.g; c.save(); c.globalAlpha *= see; c.drawImage(this.disc, Math.round(x - R), Math.round(y - R), R * 2, R * 2); c.restore();
  }
  private disc: HTMLCanvasElement | null = null;
  /** Where the giant stands: a little behind him, and never so close to the edge that it can't be seen. */
  private place(w: World): [x: number, y: number, face: number] { const h = w.hero, x = h.x - w.cam - h.face * 46; return [Math.max(150, Math.min(W - 150, x)) + w.cam, TOP + 33, h.face]; }
  private shadow(w: World, f: Feat, k: number) {
    const v = this.v, c = v.g, T = TIMES.shade, [gx, y, face] = this.place(w), x = gx - w.cam, up = soft(part(f.t, 2, 30));
    this.moon(x + face * 30, y - 60 - 118 * up, k);
    c.save(); c.globalAlpha = k * .5; c.fillStyle = '#93a9c0'; for (let i = 0; i < 80; i++) { const v0 = 9 + i % 4, rx = ((i * 97.3 - face * f.t * 5.2) % 700 + 700) % 700 - 30, ry = (i * 53.7 + f.t * v0) % 400 - 20; for (let j = 0; j < 7; j++) c.fillRect(Math.round(rx - face * j * .5), Math.round(ry + j), 1, 1); } c.restore(); // rain on the wind
    this.giant.draw(c, v.ink, f.t, Math.round(x), y, face); v.ink.flush(c); v.ink.stroke(this.giant.trail, w.cam, 'cold');
    const since = f.t - T.blows[1], c5 = TONES.cold; if (since >= 0 && since < 17) { const p = since / 17, far = face * (190 + 330 * soft(part(since, 0, 4))); v.ink.needle(x + far * .62, y - 155, 0, Math.abs(far) * 1.5, 26 * (1 - p) ** 1.5 + 1, v.ink.color(c5[since < 4 ? 0 : 1]), v.ink.color(c5[since < 8 ? 2 : 3]), p * .75); }
    const split = f.t - T.blows[2]; if (split >= 0) { // the street breaks open under the last one, and the sea stands in the crack
      const long = 760 * soft(part(split, 0, 7)), wide = 15 * (1 - part(split, 26, T.over - T.blows[2])), mid = x + face * 200; if (wide > .6) { v.ink.needle(mid, y + 7, 0, long, wide, v.ink.color('#04070d'), v.ink.color(c5[split < 9 ? 0 : split < 22 ? 2 : 3]), .05); if (split < 30) for (let i = 0; i < 9; i++) { const a = grain(i * 7.7, 3) * Math.PI * 2, r = (40 + grain(i * 3.1, 9) * 90) * soft(part(split, 0, 9)); v.ink.needle(mid - face * 10 + Math.cos(a) * r * .8, y + 7 + Math.sin(a) * r * .2, Math.atan2(Math.sin(a) * .25, Math.cos(a)), r * 1.5, wide * .35, v.ink.color('#04070d'), v.ink.color(c5[split < 9 ? 1 : 3]), Math.max(0, split - 16) / 15); } }
    }
    v.ink.flush(c);
  }

  /** Draws a figure itself if the painting wants it otherwise. */
  figure(a: Actor, w: World, f: Feat): boolean {
    const v = this.v, c = v.g, s = w.now(a), x = a.x - w.cam, y = TOP + a.z - a.y, cut = f.t - TIMES.line.fall;
    if (f.kind === 'hand' && a.who === 'giant' && f.t >= TIMES.hand.shut && f.t < TIMES.hand.sink + 14) { // only his bell hangs out of the fist
      c.save(); c.beginPath(); c.rect(a.face > 0 ? f.x - w.cam + 30 : f.x - w.cam - 30 - W, -12, W, H + 24); c.clip(); v.actor(a, w, w.cam, Feats.hold(f)); c.restore(); return true;
    }
    if (f.kind !== 'line' || Feats.hold(f) < .5) return false;
    if (s.gone) return true;
    const black = '#0a0c12'; if (!isSmall(a.who) || cut < 0) { v.sprite(a.who, s.pic, x, y, a.face, black); return true; }
    // both halves, one of them sliding down along the cut
    const m = Math.tan(this.slope(w.hero.face)), my = y - 26, d = soft(part(cut, 2, 26)) * 17 * w.hero.face;
    for (const up of [true, false]) { c.save(); if (up) c.translate(Math.round(d), Math.round(d * m + Math.abs(d) * .12)); c.beginPath(); c.moveTo(x - 90, my - 90 * m); c.lineTo(x + 90, my + 90 * m); c.lineTo(x + 90, up ? my - 90 : my + 90); c.lineTo(x - 90, up ? my - 90 : my + 90); c.closePath(); c.clip(); v.sprite(a.who, s.pic, x, y, a.face, black); c.restore(); }
    return true;
  }
  /** Something as large as a house has gone through them, and for a moment one sees through: a slit that is widest at once, shuts, and falls to threads. */
  private slit(cam: number, up: number) {
    const i = this.v.ink, c = TONES.cold.map(q => i.color(q)); for (const s of this.slits) { const p = s.age / SHUTS, k = 1 - p; i.needle(s.x - cam, s.y + up, s.a, s.long * (.72 + .28 * soft(Math.min(1, s.age / 4))), 1 + 15 * k ** 2.6, c[s.age < 7 ? 0 : s.age < 13 ? 1 : 2], c[s.age < 3 ? 1 : s.age < 9 ? 2 : 3], Math.max(0, p - .16) * .95); }
  }
  /** Everything in front of the figures. */
  front(w: World, f: Feat) {
    const v = this.v, c = v.g, h = w.hero, him = () => v.sprite('hero', v.shows(h, w), h.x - w.cam, TOP + h.z - h.y, h.face, '#0a0c12'), all = (s: string) => { c.fillStyle = s; c.fillRect(-14, -14, W + 28, H + 28); };
    if (f.kind === 'hand') {
      const T = TIMES.hand, x = f.x - w.cam, now = f.t - T.shut;
      if (now >= -3 && now < 0) { this.claw(1, x, 0); this.foam(x, 68, 1); }
      if (now >= 0 && f.t < T.sink + 18) {
        const red = (T.squeeze as readonly number[]).some(q => f.t >= q && f.t < q + 2), sunk = CLAW * part(f.t, T.sink, T.sink + 17) ** 2;
        if (now < 6 || red) { all(now < 3 ? '#e4edf5' : '#9c1226'); this.claw(2, x, 0, this.clawBlack, W); c.drawImage(this.clawBlack, 2 * CLAW * FINE, CLAW * FINE - 2, CLAW * FINE, 1, Math.round(x - CLAW / 2), SEA + DIP - 1, CLAW, H - SEA + 14); him(); } else { this.claw(2, x + (f.t < T.sink ? v.time >> 1 & 1 : 0), sunk, v.img.claw, 82 - 46 * Math.min(1, sunk / 150)); this.foam(x, 82 - 46 * Math.min(1, sunk / 150), 1); }
      }
    }
    if (f.kind === 'line') {
      const T = TIMES.line, since = f.t - T.cut, a = this.slope(h.face), y = TOP + 8;
      if (f.t > T.cut - 14 && f.t <= T.cut) v.flares.put(c, 'glint', (f.t - T.cut + 14) / 2.4 - .5, h.x - w.cam - h.face * 56, TOP + h.z - 11, 3, 'cold');
      if (since > 0 && since < 3) { all('#04050a'); v.ink.needle(W / 2, y, a, 900, since === 1 ? 4 : 10, v.ink.color('#ffffff'), v.ink.color('#cfeaff')); }
      else if (since >= 3 && since < 5) all('#ffffff'); else if (since >= 5 && since < 29) { const s = v.ink.color(['#2a2e38', '#6b7683', '#9ba6b0'][(since - 5) / 8 | 0]); v.ink.needle(W / 2, y, a, 900, 1, s, s); }
    }
    if (f.kind === 'shade') { this.slit(w.cam, w.land ? Math.round(w.land.high) : 0); const since = f.t - TIMES.shade.blows[2]; if (since >= 0 && since < 5) { all(since < 3 ? '#e4edf5' : '#9c1226'); const [gx, y, face] = this.place(w); this.giant.draw(c, v.ink, f.t, Math.round(gx - w.cam), y, face, v.ink.color('#0a0c12')); v.ink.flush(c); v.sprite('hero', v.shows(h, w), h.x - w.cam, TOP + h.z - h.y, h.face, '#e0203c'); } }
    v.ink.flush(c);
  }
}
