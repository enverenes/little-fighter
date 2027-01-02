// The causeway out to the prison. What it looks like: fog, black water on both sides, iron lamps that have been dark for three years, and the prison, which is a little nearer after every light. The rules are in causeway.ts.
import { BACK, CAUSE, TIDE, type Causeway as Rules } from './causeway';
import { cast, drift, haze, open } from './glow';
import { hand } from './hand';
import { cut, FINE, grain } from './ink';
import type { Look } from './stretch';
import type { Beat, World } from './world';
import type { View } from './view';

const W = 640, H = 360, TOP = 262, LINE = 240;
/** How large the prison is after how many lights: where it stands in the painting, and where its rock meets the water. */
const NEARER = [[556, 118], [602, 123], [690, 131], [792, 144], [886, 161], [862, 184]] as const;
/** Where the fire burns in the lamp, and how high the lantern hangs under it, seen from its foot. */
const FIRE = { x: -11, y: -71 } as const;
/** The wet stones that a light in the hand is thrown back by: one in so many units, how rare they are, and which are two dots wide. */
const STONES = { wide: 5, deep: 4, few: .58, large: .74 } as const;
/** The iron of a post that he can hold on to: how high it is, and how often it gleams while the sea draws its breath. */
const HOLD = { up: 30, every: 44 } as const;
const px = (v: number) => Math.round(v * FINE) / FINE;
/** Fire makes everything it falls on warm, in flat steps. */
const warmed = new Map<string, HTMLCanvasElement>();
function warmth(rx: number, ry: number) {
  const key = rx + ',' + ry, had = warmed.get(key); if (had) return had; const m = document.createElement('canvas'); m.width = rx * 2; m.height = ry * 2; const g = m.getContext('2d')!, d = g.createImageData(m.width, m.height);
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) { const far = Math.hypot((x + .5 - rx) / rx, (y + .5 - ry) / ry), v = Math.max(0, 1 - far) * 1.7 * 5, a = Math.min(5, Math.floor(v) + (v % 1 > cut(x, y) ? 1 : 0)) / 5; if (a <= 0) continue; const i = (y * m.width + x) * 4; d.data[i] = 255; d.data[i + 1] = 255 - 66 * a; d.data[i + 2] = 255 - 142 * a; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); if (warmed.size > 60) warmed.clear(); warmed.set(key, m); return m;
}

/** The night over the stones before anybody has a light, with the pale strip at the edge of the sea already taken out of it: that never moves, so it is made once. */
const dark = () => { const m = document.createElement('canvas'); m.width = W; m.height = H; const g = m.getContext('2d')!; g.fillStyle = '#04070f'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; for (const [x, a] of [[40, .5], [260, .55], [480, .6], [640, .55]]) open(g, x, 112, 220, a, 78); return m; };

export class Causeway implements Look {
  private still?: HTMLCanvasElement;
  private fogs: HTMLCanvasElement[] = []; private thick: HTMLCanvasElement[] = []; private stood = 0; private laid = false; private held = false; private swing = 0; private last = 0;
  private embers: { x: number; y: number; vx: number; vy: number; t: number; long: number }[] = []; private spray: { x: number; y: number; vx: number; vy: number; t: number; big: boolean }[] = [];
  constructor(private v: View) {}
  fresh() { this.embers = []; this.spray = []; this.swing = 0; }
  private rules(w: World) { return w.stretch as Rules; }
  private piece(name: string, x: number, y: number, flip = false) {
    const f = this.v.box('causeway', name), c = this.v.g; if (!f) return; c.imageSmoothingEnabled = false; const w = f[2] / FINE, h = f[3] / FINE; if (x + w < -4 || x - w > W + 4) return;
    if (!flip) { c.drawImage(this.v.img.causeway, f[0], f[1], f[2], f[3], px(x - f[4] / FINE), px(y - f[5] / FINE), w, h); return; } c.save(); c.translate(px(x), px(y)); c.scale(-1, 1); c.drawImage(this.v.img.causeway, f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, w, h); c.restore();
  }
  private get time() { return this.v.time; }

  tick(w: World) {
    const r = this.rules(w), h = w.hero, v = h.x - this.last; this.last = h.x; this.swing += (Math.max(-3, Math.min(3, -v * 1.5)) - this.swing) * .12;
    for (const e of this.embers) { e.t++; e.x += e.vx + Math.sin((e.t + e.long) * .13) * .2; e.y += e.vy; e.vy *= .985; } this.embers = this.embers.filter(e => e.t < e.long);
    const l = r.light(w); if (l && this.time % 11 === 0) this.ember(l.x, TOP + l.z - (r.hand ? 20 : 12), 1);
const t = r.tide, crest = t === null ? 0 : t < 0 ? LINE - 90 : TOP - 90 + t * 4.4; for (const d of this.spray) { d.t++; d.x += d.vx; d.y += d.vy; d.vy += .09; } this.spray = this.spray.filter(d => d.t < 60 && d.y < H);
    if (t !== null && t > -70 && t < TIDE.runs) for (let q = 0; q < (t > -8 ? 9 : 4); q++) this.spray.push({ x: w.cam + Math.random() * W, y: crest + Math.random() * 40, vx: (Math.random() - .5) * 1.6, vy: -1 - Math.random() * (t > -8 ? 2.6 : 1.5), t: 0, big: Math.random() < .3 });
  }
  private ember(x: number, y: number, n: number) { for (let i = 0; i < n; i++) this.embers.push({ x: x + (Math.random() - .5) * 8, y: y - Math.random() * 6, vx: (Math.random() - .5) * (n > 4 ? 1.8 : .3), vy: -.35 - Math.random() * (n > 4 ? 1.9 : .5), t: 0, long: 34 + Math.random() * 44 }); }
  react(b: Beat) { if (b.k === 'own' && b.what === 'lit') { this.ember(b.x + FIRE.x, TOP + b.z + FIRE.y, 34); this.v.flares.add('flame', b.x + FIRE.x, TOP + b.z + FIRE.y + 6, 3, 'amber'); } }

  /* ---------- behind the stones ---------- */
  /** The lamps that he has lit, and the light in his hand: whoever comes near them is bright on that side. */
  hung(w: World) { const r = this.rules(w), at = (x: number, power: number, reach: number) => ({ x: x - w.cam - this.v.pan, color: '#ffa04e', reach, power, fire: true }); return [...CAUSE.posts.flatMap((x, n) => r.since[n] >= 0 ? [at(x + FIRE.x, 1, 170)] : []), ...(r.hand ? [at(w.hero.x + w.hero.face * 30, .4 + r.glow * .5, 110)] : [])]; }
  far(w: World, pan: number) {
    const r = this.rules(w), c = this.v.g; this.stood = 0; this.laid = this.held = false; if (!this.fogs.length) this.fogs = [haze([0x6a, 0x78, 0x90], 64, 3), haze([0x56, 0x64, 0x7c], 52, 8), haze([0x7c, 0x8a, 0xa2], 46, 5)];
    // the prison comes out of the fog a little nearer than it went into it
    const n = r.lit, t = r.since[n], turn = n && t < 70 ? t / 70 : 1, at = turn < .5 ? n - 1 : n, seen = Math.round((turn < .5 ? 1 - turn * 2 : turn * 2 - 1) * 6) / 6, [x, y] = NEARER[at]; c.globalAlpha = seen; this.piece('gaol' + at, x + pan, y); c.globalAlpha = 1;
    drift(c, this.fogs[1], this.time * .16 + w.cam * .3, 92, .8); drift(c, this.fogs[0], -this.time * .1 + w.cam * .42, 112, .7);
    this.wall(w, r);
  }
  /** The sea stands up behind the stones. */
  private wall(w: World, r: Rules) {
    const t = r.tide; if (t === null || t >= 0) return; const c = this.v.g, up = Math.max(0, (t + TIDE.breath * .76) / (TIDE.breath * .76)), high = up * up * (3 - 2 * up) * 144;
    c.save(); c.beginPath(); c.rect(-10, 0, W + 20, LINE + 8); c.clip(); this.crest(w, LINE + 8 - high, 150); c.restore();
  }
  /** The wave itself, as painted, from its top at `y`; of a lower one there is less to see between the crest and the foam at its foot. */
  private crest(w: World, y: number, tall: number) {
    const im = this.v.img['causeway-wave'], c = this.v.g, k = (this.time >> 3) % 2 * 300, at = ((Math.round((w.cam + this.time * .7) * FINE) / FINE % W) + W) % W, foot = 15; if (!im) return; c.imageSmoothingEnabled = false; y = px(y); tall = px(tall);
    for (const x of [-at, W - at]) { c.drawImage(im, 0, k, 1280, (tall - foot) * FINE, x, y, W, tall - foot); c.drawImage(im, 0, k + (150 - foot) * FINE, 1280, foot * FINE, x, y + tall - foot, W, foot); }
  }

  /** All of them at once, one behind the other, from where he stands to where he comes from. Each is a little further off than the one before, and the last is the lantern before his village. */
  private row(at: number) {
    const c = this.v.g, i = this.v.ink, im = this.v.img['causeway-back'], hot = [i.color('#ffd98a'), i.color('#d98a35'), i.color('#8a4a1c'), i.color('#4a2a1a')]; if (im) { c.imageSmoothingEnabled = false; c.drawImage(im, 0, 0, W, H); } const wet = [i.color('#8fa3bc'), i.color('#c9d8e8')];
    for (let q = 0; q < 260; q++) { const y = 164 + (q * 97 % 191), x = q * 151 % W, b = grain(q * 2.3, this.time * .03 + q); if (b > .66 && x < 175 + (y - 159) * 2.35) for (let d = 0; d < 1 + (y - 160) / 60; d++) i.dot(x + d + Math.sin(this.time * .02 + q) * 2, y, wet[b > .76 ? 1 : 0]); }
    [1, .6, .38, .24, .15, .09].forEach((k, n) => {
      const t = at - BACK.fires[n]; if (t < 0) return; const x = 167 + 305 * k, y = 159 + 121 * k, on = Math.min(1, Math.ceil(t / 5) / 6), flick = (this.time + n * 7) % 11 < 6 ? 1 : .93, fx = x + FIRE.x * k, fy = y + FIRE.y * k, r = (24 + 84 * k + (n === 5 ? 10 : 0)) * flick; c.globalAlpha = on; this.piece(n ? 'row' + n : 'lit', x, y); if (!n) this.piece('fire' + (this.time >> 2) % 3, x, y); c.globalAlpha = 1;
      cast(c, 'fire', fx, fy, r * on, r * .8 * on, t < 14 ? .95 : .62); cast(c, 'warm', fx, fy, 6 + 15 * k, 6 + 15 * k, .9 * on); this.shines(fx - 3 * k, y + 3 + 4 * k, Math.round(7 + 34 * k), hot, on * (.35 + .75 * k));
    }); i.flush(c);
  }

  /* ---------- on the stones ---------- */
  /** The wall of the prison, where the stones end. */
  behind(w: World) { if (this.rules(w).seen(w) === null) this.piece('gate', CAUSE.wide - 152 - w.cam, LINE + 3); }
  under(w: World) {
    const r = this.rules(w), i = this.v.ink, c = this.v.g, t = r.tide, seen = r.seen(w); if (seen !== null) { this.row(seen); return; } const hot = [i.color('#ffd98a'), i.color('#d98a35'), i.color('#8a4a1c'), i.color('#4a2a1a')];
    c.globalCompositeOperation = 'multiply'; const warm = (x: number, y: number, rx: number, ry: number) => { rx = Math.max(10, Math.round(rx / 10) * 10); ry = Math.max(10, Math.round(ry / 10) * 10); c.drawImage(warmth(rx, ry), px(x) - rx, px(y) - ry); }; CAUSE.posts.forEach((x, n) => { const s = r.since[n], sx = x + FIRE.x - w.cam; if (s >= 0 && sx > -170 && sx < W + 170) warm(sx, TOP + CAUSE.foot - 26, 150 * Math.min(1, (s + 4) / 30), 112 * Math.min(1, (s + 4) / 30)); }); const l = r.light(w); if (l) warm(l.x - w.cam, TOP + l.z - 14, l.r * 1.16, l.r * .86); c.globalCompositeOperation = 'source-over';
    CAUSE.posts.forEach((x, n) => {
      const s = r.since[n], sx = x - w.cam; if (sx < -90 || sx > W + 90) return; if (s >= 0) { const k = Math.min(1, s / 26); cast(c, 'fire', sx, TOP + CAUSE.foot + 8, 96 * k, 30 * k, .5); this.shines(sx + FIRE.x, TOP + CAUSE.foot + 3, 34, hot, k); }
    });
    if (l && w.foes().length) this.wet(l, w.cam);
    if (l) { const f = this.time % 9 < 5 ? 1 : .94; cast(c, 'fire', l.x - w.cam, TOP + l.z + 1, l.r * .7 * f, l.r * .24 * f, .62); this.shines(l.x - w.cam, TOP + l.z + 3, 16, hot, .4 + r.glow * .6); }
    // foam licks over the edge
    const pale = i.color('#93a4b8'), mid = i.color('#4c5d78'), full = t === null ? 0 : t < 0 ? -Math.min(1, (t + TIDE.breath) / 50) * 5 : 0; for (let x = 0; x < W; x += 1) { const e = LINE + 2 + full + (grain((x + w.cam) * .05, this.time * .011) - .3) * 12 + Math.sin(this.time * .024 + (x + w.cam) * .013) * 2; if (grain((x + w.cam) * .4, this.time * .03) > .42) i.dot(x, e, pale); if (grain((x + w.cam) * .3 + 9, this.time * .02) > .5) i.dot(x, e + 2, mid); }
  }
  /** A light on wet stones: a broken stair of dots that never stands still. */
  private shines(x: number, y: number, n: number, hot: number[], k: number) { const i = this.v.ink; for (let q = 0; q < n; q++) { const u = q / n, yy = y + q * 2, wide = (2.5 + 5 * (1 - u)) * k, go = (grain(q * 1.7, this.time * .05) - .5) * 5; if (grain(q * 3.1, this.time * .08 + 4) < u * .8 || yy > H - 26) continue; for (let d = -wide; d <= wide; d += 1) if (grain(d * .8 + q * 5, this.time * .06) > .34 + u * .3) i.dot(x + go + d, yy, hot[Math.min(3, Math.floor(u * 3 + Math.abs(d) / wide * 1.4))]); } }
/** As far as the light in his hand reaches the wet stones shine, and not one beyond it: whoever is afraid of it stays out there. */
  private wet(l: { x: number; z: number; r: number }, cam: number) {
    const i = this.v.ink, hot = [i.color('#ffd98a'), i.color('#d98a35'), i.color('#a8622a'), i.color('#7c421c')];
    for (let a = Math.floor((l.x - l.r) / STONES.wide); a * STONES.wide < l.x + l.r; a++) for (let b = 0; b * STONES.deep < 80; b++) {
      const g = grain(a * 3.17, b * 7.31); if (g < STONES.few) continue; const x = a * STONES.wide + grain(b * 5.3, a * 1.9) * STONES.wide, z = b * STONES.deep + grain(a * 2.7, b * 9.1) * STONES.deep, far = Math.hypot(x - l.x, (z - l.z) * 1.5) / l.r; if (far > 1) continue;
      const on = hot[Math.min(3, Math.floor(far * 2.6 + grain(this.time * .05, a + b * 3.3) * 1.5))], y = TOP + z; i.dot(x - cam, y, on); if (g > STONES.large) i.dot(x - cam + 1, y, on);
    }
  }
  /** What stands in the street, one after the other from the back to the front: the lamps, the light on the stones, the light in his hand. */
  upto(w: World, z: number) {
    const r = this.rules(w), c = this.v.g, d = r.down, h = w.hero;
    if (!this.stood && z > CAUSE.foot && r.seen(w) === null) { this.stood = 1; CAUSE.posts.forEach((x, n) => { const sx = x - w.cam, s = r.since[n], y = TOP + CAUSE.foot + 2; if (sx < -60 || sx > W + 60) return; this.piece(s >= 0 ? 'lit' : 'post', sx, y); if (s >= 0) { const f = 'fire' + (this.time + n * 7 >> 2) % 3; this.piece(f, sx, y); cast(c, 'warm', sx + FIRE.x, y + FIRE.y, s < 14 ? 40 : 22, s < 14 ? 40 : 22, .9); } }); }
    if (d && !this.laid && z > d.z) { this.laid = true; const f = this.flame(r); this.piece(f, d.x - w.cam, TOP + d.z - 31); cast(c, 'warm', d.x - w.cam, TOP + d.z - 9, 15, 15, .8); }
    if (r.hand && !this.held && z > h.z) { this.held = true; const [x, y] = this.palm(w); this.piece(this.flame(r), x, y); cast(c, 'warm', x + this.swing * .5, y + 22, 15, 15, .5 + r.glow * .4); }
    if (r.out && r.out.t < 40 && z > r.out.z && z < 900 !== (r.out.z > h.z)) { /* only smoke is left: over() */ }
  }
  private flame(r: Rules) { return r.glow < .3 && this.time % 8 < 4 ? 'hand2' : 'hand' + (this.time >> 3) % 3; }
  private palm(w: World): [number, number] { const h = w.hero, [x, y] = hand(this.v.shows(h, w)); return [h.x + h.face * x - w.cam + this.swing * .4, TOP + h.z - h.y - y]; }

  /* ---------- in front of everybody ---------- */
  over(w: World) {
    const r = this.rules(w), c = this.v.g, i = this.v.ink, t = r.tide, hot = [i.color('#fff0c0'), i.color('#ffb340'), i.color('#e2621e'), i.color('#7a2414')];
    for (const e of this.embers) i.dot(e.x - w.cam, e.y, hot[Math.min(3, Math.floor(e.t / e.long * 4))]);
    if (r.out && r.out.t < 46) { const o = r.out, g = [i.color('#7a83a2'), i.color('#50587a'), i.color('#343a58')]; for (let q = 0; q < 9; q++) { const y = o.y + o.t * .7 + q * 3; if (q * 5 < o.t + 6) i.dot(o.x - w.cam + Math.sin(q * .9 + o.t * .12) * (1 + q * .4), TOP + o.z - y, g[Math.min(2, Math.floor(o.t / 16))]); } }
    i.flush(c); if (t !== null && t >= 0) this.runs(w, t); const wet = [i.color('#eef3f6'), i.color('#a9bbce'), i.color('#5f7592')]; for (const d of this.spray) { const o = wet[Math.min(2, Math.floor(d.t / 20))]; i.dot(d.x - w.cam, d.y, o); if (d.big) { i.dot(d.x - w.cam + .5, d.y, o); i.dot(d.x - w.cam, d.y + .5, o); i.dot(d.x - w.cam + .5, d.y + .5, o); } } if (r.seen(w) === null) this.front(w); else i.flush(c);
    if (t !== null && t < 0 && t > -TIDE.breath + 20) CAUSE.posts.forEach((x, n) => { const sx = x - w.cam, u = (this.time + n * 9) % HOLD.every / HOLD.every * 8; if (u < 6 && sx > -20 && sx < W + 20) this.v.flares.put(c, 'glint', u, sx, TOP + CAUSE.foot - HOLD.up, 3, 'iron'); }); // what holds gleams, as it does everywhere: hold on to it
    drift(c, this.fogs[2], this.time * .3 + w.cam * 1.2, H - 44, .55);
  }
  /** Black water in front of the stones. */
  private front(w: World) {
    const i = this.v.ink, pale = i.color('#7f90a8'), mid = i.color('#3c4a62'); for (let x = 0; x < W; x += 1) { const u = x + w.cam * 1.05, e = H - 9 + (grain(u * .045, this.time * .013 + 40) - .5) * 9; if (grain(u * .35, this.time * .03 + 7) > .5) i.dot(x, e, pale); if (grain(u * .3 + 5, this.time * .02) > .56) i.dot(x, e + 3, mid); } i.flush(this.v.g);
  }
  /** It falls over them, from behind to the front, and runs off again. */
  private runs(w: World, t: number) {
    const c = this.v.g, i = this.v.ink, run = t < TIDE.runs, front = Math.min(H + 30, TOP - 10 + Math.min(t, TIDE.runs) * 3), off = run ? 0 : (t - TIDE.runs) / TIDE.off, from = LINE - 4 + off * off * 64, tones = [i.color('#3a4a66'), i.color('#141d30'), i.color('#6f819c'), i.color('#dfe8ee')], cam = Math.round(w.cam), thin = .05 * (1 - off);
    // a sheet of black water, thinner and thinner, and the foam on it in threads
    for (let y = Math.floor(from); y < Math.min(H, front); y++) for (let x = -(cam & 1); x < W; x += 2) {
      const u = x + cam, g = grain(u * .026 + this.time * .018, y * .13 - this.time * .05), e = Math.abs(g - .5), torn = e < thin ? grain(u * .11 - this.time * .02, y * .5) : 0;
      const tone = torn > .52 && e < thin * .4 ? tones[3] : torn > .46 ? tones[2] : grain(u * .045, y * .21) < .74 - off * .8 ? tones[g > .58 ? 0 : 1] : null; if (tone !== null) { i.dot(x, y, tone); i.dot(x + 1, y, tone); }
    }
    i.flush(c); if (run) { const tall = 148 - Math.min(1, t / TIDE.runs) * 74; this.crest(w, front + 4 - tall, tall); }
  }

  /* ---------- how dark it is ---------- */
  light(w: World) {
    const r = this.rules(w), g = this.v.veil, c = this.v.g, h = w.hero; if (r.seen(w) !== null) { const l = r.light(w); if (l) cast(c, 'fire', l.x - w.cam, TOP + l.z - 14, 60, 44, .4); this.closes(r.fog(w)); return; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'copy'; g.drawImage(this.still ??= dark(), 0, 0); g.globalCompositeOperation = 'destination-out'; const f = this.time % 10 < 5 ? 1 : .96;
    CAUSE.posts.forEach((x, n) => { const s = r.since[n]; if (s >= 0) { const k = Math.min(1, (s + 4) / 30); open(g, x + FIRE.x - w.cam, TOP + CAUSE.foot - 34, 150 * k * f, 1, 118 * k * f); } });
    const l = r.light(w); if (l) open(g, l.x - w.cam, TOP + l.z - 20, l.r * 1.25 * f, 1, l.r * .98 * f); open(g, h.x - w.cam, TOP + h.z - h.y - 24, 60, .9); for (const a of w.foes()) if (a.x > w.cam - 40 && a.x < w.cam + W + 40) open(g, a.x - w.cam, TOP + a.z - a.y - 22, 50, .92); open(g, 475 + this.v.pan, 40, 150, .8, 90); const [sx, sy] = NEARER[r.lit]; open(g, sx + this.v.pan, sy - 24 - r.lit * 9, 70 + r.lit * 22, .7, 40 + r.lit * 16);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; c.globalAlpha = r.looks ? .36 : .4; c.drawImage(g.canvas, 0, 0); c.globalAlpha = 1;
    CAUSE.posts.forEach((x, n) => { const s = r.since[n], sx = x + FIRE.x - w.cam; if (s >= 0) cast(c, 'fire', sx, TOP + CAUSE.foot + FIRE.y + 4, 90 * f, 74 * f, s < 20 ? .9 : .5); }); if (l) { cast(c, 'fire', l.x - w.cam, TOP + l.z - 14, l.r * .9 * f, l.r * .66 * f, .32 + r.glow * .18); }
    this.closes(r.fog(w));
  }
  /** The fog closes: flat banks of it that grow until they meet. */
  private closes(k: number) {
    const c = this.v.g, n = Math.round(k * 16); if (n <= 0) return; let m = this.thick[n];
    if (!m) {
      m = this.thick[n] = document.createElement('canvas'); m.width = W; m.height = H; const g = m.getContext('2d')!;
      for (const [far, tone] of [[0, '#4a566b'], [.14, '#5b687e']] as const) { g.fillStyle = tone; for (let y = 0; y < H; y++) for (let x = 0, from = -1; x <= W; x++) { const in_ = x < W && grain(x * .013, y * .041) * .7 + grain(x * .045 + 9, y * .13) * .3 < n / 16 * 1.16 - far; if (in_ && from < 0) from = x; else if (!in_ && from >= 0) { g.fillRect(from, y, x - from, 1); from = -1; } } }
    }
    c.imageSmoothingEnabled = false; c.drawImage(m, 0, 0, W, H);
  }
  signs(w: World) {
    const r = this.rules(w), t = r.tide; if (w.scene || r.looks || r.done || w.hero.hp <= 0) return null; if (t !== null && t < TIDE.runs && r.at(w) >= 0) return { keys: ['shield'], now: t > -46, how: 'hold' as const };
    if (t !== null && t < TIDE.runs) { if (t > 0 || r.held > 2) return null; const h = w.hero, x = CAUSE.posts.reduce((b, q) => Math.abs(q - h.x) < Math.abs(b - h.x) ? q : b, 9e9); return { keys: [Math.abs(x - h.x) < CAUSE.near ? 'up' : x > h.x ? 'on' : 'off'], now: t > -90, sign: 'i_shield' }; } // to the nearest lamp
    if (r.hand) { if (r.dark(w)) return { keys: ['blade'], now: true, sign: 'i_flame' }; return r.set < 2 && r.glow < .78 ? { keys: ['blade'], now: r.glow < .5, sign: 'i_down' } : null; }
    const from = r.takes(w); return from && (from === 'stones' || !r.down) ? { keys: ['blade'], sign: 'i_flame' } : null;
  }
}
