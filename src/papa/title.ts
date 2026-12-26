// The picture behind the menu: he stands on the shore and looks after the lanterns. It is a film in the same large dots as those of the story (paint.ts), one drawing after the other; nothing in it is bent to look alive.
import { HIGH, ROW, WIDE } from './paint';
import { STRIPS } from './strips';
import { FILM } from './tale';

/** One drawing of a sheet, as large as the screen. */
const put = (c: CanvasRenderingContext2D, im: ImageBitmap, i: number) => { c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(im, i % ROW * WIDE, Math.floor(i / ROW) * HIGH, WIDE, HIGH, 0, 0, WIDE * 4, HIGH * 4); };
/** The shore at night, or the same shore in the morning: there is a sword in the sand, and a small wooden boat. `time` in ticks. */
export const SHORE = { night: 'title', dawn: 'title-dawn' } as const;
export function shore(c: CanvasRenderingContext2D, film: ImageBitmap | undefined, time: number, dawn = false) {
  if (!film) return; const l = dawn ? STRIPS['title-dawn'].shines : STRIPS.title.blows; put(c, film, l[Math.floor(time * FILM / 60) % l.length]);
}
