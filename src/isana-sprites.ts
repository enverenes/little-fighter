import type { ExternalSprite, FrameBox, ResolvedClip } from './sprites';
import { ISANA_FRAMES, type IsanaFrame } from './isana-frames';
import { SKILL_ANIMATIONS } from './skill-animation';
import { ITEM_GRIPS, type Grip } from './item-grips';
import type { Fighter } from './fighter';
import { loadPaintedIsana } from './isana-painted';
import { loadIsanaHarpoonSprites } from './isana-harpoon-sprites';

// Painted body poses use measured feet and hands; the legacy atlas supplies only harpoon/whale art.

interface Anim { frames: IsanaFrame[]; clip: ResolvedClip }
const seq = (frames: IsanaFrame[], tpf = 6, tpfs?: number[]): Anim => ({ frames, clip: { kind: 'seq', tpf, tpfs } });
const loop = (frames: IsanaFrame[], tpf: number): Anim => ({ frames, clip: { kind: 'loop', tpf } });
/** Wind-up keys over the startup, the impact key held through the active window, recovery keys after. */
const strike = (pre: IsanaFrame[], hit: IsanaFrame, post: IsanaFrame[]): Anim => ({
  frames: [...pre, hit, ...post],
  clip: { kind: 'phased', tpf: 4, phased: { pre: pre.map((_, i) => i), hit: pre.length, post: post.map((_, i) => pre.length + 1 + i) } },
});
const airborne = (crouch: IsanaFrame, rising: IsanaFrame, apex: IsanaFrame, falling: IsanaFrame, land: IsanaFrame): Anim => ({
  frames: [crouch, rising, apex, falling, land],
  clip: { kind: 'jump', tpf: 4, jump: { crouch: 0, rising: 1, apex: 2, falling: 3, land: 4 } },
});

export const ISANA_ANIMATIONS: Record<string, Anim> = {
  idle: loop(['idle0', 'idle1', 'idle2', 'idle3'], 9),
  walk: loop(['walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7'], 4.5),
  run: loop(['run0', 'run1', 'run2', 'run3', 'run4', 'run5', 'run6', 'run7'], 3),
  skid: seq(['skid']),
  jumpsquat: seq(['crouch']),
  land: seq(['crouch']),
  jump: airborne('crouch', 'jump_rise', 'jump_apex', 'jump_fall', 'crouch'),
  punch1: strike(['p1_chamber'], 'p1_thrust', ['p1_recover']),
  punch2: strike(['p2_wind'], 'p2_slash', ['p2_follow']),
  finisher: strike(['fin_raise'], 'fin_smash', ['fin_hold']),
  runatk: strike(['ra_brace'], 'ra_thrust', ['ra_follow']),
  jumpatk: strike(['ja_wind'], 'ja_stab', []),
  swing: strike(['sw_raise'], 'sw_strike', ['sw_follow']),
  throwatk: strike(['ta_cock'], 'ta_release', ['ta_release']),
  special: strike(['hl_wind'], 'hl_release', ['hl_hold']),
  defend: seq(['def0', 'def1'], 3),
  counter: seq(['def1']),
  hurt: seq(['hurt0', 'hurt1'], 7, [8, 6]),
  caught: seq(['hurt0', 'hurt1'], 6),
  guardbreak: seq(['hurt0', 'hurt1', 'dz0'], 6),
  dizzy: loop(['dz0', 'dz1', 'dz2', 'dz1'], 10),
  // Authored knockdown: arched, flat, the bounce (render.ts picks the key from the fall physics)
  fall: seq(['fall0', 'fall1', 'fall2'], 5),
  fall_ko: seq(['ko0', 'ko1', 'lying'], 10),
  lying_pre: seq(['fall2', 'lying'], 4),
  lying: seq(['lying']),
  lying_dead: seq(['lying']),
  getup: seq(['gu0', 'gu1', 'gu2', 'gu3'], 4),
  pickup: seq(['pk1', 'pk2', 'pk2', 'pk1', 'idle0'], 2, [2, 3, 3, 2, 2]),
  victory: seq(['vic0', 'vic1'], 14, [14, 999]),
  catching: seq(['catch']),
  catchpunch: strike(['cp_pull'], 'cp_strike', ['catch']),
  throwing: strike(['th_lift'], 'th_release', ['th_follow']),
  leap: airborne('wf_gather', 'wf_rise', 'wf_turn', 'wf_plunge', 'wf_impact'),
  slam: strike(['wf_plunge'], 'wf_impact', ['wf_impact', 'wf_recover']),
  sweep: seq(['sw_raise', 'wf_impact', 'hl_reel0', 'fin_raise', 'hl_reel1', 'rt_recover'], 4, [6, 6, 3, 3, 8, 8]),
  ultimate: seq(['hl_wind','hl_release','hl_hold','hl_reel0','hl_reel1','rt_front','rt_recover'],4,[10,8,12,12,12,6,4]),
};
// States outside Isana's kit (a story foe built on her body may reach them) borrow the nearest pose
for (const state of ['uppercut', 'dashatk', 'multihit', 'blink', 'counterstrike', 'whirl', 'charge', 'rush', 'cast'])
  ISANA_ANIMATIONS[state] ??= ISANA_ANIMATIONS.punch2;
ISANA_ANIMATIONS.dive ??= ISANA_ANIMATIONS.jumpatk;

// Hands that hold a picked-up item, per clip (the rest fall back to these through itemGrip's aliases)
const GRIP_STATES = ['idle', 'walk', 'run', 'jump', 'pickup', 'swing', 'throwatk', 'defend', 'dizzy', 'hurt', 'catching'];

interface AtlasFrame { rect: [number, number, number, number]; origin: [number, number]; hand: number[]; rear: number[]; tip: number[] | null }
interface Atlas { version: number; frames: Record<string, AtlasFrame> }

export interface Art { img: HTMLImageElement; origin: [number, number]; w: number; h: number }
let atlas: Atlas | null = null;
let harpoon: Art | null = null;
const leviathan: Art[] = [];

const image = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error(`Cannot load ${src}`)); img.src = src;
});

/** The thrown harpoon, point at `origin` (isana-art.ts draws the projectile and its line with it). */
export const harpoonArt = () => harpoon;
/** Isana's leviathan, head to the right, `origin` at its centre of mass (open: the roaring maw). */
export const leviathanArt = (open: boolean) => leviathan[open ? 1 : 0] ?? null;
/** Restore finished projectile art without processing the source body sheets. */
export function installIsanaProps(props: Art[], grips: Record<string, Grip[]>) {
  [harpoon, leviathan[0], leviathan[1]] = props;
  ITEM_GRIPS.isana = grips;
}

/**
 * Where Isana's line leaves her hands this frame, in native pixels from the feet (x forward, y down).
 * Only the Harpoon Line poses matter: holding the line out, or hauling it in.
 */
export function lineHand(f: Pick<Fighter, 'segIndex'>): [number, number] {
  return f.segIndex===1?[17,-35]:[29,-38];
}

export async function loadIsanaSprites(): Promise<Map<string, ExternalSprite>> {
  const [sheet, meta] = await Promise.all([
    image('/sprites/isana/atlas.png'),
    fetch('/sprites/isana/atlas.json').then((r) => { if (!r.ok) throw new Error('Missing Isana atlas'); return r.json() as Promise<Atlas>; }),
  ]);
  atlas = meta;
  const cut = new Map<string, { img: HTMLImageElement; box: FrameBox; origin: { x: number; y: number } }>();
  for (const name of ISANA_FRAMES) {
    const f = meta.frames[name];
    if (!f) throw new Error(`Isana atlas lacks ${name}`);
    const [x, y, w, h] = f.rect;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d')!; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h);
    cut.set(name, { img: await image(c.toDataURL()), box: { x: 0, y: 0, w, h }, origin: { x: f.origin[0], y: f.origin[1] } });
  }
  const art = (name: IsanaFrame): Art => { const c = cut.get(name)!; return { img: c.img, origin: [c.origin.x, c.origin.y], w: c.box.w, h: c.box.h }; };
  harpoon = art('harpoon_item');
  leviathan[0] = art('leviathan0'); leviathan[1] = art('leviathan1');

  const painted = await loadPaintedIsana();
  for (const name of ISANA_FRAMES) {
    if (name === 'harpoon_item' || name.startsWith('leviathan')) continue;
    const frame = painted.get(name);
    if (!frame) throw new Error(`Missing painted Isana pose: ${name}`);
    cut.set(name, {img: await image(frame.canvas.toDataURL()), box: {x:0,y:0,w:120,h:100}, origin:{x:60,y:90}});
    meta.frames[name].hand = frame.hand;
  }

  const build = (frames: IsanaFrame[], clip: ResolvedClip): ExternalSprite => {
    const parts = frames.map((n) => cut.get(n)!);
    const boxes = parts.map((p) => p.box), origins = parts.map((p) => p.origin);
    // Union in feet space, expressed in the first frame's coordinates (only used for rough extents)
    const x = Math.min(...parts.map((p) => -p.origin.x)), y = Math.min(...parts.map((p) => -p.origin.y));
    const r = Math.max(...parts.map((p) => p.box.w - p.origin.x)), b = Math.max(...parts.map((p) => p.box.h - p.origin.y));
    return {
      frames: parts.map((p) => p.img), boxes, origins,
      bbox: { x: x + origins[0].x, y: y + origins[0].y, w: r - x, h: b - y },
      clip, weaponBaked: false, ready: true, pixelScale: 1, authoredMotion: true,
    };
  };
  const out = new Map<string, ExternalSprite>();
  for (const [state, a] of Object.entries(ISANA_ANIMATIONS)) out.set(`isana/${state}`, build(a.frames, a.clip));
  // Signature moves: the shared skill table decides the timing (skill-animation.ts)
  for (const [state, a] of Object.entries(SKILL_ANIMATIONS.isana)) {
    const frames = a.frames.map((i) => ISANA_FRAMES[i]);
    const clip: ResolvedClip = a.jump
      ? { kind: 'jump', tpf: 4, jump: { crouch: 0, rising: 1, apex: 2, falling: 3, land: 4 } }
      : { kind: 'seq', tpf: a.tpf ?? 4, tpfs: a.tpfs, skill: a.phase };
    out.set(`isana/${state}`, build(frames, clip));
  }
  const grips: Record<string, Grip[]> = {};
  for (const state of GRIP_STATES) {
    grips[state] = ISANA_ANIMATIONS[state].frames.map((n) => {
      const h = meta.frames[n].hand;
      return (h.length > 2 ? [h[0], h[1], h[2]] : [h[0], h[1]]) as unknown as Grip;
    });
  }
  ITEM_GRIPS.isana = grips;
  try {for(const [key,sprite] of await loadIsanaHarpoonSprites())out.set(key,sprite);}
  catch(error){console.error('Could not load Isana harpoon poses',error);}
  return out;
}
