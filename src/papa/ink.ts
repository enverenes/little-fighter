// Everything that flies, burns or tears: painted straight into whole dots, in five flat tones, never blended.
// The fight is measured in units of 640x360 and painted on 1280x720 pixels, two for each unit, like the figures. A dot is a unit wide.

/** Units across and down, and pixels in a unit. */
const W = 640, H = 360;
export const FINE = 2;
/** So much of what lies in still water is seen under its skin at most. */
export const DEEP = 140;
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
  azure: ['#f0faff', '#a4dcff', '#4aa2ec', '#235fae', '#142f60'],
  /** The black water he calls up: no lamp of any place shines on it. */
  abyss: ['#dfeaf8', '#9ab6d8', '#5474a0', '#2d466a', '#17263e'],
  wood: ['#e3c795', '#b08b5c', '#7a5b3c', '#4d3827', '#2b2018'],
} as const;
export type Tone = keyof typeof TONES;
const INK = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.map(pack)])) as Record<Tone, number[]>;
/** What has no light of its own: it is seen in that of the place. */
const LENT = ['sea', 'tide', 'smoke', 'soot', 'wood', 'cold'] as const;

/** Where the first dot of the picture begins, 0 or half a unit to the right: the camera moves by half units, and what lies on the ground may not shake against it. */
let begins = 0; export const nets = (cam: number) => { begins = (Math.round(-cam * FINE) / FINE % 1 + 1) % 1; };
/** The nearest place across the picture where a dot can stand. */
export const on = (x: number) => Math.round(x - begins) + begins;
/** A piece of ground is so long, and closes into a ring: where it ends it goes on at its own beginning, so that a street of any length is laid of one and the same piece. */
export const LONG = 1080;
/** Where these pieces begin in the picture, up to `more` units beyond its edge. */
export const laid = (cam: number, more = 0) => { const at: number[] = []; for (let x = Math.floor(cam / LONG) * LONG; x < cam + 640 + more; x += LONG) at.push(x - cam); return at; };
/** A flat patch in whole dots, never thinner than one: from where, how wide and how high. */
export const patch = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => c.fillRect(on(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));

/** One slice of the way the blade went: tip, root, and how far along the stroke it lies. */
export interface Slice { tx: number; ty: number; rx: number; ry: number; age: number; cut: boolean; s: number }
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
  /** The palettes as they are seen here. */ readonly tones: Record<Tone, readonly number[]> = { ...INK }; /** Whose light lies on them. */ where = '';
  /** So far the picture has been moved down, in whole units (view.ts, tall). The sheet stays where the picture is. */ up = 0;
  /** Somebody comes to another place: what throws no light takes on the light of it. */
  comes(where: string, five: (colors: readonly string[], tone: typeof LENT[number]) => readonly string[], one: (color: string) => string) { if (where === this.where) return; this.where = where; this.one = one; this.airs.clear(); for (const t of LENT) this.tones[t] = five(TONES[t], t).map(pack); }
  private one = (color: string) => color; private airs = new Map<string, number>();
  /** A colour as it is seen here, for whatever flies through the air: drops, dust, splinters. */
  seen(s: string) { let n = this.airs.get(s); if (n === undefined) this.airs.set(s, n = pack(this.one(s))); return n; }
  color(s: string) { let n = this.named.get(s); if (n === undefined) this.named.set(s, n = pack(s)); return n; }
  /** One dot, as large as those of the drawings: four pixels. Wherever it is put, it falls into the net, so nothing here is ever finer than what is painted or lies half across it. */
  dot(x: number, y: number, c: number) {
    x = on(x) * FINE; y = Math.round(y + this.up) * FINE; if (x < -1 || y < 0 || x >= PW || y >= PH) return; const o = y * PW + x; if (x >= 0) this.px[o] = this.px[o + PW] = c; if (x < PW - 1) this.px[o + 1] = this.px[o + PW + 1] = c;
    const a = Math.max(0, x) >> 6, b = Math.min(PW - 1, x + 1) >> 6; if (y < this.top[a]) this.top[a] = y; if (y + 1 > this.low[a]) this.low[a] = y + 1; if (b !== a) { if (y < this.top[b]) this.top[b] = y; if (y + 1 > this.low[b]) this.low[b] = y + 1; }
  }
  /** Puts what was painted onto the picture, whose own measure is units, and starts with a clean sheet. */
  flush(to: CanvasRenderingContext2D) {
    const { top, low } = this; let a = 0, plain: boolean | undefined; while (a < STRIPS && low[a] < 0) a++;
    while (a < STRIPS) { // two thin things far apart are two small pieces and not everything between them; where the picture itself is stretched it stays one, or one would see the joint
      let b = a, y0 = top[a], y1 = low[a], own = y1 - y0 + 1; for (let k = a + 1; k < STRIPS; k++) { if (low[k] < 0) continue; const p = Math.min(y0, top[k]), q = Math.max(y1, low[k]), sum = own + low[k] - top[k] + 1; if ((q - p + 1) * (k - a + 1) > sum * 1.5 + 200 && (plain ??= straight(to))) break; b = k; y0 = p; y1 = q; own = sum; }
      const x = a * STRIP, w = (b - a + 1) * STRIP, h = y1 - y0 + 1, g = this.sheets[SHEETS.findIndex(([m, n]) => w <= m && h <= n)]; g.putImageData(this.data, -x, -y0, x, y0, w, h); to.drawImage(g.canvas, 0, 0, w, h, x / FINE, y0 / FINE - this.up, w / FINE, h / FINE);
      for (let y = y0; y <= y1; y++) this.px.fill(0, y * PW + x, y * PW + x + w); top.fill(PH, a, b + 1); low.fill(-1, a, b + 1); a = b + 1; while (a < STRIPS && low[a] < 0) a++;
    }
  }

  line(ax: number, ay: number, bx: number, by: number, c: number) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)))); for (let i = 0; i <= n; i++) this.dot(ax + (bx - ax) * i / n, ay + (by - ay) * i / n, c); }
  /** A long cut, thick in the middle and sharp at both ends. `gaps` (0 to 1) tears it apart, a thick one into threads. */
  needle(x: number, y: number, a: number, long: number, wide: number, core: number, rim: number, gaps = 0) {
    const ux = Math.cos(a), uy = Math.sin(a), n = Math.ceil(long), steep = Math.abs(uy) > Math.abs(ux);
    for (let i = 0; i <= n; i++) {
      const t = i / n * 2 - 1, h = wide / 2 * (1 - Math.pow(Math.abs(t), 1.5)), px = x + ux * t * long / 2, py = y + uy * t * long / 2, m = Math.round(h - .25), edge = Math.max(1, m);
      if (gaps && m < 2 && grain(i * .2, x * .1 + y) < gaps) continue;
      for (let j = -m; j <= m; j++) if (!gaps || m < 2 || grain(i * .045, j * .8 + x * .1 + y) * .7 + grain(i * .2, j * 1.3 + y) * .3 > gaps * .92) this.dot(steep ? px + j : px, steep ? py : py + j, Math.abs(j) >= edge ? rim : core);
    }
  }
  /** A thin ring, one unit wide. */
  ring(x: number, y: number, r: number, ry: number, c: number) { const n = Math.ceil(r * 7); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; this.dot(x + Math.cos(a) * r, y + Math.sin(a) * ry, c); } }
  /** A ball of dust with a lit top; holes eat it from the inside until only crumbs are left. */
  puff(x: number, y: number, r: number, k: number, seed: number, tone: Tone = 'smoke') {
    const c = this.tones[tone], R = r * (.55 + .6 * (1 - Math.pow(1 - k, 2))), n = Math.ceil(R * 1.5), low = Math.min(n, Math.floor(r * .42)), lobes = [[0, 0, .8], [-.62, .16, .55], [.6, .2, .52], [-.2, -.42, .5], [.32, -.3, .46]].map((l, i) => [l[0] * (.8 + grain(seed, i) * .5), l[1], l[2] * l[2]]);
    for (let dy = -n; dy <= low; dy++) for (let dx = -n; dx <= n; dx++) {
      const u = dx / R, v = dy / R; let deep = 9; for (let i = 0; i < 5; i++) { const l = lobes[i], a = u - l[0], b = v - l[1], d = (a * a + b * b) / l[2]; if (d < deep) deep = d; }
      if (deep > 1) continue; deep = Math.sqrt(deep);
      const w = grain(dx * .34 + seed * 1.2, dy * .34 + seed * .5) * .85 + grain(dx + seed, dy) * .15; if (w < (k - .28) * 1.45) continue;
      this.dot(x + dx, y + dy, c[Math.max(0, Math.min(3, Math.floor(1.35 + v * 1.5 + u * .4 + deep * .35 + k * 1.1)))]);
    }
  }
  /** The light behind the blade as one stroke of a broad, dry brush: bright at the edge, torn on the inside, pointed at both ends. It hangs in the air and falls to pieces, a few pictures in all. */
  stroke(t: Slice[], cam: number, tone: Tone) {
    const c = this.tones[tone];
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i]; if (b.cut) continue;
      const wide = Math.hypot(b.tx - b.rx, b.ty - b.ry), n = Math.max(1, Math.ceil(Math.max(Math.hypot(a.tx - b.tx, a.ty - b.ty), Math.hypot(a.rx - b.rx, a.ry - b.ry)) * 1.3)), m = Math.ceil(wide * 1.12);
      for (let p = 0; p < n; p++) {
        const u = p / n, held = Math.floor((a.age + (b.age - a.age) * u) / 3) * 3, tx = a.tx + (b.tx - a.tx) * u - cam, ty = a.ty + (b.ty - a.ty) * u, dx = a.rx + (b.rx - a.rx) * u - cam - tx, dy = a.ry + (b.ry - a.ry) * u - ty, k = held / TRAIL, s = a.s + (b.s - a.s) * u, reach = (.16 + .76 * Math.min(1, (i + u) / 9)) * Math.min(1, .35 + (t.length - i - u) * .3);
        for (let j = 0; j <= m; j++) {
          const v = j / m / reach; if (v > 1) break;
          const w = grain(s * .04, j * .54) * .7 + grain(Math.floor(s / 4) * .5, j * .9 + 20) * .3; if (w < k * 1.12 - .16 + v * v * (.34 + k * .5)) continue;
          this.dot(tx + dx * j / m, ty + dy * j / m, c[j < 2 && k < .5 ? 0 : Math.max(0, Math.min(4, Math.floor(.55 + v * 2.5 + k * 2.3 + (w - .5) * 2.1)))]);
        }
      }
    }
  }
  /** A ring that runs out over still water: one thread of foam, seen flat, which tears the farther it comes. `k`: how far, 0 to 1. */
  swell(x: number, y: number, r: number, k: number, seed: number, tone: Tone = 'tide') {
    const c = this.tones[tone], R = r * (.42 + .58 * k), n = Math.ceil(R * 6.4), lump = 4 + r / 18, torn = .3 + k * .42;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, s = Math.sin(a), w = grain(a * lump + seed * 9, seed * 3.7 + k) * .72 + grain(a * lump * 5 + 31, seed * 1.9) * .28; if (w < torn) continue;
      const deep = (w - torn) * (s > 0 ? 9 : 5) * (1 - k * .5), m = 1 + (deep > 1.4 ? 1 : 0); for (let j = 0; j < m; j++) this.dot(x + Math.cos(a) * R, Math.round(y + s * R * .2) + j, c[Math.min(4, j + (k > .55 ? 2 : k > .25 || s < 0 ? 1 : 0))]);
    }
  }
  /** The wave that runs out over the ground from something heavy that came down. It stands up, leans the way it runs and breaks where it is highest; in other places it is only a dark swell, so that nowhere there is a line. What it has carried stays lying behind it and runs off. A picture of it stands for a moment before it changes. */
  surge(x: number, y: number, r: number, fade: number, tone: Tone = 'sea', seed = 0) {
    const c = this.tones[tone], held = Math.floor(r / 11), wide = PW / FINE, behind = Math.min(r * .7, 18 + 40 * fade);
    for (let row = -Math.floor(r * .3); row <= r * .3; row++) { // its foam lies where it was left: what one sees of it depends on the place and not on the wave
      const q = row / .3, far = Math.sqrt(Math.max(0, r * r - q * q)), near = Math.sqrt(Math.max(0, (r - behind) ** 2 - q * q)); if (y + row < 236) continue;
      for (const side of [-1, 1]) for (let u = near; u < far; u += 2) { const X = x + u * side; if (X < -2 || X > wide + 2) continue; const k = (r - Math.hypot(u, q)) / behind, g = grain(u * side * .06 + 60 + seed, row * .62 + 9) * .7 + grain(u * side * .21, row * .9 + 40) * .3; if (g < .49 + k * .34) continue; const t = c[k < .3 ? 2 : k < .7 ? 3 : 4]; this.dot(X, y + row, t); this.dot(X + 1, y + row, t); }
    }
    const n = Math.ceil(r * 8.8), stands = .5 + .5 * fade, about = 1.5 + r / 62; for (let i = 0; i < n; i++) { // the far half first, then what is nearer to the eye
      const a = Math.PI + i / n * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a); if (x + r * cos < -26 || x + r * cos > wide + 26 || y + sin * r * .3 < 232) continue; const arc = a * r;
      const swell = grain(40 + seed + cos * about, 40 + sin * about), jag = grain(arc * .15 + seed, held * .9), tip = grain(arc * .33 + seed, held * 1.7), rises = Math.max(0, swell - .26) * 1.7, breaks = rises * (.5 + jag * .9), at = r + (grain(70 + cos * about * .9, 11 + seed + sin * about * .9) - .5) * Math.min(13, r * .14); // it is never quite round
      const up = Math.round((1.6 + rises * (11 + jag * 11) + (rises > .3 && tip > .6 ? (tip - .6) * 24 : 0)) * (sin > 0 ? 1.12 : .86) * stands), back = sin < .2 ? Math.round((1.5 + rises * 5) * (.2 - sin) * .8) : 0;
      for (let v = -1 - back; v <= up; v++) {
        const R = at + (v < 0 ? v * 2.4 : v * .5), top = up - v, t = v === -1 - back ? breaks > .5 && jag > .5 ? 2 : 4 : v < 0 ? jag > .56 ? 2 : 3 : rises < .16 ? jag > .5 ? 3 : 4 : top < 1 ? breaks > .3 ? 0 : 1 : top < 1 + breaks * 4 ? breaks > .6 && top < 2 ? 0 : 1 : v < up * .5 ? jag > .62 && v > up * .2 ? 2 : 3 : 2;
        const X = x + R * cos, Y = y + at * .3 * sin - v; this.dot(X, Y, c[t]); if (v < 0) { const in1 = cos > 0 ? -1 : 1; this.dot(X + in1, Y, c[t]); this.dot(X + in1 * 2, Y, c[t]); }
      }
      if (rises > .42 && tip > .82 && i % 3 === 0) this.dot(x + (at + up) * cos, y + at * .3 * sin - up - 2 - Math.round(jag * 6), c[jag > .5 ? 0 : 1]); // and some of it flies ahead
    }
  }
}
