// The picture behind the menu: he stands on the shore and looks after the lanterns.
// Nothing in it is bent to look alive. The cloak and the sea are frames, one painting after the other, and each frame fades into the next.
import { drift, shed } from './glow';
import { FINE, grain } from './ink';

const LANTERNS: readonly (readonly [x: number, y: number, r: number])[] = [[457, 262, 46], [531, 244, 32], [581, 236, 22], [620, 231, 15], [657, 225, 10], [682, 220, 7]];
/** Where the frames lie in the picture, how many there are, how they are laid out and how many ticks each of them stays. */
const CLOAK = { x: 70, y: 146, w: 276, h: 312, n: 48, across: 8, stay: 5 }, SEA = { y: 212, w: 1280, h: 288, n: 42, sheet: 21, stay: 60 * 5 / 42 };

/** Where the morning lies on the water of the last picture: left, top, width, height, how many glints, and their colour. */
const MORNING: readonly (readonly [number, number, number, number, number, string])[] = [[262, 238, 132, 250, 46, '#ffe2a0'], [0, 236, 1280, 96, 40, '#cfe4f6'], [330, 470, 700, 190, 26, '#ffcf8a']];

export class Shore {
  constructor(private img: Record<string, HTMLImageElement>) {}
  private sea(c: CanvasRenderingContext2D, i: number) { c.drawImage(this.img['title-sea' + Math.floor(i / SEA.sheet)], 0, i % SEA.sheet * SEA.h, SEA.w, SEA.h, 0, SEA.y, SEA.w, SEA.h); }
  /** The same shore in the morning. There is a sword in the sand, and a small wooden boat. */
  private empty(c: CanvasRenderingContext2D, time: number) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(this.img['title-dawn'], 0, 0); c.globalCompositeOperation = 'lighter';
    for (const [z, [x, y, w, h, n, color]] of MORNING.entries()) { c.fillStyle = color; for (let i = 0; i < n; i++) { const long = 60 + i * 7 % 50, at = time / long + i * .618, turn = Math.floor(at), k = at - turn; c.globalAlpha = Math.sin(k * Math.PI) * .55; c.fillRect(Math.round(x + w * grain(turn * 7.31 + i * 3.7, z * 5.1 + i)), Math.round(y + h * grain(i * 9.13 + z, turn * 5.77 + i * 1.9)), 3 + (i * 5 + turn) % 9, 1); } }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  draw(c: CanvasRenderingContext2D, time: number, fog: HTMLCanvasElement, dawn = false) {
    if (dawn) { this.empty(c, time); return; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(this.img.title, 0, 0);
    this.sea(c, Math.floor(time / SEA.stay) % SEA.n);
    const k = Math.floor(time / CLOAK.stay) % CLOAK.n; c.drawImage(this.img['title-cloak'], k % CLOAK.across * CLOAK.w, Math.floor(k / CLOAK.across) * CLOAK.h, CLOAK.w, CLOAK.h, CLOAK.x, CLOAK.y, CLOAK.w, CLOAK.h);
    c.setTransform(FINE, 0, 0, FINE, 0, 0); LANTERNS.forEach(([x, y, r], i) => shed(c, 'cold', x / FINE, y / FINE, r / FINE, r / FINE, .62 + Math.sin(time / 31 + i * 1.9) * .2 + Math.sin(time / 7 + i * 4) * .07));
    shed(c, 'cold', 318 / FINE, 366 / FINE, 26 / FINE, 74 / FINE, .3 + Math.sin(time / 48) * .14); // the crack in his blade
    drift(c, fog, -time * .06, 90, .34); drift(c, fog, 190 - time * .11, 102, .26); c.setTransform(1, 0, 0, 1, 0, 0);
  }
}
