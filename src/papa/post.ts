// How tall she was. A scratch in the stones beside the door for every year, and on top the one from that evening (eve.ts).
import { FINE, grain, patch } from './ink';
import { LIGHTS, POST } from './kin';
import type { View } from './view';

const px = (n: number) => Math.round(n * FINE) / FINE;
/** The ground in front of the door, on the screen. */
const DOORSTEP = 262 - POST.step;
/** From where to where each scratch goes, no two of them alike. */
const FROM = [-3.5, -2.5, -3, -2], TO = [4, 5, 3.5, 6];
/** Light, and the edge below it: old ones in the stone, the new one, and how dark they are at a later hour. */
const OLD = ['#c9b691', '#2a2018'], FRESH = ['#f7e9c4', '#2a2018'], LATE = [['#6c688a', '#0c0e1c'], ['#a39cb6', '#0c0e1c']];

export class Post {
  constructor(private v: View) {}
  /** One line at this height, so much of it. */
  private line(x: number, y: number, i: number, k: number, [light, edge]: readonly string[]) {
    const c = this.v.g, a = FROM[i % 4], long = Math.round((TO[i % 4] - a) * k);
    for (let n = 0; n < long; n++) { const lift = grain(n * .46, i * 7.1) > .66 ? 1 : 0, at = px(x + a) + n, up = px(y) - lift; c.fillStyle = edge; c.fillRect(at, up + 1, 1, 1); c.fillStyle = light; c.fillRect(at, up, 1, 1); }
  }
  /** A small star that comes and goes, `t` ticks old. */
  private star(x: number, y: number, t: number, color: string) { const r = [1, 2, 4, 5, 4, 3, 2, 1][Math.floor(t / 3)]; if (t < 0 || !r) return; const c = this.v.g; c.fillStyle = color; patch(c, x - r, y, r * 2 + 1, 1); patch(c, x, Math.round(y) - r, 1, r * 2 + 1); c.fillStyle = '#ffffff'; const e = r > 3 ? 1 : 0; patch(c, x - e, y, e * 2 + 1, 1); patch(c, x, Math.round(y) - e, 1, e * 2 + 1); }

  /** Beside the door, from the first evening on (eve.ts). When he carries her home all of them are there (carry.ts), as dark as the stones at that hour, and none when he has forgotten her. */
  home(e: { readonly mark: number; readonly part: string; readonly t: number }, late = false) {
    const x = POST.at + this.v.pan; if (x < -20 || x > 660) return;
    POST.marks.forEach((m, i) => { const last = i === POST.marks.length - 1; if (last && !e.mark) return; this.line(x, DOORSTEP - m, i, last ? e.mark : 1, late ? LATE[last ? 1 : 0] : last ? FRESH : OLD); if (e.part === 'look') this.star(x + TO[i], DOORSTEP - m, e.t - LIGHTS.from - i * LIGHTS.each, '#ffe9b0'); });
  }
}
