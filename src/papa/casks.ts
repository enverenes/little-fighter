// What it looks like when the stranded ship leans. The night outside rises on one side of the holes in her belly and sinks on the other, the lamps hang straight down while everything around them doesn't, the water that stands between the ribs runs over the planks to the lower side, and barrels roll.
// Nothing is turned or bent here: every position of a barrel, a lamp and a stave is a drawing of its own (heel.webp), and the holes show another part of the night (heel-out.webp behind heel-hull.webp). The rules are in heel.ts.
import { cels } from './cels';
import { CASK, ROLL, type Cask } from './heel';
import { FINE, grain, TONES } from './ink';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

/** Leaning back with both feet against the planks, and his coat goes to and fro. */
const BRACED = cels('Bu19-29/2 Bu27-21/2');

const TOP = STREET.top, W = 640, DEEP = STREET.depth, half = (v: number) => Math.round(v * FINE) / FINE, [WHITE, PALE, TEAL, DARK] = TONES.sea;
/** The holes in her side, in dots of the painting, and how many dots the night moves in them where she leans most. */
const HOLES = [[66, 138, 268, 304], [596, 14, 694, 104], [756, 2, 924, 178], [756, 246, 924, 308], [990, 52, 1290, 334], [1436, 8, 1604, 198], [1706, 0, 1806, 84], [1926, 92, 2084, 304]] as const, LIFT = 15;
/** Where the lamps hang in the painting, and how heavy they are: how fast they come back, and how soon they are still. */
const LAMPS = [[121, 72], [1020, 65], [2025, 62]] as const, HANGS = { pull: .011, rubs: .03 } as const;
/** So far a barrel rolls from one drawing to the next, and so many there are. */
const TURN = CASK.r * Math.PI * 2 / 16, ROUND = 16;
/** How fast the water runs over the planks, and how far apart its strips are. */
const RUNS = 9.5, DUST = ['#77706e', '#575053', '#8b8794'], SPLIT = ['#9c8670', '#7a6556', '#5c4b44', '#362a2a'], ROPE = ['#a08a66', '#6b5a44', '#2a221f'];

interface Stave { x: number; y: number; vx: number; vy: number; floor: number; a: number; spin: number; t: number; long: number }

export class Casks {
  private swing = 0; private way = 0; private staves: Stave[] = []; private turns = new Map<number, { x: number; a: number }>(); private left: Cask[] = []; private wash = 0; private down: 1 | -1 = 1;
  constructor(private v: View) {}
  fresh() { this.swing = this.way = this.wash = 0; this.staves = []; this.turns.clear(); this.left = []; }

  tick(w: World) {
    const h = w.heel, v = this.v; if (!h) return; const t = v.time, pull = h.lean + (h.t && h.t < ROLL.warn ? Math.sin(h.t / 9) * .22 : 0);
    this.way += (pull - this.swing) * HANGS.pull - this.way * HANGS.rubs; this.swing = Math.max(-1.05, Math.min(1.05, this.swing + this.way)); if (Math.abs(pull) + Math.abs(this.swing) + Math.abs(this.way) * 9 < .05) this.swing = this.way = 0;
    if (h.t > ROLL.warn - 6) { this.wash += RUNS; this.down = h.dir; } else this.wash = 0;
    if (h.steep && t % 4 === 0) v.gore.leans(h.dir);
    if (this.wash > 0) for (const a of w.actors) { const u = (h.dir > 0 ? a.x - w.cam : W - a.x + w.cam) + 78; if (a.y <= 0 && !w.now(a).gone && u >= this.wash - RUNS && u < this.wash) v.spray(a.x - h.dir * 6, TOP + a.z - 2, 14, [WHITE, PALE, TEAL], h.dir * .5, TOP + a.z + 2); } // it breaks at their feet
    for (const c of h.casks) { const was = this.turns.get(c.id); if (was) { was.a += (c.x - was.x) / TURN; was.x = c.x; } else this.turns.set(c.id, { x: c.x, a: c.id * 5 }); } if (!h.casks.length && this.turns.size) this.turns.clear();
    for (const s of this.staves) { s.t++; if (s.y >= s.floor && s.vy >= 0) { if (s.vy > 1.3) { s.vy *= -.34; s.vx *= .6; s.spin *= .5; } else { s.vy = 0; s.y = s.floor; s.spin = 0; s.vx = s.vx * .8 + h.lean * .28; } } else s.vy += .24; s.x += s.vx; s.y = Math.min(s.floor, s.y + s.vy); s.a += s.spin; } this.staves = this.staves.filter(s => s.t < s.long);
    if (h.t && h.t < ROLL.warn + 40 && t % (h.t < 24 ? 4 : 2) === 0) v.bit(w.cam + Math.random() * W, 14 + Math.random() * 90, h.lean * .5, .5 + Math.random() * .8, 70, DUST[t / 2 % 3 | 0], .035); // it trickles out of her seams
    for (const c of h.casks) if (c.tied <= 0 && !c.gone && t % 3 === 0) v.bit(c.x - c.dir * (10 + Math.random() * 8), TOP + c.z - Math.random() * 3, -c.dir * Math.random() * .8, -.4 - Math.random() * .7, 18, SPLIT[t % 4], .09);
  }
  /** What hangs close to the eye swings with it, as a whole. */
  hangs(thing: string) { return this.swing && /^(ropes|net|sail)$/.test(thing) ? half(this.swing * 11) : 0; }
  /** The planks go from under him: he gets low and slides, as he does at the end of a dash. */
  braced(a: Actor, w: World): string | null { const k = Math.abs(w.heel!.lean); return a === w.hero && a.move === 'idle' && a.y <= 0 && k > .34 && !w.scene ? BRACED[(this.v.time >> 2) % BRACED.length] : null; }
  react(b: Beat) {
    if (b.k !== 'own') return; const v = this.v, y = TOP + b.z - b.y;
    if (b.what === 'snaps') { v.spray(b.x - b.n * 14, TOP + b.z - 30, 9, ROPE, -b.n * 1.2, TOP + b.z); v.flares.add('dust', b.x - b.n * 8, TOP + b.z, 1, 'smoke', b.n > 0 ? 1 : -1); }
    if (b.what === 'sent') { v.flares.add('clash', b.x - b.n * 12, y - 4, 2, 'iron', b.n > 0 ? 1 : -1); v.spray(b.x - b.n * 12, y - 4, 10, SPLIT, b.n * 1.4, TOP + b.z); v.hit(3); }
    if (b.what === 'bursts') {
      v.flares.add('hit', b.x, y - 3, 2, 'cold'); v.flares.add('dust', b.x, TOP + b.z, 2, 'smoke'); v.spray(b.x, y - 6, 26, SPLIT, b.n * .9, TOP + b.z); v.spray(b.x, y, 12, [PALE, TEAL, DARK], b.n * .7, TOP + b.z);
      for (let i = 0; i < 9; i++) this.staves.push({ x: b.x + (Math.random() - .5) * 20, y: y - 14 + Math.random() * 22, vx: (Math.random() - .5) * 5 + b.n * 1.1, vy: -1.6 - Math.random() * 3.6, floor: TOP + b.z + 3 - Math.random() * 9, a: Math.random() * 8, spin: (Math.random() - .5) * .7, t: 0, long: 150 + Math.random() * 120 });
    }
  }
  private piece(name: string, x: number, y: number) { const f = this.v.frames.heel[name]; if (!f) return; this.v.g.drawImage(this.v.img.heel, f[0], f[1], f[2], f[3], half(x - f[4] / FINE), half(y - f[5] / FINE), f[2] / FINE, f[3] / FINE); }

  /* ---------- behind the planks ---------- */
  /** Her side with the holes in it, the night behind it a little higher or lower than it was, and the lamps. While she lies still the painting says all that. */
  far(w: World, pan: number) {
    const h = w.heel!, v = this.v, c = v.g; if (!this.swing && Math.abs(h.lean) < .03) return; const night = v.img['heel-out'];
    for (const [x0, y0, x1, y1] of HOLES) { const at = Math.max(-1, Math.min(1, (pan + (x0 + x1) / 4 - W / 2) / (W / 2))); if (pan + x1 / 2 < -4 || pan + x0 / 2 > W + 4) continue; const up = Math.round(h.lean * at * LIFT), sx = x0 - 3, wide = x1 - x0 + 6, sy = Math.max(0, y0 - 3), from = Math.max(0, sy + up), high = y1 + 3 - sy; c.drawImage(night, sx, from, wide, high, pan + sx / FINE, sy / FINE, wide / FINE, high / FINE); }
    c.drawImage(v.img['heel-hull'], pan, 0, 1080, v.img['heel-hull'].height / FINE);
    for (const [i, [x, y]] of LAMPS.entries()) if (pan + x / FINE > -60 && pan + x / FINE < W + 60) this.piece('lamp' + (4 - Math.max(-4, Math.min(4, Math.round(this.swing * 4 + (i - 1) * .3 * Math.abs(this.swing))))), pan + x / FINE, y / FINE);
  }

  /* ---------- on the planks, under everybody ---------- */
  under(w: World) {
    const h = w.heel!, i = this.v.ink, c = this.v.g, cam = w.cam, t = this.v.time; this.left = [...h.casks].sort((a, b) => a.z - b.z);
    for (const q of h.casks) if (q.tied > 0 && h.t > 14) this.lane(q, cam, t, 1 - q.tied / (ROLL.warn + 24)); if (this.wash > 0) this.water(h.lean, cam); i.flush(c);
    for (const q of h.casks) { const x = Math.round(q.x - cam), y = Math.round(TOP + q.z), r = CASK.r + 3; c.fillStyle = 'rgba(0,0,0,.46)'; for (let k = -4; k <= 4; k++) { const e = Math.round(r * Math.sqrt(1 - k * k / 20)); c.fillRect(x - e, y + k - 1, e * 2, 1); } }
    for (const s of this.staves) if (s.vy === 0) this.stave(s, cam);
  }
  /** Where it is going to roll: the grit in the two seams beside it starts to run, crumb by crumb and in bunches, always in the direction it will come, and between them it starts to jump. */
  private lane(q: Cask, cam: number, t: number, k: number) {
    const i = this.v.ink, near = q.tied < 26 && t % 8 < 4, cols = [i.color(near ? '#c9d6ea' : '#74849f'), i.color(near ? '#8ea3c4' : '#4b5975')]; // no brighter than the planks where the moon lies on them
    for (const [side, z] of [q.z - CASK.deep, q.z + CASK.deep].entries()) for (let n = 0; n < 164; n++) { const bunch = grain(Math.floor(n / 5) * 2.7, 3.3 + side + q.id * .7), own = grain(n * 1.9, 7.7 + side); if (own > .34 + bunch * .6) continue; const x = ((n * 4 + t * 2.5 * q.dir) % (W + 16) + W + 16) % (W + 16) - 8, far = (q.dir > 0 ? x : W - x) / W; if (far > .16 + k * 1.2) continue; const up = (t + n * 7) % 16 < 4 ? 1 : 0; for (let m = 0; m < 1 + own * 7; m++) i.dot(half(x) + m, half(TOP + z) - up, cols[(m + n) % 3 ? 0 : 1]); }
    for (let n = 0; n < 26 * k; n++) { const x = grain(n * 3.7, q.id * 1.9 + Math.floor(t / 7) * .37) * W, z = q.z + (grain(n * 1.3, 5.1 + Math.floor(t / 7)) - .5) * CASK.deep * 1.7, up = t % 7; i.dot(half(x), half(TOP + z - (up < 4 ? up : 7 - up) * .8), cols[1]); }
  }
  /** The water comes from the upper side: a white seam that is never straight, foam behind it, and behind that a thin film in strips, until it has run off. */
  private water(lean: number, cam: number) {
    const i = this.v.ink, c = this.v.g, t = this.v.time, d = this.down, pale = i.color('#dcecf6'), foam = i.color('#8fb0cf'), runs: number[][] = [[], [], [], []], beat = Math.floor(t / 4), thin = Math.max(.25, Math.min(1, Math.abs(lean) * 1.3));
    for (let y = 1; y < DEEP + 10; y += 1) {
      const wave = grain(y * .085, 2.3) * 74 + grain(y * .31 + beat * .11, 7.7) * 22, head = this.wash - 40 - wave, at = (u: number) => half(d > 0 ? u : W - u), row = TOP + y; if (head < -8) continue;
      if (head < W + 30) { for (let n = 0; n < 5 + grain(y * .7, beat * .3) * 9; n += 1) i.dot(at(head - n), row, n < 3 ? pale : foam); if (grain(y * 1.9, beat * .7) > .62) i.dot(at(head + 3 + grain(y, beat) * 9), row, pale); }
      if (grain(y * 2.7, 1.1) < .46) continue; const from = Math.max(0, head - 420 - wave * 2); // where it has gone by the planks are wet, and what is left runs after it
      for (let u = from + (grain(y * 3.3, 9.1) * 40 + this.wash * .55) % 38; u < Math.min(W, head - 12); u += 24 + grain(y * 1.7, u * .02) * 34) { const long = (5 + grain(u * .05, y * .9) * 22) * thin, lit = grain(u * .013 + beat * .09, y * .37), wide = half(long), x = half(d > 0 ? u : W - u - long); runs[lit > .68 ? 1 : lit > .4 ? 2 : 3].push(x, row, wide); if (lit > .8 && long > 5) runs[0].push(d > 0 ? x + wide - 3 : x, row, 3); }
    }
    for (const [k, col] of ['#2a4262', '#46638a', '#8fb0cf', '#dcecf6'].entries()) { c.fillStyle = col; const all = runs[3 - k]; for (let n = 0; n < all.length; n += 3) c.fillRect(all[n], all[n + 1], all[n + 2], 1); }
  }
  private stave(s: Stave, cam: number) { if (s.long - s.t < 24 && s.t % 4 < 2) return; this.piece('s' + (Math.round(s.a) % 8 + 8) % 8, s.x - cam, s.y); }

  /* ---------- between them ---------- */
  /** A barrel stands where it stands: behind whoever is nearer to the eye. */
  upto(w: World, z: number) { while (this.left.length && this.left[0].z <= z) this.cask(w, this.left.shift()!); }
  private cask(w: World, q: Cask) {
    const v = this.v, i = v.ink, c = v.g, a = this.turns.get(q.id)?.a ?? 0, t = v.time, h = w.heel!, tugs = q.tied > 0 ? h.t > 26 && t % (q.tied < 26 ? 4 : 9) < 2 ? q.dir : 0 : 0, hop = q.tied > 0 ? 0 : Math.abs(Math.sin(q.way / 23.5)) * 1.6, x = q.x - w.cam + tugs * .5, y = TOP + q.z + 2;
    if (q.tied > 0) for (const [dx, up, far] of [[-4, 30, 64], [6, 15, 70]] as const) { const ax = x - q.dir * dx * .5, ay = y - up, bx = ax - q.dir * far, by = ay - 26; for (let n = 0; n <= 80; n++) { const k = n / 80, sag = tugs ? 0 : Math.sin(k * Math.PI) * 5, X = half(ax + (bx - ax) * k), Y = half(ay + (by - ay) * k + sag); i.dot(X, Y, i.color(ROPE[n % 6 < 3 ? 0 : 1])); i.dot(X, Y + 1, i.color(ROPE[2])); } } i.flush(c);
    this.piece('b' + (Math.round(a) % ROUND + ROUND) % ROUND, x, y - hop);
    if (q.tied > 0) { for (const up of [30, 15]) for (let n = -15; n <= 15; n++) { const Y = half(y - up + (1 - n * n / 225) * 3); i.dot(half(x + n), Y, i.color(ROPE[(n + 60) % 6 < 3 ? 0 : 1])); i.dot(half(x + n), Y + 1, i.color(ROPE[2])); } i.flush(c); }
  }
  over(w: World) { for (const s of this.staves) if (s.vy !== 0) this.stave(s, w.cam); }
}
