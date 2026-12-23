// How the three ideas for his full bar look (their rules are in ulti.ts). Each one takes the whole picture away and leaves a few flat tones,
// so for two or three seconds the fight is a painting: the hand of the deep, one cut on pale paper, the shadow behind him.
import { grain, TONES, TRAIL, type Slice } from './ink';
import { MOVES } from './moves';
import { TIMES, type Feat } from './ulti';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const W = 640, H = 360, CLAW = 340, TOP = STREET.top;
/** Where the hand comes through the water, and how much larger than the man his shadow is. */
const SEA = 326, GIANT = .42 * 471 / 49.7;
const WAVE = { ticks: [3, 3, 4, 5, 5, 6, 7, 9], w: 160, h: 173 } as const, WAVES = WAVE.ticks.reduce((a, b) => a + b, 0);
const part = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const soft = (k: number) => 1 - (1 - k) ** 3;
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const NIGHT = ['#060a14', '#0a1120', '#0f1a2e', '#16253d', '#1f3450', '#2b4866'], DUSK = ['#0b0f1a', '#151d2e', '#232f47', '#374862', '#536885', '#7b92ab'], PAPER = ['#aab6c1', '#b6c1ca', '#c3ccd4', '#d0d8de', '#dde3e6', '#e9edec'];

export class Feats {
  private waves: { x: number; y: number; age: number; dir: number }[] = []; private trail: Slice[] = []; private last = ''; private blade: readonly number[] | null = null; private far = 0;
  constructor(private v: View) {}
  fresh() { this.waves = []; this.trail = []; this.last = ''; this.blade = null; }
  /** How far the street has given way to the painting, 0 to 1. */
  static hold(f: Feat | null) {
    if (!f) return 0; const T = TIMES[f.kind], [a, b] = f.kind === 'hand' ? [6, 44] : f.kind === 'line' ? [8, 34] : [2, 22]; return Math.min(part(f.t, a, b), 1 - part(f.t, Math.max(T.free, f.kind === 'shade' ? 162 : 0), T.over - 2));
  }
  tick(w: World | null) {
    this.waves = this.waves.filter(s => ++s.age < WAVES); this.trail = this.trail.filter(s => ++s.age < TRAIL);
    const f = w?.great; if (!w || !f) return;
    const v = this.v, x = f.x, h = w.hero;
    if (f.kind === 'hand') {
      const T = TIMES.hand;
      if (f.t === T.up) { v.spray(x, SEA - 8, 70, ['#d8ecff', '#7fa9d8', '#eaf6ff'], 0, SEA); this.splash(x, 30); }
      if (f.t > T.up && f.t < T.shut && f.t % 3 === 0) v.spray(x + (Math.random() - .5) * 190, 60 + Math.random() * 120, 3, ['#9fc4ea', '#5d86b8'], 0, SEA);
      if (f.t === T.shut || (T.squeeze as readonly number[]).includes(f.t)) { const n = f.t === T.shut ? 90 : 46; v.spray(x, 128, n, ['#c4202b', '#8f1019', '#f0304a'], 0, SEA); v.mark('spikes', x, 122, 20, n, 'blood', f.t); }
      if (f.t === T.sink) this.splash(x, 0); if (f.t === T.sink + 14) { this.splash(x, 46); v.spray(x, SEA - 8, 60, ['#d8ecff', '#7fa9d8', '#eaf6ff'], 0, SEA); }
    }
    if (f.kind === 'line' && f.t === TIMES.line.fall) for (const a of w.actors) if (a !== h && a.move !== 'dying') {
      const y = TOP + a.z - (a.who === 'giant' ? 62 : 27); v.spray(a.x, y, a.who === 'giant' ? 120 : 60, ['#c4202b', '#8f1019', '#e02a3c'], h.face * .9, TOP + a.z); v.mark('gash', a.x, y, 26, a.who === 'giant' ? 360 : 230, 'blood', this.slope(h.face));
    }
    if (f.kind === 'shade') {
      this.swing(w, f); const [a, b, c] = TIMES.shade.blows;
      if (f.t === c) { for (let i = 0; i < 4; i++) this.waves.push({ x: x + h.face * (i * 78 - 60), y: TOP + 48, age: -i * 4, dir: h.face }); v.spray(x, TOP + 40, 70, ['#d8ecff', '#7fa9d8', '#5b6478'], 0, TOP + 44); v.mark('ring', x, TOP + 30, 22, 190, 'cold'); }
      if (f.t === a || f.t === b) v.mark('ring', x, TOP - 4, 16, 90, 'cold');
    }
  }
  private splash(x: number, wide: number) { for (const d of [-1, 1]) for (let i = 0; i < 2; i++) this.waves.push({ x: x + d * (34 + wide + i * 58), y: SEA + 4 + i * 5, age: -i * 5, dir: d }); }
  private slope(face: number) { return -.16 * face; }

  /* ---------- shared brushes ---------- */
  private washes = new Map<string, HTMLCanvasElement>();
  /** Few flat tones from the top of the picture to the horizon and a second set below it, broken into each other pixel by pixel. */
  private wash(name: string, line: number, up: readonly string[], down: readonly string[], see: number) {
    const c = this.v.g, key = name + line; let q = this.washes.get(key);
    if (!q) {
      q = document.createElement('canvas'); q.width = W + 24; q.height = H + 24; const g = q.getContext('2d')!, d = g.createImageData(q.width, q.height), px = new Uint32Array(d.data.buffer), tones = [up, down].map(l => l.map(s => this.v.ink.color(s)));
      for (let y = 0; y < q.height; y++) { const sky = y - 12 < line, t = tones[sky ? 0 : 1], k = sky ? Math.max(0, (y - 12) / line) ** 1.35 : ((y - 12 - line) / (H + 12 - line)) ** .7;
        for (let x = 0; x < q.width; x++) { const u = k * (t.length - 1) + (sky ? (grain(x * .017, y * .075) - .5) * 1.7 * (1 - k * .8) : (grain(x * .02, y * .3) - .5) * .7) + (DITHER[(y & 3) * 4 + (x & 3)] / 16 - .5) * .85; px[y * q.width + x] = t[Math.max(0, Math.min(t.length - 1, Math.round(u)))]; } }
      g.putImageData(d, 0, 0); this.washes.set(key, q);
    }
    c.save(); c.globalAlpha *= see; c.drawImage(q, -12, -12); c.restore();
  }
  private claw(pose: number, x: number, sunk: number, sheet: CanvasImageSource = this.v.img.claw) {
    const c = this.v.g, high = Math.round(CLAW - sunk); if (high <= 0) return; c.drawImage(sheet, pose * CLAW, 0, CLAW, high, Math.round(x - CLAW / 2), SEA - high, CLAW, high);
  }
  /** Returns whether there were any, because he stands in front of them. */
  drawWaves(cam: number) {
    const c = this.v.g; for (const s of this.waves) {
      if (s.age < 0) continue; let i = 0, left = s.age; while (i < 7 && left >= WAVE.ticks[i]) left -= WAVE.ticks[i++];
      c.save(); c.translate(Math.round(s.x - cam + s.dir * s.age * .9), Math.round(s.y)); if (s.dir < 0) c.scale(-1, 1); if (i === 7) c.globalAlpha = 1 - left / WAVE.ticks[7];
      c.drawImage(this.v.img.wave, i * WAVE.w, 0, WAVE.w, WAVE.h, -WAVE.w / 2, -WAVE.h + 6, WAVE.w, WAVE.h); c.restore();
    }
    return this.waves.length > 0;
  }

  /** Everything that lies behind the figures. */
  back(w: World, f: Feat, line: number) {
    const c = this.v.g, k = Feats.hold(f); if (k <= 0) return;
    if (f.kind === 'hand') { c.save(); c.globalAlpha = k; this.wash('hand', line, NIGHT, ['#0c1628', '#091120', '#070d19'], .9); c.restore(); this.water(w, f, line, k); }
    else if (f.kind === 'line') this.paper(w, f, line, k);
    else { c.save(); c.globalAlpha = k; this.wash('shade', line, DUSK, ['#2a374d', '#1c263a', '#111827'], .9); c.restore(); this.shadow(w, f, k); }
  }
  /** Black water runs out from the blade over the whole street. Under it a small light swims to them. */
  private water(w: World, f: Feat, line: number, k: number) {
    const T = TIMES.hand, v = this.v, c = v.g, h = w.hero, x0 = h.x + h.face * 72 - w.cam, y0 = TOP + h.z, r = (f.t - T.plant) * 17, gx = f.x - w.cam; if (r <= 0) return;
    c.save(); c.globalAlpha = k; c.beginPath(); c.rect(-12, line, W + 24, H - line + 12); c.clip(); c.beginPath(); c.ellipse(x0, y0, r, r * .3, 0, 0, Math.PI * 2); c.clip();
    c.fillStyle = '#03060d'; c.fillRect(-12, line, W + 24, H - line + 12);
    // what stands on it stands in it too, upside down
    c.globalAlpha = k * .42; for (const a of w.actors) if (!w.now(a).gone) { c.save(); c.translate(0, (TOP + a.z) * 2 + 1); c.scale(1, -1); v.sprite(a.who, w.now(a).pic, a.x - w.cam, TOP + a.z - a.y, a.face, v.tinted[a.who + 'dusk']); c.restore(); }
    c.globalAlpha = k;
    for (let i = 0; i < 90; i++) { const y = line + 2 + (i * 37 % (H - line)), deep = (y - line) / (H - line), long = 4 + deep * 34 * grain(i * 3.1, 7), x = ((i * 113.7 + Math.sin(v.time / 50 + i) * 9 - w.cam * (.6 + deep * .4)) % 700 + 700) % 700 - 30; c.fillStyle = i % 5 ? '#0e1c33' : '#29486e'; c.fillRect(Math.round(x), y, Math.round(long), 1); }
    const go = soft(part(f.t, T.call, T.up - 4)), near = part(f.t, T.call + 14, T.up + 6);
    if (near > 0 && f.t < T.sink) { c.fillStyle = '#000'; for (let i = -16; i <= 16; i++) { const q = Math.round(118 * near * Math.sqrt(1 - i * i / 272)); c.fillRect(gx - q, 306 + i, q * 2, 1); } } // something large comes up under them
    if (f.t > T.call && f.t < T.up + 4) { const x = Math.round(x0 + (gx - x0) * go), y = Math.round(y0 + 10 + (308 - y0 - 10) * go), R = 34 + Math.sin(v.time / 5) * 3; c.globalCompositeOperation = 'lighter'; c.drawImage(v.warm, x - R, y - R * .4, R * 2, R * .8); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#ffd48a'; c.fillRect(x - 3, y, 7, 1); c.fillStyle = '#fff6dc'; c.fillRect(x - 1, y - 1, 3, 2); }
    c.restore();
    if (r < 700) { v.ink.surge(x0, y0, r, Math.max(.25, 1 - r / 640)); v.ink.flush(c); }
    if (f.t > T.up && f.t < T.sink + 20) { const s = (f.t * 2.3) % 40; for (const q of [s, s + 40]) v.ink.ring(gx, SEA - 2, 66 + q, (66 + q) * .16, v.ink.color(TONES.cold[q < 40 ? 2 : 3]), q / 110); v.ink.flush(c); }
    if (f.t >= T.up && f.t < T.shut - 3) { const up = soft(part(f.t, T.up, T.up + 15)); this.claw(0, gx + (f.t > T.up + 15 ? v.time >> 2 & 1 : 0), CLAW * (1 - up)); }
  }
  /** Pale paper, one dark sun, and nobody moves. */
  private paper(w: World, f: Feat, line: number, k: number) {
    const v = this.v, c = v.g, T = TIMES.line, h = w.hero, x0 = h.x - w.cam, y0 = TOP + h.z - 30, r = k * k * 740; c.save(); if (k < 1) { c.beginPath(); c.arc(x0, y0, r, 0, Math.PI * 2); c.clip(); }
    this.wash('line', line, PAPER, ['#d3d9dd', '#c6cdd3', '#b3bcc4'], .86);
    const sx = Math.round(W / 2 + (f.x - w.cam - W / 2) * .35), sy = line - 84; c.fillStyle = '#f7f8f6'; for (let i = -68; i <= 68; i++) { const q = Math.round(Math.sqrt(68 * 68 - i * i)); c.fillRect(sx - q, sy + i, q * 2, 1); } // a moon as pale as the paper
    c.fillStyle = '#9aa5af'; for (const a of w.actors) if (!w.now(a).gone) { const wide = a.who === 'giant' ? 62 : 30, y = Math.round(TOP + a.z); for (let i = -2; i <= 2; i++) c.fillRect(Math.round(a.x - w.cam) - wide + i * i * 4, y + i, (wide - i * i * 4) * 2, 1); }
    if (f.t >= T.fall) for (const a of w.actors) if (a !== h && a.move !== 'dying') { // the paper takes the colour
      this.stain(a.x - w.cam, TOP + a.z - (a.who === 'giant' ? 62 : 27), h.face, a.who === 'giant' ? 1.7 : 1, soft(part(f.t, T.fall, T.fall + 8)), a.id);
    }
    v.ink.flush(c); c.fillStyle = '#20242c'; for (let i = 0; i < 26; i++) { const slow = f.t > T.cut && f.t < T.fall ? T.cut + (f.t - T.cut) * .12 : f.t, x = ((i * 97.3 - slow * (.5 + i % 3 * .3)) % 680 + 680) % 680 - 20, y = (i * 53.7 + slow * (.6 + i % 4 * .22)) % 380 - 10; c.fillRect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, 1); } // ash
    c.restore();
  }
  /** Blood thrown over the paper with the sweep of the blade: a few heavy strokes in one narrow fan, and drops ahead of them. */
  private stain(x: number, y: number, face: number, big: number, grow: number, seed: number) {
    const v = this.v, red = ['#a5132f', '#861024', '#c01a34'].map(s => v.ink.color(s)); v.ink.puff(x + face * 8 * big, y, 24 * big * grow, .12, seed * 3 + 1, 'blood');
    for (let i = 0; i < 8; i++) { const an = -.42 + (i / 7 - .5) * 1.15 + (grain(i * 7.1, seed) - .5) * .3, long = (58 + grain(i * 3.3, seed * 5.7) * 120) * big * grow, wide = (5 + grain(i * 5.9, seed * 2.3) * 12) * big, col = red[i % 3]; v.ink.needle(x + Math.cos(an) * long * .46 * face, y + Math.sin(an) * long * .46, face > 0 ? an : Math.PI - an, long, wide, col, col, .08); }
    for (let i = 0; i < 46; i++) { const an = -.42 + (grain(i * 2.7, seed + 3) - .5) * 2.1, far = (40 + grain(i * 4.1, seed + 8) * 210) * big * grow, R = Math.round((1 - far / (290 * big)) * 3.4 * grain(i * 1.9, seed)), px = x + Math.cos(an) * far * face, py = y + Math.sin(an) * far + far * far * .0009; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) if (a * a + b * b <= R * R + 1) v.ink.dot(px + a, py + b, red[i % 3]); }
  }
  /** His own shape, many times as large. It grows out of the ground and is always a moment late. */
  private shadow(w: World, f: Feat, k: number) {
    const v = this.v, c = v.g, h = w.hero, T = TIMES.shade, pic = this.late(f)[0], q = v.shade[pic]; if (!q) return;
    const grow = soft(part(f.t, 5, 28)) * (1 - part(f.t, T.sink, T.over - 6) ** 2), x = h.x - w.cam - h.face * 30, y = TOP + 34; if (grow <= 0) return;
    c.save(); c.globalAlpha = Math.min(1, k * 1.4); c.translate(Math.round(x), y); c.scale(h.face, grow); c.drawImage(v.img.shade, q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); c.restore();
    v.ink.stroke(this.trail, w.cam, 'cold');
    const since = f.t - T.blows[1], c5 = TONES.cold; if (since >= 0 && since < 17) { const p = since / 17, far = h.face * (150 + 330 * soft(part(since, 0, 4))), ty = y - 31 * GIANT; v.ink.needle(x + far * .62, ty, 0, Math.abs(far) * 1.5, 30 * (1 - p) ** 1.5 + 1, v.ink.color(c5[since < 4 ? 0 : 1]), v.ink.color(c5[since < 8 ? 2 : 3]), p * .75); }
    v.ink.flush(c);
  }
  /** What he did a moment ago: the picture, and where its blade was. */
  private late(f: Feat): [pic: string, blade: readonly number[] | null] {
    let left = Math.max(0, f.t - TIMES.shade.late), pic = 's16', blade: readonly number[] | null = null;
    for (const s of MOVES.hero.shade.steps) { if (this.v.shade[s.pic]) pic = s.pic; blade = s.blade ?? null; if ((left -= s.ticks) < 0) break; } return [pic, blade];
  }
  /** The light behind the shadow's blade, bent around its body like his own. */
  private swing(w: World, f: Feat) {
    const [pic, b] = this.late(f);
    if (pic === this.last) return; this.last = pic; if (!b) { this.blade = null; return; }
    const h = w.hero, ox = h.x - h.face * 30, oy = TOP + 34, cy = -25, polar = (x: number, y: number) => [Math.hypot(x, y - cy), Math.atan2(y - cy, x)] as const, a = this.blade;
    const put = (q: readonly number[], cut: boolean) => { const n: Slice = { tx: ox + h.face * q[0] * GIANT, ty: oy + Math.min(4, q[1]) * GIANT, rx: ox + h.face * q[2] * GIANT, ry: oy + q[3] * GIANT, age: 0, cut, s: 0 }, l = this.trail[this.trail.length - 1]; this.far += l && !cut ? Math.hypot(n.tx - l.tx, n.ty - l.ty) / 3 : 40; n.s = this.far; this.trail.push(n); };
    const thin = (q: readonly number[]) => [q[0], q[1], q[0] + (q[2] - q[0]) * .62, q[1] + (q[3] - q[1]) * .62];
    if (!a) put(thin(b), true); else {
      const [r0, a0] = polar(a[0], a[1]), [r1, a1] = polar(b[0], b[1]), [s0] = polar(a[2], a[3]), [s1] = polar(b[2], b[3]); let way = a1 - a0; if (way > Math.PI) way -= Math.PI * 2; if (way < -Math.PI) way += Math.PI * 2;
      const n = Math.max(2, Math.ceil(Math.abs(way) / .12)); for (let i = 1; i <= n; i++) { const u = i / n, an = a0 + way * u, r = r0 + (r1 - r0) * u, s = s0 + (s1 - s0) * u; put(thin([Math.cos(an) * r, cy + Math.sin(an) * r, Math.cos(an) * s, cy + Math.sin(an) * s]), false); }
    }
    this.blade = b;
  }

  /** Draws a figure itself if the painting wants it otherwise. */
  figure(a: Actor, w: World, f: Feat): boolean {
    const v = this.v, c = v.g, s = w.now(a), x = a.x - w.cam, y = TOP + a.z - a.y, cut = f.t - TIMES.line.fall;
    if (f.kind === 'hand' && a.who === 'giant' && f.t >= TIMES.hand.shut && f.t < TIMES.hand.sink + 14) { // only his bell hangs out of the fist
      c.save(); c.beginPath(); c.rect(a.face > 0 ? f.x - w.cam + 30 : f.x - w.cam - 30 - W, -12, W, H + 24); c.clip(); v.actor(a, w, w.cam, Feats.hold(f)); c.restore(); return true;
    }
    if (f.kind !== 'line' || Feats.hold(f) < .5) return false;
    if (s.gone) return true;
    const black = v.tinted[a.who + 'black']; if (a.who !== 'fisher' || cut < 0) { v.sprite(a.who, s.pic, x, y, a.face, black); return true; }
    // both halves, one of them sliding down along the cut
    const m = Math.tan(this.slope(w.hero.face)), my = y - 26, d = soft(part(cut, 2, 26)) * 17 * w.hero.face;
    for (const up of [true, false]) { c.save(); if (up) c.translate(Math.round(d), Math.round(d * m + Math.abs(d) * .12)); c.beginPath(); c.moveTo(x - 90, my - 90 * m); c.lineTo(x + 90, my + 90 * m); c.lineTo(x + 90, up ? my - 90 : my + 90); c.lineTo(x - 90, up ? my - 90 : my + 90); c.closePath(); c.clip(); v.sprite(a.who, s.pic, x, y, a.face, black); c.restore(); }
    return true;
  }
  /** Everything in front of the figures. */
  front(w: World, f: Feat) {
    const v = this.v, c = v.g, h = w.hero, him = () => v.sprite('hero', w.now(h).pic, h.x - w.cam, TOP + h.z - h.y, h.face, v.tinted.heroblack), all = (s: string) => { c.fillStyle = s; c.fillRect(-14, -14, W + 28, H + 28); };
    if (f.kind === 'hand') {
      const T = TIMES.hand, x = f.x - w.cam, now = f.t - T.shut;
      if (now >= -3 && now < 0) this.claw(1, x, 0);
      if (now >= 0 && f.t < T.sink + 18) {
        const red = (T.squeeze as readonly number[]).some(q => f.t >= q && f.t < q + 2), sunk = CLAW * part(f.t, T.sink, T.sink + 17) ** 2;
        if (now < 6 || red) { all(now < 3 ? '#e4edf5' : '#9c1226'); this.claw(2, x, 0, v.tinted.clawblack); him(); } else this.claw(2, x + (f.t < T.sink ? v.time >> 1 & 1 : 0), sunk);
      }
    }
    if (f.kind === 'line') {
      const T = TIMES.line, since = f.t - T.cut, a = this.slope(h.face), y = TOP + 8;
      if (f.t > T.cut - 12 && f.t <= T.cut) v.ink.star(h.x - w.cam - h.face * 58, TOP + h.z - 42, 26, 1 - (T.cut - f.t) / 12, 'cold');
      if (since > 0 && since < 3) { all('#04050a'); v.ink.needle(W / 2, y, a, 900, since === 1 ? 4 : 10, v.ink.color('#ffffff'), v.ink.color('#cfeaff')); }
      else if (since >= 3 && since < 5) all('#ffffff'); else if (since >= 5 && since < 29) { const s = v.ink.color(['#2a2e38', '#6b7683', '#9ba6b0'][(since - 5) / 8 | 0]); v.ink.needle(W / 2, y, a, 900, 1, s, s); }
    }
    if (f.kind === 'shade') { const since = f.t - TIMES.shade.blows[2]; if (since >= 0 && since < 5) { all(since < 3 ? '#e4edf5' : '#9c1226'); const q = v.shade.s36, x = h.x - w.cam - h.face * 30; c.save(); c.translate(Math.round(x), TOP + 34); c.scale(h.face, 1); c.drawImage(v.tinted.shadeblack, q[0], q[1], q[2], q[3], -q[4], -q[5], q[2], q[3]); c.restore(); him(); } }
    v.ink.flush(c);
  }
}
