// What they have done to him shows on his torn shirt, and not on the glass in front of the picture: first a cut across the chest, later a wound that soaks through the cloth and runs down his leg.
// It is set dot by dot where the cloth is, so it goes along with every drawing of him, and light and folds stay in it.
const CLOTH = new Set([0xddd0c2, 0xab9d93, 0x867970, 0x6b5c52]), SKIN = new Set([0xcfa998, 0x9d7668, 0x724d43]), STEEL = new Set([0x75acbe, 0x527785, 0x324855]);
const BLOOD = { wet: 0xd62a34, fresh: 0xa81826, soaked: 0x86141f, dark: 0x5c0f1a, old: 0x430816 };
/** How far it runs down from the cut, dot by dot from his back to his chest. */
const RUNS = { 1: [0, 1, 0, 2, 1, 3, 1, 0, 0], 2: [1, 3, 2, 5, 3, 11, 4, 6, 2] } as const;
/** So much of the shirt has to be seen; in some drawings the cloak is over all of it. */
const ENOUGH = 45;
export type Wound = keyof typeof RUNS;
/** How badly he is hurt, by what is left of him. */
export const wounded = (hp: number, max: number): Wound | 0 => hp < max * .28 ? 2 : hp < max * .6 ? 1 : 0;

/** `p`: a drawing, four bytes to a pixel, `wide` by `high`. One dot is two pixels, and `ox`, `oy` say where the first whole one begins. */
export function bleed(p: Uint8ClampedArray, wide: number, high: number, ox: number, oy: number, how: Wound) {
  const w = wide - ox >> 1, h = high - oy >> 1, dots = new Int32Array(w * h).fill(-1), at = (x: number, y: number) => x < 0 || y < 0 || x >= w || y >= h ? -1 : dots[y * w + x], skin: number[] = [], cloth: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y * 2 + oy) * wide + x * 2 + ox) * 4; if (p[i + 3] > 200) dots[y * w + x] = p[i] << 16 | p[i + 1] << 8 | p[i + 2]; if (SKIN.has(at(x, y))) skin.push(x, y); }
  const near = (x: number, y: number) => { for (let i = 0; i < skin.length; i += 2) if (Math.abs(skin[i] - x) < 8 && Math.abs(skin[i + 1] - y) < 9) return true; return false; }, blade = (x: number, y: number) => { for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) if (STEEL.has(at(x + i, y + j))) return true; return false; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (CLOTH.has(at(x, y)) && near(x, y) && !blade(x, y)) cloth.push(y * w + x); // the edge of the blade has the same greys
  if (cloth.length < ENOUGH) return; const shirt = new Set(cloth), half = cloth.length >> 1, cx = cloth.map(i => i % w).sort((a, b) => a - b)[half], cy = Math.floor(cloth[half] / w);
  const set = (x: number, y: number, c: number) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const o = ((y * 2 + oy + j) * wide + x * 2 + ox + i) * 4; p[o] = c >> 16; p[o + 1] = c >> 8 & 255; p[o + 2] = c & 255; } };
  RUNS[how].forEach((runs, q) => {
    if (how === 1 && q < 1) return; const x = cx + q - 4, top = cy - 3 + Math.round((q - 4) * .6); let on = false;
    for (let k = 0; k < runs + 2; k++) {
      const c = at(x, top + k), his = shirt.has((top + k) * w + x); if (c < 0 || STEEL.has(c)) { if (on) return; continue; } on = true; const lit = (c >> 16) + (c >> 8 & 255) + (c & 255);
      set(x, top + k, k === 0 ? his ? BLOOD.dark : BLOOD.old : k === 1 ? his ? lit > 450 ? BLOOD.wet : BLOOD.fresh : BLOOD.dark : his ? lit > 570 ? BLOOD.fresh : lit > 360 ? BLOOD.soaked : BLOOD.dark : lit > 135 ? BLOOD.soaked : BLOOD.dark);
    }
  });
}
