// What burns in the foundry, and what comes out of its floor: molten iron on the ground and in the air, the sword on fire, the dark hands,
// and the marks beside Sevrin's life. The rules are in foundry.ts, smith.ts and world.ts.
import type { Pool } from './foundry';
import { lifted } from './gleam';
import { cast, shed } from './glow';
import { FINE, grain, TONES } from './ink';
import { OATH } from './scenes';
import { DRAG } from './smith';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top;
/** How flat a ring lies on the ground, and how far behind it the plates still glow. */
const FLAT = .3, EMBERS = 46;
/** The blues in the middle of his sword and the steel beside them, and what becomes of them in the fire. */
const LIGHT: Record<string, string> = { '82,119,133': '#ee6a14', '117,172,190': '#ffb03a' }, STEEL: Record<string, string> = { '50,72,85': '#a83208', '82,79,80': '#8c2a0c', '107,92,82': '#a83208', '134,121,112': '#d2541a', '171,157,147': '#ffb03a', '221,208,194': '#fff0b4' };
/** The red light his blows leave behind burns with the blade. */
const GLOW: Record<string, string> = { '255,240,230': '#fff6d0', '248,176,160': '#ffd468', '236,98,82': '#ff9a2e', '198,38,42': '#e2621e', '118,16,26': '#8c2a0c', '84,11,21': '#5e1a08' };
/** So close to the light a piece of steel takes its colour. From there the glow runs on so far, through whatever is no thicker than a blade: that is how it gets to the tip. */
const NEXT = 4, TIP = 18, THIN = 9;
/** The hands: where each one stands around him, how long after the first it comes, and which way it leans. */
const HANDS: readonly (readonly [x: number, z: number, late: number, face: 1 | -1, big: number])[] = [[-26, -5, 0, -1, 1], [24, -6, 7, 1, 1], [-46, 1, 15, -1, 0], [44, 2, 20, 1, 0], [-15, 7, 11, -1, 0], [17, 8, 17, 1, 0], [-64, -2, 30, -1, 0], [62, -3, 34, 1, 0]];
const KIND: Record<string, string> = { string: 'i_blade', roll: 'i_roll', air: 'i_leap', chain: 'i_chain', bell: 'i_bell' };

/** How a crack in the plates runs, so many dots up or down from a straight line. */
const crack = (x: number): number => Math.round((grain(x * .06, 5.3) - .5) * 6);
/** The pools that have run one after the other in the same crack. */
const streams = (pools: readonly Pool[]): Pool[][] => { const all: Pool[][] = []; for (const p of pools) if (p.run) { const l = all.find(q => { const e = q[q.length - 1]; return e.run === p.run && e.z === p.z && Math.abs(p.x - e.x) < 24; }); if (l) l.push(p); else all.push([p]); } return all; };

export class Heat {
  constructor(private v: View) {}
  /** Of every drawing with fire in it: where its steel is hot. */
  private readonly hot = new WeakMap<HTMLCanvasElement, readonly number[]>();
  steel(c: HTMLCanvasElement): readonly number[] | undefined { return this.hot.get(c); }
  /** The father with his sword on fire: the same pictures, only the light in the blade is another one. `x0`, `y0`, `w`, `h`: which part of a sheet. */
  kindled(im: CanvasImageSource, [x0, y0, w, h]: readonly number[]): HTMLCanvasElement {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, x0, y0, w, h, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), p = d.data, seen = new Uint8Array(w * h);
    const ramp = (of: Record<string, string>) => new Map(Object.entries(of).map(([k, v]) => { const [r, q, b] = k.split(',').map(Number); return [r << 16 | q << 8 | b, [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16))] as const; })), light = ramp(LIGHT), steel = ramp(STEEL), glow = ramp(GLOW);
    const heat = (i: number, by: typeof light) => { const o = i * 4, to = p[o + 3] > 200 && by.get(p[o] << 16 | p[o + 1] << 8 | p[o + 2]); if (!to) return false; p[o] = to[0]; p[o + 1] = to[1]; p[o + 2] = to[2]; seen[i] = 1; return true; };
    const air = (x: number, y: number, dx: number, dy: number) => { for (let k = 1; k <= THIN; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 0 || Y < 0 || X >= w || Y >= h || p[(Y * w + X) * 4 + 3] < 200) return true; } return false; }, open = (x: number, y: number) => ([[1, 0], [0, 1], [1, 1], [1, -1]] as const).some(([dx, dy]) => air(x, y, dx, dy) && air(x, y, -dx, -dy));
    const lit: number[] = []; for (let i = 0; i < w * h; i++) if (heat(i, light)) lit.push(i);
    let edge: number[] = []; for (const i of lit) { const x0 = i % w, y0 = (i - x0) / w; for (let y = -NEXT; y <= NEXT; y++) for (let x = -NEXT; x <= NEXT; x++) { const X = x0 + x, Y = y0 + y, n = Y * w + X; if (Math.abs(x) + Math.abs(y) <= NEXT + 1 && X >= 0 && X < w && Y >= 0 && Y < h && !seen[n] && heat(n, steel)) edge.push(n); } }
    for (let k = 0; k < TIP && edge.length; k++) { const on: number[] = []; for (const i of edge) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i % w + dx, y = Math.floor(i / w) + dy, n = y * w + x; if (x >= 0 && x < w && y >= 0 && y < h && !seen[n] && open(x, y) && heat(n, steel)) on.push(n); } edge = on; }
    this.hot.set(c, seen.reduce<number[]>((l, on, i) => (on && l.push(i), l), []));
    for (let i = 0; i < w * h; i++) if (!seen[i]) heat(i, glow);
    g.putImageData(d, 0, 0); return c;
  }

  /* ---------- under the figures ---------- */
  under(w: World) {
    const v = this.v, cam = w.cam, c = v.g, t = v.time;
    if (w.slag.pools.length && !w.great) { // the light they throw on the plates around them
      for (const p of w.slag.pools) { const k = Math.min(1, p.t / 8, (p.life - p.t) / 60), r = p.r * 2.6; cast(c, 'fire', p.x - cam, TOP + p.z, r, r * .42, .34 * k * (.86 + Math.sin(t / 5 + p.x) * .14)); }
      for (const p of [...w.slag.pools].sort((a, b) => a.z - b.z)) if (!p.run) this.pool(p.x - cam, TOP + p.z, p.r, p.t, p.life);
      for (const l of streams(w.slag.pools)) this.stream(l, cam);
    }
    for (const b of w.slag.blobs) if (b.t > 0 && !b.home) { const k = b.t / b.long, x = b.to[0] - cam, y = TOP + b.to[1]; cast(c, 'fire', x, y, 18 + Math.floor(k * 4) * 5, 7 + Math.floor(k * 4) * 2, .5 + k * .5); v.falls(x, y, 6 + k * 8); }
    const s = w.sevrin; if (s?.move === 'pour' && s.step < 2) { // the crack in the plates through which it will run lights up from his feet onwards
      const y = Math.round(TOP + w.smith.lane), from = s.x - cam + s.face * 66, on = s.step ? 330 : s.t * 10.5, tone = TONES.iron, at = (n: number) => y + crack(Math.round(s.x + s.face * (66 + n)));
      for (let n = 0; n < on; n += 60) cast(c, 'fire', from + s.face * (n + 30), y, 46, 11, .16 + Math.min(.3, (on - n) / 500));
      for (let n = 0; n < on; n++) { if (grain(n * .31, 9.1) < .17) continue; const back = on - n, k = back < 10 ? 0 : back < 34 ? 1 : grain(n * .2, t * .16) > .5 ? 2 : 3, x = from + s.face * n; v.ink.dot(x, at(n), v.ink.color(tone[k])); if (grain(n * .23, 2.7) > .56) v.ink.dot(x, at(n) + 1, v.ink.color(tone[Math.min(4, k + 1)])); if (n % 23 === 7) for (let q = 1; q < 3 + n % 5; q++) v.ink.dot(x + s.face * (q >> 1), at(n) + (n % 2 ? q : -q), v.ink.color(tone[Math.min(4, k + 1 + (q > 3 ? 1 : 0))])); }
    }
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
  /** Molten iron in a crack: one stream, wide where the plates have given way and narrow where they haven't, that runs on under its own skin. Here and there some of it gets away along a joint. */
  private stream(l: readonly Pool[], cam: number) {
    const i = this.v.ink, tone = TONES.iron, t = this.v.time, dir = l[0].run!, a = l[0], b = l[l.length - 1], y = Math.round(TOP + a.z), left = Math.max(cam - 8, Math.min(a.x, b.x) - a.r), right = Math.min(cam + 648, Math.max(a.x, b.x) + a.r);
    const old = (x: number): readonly [age: number, cool: number] => { let near = l[0], far = Infinity; for (const p of l) { const d = Math.abs(p.x - x); if (d < far) { far = d; near = p; } } const age = near.t - (x - near.x) * dir / 7.4; return [age, Math.max(0, (age / near.life - .5) * 2)]; };
    for (let x = Math.floor(left); x <= right; x++) {
      const [age, cool] = old(x); if (age <= 0) continue; const ends = Math.min(1, (x - left + 1) / 9, (right - x + 1) / 9), open = 1 - (1 - Math.min(1, age / 10)) ** 2, own = 2.4 + 5.4 * grain(x * .052, 8.7) ** 1.4 + 1.8 * grain(x * .21, 3.1), h = own * open * ends * (1 - cool * .3), mid = y + crack(x);
      for (let dy = -Math.ceil(h * .7); dy <= h; dy++) { const d = Math.abs(dy) / (dy < 0 ? h * .7 : h); if (d > 1 && dy) continue; const n = grain((x - dir * t * .5) * .13, dy * .45 + 2.2), deep = d * d * 3.5 + (n - .5) * 2.1 + cool * 2.8 - (age < 9 ? 1.2 : 0); if (cool > .82 && n > 1.6 - cool) continue; i.dot(x - cam, mid + dy, i.color(deep > 3.6 ? '#1c0f10' : tone[Math.max(0, Math.min(4, Math.floor(deep + .4)))])); }
      const cell = Math.floor(x / 19), first = x === cell * 19 + Math.floor(grain(cell * 5.3, 1.7) * 17), much = grain(cell * 3.9, 6.1); if (!first || age < 7) continue;
      if (much > .52) { const down = grain(cell * 2.3, 9.4) > .42 ? 1 : -1, long = Math.min(age - 7, 4 + much * 11) | 0; for (let k = 1; k <= long; k++) { const fx = x + dir * Math.round(k * .9 + (grain(k * .7, cell) - .5) * 2), fy = mid + down * Math.round(own * .5 + k * .42), c = i.color(cool > .25 || k < long * .3 && cool > .1 ? '#1c0f10' : tone[k === long ? 1 : k > long * .55 ? 2 : 3]); i.dot(fx - cam, fy, c); if (k === long && much > .7) i.dot(fx + dir - cam, fy, c); } }
      if (cool < .7) { const at = (age + cell * 11) % 41, high = Math.sin(at / 41 * Math.PI) ** 2 * (3 + much * 10) * (1 - cool); for (let k = 0; k < high; k++) { i.dot(x - cam + Math.round(Math.sin((age + k * 5) / 6 + cell) * k * .17), mid - k, i.color(tone[k < high * .35 ? 1 : k < high * .7 ? 2 : 3])); if (k < high * .4) i.dot(x + 1 - cam, mid - k, i.color(tone[2])); } }
    }
  }
  /** Molten iron on the plates: it has run apart in fingers and thrown drops around itself, is white where it is thickest, and a black skin closes over it from the edge. */
  pool(x: number, y: number, r: number, age: number, life: number) {
    const i = this.v.ink, tone = TONES.iron, open = 1 - (1 - Math.min(1, age / 9)) ** 2, cool = Math.max(0, (age / life - .5) * 2), R = r * open, ry = R * .34, seed = Math.round((x + this.v.pan) * .37) % 89; if (R <= 1 || x < -R * 1.4 - 4 || x > 644 + R * 1.4) return;
    const far = (w: number) => .76 + .46 * grain(Math.cos(w) * 1.7 + seed, Math.sin(w) * 1.7 + seed * .6) + .26 * grain(Math.cos(w) * 5 + seed, Math.sin(w) * 5) ** 2; // how far it has run to this side
    for (let dy = -Math.ceil(ry * 1.4); dy <= ry * 1.4; dy++) for (let dx = -Math.ceil(R * 1.4); dx <= R * 1.4; dx++) {
      const u = dx / R, q = dy / ry, d = Math.hypot(u, q) / far(Math.atan2(q, u)); if (d > 1) continue; const n = grain((dx + x + this.v.pan) * .16 + age * .03, dy * .5 - age * .02), deep = d * d * 3.5 + (n - .5) * 1.5 + cool * 2.8; if (cool > .82 && n > 1.6 - cool) continue;
      i.dot(x + dx, y + dy, i.color(deep > 3.7 ? '#1c0f10' : tone[Math.max(0, Math.min(4, Math.floor(deep + .45)))]));
    }
    for (let f = 0; f < 7; f++) { const w = f * .9 + seed, k = (1.12 + grain(f * 3.7, seed) * .5) * R, dx = Math.round(Math.cos(w) * k), dy = Math.round(Math.sin(w) * k * .34), l = 1 + Math.floor(grain(f * 1.9, seed + 4) * 3.4), c = i.color(cool > .3 ? '#1c0f10' : tone[cool > .1 || l < 2 ? 3 : 2]); for (let o = 0; o < l; o++) i.dot(x + dx + o, y + dy, c); if (l > 2) i.dot(x + dx + 1, y + dy - 1, c); }
    if (cool < .7) for (let f = 0; f < 4; f++) { const at = (age * .9 + f * 13) % 34, h = Math.sin(at / 34 * Math.PI) * (6 + (f * 7 + Math.floor(x)) % 6) * (1 - cool), fx = x + (grain(f * 3.1, x * .2) - .5) * R * 1.5; for (let k = 0; k < h; k++) i.dot(fx + Math.sin((age + k * 5) / 6 + f) * k * .16, y - k, i.color(tone[k < h * .3 ? 1 : k < h * .7 ? 2 : 3])); }
  }

  /* ---------- in front of them ---------- */
  over(w: World) {
    const v = this.v, i = v.ink, cam = w.cam;
    for (const b of w.slag.blobs) if (b.t > 0) {
      const x = b.x - cam, y = TOP + b.z - b.y, u = b.t / b.long, vx = (b.to[0] - b.from[0]) / b.long, vy = b.cold ? -b.from[2] * 2 * u / b.long : -b.from[2] / b.long + 4 * b.high * (1 - 2 * u) / b.long;
      this.drop(x, y, vx, vy, b.t, b.cold);
    }
    i.flush(v.g); if (w.smith.grasp) this.dark(w, false);
  }
  /** Molten iron on its way through the air: one drop, drawn out as long as it is fast, and its thread cools first. `vy`: how fast it rises. */
  drop(x: number, y: number, vx: number, vy: number, t: number, cold = false, big = 1) {
    const i = this.v.ink, tone = TONES.iron, fast = Math.max(.01, Math.hypot(vx, vy)), long = Math.min(30, 7 + fast * 3.2) * big;
    for (let q = Math.floor(long); q >= 0; q--) { const k = q / long, r = (q ? 4.4 * (1 - k) ** .62 * (.8 + grain(q * .45, t * .5) * .36) : 4) * big, qx = x - vx / fast * q, qy = y + vy / fast * q; if (k > .6 && grain(q * .7, t) < .32) continue; const c = i.color(cold && k > .3 ? tone[4] : tone[k < .28 ? 1 : k < .64 ? 2 : 3]); for (let dy = -Math.floor(r); dy <= r; dy++) for (let dx = -Math.floor(r); dx <= r; dx++) if (dx * dx + dy * dy <= r * r + .4) i.dot(qx + dx, qy + dy, c); }
    const m = Math.round(2 * big); if (!cold) for (let dy = -m; dy <= m; dy++) for (let dx = -m; dx <= m; dx++) if (dx * dx + dy * dy < m * m + 1) i.dot(x + dx, y + dy, i.color(tone[0]));
  }
  /** A blow of his hammer runs out over the hot plates to all sides: small flames stand up where it is, and what it has passed glows a while. */
  runs(q: { x: number; z: number; r: number }, cam: number) {
    const i = this.v.ink, x = Math.round(q.x - cam), y = Math.round(TOP + q.z), t = this.v.time, tone = TONES.iron, r = q.r, fade = Math.max(.42, 1 - r / 330);
    for (let v = -Math.ceil(r * FLAT); v <= r * FLAT; v += 2) for (let u = -Math.ceil(r); u <= r; u += 3) { if (y + v < 238 || y + v > 358 || x + u < 0 || x + u > 640) continue; const back = r - Math.hypot(u, v / FLAT); if (back < 0 || back > EMBERS) continue; const g = grain((q.x + u) * 1.31, v * 2.7 + q.z); if (g < .6 + back / EMBERS * .3) continue; const a = i.color(tone[Math.min(4, 1 + Math.floor(back / EMBERS * 3.4 + (1 - fade)))]); i.dot(x + u, y + v, a); if (g > .86) i.dot(x + u + 1, y + v, a); }
    for (const front of [false, true]) for (let u = -Math.round(r); u <= r; u++) {
      if (x + u < -2 || x + u > 642) continue; const arch = (n: number) => Math.round(Math.sqrt(Math.max(0, r * r - n * n)) * FLAT) * (front ? 1 : -1), ya = y + arch(u), yb = y + arch(Math.min(r, u + 1)), low = Math.max(ya, yb), high = Math.min(ya, yb); if (low < 238) continue;
      const way = Math.asin(Math.max(-1, Math.min(1, u / Math.max(1, r)))) * r * (front ? 1 : -1), n = grain(way * .11 + 50, t * .13) * .6 + grain(way * .37 + 20, t * .29) * .4, up = Math.floor(Math.max(0, n - .32) ** 1.15 * 34 * fade); if (up < 1) continue;
      for (let v = high; v <= low; v++) i.dot(x + u, v, i.color(tone[n > .5 ? 0 : 1])); for (let k = 1; k <= up; k++) i.dot(x + u + Math.round(Math.sin(k * .6 + way) * k * .08), high - k, i.color(tone[k < up * .34 ? 1 : k < up * .7 ? 2 : 3]));
    }
  }
  /** So many times has it been the same: three strokes beside his life, and the sign of the blow he means. When the third is there his hammer gleams red: that one he knows by now. */
  marks(w: World, s: Actor) {
    const m = w.smith, v = this.v, i = v.ink; if (!m.marks || m.age > (m.marks === 3 ? 54 : 900) || m.grasp || s.hp <= 0 || w.scene || w.great) return;
    const done = m.marks === 3, x = 168, y = 332, fresh = m.age < 12, black = i.color('#0a0608'); if (done) { const at = lifted(v, s, w), k = m.age % 27 / 4.5; if (at) v.flares.put(v.g, 'glint', k, at[0], at[1], 3, 'blood', s.face < 0 ? 1 : -1); }
    for (let k = 0; k < 3; k++) { const lit = k < m.marks, sx = x - 50 + k * 11, new1 = k === m.marks - 1 && fresh, c = i.color(done ? m.age % 8 < 4 ? '#ffffff' : '#f0304a' : lit ? new1 ? '#ffffff' : '#ffb340' : '#3a2724'); for (let q = -1; q <= 13; q++) for (let o = -1; o <= 2; o++) i.dot(sx + 3 - Math.round(q * .22) + o, y + q, o < 0 || o > 1 || q < 0 || q > 12 ? black : c); }
    i.flush(v.g); const sign = KIND[m.of]; if (sign && !(done && m.age % 8 < 4)) { const c = v.g; c.setTransform(1, 0, 0, 1, 0, 0); v.hud.put(c, fresh || done ? 'box1' : 'box', x * 2 - 22, y * 2 - 8); v.hud.icon(c, sign, x * 2, y * 2 + 13); c.setTransform(2, 0, 0, 2, 0, 0); }
  }
  /** Black water in the floor and the hands in it. */
  /** How deep it has him, in units. On his feet hardly at all, on his knees up to the belt. It throws him on his face, and then he goes flat, and his hand last of all. */
  has(a: Actor, w: World): number {
    const d = w.smith.grasp?.depth ?? 0, beat = w.beat(a), flat = 5 + Math.max(0, d - .66) / .34 * 31; return beat < 2 ? d * 8 : beat < 4 ? 2.2 + Math.max(0, d - .28) / .38 * 9.8 : beat > 4 ? flat : Math.max(flat, 12 - w.into(a) * 1.5);
  }
  private dark(w: World, behind: boolean) {
    const g = w.smith.grasp!, v = this.v, i = v.ink, age = g.t - DRAG.come; if (age < 0) return; const x = g.x - w.cam, y = TOP + g.z, shut = Math.max(0, g.after - 30) / 60, wide = Math.min(1, age / 26) * Math.max(0, 1 - shut); if (wide <= 0) return;
    if (behind) {
      const R = 78 * wide, ry = 20 * wide; for (let dy = -Math.ceil(ry); dy <= ry; dy++) { const q = dy / ry, e = R * Math.sqrt(Math.max(0, 1 - q * q)) * (.93 + grain(dy * .6, age * .04) * .12), n = Math.round(e); for (let dx = -n; dx <= n; dx++) { const rim = Math.abs(dx) > n - 2 || Math.abs(q) > .93, wave = grain((dx + age * .25) * .06, dy * .6 + age * .03); i.dot(x + dx, y + dy, i.color(rim ? '#2c4a5c' : wave > .72 ? '#14303c' : '#03060a')); } } i.flush(v.g);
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
    const v = this.v, h = w.hero; if (w.hot <= 0 || w.now(h).gone || w.hot < 90 && v.time % 3) return; const at = v.steel(w); if (!at) return;
    v.bit(h.x + h.face * at[0], TOP + h.z - h.y + at[1], (Math.random() - .5) * .7, -.5 - Math.random() * 1.1, 16 + Math.random() * 22, ['#ffeaa4', '#ffb340', '#e2621e', '#a5321a'][Math.random() * 4 | 0], -.02);
  }
}
