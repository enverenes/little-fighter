// The picture behind the menu: he stands on the shore and looks after the lanterns.
// Nothing in it is bent to look alive. The cloak and the sea are frames, one painting after the other, and each frame fades into the next.
const LANTERNS: readonly (readonly [x: number, y: number, r: number])[] = [[457, 262, 46], [531, 244, 32], [581, 236, 22], [620, 231, 15], [657, 225, 10], [682, 220, 7]];
/** Where the frames lie in the picture, how many there are, how they are laid out and how many ticks each of them stays. */
const CLOAK = { x: 70, y: 146, w: 276, h: 312, n: 48, across: 8, stay: 5 }, SEA = { y: 212, w: 1280, h: 288, n: 42, sheet: 21, stay: 60 * 5 / 42 };

export class Shore {
  constructor(private img: Record<string, HTMLImageElement>) {}
  private sea(c: CanvasRenderingContext2D, i: number) { c.drawImage(this.img['title-sea' + Math.floor(i / SEA.sheet)], 0, i % SEA.sheet * SEA.h, SEA.w, SEA.h, 0, SEA.y, SEA.w, SEA.h); }
  draw(c: CanvasRenderingContext2D, time: number, glow: HTMLCanvasElement, fog: HTMLCanvasElement) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(this.img.title, 0, 0);
    const wave = time / SEA.stay % SEA.n, i = Math.floor(wave); this.sea(c, i); c.globalAlpha = wave - i; this.sea(c, (i + 1) % SEA.n); c.globalAlpha = 1;
    const k = Math.floor(time / CLOAK.stay) % CLOAK.n; c.drawImage(this.img['title-cloak'], k % CLOAK.across * CLOAK.w, Math.floor(k / CLOAK.across) * CLOAK.h, CLOAK.w, CLOAK.h, CLOAK.x, CLOAK.y, CLOAK.w, CLOAK.h);
    c.save(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true;
    LANTERNS.forEach(([x, y, r], i) => { c.globalAlpha = .62 + Math.sin(time / 31 + i * 1.9) * .2 + Math.sin(time / 7 + i * 4) * .07; c.drawImage(glow, x - r, y - r, r * 2, r * 2); });
    c.globalAlpha = .2 + Math.sin(time / 48) * .14; c.drawImage(glow, 318 - 26, 366 - 74, 52, 148); // the crack in his blade
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 5; i++) { c.globalAlpha = .34; const x = ((i * 397 + time * (.18 + i % 2 * .1)) % 2100 + 2100) % 2100 - 640; c.drawImage(fog, x, 176 + i % 3 * 16, 640, 74); }
    c.restore(); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
  }
}
