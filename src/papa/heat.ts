// What burns in the foundry, and what comes out of its floor: molten iron on the ground and in the air, the sword on fire, the dark hands,
// and the marks over Sevrin's head. The rules are in foundry.ts, smith.ts and world.ts.
import { shed } from './glow';
import { FINE, grain, TONES, type Slice } from './ink';
import { OATH } from './scenes';
import { DRAG } from './smith';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top;
/** The blues in the middle of his sword and the steel beside them, and what becomes of them in the fire. */
const LIGHT: Record<string, string> = { '82,119,133': '#ee6a14', '117,172,190': '#ffb03a' }, STEEL: Record<string, string> = { '50,72,85': '#a83208', '82,79,80': '#8c2a0c', '107,92,82': '#a83208', '134,121,112': '#d2541a', '171,157,147': '#ffb03a', '221,208,194': '#fff0b4' };
/** The red light his blows leave behind burns with the blade. */
const GLOW: Record<string, string> = { '255,240,230': '#fff6d0', '248,176,160': '#ffd468', '236,98,82': '#ff9a2e', '198,38,42': '#e2621e', '118,16,26': '#8c2a0c', '84,11,21': '#5e1a08' };
/** So close to the light a piece of steel takes its colour. From there the glow runs on so far, through whatever is no thicker than a blade: that is how it gets to the tip. */
const NEXT = 4, TIP = 18, THIN = 9;
/** The hands: where each one stands around him, how long after the first it comes, and which way it leans. */
const HANDS: readonly (readonly [x: number, z: number, late: number, face: 1 | -1, big: number])[] = [[-26, -5, 0, -1, 1], [24, -6, 7, 1, 1], [-46, 1, 15, -1, 0], [44, 2, 20, 1, 0], [-15, 7, 11, -1, 0], [17, 8, 17, 1, 0], [-64, -2, 30, -1, 0], [62, -3, 34, 1, 0]];
const KIND: Record<string, string> = { string: 'i_blade', roll: 'i_roll', air: 'i_leap', chain: 'i_chain', bell: 'i_bell' };

export class Heat {
  constructor(private v: View) {}
  /** The father with his sword on fire: the same pictures, only the light in the blade is another one. `x0`, `y0`, `w`, `h`: which part of a sheet. */
  kindled(im: CanvasImageSource, [x0, y0, w, h]: readonly number[]): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, x0, y0, w, h, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), p = d.data, seen = new Uint8Array(w * h);
    const ramp = (of: Record<string, string>) => new Map(Object.entries(of).map(([k, v]) => { const [r, q, b] = k.split(',').map(Number); return [r << 16 | q << 8 | b, [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16))] as const; })), light = ramp(LIGHT), steel = ramp(STEEL), glow = ramp(GLOW);
    const heat = (i: number, by: typeof light) => { const o = i * 4, to = p[o + 3] > 200 && by.get(p[o] << 16 | p[o + 1] << 8 | p[o + 2]); if (!to) return false; p[o] = to[0]; p[o + 1] = to[1]; p[o + 2] = to[2]; seen[i] = 1; return true; };
    const air = (x: number, y: number, dx: number, dy: number) => { for (let k = 1; k <= THIN; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 0 || Y < 0 || X >= w || Y >= h || p[(Y * w + X) * 4 + 3] < 200) return true; } return false; }, open = (x: number, y: number) => ([[1, 0], [0, 1], [1, 1], [1, -1]] as const).some(([dx, dy]) => air(x, y, dx, dy) && air(x, y, -dx, -dy));
    const lit: number[] = []; for (let i = 0; i < w * h; i++) if (heat(i, light)) lit.push(i);
    let edge: number[] = []; for (const i of lit) { const x0 = i % w, y0 = (i - x0) / w; for (let y = -NEXT; y <= NEXT; y++) for (let x = -NEXT; x <= NEXT; x++) { const X = x0 + x, Y = y0 + y, n = Y * w + X; if (Math.abs(x) + Math.abs(y) <= NEXT + 1 && X >= 0 && X < w && Y >= 0 && Y < h && !seen[n] && heat(n, steel)) edge.push(n); } }
    for (let k = 0; k < TIP && edge.length; k++) { const on: number[] = []; for (const i of edge) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i % w + dx, y = Math.floor(i / w) + dy, n = y * w + x; if (x >= 0 && x < w && y >= 0 && y < h && !seen[n] && open(x, y) && heat(n, steel)) on.push(n); } edge = on; }
    for (let i = 0; i < w * h; i++) if (!seen[i]) heat(i, glow);
    g.putImageData(d, 0, 0); return c;
  }

  /* ---------- under the figures ---------- */
  under(w: World) {
    const v = this.v, cam = w.cam, c = v.g, t = v.time;
    if (w.slag.pools.length && !w.great) { // the light they throw on the plates around them
      for (const p of w.slag.pools) { const k = Math.min(1, p.t / 8, (p.life - p.t) / 60), r = p.r * 2.6; shed(c, 'fire', p.x - cam, TOP + p.z, r, r * .42, .34 * k * (.86 + Math.sin(t / 5 + p.x) * .14)); }
      for (const p of [...w.slag.pools].sort((a, b) => a.z - b.z)) this.pool(p.x - cam, TOP + p.z, p.r, p.t, p.life);
    }
    for (const b of w.slag.blobs) if (b.t > 0 && !b.home) { const k = b.t / b.long, x = b.to[0] - cam, y = TOP + b.to[1]; shed(c, 'fire', x, y, 18 + Math.floor(k * 4) * 5, 7 + Math.floor(k * 4) * 2, .5 + k * .5); v.flares.put(c, 'ripple', k > .7 || t % 8 < 4 ? 3 : 4, x, y, 2, 'iron'); v.falls(x, y, 6 + k * 8); }
    const s = w.sevrin; if (s?.move === 'pour' && s.step < 2) { const y = TOP + w.smith.lane, from = s.x - cam + s.face * 66; for (let i = 0; i < 330; i += 1) if (grain(i * .21 - t * .5, 3) > .62 - (s.step ? .2 : s.t / 90)) v.ink.dot(from + s.face * i, y + Math.sin(i * .3) * .6, v.ink.color(i % 7 < 3 ? '#ffb340' : '#e2621e')); }
    v.ink.flush(c); if (w.smith.grasp) this.dark(w, true); if (w.scene && w.hero.move === 'under' && w.place === 'flooded') this.coming(w, w.scene.t);
  }
  /** Something burning comes up under black water: a spark deep down at first, then a light that every wave breaks into pieces of its own. */
  private coming(w: World, at: number) {
    if (at < OATH.glow) return; const v = this.v, c = v.g, x = Math.round(w.hero.x - w.cam), y = Math.round(TOP + w.hero.z), k = Math.min(1, (at - OATH.glow) / (OATH.out - OATH.glow)), up = k * k * (3 - 2 * k), wide = 7 + up * 74, high = Math.round(2 + up * 15), beat = Math.floor(v.time / 6);
    shed(c, 'fire', x, y, wide * 2, high * 2.6, .12 + up * .6);
    for (let row = -high; row <= high; row++) {
      const share = Math.sqrt(1 - row * row / (high + 1) ** 2), sway = Math.round((grain(row * .8, beat * .31) - .5) * (3 + up * 13));
      for (const [n, [part, tone]] of ([[1, '#4a150c'], [.72, '#a83208'], [.45, '#ee6a14'], [.2, '#ffb03a'], [.07, '#fff0b4']] as const).entries()) { const l = Math.round(wide * share * part * (.45 + grain(row * 1.9 + n * 7, beat * .43) * 1.1)); if (l < 1 || part < .5 && k < .2 + n * .1 || grain(row * 2.7 + n, beat * .2) < .22) continue; c.fillStyle = tone; c.fillRect(x + sway - l, y + row, l * 2, 1); }
    }
  }
  /** Molten iron on the plates: white where it is thickest, and a black skin that closes over it from the edge. */
  private pool(x: number, y: number, r: number, age: number, life: number) {
    const i = this.v.ink, tone = TONES.iron, open = Math.min(1, age / 7), cool = Math.max(0, (age / life - .5) * 2), R = r * open, ry = R * .34; if (R <= 0 || x < -R - 4 || x > 644 + R) return;
    for (let dy = -Math.ceil(ry * FINE); dy <= ry * FINE; dy++) for (let dx = -Math.ceil(R * FINE); dx <= R * FINE; dx++) {
      const u = dx / (R * FINE), q = dy / (ry * FINE), edge = grain(dx * .11 + x * .4, dy * .2 + 7), d = Math.sqrt(u * u + q * q) + (edge - .5) * .42; if (d > 1) continue;
      const n = grain((dx + x * FINE) * .1 + age * .035, dy * .22 - age * .02), deep = d * 2 + (n - .5) * 1.9 + cool * 2.6; if (cool > .82 && n > 1.6 - cool) continue;
      i.speck(x + dx / FINE, y + dy / FINE, i.color(deep > 3.6 ? '#1c0f10' : tone[Math.max(0, Math.min(4, Math.floor(deep + .6)))]));
    }
    if (cool < .7) for (let f = 0; f < 4; f++) { const at = (age * .9 + f * 13) % 34, h = Math.sin(at / 34 * Math.PI) * (6 + (f * 7 + Math.floor(x)) % 6) * (1 - cool), fx = x + (grain(f * 3.1, x * .2) - .5) * R * 1.5; for (let k = 0; k < h; k += .5) i.dot(fx + Math.sin((age + k * 5) / 6 + f) * k * .16, y - k, i.color(tone[k < h * .3 ? 1 : k < h * .7 ? 2 : 3])); }
  }

  /* ---------- in front of them ---------- */
  over(w: World) {
    const v = this.v, i = v.ink, cam = w.cam;
    for (const b of w.slag.blobs) if (b.t > 0) {
      const x = b.x - cam, y = TOP + b.z - b.y, u = b.t / b.long, vx = (b.to[0] - b.from[0]) / b.long, vy = b.cold ? -b.from[2] * 2 * u / b.long : -b.from[2] / b.long + 4 * b.high * (1 - 2 * u) / b.long, tone = TONES.iron;
      for (let k = 16; k >= 0; k--) { const r = 4.6 * (1 - k / 20) * (k ? .8 + grain(k, b.t * .7) * .4 : 1), px = x - vx * k * .55, py = y + vy * k * .55, c = i.color(b.cold && k > 5 ? tone[4] : tone[k < 4 ? 1 : k < 9 ? 2 : 3]); if (k > 7 && grain(k * .7, b.t) < .4) continue; for (let dy = -r; dy <= r; dy += .5) for (let dx = -r; dx <= r; dx += .5) if (dx * dx + dy * dy <= r * r) i.speck(px + dx, py + dy, c); }
    }
    i.flush(v.g); if (w.smith.grasp) this.dark(w, false);
  }
  /** So many times has it been the same: three strokes beside his life, and the sign of the blow he means. When the third is there it burns over his head. */
  marks(w: World, s: Actor) {
    const m = w.smith, v = this.v, i = v.ink; if (!m.marks || m.age > (m.marks === 3 ? 54 : 900) || m.grasp || s.hp <= 0 || w.scene || w.great) return;
    const done = m.marks === 3, x = done ? Math.round(s.x - w.cam) : 168, y = done ? Math.round(TOP + s.z - 137) : 332, fresh = m.age < 12, black = i.color('#0a0608'), sx0 = done ? x - 14 : x - 50;
    for (let k = 0; k < 3; k++) { const lit = k < m.marks, sx = sx0 + k * 11, new1 = k === m.marks - 1 && fresh, c = i.color(done ? m.age % 8 < 4 ? '#ffffff' : '#f0304a' : lit ? new1 ? '#ffffff' : '#ffb340' : '#3a2724'); for (let q = -1; q < 14; q += .5) for (let o = -2; o <= 3; o++) i.dot(sx + 3 - q * .22 + o * .5, y + q, o < -1 || o > 2 || q < 0 || q > 13 ? black : c); }
    i.flush(v.g); const sign = KIND[m.of]; if (sign && !(done && m.age % 8 < 4)) { const c = v.g; c.setTransform(1, 0, 0, 1, 0, 0); const by = done ? y * 2 - 50 : y * 2 - 8; v.hud.put(c, fresh || done ? 'box1' : 'box', x * 2 - 22, by); v.hud.icon(c, sign, x * 2, by + 21); c.setTransform(2, 0, 0, 2, 0, 0); }
  }
  /** Black water in the floor and the hands in it. */
  /** How deep it has him, in units. On his feet hardly at all, on his knees up to the belt. It throws him on his face, and then he goes flat, and his hand last of all. */
  has(a: Actor, w: World): number {
    const d = w.smith.grasp?.depth ?? 0, beat = w.beat(a), flat = 5 + Math.max(0, d - .66) / .34 * 31; return beat < 2 ? d * 8 : beat < 4 ? 2.2 + Math.max(0, d - .28) / .38 * 9.8 : beat > 4 ? flat : Math.max(flat, 12 - w.into(a) * 1.5);
  }
  private dark(w: World, behind: boolean) {
    const g = w.smith.grasp!, v = this.v, i = v.ink, age = g.t - DRAG.come; if (age < 0) return; const x = g.x - w.cam, y = TOP + g.z, shut = Math.max(0, g.after - 30) / 60, wide = Math.min(1, age / 26) * Math.max(0, 1 - shut); if (wide <= 0) return;
    if (behind) {
      const R = 78 * wide, ry = 20 * wide; for (let dy = -Math.ceil(ry * FINE); dy <= ry * FINE; dy++) { const q = dy / FINE / ry, e = R * Math.sqrt(Math.max(0, 1 - q * q)) * (.93 + grain(dy * .3, age * .04) * .12), n = Math.round(e * FINE); for (let dx = -n; dx <= n; dx++) { const rim = Math.abs(dx) > n - 3 || Math.abs(q) > .93, wave = grain((dx + age * .5) * .03, dy * .3 + age * .03); i.speck(x + dx / FINE, y + dy / FINE, i.color(rim ? '#2c4a5c' : wave > .72 ? '#14303c' : '#03060a')); } } i.flush(v.g);
    }
    for (const [n, [dx, dz, late, face, big]] of HANDS.entries()) {
      if (dz < 0 !== behind) continue; const t = age - late; if (t < 0) continue; const calm = Math.floor((t + n * 9) / 13) % 4, lost = g.depth, deep = lost > .97 ? 5 : lost > .84 ? 4 : lost > .62 ? 3 : 2;
      const pic = g.after > 0 ? g.after < 22 + n * 3 ? 'ha10' : 'ha11' : t < 5 ? 'ha0' : t < 11 ? 'ha1' : deep === 5 ? 'ha10' : deep === 4 ? 'ha0' : deep === 3 ? calm % 2 ? 'ha1' : 'ha0' : big ? calm < 2 ? 'ha3' : calm === 2 ? 'ha2' : 'ha3' : calm % 3 ? 'ha1' : 'ha3';
      const in1 = Math.min(1, t / 40) * 9 + lost * 14; v.limb(pic, x + dx - Math.sign(dx) * in1, y + dz + 2, -face);
    }
    if (!behind && age > 30) { const d = g.depth, calm = Math.floor(age / 11) % 2, pic = g.after ? g.after < 20 ? 'ha10' : 'ha11' : d < .1 ? 'ha8' : d < .3 ? calm ? 'ha9' : 'ha8' : d < .62 ? calm ? 'ha5' : 'ha9' : d < .8 ? 'ha6' : d < .93 ? 'ha7' : 'ha10'; if (pic !== 'ha6' || d > .7) v.limb(pic, x, y + 11, 1); }
  }

  /* ---------- the sword on fire ---------- */
  /** Sparks from the blade while it burns. */
  tick(w: World) {
    const v = this.v, h = w.hero; if (w.hot <= 0 || w.now(h).gone) return; const b = w.now(h).blade, u = Math.random(), low = w.hot < 90 && v.time % 3; if (low) return;
    const [bx, by] = b ? [b[2] + (b[0] - b[2]) * u, b[3] + (b[1] - b[3]) * u] : [20 + u * 26, -(26 - u * 20)]; v.bit(h.x + h.face * bx, TOP + h.z - h.y + by, (Math.random() - .5) * .7, -.5 - Math.random() * 1.1, 16 + Math.random() * 22, ['#ffeaa4', '#ffb340', '#e2621e', '#a5321a'][Math.random() * 4 | 0], -.02);
  }
  /** The short blade leaves a thin, fast arc. */
  arc(a: Actor, y: number): Slice[] {
    const l: Slice[] = [], n = 16, [r0, r1, cx, cy, far, flat] = a.move === 'quick1' ? [-1.5, .35, 12, 38, 40, .55] : a.move === 'quick2' ? [1.1, -1.35, 12, 34, 42, .9] : a.move === 'quick3' ? [-.5, .12, 16, 30, 46, .35] : a.move === 'quick4' ? [-1.9, .95, 10, 34, 50, .95] : a.move === 'stab' ? [1.2, -1.5, 8, 28, 48, 1.1] : [-1.8, 1.2, 8, 34, 46, .9];
    for (let i = 0; i <= n; i++) { const u = i / n, r = r0 + (r1 - r0) * u, x = Math.cos(r), q = Math.sin(r) * flat; l.push({ tx: a.x + a.face * (cx + x * far), ty: Math.min(y + 2, y - a.y - cy + q * far), rx: a.x + a.face * (cx + x * far * .52), ry: y - a.y - cy + q * far * .52, age: (1 - u) * 5 + 3, cut: !i, s: u * 150 }); }
    return l;
  }
}
