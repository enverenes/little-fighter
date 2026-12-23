// What the storm over the bridge looks like: rain and wind, lightning and the rods that call it, iron feathers, and the dark in which she can only be heard.
// The rules are in storm.ts, quill.ts and nest.ts.
import { FINE, grain, TONES } from './ink';
import { DARK, PLEA } from './nest';
import { GLOW, ROD } from './storm';
import type { Quill } from './quill';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top, W = 640, [WHITE, PALE, VIOLET, DEEP, LAST] = TONES.storm;
/** One streak of lightning along the ground, from where he was to where he is. */
interface Streak { x: number; y: number; to: number; age: number }
/** Drops that burst on her in the dark. Nothing else shows where she stands. */
interface Drop { x: number; y: number; age: number }

export class Dusk {
  private streaks: Streak[] = []; private drops: Drop[] = []; private wind = 0; private calm = 0;
  constructor(private v: View) {}
  fresh() { this.streaks = []; this.drops = []; this.wind = 0; this.calm = 0; }
  streak(x: number, y: number, to: number) { this.streaks.push({ x, y, to, age: 0 }); }

  tick(w: World) {
    const m = w.mother, t = this.v.time; this.streaks = this.streaks.filter(s => ++s.age < 13); this.drops = this.drops.filter(d => ++d.age < 9);
    this.wind += ((m.wind || m.plea?.blows ? 1 : 0) - this.wind) * .2; this.calm += (((w.gale || w.ruin) && w.mood === 'hope' ? 1 : 0) - this.calm) * .012; if (!w.veyra) return;
    const v = w.veyra; if (m.dark && v.hp > 0 && v.move !== 'fold') for (let i = 0; i < (m.hum ? 5 : 2); i++) { const up = Math.random(), wide = v.y > 0 ? 34 : up > .8 ? 6 : 9 + (1 - up) * 8; this.drops.push({ x: v.x + (Math.random() - .5) * 2 * wide, y: TOP + v.z - v.y - 4 - up * 74, age: 0 }); }
    if (m.plea?.blows && t % 2 === 0 || m.wind && !w.scene) { const from = m.wind ? m.wind.x : PLEA.at, dir = m.wind ? m.wind.dir : -1; this.v.bit(from + dir * Math.random() * 200, TOP + Math.random() * 74 - Math.random() * 60, dir * (6 + Math.random() * 4), -.2 + Math.random() * .4, 26, ['#cbb8ff', '#8f7fc0', '#5f5788'][Math.random() * 3 | 0], 0); }
  }

  /* ---------- over the bridge ---------- */
  /** The wind drives it from the open sea against him, and every beat of her wings turns it flat. */
  rain(w: World) {
    const c = this.v.g, t = this.v.time, cam = w.cam, k = 1 - this.calm; if (k < .03) return; const lean = 5 + this.wind * 17, n = Math.round(150 * k);
    for (const [part, color, wide] of [[0, 'rgba(150,140,200,.24)', .5], [1, 'rgba(205,195,255,.42)', .5]] as const) {
      c.strokeStyle = color; c.lineWidth = wide; c.beginPath();
      for (let i = part; i < n; i += 2) { const v = 8 + i % 6, far = part ? 1 : .55, x = ((i * 97.3 - t * lean * .9 * far - cam * (part ? 1.1 : .55)) % 760 + 760) % 760 - 40, y = (i * 53.7 + t * v * (1 - this.wind * .4)) % 400 - 20; c.moveTo(x, y); c.lineTo(x - lean * far, y + 11 * far * (1 - this.wind * .5)); }
      c.stroke();
    }
    c.fillStyle = 'rgba(190,180,240,.5)'; for (let i = 0; i < 26 * k; i++) { const q = Math.floor(t / 7 + i * .37), age = (t / 7 + i * .37) % 1, x = Math.round(grain(q * 3.7, i * 5.1) * 700 - 30), y = TOP - 6 + Math.round(grain(i * 7.7, q * 2.3) * 92); if (age < .5) c.fillRect(x, y - 1, 1, 1); else { c.fillRect(x - 1.5, y, 1, .5); c.fillRect(x + 1.5, y, 1, .5); } }
  }

  /* ---------- on the ground, under the figures ---------- */
  under(w: World) {
    const v = this.v, i = v.ink, cam = w.cam, t = v.time;
    for (const f of w.storm.falls) if (f.t > 0 && f.t < f.wait) { const k = f.t / f.wait; this.spot(f.x - cam, TOP + f.z, f.r, k); }
    for (const r of w.storm.rods) { const k = r.t / ROD.waits; if (r.state !== 'fly' && (k > .3 || t % 6 < 3)) this.spot(r.x - cam, TOP + r.z, ROD.r, k); }
    const s = w.veyra; if (s && !w.mother.dark && (s.move === 'soar' || s.move === 'stoop')) { const near = s.move === 'stoop' ? s.y / 104 : 1, x = s.x - cam, y = TOP + s.z; i.ring(x, y, 20 + near * 26, 6 + near * 8, i.color(near < 1 || t % 8 < 4 ? PALE : VIOLET)); i.ring(x, y, 14, 4.4, i.color(DEEP), .3); }
    for (const q of w.quills.all) if (q.state === 'stone') this.lying(q, cam);
    i.flush(v.g); for (const r of w.storm.rods) if (r.state === 'stand' && r.z <= w.hero.z) this.rod(r.x - cam, TOP + r.z, r.t);
  }
  /** Here it will come down: a ring that closes, and small sparks that already know. */
  private spot(x: number, y: number, r: number, k: number) {
    const i = this.v.ink, t = this.v.time; if (x < -r - 10 || x > W + r) return; i.ring(x, y, r, r * .36, i.color(k > .7 ? t % 4 < 2 ? WHITE : PALE : DEEP), k > .7 ? 0 : .35); const q = r * (1 - k * .82); i.ring(x, y, q, q * .36, i.color(k > .7 ? PALE : VIOLET));
    for (let n = 0; n < 2 + k * 7; n++) { const a = grain(n * 9.1, Math.floor(t / 3) * 1.7) * 14, d = r * grain(Math.floor(t / 3) * 2.3, n * 4.7), h = 3 + k * 12 * grain(n * 3.3, t * .4), sx = x + Math.cos(a) * d, sy = y + Math.sin(a) * d * .36; this.bolt(sx, sy, sx + (grain(n, t * .3) - .5) * 8, sy - h, 1, n + t, VIOLET, 0); }
  }
  private lying(q: Quill, cam: number) {
    const i = this.v.ink, x = q.x - cam, y = TOP + q.z; if (x < -12 || x > W + 12) return; const old = q.his ? 1 - q.t / 900 : 1 - q.t / 420; if (old < .12 && this.v.time % 6 < 3) return;
    const s = q.id % 2 ? 1 : -1, c = q.his ? '#8f7fd0' : '#6a6480'; i.line(x, y, x + s * 5, y - 9, i.color('#15121f')); i.line(x + 1, y, x + s * 5 + 1, y - 9, i.color('#2c2740')); i.dot(x + s * 5, y - 10, i.color(c)); i.dot(x + s * 3, y - 6, i.color(c)); if ((this.v.time + q.id * 17) % 90 < 7) i.dot(x + s * 4, y - 8, i.color(WHITE));
  }
  private rod(x: number, y: number, t: number, tilt = 0) { const c = this.v.g; c.save(); c.translate(Math.round(x * FINE) / FINE, Math.round(y * FINE) / FINE); if (tilt) c.rotate(tilt); this.v.sprite('warden', 'zb11', 0, 0, -1); c.restore(); if (t > ROD.waits * .35 && this.v.time % 3 === 0) this.v.bit(x + this.v.cam + (Math.random() - .5) * 6, y - 40 - Math.random() * 26, (Math.random() - .5) * 2, -.6, 9, PALE, .1); }

  /* ---------- in front of them ---------- */
  over(w: World) {
    const v = this.v, i = v.ink, cam = w.cam, c = v.g;
    for (const r of w.storm.rods) { const x = r.x - cam, y = TOP + r.z; if (r.state === 'stand' && r.z > w.hero.z) this.rod(x, y, r.t); if (r.state === 'fly') this.rod(x - Math.sign(r.vx) * 24, y - r.y + 6, 0, Math.sign(r.vx) * 1.45); if (r.state === 'stuck') this.rod(x, y - r.y + 8, r.t, .5); }
    for (const q of w.quills.all) if (q.state !== 'stone') this.feather(q, cam);
    for (const s of this.streaks) { const k = s.age / 13, a = s.x - cam, b = s.to - cam; if (s.age < 9) for (const [o, color] of [[0, WHITE], [4, PALE], [-5, VIOLET]] as const) this.across(a, s.y + o, b, s.y + o * .5, s.age * 7 + o, color, k); }
    for (const f of w.storm.falls) if (f.t >= f.wait) this.fall(f.x - cam, TOP + f.z, f.t - f.wait, f.all ? 1.3 : 1, f.x + f.wait);
    i.flush(c); if (this.wind > .05) this.gusts(w, cam);
    for (const f of w.storm.falls) if (f.t >= f.wait) { const k = 1 - (f.t - f.wait) / GLOW, r = 90 * (f.all ? 1.3 : 1); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * .8; c.imageSmoothingEnabled = true; c.drawImage(v.violet, f.x - cam - r, TOP + f.z - r * .5, r * 2, r); c.drawImage(v.violet, f.x - cam - 40, TOP + f.z - 210, 80, 230); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  }
  /** Lightning from the clouds to the stones. It is another one in every second picture. */
  private fall(x: number, y: number, age: number, wide: number, seed: number) {
    if (age > 11) return; const s = seed + Math.floor(age / 2) * 31, thin = age > 6; this.bolt(x + (grain(s, 3) - .5) * 60, -8, x, y, thin ? 1 : 3 * wide, s, thin ? VIOLET : WHITE, thin ? 0 : 3); if (!thin) this.bolt(x + (grain(s, 9) - .5) * 90, -8, x + (grain(s, 4) - .5) * 10, y, 1, s + 7, PALE, 1);
  }
  /** A line that can't make up its mind. `forks`: how many smaller ones leave it. */
  private bolt(ax: number, ay: number, bx: number, by: number, wide: number, seed: number, color: string, forks: number) {
    const i = this.v.ink, far = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(far / 13)), c = i.color(color), rim = i.color(VIOLET); let x = ax, y = ay;
    for (let k = 1; k <= n; k++) { const u = k / n, off = k === n ? 0 : (grain(k * 7.3 + seed, seed * .7) - .5) * Math.min(26, far * .22), nx = ax + (bx - ax) * u + off, ny = ay + (by - ay) * u; for (let o = -Math.floor(wide / 2); o <= wide / 2; o++) i.line(x + o, y, nx + o, ny, Math.abs(o) >= wide / 2 - .1 && wide > 1 ? rim : c); if (forks > 0 && k % 5 === 2) { forks--; const s = grain(seed, k * 3.1) < .5 ? -1 : 1; this.bolt(nx, ny, nx + s * (24 + 40 * grain(k, seed)), ny + 30 + 40 * grain(seed, k), 1, seed + k * 11, PALE, 0); } x = nx; y = ny; }
  }
  private across(a: number, y: number, b: number, y2: number, seed: number, color: string, k: number) { const i = this.v.ink, n = Math.max(2, Math.round(Math.abs(b - a) / 11)), c = i.color(color); let x = a, z = y; for (let q = 1; q <= n; q++) { const u = q / n, nx = a + (b - a) * u, nz = y + (y2 - y) * u + (q === n ? 0 : (grain(q * 5.1 + seed, seed) - .5) * 16); if (grain(q * 2.7, seed) > k * .9) i.line(x, z, nx, nz, c); x = nx; z = nz; } }
  /** One iron feather: on its way it is a thin dark blade with light on it, in somebody's body only the end of it is seen. */
  private feather(q: Quill, cam: number) {
    const i = this.v.ink, x = q.x - cam, y = TOP + q.z - q.y; if (x < -30 || x > W + 30) return;
    if (q.state === 'flesh') { const s = q.ox > 0 ? 1 : -1; i.line(x, y, x + s * 8, y - 4, i.color('#15121f')); i.line(x + s, y - 1, x + s * 8, y - 5, i.color('#8f7fd0')); i.dot(x + s * 9, y - 5, i.color((this.v.time + q.id * 11) % 40 < 6 ? WHITE : PALE)); return; }
    if (q.state === 'home' && q.t < 0) return; const far = Math.hypot(q.vx, q.vy + q.vz) || 1, dx = q.vx / far, dy = (q.vz - (q.state === 'home' ? 0 : q.vy)) / far; const home = q.state === 'home', near = q.his ? '#c9f4ff' : PALE, last = q.his ? '#4fb8ee' : VIOLET; // his leave the light of his own sword behind
    for (let k = 18; k < (home ? 74 : 58); k += .5) { const u = (k - 18) / (home ? 56 : 40); if (grain(k * .5, q.t * 2.7 + q.id) > u) { i.dot(x - dx * k, y - dy * k, i.color(u < .3 ? WHITE : u < .6 ? near : last)); if (u < .35) i.dot(x - dx * k - dy, y - dy * k + dx, i.color(last)); } }
    for (let k = 0; k < 20; k += .5) { const wide = k < 2 ? .5 : k < 5 ? 1.5 : k < 15 ? 2.5 - (k % 4 < 1 ? 1 : 0) : .5; for (let o = -wide; o <= wide; o += .5) i.dot(x - dx * k - dy * o, y - dy * k + dx * o, i.color(k < 3 || o === -wide ? WHITE : o === 0 ? near : o < 0 ? last : '#2b2346')); }
  }
  /** Her wind, as it can be seen: long flat streaks of rain and dust. */
  private gusts(w: World, cam: number) {
    const i = this.v.ink, t = this.v.time, g = w.mother.wind, dir = g ? g.dir : -1, from = (g ? g.x : PLEA.at) - cam;
    const reach = g ? 300 : 700, many = g ? 30 : 46;
    for (let n = 0; n < many; n++) { const long = 40 + grain(n * 3.1, 7) * 120, at = ((t * (13 + n % 5 * 3) + n * 61) % reach), x = from + dir * at, bend = Math.sin(t / 19 + n) * 5, y = TOP - 84 + grain(n * 7.7, 2) * 150, thick = n % 4 === 0; for (let k = 0; k < long; k++) if (grain(k * .16 + n * 5, t * .3) > .34 + (1 - this.wind) * .6) { const px = x + dir * k, py = y + Math.sin((k + n * 9) / 26) * bend, c = i.color(k > long - 18 ? WHITE : k > long * .5 ? PALE : n % 3 ? VIOLET : '#6f63a8'); i.dot(px, py, c); if (thick && k > long * .3) i.dot(px, py + 1, c); } }
    i.flush(this.v.g);
  }

  /* ---------- the dark ---------- */
  /** After the lights have gone out: rain that breaks on her, the rings of her voice, and the feathers that still stick in her. */
  heard(w: World, k: number) {
    const v = this.v, i = v.ink, a = w.veyra, cam = w.cam; if (!a || k < .3 || !w.mother.dark) return; const x = a.x - cam, y = TOP + a.z - a.y, m = w.mother;
    if (a.hp > 0) this.v.shape(a, x, y, w.now(a).pic, m.hum ? '#8c78d8' : '#5a4f92', (m.hum ? .16 + Math.sin(v.time / 4) * .05 : .07) * k);
    for (const d of this.drops) { const c = i.color(d.age < 3 ? '#e6deff' : d.age < 6 ? '#9a8bd0' : '#554c80'); i.dot(d.x - cam, d.y, c); if (d.age > 2) { i.dot(d.x - cam - 1.5, d.y - 1, c); i.dot(d.x - cam + 1.5, d.y - 1, c); } }
    if (m.hum) for (const o of [0, 17, 34]) { const at = m.hum - o; if (at > 0 && at < 40) i.ring(x + a.face * 4, y - 66, 6 + at * 1.5, 6 + at * 1.5, i.color(at < 14 ? PALE : at < 27 ? VIOLET : DEEP), at / 60); }
    if (m.hum > DARK.hum - 14 && v.time % 4 < 2) v.ink.star(x + a.face * 6, y - 70, 12, .2, 'storm');
    for (const q of w.quills.all) if (q.state === 'flesh' && q.foe === a && (v.time + q.id * 13) % 34 < 9) v.ink.star(q.x - cam, TOP + q.z - q.y, 7, .3, 'storm');
    i.flush(v.g);
  }
  /** Everything that gives light in the dark, as circles: x, y, how wide, how strong. */
  lamps(w: World): [x: number, y: number, r: number, m: number][] {
    const cam = w.cam, l: [number, number, number, number][] = [], h = w.hero, a = w.veyra!, m = w.mother; l.push([h.x - cam, TOP + h.z - h.y - 24, w.hot > 0 ? 122 + Math.sin(this.v.time / 5) * 5 : 66, w.hot > 0 ? 1 : .84]);
    if (m.seen > 0 || a.hp <= 0) l.push([a.x - cam, TOP + a.z - a.y - 40, 82, a.hp <= 0 ? 1 : Math.min(1, m.seen / 20)]); for (const f of w.storm.falls) if (f.t >= f.wait) l.push([f.x - cam, TOP + f.z - 20, 110, 1 - (f.t - f.wait) / GLOW]); else if (f.t > 0) l.push([f.x - cam, TOP + f.z, f.r * 1.5, .5]);
    for (const q of w.quills.all) if (q.state === 'fly' || q.state === 'home') l.push([q.x - cam, TOP + q.z - q.y, 17, .6]); for (const s of this.streaks) for (let u = 0; u <= 1; u += .25) l.push([s.x + (s.to - s.x) * u - cam, s.y, 40, 1 - s.age / 13]); for (const p of w.peals) l.push([p.x - cam, TOP + p.z - 10, 90, .8]);
    return l;
  }
  /** Lightning in the sky lights everything for a moment. */
  bright(w: World) { return Math.min(1, w.storm.lit / 22); }
}
export const inStorm = (w: World) => w.place === 'bridge' || w.place === 'pier';
export const veiled = (w: World, a: Actor) => w.mother.dark && a.who === 'veyra' && a.hp > 0;

