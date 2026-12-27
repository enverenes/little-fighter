// The smith's tower, as the boy goes through it alone. What it looks like. The rules are in sluice.ts.
// Everything here is big, and he is small. It glows on the left, and it is wet on the right. What crosses the street leans, and whoever stands behind it is covered by it.
import { flat, across, DROP, EARS, FIRES, LAST, LEAN, MOUTHS, NEEDS, PULLS, REACH, WAY, type Sluice as Rules } from './sluice';
import { open, shed } from './glow';
import { FINE, grain, patch } from './ink';
import type { Look } from './stretch';
import type { View } from './view';
import { STREET, type Beat, type World } from './world';

const W = 640, H = 360, TOP = STREET.top, LINE = 240, SLICES = 8, px = (n: number) => Math.round(n * FINE) / FINE;
const AMBER = ['#fff0b4', '#ffb340', '#e2621e', '#8c3a1c'] as const, FOAM = ['#f4fffb', '#b9e2dc', '#69aeb2', '#2f7583', '#18495a'] as const, IRON = ['#b3a295', '#4b4650', '#1b1a22', '#0b0a10'] as const, RIM = '#e9b071';
/** Where the sluice sits in the wall, how high its lock is, and the cracks it leaks from. */
const GATE = { x: 872, foot: 236, high: 170 } as const, CRACKS = [[-31, 121, -1], [22, 160, 1], [-6, 98, 1], [44, 128, 1], [-46, 170, -1], [8, 188, -1], [-18, 146, -1], [33, 92, 1], [-40, 100, -1], [50, 182, 1]] as const;
const ALONG = [WAY.bars, WAY.door, WAY.shutter, WAY.grate] as const;
const board = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export class Leak implements Look {
  private night = board(W, H); private drawn = 0; private splints: { x: number; y: number; vx: number; vy: number; g: number; t: number; n: number }[] = [];
  constructor(private v: View) {}
  fresh() { this.drawn = 0; this.splints = []; }
  private rules(w: World) { return w.stretch as Rules; }
  private put(name: string, x: number, y: number, cut = 0, long = 1e4) { const f = this.v.frames.sluice?.[name], c = this.v.g; if (!f || x < -460 || x > W + 460) return; const h = Math.min(f[3] - cut * FINE, long * FINE); if (h > 0) c.drawImage(this.v.img.sluice, f[0], f[1] + cut * FINE, f[2], h, px(x) - f[4] / FINE, px(y) - f[5] / FINE + cut, f[2] / FINE, h / FINE); }
  /** One of the upright strips of something that crosses the street. */
  private strip(name: string, i: number, x: number, y: number, cut = 0) { const f = this.v.frames.sluice?.[name], c = this.v.g; if (!f) return; const n = f[2] / SLICES, top = i * n / f[2] * 148, h = f[3] - cut * FINE - top; if (h > 0) c.drawImage(this.v.img.sluice, f[0] + i * n, f[1] + top + cut * FINE, n, h, px(x) + i * n / FINE, px(y) + top / FINE, n / FINE, h / FINE); }
  private chain(x: number, from: number, to: number, run: number) { const f = this.v.frames.sluice?.chain, c = this.v.g; if (!f || x < -12 || x > W + 12) return; const link = 18.5, off = ((run % link) + link) % link; let y = from, skip = link - off; if (skip >= link) skip = 0; while (y < to) { const h = Math.min(link * 2 - skip, to - y); c.drawImage(this.v.img.sluice, f[0], f[1] + Math.round(skip * FINE), f[2], Math.round(h * FINE), px(x) - f[4] / FINE, px(y), f[2] / FINE, px(h)); y += h; skip = 0; } }

  /** A thin chain, link by link. */
  private thin(x: number, from: number, to: number, run: number) { if (x < -6 || x > W + 6) return; const c = this.v.g, off = ((run % 6) + 6) % 6; x = px(x); for (let y = from - 6 + off; y < to; y += 6) { const a = Math.max(from, y), b = Math.min(to, y + 4), a1 = Math.max(from, y + 4), b1 = Math.min(to, y + 6); if (b > a) { c.fillStyle = '#0a0a10'; c.fillRect(x - 2, px(a), 4, px(b - a)); c.fillStyle = '#4b4650'; c.fillRect(x - 1, px(a), 1, px(b - a)); c.fillStyle = '#2f2d36'; c.fillRect(x, px(a), 1, px(b - a)); } if (b1 > a1) { c.fillStyle = '#0a0a10'; c.fillRect(x - 1, px(a1), 2, px(b1 - a1)); c.fillStyle = '#8d7d74'; c.fillRect(x - 1, px(a1), 1, px(b1 - a1)); } } }

  /* ---------- in the wall ---------- */
  far(w: World, pan: number) {
    const s = this.rules(w), c = this.v.g, t = this.v.time, n = s.end;
    this.sluice(s, GATE.x + pan);
    FIRES.forEach(([fx, y], i) => {
      const x = fx + pan; if (x < -60 || x > W + 60) return; const out = s.out > i, since = n - LAST.first - i * LAST.each; this.thin(x - 9, 0, y - 1, 0); this.thin(x + 9, 0, y - 1, 3);
      if (!out) { shed(c, 'fire', x, y - 14, 74, 62, .5 + .16 * Math.round(grain(t * .11, i) * 2) / 2); this.put('fire' + (Math.floor(t / 6) + i * 2) % 6, x, y + 2); }
      this.put('bowl', x, y); if (out) { c.fillStyle = 'rgba(4,7,14,.55)'; c.fillRect(px(x) - 12, y + 3, 24, 12); }
      if (out && since < 150) for (let k = 0; k < 26; k++) { const a = since - k * 2.4; if (a < 0 || a > 74) continue; const r = Math.max(1, Math.round(5 - a / 16)), sx = px(x + (grain(k, i) - .5) * (14 + a * .5)), sy = px(y - 4 - a * (.7 + grain(k, 5) * .5)); c.fillStyle = a < 14 ? '#cfd8d4' : a < 36 ? '#7f8c92' : '#3c4a55'; const e = r >> 1; patch(c, sx - r, sy - e, r * 2, r); patch(c, sx - e, sy - r, r, r * 2); }
    });
    for (const [x, part] of MOUTHS) if (part) this.mouth(x - w.cam, s, x);
  }
  /** The spout a gutter ends in, under the roof. It glows before it runs over. */
  private mouth(x: number, s: Rules, at: number) {
    if (x < -40 || x > W + 40) return; const c = this.v.g, d = s.drops.find(q => q.x === at && q.t < DROP.warns + DROP.falls), k = d ? Math.min(1, d.t / DROP.warns) : 0; for (let v = 0; v < 22; v++) { const e = Math.round(20 - v * .5) + (v % 11 < 2 ? 1 : 0); c.fillStyle = IRON[3]; c.fillRect(px(x) - e - 1, v, e * 2 + 2, 1); c.fillStyle = v % 11 < 1 ? IRON[0] : v % 11 < 2 ? IRON[1] : IRON[2]; c.fillRect(px(x) - e, v, e * 2, 1); c.fillStyle = IRON[1]; c.fillRect(px(x) - e, v, 3, 1); c.fillStyle = IRON[3]; c.fillRect(px(x) + e - 6, v, 6, 1); } c.fillStyle = k > .7 ? AMBER[0] : k > .3 ? AMBER[1] : k > 0 ? AMBER[2] : AMBER[3]; c.fillRect(px(x) - 7, 21, 14, 1 + Math.round(k * 5)); if (k > 0) { shed(c, 'fire', x, 26, 30 + Math.round(k * 4) * 10, 30 + Math.round(k * 4) * 8, .4 + k * .5); const long = Math.round(k * 9); c.fillRect(px(x) - 2, 24, 4, long); c.fillStyle = AMBER[0]; c.fillRect(px(x) - 1, 24, 2, long - 1); }
  }
  private sluice(s: Rules, x: number) {
    if (x < -150 || x > W + 150) return; const c = this.v.g, t = this.v.time, n = s.end, up = n < LAST.opens ? 0 : n < LAST.breaks ? (n - LAST.opens) / (LAST.breaks - LAST.opens) * 9 : Math.min(150, 9 + (n - LAST.breaks) ** 2 * .7), shake = n >= 0 && n < LAST.breaks || s.down > .5 && n < 0 ? (t % 4 < 2 ? .5 : 0) : 0, foot = GATE.foot - up;
    c.fillStyle = '#04090f'; c.fillRect(px(x) - 57, 62, 114, LINE - 62); const cut = Math.max(0, 52 - (foot - GATE.high)); this.put('lock', x + shake, foot, cut);
    if (n >= LAST.opens) { const k = Math.floor(t / 4) % 8, long = n < LAST.breaks ? up + 2 : Math.min(LINE - foot + 4, 24 + (n - LAST.breaks) * 9); this.put('fall' + k, x, foot, 0, long); }
    const many = n >= LAST.breaks ? 0 : n >= 0 ? CRACKS.length : 1 + Math.round(s.down * 7); for (let i = 0; i < many; i++) { const [dx, y, d] = CRACKS[i], strong = .7 + s.down * .9 + (n >= 0 ? .5 : 0), x0 = x + dx; for (let q = 0; q < 34; q++) { const a = q + ((t + i * 7) % 3) / 3, jx = x0 + d * a * strong * .85, jy = y - a * .5 * strong + a * a * .052; if (jy > LINE + 1) break; if (grain(q + Math.floor(t / 2), i) < .16) continue; c.fillStyle = FOAM[q < 4 ? 0 : (q + (t >> 1)) % 4 === 0 ? 0 : q % 3 ? 2 : 1]; patch(c, jx, jy, q < 5 ? 3 : q < 14 ? 2 : 1, q > 14 ? 4 : 2); } c.fillStyle = FOAM[0]; c.fillRect(px(x0) - 1, y - 1, 2, 2); }
    this.put('arch', x, LINE); shed(c, 'cold', x, 170, 105, 105, .3 + s.down * .25 + (n >= LAST.breaks ? .35 : 0));
    if (n >= LAST.breaks) { this.put('foam' + Math.floor(t / 4) % 8, x, LINE + 8); }
  }

  /* ---------- on the ground ---------- */
  under(w: World) {
    const s = this.rules(w), c = this.v.g, cam = w.cam, t = this.v.time; this.drawn = 0;
    const rx = WAY.run[0] - cam; if (rx > -120 && rx < W + 20) { shed(c, 'fire', rx + 46, TOP + 34, 120, 60, .62); this.put('run' + Math.floor(t / 8) % 6, rx, TOP); for (let i = 0; i < 9; i++) { const k = ((t * .6 + i * 37) % 90) / 90, z = grain(i, 3) * 74; c.fillStyle = AMBER[k < .3 ? 0 : k < .7 ? 1 : 2]; c.fillRect(px(rx + 18 + z / 74 * LEAN + (grain(i, 9) - .5) * 26 + Math.sin(k * 8 + i) * 3), Math.round(TOP + z - 4 - k * 46), 1, 1); } }
    this.board(w, 'plate', 'edge', WAY.plate, s.bigs.some(b => b.s !== 'lies' && b.a.hp > 0 && flat(b.a) > WAY.plate[0] - 6 && flat(b.a) < WAY.plate[1] + 6) ? 0 : s.lightly ? 3 : 5, s.moves && !s.lightly);
    this.board(w, 'deck', 'lip', WAY.scale, Math.round((1 - s.down) * 8), s.down > .02);
    // the chain of the plate runs along the wall to its shutter, and the one of the scale goes up
    for (const x of [WAY.scale[0] + 5, WAY.scale[1] - 5]) this.chain(x - cam, -2, TOP - Math.round((1 - s.down) * 8), -s.down * 60);
    const gx = (WAY.scale[0] + WAY.scale[1]) / 2 - cam; if (gx > -90 && gx < W + 90) { const y = 92 + Math.round(s.down * 10); c.fillStyle = IRON[3]; c.fillRect(px(gx) - 67, y - 1, 134, 13); c.fillStyle = IRON[2]; c.fillRect(px(gx) - 66, y, 132, 11); c.fillStyle = IRON[1]; c.fillRect(px(gx) - 66, y, 132, 1); for (let i = 0; i < NEEDS; i++) { const on = s.load > i && s.end < LAST.breaks, x = px(gx) - 48 + i * 24; c.fillStyle = IRON[3]; c.fillRect(x - 4, y + 2, 8, 8); c.fillStyle = on ? AMBER[1] : '#2a2024'; c.fillRect(x - 3, y + 3, 6, 6); if (on) { c.fillStyle = AMBER[0]; c.fillRect(x - 2, y + 4, 3, 3); shed(c, 'fire', x, y + 5, 18, 16, .7); } } }
    // where something hot will fall, and where it burns
    for (const d of s.drops) { const x = d.x - cam, y = TOP + d.z, land = DROP.warns + DROP.falls; if (x < -40 || x > W + 40) continue; if (d.t < land) { const k = d.t / land, r = Math.round(DROP.wide * (1.5 - k * .5)); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + t * .02; if ((i + (t >> 3)) % 4 === 3) continue; c.fillStyle = '#12060a'; patch(c, x + Math.cos(a) * r - 1, Math.round(y + Math.sin(a) * r * .45), 3, 2); c.fillStyle = AMBER[k > .6 && t % 8 < 4 ? 0 : k > .3 ? 1 : 2]; patch(c, x + Math.cos(a) * r - 1, Math.round(y + Math.sin(a) * r * .45), 2, 1); } if (k > .4) shed(c, 'fire', x, y, 26, 12, k * .5); } else { const k = (d.t - land) / DROP.burns; shed(c, 'fire', x, y - 2, 40, 20, .8 * (1 - k)); for (let v = -5; v <= 5; v++) { const e = Math.round(DROP.wide * (1 - k * .35) * Math.sqrt(1 - v * v / 30)); c.fillStyle = AMBER[Math.min(3, Math.floor(k * 3) + (Math.abs(v) > 3 ? 1 : 0) + (k > .3 && (v + (t >> 3)) % 3 === 0 ? 1 : 0))]; c.fillRect(px(x) - e, Math.round(y) + v, e * 2, 1); } } }
    if (s.end >= LAST.breaks) this.sea(w, s);
  }
  /** A board in the ground: the hole under it, the board, and its front edge, as far as it stands out. */
  private board(w: World, name: string, edge: string, at: readonly [number, number], out: number, moves: boolean) {
    const c = this.v.g, x = at[0] - w.cam, wide = at[1] - at[0]; if (x < -260 || x > W + 20) return; c.fillStyle = '#050406'; for (let z = 0; z < 74; z++) c.fillRect(px(x + z / 74 * LEAN) - 2, TOP + z, wide + 4, 1); const y = TOP - out + (moves && this.v.time % 6 < 3 ? .5 : 0); this.put(name, x, y); if (out > 0) this.put(edge, x + LEAN, y + 74, 0, out);
  }
  /** The water runs out over the street, to both sides. */
  private sea(w: World, s: Rules) {
    const c = this.v.g, t = this.v.time, n = s.end - LAST.breaks, x0 = GATE.x + this.v.pan, half = Math.min(700, 50 + n * 7); for (let z = 0; z < 122; z += 1) { const deep = 24 + n * 5, far = z > deep ? 0 : Math.min(700, Math.round(half * Math.sqrt(1 - (z / deep) ** 2) + grain(z * .3, t >> 3) * 14)); if (far <= 0) continue; const l = Math.max(-4, x0 - far), r = Math.min(W + 4, x0 + far); c.fillStyle = z % 4 === 1 ? 'rgba(13,42,58,.93)' : 'rgba(8,26,38,.93)'; c.fillRect(px(l), TOP - 22 + z, r - l, 1); c.fillStyle = FOAM[z % 3 ? 1 : 0]; if (l > 0) c.fillRect(px(l), TOP - 22 + z, 5 + grain(z, t >> 2) * 14, 1); if (r < W) c.fillRect(px(r - 6 - grain(z, 4 + (t >> 2)) * 14), TOP - 22 + z, 6 + grain(z, 4 + (t >> 2)) * 14, 1); }
    for (let i = 0; i < 180; i++) { const z = Math.floor(grain(i, 1) * 120), way = grain(i, 2) < .5 ? -1 : 1, k = ((t * (1.3 + grain(i, 3)) + grain(i, 4) * 700) % 700), x = x0 + way * k; if (k > half * Math.sqrt(Math.max(0, 1 - (z / (24 + n * 5)) ** 2)) - 6 || x < -20 || x > W + 20) continue; c.fillStyle = FOAM[k < 90 ? 1 : k < 220 ? 2 : 3]; c.fillRect(px(x), TOP - 22 + z, 5 + Math.floor(grain(i, 6) * 14) * (1 + z / 90), 1); } this.put('foam' + Math.floor(t / 4) % 8, x0, LINE + 12); shed(c, 'cold', x0, TOP + 10, 150, 60, .5);
  }

  /* ---------- what crosses the street ---------- */
  upto(w: World, z: number) {
    const s = this.rules(w), cam = w.cam; for (; this.drawn < SLICES + 1 && (this.drawn === 0 ? 0 : (this.drawn - .5) * 74 / SLICES) <= z; this.drawn++) { const i = this.drawn - 1; if (i < 0) { for (const x of ALONG) this.post(x - cam, TOP); this.ring(w, s); this.stone(w, s); continue; } this.strip('bars', i, WAY.bars - cam, TOP - 118); this.strip(s.broke >= 0 ? 'stub' : s.cracked ? 'crack' : 'door', i, WAY.door - cam, TOP - 98); const cut = Math.round(s.shut * 88); this.strip('shut', i, WAY.shutter - cam, TOP - 118, cut); this.strip('shut', i, WAY.grate - cam, TOP - 118, Math.round(s.grate * 88)); for (const x of ALONG) this.strip('beam', i, x - cam, TOP - (x === WAY.door ? 110 : 128)); }
  }
  /** The ring the grate hangs on. It hangs high for him. */
  private ring(w: World, s: Rules) {
    const x = WAY.ring - w.cam, c = this.v.g, h = w.hero; if (x < -30 || x > W + 30) return; const now = h.move === 'pull' ? Math.min(9, h.t * .5) : 0, y = TOP - 26 + s.pulls * 1.2 + now, lit = s.pulls < PULLS && this.v.time % 40 < 20; this.thin(x, 0, y - 7, s.grate * 60 + now); if (s.pulls < PULLS) shed(c, 'warm', x, y, 26, 24, lit ? .5 : .34);
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, dx = px(x + Math.cos(a) * 6), dy = px(y + Math.sin(a) * 7); c.fillStyle = '#0a0a10'; patch(c, dx - 1, Math.round(dy) - 1, 3, 3); } for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; c.fillStyle = Math.sin(a) < -.2 ? '#f2d3a0' : Math.sin(a) < .5 ? '#b3805a' : '#6b4636'; patch(c, x + Math.cos(a) * 6, y + Math.sin(a) * 7, 1, 1); }
  }
  private post(x: number, foot: number) { if (x < -40 || x > W + 40) return; this.put('post', x - 6, foot, 100); }
  private stone(w: World, s: Rules) { const x = WAY.stone - w.cam; if (x < -40 || x > W + 40) return; this.put('stone', x, TOP + 5 + 11); if (s.end >= LAST.breaks) { const t = this.v.time, c = this.v.g; for (let i = 0; i < 16; i++) { c.fillStyle = FOAM[i % 3]; patch(c, x - 28 + i * 3.6 + grain(i, t >> 2) * 3, TOP + 13 + i % 3, 4, 1); } } }

  /* ---------- in front of everybody ---------- */
  over(w: World) {
    const s = this.rules(w), v = this.v, c = v.g, cam = w.cam, t = v.time, h = w.hero;
    for (const x of ALONG) this.post(x + LEAN + 8 - cam, TOP + 78);
    // whoever stands over him mustn't hide him: he shines through
    const under = s.end < 0 && s.bigs.some(b => b.s !== 'lies' && b.a.hp > 0 && b.a.z >= h.z - 1 && Math.abs(b.a.x - h.x) < 30); if (under) { c.save(); c.globalAlpha = .6; v.sprite('boy', v.shows(h, w), h.x - cam, TOP + h.z - h.y, h.face); c.restore(); }
    if (!w.now(h).gone && (s.spared <= 0 || t % 8 < 5)) v.lined(h, v.shows(h, w), h.x - cam, TOP + h.z - h.y, s.end > LAST.first ? '#8fd0da' : under ? '#ffe3a8' : RIM);
    for (const b of this.splints) { b.t++; b.x += b.vx; b.y += b.vy; b.vy += .3; if (b.y > b.g) { b.y = b.g; b.vy *= -.3; b.vx *= .6; } if (b.t < 90) { c.fillStyle = b.n % 3 ? '#5f3a24' : '#a57443'; const flat = (b.t >> 2) + b.n; patch(c, b.x - cam, b.y, flat % 2 ? 7 : 2, flat % 2 ? 2 : 6); } } this.splints = this.splints.filter(b => b.t < 90);
    // what is falling
    for (const d of s.drops) { const x = d.x - cam, k = d.t - DROP.warns; if (k < 0 || k >= DROP.falls) continue; const to = TOP + d.z, y = 30 + (to - 30) * (k / DROP.falls) ** 1.7; shed(c, 'fire', x, y, 34, 40, .8); for (let i = 0; i < 9; i++) { c.fillStyle = AMBER[i < 2 ? 0 : i < 5 ? 1 : i < 7 ? 2 : 3]; const r = i < 2 ? 3 : i < 5 ? 2 : 1; c.fillRect(px(x) - r, px(y - i * 4), r * 2, 4); } }
    // whoever has heard it, and how long he still stands there
    for (const b of s.bigs) if (b.a.hp > 0 && b.s !== 'lies') { const x = b.a.x - cam, y = TOP + b.a.z - b.a.y - (b.a.who === 'bearer' ? 78 : 70); if (x < -20 || x > W + 20) continue; if (b.s === 'hears' || b.s === 'goes' || b.s === 'lines') { const up = b.s === 'hears' ? Math.min(3, b.t >> 2) : 3; for (let i = 0; i < up; i++) { c.fillStyle = '#071018'; patch(c, x - 6 - i * 3, Math.round(y) - i * 4 - 1, 13 + i * 6, 3); c.fillStyle = (t >> 3) % 3 === i ? FOAM[0] : FOAM[2]; patch(c, x - 5 - i * 3, Math.round(y) - i * 4, 11 + i * 6, 1); } } if (b.s === 'listens') { const left = Math.ceil((1 - b.t / EARS.stays) * 5); for (let i = 0; i < 5; i++) { c.fillStyle = '#071018'; patch(c, x - 13 + i * 5, Math.round(y) - 1, 5, 4); c.fillStyle = i < left ? left < 2 && t % 16 < 8 ? AMBER[1] : FOAM[1] : '#22323a'; patch(c, x - 12 + i * 5, Math.round(y), 3, 2); } } if (b.s === 'charges' || b.s === 'lines') { if (t % 10 < 6) v.lined(b.a, v.shows(b.a, w), x, TOP + b.a.z - b.a.y, '#ffb340'); } }
    if (s.end < 0) this.calls(w, s);
  }
  /** The whistle, as far as it carries. In the end it goes out over the water, in the dark. */
  private calls(w: World, s: Rules) {
    const c = this.v.g, cam = w.cam;
    for (const q of s.calls) for (const [late, most, tone] of [[0, REACH, 0], [7, REACH, 1], [14, REACH, 2]] as const) { const k = (q.t - late) / 44; if (k <= 0 || k >= 1) continue; const r = most * (1 - (1 - k) ** 1.8), x = q.x - cam, y = TOP + q.z - 34 - (s.end >= 0 ? 25 : 0), dots = Math.round(24 + r * .5); for (let i = 0; i < dots; i++) { if (grain(i, late) < k * k * .9) continue; const a = i / dots * Math.PI * 2, dx = px(x + Math.cos(a) * r), dy = px(y + Math.sin(a) * r * .5); c.fillStyle = FOAM[Math.min(3, tone + (k > .6 ? 1 : 0))]; patch(c, dx, dy, k < .4 ? 2 : 1, 1); } }
  }
  /** It gets dark, one fire after the other. In the end only what comes through the sluice gives light. */
  light(w: World) {
    const s = this.rules(w), c = this.v.g, n = s.end; const dark = n < 0 ? s.falls * .13 : Math.min(.86, s.out * .17); const g = this.night.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.fillStyle = '#03060d'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out'; const h = w.hero, x = h.x - w.cam, y = TOP + h.z - h.y - 18;
    open(g, x, y, n >= 0 ? 60 : 150, 1); if (n < 0) { open(g, WAY.run[0] + 46 - w.cam, TOP + 30, 150); for (const b of s.bigs) if (b.s !== 'lies') open(g, b.a.x - w.cam, TOP + b.a.z - 34, 80, .8); } else for (let i = s.out; i < FIRES.length; i++) open(g, FIRES[i][0] - 440, FIRES[i][1] + 30, 130, .9); const gx = GATE.x + this.v.pan; open(g, gx, 176, 120 + (n >= 0 ? 60 : 0), 1); if (n >= LAST.breaks) open(g, gx, TOP + 26, 260, .75, 70);
    c.save(); c.globalAlpha = dark; c.drawImage(this.night, 0, 0); c.restore(); if (n >= 0) this.calls(w, s);
  }

  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const v = this.v; void w;
    if (b.what === 'door') { for (let i = 0; i < 26; i++) { const z = grain(i, 2) * 74; this.splints.push({ x: across(WAY.door, z), y: TOP + z - 20 - grain(i, 3) * 70, vx: 1.5 + grain(i, 4) * 6, vy: -1 - grain(i, 5) * 4, g: TOP + z, t: 0, n: i }); } for (const z of [10, 34, 60]) v.flares.add('land', across(WAY.door, z) + 14, TOP + z, 2, 'smoke', 1); }
    if (b.what === 'crack') { for (let i = 0; i < 12; i++) { const z = 14 + grain(i, 2) * 34; this.splints.push({ x: across(WAY.door, z), y: TOP + z - 40 - grain(i, 3) * 34, vx: (i % 3 ? 1 : -1) * (.8 + grain(i, 4) * 2.6), vy: -1 - grain(i, 5) * 2, g: TOP + z, t: 0, n: i }); } v.flares.add('land', across(WAY.door, b.z) - 8, TOP + b.z, 2, 'smoke', -1); }
    if (b.what === 'drop') { v.flares.add('spark', b.x, TOP + b.z - 3, 2, 'iron', 1); v.flares.add('spark', b.x, TOP + b.z - 3, 2, 'iron', -1); }
  }
  signs(w: World) {
    const s = this.rules(w), h = w.hero; if (s.end >= 0 || s.lost >= 0 || h.move === 'sit') return null; const call = { keys: ['blade'], how: 'press' as const, sign: 'i_voice' };
    if (s.bigs.some(b => /^(goes|charges|lines|back)$/.test(b.s) && Math.abs(b.a.x - h.x) < 88 && (b.a.x - h.x) * b.a.face < 8 && Math.abs(b.a.z - h.z) < 16)) return s.small ? null : { keys: ['shield'], how: 'hold' as const, now: true, sign: 'i_hide' };
    if (s.broke < 0) return Math.abs(across(WAY.door, h.z) - h.x) < 46 && s.bigs.some(b => b.s === 'stands') ? call : null;
    const run = across(WAY.run[0], h.z); if (h.x > run - 74 && h.x < run + 4 && w.wave < 2) return { keys: ['leap'], how: 'press' as const, sign: 'i_leap' };
    if (h.x < WAY.shutter && s.shut < .3 && flat(h) > WAY.plate[0] - 24 && flat(h) < WAY.plate[1] + 24 && s.bigs.some(b => b.s === 'stands' && b.a.x < WAY.shutter)) return call;
    if (s.pulls < PULLS && h.x > WAY.ring - 70 && h.x < WAY.grate + 60 && w.wave > 1) return s.rings(h) ? { keys: ['blade'], how: 'mash' as const, part: s.pulls ? s.pulls / PULLS : undefined, sign: '' } : { keys: [h.z >= 30 ? 'up' : h.x < WAY.ring ? 'on' : 'off'], how: 'hold' as const, sign: '' };
    // the scale: he calls whoever can hear him there, and before that he goes to whoever can't
    const off = s.bigs.filter(b => (b.s === 'stands' || b.s === 'listens') && b.a.x > WAY.grate - 260 && !(flat(b.a) > WAY.scale[0] - 6 && flat(b.a) < WAY.scale[1] + 6)); if (w.wave < 2 || s.pulls < PULLS || h.x < WAY.grate || s.load >= NEEDS) return null;
    if (flat(h) > WAY.scale[0] - 30 && flat(h) < WAY.scale[1] + 30) { const near = off.some(b => Math.abs(b.a.x - h.x) < REACH); if (near) return call; const far = off.find(b => b.s === 'stands'); return far ? { keys: [far.a.x > h.x ? 'on' : 'off'], how: 'hold' as const, sign: '' } : null; }
    return h.x > WAY.scale[1] + LEAN && off.some(b => b.s === 'stands' && Math.abs(b.a.x - h.x) < REACH && Math.abs(b.a.x - (WAY.scale[0] + WAY.scale[1]) / 2) > REACH) ? call : null;
  }
}
