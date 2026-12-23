// What a run shows in the fight: the lights with something in them, the scars he carries, and whoever is larger than life. Signs only, the same ones the menu uses.
import { signsOf, type Prize, type Run } from './run';
import type { Scars } from './scars';
import { SIGNS, type Sign } from './signs';
import type { View } from './view';
import { STREET, type Light, type World } from './world';

const TOP = STREET.top, BONE = '#f3e6cf', half = (v: number) => Math.round(v * 2) / 2;
/** The colour of each kind of thing. */
const TONE: Record<Prize['k'], string> = { scar: '#ff6a55', more: '#ffd9a0', arm: '#c9d6e8', gift: '#7ff0ea', ulti: '#ff9a3c' };
const PATHS = new Map<Sign, { line: Path2D; full: boolean }>();
/** A sign of the menu as a path the canvas can draw. Every sign is made of paths, circles and boxes. */
function path(n: Sign) {
  const old = PATHS.get(n); if (old) return old; const line = new Path2D(), code = SIGNS[n];
  for (const m of code.matchAll(/ d="([^"]+)"/g)) line.addPath(new Path2D(m[1]));
  for (const m of code.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)) { const [x, y, r] = [+m[1], +m[2], +m[3]]; line.moveTo(x + r, y); line.arc(x, y, r, 0, Math.PI * 2); }
  const made = { line, full: code.includes('class="full"') }; PATHS.set(n, made); return made;
}
/** Draws a sign with its middle at x, y. */
export function glyph(c: CanvasRenderingContext2D, n: Sign, x: number, y: number, size: number, color: string, wide = 1.9) {
  const p = path(n), k = size / 24; c.save(); c.translate(x - size / 2, y - size / 2); c.scale(k, k); c.strokeStyle = c.fillStyle = color; c.lineWidth = wide; c.lineCap = c.lineJoin = 'round'; if (p.full) c.fill(p.line); c.stroke(p.line); c.restore();
}

export class Lights {
  constructor(private v: View) {}
  /** On the ground, behind everybody. */
  under(w: World) {
    for (const l of w.lights) {
      const [x, y, k, on] = this.at(w, l); if (k <= 0) continue; const c = this.v.g, high = 92 * k; this.v.warmth(x, y, 34 * k, .5 * k);
const cold = l.prize.k === 'gift' || l.prize.k === 'arm', wide = on ? 30 : 22; this.v.shaft(x, y, wide, high, (on ? .95 : .55) * k, cold);
      c.globalCompositeOperation = 'lighter'; c.fillStyle = TONE[l.prize.k]; for (let i = 0; i < 6; i++) { const long = 60 + i * 11, at = (this.v.time + i * 23) % long / long; c.globalAlpha = Math.sin(at * Math.PI) * .9 * k; c.fillRect(half(x + Math.sin(i * 2.4 + at * 3) * wide * .4), half(y - at * high * .9), 1, 1.5); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }
  private at(w: World, l: Light): [number, number, number, boolean] { return [l.x - w.cam, TOP + l.z, l.gone ? 1 - l.gone / 30 : Math.min(1, Math.max(0, l.t / 26)), w.atLight === l]; }
  /** The signs, in front of everybody. */
  over(w: World) {
    const c = this.v.g, t = this.v.time;
    for (const l of w.lights) {
      const [x, y, k, on] = this.at(w, l); if (k <= 0) continue; const tone = TONE[l.prize.k], s = signsOf(l.prize, w.run!), up = y - 78 - Math.sin(t / 19 + l.x) * 2 - (l.gone ? l.gone * .6 : (1 - k) * -30); c.globalAlpha = k; this.pill(c, s.signs, x, up, on ? 19 : 17, tone, on, s.n); c.globalAlpha = 1;
      if (on && w.atLight === l) { const down = t % 16 < 7, q = this.v.ink, d = q.color('#0b1a24'), px = Math.round(x) - 5, py = Math.round(up) + 21 + (down ? 2 : 0); for (let v = -4; v < 13; v++) for (let u = -4; u < 13; u++) if (Math.abs(u - 4) + Math.abs(v - 4) < 13) q.dot(px + u, py + v, d); this.v.sign('blade', px, py, q.color(down ? '#ffffff' : '#ffb340')); q.flush(c); }
    }
    for (const a of w.actors) if (a.grim && a.hp > 0 && !w.now(a).safe) { const x = a.x - w.cam, y = TOP + a.z - a.y - (a.who === 'husk' || a.who === 'bearer' ? 78 : 72); glyph(c, 'skull', x, y - 6, 11, '#ff5a4a', 2.2); c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(x - 15, y + 1.5, 30, 3); c.fillStyle = '#d2404a'; c.fillRect(x - 14.5, y + 2, 29 * Math.max(0, a.hp / a.max), 2); }
  }
  /** Signs side by side on something dark, with a dot for every depth. */
  private pill(c: CanvasRenderingContext2D, signs: readonly Sign[], x: number, y: number, size: number, tone: string, on: boolean, n: number) {
    const part = (s: Sign) => s === 'then' || s === 'up' || s === 'swap' ? size * .6 : size, wide = signs.reduce((a, s) => a + part(s), 0) + 10, h = size + 8 + (n ? 4 : 0), r = Math.min(h / 2, 9);
    c.beginPath(); c.roundRect(x - wide / 2, y - h / 2, wide, h, r); c.fillStyle = 'rgba(7,9,16,.86)'; c.fill(); c.strokeStyle = tone; c.globalAlpha *= on ? 1 : .55; c.lineWidth = on ? 1.5 : 1; c.stroke(); c.globalAlpha = Math.min(1, c.globalAlpha * (on ? 1 : 1.8));
    let at = x - wide / 2 + 5; for (const s of signs) { const p = part(s); glyph(c, s, at + p / 2, y - (n ? 2 : 0), p, s === 'then' || s === 'up' || s === 'swap' ? tone : BONE); at += p; }
    if (n) for (let i = 0; i < 3; i++) { c.fillStyle = i < n ? tone : 'rgba(243,230,207,.22)'; c.fillRect(x - 6 + i * 5 - .5, y + h / 2 - 5, 2.5, 2.5); }
  }
  /** What he carries: small, under his bars. Whatever has just done something is bright. */
  carried(w: World, run: Run, scars: Scars) {
    const c = this.v.g, a = c.globalAlpha; let x = 17, y = 41; const lit = scars.lit;
    const one = (signs: readonly Sign[], n: number, on: boolean, tone: string) => { if (x > 250) { x = 17; y += 18; } c.globalAlpha = a * (on ? 1 : .68); for (const [i, s] of signs.entries()) { glyph(c, s, x + 6, y, 12, on ? '#ffffff' : i ? tone : BONE, 2.2); x += 13; } c.fillStyle = tone; for (let i = 0; i < n; i++) c.fillRect(x - signs.length * 6.5 - n * 1.5 + i * 3 - .5, y + 8, 2, 1.5); x += 7; };
    for (const s of run.scars) one([signsOf({ k: 'scar', when: s.when, what: s.what }).signs[0], signsOf({ k: 'scar', when: s.when, what: s.what }).signs[2]], s.n, !!lit && lit.when === s.when && lit.what === s.what && w.tick - lit.at < 34, TONE.scar);
    for (const [k, n] of Object.entries(run.more)) if (n > 0 && k !== 'heart') one([k === 'edge' ? 'attack' : k as Sign], Math.min(5, n), false, TONE.more); c.globalAlpha = a;
  }
  /** He has taken it: it bursts, and all of it goes into him. */
  took(p: Prize, x: number, z: number) { const v = this.v, y = TOP + z; v.mark('ring', x, y - 78, 20, 60, 'iron'); v.mark('star', x, y - 78, 14, 44, 'iron'); v.spray(x, y - 74, 46, [TONE[p.k], BONE, '#ffffff'], 0, y); }
  mended(x: number, z: number) { const v = this.v; v.spray(x, TOP + z - 26, 12, ['#ffb0a0', '#ff6a55', BONE], 0, TOP + z); v.warmth(x - v.cam, TOP + z - 30, 30, .5); }
}
