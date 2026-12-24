// Under the shaft there is no light at all. What it looks like: nothing but lines, and only where a sound has just been. The rules are in vein.ts.
// The ore in the rock goes on glowing a little longer than everything else, those who live there have embers in them, and his blade is never quite dark.
import { shed } from './glow';
import { grain } from './ink';
import type { Who } from './moves';
import type { Look } from './stretch';
import { BREATH, CHAINS, DOOR, END, PITS, speed, VEIN, type Iron, type Kind, type Pit, type Ring, type Vein as Rules } from './vein';
import type { View } from './view';
import { STREET, type Actor, type Beat, type World } from './world';

const W = 640, H = 360, LINE = VEIN.line;
/** A dot of the dark is two units wide. So many of them, one more than the picture is wide. */
const DOT = 2, NX = W / DOT + 1, NY = H / DOT;
/** Which dot of four by four gives way first. In how many steps it gets dark. */
const EVEN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), STEPS = 5;
/** For how many ticks a place stays visible after a sound has passed it. */
const STAYS: Readonly<Record<Kind, number>> = { forge: 86, door: 104, step: 34, blow: 64, iron: 58, fall: 70, drip: 52, cry: 58 };
/** Along the ground it takes longer than up the walls. */
const FLAT = 2.2;
/** How bright a place is so many ticks after a sound has passed it; and the ore, which keeps it longer. */
const fades = (life: number, crest: number, bend: number, most = 1) => Float32Array.from({ length: life + 1 }, (_, t) => t < crest ? 1 : most * (1 - t / life) ** bend);
const FADE = Object.fromEntries((Object.keys(STAYS) as Kind[]).map(k => [k, fades(STAYS[k], k === 'forge' || k === 'door' ? 4 : 3, .8)])) as Record<Kind, Float32Array>, LONG = 230, ORE = fades(LONG, 5, 1, .66);
/** What each step of the dark does to a dot: how much of the picture it hides, and how much of the lines it lets through. */
const HIDES = Uint32Array.from({ length: STEPS + 1 }, (_, n) => ((255 - Math.round(n / STEPS * 214)) << 24 | 7 << 16 | 3 << 8 | 2) >>> 0), LETS = Uint32Array.from({ length: STEPS + 1 }, (_, n) => (Math.round(n / STEPS * 255) << 24) >>> 0);
const COLD = '#8fd6e2', PALE = '#d8f4f6', FAINT = '#3f7486', EMBER = '#ff9a44', GLOW = '#ffce7a', ASH = '#a8481c';
/** For so many ticks the light of the lift is still to be seen, on its way back up. */
const UP = 96;
interface Speck { x: number; y: number; vx: number; vy: number; t: number; life: number; to: number; stone: number }
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const px = (v: number) => Math.round(v * 2) / 2;

export class Vein implements Look {
  private readonly seen = new Float32Array(NX * NY); private readonly slow = new Float32Array(NX * (LINE / DOT));
  private readonly dark = sheet(NX, NY); private readonly mask = sheet(NX, NY); private readonly glowing = sheet(NX, LINE / DOT); private readonly lines = sheet(W + DOT, H); private readonly veins = sheet(W + DOT, LINE);
  private a: ImageData | null = null; private b: ImageData | null = null; private o: ImageData | null = null;
  private readonly made = new Map<string, HTMLCanvasElement | null>(); private readonly edges = new Map<Pit, readonly [number, number][]>();
  private specks: Speck[] = []; private rung = new Map<Iron, number>(); private shakes = 0; private struck = 0; private door = 0; private him = 1; private flood = 0;
  constructor(private v: View) {}
  fresh() { this.specks = []; this.rung.clear(); this.shakes = 0; this.struck = 0; this.door = 0; this.him = 1; this.flood = 0; }

  /* ---------- what a sound does to the dark ---------- */
  /** How far a point of the picture is from the place of a sound, along the ground and up the wall. */
  private way(r: Ring, x: number, y: number) { const y0 = STREET.top + r.z, dy = y >= LINE ? Math.abs(y - y0) * FLAT : (y0 - LINE) * FLAT + (LINE - y); return Math.hypot(x - r.x, dy); }
  /** The great blow comes as a wall that is bent, and once more where the ground begins. */
  private static lean(y: number) { const up = Math.min(y, LINE) - 150, low = Math.max(0, y - LINE); return up * up / 560 + low * .42 + low * low / 420; }
  private strong(w: World, r: Ring) { return r.k === 'door' ? 1 : r.k === 'forge' ? .8 + .2 * Math.min(1, w.cam / 2200) : r.n; }
  /** How bright it is at a place just now. */
  private lit(w: World, s: Rules, x: number, y: number) {
    let most = 0; for (const r of s.rings) { const great = r.k === 'forge' || r.k === 'door', d = great ? Math.abs(r.x - x) + Vein.lean(y) : this.way(r, x, y); if (!great && d > r.far) continue; const since = r.t - d / speed(r.k), life = STAYS[r.k]; if (since < 0 || since > life) continue; most = Math.max(most, this.strong(w, r) * (great ? 1 : (1 - d / r.far) ** .5) * (since < 4 ? 1 : (1 - since / life) ** .8)); } return Math.min(1, most);
  }
  private measure(w: World, s: Rules, ox: number) {
    const f = this.seen, sl = this.slow, h = w.hero; f.fill(0); sl.fill(0);
    const spot = (x: number, y0: number, r: number, k: number) => { for (let j = Math.max(0, Math.floor((y0 - r) / DOT)); j < Math.min(NY, (y0 + r * .6) / DOT); j++) { const y = j * DOT + 1, dy = y > y0 ? (y - y0) * FLAT : (y0 - y) * 1.1; for (let i = Math.max(0, Math.floor((x - r) / DOT) - ox); i < Math.min(NX, (x + r) / DOT - ox); i++) { const d = Math.hypot((ox + i) * DOT + 1 - x, dy); if (d < r) { const q = j * NX + i, v = k * (1 - d / r); if (v > f[q]) f[q] = v; } } } };
    for (const r of s.rings) {
      const life = STAYS[r.k], k = this.strong(w, r), v = speed(r.k);
      const fade = FADE[r.k]; if (r.k === 'forge' || r.k === 'door') {
        const left = Math.abs(r.x - (ox * DOT + 1)), right = Math.abs(r.x - (ox + NX) * DOT); if (r.t - Math.max(left, right) / v > LONG || r.t * v < Math.min(left, right) && (r.x < ox * DOT || r.x > (ox + NX) * DOT)) continue;
        for (let j = 0, q = 0; j < NY; j++) { const y = j * DOT + 1, late = r.t - Vein.lean(y) / v, wall = y < LINE; for (let i = 0; i < NX; i++, q++) { const since = late - Math.abs(r.x - (ox + i) * DOT - 1) / v; if (since < 0 || since >= LONG) continue; const n = since | 0; if (n <= life) { const b = k * fade[n]; if (b > f[q]) f[q] = b; } if (wall && ORE[n] > sl[q]) sl[q] = ORE[n]; } }
      } else {
        const R = Math.min(r.far, r.t * v), y0 = STREET.top + r.z, base = (y0 - LINE) * FLAT; if (R < 2 || r.t * v - r.far > life * v || r.x + R < ox * DOT || r.x - R > ox * DOT + W) continue; const i0 = Math.max(0, Math.floor((r.x - R) / DOT) - ox), i1 = Math.min(NX, Math.ceil((r.x + R) / DOT) - ox + 1);
        for (let j = Math.max(0, Math.floor((y0 - R) / DOT)); j < Math.min(NY, (y0 + R / FLAT) / DOT + 1); j++) { const y = j * DOT + 1, dy = y >= LINE ? Math.abs(y - y0) * FLAT : base + LINE - y; if (dy > R) continue; for (let i = i0, q = j * NX + i0; i < i1; i++, q++) { const dx = (ox + i) * DOT + 1 - r.x, d = Math.sqrt(dx * dx + dy * dy); if (d > R) continue; const since = r.t - d / v; if (since > life) continue; const b = k * Math.sqrt(1 - d / r.far) * fade[since | 0]; if (b > f[q]) f[q] = b; } }
      }
    }
    if (!s.fall && h.hp > 0) spot(h.x, STREET.top + h.z, 44, .42 * this.him); // so much he always knows of the ground: his blade is there
    for (const b of w.slag.blobs) if (b.t >= 0) spot(b.x, STREET.top + b.z - b.y * .5, 78, .85); for (const p of w.slag.pools) spot(p.x, STREET.top + p.z, 70, .8 * Math.min(1, (p.life - p.t) / 60)); for (const a of w.actors) if (a.who === 'ladler' && a.move === 'scoop') spot(a.x + a.face * 20, STREET.top + a.z - 20, 62, .7);
    if (s.intro && s.t < UP) spot(30, LINE - 36 - s.t * s.t * .034, 120, .95);
    if (this.flood > .02) for (let q = 0; q < f.length; q++) if (f[q] < this.flood) f[q] = this.flood; // a blow like that is seen everywhere
    if (this.door > 0) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (ox + i) * DOT + 1, y = j * DOT + 1, d = Math.hypot((x - DOOR) * .8, y > LINE ? (y - LINE) * 1.2 : (y - 190) * .9); const b = this.door * (.9 - Math.max(0, d - 60) / 260); if (b > f[j * NX + i]) f[j * NX + i] = b; }
  }

  /* ---------- one tick ---------- */
  tick(w: World) {
    const s = w.stretch as Rules; this.flood = w.great ? Math.min(.92, this.flood + .09) : this.flood * .94 - .004; if (this.shakes > 0) this.shakes--; if (this.struck > 0) this.struck--; for (const i of s.irons) { const n = this.rung.get(i) ?? 0; if (n > 0) this.rung.set(i, n * .986 - .002); }
    this.him += ((s.end > 6 && s.end < END.still ? .0 : 1) - this.him) * .06; this.door = Math.max(0, Math.min(1, (s.end - END.still) / (END.open - END.still)));
    this.specks = this.specks.filter(p => { p.t++; if (p.t < 0) return true; p.x += p.vx; p.y += p.vy; p.vy += p.stone > 0 ? .34 : p.stone < 0 ? 0 : .11; if (p.y > p.to) { p.y = p.to; if (p.stone && p.vy > 2) { p.vy *= -.28; p.vx = p.vx * .6 + (grain(p.x, p.t) - .5) * 1.6; } else { p.vy = 0; p.vx = 0; } } return p.t < p.life; });
  }
  react(b: Beat, w: World) {
    if (b.k !== 'own') return; const s = w.stretch as Rules, y = STREET.top + b.z;
    if (b.what === 'iron') { const i = s.irons.find(q => q.x === b.x); if (i) this.rung.set(i, 1); this.v.flares.add('clash', b.x, y - 56, 1, 'cold'); if (b.n > 1 && i?.ore) for (let n = 0; n < 26; n++) this.specks.push({ x: b.x + (Math.random() - .5) * 104, y: -14 - Math.random() * 40, vx: (Math.random() - .5) * .5, vy: 5 + Math.random() * 3, t: -20 - Math.random() * 12, life: 60 + Math.random() * 20, to: STREET.top + 6 + Math.random() * 66, stone: 3 + Math.random() * 8 }); }
    if (b.what === 'dust') for (let n = 0; n < b.n; n++) this.specks.push({ x: b.x + (Math.random() - .5) * 96, y: 8 + Math.random() * 30, vx: (Math.random() - .5) * .3, vy: .6 + Math.random(), t: -Math.random() * 14, life: 46 + Math.random() * 30, to: 400, stone: 0 });
    if (b.what === 'roof') { this.v.flares.add('crush', b.x, y - 6, 2, 'smoke'); this.v.flares.add('land', b.x, STREET.top + 40, 2, 'soot'); for (let n = 0; n < 40; n++) this.specks.push({ x: b.x + (Math.random() - .5) * 90, y: STREET.top + 10 + Math.random() * 40, vx: (Math.random() - .5) * 5, vy: -1.5 - Math.random() * 3.4, t: 0, life: 40 + Math.random() * 30, to: STREET.top + 14 + Math.random() * 60, stone: 1 }); }
    if (b.what === 'falls') for (let n = 0; n < 9; n++) this.specks.push({ x: b.x + (Math.random() - .5) * 30, y: y - 2, vx: (Math.random() - .5) * 2, vy: -1.4 - Math.random() * 1.4, t: 0, life: 26 + Math.random() * 14, to: 420, stone: 1 });
    if (b.what === 'breath') for (let n = 0; n < b.n + 2; n++) this.specks.push({ x: b.x + (Math.random() - .5) * 8, y: y - b.y, vx: (Math.random() - .5) * .3, vy: -.5 - Math.random() * .3, t: -Math.random() * 26, life: 40 + Math.random() * 20, to: 999, stone: -1 });
    if (b.what === 'deep') this.v.flares.add('crush', b.x, y - 32, 2, 'iron'); if (b.what === 'turned') this.v.flares.add('clash', b.x, y - b.y, 1, 'iron'); if (b.what === 'chain') this.shakes = 60; if (b.what === 'forge') this.struck = 9;
  }

  /* ---------- holes ---------- */
  /** Its rim, broken off differently everywhere. The upper row first, then back along the lower one. */
  private rim(p: Pit) {
    let e = this.edges.get(p); if (e) return e; const top: [number, number][] = [], low: [number, number][] = [], n = Math.ceil(p.half / 4); for (let i = -n; i <= n; i++) { const x = i * p.half / n, round = Math.max(0, Math.abs(i) - n + 2) * 5; top.push([x, p.z0 + round + (grain(p.x + i * 7, 3) - .5) * 5]); low.unshift([x, p.z1 - round + (grain(p.x + i * 5, 9) - .5) * 5]); } e = [...top, ...low]; this.edges.set(p, e); return e;
  }
  private hole(c: CanvasRenderingContext2D, p: Pit, x: number, cut = 0) { c.beginPath(); this.rim(p).forEach(([dx, z], i) => { const X = Math.round(x + dx), Y = Math.round(STREET.top + Math.min(z, cut || 999)); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.closePath(); }
  under(w: World) { const c = this.v.g; for (const p of PITS) { const x = p.x - w.cam; if (x < -90 || x > W + 90) continue; c.fillStyle = '#010203'; this.hole(c, p, x); c.fill(); }
    for (const i of (w.stretch as Rules).irons) if (i.falls > 60 && Math.abs(i.x - w.cam - W / 2) < W / 2 + 90) for (let k = 0; k < 17; k++) { c.fillStyle = k % 3 ? FAINT : COLD; this.stone(c, i.x - w.cam + (grain(k + i.x, 4) - .5) * 116, STREET.top + 8 + grain(k, i.x) * 62, 2 + grain(k * 7, 5) * 5, k + i.x); } }
  /** Whoever falls into one is behind its front rim. */
  over(w: World) {
    const s = w.stretch as Rules, c = this.v.g, floor = this.v.ground('vein'); for (const [p, a] of [...(s.fall ? [[s.fall.pit, w.hero] as const] : []), ...[...s.sinks].map(([id, q]) => [q.pit, w.actors.find(o => o.id === id)] as const)]) {
      if (!a) continue; const x = p.x - w.cam; c.save(); c.beginPath(); c.rect(x - 120, STREET.top + p.z1 - 5, 240, H); c.clip(); for (let i = Math.floor(w.cam / 1080); i * 1080 < w.cam + W; i++) { c.save(); c.translate(px(i * 1080 - w.cam), LINE); if (i % 2) { c.translate(1080, 0); c.scale(-1, 1); } c.drawImage(floor, 0, 0, 1080, H - LINE); c.restore(); } c.restore();
    }
  }

  /* ---------- figures in the dark ---------- */
  /** What is left of a drawing: its outline, or only what glows in it. */
  private rest(who: Who, pic: string, what: 'line' | 'ember' | 'blade' | 'whole', color: string) {
    const key = `${what}${who}${pic}${color}`, old = this.made.get(key); if (old !== undefined) return old; const f = this.v.frames[who][pic]; if (!f) return null; if (this.made.size > 900) this.made.clear();
    const w = f[2], h = f[3], c = sheet(w + 2, h + 2), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(this.v.leaf(who, f), f[0], f[1], w, h, 1, 1, w, h); const d = g.getImageData(0, 0, w + 2, h + 2), s = d.data, n = w + 2, out = g.createImageData(w + 2, h + 2), t = out.data, [r, gr, b] = [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)); let any = false;
    for (let y = 0; y < h + 2; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4, on = s[i + 3] > 127;
      if (what === 'line') { if (on) continue; const at = (dx: number, dy: number) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < n && Y < h + 2 && s[(Y * n + X) * 4 + 3] > 127; }; if (!at(1, 0) && !at(-1, 0) && !at(0, 1) && !at(0, -1)) continue; t[i] = r; t[i + 1] = gr; t[i + 2] = b; t[i + 3] = 255; any = true; continue; }
      if (!on) continue; if (what === 'whole') { t[i + 3] = 255; any = true; continue; } const R = s[i], G = s[i + 1], B = s[i + 2]; if (what === 'ember' ? R > 176 && G > 66 && R - B > 104 : B > 138 && G > 96 && B - R > 46) { t[i] = R; t[i + 1] = G; t[i + 2] = B; t[i + 3] = 255; any = true; }
    }
    g.clearRect(0, 0, w + 2, h + 2); g.putImageData(out, 0, 0); this.made.set(key, any ? c : null); return any ? c : null;
  }
  /** How far he already is through the door. */
  private up(a: Actor, w: World) { return a === w.hero ? Math.round(this.v.props.into(w)) : 0; }
  /** Whoever stands somewhere stands in front of the lines. */
  private cuts(g: CanvasRenderingContext2D, a: Actor, w: World, left: number) { const pic = this.v.shows(a, w), f = this.v.frames[a.who][pic], im = f && this.rest(a.who, pic, 'whole', '#000000'); if (!im || a.y < -8) return; g.save(); g.translate(px(a.x - left), px(STREET.top + a.z - a.y) - this.up(a, w)); if (this.v.flipped(a.who, a.face)) g.scale(-1, 1); g.drawImage(im, -(f[4] + 1) / 2, -(f[5] + 1) / 2, im.width / 2, im.height / 2); g.restore(); }
  private piece(a: Actor, w: World, what: 'line' | 'ember' | 'blade', color: string, seen: number) {
    if (seen <= .05) return; const c = this.v.g, pic = this.v.shows(a, w), f = this.v.frames[a.who][pic], im = f && this.rest(a.who, pic, what, color); if (!im) return; c.save(); c.globalAlpha = Math.min(1, Math.round(seen * 5) / 5); c.translate(px(a.x - w.cam), px(STREET.top + a.z - a.y) - this.up(a, w)); if (this.v.flipped(a.who, a.face)) c.scale(-1, 1); c.drawImage(im, -(f[4] + 1) / 2, -(f[5] + 1) / 2, im.width / 2, im.height / 2); c.restore();
  }

  /* ---------- the dark ---------- */
  light(w: World) {
    const s = w.stretch as Rules, v = this.v, c = v.g, cam = w.cam, ox = Math.floor(cam / DOT), off = ox * DOT - cam, h = w.hero; this.measure(w, s, ox);
    const dg = this.dark.getContext('2d')!, mg = this.mask.getContext('2d')!, og = this.glowing.getContext('2d')!, a = this.a ??= dg.createImageData(NX, NY), b = this.b ??= mg.createImageData(NX, NY), o = this.o ??= og.createImageData(NX, LINE / DOT), f = this.seen;
    const A = new Uint32Array(a.data.buffer), B = new Uint32Array(b.data.buffer), O = new Uint32Array(o.data.buffer), sl = this.slow, wall = sl.length;
    for (let j = 0, q = 0; j < NY; j++) for (let i = 0; i < NX; i++, q++) { const t = EVEN[(j & 3) * 4 + (ox + i & 3)], n = Math.min(STEPS, f[q] * STEPS + t | 0); A[q] = HIDES[n]; B[q] = LETS[n]; if (q < wall) O[q] = LETS[Math.min(STEPS, sl[q] * STEPS + t | 0)]; }
    dg.putImageData(a, 0, 0); mg.putImageData(b, 0, 0); og.putImageData(o, 0, 0); c.imageSmoothingEnabled = false; const lines = v.img['vein-lines'], ore = v.img['vein-ore']; if (!lines || !ore) return;
    // lines: the wall goes by slower than the ground, and where there is a hole there are none
    const g = this.lines.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W + DOT, H); g.imageSmoothingEnabled = false; const pan = Math.round(v.pan - off); g.drawImage(lines, 0, 0, 1080, LINE, pan, 0, 1080, LINE);
    for (let i = Math.floor(cam / 1080); i * 1080 < cam + W + DOT; i++) { g.save(); g.translate(i * 1080 - ox * DOT, LINE); if (i % 2) { g.translate(1080, 0); g.scale(-1, 1); } g.drawImage(lines, 0, LINE, 1080, H - LINE, 0, 0, 1080, H - LINE); g.restore(); }
    for (const p of PITS) { const x = p.x - ox * DOT; if (x < -90 || x > W + 90) continue; g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; this.hole(g, p, x); g.fill(); g.globalCompositeOperation = 'source-over'; this.broken(g, p, x); }
    g.globalCompositeOperation = 'destination-out'; for (const q of w.actors) if (Math.abs(q.x - cam - W / 2) < W / 2 + 60) this.cuts(g, q, w, ox * DOT);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(this.mask, 0, 0, NX * DOT, H); const k = this.veins.getContext('2d')!; k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, W + DOT, LINE); k.imageSmoothingEnabled = false; k.drawImage(ore, pan, 0); k.globalCompositeOperation = 'destination-in'; k.drawImage(this.glowing, 0, 0, NX * DOT, LINE);
    c.save(); c.drawImage(this.dark, off, 0, NX * DOT, H); c.drawImage(this.lines, off, 0); if (s.end < END.still) { c.globalAlpha = s.end > 0 ? Math.max(0, Math.round((1 - s.end / 60) * 5) / 5) : 1; c.drawImage(this.veins, off, 0); c.globalAlpha = 1; }
    if (s.intro && s.t < UP) this.cage(px(-cam), Math.round(LINE - 1 - s.t * s.t * .034), 1 - s.t / UP);
    this.waves(w, s); this.gate(w, s); for (const p of PITS) this.near(w, p); for (const i of s.irons) this.iron(w, s, i); this.traps(w, s);
    for (const q of [...w.actors].sort((m, n) => m.z - n.z)) if (q !== h && q.hp > 0 && s.minds.has(q.id)) { const m = s.minds.get(q.id)!, y = STREET.top + q.z - 30, lit = this.lit(w, s, q.x, y), hears = m.s === 'stirs' || m.s === 'hunts' && m.t < 40, wakes = hears || m.s === 'hunts' || m.s === 'roams', breath = .5 + .5 * Math.sin((m.t % BREATH) / BREATH * Math.PI * 2); this.piece(q, w, 'line', wakes ? EMBER : ASH, Math.max(lit * 1.1, this.door, hears ? .8 : 0)); this.piece(q, w, 'ember', EMBER, m.s === 'sleeps' ? .2 + breath * .3 : m.s === 'stirs' ? (v.time >> 2 & 1 ? 1 : .7) : 1); if (hears) this.ear(w, q, m.at); }
    { const on = s.fall ? Math.max(0, 1 - s.fall.t / 16) : 1 - v.props.dim(w); this.piece(h, w, 'line', this.door > .3 ? EMBER : COLD, Math.max(.7 * this.him, this.lit(w, s, h.x, STREET.top + h.z - 26), this.door * .7) * on); this.piece(h, w, 'blade', PALE, .9 * Math.max(.25, this.him) * on); }
    for (const p of this.specks) { if (p.t < 0) continue; const y = Math.round(p.y), x = Math.round(p.x - cam), lit = Math.max(p.stone < 0 ? .8 * (1 - p.t / p.life) + .1 : p.stone > 1 ? .5 : .35, this.lit(w, s, p.x, p.y)); if (p.life - p.t < 14 && p.t % 2) continue; c.globalAlpha = Math.round(lit * 5) / 5; c.fillStyle = p.stone < 0 ? EMBER : p.stone > 1 ? COLD : p.stone ? FAINT : COLD; if (p.stone > 1) this.stone(c, x, y, p.stone * .62, p.vy === 0 || p.to - p.y < 1 ? p.to : p.life); else c.fillRect(x, y, 1, p.stone ? 1 : 2); }
    c.globalAlpha = 1; c.restore();
  }
  /** It has heard something over there. */
  private ear(w: World, a: Actor, at: { x: number; z: number } | null) {
    if (!at) return; const c = this.v.g, way = at.x > a.x ? 1 : -1, x = Math.round(a.x - w.cam) + way * 9, y = Math.round(STREET.top + a.z - a.y) - (a.who === 'husk' ? 58 : 45), n = this.v.time % 24 >> 3; c.fillStyle = GLOW; c.globalAlpha = 1;
    for (let q = 0; q <= n; q++) { const r = 5 + q * 4; for (let i = -r; i <= r; i++) { const an = i / r * .95; c.fillRect(Math.round(x + way * Math.cos(an) * r), Math.round(y + Math.sin(an) * r), 1, 1); } }
  }
  /** A broken piece of the roof: black, with a light edge and one crack. */
  private stone(c: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
    const at = Array.from({ length: 6 }, (_, i) => { const an = i / 6 * Math.PI * 2 + .3, q = r * (.72 + grain(seed + i * 3.1, seed) * .5); return [Math.round(x + Math.cos(an) * q * 1.25), Math.round(y - r * .7 + Math.sin(an) * q * .85)] as const; }), tone = c.fillStyle; c.fillStyle = '#070b0f'; c.beginPath(); at.forEach(([X, Y], i) => i ? c.lineTo(X, Y) : c.moveTo(X, Y)); c.closePath(); c.fill(); c.fillStyle = tone;
    const line = (a: readonly [number, number], b: readonly [number, number]) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1); for (let k = 0; k < n; k++) c.fillRect(Math.round(a[0] + (b[0] - a[0]) * k / n), Math.round(a[1] + (b[1] - a[1]) * k / n), 1, 1); }; at.forEach((q, i) => line(q, at[(i + 1) % 6])); c.fillStyle = FAINT; line(at[4], [Math.round(x), Math.round(y - r * .5)]); line([Math.round(x), Math.round(y - r * .5)], at[1]);
  }
  /** Broken stone all around, and a little of the wall that goes down. */
  private broken(g: CanvasRenderingContext2D, p: Pit, x: number) {
    const e = this.rim(p), n = e.length / 2; for (let i = 0; i < e.length; i++) { const [ax, az] = e[i], [bx, bz] = e[(i + 1) % e.length], len = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az))), top = i < n - 1; for (let k = 0; k < len; k++) { const X = Math.round(x + ax + (bx - ax) * k / len), Y = Math.round(STREET.top + az + (bz - az) * k / len); g.fillStyle = grain(X, Y) > .24 ? EMBER : GLOW; g.fillRect(X, Y, top ? 1 : 2, top ? 2 : 1); if (top && (X & 3) === 0) { const deep = 4 + grain(p.x + ax, k) * 13; for (let d = 2; d < deep; d += 2) { g.fillStyle = d < 6 ? ASH : '#5e2a14'; g.fillRect(X, Math.min(Y + d, STREET.top + p.z1 - 3), 1, 1); } } } }
  }
  /** Whoever stands at its rim feels it. */
  private near(w: World, p: Pit) { const h = w.hero, d = Math.max(0, Math.abs(h.x - p.x) - p.half); if (d > 46 || h.hp <= 0) return; const c = this.v.g, k = Math.round((1 - d / 46) * 4) / 4, e = this.rim(p); c.fillStyle = EMBER; c.globalAlpha = k * .8; for (const [dx, z] of e) if (Math.abs(p.x + dx - h.x) < 62) c.fillRect(Math.round(p.x + dx - w.cam), Math.round(STREET.top + z), 2, 1); c.globalAlpha = 1; }

  /** The front of every sound: a row of dots that runs over the ground and up the wall. */
  private waves(w: World, s: Rules) {
    const c = this.v.g, cam = w.cam; for (const r of s.rings) {
      const R = r.t * speed(r.k); if (r.k === 'forge' || r.k === 'door') { const way = r.k === 'door' || r.x > cam + W ? -1 : 1; for (let y = 1; y < H; y += 2) { const x = Math.round(r.x + way * (R - Vein.lean(y)) - cam); if (x < -8 || x > W + 8) continue; const n = grain(y, r.t); c.fillStyle = r.k === 'door' ? GLOW : PALE; c.globalAlpha = n > .3 ? 1 : .4; c.fillRect(x, y, 1, 2); if (n > .55) { c.fillStyle = r.k === 'door' ? EMBER : COLD; c.globalAlpha = .6; c.fillRect(x - way * (2 + Math.floor(n * 7)), y, 2, 1); } } c.globalAlpha = 1; continue; }
      if (R > r.far) continue; const y0 = STREET.top + r.z, k = (1 - R / r.far) * r.n, caught = r.k === 'cry' || !r.mute && r.k !== 'drip' && w.actors.some(a => { const m = s.minds.get(a.id); return !!m && a.hp > 0 && Math.hypot(a.x - r.x, (a.z - r.z) * 1.2) < r.far && s.loud(a.x) <= .08; }); c.fillStyle = r.k === 'fall' || caught ? EMBER : r.k === 'iron' || r.k === 'blow' ? PALE : COLD; c.globalAlpha = Math.max(caught ? .8 : .2, Math.round(k * 5) / 5); const wide = caught ? 2 : 1, step = r.k === 'drip' || r.k === 'step' && !caught ? 5 : 3, n = Math.max(6, Math.round(R * 6.28 / step));
      for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2, x = r.x + Math.cos(an) * R, y = y0 + Math.sin(an) * R / FLAT; if (y >= LINE && y < H) c.fillRect(Math.round(x - cam), Math.round(y), wide, 1); } const base = (y0 - LINE) * FLAT; if (R > base) for (let y = LINE - 1; y > 0; y -= step) { const d = base + LINE - y; if (d >= R) break; const dx = Math.sqrt(R * R - d * d); c.fillRect(Math.round(r.x - dx - cam), y, 1, 1); c.fillRect(Math.round(r.x + dx - cam), y, 1, 1); } c.globalAlpha = 1;
    }
  }
  /** A piece of rail on a chain. The roof above some of them has cracks. */
  private iron(w: World, s: Rules, i: Iron) {
    const x = i.x - w.cam; if (x < -60 || x > W + 60) return; const c = this.v.g, n = this.rung.get(i) ?? 0, y = STREET.top + i.z - 74, lit = Math.max(.24, n, this.lit(w, s, i.x, y)), sway = Math.sin(this.v.time * .19) * n * 9; c.globalAlpha = Math.round(lit * this.him * 5) / 5; if (!c.globalAlpha) return;
    for (let q = 0; q < y - 9; q += 2) { c.fillStyle = q % 8 < 4 ? COLD : FAINT; c.fillRect(Math.round(x + sway * q / y), q, 1, 2); } const X = Math.round(x + sway); for (let d = 0; d < 8; d++) { c.fillStyle = COLD; c.fillRect(X - d - 2, Math.round(y - 9 + d), 1, 1); c.fillRect(X + d + 2, Math.round(y - 9 + d), 1, 1); }
    const Y = Math.round(y); c.fillStyle = '#0c1318'; c.fillRect(X - 15, Y, 30, 8); c.fillStyle = PALE; c.fillRect(X - 15, Y, 30, 1); c.fillRect(X - 15, Y + 7, 30, 1); c.fillRect(X - 15, Y, 1, 8); c.fillRect(X + 14, Y, 1, 8); c.fillStyle = COLD; c.fillRect(X - 13, Y + 3, 26, 1); c.fillStyle = FAINT; c.fillRect(X - 13, Y + 4, 26, 1);
    if (i.ore && i.falls < 46) { c.fillStyle = i.falls >= 0 && this.v.time % 6 < 3 ? GLOW : EMBER; c.globalAlpha = Math.max(.3, Math.round(lit * 5) / 5) * Math.round(this.him * 2) / 2; for (let k = 0; k < 34; k++) { const q = k * 3.4 - 58; c.fillRect(Math.round(x + q), Math.round(5 + grain(k + i.x, 2) * 11 + (k % 5 === 0 ? 4 : 0)), 3, 1); if (k % 4 === 0) c.fillRect(Math.round(x + q), 2, 1, 5 + Math.round(grain(k, 7) * 12)); } } c.globalAlpha = 1;
  }
  private traps(w: World, s: Rules) { const c = this.v.g; for (const [cx, z] of CHAINS) { const x = cx - w.cam; if (x < -20 || x > W + 20) continue; const end = STREET.top + z - 12, near = Math.abs(w.hero.x - cx) < 60 ? .3 : 0; c.globalAlpha = Math.round(Math.max(near * this.him, this.lit(w, s, cx, 180)) * 5) / 5; if (!c.globalAlpha) continue; for (let y = 0; y < end; y += 2) { const m = this.shakes && Math.abs(w.hero.x - cx) < 90 ? Math.sin(y * .06 + this.v.time * .5) * this.shakes * .05 : 0; c.fillStyle = y % 6 < 4 ? COLD : FAINT; c.fillRect(Math.round(x + m) + (y % 6 < 2 ? 1 : 0), y, 1, 2); } } c.globalAlpha = 1; }

  /** What he has come down with goes up again and takes the last light along. */
  private cage(x: number, y: number, k: number) {
    const c = this.v.g, top = y - 66; shed(c, 'warm', x + 30, y - 34, 92, 80, .8 * k + .2); if (y > LINE - 40) shed(c, 'warm', x + 34, LINE + 26, 96 * k + 24, 20 * k + 6, .8 * k);
    c.fillStyle = '#5a3a1c'; c.fillRect(x + 8, top + 3, 44, 60); c.fillStyle = '#8a5a2a'; c.fillRect(x + 10, top + 24, 40, 36); c.fillStyle = '#ffce7a'; c.fillRect(x + 27, top + 12, 6, 8); c.fillStyle = '#fff3d6'; c.fillRect(x + 28, top + 13, 4, 6); c.fillStyle = '#1a120a';
    for (const q of [8, 19, 40, 51]) c.fillRect(x + q, top, 2, 64); c.fillRect(x + 5, top, 50, 3); c.fillRect(x + 5, y - 4, 50, 4); c.fillRect(x + 8, top + 34, 44, 2); c.fillStyle = '#ffce7a'; c.fillRect(x + 5, top, 50, 1); c.fillRect(x + 5, y - 4, 50, 1); for (let q = top - 2; q > 0; q -= 4) { c.fillStyle = '#c98a48'; c.fillRect(x + 29, q, 2, 2); }
  }
  /** The end: a door, his fire behind it, and he doesn't turn round. */
  private gate(w: World, s: Rules) {
    if (this.door <= 0) return; const v = this.v, c = v.g, t = (s.end - END.open + END.beat * 4) % END.beat, open = s.end >= END.open + 10, n = !open ? 0 : t < 12 ? 0 : t < 26 ? 1 : t < 37 ? 2 : t < 41 ? 3 : t < 50 ? 4 : t < 72 ? 5 : 0, f = v.frames.vein?.['door' + n]; if (!f) return;
    const x = px(DOOR - w.cam), high = Math.round(f[3] / 2 * Math.min(1, this.door * 1.1)), y = LINE + 2; c.save(); c.beginPath(); c.rect(x - 90, y - high, 180, high); c.clip(); c.drawImage(v.img.vein, f[0], f[1], f[2], f[3], x - f[4] / 2, y - f[5] / 2, f[2] / 2, f[3] / 2); c.restore();
    const k = this.door * (.75 + (this.struck ? .25 : 0)); shed(c, 'fire', x, y - 60, 130, 100, k * .8); shed(c, 'fire', x, y + 34, 150, 34, k); shed(c, 'warm', x, y + 18, 70, 18, k * .7);
    // before the fire he is as black as the other one
    const h = w.hero, near = open && h.hp > 0 ? Math.min(1, (104 - Math.abs(h.x - DOOR)) / 64) : 0; if (near <= .1) return;
    c.save(); c.globalAlpha = Math.round(near * 5) / 5; this.cuts(c, h, w, w.cam); c.restore(); this.piece(h, w, 'line', EMBER, near); this.piece(h, w, 'blade', PALE, near * .8);
  }

  signs(w: World) {
    const s = w.stretch as Rules, h = w.hero; if (s.fall || s.end >= 0 || w.locked) return null;
    const i = s.irons.find(q => !q.hits && Math.abs(q.x - h.x) < 44 && Math.abs(q.z - h.z) < 26); if (i && i === s.irons[0]) return { keys: ['blade'], now: true };
    const p = PITS[0]; if (h.x > p.x - 104 && h.x < p.x - p.half && h.z > p.z0 - 6) return { keys: ['leap'], now: h.x > p.x - 72 };
    return h.x < 260 && s.loud(h.x) > .1 ? { keys: ['on'], now: true } : null;
  }
}
