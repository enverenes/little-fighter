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
  cold: ['#f4f7ee', '#d3dcd6', '#93a3a8', '#566473', '#2c3344'],
  blood: ['#ffe9d8', '#f0563f', '#c01a26', '#7d0e1e', '#3d0815'],
  iron: ['#fff6d8', '#ffd98a', '#e79a3c', '#b4501f', '#5e2018'],
  sea: ['#eefbea', '#a9d9c8', '#5aa09c', '#2f5f68', '#1a3642'],
  storm: ['#fbf4ff', '#d9c8ea', '#9686aa', '#574b6e', '#2c2444'],
  night: ['#5b6c93', '#2b334b', '#141f38', '#0c1424', '#070c17'],
  smoke: ['#dfe5f2', '#aeb7ce', '#7a83a2', '#50587a', '#343a58'],
  soot: ['#77706e', '#575053', '#3d373c', '#2a252b', '#1b171d'],
  tide: ['#cfe0f0', '#a9c4dc', '#5f82a6', '#38537a', '#1d2f4d'],
  amber: ['#f6dca2', '#dcb676', '#a97f4c', '#775637', '#4c382a'],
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

/** Where one flat patch ends and the next begins: a hard edge that wanders a little, as if cut by hand. x and y in dots of the picture. */
export const cut = (x: number, y: number) => .5 + (grain(x * .21, y * .33) - .5) * .5;

/** The sheet is looked after in strips of so many pixels. */
const STRIP = 64, STRIPS = Math.ceil(PW / STRIP);
/** What has been drawn from is copied as a whole before anybody writes on it again. So a small thing goes over a small sheet: the first it fits on. */
const SHEETS = [[128, 128], [320, 200], [PW, 100], [128, PH], [PW, PH]] as const;
/** Every unit of the picture is two whole pixels, and it doesn't begin between two of them. */
const straight = (c: CanvasRenderingContext2D) => { const m = c.getTransform(); return m.a === FINE && m.d === FINE && !m.b && !m.c && m.e % 1 === 0 && m.f % 1 === 0; };
export class Ink {
  private sheets = SHEETS.map(([w, h]) => { const m = document.createElement('canvas'); m.width = w; m.height = h; return m.getContext('2d')!; }); private data = this.sheets[0].createImageData(PW, PH); private px = new Uint32Array(this.data.data.buffer);
  /** How far up and down there is anything, strip by strip. */ private top = new Int16Array(STRIPS).fill(PH); private low = new Int16Array(STRIPS).fill(-1); private named = new Map<string, number>();
  color(s: string) { let n = this.named.get(s); if (n === undefined) this.named.set(s, n = pack(s)); return n; }
  /** One pixel of the screen. */
  private pixel(x: number, y: number, c: number) {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= PW || y >= PH) return; this.px[y * PW + x] = c;
    x >>= 6; if (y < this.top[x]) this.top[x] = y; if (y > this.low[x]) this.low[x] = y;
  }
  /** One unit: a square of four pixels, for signs, ropes and drops. */
  dot(x: number, y: number, c: number) { x = Math.round(x * FINE); y = Math.round(y * FINE); this.pixel(x, y, c); this.pixel(x + 1, y, c); this.pixel(x, y + 1, c); this.pixel(x + 1, y + 1, c); }
  /** A single pixel at a place given in units. */
  speck(x: number, y: number, c: number) { this.pixel(x * FINE, y * FINE, c); }
  /** Puts what was painted onto the picture, whose own measure is units, and starts with a clean sheet. */
  flush(to: CanvasRenderingContext2D) {
    const { top, low } = this; let a = 0, plain: boolean | undefined; while (a < STRIPS && low[a] < 0) a++;
    while (a < STRIPS) { // two thin things far apart are two small pieces and not everything between them; where the picture itself is stretched it stays one, or one would see the joint
      let b = a, y0 = top[a], y1 = low[a], own = y1 - y0 + 1; for (let k = a + 1; k < STRIPS; k++) { if (low[k] < 0) continue; const p = Math.min(y0, top[k]), q = Math.max(y1, low[k]), sum = own + low[k] - top[k] + 1; if ((q - p + 1) * (k - a + 1) > sum * 1.5 + 200 && (plain ??= straight(to))) break; b = k; y0 = p; y1 = q; own = sum; }
      const x = a * STRIP, w = (b - a + 1) * STRIP, h = y1 - y0 + 1, g = this.sheets[SHEETS.findIndex(([m, n]) => w <= m && h <= n)]; g.putImageData(this.data, -x, -y0, x, y0, w, h); to.drawImage(g.canvas, 0, 0, w, h, x / FINE, y0 / FINE, w / FINE, h / FINE);
      for (let y = y0; y <= y1; y++) this.px.fill(0, y * PW + x, y * PW + x + w); top.fill(PH, a, b + 1); low.fill(-1, a, b + 1); a = b + 1; while (a < STRIPS && low[a] < 0) a++;
    }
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
  /** A thin ring, one unit wide. */
  ring(x: number, y: number, r: number, ry: number, c: number) { const n = Math.ceil(r * 7 * FINE); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.dot(x + Math.cos(a) * r, y + Math.sin(a) * ry, c); } }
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
  /** The light behind the blade as one stroke of a broad, dry brush: bright at the edge, torn on the inside, pointed at both ends. It hangs in the air and falls to pieces, a few pictures in all. */
  stroke(t: Slice[], cam: number, tone: Tone) {
    const c = INK[tone];
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i]; if (b.cut) continue;
      const wide = Math.hypot(b.tx - b.rx, b.ty - b.ry) * FINE, n = Math.max(1, Math.ceil(Math.max(Math.hypot(a.tx - b.tx, a.ty - b.ty), Math.hypot(a.rx - b.rx, a.ry - b.ry)) * 1.15 * FINE)), m = Math.ceil(wide * 1.12);
      for (let p = 0; p < n; p++) {
        const u = p / n, held = Math.floor((a.age + (b.age - a.age) * u) / 3) * 3, tx = a.tx + (b.tx - a.tx) * u - cam, ty = a.ty + (b.ty - a.ty) * u, dx = a.rx + (b.rx - a.rx) * u - cam - tx, dy = a.ry + (b.ry - a.ry) * u - ty, k = held / TRAIL, s = a.s + (b.s - a.s) * u, reach = (.16 + .76 * Math.min(1, (i + u) / 9)) * Math.min(1, .35 + (t.length - i - u) * .3);
        for (let j = 0; j <= m; j++) {
          const v = j / m / reach; if (v > 1) break;
          const q = j >> 1, w = grain(s * .04, q * .54) * .7 + grain(Math.floor(s / 4) * .5, q * .9 + 20) * .3; if (w < k * 1.12 - .16 + v * v * (.34 + k * .5)) continue;
          this.pixel((tx + dx * j / m) * FINE, (ty + dy * j / m) * FINE, c[j < 3 && k < .5 ? 0 : Math.max(0, Math.min(4, Math.floor(.55 + v * 2.5 + k * 2.3 + (w - .5) * 2.1)))]);
        }
      }
    }
  }
  /** A ring that runs out over still water: one thread of foam, seen flat, which tears the farther it comes. `k`: how far, 0 to 1. */
  swell(x: number, y: number, r: number, k: number, seed: number, tone: Tone = 'tide') {
    const c = INK[tone], X = x * FINE, Y = y * FINE, R = r * FINE * (.42 + .58 * k), n = Math.ceil(R * 6.4), lump = 4 + r / 18, torn = .3 + k * .42;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, s = Math.sin(a), w = grain(a * lump + seed * 9, seed * 3.7 + k) * .72 + grain(a * lump * 5 + 31, seed * 1.9) * .28; if (w < torn) continue;
      const deep = (w - torn) * (s > 0 ? 9 : 5) * (1 - k * .5), m = 1 + Math.floor(deep); for (let j = 0; j < m; j++) this.pixel(X + Math.cos(a) * R, Y + s * R * .2 + j, c[Math.min(4, j + (k > .55 ? 2 : k > .25 || s < 0 ? 1 : 0))]);
    }
  }
  /** The wall of water (or of sparks) a blow sends over the ground: a bright foot and a crest in blocks of three pixels. A crest stands for a moment before it changes. */
  surge(x: number, y: number, r: number, fade: number, tone: Tone = 'sea') {
    const c = INK[tone], B = 3, R = r * FINE, X = x * FINE, Y = y * FINE, held = Math.floor(r / 15), lump = 5.5 + r / 26;
    for (const front of [false, true]) for (let u = -R; u < R; u += B) {
      if (X + u < -4 || X + u > PW + 4) continue; const arch = (q: number) => Math.sqrt(Math.max(0, R * R - q * q)) * .3 * (front ? 1 : -1), ya = Y + arch(u), yb = Y + arch(Math.min(R, u + B)), low = Math.max(ya, yb), high = Math.min(ya, yb); if (low < 236 * FINE) continue;
      const a = Math.asin(Math.max(-1, Math.min(1, u / R))) * (front ? 1 : -1) + (front ? 0 : Math.PI), w = grain(a * lump + 40, held * 1.7 + 3) * .7 + grain(a * lump * 3.1 + 90, held * 2.9) * .3, up = Math.floor(Math.max(0, w - .22) ** 1.5 * 23 * FINE * fade / 2) * 2;
      for (let v = Math.round(high - up); v <= low + 4; v++) { const d = v - (high - up), t = v > low + 2 ? w > .45 ? 4 : -1 : v > low ? 3 : d < 2 ? 0 : v < high - up * .42 ? 1 : 2; if (t >= 0) for (let i = 0; i < B; i++) this.pixel(X + u + i, v, c[t]); }
    }
  }
}
