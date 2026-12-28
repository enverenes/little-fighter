// What hangs in the air where he was, when he goes too fast for the eye: his own shape, dark as his cloak, which burns away from its edges until a few shreds are left.
import { grain, type Ink } from './ink';
import { lum, type Skin } from './skins';

/** So long it hangs there, in ticks. */
export const HANGS = 13;
/** The cloak in the dark, and where some light falls on him; and what is burning away of it, dying down. */
const CLOTH = ['#1c0910', '#380d17'], EMBERS = ['#c6262a', '#76101a', '#540b15'];

/** One of them so many ticks old, with his feet there. */
export function tatter(ink: Ink, s: Skin, x: number, y: number, face: number, age: number) {
  const gone = Math.pow(age / HANGS, .8) * .86, cloth = CLOTH.map(c => ink.color(c)), ember = ink.color(EMBERS[Math.min(EMBERS.length - 1, Math.floor(age / HANGS * EMBERS.length))]);
  for (let r = 0; r < s.h; r++) for (let c = 0; c < s.w; c++) {
    const p = s.px[r * s.w + c]; if (p >>> 24 < 128) continue; const u = x + (c - s.ax) * face, v = y + r - s.ay, left = grain(u * .13, v * .09) * .72 + grain(u * .37, v * .24) * .28 - gone; // the same shreds for all that hang in one place: together they are one cloth
    if (left > 0) ink.dot(u, v, left < .05 ? ember : cloth[lum(p) > 70 ? 1 : 0]);
  }
}
