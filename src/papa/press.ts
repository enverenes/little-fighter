// What the hall of the hammers looks like: the iron that hangs over the street and the plates it falls on, the belt and what comes along it, the ladles,
// and at the end the gate, the great face and the one at the chain. The rules are in mill.ts, hammer.ts and ram.ts.
import { cast } from './glow';
import { DROP, MILL, RAM, type Hammer } from './hammer';
import { FINE, grain, patch } from './ink';
import { askew, BELT, CUPS, POUR } from './mill';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top, W = 640, LINE = 251;
const px = (n: number) => Math.round(n * FINE) / FINE;
const IRON = ['#ffd07a', '#8a93a3', '#5b6478', '#e2621e'], HOT = ['#fff0b4', '#ffb340', '#e2621e', '#a5321a'];
/** One slat of the belt, in units. It lies on the ground, so whatever runs across the street leans the way the moulds beside it do: so far for every step towards the eye. */
const SLAT = 26, TALL = 98, lean = (y: number) => Math.round(askew(y + LINE + 3 - TOP)), round = (v: number, n: number) => (v % n + n) % n;
/** Iron that the fire behind it has a hand in, from the gaps to the edges. */
const PLATE = ['#0b0809', '#171011', '#211919', '#2a2020', '#352927', '#4a3a36', '#6d5a53'] as const, HEAT = ['#d55613', '#8d3809', '#632b0e', '#43231d'] as const;
/** The drum at either end, from one side to the other. */
const DRUM = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 3, 2, 1, 0] as const;
/** How high the opening in the wall is and how wide, and where the chain hangs beside its middle. */
const DOOR = { high: 150, half: 52, chain: -30, up: 108 } as const;
/** Heaps of broken shells along the wall. */
const HEAPS = [250, 1010, 1262, 2478, 3066, 3786, 5352];

export class Press {
  private slat: HTMLCanvasElement | null = null; private drawn = 0; private order: Hammer[] = [];
  constructor(private v: View) {}
  /** One slat, one dot to a unit: a joint, an edge that shines, treads against slipping, a bolt at either end, and at the back the light of the channel. */
  private made() {
    if (this.slat) return this.slat; const c = document.createElement('canvas'), g = (c.width = SLAT, c.height = TALL, c.getContext('2d')!);
    for (let y = 0; y < TALL; y++) for (let x = 0; x < SLAT; x++) {
      const u = round(x - lean(y), SLAT), n = grain(u * .16 + 3, y * .09) * .65 + grain(u * .6, y * .24 + 9) * .35, worn = 1 - Math.abs(y / TALL - .52) * 2, row = y % 14, side = y % 28 < 14 ? 5 : 13, tread = u >= side && u < side + 8 && y > 14 && y < TALL - 15, bolt = (v: number) => (u === 5 || u === 6 || u === 20 || u === 21) && (y === v || y === v + 1);
      let k = n + worn * .16 > .66 ? 4 : n + worn * .1 > .4 ? 3 : 2; if (tread && row === 6) k = 5; else if (tread && row === 7) k = 1; if (u === 2) k = n > .34 ? 5 : 4; if (u === 25) k = 1; if (u < 2) k = 0; if (bolt(8) || bolt(TALL - 10)) k = 6; else if ((u >= 4 && u <= 7 || u >= 19 && u <= 22) && (y >= 7 && y <= 10 || y >= TALL - 11 && y <= TALL - 8)) k = 1;
      let tone: string = PLATE[k]; if (k > 1) { const near = y + (n - .5) * 9 - (k > 4 ? 5 : 0); if (near < 2) tone = HEAT[1]; else if (near < 6) tone = HEAT[2]; else if (near < 13) tone = HEAT[3]; if (k > 4 && y < 5) tone = HEAT[0]; } g.fillStyle = tone; g.fillRect(x, y, 1, 1);
    } return this.slat = c;
  }
  private readonly drums = new Map<number, HTMLCanvasElement>();
  /** The drum the belt runs over, as it turns. */
  private drum(n: number) {
    const old = this.drums.get(n); if (old) return old; const c = document.createElement('canvas'), h = TALL + 6, g = (c.width = DRUM.length + Math.abs(lean(h) - lean(0)) + 2, c.height = h, c.getContext('2d')!), least = Math.min(lean(0), lean(h));
    for (let y = 0; y < h; y++) DRUM.forEach((k, i) => { const rib = round(i + n * 2, 8) === 0 && k > 0; g.fillStyle = y < 2 && k > 2 ? HEAT[k > 4 ? 0 : 1] : y < 7 + grain(i, 5) * 4 && k > 1 ? HEAT[k > 4 ? 1 : 3] : PLATE[Math.max(0, k - (rib ? 2 : 0))]; g.fillRect(i + lean(y) - least, y, 1, 1); }); this.drums.set(n, c); return c;
  }
  private put(name: string, x: number, y: number, flip = false) {
    const f = this.v.mills[name], c = this.v.g; if (x < -130 || x > W + 130) return; c.save(); c.translate(px(x), px(y)); if (flip) c.scale(-1, 1); c.drawImage(this.v.img.mill, f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); c.restore();
  }
  /** Something that goes up out of the picture, piece upon piece. */
  private pole(name: 'rod' | 'thin' | 'link', x: number, y: number) { const f = this.v.mills[name], h = f[3] / FINE; for (let at = y; at > 0; at -= h) this.put(name, x, at); }

  /* ---------- on the ground, behind everybody ---------- */
  under(w: World) {
    const m = w.mill!, cam = w.cam; if (cam + W > MILL.belt[0] - 20 && cam < MILL.belt[1] + 20) this.belt(m.clock < 0 ? 0 : m.clock / m.k * BELT.step, cam);
    for (const [i, x] of HEAPS.entries()) this.put('heap', x - cam, TOP - 3, i % 2 > 0);
    for (const [i, x] of MILL.row.entries()) { if (Math.abs(x - cam - 320) < 440) this.dim(x - cam, TOP + 1, 46, 7); this.put(i === MILL.row.length - 1 ? 'little' : 'mould', x - cam, TOP + 3); }
    if (cam + W > RAM.gate - 90) this.gate(w);
    for (const p of m.hammers) if (Math.abs(p.x - cam - 320) < 400) this.plate(p, cam, (p.c - m.long + m.k) / m.k);
    const r = m.ram; for (const p of r.sides) this.plate(p, cam, r.state === 'up' ? 1 + p.c / r.k(w) : 0); if (r.a && r.state !== 'hangs' && r.bands > 0) this.plate({ ...r.foot, x: r.a.x, z: r.a.z, h: r.a.y }, cam, r.state === 'lies' ? 0 : Math.max(.04, r.sure(w)), true);
    for (const q of CUPS) if (Math.abs(q.x - cam - 320) < 380) this.pours(q.x - cam, q.z, m.clock < 0 ? -1 : (((m.clock - q.on * m.k) % m.long) + m.long) % m.long, m.long);
  }
  private dim(x: number, y: number, rx: number, ry: number, k = .45) { const c = this.v.g; c.fillStyle = `rgba(0,0,0,${k})`; for (let v = -ry; v <= ry; v++) { const e = Math.round(rx * Math.sqrt(1 - v * v / (ry * ry + ry))); c.fillRect(px(x) - e, Math.round(y) + v, e * 2, 1); } }
  /** Where it falls, one can always see: a worn plate with a bolt in every corner. Before it falls its shadow gathers there, dot by dot, and the fire under the floor shines through the joint around it. */
  private plate(p: Hammer, cam: number, near: number, bare = false) {
    const c = this.v.g, x = p.x - cam, y0 = TOP + Math.max(-7, p.z - p.deep), y1 = TOP + Math.min(84, p.z + p.deep), wide = p.half, k = Math.max(0, Math.min(1, near)), corner = (y: number) => Math.max(0, 5 - Math.min(y - y0, y1 - 1 - y));
    if (!bare) { for (let y = Math.round(y0); y < y1; y++) { const e = wide - corner(y) - grain(y * .9, p.x) * 5, n = grain(y * .7, p.x * .13); c.fillStyle = `rgba(6,5,8,${.16 + n * .1})`; c.fillRect(px(x - e), y, px(e * 2), 1); if (n > .6) { c.fillStyle = 'rgba(150,140,144,.3)'; patch(c, x - e + grain(y, p.x) * e * 1.8, y, 5 + n * 9, 1); } } for (const s of [-1, 1]) for (const y of [y0 + 5, y1 - 6]) { c.fillStyle = '#0c090b'; patch(c, x + s * (wide - 9) - 1, y, 3, 3); c.fillStyle = '#8d7f82'; patch(c, x + s * (wide - 9) - 1, y, 2, 1); } }
    if (k > 0) { const s = .55 + k * .45, my = (y0 + y1) / 2, im = this.dusk(Math.round(wide), Math.round((y1 - y0) / 2)); c.globalAlpha = Math.round((.3 + k * .5) * 8) / 8; c.drawImage(im, px(x - wide * s), px(my + (y0 - my) * s), px(wide * 2 * s), px((y1 - y0) * s)); c.globalAlpha = 1; }
    if (k > .02) this.seam(x, y0, y1, wide, k, p.x);
  }
  /** The joint around a plate, dot by dot: dull at first and only here and there, at last it is bright all the way round. */
  private seam(x: number, y0: number, y1: number, wide: number, k: number, seed: number) {
    const i = this.v.ink, tone = HOT.map(c => i.color(c)), back = i.color('#43231d'), top = Math.round(y0), end = Math.round(y1) - 1, slow = this.v.time >> 2; let n = 0;
    const lit = (cx: number, cy: number, out: number) => { const h = k * 1.3 - grain(++n * .19 + seed, 3) * .62 + (grain(n * .37, slow) - .5) * .16; if (h < .08) return; i.dot(px(cx), cy, tone[h > .92 ? 0 : h > .6 ? 1 : h > .3 ? 2 : 3]); if (h > .45) i.dot(px(cx), cy + out, back); };
    for (let u = -wide + 5; u <= wide - 5; u++) { lit(x + u, top, -1); lit(x + u, end, 1); } for (let y = top + 1; y < end; y++) { const e = wide - Math.max(0, 5 - Math.min(y - top, end - y)); lit(x - e, y, 0); lit(x + e, y, 0); } i.flush(this.v.g);
  }
  private readonly shades = new Map<string, HTMLCanvasElement>();
  /** A shadow that frays towards its edge, in the dots of everybody else. */
  private dusk(half: number, deep: number) {
    const key = half + ',' + deep, old = this.shades.get(key); if (old) return old; const w = half * 2 * FINE, h = deep * 2 * FINE, m = document.createElement('canvas'), g = (m.width = w, m.height = h, m.getContext('2d')!); g.fillStyle = '#040306';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const in_ = Math.min(Math.min(x, w - 1 - x) / 34, Math.min(y, h - 1 - y) / 16); if (Math.min(1, in_) * .92 + grain(x * .06, y * .11) * .3 > .56) g.fillRect(x, y, 1, 1); }
    this.shades.set(key, m); return m;
  }
  private belt(gone: number, cam: number) {
    const c = this.v.g, [a, b] = MILL.belt, x0 = a - cam, x1 = b - cam, im = this.made(), run = Math.round(gone) % SLAT, top = LINE + 3, end = top + TALL, far = lean(0), near = lean(TALL), edge = lean(TALL + 9); c.save(); c.beginPath(); c.moveTo(x0 + far, top - 2); c.lineTo(x1 + far, top - 2); c.lineTo(x1 + edge, end + 9); c.lineTo(x0 + edge, end + 9); c.clip();
    for (let x = Math.max(a - cam - SLAT * 2, -SLAT * 2 - round(cam - a, SLAT)) - run; x < Math.min(x1 + SLAT * 2, W + SLAT); x += SLAT) c.drawImage(im, px(x), top, SLAT, TALL);
    c.fillStyle = PLATE[0]; c.fillRect(-4, top - 2, W + 8, 2); c.fillStyle = PLATE[6]; c.fillRect(-4, end, W + 8, 1); c.fillStyle = PLATE[1]; c.fillRect(-4, end + 1, W + 8, 7); // and in front one sees the chain that pulls it
    for (let x = -round(cam + Math.round(gone), 8) - 8; x < W + 8; x += 8) { c.fillStyle = PLATE[4]; c.fillRect(px(x), end + 2, 5, 3); c.fillStyle = PLATE[0]; c.fillRect(px(x) + 2, end + 3, 1, 1); } c.fillStyle = '#050405'; c.fillRect(-4, end + 7, W + 8, 2); c.restore();
    const d = this.drum(Math.floor(gone / 2) % 4); for (const x of [x0 - 12, x1 - 2]) if (x > -90 && x < W + 60) c.drawImage(d, px(x + Math.min(far, near)), top - 2, d.width, d.height);
  }
  /** A ladle over the street. It tips, and what runs out of it is iron. */
  private pours(x: number, z: number, since: number, long: number) {
    const v = this.v, y = TOP + z, up = 176 + z * .3, runs = since >= 0 && since < POUR.runs; for (const s of [-19, 19]) this.pole('link', x + s, up - 38); this.put('cup', x, up); if (since < 0) return;
    if (runs || since > long - 34) { const c = v.g, thin = runs ? 1 : (since - long + 34) / 34 * .35; for (let q = Math.round(up - 6); q < y; q++) { const u = (q - up) / (y - up), e = (runs ? 3.4 + Math.sin(q * .3 - v.time * .9) * .8 + u * 1.4 : grain(q * .35 - v.time * .5, x) > 1 - thin ? 1.2 : 0); if (e <= 0) continue; for (const [k, col] of [[1, '#e2621e'], [.66, '#ffb340'], [.3, '#fff0b4']] as const) { c.fillStyle = col; const h = Math.max(1, Math.round(e * k)); c.fillRect(px(x) - h, q, h * 2, 1); } } }
  }

  /* ---------- the gate and the one before it ---------- */
  private gate(w: World) {
    const v = this.v, c = v.g, r = w.mill!.ram, x = RAM.gate - w.cam, top = LINE - DOOR.high, half = DOOR.half, u = r.shut >= 0 ? Math.max(0, 1 - (r.shut / 15) ** 2) : r.gate < 0 ? 0 : Math.min(1, r.gate / 78), up = DOOR.up * u * u * (3 - 2 * u);
    c.fillStyle = '#0d0a0c'; c.fillRect(px(x - half - 34), LINE - 22, half * 2 + 68, 24); c.fillStyle = '#5a4a48'; c.fillRect(px(x - half - 34), LINE - 22, half * 2 + 68, 1); // a slab over the channel
    c.fillStyle = '#040407'; c.fillRect(px(x - half), top, half * 2, DOOR.high); for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(52,74,104,${.008 + i * .0012})`; c.fillRect(px(x - half + i), top + i * 3, half * 2 - i * 2, DOOR.high - i * 3); } // it is cold in there
    c.save(); c.beginPath(); c.rect(px(x - half - 3), top, half * 2 + 6, DOOR.high); c.clip(); this.put('gate', x, LINE - up); c.restore();
    for (const s of [-1, 1]) for (let y = LINE; y > top - 6; y -= v.mills.thin[3] / FINE) this.put('thin', x + s * (half + 12), y); c.save(); c.translate(px(x), px(top - 10)); c.rotate(Math.PI / 2); for (let y = half + 30; y > -half - 30; y -= v.mills.thin[3] / FINE) this.put2('thin', 0, y); c.restore();
    for (const s of [-1, 1]) cast(c, 'fire', x + s * (half + 46), LINE - 14, 50, 40, .3); this.hauls(w, x);
  }
  private put2(name: string, x: number, y: number) { const f = this.v.mills[name]; this.v.g.drawImage(this.v.img.mill, f[0], f[1], f[2], f[3], px(x - f[4] / FINE), px(y - f[5] / FINE), f[2] / FINE, f[3] / FINE); }
  /** Which picture of him it is. */
  private pose(w: World): number {
    const r = w.mill!.ram, k = r.k(w), t = r.t; if (r.shut >= 0) return r.shut < 26 ? 11 : r.shut < 60 ? 5 : r.shut < 104 ? 9 : 10; if (r.gate >= 0) return r.gate < 10 ? 5 : 11;
    if (r.free >= 0) return r.free < 14 ? 3 : r.free < 66 ? 4 : r.free < 160 ? 5 : 8; if (r.listens > 0) return 7;
    if (r.state === 'up') return t < 1 ? 6 : t < 5 ? 0 : t < 11 ? 1 : t < 18 ? 2 : t < k * 2 - DROP.fall ? 3 : 0; if (r.state === 'again') return t < 4 ? 1 : t < 10 ? 2 : t < RAM.again - DROP.fall ? 3 : 0; if (r.state === 'drops') return 0;
    if (r.state === 'hangs') { const s = w.scene?.t ?? 0; return s < 96 ? 6 : s < 102 ? 0 : s < 110 ? 1 : s < 118 ? 2 : 3; } return t < 9 ? 0 : 6;
  }
  private hauls(w: World, x: number) {
    const v = this.v, r = w.mill!.ram, n = this.pose(w), at = x + DOOR.chain, y = LINE + 6, f = v.mills['hu' + n], tied = n < 4 || n === 6 || n === 7, breath = n === 6 && Math.floor(v.time / 34) % 2 ? .5 : 0; this.dim(at + 28, y, 40, 6, .5);
    if (tied) { const slip = r.a ? (r.a.y * .5) % (v.mills.link[3] / FINE) : 0, top = y - f[5] / FINE + 1; this.v.g.save(); this.v.g.beginPath(); this.v.g.rect(at - 20, 0, 40, top + breath); this.v.g.clip(); this.pole('link', at, top + slip + 8); this.v.g.restore(); }
    else if (r.free >= 0 && r.free < 90) { const fall = Math.max(0, r.free - 14); for (let i = 0; i < 7; i++) this.put('link', at + (grain(i, 3) - .5) * fall * .7, 20 + i * 26 + fall * fall * .12 + i * fall * .3); }
    this.put('hu' + n, at, y + breath);
  }

  /* ---------- among the figures ---------- */
  begin(w: World) { const m = w.mill!; this.drawn = 0; this.order = [...m.hammers, ...m.ram.sides].filter(p => Math.abs(p.x - w.cam - 320) < 400).sort((a, b) => this.front(a, w) - this.front(b, w)); this.trolleys = m.moulds.filter(q => Math.abs(q.x - w.cam - 320) < 400).sort((a, b) => a.z - b.z); this.gone = 0; }
  private trolleys: { x: number; z: number; hot: boolean }[] = []; private gone = 0;
  /** How far down the street its face stands. As long as the great one hangs over them, the small ones beside it stay behind it. */
  private front(p: Hammer, w?: World) { const a = w?.mill!.ram.a, at = p.big ? 69 : p.z + 14; return a && (a.y > 40 || p.h > 30) && Math.abs(p.x - a.x) < 96 ? Math.min(at, a.z - 1) : at; }
  /** Everything that stands further back than this. */
  upto(w: World, z: number) {
    const cam = w.cam; for (; this.gone < this.trolleys.length && this.trolleys[this.gone].z + 4 < z; this.gone++) { const q = this.trolleys[this.gone]; this.dim(q.x - cam, TOP + q.z + 8, 40, 7); this.put(q.hot ? 'glow' : 'low', q.x - cam, TOP + q.z + 13); if (q.hot) this.shines(q.x - cam, TOP + q.z, 58, .5); }
    for (; this.drawn < this.order.length && this.front(this.order[this.drawn], w) < z; this.drawn++) this.head(w, this.order[this.drawn]);
  }
  private shines(x: number, y: number, r: number, k: number) { cast(this.v.g, 'fire', x, y, r, r * .7, k * (.88 + .12 * Math.sin(this.v.time / 5 + x))); }
  private head(w: World, p: Hammer) {
    const m = w.mill!, own = m.ram.sides.includes(p), long = own ? 999 : m.long, k = own ? m.ram.k(w) : m.k, name = p.big ? 'head' : 'small', f = this.v.mills[name], late = own ? m.ram.state === 'up' && p.c > -26 && p.c < 0 : p.c > long - 26 && p.h > 0, x = p.x - w.cam + (late ? this.v.time % 4 < 2 ? .5 : -.5 : 0), y = TOP + this.front(p) - p.h, high = f[5] / FINE;
    if (y - high > 0) this.pole(p.big ? 'rod' : 'thin', x, y - high + 5); this.put(name, x, y); const s = p.big ? 1 : .7, c = this.v.g, fresh = p.c >= 0 && p.c < 12, lit = fresh ? 3 : own ? p.c < 0 ? 2 + p.c / k : 0 : p.c / k; // three bolts that light up one after the other: on the third it falls
    for (let i = 0; i < 3; i++) { const on = lit >= i + 1, at = x + (i - 1) * 11 * s, up = y - 60 * s; c.fillStyle = '#0a0709'; c.fillRect(px(at - 3 * s), px(up - 3 * s), 6 * s, 6 * s); c.fillStyle = on ? fresh ? '#ffffff' : '#ffb340' : '#3a2a28'; c.fillRect(px(at - 2 * s), px(up - 2 * s), 4 * s, 4 * s); if (on) this.shines(at, up, 13 * s, .8); }
  }
  /** What the great face hangs on. */
  rod(w: World, a: Actor) { const r = w.mill!.ram; if (r.bands > 0 || r.t < 12) this.pole('rod', a.x - w.cam, TOP + a.z - a.y - 140); }
  /** With one band left the fire in it can no longer be held back. */
  glow(w: World, a: Actor, x: number, y: number) { const r = w.mill!.ram; if (r.bands > 1 || r.bands < 1) return; const c = this.v.g; c.globalCompositeOperation = 'lighter'; c.globalAlpha = .13 + Math.sin(this.v.time / 6) * .06; this.v.sprite('ram', w.now(a).pic, x, y, a.face, '#c43a10'); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  /** He goes through the gate, and the dark takes him in. 0 to 1. */
  taken(w: World) { const t = w.mill?.ram.through ?? -1; return t < 0 ? 0 : Math.min(1, t / 66); }

  /* ---------- one tick ---------- */
  tick(w: World) {
    const v = this.v, m = w.mill!, r = m.ram, land = (x: number, z: number, half: number, big: boolean) => { const y = TOP + z; for (const s of [-1, 1]) { v.spray(x + s * half, y, big ? 16 : 9, IRON, s * 1.6, y); v.kick(x + s * half, y, s * (big ? 1.7 : 1)); } v.dust(x, y, big ? 14 : 6); if (Math.abs(x - w.hero.x) < 190) v.hush = Math.max(v.hush, big ? .34 : .2); };
    if (!m.still && !r.a && m.clock >= 0) for (const p of m.hammers) if (p.c === 0 && Math.abs(p.x - w.cam - 320) < 420) land(p.x, this.front(p) - 4, p.half - 6, p.big); for (const p of r.sides) if (p.c === 0) land(p.x, this.front(p) - 4, p.half - 6, false);
    if (!m.still && m.clock >= 0) for (const p of m.hammers) { const k = (p.c - m.long + m.k) / m.k; if (k > .6 && k < 1 && v.time % 2 && Math.abs(p.x - w.cam - 320) < 420) { const s = Math.random() < .5 ? -1 : 1; v.bit(p.x + s * p.half * (.5 + Math.random() * .5), TOP + p.z + (Math.random() - .5) * p.deep * 2, s * .2, -.5 - Math.random() * 1.3, 16, HOT[1 + (Math.random() * 2 | 0)], .03); } } // sparks out of the joint
    if (r.a && r.t === 0 && (r.state === 'lies' || r.state === 'again')) { const x = r.a.x, y = TOP + r.a.z + 6; land(x, r.a.z + 8, 42, true); v.spray(x, y, 46, HOT, 0, y); v.hush = .55; }
    if (r.state === 'broken' && r.a && r.t < 50 && r.t % 3 === 0) v.spray(r.a.x + 20, TOP + r.a.z - 60 + Math.random() * 40, 8, HOT, .6, TOP + r.a.z); if (r.state === 'broken' && r.a && v.time % 9 === 0) v.puff(r.a.x + 14 + Math.random() * 20, TOP + r.a.z - 60, 60, 8, 'soot', Math.random() * 40, .1, -.6);
    for (const q of m.moulds) if (q.hot && v.time % 6 === 0 && Math.abs(q.x - w.cam - 320) < 360) v.bit(q.x + (Math.random() - .5) * 50, TOP + q.z - 8, (Math.random() - .5) * .5, -.6 - Math.random(), 40, HOT[Math.random() * 4 | 0], -.006);
    for (const q of CUPS) { const at = (((m.clock - q.on * m.k) % m.long) + m.long) % m.long; if (m.clock >= 0 && at < POUR.runs + 6 && Math.abs(q.x - w.cam - 320) < 360) v.spray(q.x, TOP + q.z, 3, HOT, 0, TOP + q.z + 3); }
    if (m.still || m.clock < 0 || Math.abs(MILL.belt[0] - w.cam - 320) > 380) return; if (v.time % 5 === 0) v.bit(MILL.belt[0] - 8, TOP + Math.random() * 74, -.6 - Math.random(), -.8 - Math.random(), 22, HOT[Math.random() * 4 | 0], .06);
  }
}
