// The gate under the tower. It only stays open as long as somebody holds it. What it looks like. The rules are in gate.ts.
// Behind the opening it burns. In front of that hangs the gate, in front of the gate the stones it disappears behind. The wheel stands on the ground before the wall, and one chain runs through all of it.
import { ARCH, FAR, JAM, SPOUTS, TEETH, YARD, type Gate as Rules } from './gate';
import { Feats } from './feats';
import { shed } from './glow';
import { FINE, grain } from './ink';
import { MOVES } from './moves';
import type { Look } from './stretch';
import type { View } from './view';
import { STREET, type Beat, type World } from './world';

const W = 640, TOP = STREET.top, LINE = 236, px = (n: number) => Math.round(n * FINE) / FINE;
/** How high it lies in the picture: the top of the opening, the two rollers, the edge of the arch, the hub of the wheel, the gutter and its mouths. */
const HIGH = { top: 59, roll: 15, arch: 33, hub: 231, gutter: 25, mouth: 41 } as const;
/** One link of the chain, and one spoke of the wheel, in teeth. */
const LINK = 8, SPOKES = 8, TURNS = 6, AMBER = ['#fff0b4', '#ffb340', '#e2621e', '#8c3a1c'] as const;
const DARK = '#170604';

export class Gate implements Look {
  /** Which mouth runs over, and since when. Sparks where the bolt sits. Since when the gate lies on the ground. */
  private pours = { x: 0, t: 999 }; private jolt = 0; private seen = 0;
  constructor(private v: View) {}
  fresh() { this.pours = { x: 0, t: 999 }; this.jolt = 0; this.seen = 0; }
  private rules(w: World) { return w.stretch as Rules; }
  /** While he strikes his great blow there is nothing else. */
  private gone(w: World) { return Feats.hold(w.great) > .5; }
  private put(name: string, x: number, y: number) { const f = this.v.frames.gate?.[name], c = this.v.g; if (f && x > -180 && x < W + 180) c.drawImage(this.v.img.gate, f[0], f[1], f[2], f[3], px(x) - f[4] / FINE, px(y) - f[5] / FINE, f[2] / FINE, f[3] / FINE); }
  /** The chain from one height down to another, and how far it has run. */
  private chain(x: number, from: number, to: number, run: number) {
    const f = this.v.frames.gate.chain, c = this.v.g, long = f[3] / FINE - 1, off = ((run % LINK) + LINK) % LINK; let y = px(from), skip = px(LINK - off) % LINK; while (y < to) { const h = Math.min(long - LINK - skip, to - y); if (h <= 0) break; c.drawImage(this.v.img.gate, f[0], f[1] + (skip + .5) * FINE, f[2], h * FINE, px(x) - f[4] / FINE, y, f[2] / FINE, h); y = px(y + h); skip = (skip + h) % LINK; }
  }
  private lain(x0: number, x1: number, y: number, run: number) {
    const f = this.v.frames.gate.lain, c = this.v.g, long = f[2] / FINE - 1, off = ((run % LINK) + LINK) % LINK; let x = px(x0), skip = px(LINK - off) % LINK; while (x < x1) { const n = Math.min(long - LINK - skip, x1 - x); if (n <= 0) break; c.drawImage(this.v.img.gate, f[0] + (skip + .5) * FINE, f[1], n * FINE, f[3], x, px(y) - f[5] / FINE, n, f[3] / FINE); x = px(x + n); skip = (skip + n) % LINK; }
  }

  /* ---------- in the wall ---------- */
  far(w: World, pan: number) {
    const g = this.rules(w), c = this.v.g, x = FAR.gate + pan, t = this.v.time;
    // what runs in the gutter
    for (let i = 0; i < 34; i++) { const s = 490 + ((i * 97 + t * (.35 + i % 3 * .12)) % 540), sx = s + pan; if (sx < -4 || sx > W + 4) continue; c.fillStyle = AMBER[i % 3 ? 1 : 0]; c.fillRect(px(sx), HIGH.gutter + i % 2 * .5, 3 + i % 4, .5); }
    for (const s of SPOUTS) { const sx = s - 320 + pan, on = this.pours.x === s && this.pours.t < 96; if (on || (t + s) % 170 < 9) { c.fillStyle = AMBER[on ? 0 : 1]; c.fillRect(px(sx) - (on ? 4 : 1), HIGH.mouth - 1, on ? 8 : 2, on ? 3 : 1.5); } if (on) shed(c, 'fire', sx, HIGH.mouth, 34, 26, .7); }
    if (x < -90 || x > W + 90) return;
    // the fire inside breathes, and ash rises in it
    shed(c, 'fire', x, 208, 62 + Math.floor(grain(t * .05, 3) * 3) * 5, 60, .2 + .12 * Math.round(grain(t * .09, 1) * 3) / 3);
    for (let i = 0; i < 16; i++) { const k = ((t * .5 + i * 41) % 170) / 170, ax = x + (grain(i, 7) - .5) * 84 + Math.sin(k * 7 + i) * 5, ay = LINE - 4 - k * 150; c.fillStyle = AMBER[k < .25 ? 0 : k < .6 ? 1 : 2]; c.fillRect(px(ax), px(ay), 1, 1); }
    for (const [n, i] of g.inside.entries()) { const m = MOVES[i.who], s = (m.stand ?? m.walk).steps, pic = s[Math.floor(t / 22 + n * 3) % (m.stand ? s.length : 1)].pic; this.v.sprite(i.who, pic, x + i.x + Math.round(Math.sin(t / 90 + n * 2) * 2), LINE - 2, i.x > 0 ? -1 : 1, DARK); }
    // the gate itself, as far as it still hangs in the opening
    const f = this.v.frames.gate.bars, stir = g.part === 'open' || g.part === 'goes' || g.hands === 'gripped' ? Math.round(grain(t * .6, 5) * 2) / 2 : 0, foot = px(LINE - 8 - g.high + stir), top = foot - f[5] / FINE, cut = Math.max(0, HIGH.top - top), rest = f[3] / FINE - cut;
    if (rest > 0) c.drawImage(this.v.img.gate, f[0], f[1] + cut * FINE, f[2], rest * FINE, px(x) - f[4] / FINE, top + cut, f[2] / FINE, rest);
    if (g.hands === 'lets' && g.since % 8 < 4) for (let i = 0; i < 8; i++) { c.fillStyle = AMBER[0]; c.fillRect(px(x - 47.5 + i * 13.5), foot + 5, 1.5, 2.5); } // a warning runs along the points
    this.chain(x, HIGH.roll, HIGH.arch + 4, -g.high); this.put('frame', x, LINE);
    this.lain(x, FAR.wheel + pan, HIGH.roll - 8, -g.high); this.put('roll', x, HIGH.roll); this.put('roll', FAR.wheel + pan, HIGH.roll);
  }

  /* ---------- on the ground ---------- */
  under(w: World) {
    if (this.gone(w)) return;
    const g = this.rules(w), c = this.v.g, pan = this.v.pan, x = FAR.gate + pan, wx = FAR.wheel + pan, t = this.v.time, run = g.high;
    const lit = .34 + .5 * g.up / TEETH; for (const [k, y] of [[1, 246], [1.5, 268], [2, 296]] as const) shed(c, 'fire', x, y, 58 * k, 13 * k, lit / k);
    if (g.crash < 40) { c.fillStyle = '#0a0405'; for (let i = 0; i < 8; i++) c.fillRect(px(x - 48 + i * 13.5), LINE + 1, 2.5, 1.5); }
    if (wx > -80 && wx < W + 80) {
      shed(c, 'warm', wx - 14, 226, 74, 60, .34 + .04 * Math.round(grain(t * .07, 9) * 3)); this.shade(wx, TOP - 1, 44, 5); this.put('stand', wx, TOP - 2); this.chain(wx, HIGH.roll + 4, HIGH.hub - 4, run); const at = Math.floor(((g.round * SPOKES / 5 * TURNS) % TURNS + TURNS) % TURNS), tremble = g.hands === 'gripped' || this.jolt > 0 ? (t % 4 < 2 ? .5 : -.5) : 0;
      this.put('wheel' + at, wx + tremble, HIGH.hub); if (g.wedge) this.put('wedge', wx + 21, HIGH.hub + 21); else if (g.broke >= 0 && g.broke < 400) { const k = Math.min(26, g.broke - 12); if (k > 0) { this.put('wedge1', wx + 20 - k * .6, Math.min(TOP - 2, HIGH.hub + 21 + k * k * .05)); this.put('wedge2', wx + 24 + k * .9, Math.min(TOP + 1, HIGH.hub + 21 + k * k * .06)); } else this.put('wedge', wx + 21, HIGH.hub + 21); }
      if (g.jam === 'stuck') { const y = 202; shed(c, 'fire', wx, y, 30, 22, .5 + (t % 30 < 15 ? .3 : 0)); this.put(t % 30 < 15 ? 'bolt1' : 'bolt', wx + (w.yard!.get('bolt')?.part ?? 0) * 15 + tremble, y); }
    }
    if (this.jolt > 0) this.jolt--;
    // whoever goes for the boy: his way is marked on the stones in front of him
    for (const a of w.foes()) if (g.hunts.has(a.id) && g.by !== a.id && a.move !== 'rise') { const to = YARD.wheel - 24, d = Math.sign(to - a.x), far = Math.min(96, Math.abs(to - a.x) - 10); for (let i = 14 + (t * .6) % 8; i < far; i += 8) { const k = i / 104, dx = px(a.x - w.cam + d * i), dy = px(TOP + a.z + (Math.abs(to - a.x) < 92 ? (7 - a.z) * i / Math.max(30, Math.abs(to - a.x)) : 0)); c.fillStyle = '#12060a'; c.fillRect(dx - 2, dy - .5, 4.5, 2.5); c.fillStyle = AMBER[k < .35 ? 0 : k < .75 ? 1 : 2]; c.fillRect(dx - 1.5, dy, 3.5, 1.5); } }
  }
  private shade(x: number, y: number, rx: number, ry: number) { const c = this.v.g; c.fillStyle = 'rgba(0,0,0,.45)'; for (let v = -ry; v <= ry; v++) { const e = Math.round(rx * Math.sqrt(1 - v * v / (ry * ry + ry))); c.fillRect(px(x) - e, Math.round(y) + v, e * 2, 1); } }

  /* ---------- in front of everybody ---------- */
  over(w: World) {
    const g = this.rules(w), v = this.v, cam = w.cam, t = v.time, b = w.lad?.a; if (this.pours.t < 999) this.pours.t++; if (this.seen < 1e6) this.seen++; if (this.gone(w)) return;
    if (b && g.part !== 'comes' && !w.now(b).gone) { const alarm = g.hands === 'gripped' && t % 10 < 5; v.lined(b, v.shows(b, w), b.x - cam, TOP + b.z - b.y, alarm ? '#ff7a3a' : '#e9b071'); }
    for (const a of w.foes()) if (g.hunts.has(a.id) && a.move !== 'rise' && !w.now(a).gone) v.lined(a, v.shows(a, w), a.x - cam, TOP + a.z - a.y, t % 24 < 12 ? '#ff5a2c' : '#ffa040');
    for (const a of w.foes()) if (g.hunts.has(a.id) && a.move !== 'rise') this.mark(a.x - cam, TOP + a.z - a.y - (a.who === 'hound' ? 36 : a.who === 'jailer' ? 66 : 58) - (t % 24 < 12 ? 1 : 0), g.by === a.id ? t % 10 < 5 ? 0 : 1 : t % 24 < 12 ? 0 : 1);
  }
  /** A dark little point of fire, downwards, over whoever goes for the boy. */
  private mark(x: number, y: number, tone: 0 | 1) { const c = this.v.g; x = Math.round(x); y = Math.round(y); c.fillStyle = '#12060a'; for (let i = 0; i < 8; i++) c.fillRect(x - 8 + i, y + i - 1, 16 - i * 2, 3); c.fillStyle = AMBER[tone]; for (let i = 0; i < 7; i++) c.fillRect(x - 7 + i, y + i, 14 - i * 2, 1); c.fillStyle = AMBER[tone + 1]; for (let i = 0; i < 6; i++) c.fillRect(x + 1, y + i + 1, 6 - i, 1); }

  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v, x = b.x - w.cam;
    if (b.what === 'crash') { for (const [i, d] of [-46, -16, 18, 48].entries()) v.flares.add('land', b.x + d, TOP - 12 + i % 2 * 5, i % 2 ? 2 : 3, 'smoke', d > 0 ? 1 : -1, i * 2); for (const d of [-40, 0, 40]) v.flares.add('spark', b.x + d, LINE - 2, 2, 'iron', d > 0 ? 1 : -1, 1); }
    if (b.what === 'jam' || b.what === 'loose') { this.jolt = 24; v.flares.add('clash', b.x, 202, b.what === 'jam' ? 2 : 3, 'iron'); }
    if (b.what === 'torn') v.flares.add('dust', b.x, TOP + b.z, 2, 'smoke');
    if (b.what === 'spill') this.pours = { x: b.x, t: 0 };
    if (b.what === 'after') this.seen = 0; void x; void JAM; void ARCH;
  }
  signs(w: World) {
    const g = this.rules(w), h = w.hero; if (g.part !== 'turns' || h.hp <= 0) return null;
    if (g.jam === 'stuck' && Math.abs(h.x - JAM.x) < 74) return { keys: ['blade'], how: 'mash' as const, part: w.yard!.get('bolt')?.part || undefined, sign: '' };
    if (g.stage === 0 && w.foes().some(f => g.hunts.has(f.id) && Math.abs(f.x - h.x) < 58 && Math.abs(f.z - h.z) < 30)) return { keys: ['blade'], how: 'press' as const, sign: '' }; return null;
  }
}
