// The shaft, and the lift in it: the painted wall that goes past, the iron it hangs on, whoever waits behind a railing, and what stands at the bottom.
// The rules are in lift.ts.
import { FINE, grain, TONES } from './ink';
import { LIFT } from './kin';
import { MOVES } from './moves';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top, W = 640, H = 360, half = (v: number) => Math.round(v * FINE) / FINE;
/** How long the painting is, where the platform ends in front, and how wide its painted edge is. */
const LONG = 1920, FRONT = LIFT.back + 89, BEAM = 530;
/** One length of chain, the four places it hangs at, from where on the screen it holds the platform, and how high each of them breaks. */
const LINK = 55.5, CHAINS = [[62, FRONT + 8, 128], [578, FRONT + 8, 92], [98, LIFT.back + 5, 150], [542, LIFT.back + 5, 116]] as const;
/** What gives light on the wall, in units of the painting. The streams of iron at the end begin at `y` and go on to the bottom. */
const LIGHTS = [{ x: 320, y: 90, color: '#a9ccff', reach: 420, power: .8 }, ...[[190, 541], [448, 541], [185, 740], [455, 740]].map(([x, y]) => ({ x, y, color: '#ffb45e', reach: 200, power: .9 })), ...[[163, 1028], [318, 1028], [477, 1028], [147, 1350], [321, 1350], [492, 1350]].map(([x, y]) => ({ x, y, color: '#ff8a34', reach: 230, power: .95 })), ...[149, 320, 491].map(x => ({ x, y: 1480, color: '#ff9a3c', reach: 230, power: 1, runs: true }))] as readonly { x: number; y: number; color: string; reach: number; power: number; runs?: boolean }[];
/** The weight that keeps it in balance: how far down they are when it comes past, and how fast it falls when nothing holds it any more. */
const WEIGHT = { at: 96, falls: 52, v: 11 } as const;
/** Where the wheels run on the wall, on the left and on the right. */
const RAILS = [46, 594] as const;
const HOT = ['#fff6d2', '#ffd07a', '#ff9a3c', '#d8602a'];

/** One length of the painting on the screen: its rows, where it starts, and whether it is upside down. */
interface Row { from: number; to: number; y: number; flip: boolean }

export class Shaft {
  private low = 0;
  constructor(private v: View) {}
  fresh() { this.low = 0; }

  tick(w: World) {
    const v = this.v, l = w.lift!, t = v.time, hot = this.heat(w); this.low += (l.v - this.low) * .2;
    if (hot > .2 && t % (hot > .7 ? 3 : 7) === 0) v.bit((t % 2 ? 6 + Math.random() * 44 : 590 + Math.random() * 44), 350 - Math.random() * 60, (Math.random() - .5) * .5, -.8 - Math.random() * 1.2 - l.v, 70, HOT[1 + (Math.random() * 3 | 0)], -.004);
    if (l.part === 'falls' || l.part === 'brakes') { // where the brake bites the iron burns
      const hard = Math.max(0, 1 - l.bites / 16), n = 1 + Math.round(hard * 7); for (const [i, x] of RAILS.entries()) for (let k = 0; k < n; k++) v.bit(x + (Math.random() - .5) * 5, 300 + Math.random() * 40, (i ? -1 : 1) * Math.random() * (1 + hard * 3.4), -2 - Math.random() * 3 - l.v * .5, 20 + Math.random() * 20, HOT[Math.random() * 4 | 0], .03);
    }
    if (l.part === 'bottom' && l.t === 1) for (let i = 0; i < 40; i++) v.dust(LIFT.from + Math.random() * 528, LIFT.back + 4 + (i % 2) * 84, 2);
  }
  /** How hot it is there, 0 to 1. */
  private heat(w: World) { return Math.max(0, Math.min(1, (w.lift!.at - 560) / 460)); }

  /* ---------- the wall ---------- */
  /** Which lengths of the painting are in the picture just now. */
  private rows(w: World): Row[] {
    const l = w.lift!, at = half(l.at), [a, b] = LIFT.loop, long = b - a, all: Row[] = [], put = (from: number, to: number, top: number, flip = false) => { if (top - at < H && top + to - from - at > 0) all.push({ from, to, y: top - at, flip }); };
    put(0, b, 0); for (let k = Math.max(0, Math.floor((at - b) / long)); k < l.loops && b + k * long < at + H; k++) put(a, b, b + k * long, k % 2 === 0); if (l.loops < 1e6) put(b, LONG, b + l.loops * long); return all;
  }
  wall(w: World) {
    const v = this.v, c = v.g, im = v.img['lift-far'];
    for (const r of this.rows(w)) { const y0 = Math.max(0, r.y), y1 = Math.min(H, r.y + r.to - r.from), high = y1 - y0, from = r.flip ? r.to - (y1 - r.y) : r.from + (y0 - r.y); c.save(); c.translate(0, r.flip ? y1 : y0); if (r.flip) c.scale(1, -1); c.drawImage(im, 0, from * FINE, W * FINE, high * FINE, 0, 0, W, high); c.restore(); }
  }
  /** What throws light on everybody just now. */
  hung(w: World): { x: number; color: string; reach: number; power: number; fire?: boolean }[] {
    const all: { x: number; color: string; reach: number; power: number; fire?: boolean }[] = [];
    for (const r of this.rows(w)) for (const q of LIGHTS) { if (q.y < r.from || q.y >= r.to) continue; let y = r.flip ? r.y + r.to - q.y : r.y + q.y - r.from; if (q.runs) y = Math.max(y, Math.min(190, r.y + r.to - r.from)); const near = 1 - Math.abs(y - 190) / 230; if (near > .08) all.push({ x: q.x, color: q.color, reach: q.reach, power: q.power * Math.min(1, near * 1.7), fire: q.color !== '#a9ccff' }); }
    return all;
  }

  /* ---------- the platform, and what is behind it ---------- */
  private cut(name: string, x: number, y: number) { const f = this.v.frames.lift[name]; this.v.g.drawImage(this.v.img.lift, f[0], f[1], f[2], f[3], half(x), half(y), f[2] / FINE, f[3] / FINE); }
  deck(w: World) {
    const v = this.v, c = v.g, l = w.lift!, hot = this.heat(w); c.save(); c.beginPath(); c.rect(0, 0, W, LIFT.back); c.clip(); this.weight(w); this.waiting(w); this.bottom(w); for (const i of [2, 3] as const) this.chain(w, i); c.fillStyle = 'rgba(4,5,9,.34)'; for (const n of [9, 5, 2]) c.fillRect(LIFT.from, LIFT.back - n, 528, n); c.restore();
    if (hot > 0) for (const x of [26, 614]) v.warmth(x, H + 6, 74 + Math.sin(v.time / 11 + x) * 3, hot * .8);
    c.drawImage(v.img['foundry-floor'], 40, 26, 1056, 178, LIFT.from, LIFT.back, 528, 89); c.fillStyle = '#05070c'; c.fillRect(LIFT.from - 1.5, LIFT.back, 2, 110); c.fillRect(LIFT.to - .5, LIFT.back, 2, 110); c.fillStyle = '#59616f'; c.fillRect(LIFT.from + .5, LIFT.back, .5, 88); c.fillRect(LIFT.to - 1, LIFT.back, .5, 88); c.fillRect(LIFT.from, LIFT.back, 528, .5);
    if (hot > 0) { c.fillStyle = `rgba(255,92,24,${.1 * hot})`; c.fillRect(LIFT.from, LIFT.back, 528, 89); if (l.left < 200) for (const x of [149, 320, 491]) v.warmth(x, LIFT.back + 12, 78, .5 * (1 - l.left / 200)); }
    this.cut('beam', (W - BEAM) / 2, FRONT); c.fillStyle = '#05070c'; c.fillRect(LIFT.from - 1, FRONT - .5, BEAM, 1); if (l.part === 'falls' || l.part === 'brakes') this.wind(false);
    for (const id of l.drops.keys()) { const a = w.actors.find(q => q.id === id); if (a && a.y > 0 && a.move !== 'walk') v.lands(a.x, TOP + a.z, Math.min(1, 1 - a.y / 330), '#ff9a4e'); } v.ink.flush(c);
  }
  /** It goes up while they go down. When nothing holds it any more it is faster than they are. */
  private weight(w: World) {
    const v = this.v, l = w.lift!, f = v.frames.mill.head, high = f[3] / FINE; const y = l.part === 'falls' ? l.t > WEIGHT.falls ? -10 + (l.t - WEIGHT.falls) * WEIGHT.v : -99 : LIFT.back + high + 60 - (l.at - WEIGHT.at) * 2; if (l.part !== 'falls' && l.at < WEIGHT.at || y < -4 || y > LIFT.back + high + 60) return;
    v.g.drawImage(v.img.mill, f[0], f[1], f[2], f[3], half(320 - f[4] / FINE), half(y - f[5] / FINE), f[2] / FINE, high); if (l.part !== 'falls') for (let k = y - high - LINK + 6; k > -LINK; k -= LINK) this.cut('chain', 310, k); // and over it the rest of the chain
  }
  /** They stand behind the railing and look at him. */
  private waiting(w: World) {
    const v = this.v, l = w.lift!; for (const [n, stop] of LIFT.stops.entries()) {
      const y = LIFT.back + stop - l.at; if (y - 80 > LIFT.back || y < -10) continue; for (const q of l.waits) if (q.on === n) { const face = q.x < w.hero.x ? 1 : -1, s = MOVES[q.who].walk.steps; v.standing({ who: q.who, face, id: 0 } as Actor, s[0].pic, q.x, y, 'lift', 1); }
      for (const side of ['l', 'r']) { const name = `rail${n}${side}`, f = v.frames.lift[name]; this.cut(name, f[4] / FINE, f[5] / FINE - l.at); }
    }
  }
  /** What stands at the bottom comes up behind the edge as they come down. */
  private bottom(w: World) {
    const v = this.v, c = v.g, l = w.lift!; if (l.left > 260) return; const y = LIFT.back + 3 + l.left, glow = .5 + Math.sin(v.time / 13) * .06; v.warmth(LIFT.mould, y - 100, 120, glow); v.props.piece('mould', LIFT.mould, y); v.props.piece(l.open ? 'iron1' : 'iron', LIFT.door, y); v.warmth(LIFT.door, y - 4, l.open ? 76 : 36, l.open ? .6 : .34); c.fillStyle = 'rgba(4,5,9,.5)'; c.fillRect(LIFT.mould - 96, y - 3, 192, 3);
  }
  /** One of the four chains. When it breaks the upper end flies up, and the lower one comes down. */
  private chain(w: World, i: 0 | 1 | 2 | 3) {
    const l = w.lift!, c = this.v.g, [x, foot, at] = CHAINS[i], t = l.broke[i], links = (up: number, from: number, to: number) => { c.save(); c.beginPath(); c.rect(x - 20, from, 40, Math.max(0, to - from)); c.clip(); for (let y = foot - LINK + up; y > -LINK * 2 + Math.min(0, up); y -= LINK) if (y < H) this.cut('chain', x - 10, y); c.restore(); };
    if (t < 0) { links(0, -20, foot); return; } const up = -(t * 2 + t * t * .5), down = t * t * .22; if (at + up > -20) links(up, -60, at + up); if (at + down < foot + 10) links(down, at + down, foot);
  }

  /* ---------- in front of everybody ---------- */
  over(w: World, seen: number) {
    const v = this.v, c = v.g, l = w.lift!; for (const q of l.lost) v.standing({ who: q.who, face: q.face, id: 0 } as Actor, q.pic, q.x, TOP + q.z + q.y, 'lift', 1);
    c.globalAlpha = seen; for (const i of [0, 1] as const) this.chain(w, i); if (l.part === 'falls' || l.part === 'brakes') this.wind(true); c.globalAlpha = 1;
    if (l.bites < 10 && seen > .5) for (const x of RAILS) v.warmth(x, 322, 46 - l.bites * 2, .9 - l.bites * .07);
  }
  /** The air that comes up past them, in short straight lines. */
  private wind(front: boolean) {
    const v = this.v, i = v.ink, k = Math.min(1, this.low / 12), t = v.time; if (k < .15) return;
    for (let n = 0; n < 34; n++) { if ((n % 3 === 0) !== front) continue; const x = half(grain(n * 7.7, Math.floor((t * 23 * (.7 + n % 4 * .12) + n * 131) / 520) * 3.1) * W), y = H + 60 - (t * 23 * (.7 + n % 4 * .12) + n * 131) % 520, long = (14 + n * 11 % 30) * k, tone = i.color(n % 5 === 0 ? TONES.iron[2] : front ? '#6a5a54' : '#3c302e'); if (!front && y > LIFT.back - 4) continue; for (let d = 0; d < long; d += .5) i.speck(x, half(y - d), tone); }
    i.flush(v.g);
  }
}
