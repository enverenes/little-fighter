// How tall she was. A mark in the post beside the door for every year, and on top the one from that evening (eve.ts). The years without him go on there (tale.ts, grows).
import { FINE, grain, patch } from './ink';
import { LIGHTS, POST } from './kin';
import type { View } from './view';

const px = (n: number) => Math.round(n * FINE) / FINE;
/** The ground in front of the door, on the screen. */
const DOORSTEP = 262 - POST.step;
/** From where to where each scratch goes, no two of them alike. */
const FROM = [-3.5, -2.5, -3, -2], TO = [4, 5, 3.5, 6];
/** The cut, and the lip below it in the light: old ones in the wood, the new one, and how dark they are at a later hour. */
const OLD = ['#1c110a', '#c79f63'], FRESH = ['#1c110a', '#ffe7ae'], LATE = [['#0c0f1e', '#6d7aa0'], ['#0c0e1c', '#aab6d6']];
/** The post itself, an old beam under the stone of the lintel: from its gaps to where the light falls; and at a later hour. From the step up, and half as wide as that. */
const WOOD = ['#120a07', '#21150e', '#352317', '#4b3423', '#654831', '#87633f', '#b98d57'], NIGHT = ['#080a14', '#10142a', '#1a2038', '#262d49', '#353e5c', '#4a5676', '#7380a4'], TALL = 91, HALF = 6;
/** Where a branch once grew out of it, from the left and from above, and how big. */
const KNOTS = [[4, 27, 1.7], [8, 71, 1.4]] as const;

export class Post {
  constructor(private v: View) {}
  /** One line at this height, so much of it. */
  private line(x: number, y: number, i: number, k: number, [cut, lip]: readonly string[]) {
    const c = this.v.g, a = FROM[i % 4], long = Math.round((TO[i % 4] - a) * k);
    for (let n = 0; n < long; n++) { const lift = grain(n * .46, i * 7.1) > .66 ? 1 : 0, at = px(x + a) + n, up = px(y) - lift; c.fillStyle = lip; c.fillRect(at, up + 1, 1, 1); c.fillStyle = cut; c.fillRect(at, up, 1, 1); }
  }
  private readonly beams = new Map<readonly string[], HTMLCanvasElement>();
  /** Weathered wood, dot by dot: long grain that opens into cracks, two knots, one side towards the light and one away from it, dark under the stone and damp at its foot. */
  private beam(tones: readonly string[]) {
    const old = this.beams.get(tones); if (old) return old; const c = document.createElement('canvas'), wide = c.width = HALF * 2 + 2, g = (c.height = TALL + 1, c.getContext('2d')!);
    for (let y = 0; y <= TALL; y++) for (let x = 0; x < wide; x++) {
      const bow = KNOTS.reduce((v, [a, b, r]) => { const d = Math.hypot(x - a, (y - b) * .42); return v + (d < r * 2.6 ? (x < a ? -1 : 1) * (r * 2.6 - d) * .5 : 0); }, 0), u = x + bow, vein = grain(u * .92 + 3, y * .055) * .62 + grain(u * 1.9 + 40, y * .16) * .38, crack = grain(Math.floor(u) * 3.1 + 11, y * .042 + 5) > .8 && x > 1 && x < wide - 3, knot = KNOTS.some(([a, b, r]) => Math.hypot(x - a, (y - b) * .62) < r);
      let k = vein > .62 ? 5 : vein > .42 ? 4 : 3; if (x === 0) k = grain(9, y * .3) > .3 ? 6 : 4; else if (x === 1) k = Math.max(k, 5); else if (x >= wide - 3) k = vein > .5 ? 2 : 1; if (x === wide - 1) k = 0; if (crack) k = Math.min(k, 2); if (knot) k = 1;
      const top = 7 + grain(x * .5, 2) * 7, foot = TALL - 5 - grain(x * .6, 7) * 6; if (y < top) k -= y < top - 6 ? 3 : 2; else if (y < top + 13 + grain(x, 4) * 8) k -= 1; if (y > foot) k -= 1; if (y > TALL - 2) k = 0; if ((x === 0 || x === wide - 2) && grain(x, y * .7 + 30) > .86) continue; g.fillStyle = tones[Math.max(0, Math.min(6, k))]; g.fillRect(x, y, 1, 1);
    } this.beams.set(tones, c); return c;
  }
  private wood(x: number, tones: readonly string[]) { const b = this.beam(tones); this.v.g.drawImage(b, Math.round(x) - HALF, DOORSTEP - TALL + 1, b.width, b.height); }
  /** A small star that comes and goes, `t` ticks old. */
  private star(x: number, y: number, t: number, color: string) { const r = [1, 2, 4, 5, 4, 3, 2, 1][Math.floor(t / 3)]; if (t < 0 || !r) return; const c = this.v.g; c.fillStyle = color; patch(c, x - r, y, r * 2 + 1, 1); patch(c, x, Math.round(y) - r, 1, r * 2 + 1); c.fillStyle = '#ffffff'; const e = r > 3 ? 1 : 0; patch(c, x - e, y, e * 2 + 1, 1); patch(c, x, Math.round(y) - e, 1, e * 2 + 1); }

  /** Beside the door, from the first evening on (eve.ts). When he carries her home all of them are there (carry.ts), as dark as the stones at that hour, and none when he has forgotten her. */
  home(e: { readonly mark: number; readonly part: string; readonly t: number }, late = false) {
    const x = POST.at + this.v.pan; if (x < -20 || x > 660) return; this.wood(x, late ? NIGHT : WOOD);
    POST.marks.forEach((m, i) => { const last = i === POST.marks.length - 1; if (last && !e.mark) return; this.line(x, DOORSTEP - m, i, last ? e.mark : 1, late ? LATE[last ? 1 : 0] : last ? FRESH : OLD); if (e.part === 'look') this.star(x + TO[i], DOORSTEP - m, e.t - LIGHTS.from - i * LIGHTS.each, '#ffe9b0'); });
  }
}
