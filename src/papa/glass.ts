// What the picture is seen through. A window is hardly ever exactly once or twice as wide as the picture, and then some pixels
// would come out wider than others and crawl as soon as anything moves. So the picture is first made larger by a whole number,
// every pixel the same, and then the browser shrinks that a little.
/** From this many times on nobody sees the difference any more, and it would only cost time. */
const ENOUGH = 3;
export class Glass {
  private pane: HTMLCanvasElement | null = null; private c: CanvasRenderingContext2D | null = null; private wide = 0; private many = 0;
  constructor(private from: HTMLCanvasElement) {}
  /** After every picture. */
  show() {
    const wide = Math.round(Math.min(innerWidth, innerHeight * 16 / 9) * devicePixelRatio); if (wide !== this.wide) { this.wide = wide; this.fit(wide / this.from.width); }
    if (this.many) { const c = this.c!; c.imageSmoothingEnabled = false; c.drawImage(this.from, 0, 0, this.pane!.width, this.pane!.height); }
  }
  private fit(times: number) {
    const even = Math.abs(times - Math.round(times)) < .004, many = even || times >= ENOUGH || times < .5 ? 0 : Math.ceil(times); if (many === this.many) return; this.many = many; this.from.style.display = many ? 'none' : ''; if (!many) { this.pane?.remove(); this.pane = null; return; }
    if (!this.pane) { this.pane = document.createElement('canvas'); this.pane.className = 'pane'; this.pane.setAttribute('aria-hidden', 'true'); this.from.after(this.pane); } this.pane.width = this.from.width * many; this.pane.height = this.from.height * many; this.c = this.pane.getContext('2d', { alpha: false });
  }
}
