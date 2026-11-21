import { campaignCells, ENEMY_ROWS } from './enemy-atlas';
import type { ExternalSprite, FrameBox, ResolvedClip } from './sprites';
import type { EnemyKind } from './story-enemies';
import { loadBossSprites } from './boss-sprites';

// First-pass enemy atlas: four rows of idle/reaction, locomotion, attack, recovery.
// The generated sheets are 1254px and the poses don't sit on exact quarter rows.
// Crop at the measured gaps; keep the body origin fixed horizontally across poses.
const ROWS = [0, 340, 640, 945, 1254];
const KINDS: EnemyKind[] = ['raider', 'slinger', 'bruiser', 'pikeguard', 'cinder', 'warden', 'glasswitch', 'regent'];
export const enemyPortraits = new Map<string, string>();
const image = (url: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error(`Cannot load enemy atlas: ${url}`)); img.src = url;
});
function bounds(ctx: CanvasRenderingContext2D): FrameBox {
  const { width: w, height: h } = ctx.canvas;
  const px = ctx.getImageData(0, 0, w, h);
  let x = w, y = h, right = -1, bottom = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = (j * w + i) * 4 + 3;
    if (px.data[a] < 160) { px.data[a] = 0; continue; }
    px.data[a] = 255;
    x = Math.min(x, i); y = Math.min(y, j); right = Math.max(right, i); bottom = Math.max(bottom, j);
  }
  ctx.putImageData(px, 0, 0);
  if (right < x) throw new Error('Empty enemy frame');
  return { x, y, w: right - x + 1, h: bottom - y + 1 };
}

export async function loadEnemySprites(): Promise<Map<string, ExternalSprite>> {
  const registry = new Map<string, ExternalSprite>();
  for (const kind of KINDS) {
    if(kind==='warden'||kind==='glasswitch'||kind==='regent'){
      for(const [key,sprite]of await loadBossSprites(kind))registry.set(key,sprite);
      continue;
    }
    const atlas = await image(`/sprites/enemies/${kind}.png`);
    let cells: HTMLCanvasElement[] = [], source: FrameBox[] = [], origins: number[] = [];
    const extended = !!ENEMY_ROWS[kind];
    if (extended) ({ cells, source, origins } = campaignCells(atlas, kind, bounds));
    else for (let i = 0; i < 16; i++) {
      const row = Math.floor(i / 4), col = i % 4;
      let left = Math.round(col * 313.5), right = Math.round((col + 1) * 313.5);
      // The brute's extended fist crosses the nominal cell edge; the next pose starts later.
      if (kind === 'bruiser' && i === 9) right = 665;
      if (kind === 'bruiser' && i === 10) left = 665;
      const c = document.createElement('canvas'); c.width = right - left; c.height = ROWS[row + 1] - ROWS[row];
      const ctx = c.getContext('2d')!;
      ctx.drawImage(atlas, left, ROWS[row], c.width, c.height, 0, 0, c.width, c.height);
      cells.push(c); source.push(bounds(ctx));
      origins.push(col * 313.5 + (kind === 'slinger' ? 164 : 150) - left);
    }
    const scale = (kind === 'bruiser' ? 62 : 56) / source[0].h;
    const frames: HTMLImageElement[] = [], boxes: FrameBox[] = [];
    for (let i = 0; i < cells.length; i++) {
      const c = document.createElement('canvas'); c.width = 112; c.height = 96;
      const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
      const ground = i === 13 ? source[14].y + source[14].h : source[i].y + source[i].h;
      ctx.drawImage(cells[i], Math.round(48 - origins[i] * scale), Math.round(80 - ground * scale), Math.round(cells[i].width * scale), Math.round(cells[i].height * scale));
      boxes.push(bounds(ctx)); frames.push(await image(c.toDataURL()));
    }
    const portrait = document.createElement('canvas'); portrait.width = portrait.height = 80;
    const pc = portrait.getContext('2d')!; pc.imageSmoothingEnabled = false;
    pc.fillStyle = '#09172b'; pc.fillRect(0, 0, 80, 80);
    pc.drawImage(cells[0], origins[0] - 62, source[0].y, 124, 124, 0, 0, 80, 80);
    enemyPortraits.set(`enemy-${kind}`, portrait.toDataURL());
    const add = (states: string[], indices: number[], clip: ResolvedClip) => {
      const b = indices.map(i => boxes[i]); const x = Math.min(...b.map(v => v.x)), y = Math.min(...b.map(v => v.y));
      const sprite: ExternalSprite = {
        frames: indices.map(i => frames[i]), boxes: b, origins: b.map(() => ({ x: 48, y: 80 })),
        bbox: { x, y, w: Math.max(...b.map(v => v.x + v.w)) - x, h: Math.max(...b.map(v => v.y + v.h)) - y },
        clip, weaponBaked: false, ready: true, pixelScale: 1, authoredMotion: true, bakedSmear: true,
      };
      for (const state of states) registry.set(`enemy-${kind}/${state}`, sprite);
    };
    if (extended) {
      const skill: ResolvedClip = { kind: 'phased', tpf: 4, phased: { pre: [0], hit: 1, post: [2,3] } };
      add(['enemy-skill-a'], [16,17,18,19], skill);
      add(['enemy-skill-b'], [20,21,22,23], skill);
    }
    add(['idle','drink','victory','powered_idle','powerup'], [0,1], { kind: 'loop', tpf: 18 });
    add(['walk'], [4,5,6,7], { kind: 'loop', tpf: 7 });
    add(['run'], [4,5,6,7], { kind: 'loop', tpf: 4 });
    add(['defend','counter','catching'], [2], { kind: 'seq', tpf: 1 });
    add(['hurt','caught','guardbreak'], [3], { kind: 'seq', tpf: 1 });
    add(['dizzy'], [3,0], { kind: 'loop', tpf: 14 });
    add(['punch1','punch2','finisher','runatk','jumpatk','swing','throwatk','special','uppercut','dashatk','catchpunch','throwing','multihit','flurry_right','flurry_finish','slam','charge','sweep','counterstrike'], [8,9,10,11], { kind: 'phased', tpf: 4, phased: { pre: [0], hit: 1, post: [2,3] } });
    add(['pickup'], [0,12,12,15,0], { kind: 'seq', tpf: 2 });
    // The three entries match the renderer's airborne/bounce selector.
    add(['fall','fall_ko'], [13,13,14], { kind: 'seq', tpf: 8 });
    add(['lying','lying_pre','lying_dead'], [14], { kind: 'seq', tpf: 1 });
    add(['getup'], [14,15,0], { kind: 'seq', tpf: 5 });
    add(['jump','jumpsquat','land','roll','flip','leap','dive'], [12,13,15], { kind: 'jump', tpf: 1, jump: { crouch: 0, rising: 1, apex: 1, falling: 1, land: 2 } });
  }
  return registry;
}
