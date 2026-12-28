// The light in the shells, everything one can see of a sound, and the voices that get away. The rules are in market.ts, ears.ts and hoard.ts.
import { FLAT, type Ring } from './ears';
import { TOSS } from './hoard';
import { FINE, grain, on, TONES } from './ink';
import { MART } from './kin';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top, W = 640, half = (v: number) => Math.round(v * FINE) / FINE;
/** What a voice looks like: cold as long as somebody strikes with it, and warm if it is only somebody's voice. */
const COLD = ['#ffffff', '#d5eee9', '#86b8b6', '#4a7278'], WARM = ['#fffdf0', '#ffe2a8', '#e8a45e', '#8f5a3a'];
/** Colours of a broken shell. */
const SHELL = ['#efe3d6', '#cbb3a4', '#8d7468', '#5c4a46'];
/** Where the opening of the shell is in each picture that cries out: in front of the feet, and above them. */
const MOUTH: Record<string, readonly [number, number]> = { xc5: [2, 60], xc6: [37, 41], xc7: [27, 27], xe4: [62, 152], xe5: [90, 77] };
/** The two of them in `xf7`, and what he holds in his closed hands. */
const BOTH = [[-54, 146], [96, 86]] as const, HANDS = [44, 63] as const;
/** Broken shell lies about on the floor: so many units apart. It hops for as long as so much of a sound is running under it, and so high. */
const CRUMBS = { apart: 8, deep: 5, long: 66, high: 5 } as const;
/** Something somebody once heard, on its way home. */
interface Light { x: number; y: number; vx: number; vy: number; t: number; long: number; seed: number; floor: number }

export class Pearls {
  private lights: Light[] = [];
  constructor(private v: View) {}
  fresh() { this.lights = []; }
  /** So many voices get away there. */
  frees(x: number, z: number, y: number, n: number) { const f = TOP + z; for (let i = 0; i < n; i++) this.lights.push({ x: x + (Math.random() - .5) * 26, y: f - y + (Math.random() - .5) * 22, vx: (Math.random() - .5) * 1.1, vy: -.6 - Math.random() * 1.1, t: 0, long: 150 + Math.random() * 90, seed: Math.random() * 99, floor: f }); }
  /** A shell breaks. */
  shards(x: number, z: number, y: number, n: number) { const v = this.v, f = TOP + z; v.spray(x, f - y, n, SHELL, 0, f); v.flares.add('land', x, f, 2, 'smoke'); if (y > 8) v.flares.add('crush', x, f - y, 2, 'cold'); }

  tick(w: World) {
    const v = this.v, t = v.time; for (const l of this.lights) { l.t++; l.vx += Math.sin(l.t / 17 + l.seed) * .035; l.x += l.vx; l.y += l.vy; } this.lights = this.lights.filter(l => l.t < l.long && l.y > -20);
    for (const a of w.actors) {
      const s = w.now(a), y = TOP + a.z; if (a.who === 'listener') {
        if (a.move === 'dying' && a.step === 0 && a.t === 1) this.frees(a.x, a.z, 48, 5);
        if (a.move === 'scream' && !a.step && t % 2 === 0) this.sucks(a.x + a.face * 2, y - 60, a.face, 46); if (a.move === 'wait' && t % 40 === a.id % 40) v.bit(a.x + a.face * 16, y - 46, a.face * .12, -.16, 60, '#ffe2a8', 0);
      } else if (a.who === 'collector' && a.hp > 0) {
        const m = MOUTH[s.pic]; if (m && s.pic === 'xe4' && t % 2 === 0) this.sucks(a.x + a.face * m[0], y - m[1], a.face, 60); if (a.move === 'both' && a.step === 1 && t % 2 === 0) for (const [i, b] of BOTH.entries()) this.sucks(a.x + a.face * b[0], y - b[1], i ? a.face : -a.face as 1 | -1, 44);
        if (/^(voice|both)$/.test(a.move) && s.hit) for (const f of a.move === 'both' ? [1, -1] : [a.face]) { const far = 130 + Math.random() * 190; v.bit(a.x + f * far, y - 2, f * (1.4 + Math.random() * 2), -.8 - Math.random() * 1.8, 22, Math.random() < .5 ? COLD[1] : SHELL[2], .14); }
        if (a.move === 'hers' && s.pic === 'xe5') for (let i = 0; i < 2; i++) v.bit(a.x + a.face * 96, y - 78 + Math.random() * 10, a.face * (2.2 + Math.random() * 1.6), .1 + Math.random() * .35, 80, WARM[1 + (Math.random() * 2 | 0)], 0);
        if (a.move === 'roll' && t % 2 === 0) v.bit(a.x - a.face * 40, y - 3, -a.face * (1 + Math.random() * 2), -1 - Math.random() * 1.6, 26, SHELL[t / 2 % 4], .12);
      }
    }
    const g = w.market?.her; if (g && t % 5 === 0) v.bit(g.x + (Math.random() - .5) * 6, TOP + g.z - g.y + 3, (Math.random() - .5) * .2, .18, 50, WARM[1 + (t / 5 % 2)], 0);
    const c = w.market?.hears; if (c && t % 7 === 0) v.bit(c.x + 20 + Math.random() * 10, TOP - 38 + Math.random() * 14, .3 + Math.random() * .3, -.3, 54, WARM[1 + (t % 2)], 0);
  }
  /** Air is drawn in from all sides. */
  private sucks(x: number, y: number, face: number, far: number) { const a = (Math.random() - .5) * 2.4, r = far * (.6 + Math.random() * .6), n = 16; this.v.bit(x + face * Math.cos(a) * r, y + Math.sin(a) * r, -face * Math.cos(a) * r / n, -Math.sin(a) * r / n, n, COLD[1 + (Math.random() * 2 | 0)], 0); }

  /* ---------- on the ground ---------- */
  /** The crumbs hop one after the other as the sound comes by, and the further away it is the fewer of them feel it. */
  private hops(r: Ring, cam: number) {
    const i = this.v.ink, k = 1 - r.r / r.far; if (k <= .04) return; const high = CRUMBS.high * (r.loud ? 1 : .6) * Math.min(1, .4 + k), tone = SHELL.map(c => i.color(c)), dark = i.color('#231c20'), to = Math.min(W + cam, r.x + r.r);
    for (let n = Math.floor(Math.max(cam, r.x - r.r) / CRUMBS.apart); n * CRUMBS.apart < to; n++) for (let j = 0; j * CRUMBS.deep < STREET.depth; j++) {
      if (grain(n * 5.3, j * 2.9) > .3 + k * .7) continue; const x = (n + grain(n * 3.1, j * 5.7)) * CRUMBS.apart, z = (j + grain(n * 1.7, j * 9.1)) * CRUMBS.deep, u = (r.r - Math.hypot(x - r.x, (z - r.z) / FLAT)) / CRUMBS.long; if (u <= 0 || u >= 1) continue;
      const own = grain(n * 2.3, j * 4.1), up = Math.round(high * 4 * u * (1 - u) * (.5 + own * .7)), of = tone[(r.loud ? 0 : 1) + (own > .6 ? 0 : own > .25 ? 1 : 2)]; if (up > 1) i.dot(x - cam, TOP + z, dark); i.dot(x - cam, TOP + z - up, of); if (own > .8) i.dot(x - cam + 1, TOP + z - up, of);
    }
  }
  under(w: World) {
    const v = this.v, c = v.g, i = v.ink, cam = w.cam; for (const r of w.ears.rings) this.hops(r, cam); // one can see how far he can be heard
    const h = w.market?.hoard; if (h) for (const s of h.shells) { if (s.t < 0) continue; v.lands(s.x - cam, TOP + s.z, s.t / s.long); }
    i.flush(c); const g = w.market?.her; if (g) { v.warmth(g.x - cam, TOP + g.z + 3, 26, .34); this.mote(g.x - cam, TOP + g.z + 6 + g.y * .16, 1, .3); }
    if (w.yard && w.market) for (const t of w.yard.things) if (t.pic === 'conch' && Math.abs(t.x - cam - 320) < 400) v.warmth(t.x - cam + 18, TOP + t.z - 2, 30, t.gone ? .14 : .3 + t.part * .4);
  }

  /* ---------- in the air ---------- */
  over(w: World) {
    const v = this.v, c = v.g, i = v.ink, cam = w.cam, t = v.time, m = w.market;
    if (w.yard && m) for (const q of w.yard.things) if (q.pic === 'conch' && Math.abs(q.x - cam - 320) < 400) v.warmth(q.x - cam + 18, TOP + q.z - 42, 24 + q.part * 22, q.gone ? .2 : .46 + Math.sin(t / 23 + q.x) * .07 + q.part * .3);
    if (m?.hears) this.voice(m.hears.x - cam + 22, TOP - 40, 1, 74, t * .55, 1e9, .5, WARM, 1.4);
    for (const a of w.actors) {
      const s = w.now(a), x = a.x - cam, y = TOP + a.z; if (x < -340 || x > 980) continue;
      if (a.who === 'listener') { if (a.move === 'scream' && (a.step === 1 || a.step === 2)) { const at = MOUTH[s.pic]; this.voice(x + a.face * at[0], y - at[1], a.face, 176, (a.step > 1 ? 6 : 0) + a.t, 18, .36, COLD, 3, 0, y + 6); v.cold(x + a.face * at[0], y - at[1], 26, .8); v.cold(x + a.face * (at[0] + 70), y - at[1], 44, .3); } continue; }
      if (a.who !== 'collector') continue; if (a.move === 'voice' && s.hit) { const age = (w.beat(a) > 1 ? 7 : 0) + a.t; this.voice(x + a.face * 84, y - 77, a.face, 262, age, 24, .33, COLD, 4.4, .2, y + 8); v.cold(x + a.face * 90, y - 77, 46, .9); for (const n of [1, 2]) v.cold(x + a.face * (90 + n * 74), y - 77 + n * 17, 40 + n * 16, .34); }
      if (a.move === 'both') { for (const [n, b] of BOTH.entries()) { const f = (n ? a.face : -a.face) as 1 | -1; v.cold(x + a.face * b[0], y - b[1], a.step < 2 ? 24 : 40, .6); if (!s.hit) continue; this.voice(x + a.face * b[0], y - b[1] + (n ? 0 : 26), f, 250, (a.step > 2 ? 8 : 0) + a.t, 26, .33, COLD, 4.4, n ? .22 : .4, y + 8); v.cold(x + a.face * b[0] + f * 110, y - 62, 58, .34); } }
      if (a.move === 'hers' && s.pic === 'xe5') { this.voice(x + a.face * 90, y - 77, a.face, 330, a.t * .34, 1e9, .24, WARM, 1.6, .16, y + 4); v.warmth(x + a.face * 92, y - 77, 60, .8); const h = w.hero; v.warmth(h.x - cam, TOP + h.z - 30, 44, Math.min(.5, a.t / 90)); }
      if (a.move === 'lure' && a.step) { const k = .6 + Math.sin(t / 8) * .1; v.warmth(x + a.face * HANDS[0], y - HANDS[1], 34, k); this.voice(x + a.face * (HANDS[0] + 8), y - HANDS[1], a.face, 230, t * .42, 1e9, .27, WARM, 2.2, .1, y + 4); }
      if (s.pic === 'xf10') { const k = Math.min(1, a.t / 14); v.glimmer(x - a.face * 14, y - 128, 120 * k, .9); v.glimmer(x - a.face * 14, y - 100, 60 * k, 1); }
    }
    i.flush(c); if (m) for (const s of m.hoard.shells) { if (s.t < 0) continue; const k = s.t / s.long, x = s.x0 + (s.x - s.x0) * k - cam, y = TOP + s.z0 + (s.z - s.z0) * k - TOSS.hand * (1 - k) - 4 * TOSS.arc * k * (1 - k), turn = (Math.floor(s.t / 4) + s.turn) % 4; c.save(); c.translate(half(x), half(y - 10)); c.rotate(turn * Math.PI / 2); v.props.piece('shell', 0, 16); c.restore(); }
    for (const l of this.lights) { const k = l.t / l.long, big = l.seed % 1 < .4; if (k > .7 && (l.t & 3) === 0) continue; if (big) v.glimmer(l.x - cam, l.y, 15, .5 * (1 - k)); this.mote(l.x - cam, l.y, big ? 2.5 : 1.5, 1 - k * .5); }
    if (m?.her) { const g = m.her, x = g.x - cam, y = TOP + g.z - g.y, k = 1 + Math.sin(g.t / 21) * .08 + Math.min(.45, g.stays / 160); v.glimmer(x, y, 36 * k, .9); v.glimmer(x, y, 15 * k, 1); this.mote(x, y, g.stays > 60 ? 3.5 : 2.5, 1); }
  }
  /** A small light: white in the middle, with four short arms. */
  private mote(x: number, y: number, r: number, a: number) { const c = this.v.g, was = c.globalAlpha, u = on(x), n = Math.round(y), e = Math.round(r); c.globalAlpha = was * a; if (e) { c.fillStyle = WARM[2]; c.fillRect(u - e, n, e * 2 + 1, 1); c.fillRect(u, n - e, 1, e * 2 + 1); c.fillStyle = WARM[1]; c.fillRect(u - e + 1, n, e * 2 - 1, 1); c.fillRect(u, n - e + 1, 1, e * 2 - 1); } c.fillStyle = WARM[0]; c.fillRect(u, n, 1, 1); c.globalAlpha = was; }
  /** Bows that run away from a mouth, one after the other, wider and fainter the further they are. `age` in ticks since it opened, `long` until it falls silent.
   *  `thick`: how strong they are in the middle, `tilt`: how far they look down, `ground`: where the street ends them. */
  private voice(x: number, y: number, face: 1 | -1, reach: number, age: number, long: number, open: number, tone: readonly string[], thick: number, tilt = 0, ground = 354) {
    const i = this.v.ink, blow = long < 1e6, step = blow ? 21 : 16, first = age * (blow ? 34 : 3.2), last = blow ? Math.max(0, (age - long + 7) * 34) : 0, cols = tone.map(q => i.color(q));
    for (let r = first % step + step * .4; r < Math.min(reach, first); r += step) {
      if (r < last) continue; const k = r / reach, n = Math.max(5, Math.ceil(r * open * 2 * 1.9)), seed = Math.floor((first - r) / step + .5), fat = thick * (blow ? .7 + k * .5 : 1 - k * .35);
      for (let q = 0; q <= n; q++) {
        const edge = Math.abs(q / n - .5) * 2, g = grain(q * .5 + seed * 5.3, seed * 1.9 + (this.v.time >> 1) * .6); if (g < (blow ? .05 + k * .2 : .14 + k * .4) + edge * edge * .3) continue;
        const a = tilt - open + 2 * open * q / n, m = Math.max(1, Math.round((1 - edge * edge) * fat)), first2 = k + edge * .3 < .5 ? 0 : k + edge * .3 < .82 ? 1 : 2;
        for (let d = 0; d < m; d++) { const e = r - d - (g > .8 ? 1 : 0), py = y + Math.sin(a) * e; if (py < ground) i.dot(half(x + face * Math.cos(a) * e), half(py), cols[Math.min(3, first2 + d)]); }
      }
    }
  }
}
