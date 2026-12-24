// The house he carries her to when the sun has gone down behind it: its door, its window, and who stands in between. How the door closes is drawn plank by plank (art/latch.webp).
// The light that falls out of it onto the stones gets as narrow as the gap that is left, and whoever stands in the door has a shadow in it.
// Once there is only a hole in it, in the shape of her mother, and then not even that. The rules are in carry.ts.
import type { Carry } from './carry';
import { Hole, VOID } from './hole';
import { FINE } from './ink';
import { BEAR } from './kin';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

/** Where the drawings lie in the picture behind the street: the door, the room without a light, the window without one. */
const AT = { door: [881, 115], cold: [881, 113], pane: [952, 86] } as const;
/** The free edge of the door as long as it stands open, and the frame on the other side: whoever is in the house can only be seen between them. */
const EDGE = 909, JAMB = 927;
/** Where the free edge is while the door closes. */
const CLOSES = [EDGE, 911.5, 914, 916.5, 919, 921.5, 923.5, 925.5, JAMB, JAMB];
/** The candle stands so far behind the door, here. Its light reaches so far out into the street, and this is the piece of ground it can fall on. The stones of the street in that light (warm) are drawn from here on, the other way round. */
const CANDLE = { x: 918, behind: 34, far: 62 }, GROUND = { x: 872, y: 226, w: 100, h: 66 }, WARM = 2160 - 765;
/** Where the lantern shines on the wet stones, in units along the street. */
const GLEAM = 1332;
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export class Doorway {
  private hole: Hole; private lit: CanvasRenderingContext2D | null = null; private falls: CanvasRenderingContext2D | null = null; private drawn = '';
  constructor(private v: View) { this.hole = new Hole(v, 'wife', 'wa0'); }
  private patch(name: string, at: readonly [number, number]) { const v = this.v, f = v.frames.latch[name]; v.g.drawImage(v.img.latch, f[0], f[1], f[2], f[3], at[0] + v.pan, at[1], f[2] / FINE, f[3] / FINE); }

  tick(w: World) {
    const m = w.carry; if (!m?.lost) return; const v = this.v, h = w.hero, dust = (x: number, y: number) => v.bit(x + (Math.random() - .5) * 18, y + (Math.random() - .5) * 34, .25 + Math.random() * .7, -.1 - Math.random() * .35, 46, VOID[1 + Math.floor(Math.random() * 3)], .004); // the wind takes it along
    if (m.gone > 0 && m.gone < 1) dust(BEAR.she + 420, STREET.top - m.sill - 26); if (h.move === 'loses' && h.step < 2) { dust(h.x + 8, STREET.top - m.up - 34); dust(h.x + 10, STREET.top - m.up - 30); }
  }
  /** The light on the ground: the same stones in another colour, dot by dot, wherever a line from the candle gets out through the gap and past whoever stands in it. */
  private light(w: World, m: Carry, cam: number) {
    const v = this.v, f = v.frames.latch.warm, W = GROUND.w * FINE, H = GROUND.h * FINE; if (!m.light || m.leaf > 7 || GROUND.x + v.pan > 640) return; const make = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d')!; }, lit = this.lit ??= make(), falls = this.falls ??= make();
    const by = [m.wife, m.part === 'in' ? w.hero : null].filter(a => a && !w.now(a).gone).map(a => Math.round((a!.x - cam - v.pan) * FINE) / FINE), key = m.leaf + '|' + by.join();
    if (key !== this.drawn) {
      this.drawn = key; lit.clearRect(0, 0, W, H); lit.fillStyle = '#fff';
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = y / FINE * 1.1, at = CANDLE.x + (GROUND.x + x / FINE - CANDLE.x) * CANDLE.behind / (CANDLE.behind + d); if (at < CLOSES[m.leaf] || at > JAMB) continue; const k = (1.1 - d / CANDLE.far) * (by.some(q => Math.abs(q - at) < 6.5) ? .24 : 1); if (k > (DOTS[(y & 3) * 4 + (x & 3)] + .5) / 16) lit.fillRect(x, y, 1, 1); }
    }
    falls.setTransform(1, 0, 0, 1, 0, 0); falls.globalCompositeOperation = 'copy'; falls.drawImage(lit.canvas, 0, 0); falls.globalCompositeOperation = 'source-in'; falls.setTransform(-1, 0, 0, 1, Math.round((WARM - cam - v.pan - GROUND.x) * FINE), 0); falls.drawImage(v.img.latch, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
    v.g.drawImage(falls.canvas, GROUND.x + v.pan, GROUND.y, GROUND.w, GROUND.h);
  }
  /** Behind everybody. */
  under(w: World) { const m = w.carry; if (!m) return; if (!m.lost) { const v = this.v, c = v.g, f = v.frames.latch.wet, cam = w.cam; if (!m.light) this.patch('pane', AT.pane); c.save(); c.translate(Math.round((GLEAM - cam) * FINE) / FINE, GROUND.y); c.scale(-1, 1); c.drawImage(v.img.latch, f[0], f[1], f[2], f[3], 0, 0, f[2] / FINE, f[3] / FINE); c.restore(); this.light(w, m, cam); return; } if (!m.light) this.patch('cold', AT.cold); this.hole.draw(BEAR.she + this.v.pan, STREET.top - m.sill, -1, m.gone); }
  /** One of them: on the street, on the step, or in the house and then only as far as one can see in there. */
  figure(w: World, m: Carry, a: Actor, cam: number) {
    if (w.now(a).gone) return; const v = this.v, c = v.g, her = a === m.wife, left = her ? EDGE + v.pan : -40;
    c.save(); if (m.inside(a)) { c.beginPath(); c.rect(left, -10, JAMB + v.pan - left, 400); c.clip(); } v.standing(a, v.flow.pic(a, w.def(a)), a.x - cam, STREET.top + a.z - (her ? m.sill : m.up), m.lost ? 'lost' : 'dusk', 1); c.restore();
  }
  /** In front of them: the door that she shuts. */
  over(w: World) { const m = w.carry; if (!m?.leaf) return; this.patch('d' + m.leaf, AT.door); this.v.post.home(m, true); }
}
