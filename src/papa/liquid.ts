// Whatever is soft and shines: round masses that run into each other, and every one of them in the same few flat tones, which lie in each other like rings. No grain and nothing strewn.

/** From what is brightest to its edge. */
export const SEA = ['#f6fff4', '#bff0da', '#68cdbd', '#2f929a', '#175a70', '#0b2f47'] as const;

export class Liquid {
  private readonly f: Float32Array; private x0 = 0; private x1 = -1; private y0 = 0; private y1 = -1;
  constructor(readonly w: number, readonly h: number) { this.f = new Float32Array(w * h); this.clear(); }
  clear() { for (let y = this.y0; y <= this.y1; y++) this.f.fill(0, y * this.w + this.x0, y * this.w + this.x1 + 1); this.x0 = this.w; this.y0 = this.h; this.x1 = this.y1 = -1; }
  /** One round mass more: how deep inside of it each dot lies. */
  add(x: number, y: number, r: number) {
    if (r < .5) return; const a0 = Math.max(0, Math.ceil(x - r)), a1 = Math.min(this.w - 1, Math.floor(x + r)), b0 = Math.max(0, Math.ceil(y - r)), b1 = Math.min(this.h - 1, Math.floor(y + r)); if (a1 < a0 || b1 < b0) return;
    this.x0 = Math.min(this.x0, a0); this.x1 = Math.max(this.x1, a1); this.y0 = Math.min(this.y0, b0); this.y1 = Math.max(this.y1, b1); for (let j = b0; j <= b1; j++) for (let i = a0, k = j * this.w + a0; i <= a1; i++, k++) { const d = r - Math.hypot(i - x, j - y); if (d > this.f[k]) this.f[k] = d; }
  }
  /** Puts it down: `deep` says from which depth on each tone begins, the brightest first. */
  rings(put: (x: number, y: number, tone: number) => void, deep: readonly number[]) { for (let y = this.y0; y <= this.y1; y++) for (let x = this.x0, k = y * this.w + x; x <= this.x1; x++, k++) { const v = this.f[k]; if (v <= 0) continue; let n = 0; while (n < deep.length && v < deep[n]) n++; put(x, y, n); } }
}
