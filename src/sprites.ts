/// <reference types="vite/client" />
import {loadSevrinEffects} from './sevrin-effects';
import {loadKadeEffects} from './kade-effect-sprites';
import {drinkingSprite} from './drink-animation';
import {INTERACTION_IDS,loadInteractionSprites} from './interaction-sprites';
import {captureIdleAppearance,lockSpriteColors} from './sprite-appearance';
import {loadIdleMovement} from './idle-movement-sprites';
import {loadHighPriorityEffects} from './high-priority-effects';
import { loadEnemySprites, enemyPortraits } from './enemy-sprites';
import { loadSevrinSprites } from './sevrin-sprites';
import { BOSS_PORTRAITS } from './boss-portraits';
import { loadSoraSprites } from './sora-sprites';
import { loadKadeSprites } from './kade-sprites';
import { loadIsanaSprites } from './isana-sprites';
import { loadCoreSprites } from './core-sprites';
import { loadSkillSprites } from './skill-sprites';
import type { SkillPhase } from './skill-animation';
// External (AI-generated / hand-drawn) sprite registry.
// Any (character, state) listed in public/sprites/manifest.json overrides the
// procedural baker; everything else falls back automatically, so art can
// arrive piecemeal. The manifest is written by tools/pixellab.mjs.
//
// The packs ship 8-11 animations, so every state of the game is expressed as a
// CLIP: an explicit list of frame keys (own-state index, or [otherState, index]
// borrowed from another animation of the same character) plus how they play
// back (loop / timed list / attack phases / jump phases). Hand-picked key lists
// are what make the poses read like LF2's hand-animated fighters: no tweening
// through frames the artist never meant to hold.

import type { FighterState } from './fighter';

export interface FrameBox { x: number; y: number; w: number; h: number }

/** A frame key: an index into the state's own pack, or [packState, index] of the same character. */
type Key = number | [string, number];
interface PhasedKeys { pre: Key[]; hit: Key; post: Key[] }
interface JumpKeys { crouch: Key; rising: Key; apex: Key; falling: Key; land: Key }

/** Authored clip. Exactly one of keys / phased / jump describes the frame list. */
interface Clip {
  keys?: Key[];
  tpf?: number;        // ticks per key (loop and plain lists)
  tpfs?: number[];     // per-key durations (cumulative), holds the last key
  loop?: boolean;
  holdLast?: boolean;  // documentation: plain lists always hold their last key
  phased?: PhasedKeys; // attack: startup keys / impact key / recovery keys, timed by the AttackSpec
  jump?: JumpKeys;     // jump: pose picked from state + vy
}

export type ClipKind = 'seq' | 'loop' | 'phased' | 'jump';
/** A clip resolved against the loaded packs: every key is now an index into `frames`. */
export interface ResolvedClip {
  skill?: SkillPhase;
  kind: ClipKind;
  tpf: number;
  tpfs?: number[];
  phased?: { pre: number[]; hit: number; post: number[] };
  jump?: { crouch: number; rising: number; apex: number; falling: number; land: number };
}

export interface ExternalSprite {
  frames: HTMLImageElement[];            // resolved clip order
  boxes: FrameBox[];                     // per-frame opaque bounding box
  origins: Array<{ x: number; y: number }>; // per-frame fixed origin (borrowed keys keep their pack's)
  bbox: FrameBox;                        // union of all frame boxes
  clip: ResolvedClip;
  weaponBaked: boolean;                  // the art already shows the held weapon
  ready: boolean;
  /** Native-grid art supplies its own scale and authored tumble/dizzy motion. */
  pixelScale?: number;
  authoredMotion?: boolean;
  distanceGait?: boolean;
  bakedSmear?: boolean;
  grips?: import('./item-grips').Grip[];
  intrinsicWeaponBaked?: boolean;
  appearance?: {height:number;palette:'idle';registration:number};
}

// Fixed origin per character: idle f0 body centre x / feet row y in frame space (measured).
// Every frame is blitted from this point, so lunges, run bounce and recoils show exactly
// as the artist drew them and the body never slides between poses.
const ORIGIN: Record<string, [number, number]> = {
  ronin: [94, 122], kaito: [97, 128], bastion: [96, 114], kade: [88, 107],
};
const ORIGIN_Y_BY_KEY: Record<string, number> = { 'kade/jump': 125 };
function originFor(key: string, charId: string): { x: number; y: number } {
  const o = ORIGIN[charId];
  return { x: o ? o[0] : 0, y: ORIGIN_Y_BY_KEY[key] ?? (o ? o[1] : 0) };
}

// --- Clip tables -------------------------------------------------------------
// Frame indices are read off the contact sheets of each pack.

const k = (state: string) => (n: number): Key => [state, n];
const IDLE = k('idle'), JUMP = k('jump'), HURT = k('hurt'), FALL = k('fall'), LYING = k('lying');
const P1 = k('punch1'), P2 = k('punch2'), A3 = k('attack3');

interface CharClips {
  idle: number[];                      // idle loop, own pack
  punch1: PhasedKeys;
  punch2: PhasedKeys;
  attack3?: PhasedKeys;
  hurt: Array<[Key, number]>;          // key + ticks held
  dizzy: [Key, Key];
  defend: Key;
  counter: Key;
  jump: JumpKeys;
  fallAir: Key;                        // tumbling pose (render.ts rotates it)
  lyingPre: [Key, Key];                // first 8 ticks of lying after a tumble
  lyingHold: Key;
  ko: { keys: Key[]; tpf: number };    // KO collapse (fall seg 2), 30 ticks
  getup: Key[];                        // 4 keys x 4 ticks
  pickup: [Key, Key];                  // down then back up over 12 ticks
  victory: { keys: Key[]; tpfs: number[] };
  from?: Partial<Record<string, 'punch1' | 'punch2' | 'attack3'>>; // per-char attack sources
}

const CHAR_CLIPS: Record<string, CharClips> = {
  ronin: {
    idle: [0, 1, 2, 3, 4, 5, 6, 7],
    punch1: { pre: [P1(1)], hit: P1(4), post: [P1(5), P1(3)] },
    punch2: { pre: [P2(1)], hit: P2(4), post: [P2(5), P2(3)] },
    hurt: [[HURT(1), 10], [HURT(2), 4]],
    dizzy: [HURT(1), IDLE(4)],
    defend: P2(1),
    counter: P1(1),
    jump: { crouch: JUMP(0), rising: JUMP(1), apex: JUMP(2), falling: JUMP(3), land: JUMP(0) },
    fallAir: HURT(1),
    lyingPre: [FALL(4), FALL(5)],
    lyingHold: FALL(5), // slump; the rotated plank is airborne only
    ko: { keys: [FALL(1), FALL(2), FALL(3), FALL(4), FALL(5)], tpf: 6 },
    getup: [FALL(5), FALL(3), FALL(1), FALL(0)],
    pickup: [FALL(3), FALL(1)],
    victory: { keys: [P1(3), P2(0)], tpfs: [12, 999] },
  },
  kaito: {
    idle: [0, 1, 2, 3],
    punch1: { pre: [P1(0)], hit: P1(2), post: [P1(3)] },
    punch2: { pre: [P2(1)], hit: P2(2), post: [P2(3)] },
    hurt: [[HURT(0), 10], [HURT(1), 4]],
    dizzy: [HURT(1), IDLE(2)],
    defend: P1(0),
    counter: P1(1),
    jump: { crouch: JUMP(0), rising: JUMP(2), apex: JUMP(2), falling: JUMP(3), land: JUMP(1) },
    fallAir: HURT(0),
    lyingPre: [FALL(5), FALL(6)],
    lyingHold: LYING(0),
    ko: { keys: [FALL(1), FALL(2), FALL(3), FALL(4), FALL(5), FALL(6)], tpf: 5 },
    getup: [FALL(6), FALL(4), FALL(3), FALL(1)],
    pickup: [FALL(3), FALL(1)],
    victory: { keys: [P2(3)], tpfs: [999] },
  },
  bastion: {
    idle: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    // frame 1 of the hurt pack (the white silhouette) is NEVER used
    punch1: { pre: [P1(1), P1(2)], hit: P1(3), post: [P1(4), P1(5), P1(6)] },
    punch2: { pre: [P2(0), P2(2)], hit: P2(3), post: [P2(4), P2(5), P2(6)] },
    hurt: [[HURT(3), 8], [HURT(2), 6]],
    dizzy: [HURT(2), IDLE(4)],
    defend: P2(2),
    counter: P1(1),
    jump: { crouch: IDLE(0), rising: JUMP(1), apex: JUMP(3), falling: JUMP(4), land: IDLE(0) },
    fallAir: HURT(3),
    lyingPre: [FALL(8), FALL(10)],
    lyingHold: LYING(0),
    ko: { keys: [FALL(3), FALL(4), FALL(6), FALL(8), FALL(10)], tpf: 6 },
    getup: [FALL(8), FALL(7), FALL(5), FALL(3)],
    pickup: [FALL(5), FALL(3)],
    victory: { keys: [P2(6), P1(0)], tpfs: [14, 999] },
    // Attack1 is the overhead cleave (slam), Attack2 the two-handed thrust (charge)
    from: { slam: 'punch1', charge: 'punch2' },
  },
  kade: {
    idle: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    punch1: { pre: [P1(0), P1(1)], hit: P1(4), post: [P1(5), P1(6)] },
    punch2: { pre: [P2(0), P2(2)], hit: P2(3), post: [P2(4), P2(5)] },
    attack3: { pre: [A3(1), A3(5)], hit: A3(6), post: [A3(7), A3(8)] },
    hurt: [[FALL(2), 8], [HURT(1), 6]],
    dizzy: [HURT(1), IDLE(2)],
    defend: P1(0),
    counter: P1(1),
    jump: { crouch: IDLE(0), rising: JUMP(1), apex: JUMP(1), falling: JUMP(4), land: IDLE(0) },
    fallAir: FALL(2),
    lyingPre: [FALL(8), FALL(10)],
    lyingHold: LYING(0),
    ko: { keys: [FALL(2), FALL(3), FALL(4), FALL(6), FALL(8), FALL(9), FALL(10)], tpf: 4 },
    getup: [FALL(9), FALL(7), FALL(4), FALL(2)],
    pickup: [FALL(4), FALL(2)],
    victory: { keys: [P2(5)], tpfs: [999] },
    // Martial Hero 3 ships a third attack: a wide horizontal sweep
    from: { runatk: 'attack3', sweep: 'attack3' },
  },
};

// Which attack animation every striking state borrows by default
const ATTACK_SOURCE: Record<string, 'punch1' | 'punch2' | 'attack3'> = {
  punch1: 'punch1', punch2: 'punch2', finisher: 'punch2', runatk: 'punch2', swing: 'punch2',
  counterstrike: 'punch2', charge: 'punch2', slam: 'punch2', special: 'punch2', whirl: 'punch2',
  dashatk: 'punch2', sweep: 'punch2',
  jumpatk: 'punch1', uppercut: 'punch1', multihit: 'punch1', blink: 'punch1', throwatk: 'punch1',
};

/** Every clip of the game, keyed 'char/state'. Built once from the per-character tables. */
const CLIPS: Record<string, Clip> = {};
function buildClips() {
  for (const [charId, c] of Object.entries(CHAR_CLIPS)) {
    const put = (state: string, clip: Clip) => { CLIPS[`${charId}/${state}`] = clip; };
    const phasedOf = (src: 'punch1' | 'punch2' | 'attack3'): PhasedKeys =>
      (src === 'attack3' ? c.attack3 : src === 'punch1' ? c.punch1 : c.punch2) ?? c.punch2;

    // Keep the same cycle lengths while using the in-between art for smoother motion.
    put('idle', { keys: c.idle, loop: true, tpf: charId === 'kaito' ? 8 : 4 });
    put('walk', { keys: [0, 1, 2, 3, 4, 5, 6, 7], loop: true, tpf: 4 });   // 32-tick cycle
    put('run', { keys: [0, 1, 2, 3, 4, 5, 6, 7], loop: true, tpf: 3 });    // 24-tick cycle
    put('skid', { keys: [['run', 3]] });

    for (const [state, defSrc] of Object.entries(ATTACK_SOURCE)) {
      const ph = phasedOf(c.from?.[state] ?? defSrc);
      // The whirlwind spins for its whole active window, so it cycles instead of holding
      if (state === 'whirl') put(state, { keys: [...ph.pre, ph.hit, ...ph.post], loop: true, tpf: 3 });
      else put(state, { phased: ph });
    }

    put('defend', { keys: [c.defend] });
    put('counter', { keys: [c.counter] });
    put('hurt', { keys: c.hurt.map((h) => h[0]), tpfs: c.hurt.map((h) => h[1]), holdLast: true });
    put('guardbreak', { keys: [c.hurt[0][0]] });
    put('dizzy', { keys: [c.dizzy[0], c.dizzy[1]], loop: true, tpf: 10 });

    put('jump', { jump: c.jump });
    put('leap', { jump: c.jump });
    put('jumpsquat', { keys: [c.jump.crouch] });
    put('land', { keys: [c.jump.land] });
    put('dive', { keys: [c.jump.crouch] }); // the descent draws the strike pose (see render.ts)

    put('fall', { keys: [c.fallAir] });
    put('fall_ko', { keys: c.ko.keys, tpf: c.ko.tpf });
    put('lying', { keys: [c.lyingHold] });
    put('lying_pre', { keys: [c.lyingPre[0], c.lyingPre[1]], tpf: 4 });
    put('lying_dead', { keys: [c.ko.keys[c.ko.keys.length - 1]] });
    put('getup', { keys: c.getup, tpf: 4 });
    put('pickup', { keys: [c.pickup[0], c.pickup[1]], tpf: 6 });
    // Catch / throw: no pack draws a grab yet, so the guard key holds, a quick cut strikes,
    // the heavy swing flings the victim; the victim recoils on each strike, then sags
    put('catching', { keys: [c.defend] });
    put('catchpunch', { phased: c.punch1 });
    put('throwing', { phased: c.punch2 });
    put('caught', { keys: [c.hurt[0][0], c.hurt[c.hurt.length - 1][0]], tpfs: [6, 999], holdLast: true });
    put('victory', { keys: c.victory.keys, tpfs: c.victory.tpfs, holdLast: true });
  }
}
buildClips();

// --- Generic fallback for a pack with no clip table --------------------------

interface Timing { loop: boolean; ticksPerFrame?: number; duration?: number }
// Durations mirror the state lengths in fighter.ts
const TIMING: Record<string, Timing> = {
  idle: { loop: true, ticksPerFrame: 8 },
  walk: { loop: true, ticksPerFrame: 8 },
  run: { loop: true, ticksPerFrame: 6 },
  defend: { loop: true, ticksPerFrame: 6 },
  lying: { loop: true, ticksPerFrame: 60 },
  lying_pre: { loop: false, duration: 8 },
  lying_dead: { loop: true, ticksPerFrame: 60 },
  jumpsquat: { loop: false, duration: 6 },
  jump: { loop: false, duration: 34 },
  land: { loop: false, duration: 6 },
  skid: { loop: false, duration: 8 },
  hurt: { loop: false, duration: 14 },
  dizzy: { loop: true, ticksPerFrame: 10 },
  guardbreak: { loop: false, duration: 18 },
  fall: { loop: false, duration: 26 },
  fall_ko: { loop: false, duration: 30 },
  getup: { loop: false, duration: 16 },
  pickup: { loop: false, duration: 12 },
  whirl: { loop: true, ticksPerFrame: 3 },
  counter: { loop: true, ticksPerFrame: 8 },
  catching: { loop: true, ticksPerFrame: 8 },
  caught: { loop: false, duration: 14 },
  victory: { loop: true, ticksPerFrame: 60 },
};
const FALLBACK_FROM: Record<string, string> = {
  jumpsquat: 'jump', land: 'jump', skid: 'run', dizzy: 'hurt', guardbreak: 'hurt',
  defend: 'punch1', counter: 'punch1', multihit: 'punch1', blink: 'punch1', jumpatk: 'punch1',
  uppercut: 'punch1', throwatk: 'punch1', pickup: 'idle',
  finisher: 'punch2', counterstrike: 'punch2', slam: 'punch2', whirl: 'punch2', charge: 'punch2',
  sweep: 'punch2', runatk: 'punch2', special: 'punch2', swing: 'punch2', dashatk: 'punch2',
  leap: 'jump', dive: 'jump', getup: 'fall', fall_ko: 'fall', lying_pre: 'lying',
  lying_dead: 'lying', victory: 'idle',
  catching: 'punch1', catchpunch: 'punch1', throwing: 'punch2', caught: 'hurt',
};

const ALL_STATES: FighterState[] = [
  'idle', 'walk', 'run', 'jump', 'jumpatk', 'punch1', 'punch2', 'runatk', 'special',
  'uppercut', 'dashatk', 'swing', 'throwatk', 'pickup', 'defend', 'hurt', 'fall', 'lying', 'getup',
  'multihit', 'blink', 'counter', 'counterstrike', 'slam', 'whirl', 'charge', 'leap', 'dive', 'sweep', 'victory',
  'jumpsquat', 'land', 'skid', 'dizzy', 'guardbreak', 'finisher',
  'catching', 'catchpunch', 'throwing', 'caught',
];
// Extra render-only entries: the fall phases the fighter reaches through segIndex / lying time
const BUILD_STATES: string[] = [...ALL_STATES, 'fall_ko', 'lying_pre', 'lying_dead'];

// Weapon states are only ever generated with the weapon in the prompt, so real
// (non-borrowed) art for them already includes it
const WEAPON_STATES = new Set<string>(['swing', 'throwatk', 'pickup']);

// --- Loading -----------------------------------------------------------------

interface RawPack { frames: HTMLImageElement[]; boxes: FrameBox[] }
const packs = new Map<string, RawPack>();
const registry = new Map<string, ExternalSprite>();
const dbg = window as unknown as { __sprites: Map<string, ExternalSprite>; __clips: Record<string, Clip> };
dbg.__sprites = registry; // debug hooks
dbg.__clips = CLIPS;

function frameBox(img: HTMLImageElement): FrameBox {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  let minX = c.width, minY = c.height, maxX = -1, maxY = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { x: 0, y: 0, w: img.width, h: img.height };
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

function unionOf(boxes: FrameBox[]): FrameBox {
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  const r = Math.max(...boxes.map((b) => b.x + b.w));
  const btm = Math.max(...boxes.map((b) => b.y + b.h));
  return { x, y, w: r - x, h: btm - y };
}

function loadPack(key: string, frameCount: number, done: () => void) {
  const frames: HTMLImageElement[] = [];
  const boxes: FrameBox[] = [];
  let settled = 0;
  const finish = () => { if (++settled === frameCount) { packs.set(key, { frames, boxes }); done(); } };
  for (let i = 0; i < frameCount; i++) {
    const img = new Image();
    img.onload = () => { frames[i] = img; boxes[i] = frameBox(img); finish(); };
    img.onerror = () => finish(); // a missing frame just drops out of every clip that uses it
    img.src = `/sprites/${key}/frame_${String(i).padStart(3, '0')}.png`;
  }
  if (frameCount === 0) { packs.set(key, { frames, boxes }); done(); }
}

// --- Clip resolution ---------------------------------------------------------

function keyList(clip: Clip): Key[] {
  if (clip.phased) return [...clip.phased.pre, clip.phased.hit, ...clip.phased.post];
  if (clip.jump) return [clip.jump.crouch, clip.jump.rising, clip.jump.apex, clip.jump.falling, clip.jump.land];
  return clip.keys ?? [];
}

function buildSprite(charId: string, state: string, clip: Clip): ExternalSprite | null {
  const keys = keyList(clip);
  if (!keys.length) return null;
  const frames: HTMLImageElement[] = [];
  const boxes: FrameBox[] = [];
  const origins: Array<{ x: number; y: number }> = [];
  let borrowed = false;
  for (const key of keys) {
    const srcState = typeof key === 'number' ? state : key[0];
    const idx = typeof key === 'number' ? key : key[1];
    const pack = packs.get(`${charId}/${srcState}`);
    const img = pack?.frames[idx];
    if (!pack || !img) return null; // any missing key: fall back to the generic rule
    if (srcState !== state) borrowed = true;
    frames.push(img);
    boxes.push(pack.boxes[idx]);
    origins.push(originFor(`${charId}/${srcState}`, charId));
  }
  let resolved: ResolvedClip;
  if (clip.phased) {
    const hit = clip.phased.pre.length;
    resolved = {
      kind: 'phased', tpf: clip.tpf ?? 4,
      phased: {
        pre: clip.phased.pre.map((_, i) => i),
        hit,
        post: clip.phased.post.map((_, i) => hit + 1 + i),
      },
    };
  } else if (clip.jump) {
    resolved = { kind: 'jump', tpf: 4, jump: { crouch: 0, rising: 1, apex: 2, falling: 3, land: 4 } };
  } else if (clip.loop) {
    resolved = { kind: 'loop', tpf: clip.tpf ?? 6 };
  } else {
    resolved = { kind: 'seq', tpf: clip.tpf ?? 4, tpfs: clip.tpfs };
  }
  return {
    frames, boxes, origins, bbox: unionOf(boxes), clip: resolved,
    weaponBaked: !borrowed && WEAPON_STATES.has(state), ready: true,
  };
}

/** No clip authored for this pack: play the state's own frames (or a borrowed animation) generically. */
function fallbackSprite(charId: string, state: string): ExternalSprite | null {
  const own = packs.get(`${charId}/${state}`);
  const srcState = own && own.frames.length ? state : FALLBACK_FROM[state];
  const pack = srcState ? packs.get(`${charId}/${srcState}`) : undefined;
  if (!pack || !pack.frames.length) return null;
  const frames = pack.frames.filter(Boolean);
  const boxes = pack.boxes.filter(Boolean);
  const n = frames.length;
  const timing = TIMING[state] ?? { loop: false };
  const tpf = timing.duration ? Math.max(1, timing.duration / n) : timing.ticksPerFrame ?? 4;
  let resolved: ResolvedClip;
  if (timing.loop) resolved = { kind: 'loop', tpf };
  else if (state in ATTACK_SOURCE && n > 1) {
    const hit = Math.floor(n / 2);
    resolved = {
      kind: 'phased', tpf,
      phased: {
        pre: Array.from({ length: hit }, (_, i) => i),
        hit,
        post: Array.from({ length: n - hit - 1 }, (_, i) => hit + 1 + i),
      },
    };
  } else resolved = { kind: 'seq', tpf };
  const origin = originFor(`${charId}/${srcState}`, charId);
  return {
    frames, boxes, origins: frames.map(() => origin), bbox: unionOf(boxes), clip: resolved,
    weaponBaked: srcState === state && WEAPON_STATES.has(state), ready: true,
  };
}

/** Hook so the renderer can pre-bake per-character caches (rotated tumble frames). */
let packReady: ((charId: string) => void) | null = null;
export function setPackReadyHook(cb: (charId: string) => void) { packReady = cb; }

async function buildCharacter(charId: string) {
  for (const state of BUILD_STATES) {
    const clip = CLIPS[`${charId}/${state}`];
    const sprite = (clip && buildSprite(charId, state, clip)) || fallbackSprite(charId, state);
    if (sprite) registry.set(`${charId}/${state}`, sprite);
  }
  packReady?.(charId);
  await installCoreSprites(charId);
}

function installCoreSprites(charId: string) {
  const skills=loadSkillSprites(charId).then(sprites => {
    for (const [key,value] of sprites) registry.set(key,value);
  }).catch(error => console.error(`Could not load ${charId} signature poses; keeping existing art`,error));
  const core=loadCoreSprites(charId).then(sprites => {
    for (const [key, value] of sprites) registry.set(key, value);
    packReady?.(charId);
  }).catch(error => console.error(`Could not load ${charId} core animations; keeping existing art`, error));
  return Promise.all([skills,core]).then(()=>installIdleMotion(charId));
}

const idleMotionInstalled=new Set<string>();
let idleMotionQueue:Promise<void>=Promise.resolve();
function installIdleMotion(id:string){
 if(!INTERACTION_IDS.includes(id)||idleMotionInstalled.has(id))return idleMotionQueue;
 const idle=registry.get(`${id}/idle`);if(!idle)return idleMotionQueue;
 idleMotionInstalled.add(id);
 const appearance=captureIdleAppearance(id,idle,idle.pixelScale??fighterSpriteScale(id));
 // Combat effects keep their authored effect palette. Body-only/reaction clips
 // and every item interaction use exact colours sampled from the unchanged idle.
 const states=new Set(['walk','run','skid','defend','counter','hurt','caught','guardbreak','dizzy','jump','jumpsquat','land','leap','dive','roll','flip','fall','fall_ko','lying','lying_pre','lying_dead','getup','pickup','catching','throwing','catchpunch','victory','powered_idle','powerup']);
 const cache=new WeakMap<HTMLImageElement,Promise<HTMLImageElement>>();
 // Limit temporary canvas memory while all ten packs load alongside the combat
 // sheets. Each completed fighter registers its movement and item poses together.
 idleMotionQueue=idleMotionQueue.then(async()=>{
  const sprites=await Promise.all([...registry].filter(([key])=>key.startsWith(id+'/')&&states.has(key.split('/')[1])).map(async([key,sprite])=>[key,await lockSpriteColors(sprite,appearance,cache)]as const));
  for(const [key,value]of sprites)registry.set(key,value);
  const packs=await Promise.all([loadInteractionSprites(id,appearance),loadIdleMovement(id,appearance)]);
  for(const pack of packs)for(const [key,value]of pack)registry.set(key,value);
  packReady?.(id);
 }).catch(error=>console.error(`Could not load ${id} idle-registered animations`,error));
 return idleMotionQueue;
}

let sourceArtwork = false;

/** Authoring path. Playable previews use the same prepared PNGs as production. */
export async function loadSourceSprites() {
  sourceArtwork = true;
  const tasks = [loadSevrinEffects(), loadHighPriorityEffects(), loadKadeEffects()];
  tasks.push(loadEnemySprites().then(async sprites => { for (const [key, value] of sprites) registry.set(key, value);for(const id of ['enemy-warden','enemy-glasswitch','enemy-regent'])await installIdleMotion(id);window.dispatchEvent(new Event('enemy-sprites-ready')); }));
  // Load the new boss independently so an older enemy atlas cannot prevent his art from registering.
  tasks.push(loadSevrinSprites().then(async ({registry:sprites,portrait})=>{
    for(const [key,value] of sprites)registry.set(key,value);
    await installIdleMotion('enemy-sevrin');
    enemyPortraits.set('enemy-sevrin',portrait);window.dispatchEvent(new Event('enemy-sprites-ready'));
  }));
  tasks.push(loadSoraSprites().then(async sprites=>{for(const [key,value] of sprites)registry.set(key,value);packReady?.('sora');await installCoreSprites('sora');}));
  tasks.push(loadKadeSprites().then(async sprites=>{for(const [key,value] of sprites)registry.set(key,value);packReady?.('kade');await installCoreSprites('kade');}));
  // Isana uses painted movement/combat/reaction sheets with measured body anchors.
  tasks.push(loadIsanaSprites().then(async sprites=>{for(const [key,value] of sprites)registry.set(key,value);packReady?.('isana');await installIdleMotion('isana');}));
  tasks.push(fetch('/sprites/manifest.json')
    .then((r) => { if(!r.ok)throw new Error('Missing sprite manifest'); return r.json(); })
    .then((manifest: Record<string, { frames: number }>) => {
      const byChar = new Map<string, string[]>();
      for (const key of Object.keys(manifest)) {
        const charId = key.split('/')[0];
        if(charId==='kade')continue;
        const list = byChar.get(charId);
        if (list) list.push(key); else byChar.set(charId, [key]);
      }
      // Clips reach across a character's animations, so nothing is built until all of its packs are in
      return Promise.all([...byChar].map(async ([charId, keys]) => {
        await Promise.all(keys.map(key => new Promise<void>(resolve => loadPack(key, manifest[key].frames, resolve))));
        await buildCharacter(charId);
      }));
    }).then(()=>{}));
  await Promise.all(tasks);
  await idleMotionQueue;
}

let loading: Promise<void> | undefined;
export function loadExternalSprites(onProgress?: (loaded: number, total: number) => void): Promise<void> {
  return loading ??= import('./runtime-sprites')
    .then(({loadRuntimeSprites})=>loadRuntimeSprites(registry, onProgress)).then(()=>{
      for(const id of INTERACTION_IDS)packReady?.(id);
      window.dispatchEvent(new Event('enemy-sprites-ready'));
    }).catch(error=>{loading=undefined;throw error;});
}

export function getExternalSprite(charId: string, state: string): ExternalSprite | undefined {
  if(state==='drink') {
    const baked = registry.get(`${charId}/drink`);
    if(!sourceArtwork && baked?.ready)return baked;
    const idle=registry.get(`${charId}/idle`),guard=registry.get(`${charId}/defend`);
    if(idle?.ready&&guard?.ready)return drinkingSprite(charId,idle,guard);
  }
  const s = registry.get(`${charId}/${state}`);
  return s?.ready ? s : undefined;
}


/** One standing body height for the roster. Use idle art, never attack FX bounds. */
export function fighterSpriteScale(charId: string): number {
  const idle = getExternalSprite(charId, 'idle');
  return idle ? 56 / idle.boxes[0].h : 1;
}

export const portraitSource = (id: string) => id==='mara'?'/portraits/mara-journey-v1.png':!sourceArtwork
  ? `/sprites/runtime/portrait-${id}.png`
  : BOSS_PORTRAITS[id] ?? enemyPortraits.get(id) ?? `/portraits/${id}-cinematic-v1.png`;
