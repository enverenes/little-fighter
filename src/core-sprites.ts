import { CORE_ANIMATIONS, coreGround, isKeyedPixel } from './core-animation';
import type { ExternalSprite, FrameBox } from './sprites';

export const PALETTES: Record<string, string[]> = {
  ronin: ['331a19','97828a','4d2d2c','3c1e2b','beacb3','452432','8a0b41','5c3747','ce2038','4f2a3a','442b61','5f4181','341a25','7c5969','9e7688','745663','dadada','331685','432792','c1c1c1','8a767e','9a7686'],
  kaito: ['08080d','232774','333892','1c1c27','323243','878790','1d1d39','000334','1f0d60','a0a0ad','a11324','c9a179','b47d55','881422','d2d2d2','cd2c3f','171723','ffffff','b5a4a4','222232'],
  bastion: ['4c5a5f','56666c','888888','667980','a4aeb2','414e53','666666','c9c9c9','929ca0','333c3f','9c9c9c','f6f4f4','b5b5b5','9e9d9d','4b4b4b','e2e2e2','713030','883636','445358','3c494d','4b4747','5c5959','2e4453','5d5d5d'],
  kade: ['171820','302720','554131','8b5a35','bd8048','e8af6a','ffe0a0','343a29','555f36','899354','2a303b','454c58','687080','a3a995','dbd4b0','fff3d0'],
  sora: ['161622','2b2d40','4a5060','173e47','2e6470','539391','54232e','9e3740','c25949','785033','b8874e','e0af67','ca8b5c','edbf8b','a3cec1','f0e2b1'],
};

const image = (url: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error(`Cannot load ${url}`)); img.src = url;
});
export { image as loadSpriteImage, bounds as spriteBounds };
function bounds(data: Uint8ClampedArray, w: number, h: number): FrameBox {
  let x = w, y = h, r = -1, b = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = (j * w + i) * 4;
    if (isKeyedPixel(data[p], data[p + 1], data[p + 2], data[p + 3])) continue;
    x = Math.min(x, i); y = Math.min(y, j); r = Math.max(r, i); b = Math.max(b, j);
  }
  if (r < 0) throw new Error('Empty Sheet A cell');
  return { x, y, w: r - x + 1, h: b - y + 1 };
}

/** One scale from the registration idle, never from a crouch, weapon or airborne pose. */
export async function loadCoreSprites(id: string): Promise<Map<string, ExternalSprite>> {
  if (!PALETTES[id]) return new Map();
  const sheet = await image(`/sprites/${id}/sheet-a.png`);
  if (sheet.width !== 1536 || sheet.height !== 1024) throw new Error(`Invalid ${id} Sheet A grid`);
  const palette = PALETTES[id].map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
  const cells: HTMLCanvasElement[] = [], source: FrameBox[] = [];
  for (let i = 0; i < 24; i++) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(sheet, (i % 6) * 256, Math.floor(i / 6) * 256, 256, 256, 0, 0, 256, 256);
    const px = ctx.getImageData(0, 0, 256, 256);
    for (let j = 0; j < px.data.length; j += 4) {
      px.data[j + 3] = isKeyedPixel(px.data[j], px.data[j + 1], px.data[j + 2], px.data[j + 3]) ? 0 : 255;
    }
    ctx.putImageData(px, 0, 0); cells.push(c); source.push(bounds(px.data, 256, 256));
  }
  const registration = source[23], scale = 56 / registration.h;
  // The references place the body at x30/64. Do not centre individual pose bounds:
  // doing so would erase the displacement of a recoil or extended sword.
  const anchor = 120;
  const frames: HTMLImageElement[] = [], boxes: FrameBox[] = [];
  for (let i = 0; i < 24; i++) {
    const canvas = document.createElement('canvas'); canvas.width = 112; canvas.height = 96;
    const ctx = canvas.getContext('2d')!; ctx.imageSmoothingEnabled = false;
    const foot = coreGround(i, source[i].y + source[i].h, source[17].y + source[17].h);
    ctx.drawImage(cells[i], Math.round(48 - anchor * scale), Math.round(80 - foot * scale), Math.round(256 * scale), Math.round(256 * scale));
    const px = ctx.getImageData(0, 0, 112, 96);
    for (let j = 0; j < px.data.length; j += 4) {
      if (px.data[j + 3] < 128) { px.data[j + 3] = 0; continue; }
      let best = palette[0], score = Infinity;
      for (const c of palette) {
        const distance = (c[0] - px.data[j]) ** 2 + (c[1] - px.data[j + 1]) ** 2 + (c[2] - px.data[j + 2]) ** 2;
        if (distance < score) { score = distance; best = c; }
      }
      px.data.set([...best, 255], j);
    }
    ctx.putImageData(px, 0, 0); boxes.push(bounds(px.data, 112, 96)); frames.push(await image(canvas.toDataURL()));
  }
  const out = new Map<string, ExternalSprite>();
  for (const [state, animation] of Object.entries(CORE_ANIMATIONS)) {
    const b = animation.frames.map(i => boxes[i]), x = Math.min(...b.map(v => v.x)), y = Math.min(...b.map(v => v.y));
    out.set(`${id}/${state}`, {
      frames: animation.frames.map(i => frames[i]), boxes: b, origins: b.map(() => ({ x: 48, y: 80 })),
      bbox: { x, y, w: Math.max(...b.map(v => v.x + v.w)) - x, h: Math.max(...b.map(v => v.y + v.h)) - y },
      clip: animation.clip, weaponBaked: false, ready: true, authoredMotion: true, pixelScale: 1,
    });
  }
  out.set(`${id}/walk_sheet_a`, out.get(`${id}/walk`)!);
  try { out.set(`${id}/walk`, await loadWalkSprites(id, palette)); }
  catch (error) { console.error(`Could not load ${id} walk revision; keeping Sheet A walk`, error); }
  return out;
}

// Measured head/visor registration in the authored 384×512 cells. Register the
// upper body, not the total silhouette: alternating feet must not pull it sideways.
const WALK_HEAD_X: Record<string, number[]> = {
  ronin: [242,216,215,245,242,220,218,246],
  kaito: [219,232,222,222,220,228,219,223],
  bastion: [242,247,242,247,247,247,244,248],
  kade: [217,221,206,220,203,201,201,210],
  sora: [198,219,216,225,202,220,211,216],
};

async function loadWalkSprites(id: string, palette: number[][]): Promise<ExternalSprite> {
  const sheet = await image(`/sprites/${id}/walk-v2.png`);
  if (sheet.width !== 1536 || sheet.height !== 1024) throw new Error(`Invalid ${id} walk grid`);
  const cells: HTMLCanvasElement[] = [], source: FrameBox[] = [];
  for (let i = 0; i < 8; i++) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(sheet, (i % 4) * 384, Math.floor(i / 4) * 512, 384, 512, 0, 0, 384, 512);
    const px = ctx.getImageData(0, 0, 384, 512);
    for (let j = 0; j < px.data.length; j += 4) px.data[j + 3] = isKeyedPixel(px.data[j], px.data[j + 1], px.data[j + 2], px.data[j + 3]) ? 0 : 255;
    ctx.putImageData(px, 0, 0); cells.push(c); source.push(bounds(px.data, 384, 512));
  }
  // One scale for the whole cycle. Median standing height ignores the minor bob.
  const heights = source.map(b => b.h).sort((a, b) => a - b);
  const scale = 56 / ((heights[3] + heights[4]) / 2);
  const frames: HTMLImageElement[] = [], boxes: FrameBox[] = [], origins: Array<{x:number;y:number}> = [];
  for (let i = 0; i < 8; i++) {
    const c = document.createElement('canvas'); c.width = 112; c.height = 96;
    const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cells[i], Math.round(52 - WALK_HEAD_X[id][i] * scale), Math.round(80 - (source[i].y + source[i].h) * scale), Math.round(384 * scale), Math.round(512 * scale));
    const px = ctx.getImageData(0, 0, 112, 96);
    for (let j = 0; j < px.data.length; j += 4) {
      if (px.data[j + 3] < 128) { px.data[j + 3] = 0; continue; }
      let best = palette[0], score = Infinity;
      for (const color of palette) {
        const d = (color[0]-px.data[j])**2 + (color[1]-px.data[j+1])**2 + (color[2]-px.data[j+2])**2;
        if (d < score) { score = d; best = color; }
      }
      px.data.set([...best,255],j);
    }
    ctx.putImageData(px, 0, 0);
    const box = bounds(px.data, 112, 96);
    boxes.push(box); origins.push({x:48,y:box.y+box.h}); frames.push(await image(c.toDataURL()));
  }
  const x = Math.min(...boxes.map(b=>b.x)), y = Math.min(...boxes.map(b=>b.y));
  return { frames, boxes, origins, bbox:{x,y,w:Math.max(...boxes.map(b=>b.x+b.w))-x,h:Math.max(...boxes.map(b=>b.y+b.h))-y},
    clip:{kind:'loop',tpf:4.5}, weaponBaked:false, ready:true, authoredMotion:true, pixelScale:1 };
}
