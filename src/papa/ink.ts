// Everything that flies, burns or tears: painted straight into whole pixels, in five flat tones, never blended.
// The fight is measured in units of 640x360 and painted on 1280x720 pixels, two for each unit, like the figures. Everything here is told
// where to go in units and works in pixels.

/** Units across and down, and pixels in a unit. */
const W = 640, H = 360;
export const FINE = 2;
const PW = W * FINE, PH = H * FINE;
const pack = (s: string) => { const n = parseInt(s.slice(1), 16); return (0xff000000 | (n & 255) << 16 | n & 0xff00 | n >> 16) >>> 0; };
/** Five tones each, light to dark. */
export const TONES = {
  cold: ['#ffffff', '#cfeaff', '#68b2f4', '#2c5fb8', '#1a2a63'],
  blood: ['#ffffff', '#ffb3b0', '#f0304a', '#a5132f', '#520a22'],
  iron: ['#ffffff', '#ffeaa4', '#ffb340', '#e2621e', '#7a2414'],
  sea: ['#ffffff', '#b6fff6', '#3ad8d6', '#148093', '#0c3f58'],
  storm: ['#ffffff', '#ddd0ff', '#a07cf0', '#5a3fae', '#2a1e58'],
  night: ['#4a6fae', '#22355c', '#141f38', '#0c1424', '#070c17'],
  smoke: ['#dfe5f2', '#aeb7ce', '#7a83a2', '#50587a', '#343a58'],
  soot: ['#77706e', '#575053', '#3d373c', '#2a252b', '#1b171d'],
} as const;
export type Tone = keyof typeof TONES;
const INK = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.map(pack)])) as Record<Tone, number[]>;

/** One slice of the way the blade went: tip, root, and how far along the stroke it lies. */
export interface Slice { tx: number; ty: number; rx: number; ry: number; age: number; cut: boolean; s: number; behind?: boolean }
export const TRAIL = 17;

/* a small field of soft noise; stretched along a stroke it looks like the hairs of a brush */
const N = 64, field = new Float32Array(N * N);
{ let q = 77; for (let i = 0; i < N * N; i++) { q = q * 16807 % 2147483647; field[i] = q / 2147483647; } }
export function grain(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), at = (a: number, b: number) => field[(b & N - 1) * N + (a & N - 1)];
  const p = at(xi, yi), q = at(xi, yi + 1); return p + (at(xi + 1, yi) - p) * u + (q + (at(xi + 1, yi + 1) - q) * u - p - (at(xi + 1, yi) - p) * u) * v;
}

export class Ink {
  private sheet = document.createElement('canvas'); private g: CanvasRenderingContext2D; private data: ImageData; private px: Uint32Array;
  private x0 = PW; private y0 = PH; private x1 = -1; private y1 = -1; private named = new Map<string, number>();
  constructor() { this.sheet.width = PW; this.sheet.height = PH; this.g = this.sheet.getContext('2d')!; this.data = this.g.createImageData(PW, PH); this.px = new Uint32Array(this.data.data.buffer); }
  color(s: string) { let n = this.named.get(s); if (n === undefined) this.named.set(s, n = pack(s)); return n; }
  /** One pixel of the screen. */
  private pixel(x: number, y: number, c: number) {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= PW || y >= PH) return; this.px[y * PW + x] = c;
    if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
  }
  /** One unit: a square of four pixels, for signs, ropes and drops. */
  dot(x: number, y: number, c: number) { x = Math.round(x * FINE); y = Math.round(y * FINE); this.pixel(x, y, c); this.pixel(x + 1, y, c); this.pixel(x, y + 1, c); this.pixel(x + 1, y + 1, c); }
  /** A single pixel at a place given in units. */
  speck(x: number, y: number, c: number) { this.pixel(x * FINE, y * FINE, c); }
  /** Puts what was painted onto the picture, whose own measure is units, and starts with a clean sheet. */
  flush(to: CanvasRenderingContext2D) {
    if (this.x1 < 0) return; const w = this.x1 - this.x0 + 1, h = this.y1 - this.y0 + 1;
    this.g.putImageData(this.data, 0, 0, this.x0, this.y0, w, h); to.drawImage(this.sheet, this.x0, this.y0, w, h, this.x0 / FINE, this.y0 / FINE, w / FINE, h / FINE);
    for (let y = this.y0; y <= this.y1; y++) this.px.fill(0, y * PW + this.x0, y * PW + this.x1 + 1); this.g.clearRect(this.x0, this.y0, w, h);
    this.x0 = PW; this.y0 = PH; this.x1 = this.y1 = -1;
  }

  line(ax: number, ay: number, bx: number, by: number, c: number) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * FINE)); for (let i = 0; i <= n; i++) this.dot(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, c); }
  /** A long cut, thick in the middle and sharp at both ends. `gaps` (0 to 1) tears it apart. */
  needle(x: number, y: number, a: number, long: number, wide: number, core: number, rim: number, gaps = 0) {
    x *= FINE; y *= FINE; long *= FINE; wide *= FINE; const ux = Math.cos(a), uy = Math.sin(a), n = Math.ceil(long), steep = Math.abs(uy) > Math.abs(ux);
    for (let i = 0; i <= n; i++) {
      const t = i / n * 2 - 1, h = wide / 2 * (1 - Math.pow(Math.abs(t), 1.5)), px = x + ux * t * long / 2, py = y + uy * t * long / 2, m = Math.round(h), edge = Math.max(1, m - (m > 4 ? 1 : 0));
      if (gaps && grain(i * .1, x * .05 + y * .5) < gaps) continue;
      for (let j = -m; j <= m; j++) this.pixel(steep ? px + j : px, steep ? py : py + j, Math.abs(j) >= edge ? rim : core);
    }
  }
  /** A thin ring that breaks up as it opens. */
  ring(x: number, y: number, r: number, ry: number, c: number, gaps = 0) {
    const n = Math.ceil(r * 7 * FINE); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (gaps && grain(i / n * 26, r * .05) < gaps) continue; this.dot(x + Math.cos(a) * r, y + Math.sin(a) * ry, c); }
  }
  /** Splinters of light thrown out from a blow. */
  spikes(x: number, y: number, size: number, k: number, turn: number, tone: Tone) {
    const c = INK[tone], n = 11, out = 1 - Math.pow(1 - k, 2.2);
    for (let i = 0; i < n; i++) {
      const a = turn + (i + (grain(i * 3.7, turn * 9) - .5) * .9) / n * Math.PI * 2, long = size * (.35 + grain(i * 5.3, turn * 5) * .75) * (1 - k * .75), r = size * (.2 + out * .95) + long / 2;
      this.needle(x + Math.cos(a) * r, y + Math.sin(a) * r * .86, a, long, k < .3 ? 4 : k < .65 ? 2.6 : 1, c[k < .22 ? 0 : k < .55 ? 1 : 2], c[k < .22 ? 1 : k < .55 ? 2 : 3], k > .7 ? (k - .7) * 2.4 : 0);
    }
  }
  /** Four thin rays: steel catching the light. */
  star(x: number, y: number, size: number, k: number, tone: Tone) {
    const c = INK[tone], s = size * (1 - k * .8); this.needle(x, y, 0, s * 2.4, k < .4 ? 3 : 1, c[0], c[1]); this.needle(x, y, Math.PI / 2, s * 1.7, k < .4 ? 3 : 1, c[0], c[1]);
    if (k < .5) for (const a of [.785, 2.356]) this.needle(x, y, a, s * .8, 1, c[1], c[1]);
  }
  /** The mark a cut leaves on whoever it hit. */
  gash(x: number, y: number, a: number, long: number, age: number, life: number, tone: Tone) {
    const c = INK[tone], k = age / life, l = long * (age < 1 ? .7 : 1 - Math.max(0, k - .45) * .7);
    if (age < 2) this.needle(x, y, a, l, 5, c[0], c[1]); else if (age < 5) this.needle(x, y, a, l, 3, c[1], c[2]); else this.needle(x, y, a, l, 1, c[k < .7 ? 2 : 3], c[2], k > .6 ? (k - .6) * 2 : 0);
  }
  /** A ball of dust with a lit top; holes eat it from the inside until only crumbs are left. */
  puff(x: number, y: number, r: number, k: number, seed: number, tone: Tone = 'smoke') {
    x *= FINE; y *= FINE; const c = INK[tone], R = r * FINE * (.55 + .6 * (1 - Math.pow(1 - k, 2))), n = Math.ceil(R * 1.5), low = Math.min(n, Math.floor(r * FINE * .42)), lobes = [[0, 0, .8], [-.62, .16, .55], [.6, .2, .52], [-.2, -.42, .5], [.32, -.3, .46]].map((l, i) => [l[0] * (.8 + grain(seed, i) * .5), l[1], l[2] * l[2]]);
    for (let dy = -n; dy <= low; dy++) for (let dx = -n; dx <= n; dx++) {
      const u = dx / R, v = dy / R; let deep = 9; for (let i = 0; i < 5; i++) { const l = lobes[i], a = u - l[0], b = v - l[1], d = (a * a + b * b) / l[2]; if (d < deep) deep = d; }
      if (deep > 1) continue; deep = Math.sqrt(deep);
      const w = grain((dx + seed * 7) * .17, (dy + seed * 3) * .17) * .8 + grain(dx * .5 + seed, dy * .5) * .2; if (w < (k - .28) * 1.45) continue;
      this.pixel(x + dx, y + dy, c[Math.max(0, Math.min(3, Math.floor(1.35 + v * 1.5 + u * .4 + deep * .35 + k * 1.1)))]);
    }
  }
  /** The light behind the blade as one stroke of a broad, dry brush: bright at the edge, torn on the inside. It hangs in the air and falls to pieces. */
  stroke(t: Slice[], cam: number, tone: Tone) {
    const c = INK[tone];
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i]; if (b.cut) continue;
      const wide = Math.hypot(b.tx - b.rx, b.ty - b.ry) * FINE, n = Math.max(1, Math.ceil(Math.max(Math.hypot(a.tx - b.tx, a.ty - b.ty), Math.hypot(a.rx - b.rx, a.ry - b.ry)) * 1.15 * FINE)), m = Math.ceil(wide * 1.12);
      for (let p = 0; p < n; p++) {
        const u = p / n, tx = a.tx + (b.tx - a.tx) * u - cam, ty = a.ty + (b.ty - a.ty) * u, dx = a.rx + (b.rx - a.rx) * u - cam - tx, dy = a.ry + (b.ry - a.ry) * u - ty, k = (a.age + (b.age - a.age) * u) / TRAIL, s = a.s + (b.s - a.s) * u, reach = .3 + .62 * Math.min(1, (i + u) / 9);
        for (let j = 0; j <= m; j++) {
          const v = j / m / reach; if (v > 1) break;
          const w = grain(s * .04, j * .27) * .64 + grain(s * .13, j * .62 + 20) * .36; if (w < k * 1.12 - .16 + v * v * (.34 + k * .5)) continue;
          this.pixel((tx + dx * j / m) * FINE, (ty + dy * j / m) * FINE, c[j < 3 && k < .5 ? 0 : Math.max(0, Math.min(4, Math.floor(.55 + v * 2.5 + k * 2.3 + (w - .5) * 2.1)))]);
        }
      }
    }
  }
  /** The wall of water (or of sparks) a blow sends over the ground: a bright foot and a ragged crest. */
  surge(x: number, y: number, r: number, fade: number, tone: Tone = 'sea') {
    const c = INK[tone], n = Math.ceil(r * 5.4 * FINE);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, px = x + Math.cos(a) * r; if (px < -2 || px > W + 2) continue;
      const py = y + Math.sin(a) * r * .3; if (py < 236) continue; const w = grain(i * .11 * 160 / n * 3 * FINE, r * .12) * .84 + grain(i * .31, r * .2) * .16, up = Math.floor(w * w * 17 * FINE * fade), X = px * FINE, Y = py * FINE;
      for (let j = 0; j <= up; j++) this.pixel(X, Y - j, c[j > up - 2 ? 0 : j > up * .55 ? 1 : 2]); for (let j = 1; j < 3; j++) this.pixel(X, Y + j, c[3]); if (w > .4) for (let j = 3; j < 5; j++) this.pixel(X, Y + j, c[4]);
    }
  }
}
