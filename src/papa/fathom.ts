// What the way up looks like: ruins on both sides, lights on threads, a dark that has a hand in it, and far above the hole he has fallen through.
// He sees as far as his blade and those he has cut loose shine. Heights are counted from the ground (rise.ts), so everything here goes down as he goes up.
import { open, shed } from './glow';
import { Heat } from './heat';
import { FINE, grain } from './ink';
import { CLAW, RISE, SHOWS, SLAG, type Arm, type Light, type Rise } from './rise';
import type { Lit } from './dress';
import { Shine } from './shine';
import { sweep } from './silt';
import type { Who } from './moves';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const W = 640, H = 360, LINE = STREET.top + 37;
/** The painting is not as high as the way: it goes by a little slower than what is near. */
const TALL = 1920, PAN = (TALL - H) / RISE.up;
const px = (n: number) => Math.round(n * FINE) / FINE;
/** What each of them was before it was taken: somebody's evening, seen once. Who, in which picture, how far from the middle, and where he looks. The seventh is his. */
const WERE: readonly (readonly (readonly [who: Who, pic: string, dx: number, face: 1 | -1])[])[] = [
  [['boy', 'bb15', -19, 1], ['wife', 'wb5', 8, 1]], [['dad', 'db11', -13, 1], ['girl', 'gt0', 24, -1]], [['boy', 'ba13', -12, 1], ['girl', 'gb11', 13, -1]], [['boy', 'ba12', -8, 1], ['boy', 'ba12', 9, -1]],
  [['dad', 'dc0', -20, 1], ['wife', 'wb5', 21, 1]], [['pair', 'pb11', 0, 1]], [['pair', 'pi0', 4, 1]], [['girl', 'ga0', -15, 1], ['girl', 'gs0', 17, -1]],
];
const GOLD = '#ffe0a0', FAINT = '#c9a468';
/** The light on him comes from his own blade and from above. */
const RIM: readonly Lit[] = [{ color: '#ffd9a0', side: 1, a: .8 }, { color: '#ff8a3c', side: -1, a: .7 }], COLD: readonly Lit[] = [{ color: '#7fd0dc', side: 1, a: .6 }, { color: '#6c959e', side: -1, a: .4 }], WARM: readonly Lit[] = [{ color: '#ffc27a', side: 1, a: .95 }, { color: '#6c959e', side: -1, a: .45 }], PALE: readonly Lit[] = [{ color: '#d6fbff', side: 1, a: 1 }, { color: '#8fe0ea', side: -1, a: .9 }];
/** Its hand in one square of its sheet, in units: how wide the square is, where the middle of the palm lies, and the fingers that close over whoever lies in it. */
const HAND = 340, PALM = [177, 156] as const;
const FINGERS: readonly (readonly (readonly [number, number])[])[] = [
  [[164, 38], [206, 38], [213, 80], [199, 98], [191, 128], [182, 110], [174, 82]], [[102, 72], [140, 58], [166, 106], [163, 158], [138, 128], [116, 110]], [[230, 78], [268, 82], [264, 112], [246, 136], [212, 163], [221, 126], [230, 108]],
  [[64, 126], [102, 111], [132, 140], [144, 192], [113, 173], [78, 156]], [[272, 164], [270, 206], [238, 194], [214, 182], [186, 172], [206, 161], [240, 156]],
];
/** Where light gets out between the fingers once they are shut. */
const GAPS = [[133, 96], [164, 88], [197, 86], [186, 134], [150, 128], [214, 118]] as const;
interface Bubble { x: number; high: number; r: number; t: number; seed: number }

export class Fathom {
  private bubbles: Bubble[] = []; private breath = 40; private hot: HTMLCanvasElement | null = null; private cuts: { x: number; high: number; t: number }[] = []; private trails = new Map<number, [number, number][]>(); private up = 0; private dusk = 0; private kick = 0;
  /** The same diver, but his blade burns. */
  private readonly lit = new Shine(() => this.hot ??= new Heat(this.v).kindled(this.v.img.diver, [0, 0, this.v.img.diver.width, this.v.img.diver.height]), (_, pic) => this.v.frames.diver[pic]);
  constructor(private v: View) {}
  fresh() { this.bubbles = []; this.breath = 40; this.cuts = []; this.trails.clear(); this.up = 0; this.dusk = this.kick = 0; }
  private y(high: number) { return LINE - high + this.up; }
  private blow(x: number, high: number, n: number, wide = 8, big = 2.4) { for (let i = 0; i < n; i++) this.bubbles.push({ x: x + (Math.random() - .5) * wide, high: high + (Math.random() - .5) * wide, r: .6 + Math.random() ** 2 * big, t: Math.random() * 20, seed: Math.random() * 99 }); }

  /* ---------- one tick ---------- */
  tick(w: World, r: Rise) {
    const h = w.hero, e = r.high(h), c = r.claw, time = this.v.time; this.v.gore.sinks(r.up - this.up); this.up = r.up; this.dusk += ((c.way && c.s !== 'rests' ? c.s === 'gathers' ? Math.min(1, c.t / 40) * .72 : 1 : 0) - this.dusk) * (c.s === 'rests' ? 1 : .2);
    this.bubbles = this.bubbles.filter(b => { b.t++; b.high += .5 + b.r * .24; b.x += Math.sin(b.t * .11 + b.seed) * .32; return b.t < 64 + b.seed && b.high < r.up + LINE + 8 && b.high > r.up - 90; }); for (const q of this.cuts) q.t++; this.cuts = this.cuts.filter(q => q.t < 70);
    if (h.hp > 0 && r.shut < 74 && --this.breath <= 0) { this.blow(h.x + h.face * 14, e + 8, 3, 5, 1.8); this.breath = 46; } if (h.move === 'dart' && time % 2 === 0) this.blow(h.x - h.face * 16, e - 6, 1, 10, 1.4); if (h.move === 'held' && time % 6 === 0 && r.shut < 0) this.blow(h.x, e, 1, 18);
    this.kick *= .93; if (r.floor && time % 5 === 0) this.v.bit(h.x + (Math.random() - .5) * 30, this.y(e) + 2, (Math.random() - .5) * .5, -.5 - Math.random() * .7, 46, ['#ffce74', '#ff8a3c', '#c2521c'][time / 5 % 3], 0);
    if (c.s === 'gathers' && time % 3 === 0) { if (c.way) this.blow(320 - c.way * 270, c.high + (Math.random() - .5) * 150, 1, 30, 3); else this.blow(c.x + (Math.random() - .5) * 170, r.up - 58, 1, 20, 3); } if (c.s === 'shoots') this.blow(c.x + c.way * 40, c.high + (c.way ? 0 : 40), 2, 190, 3); if (r.out >= 0 && time % 2 === 0) this.blow(h.x, e - 20, 2, 26, 3);
    for (const l of r.lights) { if (l.s !== 'near' && l.s !== 'loose') continue; const t = this.trails.get(l.id) ?? []; t.unshift([l.x, l.high]); t.length = Math.min(t.length, r.out >= 0 ? 16 : 6); this.trails.set(l.id, t); if (time % 23 === l.id * 3) this.v.bit(l.x, this.y(l.high), (Math.random() - .5) * .3, .1, 40, FAINT, .004); }
    for (const d of r.drops) if (!d.spent && d.t > SLAG.glows && time % 3 === 0) this.blow(d.x, d.high + 8, 1, 6, 1.4); if (r.out > 6) for (let i = 0; i < 2; i++) this.v.bit(h.x + (Math.random() - .5) * 30, this.y(e - 16), (Math.random() - .5), 1.4 + Math.random() * 2, 30, ['#ffe0a0', '#ff9a3c', '#ffffff'][i + time % 2], 0);
  }
  /** What the sounds down here look like. */
  react(name: string, x: number, w: World) {
    const h = w.hero, r = w.rise!, e = r.high(h), y = LINE - h.y; if ((name === 'cloth' || name === 'seagrab') && r.shut < 74) this.kick = 1; if (name === 'seahurt') { this.blow(h.x, e, 14, 22, 3); this.v.gore.cloud('blood', h.x, y, 60); } if (name === 'seadart') this.blow(h.x - h.face * 14, e, 7, 14, 1.8);
    if (name === 'seacut') { this.v.arc(sweep(h, y)); this.blow(h.x + h.face * 34, e, 4, 40, 1.6); } if (name === 'thread') { const l = r.lights.find(q => q.s === 'loose' && q.t < 3); if (l) { this.cuts.push({ x: l.x, high: l.high, t: 0 }); this.v.flares.add('crush', l.x, this.y(l.high), 2, 'amber'); } }
    if (name === 'clawshut') { this.blow(x, r.claw.high + 20, 14, 150, 3.4); } if (name === 'clawcry') { if (r.out >= 0) this.v.flares.add('crush', h.x, this.y(e), 4, 'amber'); else this.v.howl(x, this.y(r.claw.high + 20), 3, 'sea', 14); this.blow(x, r.claw.high, 16, 160, 3); }
    if (name === 'burnt') this.blow(x, e, 10, 26, 2);
  }

  /* ---------- behind him ---------- */
  back(w: World, r: Rise) {
    const c = this.v.g, time = this.v.time; c.drawImage(this.v.img['rise-far'], 0, px(r.up * PAN - TALL + H), W, TALL);
    this.motes(.5, 40, '#4d7f86'); for (const l of r.lights) if (l.s === 'hangs' || l.s === 'gone') this.thread(l); this.falls(); this.v.ink.flush(c); for (const a of r.arms) if (a.s !== 'holds') this.arm(a); if (r.claw.s !== 'rests') this.claw(r);
  }
  /** Fine as a hair and as long as the way: far down somebody holds the other end. */
  private thread(l: Light) {
    const i = this.v.ink, time = this.v.time, from = this.y(l.high) + 4; if (from > H) return; const tight = l.hits ? 0 : 1; for (let y = Math.max(0, Math.ceil(from)); y < H; y++) { const d = y - from, x = l.x + Math.sin((y - this.up) / 46 + time / 60 + l.id) * 1.8 * Math.min(1, d / 40) * tight + (l.hits && l.s === 'hangs' ? Math.sin(time * 1.7 + y * .2) * .8 : 0);
      if (l.iron) { const k = ((y - Math.round(this.up)) % 7 + 7) % 7, at = Math.round(x); i.dot(at - (k < 4 ? 1 : 0), y, i.color('#6a5038')); i.dot(at + (k < 4 ? 1 : 0), y, i.color(k < 4 ? '#a07c50' : '#4a3626')); if (k === 3) i.dot(at, y, i.color('#d8b070')); } else i.dot(x, y, i.color(d < 16 ? '#ffe6b0' : d < 60 ? '#a8926a' : (d + time * 1.4) % 90 < 5 ? '#d8c088' : '#4c6468')); }
  }
  /** What is left of a thread that has been cut runs back into the dark. */
  private falls() { const i = this.v.ink; for (const q of this.cuts) { const from = this.y(q.high) + 6 + q.t * q.t * .16; for (let y = Math.ceil(from); y < H; y++) { const d = y - from; i.dot(q.x + Math.sin(d / 9 + q.t / 3) * Math.max(0, 7 - d * .05), y, i.color(d < 10 ? '#ffd890' : '#6d7f78')); } } }
  /** Somebody who has hung in the wall for a long time. */
  private arm(a: Arm) {
    const y = this.y(a.high); if (y < -40 || y > H + 40 || a.out < .06) return; const c = this.v.g, holds = a.s === 'holds', pic = holds ? 'ha6' : a.out > .45 ? 'ha4' : 'ha1', im = this.v.shine.dressed('hands', pic, 'rise', PALE), f = this.v.frames.hands[pic], in_ = holds ? 10 + Math.sin(this.v.time * 1.1) : a.out > .45 ? -40 + a.out * 40 : -20 + a.out * 46; if (!im) return;
    c.save(); c.translate(px(a.side < 0 ? in_ : W - in_), px(y + Math.sin(this.v.time / 19 + a.seed) * 2)); c.rotate(a.side < 0 ? Math.PI / 2 : -Math.PI / 2); if (a.seed % 2) c.scale(-1, 1); c.drawImage(im, -(f[4] + 1) / FINE, -(f[5] + 1) / FINE, im.width / FINE, im.height / FINE); c.restore();
  }
  /** Its hand. Open, half shut and shut, the wrist always at the same place. */
  private claw(r: Rise) {
    const q = r.claw, pose = q.s === 'holds' ? 1 : q.s === 'shut' ? q.t < 5 && r.shut < 0 ? 1 : 2 : 0, c = this.v.g; this.palm(r); c.drawImage(this.v.img['claw-sea'], pose * HAND * FINE, 0, HAND * FINE, HAND * FINE, 0, 0, HAND, HAND); c.restore();
  }
  /** From here on the picture is counted from the corner of its sheet, whichever way it has come. */
  private palm(r: Rise) {
    const q = r.claw, c = this.v.g; c.save(); c.translate(px(q.x + (q.s === 'struck' ? Math.sin(q.t * 1.9) * 3 : 0)), px(this.y(q.high))); if (q.way) c.rotate(q.way * Math.PI / 2); if (q.way < 0) c.scale(-1, 1); c.translate(-PALM[0], -PALM[1]);
  }
  /** The fingers over somebody who lies in it. */
  private fingers(r: Rise) {
    const c = this.v.g; this.palm(r); c.beginPath(); for (const f of FINGERS) { f.forEach(([u, v], i) => i ? c.lineTo(u, v) : c.moveTo(u, v)); c.closePath(); } c.clip(); c.drawImage(this.v.img['claw-sea'], HAND * FINE, 0, HAND * FINE, HAND * FINE, 0, 0, HAND, HAND); c.restore();
  }
  private motes(near: number, n: number, color: string) { const c = this.v.g, t = this.v.time; c.fillStyle = color; for (let k = 0; k < n; k++) { const x = (grain(k * 7.3, 3.1 + near) * 9973 + k * 61 + Math.sin(t / 90 + k) * 9) % W, y = ((grain(k * 3.7, 9 + near) * 7919 + k * 37 + this.up * near - t * .12) % H + H) % H; c.fillRect(Math.round(x), Math.round(y), 1, 1); } }

  /* ---------- him, and what is with him ---------- */
  swim(w: World, r: Rise) {
    const c = this.v.g, h = w.hero, inside = r.shut >= 80 && r.out < 0; for (const l of r.lights) if (l.s === 'loose' || l.iron && l.s !== 'near') this.were(l, w); if (!inside) this.him(w, r); if (r.claw.s === 'holds') this.fingers(r); for (const a of r.arms) if (a.s === 'holds') this.arm(a); if (r.floor) this.ground(r, h);
    if (inside) this.shines(r); else for (const l of r.lights) { this.trail(l, r); if (l.s !== 'loose' || l.t > 8) this.light(l); } if (r.out >= 0) this.bursts(r, h); this.v.ink.flush(c); this.iron(r);
    const i = this.v.ink; for (const b of this.bubbles) { const y = this.y(b.high); if (b.r < 1.1) i.dot(b.x, y, i.color('#a9dfe0')); else { i.ring(b.x, y, b.r, b.r, i.color('#8fd0d2')); i.dot(b.x - b.r * .5, y - b.r * .5, i.color('#ffffff')); } } i.flush(c);
  }
  private him(w: World, r: Rise) {
    const a = w.hero, c = this.v.g, pic = w.now(a).pic, y = LINE - a.y + (a.move === 'idle' ? Math.sin(this.v.time / 26) * 1.6 : 0), f = this.v.box('diver', pic), white = a.flash > 2, im = white ? this.lit.over('diver', pic, '#fff0d0') : this.lit.dressed('diver', pic, 'rise', RIM); this.v.glimmer(a.x, y, 40 + w.rage * .3 + this.kick * 34, .3 + w.rage * .003 + this.kick * .4); if (!im) return; const o = white ? 0 : 1;
    c.save(); c.translate(px(a.x), px(y)); if (a.face < 0) c.scale(-1, 1); c.rotate(-r.lean); c.drawImage(im, -(f[4] + o) / FINE, -(f[5] + o) / FINE, im.width / FINE, im.height / FINE); c.restore();
  }
  /** Hands that still hold him where he lay. One after the other lets go. What shines out between them is his blade. */
  private ground(r: Rise, h: Actor) {
    const c = this.v.g, t = this.v.time, k = .82 + Math.sin(t / 13) * .08 + Math.sin(t / 5.3) * .05 + this.kick * .4; shed(c, 'fire', h.x, this.y(r.high(h)) + 2, 66 + this.kick * 34, 44 + this.kick * 26, k); shed(c, 'warm', h.x + 2, this.y(r.high(h)) + 4, 24 + this.kick * 12, 20 + this.kick * 10, k); [[-15, 'ha3', 1], [16, 'ha3', -1], [-3, 'ha5', 1], [6, 'ha6', -1]].forEach(([dx, pic, face], i) => { if (i >= r.floor) return; const im = this.v.shine.dressed('hands', pic as string, 'rise', WARM), f = this.v.frames.hands[pic as string]; if (!im) return; c.save(); c.translate(px(h.x + (dx as number) + Math.sin(this.v.time / 9 + i * 2)), px(this.y(2 - i * 2))); if ((face as number) < 0) c.scale(-1, 1); c.drawImage(im, -(f[4] + 1) / FINE, -(f[5] + 1) / FINE, im.width / FINE, im.height / FINE); c.restore(); });
  }
  /** One light: white in the middle, and its edge is never still. */
  private light(l: Light) {
    if (l.s === 'near' && l.t < 0) return; const y = this.y(l.high); if (y < -20 || y > H + 20) return; const i = this.v.ink, t = this.v.time, k = (l.s === 'near' ? 2.4 : 3.4) + Math.sin(t / 11 + l.id * 2) * .5; this.v.glimmer(l.x, y, l.s === 'near' ? 20 : 34, .7);
    for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const d = Math.abs(u) + Math.abs(v); if (d > k + 1.6) continue; if (d > k && grain(u * 2 + l.id * 7, v * 2 + (t >> 3)) < .55) continue; i.dot(l.x + u, y + v, i.color(d < k * .45 ? '#ffffff' : d < k * .8 ? '#fff0c0' : d < k ? '#ffce74' : '#ff9a3c')); }
  }
  private trail(l: Light, r: Rise) { const t = this.trails.get(l.id); if (!t || l.s === 'gone' || l.s === 'hangs') return; const i = this.v.ink; for (let n = 1; n < t.length; n++) { const [x, a] = t[n - 1], [x2, b] = t[n]; if (Math.abs(a - b) + Math.abs(x - x2) < .4) continue; i.line(x, this.y(a), x2, this.y(b), i.color(n < 3 ? '#ffe6b0' : r.out >= 0 && n < 9 ? '#ffb050' : '#9a5a24')); } }
  /** For a moment one sees what it was. */
  private were(l: Light, w: World) {
    const y = this.y(l.high), c = this.v.g, near = Math.hypot(w.hero.x - l.x, LINE - w.hero.y - y), a = l.iron ? l.s === 'gone' ? Math.max(0, 1 - l.t / 50) : Math.max(0, Math.min(1, (190 - near) / 70)) : Math.min(1, l.t / 14, (SHOWS - l.t) / 26), k = Math.round(Math.max(0, a) * 6) / 6; if (k <= 0) return;
    shed(c, 'warm', l.x, y - 12, 62, 50, k * .5); c.globalAlpha = k * .92; for (const [who, pic, dx, face] of WERE[l.id]) { const im = this.v.shine.over(who, pic, GOLD), f = this.v.frames[who][pic]; if (!im) continue; c.save(); c.translate(px(l.x + dx), px(y + 14)); if (face < 0) c.scale(-1, 1); c.drawImage(im, -f[4] / FINE, -f[5] / FINE, im.width / FINE, im.height / FINE); c.restore(); } c.globalAlpha = 1;
  }
  /** Iron that has run through the smith's floor: first one sees it glow up there, then it comes. */
  private iron(r: Rise) {
    const i = this.v.ink, c = this.v.g, t = this.v.time; for (const d of r.drops) {
      const y = this.y(d.high); if (d.spent) { if (d.spent < 9) for (let n = 0; n < 9; n++) { const a = n * .7 + d.x; i.dot(d.x + Math.cos(a) * d.spent * 2.2, y + Math.sin(a) * d.spent * 1.8, i.color(n % 2 ? '#ffb340' : '#e2621e')); } continue; }
      if (d.t <= SLAG.glows) { const k = d.t / SLAG.glows; shed(c, 'fire', d.x, 2, 12 + k * 26, 8 + k * 14, .5 + k * .5); for (let v = 8; v < 40 + k * 190; v += 5) if (grain(v, d.x) > .3) i.dot(d.x + (grain(d.x, v) - .5) * 3, v, i.color(k > .7 && t % 6 < 3 ? '#ffe0a0' : '#d86a2a')); continue; }
      shed(c, 'fire', d.x, y, 26, 26, .9); for (let v = -9; v <= 5; v++) for (let u = -3; u <= 3; u++) { const e = Math.abs(u) / (v > 0 ? 3.6 - v * .3 : 3.6 + v * .34) + Math.max(0, v) * .06; if (e > 1) continue; i.dot(d.x + u, y + v, i.color(v < -4 && grain(u, v + t) > .5 ? '#ff7a1e' : e < .4 ? '#fff3c4' : e < .74 ? '#ffc04a' : '#e2561a')); }
    } i.flush(c);
  }
  /** Shut in its fist. All one sees is what gets out between the fingers. */
  private shines(r: Rise) {
    const q = r.claw, c = this.v.g, i = this.v.ink, t = this.v.time, k = r.lit / Math.max(1, r.own.length), x0 = q.x - PALM[0], y0 = this.y(q.high) - PALM[1], beat = Math.max(0, Math.sin(t / 9)) ** 4; GAPS.forEach(([u, v], n) => {
      const on = Math.max(0, Math.min(1, k * 1.5 - n * .09)), x = x0 + u, y = y0 + v; shed(c, on > .1 ? 'warm' : 'fire', x, y, 10 + on * 34, 16 + on * 40, .2 + beat * .2 + on * .8);
    });
  }
  /** What gets out reaches further with every light, and the dark can't do anything about it. */
  private rays(r: Rise) {
    const q = r.claw, i = this.v.ink, t = this.v.time, k = r.lit / Math.max(1, r.own.length), x0 = q.x - PALM[0], y0 = this.y(q.high) - PALM[1]; if (!r.lit) return; GAPS.forEach(([u, v], n) => {
      const on = Math.max(0, Math.min(1, k * 1.5 - n * .09)); if (on <= .15) return; const away = Math.atan2(v - 118, u - 176); for (const [off, far] of [[-.2, .75], [.14, 1]]) this.beam(x0 + u, y0 + v, away + off + Math.sin(t / 31 + n * 2) * .06, ((34 + on * 176) * far + Math.sin(t / 9 + n) * 7), 1 + on * 9 * far, on, n * 2 + far);
    }); for (let n = 0; n < r.lit * 4; n++) { const a = grain(n, 7) * 6.3 + t / 90, d = 40 + (grain(3, n) * 130 + t * .7) % 130; i.dot(q.x + Math.cos(a) * d, y0 + 112 + Math.sin(a) * d * .8, i.color(d < 90 ? '#ffe6b0' : '#c98a3c')); } i.flush(this.v.g);
  }
  /** One beam: a sheaf of seven blades of light, each as long as it likes. */
  private beam(x: number, y: number, a: number, long: number, wide: number, k: number, seed: number) {
    const i = this.v.ink, ux = Math.cos(a), uy = Math.sin(a), core = i.color('#fff3cc'), mid = i.color('#ffcf7a'), far = i.color('#b8772e'), ends = [0, 1, 2, 3, 4, 5, 6].map(n => (.42 + .58 * grain(n + 3, seed)) * (1 - Math.abs(n - 3) * .1) * (.5 + k * .5));
    for (let s = 0; s < long; s += .7) { const q = s / long, h = .5 + wide * q; for (let e = -h; e <= h; e += .7) { const n = Math.min(6, Math.floor((e / h + 1) * 3.5)), left = q / ends[n]; if (left > 1) continue; const m = Math.abs(n - 3); i.dot(Math.round(x + ux * s - uy * e), Math.round(y + uy * s + ux * e), left < .34 - m * .06 ? core : left < .72 - m * .08 ? mid : far); } }
  }
  /** Its hand flies open, and for a moment there is more light down here than there ever was. */
  private bursts(r: Rise, h: Actor) {
    const i = this.v.ink, k = r.out, y = LINE - h.y; if (k > 34) return; for (const [late, color, thick] of [[0, '#fff6d8', 2.5], [4, '#ffc04a', 2], [9, '#d8601e', 1.5]] as const) { const d = (k - late) * 11; if (d <= 0) continue; const n = Math.ceil(d * 7), whole = 1 - k / 40; for (let q = 0; q < n; q++) { const a = q / n * Math.PI * 2, torn = grain(Math.floor(a * 9), late + 1) * .6 + grain(q * .05, k * .3) * .6; if (torn > whole) continue; for (let e = 0; e < thick * whole; e++) i.dot(h.x + Math.cos(a) * (d + e), y + Math.sin(a) * (d + e) * .82, i.color(color)); } }
    if (k < 20) for (let n = 0; n < 14; n++) this.beam(h.x, y, n * .449 + .2, 50 + k * 13 + grain(n, 4) * 60, 2 + k * .5, 1 - k / 26, n);
  }

  /* ---------- over him ---------- */
  front(w: World, r: Rise) {
    const i = this.v.ink, c = this.v.g; this.motes(1.4, 26, '#8fb6b4'); for (const [x, gap] of [[18, 0], [621, 5]]) for (let y = 0; y < H; y++) { const k = ((y - Math.round(r.up * 1.45) + gap) % 13 + 1300) % 13, wide = k < 8 ? k < 1 || k > 6 ? 2 : 3 : 0; i.dot(x + wide, y, i.color('#0b161a')); i.dot(x - wide, y, i.color('#1d3036')); } i.flush(c); this.gloom(w, r); if (r.shut >= 80 && r.out < 0) this.rays(r); this.below(r); if (r.claw.way) this.beside(r);
  }
  /** He sees only what is near a light. The higher he gets the less he needs one. */
  private gloom(w: World, r: Rise) {
    const g = this.v.veil, h = w.hero, c = this.v.g, y = LINE - h.y, shut = r.shut >= 74 && r.out < 0, k = shut ? Math.min(.97, .6 + (r.shut - 74) / 40) : r.out >= 0 ? .3 * Math.max(0, 1 - r.out / 40) : .48 - .26 * Math.min(1, r.up / RISE.up) + (r.bereft >= 0 && r.bereft < 200 ? .2 : 0); if (k < .02) return;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.fillStyle = '#010609'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; const q = r.claw;
    if (shut) { open(g, q.x, this.y(q.high) - 40, 120 + r.lit * 16, .3 + r.lit * .09); GAPS.forEach(([u, v]) => open(g, q.x - PALM[0] + u, this.y(q.high) - PALM[1] + v, 18 + r.lit * 11, .5 + r.lit * .07)); }
    else {
      open(g, h.x + h.face * 8, y, 118 + w.rage * .8 + Math.sin(this.v.time / 33) * 2, 1); for (const l of r.lights) if (l.s === 'hangs') open(g, l.x, this.y(l.high), l.iron ? 96 : 66, .92); else open(g, l.x, this.y(l.high), l.s === 'loose' ? 92 : 40, .7);
      for (const a of r.arms) if (a.out > .1) open(g, a.side < 0 ? a.out * 50 : W - a.out * 50, this.y(a.high), 52, .3 + a.out * .5); for (const d of r.drops) if (!d.spent) open(g, d.x, this.y(d.high), 50, .9); if (q.s !== 'rests' && q.way) open(g, q.x + q.way * 50, this.y(q.high), 175, .9); else if (q.s !== 'rests') { open(g, q.x, this.y(q.high) - 60, 165, q.s === 'gathers' ? .6 : .85); open(g, q.x, this.y(q.high) + 60, 140, .6); }
    }
    g.globalAlpha = 1; c.globalAlpha = k; c.drawImage(g.canvas, 0, 0, W, H); c.globalAlpha = 1;
  }
  /** The dark it lives in stands at the lower edge of the picture. It rises when something in it moves. */
  private below(r: Rise) {
    const c = this.v.g, t = this.v.time, q = r.claw, k = q.way ? 0 : q.s === 'gathers' ? Math.min(1, q.t / 30) : q.s === 'rests' ? 0 : .5, deep = Math.max(0, 1 - r.up / 1500) * 16; for (const [color, more] of [['rgba(2,8,12,.55)', 12], ['#01040a', 0]] as const) { c.fillStyle = color; for (let x = 0; x < W; x += 2) { const near = Math.max(0, 1 - Math.abs(x - q.x) / 150), high = 10 + deep + more + grain(x * .045 + t * .004, 3 + more) * 16 + grain(x * .21, t * .02) * 5 + k * near * 3; c.fillRect(x, Math.round(H - high), 2, high + 1); } }
  }
  /** And for as long as the hand is there it stands on that side too. */
  private beside(r: Rise) {
    const c = this.v.g, t = this.v.time, q = r.claw, at = this.y(q.high), k = this.dusk; for (const [color, more] of [['rgba(2,8,12,.55)', 15], ['#01040a', 0]] as const) { c.fillStyle = color; for (let y = 0; y < H; y += 2) { const near = Math.max(0, 1 - (Math.abs(y - at) / 172) ** 2), wide = Math.round((k * near * 104 + (near > 0 ? more * k + grain(y * .05 + t * .006, 5 + more) * 22 * k + grain(y * .23, t * .02) * 6 * k : 0)) / 2) * 2; if (wide > 0) c.fillRect(q.way > 0 ? 0 : W - wide, y, wide, 2); } }
  }
  /** The signs over his head: push, cut, get out of its way. */
  signs(w: World, r: Rise): [string[], string] | null {
    const h = w.hero, c = r.claw; if (w.scene || h.hp <= 0 || r.out >= 0) return null; if (h.move === 'held') return r.shut >= 0 && !r.pushing ? null : [['blade'], this.v.time % 14 < 7 ? '#ffffff' : '#ff8a6a']; if (r.shut >= 0) return null;
    if ((c.way ? r.across < 3 : r.missed + r.struck < 2) && (c.s === 'gathers' && (c.way ? Math.abs(c.high - r.high(h)) < CLAW.side.near + 30 : Math.abs(c.x - h.x) < CLAW.near + 34) || c.s === 'shoots')) return [['shield'], c.s === 'shoots' || c.t > 40 ? '#ffffff' : '']; const l = r.lights[0]; if (l.id === 0 && l.s === 'hangs' && Math.hypot(l.x - h.x, l.high - r.high(h)) < 130) return [['blade'], Math.abs(l.x - h.x) < 52 && r.high(h) < l.high + 44 ? '#ffffff' : '']; return null;
  }
}
