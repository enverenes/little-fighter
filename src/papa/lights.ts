// What a run shows in the fight: the lights with something in them, the scars he carries, and whoever is larger than life. Signs only, the same ones the menu uses.
import { patch } from './ink';
import { signsOf, type Prize, type Run } from './run';
import type { Scars } from './scars';
import { SIGNS, type Sign } from './signs';
import type { View } from './view';
import { STREET, type Light, type World } from './world';

const TOP = STREET.top, BONE = '#f3e6cf', half = (v: number) => Math.round(v * 2) / 2;
/** The colour of each kind of thing. */
const TONE: Record<Prize['k'], string> = { scar: '#ff6a55', more: '#ffd9a0', arm: '#c9d6e8', gift: '#aae2de', ulti: '#ff9a3c' };
/** Draws a sign of the interface with its middle at x, y, in units: in whole pixels, as it was drawn or twice as large. */
export function glyph(v: View, n: Sign, x: number, y: number, times: 1 | 2 = 1) { const c = v.g, b = v.frames.ui[SIGNS[n]], w = b[2] * times / 2, h = b[3] * times / 2; c.imageSmoothingEnabled = false; c.drawImage(v.img.ui, b[0], b[1], b[2], b[3], half(x - w / 2), half(y - h / 2), w, h); }
/** Something dark to put signs on, with cut corners and a rim one unit wide. */
function plate(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rim: string) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); c.fillStyle = rim; c.fillRect(x + 2, y, w - 4, h); c.fillRect(x + 1, y + 1, w - 2, h - 2); c.fillRect(x, y + 2, w, h - 4); c.fillStyle = '#0b0c14'; c.fillRect(x + 2, y + 1, w - 4, h - 2); c.fillRect(x + 1, y + 2, w - 2, h - 4); }

export class Lights {
  constructor(private v: View) {}
  /** On the ground, behind everybody. */
  under(w: World) {
    for (const l of w.lights) {
      const [x, y, k, on] = this.at(w, l); if (k <= 0) continue; const c = this.v.g, high = 92 * k; this.v.warmth(x, y, 34 * k, .5 * k);
const cold = l.prize.k === 'gift' || l.prize.k === 'arm', wide = on ? 30 : 22; this.v.shaft(x, y, wide, high, (on ? .95 : .55) * k, cold);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = TONE[l.prize.k]; for (let i = 0; i < 6; i++) { const long = 60 + i * 11, at = (this.v.time + i * 23) % long / long; c.globalAlpha = Math.sin(at * Math.PI) * .9 * k; patch(c, x + Math.sin(i * 2.4 + at * 3) * wide * .4, y - at * high * .9, 1, 2); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }
  private at(w: World, l: Light): [number, number, number, boolean] { return [l.x - w.cam, TOP + l.z, l.gone ? 1 - l.gone / 30 : Math.min(1, Math.max(0, l.t / 26)), w.atLight === l]; }
  /** The signs, in front of everybody. */
  over(w: World) {
    const c = this.v.g, t = this.v.time;
    for (const l of w.lights) {
      const [x, y, k, on] = this.at(w, l); if (k <= 0) continue; const tone = TONE[l.prize.k], s = signsOf(l.prize, w.run!), up = y - 78 - Math.sin(t / 19 + l.x) * 2 - (l.gone ? l.gone * .6 : (1 - k) * -30); c.globalAlpha = k; this.pill(c, s.signs, x, up, tone, on, s.n); c.globalAlpha = 1;
      if (on && w.atLight === l) this.v.hud.want(c, { keys: ['attack'] }, x * 2, (up + 44) * 2);
    }
    for (const a of w.actors) if (a.grim && a.hp > 0 && !w.now(a).safe) { const x = a.x - w.cam, y = TOP + a.z - a.y - (a.who === 'husk' || a.who === 'bearer' ? 78 : 72); glyph(this.v, 'skull', x, y - 7); c.fillStyle = 'rgba(0,0,0,.7)'; patch(c, x - 15, Math.round(y) + 1, 30, 4); c.fillStyle = '#d2404a'; if (a.hp > 0) patch(c, x - 14, Math.round(y) + 2, 28 * a.hp / a.max, 2); }
  }
  /** Signs side by side on something dark, with a dot for every depth. */
  private pill(c: CanvasRenderingContext2D, signs: readonly Sign[], x: number, y: number, tone: string, on: boolean, n: number) {
    const small = (s: Sign) => s === 'then' || s === 'up' || s === 'swap', part = (s: Sign) => (small(s) ? 9 : 24), wide = signs.reduce((a, s) => a + part(s), 0) + 8, h = 28 + (n ? 5 : 0); plate(c, x - wide / 2, y - h / 2, wide, h, on ? tone : '#4a4744');
    let at = x - wide / 2 + 4; for (const s of signs) { glyph(this.v, s, at + part(s) / 2, y - (n ? 3 : 0), small(s) ? 1 : 2); at += part(s); }
    if (n) for (let i = 0; i < 3; i++) { c.fillStyle = i < n ? tone : '#3a3638'; c.fillRect(Math.round(x) - 7 + i * 5, Math.round(y + h / 2) - 6, 3, 3); }
  }
  /** What he carries: small, under his bars. Whatever has just done something is bright. */
  carried(w: World, run: Run, scars: Scars) {
    const c = this.v.g, a = c.globalAlpha; let x = 17, y = w.gifts.size || w.rage >= 100 ? 88 : 56; const lit = scars.lit;
    const one = (signs: readonly Sign[], n: number, on: boolean, tone: string) => { if (x > 250) { x = 17; y += 18; } c.globalAlpha = a * (on ? 1 : .68); for (const s of signs) { glyph(this.v, s, x + 6, y); if (on) { c.globalCompositeOperation = 'lighter'; glyph(this.v, s, x + 6, y); c.globalCompositeOperation = 'source-over'; } x += 13; } c.fillStyle = tone; for (let i = 0; i < n; i++) c.fillRect(Math.round(x - signs.length * 6.5 - n * 1.5) + i * 3, y + 8, 2, 2); x += 7; };
    for (const s of run.scars) one([signsOf({ k: 'scar', when: s.when, what: s.what }).signs[0], signsOf({ k: 'scar', when: s.when, what: s.what }).signs[2]], s.n, !!lit && lit.when === s.when && lit.what === s.what && w.tick - lit.at < 34, TONE.scar);
    for (const [k, n] of Object.entries(run.more)) if (n > 0 && k !== 'heart') one([k === 'edge' ? 'attack' : k as Sign], Math.min(5, n), false, TONE.more); c.globalAlpha = a;
  }
  /** He has taken it: it bursts, and all of it goes into him. */
  took(p: Prize, x: number, z: number) { const v = this.v, y = TOP + z; v.flares.add('crush', x, y - 78, 2, 'iron'); v.spray(x, y - 74, 46, [TONE[p.k], BONE, '#ffffff'], 0, y); }
  /** What he had lost comes back to him out of the one he has struck: first it bursts out, then it finds him. */
  private drops: { x: number; y: number; vx: number; vy: number; age: number }[] = [];
  back(x: number, z: number, n: number) { for (let i = 0; i < n; i++) this.drops.push({ x: x + (Math.random() - .5) * 18, y: TOP + z - 22 - Math.random() * 26, vx: (Math.random() - .5) * 3.4, vy: -1.2 - Math.random() * 1.6, age: -i }); }
  fresh() { this.drops = []; }
  tick(w: World) {
    const h = w.hero, tx = h.x, ty = TOP + h.z - h.y - 32; this.drops = this.drops.filter(d => {
      if (++d.age < 8) { if (d.age > 0) { d.x += d.vx; d.y += d.vy; d.vy += .16; } return true; } const dx = tx - d.x, dy = ty - d.y, far = Math.hypot(dx, dy), v = 1 + (d.age - 8) * .5; if (far < v + 4 || d.age > 70) { this.v.glimmer(h.x - w.cam, ty, 20, .5); return false; } d.x += d.vx = dx / far * v; d.y += d.vy = dy / far * v; return true;
    });
  }
  drawn(w: World) { const c = this.v.g; for (const d of this.drops) { if (d.age < 0) continue; const x = half(d.x - w.cam), y = half(d.y); c.fillStyle = '#8c2a1c'; patch(c, x - d.vx * .9, y - d.vy * .9, 1, 1); c.fillStyle = '#ff7a4a'; patch(c, x - d.vx * .45, y - d.vy * .45, 2, 2); c.fillStyle = '#ffe2b8'; patch(c, x, y, 2, 2); } }
  mended(x: number, z: number) { const v = this.v; v.spray(x, TOP + z - 26, 12, ['#ffb0a0', '#ff6a55', BONE], 0, TOP + z); v.glimmer(x - v.cam, TOP + z - 30, 30, .5); }
}
