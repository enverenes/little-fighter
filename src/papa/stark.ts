// What lightning makes of a place. For four ticks there are only two colours left of it, then three, then four, and then it is night again. Whoever stands there is a black shape until his own colours come back.
// Nothing is laid over the picture for this. It is the same picture with fewer colours, so every dot of it stays where it is.
type Picture = HTMLImageElement | HTMLCanvasElement;
/** The black of a shape against the light. */
export const INK = '#120f22';
/** For how many ticks it has two, three and four colours. */
export const LASTS = [4, 5, 5] as const;
/** How bright a dot has to be, 0 to 255, and what it becomes. The wet ground throws the light back: it takes less there, or nobody who stands on it could be told from it. */
type Row = readonly (readonly [from: number, color: number])[];
const FAR: readonly Row[] = [[[0, 0x120f22], [38, 0xe9e6ff]], [[0, 0x120f22], [30, 0x6d66a6], [52, 0xe9e6ff]], [[0, 0x120f22], [26, 0x4a4280], [40, 0xa9a2de], [70, 0xf4f2ff]]];
const GROUND: readonly Row[] = [[[0, 0x120f22], [17, 0xe9e6ff]], [[0, 0x120f22], [14, 0x8f88c8], [40, 0xe9e6ff]], [[0, 0x120f22], [14, 0x6d66a6], [36, 0xa9a2de], [62, 0xf4f2ff]]];
/** What a dot becomes: red, green, blue, 0 to 255, as one number. */
export function tone(r: number, g: number, b: number, of: number, ground = false): number { const l = (r * 77 + g * 150 + b * 29) >> 8, row = (ground ? GROUND : FAR)[of]; let c = row[0][1]; for (const [from, color] of row) if (l >= from) c = color; return c; }

export class Stark {
  private t = 0; private readonly made = new Map<string, HTMLCanvasElement[]>();
  strikes() { this.t = LASTS[0] + LASTS[1] + LASTS[2]; }
  rest() { this.t = 0; this.made.clear(); }
  tick() { if (this.t) this.t--; }
  /** Which of the three it is now, or -1. */
  get now() { return !this.t ? -1 : this.t > LASTS[1] + LASTS[2] ? 0 : this.t > LASTS[2] ? 1 : 2; }
  /** One picture in as many colours. All three are made at once, and best while nobody is looking. */
  of(name: string, im: Picture, n: number, ground = false): HTMLCanvasElement {
    let all = this.made.get(name); if (all) return all[n]; const w = im.width, h = im.height, from = document.createElement('canvas'); from.width = w; from.height = h; const g = from.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); const was = g.getImageData(0, 0, w, h).data;
    all = LASTS.map((_, k) => { const m = document.createElement('canvas'), q = m.getContext('2d')!; m.width = w; m.height = h; const d = q.createImageData(w, h), o = d.data; for (let i = 0; i < was.length; i += 4) { const c = tone(was[i], was[i + 1], was[i + 2], k, ground); o[i] = c >> 16; o[i + 1] = c >> 8 & 255; o[i + 2] = c & 255; o[i + 3] = 255; } q.putImageData(d, 0, 0); return m; });
    this.made.set(name, all); return all[n];
  }
}
