import { BELL_WINDOW, bellMove } from './bell';
import { ultimateDuration, ultimateRelease } from './ultimates';
import { BOSS_GAIT_DISTANCE, HERO_GAIT_DISTANCE, advanceBossGait } from './boss-gait-cycle';
import { itemGaitDistance } from './item-gait-cycle';
import { bossSignature, ultimateId } from './boss-ultimates';
import { EMPTY_INTENT, type Intent } from './input';
import type { Archetype, CharacterDef, Command, MoveSpec } from './characters';
import { WEAPONS, DRINK_TICKS, PICKUP_TICKS, smoothStep, type WeaponKind } from './weapons';
export type { WeaponKind } from './weapons';

// World-space: x = horizontal, z = depth (screen-down is larger z), y = height above ground.
export const Z_MIN = 350;
export const Z_MAX = 470;
export const WORLD_W = 1600;

// Snappy arcs: up fast, down fast. Launched bodies hang a little longer so juggles have time.
const GRAVITY = 0.72;
const FALL_GRAVITY = 0.5;
export const JUMP_VY = 11;

export type FighterState =
  | 'idle' | 'walk' | 'run'
  | 'jumpsquat' | 'jump' | 'jumpatk' | 'land' | 'skid'
  | 'punch1' | 'punch2' | 'finisher' | 'runatk' | 'special'
  | 'uppercut' | 'dashatk'
  | 'multihit' | 'blink' | 'counter' | 'counterstrike' | 'slam' | 'whirl' | 'charge' | 'leap'
  | 'dive' | 'sweep' | 'victory' | 'powerup' | 'ultimate'
  | 'swing' | 'throwatk' | 'pickup'
  | 'catching' | 'catchpunch' | 'throwing' | 'caught'
  | 'roll' | 'flip' | 'frozen' | 'drink' | 'airdash'
  | 'rush' | 'cast' | 'pressure'
  | 'defend'
  | 'hurt' | 'dizzy' | 'guardbreak' | 'fall' | 'lying' | 'getup';

export interface AttackSpec {
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  reach: number;
  knockdown: boolean;
  mp?: number;
  laneReach?: number; // depth-axis tolerance for attacks with a broad silhouette
  bothSides?: boolean; // hits targets behind as well as in front
  launchVy?: number;   // knockdown launch height override
  ignoreBlock?: boolean; // unblockable
  fall?: number;       // fall points added on a clean hit (default 20)
  guard?: number;      // guard points added on a block (bdefend, default 16)
  knockVx?: number;    // knockdown push velocity (default 3)
  stepPx?: number;     // attacker forward step per tick during startup+active (default 0)
  effect?: 'burn' | 'freeze'; // elemental contact (Furnace Rush sets the target on fire)
}

export interface HitParams {
  damage: number;
  fromX: number;
  knockdown: boolean;
  launchVy?: number;
  ignoreBlock?: boolean;
  fall?: number;
  guard?: number;
  knockVx?: number;
  finisher?: boolean;
  slam?: boolean;      // a thrown body meeting the ground: damage only, the fall carries on
  spike?: boolean;     // air-combo ender: drives the victim into the floor for a ground bounce
  effect?: 'burn' | 'freeze'; // elemental hit: burning knockdown, or encased in ice
}
export type HitResult = 'none' | 'counter' | 'armor' | 'blocked' | 'guardbreak' | 'hurt' | 'dizzy' | 'fall';

export const MULTI_SEG = 10; // ticks per slash in a multi-hit
export const MOVE_STATES = new Set<FighterState>([
  'dashatk', 'uppercut', 'multihit', 'blink', 'counter', 'counterstrike', 'slam', 'whirl', 'charge', 'leap',
  'dive', 'sweep', 'special', 'rush', 'cast', 'pressure',
]);
// Entering one of these always drops wake-up invincibility (it covers movement/guard, never a free attack)
const ATTACK_ENTRY = new Set<FighterState>(['ultimate', 'powerup', 'special', 'punch1', 'punch2', 'finisher', 'swing', 'throwatk', 'runatk', 'jumpatk']);

export const ATTACKS: Partial<Record<FighterState, AttackSpec>> = {
  punch1:  { startup: 3, active: 3, recovery: 8,  damage: 7,  reach: 44, knockdown: false, fall: 12, guard: 16, stepPx: 1.6 },
  punch2:  { startup: 3, active: 3, recovery: 9,  damage: 9,  reach: 54, knockdown: false, fall: 12, guard: 16, stepPx: 2.0 },
  finisher: { startup: 10, active: 6, recovery: 14, damage: 0, reach: 54, knockdown: true, launchVy: 6, knockVx: 1.5, fall: 70, guard: 60 },
  runatk:  { startup: 8, active: 12, recovery: 16, damage: 14, reach: 49, knockdown: true, knockVx: 9, fall: 70, guard: 60 },
  // A jump-in flinches a standing rival so the ground chain can follow (a run-jump still knocks down)
  jumpatk: { startup: 5, active: 8, recovery: 0,  damage: 11, reach: 45, knockdown: false, launchVy: 3.5, knockVx: 2.2, fall: 20, guard: 30 },
  special: { startup: 18, active: 6, recovery: 14, damage: 0, reach: 0, knockdown: false },
  uppercut: { startup: 5, active: 12, recovery: 0, damage: 0, reach: 40, knockdown: true, knockVx: 2, guard: 60 },
  dashatk: { startup: 4, active: 16, recovery: 10, damage: 0, reach: 47, knockdown: true, knockVx: 6, guard: 60 },
  swing:   { startup: 6, active: 5, recovery: 12, damage: 16, reach: 64, knockdown: true, stepPx: 1.0, knockVx: 4, fall: 70, guard: 60 },
  throwatk: { startup: 6, active: 2, recovery: 10, damage: 0, reach: 0, knockdown: false },
  // Grab strikes and throws: timing only (reach 0) — the grab resolver applies them to the held victim
  catchpunch: { startup: 5, active: 3, recovery: 8, damage: 0, reach: 0, knockdown: false },
  throwing:   { startup: 8, active: 4, recovery: 12, damage: 0, reach: 0, knockdown: false },
  // Move archetypes (damage/knockdown/reach get merged from the active MoveSpec)
  multihit:      { startup: 3, active: 4, recovery: 3, damage: 0, reach: 50, knockdown: false, guard: 12, knockVx: 2 },
  blink:         { startup: 12, active: 5, recovery: 10, damage: 0, reach: 60, knockdown: true, knockVx: 4, guard: 60 },
  counter:       { startup: 999, active: 0, recovery: 0, damage: 0, reach: 0, knockdown: false },
  counterstrike: { startup: 3, active: 6, recovery: 10, damage: 0, reach: 70, knockdown: true, knockVx: 5, guard: 60 },
  slam:          { startup: 14, active: 3, recovery: 16, damage: 0, reach: 0, knockdown: true, knockVx: 4, guard: 60 },
  whirl:         { startup: 4, active: 40, recovery: 8, damage: 0, reach: 62, knockdown: false, bothSides: true, guard: 10, knockVx: 3, fall: 5 },
  charge:        { startup: 30, active: 5, recovery: 14, damage: 0, reach: 80, knockdown: true, knockVx: 8, guard: 60 },
  leap:          { startup: 999, active: 0, recovery: 0, damage: 0, reach: 0, knockdown: true },
  dive:          { startup: 0, active: 999, recovery: 0, damage: 0, reach: 58, knockdown: true, knockVx: 5, guard: 60 },
  sweep:         { startup: 5, active: 5, recovery: 12, damage: 0, reach: 80, knockdown: true, ignoreBlock: true, knockVx: 3, fall: 70 },
  rush:          { startup: 10, active: 36, recovery: 16, damage: 0, reach: 46, knockdown: true, knockVx: 6, guard: 60, fall: 70, effect: 'burn' },
  cast:          { startup: 12, active: 4, recovery: 18, damage: 0, reach: 0, knockdown: false },
};

// The ATTACK chain: jab, cross, heavy, launcher. Hits 3 and 4 reuse the jab and finisher poses.
export const CHAIN_LAUNCHER = 3;
const CHAIN_FALL = 14;             // chain hits never dizzy on their own: the launcher ends the string
const CHAIN_HEAVY: Partial<AttackSpec> = { active: 4, recovery: 10, guard: 24 };
const CHAIN_LAUNCH: Partial<AttackSpec> = { startup: 8, active: 6, recovery: 18, knockdown: true, launchVy: 10.5, knockVx: 1.2, fall: 70, guard: 40, stepPx: 0.8 };
const AIR_SPIKE: Partial<AttackSpec> = { knockdown: true, launchVy: 0, knockVx: 1.5, fall: 70 };
export const AIR_CHAIN_MAX = 3;    // jump attacks per jump when each one connects; the last spikes
export const AIRDASH_TICKS = 10;
const SUPERJUMP_VY = 12.2;         // jump-cancelling a launcher chases the body up
// Combo rules: damage scales down hit by hit and a long juggle ends on its own
const COMBO_DECAY = 0.07;
const COMBO_FLOOR = 0.3;
export const COMBO_CAP = 16;       // hits in one combo before the victim drops out of reach
const TECH_LOCK = 36;              // a launched or spiked body cannot air-recover for this long
/** Damage multiplier for the next clean hit when the victim already took `hits` in this combo. */
export const comboScale = (hits: number) => Math.max(COMBO_FLOOR, 1 - COMBO_DECAY * hits);
const COMBO_STATES = new Set<FighterState>(['hurt', 'dizzy', 'guardbreak', 'fall', 'caught', 'frozen']);

const HURT_TICKS = 14;
// 0.6 s down + the full 16-tick get-up animation + 0.2 s standing protection.
// Shared by players and bots; starting an attack drops standing protection.
export const LYING_TICKS = 36;
export const GETUP_TICKS = 16;
export const INVULN_TICKS = 12;
export const DIZZY_TICKS = 56;
export const GUARDBREAK_TICKS = 18;
export const JUMPSQUAT_TICKS = 3;
export const LAND_TICKS = 3;
export const SKID_TICKS = 5;
const BUFFER_TICKS = 10;           // ticks before the end of a timed state (landing, getup...) that accept the next action
const RECOVERY_BUFFER = 24;        // recovery ticks of a normal that keep a press for when the fighter is free
const BUFFER_LIFE = RECOVERY_BUFFER + 4; // a buffered press outlives the window it was made in
const HIT_CANCEL_TICKS = 3;        // a strike that connected yields control this many ticks into its active window
const FALL_DIZZY_AT = 40;
const FALL_KO_AT = 60;
const FALL_DECAY = 0.25;
const GUARD_BREAK_AT = 40; // strict > (LF2 bdefend threshold; 16 per jab, 60 for heavies)
const GUARD_DECAY = 0.25; // LF2 decays 0.5 per time unit = 0.25 per tick at 60 Hz
const GUARD_HIT_SET = 45; // a clean hit primes the guard: the next blocked jab breaks it
// LF2 guard is a quick timed block, not a shield you hold: a GUARD tap raises it for ~0.4 s (LF2's
// 13 time units), and every hit it blocks restarts that window so a whole combo can be stopped.
export const DEFEND_TICKS = 24;
const DEFEND_CANCEL = 10;          // after this long, attack / jump / run step straight out of the guard
const GUARD_BUFFER = 6;            // a tap this close before you are free to act still raises the guard
const BOUNCE_VY = -5.2;
const BOUNCE_VX = 6;

// LF2 catch: walk or run into a dizzy enemy to hold it; attack strikes, jump throws (the stick picks the side)
export const GRAB_REACH = 40;      // forward distance at which a walking fighter catches
export const GRAB_LANE = 16;       // depth tolerance for a catch
export const GRAB_DIST = 40;       // the held victim stands this far in front of the catcher
export const GRAB_HOLD = 100;      // ticks the hold lasts without a throw
export const GRAB_MAX_HITS = 3;    // the third grab strike knocks the victim down
export const GRAB_MASH_TICKS = 5;  // each struggle press by the victim shortens the hold
export const THROW_VX = 8.5;      // flat, fast arc: ~175 px from the overhead release
export const THROW_VY = 4;
export const THROW_BODY_DAMAGE = 10; // a thrown body crashing into another enemy
export const HARPOON_TICKS = 120;  // a line that never comes back is let go after this long
const REEL_TICKS = 90;             // a hooked rival nobody hauls in shakes loose after this long

// LF2 movement: run + guard rolls, jump while tumbling recovers, a falling body takes a few more hits
export const ROLL_TICKS = 20;
const ROLL_INVULN = 14;            // the tail of a roll can be punished
export const FLIP_MIN_T = 6;       // a knockdown flies a moment before it can be recovered
export const JUGGLE_MAX = 6;       // extra hits a falling body takes before it becomes untouchable
const JUGGLE_SCALE = 0.85;         // juggle hits deal a little less (on top of combo scaling)
// LF2 resources: part of every hit regenerates (the dark-red bar); MP refills faster the more you are hurt
const RECOVERABLE = 0.35;
const HP_REGEN = 0.02;             // per tick, up to the recoverable cap
const HP_REGEN_DELAY = 90;         // ticks after taking damage before it starts
const MP_REGEN_FLOOR = 0.35;       // share of the character's MP regen at full health (all of it near death)
const MP_PER_DAMAGE = 0.2;         // MP earned per point of damage dealt...
const MP_PER_HIT_CAP = 3;          // ...at most this much per hit
// Elements
export const BURN_TICKS = 90;
export const FREEZE_TICKS = 100;
const FREEZE_MASH_TICKS = 6;       // each struggle tap cracks the ice this much sooner
// Skill chains: tap attack during a projectile's recovery to fire again, during a multi-hit to extend it
export const CHAIN_SHOTS = 2;
export const EXTRA_HITS = 3;
export const EXTRA_HIT_MP = 5;
// Moves that also work in the air (the rest need footing)
const AIR_MOVES = new Set<Archetype>(['projectile', 'volley', 'homing', 'dash_slash', 'uppercut', 'multi_hit', 'flurry', 'blink_strike', 'dive_kick', 'leap_slam']);
const SHOTS = new Set<Archetype>(['projectile', 'volley', 'homing']);
// Moves that travel through a crowd strike every rival they pass, each once (LF2's per-victim rest);
// punches and swings spend themselves on the first moment of contact (everyone touched then is hit)
const SWEEPS = new Set<FighterState>(['dashatk', 'rush', 'dive', 'whirl', 'multihit', 'runatk', 'charge', 'uppercut']);


export class Fighter {
  x: number;
  z: number;
  y = 0;
  vx = 0;
  vz = 0;
  vy = 0;
  gaitPhase = 0;
  facing: 1 | -1;
  hp = 100;
  maxHp = 100;
  mp = 60;
  maxMp = 100;
  ultimateCharge = 0;
  ultimateAge = -1;
  ultimateX = 0;
  ultimateZ = 400;
  ultimateFacing: 1 | -1 = 1;
  ultimateResolvedAge = -1;
  ultimateVictims = new Set<Fighter>();
  slowTicks = 0;
  prisonTicks = 0;
  powerTicks = 0;
  get powered() { return this.powerTicks > 0; }
  earnUltimate(damage: number) { if (!this.isUltimate && this.alive && !this.cloneOf) this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.max(0, damage) * .6); }
  /** Damage this fighter dealt: ultimate charge plus a little MP (LF2 fighters refill mostly by waiting). */
  creditDamage(damage: number) {
    this.earnUltimate(damage);
    if (damage > 0 && this.alive && !this.isUltimate && !this.cloneOf) this.mp = Math.min(this.maxMp, this.mp + Math.min(MP_PER_HIT_CAP, damage * MP_PER_DAMAGE));
  }
  get isUltimate() { return this.ultimateAge >= 0 || this.state === 'powerup' || this.powered || !!this.activeMove?.ultimate; }
  get ultimateReady() { return !this.isUltimate && this.alive && this.ultimateCharge >= 100 && this.mp >= 80; }
  state: FighterState = 'idle';
  t = 0; // ticks in current state
  freeze = 0; // hitstop
  hitRegistered = false;
  hitVictims = new Set<Fighter>(); // rivals the current swing (or sweep window) already struck
  private comboFacing: -1 | 0 | 1 = 0;
  private actionBuffer: { intent: Intent; life: number } | null = null;
  private airAttackQueued = false; // ATTACK pressed during the jump crouch
  comboQueued = false; // one follow-up tap; consumed on the next attack or cleared by interruption
  usedAirAttack = false;
  wantsBlast = false; // set during special active frames; game spawns projectile
  wantsThrow = false; // set during throwatk; game spawns the flying bottle
  wantsBlink = false; // blink_strike: game teleports us behind the opponent this tick
  wantsSlam = false;  // ground/leap slam: game applies the radius hit this tick
  // Catch / throw (resolved in grab.ts, which knows the other fighters)
  grabbed: Fighter | null = null;   // catcher: the victim being held
  grabbedBy: Fighter | null = null; // victim: who holds it
  grabTicks = 0;                    // catcher: hold time left
  grabHits = 0;                     // catcher: strikes landed during this hold
  throwDir: 1 | -1 = 1;             // catcher: direction chosen for the throw
  mash = 0;                         // victim: struggle presses since the resolver last looked
  struggleX: -1 | 0 | 1 = 0;        // victim: last stick direction, so a flick counts once
  wantsGrabHit = false;             // catcher: a grab strike lands this tick
  wantsRelease = false;             // catcher: the throw lets go this tick
  thrownBy: Fighter | null = null;  // airborne thrown body: its thrower (the body hurts enemies)
  throwDamage = 0;                  // thrown body: damage taken when it hits the ground
  wantsThrowLand = false;           // thrown body: first ground contact this tick
  throwHits = new Set<Fighter>();   // thrown body: enemies it already crashed into
  weapon: WeaponKind | null = null;
  weaponHp = 0;                     // durability left on the held weapon
  weaponUses = 1;                   // drink: share still in the bottle (0..1)
  thrownKind: WeaponKind | null = null; // the item that left the hand during this throw
  // Command move in progress
  activeMove: MoveSpec | null = null;
  moveCmd: Command | null = null;
  segIndex = 0;      // multi_hit: which slash; fall: phase (0 flying, 1 bounced, 2 KO-collapse)
  armored = false;   // armored_charge wind-up: hits deal damage but don't interrupt
  hidden = false;    // blink_strike: not drawn while phased out
  // LF2 rhythm counters
  fallPts = 0;       // accumulated fall points: > 40 dizzy, > 60 knockdown
  bellTicks = 0;
  bellCast = 0;
  private guardFresh = false;
  guardPts = 0;      // accumulated guard points: > 60 guard break
  invuln = 0;        // wake-up invincibility ticks
  guardBuffer = 0;   // ticks a GUARD tap waits for the fighter to be free to raise its guard
  private defendHeld = false; // last tick's GUARD button, so held-only intents still show the press
  finisherOppositeReady = false;
  finisherReady = false; // game sets it: the opponent is dizzy / guard-broken and in reach
  dashing = false;   // run-jump: the next jump attack carries the dash bonus
  chainStep = 0;     // ATTACK chain position: 0 jab, 1 cross, 2 heavy, 3 launcher
  airChain = 0;      // jump attacks started this jump
  airDashed = false; // one air dash per jump
  private airHop = false; // an air attack that connects stalls the fall once
  comboHits = 0;     // victim: clean hits taken in the current combo
  comboDmg = 0;      // victim: damage taken in it
  techLock = 0;      // victim: ticks before an air recovery is allowed
  groundBounce = false; // victim: spiked, bounces back up once
  wallBounced = false;  // victim: already bounced off the stage edge in this tumble
  pendingVx = 0;     // jump velocity applied when the jumpsquat ends
  pendingVy = 0;
  bigLaunch = false; // launched by a >= 9 vy hit: higher bounce
  hitSeq = 0;
  hit: { n: number; k: number; x: number; y: number } | null = null; // last hit record (presentation)
  hpCap = 100;       // recoverable ceiling (the dark-red bar): hp regenerates up to it
  regenDelay = 0;
  juggle = 0;        // hits taken during the current airborne tumble
  burnTicks = 0;
  airMove = false;   // the current move or throw started in the air
  chain = 0;         // extra projectiles fired during this cast
  extraHits = 0;     // strikes added to this multi-hit
  spinExtra = 0;     // cyclone: ticks of spin added by holding attack
  wantsTrail = false;  // fire rush: drop a burning patch here this tick (skills.ts)
  wantsGeyser = false; // frost geyser: pick the eruption point this tick (skills.ts)
  wantsPressure = false;
  pressureX = 0; pressureZ = 0; pressureFacing: 1 | -1 = 1;
  wantsMirror = false; // tide mirror: spawn the clones this tick (the game / match)
  // Harpoon Line (projectiles.ts flies the harpoon and hauls the line; segIndex 1 = hauling, >= 2 = back since that tick)
  lineOut = false;                   // thrower: the harpoon is out on its line
  reelTarget: Fighter | null = null; // thrower: the hooked rival being dragged in
  reeledBy: Fighter | null = null;   // hooked rival: whose line holds it
  cloneOf: Fighter | null = null; // a mirror clone copies this fighter's moves
  cloneTicks = 0;
  damageScale = 1;   // clones hit for half
  wraith = false;    // stage mode: a spectre risen from the tide (drawn in sea-glass green)
  name: string;
  color: string;
  def: CharacterDef;

  constructor(
    name: string, def: CharacterDef, x: number, z: number, facing: 1 | -1, color?: string,
  ) {
    this.name = name;
    this.def = def;
    this.color = color ?? def.color;
    this.maxHp = def.maxHp;
    this.hp = def.maxHp;
    this.hpCap = def.maxHp;
    this.x = x;
    this.z = z;
    this.facing = facing;
  }

  get alive(): boolean {
    return this.hp > 0;
  }

  get invulnerable(): boolean {
    if (this.state === 'blink' && this.t < (this.activeMove?.invulnTicks ?? 12)) return true;
    if ((this.state === 'roll' && this.t < ROLL_INVULN) || this.state === 'flip') return true;
    return this.state === 'lying' || this.state === 'getup' || this.invuln > 0;
  }

  /** A falling body takes a few more hits before it lands (thrown bodies and KO collapses do not). */
  get juggleable(): boolean {
    return this.state === 'fall' && this.segIndex !== 2 && !this.thrownBy && this.y > 2 && this.juggle < JUGGLE_MAX && this.comboHits < COMBO_CAP;
  }

  /** Whether any attack can land right now (projectiles, ultimates, items and thrown bodies ask this). */
  get hittable(): boolean {
    if (!this.alive || this.invulnerable) return false;
    return this.state === 'fall' ? this.juggleable : true;
  }

  /** Jump while tumbling after a knockdown: land on your feet instead of the floor. */
  get canFlip(): boolean {
    return this.state === 'fall' && this.segIndex === 0 && this.t >= FLIP_MIN_T && this.y > 8 && this.alive && !this.thrownBy && this.techLock === 0;
  }

  /** The 4th chain hit: the finisher pose as a launcher (a true finisher needs a dizzy target). */
  get launching(): boolean { return this.state === 'finisher' && this.chainStep === CHAIN_LAUNCHER; }
  get walkSpeed(): number { return this.def.walkSpeed; }
  get runSpeed(): number { return this.def.runSpeed; }

  get heavyCarry(): boolean { return !!this.weapon && WEAPONS[this.weapon].cls === 'heavy'; }

  /** LF2: MP recovers slowly at full health and faster the closer you are to losing. */
  get mpRegenScale(): number { return MP_REGEN_FLOOR + (1 - MP_REGEN_FLOOR) * (1 - Math.max(0, this.hp) / this.maxHp); }

  /** Strikes in the current multi-hit, including the ones added by holding attack. */
  get moveHits(): number { return (this.activeMove?.hits ?? 3) + this.extraHits; }

  /** Tick within the current animation segment (multi-hit restarts per slash). */
  get segLen(): number {
    return this.activeMove?.segTicks ?? MULTI_SEG;
  }

  get animT(): number {
    return this.state === 'multihit' ? this.t % this.segLen : this.t;
  }

  /** Frame data for a state, with this character's overrides applied. */
  getSpec(state: FighterState): AttackSpec | undefined {
    if(state==='pressure' && this.activeMove){
      const m=this.activeMove;
      return {startup:m.delay??24,active:m.archetype==='backpressure'?8:m.ticks??12,recovery:24,damage:0,reach:0,knockdown:false};
    }
    if(state==='counterstrike' && this.activeMove?.archetype==='ironclad_reversal')return {startup:6,active:1,recovery:24,damage:0,reach:0,knockdown:true};
    const base = ATTACKS[state];
    if (!base) return undefined;
    const over = this.def.attackOverrides?.[state];
    let spec = over ? { ...base, ...over } : base;
    // A knife is a quick short slash; heavy objects take a big heave to throw
    if (state === 'swing' && this.weapon === 'knife') spec = { ...spec, startup: 3, active: 4, recovery: 8, reach: 50, knockdown: false, fall: 25, guard: 20, knockVx: 2, stepPx: 1.4 };
    const thrown = this.thrownKind ?? this.weapon;
    if (state === 'throwatk' && thrown && WEAPONS[thrown].cls === 'heavy') spec = { ...spec, startup: 10, recovery: 14 };
    if (state === this.state) {
      if (state === 'punch1' || state === 'punch2') spec = { ...spec, fall: Math.min(spec.fall ?? 20, CHAIN_FALL) };
      if (state === 'punch1' && this.chainStep === 2) spec = { ...spec, ...CHAIN_HEAVY, reach: spec.reach + 6, stepPx: (spec.stepPx ?? 1) + 0.4 };
      if (state === 'finisher' && this.chainStep === CHAIN_LAUNCHER) spec = { ...spec, ...CHAIN_LAUNCH };
      if (state === 'jumpatk') {
        if (this.dashing) spec = { ...spec, knockdown: true, launchVy: 3, knockVx: 7, fall: 70 };
        else if (this.airChain >= AIR_CHAIN_MAX) spec = { ...spec, ...AIR_SPIKE };
      }
    }
    const m = this.activeMove;
    if (m && MOVE_STATES.has(state) && state === this.state) {
      spec = { ...spec, damage: m.damage, knockdown: m.knockdown ?? spec.knockdown };
      if (m.knockVx !== undefined) spec.knockVx = m.knockVx;
      if (m.fall !== undefined) spec.fall = m.fall;
      if (m.guard !== undefined) spec.guard = m.guard;
      if (m.launchVy) spec.launchVy = m.launchVy;
      if (state === 'multihit') {
        // Only the final hit of a multi-hit knocks down (and launches, for a flurry);
        // the interim slashes add almost no fall points so the victim stays up for the last one
        const last = this.segIndex >= this.moveHits - 1;
        spec = { ...spec, knockdown: last && (m.finisherKnockdown ?? m.knockdown ?? true) };
        if (!last) { spec.launchVy = undefined; spec.fall = 5; }
        const seg = this.segLen;
        if (seg < MULTI_SEG) spec = { ...spec, startup: 3, active: Math.max(2, seg - 5), recovery: 2 };
      }
      if (state === 'dashatk') spec = { ...spec, active: m.ticks ?? 16, bothSides: !!m.passThrough };
      if (state === 'whirl') {
        spec = { ...spec, active: (m.ticks ?? 40) + this.spinExtra };
        // A cyclone ends in a launching gust
        const last = spec.startup + spec.active - (m.hitInterval ?? 10);
        if (m.archetype === 'cyclone' && this.t >= last) spec = { ...spec, knockdown: true, launchVy: 8, knockVx: 4, fall: 70 };
      }
      if (state === 'rush') spec = { ...spec, active: m.ticks ?? 36 };
      if (state === 'charge') spec = { ...spec, startup: m.chargeTicks ?? 30 };
      if (state === 'slam') spec = { ...spec, recovery: 16 + (m.selfStunTicks ?? 0) };
    }
    return spec;
  }

  get attacking(): AttackSpec | undefined {
    return this.getSpec(this.state);
  }

  /** A sweeping move keeps its blade out after a hit, for the next rival in its path. */
  get sweeping(): boolean { return SWEEPS.has(this.state); }

  get inActiveFrames(): boolean {
    if(this.state==='counterstrike' && this.activeMove?.archetype==='ironclad_reversal')return false;
    if (this.state === 'pressure') return false; // Pressure hazards own contact.
    if (this.state === 'special') return false; // The projectile owns contact; never add a melee hit.
    const a = this.attacking;
    if (!a || (this.state === 'multihit' && this.segIndex >= this.moveHits)) return false;
    const spent = this.hitRegistered && !this.sweeping;
    if (this.state === 'dive') return this.vy < 0 && this.y > 0 && !spent;
    const t = this.animT;
    return t >= a.startup && t < a.startup + a.active && !spent;
  }

  /** A protected target never spends the swing; it can connect later in the same active window. */
  canStrike(target: Fighter): boolean {
    return target.hittable && this.inActiveFrames && !this.hitVictims.has(target);
  }

  private setState(s: FighterState) {
    if((s==='walk'||s==='run')&&this.state!=='walk'&&this.state!=='run')this.gaitPhase=0;
    this.guardFresh = s === 'defend';
    this.state = s;
    if (s !== 'pickup') this.pickupInput = null;
    this.t = 0;
    this.hitRegistered = false;
    this.hitVictims.clear();
    this.comboQueued = false;
    this.comboFacing = 0;
    if (ATTACK_ENTRY.has(s) || MOVE_STATES.has(s) || ['hurt', 'dizzy', 'guardbreak', 'fall', 'caught', 'frozen', 'victory'].includes(s)) this.actionBuffer = null;
    this.wantsBlast = false;
    this.wantsThrow = false;
    this.wantsBlink = false;
    this.wantsSlam = false;
    this.wantsGrabHit = false;
    this.wantsRelease = false;
    this.wantsTrail = false;
    this.wantsGeyser = false;
    this.wantsMirror = false;
    this.wantsPressure = false;
    if (s !== 'special') this.lineOut = false; // interrupted: the line goes slack (projectiles.ts lets go of the catch)
    this.spinExtra = 0;
    this.armored = false;
    this.hidden = false;
    this.airMove = false; // re-armed by startMove / an air throw right after entering
    this.chain = 0;
    this.extraHits = 0;
    if (s !== 'fall') { this.juggle = 0; this.groundBounce = false; this.wallBounced = false; }
    if (s !== 'punch1' && s !== 'punch2' && s !== 'finisher') this.chainStep = 0;
    if (s !== 'jump' && s !== 'jumpsquat') this.airAttackQueued = false;
    this.airHop = false;
    if (s !== 'fall' && s !== 'lying') this.burnTicks = 0; // standing up (or a flip) puts the fire out
    if (s === 'throwatk') this.thrownKind = null;
    if (!MOVE_STATES.has(s)) { this.activeMove = null; this.moveCmd = null; this.segIndex = 0; }
    if (s === 'lying') { this.fallPts = 0; this.guardPts = 0; }
    // A run-jump that gets hit in the air must not carry the dash bonus to the next standing jump attack
    if (!(s === 'jumpsquat' || s === 'jump' || s === 'jumpatk')) this.dashing = false;
    if (ATTACK_ENTRY.has(s) || MOVE_STATES.has(s)) this.invuln = 0;
    if (s === 'punch1' || s === 'punch2' || s === 'finisher' || s === 'swing' || s === 'runatk') this.vz = 0;
  }

  /** Winner's pose after a KO: holds until the round resets. */
  celebrate() {
    if (this.state !== 'victory') { this.setState('victory'); this.vx = 0; this.vz = 0; }
  }

  /**
   * Called by the game when this fighter picks up a loose item: it steps onto the item's spot (a
   * running pickup slides in) and scoops it up.
   */
  grab(kind: WeaponKind, durability = WEAPONS[kind].durability, uses = 1, at?: { x: number; z: number }) {
    const carry = this.state === 'run' ? this.vx * 0.5 : 0;
    this.weapon = kind;
    this.weaponHp = durability;
    this.weaponUses = uses;
    this.setState('pickup');
    this.pickupStartX = this.x; this.pickupStartZ = this.z;
    this.pickupDrift = carry * 2;
    this.pickupInput = null;
    this.pickupX = at?.x ?? this.x; this.pickupZ = at?.z ?? this.z;
    if (Math.abs(this.pickupX - this.x) > 8) this.facing = this.pickupX > this.x ? 1 : -1;
    this.vx = carry; this.vz = 0;
  }
  pickupX = 0;       // where the item being picked up lay
  pickupZ = 0;
  private pickupStartX = 0;
  private pickupStartZ = 0;
  private pickupDrift = 0;
  private pickupInput: Intent | null = null;

  /** Restore HP (milk): it also lifts the recoverable cap. */
  heal(amount: number) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.hpCap = Math.max(this.hp, Math.min(this.maxHp, this.hpCap + amount));
  }

  /** Walked into a dizzy enemy (grab.ts found the pair): hold it. */
  startCatch(victim: Fighter) {
    this.grabbed = victim;
    this.grabTicks = GRAB_HOLD;
    this.grabHits = 0;
    this.vx = 0; this.vz = 0;
    this.setState('catching');
    victim.grabbedBy = this;
    victim.fallPts = 0;
    victim.vx = 0; victim.vz = 0; victim.vy = 0;
    victim.setState('caught');
  }

  /** Harpoon Line struck `victim` cleanly: it is hooked and hauled in on the line, then caught. */
  hook(victim: Fighter) {
    this.reelTarget = victim;
    this.segIndex = 1;
    victim.reeledBy = this;
    victim.vx = 0; victim.vz = 0; victim.vy = 0; victim.y = 0;
    victim.fallPts = 0;
    victim.setState('caught');
  }

  /** The line lets go of whatever it held: the thrower was interrupted or the rival was knocked away. */
  unhook() {
    const v = this.reelTarget;
    this.reelTarget = null;
    if (this.state === 'special' && this.segIndex === 1) this.segIndex = 0;
    if (v && v.reeledBy === this) {
      v.reeledBy = null;
      if (v.state === 'caught' && !v.grabbedBy) { v.setState('hurt'); v.vx = 0; }
    }
  }

  /** The hold ends without a throw: timeout, a struggle, or the catcher was interrupted. */
  endCatch() {
    this.grabbed = null;
    this.grabTicks = 0;
    if (this.state === 'catching') this.setState('idle');
  }

  /** A held victim is let go: it staggers away from `fromX`. */
  breakFree(fromX: number) {
    this.grabbedBy = null;
    if (this.state !== 'caught') return;
    this.y = 0;
    this.fallPts = 0;
    this.setState('hurt');
    this.vx = (this.x >= fromX ? 1 : -1) * 2;
  }

  /** The throw's release frame: the victim flies the chosen way and takes `damage` when it lands. */
  throwVictim(victim: Fighter, damage: number) {
    const dir = this.throwDir;
    this.facing = dir;
    this.grabbed = null;
    this.grabTicks = 0;
    victim.grabbedBy = null;
    victim.x = Math.max(30, Math.min(WORLD_W - 30, this.x + dir * 18));
    victim.z = this.z;
    victim.facing = -dir as 1 | -1;
    victim.setState('fall');
    victim.segIndex = 0;
    victim.bigLaunch = false;
    victim.fallPts = 0;
    victim.vx = dir * THROW_VX;
    victim.vy = THROW_VY;
    victim.y = Math.max(victim.y, 30);
    victim.thrownBy = this;
    victim.throwDamage = damage;
    victim.throwHits.clear();
  }

  update(intent: Intent) {
    const gaitX=this.x,gaitZ=this.z;
    if(this.slowTicks>0)this.slowTicks--;
    if(this.ultimateAge>=0){
      this.ultimateAge++;
      if(!this.alive || this.ultimateAge>=ultimateDuration(ultimateId(this.def)))this.ultimateAge=-1;
    }
    if(this.prisonTicks>0){
      this.prisonTicks--;
      if(!this.alive||['fall','lying','getup'].includes(this.state))this.prisonTicks=0;
      else {intent=EMPTY_INTENT;this.vx=this.vz=0;}
    }
    // A GUARD press raises the timed block as soon as the fighter is free (it waits out hitstop)
    if (intent.guard || (intent.defend && !this.defendHeld)) this.guardBuffer = GUARD_BUFFER;
    this.defendHeld = intent.defend;
    // Keep early taps and taps during hitstop. One queued follow-up prevents rapid
    // mashing from committing the fighter to several attacks after the player stops.
    if (intent.attack && !intent.command && !intent.projectile && !intent.ultimate && (this.state === 'punch1' || this.state === 'punch2' || this.state === 'finisher')) {
      this.comboQueued = true;
      this.comboFacing = intent.moveX;
    }
    // Keep one next action throughout short attacks, including startup and hitstop.
    // New presses replace it; damage and starting the next move consume it.
    if (this.alive && this.bufferWindow() && ((!['punch1', 'punch2', 'finisher'].includes(this.state) && intent.attack) || intent.jump || intent.command || intent.projectile || intent.ultimate))
      this.actionBuffer = { intent: { ...intent }, life: BUFFER_LIFE };
    if (this.freeze > 0) {
      this.freeze--;
      return;
    }
    // Replay edges only; movement and held buttons remain live. This lets a queued
    // skill use the first legal cancel frame without repeating an already-spent press.
    if (this.actionBuffer) {
      const q = this.actionBuffer.intent;
      intent = { ...intent, attack: q.attack, jump: q.jump, command: q.command,
        projectile: q.projectile, ultimate: q.ultimate };
    }
    this.t++;
    if (this.bellTicks > 0) this.bellTicks--;
    if (this.bellCast > 0) this.bellCast--;
    if (this.techLock > 0) this.techLock--;
    if (!COMBO_STATES.has(this.state)) { this.comboHits = 0; this.comboDmg = 0; }
    if (!this.alive) this.bellTicks = this.bellCast = this.powerTicks = 0;
    if (this.powerTicks > 0) this.powerTicks--;
    // One minute of active survival, accelerated by damage received. No charge during an ultimate.
    if (this.alive && !this.isUltimate) this.ultimateCharge = Math.min(100, this.ultimateCharge + 100 / 3600);
    this.mp = Math.min(this.maxMp, this.mp + this.def.mpRegen * this.mpRegenScale);
    if (this.alive) {
      if (this.regenDelay > 0) this.regenDelay--;
      else if (this.hp < this.hpCap) this.hp = Math.min(this.hpCap, this.hp + HP_REGEN);
    }
    if (this.burnTicks > 0) {
      // Fire hurts while the victim is down; getting up (or a recovery flip) puts it out
      this.burnTicks--;
      if (this.state !== 'fall' && this.state !== 'lying') this.burnTicks = 0;
      else if (this.alive && this.burnTicks % 15 === 0) this.hurt(1);
    }
    this.fallPts = Math.max(0, this.fallPts - FALL_DECAY);
    this.guardPts = Math.max(0, this.guardPts - GUARD_DECAY);
    if (this.invuln > 0) this.invuln--;
    this.wantsBlast = false;
    this.wantsThrow = false;
    this.wantsBlink = false;
    this.wantsSlam = false;
    this.wantsGrabHit = false;
    this.wantsRelease = false;
    this.wantsTrail = false;
    this.wantsGeyser = false;
    this.wantsMirror = false;
    this.wantsPressure = false;

    const actionState = this.state, actionTick = this.t;
    switch (this.state) {
      case 'ultimate':
        this.vx = this.vz = 0;
        if(this.t>=(bossSignature(this)?.recover??(this.def.id==='ronin'?54:this.def.id==='isana'?64:60)))this.setState('idle');
        break;
      case 'powerup':
        this.vx = this.vz = 0;
        this.armored = true;
        if (this.t >= ultimateRelease(this.def.id)) { this.setState('idle'); this.powerTicks = 720; }
        break;
      case 'idle':
      case 'walk':
        this.groundControl(intent);
        break;

      case 'run': {
        if (intent.moveX === -this.facing) {
          this.vx = this.vz = 0;
          this.setState('idle');
          this.groundControl(intent);
          break;
        }
        if (this.tryCommand(intent)) break;
        if (intent.walkOnly) { this.setState('walk'); this.groundControl(intent); break; }
        // Keep running while the direction is held; z steering allowed.
        const dir = this.facing;
        // Run + guard: an LF2 roll that slips through attacks
        if (this.takeGuard()) { this.setState('roll'); this.vx = this.runSpeed * dir * 1.25; this.vz = 0; break; }
        if (intent.attack) {
          const cls = this.weapon ? WEAPONS[this.weapon].cls : null;
          this.setState(cls === 'light' || cls === 'thrown' ? 'throwatk' : 'runatk'); // run + attack throws what you hold
          break;
        }
        if (intent.jump) { this.dashing = true; this.startJump(this.runSpeed * dir * 1.6, 7); break; }
        if (intent.moveX === 0) {
          this.setState('skid');
          this.vx *= 0.18;
          this.vz = 0;
          if (intent.moveZ) this.groundControl(intent);
          break;
        }
        // A short ramp out of the first stride, so a dash reads as a push-off rather than a snap
        this.vx = this.runSpeed * dir * Math.min(1, 0.72 + this.t * 0.07);
        this.vz = intent.moveZ * this.def.walkSpeedZ * 0.55;
        this.applyVelocity();
        break;
      }

      case 'roll':
        // Momentum bleeds off over the roll; the last few ticks are vulnerable
        this.x += this.vx;
        this.vx *= 0.93;
        this.clampPosition();
        if (this.t >= ROLL_TICKS) { this.vx = 0; this.setState('idle'); }
        break;

      case 'skid': {
        if (this.wantsAction(intent)) {
          this.vx = 0;
          this.setState('idle');
          this.groundControl(intent);
          break;
        }
        // A brief braking pose on release.
        this.x += this.vx;
        this.vx *= 0.45;
        this.vz = 0;
        this.clampPosition();
        if (this.t >= SKID_TICKS) { this.vx = 0; this.setState('idle'); }
        break;
      }

      case 'defend':
        // Block push-back slides out under friction
        if (this.vx !== 0) { this.x += this.vx; this.decelX(0.3); this.clampPosition(); }
        this.vz = 0;
        if (this.tryCommand(intent)) break;
        // Tapping again re-raises it; otherwise it drops on its own (a blocked hit restarts the timer)
        if (this.t >= 6 && this.takeGuard()) this.t = 0;
        if (this.t >= DEFEND_TICKS) { this.setState('idle'); break; }
        if ((this.t >= DEFEND_CANCEL || this.bellTicks > 0) && (intent.attack || intent.jump || intent.runX !== 0 || this.actionBuffer)) { this.setState('idle'); this.groundControl(intent); }
        break;

      case 'jumpsquat':
        // Grounded crouch before take-off; the jump velocity is applied when it ends
        if (intent.attack) this.airAttackQueued = true;
        if (this.t >= JUMPSQUAT_TICKS) {
          this.vy = this.pendingVy;
          this.vx = this.pendingVx;
          this.usedAirAttack = false;
          this.airChain = 0; this.airDashed = false;
          this.setState('jump');
        }
        break;

      case 'jump': {
        this.airSteer(intent);
        this.airDrift(intent);
        this.airPhysics();
        if (this.tryCommand(intent)) break;
        if ((intent.attack || this.airAttackQueued) && !this.usedAirAttack) {
          this.airAttackQueued = false;
          this.aim(intent.moveX);
          this.usedAirAttack = true;
          // A light weapon or a bottle in hand is thrown from the air instead
          const cls = this.weapon ? WEAPONS[this.weapon].cls : null;
          if (cls === 'light' || cls === 'thrown') { this.setState('throwatk'); this.airMove = true; }
          else { this.setState('jumpatk'); this.airChain = 1; }
          break;
        }
        // Jump again in the air: a quick dash toward the stick
        if (intent.jump && !this.airDashed && this.y > 6 && !this.weapon) { this.startAirDash(intent.moveX || this.facing); break; }
        if (this.y <= 0 && this.vy <= 0) this.land();
        break;
      }

      case 'jumpatk': {
        // Pose is held until landing. A connected air attack stalls the fall once and can be
        // cancelled into the next air attack, an air dash or an air skill.
        this.airSteer(intent);
        this.airDrift(intent);
        this.airPhysics();
        if (this.hitRegistered && !this.airHop) { this.airHop = true; this.vy = Math.max(this.vy, 3.2); }
        const ja = this.attacking!;
        if (this.hitRegistered && this.t >= ja.startup + 2) {
          if (this.tryCommand(intent)) break;
          if (intent.attack && this.airChain < AIR_CHAIN_MAX) {
            const next = this.airChain + 1;
            this.aim(intent.moveX);
            this.setState('jumpatk'); this.airChain = next;
            break;
          }
          if (intent.jump && !this.airDashed) { this.startAirDash(intent.moveX || this.facing); break; }
        }
        if (this.y <= 0 && this.vy <= 0) this.land();
        break;
      }

      case 'airdash': {
        // A flat burst that bleeds off; attack cuts it into an air attack (a fresh one, or the
        // next link of an air chain that was connecting)
        this.x += this.vx;
        this.vx *= 0.88;
        this.vy = 0;
        this.clampPosition();
        if (this.t >= 3 && intent.attack && (!this.usedAirAttack || (this.airChain > 0 && this.airChain < AIR_CHAIN_MAX))) {
          const next = this.airChain + 1;
          this.usedAirAttack = true;
          this.aim(intent.moveX);
          this.setState('jumpatk'); this.airChain = next;
          break;
        }
        if (this.t >= AIRDASH_TICKS) this.setState('jump');
        break;
      }

      case 'land':
        if (this.tryCommand(intent)) break;
        if (this.takeGuard()) { this.setState('defend'); break; }
        if (intent.jump) { this.startJump(intent.moveX * this.walkSpeed * 1.9); break; }
        if (this.t >= LAND_TICKS) this.setState('idle');
        break;

      case 'punch1':
      case 'punch2':
      case 'finisher': {
        const a = this.attacking!;
        const finisher = this.state === 'finisher';
        const launcher = this.launching;
        // Any landed hit cancels into a skill; a true finisher stays committed
        if ((!finisher || (launcher && this.hitRegistered)) && this.t >= a.startup && this.tryCommand(intent)) break;
        // ...or into a jump: off a launcher it is a high jump that chases the body up
        if (this.hitRegistered && this.t >= a.startup && intent.jump && !this.weapon && (!finisher || launcher)) {
          if (launcher) this.superJump();
          else this.startJump(intent.moveX * this.walkSpeed * 1.9);
          break;
        }
        this.attackStep(a);
        // A connected strike links as soon as its active window closes; a whiff waits half its
        // recovery. A finisher or launcher plays out its full recovery.
        // A finisher that connected ends the string: a press starts a new one almost at once.
        const hitDone = a.startup + Math.min(a.active, HIT_CANCEL_TICKS);
        const linkAt = this.hitRegistered ? hitDone : a.startup + a.active + (finisher ? a.recovery : Math.ceil(a.recovery / 2));
        if (this.comboQueued && this.t >= linkAt) {
          this.aim(this.comboFacing || intent.moveX);
          const step = finisher ? 0 : (this.state === 'punch2' ? Math.max(1, this.chainStep) : this.chainStep) + 1;
          const next = !finisher && this.finisherReady ? 'finisher' : step === CHAIN_LAUNCHER ? 'finisher' : step === 1 ? 'punch2' : 'punch1';
          this.setState(next);
          this.chainStep = next === 'finisher' && this.finisherReady ? 0 : step;
        } else if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        else if (finisher && this.hitRegistered && this.t >= hitDone && this.wantsAction(intent)) {
          // The string is over: any input (walk included) takes over from the recovery
          this.setState('idle'); this.groundControl(intent);
        } else if (!this.comboQueued && this.t >= (this.hitRegistered ? hitDone : a.startup + a.active + (finisher ? a.recovery : Math.ceil(a.recovery * 0.6)))
          && (intent.runX !== 0 || this.guardBuffer > 0 || intent.moveX === -this.facing)) {
          // Mid-string: the tail of a strike melts into a dash, a guard or a step back (holding
          // forward while mashing keeps the string going instead)
          this.setState('idle'); this.groundControl(intent);
        }
        break;
      }

      case 'swing': {
        const a = this.attacking!;
        this.attackStep(a);
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        else if (this.hitCancel(a, intent)) break;
        break;
      }

      case 'runatk': {
        const a = this.attacking!;
        if (this.t >= a.startup && this.tryCommand(intent)) break;
        // Lunge: a burst two ticks before the blade comes out, bleeding off 0.5/tick (~105 px)
        if (this.t === a.startup - 2) this.vx = 10 * this.facing;
        this.x += this.vx;
        this.decelX(0.5);
        this.clampPosition();
        if (this.t >= a.startup + a.active + a.recovery) { this.vx = 0; this.setState('idle'); }
        else this.hitCancel(a, intent);
        break;
      }

      case 'special': {
        const a = this.getSpec('special')!;
        const vm = this.activeMove;
        if (vm?.archetype === 'harpoon') {
          // The harpoon leaves the hand at the end of the wind-up; the pose holds the line until it comes back
          // (a hooked rival arriving starts a catch instead), then the recovery plays out
          this.vx = 0; this.vz = 0;
          if (this.t === a.startup) { this.wantsBlast = true; this.lineOut = true; }
          if (this.t > a.startup) {
            if (this.lineOut && this.t > HARPOON_TICKS) this.lineOut = false;
            if (!this.lineOut && !this.reelTarget) {
              if (this.segIndex < 2) this.segIndex = this.t;
              else if (this.t >= this.segIndex + a.recovery) this.setState('idle');
            }
          }
          break;
        }
        if (this.t === a.startup) this.wantsBlast = true;
        if (vm?.archetype === 'volley') {
          // Keep attack held: another dart every few ticks while MP and the volley last
          const every = vm.every ?? 7, cost = vm.extraMp ?? 5;
          if (this.t > a.startup && (this.t - a.startup) % every === 0 && (intent.attackHeld || intent.attack)
            && this.chain < (vm.shots ?? 6) - 1 && this.mp >= cost) {
            this.mp -= cost; this.chain++; this.wantsBlast = true;
          }
          if (this.airMove) this.airShotStep(intent);
          if (this.t >= a.startup + this.chain * every + a.active + a.recovery) this.setState('idle');
          break;
        }
        // Tap attack (or the skill again) during the recovery to fire another shot for half the MP
        const cost = Math.ceil((this.activeMove ? this.moveCost(this.activeMove) : 28) / 2);
        const again = intent.attack || intent.projectile || intent.command?.trigger === 'jump';
        if (again && this.t > a.startup + 2 && this.chain < CHAIN_SHOTS && this.mp >= cost) {
          this.mp -= cost; this.chain++; this.t = a.startup - 6;
        }
        if (this.airMove) this.airShotStep(intent);
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'uppercut': {
        const a = this.getSpec('uppercut')!;
        if (this.t === a.startup) {
          this.vy = 10.5;
          this.vx = this.facing * 1.5;
        }
        if (this.t > a.startup) {
          this.vy -= GRAVITY;
          this.y = Math.max(0, this.y + this.vy);
          this.x += this.vx;
          this.clampPosition();
          if (this.y <= 0 && this.vy <= 0) {
            this.vy = 0;
            this.vx = 0;
            this.setState('idle');
          }
        }
        break;
      }

      case 'dashatk': {
        const a = this.getSpec('dashatk')!;
        if (this.t < a.startup + a.active) {
          this.vx = (this.activeMove?.speed ?? 7) * this.facing;
          this.applyVelocity();
          if (this.airMove) this.vy = 0; // an air dash holds its height
        } else if (this.airMove) this.airFall();
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'multihit': {
        const m = this.activeMove;
        const seg = this.segLen,extraCost=m?.extraMp??EXTRA_HIT_MP;
        // Keep pressing attack before the last strike to add strikes (MP each); the finisher stays last
        if (intent.attack && this.extraHits < EXTRA_HITS && this.segIndex >= this.moveHits - 2
          && this.segIndex < this.moveHits - 1 && this.mp >= extraCost) {
          this.extraHits++; this.mp -= extraCost; this.actionBuffer = null;
        }
        const hits = this.moveHits;
        if (this.t > 1 && this.t % seg === 1) { this.segIndex++; this.hitRegistered = false; this.hitVictims.clear(); }
        if (this.segIndex < hits) {
          this.vx = ((m?.stepPx ?? 20) / seg) * this.facing;
          this.applyVelocity();
        }
        if (this.airMove) { if (this.segIndex < hits) this.vy = 0; else this.airFall(); }
        if (this.t >= hits * seg + 6) this.setState('idle');
        break;
      }

      case 'dive': {
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) { this.vx = 0; this.vy = 0; this.y = 0; this.setState('land'); }
        break;
      }

      case 'sweep': {
        const a = this.getSpec('sweep')!;
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'blink': {
        const a = this.getSpec('blink')!;
        const phase = this.activeMove?.invulnTicks ?? 12;
        this.hidden = this.t < phase - 3;
        if (this.t === phase - 3) this.wantsBlink = true; // game repositions us
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'counter': {
        this.vx = 0; this.vz = 0;
        if (this.t >= (this.activeMove?.windowTicks ?? 30)) this.setState('idle');
        break;
      }

      case 'counterstrike': {
        const a = this.getSpec('counterstrike')!;
        if(this.activeMove?.archetype==='ironclad_reversal'){
          this.vx=this.vz=0;this.armored=this.t<=a.startup+1;
          if(this.t===a.startup)this.wantsSlam=true;
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'slam': {
        const a = this.getSpec('slam')!;
        if (this.t === a.startup) this.wantsSlam = true;
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'whirl': {
        const m = this.activeMove;
        const w = this.getSpec('whirl')!;
        if (m?.archetype === 'cyclone' && (intent.attackHeld || intent.attack) && this.t >= w.startup
          && this.t < w.startup + w.active && this.spinExtra < (m.holdTicks ?? 0) && this.mp >= (m.drain ?? 0.4)) {
          this.spinExtra++; this.mp -= m.drain ?? 0.4;
        }
        const a = this.getSpec('whirl')!;
        if (this.t >= a.startup && this.t < a.startup + a.active) {
          this.vx = (m?.speed ?? 2) * this.facing;
          this.applyVelocity();
          if ((this.t - a.startup) % (m?.hitInterval ?? 10) === 0) { this.hitRegistered = false; this.hitVictims.clear(); }
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'rush': {
        // Armored charge; every few ticks a burning patch is left behind (skills.ts spawns it)
        const a = this.getSpec('rush')!;
        this.armored = this.t < a.startup + a.active;
        if (this.t >= a.startup && this.t < a.startup + a.active) {
          this.vx = (this.activeMove?.speed ?? 6.4) * this.facing;
          this.vz = intent.moveZ * this.def.walkSpeedZ * 0.5;
          this.applyVelocity();
          if ((this.t - a.startup) % 5 === 0) this.wantsTrail = true;
        } else { this.vx = 0; this.vz = 0; }
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'pressure': {
        const a=this.getSpec('pressure')!;
        this.vx=this.vz=0;
        if(this.t===1)this.wantsPressure=true;
        // A visible, vulnerable 96px retreat. No teleport, armor or counter.
        if(this.activeMove?.archetype==='backpressure' && this.t>=12 && this.t<28){
          this.vx=-6*this.pressureFacing;this.applyVelocity();
        }
        if(this.t>=a.startup+a.active+a.recovery)this.setState('idle');
        break;
      }

      case 'cast': {
        const a = this.getSpec('cast')!;
        this.vx = 0; this.vz = 0;
        if (this.t === a.startup) {
          if (this.activeMove?.archetype === 'mirror') this.wantsMirror = true;
          else this.wantsGeyser = true;
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'charge': {
        const a = this.getSpec('charge')!;
        this.armored = this.t < a.startup;
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'leap': {
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) {
          const move = this.activeMove; const cmd = this.moveCmd;
          this.vx = 0; this.vy = 0; this.y = 0;
          this.setState('slam');
          this.activeMove = move; this.moveCmd = cmd; // keep the slam radius/damage
          this.t = this.getSpec('slam')!.startup - 1;  // impact on landing, no wind-up
        }
        break;
      }

      case 'throwatk': {
        const a = this.getSpec('throwatk')!;
        if (this.t === a.startup) {
          this.wantsThrow = true; // the game spawns the flying item
          this.thrownKind = this.weapon;
          this.weapon = null;
        }
        if (this.airMove) { this.x += this.vx; this.clampPosition(); if (this.airFall()) this.vx = 0; }
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'drink': {
        // Sip by sip: a hit interrupts, and the bottle keeps whatever is left
        this.vx = 0; this.vz = 0;
        const w = this.weapon ? WEAPONS[this.weapon] : null;
        if (w && this.t >= 8 && this.t < 48 && this.t % 5 === 0 && this.weaponUses > 0) {
          const sip = Math.min(this.weaponUses, 5 / 40);
          this.weaponUses -= sip;
          if (w.heal) this.heal(w.heal * sip);
          if (w.mp) this.mp = Math.min(this.maxMp, this.mp + w.mp * sip);
        }
        if (!w || this.t >= DRINK_TICKS) { this.weapon = null; this.setState('idle'); }
        break;
      }

      case 'frozen':
        // Encased in ice: taps and stick flicks crack it sooner; the next hit shatters it
        this.vx = 0; this.vz = 0;
        if (intent.attack || intent.jump || intent.command || (intent.moveX !== 0 && intent.moveX !== this.struggleX)) this.t += FREEZE_MASH_TICKS;
        this.struggleX = intent.moveX;
        if (this.t >= FREEZE_TICKS) this.setState('idle');
        break;

      case 'flip':
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) this.land();
        break;

      case 'pickup': {
        // Ease into the reach instead of applying a large first-frame attraction.
        const reach = smoothStep(this.t / 8);
        const slide = smoothStep(this.t / PICKUP_TICKS);
        this.x = this.pickupStartX + (this.pickupX - this.pickupStartX) * reach + this.pickupDrift * slide;
        this.z = this.pickupStartZ + (this.pickupZ - this.pickupStartZ) * reach;
        this.clampPosition();
        // A fresh press during recovery should not disappear. Keep the latest action,
        // but use the current movement direction when it comes out.
        if (intent.attack || intent.jump || intent.command || intent.guard) this.pickupInput = { ...intent };
        if (this.t >= PICKUP_TICKS) {
          const next = this.pickupInput;
          this.pickupInput = null;
          this.vx = this.vz = 0;
          this.setState('idle');
          if (next?.guard) this.guardBuffer = GUARD_BUFFER;
          this.groundControl(next ? { ...intent, attack: next.attack, jump: next.jump, command: next.command } : intent);
        }
        break;
      }

      case 'catching':
        // Holding: attack strikes the victim; jump throws it toward the held direction (back turns
        // us around), forward when the stick is centred. The thumb can stay on the stick either way.
        this.vx = 0; this.vz = 0;
        if (this.grabTicks > 0) this.grabTicks--;
        if (!this.grabbed) { this.setState('idle'); break; }
        if (intent.jump) { this.throwDir = intent.moveX || this.facing; this.setState('throwing'); }
        else if (intent.attack) this.setState('catchpunch');
        break;

      case 'catchpunch': {
        const a = this.getSpec('catchpunch')!;
        this.vx = 0; this.vz = 0;
        if (this.grabTicks > 0) this.grabTicks--;
        if (this.t === a.startup) this.wantsGrabHit = true;
        if (this.t >= a.startup + a.active + a.recovery) this.setState(this.grabbed ? 'catching' : 'idle');
        break;
      }

      case 'throwing': {
        const a = this.getSpec('throwing')!;
        this.vx = 0; this.vz = 0;
        if (this.t === a.startup) this.wantsRelease = true;
        if (this.t >= a.startup + a.active + a.recovery) this.setState('idle');
        break;
      }

      case 'caught':
        // Pinned by the catcher (grab.ts places us). Every button tap or stick flick is a struggle;
        // a stick simply held in the run ring is not (touch reports runX on every tick there).
        this.vx = 0; this.vz = 0; this.vy = 0;
        if (intent.attack || intent.jump || intent.command || (intent.moveX !== 0 && intent.moveX !== this.struggleX)) this.mash++;
        this.struggleX = intent.moveX;
        // Hooked on a line that stopped hauling (nothing reels us in): shake loose
        if (this.reeledBy && !this.grabbedBy && this.t > REEL_TICKS) { this.reeledBy = null; this.setState('hurt'); }
        break;

      case 'victory':
        break; // held until reset

      case 'hurt':
        if (this.y > 0) this.airPhysics();
        else { this.x += this.vx; this.vx *= 0.7; }
        this.clampPosition();
        if (this.t >= HURT_TICKS) this.setState('idle');
        break;

      case 'dizzy':
        this.vx = 0; this.vz = 0;
        if (this.t >= DIZZY_TICKS) { this.fallPts = 0; this.setState('idle'); }
        break;

      case 'guardbreak':
        this.x += this.vx;
        this.decelX(0.05);
        this.clampPosition();
        if (this.t >= GUARDBREAK_TICKS) { this.vx = 0; this.setState('idle'); }
        break;

      case 'fall': {
        // Jump while tumbling: an LF2 air recovery
        if (intent.jump && this.canFlip) { this.startFlip(); break; }
        if (this.segIndex === 2) {
          // KO collapse: crumples on the spot
          this.x += this.vx;
          this.vx *= 0.8;
          this.clampPosition();
          if (this.t >= 30) { this.vx = 0; this.setState('lying'); this.segIndex = 2; }
          break;
        }
        const vyBefore = this.vy, vxBefore = this.vx;
        this.airPhysics();
        // A body flying hard into the stage edge bounces back off it once, into reach again
        if ((this.x <= 30 || this.x >= WORLD_W - 30) && Math.abs(vxBefore) >= 4 && !this.wallBounced && !this.thrownBy && this.y > 0) {
          this.wallBounced = true;
          this.vx = -vxBefore * 0.45;
          this.vy = Math.max(this.vy, 4.5);
          this.facing = (this.vx > 0 ? -1 : 1);
          this.techLock = Math.max(this.techLock, 20);
        }
        if (this.y <= 0 && this.vy <= 0) {
          if (this.segIndex === 0 && this.thrownBy) this.wantsThrowLand = true; // grab.ts applies the slam
          const hard = Math.abs(this.vx) >= BOUNCE_VX || vyBefore - FALL_GRAVITY <= BOUNCE_VY;
          if (this.groundBounce) {
            // Spiked: rebounds high off the floor, still in the combo
            this.groundBounce = false;
            this.vy = 6.5;
            this.vx *= 0.4;
            this.y = 0.5;
            this.techLock = Math.max(this.techLock, 24);
          } else if (this.segIndex === 0 && hard) {
            // Bounce once off the ground
            this.segIndex = 1;
            this.vy = this.bigLaunch ? 2.8 : 2.1;
            this.vx *= 0.5;
            this.y = 0.5;
          } else {
            this.y = 0;
            this.vx *= 0.6;
            const keep = this.segIndex;
            this.setState('lying'); // zeroes segIndex; restore the fall phase for the pose
            this.segIndex = keep >= 1 ? 1 : 0;
          }
        }
        break;
      }

      case 'lying':
        if (this.vx !== 0) { this.x += this.vx; this.decelX(0.6); this.clampPosition(); }
        if (this.t >= LYING_TICKS && this.alive) this.setState('getup');
        break;

      case 'getup':
        if (this.t >= GETUP_TICKS) { this.invuln = INVULN_TICKS; this.setState('idle'); }
        break;
    }
    // A repeated projectile/multihit consumes its tap even without changing state.
    if (this.state === actionState && this.t < actionTick) this.actionBuffer = null;
    // Grounded skills hand over after their contact frames and a two-tick settle.
    // Air moves, sustained volleys, tethers, counters and ultimates retain their lifecycle.
    if (this.actionBuffer && this.y === 0 && this.canFlowCancel()) {
      const next = this.actionBuffer.intent;
      this.actionBuffer = null;
      this.vx = this.vz = 0;
      this.setState('idle');
      this.groundControl({ ...next, moveX: intent.moveX || next.moveX, moveZ: intent.moveZ });
    }
    // A move or throw that ends in mid-air falls the rest of the way (no second air attack)
    if (this.state === 'idle' && this.y > 0) { this.setState('jump'); this.usedAirAttack = true; }
    if (this.state === 'idle' && this.y === 0 && this.alive && this.actionBuffer) {
      const queued = this.actionBuffer.intent;
      this.actionBuffer = null;
      this.groundControl({ ...queued, moveX: intent.moveX || queued.moveX, moveZ: intent.moveZ });
    }
    if (this.actionBuffer && --this.actionBuffer.life <= 0) this.actionBuffer = null;
    if (this.guardBuffer > 0) this.guardBuffer--;
    const gait=(this.def.ultimateId?BOSS_GAIT_DISTANCE[this.def.ultimateId]:undefined)??HERO_GAIT_DISTANCE[this.def.id];
    if(this.state==='walk'||this.state==='run'){
      const cycle=itemGaitDistance(this.def.spriteId??this.def.id,this.state,this.weapon)??gait?.[this.state];
      const distance=Math.hypot(this.x-gaitX,this.z-gaitZ);
      if(cycle)this.gaitPhase=advanceBossGait(this.gaitPhase,distance,cycle);
    }
  }

  private bufferWindow(): boolean {
    const duration: Partial<Record<FighterState, number>> = { land: LAND_TICKS, getup: GETUP_TICKS, hurt: HURT_TICKS, guardbreak: GUARDBREAK_TICKS, skid: SKID_TICKS, roll: ROLL_TICKS, drink: DRINK_TICKS, counter: this.activeMove?.windowTicks ?? 30, multihit: this.moveHits*this.segLen+6, powerup: ultimateRelease(this.def.id), ultimate: bossSignature(this)?.recover ?? (this.def.id==='ronin'?54:this.def.id==='isana'?64:60) };
    if (duration[this.state] !== undefined) return this.t >= duration[this.state]! - BUFFER_TICKS;
    if (this.freeze > 0 && ['idle', 'walk', 'run'].includes(this.state)) return true;
    if (this.state === 'defend') return true; // replayed the moment the guard can be stepped out of
    if (['dive', 'leap'].includes(this.state)) return false;
    const a = this.attacking;
    if (this.state === 'jumpatk') return !!a && this.t >= a.startup + a.active; // lands into the next action (stale ones expire)
    if (this.state === 'special' && this.activeMove?.archetype === 'harpoon' && this.lineOut) return false;
    // A short, bounded buffer accepts early taps without queuing an entire string.
    // Long channels still expire old presses rather than firing surprise actions later.
    if (this.weapon && a) return this.t >= a.startup + a.active;
    return !!a;
  }

  private canFlowCancel(): boolean {
    if (!['special', 'dashatk', 'blink', 'counterstrike', 'slam', 'sweep', 'cast', 'charge'].includes(this.state)) return false;
    if (this.activeMove?.archetype === 'harpoon' || this.activeMove?.archetype === 'volley') return false;
    if (this.state === 'slam' && this.activeMove?.selfStunTicks) return false;
    const a = this.attacking;
    return !!a && this.t >= a.startup + a.active + 2;
  }

  private aim(direction: -1 | 0 | 1) {
    if (direction && direction !== this.facing) {
      this.facing = direction;
      [this.finisherReady, this.finisherOppositeReady] = [this.finisherOppositeReady, this.finisherReady];
    }
  }

  /** Any fresh input: an attack, a jump, a guard, a skill or the stick. */
  private wantsAction(intent: Intent): boolean {
    return intent.attack || intent.jump || !!intent.command || intent.projectile || intent.ultimate
      || intent.moveX !== 0 || intent.moveZ !== 0 || intent.runX !== 0 || this.guardBuffer > 0;
  }

  /** A strike that connected hands control back right after its hit, whatever the player does next. */
  private hitCancel(a: AttackSpec, intent: Intent): boolean {
    if (!this.hitRegistered || this.t < a.startup + Math.min(a.active, HIT_CANCEL_TICKS) || !this.wantsAction(intent)) return false;
    this.vx = 0; this.setState('idle'); this.groundControl(intent);
    return true;
  }

  /** Spend a buffered GUARD tap (true when there was one). */
  private takeGuard(): boolean {
    if (this.guardBuffer <= 0) return false;
    this.guardBuffer = 0;
    return true;
  }

  /** Forward step during a normal's startup + active window; the attacker stands still otherwise. */
  private attackStep(a: AttackSpec) {
    if (this.t < a.startup + a.active && !this.hitRegistered && (a.stepPx ?? 0) > 0) {
      this.vx = this.facing * a.stepPx!;
      this.vz = 0;
      this.applyVelocity();
    } else if (!this.hitRegistered && Math.abs(this.vx) > 0.4) {
      // A whiffed step (or a walk carried in) slides out instead of stopping dead; a hit holds its spacing
      this.vx *= 0.62; this.vz = 0;
      this.applyVelocity();
    } else {
      this.vx = 0;
    }
  }

  /** Bleed |vx| off by `amt` per tick, stopping dead instead of oscillating. */
  private decelX(amt: number) {
    if (this.vx === 0) return;
    const s = Math.sign(this.vx);
    this.vx -= s * amt;
    if (Math.sign(this.vx) !== s || Math.abs(this.vx) < amt) this.vx = 0;
  }

  /** Whether a skill could start right now (touch buttons light up from this). */
  canStartMove(cmd: Command): boolean {
    const spec = this.def.kit[cmd];
    if (!spec || !this.alive || this.heavyCarry || this.mp < this.moveCost(spec)) return false;
    if (this.state === 'jump') return AIR_MOVES.has(spec.archetype);
    if (this.state === 'jumpatk') return AIR_MOVES.has(spec.archetype) && this.hitRegistered;
    if (this.y > 0) return false;
    if (['idle', 'walk', 'run', 'defend', 'land'].includes(this.state)) return true;
    if (this.state === 'skid') return true;
    const a = this.attacking;
    if (this.launching) return this.hitRegistered && !!a && this.t >= a.startup;
    return (this.state === 'punch1' || this.state === 'punch2' || this.state === 'runatk') && !!a && this.t >= a.startup;
  }

  /** Touch must stay pressable while an action can be buffered, not only when it can start. */
  canQueueMove(cmd: Command): boolean {
    const move = this.def.kit[cmd];
    return !!move && this.alive && !this.heavyCarry && this.mp >= this.moveCost(move)
      && this.y === 0 && this.bufferWindow();
  }

  /** Maps a detected D>dir>trigger command onto this character's kit. */
  private tryCommand(intent: Intent): boolean {
    const airborne = this.y > 0 || this.state === 'jump';
    if (intent.ultimate && this.ultimateReady && !airborne && !this.heavyCarry) {
      this.bellTicks = 0;
      this.ultimateCharge = 0;
      this.ultimateAge=0; this.ultimateResolvedAge=-1; this.ultimateVictims.clear();
      this.ultimateX=this.x;this.ultimateZ=this.z;this.ultimateFacing=this.facing;
      this.mp -= 80;
      this.setState(ultimateId(this.def)==='kade'?'powerup':'ultimate');
      this.armored = true;
      this.weapon = null;
      return true;
    }
    // Q/E remains an alias for slot three, not a fourth ability.
    const c = intent.command ?? (intent.projectile ? { dir: this.facing === 1 ? 'right' as const : 'left' as const, trigger: 'jump' as const } : null);
    if (!c) return false;
    const horizontal = c.dir === 'left' || c.dir === 'right';
    let cmd: Command | null = null;
    if (c.trigger === 'attack' && horizontal) cmd = 'D>A';
    else if (c.trigger === 'attack' && c.dir === 'up') cmd = 'D^A';
    else if (c.trigger === 'jump' && horizontal) cmd = 'D>J';
    if (!cmd) return false;
    const spec = this.def.kit[cmd];
    if (!spec || this.mp < this.moveCost(spec) || this.heavyCarry) return false;
    if (airborne && !AIR_MOVES.has(spec.archetype)) return false; // stances, slams and sweeps need footing
    if (horizontal) this.facing = c.dir === 'right' ? 1 : -1;
    this.startMove(cmd, spec);
    return true;
  }

  moveCost(spec: MoveSpec) {
    const cost = SHOTS.has(spec.archetype) && this.powered ? 12 : spec.mp;
    return this.bellTicks && !spec.ultimate ? Math.ceil(cost / 2) : cost;
  }

  startMove(cmd: Command, spec: MoveSpec) {
    const airborne = this.y > 0;
    // Grounded skills own their motion. A diagonal stride must not leak into
    // a dash/flurry or reappear after a stationary cast. Air skills retain drift.
    if (!airborne) this.vx = this.vz = 0;
    this.mp -= this.moveCost(spec);
    if (this.bellTicks && !spec.ultimate) {
      spec = bellMove(spec);
      this.bellTicks = 0;
      this.bellCast = 24;
    }
    const enter = (s: FighterState) => { this.setState(s); this.activeMove = spec; this.moveCmd = cmd; this.airMove = airborne; };
    switch (spec.archetype) {
      case 'fault_needle':
      case 'vice_meridian':
      case 'backpressure':
        enter('pressure');this.vx=this.vz=0;
        this.pressureX=this.x;this.pressureZ=this.z;this.pressureFacing=this.facing;break;
      case 'projectile':
      case 'volley':
      case 'homing':         enter('special'); if (!airborne) this.vx = this.vz = 0; break;
      case 'cyclone':        enter('whirl'); break;
      case 'fire_rush':      enter('rush'); this.armored = true; break;
      case 'mirror':
      case 'geyser':         enter('cast'); this.vx = this.vz = 0; break;
      case 'harpoon':        enter('special'); this.vx = this.vz = 0; this.segIndex = 0; break;
      case 'dash_slash':     enter('dashatk'); break;
      case 'uppercut':       enter('uppercut'); break;
      case 'multi_hit':      enter('multihit'); break;
      case 'blink_strike':   enter('blink'); this.hidden = true; break;
      case 'ironclad_reversal':
      case 'counter_stance': enter('counter'); this.vx=this.vz=0; break;
      case 'ground_slam':    enter('slam'); break;
      case 'whirlwind':      enter('whirl'); break;
      case 'armored_charge': enter('charge'); this.armored = true; break;
      case 'leap_slam': {
        enter('leap');
        if (airborne) { this.vy = -7; this.vx = this.facing * 2; break; } // from the air: plunge straight down
        this.vy = 8.5;
        const airTicks = (2 * 8.5) / GRAVITY;
        this.vx = ((spec.distance ?? 160) / airTicks) * this.facing;
        break;
      }
      case 'dive_kick': {
        enter('dive');
        if (airborne) { this.vy = -6.5; this.vx = this.facing * 5; break; } // from the air: dive at once
        this.vy = 7;
        const airTicks = (2 * 7) / GRAVITY;
        this.vx = ((spec.distance ?? 120) / airTicks) * this.facing;
        break;
      }
      case 'flurry':  enter('multihit'); break;
      case 'sweep':   enter('sweep'); break;
    }
  }

  /** Damage of the current attack, with character-specific overrides. */
  attackDamage(): number {
    const base = this.baseAttackDamage();
    return base > 0 ? Math.max(1, Math.round(base * (this.powered ? 1.65 : 1) * this.damageScale)) : 0;
  }
  private baseAttackDamage(): number {
    if (this.activeMove && MOVE_STATES.has(this.state)) return this.activeMove.damage;
    switch (this.state) {
      case 'punch1': return this.chainStep === 2 ? Math.round(this.def.punchDamage[1] * 1.25) : this.def.punchDamage[0];
      case 'punch2': return this.def.punchDamage[1];
      case 'finisher': return this.launching ? Math.round(this.def.punchDamage[1] * 1.3) : this.def.punchDamage[1] * 2;
      default: return ATTACKS[this.state]?.damage ?? 0;
    }
  }

  private groundControl(intent: Intent) {
    this.aim(intent.moveX);
    if (this.tryCommand(intent)) return;
    const cls = this.weapon ? WEAPONS[this.weapon].cls : null;
    if (intent.attack) {
      if (cls === 'light') this.setState('swing');
      else if (cls === 'thrown' || cls === 'heavy') this.setState('throwatk');
      else if (cls === 'drink') this.setState('drink');
      else this.setState(this.finisherReady ? 'finisher' : 'punch1');
      return;
    }
    // Carrying a stone or a crate overhead: slow walk, no running or jumping
    const heavy = cls === 'heavy';
    if (intent.jump && !heavy) { this.startJump(intent.moveX * this.walkSpeed * 1.9); return; }
    if (this.takeGuard()) { this.vx = 0; this.vz = 0; this.setState('defend'); return; }
    if (intent.runX !== 0 && !heavy) {
      this.facing = intent.runX;
      this.setState('run');
      return;
    }

    const slow = heavy ? 0.55 : 1;
    const moving = intent.moveX !== 0 || intent.moveZ !== 0;
    this.vx = intent.moveX * this.walkSpeed * slow;
    this.vz = intent.moveZ * this.def.walkSpeedZ * slow;

    if (moving && this.state !== 'walk') this.setState('walk');
    if (!moving && this.state !== 'idle') this.setState('idle');
    this.applyVelocity();
  }

  /** Every jump goes through a grounded jumpsquat; the velocity is applied when it ends. */
  private startJump(vx: number, vy = JUMP_VY) {
    this.pendingVx = vx;
    this.pendingVy = vy;
    this.vx = 0;
    this.vz = 0;
    this.setState('jumpsquat');
  }

  /** Jump-cancel off a launcher: no crouch, straight up after the body. */
  private superJump() {
    this.setState('jump');
    this.vy = SUPERJUMP_VY;
    this.vx = this.facing * 1.6;
    this.vz = 0;
    this.y = Math.max(this.y, 1);
    this.usedAirAttack = false;
    this.airChain = 0; this.airDashed = false;
  }

  private startAirDash(dir: -1 | 1) {
    this.facing = dir;
    this.setState('airdash');
    this.airDashed = true;
    this.vx = dir * this.runSpeed * 1.9;
    this.vy = 0; this.vz = 0;
  }

  /** Holding a direction in the air nudges the arc that way (never faster than a walking jump). */
  private airDrift(intent: Intent) {
    if (!intent.moveX) return;
    const cap = Math.max(this.walkSpeed * 1.9, Math.abs(this.vx));
    this.vx = Math.max(-cap, Math.min(cap, this.vx + intent.moveX * 0.3));
  }

  private land() {
    this.y = 0;
    this.vy = 0;
    this.vx = 0;
    this.vz = 0;
    this.setState('land'); // clears `dashing`
  }

  /** Up/down on the stick drifts the jump along the depth lanes. */
  private airSteer(intent: Intent) {
    this.vz = intent.moveZ * this.def.walkSpeedZ * 1.1;
    this.z = Math.max(Z_MIN, Math.min(Z_MAX, this.z + this.vz));
  }

  /** Gravity for a move that hung in the air; true on touchdown. */
  private airFall(): boolean {
    this.vy -= GRAVITY;
    this.y = Math.max(0, this.y + this.vy);
    if (this.y > 0) return false;
    this.vy = 0;
    this.airMove = false;
    return true;
  }

  /** Casting a shot preserves the jump arc; chaining cannot reset gravity. */
  private airShotStep(intent: Intent) {
    this.x += this.vx;
    this.airSteer(intent);
    if (this.airFall()) { this.vx = 0; this.vz = 0; }
    this.clampPosition();
  }

  private startFlip() {
    const vx = this.vx * 0.35, vy = Math.max(this.vy, 3.5);
    this.setState('flip');
    this.vx = vx; this.vy = vy; this.vz = 0;
    this.fallPts = 0;
    this.burnTicks = 0;
  }

  /** Lose HP: most of it is permanent, RECOVERABLE of it regenerates up to the dark-red cap. */
  private hurt(damage: number) {
    this.hp = Math.max(0, this.hp - damage);
    this.hpCap = Math.max(this.hp, this.hpCap - damage * (1 - RECOVERABLE));
    this.regenDelay = HP_REGEN_DELAY;
  }

  /** Taking damage charges the ultimate (never during one). */
  private chargeFrom(damage: number) {
    if (!this.isUltimate) this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.min(this.hp, damage) * .45);
  }

  private airPhysics() {
    this.vy -= this.state === 'fall' && !this.thrownBy ? FALL_GRAVITY : GRAVITY;
    this.y = Math.max(0, this.y + this.vy);
    this.x += this.vx;
    this.clampPosition();
  }

  private applyVelocity() {
    const speed = (this.powered ? 1.25 : 1) * (this.slowTicks>0 ? .45 : 1);
    this.x += this.vx * speed;
    this.z += this.vz * speed;
    this.clampPosition();
  }

  private clampPosition() {
    this.x = Math.max(30, Math.min(WORLD_W - 30, this.x));
    this.z = Math.max(Z_MIN, Math.min(Z_MAX, this.z));
  }

  /**
   * Resolve an incoming hit against this fighter. Returns what happened so the game
   * can classify the impact; all state changes (hurt / dizzy / fall / guard break) happen here.
   */
  takeHit(p: HitParams): HitResult {
    if(this.powered) p={...p,damage:Math.max(1,Math.round(p.damage*.7))};
    // A thrown body meeting the ground: only the damage lands, the tumble carries on
    if (p.slam) {
      if (!this.alive) return 'none';
      this.chargeFrom(p.damage);
      this.hurt(p.damage);
      return 'fall';
    }
    if (this.invulnerable || this.state === 'lying' || this.state === 'getup') return 'none';
    const pushDir: 1 | -1 = this.x >= p.fromX ? 1 : -1;
    // Juggle: a falling body takes a few reduced hits and is knocked further, never back to its feet
    // Combo scaling: every clean hit in the same combo lands for a little less
    const scale = comboScale(this.comboHits);
    if (this.state === 'fall') {
      if (!this.juggleable) return 'none';
      const damage = Math.max(1, Math.round(p.damage * JUGGLE_SCALE * scale));
      this.chargeFrom(damage);
      this.hurt(damage);
      this.juggle++;
      this.comboHits++; this.comboDmg += damage;
      this.t = 0; this.segIndex = 0;
      this.y = Math.max(this.y, 1);
      if (p.spike) {
        // Driven into the floor: it bounces back up, still in the combo
        this.vx = pushDir * 1.2;
        this.vy = -8;
        this.groundBounce = true;
      } else {
        this.vx = pushDir * Math.max(1.2, (p.knockVx ?? 3) * 0.5);
        this.vy = Math.max(3.8, (p.launchVy ?? 4.5) * 0.75);
      }
      this.techLock = Math.max(this.techLock, p.spike || (p.launchVy ?? 0) >= 9 ? TECH_LOCK : 22);
      if (p.effect === 'burn') this.burnTicks = BURN_TICKS;
      return 'fall';
    }
    const held = this.state === 'caught'; // a held victim cannot guard and stays pinned unless knocked down
    // Ice shatters on the next hit: a little extra damage and a knockdown
    if (this.state === 'frozen') p = { ...p, damage: Math.round(p.damage * 1.25), knockdown: true, effect: undefined };

    // Counter stance: negate the hit and answer it
    if (this.state === 'counter') {
      const move = this.activeMove; const cmd = this.moveCmd;
      this.facing = -pushDir as 1 | -1;
      this.setState('counterstrike');
      this.activeMove = move; this.moveCmd = cmd;
      if(move?.archetype==='ironclad_reversal')this.armored=true;
      return 'counter';
    }
    // Super armor: take the damage, keep swinging
    if (this.armored) {
      this.chargeFrom(p.damage);
      this.hurt(p.damage);
      if (this.hp > 0) return 'armor';
    }

    const blocking = !p.ignoreBlock && this.state === 'defend' && this.facing === -pushDir;
    if (blocking) {
      // Only an initial raise qualifies. Refreshing a block or mashing
      // guard during a string cannot keep reopening the perfect window.
      const perfect = this.guardFresh && this.t < 5 && !this.cloneOf
        && (!this.def.spriteId || !!this.def.ultimateId) && !this.isUltimate;
      this.guardFresh = false;
      if (perfect) {
        this.guardPts = this.vx = this.t = 0;
        this.guardBuffer = 0;
        this.bellTicks = BELL_WINDOW;
        return 'blocked';
      }
      const g = p.guard ?? 16;
      this.guardPts += g;
      this.hp = Math.max(1, this.hp - p.damage * 0.1); // chip damage stays fully recoverable
      this.regenDelay = HP_REGEN_DELAY;
      if (this.guardPts > GUARD_BREAK_AT) {
        this.setState('guardbreak');
        this.vx = pushDir * 1.0;
        this.guardPts = 0;
        return 'guardbreak';
      }
      this.vx = pushDir * (g >= 60 ? 2.5 : g >= 30 ? 1.2 : 0); // slide is consumed in the defend case
      this.t = 0; // refresh the hold
      return 'blocked';
    }

    // Clean hit
    p = { ...p, damage: Math.max(1, Math.round(p.damage * scale)) };
    this.comboHits++; this.comboDmg += Math.min(this.hp, p.damage);
    this.chargeFrom(p.damage);
    this.hurt(p.damage);
    this.facing = -pushDir as 1 | -1;
    this.guardPts = Math.max(this.guardPts, GUARD_HIT_SET);
    this.fallPts += p.fall ?? 20;
    const airborne = this.y > 0 || this.vy > 0;
    const launch = p.launchVy ?? 0;
    // Any clean hit on a dizzy target knocks it down (dance of pain); guardbreak stays a normal hurt-able state.
    // Fire always sends the victim flying, burning.
    const burn = p.effect === 'burn';
    const knockdown = p.knockdown || burn || this.hp <= 0 || this.fallPts > FALL_KO_AT || airborne || this.state === 'dizzy';
    if (this.hp <= 0 && launch < 9 && !airborne) {
      // KO collapse: dies on the spot
      this.vy = 0;
      this.vx = pushDir * 2;
      this.setState('fall');
      this.segIndex = 2;
      this.fallPts = 0;
      return 'fall';
    }
    if (knockdown) {
      this.bigLaunch = launch >= 9;
      this.vx = pushDir * (p.knockVx ?? 3);
      this.vy = airborne ? 2.5 : (p.launchVy ?? 4.5); // airborne victims get a small pop so anti-airs swat them DOWN
      this.y = Math.max(this.y, 1);
      this.setState('fall');
      if (p.spike && airborne) { this.vy = -8; this.vx = pushDir * 1.2; this.groundBounce = true; }
      if (launch >= 9 || this.groundBounce) this.techLock = TECH_LOCK;
      this.fallPts = 0;
      if (burn) this.burnTicks = BURN_TICKS;
      return 'fall';
    }
    if (held) { this.vx = 0; this.t = 0; return 'hurt'; } // flinch in place, still in the catcher's grip
    if (p.effect === 'freeze') { this.setState('frozen'); this.vx = 0; this.vz = 0; this.struggleX = 0; return 'hurt'; }
    if (this.fallPts > FALL_DIZZY_AT) {
      this.vx = 0;
      this.setState('dizzy');
      return 'dizzy';
    }
    this.vx = pushDir * (p.damage >= 12 ? 2.0 : 1.0);
    this.setState('hurt');
    return 'hurt';
  }
}
