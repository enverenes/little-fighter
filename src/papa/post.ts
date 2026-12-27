// How tall she was. A mark in the pale post beside the door for every year, and on top the one from that evening (eve.ts). The years without him go on there (tale.ts, grows).
import { FINE, grain, patch } from './ink';
import { LIGHTS, POST } from './kin';
import type { View } from './view';

const px = (n: number) => Math.round(n * FINE) / FINE;
/** The ground in front of the door, on the screen. */
const DOORSTEP = 262 - POST.step;
/** From where to where each scratch goes, no two of them alike. */
const FROM = [-3.5, -2.5, -3, -2], TO = [4, 5, 3.5, 6];
/** The cut, and the lip below it in the light: old ones in the wood, the new one, and how dark they are at a later hour. */
const OLD = ['#4b3522', '#c79f63'], FRESH = ['#1c110a', '#ffe7ae'], LATE = [['#1b2036', '#5d6a90'], ['#0c0e1c', '#aab6d6']];
/** The post itself: outline, wood, where the light falls, where it doesn't, and its grain; and at a later hour. From the step up, and half as wide as that. */
const WOOD = ['#150c08', '#835c37', '#bd8c50', '#4f3421', '#6d4a2c'], NIGHT = ['#090b16', '#343c58', '#5f6d92', '#20263d', '#2b334c'], TALL = 91, HALF = 6;

export class Post {
  constructor(private v: View) {}
  /** One line at this height, so much of it. */
  private line(x: number, y: number, i: number, k: number, [cut, lip]: readonly string[]) {
    const c = this.v.g, a = FROM[i % 4], long = Math.round((TO[i % 4] - a) * k);
    for (let n = 0; n < long; n++) { const lift = grain(n * .46, i * 7.1) > .66 ? 1 : 0, at = px(x + a) + n, up = px(y) - lift; c.fillStyle = lip; c.fillRect(at, up + 1, 1, 1); c.fillStyle = cut; c.fillRect(at, up, 1, 1); }
  }
  /** Pale wood, as one sees it from inside in the years without him. */
  private wood(x: number, [out, body, light, shade, vein]: readonly string[]) {
    const c = this.v.g, l = Math.round(x) - HALF, y = DOORSTEP - TALL, box = (color: string, a: number, b: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(l + a, y + b, w, h); };
    box(out, -1, 1, HALF * 2 + 3, TALL); box(body, 0, 2, HALF * 2 + 1, TALL - 2); box(light, 0, 2, 2, TALL - 2); box(shade, HALF * 2 - 1, 2, 2, TALL - 2);
    for (const [a, b, h] of [[4, 6, 26], [5, 32, 12], [8, 12, 38], [9, 52, 22], [4, 58, 24], [7, 70, 13]]) box(vein, a, b, 1, h);
    box(out, -2, TALL - 5, HALF * 2 + 5, 6); box(body, -1, TALL - 4, HALF * 2 + 3, 4); box(light, -1, TALL - 4, HALF * 2 + 3, 1); box(out, -2, 0, HALF * 2 + 5, 4); box(body, -1, 1, HALF * 2 + 3, 2); box(light, -1, 1, HALF * 2 + 3, 1);
  }
  /** A small star that comes and goes, `t` ticks old. */
  private star(x: number, y: number, t: number, color: string) { const r = [1, 2, 4, 5, 4, 3, 2, 1][Math.floor(t / 3)]; if (t < 0 || !r) return; const c = this.v.g; c.fillStyle = color; patch(c, x - r, y, r * 2 + 1, 1); patch(c, x, Math.round(y) - r, 1, r * 2 + 1); c.fillStyle = '#ffffff'; const e = r > 3 ? 1 : 0; patch(c, x - e, y, e * 2 + 1, 1); patch(c, x, Math.round(y) - e, 1, e * 2 + 1); }

  /** Beside the door, from the first evening on (eve.ts). When he carries her home all of them are there (carry.ts), as dark as the stones at that hour, and none when he has forgotten her. */
  home(e: { readonly mark: number; readonly part: string; readonly t: number }, late = false) {
    const x = POST.at + this.v.pan; if (x < -20 || x > 660) return; this.wood(x, late ? NIGHT : WOOD);
    POST.marks.forEach((m, i) => { const last = i === POST.marks.length - 1; if (last && !e.mark) return; this.line(x, DOORSTEP - m, i, last ? e.mark : 1, late ? LATE[last ? 1 : 0] : last ? FRESH : OLD); if (e.part === 'look') this.star(x + TO[i], DOORSTEP - m, e.t - LIGHTS.from - i * LIGHTS.each, '#ffe9b0'); });
  }
}
