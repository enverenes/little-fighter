import { ink } from './ink';
import { drawBellArt } from './bell-art';
import { PixelLayer, INK } from './pixel-fx';
const combatGlow = new PixelLayer();
import { basicAttackFrame } from './basic-animation';
import {sevrinGaitFrame,sevrinJumpFrame,sevrinSkillState} from './sevrin-sprites';
import {bossSkillState} from './boss-animation';
import {bossGaitFrame} from './boss-gait-cycle';
import {interactionState} from './interaction-animation';
import { ultimateRelease } from './ultimates';
import {drawPoweredElectricity} from './powered-art';
import {drawKeelbreaker} from './keelbreaker-art';
import { drawCastingAura, jadePulse } from './arcane-art';
import { drawFlames, drawIceShell } from './elemental-art';
import { drawArenaArt } from './arena-art';
import type { ArenaId } from './preferences';
import { WEAPONS, PICKUP_CONTACT } from './weapons';
import { drawItem } from './item-art';
import { ITEM_GRIPS, itemGrip, type Grip } from './item-grips';
import { drawFalcon, drawDart } from './skill-art';
import { drawHarpoonShot } from './isana-art';
import {harpoonArt} from './isana-sprites';
import { coreFallFrame } from './core-animation';
import { skillSpriteState, skillFrame, skillPresentationTick } from './skill-animation';
import { drawFireShot } from './projectile-art';
import { fighterSpriteScale } from './sprites';
import { Fighter, ATTACKS, LYING_TICKS, Z_MIN, Z_MAX } from './fighter';
import type { Projectile, WeaponEnt } from './game';
import { drawEnemyProjectile } from './enemy-effects';
import { getExternalSprite, setPackReadyHook, type ExternalSprite, type FrameBox } from './sprites';

// Per-draw presentation of a fighter, decided by the game's observer (host and guest alike):
// victim hit-flash, LF2 hitlag shake offset (canvas px), and wake-up flicker alpha.
export interface Look { flash: boolean; dx: number; alpha: number }
const PLAIN_LOOK: Look = { flash: false, dx: 0, alpha: 1 };

// World units to canvas pixels on an 800x450 backing store at camera zoom 1. Sprites are authored so a
// body lands on whole pixels at this scale; a closer camera or a sharper backing store multiplies it.
export const VIEW_SCALE = 5 / 6;
/** Strikes whose arc the game draws itself as a pixel slash, so the sheet's smear is left off. */
const GAME_ARC_STATES = new Set(['punch1', 'punch2', 'finisher', 'jumpatk', 'runatk', 'swing']);
/** Sword fighters keep the sheet's own white blade trail on every swing (the game arc is for fists). */
export const SHEET_TRAIL_WEAPONS = new Set(['katana', 'saber', 'greatsword', 'shortblade']);
const gameArc = (f: Fighter) => GAME_ARC_STATES.has(f.state) && !SHEET_TRAIL_WEAPONS.has(f.def.weaponClass);
/** How many times larger than the authored size pixel art is drawn under the current transform. */
export function viewZoom(ctx: CanvasRenderingContext2D) {
  const m = ctx.getTransform();
  return Math.hypot(m.a, m.b) / VIEW_SCALE;
}

// Render-frame counter (never freeze parity: the online guest only sees one parity of it)
let renderFrame = 0;
/** Call once at the top of Game.draw(). */
let renderAge = 0;
export function beginRenderFrame(deltaTicks = 1) { renderAge += deltaTicks; renderFrame = Math.floor(renderAge); }

const SHAKE_STATES = new Set<string>(['hurt', 'fall', 'dizzy', 'defend', 'guardbreak', 'caught', 'frozen']);
/** Shake + flicker for a fighter this render frame; `flash` comes from the game's hit record. */
export function lookFor(f: Fighter, flash: boolean): Look {
  let dx = 0;
  if (f.freeze > 0 && SHAKE_STATES.has(f.state)) {
    const k = f.hit?.k ?? 1;
    // The victim rattles through the whole freeze: hard at first, settling as it runs out
    const amp = (k === 3 || k === 4 || k === 5 ? 6 : k === 2 || k === 7 ? 4.5 : k === 0 ? 2 : 3) * Math.min(1, 0.45 + f.freeze / 8);
    dx = renderFrame % 2 ? amp : -amp;
  }
  let alpha = 1;
  if (f.alive) {
    const wakeup = f.state === 'getup' || (f.state === 'lying' && f.t >= LYING_TICKS - 12);
    if (f.invuln > 0 && Math.floor(f.invuln / 4) % 2 === 1) alpha = 0.5;
    else if (wakeup && Math.floor(f.t / 4) % 2 === 1) alpha = 0.5;
  }
  return { flash, dx, alpha };
}

// Procedurally posed stick fighters — placeholder art until real sprites exist.

interface Pose {
  lean: number;       // torso lean, radians, + = forward
  crouch: number;     // px the hips drop
  armL: [number, number]; // [shoulder, elbow] angles from straight-down, + = forward
  armR: [number, number];
  legL: [number, number]; // [hip, knee]
  legR: [number, number];
  lieFlat?: boolean;
}

const LIMB = { upperArm: 13, foreArm: 11, thigh: 16, shin: 14, torso: 26, headR: 10.5 };

function attackPhase(f: Fighter): 'startup' | 'active' | 'recovery' {
  const a = ATTACKS[f.state]!;
  if (f.t < a.startup) return 'startup';
  if (f.t < a.startup + a.active) return 'active';
  return 'recovery';
}

function computePose(f: Fighter): Pose {
  const t = f.t;
  switch (f.state) {
    case 'idle': {
      const bob = Math.sin(t * (Math.PI * 2 / 72));
      return {
        lean: 0.05, crouch: 2 + bob,
        armL: [0.25, 0.5], armR: [0.35, 0.6],
        legL: [-0.1, 0.05], legR: [0.12, 0.05],
      };
    }
    case 'drink': {
      const lift=Math.min(1,t/8,Math.max(0,(56-t)/8));
      return {lean:-.06*lift,crouch:2,armL:[.25,.5],armR:[.35+lift*.65,.6+lift*1.8],legL:[-.1,.05],legR:[.12,.05]};
    }
    case 'walk': {
      const p = Math.sin(t * (Math.PI * 2 / 24));
      return {
        lean: 0.08, crouch: 2 + Math.abs(p),
        armL: [0.3 - p * 0.45, 0.4], armR: [0.3 + p * 0.45, 0.4],
        legL: [p * 0.5, Math.max(0, -p) * 0.7], legR: [-p * 0.5, Math.max(0, p) * 0.7],
      };
    }
    case 'run': {
      const p = Math.sin(t * (Math.PI * 2 / 16));
      return {
        lean: 0.3, crouch: 4 + Math.abs(p) * 2,
        armL: [0.4 - p * 0.8, 0.9], armR: [0.4 + p * 0.8, 0.9],
        legL: [p * 0.85, Math.max(0, -p) * 1.1], legR: [-p * 0.85, Math.max(0, p) * 1.1],
      };
    }
    case 'jump':
      return {
        lean: 0.1, crouch: 0,
        armL: [-0.5, 0.4], armR: [0.6, 0.5],
        legL: [0.5, 1.2], legR: [0.2, 0.9],
      };
    case 'jumpsquat':
    case 'land':
      return {
        lean: 0.1, crouch: 10,
        armL: [-0.5, 0.4], armR: [0.6, 0.5],
        legL: [0.3, 0.9], legR: [0.3, 0.9],
      };
    case 'skid': {
      const p = Math.sin(0.6 * Math.PI * 2);
      return {
        lean: 0.35, crouch: 4 + Math.abs(p) * 2,
        armL: [0.4 - p * 0.8, 0.9], armR: [0.4 + p * 0.8, 0.9],
        legL: [p * 0.85, Math.max(0, -p) * 1.1], legR: [-p * 0.85, Math.max(0, p) * 1.1],
      };
    }
    case 'jumpatk':
      return {
        lean: 0.25, crouch: 0,
        armL: [-0.4, 0.5], armR: [1.35, 0.05],
        legL: [0.6, 1.3], legR: [0.1, 0.7],
      };
    case 'punch1': {
      const ph = attackPhase(f);
      const ext = ph === 'active' ? 1.5 : ph === 'startup' ? -0.5 : 0.7;
      return {
        lean: ph === 'active' ? 0.22 : 0.1, crouch: 3,
        armL: [0.3, 0.8], armR: [ext, ph === 'active' ? 0.02 : 0.9],
        legL: [-0.25, 0.05], legR: [0.3, 0.1],
      };
    }
    case 'punch2':
    case 'finisher': {
      const ph = attackPhase(f);
      const ext = ph === 'active' ? 1.5 : ph === 'startup' ? -0.5 : 0.7;
      return {
        lean: ph === 'active' ? 0.22 : 0.1, crouch: 3,
        armL: [ext, ph === 'active' ? 0.02 : 0.9], armR: [0.3, 0.8],
        legL: [0.3, 0.1], legR: [-0.25, 0.05],
      };
    }
    case 'runatk': {
      const ph = attackPhase(f);
      return {
        lean: 0.4, crouch: 6,
        armL: [0.2, 0.9], armR: [ph === 'active' ? 1.6 : 0.2, ph === 'active' ? 0 : 1.0],
        legL: [0.7, 0.4], legR: [-0.5, 0.3],
      };
    }
    case 'special': {
      const ph = attackPhase(f);
      const ext = ph === 'startup' ? Math.min(1.4, f.t * 0.12) : 1.45;
      return {
        lean: 0.15, crouch: 5,
        armL: [ext, 0.05], armR: [ext, 0.05],
        legL: [-0.35, 0.1], legR: [0.4, 0.15],
      };
    }
    case 'uppercut': {
      const rising = t >= 5;
      return {
        lean: rising ? -0.15 : 0.3, crouch: rising ? 0 : 12,
        armL: [-0.5, 0.4], armR: rising ? [3.0, 0.05] : [-0.8, 0.9],
        legL: [rising ? 0.5 : -0.3, rising ? 1.1 : 0.4], legR: [0.2, rising ? 0.6 : 0.3],
      };
    }
    case 'dashatk': {
      return {
        lean: 0.55, crouch: 8,
        armL: [0.6, 0.6], armR: [1.5, 0.1],
        legL: [0.9, 0.5], legR: [-0.6, 0.4],
      };
    }
    case 'swing': {
      const ph = attackPhase(f);
      const arm: [number, number] =
        ph === 'startup' ? [-1.3, 0.4] : ph === 'active' ? [1.6, 0.05] : [0.9, 0.4];
      return {
        lean: ph === 'active' ? 0.35 : 0.05, crouch: 4,
        armL: [0.3, 0.8], armR: arm,
        legL: [-0.3, 0.1], legR: [0.35, 0.15],
      };
    }
    case 'throwatk': {
      const ph = attackPhase(f);
      const arm: [number, number] =
        ph === 'startup' ? [-1.6, 0.6] : ph === 'active' ? [1.35, 0.1] : [1.0, 0.4];
      return {
        lean: ph === 'active' ? 0.28 : 0, crouch: 3,
        armL: [0.25, 0.7], armR: arm,
        legL: [-0.3, 0.1], legR: [0.35, 0.15],
      };
    }
    case 'pickup': {
      const k = Math.sin(Math.min(1, f.t / 12) * Math.PI); // down then up
      return {
        lean: 0.45 * k, crouch: 2 + 13 * k,
        armL: [0.3, 0.5], armR: [0.7 + 0.4 * k, 0.6],
        legL: [-0.25, 0.5 * k], legR: [0.3, 0.5 * k],
      };
    }
    case 'defend':
      return {
        lean: 0.12, crouch: 5,
        armL: [0.65, 1.7], armR: [0.8, 1.8],
        legL: [-0.3, 0.15], legR: [0.35, 0.2],
      };
    case 'hurt':
      return {
        lean: -0.35, crouch: 4,
        armL: [-0.6, 0.4], armR: [0.9, 0.5],
        legL: [0.3, 0.2], legR: [-0.2, 0.1],
      };
    case 'dizzy':
      return {
        lean: -0.2 + 0.15 * Math.sin(t * 0.16), crouch: 4,
        armL: [-0.6, 0.4], armR: [0.9, 0.5],
        legL: [0.3, 0.2], legR: [-0.2, 0.1],
      };
    case 'guardbreak':
      return {
        lean: -0.5, crouch: 4,
        armL: [-0.6, 0.4], armR: [0.9, 0.5],
        legL: [0.3, 0.2], legR: [-0.2, 0.1],
      };
    case 'fall':
      return {
        lean: -0.9 - Math.min(0.5, t * 0.04), crouch: 6,
        armL: [-0.8, 0.3], armR: [1.1, 0.3],
        legL: [0.6, 0.4], legR: [0.9, 0.5],
        lieFlat: false,
      };
    case 'lying':
      return {
        lean: 0, crouch: 0,
        armL: [0.3, 0.2], armR: [-0.3, 0.2],
        legL: [0.1, 0.1], legR: [-0.1, 0.15],
        lieFlat: true,
      };
    case 'getup': {
      const k = Math.min(1, t / 16);
      return {
        lean: 0.4 * (1 - k), crouch: 14 * (1 - k) + 2,
        armL: [0.3, 0.6], armR: [0.4, 0.6],
        legL: [-0.2, 0.4 * (1 - k)], legR: [0.3, 0.4 * (1 - k)],
      };
    }
    default:
      // Command-move states only exist for sprite characters; a generic
      // striking pose keeps the procedural fallback drawable
      return {
        lean: 0.25, crouch: 4,
        armL: [0.3, 0.8], armR: [1.4, 0.1],
        legL: [-0.3, 0.1], legR: [0.35, 0.15],
      };
  }
}

// --- Sprite baking -----------------------------------------------------------
// Poses are rendered once into small offscreen canvases (1/PX scale), cached,
// and blitted upscaled with smoothing off — real stepped-frame pixel sprites.

const PX = 2;              // pixel chunkiness
const FRAME_TICKS = 4;     // one sprite frame per 4 game ticks (15 fps animation)
const FRAME_W = 200;
const FRAME_H = 160;
const FEET_PAD = 20;       // frame space below the feet line

// Looping states and their exact cycle length in ticks
const CYCLES: Partial<Record<Fighter['state'], number>> = { idle: 72, walk: 24, run: 16 };

const spriteCache = new Map<string, HTMLCanvasElement>();

function getSprite(f: Fighter, flashing: boolean): HTMLCanvasElement {
  const cyc = CYCLES[f.state];
  const t = cyc ? ((f.t % cyc) + cyc) % cyc : Math.max(0, Math.min(f.t, 60));
  const frame = Math.floor(t / FRAME_TICKS);
  const key = `${f.def.id}|${f.color}|${f.facing}|${f.state}|${frame}|${f.weapon ?? ''}|${flashing ? 1 : 0}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = Math.ceil(FRAME_W / PX);
    c.height = Math.ceil(FRAME_H / PX);
    const bctx = c.getContext('2d')!;
    bctx.scale(1 / PX, 1 / PX);
    bctx.translate(FRAME_W / 2, FRAME_H - FEET_PAD);
    const realT = f.t;
    f.t = frame * FRAME_TICKS + 2; // sample mid-frame
    drawBody(bctx, f, flashing);
    f.t = realT;
    spriteCache.set(key, c);
  }
  return c;
}

/**
 * Squash and stretch about the feet for the few ticks around a change of motion: crouch before a
 * jump, stretch on take-off, squash on landing, a lean into an air dash and a recoil when struck.
 * Kept small so the pixel art still reads as itself.
 */
export function squashStretch(f: Fighter): [number, number] {
  const ease = (span: number) => Math.max(0, 1 - f.t / span);
  let k = 0, wide = true;
  switch (f.state) {
    case 'jumpsquat': k = 0.13; break;
    case 'land': k = 0.14 * ease(5); break;
    case 'jump': if (f.vy > 0) { k = 0.12 * ease(7); wide = false; } break;
    case 'airdash': k = 0.12 * ease(6); break;
    case 'skid': k = 0.06 * ease(6); break;
    case 'hurt': if (f.freeze > 0 || f.t < 4) { k = 0.09; wide = false; } break;
    case 'run': k = 0.06 * ease(5); break;
  }
  if (k <= 0.005) return [1, 1];
  return wide ? [1 + k * 0.8, 1 - k] : [1 - k * 0.7, 1 + k * 0.8];
}

/** Which jump pose a fighter holds right now (no scaling, no tweening). */
function jumpPhase(f: Fighter): 'crouch' | 'rising' | 'apex' | 'falling' | 'land' {
  if (f.state === 'jumpsquat') return 'crouch';
  if (f.state === 'land') return 'land';
  if (f.state === 'dive') return 'crouch';           // the dive's descent draws the strike pose
  if (f.state === 'leap' && f.t < 4) return 'crouch';
  if (f.y <= 0 && f.vy <= 0) return 'land';
  if (f.vy > 3) return 'rising';
  if (f.vy > -6) return 'apex';
  return 'falling';
}

/**
 * Which frame of the resolved clip to show. Attacks follow LF2-style phase timing:
 * the wind-up keys play over startup, the impact key is HELD for the whole active
 * window, the recovery keys stretch over recovery. Jumps pick a pose from vy, loops
 * cycle, timed lists run their per-key durations and hold the last key.
 */
function pickFrame(f: Fighter, ext: ExternalSprite): number {
  const n = ext.frames.length;
  if (n <= 1) return 0;
  const c = ext.clip;
  const t = Math.max(0, f.animT);
  if(ext.distanceGait&&(f.state==='walk'||f.state==='run'))return bossGaitFrame(f.gaitPhase,n);
  if(f.def.ultimateId==='sevrin'&&!ext.grips){
    if(f.state==='walk'||f.state==='run')return sevrinGaitFrame(f.state,t);
    if(f.state==='jump'&&c.kind==='jump')return sevrinJumpFrame(f.vy);
  }
  // Descent has its own two keys; the ascent clock must not skip the first one.
  if(f.def.id==='kade'&&f.state==='dive'&&f.vy<=0)return Math.min(n-1,f.vy>-6?0:1);
  if(c.skill){
    const spec=f.state==='ultimate'?{startup:f.def.ultimateId?ultimateRelease(f.def.ultimateId):30,active:8,recovery:f.def.ultimateId?36:22}:f.attacking;
    if(spec){
      const tick=f.activeMove?.archetype==='volley'?skillPresentationTick(t,f.chain,f.activeMove.every??7,spec.startup):t;
      const linked = f.comboQueued && (f.state === 'punch1' || f.state === 'punch2');
      return skillFrame(tick,linked ? { ...spec, recovery: Math.ceil(spec.recovery/2) } : spec,c.skill);
    }
  }
  if (ext.authoredMotion && f.state === 'fall' && f.segIndex !== 2) return coreFallFrame(t, f.segIndex);
  if (c.kind === 'jump' && c.jump) return c.jump[jumpPhase(f)];
  if (c.kind === 'phased' && c.phased) {
    const ph = c.phased;
    const spec = f.state==='ultimate' ? {startup:30,active:8,recovery:22} : f.attacking;
    if (!spec) return ph.hit;
    if (['punch1', 'punch2', 'finisher'].includes(f.state))
      return basicAttackFrame(t, spec, ph, f.comboQueued && f.state !== 'finisher');
    if (spec.startup > 0 && t < spec.startup) {
      return ph.pre.length ? ph.pre[Math.min(ph.pre.length - 1, Math.floor(Math.pow(t / spec.startup, .65) * ph.pre.length))] : ph.hit;
    }
    if (t < spec.startup + spec.active || !ph.post.length) return ph.hit;
    if (spec.recovery <= 0) return ph.post[ph.post.length - 1];
    const q = (t - spec.startup - spec.active) / spec.recovery;
    return ph.post[Math.min(ph.post.length - 1, Math.floor(Math.pow(q,.7) * ph.post.length))];
  }
  if (c.kind === 'loop') {
    if(f.def.ultimateId&&ext.authoredMotion&&!ext.grips&&(f.state==='walk'||f.state==='run'))return Math.floor(t/c.tpf)%n;
    // State time multiplied by a changing velocity skips poses when the stick
    // turns diagonal. Walking has a stable character-specific cadence instead.
    const stride=f.state==='run'?Math.max(.85,Math.min(1.35,Math.abs(f.vx)/5)):f.state==='walk'?f.walkSpeed/2.2:1;
    return Math.floor(t*stride/c.tpf)%n;
  }
  if (c.tpfs) {
    let acc = 0;
    for (let i = 0; i < n; i++) {
      acc += c.tpfs[i] ?? c.tpf;
      if (t < acc) return i;
    }
    return n - 1;
  }
  return Math.min(n - 1, Math.floor(t / c.tpf));
}

/** Which registry entry a fighter draws from: the fall/lying phases and the two flurry hands. */
export function spriteStateFor(f: Fighter): string {
  const interaction=interactionState(f);
  if(interaction&&getExternalSprite(f.def.spriteId??f.def.id,interaction))return interaction;
  if(f.def.ultimateId&&f.state==='ultimate')return 'enemy-ultimate';
  if(f.def.ultimateId&&(f.state==='roll'||f.state==='flip')&&getExternalSprite(f.def.spriteId??f.def.id,f.state))return f.state;
  if(f.def.ultimateId==='sevrin'){
    if(f.state==='pressure'&&f.moveCmd)return sevrinSkillState(f.moveCmd);
    if(f.state==='roll'||f.state==='flip')return f.state;
  }
  if (f.def.spriteId?.startsWith('enemy-') && f.activeMove && f.moveCmd && ['special','cast','slam','dashatk','uppercut','whirl','sweep','charge'].includes(f.state)) {
    const first = f.def.spriteId === 'enemy-warden' || f.def.spriteId === 'enemy-pikeguard' ? f.moveCmd === 'D^A' : f.moveCmd === 'D>A';
    const key = (f.def.ultimateId&&bossSkillState(f.def.ultimateId,f.moveCmd)) || (first ? 'enemy-skill-a' : 'enemy-skill-b');
    if (getExternalSprite(f.def.spriteId, key)) return key;
  }
  const signature=skillSpriteState(f);
  if(signature&&getExternalSprite(f.def.spriteId ?? f.def.id,signature))return signature;
  if(f.def.id==='bastion'&&f.state==='counter')return 'defend';
  if(f.activeMove?.archetype==='ironclad_reversal'&&f.state==='counterstrike')return 'slam';
  if(f.state==='ultimate')return f.def.id==='bastion'?'slam':f.def.id==='kaito'?'punch2':f.def.id==='ronin'?'punch2':'special';
  if(f.state==='powerup')return 'powerup';
  switch (f.state) {
    case 'roll': case 'flip': return 'jump';   // the tucked jump pose, rotated (see drawFighter)
    case 'airdash': return 'jump';
    case 'rush': return f.t < (f.attacking?.startup ?? 10) ? 'charge' : 'run'; // brace, then a flat-out charge
    case 'cast': return 'special';             // Sora's summoning / geyser gesture uses the casting pose
    case 'frozen': return 'hurt';              // caught mid-flinch under the ice
    case 'drink': return 'drink';
    case 'multihit': return f.def.weaponClass==='unarmed' ? f.segIndex >= f.moveHits-1 ? 'flurry_finish' : f.segIndex%2 ? 'flurry_right' : 'multihit' : f.segIndex % 2 === 1 ? 'punch2' : 'punch1';
    case 'dive': return f.vy > 0 ? 'jump' : f.def.weaponClass==='unarmed' ? 'dive' : 'punch1';
    case 'fall': return f.segIndex === 2 ? 'fall_ko' : 'fall';
    case 'lying': return f.segIndex === 2 ? 'lying_dead' : f.t < 8 ? 'lying_pre' : 'lying';
    case 'victory': return f.t >= 90 ? 'idle' : 'victory';
    default: return f.state;
  }
}

// --- Airborne tumble (B2) ----------------------------------------------------
// A knocked-down fighter rotates head-backwards as it flies: 20 deg, 55 deg, then a
// flat 90 deg plank. Each angle is baked once per frame (nearest-neighbour, so 90 deg
// is pixel-perfect) and blitted 1:1 — never a live rotate of the sprite.
const rotCache = new WeakMap<CanvasImageSource & object, Map<string, HTMLCanvasElement>>();
function rotatedFrame(src: CanvasImageSource & object, box: FrameBox, deg: number): HTMLCanvasElement {
  let m = rotCache.get(src);
  if (!m) { m = new Map(); rotCache.set(src, m); }
  const key = `${deg}|${box.x},${box.y},${box.w},${box.h}`;
  let c = m.get(key);
  if (!c) {
    const a = (deg * Math.PI) / 180;
    const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));
    c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(box.w * ca + box.h * sa));
    c.height = Math.max(1, Math.ceil(box.w * sa + box.h * ca));
    const cx = c.getContext('2d')!;
    cx.imageSmoothingEnabled = false;
    cx.translate(c.width / 2, c.height / 2);
    cx.rotate(a);
    cx.drawImage(src, box.x, box.y, box.w, box.h, -box.w / 2, -box.h / 2, box.w, box.h);
    m.set(key, c);
  }
  return c;
}
/** Tumble angle for a falling fighter (positive = away from the direction it is facing). */
function tumbleDeg(f: Fighter): number {
  if (f.segIndex >= 1) return 90; // after the bounce it stays flat
  return f.t < 5 ? 20 : f.t < 11 ? 55 : 90;
}
// Pre-bake the three angles of each character's tumble pose as soon as its pack is built
setPackReadyHook((charId) => {
  const ext = getExternalSprite(charId, 'fall');
  if (!ext || ext.authoredMotion) return;
  for (const deg of [20, 55, 90]) rotatedFrame(ext.frames[0], ext.boxes[0], -deg);
});

// --- Body / FX split (B3) ----------------------------------------------------
// The packs bake the slash into the frame as white pixels. Splitting body from
// slash lets the body take the hit-flash / team palette while the blade glows in
// the character's own accent, and lets the crescent linger past its hold.
interface Split { body: HTMLImageElement | HTMLCanvasElement; fx: HTMLCanvasElement | null }
const splitCache = new WeakMap<HTMLImageElement, Split>();
function splitFrame(img: HTMLImageElement): Split {
  let s = splitCache.get(img);
  if (!s) {
    const w = img.width, h = img.height;
    const body = document.createElement('canvas');
    body.width = w; body.height = h;
    const bx = body.getContext('2d')!;
    bx.drawImage(img, 0, 0);
    const id = bx.getImageData(0, 0, w, h);
    const d = id.data;
    const fxId = bx.createImageData(w, h);
    const fd = fxId.data;
    let white = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 8 && d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) {
        white++;
        fd[i] = d[i]; fd[i + 1] = d[i + 1]; fd[i + 2] = d[i + 2]; fd[i + 3] = d[i + 3];
        d[i + 3] = 0;
      }
    }
    if (white > 100) {
      bx.putImageData(id, 0, 0);
      const fx = document.createElement('canvas');
      fx.width = w; fx.height = h;
      fx.getContext('2d')!.putImageData(fxId, 0, 0);
      s = { body, fx };
    } else {
      s = { body: img, fx: null };
    }
    splitCache.set(img, s);
  }
  return s;
}

// The slash layer, tinted 40% toward the character's accent, cached per (frame, accent)
const fxTintCache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
function tintedFx(fx: HTMLCanvasElement, accent: string): HTMLCanvasElement {
  let m = fxTintCache.get(fx);
  if (!m) { m = new Map(); fxTintCache.set(fx, m); }
  let c = m.get(accent);
  if (!c) {
    c = document.createElement('canvas');
    c.width = fx.width; c.height = fx.height;
    const cx = c.getContext('2d')!;
    cx.drawImage(fx, 0, 0);
    cx.globalCompositeOperation = 'source-atop';
    cx.globalAlpha = 0.4;
    cx.fillStyle = accent;
    cx.fillRect(0, 0, c.width, c.height);
    m.set(accent, c);
  }
  return c;
}

const OUTLINE: boolean = false; // 1 px body outline; off — the art is already outlined
const OUTLINE_COLOR = '#12101a';
const NEIGHBOURS: Array<[number, number]> = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function drawFighter(
  ctx: CanvasRenderingContext2D, f: Fighter, camX: number, ghost = false, tint?: string, look: Look = PLAIN_LOOK,
) {
  // Positions stay fractional in world units and snap in canvas pixels below, so a panning, zooming
  // camera moves fighters and floor together without a world-unit stair-step
  const sx = f.x - camX;
  const groundY = f.z;

  // Shadow
  if (!ghost) {
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#0a0a14';
  const shadowScale = Math.max(0.4, 1 - f.y / 160);
  ctx.beginPath();
  ctx.ellipse(sx, groundY + 1, 23 * shadowScale, 6.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  }

  const feetY = groundY - f.y;

  // External art (AI-generated / hand-drawn) takes priority when present
  if (f.hidden) return; // phased out (blink)
  if (!ghost) drawBellArt(ctx,f,sx,feetY);
  if (!ghost) {drawCastingAura(ctx,f,camX,renderFrame);drawPoweredElectricity(ctx,f,camX,renderFrame);drawKeelbreaker(ctx,f,camX);}
  const spriteState = spriteStateFor(f);
  const spriteId = f.def.spriteId ?? f.def.id;
  const ext = getExternalSprite(spriteId, spriteState) ?? getExternalSprite(spriteId, f.state) ?? getExternalSprite(spriteId, 'idle');
  if (ext) {
    const idx = pickFrame(f, ext);
    const img = ext.frames[idx];
    const box = ext.boxes[idx];
    const { x: ox, y: oy } = ext.origins[idx];

    // Snap to whole canvas pixels through the current view transform and blit
    // Feet remain pixel-snapped; one nearest-neighbor scale per fighter keeps all poses consistent. The hitlag
    // shake is added after the snap so it stays a whole-pixel jitter.
    const m = ctx.getTransform();
    const zoom = viewZoom(ctx);
    const px = Math.round(m.a * sx + m.c * feetY + m.e + look.dx * zoom);
    const py = Math.round(m.b * sx + m.d * feetY + m.f);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, px, py);
    const bodyScale = (ext.pixelScale ?? fighterSpriteScale(f.def.spriteId ?? f.def.id)) * zoom;
    const [stX, stY] = squashStretch(f);
    ctx.scale(f.facing * bodyScale * stX, bodyScale * stY); // mirror (and squash) around the fixed foot origin
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= look.alpha;
    // Slash pixels are split off the body so the body can flash / recolour on its own
    const spec = f.attacking;
    const split = !ext.bakedSmear && f.def.weaponClass!=='unarmed' && ext.clip.kind === 'phased' && spec ? splitFrame(img) : null;
    const bodySrc = ink(split?.fx ? split.body : img);
    const altPalette = f.color !== f.def.color;
    const src: CanvasImageSource = tint
      ? tintedSilhouette(bodySrc, tint)
      : look.flash ? whiteSilhouette(bodySrc)
      : f.wraith ? wraithShifted(bodySrc)
      : altPalette ? hueShifted(bodySrc) : bodySrc;
    // Fixed origin: the character's body centre / feet row in frame space sits at (0, 0),
    // so in-frame lunges and recoils show and the body never slides between frames
    const blit = (s: CanvasImageSource, dx = 0, dy = 0) =>
      ctx.drawImage(s, box.x, box.y, box.w, box.h, box.x - ox + dx, box.y - oy + dy, box.w, box.h);
    if (!ghost && !tint && f.bellCast > 12 && !look.flash) {
      const echo = tintedSilhouette(bodySrc,f.def.fx.aura);
      ctx.save();
      ctx.globalAlpha *= (f.bellCast-12)/40;
      blit(echo,-4,0);
      ctx.globalAlpha *= .55;
      blit(echo,-9,1);
      ctx.restore();
    }
    if (OUTLINE && !ghost && !tint) {
      const sil = tintedSilhouette(bodySrc, OUTLINE_COLOR);
      for (const [nx, ny] of NEIGHBOURS) blit(sil, nx, ny);
    }
    // Counter stance / armored wind-up: a 1 px aura outline, 2 frames on, 2 off
    if (!ghost && !tint && ((f.state === 'charge' && f.armored) || f.state === 'counter') && renderFrame % 4 < 2) {
      const sil = tintedSilhouette(bodySrc, f.def.fx.aura);
      for (const [nx, ny] of NEIGHBOURS) blit(sil, nx, ny);
    }
    const burning = f.burnTicks > 0 && !ghost && !tint && renderFrame % 4 < 2;
    if (!(f.def.ultimateId&&ext.authoredMotion&&!ext.grips) && (f.state === 'roll' || f.state === 'flip')) {
      // LF2 roll / air recovery: the tucked jump pose turning in 90-degree steps (pixel-perfect)
      const ti = ext.clip.jump ? ext.clip.jump.apex : idx;
      const timg = ink(ext.frames[ti]);
      const tsrc = tint ? tintedSilhouette(timg, tint) : look.flash ? whiteSilhouette(timg) : f.wraith ? wraithShifted(timg) : altPalette ? hueShifted(timg) : timg;
      const steps = f.state === 'roll' ? Math.floor(f.t / 5) % 4 : f.t < 12 ? Math.floor(f.t / 3) % 4 : 0;
      const rot = rotatedFrame(tsrc as CanvasImageSource & object, ext.boxes[ti], (f.state === 'roll' ? 90 : -90) * steps);
      ctx.drawImage(rot, -Math.round(rot.width / 2), -rot.height);
    } else if (!ext.authoredMotion && f.state === 'fall' && f.segIndex !== 2 && f.y > 0) {
      // Airborne tumble: pre-baked rotation, head backwards, feet line under the bottom edge
      const rot = rotatedFrame(src as CanvasImageSource & object, box, -tumbleDeg(f));
      ctx.drawImage(rot, -Math.round(rot.width / 2), -rot.height);
      if (burning) {
        const fire = rotatedFrame(tintedSilhouette(bodySrc, '#ff6a1f'), box, -tumbleDeg(f));
        ctx.save(); ctx.globalAlpha *= 0.5; ctx.drawImage(fire, -Math.round(fire.width / 2), -fire.height); ctx.restore();
      }
    } else if (f.state === 'dizzy' && !ext.authoredMotion) {
      // Dizzy sway: +-3 px over 40 ticks, graded up the body so the feet stay planted
      const sway = 3 * Math.sin(f.t * (Math.PI * 2 / 40));
      const bands = 4;
      for (let b = 0; b < bands; b++) {
        const y0 = box.y + Math.round((box.h * b) / bands);
        const y1 = box.y + Math.round((box.h * (b + 1)) / bands);
        if (y1 <= y0) continue;
        const dx = Math.round(sway * (1 - b / (bands - 1))); // top band leans, the bottom one is planted
        ctx.drawImage(src, box.x, y0, box.w, y1 - y0, box.x - ox + dx, y0 - oy, box.w, y1 - y0);
      }
    } else {
      blit(src);
      if (burning) { ctx.save(); ctx.globalAlpha *= 0.5; blit(tintedSilhouette(bodySrc, '#ff6a1f')); ctx.restore(); }
    }
    if(f.burnTicks>0&&!ghost&&!tint)drawFlames(ctx,box.x-ox+box.w/2,box.y-oy+box.h,Math.min(30,box.w),24,renderFrame,Math.floor(f.x),.75);
    if (f.state === 'frozen' && !ghost && !tint) {
      // Encased in ice: a pale tint and a translucent block around the body
      ctx.save(); ctx.globalAlpha *= 0.55; blit(tintedSilhouette(bodySrc, '#cdeeff')); ctx.restore();
      drawIceShell(ctx,box.x-ox-3,box.y-oy-3,box.w+6,box.h+5,renderFrame);
    }
    // Basic strikes get the game's own pixel slash arc (game.ts drawSlashes) instead of the sheet's smear
    const ownArc = gameArc(f);
    if (split?.fx && !tint && !look.flash && !ownArc) {
      // Sword trails stay pure white, as drawn on the sheet; other smears glow in the fighter's accent
      const white = SHEET_TRAIL_WEAPONS.has(f.def.weaponClass);
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha *= white ? 0.95 : 0.58;
      blit(white ? split.fx : tintedFx(split.fx, f.def.fx.accent));
      ctx.restore();
    }
    // The impact frame's slash decays over four ticks past its hold, so short crescents read
    if (f.def.weaponClass!=='unarmed' && spec && !tint && !look.flash && ext.clip.kind === 'phased' && ext.clip.phased) {
      const dt = f.animT - (spec.startup + spec.active);
      const hitIdx = ext.clip.phased.hit;
      if (dt >= 0 && dt < 4 && hitIdx !== idx && !gameArc(f)) {
        const hs = splitFrame(ext.frames[hitIdx]);
        if (hs.fx) {
          const hb = ext.boxes[hitIdx];
          const ho = ext.origins[hitIdx];
          ctx.save();
          ctx.globalCompositeOperation = 'source-over';
          const white = SHEET_TRAIL_WEAPONS.has(f.def.weaponClass);
          ctx.globalAlpha *= (white ? .5 : .22)*(1-dt/4);
          ctx.drawImage(white ? hs.fx : tintedFx(hs.fx, f.def.fx.accent), hb.x, hb.y, hb.w, hb.h, hb.x - ho.x, hb.y - ho.y, hb.w, hb.h);
          ctx.restore();
        }
      }
    }
    if(f.def.id==='isana'&&!f.weapon&&!ext.intrinsicWeaponBaked&&!ext.grips){
      const art=harpoonArt();
      if(art){const grip=spriteGrip('isana',spriteState,ext,idx);ctx.save();ctx.translate(grip[0],grip[1]);ctx.rotate(-.45);ctx.drawImage(art.img,-30,-art.origin[1]);ctx.restore();}
    }
    if (f.weapon && !ext.weaponBaked) {
      const nativeScale = ext.pixelScale ?? fighterSpriteScale(f.def.spriteId ?? f.def.id);
      const rolling = f.state === 'roll' || f.state === 'flip';
      const handIndex = rolling && ext.clip.jump ? ext.clip.jump.apex : idx;
      const grip = spriteGrip(f.def.spriteId ?? f.def.id, spriteState, ext, handIndex);
      const handBox = ext.boxes[handIndex], handOrigin = ext.origins[handIndex];
      const handImage = ink(ext.frames[handIndex]);
      const handSrc = handIndex === idx ? src : tint ? tintedSilhouette(handImage, tint)
        : look.flash ? whiteSilhouette(handImage) : f.wraith ? wraithShifted(handImage)
        : altPalette ? hueShifted(handImage) : handImage;
      ctx.save();
      if (rolling) {
        const steps = f.state === 'roll' ? Math.floor(f.t / 5) % 4 : f.t < 12 ? Math.floor(f.t / 3) % 4 : 0;
        const deg = (f.state === 'roll' ? 90 : -90) * steps;
        const rotated = rotatedFrame(handSrc as CanvasImageSource & object, handBox, deg);
        // Apply the same registration and rotation as the body, including the rounded canvas size.
        ctx.translate(rotated.width / 2 - Math.round(rotated.width / 2), -rotated.height / 2);
        ctx.rotate(deg * Math.PI / 180);
        ctx.translate(handOrigin.x - handBox.x - handBox.w / 2, handOrigin.y - handBox.y - handBox.h / 2);
      }
      // The socket moves on the very same frame as the hand. Only item size is in world units.
      ctx.save(); ctx.scale(VIEW_SCALE / nativeScale, VIEW_SCALE / nativeScale);
      drawHeldItem(ctx, f, [grip[0] / VIEW_SCALE, grip[1] / VIEW_SCALE, grip[2]]);
      ctx.restore();
      // Fingers sit in front of the handle. Reuse the actual sprite pixels, including palette/flash.
      if (f.state !== 'pickup' || f.t >= PICKUP_CONTACT) {
        ctx.save(); ctx.beginPath();
        ctx.ellipse(grip[0] / nativeScale, grip[1] / nativeScale, 2.4 / nativeScale, 2.6 / nativeScale, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(handSrc, handBox.x, handBox.y, handBox.w, handBox.h,
          handBox.x - handOrigin.x, handBox.y - handOrigin.y, handBox.w, handBox.h);
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    if(!ghost)drawPoweredElectricity(ctx,f,camX,renderFrame,true);
    return;
  }

  const sprite = getSprite(f, look.flash);
  ctx.save();
  ctx.globalAlpha *= look.alpha;
  ctx.translate(sx + look.dx, feetY);
  if (f.state === 'lying') {
    ctx.translate(0, -8);
    ctx.rotate((-Math.PI / 2) * f.facing * 0.94);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, -FRAME_W / 2, -(FRAME_H - FEET_PAD), FRAME_W, FRAME_H);
  if (f.weapon) {
    ctx.save(); ctx.scale(f.facing, 1);
    const grip = proceduralGrip(f);
    drawHeldItem(ctx, f, grip);
    if (f.state !== 'pickup' || f.t >= PICKUP_CONTACT) {
      ctx.fillStyle = look.flash ? '#fff' : f.def.look.glove;
      ctx.beginPath(); ctx.ellipse(grip[0], grip[1], 2.5, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
  if(!ghost)drawPoweredElectricity(ctx,f,camX,renderFrame,true);
}

// Ghost tint: the body's alpha filled with a color, cached per frame + color
type Frame = HTMLImageElement | HTMLCanvasElement;
const tintCache = new WeakMap<Frame, Map<string, HTMLCanvasElement>>();
function tintedSilhouette(img: Frame, color: string): HTMLCanvasElement {
  let m = tintCache.get(img);
  if (!m) { m = new Map(); tintCache.set(img, m); }
  let c = m.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const cx = c.getContext('2d')!;
    cx.drawImage(img, 0, 0);
    cx.globalCompositeOperation = 'source-atop';
    cx.fillStyle = color;
    cx.fillRect(0, 0, c.width, c.height);
    m.set(color, c);
  }
  return c;
}

// Hit-flash for external frames: the body's alpha filled with white, cached per frame
const flashCache = new WeakMap<Frame, HTMLCanvasElement>();
function whiteSilhouette(img: Frame): HTMLCanvasElement {
  let c = flashCache.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const cx = c.getContext('2d')!;
    cx.drawImage(img, 0, 0);
    cx.globalCompositeOperation = 'source-atop';
    cx.fillStyle = '#ffffff';
    cx.fillRect(0, 0, c.width, c.height);
    flashCache.set(img, c);
  }
  return c;
}

// Alternate palette for mirror matches: hue-rotate clothes and hair but keep
// skin tones (LF2-style team colors), cached per frame
const hueCache = new WeakMap<Frame, HTMLCanvasElement>();
function hueShifted(img: Frame): HTMLCanvasElement {
  let c = hueCache.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const cx = c.getContext('2d')!;
    cx.drawImage(img, 0, 0);
    const id = cx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue;
      const [hue, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
      const isSkin = hue >= 10 && hue <= 45 && s > 0.2 && l > 0.3 && l < 0.9;
      const isNeutral = s < 0.12; // outlines, whites, greys
      if (isSkin || isNeutral) continue;
      const [r, g, b] = hslToRgb((hue + 150) % 360, s, l);
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    cx.putImageData(id, 0, 0);
    hueCache.set(img, c);
  }
  return c;
}

// Stage-mode Tide Wraiths: the fighter's shading remapped onto a posterized sea-glass ramp, outlines
// staying dark, so they read as the sea's spectres rather than as the heroes they copy
const wraithCache = new WeakMap<Frame, HTMLCanvasElement>();
const WRAITH_RAMP: Array<[number, number, number]> = [[8, 20, 32], [16, 52, 66], [30, 98, 104], [58, 150, 140], [120, 212, 190], [214, 255, 238]];
function wraithShifted(img: Frame): HTMLCanvasElement {
  let c = wraithCache.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const cx = c.getContext('2d')!;
    cx.drawImage(img, 0, 0);
    const id = cx.getImageData(0, 0, c.width, c.height);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 8) continue;
      const l = Math.min(1, ((0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255) * 1.3);
      const [r, g, b] = WRAITH_RAMP[Math.round(l * (WRAITH_RAMP.length - 1))];
      d[i] = r; d[i + 1] = g; d[i + 2] = b;
    }
    cx.putImageData(id, 0, 0);
    wraithCache.set(img, c);
  }
  return c;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const dlt = max - min;
  const s = l > 0.5 ? dlt / (2 - max - min) : dlt / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / dlt + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / dlt + 2) * 60;
  else h = ((r - g) / dlt + 4) * 60;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

/** Borrowed attack and landing frames inherit the measured socket from their source pose. */
function spriteGrip(id: string, state: string, sprite: ExternalSprite, index: number): Grip {
  if(sprite.grips?.[index])return sprite.grips[index];
  if (ITEM_GRIPS[id]?.[state]) return itemGrip(id, state, index);
  const image = sprite.frames[index];
  for (const pose of Object.keys(ITEM_GRIPS[id] ?? {})) {
    const source = getExternalSprite(id, pose);
    const frame = source?.frames.indexOf(image) ?? -1;
    if (frame >= 0) return itemGrip(id, pose, frame);
  }
  return itemGrip(id, state, index);
}

/** The fallback body has a skeleton, so its grip comes directly from the forearm endpoint. */
function proceduralGrip(f: Fighter): Grip {
  const time = f.t;
  f.t = Math.floor(Math.min(time, 60) / FRAME_TICKS) * FRAME_TICKS + 2;
  const p = computePose(f);
  f.t = time;
  const x = Math.sin(p.lean) * LIMB.torso;
  const y = -(LIMB.thigh + LIMB.shin) + p.crouch - Math.cos(p.lean) * LIMB.torso;
  const [upper, elbow] = p.armR;
  return [x + Math.sin(upper) * LIMB.upperArm + Math.sin(upper - elbow) * LIMB.foreArm,
    y + Math.cos(upper) * LIMB.upperArm + Math.cos(upper - elbow) * LIMB.foreArm, -1.1];
}

function drawHeldItem(ctx: CanvasRenderingContext2D, f: Fighter, grip: Grip) {
  if (!f.weapon) return;
  const cls = WEAPONS[f.weapon].cls;
  const grounded = f.state === 'pickup' && f.t < PICKUP_CONTACT;
  const x = grounded ? (f.pickupX - f.x) * f.facing : grip[0];
  const y = grounded ? f.pickupZ - f.z - (cls === 'heavy' ? 8 : 4) : grip[1];
  const angle = grounded || cls === 'heavy' ? 0 : cls === 'drink' || cls === 'thrown'
    ? f.state === 'drink' ? grip[2] ?? -.55 : 1.1 : grip[2] ?? -1.1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  drawItem(ctx, f.weapon, grounded ? 'loose' : 'held');
  ctx.restore();
}

/** Draws the full body at origin = feet, facing baked in. Used only by the baker. */
function drawBody(ctx: CanvasRenderingContext2D, f: Fighter, flashing = false) {
  const pose = computePose(f);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const dir = f.facing;
  const OUT = '#141419';
  const look = f.def.look;
  const tint = (hex: string, amt: number) => (flashing ? '#ffffff' : shade(hex, amt));

  const hipY = -(LIMB.thigh + LIMB.shin) + pose.crouch;
  const hipX = 0;
  const shoulderX = hipX + Math.sin(pose.lean) * LIMB.torso * dir;
  const shoulderY = hipY - Math.cos(pose.lean) * LIMB.torso;

  const seg = (
    x: number, y: number,
    a1: number, l1: number, a2: number, l2: number,
  ): [number, number, number, number] => {
    const jx = x + Math.sin(a1) * l1 * dir;
    const jy = y + Math.cos(a1) * l1;
    const ex = jx + Math.sin(a1 + a2) * l2 * dir;
    const ey = jy + Math.cos(a1 + a2) * l2;
    return [jx, jy, ex, ey];
  };

  // Cel-shaded capsule: outline, base, then a shadow edge away from the
  // light and a highlight edge toward it. Light is fixed up-left in
  // screen space, so shading stays consistent whichever way we face.
  const shadedCapsule = (
    x1: number, y1: number, x2: number, y2: number,
    w: number, hex: string, amt: number,
  ) => {
    ctx.strokeStyle = OUT;
    ctx.lineWidth = w + 3;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = tint(hex, amt);
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    if (nx * -0.6 + ny * -0.8 < 0) { nx = -nx; ny = -ny; } // n points toward light
    const o = w * 0.26;
    ctx.strokeStyle = tint(hex, amt - 32);
    ctx.lineWidth = w * 0.5;
    ctx.beginPath();
    ctx.moveTo(x1 - nx * o, y1 - ny * o); ctx.lineTo(x2 - nx * o, y2 - ny * o);
    ctx.stroke();
    ctx.strokeStyle = tint(hex, amt + 34);
    ctx.lineWidth = w * 0.4;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * o, y1 + ny * o); ctx.lineTo(x2 + nx * o, y2 + ny * o);
    ctx.stroke();
  };

  const leg = (angles: [number, number], dim: boolean) => {
    const d = dim ? -20 : 0;
    const [kx, ky, fx, fy] = seg(hipX, hipY, angles[0], LIMB.thigh, -angles[1], LIMB.shin);
    shadedCapsule(hipX, hipY, kx, ky, 9.5, f.color, -46 + d);
    shadedCapsule(kx, ky, fx, fy, 8, f.color, -46 + d);
    // Shoe with sole
    ctx.fillStyle = tint(look.shoe, d);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(fx + 3 * dir, fy - 1, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = tint(look.shoe, d - 30);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx - 4 + 3 * dir, fy + 2.6);
    ctx.lineTo(fx + 4.5 + 3 * dir, fy + 2.4);
    ctx.stroke();
    ctx.fillStyle = tint(look.shoe, d + 30);
    ctx.beginPath();
    ctx.ellipse(fx + 2 * dir - 1, fy - 3, 3, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const arm = (angles: [number, number], dim: boolean) => {
    const d = dim ? -20 : 0;
    const [ex, ey, hx, hy] = seg(shoulderX, shoulderY, angles[0], LIMB.upperArm, -angles[1], LIMB.foreArm);
    shadedCapsule(shoulderX, shoulderY, ex, ey, 8.5, f.color, d); // sleeve
    shadedCapsule(ex, ey, hx, hy, 6.5, look.skin, d);             // forearm
    // Glove with knuckle highlight
    ctx.fillStyle = tint(look.glove, d);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = tint(look.glove, d + 34);
    ctx.beginPath();
    ctx.arc(hx - 1.4, hy - 1.6, 1.7, 0, Math.PI * 2);
    ctx.fill();
  };

  // Far side first
  leg(pose.legL, true);
  arm(pose.armL, true);

  // Torso: tapered quad, shoulders wider than the waist
  {
    const ax = shoulderX - hipX, ay = shoulderY - hipY;
    const al = Math.hypot(ax, ay) || 1;
    const tnx = -ay / al, tny = ax / al;
    const shW = 10.5, hipW = 7.5;
    ctx.fillStyle = tint(f.color, 0);
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hipX + tnx * hipW, hipY + tny * hipW);
    ctx.lineTo(hipX - tnx * hipW, hipY - tny * hipW);
    ctx.lineTo(shoulderX - tnx * shW, shoulderY - tny * shW);
    ctx.lineTo(shoulderX + tnx * shW, shoulderY + tny * shW);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Cel shading down the torso: highlight toward the light, shadow away
    let sx2 = tnx, sy2 = tny;
    if (sx2 * -0.6 + sy2 * -0.8 < 0) { sx2 = -sx2; sy2 = -sy2; }
    ctx.strokeStyle = tint(f.color, -30);
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(hipX - sx2 * (hipW - 2.4), hipY - sy2 * (hipW - 2.4));
    ctx.lineTo(shoulderX - sx2 * (shW - 2.6), shoulderY - sy2 * (shW - 2.6));
    ctx.stroke();
    ctx.strokeStyle = tint(f.color, 32);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hipX + sx2 * (hipW - 2.6), hipY + sy2 * (hipW - 2.6));
    ctx.lineTo(shoulderX + sx2 * (shW - 2.8), shoulderY + sy2 * (shW - 2.8));
    ctx.stroke();
    // Collar V below the neck
    ctx.strokeStyle = tint(f.color, -38);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(shoulderX - tnx * 5, shoulderY - tny * 5);
    ctx.lineTo(shoulderX + (ax / al) * -5, shoulderY + (ay / al) * -5 + 8);
    ctx.lineTo(shoulderX + tnx * 5, shoulderY + tny * 5);
    ctx.stroke();
    // Belt with buckle
    ctx.strokeStyle = flashing ? '#ffffff' : '#24242e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hipX + tnx * (hipW - 0.5), hipY + tny * (hipW - 0.5) + 1);
    ctx.lineTo(hipX - tnx * (hipW - 0.5), hipY - tny * (hipW - 0.5) + 1);
    ctx.stroke();
    ctx.fillStyle = flashing ? '#ffffff' : '#c8b25a';
    ctx.fillRect(hipX - 1.6, hipY - 1, 3.2, 4);
  }

  // Neck
  shadedCapsule(shoulderX, shoulderY, shoulderX, shoulderY - 4, 5, look.skin, -8);

  // Head — drawn in face-local coords, mirrored by facing
  const headX = shoulderX + Math.sin(pose.lean) * (LIMB.headR + 3) * dir;
  const headY = shoulderY - Math.cos(pose.lean) * (LIMB.headR + 3);
  const koFace = f.state === 'hurt' || f.state === 'fall' || f.state === 'lying';
  ctx.save();
  ctx.translate(headX, headY);
  ctx.scale(dir, 1);

  // Skull — slightly tall ellipse for a jaw
  ctx.fillStyle = tint(look.skin, 0);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.6, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Jaw/cheek shadow (lower right of the face)
  ctx.strokeStyle = tint(look.skin, -14);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 8.2, Math.PI * 0.18, Math.PI * 0.48);
  ctx.stroke();
  // Forehead highlight
  ctx.strokeStyle = tint(look.skin, 30);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 7.6, Math.PI * 1.5, Math.PI * 1.8);
  ctx.stroke();
  // Ear (back side of the head)
  ctx.fillStyle = tint(look.skin, -6);
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-7.4, 0.8, 2.4, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = tint(look.skin, -28);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-7.2, 0.8, 1.2, Math.PI * 0.3, Math.PI * 1.3);
  ctx.stroke();

  // Hair, two-tone
  const hairC = flashing ? '#ffffff' : look.hair;
  const hairL = tint(look.hair, 36);
  ctx.fillStyle = hairC;
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 2;
  const hairEdge = flashing ? '#ffffff' : tint(look.hair, -52);
  if (look.hairStyle === 'spiky') {
    // Cap sits high so the face stays open
    ctx.strokeStyle = hairEdge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -1.5, 9.8, Math.PI * 0.92, Math.PI * 1.88);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const spikes: Array<[number, number, number, number, number, number]> = [
      [-9.5, -4, -15.5, -8.5, -8, -7.5],
      [-7.5, -7, -11, -15.5, -3, -10],
      [-2, -10.5, -1.5, -19, 3, -10],
      [3.5, -9.5, 8, -16.5, 7, -7],
      [7, -6.5, 12.5, -10.5, 8.5, -3.5],
    ];
    for (const [x1, y1, x2, y2, x3, y3] of spikes) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Spike highlights
    ctx.fillStyle = hairL;
    ctx.beginPath();
    ctx.moveTo(-6.5, -8); ctx.lineTo(-9, -13); ctx.lineTo(-4, -9.5);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-1.2, -11); ctx.lineTo(-1, -16.5); ctx.lineTo(1.8, -10.8);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4.2, -9.5); ctx.lineTo(6.8, -14); ctx.lineTo(6.3, -8);
    ctx.closePath(); ctx.fill();
  } else {
    // Swept cap leaves the forehead clear
    ctx.strokeStyle = hairEdge;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -1, 10, Math.PI * 0.78, Math.PI * 1.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Thicker swept-back tail
    ctx.beginPath();
    ctx.moveTo(-8.5, -3);
    ctx.quadraticCurveTo(-14.5, 0.5, -16, 7);
    ctx.quadraticCurveTo(-11, 6.5, -7, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Small bang tip at the forehead edge
    ctx.beginPath();
    ctx.moveTo(7.8, -6.8);
    ctx.lineTo(9.6, -3.2);
    ctx.lineTo(5.2, -7.8);
    ctx.closePath();
    ctx.fill();
    // Hair sheen
    ctx.strokeStyle = hairL;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -2.4, 7.6, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -2.4, 7.6, Math.PI * 1.6, Math.PI * 1.78);
    ctx.stroke();
  }

  // Face
  if (koFace) {
    // Eyes squeezed shut, mouth open
    ctx.strokeStyle = '#1c1c24';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(2.6, -1.8);
    ctx.lineTo(5, -1);
    ctx.lineTo(7.4, -2.2);
    ctx.stroke();
    ctx.fillStyle = '#6b3030';
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(4.6, 5.2, 2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Eye: big bright white, iris, pupil, glint, thin upper lid
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(5, -1, 3.3, 3.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tint(look.hair, 10);
    ctx.beginPath();
    ctx.arc(5.9, -0.8, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#16161c';
    ctx.beginPath();
    ctx.arc(6.2, -0.7, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(5, -1.8, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1c24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(2.4, -4.2);
    ctx.lineTo(8, -3.8);
    ctx.stroke();
    // Mouth
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(3.6, 5.4);
    ctx.lineTo(7, 5.2);
    ctx.stroke();
  }
  // Nose hint
  ctx.strokeStyle = tint(look.skin, -26);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(8.9, 1);
  ctx.lineTo(9.5, 2.4);
  ctx.stroke();
  // Brow, kept clear of the lid
  ctx.strokeStyle = '#1a1a22';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(2.8, -6.6);
  ctx.lineTo(8.2, -5.9);
  ctx.stroke();
  ctx.restore();

  // Near side
  leg(pose.legR, false);
  arm(pose.armR, false);

  // Aura while charging a heavy strike or holding a counter stance
  if ((f.state === 'charge' && f.armored) || f.state === 'counter') {
    combatGlow.begin(-46, -80, 46, 12);
    const pulse = 35 + Math.floor(Math.sin(f.t * 0.4) * 3);
    combatGlow.ellipse(0, -34, pulse, pulse, f.color, 0.35, 0.82);
    for (let i = 0; i < 8; i++) {
      const angle = i * Math.PI / 4 + Math.floor(f.t / 4) * 0.12;
      combatGlow.dot(Math.cos(angle) * pulse, -34 + Math.sin(angle) * pulse, 2, '#fff1cb');
    }
    combatGlow.flush(ctx);
  }
}

export function drawWeapon(ctx: CanvasRenderingContext2D, w: WeaponEnt, camX: number) {
  const sx = w.x - camX;
  const sy = w.z - w.y;

  // Shadow
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(sx, w.z, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  const heavy = WEAPONS[w.kind].cls === 'heavy';
  ctx.translate(sx, sy - (heavy ? 8 : 4));
  if (w.state === 'flying') ctx.rotate(w.spin);
  ctx.lineCap = 'round';
  drawItem(ctx, w.kind, 'loose');
  ctx.restore();
}

export function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, camX: number) {
  const sx = p.x - camX;
  const sy = p.z - p.y;
  if (drawEnemyProjectile(ctx, p, camX, renderFrame)) return;
  if (p.caster === 'enemy-slinger') { ctx.save(); ctx.translate(sx, sy); ctx.rotate(renderFrame * .16 * Math.sign(p.vx)); ctx.scale(.45,.45); drawItem(ctx, 'stone', 'loose'); ctx.restore(); return; }
  if (p.kind === 'harpoon') { drawHarpoonShot(ctx, p, camX, 1 / VIEW_SCALE); return; }
  if (p.kind === 'falcon') { drawFalcon(ctx, p, camX, renderFrame); return; }
  if (p.kind === 'dart') { drawDart(ctx, p, camX, renderFrame); return; }
  if((p.caster??p.owner.def.id)==='sora'){jadePulse(ctx,sx,sy,p.vx,renderFrame,p.radius);return;}
  if(drawFireShot(ctx,sx,sy,p.vx,p.radius,renderFrame,(p.caster??p.owner.def.id)==='sora'))return;
  const r = p.radius;
  ctx.save();
  if (p.shape === 'slash') {
    // Crescent sword wave: a thick arc facing the direction of travel
    const dir = Math.sign(p.vx) || 1;
    for (let i = 3; i >= 0; i--) {
      const back = i * 3.5 * dir;
      ctx.globalAlpha = i === 0 ? 1 : 0.22 * (4 - i) / 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#1a1a24';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(sx - back - dir * r * 0.9, sy, r * 1.6, -Math.PI * 0.42 + (dir < 0 ? Math.PI : 0), Math.PI * 0.42 + (dir < 0 ? Math.PI : 0));
      ctx.stroke();
      ctx.strokeStyle = i === 0 ? '#ffffff' : p.core;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.strokeStyle = p.core;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx - back - dir * r * 0.9, sy, r * 1.6 + 3, -Math.PI * 0.38 + (dir < 0 ? Math.PI : 0), Math.PI * 0.38 + (dir < 0 ? Math.PI : 0));
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  // Hard palette bands and dithered tails share the fighter's native pixel grid.
  const trailX = sx - p.vx * 8.8;
  combatGlow.begin(Math.min(sx, trailX) - r - 4, sy - r - 4, Math.max(sx, trailX) + r + 4, sy + r + 4);
  for (let i = 4; i >= 1; i--) {
    const radius = Math.max(1, r - 2 - i * 1.5);
    combatGlow.ellipse(sx - p.vx * i * 2.2, sy, radius, radius, p.core, (5 - i) / 6);
  }
  combatGlow.ellipse(sx, sy, r + 1.2, r + 1.2, INK);
  combatGlow.ellipse(sx, sy, r, r, p.glow);
  combatGlow.ellipse(sx, sy, r * 0.7, r * 0.7, p.core);
  combatGlow.ellipse(sx + p.vx * 0.15, sy - r * 0.18, r * 0.3, r * 0.3, '#fff1cb');
  combatGlow.flush(ctx);
  ctx.restore();
}

/** Shared cinematic pixel scenery; asset failures retain a quiet, playable floor. */
export function drawBackground(ctx: CanvasRenderingContext2D, w: number, h: number, camX: number, _t = 0, arena: ArenaId = 'tidegate') {
  drawArenaArt(ctx, w, h, camX, arena);
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

/** Reflections coalesce from the feet, trail their own strikes, and shed water on expiry. */
export function drawReflection(ctx:CanvasRenderingContext2D,c:Fighter,camX:number,look?:Parameters<typeof drawFighter>[5]) {
  const lifetime=c.def.kit['D>A'].lifetime??360,age=Math.max(0,lifetime-c.cloneTicks);
  const birth=Math.min(1,(age+1)/16),fade=Math.min(1,c.cloneTicks/24),x=c.x-camX,y=c.z-c.y;
  ctx.save();
  ctx.fillStyle='#8bd5cd';
  if(age<18||c.cloneTicks<24)for(let i=0;i<12;i++){
    const a=i*2.399,dist=age<18?23*(1-birth):26*(1-fade);
    ctx.fillRect(Math.round(x+Math.cos(a)*dist),Math.round(y-4-Math.abs(Math.sin(a))*dist*2),2,3);
  }
  if(c.attacking&&c.t<18){ctx.save();ctx.translate(-c.facing*7,0);ctx.globalAlpha=.17*fade;drawFighter(ctx,c,camX,true,'#8ff0e0');ctx.restore();}
  ctx.save();ctx.beginPath();
  if(c.cloneTicks<24){
    for(let row=0;row<48;row++)if((row*7)%24<c.cloneTicks)ctx.rect(x-65,y-96+row*2,130,2);
  }else ctx.rect(x-65,y-100*birth,130,104*birth);
  ctx.clip();ctx.globalAlpha=.65*fade;drawFighter(ctx,c,camX,false,undefined,look);
  ctx.globalAlpha=.20*fade;drawFighter(ctx,c,camX,true,'#8ff0e0');ctx.restore();ctx.restore();
}
