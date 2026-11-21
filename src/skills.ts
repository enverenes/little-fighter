import { Fighter, WORLD_W, Z_MIN, Z_MAX, type HitParams } from './fighter';
import type { Intent } from './input';
import { EMPTY_INTENT } from './input';
import { Brain } from './ai';
import { spawnPressure, resolvePressure, isPressure } from './sevrin-skills';

// World-level effects of the signature skills, shared by the local game and the authoritative
// online match (the way ultimates.ts is): the Cyclone's pull, Furnace Rush's burning trail,
// Frost Geyser's delayed eruption and Tide Mirror's clones.

export interface Hazard {
  kind: 'fire' | 'geyser' | 'fault_needle' | 'vice_meridian' | 'backpressure';
  facing?: 1 | -1;
  triggerAge?: number;
  x: number; z: number;
  age: number; life: number;
  delay?: number;   // geyser: ticks of telegraph before it erupts
  damage: number;
  owner: Fighter;
}
export type SkillHit = (source: Fighter, target: Fighter, params: HitParams, contact: { x: number; y: number }, effectToken?: object) => void;
export interface CloneSpawn { owner: Fighter; count: number; lifetime: number }

// Local identity only: no hazard data or network messages are changed.
const castTokens=new WeakMap<Fighter,{state:Fighter['state'];t:number;token:object}>();
const effectTokens=new WeakMap<Hazard,object>();
function castToken(f:Fighter){
  let cast=castTokens.get(f);
  if(!cast||cast.state!==f.state||f.t<cast.t){cast={state:f.state,t:f.t,token:{}};castTokens.set(f,cast);}
  cast.t=f.t;return cast.token;
}
function tagEffect(h:Hazard,token:object){effectTokens.set(h,token);return h;}
const FIRE_LIFE = 150;
const clampX = (x: number) => Math.max(30, Math.min(WORLD_W - 30, x));
const clampZ = (z: number) => Math.max(Z_MIN, Math.min(Z_MAX, z));

/** Where a Frost Geyser erupts: under the nearest enemy ahead within range, else a fixed distance ahead. */
function geyserPoint(f: Fighter, fighters: Fighter[], enemies: (a: Fighter, b: Fighter) => boolean) {
  const range = f.activeMove?.range ?? 260;
  let best: Fighter | null = null, bestD = Infinity;
  for (const e of fighters) {
    const ahead = (e.x - f.x) * f.facing;
    if (e === f || !enemies(f, e) || !e.hittable || ahead < 20 || ahead > range || Math.abs(e.z - f.z) > 50) continue;
    if (ahead < bestD) { best = e; bestD = ahead; }
  }
  return best ? { x: best.x, z: best.z } : { x: clampX(f.x + f.facing * 130), z: f.z };
}

/** Once per tick after the fighters update. Returns the live hazards and any clones to create. */
export function resolveSkills(fighters: Fighter[], enemies: (a: Fighter, b: Fighter) => boolean, hazards: Hazard[], hit: SkillHit) {
  const spawns: CloneSpawn[] = [];
  for (const f of fighters) {
    const m = f.activeMove,token=castToken(f);
    // Cyclone: drag nearby enemies into the spin (armor, grips and ice hold them in place)
    if (f.state === 'whirl' && m?.pull) {
      const a = f.attacking;
      if (a && f.t >= a.startup && f.t < a.startup + a.active) {
        for (const e of fighters) {
          if (e === f || !enemies(f, e) || !e.hittable || e.y > 30 || e.armored || e.state === 'caught' || e.state === 'frozen') continue;
          const dx = f.x - e.x, dz = f.z - e.z;
          if (Math.abs(dx) > m.pull || Math.abs(dz) > 50 || Math.abs(dx) < 18) continue;
          e.x = clampX(e.x + Math.sign(dx) * Math.min(2.4, Math.abs(dx) - 16));
          e.z = clampZ(e.z + Math.sign(dz) * Math.min(1.2, Math.abs(dz)));
        }
      }
    }
    if(f.wantsPressure){
      f.wantsPressure=false;
      // One live trap per owner; recasting replaces its old wire.
      if(m?.archetype==='backpressure')hazards=hazards.filter(h=>h.owner!==f||h.kind!=='backpressure');
      const h=spawnPressure(f);if(h)hazards.push(tagEffect(h,token));
    }
    if (f.wantsTrail) {
      f.wantsTrail = false;
      hazards.push(tagEffect({ kind: 'fire', x: clampX(f.x - f.facing * 14), z: f.z, age: 0, life: FIRE_LIFE, damage: 4, owner: f },token));
    }
    if (f.wantsGeyser) {
      f.wantsGeyser = false;
      const at = geyserPoint(f, fighters, enemies), delay = m?.delay ?? 16;
      const offsets = f.def.spriteId === 'enemy-regent' ? f.hp < f.maxHp * .5 ? [-160,-80,0,80,160] : [-80,0,80] : [0];
      for (const offset of offsets) hazards.push(tagEffect({ kind: 'geyser', x: clampX(at.x + offset), z: at.z, age: 0, life: delay + 24, delay, damage: m?.damage ?? 16, owner: f },token));
    }
    if (f.wantsMirror) {
      f.wantsMirror = false;
      spawns.push({ owner: f, count: m?.clones ?? 2, lifetime: m?.lifetime ?? 360 });
    }
  }
  for (const h of hazards) {
    h.age++;
    if(isPressure(h)){resolvePressure(h,fighters,enemies,(a,b,p,c)=>hit(a,b,p,c,effectTokens.get(h)??h));continue;}
    if (h.kind === 'fire') {
      // Flames on the floor light anyone of the other side who stands in them
      for (const e of fighters) {
        if (!enemies(h.owner, e) || !e.hittable || e.y > 6 || e.burnTicks > 0 || e.state === 'fall') continue;
        if (Math.abs(e.x - h.x) > 16 || Math.abs(e.z - h.z) > 12) continue;
        hit(h.owner, e, { damage: h.damage, fromX: h.x - e.facing * 4, knockdown: true, effect: 'burn', launchVy: 5, knockVx: 2.5, fall: 70, guard: 60 }, { x: e.x, y: 10 }, effectTokens.get(h)??h);
      }
    } else if (h.age === h.delay) {
      // The ice column bursts up: unblockable from below, launches for a juggle
      for (const e of fighters) {
        if (!enemies(h.owner, e) || !e.hittable || e.y > 40) continue;
        if (Math.abs(e.x - h.x) > 32 || Math.abs(e.z - h.z) > 24) continue;
        hit(h.owner, e, { damage: h.damage, effect: h.owner.def.spriteId === 'enemy-cinder' ? 'burn' : undefined, fromX: h.x - h.owner.facing, knockdown: true, launchVy: 10.5, knockVx: 0.8, ignoreBlock: true, fall: 70, guard: 60 }, { x: e.x, y: 20 }, effectTokens.get(h)??h);
      }
    }
  }
  return { hazards: hazards.filter((h) => h.age < h.life), spawns };
}

/** Water reflections beside and behind the owner: one hit breaks them, they strike for half. */
export function makeClones(s: CloneSpawn): Fighter[] {
  const out: Fighter[] = [];
  for (let i = 0; i < s.count; i++) {
    const side = i % 2 === 0 ? -1 : 1, o = s.owner;
    const c = new Fighter(o.name, o.def, clampX(o.x - o.facing * 30), clampZ(o.z + side * 34), o.facing, o.color);
    c.cloneOf = o; c.cloneTicks = s.lifetime; c.damageScale = 0.5;
    c.maxHp = 1; c.hp = 1; c.hpCap = 1; c.mp = 0;
    out.push(c);
  }
  return out;
}

const cloneBrains = new WeakMap<Fighter, Brain>();
/** Allied reflections choose their own enemies. No targets: regroup beside the owner. */
export function tickClones(clones: Fighter[], fighters: Fighter[], enemies: (a: Fighter, b: Fighter) => boolean): Fighter[] {
  for (const c of clones) {
    c.cloneTicks--;
    if (!c.alive || !c.cloneOf!.alive || c.cloneTicks <= 0) continue;
    const targets = fighters.filter(f => f.alive && f !== c && enemies(c, f));
    const target = targets.sort((a,b) => Math.hypot(a.x-c.x,(a.z-c.z)*2)-Math.hypot(b.x-c.x,(b.z-c.z)*2))[0];
    let intent: Intent = { ...EMPTY_INTENT };
    if (target) {
      let brain = cloneBrains.get(c);
      if (!brain) { brain = new Brain(Math.floor(c.x+c.z*7), 'normal'); cloneBrains.set(c, brain); }
      intent = brain.think(c, target);
    } else {
      const owner=c.cloneOf!, dx=owner.x-owner.facing*35-c.x, dz=owner.z-c.z;
      if (Math.abs(dx)>45) intent.moveX=dx>0?1:-1;
      if (Math.abs(dz)>30) intent.moveZ=dz>0?1:-1;
    }
    c.update({ ...intent, command: null, ultimate: false, projectile: false });
  }
  return clones.filter((c) => c.alive && c.cloneTicks > 0 && c.cloneOf!.alive);
}
