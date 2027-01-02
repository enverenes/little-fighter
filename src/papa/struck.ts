// What a very hard blow looks like. For three or four ticks the place is gone: there is only the dark, the two of them cut out of it, and one thin line where the steel went through. Then it goes on as if nothing had been.
// No colour is ever laid over the screen for this. It is a picture of its own, and whoever plays sees who has hit whom.
type Ink = CanvasRenderingContext2D;
/** The dark, he, the others, and the line. When the rage in him strikes, the others burn and the line is red. */
export interface Cut { air: string; him: string; them: string; line: string; /** A line around everybody, where the dark behind them could swallow them. */ rim?: string }
const COLD: Cut = { air: '#0f0e19', him: '#e6eedf', them: '#5b6a8c', line: '#ffffff' }, RAGE: Cut = { air: '#12090e', him: '#f6e2c8', them: '#8e1c28', line: '#ff4a3c' };

export class Struck {
  private left = 0; private rage = false; private turn = 0;
  /** `v`: how hard, 0 to 1. What is weaker than a third isn't worth a picture. */
  hit(v: number, rage = false) { const n = v < .33 ? 0 : v < .6 ? 3 : 4; if (n > this.left) { if (!this.left) this.turn++; this.left = n; this.rage = rage; } }
  rest() { this.left = 0; }
  tick() { if (this.left) this.left--; }
  get now(): Cut | null { return this.left ? this.rage ? RAGE : COLD : null; }
  /** The line through whoever was hit, from one end of the screen to the other, thin at its ends; it leans another way every time, and it is gone from the middle outwards. In units of the world, two to a dot. */
  through(c: Ink, x: number, y: number, cut: Cut) {
    const lean = [-.62, .34, -.2, .8, -.95, .52][this.turn % 6], long = 330, open = this.left === 1 ? 60 : 0; c.fillStyle = cut.line;
    for (let i = -long; i <= long; i += 2) { const far = Math.abs(i) / long; if (Math.abs(i) < open) continue; const thick = far > .8 ? 1 : far > .35 ? 2 : 4, px = Math.round((x + i * Math.cos(lean)) / 2) * 2, py = Math.round((y + i * Math.sin(lean)) / 2) * 2; c.fillRect(px, py - (thick >> 1), 2, thick); }
  }
}
