// What the drowned cellar looks like: light that falls through two gratings and then none for a long way, silt that drifts, chains and those who hang on them,
// the last breath of a dead man, and something as long as the street that swims along its own path. The rules are in sunk.ts and eel.ts.
import { open } from './glow';
import { AIR, BARS, DEPTH, EEL, HALL, LIT, POCKETS, STUMPS, SUNK } from './breath';
import type { Eel } from './eel';
import { FINE, grain, type Slice } from './ink';
import type { Lit } from './dress';
import type { Soul, Sunk } from './sunk';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const W = 640, H = 360;
/** The ground everybody swims over, on the screen. */
const LINE = STREET.top + 37;
const px = (n: number) => Math.round(n * FINE) / FINE;
/** Its body from the collar to the tip of the tail, in the order of its pictures. */
const BODY = [...Array.from({ length: 7 }, (_, i) => `ea${i}`), ...Array.from({ length: 7 }, (_, i) => `eb${i}`), ...Array.from({ length: 21 }, (_, i) => `ec${i % 7}`), ...Array.from({ length: 9 }, (_, i) => `ed${i}`)];
/** The same with one more in front, so that the first has no edge where the head goes on. */
const ALONG = [BODY[0], ...BODY];
/** What light there is lies on the edges: on him more than on anything else, so that he can be told from the wall. */
const RIM: readonly Lit[] = [{ color: '#c9fbff', side: 1, a: .8 }, { color: '#9acfd7', side: -1, a: .7 }], EDGE: readonly Lit[] = [{ color: '#a6ccc3', side: -1, a: .4 }], RUST: readonly Lit[] = [{ color: '#ffb884', side: -1, a: .8 }, { color: '#9fe6e0', side: 1, a: .7 }];
interface Bubble { x: number; y: number; r: number; t: number; seed: number }
/** The way his blade takes through the water. `y`: where he is on the screen. */
export function sweep(h: Actor, y: number): Slice[] {
  const l: Slice[] = [], n = 26; for (let i = 0; i <= n; i++) { const u = i / n, r = -1.9 + u * 2.75, c = Math.cos(r) * h.face, d = Math.sin(r); l.push({ tx: h.x + h.face * 4 + c * 50, ty: y + 4 + d * 40, rx: h.x + h.face * 4 + c * 34, ry: y + 4 + d * 27, age: (1 - u) * 6, cut: !i, s: u * 170 }); } return l;
}

/** Where a hall with light in it borders on a dark one the light is taken away in so many steps, each so wide. */
const DIMS = { steps: 11, wide: 14 } as const;
/** What the water makes of something that swims far behind: all but this much of it has the colour of the water. */
const FAR = 'rgba(7,38,41,.7)';

export class Silt {
  private bubbles: Bubble[] = []; private push = 0; private breath = 0; private mote = 0; private took = 0;
  /** How far the picture is pushed down, so that the black bar of a scene doesn't hide him under the grating. */
  low = 0;
  constructor(private v: View) {}
  fresh() { this.bubbles = []; this.push = 0; this.breath = 30; this.took = 0; this.low = 0; }
  private blow(x: number, y: number, n: number, wide = 6, big = 2.6) { for (let i = 0; i < n; i++) this.bubbles.push({ x: x + (Math.random() - .5) * wide, y: y + (Math.random() - .5) * wide, r: .6 + Math.random() ** 2 * big, t: Math.random() * 20, seed: Math.random() * 99 }); }
  /** Where his mouth is. */
  private mouth(a: Actor, s: Sunk) { const up = /^(gasp|drink|idle|choke|drift)$/.test(a.move), n = up ? 6 : 20; return [a.x + a.face * n * Math.cos(s.lean), LINE - a.y - (up ? 13 : 3) - 18 * Math.sin(s.lean)] as const; }

  /* ---------- one tick ---------- */
  tick(w: World, s: Sunk) {
    const h = w.hero, e = s.eel, time = this.v.time; this.mote += .1; this.low += ((w.scene && s.lift < 0 && h.y > 190 && (w.scene.t > 20 || h.y > 250) ? 34 : 0) - this.low) * .06; this.push += .12 + s.flow * 6.5 + s.swell * .9;
    this.bubbles = this.bubbles.filter(b => { b.t++; b.y -= .5 + b.r * .22; b.x += Math.sin(b.t * .11 + b.seed) * .32 - s.flow * 2.4; if (e.state === 'sucks') b.x += (SUNK.drain - b.x) * .012; return b.y > 14 + b.seed % 9 && b.t < 520; });
    if (h.hp > 0 && !s.breathes && --this.breath <= 0) { const [x, y] = this.mouth(h, s), full = s.air / AIR.most; if (s.air > 0) this.blow(x, y, 1 + Math.round(full * 4), 5, 1 + full * 1.6); this.breath = s.air > 0 ? 34 + full * 26 : 90; }
    if (h.move === 'held' && time % 5 === 0) this.blow(h.x, LINE - h.y, 1); if (h.move === 'dart' && time % 2 === 0) this.blow(h.x - h.face * 22, LINE - h.y + 4, 1, 9, 1.4);
    if (e.state === 'rushes' && !e.far) { for (let i = 0; i < 2; i++) { const n = Math.random() * BODY.length | 0; this.blow(e.x - e.dir * n * EEL.step, LINE - e.high(n) - e.thick(n) * .7, 1, 10, 1.6); } }
    if (e.state === 'aims' && !e.far) { const x = w.cam + (e.dir > 0 ? 0 : W), k = Math.min(1, e.t / 60); for (let i = 0; i < 3; i++) this.v.bit(x + e.dir * Math.random() * 60, LINE - 20 - Math.random() * 180, e.dir * (1.5 + Math.random() * 4.5 * k), (Math.random() - .5) * .8, 26 + Math.random() * 26, ['#4e6f6c', '#2f4c4c', '#7fa39a'][i], 0); if (time % 3 === 0) this.v.bit(w.cam + Math.random() * W, 20 + Math.random() * 20, 0, .4 + Math.random() * .8, 90, '#5c7a72', .004); }
    if (e.state === 'sucks') for (let i = 0; i < 5; i++) { const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 190, x = Math.cos(a) * r, y = Math.sin(a) * r * .6; this.v.bit(SUNK.drain + x, LINE - DEPTH.drain + y, -x / 26, -y / 26, 24, ['#bfeee6', '#6fa8a4', '#d6fbff'][i % 3], 0); }
    if (e.state === 'hangs' && time % 3 === 0) this.v.bit(e.x, LINE - e.y + (Math.random() - .5) * 50, (Math.random() - .5) * 2, -.4, 40, ['#8a5a3a', '#4a3020', '#6b7a70'][time % 9 / 3 | 0], .02);
    for (const b of s.breaths) if (!b.spent && time % 14 === 0) this.blow(b.x, LINE - b.y + 6, 1, 9, .8); if (s.swell > .3 && time % 2 === 0) this.v.bit(w.cam + W + 8, LINE - Math.random() * 220, -3 - s.flow * 7, (Math.random() - .5) * .5, 80, ['#86b8b0', '#3f6a68', '#c9efe6'][time % 6 / 2 | 0], 0);
    if (s.boat >= 0 && this.took < 1) { this.took = 1; for (let i = 0; i < 22; i++) this.v.bit(SUNK.boat + (Math.random() - .5) * 30, 40 + (Math.random() - .5) * 20, (Math.random() - .5) * .8, -.2 - Math.random() * .5, 70 + Math.random() * 50, ['#fff0c8', '#ffc27a', '#ff9a4e'][i % 3], -.002); }
    for (const q of s.souls) if (q.state === 'free' && q.t > 70 && q.t % 3 === 0) this.v.bit(q.x + (Math.random() - .5) * 26, LINE - q.y - Math.random() * 60, (Math.random() - .5) * .3, -.4 - Math.random() * .5, 60, ['#dffcff', '#9fe8f5', '#ffffff'][q.t % 9 / 3 | 0], -.003);
  }
  /** What the sounds down here look like. */
  react(name: string, x: number, w: World) {
    const h = w.hero, s = w.sunk!, y = LINE - h.y; if (name === 'seahurt') { this.blow(h.x, y, 16, 20, 3.4); this.v.gore.cloud('blood', h.x, y, 60); }
    if (name === 'seachoke' || name === 'seaplunge') this.blow(h.x, y, name === 'seaplunge' ? 60 : 26, name === 'seaplunge' ? 40 : 24, 3.2); if (name === 'seadart') this.blow(h.x - h.face * 14, y, 7, 14, 1.8);
    if (name === 'seacut') { this.v.arc(sweep(h, y)); this.blow(h.x + h.face * 34, y, 5, 40, 1.6); }
    if (name === 'seaair') { this.blow(x, y - 8, 12, 26, 1.6); this.v.flares.add('crush', x, y - 6, 2, 'sea'); } if (name === 'seabreath') this.blow(x, y - 20, 10, 20, 2); if (name === 'seagate') this.blow(x, LINE - 80, 24, 60, 2.6);
    if (name === 'eelbite' || name === 'eelcry') { const e = s.eel, ex = e.x > -500 ? e.x + e.dir * 40 : x; this.blow(ex, LINE - e.y, 14, 40, 3); if (name === 'eelcry' && e.x > -500) this.v.howl(ex, LINE - e.y, 3, 'sea', 16); }
    if (name === 'eelhurt') this.v.gore.cloud('blood', h.x + h.face * 34, LINE - (s.eel.y + h.y) / 2, 70);
  }

  /* ---------- behind him ---------- */
  back(w: World, s: Sunk) {
    const c = this.v.g, cam = w.cam, img = this.v.img, time = this.v.time;
    for (let i = Math.floor(cam / HALL); i * HALL < cam + W; i++) { c.save(); c.translate(px(i * HALL - cam), 0); if (i % 2) { c.translate(HALL, 0); c.scale(-1, 1); } const lit = LIT.includes(i); c.drawImage(lit ? img['sunk-far'] : img['sunk-dark'], 0, 0, HALL, H);
      if (lit) for (const side of [-1, 1]) if (i + side >= 0 && !LIT.includes(i + side)) for (let b = 0; b < DIMS.steps; b++) { const x = side > 0 === (i % 2 === 0) ? HALL - (b + 1) * DIMS.wide : b * DIMS.wide; c.globalAlpha = 1 - (b + 1) / (DIMS.steps + 1); c.drawImage(img['sunk-dark'], x * FINE, 0, DIMS.wide * FINE, H * FINE, x, 0, DIMS.wide, H); } // both are the same painting
      c.globalAlpha = 1; c.restore(); }
    for (const x of POCKETS) if (x > cam - 160 && x < cam + W + 160) { const p = .2 + Math.sin(time / 47 + x) * .05 + Math.sin(time / 19 + x * 2) * .03; this.v.shaft(x - cam, 200, 92, 210, p, true); }
    this.motes(cam, .55, 46, '#456a68'); const e = s.eel; if (e.far && e.state === 'rushes') this.beast(w, e, true);
    if (s.gate < 200 && Math.abs(SUNK.gate - cam - 320) < 420) { const up = Math.min(1, Math.max(0, s.gate - 14) / 60); this.iron(SUNK.gate - cam, LINE + 4 - up * 206, 2); this.weight(w, s); }
    if (/^(peers|sucks|snaps|gasps)$/.test(e.state)) this.face(w, e);
    for (const x of STUMPS) if (x > cam - 60 && x < cam + W + 60) this.piece('stump', x - cam, LINE + 9);
    for (const q of s.souls) if (q.state !== 'grips' && q.x > cam - 90 && q.x < cam + W + 90) this.soul(q, cam, s); this.v.ink.flush(c);
  }
  /** Everything that swims. */
  swim(w: World, s: Sunk) {
    const c = this.v.g, cam = w.cam, e = s.eel; if (s.lift >= 0) { const u = Math.min(1, s.lift / 70); c.globalAlpha = Math.min(1, s.lift / 40); this.piece('many', w.hero.x - cam, LINE - w.hero.y + 12 + (1 - u) * (1 - u) * 130); c.globalAlpha = 1; }
    const front = s.souls.filter(q => q.state === 'grips'); for (const q of front.filter(q => q.who === 0)) this.piece(`sa2`, q.x - cam, LINE - q.y); if (!e.far && /^(rushes|hangs|tears|held)$/.test(e.state)) this.beast(w, e, false); for (const q of front.filter(q => q.who === 1)) this.piece('sb2', q.x - cam, LINE - q.y);
    if (w.locked || w.up) BARS.at.forEach((x, i) => { if (e.shut[i] > .01) this.iron(x - cam, LINE - BARS.clear + 10 - (1 - e.shut[i]) * 190, 2); });
    this.him(w, s, cam); this.airs(s, cam);
  }
  private him(w: World, s: Sunk, cam: number) {
    const a = w.hero, st = w.now(a), c = this.v.g, y = LINE - a.y + (a.move === 'idle' || a.move === 'drink' ? Math.sin(this.v.time / 26) * 1.6 : 0); this.v.cold(a.x - cam, y, 64, .42); c.save(); c.translate(px(a.x - cam), px(y)); if (a.face < 0) c.scale(-1, 1); c.rotate(-s.lean); this.stamp('diver', st.pic, a.flash > 2); c.restore();
  }
  /** One picture with its point at 0, 0, outlined, or white for a moment. */
  private stamp(who: string, pic: string, white = false, c = this.v.g) {
    const f = this.v.box(who, pic), im = white ? this.v.shine.over(who, pic, '#dffcff') : this.v.shine.dressed(who, pic, 'sunk', who === 'diver' ? RIM : who === 'eel' ? EDGE : pic === 'gate' ? RUST : []); if (!im) return; const o = white ? 0 : 1; c.drawImage(im, -(f[4] + o) / FINE, -(f[5] + o) / FINE, im.width / FINE, im.height / FINE);
  }
  private piece(pic: string, x: number, y: number, flip = false) { const c = this.v.g; c.save(); c.translate(px(x), px(y)); if (flip) c.scale(-1, 1); this.stamp('sunk', pic); c.restore(); }
  /** A gate seen from its edge, as many pieces of it as there are, with its lowest tip at x, y. It hangs on a chain. */
  private iron(x: number, y: number, n: number) { const f = this.v.box('sunk', 'gate'), long = (f[3] - 34) / FINE; for (let i = n - 1; i >= 0; i--) this.piece('gate', x, y - (f[3] - f[5]) / FINE - i * long); this.chain(x, -6, y - n * long + 4, 0); this.v.ink.flush(this.v.g); }
  /** What holds the gate down: cut the chain and it falls. */
  private weight(w: World, s: Sunk) {
    const x = SUNK.weight - w.cam, t = Math.max(0, s.gate), y = Math.min(LINE - 9, LINE - 96 + (s.gate < 0 ? Math.sin(this.v.time / 40) * 1.4 : t * t * .06)), i = this.v.ink, c = this.v.g; if (s.gate < 0) this.chain(x, 0, y - 10, 0); else this.chain(x, 0, 74, Math.sin(t / 9) * 5 * Math.exp(-t / 60));
    for (let v = -10; v <= 10; v++) for (let u = -13; u <= 13; u++) { const edge = Math.abs(u) + Math.abs(v) * .9; if (edge > 18.5) continue; const n = grain(u * .4 + 7, v * .4) * .5 + grain(u * 1.9, v * 1.9) * .5, k = edge > 17.2 ? .12 : (v < -8 ? 1.1 : .62) + (n - .5) * .5 - u * .012; i.dot(x + u, y + v, i.color(k < .3 ? '#0c1412' : k < .5 ? '#2a3230' : k < .68 ? '#434a44' : k < .9 ? '#5f665c' : '#8d9484')); }
    for (let r = 0; r < 6.3; r += .12) i.dot(x + Math.cos(r) * 4, y - 13 + Math.sin(r) * 4, i.color(r > 3.1 ? '#8a5a3a' : '#3c2618')); i.flush(c);
  }
  /** Rusted links from here to there. */
  private chain(x: number, y0: number, y1: number, bow: number) {
    const i = this.v.ink, n = Math.abs(y1 - y0), way = Math.sign(y1 - y0) || 1; for (let d = 0; d < n; d++) { const k = d % 9, at = Math.round(x + Math.sin(d / Math.max(1, n) * Math.PI) * bow), y = Math.round(y0 + d * way); if (k < 6) { const o = k % 5 ? 2 : 1; i.dot(at - o, y, i.color('#8a5434')); i.dot(at + o, y, i.color('#5a3420')); if (!(k % 5)) i.dot(at, y, i.color('#a86a40')); } else i.dot(at, y, i.color(k === 7 ? '#a86a40' : '#6e4228')); }
  }
  private soul(q: Soul, cam: number, s: Sunk) {
    const c = this.v.g, name = q.who ? 'sb' : 'sa', still = q.state === 'sleeps' || q.state === 'dazed', at = q.state === 'free' ? 3 : still ? (q.t >> 5) % 4 < 2 ? 0 : 1 : 2, lean = still ? Math.sin(q.t / 38 + q.id) * 3 - s.flow * 9 : 0, x = q.x - cam + lean, y = LINE - q.y;
    if (q.state !== 'free') { this.chain(q.x - cam, LINE + 3, y + 7, lean * .5); this.v.ink.flush(c); } else if (q.t < 60) { this.chain(q.x - cam, LINE + 3, Math.min(LINE, LINE - q.high + 10 + q.t * q.t * .05), Math.sin(q.t / 6) * 8); this.v.ink.flush(c); }
    c.globalAlpha = q.state === 'free' ? Math.max(0, Math.min(1, (190 - q.t) / 90)) : 1; if (q.state === 'free' && q.t > 30) this.v.glimmer(x, y - 34, 60, .16 * c.globalAlpha); this.piece(name + at, x, y, at === 2 && q.face > 0); c.globalAlpha = 1;
  }
  /** Its body along the way it has swum: every slice stands where the head was before it. All of them are lit as the one body they are, and the neck goes on into it. Far behind it has the colour of the water. */
  private beast(w: World, e: Eel, far: boolean) {
    const over = this.v.g, cam = w.cam, white = e.a.flash > 2, step = (e.high(2) - e.high(0)) / (EEL.step * 2), body = this.v.shine.long('eel', ALONG, 'sunk', EDGE); if (!body) return; const c = far ? this.behind() : over;
    for (let i = BODY.length; i >= 1; i--) {
      const x = e.x - e.dir * i * EEL.step - cam; if (x < -30 || x > W + 30) continue; const f = this.v.box('eel', BODY[i - 1]), y = e.high(i), a = Math.atan2(e.high(i - 1) - e.high(i + 1), EEL.step * 2); c.save(); c.translate(px(x), px(LINE - y)); if (e.dir > 0) c.scale(-1, 1); c.rotate(a);
      c.drawImage(body.im, i * body.wide, body.up - f[5], f[2], f[3], -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); const hot = white ? 1 - Math.abs(i - e.struck) / 8 : 0, im = hot > 0 ? this.v.shine.over('eel', BODY[i - 1], '#dffcff') : null; if (im) { c.globalAlpha = hot; c.drawImage(im, -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); c.globalAlpha = 1; } c.restore();
    }
    const pic = far ? 'eh0' : e.bitten < 16 && e.state !== 'tears' ? 'eh3' : w.now(e.a).pic, hot = white && e.struck < 5, head = hot ? null : this.v.shine.neck('eel', pic, ALONG.slice(1, 5), EEL.step * FINE, 'sunk', EDGE), f = this.v.box('eel', pic); c.save(); c.translate(px(e.x - cam + this.v.jolts.x(e.a)), px(LINE - e.y)); if (e.dir > 0) c.scale(-1, 1); c.rotate(-step * .6 + (e.state === 'hangs' ? Math.sin(e.t * .34) * .07 : 0));
    if (head) c.drawImage(head, -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); else this.stamp('eel', pic, hot, c); c.restore(); c.globalAlpha = 1;
    if (far) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = FAR; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; over.drawImage(c.canvas, 0, 0, W, H); }
  }
  private water?: CanvasRenderingContext2D;
  /** An empty picture as large as the window, for whatever swims behind the water. */
  private behind() { if (!this.water) { const m = document.createElement('canvas'); m.width = W * FINE; m.height = H * FINE; this.water = m.getContext('2d')!; } const c = this.water; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W * FINE, H * FINE); c.setTransform(FINE, 0, 0, FINE, 0, 0); c.imageSmoothingEnabled = false; return c; }
  /** Its face, as wide as the drain. */
  private face(w: World, e: Eel) {
    const c = this.v.g, k = e.state === 'peers' ? Math.min(1, e.t / 40) : 1, z = 1 + k * .2 + (e.state === 'sucks' ? Math.sin(e.t / 5) * .012 : 0); c.save(); c.translate(px(SUNK.drain - w.cam), px(LINE - DEPTH.drain + 2 + (1 - k) * 8)); c.scale(z, z); c.globalAlpha = .25 + k * .75; this.stamp('eel', w.now(e.a).pic, e.a.flash > 2); c.restore(); c.globalAlpha = 1;
  }
  /** The last breaths of the dead, and all the small ones. */
  private airs(s: Sunk, cam: number) {
    const i = this.v.ink, c = this.v.g, time = this.v.time;
    for (const b of s.breaths) { const x = b.x - cam + Math.sin(b.t / 17) * 2, y = LINE - b.y, r = Math.min(9, 3 + b.t * .3); if (b.spent) { if (b.spent < 7) i.ring(x, y, r + b.spent * 1.4, r + b.spent * 1.4, i.color('#bff6ff')); continue; }
      this.v.cold(x, y, 40, .75); const sq = 1 + Math.sin(b.t / 8) * .07; i.ring(x, y, r * sq, r / sq, i.color('#dffcff')); i.ring(x, y, r * sq - 1, r / sq - 1, i.color('#80abb3')); for (let q = 0; q < 3; q++) i.dot(x - r * .5 + q, y - r * .4 - q, i.color('#ffffff')); i.dot(x + r * .45, y + r * .5, i.color('#9fe8f5')); }
    for (const b of this.bubbles) { const x = b.x - cam; if (x < -6 || x > W + 6) continue; if (b.r < 1.1) i.dot(x, b.y, i.color('#a9dfe0')); else { i.ring(x, b.y, b.r, b.r, i.color('#8fd0d2')); i.dot(x - b.r * .5, b.y - b.r * .5, i.color('#ffffff')); } }
    if (s.boat < 0) { const x = SUNK.boat - cam, y = 41 + Math.sin(time / 23) * 1.6; if (x > -40 && x < W + 40) { this.v.glimmer(x, y - 4, 46, .3 + Math.sin(time / 31) * .06); c.save(); c.translate(px(x), px(y)); c.rotate(Math.sin(time / 29) * .1); this.stamp('sunk', 'toy'); c.restore(); } } i.flush(c);
  }
  private motes(cam: number, near: number, n: number, color: string) {
    const c = this.v.g, wide = W + 60, run = this.push * near; c.fillStyle = color; for (let k = 0; k < n; k++) { const a = grain(k * 7.3 + near * 50, 3.1), b = grain(k * 3.7, 9 + near * 40), x = ((a * 9973 + k * 61 - cam * near - run) % wide + wide) % wide - 30, y = ((b * 7919 + k * 37 + Math.sin(this.mote * .5 + k) * 8 + this.mote * near * 2) % 300) + 14; c.fillRect(Math.round(x), Math.round(y), 1, 1); }
  }

  /* ---------- over him ---------- */
  front(w: World, s: Sunk) {
    const time = this.v.time, i = this.v.ink, c = this.v.g; this.motes(w.cam, 1.3, 30, '#7fa8a0');
    for (const at of POCKETS) { const x = at - w.cam; if (x < -50 || x > W + 50) continue; for (let u = -40; u <= 40; u++) { const y = 21 + Math.sin(u * .21 + time * .06) * 1.3 + Math.sin(u * .47 - time * .09) * .8, on = grain(u * .3 + time * .02, 5); if (on > .34) i.dot(x + u, y, i.color(on > .62 ? '#f2ffff' : '#8fd8dc')); } } i.flush(c); this.gloom(w, s);
  }
  /** Where no light falls he sees only what is near him, and breath that shines. */
  private gloom(w: World, s: Sunk) {
    const k = (s.murk - .1) / .9; if (k < .01) return; const g = this.v.veil, cam = w.cam, h = w.hero, e = s.eel; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = '#010a0d'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, m = 1) => open(g, x, y, r, m);
    hole(h.x - cam + h.face * 16, LINE - h.y, 170 + Math.sin(this.v.time / 33) * 2, 1); for (const b of s.breaths) if (!b.spent) hole(b.x - cam, LINE - b.y, 84, .95); for (const x of POCKETS) { hole(x - cam, 40, 200, .85); hole(x - cam, 170, 190, .7); }
    for (const q of s.souls) hole(q.x - cam, LINE - q.y - 34, q.state === 'free' ? 90 : 64, q.state === 'free' ? .85 : .5); if (s.gate < 90) hole(SUNK.weight - cam, LINE - 100, 70, .8); if (/^(rushes|hangs|tears)$/.test(e.state) && !e.far) hole(e.x + e.dir * 26 - cam, LINE - e.y, e.state === 'hangs' ? 150 : 110, .85); if (/^(peers|sucks|snaps|gasps)$/.test(e.state)) hole(SUNK.drain - cam, LINE - DEPTH.drain, 120, .9);
    const c = this.v.g; g.globalAlpha = 1; c.globalAlpha = Math.min(1, k * .8); c.drawImage(g.canvas, 0, 0, W, H); c.globalAlpha = 1;
    for (const q of s.souls) if (q.state === 'stares' || q.state === 'holds') { const x = q.x - cam + (q.face > 0 ? 14 : -14), y = LINE - q.y - 55; this.v.cold(x, y, 17, .9 * Math.min(1, q.t / 14)); } // eyes in the dark
  }
  /** The less air he has, the smaller the world gets, and it beats. */
  faint(s: Sunk) {
    const k = Math.max(0, 1 - s.air / 42); if (k <= 0) return; const c = this.v.g, beat = Math.max(0, Math.sin(this.v.time / (13 - k * 5))) ** 6; c.globalAlpha = Math.round(Math.min(1, k * (.72 + beat * .4)) * 8) / 8; c.drawImage(this.v.rim, 0, 0, W, H); if (k > .6) c.drawImage(this.v.rim, 20, 11, W - 40, H - 22, 0, 0, W, H); c.globalAlpha = 1;
  }
  /** The signs over his head: his blade where there is something to cut, or to tear himself loose, and the shield for a dart when that thing comes for the first time. */
  signs(w: World, s: Sunk): [string[], string] | null {
    const h = w.hero; if (w.scene || h.hp <= 0) return null; if (h.move === 'held') return [['blade'], this.v.time % 14 < 7 ? '#ffffff' : '#ff8a6a']; if (!s.freed && s.souls.some(q => q.state !== 'free' && Math.abs(q.x - h.x) < 120)) return [['blade'], ''];
    if (s.gate < 0 && h.x > SUNK.weight - 110) return [['blade'], h.y > 96 && Math.abs(h.x - SUNK.weight) < 44 ? '#ffffff' : '']; if (!w.up && !s.eel.far && s.eel.passed < 2 && (s.eel.state === 'aims' && s.eel.t > 50 || s.eel.state === 'rushes' && (h.x - s.eel.x) * s.eel.dir > -40)) return [['shield'], s.eel.state === 'rushes' ? '#ffffff' : '']; return null;
  }
}
