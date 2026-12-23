// What the night they came looks like: roofs that burn, lanterns that search, beams that come down, and everybody who walks behind them.
// The rules are in night.ts. The fire is worked out pixel by pixel and kept as pictures, one after the other, never bent.
import { FINE, grain } from './ink';
import type { Who } from './moves';
import { across, COVERS, LIGHT, NIGHT, type Beam, type Night } from './night';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const W = 640, H = 360, LINE = 224;
/** From the hottest to what is only smoke. */
const HEAT = [[255, 238, 176], [255, 196, 88], [250, 142, 34], [214, 82, 16], [150, 38, 12], [84, 16, 12], [40, 10, 14]] as const;
/** Pictures of a fire, how long each one stays, and where in the painting (in pixels) one burns: x, the ground it stands on, and which of the three it is. */
const FRAMES = 30, HOLD = 4;
const SIZES = [[72, 92], [112, 150], [176, 118]] as const;
const ROOFS: readonly (readonly [x: number, y: number, size: 0 | 1 | 2])[] = [[118, 92, 1], [196, 156, 0], [322, 128, 0], [388, 132, 2], [470, 128, 0], [590, 190, 1], [690, 236, 2], [772, 108, 2], [846, 142, 0], [986, 176, 1], [1112, 284, 1], [1926, 160, 1], [2008, 214, 0], [2040, 216, 0]];
/** Those who walk behind the first of them. */
const ROW: readonly Who[] = ['fisher', 'jailer', 'whaler', 'bearer', 'fisher', 'whaler', 'jailer', 'fisher', 'whaler', 'bearer', 'fisher', 'jailer', 'whaler', 'fisher'];
const STEPS: Partial<Record<Who, string>> = { fisher: 'fish', whaler: 'wa', jailer: 'ja', bearer: 'ba' };
const half = (v: number) => Math.round(v * FINE) / FINE;

export class Burning {
  private fires: HTMLCanvasElement[][] = [];
  constructor(private v: View) {}
  /** Three fires, each as a row of pictures that ends where it began. */
  prepare() {
    this.fires = SIZES.map(([w, h], n) => {
      const heat = new Float32Array(w * h), kept: Float32Array[] = [], tail = 8; let seed = 91 + n * 57; const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      for (let t = 0; t < 90 + (FRAMES + tail) * 2; t++) {
        for (let x = 0; x < w; x++) { const u = x / w * 2 - 1, edge = Math.max(0, 1 - u * u * u * u), gust = .72 + .4 * Math.sin(t * .11 + x * .13 + n) * Math.sin(t * .053 + x * .047); heat[(h - 1) * w + x] = edge * gust * (.72 + rand() * .5); }
        for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) { const from = Math.max(0, Math.min(w - 1, x + Math.floor(rand() * 3) - 1 - (rand() < .07 ? 1 : 0))), below = heat[(y + 1) * w + from], side = heat[(y + 1) * w + Math.max(0, x - 1)]; heat[y * w + x] = Math.max(0, below * .82 + side * .18 - rand() * 1.9 / h); }
        if (t >= 90 && t % 2) kept.push(heat.slice());
      }
      return Array.from({ length: FRAMES }, (_, i) => {
        const c = document.createElement('canvas'), [hot, thin] = [HEAT, [255, 255, 245, 225, 180, 110, 60]]; c.width = w; c.height = h; const g = c.getContext('2d')!, d = g.createImageData(w, h), a = kept[i], b = i >= FRAMES - tail ? null : i < tail ? kept[FRAMES + i] : null, k = b ? 1 - (i + 1) / (tail + 1) : 0;
        for (let p = 0; p < w * h; p++) { const v = b ? a[p] * (1 - k) + b[p] * k : a[p], s: number = v > .84 ? 0 : v > .68 ? 1 : v > .52 ? 2 : v > .38 ? 3 : v > .27 ? 4 : v > .18 ? 5 : v > .12 ? 6 : -1; if (s < 0) continue; const low = Math.floor(p / w) / h, soft = low > .74 ? Math.max(0, 1 - (low - .74) / .24) : 1; d.data.set([...hot[s], thin[s] * soft], p * 4); }
        g.putImageData(d, 0, 0); return c;
      });
    });
  }
  /** One of the fires, standing on x, y, in units. */
  private fire(size: number, x: number, y: number, at: number, k = 1, grow = 1) { const im = this.fires[size]?.[(Math.floor((this.v.time + at) / HOLD) % FRAMES + FRAMES) % FRAMES]; if (!im) return; const c = this.v.g, w = im.width / FINE * grow, h = im.height / FINE * grow; c.globalAlpha = k; c.drawImage(im, half(x - w / 2), half(y - h), w, h); c.globalAlpha = 1; }
  /** The roofs, over the painting. */
  far(pan: number) {
    this.pan = pan; const c = this.v.g; c.globalCompositeOperation = 'lighter';
    for (const [i, [x, y, size]] of ROOFS.entries()) { const at = pan + x / FINE; if (at > -60 && at < W + 60) this.fire(size, at, y / FINE, i * 23, .8); }
    c.fillStyle = `rgba(255,96,30,${.03 + .03 * Math.sin(this.v.time / 9) * Math.sin(this.v.time / 3.7)})`; c.fillRect(-12, -12, W + 24, LINE + 12); c.globalCompositeOperation = 'source-over';
  }
  /** Where the street ends there is only water. */
  water(cam: number, pan: number) {
    const c = this.v.g, t = this.v.time; if (NIGHT.shore - cam > W + 30) return; const edge = (z: number, lag = 0) => NIGHT.shore - cam + 26 - z * .34 + Math.round(Math.sin((t - lag) / 38 + z * .05) * 5) + grain(Math.floor(z / 3), 7) * 7;
    for (let y = LINE; y < H; y += 1) { const z = y - STREET.top, x = half(edge(z)); c.fillStyle = '#07080d'; c.fillRect(x, y, W + 20 - x, 1); const d = y - LINE, from = LINE - 1 - d * 1.1; if (x < W) { const shift = Math.round(Math.sin(t / 15 + y * .9) * (.4 + d * .02) * FINE) / FINE; const sx = (x - pan - shift) * FINE, wide = Math.min(2160 - sx, (W + 20 - x) * FINE); if (wide > 0) { c.globalAlpha = .62 - d * .0024; c.drawImage(this.v.img['night-far'], sx, from * FINE, wide, FINE, x, y, wide / FINE, 1); c.globalAlpha = 1; } } c.fillStyle = '#3a1c14'; c.fillRect(x - 8, y, 8, 1); if (grain(y, Math.floor(t / 9)) > .3) { c.fillStyle = grain(y * 3, Math.floor(t / 14)) > .5 ? '#caa08a' : '#7a4a3a'; c.fillRect(x, y, 2.5, 1); } }
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 90; i++) { const long = 40 + i * 7 % 50, at = t / long + i * .618, turn = Math.floor(at), y = LINE + 3 + grain(i * 9.1, turn * 3.3) * (H - LINE), x = edge(y - STREET.top) + 8 + grain(turn * 7.3 + i, i * 3.1) * 300; if (x > W) continue; c.globalAlpha = Math.sin((at - turn) * Math.PI) * .75; c.fillStyle = i % 6 ? '#d8602a' : '#4fd6d0'; c.fillRect(half(x), Math.round(y), 3 + i % 7, .5); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  /** What lies on the ground under everybody: the light of the lanterns, and where a beam will come down. */
  under(w: World, n: Night) {
    const c = this.v.g, cam = w.cam; this.water(cam, this.pan); c.globalCompositeOperation = 'lighter';
    for (const g of n.guards) if (n.burns(g)) {
      const a = g.a, sure = Math.min(1, g.doubt / 34), hot = /^(spot|hunt|hold)$/.test(g.state) ? 1 : 0, wobble = Math.round(Math.sin(this.v.time / 17 + a.id) * 3), x = a.x - cam + a.face * (LIGHT.long / 2 - 8) + wobble, y = STREET.top + a.z + 10; if (x < -140 || x > W + 140) continue;
      const col = hot ? [150, 34, 22] : [22 + sure * 120, 104 + sure * 20, 98 - sure * 50].map(Math.round), many = g.state === 'march' ? .3 : 1; for (const [part, k] of [[1, .13 * many], [.86, .13 * many], [.7, .14 * many], [.5, .16 * many], [.28, .16 * many]]) { c.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${k})`; this.pool(x - a.face * (1 - part) * 60, y, (LIGHT.long / 2 + 6) * part, 31 * part); }
    }
    c.globalCompositeOperation = 'lighter'; for (const f of n.fires) this.glow(f.x - cam, STREET.top + f.z, 80, .5); for (const b of n.beams) if (b.t >= b.wait) this.glow(b.x - cam, STREET.top + 40, 110, .55);
    c.globalCompositeOperation = 'source-over';
    for (const b of n.beams) if (b.t >= 0 && b.t < b.wait) { const k = b.t / b.wait; c.fillStyle = `rgba(0,0,0,${.2 + k * .4})`; for (let z = 0; z <= STREET.depth; z++) c.fillRect(half(across(b, z) - cam - 6 - k * 8), STREET.top + z, 12 + k * 16, 1); }
  }
  /** An ellipse in whole rows. */
  private pool(x: number, y: number, rx: number, ry: number) { const c = this.v.g; for (let v = -Math.floor(ry); v <= ry; v++) { const yy = Math.round(y + v); if (yy < LINE + 6) continue; const e = Math.round(rx * Math.sqrt(1 - v * v / (ry * ry))); c.fillRect(Math.round(x) - e, yy, e * 2, 1); } }
  private glow(x: number, y: number, r: number, k: number) { if (x < -r || x > W + r) return; const c = this.v.g; c.imageSmoothingEnabled = true; c.globalAlpha = k * (.86 + .14 * Math.sin(this.v.time / 5 + x)); c.drawImage(this.v.fire, x - r, y - r * .4, r * 2, r * .8); c.globalAlpha = 1; c.imageSmoothingEnabled = false; }
  /** A thing of the night with its foot at x, y. */
  private put(name: string, x: number, y: number, flip = false) { const f = this.v.nights[name], c = this.v.g; if (x < -170 || x > W + 170) return; c.save(); c.translate(half(x), half(y)); if (flip) c.scale(-1, 1); c.drawImage(this.v.img.night, f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); c.restore(); }

  /** Everybody and everything on the street, from the back to the front. */
  all(w: World, n: Night) {
    const cam = w.cam, h = w.hero, items: { z: number; draw: () => void }[] = [];
    for (const [i, q] of COVERS.entries()) if (Math.abs(q.x - cam - 320) < 480) items.push({ z: q.z, draw: () => this.put(q.shape, q.x - cam, STREET.top + q.z, i % 2 > 0) });
    if (cam < 500) items.push({ z: 66, draw: () => this.put('toy', 262 - cam, STREET.top + 66) });
    for (const f of n.fires) if (Math.abs(f.x - cam - 320) < 440) items.push({ z: f.z, draw: () => { const x = f.x - cam, y = STREET.top + f.z; this.put(f.shape, x, y); const c = this.v.g; c.globalCompositeOperation = 'lighter'; this.fire(1, x, y - 5, f.x * 7, .9, .92); this.fire(0, x + 15, y - 3, f.x * 3, .8, .8); c.globalCompositeOperation = 'source-over'; } });
    for (const b of n.beams) if (Math.abs(b.x - cam - 320) < 500) { if (b.t >= b.wait) items.push({ z: Math.max(0, Math.min(STREET.depth, (h.x - b.x + 38) / 1.03)), draw: () => this.lying(b, cam) }); else if (b.t > b.wait - 13) items.push({ z: 90, draw: () => this.lying(b, cam, (1 - ((b.t - b.wait + 13) / 13) ** 2) * 250) }); }
    for (const a of w.actors) items.push({ z: a.z + (a === h ? 6 : 0) + a.id * .001, draw: () => { const g = n.guards.find(q => q.a === a); if (g && n.burns(g)) this.lamp(a, cam, false); this.v.actor(a, w, cam); if (g && n.burns(g)) this.lamp(a, cam, true); } });
    if (n.arms || n.done) ROW.forEach((who, i) => { const z = 4 + (i * 29) % 68, x = n.edge - 14 - i * 19 - (i * 37) % 15 - cam; if (x > -50) items.push({ z, draw: () => this.walker(who, x, z, i, w) }); });
    for (const q of items.sort((a, b) => a.z - b.z)) q.draw();
  }
  /** Somebody in the crowd behind them. Every other one has a lantern. */
  private walker(who: Who, x: number, z: number, i: number, w: World) {
    const step = Math.floor((this.v.time + i * 13) / 6) % 6, a = { who, face: 1, x: x + w.cam, z, y: 0 } as Actor; if (i % 2 === 0) this.lamp(a, w.cam, false); this.v.standing(a, STEPS[who]! + step, x, STREET.top + z, 'night', 1); if (i % 2 === 0) this.lamp(a, w.cam, true);
  }
  /** The lantern on its stick, ahead of whoever carries it. It swings from picture to picture. */
  private lamp(a: Actor, cam: number, front: boolean) {
    const x = a.x - cam + a.face * 21, y = STREET.top + a.z - 41, c = this.v.g; if (x < -60 || x > W + 60) return; const swing = [0, 1, 1.5, 1, 0, -1, -1.5, -1][Math.floor((this.v.time + a.z * 9 + (a.id ?? 0) * 31) / 9) % 8];
    if (!front) { const i = this.v.ink; i.line(x - a.face * 17, y + 13, x, y, i.color('#5b4630')); i.line(x - a.face * 17, y + 13.5, x, y + .5, i.color('#1c1410')); i.flush(c); return; }
    this.put('lamp', x + swing, y); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.globalAlpha = .62 + Math.sin(this.v.time / 7 + a.z) * .06; c.drawImage(this.v.glow, x + swing - 32, y + 10 - 32, 64, 64); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over';
  }
  private lying(b: Beam, cam: number, up = 0) {
    const x = b.x - cam, y = STREET.top + 37 - up, c = this.v.g; if (!up) this.put('ash', x - 40, STREET.top + 5); this.put('fall', x, y); c.globalCompositeOperation = 'lighter'; for (const [i, z] of [8, 30, 52, 70].entries()) this.fire(i % 2 ? 0 : 1, across(b, z) - cam, STREET.top + z - up + 3, b.x * 3 + i * 41, .85, i % 2 ? .8 : .5); c.globalCompositeOperation = 'source-over';
  }

  /** What lies over the whole picture: nobody but the two of them knows where they are. */
  over(w: World, n: Night) {
    const c = this.v.g; if (n.hidden(w.hero)) this.dim = Math.min(1, this.dim + .05); else this.dim = Math.max(0, this.dim - .08); if (this.dim <= 0) return;
    const x = w.hero.x - w.cam, y = STREET.top + w.hero.z - 20; c.fillStyle = `rgba(4,2,8,${.34 * this.dim})`; for (const r of [150, 96]) { c.beginPath(); c.rect(-12, -12, W + 24, H + 24); c.ellipse(x, y, r, r * .62, 0, 0, Math.PI * 2, true); c.fill(); }
  }
  private dim = 0; private pan = 0;
  /** Everything that only flies about. */
  tick(w: World, n: Night) {
    const v = this.v, t = v.time, cam = w.cam;
    if (t % 2 === 0) v.bit(cam + Math.random() * (W + 120), 60 + Math.random() * 180, -.5 - Math.random() * .8, -.5 - Math.random() * 1.2, 90 + Math.random() * 90, ['#ffb340', '#ff8a2b', '#e2521e', '#ffd98a'][t / 2 % 4], -.003);
    if (t % 6 === 0) v.bit(cam + Math.random() * (W + 60), -4, -.3 - Math.random() * .3, .5 + Math.random() * .4, 420, Math.random() < .5 ? '#6a5a58' : '#4a3e42', 0);
    for (const f of n.fires) if (t % 7 === f.x % 7 && Math.abs(f.x - cam - 320) < 380) v.bit(f.x + (Math.random() - .5) * 40, STREET.top + f.z - 14, (Math.random() - .5) * .6, -1 - Math.random() * 1.3, 50 + Math.random() * 40, Math.random() < .5 ? '#ffb340' : '#ff7a2b', -.004);
    for (const b of n.beams) if (b.t >= 0 && b.t < b.wait) { const z = Math.random() * 74; v.bit(across(b, z) + (Math.random() - .5) * 14, 20 + Math.random() * 60, 0, 2 + Math.random() * 3, 60, Math.random() < .5 ? '#ffd98a' : '#ff8a2b', .12); }
    for (const g of n.guards) if (g.state === 'claw' && g.a.move === 'rise' && t % 2 === 0) v.bit(g.a.x + (Math.random() - .5) * 26, STREET.top + g.a.z, (Math.random() - .5) * 1.4, -1.4 - Math.random() * 1.6, 34, Math.random() < .5 ? '#7fe3e6' : '#2c8f9c', .12);
  }
  /** Which button helps, until he has used it once. */
  signs(w: World, n: Night): [readonly string[], string] | null {
    const h = w.hero; if (w.scene || w.over || h.move === 'seized') return null; if (n.song >= 0) return [['blade'], ''];
    if (n.arms) { const b = n.beams.find(q => across(q, h.z) > h.x); if (b && !this.leapt && across(b, h.z) - h.x < 170) return [['leap'], across(b, h.z) - h.x < 46 ? '#ffffff' : '']; if (h.y > 20) this.leapt = true; return null; }
    if (h.move === 'run') this.ran = true; if (n.hidden(h)) { this.hid = n.march < 0; return null; }
    const near = COVERS.some(q => Math.abs(q.x - h.x) < 56), look = n.guards.some(g => Math.abs(g.a.x - h.x) < 420 && (h.x - g.a.x) * g.a.face > 0 && g.state !== 'down'); if (near && look && (!this.hid || n.march >= 0)) return [['shield'], ''];
    return !this.ran && n.beams.some(b => b.t >= 0 && b.t < b.wait) ? [['shield', 'on'], ''] : null;
  }
  private leapt = false; private ran = false; private hid = false;
  fresh() { this.dim = 0; }
}
