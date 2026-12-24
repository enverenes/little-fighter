// How tall she was. A scratch in the stones beside the door for every year, and on top the one from that evening (eve.ts).
// Where she was later there was no door, and nobody who did it for her. So she did it herself, with chalk, and every line is higher than the last (den.ts).
import type { Den } from './den';
import { FINE, grain } from './ink';
import { DEN, LIGHTS, POST } from './kin';
import type { View } from './view';

const px = (n: number) => Math.round(n * FINE) / FINE;
/** The ground in front of the door, and the foot of her wall, on the screen. */
const DOORSTEP = 262 - POST.step, WALL = 230;
/** From where to where each scratch goes, no two of them alike. */
const FROM = [-3.5, -2.5, -3, -2], TO = [4, 5, 3.5, 6];
/** Light, and the edge below it: old ones in the stone, the new one, chalk, and one that comes back to him. */
const OLD = ['#c9b691', '#2a2018'], FRESH = ['#f7e9c4', '#2a2018'], LATE = [['#6c688a', '#0c0e1c'], ['#a39cb6', '#0c0e1c']], CHALK = ['#a9b0ac', ''], GOLD = ['#ffd98a', '#8a5a20'];

export class Post {
  constructor(private v: View) {}
  /** One line at this height, so much of it. */
  private line(x: number, y: number, i: number, k: number, [light, edge]: readonly string[], seen: number) {
    const c = this.v.g, a = FROM[i % 4], long = Math.round((TO[i % 4] - a) * FINE * k); if (seen <= 0) return; c.globalAlpha = seen;
    for (let n = 0; n < long; n++) { const lift = grain(n * .23, i * 7.1) > .62 ? .5 : 0, gap = edge ? 0 : grain(n * 1.7, i * 3.3 + 5); if (gap > .74) continue; const at = px(x + a) + n / FINE, up = px(y) - lift; if (edge) { c.fillStyle = edge; c.fillRect(at, up + 1, .5, .5); } c.fillStyle = light; c.fillRect(at, up, .5, 1); }
    c.globalAlpha = 1;
  }
  /** A small star that comes and goes, `t` ticks old. */
  private star(x: number, y: number, t: number, color: string) { const r = [1, 2, 4, 5, 4, 3, 2, 1][Math.floor(t / 3)]; if (t < 0 || !r) return; const c = this.v.g; c.fillStyle = color; c.fillRect(px(x) - r, px(y), r * 2 + .5, .5); c.fillRect(px(x), px(y) - r, .5, r * 2 + .5); c.fillStyle = '#ffffff'; c.fillRect(px(x) - .5, px(y) - .5, 1.5, 1.5); }

  /** Beside the door, from the first evening on (eve.ts). When he carries her home all of them are there (carry.ts), as dark as the stones at that hour, and none when he has forgotten her. */
  home(e: { readonly mark: number; readonly part: string; readonly t: number }, late = false) {
    const x = POST.at + this.v.pan; if (x < -20 || x > 660) return;
    POST.marks.forEach((m, i) => { const last = i === POST.marks.length - 1; if (last && !e.mark) return; this.line(x, DOORSTEP - m, i, last ? e.mark : 1, late ? LATE[last ? 1 : 0] : last ? FRESH : OLD, 1); if (e.part === 'look') this.star(x + TO[i], DOORSTEP - m, e.t - LIGHTS.from - i * LIGHTS.each, '#ffe9b0'); });
  }
  /** On her wall. While nobody answers him the ones from home shine up under hers, as high as they were. */
  cell(d: Den, seen: number) {
    const x = DEN.tall + this.v.pan, t = d.part === 'calls' ? d.t : -1; if (x < -20 || x > 660) return; const c = this.v.g; c.globalAlpha = seen * .5; c.fillStyle = CHALK[0]; for (let y = 0; y < 34; y++) if (grain(y * .9, 2.2) < .66) c.fillRect(px(x - 5.5 + (y > 20 ? .5 : 0)), WALL - 52 + y, .5, 1); c.globalAlpha = 1;
    DEN.grown.forEach((m, i) => { this.line(x, WALL - m, i + 1, 1, CHALK, seen * .85); this.star(x + TO[i + 1], WALL - m, t - LIGHTS.hers - i * LIGHTS.step, '#e8f0ea'); });
    if (t > 0 && t < LIGHTS.stay + 20) POST.marks.forEach((m, i) => { const age = t - LIGHTS.his - i * LIGHTS.step; if (age < 0) return; this.line(x, WALL - m, i, Math.min(1, age / 8), GOLD, seen * Math.ceil(Math.min(1, (LIGHTS.stay + 20 - t) / 20) * 5) / 5); this.star(x + TO[i], WALL - m, age, '#ffd98a'); });
  }
}
