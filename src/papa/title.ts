// The picture behind the menu: he stands on the shore and looks after the lanterns. The sea moves, the lanterns breathe, the wind pulls at his cloak.
const W = 1280, H = 720;
/** The part of the picture the wind reaches, and how many steps one gust has. */
const CLOAK = { x: 84, y: 180, w: 200, h: 236, steps: 24 };
/** Open water between the horizon and the surf, clear of the man and the church. */
const SEA: readonly (readonly [number, number])[] = [[338, 218], [890, 218], [890, 244], [1280, 244], [1280, 446], [1000, 420], [800, 372], [560, 352], [338, 326]];
const LANTERNS: readonly (readonly [x: number, y: number, r: number])[] = [[457, 262, 46], [531, 244, 32], [581, 236, 22], [620, 231, 15], [657, 225, 10], [682, 220, 7]];
const smooth = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export class Shore {
  private cloak: HTMLCanvasElement[] = [];
  constructor(private img: HTMLImageElement) {
    const { x, y, w, h, steps } = CLOAK, sheet = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true })!; };
    const src = sheet(); src.drawImage(img, -x, -y); const from = src.getImageData(0, 0, w, h).data;
    for (let s = 0; s < steps; s++) {
      const g = sheet(), out = g.createImageData(w, h), p = s / steps * Math.PI * 2;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { // loose at the lower left, held at his shoulder and boots
        const loose = (1 - smooth(40, 172, i)) * smooth(0, 90, j) * (1 - smooth(196, 234, j)) * smooth(0, 14, i), a = p + (w - i) / 26 + j / 60;
        const u = Math.round(i + Math.sin(a) * 4.6 * loose), v = Math.round(j + Math.sin(a + 1.1) * 3.4 * loose), q = (Math.max(0, Math.min(h - 1, v)) * w + Math.max(0, Math.min(w - 1, u))) * 4, o = (j * w + i) * 4;
        out.data[o] = from[q]; out.data[o + 1] = from[q + 1]; out.data[o + 2] = from[q + 2]; out.data[o + 3] = 255;
      }
      g.putImageData(out, 0, 0); this.cloak.push(g.canvas);
    }
  }
  draw(c: CanvasRenderingContext2D, time: number, glow: HTMLCanvasElement, fog: HTMLCanvasElement) {
    const im = this.img; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(im, 0, 0);
    c.save(); c.beginPath(); SEA.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.clip();
    for (let y = 218; y < 446; y += 3) { const near = (y - 218) / 228, off = Math.round(Math.sin(y / (5 + near * 9) - time / 26) * (1 + near * 3)); if (off) c.drawImage(im, 0, y, W, 3, off, y, W, 3); }
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 44; i++) { // the moon on the water: short glints that come and go
      const k = (time / (46 + i % 7 * 9) + i * .618) % 1, turn = Math.floor(time / (46 + i % 7 * 9) + i * .618), y = 246 + (i * 47.3 + turn * 31) % 180, wide = 26 + (y - 246) * .16, x = 934 + ((i * 71.7 + turn * 53) % 2 - 1) * wide + ((i * 13 + turn * 7) % 9 - 4) * 4;
      c.globalAlpha = Math.sin(k * Math.PI) * .5; c.fillStyle = '#b8b49a'; c.fillRect(Math.round(x), Math.round(y), 4 + (i * 5 + turn) % 9, 1 + (y > 330 ? 1 : 0));
    }
    c.restore();
    c.drawImage(this.cloak[Math.floor(time / 5) % CLOAK.steps], CLOAK.x, CLOAK.y);
    c.save(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true;
    LANTERNS.forEach(([x, y, r], i) => { c.globalAlpha = .62 + Math.sin(time / 31 + i * 1.9) * .2 + Math.sin(time / 7 + i * 4) * .07; c.drawImage(glow, x - r, y - r, r * 2, r * 2); });
    c.globalAlpha = .2 + Math.sin(time / 48) * .14; c.drawImage(glow, 318 - 26, 366 - 74, 52, 148); // the crack in his blade
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 5; i++) { c.globalAlpha = .34; const x = ((i * 397 + time * (.18 + i % 2 * .1)) % 2100 + 2100) % 2100 - 640; c.drawImage(fog, x, 176 + i % 3 * 16, 640, 74); }
    c.restore(); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
  }
}
