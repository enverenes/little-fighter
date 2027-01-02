// That thing in the water as it is seen (eel.ts): its body along the way it has swum, its face in the drain. Whoever draws it says where its ground lies in the picture.
import type { Lit } from './dress';
import { EEL } from './breath';
import type { Eel } from './eel';
import { FINE } from './ink';
import type { View } from './view';
import type { World } from './world';

const W = 640, H = 360;
/** Its body from the collar to the tip of the tail, in the order of its pictures. */
const BODY = [...Array.from({ length: 7 }, (_, i) => `ea${i}`), ...Array.from({ length: 7 }, (_, i) => `eb${i}`), ...Array.from({ length: 21 }, (_, i) => `ec${i % 7}`), ...Array.from({ length: 9 }, (_, i) => `ed${i}`)];
/** The same with one more in front, so that the first has no edge where the head goes on. */
const ALONG = [BODY[0], ...BODY];
const EDGE: readonly Lit[] = [{ color: '#a6ccc3', side: -1, a: .4 }];
/** What the water makes of something that swims far behind: all but this much of it has the colour of the water. */
const FAR = 'rgba(7,38,41,.7)';
const px = (n: number) => Math.round(n * FINE) / FINE;

export class Serpent {
  private water?: CanvasRenderingContext2D;
  constructor(private v: View) {}
  /** So many slices it has. */ static readonly long = BODY.length;
  /** An empty picture as large as the window, for whatever swims behind the water. */
  private behind() { if (!this.water) { const m = document.createElement('canvas'); m.width = W * FINE; m.height = H * FINE; this.water = m.getContext('2d')!; } const c = this.water; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W * FINE, H * FINE); c.setTransform(FINE, 0, 0, FINE, 0, 0); c.imageSmoothingEnabled = false; return c; }
  /** One picture with its point at 0, 0, lit at its edge, or white for a moment. */
  private stamp(pic: string, white: boolean, c: CanvasRenderingContext2D) { const f = this.v.box('eel', pic), im = white ? this.v.shine.over('eel', pic, '#dffcff') : this.v.shine.dressed('eel', pic, 'sunk', EDGE), o = white ? 0 : 1; if (im) c.drawImage(im, -(f[4] + o) / FINE, -(f[5] + o) / FINE, im.width / FINE, im.height / FINE); }
  /** Every slice stands where the head was before it. All of them are lit as the one body they are, and the neck goes on into it. Far behind it has the colour of the water. `line`: where its ground is in the picture. */
  body(w: World, e: Eel, line: number, far: boolean) {
    const over = this.v.g, cam = w.cam, white = e.a.flash > 2, step = (e.high(2) - e.high(0)) / (EEL.step * 2), body = this.v.shine.long('eel', ALONG, 'sunk', EDGE); if (!body) return; const c = far ? this.behind() : over;
    for (let i = BODY.length; i >= 1; i--) {
      const x = e.x - e.dir * i * EEL.step - cam; if (x < -30 || x > W + 30) continue; const f = this.v.box('eel', BODY[i - 1]), y = e.high(i), a = Math.atan2(e.high(i - 1) - e.high(i + 1), EEL.step * 2); c.save(); c.translate(px(x), px(line - y)); if (e.dir > 0) c.scale(-1, 1); c.rotate(a);
      c.drawImage(body.im, i * body.wide, body.up - f[5], f[2], f[3], -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); const hot = white ? 1 - Math.abs(i - e.struck) / 8 : 0, im = hot > 0 ? this.v.shine.over('eel', BODY[i - 1], '#dffcff') : null; if (im) { c.globalAlpha = hot; c.drawImage(im, -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); c.globalAlpha = 1; } c.restore();
    }
    const pic = far ? 'eh0' : e.bitten < 16 && e.state !== 'tears' ? 'eh3' : w.now(e.a).pic, hot = white && e.struck < 5, head = hot ? null : this.v.shine.neck('eel', pic, ALONG.slice(1, 5), EEL.step * FINE, 'sunk', EDGE), f = this.v.box('eel', pic); c.save(); c.translate(px(e.x - cam + this.v.jolts.x(e.a)), px(line - e.y)); if (e.dir > 0) c.scale(-1, 1); c.rotate(-step * .6 + (e.state === 'hangs' ? Math.sin(e.t * .34) * .07 : 0));
    if (head) c.drawImage(head, -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); else this.stamp(pic, hot, c); c.restore(); c.globalAlpha = 1;
    if (far) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = FAR; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; over.drawImage(c.canvas, 0, 0, W, H); }
  }
  /** Its face, as wide as the drain, whose middle is at x, y. */
  face(w: World, e: Eel, x: number, y: number) { const c = this.v.g, k = e.state === 'peers' ? Math.min(1, e.t / 40) : 1; c.save(); c.translate(px(x), px(y + 2 + (1 - k) * 8 + (e.state === 'sucks' ? Math.round(Math.sin(e.t / 5)) : 0))); c.globalAlpha = Math.ceil((.25 + k * .75) * 6) / 6; this.stamp(w.now(e.a).pic, e.a.flash > 2, c); c.restore(); c.globalAlpha = 1; }
}
