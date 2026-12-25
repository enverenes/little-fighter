// The picture behind the menu: he stands on the shore and looks after the lanterns. It is drawn in the same large dots as the pictures of the story (paint.ts), one drawing after the other; nothing in it is bent to look alive.
import { HIGH, ROW, WIDE } from './paint';
import { STRIPS } from './strips';

/** So many ticks each drawing stays: the wind in his cloak, and the light on the water in the morning. */
const STAYS = { wind: 8, morning: 11 } as const;
/** One drawing of a sheet, as large as the screen. */
const put = (c: CanvasRenderingContext2D, im: HTMLImageElement, i: number) => { c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(im, i % ROW * WIDE, Math.floor(i / ROW) * HIGH, WIDE, HIGH, 0, 0, WIDE * 4, HIGH * 4); };
/** The shore at night, and `dawn`: the same shore in the morning. There is a sword in the sand, and a small wooden boat. */
export function shore(c: CanvasRenderingContext2D, img: Record<string, HTMLImageElement>, time: number, dawn = false) {
  if (dawn && img['title-dawn']) { const l = STRIPS['title-dawn'].shines; put(c, img['title-dawn'], l[Math.floor(time / STAYS.morning) % l.length]); return; }
  if (img.title) { const l = STRIPS.title.blows; put(c, img.title, l[Math.floor(time / STAYS.wind) % l.length]); }
}
