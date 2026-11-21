// server/index.ts
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { WebSocketServer, WebSocket } from "ws";

// server/lobby.ts
var Lobby = class {
  constructor() {
    this.tickets = [];
  }
  remove(id) {
    this.tickets = this.tickets.filter((t) => t.id !== id);
  }
  join(ticket) {
    this.remove(ticket.id);
    this.tickets.push(ticket);
  }
  count(mode) {
    return this.tickets.filter((t) => t.mode === mode).length;
  }
  take(mode) {
    const needed = mode === "1v1" ? 2 : 6;
    const group = this.tickets.filter((t) => t.mode === mode).slice(0, needed);
    if (group.length !== needed) return null;
    for (const t of group) this.remove(t.id);
    return group.map((t, i) => ({ id: t.id, fighter: t.fighter, team: i % 2 }));
  }
};

// src/combat-feedback.ts
var HIT_INDEX = { none: -1, chip: 0, light: 1, heavy: 2, launch: 3, finisher: 4, ko: 5, armor: 6, guardbreak: 7 };
var HITSTOP = { none: 0, chip: 4, light: 4, heavy: 8, launch: 10, finisher: 10, ko: 18, armor: 4, guardbreak: 8 };
function classifyHit(result, hp, hit) {
  if (result === "none") return "none";
  if (result === "counter" || result === "blocked") return "chip";
  if (result === "armor") return "armor";
  if (result === "guardbreak") return "guardbreak";
  if (hp <= 0) return "ko";
  if (hit.finisher) return "finisher";
  if ((hit.launchVy ?? 0) >= 9) return "launch";
  if (result === "fall" || result === "dizzy" || hit.damage >= 15) return "heavy";
  return "light";
}

// src/boss-ultimates.ts
var BOSS_SIGNATURES = {
  warden: { release: 72, duration: 146, recover: 132, range: 290, hint: "Jump the chains. The middle lane strikes last.", line: "Your sentence is silence.", color: "#efb66f" },
  glasswitch: { release: 84, duration: 154, recover: 120, range: 430, hint: "Get behind Veyra. The crown fires forward.", line: "Every shard remembers.", color: "#91f4e5" },
  regent: { release: 90, duration: 158, recover: 142, range: 370, hint: "Leave the marked tiles before the spears fall.", line: "Bring them unto me.", color: "#ccafff" },
  sevrin: { release: 72, duration: 150, recover: 134, range: 420, hint: "Escape the diamond before it closes, or jump its moving edge.", line: "Every second accounted for.", color: "#e8b459" }
};
var ultimateId = (def) => def.ultimateId ?? def.id;
var bossSignature = (f) => f.def.ultimateId ? BOSS_SIGNATURES[f.def.ultimateId] : null;
function chainLanes(f) {
  return [-60, 60, 0].map((dz, i) => ({ x: f.ultimateX, z: f.ultimateZ + dz, halfWidth: 280, halfDepth: 23, age: f.ultimateAge - (i === 2 ? 110 : 72) }));
}
function crownShards(f) {
  const age = f.ultimateAge - 84;
  return [-2, -1, 0, 1, 2].map((lane) => ({ x: f.ultimateX + f.ultimateFacing * (48 + Math.max(0, age) * 9), z: f.ultimateZ + lane * 43 * Math.min(1, Math.max(0, age) / 16), age, lane }));
}
function courtTiles(f) {
  return [[90, 0], [170, -62], [170, 62], [270, 0], [0, 0]].map(([dx, dz], i) => ({ x: f.ultimateX + dx * f.ultimateFacing, z: f.ultimateZ + dz, age: f.ultimateAge - 90 - i * 9 }));
}
function zeroHour(f) {
  const age = f.ultimateAge - 72;
  return { x: f.ultimateX + 210 * f.ultimateFacing, z: f.ultimateZ, age, radius: 160 * (1 - Math.max(0, Math.min(1, age / 48))), depthScale: 2.5, thickness: 14 };
}
function resolveBossUltimate(a, b) {
  if (a.ultimateVictims.has(b)) return null;
  let connects = false;
  if (a.def.ultimateId === "warden") connects = b.y < 28 && chainLanes(a).some((p) => p.age >= 0 && p.age < 7 && Math.abs(b.x - p.x) <= p.halfWidth && Math.abs(b.z - p.z) <= p.halfDepth);
  if (a.def.ultimateId === "glasswitch") connects = b.y < 112 && crownShards(a).some((p) => p.age >= 0 && p.age < 60 && Math.abs(b.x - p.x) < 36 && Math.abs(b.z - p.z) < 19);
  if (a.def.ultimateId === "regent") connects = b.y < 145 && courtTiles(a).some((p) => p.age >= 0 && p.age < 9 && Math.abs(b.x - p.x) < 43 && Math.abs(b.z - p.z) < 28);
  if (a.def.ultimateId === "sevrin") {
    const p = zeroHour(a);
    connects = b.y < 36 && p.age >= 0 && p.age <= 48 && Math.abs(Math.abs(b.x - p.x) + p.depthScale * Math.abs(b.z - p.z) - p.radius) <= p.thickness;
  }
  if (!connects) return null;
  a.ultimateVictims.add(b);
  return { damage: a.def.ultimateId === "sevrin" ? 40 : a.def.ultimateId === "warden" ? 38 : a.def.ultimateId === "glasswitch" ? 42 : 44, fromX: a.ultimateX === b.x ? b.x - a.ultimateFacing : a.ultimateX, knockdown: true, launchVy: 9, knockVx: 5, fall: 70, guard: 65 };
}

// src/ultimates.ts
var RONIN_CUTS = [18, 25, 32, 39, 46];
var ultimateRelease = (id) => BOSS_SIGNATURES[id]?.release ?? (id === "kade" ? 42 : id === "ronin" ? 18 : 30);
var ultimateDuration = (id) => BOSS_SIGNATURES[id]?.duration ?? (id === "sora" ? 120 : id === "kade" ? 66 : id === "ronin" ? 62 : id === "isana" ? 92 : 114);
var LEVIATHAN_CRASH = 58;
var LEVIATHAN_BAND = [0, 440];
var ultimateDescription = {
  ronin: "Blade prison: repeated cuts trap a group, then launch them.",
  kaito: "Heaven Splitter: a huge piercing blade wave launches every enemy in its path.",
  bastion: "Fault Line: five rock pillars erupt forward in sequence. Jump or sidestep to evade.",
  sora: "Jade Prison: catches nearby enemies in water cages, then bursts and launches them.",
  kade: "Scream shockwave: clears nearby enemies and powers up for 12 seconds.",
  isana: "Undertow: casts a harpoon line, hauls a tidal surge through the marked lane, then ruptures it. Get behind her to evade.",
  warden: BOSS_SIGNATURES.warden.hint,
  glasswitch: BOSS_SIGNATURES.glasswitch.hint,
  regent: BOSS_SIGNATURES.regent.hint,
  sevrin: BOSS_SIGNATURES.sevrin.hint
};
function ultimateCenter(f) {
  return { x: f.ultimateX + (f.def.id === "kaito" ? Math.max(0, f.ultimateAge - 30) * 11 : f.def.id === "ronin" ? 95 : f.def.id === "sora" ? 65 : f.def.id === "isana" ? (LEVIATHAN_BAND[0] + LEVIATHAN_BAND[1]) / 2 : 0) * f.ultimateFacing, z: f.ultimateZ };
}
function rockPillars(f) {
  return Array.from({ length: 5 }, (_, i) => ({ x: f.ultimateX + i * 85 * f.ultimateFacing, z: f.ultimateZ, age: f.ultimateAge - 30 - i * 9 }));
}
function ultimateRadius(f) {
  return f.def.id === "bastion" ? Math.min(230, Math.max(0, (f.ultimateAge - 30) * 5)) : f.def.id === "ronin" ? 115 : f.def.id === "kade" ? 160 : f.def.id === "isana" ? (LEVIATHAN_BAND[1] - LEVIATHAN_BAND[0]) / 2 : 180;
}
function resolveUltimates(fighters, enemies, hit) {
  for (const a of fighters) {
    const t = a.ultimateAge;
    if (t < 0 || !a.alive || a.ultimateResolvedAge === t) continue;
    a.ultimateResolvedAge = t;
    const id = ultimateId(a.def), release = ultimateRelease(id);
    if (t < release) continue;
    if (a.def.ultimateId) {
      for (const b of fighters) if (a !== b && enemies(a, b) && b.hittable) {
        const params = resolveBossUltimate(a, b);
        if (params) hit(a, b, params);
      }
      continue;
    }
    const c = ultimateCenter(a), radius = ultimateRadius(a);
    for (const b of fighters) {
      if (a === b || !enemies(a, b) || !b.hittable) continue;
      const dx = b.x - c.x, dz = b.z - c.z;
      const distance = Math.hypot(dx, dz * 2);
      if (id === "kaito") {
        if (Math.abs(dx) > 44 || Math.abs(dz) > 34 || b.y > 125) continue;
      } else if (id === "bastion") {
        if (b.y > 22 || !rockPillars(a).some((p) => p.age >= 0 && p.age < 9 && Math.abs(b.x - p.x) < 55 && Math.abs(b.z - p.z) < 34)) continue;
      } else if (id === "isana") {
        const ahead = (b.x - a.ultimateX) * a.ultimateFacing;
        if (ahead < LEVIATHAN_BAND[0] || ahead > LEVIATHAN_BAND[1] || Math.abs(dz) > 80 || b.y > 120) continue;
      } else if (distance > radius || b.y > 110) continue;
      let pulse = false, finish = false, damage = 0;
      if (id === "ronin") {
        pulse = RONIN_CUTS.includes(t);
        finish = t === 46;
        damage = finish ? 22 : 7;
      }
      if (id === "kaito" || id === "bastion") {
        pulse = !a.ultimateVictims.has(b);
        finish = true;
        damage = id === "kaito" ? 54 : 48;
        if (pulse) a.ultimateVictims.add(b);
      }
      if (id === "sora") {
        if (t >= 30 && t <= 42 && !a.ultimateVictims.has(b) && b.y < 10) {
          a.ultimateVictims.add(b);
          b.prisonTicks = 96 - t;
          pulse = true;
          damage = 10;
        }
        if (t === 96 && a.ultimateVictims.has(b)) {
          b.prisonTicks = 0;
          pulse = true;
          finish = true;
          damage = 36;
        }
      }
      if (id === "kade") {
        pulse = t === ultimateRelease(id);
        finish = true;
        damage = 24;
      }
      if (id === "isana") {
        pulse = t >= LEVIATHAN_CRASH && t < LEVIATHAN_CRASH + 4 && !a.ultimateVictims.has(b);
        finish = true;
        damage = 50;
        if (pulse) a.ultimateVictims.add(b);
      }
      if (pulse) hit(a, b, {
        damage,
        fromX: c.x === b.x ? b.x - a.ultimateFacing : c.x,
        knockdown: finish,
        launchVy: id === "kaito" ? 10 : id === "sora" || id === "isana" ? 12 : 9,
        knockVx: finish ? id === "kade" ? 10 : id === "bastion" ? 5 : id === "kaito" ? 11 : id === "isana" ? 6 : 3 : 0,
        fall: finish ? 70 : 0,
        guard: finish ? 60 : 8
      });
    }
  }
}

// src/boss-gait-cycle.ts
var BOSS_GAIT_DISTANCE = {
  warden: { walk: 82, run: 142 },
  glasswitch: { walk: 72, run: 128 },
  regent: { walk: 84, run: 148 },
  sevrin: { walk: 78, run: 136 }
};
var HERO_GAIT_DISTANCE = {
  ronin: { walk: 64, run: 114 },
  kaito: { walk: 64, run: 116 },
  bastion: { walk: 66, run: 118 },
  kade: { walk: 66, run: 120 },
  sora: { walk: 64, run: 116 },
  isana: { walk: 66, run: 118 }
};
function advanceBossGait(phase, distance, cycleDistance) {
  return (phase + Math.max(0, distance) / cycleDistance) % 1;
}

// src/weapons.ts
var WEAPONS = {
  bat: { cls: "light", label: "Bat", durability: 8, swingDamage: 16, throwDamage: 14, throwVx: 10, throwVy: 3, gravity: 0.3, breaks: false, weight: 3 },
  knife: { cls: "light", label: "Knife", durability: 10, swingDamage: 10, throwDamage: 16, throwVx: 13, throwVy: 0.8, gravity: 0.12, breaks: false, weight: 2 },
  bottle: { cls: "thrown", label: "Bottle", durability: 1, throwDamage: 14, throwVx: 9, throwVy: 2.5, gravity: 0.3, breaks: true, weight: 2 },
  stone: { cls: "heavy", label: "Stone", durability: 6, throwDamage: 24, throwVx: 7, throwVy: 4.5, gravity: 0.4, breaks: false, weight: 1 },
  box: { cls: "heavy", label: "Crate", durability: 1, throwDamage: 20, throwVx: 7.5, throwVy: 4, gravity: 0.4, breaks: true, weight: 1 },
  milk: { cls: "drink", label: "Milk", durability: 1, throwDamage: 0, throwVx: 0, throwVy: 0, gravity: 0.3, breaks: true, heal: 30, weight: 1 },
  beer: { cls: "drink", label: "Beer", durability: 1, throwDamage: 0, throwVx: 0, throwVy: 0, gravity: 0.3, breaks: true, mp: 50, weight: 1 }
};
var DRINK_TICKS = 56;
var PICKUP_TICKS = 12;
var smoothStep = (t) => {
  const k = Math.max(0, Math.min(1, t));
  return k * k * (3 - 2 * k);
};

// src/item-gait-cycle.ts
var ITEM_GAIT_DISTANCE = {
  ronin: { walk: 60, run: 108, heavy: 44 },
  kaito: { walk: 62, run: 110, heavy: 44 },
  bastion: { walk: 58, run: 104, heavy: 42 },
  kade: { walk: 64, run: 114, heavy: 46 },
  sora: { walk: 60, run: 108, heavy: 44 },
  isana: { walk: 62, run: 110, heavy: 44 },
  "enemy-warden": { walk: 70, run: 122, heavy: 48 },
  "enemy-glasswitch": { walk: 64, run: 114, heavy: 46 },
  "enemy-regent": { walk: 72, run: 126, heavy: 50 },
  "enemy-sevrin": { walk: 68, run: 120, heavy: 48 }
};
function itemGaitDistance(id, state, weapon) {
  const distance = ITEM_GAIT_DISTANCE[id];
  if (!weapon || !distance || state !== "walk" && state !== "run") return void 0;
  return WEAPONS[weapon].cls === "heavy" ? distance.heavy : distance[state];
}

// src/input.ts
var EMPTY_INTENT = {
  ultimate: false,
  projectile: false,
  moveX: 0,
  moveZ: 0,
  attack: false,
  attackHeld: false,
  jump: false,
  defend: false,
  guard: false,
  command: null,
  runX: 0
};

// src/fighter.ts
var Z_MIN = 350;
var Z_MAX = 470;
var WORLD_W = 1600;
var GRAVITY = 0.55;
var JUMP_VY = 9.5;
var MULTI_SEG = 10;
var MOVE_STATES = /* @__PURE__ */ new Set([
  "dashatk",
  "uppercut",
  "multihit",
  "blink",
  "counter",
  "counterstrike",
  "slam",
  "whirl",
  "charge",
  "leap",
  "dive",
  "sweep",
  "special",
  "rush",
  "cast",
  "pressure"
]);
var ATTACK_ENTRY = /* @__PURE__ */ new Set(["ultimate", "powerup", "special", "punch1", "punch2", "finisher", "swing", "throwatk", "runatk", "jumpatk"]);
var ATTACKS = {
  punch1: { startup: 4, active: 4, recovery: 8, damage: 7, reach: 44, knockdown: false, fall: 20, guard: 16, stepPx: 1.2 },
  punch2: { startup: 4, active: 4, recovery: 10, damage: 9, reach: 54, knockdown: false, fall: 20, guard: 16, stepPx: 1.6 },
  finisher: { startup: 10, active: 6, recovery: 14, damage: 0, reach: 54, knockdown: true, launchVy: 6, knockVx: 1.5, fall: 70, guard: 60 },
  runatk: { startup: 8, active: 12, recovery: 16, damage: 14, reach: 49, knockdown: true, knockVx: 9, fall: 70, guard: 60 },
  jumpatk: { startup: 8, active: 10, recovery: 0, damage: 12, reach: 45, knockdown: true, launchVy: 3, knockVx: 4.5, fall: 70, guard: 30 },
  special: { startup: 18, active: 6, recovery: 14, damage: 0, reach: 0, knockdown: false },
  uppercut: { startup: 5, active: 12, recovery: 0, damage: 0, reach: 40, knockdown: true, knockVx: 2, guard: 60 },
  dashatk: { startup: 4, active: 16, recovery: 10, damage: 0, reach: 47, knockdown: true, knockVx: 6, guard: 60 },
  swing: { startup: 6, active: 5, recovery: 12, damage: 16, reach: 64, knockdown: true, stepPx: 1, knockVx: 4, fall: 70, guard: 60 },
  throwatk: { startup: 6, active: 2, recovery: 10, damage: 0, reach: 0, knockdown: false },
  // Grab strikes and throws: timing only (reach 0) — the grab resolver applies them to the held victim
  catchpunch: { startup: 5, active: 3, recovery: 8, damage: 0, reach: 0, knockdown: false },
  throwing: { startup: 8, active: 4, recovery: 12, damage: 0, reach: 0, knockdown: false },
  // Move archetypes (damage/knockdown/reach get merged from the active MoveSpec)
  multihit: { startup: 3, active: 4, recovery: 3, damage: 0, reach: 50, knockdown: false, guard: 12, knockVx: 2 },
  blink: { startup: 12, active: 5, recovery: 10, damage: 0, reach: 60, knockdown: true, knockVx: 4, guard: 60 },
  counter: { startup: 999, active: 0, recovery: 0, damage: 0, reach: 0, knockdown: false },
  counterstrike: { startup: 3, active: 6, recovery: 10, damage: 0, reach: 70, knockdown: true, knockVx: 5, guard: 60 },
  slam: { startup: 14, active: 3, recovery: 16, damage: 0, reach: 0, knockdown: true, knockVx: 4, guard: 60 },
  whirl: { startup: 4, active: 40, recovery: 8, damage: 0, reach: 62, knockdown: false, bothSides: true, guard: 10, knockVx: 3, fall: 5 },
  charge: { startup: 30, active: 5, recovery: 14, damage: 0, reach: 80, knockdown: true, knockVx: 8, guard: 60 },
  leap: { startup: 999, active: 0, recovery: 0, damage: 0, reach: 0, knockdown: true },
  dive: { startup: 0, active: 999, recovery: 0, damage: 0, reach: 58, knockdown: true, knockVx: 5, guard: 60 },
  sweep: { startup: 5, active: 5, recovery: 12, damage: 0, reach: 80, knockdown: true, ignoreBlock: true, knockVx: 3, fall: 70 },
  rush: { startup: 10, active: 36, recovery: 16, damage: 0, reach: 46, knockdown: true, knockVx: 6, guard: 60, fall: 70, effect: "burn" },
  cast: { startup: 12, active: 4, recovery: 18, damage: 0, reach: 0, knockdown: false }
};
var HURT_TICKS = 14;
var LYING_TICKS = 36;
var GETUP_TICKS = 16;
var INVULN_TICKS = 12;
var DIZZY_TICKS = 56;
var GUARDBREAK_TICKS = 18;
var JUMPSQUAT_TICKS = 6;
var LAND_TICKS = 6;
var SKID_TICKS = 8;
var FALL_DIZZY_AT = 40;
var FALL_KO_AT = 60;
var FALL_DECAY = 0.25;
var GUARD_BREAK_AT = 40;
var GUARD_DECAY = 0.25;
var GUARD_HIT_SET = 45;
var DEFEND_TICKS = 24;
var DEFEND_CANCEL = 10;
var GUARD_BUFFER = 6;
var BOUNCE_VY = -5.2;
var BOUNCE_VX = 6;
var GRAB_REACH = 40;
var GRAB_LANE = 16;
var GRAB_DIST = 40;
var GRAB_HOLD = 100;
var GRAB_MAX_HITS = 3;
var GRAB_MASH_TICKS = 5;
var THROW_VX = 8.5;
var THROW_VY = 4;
var THROW_BODY_DAMAGE = 10;
var HARPOON_TICKS = 120;
var REEL_TICKS = 90;
var ROLL_TICKS = 20;
var ROLL_INVULN = 14;
var FLIP_MIN_T = 6;
var JUGGLE_MAX = 3;
var JUGGLE_SCALE = 0.7;
var RECOVERABLE = 0.35;
var HP_REGEN = 0.02;
var HP_REGEN_DELAY = 90;
var MP_REGEN_FLOOR = 0.35;
var MP_PER_DAMAGE = 0.2;
var MP_PER_HIT_CAP = 3;
var BURN_TICKS = 90;
var FREEZE_TICKS = 100;
var FREEZE_MASH_TICKS = 6;
var CHAIN_SHOTS = 2;
var EXTRA_HITS = 3;
var EXTRA_HIT_MP = 5;
var AIR_MOVES = /* @__PURE__ */ new Set(["projectile", "volley", "homing", "dash_slash", "uppercut", "multi_hit", "flurry", "blink_strike", "dive_kick", "leap_slam"]);
var SHOTS = /* @__PURE__ */ new Set(["projectile", "volley", "homing"]);
var SWEEPS = /* @__PURE__ */ new Set(["dashatk", "rush", "dive", "whirl", "multihit", "runatk", "charge", "uppercut"]);
var Fighter = class {
  constructor(name, def, x, z, facing, color) {
    this.y = 0;
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.gaitPhase = 0;
    this.hp = 100;
    this.maxHp = 100;
    this.mp = 60;
    this.maxMp = 100;
    this.ultimateCharge = 0;
    this.ultimateAge = -1;
    this.ultimateX = 0;
    this.ultimateZ = 400;
    this.ultimateFacing = 1;
    this.ultimateResolvedAge = -1;
    this.ultimateVictims = /* @__PURE__ */ new Set();
    this.slowTicks = 0;
    this.prisonTicks = 0;
    this.powerTicks = 0;
    this.state = "idle";
    this.t = 0;
    // ticks in current state
    this.freeze = 0;
    // hitstop
    this.hitRegistered = false;
    this.hitVictims = /* @__PURE__ */ new Set();
    // rivals the current swing (or sweep window) already struck
    this.comboFacing = 0;
    this.actionBuffer = null;
    this.comboQueued = false;
    // one follow-up tap; consumed on the next attack or cleared by interruption
    this.usedAirAttack = false;
    this.wantsBlast = false;
    // set during special active frames; game spawns projectile
    this.wantsThrow = false;
    // set during throwatk; game spawns the flying bottle
    this.wantsBlink = false;
    // blink_strike: game teleports us behind the opponent this tick
    this.wantsSlam = false;
    // ground/leap slam: game applies the radius hit this tick
    // Catch / throw (resolved in grab.ts, which knows the other fighters)
    this.grabbed = null;
    // catcher: the victim being held
    this.grabbedBy = null;
    // victim: who holds it
    this.grabTicks = 0;
    // catcher: hold time left
    this.grabHits = 0;
    // catcher: strikes landed during this hold
    this.throwDir = 1;
    // catcher: direction chosen for the throw
    this.mash = 0;
    // victim: struggle presses since the resolver last looked
    this.struggleX = 0;
    // victim: last stick direction, so a flick counts once
    this.wantsGrabHit = false;
    // catcher: a grab strike lands this tick
    this.wantsRelease = false;
    // catcher: the throw lets go this tick
    this.thrownBy = null;
    // airborne thrown body: its thrower (the body hurts enemies)
    this.throwDamage = 0;
    // thrown body: damage taken when it hits the ground
    this.wantsThrowLand = false;
    // thrown body: first ground contact this tick
    this.throwHits = /* @__PURE__ */ new Set();
    // thrown body: enemies it already crashed into
    this.weapon = null;
    this.weaponHp = 0;
    // durability left on the held weapon
    this.weaponUses = 1;
    // drink: share still in the bottle (0..1)
    this.thrownKind = null;
    // the item that left the hand during this throw
    // Command move in progress
    this.activeMove = null;
    this.moveCmd = null;
    this.segIndex = 0;
    // multi_hit: which slash; fall: phase (0 flying, 1 bounced, 2 KO-collapse)
    this.armored = false;
    // armored_charge wind-up: hits deal damage but don't interrupt
    this.hidden = false;
    // blink_strike: not drawn while phased out
    // LF2 rhythm counters
    this.fallPts = 0;
    // accumulated fall points: > 40 dizzy, > 60 knockdown
    this.guardPts = 0;
    // accumulated guard points: > 60 guard break
    this.invuln = 0;
    // wake-up invincibility ticks
    this.guardBuffer = 0;
    // ticks a GUARD tap waits for the fighter to be free to raise its guard
    this.defendHeld = false;
    // last tick's GUARD button, so held-only intents still show the press
    this.finisherOppositeReady = false;
    this.finisherReady = false;
    // game sets it: the opponent is dizzy / guard-broken and in reach
    this.dashing = false;
    // run-jump: the next jump attack carries the dash bonus
    this.pendingVx = 0;
    // jump velocity applied when the jumpsquat ends
    this.pendingVy = 0;
    this.bigLaunch = false;
    // launched by a >= 9 vy hit: higher bounce
    this.hitSeq = 0;
    this.hit = null;
    // last hit record (presentation)
    this.hpCap = 100;
    // recoverable ceiling (the dark-red bar): hp regenerates up to it
    this.regenDelay = 0;
    this.juggle = 0;
    // hits taken during the current airborne tumble
    this.burnTicks = 0;
    this.airMove = false;
    // the current move or throw started in the air
    this.chain = 0;
    // extra projectiles fired during this cast
    this.extraHits = 0;
    // strikes added to this multi-hit
    this.spinExtra = 0;
    // cyclone: ticks of spin added by holding attack
    this.wantsTrail = false;
    // fire rush: drop a burning patch here this tick (skills.ts)
    this.wantsGeyser = false;
    // frost geyser: pick the eruption point this tick (skills.ts)
    this.wantsPressure = false;
    this.pressureX = 0;
    this.pressureZ = 0;
    this.pressureFacing = 1;
    this.wantsMirror = false;
    // tide mirror: spawn the clones this tick (the game / match)
    // Harpoon Line (projectiles.ts flies the harpoon and hauls the line; segIndex 1 = hauling, >= 2 = back since that tick)
    this.lineOut = false;
    // thrower: the harpoon is out on its line
    this.reelTarget = null;
    // thrower: the hooked rival being dragged in
    this.reeledBy = null;
    // hooked rival: whose line holds it
    this.cloneOf = null;
    // a mirror clone copies this fighter's moves
    this.cloneTicks = 0;
    this.damageScale = 1;
    // clones hit for half
    this.wraith = false;
    this.pickupX = 0;
    // where the item being picked up lay
    this.pickupZ = 0;
    this.pickupStartX = 0;
    this.pickupStartZ = 0;
    this.pickupDrift = 0;
    this.pickupInput = null;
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
  get powered() {
    return this.powerTicks > 0;
  }
  earnUltimate(damage) {
    if (!this.isUltimate && this.alive && !this.cloneOf) this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.max(0, damage) * 0.6);
  }
  /** Damage this fighter dealt: ultimate charge plus a little MP (LF2 fighters refill mostly by waiting). */
  creditDamage(damage) {
    this.earnUltimate(damage);
    if (damage > 0 && this.alive && !this.isUltimate && !this.cloneOf) this.mp = Math.min(this.maxMp, this.mp + Math.min(MP_PER_HIT_CAP, damage * MP_PER_DAMAGE));
  }
  get isUltimate() {
    return this.ultimateAge >= 0 || this.state === "powerup" || this.powered || !!this.activeMove?.ultimate;
  }
  get ultimateReady() {
    return !this.isUltimate && this.alive && this.ultimateCharge >= 100 && this.mp >= 80;
  }
  get alive() {
    return this.hp > 0;
  }
  get invulnerable() {
    if (this.state === "blink" && this.t < (this.activeMove?.invulnTicks ?? 12)) return true;
    if (this.state === "roll" && this.t < ROLL_INVULN || this.state === "flip") return true;
    return this.state === "lying" || this.state === "getup" || this.invuln > 0;
  }
  /** A falling body takes a few more hits before it lands (thrown bodies and KO collapses do not). */
  get juggleable() {
    return this.state === "fall" && this.segIndex !== 2 && !this.thrownBy && this.y > 2 && this.juggle < JUGGLE_MAX;
  }
  /** Whether any attack can land right now (projectiles, ultimates, items and thrown bodies ask this). */
  get hittable() {
    if (!this.alive || this.invulnerable) return false;
    return this.state === "fall" ? this.juggleable : true;
  }
  /** Jump while tumbling after a knockdown: land on your feet instead of the floor. */
  get canFlip() {
    return this.state === "fall" && this.segIndex === 0 && this.t >= FLIP_MIN_T && this.y > 8 && this.alive && !this.thrownBy;
  }
  get heavyCarry() {
    return !!this.weapon && WEAPONS[this.weapon].cls === "heavy";
  }
  /** LF2: MP recovers slowly at full health and faster the closer you are to losing. */
  get mpRegenScale() {
    return MP_REGEN_FLOOR + (1 - MP_REGEN_FLOOR) * (1 - Math.max(0, this.hp) / this.maxHp);
  }
  /** Strikes in the current multi-hit, including the ones added by holding attack. */
  get moveHits() {
    return (this.activeMove?.hits ?? 3) + this.extraHits;
  }
  /** Tick within the current animation segment (multi-hit restarts per slash). */
  get segLen() {
    return this.activeMove?.segTicks ?? MULTI_SEG;
  }
  get animT() {
    return this.state === "multihit" ? this.t % this.segLen : this.t;
  }
  /** Frame data for a state, with this character's overrides applied. */
  getSpec(state) {
    if (state === "pressure" && this.activeMove) {
      const m2 = this.activeMove;
      return { startup: m2.delay ?? 24, active: m2.archetype === "backpressure" ? 8 : m2.ticks ?? 12, recovery: 24, damage: 0, reach: 0, knockdown: false };
    }
    if (state === "counterstrike" && this.activeMove?.archetype === "ironclad_reversal") return { startup: 6, active: 1, recovery: 24, damage: 0, reach: 0, knockdown: true };
    const base = ATTACKS[state];
    if (!base) return void 0;
    const over = this.def.attackOverrides?.[state];
    let spec = over ? { ...base, ...over } : base;
    if (state === "swing" && this.weapon === "knife") spec = { ...spec, startup: 3, active: 4, recovery: 8, reach: 50, knockdown: false, fall: 25, guard: 20, knockVx: 2, stepPx: 1.4 };
    const thrown = this.thrownKind ?? this.weapon;
    if (state === "throwatk" && thrown && WEAPONS[thrown].cls === "heavy") spec = { ...spec, startup: 10, recovery: 14 };
    const m = this.activeMove;
    if (m && MOVE_STATES.has(state) && state === this.state) {
      spec = { ...spec, damage: m.damage, knockdown: m.knockdown ?? spec.knockdown };
      if (m.knockVx !== void 0) spec.knockVx = m.knockVx;
      if (m.fall !== void 0) spec.fall = m.fall;
      if (m.guard !== void 0) spec.guard = m.guard;
      if (m.launchVy) spec.launchVy = m.launchVy;
      if (state === "multihit") {
        const last = this.segIndex >= this.moveHits - 1;
        spec = { ...spec, knockdown: last && (m.finisherKnockdown ?? m.knockdown ?? true) };
        if (!last) {
          spec.launchVy = void 0;
          spec.fall = 5;
        }
        const seg = this.segLen;
        if (seg < MULTI_SEG) spec = { ...spec, startup: 3, active: Math.max(2, seg - 5), recovery: 2 };
      }
      if (state === "dashatk") spec = { ...spec, active: m.ticks ?? 16, bothSides: !!m.passThrough };
      if (state === "whirl") {
        spec = { ...spec, active: (m.ticks ?? 40) + this.spinExtra };
        const last = spec.startup + spec.active - (m.hitInterval ?? 10);
        if (m.archetype === "cyclone" && this.t >= last) spec = { ...spec, knockdown: true, launchVy: 8, knockVx: 4, fall: 70 };
      }
      if (state === "rush") spec = { ...spec, active: m.ticks ?? 36 };
      if (state === "charge") spec = { ...spec, startup: m.chargeTicks ?? 30 };
      if (state === "slam") spec = { ...spec, recovery: 16 + (m.selfStunTicks ?? 0) };
    }
    return spec;
  }
  get attacking() {
    return this.getSpec(this.state);
  }
  /** A sweeping move keeps its blade out after a hit, for the next rival in its path. */
  get sweeping() {
    return SWEEPS.has(this.state);
  }
  get inActiveFrames() {
    if (this.state === "counterstrike" && this.activeMove?.archetype === "ironclad_reversal") return false;
    if (this.state === "pressure") return false;
    if (this.state === "special") return false;
    const a = this.attacking;
    if (!a || this.state === "multihit" && this.segIndex >= this.moveHits) return false;
    const spent = this.hitRegistered && !this.sweeping;
    if (this.state === "dive") return this.vy < 0 && this.y > 0 && !spent;
    const t = this.animT;
    return t >= a.startup && t < a.startup + a.active && !spent;
  }
  /** A protected target never spends the swing; it can connect later in the same active window. */
  canStrike(target) {
    return target.hittable && this.inActiveFrames && !this.hitVictims.has(target);
  }
  setState(s) {
    if ((s === "walk" || s === "run") && this.state !== "walk" && this.state !== "run") this.gaitPhase = 0;
    this.state = s;
    if (s !== "pickup") this.pickupInput = null;
    this.t = 0;
    this.hitRegistered = false;
    this.hitVictims.clear();
    this.comboQueued = false;
    this.comboFacing = 0;
    if (ATTACK_ENTRY.has(s) || MOVE_STATES.has(s) || ["hurt", "dizzy", "guardbreak", "fall", "caught", "frozen", "victory"].includes(s)) this.actionBuffer = null;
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
    if (s !== "special") this.lineOut = false;
    this.spinExtra = 0;
    this.armored = false;
    this.hidden = false;
    this.airMove = false;
    this.chain = 0;
    this.extraHits = 0;
    if (s !== "fall") this.juggle = 0;
    if (s !== "fall" && s !== "lying") this.burnTicks = 0;
    if (s === "throwatk") this.thrownKind = null;
    if (!MOVE_STATES.has(s)) {
      this.activeMove = null;
      this.moveCmd = null;
      this.segIndex = 0;
    }
    if (s === "lying") {
      this.fallPts = 0;
      this.guardPts = 0;
    }
    if (!(s === "jumpsquat" || s === "jump" || s === "jumpatk")) this.dashing = false;
    if (ATTACK_ENTRY.has(s) || MOVE_STATES.has(s)) this.invuln = 0;
    if (s === "punch1" || s === "punch2" || s === "finisher" || s === "swing" || s === "runatk") this.vz = 0;
  }
  /** Winner's pose after a KO: holds until the round resets. */
  celebrate() {
    if (this.state !== "victory") {
      this.setState("victory");
      this.vx = 0;
      this.vz = 0;
    }
  }
  /**
   * Called by the game when this fighter picks up a loose item: it steps onto the item's spot (a
   * running pickup slides in) and scoops it up.
   */
  grab(kind, durability = WEAPONS[kind].durability, uses = 1, at) {
    const carry = this.state === "run" ? this.vx * 0.5 : 0;
    this.weapon = kind;
    this.weaponHp = durability;
    this.weaponUses = uses;
    this.setState("pickup");
    this.pickupStartX = this.x;
    this.pickupStartZ = this.z;
    this.pickupDrift = carry * 2;
    this.pickupInput = null;
    this.pickupX = at?.x ?? this.x;
    this.pickupZ = at?.z ?? this.z;
    if (Math.abs(this.pickupX - this.x) > 8) this.facing = this.pickupX > this.x ? 1 : -1;
    this.vx = carry;
    this.vz = 0;
  }
  /** Restore HP (milk): it also lifts the recoverable cap. */
  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.hpCap = Math.max(this.hp, Math.min(this.maxHp, this.hpCap + amount));
  }
  /** Walked into a dizzy enemy (grab.ts found the pair): hold it. */
  startCatch(victim) {
    this.grabbed = victim;
    this.grabTicks = GRAB_HOLD;
    this.grabHits = 0;
    this.vx = 0;
    this.vz = 0;
    this.setState("catching");
    victim.grabbedBy = this;
    victim.fallPts = 0;
    victim.vx = 0;
    victim.vz = 0;
    victim.vy = 0;
    victim.setState("caught");
  }
  /** Harpoon Line struck `victim` cleanly: it is hooked and hauled in on the line, then caught. */
  hook(victim) {
    this.reelTarget = victim;
    this.segIndex = 1;
    victim.reeledBy = this;
    victim.vx = 0;
    victim.vz = 0;
    victim.vy = 0;
    victim.y = 0;
    victim.fallPts = 0;
    victim.setState("caught");
  }
  /** The line lets go of whatever it held: the thrower was interrupted or the rival was knocked away. */
  unhook() {
    const v = this.reelTarget;
    this.reelTarget = null;
    if (this.state === "special" && this.segIndex === 1) this.segIndex = 0;
    if (v && v.reeledBy === this) {
      v.reeledBy = null;
      if (v.state === "caught" && !v.grabbedBy) {
        v.setState("hurt");
        v.vx = 0;
      }
    }
  }
  /** The hold ends without a throw: timeout, a struggle, or the catcher was interrupted. */
  endCatch() {
    this.grabbed = null;
    this.grabTicks = 0;
    if (this.state === "catching") this.setState("idle");
  }
  /** A held victim is let go: it staggers away from `fromX`. */
  breakFree(fromX) {
    this.grabbedBy = null;
    if (this.state !== "caught") return;
    this.y = 0;
    this.fallPts = 0;
    this.setState("hurt");
    this.vx = (this.x >= fromX ? 1 : -1) * 2;
  }
  /** The throw's release frame: the victim flies the chosen way and takes `damage` when it lands. */
  throwVictim(victim, damage) {
    const dir = this.throwDir;
    this.facing = dir;
    this.grabbed = null;
    this.grabTicks = 0;
    victim.grabbedBy = null;
    victim.x = Math.max(30, Math.min(WORLD_W - 30, this.x + dir * 18));
    victim.z = this.z;
    victim.facing = -dir;
    victim.setState("fall");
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
  update(intent) {
    const gaitX = this.x, gaitZ = this.z;
    if (this.slowTicks > 0) this.slowTicks--;
    if (this.ultimateAge >= 0) {
      this.ultimateAge++;
      if (!this.alive || this.ultimateAge >= ultimateDuration(ultimateId(this.def))) this.ultimateAge = -1;
    }
    if (this.prisonTicks > 0) {
      this.prisonTicks--;
      if (!this.alive || ["fall", "lying", "getup"].includes(this.state)) this.prisonTicks = 0;
      else {
        intent = EMPTY_INTENT;
        this.vx = this.vz = 0;
      }
    }
    if (intent.guard || intent.defend && !this.defendHeld) this.guardBuffer = GUARD_BUFFER;
    this.defendHeld = intent.defend;
    if (intent.attack && (this.state === "punch1" || this.state === "punch2" || this.state === "finisher")) {
      this.comboQueued = true;
      this.comboFacing = intent.moveX;
    }
    if (this.alive && this.bufferWindow() && (!["punch1", "punch2", "finisher"].includes(this.state) && intent.attack || intent.jump || intent.command || intent.projectile || intent.ultimate))
      this.actionBuffer = { intent: { ...intent }, life: 6 };
    if (this.freeze > 0) {
      this.freeze--;
      return;
    }
    this.t++;
    if (!this.alive) this.powerTicks = 0;
    if (this.powerTicks > 0) this.powerTicks--;
    if (this.alive && !this.isUltimate) this.ultimateCharge = Math.min(100, this.ultimateCharge + 100 / 3600);
    this.mp = Math.min(this.maxMp, this.mp + this.def.mpRegen * this.mpRegenScale);
    if (this.alive) {
      if (this.regenDelay > 0) this.regenDelay--;
      else if (this.hp < this.hpCap) this.hp = Math.min(this.hpCap, this.hp + HP_REGEN);
    }
    if (this.burnTicks > 0) {
      this.burnTicks--;
      if (this.state !== "fall" && this.state !== "lying") this.burnTicks = 0;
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
    switch (this.state) {
      case "ultimate":
        this.vx = this.vz = 0;
        if (this.t >= (bossSignature(this)?.recover ?? (this.def.id === "ronin" ? 54 : this.def.id === "isana" ? 64 : 60))) this.setState("idle");
        break;
      case "powerup":
        this.vx = this.vz = 0;
        this.armored = true;
        if (this.t >= ultimateRelease(this.def.id)) {
          this.setState("idle");
          this.powerTicks = 720;
        }
        break;
      case "idle":
      case "walk":
        this.groundControl(intent);
        break;
      case "run": {
        if (this.tryCommand(intent)) break;
        if (intent.walkOnly) {
          this.setState("walk");
          this.groundControl(intent);
          break;
        }
        const dir = this.facing;
        if (this.takeGuard()) {
          this.setState("roll");
          this.vx = this.def.runSpeed * dir * 1.25;
          this.vz = 0;
          break;
        }
        if (intent.attack) {
          const cls = this.weapon ? WEAPONS[this.weapon].cls : null;
          this.setState(cls === "light" || cls === "thrown" ? "throwatk" : "runatk");
          break;
        }
        if (intent.jump) {
          this.dashing = true;
          this.startJump(this.def.runSpeed * dir * 1.7, 5.5);
          break;
        }
        if (intent.moveX === -dir || intent.moveX === 0 && this.t > 6) {
          this.setState("skid");
          this.vx = this.def.runSpeed * dir * 0.6;
          break;
        }
        this.vx = this.def.runSpeed * dir;
        this.vz = intent.moveZ * this.def.walkSpeedZ * 0.55;
        this.applyVelocity();
        break;
      }
      case "roll":
        this.x += this.vx;
        this.vx *= 0.93;
        this.clampPosition();
        if (this.t >= ROLL_TICKS) {
          this.vx = 0;
          this.setState("idle");
        }
        break;
      case "skid": {
        this.x += this.vx;
        this.vx *= 0.72;
        this.vz = 0;
        this.clampPosition();
        if (this.t >= 3 && (intent.jump || this.guardBuffer > 0 || intent.attack || intent.runX !== 0 || intent.command)) {
          this.vx = 0;
          this.groundControl(intent);
          break;
        }
        if (this.t >= SKID_TICKS) {
          this.vx = 0;
          this.setState("idle");
        }
        break;
      }
      case "defend":
        if (this.vx !== 0) {
          this.x += this.vx;
          this.decelX(0.3);
          this.clampPosition();
        }
        this.vz = 0;
        if (this.tryCommand(intent)) break;
        if (this.t >= 6 && this.takeGuard()) this.t = 0;
        if (this.t >= DEFEND_TICKS) {
          this.setState("idle");
          break;
        }
        if (this.t >= DEFEND_CANCEL && (intent.attack || intent.jump || intent.runX !== 0)) {
          this.setState("idle");
          this.groundControl(intent);
        }
        break;
      case "jumpsquat":
        if (this.t >= JUMPSQUAT_TICKS) {
          this.vy = this.pendingVy;
          this.vx = this.pendingVx;
          this.usedAirAttack = false;
          this.setState("jump");
        }
        break;
      case "jump": {
        this.airSteer(intent);
        this.airPhysics();
        if (this.tryCommand(intent)) break;
        if (intent.attack && !this.usedAirAttack) {
          this.aim(intent.moveX);
          this.usedAirAttack = true;
          const cls = this.weapon ? WEAPONS[this.weapon].cls : null;
          if (cls === "light" || cls === "thrown") {
            this.setState("throwatk");
            this.airMove = true;
          } else this.setState("jumpatk");
          break;
        }
        if (this.y <= 0 && this.vy <= 0) this.land();
        break;
      }
      case "jumpatk": {
        this.airSteer(intent);
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) this.land();
        break;
      }
      case "land":
        if (this.tryCommand(intent)) break;
        if (this.takeGuard()) {
          this.setState("defend");
          break;
        }
        if (intent.jump) {
          this.startJump(intent.moveX * this.def.walkSpeed * 1.9);
          break;
        }
        if (this.t >= LAND_TICKS) this.setState("idle");
        break;
      case "punch1":
      case "punch2":
      case "finisher": {
        const a = this.attacking;
        const finisher = this.state === "finisher";
        if (!finisher && this.t >= a.startup && this.tryCommand(intent)) break;
        this.attackStep(a);
        const linkAt = a.startup + a.active + (finisher ? a.recovery : Math.ceil(a.recovery / 2));
        if (this.comboQueued && this.t >= linkAt) {
          this.aim(this.comboFacing || intent.moveX);
          const next = !finisher && this.finisherReady ? "finisher" : this.state === "punch1" ? "punch2" : "punch1";
          this.setState(next);
        } else if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "swing": {
        const a = this.attacking;
        this.attackStep(a);
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "runatk": {
        const a = this.attacking;
        if (this.t >= a.startup && this.tryCommand(intent)) break;
        if (this.t === a.startup - 2) this.vx = 10 * this.facing;
        this.x += this.vx;
        this.decelX(0.5);
        this.clampPosition();
        if (this.t >= a.startup + a.active + a.recovery) {
          this.vx = 0;
          this.setState("idle");
        }
        break;
      }
      case "special": {
        const a = this.getSpec("special");
        const vm = this.activeMove;
        if (vm?.archetype === "harpoon") {
          this.vx = 0;
          this.vz = 0;
          if (this.t === a.startup) {
            this.wantsBlast = true;
            this.lineOut = true;
          }
          if (this.t > a.startup) {
            if (this.lineOut && this.t > HARPOON_TICKS) this.lineOut = false;
            if (!this.lineOut && !this.reelTarget) {
              if (this.segIndex < 2) this.segIndex = this.t;
              else if (this.t >= this.segIndex + a.recovery) this.setState("idle");
            }
          }
          break;
        }
        if (this.t === a.startup) this.wantsBlast = true;
        if (vm?.archetype === "volley") {
          const every = vm.every ?? 7, cost2 = vm.extraMp ?? 5;
          if (this.t > a.startup && (this.t - a.startup) % every === 0 && (intent.attackHeld || intent.attack) && this.chain < (vm.shots ?? 6) - 1 && this.mp >= cost2) {
            this.mp -= cost2;
            this.chain++;
            this.wantsBlast = true;
          }
          if (this.airMove) this.airShotStep(intent);
          if (this.t >= a.startup + this.chain * every + a.active + a.recovery) this.setState("idle");
          break;
        }
        const cost = Math.ceil((this.activeMove ? this.moveCost(this.activeMove) : 28) / 2);
        const again = intent.attack || intent.projectile || intent.command?.trigger === "jump";
        if (again && this.t > a.startup + 2 && this.chain < CHAIN_SHOTS && this.mp >= cost) {
          this.mp -= cost;
          this.chain++;
          this.t = a.startup - 6;
        }
        if (this.airMove) this.airShotStep(intent);
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "uppercut": {
        const a = this.getSpec("uppercut");
        if (this.t === a.startup) {
          this.vy = 9;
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
            this.setState("idle");
          }
        }
        break;
      }
      case "dashatk": {
        const a = this.getSpec("dashatk");
        if (this.t < a.startup + a.active) {
          this.vx = (this.activeMove?.speed ?? 7) * this.facing;
          this.applyVelocity();
          if (this.airMove) this.vy = 0;
        } else if (this.airMove) this.airFall();
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "multihit": {
        const m = this.activeMove;
        const seg = this.segLen, extraCost = m?.extraMp ?? EXTRA_HIT_MP;
        if (intent.attack && this.extraHits < EXTRA_HITS && this.segIndex >= this.moveHits - 2 && this.segIndex < this.moveHits - 1 && this.mp >= extraCost) {
          this.extraHits++;
          this.mp -= extraCost;
        }
        const hits = this.moveHits;
        if (this.t > 1 && this.t % seg === 1) {
          this.segIndex++;
          this.hitRegistered = false;
          this.hitVictims.clear();
        }
        if (this.segIndex < hits) {
          this.vx = (m?.stepPx ?? 20) / seg * this.facing;
          this.applyVelocity();
        }
        if (this.airMove) {
          if (this.segIndex < hits) this.vy = 0;
          else this.airFall();
        }
        if (this.t >= hits * seg + 6) this.setState("idle");
        break;
      }
      case "dive": {
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) {
          this.vx = 0;
          this.vy = 0;
          this.y = 0;
          this.setState("land");
        }
        break;
      }
      case "sweep": {
        const a = this.getSpec("sweep");
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "blink": {
        const a = this.getSpec("blink");
        const phase = this.activeMove?.invulnTicks ?? 12;
        this.hidden = this.t < phase - 3;
        if (this.t === phase - 3) this.wantsBlink = true;
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "counter": {
        this.vx = 0;
        this.vz = 0;
        if (this.t >= (this.activeMove?.windowTicks ?? 30)) this.setState("idle");
        break;
      }
      case "counterstrike": {
        const a = this.getSpec("counterstrike");
        if (this.activeMove?.archetype === "ironclad_reversal") {
          this.vx = this.vz = 0;
          this.armored = this.t <= a.startup + 1;
          if (this.t === a.startup) this.wantsSlam = true;
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "slam": {
        const a = this.getSpec("slam");
        if (this.t === a.startup) this.wantsSlam = true;
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "whirl": {
        const m = this.activeMove;
        const w = this.getSpec("whirl");
        if (m?.archetype === "cyclone" && (intent.attackHeld || intent.attack) && this.t >= w.startup && this.t < w.startup + w.active && this.spinExtra < (m.holdTicks ?? 0) && this.mp >= (m.drain ?? 0.4)) {
          this.spinExtra++;
          this.mp -= m.drain ?? 0.4;
        }
        const a = this.getSpec("whirl");
        if (this.t >= a.startup && this.t < a.startup + a.active) {
          this.vx = (m?.speed ?? 2) * this.facing;
          this.applyVelocity();
          if ((this.t - a.startup) % (m?.hitInterval ?? 10) === 0) {
            this.hitRegistered = false;
            this.hitVictims.clear();
          }
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "rush": {
        const a = this.getSpec("rush");
        this.armored = this.t < a.startup + a.active;
        if (this.t >= a.startup && this.t < a.startup + a.active) {
          this.vx = (this.activeMove?.speed ?? 6.4) * this.facing;
          this.vz = intent.moveZ * this.def.walkSpeedZ * 0.5;
          this.applyVelocity();
          if ((this.t - a.startup) % 5 === 0) this.wantsTrail = true;
        } else {
          this.vx = 0;
          this.vz = 0;
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "pressure": {
        const a = this.getSpec("pressure");
        this.vx = this.vz = 0;
        if (this.t === 1) this.wantsPressure = true;
        if (this.activeMove?.archetype === "backpressure" && this.t >= 12 && this.t < 28) {
          this.vx = -6 * this.pressureFacing;
          this.applyVelocity();
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "cast": {
        const a = this.getSpec("cast");
        this.vx = 0;
        this.vz = 0;
        if (this.t === a.startup) {
          if (this.activeMove?.archetype === "mirror") this.wantsMirror = true;
          else this.wantsGeyser = true;
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "charge": {
        const a = this.getSpec("charge");
        this.armored = this.t < a.startup;
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "leap": {
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) {
          const move = this.activeMove;
          const cmd = this.moveCmd;
          this.vx = 0;
          this.vy = 0;
          this.y = 0;
          this.setState("slam");
          this.activeMove = move;
          this.moveCmd = cmd;
          this.t = this.getSpec("slam").startup - 1;
        }
        break;
      }
      case "throwatk": {
        const a = this.getSpec("throwatk");
        if (this.t === a.startup) {
          this.wantsThrow = true;
          this.thrownKind = this.weapon;
          this.weapon = null;
        }
        if (this.airMove) {
          this.x += this.vx;
          this.clampPosition();
          if (this.airFall()) this.vx = 0;
        }
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "drink": {
        this.vx = 0;
        this.vz = 0;
        const w = this.weapon ? WEAPONS[this.weapon] : null;
        if (w && this.t >= 8 && this.t < 48 && this.t % 5 === 0 && this.weaponUses > 0) {
          const sip = Math.min(this.weaponUses, 5 / 40);
          this.weaponUses -= sip;
          if (w.heal) this.heal(w.heal * sip);
          if (w.mp) this.mp = Math.min(this.maxMp, this.mp + w.mp * sip);
        }
        if (!w || this.t >= DRINK_TICKS) {
          this.weapon = null;
          this.setState("idle");
        }
        break;
      }
      case "frozen":
        this.vx = 0;
        this.vz = 0;
        if (intent.attack || intent.jump || intent.command || intent.moveX !== 0 && intent.moveX !== this.struggleX) this.t += FREEZE_MASH_TICKS;
        this.struggleX = intent.moveX;
        if (this.t >= FREEZE_TICKS) this.setState("idle");
        break;
      case "flip":
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) this.land();
        break;
      case "pickup": {
        const reach = smoothStep(this.t / 8);
        const slide = smoothStep(this.t / PICKUP_TICKS);
        this.x = this.pickupStartX + (this.pickupX - this.pickupStartX) * reach + this.pickupDrift * slide;
        this.z = this.pickupStartZ + (this.pickupZ - this.pickupStartZ) * reach;
        this.clampPosition();
        if (intent.attack || intent.jump || intent.command || intent.guard) this.pickupInput = { ...intent };
        if (this.t >= PICKUP_TICKS) {
          const next = this.pickupInput;
          this.pickupInput = null;
          this.vx = this.vz = 0;
          this.setState("idle");
          if (next?.guard) this.guardBuffer = GUARD_BUFFER;
          this.groundControl(next ? { ...intent, attack: next.attack, jump: next.jump, command: next.command } : intent);
        }
        break;
      }
      case "catching":
        this.vx = 0;
        this.vz = 0;
        if (this.grabTicks > 0) this.grabTicks--;
        if (!this.grabbed) {
          this.setState("idle");
          break;
        }
        if (intent.jump) {
          this.throwDir = intent.moveX || this.facing;
          this.setState("throwing");
        } else if (intent.attack) this.setState("catchpunch");
        break;
      case "catchpunch": {
        const a = this.getSpec("catchpunch");
        this.vx = 0;
        this.vz = 0;
        if (this.grabTicks > 0) this.grabTicks--;
        if (this.t === a.startup) this.wantsGrabHit = true;
        if (this.t >= a.startup + a.active + a.recovery) this.setState(this.grabbed ? "catching" : "idle");
        break;
      }
      case "throwing": {
        const a = this.getSpec("throwing");
        this.vx = 0;
        this.vz = 0;
        if (this.t === a.startup) this.wantsRelease = true;
        if (this.t >= a.startup + a.active + a.recovery) this.setState("idle");
        break;
      }
      case "caught":
        this.vx = 0;
        this.vz = 0;
        this.vy = 0;
        if (intent.attack || intent.jump || intent.command || intent.moveX !== 0 && intent.moveX !== this.struggleX) this.mash++;
        this.struggleX = intent.moveX;
        if (this.reeledBy && !this.grabbedBy && this.t > REEL_TICKS) {
          this.reeledBy = null;
          this.setState("hurt");
        }
        break;
      case "victory":
        break;
      case "hurt":
        if (this.y > 0) this.airPhysics();
        else {
          this.x += this.vx;
          this.vx *= 0.7;
        }
        this.clampPosition();
        if (this.t >= HURT_TICKS) this.setState("idle");
        break;
      case "dizzy":
        this.vx = 0;
        this.vz = 0;
        if (this.t >= DIZZY_TICKS) {
          this.fallPts = 0;
          this.setState("idle");
        }
        break;
      case "guardbreak":
        this.x += this.vx;
        this.decelX(0.05);
        this.clampPosition();
        if (this.t >= GUARDBREAK_TICKS) {
          this.vx = 0;
          this.setState("idle");
        }
        break;
      case "fall": {
        if (intent.jump && this.canFlip) {
          this.startFlip();
          break;
        }
        if (this.segIndex === 2) {
          this.x += this.vx;
          this.vx *= 0.8;
          this.clampPosition();
          if (this.t >= 30) {
            this.vx = 0;
            this.setState("lying");
            this.segIndex = 2;
          }
          break;
        }
        const vyBefore = this.vy;
        this.airPhysics();
        if (this.y <= 0 && this.vy <= 0) {
          if (this.segIndex === 0 && this.thrownBy) this.wantsThrowLand = true;
          const hard = Math.abs(this.vx) >= BOUNCE_VX || vyBefore - GRAVITY <= BOUNCE_VY;
          if (this.segIndex === 0 && hard) {
            this.segIndex = 1;
            this.vy = this.bigLaunch ? 2.8 : 2.1;
            this.vx *= 0.5;
            this.y = 0.5;
          } else {
            this.y = 0;
            this.vx *= 0.6;
            const keep = this.segIndex;
            this.setState("lying");
            this.segIndex = keep >= 1 ? 1 : 0;
          }
        }
        break;
      }
      case "lying":
        if (this.vx !== 0) {
          this.x += this.vx;
          this.decelX(0.6);
          this.clampPosition();
        }
        if (this.t >= LYING_TICKS && this.alive) this.setState("getup");
        break;
      case "getup":
        if (this.t >= GETUP_TICKS) {
          this.invuln = INVULN_TICKS;
          this.setState("idle");
        }
        break;
    }
    if (this.state === "idle" && this.y > 0) {
      this.setState("jump");
      this.usedAirAttack = true;
    }
    if (this.state === "idle" && this.y === 0 && this.alive && this.actionBuffer) {
      const queued = this.actionBuffer.intent;
      this.actionBuffer = null;
      this.groundControl({ ...queued, moveX: intent.moveX || queued.moveX, moveZ: intent.moveZ });
    }
    if (this.actionBuffer && --this.actionBuffer.life <= 0) this.actionBuffer = null;
    if (this.guardBuffer > 0) this.guardBuffer--;
    const gait = (this.def.ultimateId ? BOSS_GAIT_DISTANCE[this.def.ultimateId] : void 0) ?? HERO_GAIT_DISTANCE[this.def.id];
    if (this.state === "walk" || this.state === "run") {
      const cycle = itemGaitDistance(this.def.spriteId ?? this.def.id, this.state, this.weapon) ?? gait?.[this.state];
      const distance = Math.hypot(this.x - gaitX, this.z - gaitZ);
      if (cycle) this.gaitPhase = advanceBossGait(this.gaitPhase, distance, cycle);
    }
  }
  bufferWindow() {
    const duration = { land: LAND_TICKS, getup: GETUP_TICKS, hurt: HURT_TICKS, guardbreak: GUARDBREAK_TICKS, skid: SKID_TICKS, roll: ROLL_TICKS, drink: DRINK_TICKS, counter: this.activeMove?.windowTicks ?? 30, multihit: this.moveHits * this.segLen + 6, powerup: ultimateRelease(this.def.id), ultimate: bossSignature(this)?.recover ?? (this.def.id === "ronin" ? 54 : this.def.id === "isana" ? 64 : 60) };
    if (duration[this.state] !== void 0) return this.t >= duration[this.state] - 6;
    if (["jumpatk", "dive", "leap"].includes(this.state)) return false;
    const a = this.attacking;
    if (this.state === "special" && this.activeMove?.archetype === "harpoon" && this.lineOut) return false;
    const heldVolley = this.state === "special" && this.activeMove?.archetype === "volley" ? this.chain * (this.activeMove.every ?? 7) : 0;
    return !!a && this.t >= a.startup + heldVolley + a.active && this.t >= a.startup + heldVolley + a.active + a.recovery - 6;
  }
  aim(direction) {
    if (direction && direction !== this.facing) {
      this.facing = direction;
      [this.finisherReady, this.finisherOppositeReady] = [this.finisherOppositeReady, this.finisherReady];
    }
  }
  /** Spend a buffered GUARD tap (true when there was one). */
  takeGuard() {
    if (this.guardBuffer <= 0) return false;
    this.guardBuffer = 0;
    return true;
  }
  /** Forward step during a normal's startup + active window; the attacker stands still otherwise. */
  attackStep(a) {
    if (this.t < a.startup + a.active && !this.hitRegistered && (a.stepPx ?? 0) > 0) {
      this.vx = this.facing * a.stepPx;
      this.vz = 0;
      this.applyVelocity();
    } else {
      this.vx = 0;
    }
  }
  /** Bleed |vx| off by `amt` per tick, stopping dead instead of oscillating. */
  decelX(amt) {
    if (this.vx === 0) return;
    const s = Math.sign(this.vx);
    this.vx -= s * amt;
    if (Math.sign(this.vx) !== s || Math.abs(this.vx) < amt) this.vx = 0;
  }
  /** Whether a skill could start right now (touch buttons light up from this). */
  canStartMove(cmd) {
    const spec = this.def.kit[cmd];
    if (!spec || !this.alive || this.heavyCarry || this.mp < this.moveCost(spec)) return false;
    if (this.state === "jump") return AIR_MOVES.has(spec.archetype);
    if (this.y > 0) return false;
    if (["idle", "walk", "run", "defend", "land"].includes(this.state)) return true;
    if (this.state === "skid") return this.t >= 3;
    const a = this.attacking;
    return (this.state === "punch1" || this.state === "punch2" || this.state === "runatk") && !!a && this.t >= a.startup;
  }
  /** Maps a detected D>dir>trigger command onto this character's kit. */
  tryCommand(intent) {
    const airborne = this.y > 0 || this.state === "jump";
    if (intent.ultimate && this.ultimateReady && !airborne && !this.heavyCarry) {
      this.ultimateCharge = 0;
      this.ultimateAge = 0;
      this.ultimateResolvedAge = -1;
      this.ultimateVictims.clear();
      this.ultimateX = this.x;
      this.ultimateZ = this.z;
      this.ultimateFacing = this.facing;
      this.mp -= 80;
      this.setState(ultimateId(this.def) === "kade" ? "powerup" : "ultimate");
      this.armored = true;
      this.weapon = null;
      return true;
    }
    const c = intent.command ?? (intent.projectile ? { dir: this.facing === 1 ? "right" : "left", trigger: "jump" } : null);
    if (!c) return false;
    const horizontal = c.dir === "left" || c.dir === "right";
    let cmd = null;
    if (c.trigger === "attack" && horizontal) cmd = "D>A";
    else if (c.trigger === "attack" && c.dir === "up") cmd = "D^A";
    else if (c.trigger === "jump" && horizontal) cmd = "D>J";
    if (!cmd) return false;
    const spec = this.def.kit[cmd];
    if (!spec || this.mp < this.moveCost(spec) || this.heavyCarry) return false;
    if (airborne && !AIR_MOVES.has(spec.archetype)) return false;
    if (horizontal) this.facing = c.dir === "right" ? 1 : -1;
    this.startMove(cmd, spec);
    return true;
  }
  moveCost(spec) {
    return SHOTS.has(spec.archetype) && this.powered ? 12 : spec.mp;
  }
  startMove(cmd, spec) {
    const airborne = this.y > 0;
    this.mp -= this.moveCost(spec);
    const enter = (s) => {
      this.setState(s);
      this.activeMove = spec;
      this.moveCmd = cmd;
      this.airMove = airborne;
    };
    switch (spec.archetype) {
      case "fault_needle":
      case "vice_meridian":
      case "backpressure":
        enter("pressure");
        this.vx = this.vz = 0;
        this.pressureX = this.x;
        this.pressureZ = this.z;
        this.pressureFacing = this.facing;
        break;
      case "projectile":
      case "volley":
      case "homing":
        enter("special");
        if (!airborne) this.vx = this.vz = 0;
        break;
      case "cyclone":
        enter("whirl");
        break;
      case "fire_rush":
        enter("rush");
        this.armored = true;
        break;
      case "mirror":
      case "geyser":
        enter("cast");
        this.vx = this.vz = 0;
        break;
      case "harpoon":
        enter("special");
        this.vx = this.vz = 0;
        this.segIndex = 0;
        break;
      case "dash_slash":
        enter("dashatk");
        break;
      case "uppercut":
        enter("uppercut");
        break;
      case "multi_hit":
        enter("multihit");
        break;
      case "blink_strike":
        enter("blink");
        this.hidden = true;
        break;
      case "ironclad_reversal":
      case "counter_stance":
        enter("counter");
        this.vx = this.vz = 0;
        break;
      case "ground_slam":
        enter("slam");
        break;
      case "whirlwind":
        enter("whirl");
        break;
      case "armored_charge":
        enter("charge");
        this.armored = true;
        break;
      case "leap_slam": {
        enter("leap");
        if (airborne) {
          this.vy = -7;
          this.vx = this.facing * 2;
          break;
        }
        this.vy = 8.5;
        const airTicks = 2 * 8.5 / GRAVITY;
        this.vx = (spec.distance ?? 160) / airTicks * this.facing;
        break;
      }
      case "dive_kick": {
        enter("dive");
        if (airborne) {
          this.vy = -6.5;
          this.vx = this.facing * 5;
          break;
        }
        this.vy = 7;
        const airTicks = 2 * 7 / GRAVITY;
        this.vx = (spec.distance ?? 120) / airTicks * this.facing;
        break;
      }
      case "flurry":
        enter("multihit");
        break;
      case "sweep":
        enter("sweep");
        break;
    }
  }
  /** Damage of the current attack, with character-specific overrides. */
  attackDamage() {
    const base = this.baseAttackDamage();
    return base > 0 ? Math.max(1, Math.round(base * (this.powered ? 1.65 : 1) * this.damageScale)) : 0;
  }
  baseAttackDamage() {
    if (this.activeMove && MOVE_STATES.has(this.state)) return this.activeMove.damage;
    switch (this.state) {
      case "punch1":
        return this.def.punchDamage[0];
      case "punch2":
        return this.def.punchDamage[1];
      case "finisher":
        return this.def.punchDamage[1] * 2;
      default:
        return ATTACKS[this.state]?.damage ?? 0;
    }
  }
  groundControl(intent) {
    this.aim(intent.moveX);
    if (this.tryCommand(intent)) return;
    const cls = this.weapon ? WEAPONS[this.weapon].cls : null;
    if (intent.attack) {
      if (cls === "light") this.setState("swing");
      else if (cls === "thrown" || cls === "heavy") this.setState("throwatk");
      else if (cls === "drink") this.setState("drink");
      else this.setState(this.finisherReady ? "finisher" : "punch1");
      return;
    }
    const heavy = cls === "heavy";
    if (intent.jump && !heavy) {
      this.startJump(intent.moveX * this.def.walkSpeed * 1.9);
      return;
    }
    if (this.takeGuard()) {
      this.vx = 0;
      this.vz = 0;
      this.setState("defend");
      return;
    }
    if (intent.runX !== 0 && !heavy) {
      this.facing = intent.runX;
      this.setState("run");
      return;
    }
    const slow = heavy ? 0.55 : 1;
    this.vx = intent.moveX * this.def.walkSpeed * slow;
    this.vz = intent.moveZ * this.def.walkSpeedZ * slow;
    if (intent.moveX !== 0) this.facing = intent.moveX;
    const moving = this.vx !== 0 || this.vz !== 0;
    if (moving && this.state !== "walk") this.setState("walk");
    if (!moving && this.state !== "idle") this.setState("idle");
    this.applyVelocity();
  }
  /** Every jump goes through a grounded jumpsquat; the velocity is applied when it ends. */
  startJump(vx, vy = JUMP_VY) {
    this.pendingVx = vx;
    this.pendingVy = vy;
    this.vx = 0;
    this.vz = 0;
    this.setState("jumpsquat");
  }
  land() {
    this.y = 0;
    this.vy = 0;
    this.vx = 0;
    this.vz = 0;
    this.setState("land");
  }
  /** Up/down on the stick drifts the jump along the depth lanes. */
  airSteer(intent) {
    this.vz = intent.moveZ * this.def.walkSpeedZ * 1.1;
    this.z = Math.max(Z_MIN, Math.min(Z_MAX, this.z + this.vz));
  }
  /** Gravity for a move that hung in the air; true on touchdown. */
  airFall() {
    this.vy -= GRAVITY;
    this.y = Math.max(0, this.y + this.vy);
    if (this.y > 0) return false;
    this.vy = 0;
    this.airMove = false;
    return true;
  }
  /** Casting a shot preserves the jump arc; chaining cannot reset gravity. */
  airShotStep(intent) {
    this.x += this.vx;
    this.airSteer(intent);
    if (this.airFall()) {
      this.vx = 0;
      this.vz = 0;
    }
    this.clampPosition();
  }
  startFlip() {
    const vx = this.vx * 0.35, vy = Math.max(this.vy, 3.5);
    this.setState("flip");
    this.vx = vx;
    this.vy = vy;
    this.vz = 0;
    this.fallPts = 0;
    this.burnTicks = 0;
  }
  /** Lose HP: most of it is permanent, RECOVERABLE of it regenerates up to the dark-red cap. */
  hurt(damage) {
    this.hp = Math.max(0, this.hp - damage);
    this.hpCap = Math.max(this.hp, this.hpCap - damage * (1 - RECOVERABLE));
    this.regenDelay = HP_REGEN_DELAY;
  }
  /** Taking damage charges the ultimate (never during one). */
  chargeFrom(damage) {
    if (!this.isUltimate) this.ultimateCharge = Math.min(100, this.ultimateCharge + Math.min(this.hp, damage) * 0.45);
  }
  airPhysics() {
    this.vy -= GRAVITY;
    this.y = Math.max(0, this.y + this.vy);
    this.x += this.vx;
    this.clampPosition();
  }
  applyVelocity() {
    const speed = (this.powered ? 1.25 : 1) * (this.slowTicks > 0 ? 0.45 : 1);
    this.x += this.vx * speed;
    this.z += this.vz * speed;
    this.clampPosition();
  }
  clampPosition() {
    this.x = Math.max(30, Math.min(WORLD_W - 30, this.x));
    this.z = Math.max(Z_MIN, Math.min(Z_MAX, this.z));
  }
  /**
   * Resolve an incoming hit against this fighter. Returns what happened so the game
   * can classify the impact; all state changes (hurt / dizzy / fall / guard break) happen here.
   */
  takeHit(p) {
    if (this.powered) p = { ...p, damage: Math.max(1, Math.round(p.damage * 0.7)) };
    if (p.slam) {
      if (!this.alive) return "none";
      this.chargeFrom(p.damage);
      this.hurt(p.damage);
      return "fall";
    }
    if (this.invulnerable || this.state === "lying" || this.state === "getup") return "none";
    const pushDir = this.x >= p.fromX ? 1 : -1;
    if (this.state === "fall") {
      if (!this.juggleable) return "none";
      const damage = Math.max(1, Math.round(p.damage * JUGGLE_SCALE));
      this.chargeFrom(damage);
      this.hurt(damage);
      this.juggle++;
      this.vx = pushDir * Math.max(2, (p.knockVx ?? 3) * 0.6);
      this.vy = Math.max(3.5, (p.launchVy ?? 4.5) * 0.7);
      this.y = Math.max(this.y, 1);
      this.t = 0;
      this.segIndex = 0;
      if (p.effect === "burn") this.burnTicks = BURN_TICKS;
      return "fall";
    }
    const held = this.state === "caught";
    if (this.state === "frozen") p = { ...p, damage: Math.round(p.damage * 1.25), knockdown: true, effect: void 0 };
    if (this.state === "counter") {
      const move = this.activeMove;
      const cmd = this.moveCmd;
      this.facing = -pushDir;
      this.setState("counterstrike");
      this.activeMove = move;
      this.moveCmd = cmd;
      if (move?.archetype === "ironclad_reversal") this.armored = true;
      return "counter";
    }
    if (this.armored) {
      this.chargeFrom(p.damage);
      this.hurt(p.damage);
      if (this.hp > 0) return "armor";
    }
    const blocking = !p.ignoreBlock && this.state === "defend" && this.facing === -pushDir;
    if (blocking) {
      const g = p.guard ?? 16;
      this.guardPts += g;
      this.hp = Math.max(1, this.hp - p.damage * 0.1);
      this.regenDelay = HP_REGEN_DELAY;
      if (this.guardPts > GUARD_BREAK_AT) {
        this.setState("guardbreak");
        this.vx = pushDir * 1;
        this.guardPts = 0;
        return "guardbreak";
      }
      this.vx = pushDir * (g >= 60 ? 2.5 : g >= 30 ? 1.2 : 0);
      this.t = 0;
      return "blocked";
    }
    this.chargeFrom(p.damage);
    this.hurt(p.damage);
    this.facing = -pushDir;
    this.guardPts = Math.max(this.guardPts, GUARD_HIT_SET);
    this.fallPts += p.fall ?? 20;
    const airborne = this.y > 0 || this.vy > 0;
    const launch = p.launchVy ?? 0;
    const burn = p.effect === "burn";
    const knockdown = p.knockdown || burn || this.hp <= 0 || this.fallPts > FALL_KO_AT || airborne || this.state === "dizzy";
    if (this.hp <= 0 && launch < 9 && !airborne) {
      this.vy = 0;
      this.vx = pushDir * 2;
      this.setState("fall");
      this.segIndex = 2;
      this.fallPts = 0;
      return "fall";
    }
    if (knockdown) {
      this.bigLaunch = launch >= 9;
      this.vx = pushDir * (p.knockVx ?? 3);
      this.vy = airborne ? 2.5 : p.launchVy ?? 4.5;
      this.y = Math.max(this.y, 1);
      this.setState("fall");
      this.fallPts = 0;
      if (burn) this.burnTicks = BURN_TICKS;
      return "fall";
    }
    if (held) {
      this.vx = 0;
      this.t = 0;
      return "hurt";
    }
    if (p.effect === "freeze") {
      this.setState("frozen");
      this.vx = 0;
      this.vz = 0;
      this.struggleX = 0;
      return "hurt";
    }
    if (this.fallPts > FALL_DIZZY_AT) {
      this.vx = 0;
      this.setState("dizzy");
      return "dizzy";
    }
    this.vx = pushDir * (p.damage >= 12 ? 2 : 1);
    this.setState("hurt");
    return "hurt";
  }
};

// src/grab.ts
var HOLDING = /* @__PURE__ */ new Set(["catching", "catchpunch", "throwing"]);
var power = (f) => f.powered ? 1.65 : 1;
var grabStrikeDamage = (f, last) => Math.round(f.def.punchDamage[last ? 1 : 0] * power(f));
var throwDamage = (f) => Math.round(f.def.punchDamage[1] * 2 * power(f));
function pin(a, v) {
  const spec = a.state === "throwing" ? a.getSpec("throwing") : void 0;
  const lift = spec ? Math.min(1, a.t / spec.startup) : 0;
  v.x = Math.max(30, Math.min(WORLD_W - 30, a.x + a.facing * GRAB_DIST * (1 - 0.45 * lift)));
  v.z = a.z;
  v.y = 34 * lift;
  v.vx = 0;
  v.vz = 0;
  v.vy = 0;
  v.facing = -a.facing;
}
function hold(a, v, hit) {
  if (!HOLDING.has(a.state) || !a.alive || v.grabbedBy !== a || v.state !== "caught" || !v.alive) {
    a.endCatch();
    if (v.grabbedBy === a) v.breakFree(a.x);
    return;
  }
  if (v.mash > 0) {
    a.grabTicks = Math.max(0, a.grabTicks - v.mash * GRAB_MASH_TICKS);
    v.mash = 0;
  }
  if (a.wantsGrabHit) {
    a.wantsGrabHit = false;
    const last = ++a.grabHits >= GRAB_MAX_HITS;
    hit(a, v, {
      damage: grabStrikeDamage(a, last),
      fromX: a.x,
      knockdown: last,
      ignoreBlock: true,
      launchVy: last ? 5 : void 0,
      knockVx: last ? 4 : void 0,
      fall: 0,
      guard: 0
    }, { x: v.x - a.facing * 8, y: 42 });
    if (v.state !== "caught") {
      a.endCatch();
      v.grabbedBy = null;
      return;
    }
  }
  if (a.wantsRelease) {
    a.wantsRelease = false;
    a.throwVictim(v, throwDamage(a));
    return;
  }
  if (a.state === "catching" && a.grabTicks <= 0) {
    a.endCatch();
    v.breakFree(a.x);
    return;
  }
  pin(a, v);
}
function tryCatch(a, fighters, enemies) {
  if (a.state !== "walk" && a.state !== "run" || !a.alive || a.grabbed || a.grabbedBy || a.y > 0) return;
  for (const v of fighters) {
    if (v === a || !enemies(a, v) || !v.alive || v.state !== "dizzy" || v.grabbedBy || v.grabbed || v.y > 0 || v.invulnerable) continue;
    const forward = (v.x - a.x) * a.facing;
    if (forward < 0 || forward > GRAB_REACH || Math.abs(v.z - a.z) > GRAB_LANE) continue;
    a.startCatch(v);
    pin(a, v);
    return;
  }
}
function fly(v, fighters, enemies, hit) {
  const by = v.thrownBy;
  if (v.state !== "fall" && !v.wantsThrowLand) {
    v.thrownBy = null;
    v.throwHits.clear();
    return;
  }
  if (v.segIndex === 0 && v.y > 0) {
    for (const o of fighters) {
      if (o === v || o === by || !enemies(by, o) || !o.hittable || v.throwHits.has(o)) continue;
      if (Math.abs(o.x - v.x) > 34 || Math.abs(o.z - v.z) > 24 || v.y > o.y + 58 || v.y + 20 < o.y) continue;
      v.throwHits.add(o);
      hit(by, o, {
        damage: Math.round(THROW_BODY_DAMAGE * power(by)),
        fromX: v.x - Math.sign(v.vx || -v.facing) * 40,
        knockdown: true,
        launchVy: 5,
        knockVx: 5,
        fall: 70,
        guard: 60
      }, { x: (o.x + v.x) / 2, y: v.y + 24 });
    }
  }
  if (v.wantsThrowLand) {
    v.wantsThrowLand = false;
    const damage = v.throwDamage;
    v.thrownBy = null;
    v.throwDamage = 0;
    v.throwHits.clear();
    hit(by, v, { damage, fromX: v.x + v.facing * 20, knockdown: true, slam: true }, { x: v.x, y: 8 });
  }
}
function resolveGrabs(fighters, enemies, hit) {
  for (const a of fighters) if (a.grabbed) hold(a, a.grabbed, hit);
  for (const v of fighters) if (v.grabbedBy && v.state === "caught" && v.grabbedBy.grabbed !== v) v.breakFree(v.grabbedBy.x);
  for (const a of fighters) tryCatch(a, fighters, enemies);
  for (const v of fighters) if (v.thrownBy) fly(v, fighters, enemies, hit);
}

// src/ai.ts
var RANGE = {
  projectile: [120, 330],
  volley: [90, 300],
  homing: [110, 460],
  geyser: [80, 250],
  mirror: [0, 600],
  dash_slash: [60, 230],
  fire_rush: [90, 300],
  dive_kick: [70, 200],
  leap_slam: [80, 220],
  blink_strike: [90, 320],
  fault_needle: [80, 300],
  vice_meridian: [50, 220],
  backpressure: [0, 130],
  cyclone: [0, 160],
  whirlwind: [0, 120],
  harpoon: [100, 300]
};
var LEVELS = {
  easy: { react: 9, block: 0.2, attackCd: [70, 120], skillCd: [150, 220], skillBias: 0.5, catchPlan: 0.25, recover: 0.1, juggle: false, ultimate: false, items: false, hesitate: 0.35 },
  normal: { react: 3, block: 0.6, attackCd: [35, 80], skillCd: [80, 130], skillBias: 1, catchPlan: 0.45, recover: 0.35, juggle: false, ultimate: true, items: true, hesitate: 0.08 },
  hard: { react: 1, block: 0.8, attackCd: [22, 55], skillCd: [55, 95], skillBias: 1.3, catchPlan: 0.6, recover: 0.6, juggle: true, ultimate: true, items: true, hesitate: 0.02 },
  crazy: { react: 0, block: 0.93, attackCd: [12, 32], skillCd: [35, 65], skillBias: 1.6, catchPlan: 0.75, recover: 0.85, juggle: true, ultimate: true, items: true, hesitate: 0 }
};
var Brain = class {
  constructor(seed = 1, difficulty = "normal", profile) {
    this.profile = profile;
    this.combo = null;
    this.cooldown = 30;
    this.retreatTicks = 0;
    this.retreatCooldown = 0;
    this.decision = {};
    this.decisionTicks = 0;
    this.sawDizzy = false;
    // the current dizzy spell has been planned for
    this.catchPlan = false;
    // walk into it (catch) instead of the finisher
    this.recoverRolled = false;
    // the current knockdown has been decided
    this.guardReads = /* @__PURE__ */ new WeakMap();
    this.mirrorCd = 0;
    // ticks before it summons reflections again
    this.bossUltimateCd = 240;
    this.seed = seed;
    this.level = LEVELS[difficulty];
    for (let i = 0; i < 4; i++) this.rand();
  }
  setDifficulty(difficulty) {
    this.level = LEVELS[difficulty];
  }
  // Deterministic-ish PRNG so behavior is stable frame to frame
  rand() {
    this.seed = this.seed * 16807 % 2147483647;
    return this.seed / 2147483647;
  }
  span([lo, hi]) {
    return lo + Math.floor(this.rand() * (hi - lo));
  }
  think(self, target, items = []) {
    if (!self.alive) return EMPTY_INTENT;
    let guardRead = this.guardReads.get(target);
    if (!guardRead || guardRead.state !== target.state || target.t < guardRead.t || target.segIndex !== guardRead.seg) {
      guardRead = { state: target.state, t: target.t, seg: target.segIndex, decided: false };
      this.guardReads.set(target, guardRead);
    }
    guardRead.t = target.t;
    const L = this.level;
    if (this.profile?.boss) {
      this.bossUltimateCd = Math.max(0, this.bossUltimateCd - 1);
      if (this.bossUltimateCd === 0 && !self.isUltimate) {
        self.ultimateCharge = Math.min(100, self.ultimateCharge + 0.5);
        self.mp = Math.min(self.maxMp, self.mp + 0.35);
      }
    }
    if (this.retreatCooldown > 0) this.retreatCooldown--;
    const intent = { ...EMPTY_INTENT };
    const basic = ["punch1", "punch2", "finisher"].includes(self.state);
    if (this.combo) {
      const plan = this.combo;
      if (!basic && !["idle", "walk"].includes(self.state)) {
        this.combo = null;
        this.cooldown = Math.max(this.cooldown, L.attackCd[0]);
      } else if (basic) {
        if (plan.state !== self.state || self.t < plan.t) plan.queued = false;
        plan.state = self.state;
        plan.t = self.t;
        const a = self.attacking;
        const inReach = target.hittable && Math.abs(target.x - self.x) <= a.reach + 8 && Math.abs(target.z - self.z) < 24;
        if (!plan.queued && plan.remaining > 0 && self.state !== "finisher" && self.t >= a.startup + a.active - 1) {
          plan.queued = true;
          if (inReach) {
            plan.remaining--;
            return { ...intent, attack: true, moveX: target.x >= self.x ? 1 : -1 };
          }
          plan.remaining = 0;
        }
        return intent;
      } else if (plan.state !== "idle" && plan.state !== "walk") {
        this.combo = null;
        this.cooldown = this.span(L.attackCd);
        this.decisionTicks = 0;
        return intent;
      }
    }
    if (self.attacking && !["counter", "special", "whirl"].includes(self.state)) return intent;
    if (self.state === "caught" || self.state === "frozen") return { ...intent, attack: this.rand() < 0.3, jump: this.rand() < 0.12 };
    if (self.state === "catchpunch" || self.state === "throwing") return intent;
    const channel = self.activeMove?.archetype;
    if (self.state === "special" && channel === "volley") return { ...intent, attackHeld: (!this.profile || self.t < 20) && self.mp > 12 && Math.abs(target.z - self.z) < 30 };
    if (self.state === "whirl" && channel === "cyclone") return { ...intent, attackHeld: Math.abs(target.x - self.x) < 170 && self.mp > 8 };
    if (this.mirrorCd > 0) this.mirrorCd--;
    if (self.state === "catching") {
      if (self.t < 8) return intent;
      if (self.grabHits < 2 && this.rand() < 0.7) return { ...intent, attack: true };
      return { ...intent, jump: true, moveX: self.x < WORLD_W / 2 ? 1 : -1 };
    }
    if (self.state === "fall") {
      if (!this.recoverRolled && self.canFlip) {
        this.recoverRolled = true;
        if (this.rand() < L.recover) return { ...intent, jump: true };
      }
      return intent;
    }
    this.recoverRolled = false;
    if (target.state !== "dizzy") this.sawDizzy = false;
    const signature = bossSignature(self);
    if (this.profile?.boss && signature && this.bossUltimateCd === 0 && self.ultimateReady && ["idle", "walk", "run", "defend"].includes(self.state) && self.y === 0 && target.alive && Math.abs(target.x - self.x) < signature.range && Math.abs(target.z - self.z) < 90) {
      self.facing = target.x >= self.x ? 1 : -1;
      this.bossUltimateCd = self.hp < self.maxHp * 0.5 ? 660 : 840;
      this.decisionTicks = 0;
      this.cooldown = 70;
      return { ...intent, ultimate: true };
    }
    if (!this.profile && L.ultimate && self.ultimateReady && Math.hypot(target.x - self.x, (target.z - self.z) * 2) < 145) {
      self.facing = target.x >= self.x ? 1 : -1;
      return { ...intent, ultimate: true };
    }
    if (this.decisionTicks > 0) {
      this.decisionTicks--;
      Object.assign(intent, this.decision);
      return intent;
    }
    if (this.cooldown > 0) this.cooldown--;
    const dx = target.x - self.x;
    const dz = target.z - self.z;
    const adx = Math.abs(dx);
    const adz = Math.abs(dz);
    const toward = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const away = -toward || 1;
    if (!this.profile && L.juggle && target.juggleable && adx < 70 && adz < 20 && this.cooldown === 0) {
      intent.moveX = adx > 45 ? toward : 0;
      intent.attack = adx <= 60;
      if (intent.attack) this.cooldown = 8;
      return intent;
    }
    const targetDown = target.state === "lying" || target.state === "getup" || target.state === "fall" || target.invuln > 0;
    if (targetDown) {
      const item2 = this.itemPlan(self, target, items);
      if (item2) return { ...intent, ...item2 };
      self.facing = toward || self.facing;
      return intent;
    }
    if (self.weapon) {
      const cls = WEAPONS[self.weapon].cls;
      if (cls === "drink" && adx > 170 && this.cooldown === 0) {
        this.cooldown = 20;
        return { ...intent, attack: true };
      }
      if ((cls === "heavy" || cls === "thrown") && adz < 14 && adx < 320 && adx > 60 && this.cooldown === 0) {
        self.facing = toward || self.facing;
        this.cooldown = this.span(L.attackCd);
        return { ...intent, attack: true, moveX: toward };
      }
    }
    if (target.state === "dizzy" || target.state === "guardbreak") {
      if (target.state === "dizzy" && !this.sawDizzy) {
        this.sawDizzy = true;
        this.catchPlan = this.rand() < L.catchPlan;
      }
      if (adz > 10) intent.moveZ = dz > 0 ? 1 : -1;
      if (target.state === "dizzy" && this.catchPlan) {
        intent.moveX = toward || 1;
        return intent;
      }
      if (adx > 50) {
        intent.moveX = toward;
        return intent;
      }
      if (this.cooldown === 0) {
        intent.attack = true;
        this.cooldown = 10;
      }
      return intent;
    }
    if (!this.profile && (self.fallPts > 30 || self.guardPts > 45 && self.fallPts < 5)) {
      if (this.rand() < 0.25) {
        this.decision = { moveX: away, jump: true };
        this.decisionTicks = 1;
        this.cooldown = 30;
        Object.assign(intent, this.decision);
        this.decision = { moveX: away };
        this.decisionTicks = 30;
        return intent;
      }
      this.decision = { moveX: away };
      this.decisionTicks = 30;
      this.cooldown = 30;
      intent.moveX = away;
      return intent;
    }
    const spec = target.attacking;
    if (!guardRead.decided && spec && spec.reach > 0 && target.t >= L.react && target.t < spec.startup && adx < spec.reach + 20 && adz <= 28) {
      guardRead.decided = true;
      if (this.rand() < L.block) {
        this.decision = {};
        this.decisionTicks = 14;
        intent.defend = true;
        intent.guard = true;
        return intent;
      }
    }
    const item = this.itemPlan(self, target, items);
    if (item) return { ...intent, ...item };
    const [minRange, maxRange] = this.profile?.range ?? [0, 55];
    if (minRange > 0 && self.mp >= self.moveCost(self.def.kit["D>A"])) {
      self.facing = toward || self.facing;
      if (adz > 12) intent.moveZ = dz > 0 ? 1 : -1;
      if (adx < minRange && adx > 60 && this.retreatCooldown === 0 && this.retreatTicks === 0) {
        this.retreatTicks = 12;
        this.retreatCooldown = 180;
      }
      if (this.retreatTicks > 0 && adx > 60 && adx < minRange && self.x + away * 50 > 30 && self.x + away * 50 < WORLD_W - 30) {
        this.retreatTicks--;
        intent.moveX = away;
        return intent;
      }
      this.retreatTicks = 0;
      if (adx > maxRange) {
        intent.moveX = toward;
        return intent;
      }
    }
    const kit = self.def.kit;
    const dirKey = dx > 0 ? "right" : "left";
    if (this.cooldown === 0) {
      const options = ["D>J", "D>A", "D^A"].filter((cmd) => {
        if (this.profile && !this.profile.commands.includes(cmd)) return false;
        if (this.profile?.boss && self.def.ultimateId === "sevrin" && this.bossUltimateCd === 0 && self.ultimateCharge >= 65 && self.mp < 80) return false;
        const m = kit[cmd], [lo, hi] = this.profile?.boss && m.archetype === "geyser" ? [0, m.range ?? 260] : RANGE[m.archetype] ?? [0, 110];
        const lined = m.archetype === "homing" || m.archetype === "mirror" || adz < (m.archetype === "vice_meridian" ? 60 : m.archetype === "backpressure" ? 45 : 18);
        return self.mp >= self.moveCost(m) && adx >= lo && adx <= hi && lined && (m.archetype !== "mirror" || this.mirrorCd === 0);
      });
      if (options.length && this.rand() < 0.35 * L.skillBias) {
        const cmd = options[Math.floor(this.rand() * options.length)];
        intent.command = { trigger: cmd === "D>J" ? "jump" : "attack", dir: cmd === "D^A" ? "up" : dirKey };
        if (kit[cmd].archetype === "mirror") this.mirrorCd = 480;
        this.cooldown = Math.round(this.span(L.skillCd) * (this.profile?.boss && self.hp < self.maxHp * 0.5 ? 0.65 : 1));
        return intent;
      }
    }
    if (minRange > 0 && adx >= minRange && adx <= maxRange && self.mp >= self.moveCost(self.def.kit["D>A"])) return intent;
    if (adz > 12) {
      intent.moveZ = dz > 0 ? 1 : -1;
    }
    if (adx > (minRange === 0 ? Math.min(maxRange, (self.getSpec("punch1")?.reach ?? 55) - 6) : 49)) {
      intent.moveX = toward;
    } else if (adz <= 24 && this.cooldown === 0) {
      self.facing = toward || self.facing;
      const roll = this.rand() * (this.profile ? 0.78 : 1);
      if (roll < L.hesitate) {
        this.decision = {};
        this.decisionTicks = 20;
        this.cooldown = 10;
      } else if (roll < 0.62) {
        const length = this.profile?.range[0] ? 1 : L === LEVELS.easy ? this.rand() < 0.25 ? 2 : 1 : L === LEVELS.normal ? 2 : 2 + Number(this.rand() < (L === LEVELS.crazy ? 0.85 : 0.5));
        if (!self.weapon) this.combo = { remaining: length - 1, state: self.state, t: self.t, queued: false };
        this.decision = {};
        this.decisionTicks = 0;
        intent.attack = true;
        this.cooldown = this.span(L.attackCd);
      } else if (roll < 0.8) {
        this.decision = {};
        this.decisionTicks = 20;
        intent.defend = true;
        intent.guard = true;
        this.cooldown = 20;
      } else {
        this.decision = { moveZ: this.rand() < 0.5 ? 1 : -1 };
        this.decisionTicks = 12;
        this.cooldown = 15;
      }
    }
    return intent;
  }
  /** Walk to a useful loose item and press attack on top of it (the game turns that into a pickup). */
  itemPlan(self, target, items) {
    if (this.profile || !this.level.items || self.weapon || self.state !== "idle" && self.state !== "walk") return null;
    const thirsty = self.hp < self.maxHp * 0.6 || self.mp < 30;
    let best = null, bestD = Infinity;
    for (const it of items) {
      if (it.state !== "ground" || it.y > 0) continue;
      const cls = WEAPONS[it.kind].cls;
      if (cls === "drink" ? !thirsty : cls !== "light") continue;
      const d = Math.hypot(it.x - self.x, (it.z - self.z) * 2);
      if (d < bestD && d < (cls === "drink" ? 420 : 120) && Math.abs(it.x - target.x) > 50) {
        best = it;
        bestD = d;
      }
    }
    if (!best) return null;
    const dx = best.x - self.x, dz = best.z - self.z;
    if (Math.abs(dx) < 30 && Math.abs(dz) < 20) return { attack: true };
    return { moveX: Math.abs(dx) > 20 ? dx > 0 ? 1 : -1 : 0, moveZ: Math.abs(dz) > 10 ? dz > 0 ? 1 : -1 : 0 };
  }
};

// src/sevrin-skills.ts
var isPressure = (h) => h.kind === "fault_needle" || h.kind === "vice_meridian" || h.kind === "backpressure";
var victims = /* @__PURE__ */ new WeakMap();
function pressureShape(h) {
  const age = h.age - (h.delay ?? 24), k = Math.max(0, Math.min(1, age / (h.kind === "vice_meridian" ? 23 : 11)));
  if (h.kind === "fault_needle") return [{ x: h.x + (35 + 260 * k) * (h.facing ?? 1), z: h.z, rx: 22, rz: 12 }];
  if (h.kind === "vice_meridian") return [-1, 1].map((side) => ({ x: h.x, z: h.z + side * 64 * (1 - k), rx: 55, rz: 10 }));
  return [{ x: h.x, z: h.z, rx: h.triggerAge === void 0 ? 14 : 50, rz: 45 }];
}
function spawnPressure(f) {
  const m = f.activeMove;
  if (!m || !["fault_needle", "vice_meridian", "backpressure"].includes(m.archetype)) return null;
  const kind = m.archetype, delay = m.delay ?? 24;
  return { kind, x: f.pressureX + (kind === "vice_meridian" ? 130 : kind === "backpressure" ? 25 : 0) * f.pressureFacing, z: f.pressureZ, facing: f.pressureFacing, age: 0, delay, life: kind === "backpressure" ? m.lifetime ?? 160 : delay + (m.ticks ?? 12) + 10, damage: m.damage, owner: f };
}
function resolvePressure(h, fighters, enemies, hit) {
  if (!h.owner.alive || h.age < (h.delay ?? 24) && (h.owner.state !== "pressure" || h.owner.activeMove?.archetype !== h.kind)) {
    h.life = 0;
    return;
  }
  if (h.age < (h.delay ?? 24)) return;
  const eligible = fighters.filter((e) => e !== h.owner && enemies(h.owner, e) && e.hittable && e.y < 32);
  if (h.kind === "backpressure" && h.triggerAge === void 0) {
    if (!eligible.some((e) => Math.abs(e.x - h.x) <= 14 && Math.abs(e.z - h.z) <= 45)) return;
    h.triggerAge = h.age;
    h.life = Math.min(h.life, h.age + 8);
  }
  if (h.kind !== "backpressure" && h.age >= (h.delay ?? 24) + (h.kind === "vice_meridian" ? 24 : 12)) return;
  let seen = victims.get(h);
  if (!seen) {
    seen = /* @__PURE__ */ new Set();
    victims.set(h, seen);
  }
  for (const e of eligible) {
    if (seen.has(e) || !pressureShape(h).some((p) => Math.abs(e.x - p.x) <= p.rx && Math.abs(e.z - p.z) <= p.rz)) continue;
    seen.add(e);
    hit(h.owner, e, { damage: h.damage, fromX: h.x - e.x === 0 ? e.x - (h.facing ?? 1) : h.x, knockdown: true, launchVy: 4, knockVx: 3, fall: 60, guard: 28 }, { x: e.x, y: 16 });
  }
}

// src/skills.ts
var FIRE_LIFE = 150;
var clampX = (x) => Math.max(30, Math.min(WORLD_W - 30, x));
var clampZ = (z) => Math.max(Z_MIN, Math.min(Z_MAX, z));
function geyserPoint(f, fighters, enemies) {
  const range = f.activeMove?.range ?? 260;
  let best = null, bestD = Infinity;
  for (const e of fighters) {
    const ahead = (e.x - f.x) * f.facing;
    if (e === f || !enemies(f, e) || !e.hittable || ahead < 20 || ahead > range || Math.abs(e.z - f.z) > 50) continue;
    if (ahead < bestD) {
      best = e;
      bestD = ahead;
    }
  }
  return best ? { x: best.x, z: best.z } : { x: clampX(f.x + f.facing * 130), z: f.z };
}
function resolveSkills(fighters, enemies, hazards, hit) {
  const spawns = [];
  for (const f of fighters) {
    const m = f.activeMove;
    if (f.state === "whirl" && m?.pull) {
      const a = f.attacking;
      if (a && f.t >= a.startup && f.t < a.startup + a.active) {
        for (const e of fighters) {
          if (e === f || !enemies(f, e) || !e.hittable || e.y > 30 || e.armored || e.state === "caught" || e.state === "frozen") continue;
          const dx = f.x - e.x, dz = f.z - e.z;
          if (Math.abs(dx) > m.pull || Math.abs(dz) > 50 || Math.abs(dx) < 18) continue;
          e.x = clampX(e.x + Math.sign(dx) * Math.min(2.4, Math.abs(dx) - 16));
          e.z = clampZ(e.z + Math.sign(dz) * Math.min(1.2, Math.abs(dz)));
        }
      }
    }
    if (f.wantsPressure) {
      f.wantsPressure = false;
      if (m?.archetype === "backpressure") hazards = hazards.filter((h2) => h2.owner !== f || h2.kind !== "backpressure");
      const h = spawnPressure(f);
      if (h) hazards.push(h);
    }
    if (f.wantsTrail) {
      f.wantsTrail = false;
      hazards.push({ kind: "fire", x: clampX(f.x - f.facing * 14), z: f.z, age: 0, life: FIRE_LIFE, damage: 4, owner: f });
    }
    if (f.wantsGeyser) {
      f.wantsGeyser = false;
      const at = geyserPoint(f, fighters, enemies), delay = m?.delay ?? 16;
      const offsets = f.def.spriteId === "enemy-regent" ? f.hp < f.maxHp * 0.5 ? [-160, -80, 0, 80, 160] : [-80, 0, 80] : [0];
      for (const offset of offsets) hazards.push({ kind: "geyser", x: clampX(at.x + offset), z: at.z, age: 0, life: delay + 24, delay, damage: m?.damage ?? 16, owner: f });
    }
    if (f.wantsMirror) {
      f.wantsMirror = false;
      spawns.push({ owner: f, count: m?.clones ?? 2, lifetime: m?.lifetime ?? 360 });
    }
  }
  for (const h of hazards) {
    h.age++;
    if (isPressure(h)) {
      resolvePressure(h, fighters, enemies, hit);
      continue;
    }
    if (h.kind === "fire") {
      for (const e of fighters) {
        if (!enemies(h.owner, e) || !e.hittable || e.y > 6 || e.burnTicks > 0 || e.state === "fall") continue;
        if (Math.abs(e.x - h.x) > 16 || Math.abs(e.z - h.z) > 12) continue;
        hit(h.owner, e, { damage: h.damage, fromX: h.x - e.facing * 4, knockdown: true, effect: "burn", launchVy: 5, knockVx: 2.5, fall: 70, guard: 60 }, { x: e.x, y: 10 });
      }
    } else if (h.age === h.delay) {
      for (const e of fighters) {
        if (!enemies(h.owner, e) || !e.hittable || e.y > 40) continue;
        if (Math.abs(e.x - h.x) > 32 || Math.abs(e.z - h.z) > 24) continue;
        hit(h.owner, e, { damage: h.damage, effect: h.owner.def.spriteId === "enemy-cinder" ? "burn" : void 0, fromX: h.x - h.owner.facing, knockdown: true, launchVy: 10.5, knockVx: 0.8, ignoreBlock: true, fall: 70, guard: 60 }, { x: e.x, y: 20 });
      }
    }
  }
  return { hazards: hazards.filter((h) => h.age < h.life), spawns };
}
function makeClones(s) {
  const out = [];
  for (let i = 0; i < s.count; i++) {
    const side = i % 2 === 0 ? -1 : 1, o = s.owner;
    const c = new Fighter(o.name, o.def, clampX(o.x - o.facing * 30), clampZ(o.z + side * 34), o.facing, o.color);
    c.cloneOf = o;
    c.cloneTicks = s.lifetime;
    c.damageScale = 0.5;
    c.maxHp = 1;
    c.hp = 1;
    c.hpCap = 1;
    c.mp = 0;
    out.push(c);
  }
  return out;
}
var cloneBrains = /* @__PURE__ */ new WeakMap();
function tickClones(clones, fighters, enemies) {
  for (const c of clones) {
    c.cloneTicks--;
    if (!c.alive || !c.cloneOf.alive || c.cloneTicks <= 0) continue;
    const targets = fighters.filter((f) => f.alive && f !== c && enemies(c, f));
    const target = targets.sort((a, b) => Math.hypot(a.x - c.x, (a.z - c.z) * 2) - Math.hypot(b.x - c.x, (b.z - c.z) * 2))[0];
    let intent = { ...EMPTY_INTENT };
    if (target) {
      let brain = cloneBrains.get(c);
      if (!brain) {
        brain = new Brain(Math.floor(c.x + c.z * 7), "normal");
        cloneBrains.set(c, brain);
      }
      intent = brain.think(c, target);
    } else {
      const owner = c.cloneOf, dx = owner.x - owner.facing * 35 - c.x, dz = owner.z - c.z;
      if (Math.abs(dx) > 45) intent.moveX = dx > 0 ? 1 : -1;
      if (Math.abs(dz) > 30) intent.moveZ = dz > 0 ? 1 : -1;
    }
    c.update({ ...intent, command: null, ultimate: false, projectile: false });
  }
  return clones.filter((c) => c.alive && c.cloneTicks > 0 && c.cloneOf.alive);
}

// src/projectiles.ts
var EFFECTS = { sora: "freeze" };
var SHOT_Y = 36;
function makeProjectile(owner) {
  const powered = owner.powered, m = owner.activeMove, f = owner.facing;
  const y = owner.y + SHOT_Y, vy = owner.y > 0 ? -Math.min(4, owner.y / 12) : 0;
  const enemy = owner.def.spriteId;
  if (enemy === "enemy-cinder") return { owner, x: owner.x + f * 30, z: owner.z, y, vy, vx: f * 6.8, life: 85, damage: m?.damage ?? 10, radius: 8, core: "#ffe0a0", glow: "#e4773f", shape: "orb", caster: enemy, effect: "burn", kind: "orb", knockdown: false };
  if (enemy === "enemy-glasswitch") return { owner, x: owner.x + f * 30, z: owner.z, y: y + 4, vy, vx: f * 9, life: 75, damage: m?.damage ?? 9, radius: 6, core: "#e6fff7", glow: "#64d4cf", shape: "orb", caster: enemy, kind: "dart", knockdown: false };
  if (enemy === "enemy-regent") return { owner, x: owner.x + f * 32, z: owner.z, y: y + 8, vy: 0, vz: 0, vx: f * 5.2, speed: 5.2, life: 150, damage: m?.damage ?? 16, radius: 10, core: "#f1e7df", glow: "#929bdf", shape: "orb", caster: enemy, kind: "orb", homing: true, passes: 1, knockdown: true };
  if (owner.def.spriteId === "enemy-slinger") return { owner, x: owner.x + f * 28, z: owner.z, y: y + 4, vy, vx: f * 8, life: 70, damage: 8, radius: 5, core: "#b5b9ae", glow: "#737c76", shape: "orb", caster: "enemy-slinger", kind: "dart", knockdown: false };
  if (m?.archetype === "harpoon") return { owner, x: owner.x + f * 26, z: owner.z, y: owner.y + 38, vy: 0, vx: f * (m.speed ?? 13), life: 90, damage: m.damage, radius: 7, core: "#e2e8f0", glow: "#9b7bff", shape: "orb", caster: owner.def.id, kind: "harpoon", phase: "out", range: m.range ?? 300, x0: owner.x, knockdown: false };
  if (m?.archetype === "volley") return { owner, x: owner.x + f * 28, z: owner.z, y: y + 4, vy, vx: f * 11, life: 60, damage: Math.round(m.damage * (powered ? 1.65 : 1)), radius: 6, core: "#f2fdff", glow: "#4de3ff", shape: "orb", caster: owner.def.id, kind: "dart", knockdown: false };
  if (m?.archetype === "homing") {
    const speed = powered ? 8 : 6.5;
    return { owner, x: owner.x + f * 26, z: owner.z, y: y + 8, vy: 0.5, vz: 0, vx: f * speed, life: 170, damage: Math.round(m.damage * (powered ? 1.65 : 1)), radius: 12, core: "#fff1be", glow: "#e8ad4e", shape: "orb", caster: owner.def.id, kind: "falcon", knockdown: true, homing: true, passes: m.passes ?? 2, speed };
  }
  return { owner, x: owner.x + f * 32, z: owner.z, y, vy, vx: f * (powered ? 11 : 8), life: 75, damage: powered ? 30 : m?.damage ?? 18, radius: powered ? 16 : 10, core: owner.def.id === "sora" ? "#bde5d0" : "#ffe588", glow: owner.def.id === "sora" ? "#5abdad" : "#ff743c", shape: "orb", caster: owner.def.id, effect: EFFECTS[owner.def.id], kind: "orb" };
}
function shotHit(p) {
  return { damage: p.damage, fromX: p.x - p.vx, knockdown: p.knockdown ?? p.effect !== "freeze", effect: p.effect, fall: p.kind === "dart" ? 18 : p.kind === "harpoon" ? 8 : void 0 };
}
function interactProjectiles(shots, fighters, opponents) {
  const events = [];
  for (const f of fighters) {
    if (!f.alive || !f.inActiveFrames) continue;
    const spec = f.attacking;
    if (!spec || spec.reach <= 0) continue;
    for (const p of shots) {
      if (p.kind === "harpoon") continue;
      if (p.life <= 0 || !opponents(p.owner, f) || Math.sign(p.vx) !== -f.facing) continue;
      const forward = (p.x - f.x) * f.facing;
      if (forward < -12 || forward > spec.reach + 24 || Math.abs(p.z - f.z) > 28 || p.y < f.y + 8 || p.y > f.y + 80) continue;
      p.vx = f.facing * Math.min(14, Math.abs(p.vx) * 1.2);
      p.owner = f;
      p.life = 75;
      p.reflected = true;
      if (p.homing) {
        p.vz = 0;
        p.cooldown = 12;
      }
      events.push({ kind: "reflect", x: p.x, y: p.y, z: p.z });
    }
  }
  for (let i = 0; i < shots.length; i++) for (let j = i + 1; j < shots.length; j++) {
    const a = shots[i], b = shots[j];
    if (a.kind === "harpoon" || b.kind === "harpoon") continue;
    if (a.life <= 0 || b.life <= 0 || !opponents(a.owner, b.owner)) continue;
    if (Math.abs(a.z - b.z) > 24 || Math.abs(a.y - b.y) > 30) continue;
    if (Math.abs(a.x - b.x) > a.radius + b.radius + Math.abs(a.vx - b.vx)) continue;
    a.life = 0;
    b.life = 0;
    events.push({ kind: "clash", x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
  }
  return events;
}
function steer(p, fighters, opponents) {
  if (p.cooldown) {
    p.cooldown--;
    return;
  }
  let best = null, bestD = Infinity;
  for (const f of fighters) {
    if (!opponents(p.owner, f) || !f.hittable) continue;
    const d = Math.hypot(f.x - p.x, (f.z - p.z) * 2);
    if (d < bestD) {
      best = f;
      bestD = d;
    }
  }
  const sp = p.speed ?? 6.5;
  if (best) {
    if (p.kind === "falcon") {
      const heading = Math.atan2(p.vz ?? 0, p.vx), desired = Math.atan2(best.z - p.z, best.x - p.x);
      const delta = Math.atan2(Math.sin(desired - heading), Math.cos(desired - heading));
      const next = heading + Math.max(-0.13, Math.min(0.13, delta));
      p.vy = (p.vy ?? 0) + ((best.y + 34 - p.y) * 0.12 - (p.vy ?? 0)) * 0.16;
      p.vy = Math.max(-sp * 0.5, Math.min(sp * 0.5, p.vy));
      const flat = Math.sqrt(sp * sp - p.vy * p.vy);
      p.vx = Math.cos(next) * flat;
      p.vz = Math.sin(next) * flat;
      return;
    }
    const dx = best.x - p.x, dz = best.z - p.z, dy = best.y + 34 - p.y, d = Math.hypot(dx, dz, dy) || 1, turn = 0.12;
    p.vx += (dx / d * sp - p.vx) * turn;
    p.vz = (p.vz ?? 0) + (dz / d * sp - (p.vz ?? 0)) * turn;
    p.vy = (p.vy ?? 0) + (dy / d * sp - (p.vy ?? 0)) * turn;
  }
  const v = Math.hypot(p.vx, p.vz ?? 0, p.vy ?? 0) || 1;
  p.vx *= sp / v;
  p.vz = (p.vz ?? 0) * sp / v;
  p.vy = (p.vy ?? 0) * sp / v;
}
function swept(p, old, fighters, opponents) {
  return fighters.filter((f) => opponents(p.owner, f) && f.hittable && Math.abs(f.z - p.z) < 28 && Math.abs(f.y + 30 - p.y) < 30 && f.x >= Math.min(old, p.x) - 14 - p.radius && f.x <= Math.max(old, p.x) + 14 + p.radius).sort((a, b) => Math.abs(a.x - old) - Math.abs(b.x - old));
}
var REEL_SPEED = 12;
var RETURN_SPEED = 16;
var clampX2 = (x) => Math.max(30, Math.min(WORLD_W - 30, x));
function flyHarpoon(p, fighters, opponents, hit) {
  const o = p.owner;
  const holding = o.alive && o.state === "special" && o.activeMove?.archetype === "harpoon" && o.lineOut;
  if (!holding && p.phase !== "back") {
    o.unhook();
    p.phase = "back";
  }
  if (p.phase === "out") {
    const old = p.x;
    p.x += p.vx;
    p.life--;
    const target = swept(p, old, fighters, opponents)[0];
    if (target) {
      hit(p, target);
      const clean = target.alive && (target.state === "hurt" || target.state === "dizzy") && target.y <= 0 && !target.grabbedBy && !target.grabbed && !target.reeledBy;
      if (clean && o.state === "special") {
        o.hook(target);
        p.phase = "reel";
      } else p.phase = "back";
    } else if (Math.abs(p.x - (p.x0 ?? o.x)) >= (p.range ?? 300) || p.life <= 0 || p.x < 0 || p.x > WORLD_W) p.phase = "back";
    return;
  }
  if (p.phase === "reel") {
    const v = o.reelTarget;
    if (!v || v.reeledBy !== o || v.state !== "caught" || !v.alive) {
      o.unhook();
      p.phase = "back";
      return;
    }
    const dest = clampX2(o.x + o.facing * GRAB_DIST), dx2 = dest - v.x;
    v.x = clampX2(v.x + Math.sign(dx2) * Math.min(Math.abs(dx2), REEL_SPEED));
    v.z += Math.max(-2.5, Math.min(2.5, o.z - v.z));
    v.facing = -o.facing;
    p.x = v.x - o.facing * 4;
    p.y = v.y + 36;
    p.z = v.z;
    if (Math.abs(dest - v.x) < 0.5 && Math.abs(o.z - v.z) < 3) {
      v.reeledBy = null;
      o.reelTarget = null;
      o.lineOut = false;
      p.life = 0;
      o.startCatch(v);
    }
    return;
  }
  const hx = o.x + o.facing * 22, dx = hx - p.x;
  p.x += Math.sign(dx) * Math.min(Math.abs(dx), RETURN_SPEED);
  p.y += (o.y + 38 - p.y) * 0.35;
  p.z += (o.z - p.z) * 0.35;
  if (Math.abs(dx) <= RETURN_SPEED || !o.alive) {
    p.life = 0;
    if (o.lineOut && o.state === "special") o.lineOut = false;
  }
}
function advanceProjectiles(shots, fighters, opponents, hit) {
  for (const p of shots) {
    if (p.life <= 0) continue;
    if (p.kind === "harpoon") {
      flyHarpoon(p, fighters, opponents, hit);
      continue;
    }
    if (p.homing) steer(p, fighters, opponents);
    const old = p.x;
    p.x += p.vx;
    p.life--;
    if (p.homing) {
      p.z = Math.max(Z_MIN - 10, Math.min(Z_MAX + 10, p.z + (p.vz ?? 0)));
      p.y = Math.max(10, Math.min(120, p.y + (p.vy ?? 0)));
    } else if (p.vy) {
      p.y = Math.max(SHOT_Y, p.y + p.vy);
      if (p.y <= SHOT_Y) p.vy = 0;
    }
    if (p.life <= 0 || p.cooldown) continue;
    const targets = fighters.filter((f) => opponents(p.owner, f) && f.hittable && Math.abs(f.z - p.z) < 28 && Math.abs(f.y + 30 - p.y) < 30 && f.x >= Math.min(old, p.x) - 14 - p.radius && f.x <= Math.max(old, p.x) + 14 + p.radius).sort((a, b) => Math.abs(a.x - old) - Math.abs(b.x - old));
    if (targets[0]) {
      hit(p, targets[0]);
      if (p.homing && (p.passes ?? 1) > 1) {
        p.passes--;
        p.cooldown = 24;
        p.life = Math.max(p.life, 70);
      } else p.life = 0;
    }
  }
  return shots.filter((p) => p.life > 0 && p.x > -40 && p.x < WORLD_W + 40);
}

// src/characters.ts
var CHARACTERS = [
  {
    id: "ronin",
    name: "Ronin",
    tagline: "Wandering swordsman",
    weaponClass: "katana",
    fx: { aura: "#ff4d6a", accent: "#ffd0d8", ghost: "#ff4d6a" },
    lore: {
      title: "The Debt-Keeper",
      bio: "Once the Salt War's finest duelist, he broke his oath to save a village and has walked the coast ever since, paying that debt one drawn blade at a time. The dark katana on his hip has never been named; he says it will earn one when the debt is done.",
      quote: "The blade remembers. I do not.",
      intro: "Draw, or walk away. Your choice.",
      win: "Stay down. The tide is kinder than I am.",
      lose: "So. The debt outlives me.",
      rivalry: { target: "bastion", line: "Your order sent boys to die at the Salt War, Bastion. I buried them. Now step aside." }
    },
    color: "#8b2a3a",
    altColor: "#4a2a6b",
    look: { skin: "#e6c3a3", hair: "#2a1a22", hairStyle: "swept", glove: "#3a2a2a", shoe: "#2a1a22" },
    maxHp: 105,
    mpRegen: 0.13,
    walkSpeed: 2.2,
    walkSpeedZ: 1.4,
    runSpeed: 4.8,
    punchDamage: [6, 8],
    stats: { power: 4, speed: 4, energy: 3 },
    kit: {
      "D>A": { name: "Iai Slash", archetype: "dash_slash", mp: 28, damage: 22, speed: 9, ticks: 14, knockdown: true, passThrough: true },
      "D^A": { name: "Parry Stance", archetype: "counter_stance", mp: 22, damage: 26, windowTicks: 24, knockdown: true },
      "D>J": { name: "Shadow Step", archetype: "blink_strike", mp: 60, damage: 26, invulnTicks: 12, knockdown: true }
    },
    attackOverrides: {
      // Sword reach measured from the slash pixels; longer active window so the
      // visible arc and the hit window match
      // One wind-up key in the pack, so the startup is 6 ticks: the raised blade reads
      punch1: { reach: 102, startup: 6, active: 6, recovery: 6 },
      punch2: { reach: 107, startup: 6, active: 6, recovery: 8, stepPx: 1.4 },
      finisher: { reach: 107 },
      runatk: { reach: 107 },
      jumpatk: { reach: 102 },
      uppercut: { reach: 81 },
      dashatk: { reach: 92 },
      swing: { reach: 107 }
    }
  },
  {
    id: "kaito",
    name: "Kaito",
    tagline: "Swift blade of the coast",
    weaponClass: "saber",
    fx: { aura: "#4de3ff", accent: "#e0fbff", ghost: "#4de3ff" },
    lore: {
      title: "The Storm Runner",
      bio: "Raised on the fishing skiffs of the Sundered Coast, Kaito learned the sword by reading waves before he could read letters. He fights to keep the Tidebrand drowned forever, because his grandmother told him what it did to the coast the last time it was raised.",
      quote: "Faster than the tide.",
      intro: "Catch me if you can, slowpoke!",
      win: "Told you. Nobody outruns the storm.",
      lose: "Tide got me. Not fair...",
      rivalry: { target: "kade", line: "You swing like a drunk on a deck, Kade. Let me show you footwork." }
    },
    color: "#2f4bd6",
    altColor: "#1f8a7a",
    look: { skin: "#e6c3a3", hair: "#1a1a2e", hairStyle: "spiky", glove: "#e8ecf5", shoe: "#e8ecf5" },
    maxHp: 95,
    mpRegen: 0.14,
    walkSpeed: 2.5,
    walkSpeedZ: 1.55,
    runSpeed: 5.3,
    punchDamage: [5, 7],
    stats: { power: 3, speed: 5, energy: 4 },
    kit: {
      "D>A": { name: "Storm Darts", archetype: "volley", mp: 18, damage: 6, shots: 6, every: 7, extraMp: 5 },
      "D^A": { name: "Sky Slash", archetype: "uppercut", mp: 24, damage: 18, launchVy: 10, knockdown: true },
      "D>J": { name: "Cyclone", archetype: "cyclone", mp: 30, damage: 5, speed: 2.2, ticks: 48, hitInterval: 8, pull: 130, holdTicks: 60, drain: 0.4, knockdown: true }
    },
    attackOverrides: {
      // Sword reach measured from the slash pixels; longer active window so the
      // visible arc and the hit window match
      // One wind-up key in the pack, so the startup is 6 ticks: the raised blade reads
      punch1: { reach: 93, startup: 6, active: 6, recovery: 6 },
      punch2: { reach: 95, startup: 6, active: 6, recovery: 8 },
      finisher: { reach: 95 },
      runatk: { reach: 95 },
      jumpatk: { reach: 93 },
      uppercut: { reach: 74 },
      dashatk: { reach: 84 },
      swing: { reach: 95 }
    }
  },
  {
    id: "bastion",
    name: "Bastion",
    tagline: "Ironclad champion",
    weaponClass: "greatsword",
    fx: { aura: "#ffb347", accent: "#fff1c8", ghost: "#ffb347" },
    lore: {
      title: "The Last Wall of Hallow Keep",
      bio: "Sole survivor of the Order of the Hallowed Wall, sworn a century ago to guard the Tidebrand and disgraced when it was lost. Bastion has worn his plate for so long that the coast folk say he was forged rather than born, and he intends to carry the blade back to an empty keep no matter who stands on the causeway.",
      quote: "Steel holds. Steel endures.",
      intro: "The Wall stands. Come and break yourself.",
      win: "The Wall holds. It always holds.",
      lose: "The Keep... forgive me.",
      rivalry: { target: "ronin", line: "You broke your oath once, Ronin. I have never broken mine. Kneel." }
    },
    color: "#6e7f96",
    altColor: "#8a5a3a",
    look: { skin: "#d9c2a8", hair: "#3a3a44", hairStyle: "swept", glove: "#4a4f5c", shoe: "#2e3140" },
    maxHp: 130,
    mpRegen: 0.11,
    walkSpeed: 1.8,
    walkSpeedZ: 1.2,
    runSpeed: 3.9,
    punchDamage: [8, 11],
    stats: { power: 5, speed: 2, energy: 2 },
    kit: {
      "D>A": { name: "Furnace Rush", archetype: "fire_rush", mp: 35, damage: 20, ticks: 36, speed: 6.4, knockdown: true },
      "D^A": { name: "Earthbreaker", archetype: "ground_slam", mp: 26, damage: 20, radius: 90, selfStunTicks: 10, knockdown: true },
      "D>J": { name: "Ironclad Reversal", archetype: "ironclad_reversal", mp: 45, damage: 28, windowTicks: 36, radius: 115, knockdown: true }
    },
    attackOverrides: {
      // Overhead cleave lands close; the two-handed thrust reaches far. Heavy normals:
      // the 2nd cleave (~53 fall) dizzies, the 3rd drops.
      punch1: { reach: 40, active: 6, recovery: 10, fall: 30, guard: 30, stepPx: 0.6 },
      punch2: { reach: 90, active: 6, recovery: 12, stepPx: 1.6 },
      finisher: { reach: 90 },
      runatk: { reach: 90 },
      jumpatk: { reach: 40 },
      charge: { reach: 96 },
      swing: { reach: 90 }
    }
  },
  {
    id: "kade",
    name: "Kade",
    tagline: "Bare-knuckle brawler",
    weaponClass: "unarmed",
    fx: { aura: "#b5ff3d", accent: "#f0ffd0", ghost: "#b5ff3d" },
    lore: {
      title: "The Falcon of the Docks",
      bio: "A bare-knuckle dockside brawler who earned his scars in every tavern from here to the marsh. His wrapped fists and flying kicks are all the weapons he needs. Kade does not care about the Tidebrand's legend; he heard the five best fighters on the coast would be in one place, and that was invitation enough.",
      quote: "Talk less. Swing more.",
      intro: "Hah! Finally, someone worth hitting!",
      win: "Haha! Who's next? Come on!",
      lose: "Ugh... lucky shot, that's all.",
      rivalry: { target: "kaito", line: "Pretty footwork, fish boy. Let's see it after I break your knee." }
    },
    color: "#6b8a2e",
    altColor: "#8a2e6b",
    look: { skin: "#c98b5a", hair: "#1a1410", hairStyle: "spiky", glove: "#c98b5a", shoe: "#3a3a2a" },
    maxHp: 90,
    mpRegen: 0.15,
    walkSpeed: 2.7,
    walkSpeedZ: 1.6,
    runSpeed: 5.6,
    punchDamage: [5, 6],
    stats: { power: 3, speed: 5, energy: 3 },
    kit: {
      "D>A": { name: "Falcon Dive", archetype: "dive_kick", mp: 26, damage: 20, distance: 130, knockdown: true },
      "D^A": { name: "Hundred Fangs", archetype: "flurry", mp: 26, damage: 4, hits: 5, segTicks: 9, stepPx: 9, launchVy: 9, knockdown: true },
      "D>J": { name: "Falcon Spirit", archetype: "homing", mp: 30, damage: 14, passes: 2, knockdown: true }
    },
    attackOverrides: {
      punch1: { reach: 43, active: 5, recovery: 6, stepPx: 1.8 },
      punch2: { reach: 50, active: 5, recovery: 8, stepPx: 1.8 },
      finisher: { reach: 45 },
      runatk: { reach: 50 },
      jumpatk: { reach: 50 },
      sweep: { reach: 53 },
      swing: { reach: 80 },
      multihit: { reach: 47 },
      dive: { reach: 66, laneReach: 44 }
    }
  },
  {
    id: "sora",
    name: "Sora",
    tagline: "The quiet current",
    weaponClass: "unarmed",
    color: "#28606a",
    altColor: "#963c43",
    fx: { aura: "#5abdad", accent: "#bde5d0", ghost: "#28606a" },
    look: { skin: "#cd9671", hair: "#242335", hairStyle: "swept", glove: "#bf8a49", shoe: "#242335" },
    maxHp: 100,
    mpRegen: 0.14,
    walkSpeed: 2.4,
    walkSpeedZ: 1.5,
    runSpeed: 5.1,
    punchDamage: [5, 7],
    stats: { power: 3, speed: 4, energy: 5 },
    lore: { title: "The Quiet Current", bio: "A tidegate keeper who channels the rhythm of the coast through her wrapped hands. Sora enters the tournament to keep its power out of the wrong hands.", quote: "Breathe. Then move.", intro: "Let the noise fall away.", win: "The current carries on.", lose: "Even the tide must retreat." },
    kit: {
      "D>A": { name: "Tide Mirror", archetype: "mirror", mp: 40, damage: 0, clones: 2, lifetime: 360 },
      "D^A": { name: "Frost Geyser", archetype: "geyser", mp: 26, damage: 16, range: 260, delay: 16, knockdown: true },
      "D>J": { name: "Jade Pulse", archetype: "projectile", mp: 28, damage: 18 }
    },
    attackOverrides: { punch1: { reach: 42, startup: 7, active: 5, recovery: 7 }, punch2: { reach: 46, startup: 8, active: 5, recovery: 8 }, finisher: { reach: 48 }, runatk: { reach: 46 }, jumpatk: { reach: 46 }, uppercut: { reach: 45 }, multihit: { reach: 44 }, swing: { reach: 70 } }
  },
  {
    id: "isana",
    name: "Isana",
    tagline: "Harpooner of the deep",
    weaponClass: "harpoon",
    fx: { aura: "#9b7bff", accent: "#e6dcff", ghost: "#8f7bff" },
    lore: {
      title: "The Leviathan Hunter",
      bio: "The last harpooner of the Kessai whaling fleet. The night the Tidebrand sank, the leviathan it had kept asleep rose under her father's ship and swallowed it whole. Isana has hunted the deep every tide since; she means to raise the drowned sword and drive it through the old one's heart.",
      quote: "The sea takes. I take back.",
      intro: "Hold still. The line does the rest.",
      win: "Reeled in. Who's next?",
      lose: "The line... snapped...",
      rivalry: { target: "kaito", line: "Keep the Tidebrand drowned, storm boy, and the deep keeps eating our fleets. Out of my way." }
    },
    color: "#573678",
    altColor: "#2e6b5c",
    look: { skin: "#8f5b3c", hair: "#a2a6be", hairStyle: "swept", glove: "#c4b9a2", shoe: "#583822" },
    maxHp: 110,
    mpRegen: 0.13,
    walkSpeed: 2.2,
    walkSpeedZ: 1.4,
    runSpeed: 4.9,
    punchDamage: [6, 9],
    stats: { power: 4, speed: 3, energy: 3 },
    kit: {
      "D>A": { name: "Harpoon Line", archetype: "harpoon", mp: 26, damage: 8, range: 300, speed: 13 },
      "D^A": { name: "Whalefall", archetype: "leap_slam", mp: 30, damage: 22, distance: 150, radius: 95, knockdown: true },
      "D>J": { name: "Keelbreaker", archetype: "sweep", mp: 22, damage: 17, knockdown: true }
    },
    attackOverrides: {
      // Reach measured from the harpoon point and its smear on the rig (1 native px = 1.2 world units)
      punch1: { reach: 76, startup: 5, active: 5, recovery: 8, stepPx: 1.2 },
      punch2: { reach: 64, startup: 6, active: 5, recovery: 10, stepPx: 1.4 },
      finisher: { reach: 66 },
      runatk: { reach: 92 },
      jumpatk: { reach: 56 },
      swing: { reach: 72 },
      // Harpoon Line: the throw leaves the hand on tick 10; the pose then holds until the line is back
      special: { startup: 10, active: 4, recovery: 10 },
      // Keelbreaker: plant the harpoon, then snap the current upward in front of her.
      sweep: { reach: 108, startup: 12, active: 6, recovery: 16, bothSides: false, ignoreBlock: false, knockVx: 2, launchVy: 8 }
    }
  }
];

// src/combat.ts
function meleeOverlaps(attacker, target, spec) {
  if (spec.reach <= 0) return false;
  const forward = (target.x - attacker.x) * attacker.facing;
  const bodyRadius = 14;
  return (spec.bothSides ? Math.abs(forward) <= spec.reach + bodyRadius : forward >= -bodyRadius && forward <= spec.reach + bodyRadius) && Math.abs(target.z - attacker.z) <= (spec.laneReach ?? 28) && Math.abs(target.y - attacker.y) <= 50;
}
function finisherInReach(attacker, target, facing = attacker.facing) {
  return target.alive && (target.state === "dizzy" || target.state === "guardbreak") && target.y < 25 && meleeOverlaps({ x: attacker.x, z: attacker.z, y: attacker.y, facing }, target, attacker.getSpec("finisher"));
}
function contactOrigin(attacker, target) {
  return Math.abs(target.x - attacker.x) <= 14 ? target.x - attacker.facing : attacker.x;
}

// server/match.ts
function validIntent(raw) {
  if (!raw || ![-1, 0, 1].includes(raw.moveX) || ![-1, 0, 1].includes(raw.moveZ) || ![-1, 0, 1].includes(raw.runX)) return null;
  if (["attack", "jump", "defend"].some((k) => typeof raw[k] !== "boolean")) return null;
  if (raw.ultimate !== void 0 && typeof raw.ultimate !== "boolean") return null;
  if (raw.projectile !== void 0 && typeof raw.projectile !== "boolean") return null;
  if (raw.attackHeld !== void 0 && typeof raw.attackHeld !== "boolean") return null;
  if (raw.guard !== void 0 && typeof raw.guard !== "boolean") return null;
  const c = raw.command;
  if (c !== null && (!c || !["left", "right", "up"].includes(c.dir) || !["attack", "jump"].includes(c.trigger))) return null;
  return { projectile: raw.projectile === true, ultimate: raw.ultimate === true, attackHeld: raw.attackHeld === true, moveX: raw.moveX, moveZ: raw.moveZ, runX: raw.runX, attack: raw.attack, jump: raw.jump, defend: raw.defend, guard: raw.guard === true, walkOnly: raw.walkOnly === true, command: c ? { dir: c.dir, trigger: c.trigger } : null };
}
var serialize = (f) => ({ id: f.def.id, name: f.name, color: f.color, x: f.x, z: f.z, y: f.y, vx: f.vx, vy: f.vy, facing: f.facing, hp: f.hp, maxHp: f.maxHp, mp: f.mp, ultimateCharge: f.ultimateCharge, ultimate: f.isUltimate, powerTicks: f.powerTicks, ultimateAge: f.ultimateAge, ultimateX: f.ultimateX, ultimateZ: f.ultimateZ, ultimateFacing: f.ultimateFacing, slowTicks: f.slowTicks, prisonTicks: f.prisonTicks, state: f.state, t: f.t, gaitPhase: f.gaitPhase, freeze: f.freeze, weapon: f.weapon, move: f.moveCmd, seg: f.segIndex, hidden: f.hidden, armored: f.armored, inv: f.invuln, hit: f.hit, cap: f.hpCap, burn: f.burnTicks, xh: f.extraHits });
var Match = class {
  constructor(mode, members) {
    this.mode = mode;
    this.members = members;
    this.projectiles = [];
    this.clones = [];
    // Tide Mirror reflections, fighting for their owner's team
    this.hazards = [];
    // burning floor, frost geysers
    this.ticks = 0;
    this.intro = 120;
    this.winner = null;
    this.endedAt = 0;
    this.fighters = members.map((m, i) => new Fighter(CHARACTERS.find((c) => c.id === m.fighter).name, CHARACTERS.find((c) => c.id === m.fighter), m.team === 0 ? 650 - Math.floor(i / 2) * 65 : 950 + Math.floor(i / 2) * 65, 365 + Math.floor(i / 2) % 3 * 45, m.team === 0 ? 1 : -1));
    this.inputs = members.map(() => ({ ...EMPTY_INTENT }));
    this.lastInput = members.map(() => 0);
  }
  input(slot, intent) {
    if (!this.fighters[slot] || this.winner !== null) return;
    const old = this.inputs[slot];
    this.inputs[slot] = { ...intent, ultimate: intent.ultimate || old.ultimate, projectile: intent.projectile || old.projectile, attack: intent.attack || old.attack, jump: intent.jump || old.jump, guard: !!(intent.guard || old.guard), command: intent.command || old.command };
    this.lastInput[slot] = this.ticks;
  }
  clearInputs() {
    this.inputs = this.members.map(() => ({ ...EMPTY_INTENT }));
  }
  tick() {
    this.ticks++;
    if (this.winner !== null) return;
    if (this.intro > 0) this.intro--;
    for (const [i, f] of this.fighters.entries()) {
      f.finisherReady = this.fighters.some((o, j) => this.members[j].team !== this.members[i].team && finisherInReach(f, o));
      f.finisherOppositeReady = this.fighters.some((o, j) => this.members[j].team !== this.members[i].team && finisherInReach(f, o, -f.facing));
    }
    const used = [];
    for (const [i, f] of this.fighters.entries()) {
      const opponents = this.fighters.filter((x, j) => this.members[j].team !== this.members[i].team && x.alive);
      const nearest = opponents.sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0];
      used[i] = this.intro > 0 || !f.alive || this.ticks - this.lastInput[i] > 20 ? EMPTY_INTENT : this.inputs[i];
      f.update(used[i]);
      this.inputs[i] = { ...this.inputs[i], ultimate: false, projectile: false, attack: false, jump: false, guard: false, command: null, runX: 0 };
      if (f.wantsBlast) {
        this.projectiles.push(makeProjectile(f));
        f.wantsBlast = false;
      }
      if (f.wantsBlink) {
        f.wantsBlink = false;
        if (nearest) {
          f.x = Math.max(30, Math.min(WORLD_W - 30, nearest.x - nearest.facing * 42));
          f.z = nearest.z;
          f.y = 0;
          f.vy = 0;
          f.facing = nearest.x >= f.x ? 1 : -1;
        }
      }
    }
    const teamOf = (f) => this.members[this.fighters.indexOf(f.cloneOf ?? f)].team;
    const rivals = (a, b) => teamOf(a) !== teamOf(b);
    this.clones = tickClones(this.clones, [...this.fighters, ...this.clones], rivals);
    const all = [...this.fighters, ...this.clones];
    const apply = (a, b, p, c) => {
      const hp = b.hp;
      const result = b.takeHit(p);
      if (result !== "blocked") a.creditDamage(hp - b.hp);
      if (result !== "none" && result !== "counter") {
        b.hit = { n: ++b.hitSeq, k: HIT_INDEX[classifyHit(result, b.hp, p)], x: c.x, y: c.y };
        b.freeze = HITSTOP[classifyHit(result, b.hp, p)];
        if (!p.slam) a.freeze = a.state === "multihit" && !p.knockdown || a.sweeping && a.hitVictims.size > 1 ? 3 : b.freeze;
      }
    };
    resolveGrabs(this.fighters, (a, b) => this.members[this.fighters.indexOf(a)].team !== this.members[this.fighters.indexOf(b)].team, (a, b, p, c) => {
      const hp = b.hp;
      const result = b.takeHit(p);
      if (result !== "blocked") a.creditDamage(hp - b.hp);
      if (result !== "none" && result !== "counter") {
        b.hit = { n: ++b.hitSeq, k: HIT_INDEX[classifyHit(result, b.hp, p)], x: c.x, y: c.y };
        b.freeze = HITSTOP[classifyHit(result, b.hp, p)];
        if (!p.slam) a.freeze = a.state === "multihit" && !p.knockdown || a.sweeping && a.hitVictims.size > 1 ? 3 : b.freeze;
      }
    });
    resolveUltimates(all, rivals, (a, b, p) => {
      const result = b.takeHit(p);
      if (result !== "none" && result !== "counter") {
        b.hit = { n: ++b.hitSeq, k: HIT_INDEX[classifyHit(result, b.hp, p)], x: b.x, y: 36 };
        b.freeze = HITSTOP[classifyHit(result, b.hp, p)];
      }
    });
    const contacts = [];
    for (const a of all) {
      for (const b of all) {
        if (!rivals(a, b) || !b.hittable) continue;
        const slam = a.wantsSlam && Math.abs(a.x - b.x) <= (a.activeMove?.radius ?? 90) && Math.abs(a.z - b.z) <= 40 && b.y < 25;
        if (slam || a.canStrike(b) && a.attacking && meleeOverlaps(a, b, a.attacking)) contacts.push({ a, b, slam });
      }
    }
    const hits = contacts.map(({ a, b, slam }) => {
      const s = a.attacking;
      return { a, b, damage: slam ? a.activeMove?.damage ?? 14 : Math.round(a.attackDamage() * (a.state === "jumpatk" && a.dashing ? 1.6 : 1)), fromX: s?.bothSides && a.state === "dashatk" ? a.x + a.facing * 120 : contactOrigin(a, b), knockdown: slam || !!s?.knockdown, launchVy: slam ? 7.5 : s?.launchVy, ignoreBlock: s?.ignoreBlock, guard: slam ? 60 : s?.guard, fall: slam ? 70 : s?.fall, knockVx: s?.knockVx, finisher: a.state === "finisher" };
    });
    for (const f of all) f.wantsSlam = false;
    for (const hit of hits) {
      hit.a.hitRegistered = true;
      hit.a.hitVictims.add(hit.b);
      const beforeHp = hit.b.hp;
      const result = hit.b.takeHit(hit);
      if (result !== "blocked") hit.a.creditDamage(beforeHp - hit.b.hp);
      if (result !== "none" && result !== "counter") {
        hit.b.hit = { n: ++hit.b.hitSeq, k: HIT_INDEX[classifyHit(result, hit.b.hp, hit)], x: hit.b.x, y: 36 };
        hit.b.freeze = HITSTOP[classifyHit(result, hit.b.hp, hit)];
        hit.a.freeze = hit.a.state === "multihit" && !hit.knockdown || hit.a.sweeping && hit.a.hitVictims.size > 1 ? 3 : hit.b.freeze;
      }
    }
    const skills = resolveSkills(all, rivals, this.hazards, apply);
    this.hazards = skills.hazards;
    for (const sp of skills.spawns) this.clones = this.clones.filter((c) => c.cloneOf !== sp.owner).concat(makeClones(sp));
    interactProjectiles(this.projectiles, all, rivals);
    this.projectiles = advanceProjectiles(this.projectiles, all, rivals, (p, f) => {
      const hp = f.hp;
      const result = f.takeHit(shotHit(p));
      if (result !== "none") {
        if (result !== "blocked") p.owner.creditDamage(hp - f.hp);
        f.hit = { n: ++f.hitSeq, k: HIT_INDEX[classifyHit(result, f.hp, shotHit(p))], x: p.x, y: p.y };
        f.freeze = HITSTOP[classifyHit(result, f.hp, shotHit(p))];
      }
    });
    const alive = [0, 1].map((team) => this.fighters.some((f, i) => this.members[i].team === team && f.alive));
    if (!alive[0] || !alive[1]) this.finish(!alive[0] && !alive[1] ? "draw" : alive[0] ? 0 : 1);
    else if (this.ticks >= 60 * 180) {
      const health = [0, 1].map((team) => this.fighters.reduce((sum, f, i) => sum + (this.members[i].team === team ? f.hp / f.maxHp : 0), 0));
      this.finish(Math.abs(health[0] - health[1]) < 1e-4 ? "draw" : health[0] > health[1] ? 0 : 1);
    }
  }
  finish(winner) {
    this.winner = winner;
    this.endedAt = this.ticks;
  }
  state(self) {
    const team = this.members[self].team;
    const enemy = this.members.findIndex((m) => m.team !== team);
    const fighters = this.fighters.map(serialize), you = fighters[self], other = fighters[enemy];
    const ownerOf = (f) => this.fighters.indexOf(f.cloneOf ?? f);
    return {
      t: "state",
      projectiles: this.projectiles.map((p) => ({ ...p, owner: ownerOf(p.owner) })),
      clones: this.clones.map((c) => ({ ...serialize(c), owner: ownerOf(c), ticks: c.cloneTicks })),
      hazards: this.hazards.map((h) => ({ ...h, owner: ownerOf(h.owner) })),
      fighters,
      members: this.members,
      self,
      seconds: Math.max(0, 180 - Math.floor(this.ticks / 60)),
      winner: this.winner,
      snapshot: { phase: "fight", p1Sel: CHARACTERS.findIndex((c) => c.id === other.id), p2Sel: CHARACTERS.findIndex((c) => c.id === you.id), p1Locked: true, p2Locked: true, starting: false, introTimer: this.intro, wins: [0, 0], koTimer: 0, camX: Math.max(0, Math.min(WORLD_W - 960, you.x - 480)), shake: 0, combo: [0, 0], f: [other, you], pr: [], w: [], sp: [], ev: [] }
    };
  }
};

// server/reconnect.ts
var ReconnectBudget = class {
  constructor(milliseconds = 15e3) {
    this.since = null;
    this.remaining = milliseconds;
  }
  disconnect(now) {
    if (this.since === null) this.since = now;
  }
  left(now) {
    return Math.max(0, this.remaining - (this.since === null ? 0 : now - this.since));
  }
  resume(now) {
    if (this.left(now) <= 0) return false;
    this.remaining = this.left(now);
    this.since = null;
    return true;
  }
  get disconnected() {
    return this.since !== null;
  }
};

// server/index.ts
var port = Number(process.env.PORT || 8787);
var origins = process.env.ALLOWED_ORIGINS?.split(",").map((x) => x.trim()).filter(Boolean);
if (process.env.NODE_ENV === "production" && !origins?.length) throw new Error("Production requires ALLOWED_ORIGINS.");
var grace = process.env.NODE_ENV === "test" ? Number(process.env.RECONNECT_GRACE_MS || 15e3) : 15e3;
var log = (event, fields = {}) => console.log(JSON.stringify({ at: (/* @__PURE__ */ new Date()).toISOString(), event, ...fields }));
var lobby = new Lobby();
var clients = /* @__PURE__ */ new Map();
var matches = /* @__PURE__ */ new Set();
var stopping = false;
var tickMs = 0;
var staticDir = process.env.STATIC_DIR ? resolve(process.env.STATIC_DIR) : null;
var TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8"
};
async function serveStatic(req, res) {
  if (!staticDir || req.method !== "GET" && req.method !== "HEAD") return false;
  let path;
  try {
    path = decodeURIComponent((req.url || "/").split("?")[0]);
  } catch {
    return false;
  }
  let file = resolve(staticDir, "." + (path.endsWith("/") ? path + "index.html" : path));
  if (file !== staticDir && !file.startsWith(staticDir + sep)) return false;
  try {
    let info = await stat(file);
    if (info.isDirectory()) {
      file = join(file, "index.html");
      info = await stat(file);
    }
    const body = await readFile(file), ext = extname(file).toLowerCase();
    const hashed = file.startsWith(join(staticDir, "assets") + sep);
    res.writeHead(200, {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Content-Length": body.length,
      "Cache-Control": ext === ".html" ? "no-cache" : hashed ? "public, max-age=31536000, immutable" : "public, max-age=3600"
    });
    res.end(req.method === "HEAD" ? void 0 : body);
    return true;
  } catch {
    return false;
  }
}
var server = createServer((req, res) => {
  if (req.url !== "/health" && staticDir) {
    void serveStatic(req, res).then((done) => {
      if (!done && !res.headersSent) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
      }
    });
    return;
  }
  const ok = req.url === "/health" && !stopping;
  res.writeHead(ok ? 200 : req.url === "/health" ? 503 : 404, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(ok ? { ok: true, connections: wss.clients.size, matches: matches.size, queued: lobby.tickets.length, tickMs } : { ok: false }));
});
var wss = new WebSocketServer({ server, maxPayload: 4096 });
function send(id, data) {
  const socket = clients.get(id)?.socket;
  if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 256e3) socket.send(JSON.stringify(data));
}
function broadcastQueues() {
  for (const t of lobby.tickets) send(t.id, { t: "queued", count: lobby.count(t.mode), needed: t.mode === "1v1" ? 2 : 6 });
}
function end(match, reason) {
  matches.delete(match);
  for (const m of match.members) {
    const c = clients.get(m.id);
    if (c) c.match = null;
    send(m.id, { t: "ended", reason });
  }
  log("match_ended", { reason, matches: matches.size });
}
function remove(id, reason = "A player left. Match cancelled; return to the queue.") {
  lobby.remove(id);
  const c = clients.get(id);
  if (c?.match) end(c.match, reason);
  clients.delete(id);
  broadcastQueues();
}
function paused(match) {
  return match.members.some((m) => clients.get(m.id)?.budget.disconnected);
}
wss.on("connection", (socket, req) => {
  if (stopping || wss.clients.size > 300) {
    socket.close(1013, "Server full");
    return;
  }
  if (origins && !origins.includes(req.headers.origin || "")) {
    socket.close(1008, "Origin not allowed");
    return;
  }
  let id = randomUUID();
  clients.set(id, { socket, token: randomUUID(), match: null, alive: true, rate: 0, budget: new ReconnectBudget(grace), created: Date.now() });
  socket.on("pong", () => {
    const c = clients.get(id);
    if (c?.socket === socket) c.alive = true;
  });
  socket.on("message", (raw) => {
    let c = clients.get(id);
    if (!c || c.socket !== socket) return;
    if (++c.rate > 180) {
      remove(id, "A connection exceeded the message limit.");
      socket.close(1008, "Too many messages");
      return;
    }
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      remove(id);
      socket.close(1008, "Invalid JSON");
      return;
    }
    if (msg?.t === "resume" && !c.match && !lobby.tickets.some((t) => t.id === id)) {
      const previous = typeof msg.token === "string" ? Array.from(clients).find(([key, value]) => key !== id && value.token === msg.token) : void 0;
      if (!previous || !previous[1].match || !previous[1].budget.resume(Date.now())) {
        send(id, { t: "error", reason: "The reconnect window has ended. Please join the queue again." });
        return;
      }
      clients.delete(id);
      id = previous[0];
      c = previous[1];
      const old = c.socket;
      c.socket = socket;
      c.alive = true;
      c.rate = 0;
      old.terminate();
      send(id, { t: "session", token: c.token });
      send(id, { t: "matched", mode: c.match.mode });
      c.match.clearInputs();
      send(id, c.match.state(c.match.members.findIndex((m) => m.id === id)));
      log("player_reconnected");
    } else if (msg?.t === "ping" && Number.isFinite(msg.at)) {
      send(id, { t: "pong", at: msg.at });
    } else if (msg?.t === "queue" && !c.match) {
      if (!["1v1", "3v3"].includes(msg.mode) || !CHARACTERS.some((f) => f.id === msg.fighter)) {
        send(id, { t: "error", reason: "Choose a valid mode and fighter." });
        return;
      }
      send(id, { t: "session", token: c.token });
      lobby.join({ id, mode: msg.mode, fighter: msg.fighter });
      const members = lobby.take(msg.mode);
      if (members) {
        const match = new Match(msg.mode, members);
        matches.add(match);
        for (const m of members) {
          const member = clients.get(m.id);
          member.match = match;
          member.budget = new ReconnectBudget(grace);
          send(m.id, { t: "matched", mode: msg.mode });
        }
        log("match_started", { mode: msg.mode, matches: matches.size });
      }
      broadcastQueues();
    } else if (msg?.t === "input" && c.match && !paused(c.match)) {
      const intent = validIntent(msg.intent);
      if (intent) c.match.input(c.match.members.findIndex((m) => m.id === id), intent);
    } else if (msg?.t === "leave") {
      remove(id);
      socket.close(1e3);
    }
  });
  socket.on("close", () => {
    const c = clients.get(id);
    if (!c || c.socket !== socket) return;
    if (c.match && !stopping) {
      c.budget.disconnect(Date.now());
      c.match.clearInputs();
      log("player_disconnected");
    } else remove(id);
  });
  socket.on("error", () => socket.terminate());
});
var frame = 0;
var simulation = setInterval(() => {
  const start = performance.now(), now = Date.now();
  frame++;
  for (const [id, c] of clients) {
    if (c.budget.disconnected && c.budget.left(now) <= 0) {
      remove(id, "A player could not reconnect in time. Match cancelled.");
      c.socket.terminate();
    } else if (!c.match && !lobby.tickets.some((t) => t.id === id) && now - c.created > 3e4) {
      clients.delete(id);
      c.socket.close(1e3, "Idle connection");
    }
  }
  for (const match of matches) {
    if (paused(match)) {
      if (frame % 30 === 0) {
        const seconds = Math.ceil(Math.min(...match.members.map((m) => {
          const c = clients.get(m.id);
          return c.budget.disconnected ? c.budget.left(now) : Infinity;
        })) / 1e3);
        for (const m of match.members) send(m.id, { t: "connection", paused: true, seconds });
      }
      continue;
    }
    match.tick();
    if (match.winner !== null && match.ticks - match.endedAt > 300) {
      end(match, "Match complete. Enter the queue to play again.");
      continue;
    }
    if (match.ticks % 3 === 0) match.members.forEach((m, i) => send(m.id, match.state(i)));
  }
  tickMs = Math.round((performance.now() - start) * 100) / 100;
}, 1e3 / 60);
var rates = setInterval(() => {
  for (const c of clients.values()) c.rate = 0;
}, 1e3);
var heartbeat = setInterval(() => {
  for (const c of clients.values()) {
    if (c.budget.disconnected) continue;
    if (!c.alive) {
      c.socket.terminate();
      continue;
    }
    c.alive = false;
    c.socket.ping();
  }
}, 5e3);
var host = process.env.HOST || void 0;
server.listen(port, host, () => log("listening", { port, host: host ?? "all", static: !!staticDir }));
var stop = () => {
  if (stopping) return;
  stopping = true;
  clearInterval(simulation);
  clearInterval(rates);
  clearInterval(heartbeat);
  for (const c of clients.values()) c.socket.close(1001, "Server restarting");
  wss.close();
  server.close();
  setTimeout(() => {
    for (const socket of wss.clients) socket.terminate();
  }, 1e3).unref();
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
