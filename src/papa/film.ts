// Story pictures that move: short films of 12 drawings a second, each beginning exactly as the painting of the same name.
// The painting stands in until its film can run, and stays for good where a film can't be shown.
const HOME = 'papa/film/';
/** Seconds a film may be ahead or behind before it is set right. */
const SLACK = .3;

export class Films {
  private reel = new Map<string, HTMLVideoElement>(); private last = -1; private since = 0;
  constructor(readonly names: readonly string[]) {}
  /** Fetches them quietly, so that they are there when their picture comes. */
  fetch() {
    for (const n of this.names) { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = `${HOME}${n}.webm`; v.load(); this.reel.set(n, v); }
  }
  /** What the film shows `t` seconds after it began. */
  at(name: string, t: number): HTMLVideoElement | null {
    const v = this.reel.get(name); if (!v || v.readyState < 2 || v.error) return null;
    const now = performance.now(); if (t !== this.last) { this.last = t; this.since = now; } const over = t >= v.duration - .1, still = now - this.since > 150; // the game itself has stopped
    if (over || still) { if (!v.paused) v.pause(); } else { if (Math.abs(v.currentTime - t) > SLACK) v.currentTime = t; if (v.paused) v.play().catch(() => {}); }
    return v;
  }
  rest() { for (const v of this.reel.values()) if (!v.paused) v.pause(); }
  /** For recording: every film stands exactly at `t`. */
  async stand(name: string, t: number) { const v = this.reel.get(name); if (!v) return; v.pause(); const to = Math.min(t, v.duration - .05); if (Math.abs(v.currentTime - to) < .001) return; await new Promise<void>(done => { v.onseeked = () => done(); v.currentTime = to; }); }
}
