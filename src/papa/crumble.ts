// What it looks like when the bridge falls: the open sea where it was, the road with holes in it, the edge that breaks off stone by stone behind him,
// the walls that go with it, the chains it drags along, and the hands that throw him back up. The rules are in ruin.ts.
import { FINE, grain } from './ink';
import { CHAIN_PULL, DROP, HANG, RUIN, type Hole } from './ruin';
import type { Frame, View } from './view';
import { STREET, type World } from './world';

const TOP = STREET.top, W = 640, H = 360, LINE = 240, TILE = 1080, DEEP = 14;
/** Rows of stones: each row of the edge and of a hole ends a little further left or right than the next. */
const ROW = 8, STEP = 30;
const jag = (row: number, seed: number, far: number) => (grain(row * 3.7 + seed * .013, seed * .31 + row) - .5) * 2 * far;
const px = (n: number) => Math.round(n * FINE) / FINE;
/** One block on its way down. */
interface Block { pic: string; x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number; wait: number; front: boolean }
/** A piece of the wall at the back of the street, and since when it falls. */
interface Wall { pic: 'rail' | 'post' | 'lamp'; x: number; gone: number; flip: boolean }

export class Crumble {
  private road = this.sheet(); private dark = this.sheet(); private blocks: Block[] = []; private walls: Wall[] = []; private cut = -9999; private open = new Set<number>();
  constructor(private v: View) {}
  private sheet() { const c = document.createElement('canvas'); c.width = W * FINE; c.height = (H - LINE) * FINE; const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; return g; }
  fresh() {
    this.blocks = []; this.cut = -9999; this.open.clear(); this.walls = []; let x = -60;
    for (let i = 0; x < RUIN.wide + 100; i++) { const q = grain(i * 7.31, 3.3), pic = i % 4 === 1 ? 'post' : i % 4 === 3 ? 'lamp' : 'rail'; this.walls.push({ pic, x: x + (pic === 'rail' ? 72 : 22), gone: -1, flip: pic === 'rail' && q > .5 }); x += (pic === 'rail' ? 143 : pic === 'post' ? 121 : 93) + (q > .62 ? 34 : 3); }
  }

  /** The edge as it can be seen: it goes by whole stones. */
  private edge(w: World) { return Math.floor(w.ruin!.edge / STEP) * STEP; }
  private fallen(x: number, y: number, n: number, wide: number, front = false) {
    for (let i = 0; i < n; i++) { const big = i < n * .45; this.blocks.push({ pic: big ? ['s0', 's1', 's2', 's3'][Math.random() * 4 | 0] : ['s4', 's5', 's6', 's7'][Math.random() * 4 | 0], x: x + (Math.random() - .5) * wide, y: y + (Math.random() - .5) * 60, vx: (Math.random() - .5) * 1.1, vy: -Math.random() * .7, turn: Math.random() * 6.3, spin: (Math.random() - .5) * .07, age: 0, wait: Math.random() * 12 | 0, front }); }
    for (let i = 0; i < n * 3; i++) this.v.bit(x + (Math.random() - .5) * wide, y + (Math.random() - .5) * 70, (Math.random() - .5) * 1.8, -Math.random() * 2.2, 30 + Math.random() * 20, ['#8a83a8', '#5d5678', '#cbb8ff'][i % 3], .13);
  }

  tick(w: World) {
    const r = w.ruin; if (!r) return; if (!this.walls.length) this.fresh(); const e = this.edge(w);
    if (this.cut === -9999) this.cut = e; // whatever fell before he came is gone already
    if (e > this.cut) { for (let x = this.cut; x < e; x += STEP) if (x > w.cam - 80) { this.fallen(x + 10, TOP + 16, 3, STEP); this.fallen(x + 10, TOP + 70, 2, STEP, true); } this.cut = e; }
    for (const q of r.holes) if (q.t >= q.wait && !this.open.has(q.id)) { this.open.add(q.id); if (q.wait && q.x1 > w.cam - 40 && q.x0 < w.cam + 680) { const mid = (q.x0 + q.x1) / 2, wide = q.x1 - q.x0; this.fallen(mid, TOP + (Math.max(0, q.z0) + Math.min(74, q.z1)) / 2, Math.round(3 + wide / 22), wide * .8); for (const s of [-1, 1]) this.v.kick(mid + s * wide * .5, TOP + Math.min(74, q.z1) - 6, s * 1.1); } }
    for (const q of r.holes) if (q.wait && q.t < q.wait && this.v.time % 4 === 0) this.v.bit(q.x0 + Math.random() * (q.x1 - q.x0), TOP + Math.max(0, q.z0) + Math.random() * (Math.min(76, q.z1) - Math.max(0, q.z0)), (Math.random() - .5) * .8, -.8 - Math.random(), 18, '#a69cc8', .12);
    for (const q of this.walls) if (q.gone < 0 && (q.x < e + 14 || r.holes.some(o => o.wait && o.t >= o.wait && o.z0 <= 0 && q.x > o.x0 - 24 && q.x < o.x1 + 24))) q.gone = 0; else if (q.gone >= 0) q.gone++;
    for (const b of this.blocks) { if (b.wait > 0) { b.wait--; continue; } b.age++; b.vy += .24; b.x += b.vx; b.y += b.vy; b.turn += b.spin; } this.blocks = this.blocks.filter(b => b.y < H + 60);
    // spray comes up out of whatever is open
    if (this.v.time % 3 === 0 && !r.done) { const x = e - Math.random() * 200; if (x > w.cam - 20) this.v.bit(x, H + 4, (Math.random() - .3) * 1.4, -2.6 - Math.random() * 3.4, 46, Math.random() < .4 ? '#ddd0ff' : '#8f86c4', .1); }
    for (const c of r.tows) if (c.t > CHAIN_PULL.wait && this.v.time % 2 === 0) { const x = c.x + Math.random() * CHAIN_PULL.long; this.v.bit(x, TOP + c.z - 3, 2 + Math.random() * 3, -Math.random() * 1.6, 10, Math.random() < .5 ? '#ffd07a' : '#e2621e', .1); }
  }

  /* ---------- behind everything ---------- */
  /** Sky and sea. They lie so far away that they hardly move. */
  far(w: World, pan: number, bright: number) {
    const c = this.v.g, i = this.v.img['fall-far'], draw = () => c.drawImage(i, pan, 0, TILE, H); draw(); if (bright > .05) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = bright * .5; draw(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = 'rgba(4,3,14,.5)'; c.fillRect(-10, LINE - 6, W + 20, H - LINE + 20); c.fillStyle = 'rgba(4,3,14,.22)'; c.fillRect(-10, LINE - 26, W + 20, 20);
  }
  /** Which rows of a hole are open, and from where to where. */
  private rows(q: Hole, each: (y: number, a: number, b: number) => void) {
    const top = q.z0 <= 0 ? LINE : TOP + q.z0, end = q.z1 >= 74 ? H : TOP + q.z1; for (let y = top; y < end; y += 2) { const row = Math.floor(y / ROW), round = q.z0 > 0 && y < top + 5 ? 5 - (y - top) : q.z1 < 74 && y > end - 5 ? 5 - (end - y) : 0; each(y, q.x0 + jag(row, q.id, 7) + jag(y, q.id + 50, 1.4) + round * 2.4, q.x1 + jag(row, q.id + 400, 7) + jag(y, q.id + 90, 1.4) - round * 2.4); }
  }
  /** The road, as much of it as is left: first its broken underside, then the stones themselves. */
  street(w: World) {
    const c = this.v.g, g = this.road, d = this.dark, cam = w.cam, r = w.ruin!, e = this.edge(w), floor = this.v.img['bridge-floor'], shown = r.holes.filter(q => q.x1 > cam - 20 && q.x0 < cam + W + 20);
    this.wall(w); g.setTransform(FINE, 0, 0, FINE, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
    for (let i = Math.floor(cam / TILE); i * TILE < cam + W; i++) { g.save(); g.translate(px(i * TILE - cam), 0); if (i % 2) { g.translate(TILE, 0); g.scale(-1, 1); } g.drawImage(floor, 0, 0, TILE, H - LINE); g.restore(); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const q of shown) if (q.t >= q.wait) this.rows(q, (y, a, b) => g.fillRect(px(a - cam), y - LINE, px(b - a), 2));
    if (e > cam - 40) for (let y = LINE; y < H; y += 2) { const row = Math.floor(y / ROW); g.fillRect(-20, y - LINE, px(e + 12 + jag(row, e, 13) + jag(y, e + 9, 1.6) - cam + 20), 2); }
    d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, d.canvas.width, d.canvas.height); d.drawImage(g.canvas, 0, 0); d.globalCompositeOperation = 'source-atop'; d.fillStyle = 'rgba(9,7,22,.76)'; d.fillRect(0, 0, d.canvas.width, d.canvas.height);
    c.save(); c.beginPath(); c.rect(-10, LINE, W + 20, H - LINE + 12); c.clip(); this.teeth(shown, cam); for (const down of [DEEP, 11, 8, 5, 2.5]) c.drawImage(d.canvas, 0, LINE + down, W, H - LINE); c.restore();
    c.drawImage(g.canvas, 0, LINE, W, H - LINE); this.lips(shown, cam, e); this.cracks(shown, cam);
  }
  /** Torn masonry hangs from the far side of every hole. */
  private teeth(shown: Hole[], cam: number) {
    const f = this.v.ruins.rim; for (const q of shown) if (q.t >= q.wait && q.z0 > 0) for (let x = q.x0 - 10; x < q.x1; x += 120) { const wide = Math.min(120, q.x1 + 10 - x), from = Math.floor(grain(q.id, x) * 3) * 130; this.v.g.drawImage(this.v.img.ruin, f[0] + from, f[1], wide * FINE, f[3], px(x - cam), TOP + q.z0 + 6, wide, f[3] / FINE); }
  }
  /** Light along the broken edges, so that nobody can mistake where the ground ends. */
  private lips(shown: Hole[], cam: number, e: number) {
    const i = this.v.ink, pale = i.color('#b6a8e0'), mid = i.color('#6f64a0'), black = i.color('#07060f');
    for (const q of shown) if (q.t >= q.wait) { this.rows(q, (y, a, b) => { i.dot(a - cam - 1, y, mid); i.dot(b - cam, y, pale); i.dot(b - cam + 1, y, mid); i.speck(a - cam + .5, y, black); }); if (q.z1 < 74) { const y = TOP + q.z1; for (let x = q.x0 + 8; x < q.x1 - 8; x++) i.dot(x - cam, y + Math.round(jag(Math.floor(x / 9), q.id, 1.2)), x % 9 < 7 ? pale : mid); } }
    if (e > cam - 40) for (let y = LINE; y < H; y += 2) { const x = e + 12 + jag(Math.floor(y / ROW), e, 13) + jag(y, e + 9, 1.6) - cam; i.dot(x, y, pale); i.dot(x + 1, y, mid); }
    i.flush(this.v.g);
  }
  /** Before it gives way it cracks: from the middle outwards, wider every moment. */
  private cracks(shown: Hole[], cam: number) {
    const i = this.v.ink, black = i.color('#07060f'), lit = i.color('#9a8cc8'), hot = i.color('#ddd0ff');
    for (const q of shown) {
      if (!q.wait || q.t >= q.wait) continue; const k = q.t / q.wait, mx = (q.x0 + q.x1) / 2, top = q.z0 <= 0 ? LINE + 4 : TOP + q.z0, end = q.z1 >= 74 ? H : TOP + q.z1, my = (top + end) / 2, shake = k > .55 ? (this.v.time % 4 < 2 ? .5 : -.5) : 0;
      this.rows(q, (y, a, b) => { if (grain(y * .21, q.id) < k * 1.8 + .06) { i.dot(a - cam + shake, y, black); if (k > .5) i.dot(a - cam - 1 + shake, y, lit); } if (grain(y * .23, q.id + 9) < k * 1.8 + .06) { i.dot(b - cam + shake, y, black); if (k > .5) i.dot(b - cam + 1 + shake, y, lit); } });
      for (let n = 0; n < 9; n++) { let a = n / 9 * Math.PI * 2 + grain(n, q.id) * .6, x = mx, y = my; const far = .2 + k * 1.1; for (let s = 0; s < 9; s++) { if (s / 9 > far) break; const nx = x + Math.cos(a) * (q.x1 - q.x0) / 17, ny = y + Math.sin(a) * (end - top) / 17; i.line(x - cam + shake, y, nx - cam + shake, ny, black); if (k > .3 && s % 2) i.dot(nx - cam + 1 + shake, ny + .5, k > .6 ? hot : lit); x = nx; y = ny; a += (grain(s * 3.1 + n, q.id * .7) - .5) * 1.5; } }
    }
    i.flush(this.v.g);
  }
  /** What is left of the wall at the back, and what is on its way down. */
  private wall(w: World) {
    for (const q of this.walls) {
      if (q.x < w.cam - 170 || q.x > w.cam + W + 150 || q.gone > 70 || w.ruin!.holes.some(o => o.z0 <= 0 && !o.wait && q.x + (q.flip ? -60 : 70) > o.x0 && q.x - 60 < o.x1)) continue; const t = Math.max(0, q.gone), turn = q.pic === 'rail' ? .004 : .009;
      this.piece(this.v.ruins[q.pic], q.x - w.cam, LINE + 9 + t * t * .13, -Math.round(t * turn * 36) / 36 * Math.min(1, t / 12), q.flip);
    }
  }
  private piece(f: Frame, x: number, y: number, turn = 0, flip = false) { const c = this.v.g; c.save(); c.translate(px(x), px(y)); if (turn) c.rotate(turn); if (flip) c.scale(-1, 1); c.drawImage(this.v.img.ruin, f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); c.restore(); }

  /* ---------- among the figures ---------- */
  /** Is there still ground under these feet? A shadow needs it. */
  bare(w: World, x: number, z: number) { return !!w.ruin && w.ruin.over(x, z, 2); }
  under(w: World) {
    if (!w.ruin) return; for (const b of this.blocks) if (!b.front && !b.wait) this.block(b, w.cam); this.tows(w, false); this.hands(w);
  }
  over(w: World) { if (!w.ruin) return; this.tows(w, true); for (const b of this.blocks) if (b.front && !b.wait) this.block(b, w.cam); }
  private block(b: Block, cam: number) { this.piece(this.v.ruins[b.pic], b.x - cam, b.y, Math.round(b.turn * 6) / 6); }
  /** The chain on the stones: it lies there, it trembles, it is gone. */
  private tows(w: World, front: boolean) {
    const f = this.v.ruins.link, c = this.v.g; for (const q of w.ruin!.tows) {
      if (q.z > w.hero.z !== front) continue; const pulled = q.t >= CHAIN_PULL.wait, k = Math.min(1, q.t / CHAIN_PULL.wait), y = TOP + q.z, x = q.x - w.cam, up = pulled ? 13 : 2 + k * k * 7; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(px(x), y, CHAIN_PULL.long, 2.5);
      for (let n = 0; n * 23 < CHAIN_PULL.long; n++) { const at = x + n * 23 + 14, wave = pulled ? Math.sin(n * 1.9 + this.v.time * 1.7) * 4 : Math.sin(n * 2.3 + this.v.time * 1.5) * 3 * k * k; if (at < -20 || at > W + 20) continue; c.drawImage(this.v.img.ruin, f[0], f[1], f[2], f[3], px(at - f[4] / FINE), px(y - up - wave - f[5] / FINE), f[2] / FINE, f[3] / FINE); }
    }
  }
  /** Those from below. They come up with him, let go, and sink again. */
  private hands(w: World) {
    const g = w.ruin!.hang; if (g && g.says >= 0) { // it has come to see what he will say
      const k = g.took < 0 ? Math.min(1, g.says / 96) ** .8 : Math.max(0, 1 - g.took / 9); if (k > .02) for (const [n, [dx, pic, tall]] of ([[6, 'ha3', 52], [38, 'ha2', 74], [74, 'ha3', 60], [104, 'ha1', 38]] as const).entries()) this.v.limb(pic, HANG.x + dx + 14 - w.cam, H + 60 - tall * k * 1.2 + Math.floor(this.v.time / 14 + n * 1.7) % 3, n % 2 ? 1 : -1);
    }
    const d = w.ruin!.down; if (!d) return; const t = d.t - DROP.down - 6, all = DROP.dark + DROP.up - 6; if (t < 0) return; const x = d.at - w.cam, u = t / all;
    for (const [n, [dx, pic, tall, late]] of ([[-30, 'ha3', 64, .1], [26, 'ha2', 86, 0], [2, 'ha3', 78, .05], [-14, 'ha1', 40, .12], [44, 'ha1', 34, .08]] as const).entries()) { const k = Math.max(0, Math.sin(Math.max(0, Math.min(1, (u - late) * 1.15)) * Math.PI)) ** .7; if (k > .05) this.v.limb(u > .75 && pic !== 'ha1' ? 'ha2' : pic, x + dx, H + 58 - tall * k * 1.35 + (n % 2) * 4, n % 2 ? 1 : -1); }
  }
  /** How far down he can be seen: the stones in front of a hole hide him. */
  sill(w: World) { const d = w.ruin?.down; if (!d) return H + 20; const q = w.ruin!.holes.find(o => d.x > o.x0 && d.x < o.x1 && d.z > o.z0 && d.z < o.z1); return q && q.z1 < 74 ? TOP + q.z1 : H + 20; }
}
