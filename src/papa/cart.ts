// The rails between the hammers and the shaft. What it looks like: the mountain at three speeds, the wagon that stands still in it, and everything that comes along. The rules are in rails.ts.
import { cast, open } from './glow';
import { FINE, grain, patch, TONES } from './ink';
import { MOVES } from './moves';
import { BRAKE, CART, END, ends, GAP, IRON, WAGON, type Iron, type Rails as Ride } from './rails';
import { settle } from './shine';
import type { Look } from './stretch';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

const W = 640, H = 360, LINE = 236, LONG = 1080, TOP = STREET.top, half = (v: number) => Math.round(v * FINE) / FINE, turn = (v: number, n: number) => ((v % n) + n) % n;
/** How much slower than the rails the wall of the tunnel goes past, the supports in front of the hall, and the hall itself. */
const SLOW = { wall: .56, props: .72, hall: .15 } as const;
/** First the tunnel, then the mountain is hollow, again and again: how long each is, on the wall. */
const ROUND = 2500, SHUT = 1040, DARK = 2800;
/** The foot of the wagon's planks in front, its four wheels, and how high they stand. How much way there is between two pictures of a wheel. */
const FOOT = TOP + 75, WHEELS = [WAGON.last, WAGON.last + 50, WAGON.first - 50, WAGON.first], AXLE = 351, STEP = 3.1;
/** What burns over there: where it is in the picture of the hall, and how far its light reaches over the planks. And how much faster than the rails whatever passes close to the eye. */
const FIRES = [[255, 84], [401, 74], [680, 90], [868, 100], [514, 60], [111, 44]] as const, CLOSE = 1.75;
/** Where the lamps hang on the wall. */
const LAMPS = [135, 405, 675, 945], HOT = ['#fff6d2', '#ffd07a', '#ff9a3c', '#d8602a'];
/** On the other track: where the wheels of a cart stand, and where the feet of whoever rides in it are. */
/** Where one plank ends and the next begins, in dots from the upper edge of the drawing: the light ends on each of them somewhere else. */
const PLANKS = [0, 34, 44, 54, 67, 81, 97, 115, 135, 158, 184];
/** So far apart are the joints of the iron the tubs hang from. */
const JOINT = 58;
const TRACK = 258, STANDS = TOP - CART.ledge;
/** Where the timbers of the roof are, and what lies on them. */
const ROOF = 26, SOOT = ['#5b4a40', '#3c302a', '#7a6250', '#3c302a', '#5b4a40', '#ff9a3c'];

export class Rails implements Look {
  private dy = 0; private swing = 0; private tilt = 0; private glow = 0; private done = 99; private lever = -1; private posts: number[] = []; private rest = 90; private deep = 0; private aside = 0;
  constructor(private v: View) {}
  fresh() { this.dy = this.swing = this.tilt = this.glow = 0; this.done = 99; this.lever = -1; this.posts = []; this.rest = 90; this.deep = 0; }
  private ride(w: World) { return w.stretch as Ride; }
  private cut(name: string, x: number, y: number, flip = false) { const f = this.v.frames.rails[name], c = this.v.g, w = f[2] / FINE, h = f[3] / FINE; if (flip) { c.save(); c.translate(half(x + f[4] / FINE), half(y - f[5] / FINE)); c.scale(-1, 1); c.drawImage(this.v.img.rails, f[0], f[1], f[2], f[3], 0, 0, w, h); c.restore(); return; } c.drawImage(this.v.img.rails, f[0], f[1], f[2], f[3], half(x - f[4] / FINE), half(y - f[5] / FINE), w, h); }

  tick(w: World) {
    const v = this.v, r = this.ride(w), t = v.time; if (r.leg === 'leaps' && r.t < 3) v.gore.fresh(); // what lies on the planks goes down with them
    const k = Math.min(1, r.v / 11); this.dy += (r.up + (r.fell && r.rides ? Math.min(20, r.fell * 1.1) : 0) - this.dy) * .5; this.tilt += (r.lean - this.tilt) * .1; this.swing = this.tilt * 7 + Math.sin(t / 9) * k * 2; this.glow *= .97; if (this.lever >= 0) this.lever++; this.deep = this.low(r); { const k = Math.min(1, this.deep / 190); this.aside = half(290 * k * k * (3 - 2 * k)); }
    if (r.v > 4 && r.rides && !r.called && !r.irons.length && !r.gap && !r.fell && --this.rest <= 0) { this.posts.push(W + 60); this.rest = 70 + Math.random() * 120 - r.v * 4; } this.posts = this.posts.map(x => x - r.v * CLOSE).filter(x => x > -60);
    if (r.runs) { // what the wheels strike from the rails
      const n = Math.abs(r.lean) > .3 ? 7 : r.v > 9 ? 4 : r.v > 6 ? 3 : r.v > 3 ? 1 : 0; for (let i = 0; i < n; i++) if (Math.random() < .3 + k * .5) v.bit(WHEELS[Math.random() * 4 | 0] - 6 + Math.random() * 6, 356 - Math.random() * 4, -r.v * (.5 + Math.random() * .6), -Math.random() * (1.6 + Math.abs(r.lean) * 2.4), 16 + Math.random() * 18, HOT[Math.random() * 4 | 0], .13);
      if (Math.abs(r.lean) > .3 && t % 2 === 0) { const x = r.lean > 0 ? WAGON.to + 28 : WAGON.from - 28; v.bit(x, 340 + Math.random() * 12, -r.v * .4 + (Math.random() - .5) * 3, -2 - Math.random() * 3, 24, HOT[Math.random() * 3 | 0], .16); }
    }
    if (r.called && r.called.in > -4) for (const l of r.called.lanes) for (let n = 0; n < 2; n++) { const z = WAGON.lanes[l] + (Math.random() - .5) * 18, [lo, hi] = ends(z), fall = .12, vy = 2 + Math.random() * 1.5, down = TOP + z - ROOF; v.bit(lo + Math.random() * (hi - lo), ROOF, -.4 - Math.random() * .5, vy, (Math.sqrt(vy * vy + 2 * fall * down) - vy) / fall, SOOT[Math.random() * 6 | 0], fall); } // what hangs up there shakes the soot out of the timbers, and it falls where it will come
    for (const c of r.carts) if (c.due < -16 && c.due > -50 && t % 2 === 0) v.bit(c.x + (Math.random() - .5) * 60, TRACK - 2, -r.v * .6 - Math.random() * 2, -Math.random() * 2.4, 18, HOT[Math.random() * 4 | 0], .14);
    if (r.edge > 4 && t % 2 === 0) v.bit(w.hero.x + (r.lean > 0 ? 8 : -8), TOP + w.hero.z + 1, -r.lean * 1.5, -1.6 - Math.random() * 2, 14, HOT[Math.random() * 3 | 0], .16);
  }
  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v; if (b.what === 'off') { this.lever = 0; v.flares.add('crush', b.x, TOP + b.z - 20, 2, 'iron'); } if (b.what === 'struck') v.flares.add('clash', b.x, TOP + b.z - b.y, 2, 'iron', -1);
    if (b.what === 'lands') { const r = this.ride(w); if (r.leg === 'there') { for (let i = 0; i < 5; i++) v.dust(b.x - 30 + i * 15, TOP + w.hero.z, 3); return; } for (const x of WHEELS) { for (let i = 0; i < 16; i++) v.bit(x, 356, -r.v * .5 + (Math.random() - .5) * 7, -1 - Math.random() * 4.4, 26 + Math.random() * 14, HOT[Math.random() * 4 | 0], .16); v.flares.add('crush', x, 350, 1, 'iron'); } for (let i = 0; i < 9; i++) v.dust(WAGON.from + 20 + i * 47, TOP + 6 + (i % 3) * 28, 2); for (let i = 0; i < 40; i++) v.bit(WAGON.from - 20 + Math.random() * 456, FOOT - Math.random() * 70, -r.v * .3 + (Math.random() - .5) * 3, -2 - Math.random() * 3.4, 22 + Math.random() * 12, ['#8c684a', '#c09468', '#5c402c'][i % 3], .2); }
    if (b.what === 'below') { this.glow = 1; for (let i = 0; i < 90; i++) v.bit(-this.aside + Math.random() * (b.x + this.aside), this.deep + 362, (Math.random() - .5) * 3, -4 - Math.random() * 9, 40 + Math.random() * 30, HOT[Math.random() * 4 | 0], .1); } if (b.what === 'smash') for (let i = 0; i < 46; i++) v.bit(b.x + (Math.random() - .5) * 30, 352 - Math.random() * 20, -6 - Math.random() * 6, -3 - Math.random() * 6, 34 + Math.random() * 16, i % 3 ? HOT[Math.random() * 4 | 0] : '#9a704d', .2);
  }

  /* ---------- the mountain ---------- */
  /** Where along the wall the picture begins. */
  private along(r: Ride) { return r.at * SLOW.wall; }
  /** Which pieces of the picture are tunnel. */
  private shut(r: Ride): [number, number][] {
    const s = this.along(r), all: [number, number][] = []; if (r.leg === 'leaps' || r.leg === 'there' || r.end < 9e3) { const x = Math.max(-200, r.end + 4); all.push([-200, x]); if (r.brink < 9e3) all.push([r.brink + 20, W + 200]); return all; }
    for (let k = Math.floor((s - SHUT) / ROUND) - 1; k * ROUND < s + W + 200; k++) all.push([k * ROUND - s - (k === 0 ? 400 : 0), k * ROUND + SHUT - s]); all.push([r.cave * SLOW.wall + W + 60 - s, r.cave * SLOW.wall + W + 60 + DARK - s]);
    const one: [number, number][] = []; for (const [a, b] of all.sort((p, q) => p[0] - q[0])) { const l = one[one.length - 1]; if (l && a < l[1] + 140) l[1] = Math.max(l[1], b); else one.push([a, b]); } return one.filter(([a, b]) => b > -70 && a < W + 70);
  }
  far(w: World) {
    if (this.deep) this.v.g.translate(this.aside, -this.deep); const v = this.v, c = v.g, r = this.ride(w), d = half(this.dy * .35), walls = this.shut(r), all = walls.some(([a, b]) => a <= -60 && b >= W + 60);
    if (!all) { const im = v.img['rails-far'], x = -turn(half(r.at * SLOW.hall), LONG); for (let i = 0; i < 2; i++) c.drawImage(im, half(x + i * LONG), half(this.dy * .16), LONG, LINE); this.supports(r); }
    const im = v.img['rails-wall'], s = this.along(r); for (const [a, b] of walls) {
      const x0 = Math.max(0, half(a)), x1 = Math.min(W, half(b)); c.save(); c.beginPath(); c.rect(x0, 0, Math.max(0, x1 - x0), LINE + 2); c.clip(); c.fillStyle = '#05060a'; c.fillRect(x0, 0, x1 - x0, 30); const from = -turn(half(s), LONG); for (let i = 0; i < 2; i++) c.drawImage(im, half(from + i * LONG), d, LONG, LINE); c.restore();
      for (const [x, flip] of [[a, false], [b, true]] as const) { if (x < -64 || x > W + 64) continue; for (const [y, over] of [[-10, false], [112, true]] as const) { c.save(); if (over) { c.beginPath(); c.rect(0, 112, W, LINE - 112); c.clip(); } this.cut('brink', flip ? x + 24 : x - 24, y + d, flip); c.restore(); } }
    }
    this.lit(r, d);
  }
  /** Timber that holds the roof up where there is no wall. */
  private supports(r: Ride) {
    const v = this.v, s = half(r.at * SLOW.props), gap = 330, d = half(this.dy * .5); for (let k = Math.floor((s - 40) / gap); k * gap - s < W + 40; k++) { const x = half(k * gap - s); for (let i = 0; i < 3; i++) v.g.drawImage(v.img['rails-wall'], 534, 190, 44, 216, x, d - 8 + i * 108, 22, 108); v.g.fillStyle = 'rgba(8,5,9,.55)'; v.g.fillRect(x, 0, 22, LINE); v.g.fillStyle = '#e07a34'; v.g.fillRect(x + 21, 0, 1, LINE); v.g.fillStyle = '#8c3f1c'; v.g.fillRect(x + 20, 0, 1, LINE); v.g.fillRect(x, 0, 1, LINE); }
  }
  /** The lamps on the wall, and the fire in the hall. */
  private lit(r: Ride, d: number) {
    const c = this.v.g, s = this.along(r), dim = 1 - r.dark; if (dim < .1) return; for (const [a, b] of this.shut(r)) for (let k = Math.floor(s / LONG); k * LONG < s + W; k++) for (const l of LAMPS) { const x = k * LONG + l - s; if (x > a - 10 && x < b && x > -90 && x < W + 90) cast(c, 'fire', x, 84 + d, 62, 62, .34 * dim); }
  }
  /** What lights them up as it goes past. */
  hung(w: World): { x: number; color: string; reach: number; power: number; fire?: boolean }[] {
    const r = this.ride(w), s = this.along(r), all: { x: number; color: string; reach: number; power: number; fire?: boolean }[] = [], dim = 1 - r.dark; if (dim < .1) return all; let open_ = 1;
    for (const [a, b] of this.shut(r)) { if (a < 200 && b > 440) open_ = 0; for (let k = Math.floor(s / LONG); k * LONG < s + W; k++) for (const l of LAMPS) { const x = k * LONG + l - s; if (x > a && x < b && x > -60 && x < W + 60) all.push({ x, color: '#ffc27a', reach: 170, power: .8 * dim }); } } if (open_) all.push({ x: 320, color: '#ff8a34', reach: 560, power: .55 * dim, fire: true }); return all;
  }

  /* ---------- the ground, and the wagon on it ---------- */
  street(w: World) {
    const v = this.v, c = v.g, r = this.ride(w), y = half(LINE + this.dy); c.fillStyle = '#05060a'; c.fillRect(0, LINE - 1, W, H - LINE + 1); this.ground(r, y); for (const q of r.lost) if (q.under) v.standing({ who: q.who, face: q.face, id: 0 } as Actor, q.pic, q.x, FOOT + q.y, 'rails', 1);
    this.stations(r); this.beside(w, r); if (r.leg !== 'there' || r.t < 40) this.wagon(r); v.ink.flush(c); return true;
  }
  bare(w: World, x: number) { return this.ride(w).rides && (x < WAGON.from - 14 || x > WAGON.to + 14); }
  private ground(r: Ride, y: number) {
    const v = this.v, c = v.g, x = -turn(half(r.at), LONG), fast = Math.max(0, Math.min(1, (r.v - 2) / 2.4)), row = (im: CanvasImageSource) => { for (let i = 0; i < 2; i++) c.drawImage(im, x + i * LONG, y, LONG, H - LINE); };
    if (fast < 1) row(v.img['rails-floor']); if (fast > 0) { c.globalAlpha = Math.round(fast * 4) / 4; row(v.img['rails-fast']); c.globalAlpha = 1; }
    if (fast > .5) for (let i = 0; i < 26; i++) { const deep = (i * 37 % 100) / 100, q = turn(i * 173 - r.at * (1 + deep * .1), W + 120) - 60, ty = y + 14 + deep * 108, long = 10 + (i * 23 % 34); if (ty > H || i % 5 && i & 1) continue; c.fillStyle = i % 4 ? 'rgba(150,126,108,.34)' : 'rgba(214,190,160,.42)'; patch(c, q, ty, long, 1); }
    if (r.gap) this.chasm(r.gap.x, r.gap.x + r.gap.long, y); if (r.end < 9e3) this.shaft(r, y);
  }
  /** The shaft: he has seen nothing as deep as that yet. Its far wall goes past more slowly than its edges, and goes on under the picture. */
  private shaft(r: Ride, y: number) {
    const c = this.v.g, im = this.v.img['lift-far'], b = r.brink < 9e3 ? r.brink : W + 80, x0 = Math.max(-4 - this.aside, half(r.end)), x1 = Math.min(W + 4, half(b + 20)); if (x1 <= x0 || !im) return; const s = turn(half(-r.end * .3), W), t = this.deep;
    c.save(); c.beginPath(); c.rect(x0, t, x1 - x0, H + 4); c.clip(); for (let i = -1; i < 2; i++) if (i * W - s < x1 && (i + 1) * W - s > x0) c.drawImage(im, 0, 860 + t * FINE, W * FINE, H * FINE, half(i * W - s), t, W, H); if (!t) for (let i = 1; i < 9; i++) { c.fillStyle = 'rgba(4,4,8,.09)'; c.fillRect(x0, t + i * 40, x1 - x0, H - i * 40 + 4); } c.restore();
    if (t && b < W + 70) { c.save(); c.beginPath(); c.rect(b + 16, H, W, t + H); c.clip(); c.fillStyle = '#0a080b'; c.fillRect(b + 16, H, W, t + H); c.globalAlpha = .6; c.translate(half(b + 16), H + 1080); c.rotate(-Math.PI / 2); c.drawImage(this.v.img['rails-wall'], 0, 200, 2160, 272, 0, 0, 1080, 136); c.restore(); } // the same rock, lying on its side
    for (let k = Math.floor(t / 122); k * 122 < t + H; k++) { if (r.end > -70) this.cut('brink', r.end + 22, k * 122, true); if (b < W + 70) this.cut('brink', b - 24, k * 122); } if (r.end > 0) { c.fillStyle = '#05070c'; for (const q of [28, 64, 96]) { c.fillRect(half(r.end) - 6, y + q - 1, 22, 4); } c.fillStyle = '#8e8a94'; for (const q of [28, 64, 96]) c.fillRect(half(r.end) - 6, y + q, 20, 2); }
  }
  /** Nothing is there. Far below it is red. */
  private chasm(a: number, b: number, y: number) {
    const c = this.v.g, x0 = Math.max(-4, half(a)), x1 = Math.min(W + 4, half(b)); if (x1 <= x0) return; const deep = ['#0a0609', '#0a0609', '#10080a', '#170b0b', '#210f0d', '#2e130e', '#40190f', '#571f10']; for (const [i, s] of deep.entries()) { c.fillStyle = s; c.fillRect(x0, y + i * 15.5, x1 - x0, 16); }
    for (let i = 0; i < 40; i++) { const q = x0 + turn(i * 61.7 - this.v.time * .2, Math.max(1, x1 - x0)), h = turn(i * 29 - this.v.time * .5, 90); c.fillStyle = HOT[1 + i % 3]; c.globalAlpha = .25 + h / 160; patch(c, q, y + 30 + h, 1, 1); } c.globalAlpha = 1;
    c.save(); c.beginPath(); c.rect(0, y, W, H); c.clip(); if (a > -70) this.cut('brink', a + 22, y, true); if (b < W + 70) this.cut('brink', b - 22, y); c.restore();
  }
  /** Solid ground: where he has got on, and where he stands in the end. */
  private stations(r: Ride) {
    const v = this.v, c = v.g, im = v.img['foundry-floor'], stone = (a: number, b: number) => { const x0 = Math.max(0, half(a)), x1 = Math.min(W, half(b)); if (x1 > x0) c.drawImage(im, 700 + (x0 - a) * FINE, 0, (x1 - x0) * FINE, 240, x0, 240, x1 - x0, 120); };
    const edge = WAGON.from - 2 - r.at; if (edge > -20) { stone(edge - 400, edge); c.fillStyle = '#05070c'; c.fillRect(half(edge), 240, 2, 120); c.fillStyle = 'rgba(5,6,10,.5)'; c.fillRect(half(edge - 6), 240, 6, 120); }
    if (r.brink < W + 40) { stone(r.brink - 2, W + 400); c.save(); c.beginPath(); c.rect(0, LINE + 2, W, H); c.clip(); this.cut('brink', r.brink - 24, LINE + 2); c.restore(); if (r.leg === 'there' && r.v < 1) { const x = 606; v.props.piece('arch', x, 262); cast(c, 'warm', x, 214, 54, 54, .5); } }
  }
  private beside(w: World, r: Ride) {
    const v = this.v, n = Math.floor(r.at / 4) % 3; for (const q of r.carts) { if (q.x < -100 || q.x > W + 100) continue; const y = TRACK + this.dy * .9; if (q.due > 0) { const s = MOVES[q.who].walk.steps; v.standing({ who: q.who, face: q.x < w.hero.x ? 1 : -1, id: 0 } as Actor, s[0].pic, q.x, half(STANDS + this.dy * .9), 'rails', 1); } this.cut(`cart${n}`, q.x, y); cast(v.g, 'fire', q.x + 8, y - 66, 30, 18, .5); }
  }
  /** How far it has fallen away under him. */
  private drop(r: Ride) { return r.leg === 'leaps' ? r.t * r.t * .08 : r.leg === 'there' ? 220 : 0; }
  private wagon(r: Ride) {
    const v = this.v, c = v.g, y = half(this.drop(r)); if (y > 130) return; const run = Math.floor(r.at / STEP) % 6, out = WAGON.flare; c.fillStyle = 'rgba(3,4,7,.72)'; if (!this.dy && !r.fell) c.fillRect(WAGON.from - out - 6, 350, WAGON.to - WAGON.from + out * 2 + 12, 10);
    this.cut('deck', 320, TOP + y); this.sheen(r, y); this.cut('side', 320, FOOT + y); for (const x of WHEELS) this.cut(`wheel${run}`, x, AXLE + y); this.post(r, y);
    if (r.leg === 'leaps') for (const q of r.lost) if (!q.under) v.standing({ who: q.who, face: q.face, id: 0 } as Actor, q.pic, q.x, TOP + q.z + y, 'rails', 1);
    // whatever lies loose on it shows which way it leans
    for (let i = 0; i < 7; i++) { const z = 5 + (i * 23) % 64, [lo, hi] = ends(z), s = turn(i * 97 + 31, 380), x = Math.max(lo + 14, Math.min(hi - 14, WAGON.from + s + this.tilt * (120 + i * 26))); this.cut(`ore${i % 3}`, x, TOP + z + y); }
    if (Math.abs(r.lean) > .15) { const i = v.ink, dir = Math.sign(r.lean); for (let k = 0; k < 26; k++) { const z = 4 + (k * 31) % 68, [lo, hi] = ends(z), x = lo + 8 + turn(k * 59 + r.t * 3.4 * dir, hi - lo - 24), long = 2 + k % 3; for (let d = 0; d < long; d++) i.dot(Math.round(x) + d, Math.round(TOP + z) - (k % 4 === 0 && d === long - 1 ? 1 : 0), i.color(['#a87e54', '#c99a68', '#7a5a3c'][k % 3])); } i.flush(c); }
    this.lanes(r);
  }
  /** The fires over there and the lamps on the wall on the planks: they run over them the way they pass. */
  private sheen(r: Ride, y: number) {
    const c = this.v.g, f = this.v.frames.rails.hot, im = this.v.img.rails, t = this.v.time, s = this.along(r), shut = this.shut(r), dim = 1 - r.dark, all: [number, number, number][] = [[WAGON.from + 26 + this.swing, 92, .5]], closed = (x: number) => shut.some(([a, b]) => x > a && x < b);
    if (dim > .1) { for (const [x, reach] of FIRES) { const q = turn(x - r.at * SLOW.hall + 120, LONG) - 120; if (q > -reach && q < W + reach && !closed(q)) all.push([q, reach, .9 * dim]); } for (let k = Math.floor(s / LONG); k * LONG < s + W + 80; k++) for (const l of LAMPS) { const x = k * LONG + l - s; if (closed(x)) all.push([x, 78, .8 * dim]); } }
    for (const [n, [x, reach, a]] of all.entries()) { const k = Math.round(a * (.8 + grain(Math.floor(t / 4), n * 5.3) * .28) * 8) / 8; c.globalAlpha = Math.min(1, k * .5); for (let b = 0; b < 4; b++) for (let j = 0; j < 10; j++) { const wide = reach * (1 - b * .24), p = PLANKS[j], h = PLANKS[j + 1] - p, x0 = Math.max(72, half(x - wide + (turn(j * 37 + b * 23, 61) / 61 - .5) * reach * .8)), x1 = Math.min(568, half(x + wide + (turn(j * 29 + b * 41 + 17, 53) / 53 - .5) * reach * .8)); if (x1 > x0) c.drawImage(im, f[0] + (x0 - 72) * FINE, f[1] + p, (x1 - x0) * FINE, h, x0, half(TOP + y - 17) + p / FINE, x1 - x0, h / FINE); } } c.globalAlpha = 1;
  }
  /** The brake, and beside it the lamp that swings. */
  private post(r: Ride, y: number) {
    const v = this.v, c = v.g, x = BRAKE.x, z = TOP + BRAKE.z; if (this.lever < 0 && r.leg === 'stands') v.props.piece('lever', x, z + y); else { c.fillStyle = '#1f1d24'; c.fillRect(x - 5, z - 7 + y, 10, 7); c.fillStyle = '#7e7a84'; c.fillRect(x - 5, z - 7 + y, 10, 1); c.fillStyle = '#d2ced4'; c.fillRect(x - 1, z - 9 + y, 2, 2); }
    if (this.lever >= 0 && this.lever < 60) { const t = this.lever, qx = x - t * 4.4, qy = z - 18 - t * 4 + t * t * .17; c.save(); c.translate(half(qx), half(qy)); c.rotate(-Math.floor(t / 5) * Math.PI / 2); const f = v.frames.props.lever; c.drawImage(v.img.props, f[0], f[1], f[2], f[3], -f[2] / 4, -f[3] / 4, f[2] / FINE, f[3] / FINE); c.restore(); }
    const lx = WAGON.from + 12, ly = TOP + 4 + y, s = half(this.swing); c.fillStyle = '#05070c'; c.fillRect(lx - 2, ly - 72, 4, 72); c.fillStyle = '#4d362a'; c.fillRect(lx - 1, ly - 72, 2, 72); c.fillStyle = '#05070c'; c.fillRect(lx - 2, ly - 73, 20, 4); c.fillStyle = '#6a4c38'; c.fillRect(lx - 1, ly - 72, 18, 2);
    const f = v.frames.raft.lamp, bx = lx + 14 + s, by = ly - 66 + Math.abs(s) * .4; for (let k = 0; k < 6; k += 2) { c.fillStyle = k % 4 ? '#8e8a94' : '#55515b'; c.fillRect(half(lx + 14 + s * k / 6), ly - 69 + k, 1, 2); } c.drawImage(v.img.raft, f[0], f[1], f[2], f[3], half(bx - f[2] / 4), half(by), f[2] / FINE, f[3] / FINE); cast(c, 'fire', bx, by + 18, 58, 58, .5); cast(c, 'warm', bx, by + 18, 24, 24, .5);
  }
  /** Where something will come through: the shadow of what hangs up there lies on the lane before anything is to be seen, broader and darker the nearer it is, and soot falls on it (tick). */
  private lanes(r: Ride) {
    const i = this.v.ink, c = r.called; if (c && c.in > -4) { const g = this.v.g, k = Math.min(3, Math.floor((1 - Math.max(0, c.in) / IRON.warns) * 4)); g.fillStyle = `rgba(6,4,8,${.42 + k * .1})`; for (const l of c.lanes) { const y = TOP + WAGON.lanes[l], high = 5 + k * 2; for (let b = -high; b <= high; b++) { const [lo, hi] = ends(WAGON.lanes[l] + b), e = 6 + Math.round(grain(b * 1.7, l * 5.1) * 9) + (Math.abs(b) === high ? 16 : 0); g.fillRect(Math.ceil(lo + e), y + b, Math.floor(hi - lo - e * 2), 1); for (let x = Math.ceil(lo + e); x < hi - e; x += 2) { const n = grain(x * 1.31, b * 2.7 + l); if (n > .84 - k * .05) i.dot(x, y + b, i.color(n > .955 ? '#ff9a3c' : n > .93 ? '#a8481e' : n > .86 ? '#5b4a40' : '#241a18')); } } } }
    for (const q of r.irons) { const [lo, hi] = ends(WAGON.lanes[q.lane]); if (q.x < lo - 34 || q.x > hi + 34) continue; const y = TOP + WAGON.lanes[q.lane], x = Math.round(q.x), g = this.v.g; g.fillStyle = 'rgba(8,5,8,.56)'; for (const [rx, ry] of [[33, 6], [23, 4]]) for (let b = -ry; b <= ry; b++) { const e = Math.round(rx * Math.sqrt(1 - b * b / (ry * ry + ry))), from = Math.max(x - e, Math.ceil(lo + 5)), to = Math.min(x + e, Math.floor(hi - 4)); if (to > from) g.fillRect(from, y + b, to - from, 1); } } i.flush(this.v.g);
  }

  /* ---------- what hangs from the roof ---------- */
  under(w: World) { this.done = -1; if (this.deep) { const r = this.ride(w); this.shaft(r, LINE); } }
  /** How far down he looks after it. Then he looks up again, because there is nothing more to be seen. */
  private low(r: Ride) { if (r.leg !== 'there') return 0; const u = Math.max(0, Math.min(1, (r.t - 8) / (END.falls - 8))), b = Math.max(0, Math.min(1, (r.t - END.falls - 24) / 34)); return half(1010 * u ** 1.7 * (1 - b * b * (3 - 2 * b))); }
  /** Where the lamp is that has fallen with the wagon, in the picture, how far its light still reaches, and which drawing of it is large enough. */
  private lamp(r: Ride): { x: number; y: number; far: number; size: number } | null {
    if (r.leg !== 'there' || r.t < 10 || r.t > 102) return null; const t = r.t, u = (t - 10) / 92, x = r.brink * .5 + this.aside * .55 + 20 + Math.sin(t / 9) * 24 * (1 - u), k = Math.min(1, (t - 10) / 34), y = 400 - 214 * k * (2 - k) + Math.max(0, t - 44) * 1.1; return { x: half(x), y: half(y), far: 176 * (1 - u) ** .75 + 5, size: u < .4 ? 3 : u < .68 ? 2 : u < .88 ? 1 : 0 };
  }
  /** What is left of the wagon on its way down: its wheels still turn. */
  private falls(r: Ride) {
    const l = this.lamp(r), v = this.v, c = v.g, i = v.ink; if (!l) return; const y = l.y + this.deep, k = 1 - (r.t - 10) / 92; l.x -= this.aside;
    if (l.size > 1) { const f = v.frames.rails.deck; for (let n = 0; n < 5; n++) { const a = n * 2.4 + r.t * .02, d = (30 + n * 13) * (.4 + k * .8); c.save(); c.translate(half(l.x + Math.cos(a) * d), half(y - 16 + Math.sin(a) * d * 1.2)); if (Math.floor(r.t / 7 + n) % 2) c.rotate(Math.PI / 2); const wide = l.size > 2 ? 70 - n * 6 : 34 - n * 3, high = l.size > 2 ? 13 : 7; c.drawImage(v.img.rails, f[0] + 260 + n * 90, f[1] + 130, wide, high, -wide / 4, -high / 4, wide / 2, high / 2); c.restore(); } }
    if (l.size > 2) for (let n = 0; n < 4; n++) { const a = n * 1.57 + r.t * .035, d = 40 + n * 9; this.cut(`wheel${Math.floor(r.t * .4 + n) % 6}`, l.x + Math.cos(a) * d, y + Math.sin(a) * d); }
    if (l.size > 2) { const f = v.frames.raft.lamp; c.drawImage(v.img.raft, f[0], f[1], f[2], f[3], half(l.x - f[2] / 4), half(y - f[3] / 4), f[2] / FINE, f[3] / FINE); } else { const rows = l.size > 1 ? [' oOo ', 'oOOOo', 'oO#Oo', 'oO#Oo', 'oOOOo', ' oOo '] : l.size > 0 ? ['oOo', 'O#O', 'oOo'] : ['#']; for (const [b, row] of rows.entries()) for (const [a, q] of [...row].entries()) if (q !== ' ') i.dot(l.x + a - row.length / 2, y + b - rows.length / 2, i.color(q === '#' ? '#fff6d2' : q === 'O' ? '#ffd07a' : '#ff9a3c')); }
    for (let n = 0; n < 16 * k + 3; n++) { const a = grain(n * 3.1, Math.floor(r.t / 2)) * 40 * k + 3, b = grain(n * 7.7, Math.floor(r.t / 2) + 9) * 90 * (k + .1); for (let d = 0; d < 1 + 5 * k; d++) i.dot(l.x + (n % 2 ? a : -a), y - 8 - b - d, i.color(HOT[1 + n % 3])); } i.flush(c); cast(c, 'warm', l.x, y, l.far * .6, l.far * .6, .8);
  }
  upto(w: World, z: number) { const r = this.ride(w); for (const q of [...r.irons].sort((a, b) => a.lane - b.lane)) { const at = WAGON.lanes[q.lane]; if (at > this.done && at <= z) this.iron(q); } this.done = Math.max(this.done, z); }
  private link: HTMLCanvasElement | null = null;
  /** The chain of the lift, but it has hung down here all its life. */
  private links() { if (this.link) return this.link; const [x, y, w, h] = this.v.frames.lift.chain, c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.drawImage(this.v.img.lift, x, y, w, h, 0, 0, w, h); return this.link = settle(c, w, h, 'rails'); }
  /** It is heavy: at every joint of the iron up there it drops a little, and he hears nothing but the chain. */
  private iron({ x, lane, pic, rides }: Iron) {
    if (x < -60 || x > W + 60) return; const v = this.v, c = v.g, name = ['cup', 'crate', 'tub'][pic], f = v.frames.rails[name], j = turn(-x + lane * 17, JOINT), sag = j < 5 ? 2 : j < 9 ? 1 : j < 14 ? -.5 : 0, low = TOP + WAGON.lanes[lane] - 25 + sag, top = low - f[3] / FINE, l = v.frames.lift.chain, lean = half(6); for (let y = top - l[3] / FINE + 8; y > -l[3] / FINE; y -= l[3] / FINE) c.drawImage(this.links(), half(x + lean - l[2] / 4), half(y), l[2] / FINE, l[3] / FINE); if (rides) { const s = MOVES[rides.who].walk.steps; v.standing({ who: rides.who, face: x > 320 ? -1 : 1, id: 0 } as Actor, s[x < 420 ? 1 : 0].pic, x, half(low - 12), 'rails', 1); } this.cut(name, x + lean, top + f[5] / FINE);
  }
  over(w: World) {
    const v = this.v, c = v.g, r = this.ride(w); for (const q of r.lost) if (!q.under && r.leg !== 'leaps') v.standing({ who: q.who, face: q.face, id: 0 } as Actor, q.pic, q.x, TOP + q.z + q.y, 'rails', 1); this.jets(r); this.wind(r); v.ink.flush(c); for (const x of this.posts) { this.cut('nearu', x, 0); this.cut('nearl', x, 180); }
    this.falls(r); if (this.glow > .06) cast(c, 'fire', r.brink * .5, this.deep + 350, 300, 230, Math.min(1, this.glow * 1.2)); if (this.deep) c.translate(-this.aside, this.deep);
  }
  /** What the wheels tear out of the rails, drawn out long behind each of them. */
  private jets(r: Ride) {
    if (!r.runs || r.v < 3) return; const i = this.v.ink, k = Math.min(1, r.v / 11), hard = Math.abs(r.lean) > .3; for (const [n, x] of WHEELS.entries()) { if (grain(Math.floor(this.v.time / 9), n * 3.7) > .35 + k * .5 + (hard ? .3 : 0)) continue; for (let j = 0; j < (hard ? 9 : 5); j++) { const a = x - 10 - Math.random() * 34 * k, y = 358 - Math.random() * (hard ? 13 : 7), long = (4 + Math.random() * 16) * k; const tone = i.color(HOT[Math.random() * 3 | 0]); for (let d = 0; d < long; d++) i.dot(a - d, y - d * (hard ? .16 : .05), tone); } }
  }
  /** The air, in short straight lines, and embers in it. */
  private wind(r: Ride) {
    const i = this.v.ink, k = Math.max(0, Math.min(1, (r.v - 4) / 8)), t = r.at; if (k < .05) return; for (let n = 0; n < 40 * k; n++) { const p = turn(n * 211 - t * (1.5 + n % 5 * .16), 900) - 120, y = half(12 + grain(n * 3.3, Math.floor((n * 211 - t * (1.5 + n % 5 * .16)) / 900)) * 320), warm = n % 3 !== 1, long = (warm ? 6 + n * 7 % 18 : 14 + n * 13 % 34) * (.35 + k), tone = i.color(warm ? n % 2 ? '#ffb45e' : TONES.iron[2] : '#7c665c'), thick = n % 6 === 0; for (let d = 0; d < long; d++) { i.dot(p + d, y, tone); if (thick) i.dot(p + d, y + 1, tone); } if (warm) i.dot(p, y, i.color('#ffe6b0')); }
  }
  /** The long dark piece of the way: only the lamp, the wheels, and the blade. */
  light(w: World) {
    const r = this.ride(w); if (this.deep) { this.gulf(r); return; } if (r.dark < .02) return; const g = this.v.veil, c = this.v.g, h = w.hero; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = `rgba(3,4,8,${(.93 * r.dark).toFixed(2)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
    open(g, WAGON.from + 26 + this.swing, TOP - 40, 86, .8); open(g, h.x, TOP + h.z - 26 - h.y, 58, .62); for (const [n, x] of WHEELS.entries()) if (grain(this.v.time * .31, n * 7) > .42) open(g, x - 10, 354, 26 + (this.v.time * 7 + n * 13) % 16, .9); for (const q of r.carts) open(g, q.x, TRACK - 60, 50, .7); c.drawImage(g.canvas, 0, 0, W, H);
    const i = this.v.ink, y = half(this.drop(r)), run = r.at * .9; if (y > 60) return; for (let x = 82; x < 558; x += 1) { const g1 = turn(x + run, 96) < 9; if (g1 || (x & 1) === 0) i.dot(x, FOOT - 3 + y, i.color(g1 ? '#c8b8a4' : '#5a4a44')); } for (let z = 0; z < 74; z += 1) { const [lo, hi] = ends(z); if (z % 2 === 0) { i.dot(lo + 1, TOP + z + y, i.color('#4a4048')); i.dot(hi - 1, TOP + z + y, i.color('#4a4048')); } } for (let x = WAGON.from; x < WAGON.to; x += 2) i.dot(x, TOP - 15 + y, i.color('#6a4028')); i.flush(c); // where it ends has to be seen even now
  }
  /** Down there it is dark. There is no light but the one that falls. */
  private gulf(r: Ride) {
    const g = this.v.veil, l = this.lamp(r), k = Math.min(1, this.deep / 120) * .93 * (1 - Math.min(.7, this.glow * .8)); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = `rgba(3,4,8,${k.toFixed(2)})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; if (l) { open(g, l.x, l.y, l.far, .95); open(g, l.x, l.y, l.far * .55, .9); } this.v.g.drawImage(g.canvas, 0, 0, W, H);
  }
  signs(w: World): { keys: readonly string[]; now?: boolean; how?: 'press' | 'hold' | 'mash'; part?: number; sign?: string } | null {
    const r = this.ride(w), h = w.hero; if (h.hp <= 0 || w.scene) return null; if (r.fell && r.rides) return { keys: ['leap'], now: true };
    if (r.air && !r.leapt) return { keys: ['leap'], now: GAP.air - r.air < 32 }; if (r.called && !r.rolled) return { keys: ['shield', h.x < 440 ? 'on' : 'off'], now: r.irons.some(i => i.x > h.x && i.x - h.x < r.v * IRON.pace * 12 + 10) }; if (Math.abs(r.lean) > .3 && !r.held) return { keys: [r.lean > 0 ? 'off' : 'on'], how: 'hold', now: r.edge > 0 }; return null;
  }
}
