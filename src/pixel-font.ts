// A 5x7 bitmap font for in-fight text (combo counter, callouts), so words sit on the pixel grid
// like the art does. Each glyph is seven rows of five bits, high bit on the left.
const G: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31],
  3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14],
  6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4],
  '.': [0, 0, 0, 0, 0, 12, 12], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0], "'": [4, 4, 8, 0, 0, 0, 0], '/': [1, 1, 2, 4, 8, 16, 16],
  x: [0, 0, 17, 10, 4, 10, 17], ',': [0, 0, 0, 0, 12, 4, 8], '&': [12, 18, 20, 8, 21, 18, 13],
};
const glyph = (ch: string) => G[ch] ?? G[ch.toUpperCase()] ?? G['?'];

/** Width of text in font cells (5 per glyph, 1 between). */
export const textCells = (text: string) => Math.max(0, text.length * 6 - 1);

const cache = new Map<string, HTMLCanvasElement>();

/**
 * Text drawn at `cell` screen pixels per font pixel with a 1-cell ink outline, rendered once to a
 * small canvas and reused. Returns a canvas of (cells + 2) * cell by 9 * cell pixels.
 */
export function pixelText(text: string, cell: number, fill: string, outline = '#0b0b0e', shade?: string): HTMLCanvasElement {
  const key = `${text}|${cell}|${fill}|${outline}|${shade ?? ''}`;
  let cv = cache.get(key);
  if (cv) return cv;
  const cols = textCells(text) + 2, rows = 9;
  cv = document.createElement('canvas');
  cv.width = cols * cell; cv.height = rows * cell;
  const ctx = cv.getContext('2d')!;
  const on = (gx: number, gy: number) => {
    const i = Math.floor((gx - 1) / 6), cx = (gx - 1) % 6;
    if (i < 0 || i >= text.length || cx > 4 || gy < 1 || gy > 7) return false;
    return ((glyph(text[i])[gy - 1] >> (4 - cx)) & 1) === 1;
  };
  for (let gy = 0; gy < rows; gy++) for (let gx = 0; gx < cols; gx++) {
    if (on(gx, gy)) {
      // The lower rows take the shade colour: a two-tone face like arcade lettering
      ctx.fillStyle = shade && gy >= 5 ? shade : fill;
    } else if (on(gx - 1, gy) || on(gx + 1, gy) || on(gx, gy - 1) || on(gx, gy + 1) || on(gx - 1, gy - 1) || on(gx + 1, gy + 1) || on(gx - 1, gy + 1) || on(gx + 1, gy - 1)) {
      ctx.fillStyle = outline;
    } else continue;
    ctx.fillRect(gx * cell, gy * cell, cell, cell);
  }
  if (cache.size > 96) cache.delete(cache.keys().next().value!);
  cache.set(key, cv);
  return cv;
}
