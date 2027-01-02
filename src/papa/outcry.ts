// His one great cry. Nothing is laid over the picture for it: the rain in the air is thrown back from him, the water stands up on the stones in a ring that runs away from his feet,
// and when he has no breath left it begins to rain again, from the top down. Under a roof the dust comes down instead.
import { grain, type Ink } from './ink';
type Bit = (x: number, y: number, vx: number, vy: number, life: number, color: string, fall: number, floor: number) => void;
const RAIN = ['#cfe0f0', '#8ba0bd', '#5d7694', '#8ba0bd'], WATER = ['#e6f4f4', '#9fc2cf', '#5d7f93', '#34505f'], DUST = ['#b0a596', '#857a6e', '#5b544d', '#39352f'];
/** How long his breath lasts, how far it reaches, how fast the rain comes back, and how high the water stands at his feet. */
const BREATH = 44, REACH = 430, BACK = 11, HIGH = 13;

export class Outcry {
  private t = -1; private x = 0; private y = 0; private foot = 0;
  rest() { this.t = -1; }
  /** He stands with his feet at `foot` and opens his mouth at x, y. */
  cry(x: number, y: number, foot: number) { if (this.t >= 0) return; this.t = 0; this.x = x; this.y = y; this.foot = foot; }
  private far(t: number) { return t < 0 ? 0 : REACH * (1 - Math.exp(-t / 14)); }
  /** Whether no rain falls at x, y just now. */
  dry(x: number, y: number) { if (this.t < 0) return false; const d = Math.hypot(x - this.x, y - this.y); return this.t < BREATH ? d < this.far(this.t) : d < REACH && y > (this.t - BREATH) * BACK; }
  /** `drops`: where the rain hangs at this moment, two numbers to a drop; empty under a roof. `top`: the ground at the far side of the street. */
  tick(bit: Bit, drops: readonly number[], top: number, cam: number) {
    if (this.t < 0) return; const roof = !drops.length, was = this.far(this.t), now = this.far(++this.t), fast = (now - was) * .36; if ((this.t - BREATH) * BACK > 380) { this.t = -1; return; } if (this.t > BREATH) return;
    for (let i = 0; i < drops.length; i += 2) { const d = Math.hypot(drops[i] - this.x, drops[i + 1] - this.y); if (d < was || d >= now) continue; for (let k = 0; k < 4; k++) { const x = drops[i] + (Math.random() - .5) * 46, y = drops[i + 1] + (Math.random() - .5) * 46, dx = x - this.x, dy = y - this.y, l = Math.hypot(dx, dy) || 1, v = 1.6 + fast * (.6 + Math.random() * .6); bit(x, y, dx / l * v, dy / l * v, 12 + Math.random() * 12, RAIN[k], .09, 999); } }
    if (roof && this.t < 36) for (let i = 0; i < 4; i++) bit(cam + Math.random() * 640, -4 + Math.random() * 12, 0, .4 + Math.random(), 120, DUST[i], .07, top + Math.random() * 90);
  }
  /** What runs away from him over the ground: a torn crest, light at its tips, that gets lower the further it is, and a smaller one behind it. `back`: the half that is further away than he. */
  ring(ink: Ink, cam: number, top: number, back: boolean) {
    if (this.t < 1 || this.t > BREATH) return; const of = WATER.map(c => ink.color(c));
    for (const [late, size] of [[7, .5], [0, 1]] as const) {
      const r = this.far(this.t - late), high = HIGH * size * (1 - r / REACH) ** .8, n = Math.round(r * 4.7); if (r < 12 || high < 1.4) continue;
      for (let i = back ? n >> 1 : 0, end = back ? n : n >> 1; i < end; i++) {
        const a = i / n * Math.PI * 2, x = Math.round(this.x - cam + Math.cos(a) * r), y = Math.round(this.foot + Math.sin(a) * r * .27), k = grain(i * .13 + late, this.t * .16); if (x < 0 || x > 640 || y < top + 1 || y > 359 || k < .3) continue; // torn
        const h = Math.max(1, Math.round(high * (k * .8 + grain(i * .61, this.t * .4) * .3 - .26) * 1.7)); for (let j = 0; j < h; j++) ink.dot(x, y - j, of[j === h - 1 ? 0 : j > h * .45 ? 1 : 2]); ink.dot(x, y + 1, of[3]);
      }
    }
  }
}
