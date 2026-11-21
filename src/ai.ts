import type { EnemyProfile } from './story-enemies';
import { bossSignature } from './boss-ultimates';
import { Fighter, WORLD_W, FLIP_MIN_T } from './fighter';
import { EMPTY_INTENT, type Intent } from './input';
import type { Difficulty } from './preferences';
import { WEAPONS } from './weapons';
import type { Archetype, Command } from './characters';

// Distance band (px) in which the bot likes each kind of special; close-range moves default to 0..110
const RANGE: Partial<Record<Archetype, [number, number]>> = {
  projectile: [120, 330], volley: [90, 300], homing: [110, 460], geyser: [80, 250], mirror: [0, 600],
  dash_slash: [60, 230], fire_rush: [90, 300], dive_kick: [70, 200], leap_slam: [80, 220], blink_strike: [90, 320],
  fault_needle:[80,300],vice_meridian:[50,220],backpressure:[0,130],
  cyclone: [0, 160], whirlwind: [0, 120], harpoon: [100, 300],
};

// Simple sparring-bot brain: close distance, align depth, attack in range,
// occasionally block or back off so it doesn't feel like a turret. Knows the
// LF2 rhythm: punishes dizzy / guard-broken targets with the finisher or a catch,
// backs off when its own fall or guard meter is high, and reacts to wind-ups.
// The difficulty sets how fast and how well it does all of that.

interface Level {
  react: number;                // ticks of an enemy wind-up before it can notice it
  block: number;                // chance to guard a noticed wind-up
  attackCd: [number, number];   // pause between its own strikes
  skillCd: [number, number];    // pause after a special
  skillBias: number;            // how eagerly it spends MP
  catchPlan: number;            // chance to grab a dizzy target instead of the finisher
  recover: number;              // chance to flip out of a knockdown
  juggle: boolean;              // chases falling bodies with extra hits
  ultimate: boolean;
  items: boolean;               // picks up drinks and weapons
  hesitate: number;             // chance to dither instead of attacking
}

export const LEVELS: Record<Difficulty, Level> = {
  easy:   { react: 9, block: 0.2,  attackCd: [70, 120], skillCd: [150, 220], skillBias: 0.5, catchPlan: 0.25, recover: 0.1,  juggle: false, ultimate: false, items: false, hesitate: 0.35 },
  normal: { react: 3, block: 0.6,  attackCd: [35, 80],  skillCd: [80, 130],  skillBias: 1,   catchPlan: 0.45, recover: 0.35, juggle: false, ultimate: true,  items: true,  hesitate: 0.08 },
  hard:   { react: 1, block: 0.8,  attackCd: [22, 55],  skillCd: [55, 95],   skillBias: 1.3, catchPlan: 0.6,  recover: 0.6,  juggle: true,  ultimate: true,  items: true,  hesitate: 0.02 },
  crazy:  { react: 0, block: 0.93, attackCd: [12, 32],  skillCd: [35, 65],   skillBias: 1.6, catchPlan: 0.75, recover: 0.85, juggle: true,  ultimate: true,  items: true,  hesitate: 0 },
};

/** Where the bot can see loose items (the game's weapon entities). */
export interface ItemView { kind: keyof typeof WEAPONS; x: number; z: number; y: number; state: 'ground' | 'flying' }

export class Brain {
  private combo: { remaining: number; state: Fighter['state']; t: number; queued: boolean } | null = null;
  private cooldown = 30;
  private retreatTicks = 0;
  private retreatCooldown = 0;
  private decision: Partial<Intent> = {};
  private decisionTicks = 0;
  private seed: number;
  private level: Level;
  private sawDizzy = false;  // the current dizzy spell has been planned for
  private catchPlan = false; // walk into it (catch) instead of the finisher
  private recoverRolled = false; // the current knockdown has been decided
  private guardReads = new WeakMap<Fighter, { state: Fighter['state']; t: number; seg: number; decided: boolean }>();
  private mirrorCd = 0;          // ticks before it summons reflections again
  private bossUltimateCd = 240;

  constructor(seed = 1, difficulty: Difficulty = 'normal', private profile?: EnemyProfile) {
    this.seed = seed;
    this.level = LEVELS[difficulty];
    // A small Lehmer seed yields near-zero first draws; warm up so the first decisions are unbiased
    for (let i = 0; i < 4; i++) this.rand();
  }

  setDifficulty(difficulty: Difficulty) { this.level = LEVELS[difficulty]; }

  // Deterministic-ish PRNG so behavior is stable frame to frame
  private rand(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  private span([lo, hi]: [number, number]) { return lo + Math.floor(this.rand() * (hi - lo)); }

  think(self: Fighter, target: Fighter, items: ItemView[] = []): Intent {
    if (!self.alive) return EMPTY_INTENT;
    // Observe even while pursuing another plan. A new state, restarted clock, or
    // new strike segment gives one new guard decision. Hitstop and switching
    // targets must not grant extra chances against the same wind-up.
    let guardRead = this.guardReads.get(target);
    if (!guardRead || guardRead.state !== target.state || target.t < guardRead.t || target.segIndex !== guardRead.seg) {
      guardRead = { state: target.state, t: target.t, seg: target.segIndex, decided: false };
      this.guardReads.set(target, guardRead);
    }
    guardRead.t = target.t;
    const L = this.level;
    if(this.profile?.boss){
      this.bossUltimateCd=Math.max(0,this.bossUltimateCd-1);
      if(this.bossUltimateCd===0&&!self.isUltimate){self.ultimateCharge=Math.min(100,self.ultimateCharge+.5);self.mp=Math.min(self.maxMp,self.mp+.35);}
    }
    if (this.retreatCooldown > 0) this.retreatCooldown--;
    const intent: Intent = { ...EMPTY_INTENT };
    // A launcher that connected: jump after the body (harder bots)
    if (self.launching && self.hitRegistered && L.juggle && !this.profile && self.freeze === 0) { this.combo = null; return { ...intent, jump: true }; }
    // Commit to a short string. Once it ends (or misses), leave a full pause to punish.
    const basic = ['punch1', 'punch2', 'finisher'].includes(self.state);
    if (this.combo) {
      const plan = this.combo;
      if (!basic && !['idle', 'walk'].includes(self.state)) {
        this.combo = null;
        this.cooldown = Math.max(this.cooldown, L.attackCd[0]);
      } else if (basic) {
        if (plan.state !== self.state || self.t < plan.t) plan.queued = false;
        plan.state = self.state; plan.t = self.t;
        const a = self.attacking!;
        const inReach = target.hittable && Math.abs(target.x-self.x) <= a.reach + 8 && Math.abs(target.z-self.z) < 24;
        if (!plan.queued && plan.remaining > 0 && self.state !== 'finisher' && self.t >= a.startup + a.active - 1) {
          plan.queued = true;
          if (inReach) {
            plan.remaining--;
            return { ...intent, attack: true, moveX: target.x >= self.x ? 1 : -1 };
          }
          plan.remaining = 0;
        }
        return intent;
      } else if (plan.state !== 'idle' && plan.state !== 'walk') {
        this.combo = null;
        this.cooldown = this.span(L.attackCd);
        this.decisionTicks = 0;
        return intent;
      }
    }
    // Air combo: meet a launched body, then keep chaining jump attacks while they connect
    if (L.juggle && !this.profile && (self.state === 'jump' || self.state === 'jumpatk') && target.state === 'fall') {
      const toward = target.x >= self.x ? 1 : -1;
      const near = Math.abs(target.x - self.x) < 62 && Math.abs(target.y - self.y) < 50 && Math.abs(target.z - self.z) < 22;
      if (self.state === 'jump' && near && !self.usedAirAttack) return { ...intent, attack: true, moveX: toward };
      if (self.state === 'jumpatk' && self.hitRegistered && self.airChain < 3 && self.t >= 7) return { ...intent, attack: true };
    }
    // A committed strike cannot pivot or reactively guard halfway through contact.
    if (self.attacking && !['counter', 'special', 'whirl'].includes(self.state)) return intent;
    // Held or frozen: struggle. Holding: a beat, one or two strikes, then a throw toward open ground
    if (self.state === 'caught' || self.state === 'frozen') return { ...intent, attack: this.rand() < 0.3, jump: this.rand() < 0.12 };
    if (self.state === 'catchpunch' || self.state === 'throwing') return intent;
    // Channelled specials: keep attack held while it still pays off
    const channel = self.activeMove?.archetype;
    if (self.state === 'special' && channel === 'volley') return { ...intent, attackHeld: (!this.profile || self.t < 20) && self.mp > 12 && Math.abs(target.z - self.z) < 30 };
    if (self.state === 'whirl' && channel === 'cyclone') return { ...intent, attackHeld: Math.abs(target.x - self.x) < 170 && self.mp > 8 };
    if (this.mirrorCd > 0) this.mirrorCd--;
    if (self.state === 'catching') {
      if (self.t < 8) return intent;
      if (self.grabHits < 2 && this.rand() < 0.7) return { ...intent, attack: true };
      return { ...intent, jump: true, moveX: self.x < WORLD_W / 2 ? 1 : -1 };
    }
    // Knocked flying: maybe flip out of it, decided once per knockdown
    if (self.state === 'fall') {
      if (!this.recoverRolled && self.canFlip) { this.recoverRolled = true; if (this.rand() < L.recover) return { ...intent, jump: true }; }
      return intent;
    }
    this.recoverRolled = false;
    if (target.state !== 'dizzy') this.sawDizzy = false;
    const signature=bossSignature(self);
    if(this.profile?.boss&&signature&&this.bossUltimateCd===0&&self.ultimateReady&&['idle','walk','run','defend'].includes(self.state)&&self.y===0&&target.alive&&Math.abs(target.x-self.x)<signature.range&&Math.abs(target.z-self.z)<90){
      self.facing=target.x>=self.x?1:-1;
      this.bossUltimateCd=self.hp<self.maxHp*.5?660:840;
      this.decisionTicks=0;this.cooldown=70;
      return {...intent,ultimate:true};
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
    const toward: -1 | 0 | 1 = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const away = (-toward || 1) as -1 | 1;

    // Juggle a body still falling within reach (harder bots only)
    if (!this.profile && L.juggle && target.juggleable && adx < 70 && adz < 20 && this.cooldown === 0) {
      intent.moveX = adx > 45 ? toward : 0;
      intent.attack = adx <= 60;
      if (intent.attack) this.cooldown = 8;
      return intent;
    }

    // Down, getting up, or still flickering with wake-up invincibility: nothing lands
    const targetDown = target.state === 'lying' || target.state === 'getup' || target.state === 'fall' || target.invuln > 0;
    if (targetDown) {
      const item = this.itemPlan(self, target, items);
      if (item) return { ...intent, ...item };
      // Wait facing the target; approaching during wake-up must not chase bots away.
      self.facing = toward || self.facing;
      return intent;
    }

    // Holding something: drink when safe, throw heavy things and bottles when lined up
    if (self.weapon) {
      const cls = WEAPONS[self.weapon].cls;
      if (cls === 'drink' && adx > 170 && this.cooldown === 0) { this.cooldown = 20; return { ...intent, attack: true }; }
      if ((cls === 'heavy' || cls === 'thrown') && adz < 14 && adx < 320 && adx > 60 && this.cooldown === 0) {
        self.facing = toward || self.facing;
        this.cooldown = this.span(L.attackCd);
        return { ...intent, attack: true, moveX: toward };
      }
    }

    // Punish: a dizzy target eats the finisher or gets caught; a guard-broken one eats the finisher
    if (target.state === 'dizzy' || target.state === 'guardbreak') {
      if (target.state === 'dizzy' && !this.sawDizzy) { this.sawDizzy = true; this.catchPlan = this.rand() < L.catchPlan; }
      if (adz > 10) intent.moveZ = dz > 0 ? 1 : -1;
      // Catch plan: keep walking into the dizzy target; the grab happens on contact
      if (target.state === 'dizzy' && this.catchPlan) { intent.moveX = toward || 1; return intent; }
      if (adx > 50) { intent.moveX = toward; return intent; }
      if (this.cooldown === 0) {
        intent.attack = true;
        this.cooldown = 10;
      }
      return intent;
    }

    // Our own meters are high: one more hit dizzies / breaks us, so disengage for a moment
    if (!this.profile && (self.fallPts > 30 || (self.guardPts > 45 && self.fallPts < 5))) {
      if (this.rand() < 0.25) {
        this.decision = { moveX: away, jump: true };
        this.decisionTicks = 1;
        this.cooldown = 30;
        Object.assign(intent, this.decision);
        // the jump edge only lasts a tick; keep walking away afterwards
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

    // Decide once when the wind-up is noticed in reach. Re-rolling every tick
    // makes even Normal nearly certain to block slow attacks.
    const spec = target.attacking;
    if (!guardRead.decided && spec && spec.reach > 0 && target.t >= L.react && target.t < spec.startup && adx < spec.reach + 20 && adz <= 28) {
      guardRead.decided = true;
      if (this.rand() < L.block) {
        this.decision = {};
        this.decisionTicks = 14;
        intent.defend = true; intent.guard = true;
        return intent;
      }
    }

    // Go for a drink when hurt or dry, or a weapon lying close by
    const item = this.itemPlan(self, target, items);
    if (item) return { ...intent, ...item };

    // Ranged story enemies keep a readable lane; at a wall they stand and fight.
    const [minRange, maxRange] = this.profile?.range ?? [0, 55];
    if (minRange > 0 && self.mp >= self.moveCost(self.def.kit['D>A'])) {
      self.facing = toward || self.facing;
      if (adz > 12) intent.moveZ = dz > 0 ? 1 : -1;
      // One short reposition, then commit. Walking after a ranged enemy must catch it.
      if (adx < minRange && adx > 60 && this.retreatCooldown === 0 && this.retreatTicks === 0) { this.retreatTicks = 12; this.retreatCooldown = 180; }
      if (this.retreatTicks > 0 && adx > 60 && adx < minRange && self.x + away * 50 > 30 && self.x + away * 50 < WORLD_W - 30) {
        this.retreatTicks--; intent.moveX = away; return intent;
      }
      this.retreatTicks = 0;
      if (adx > maxRange) { intent.moveX = toward; return intent; }
    }

    // Specials: pick one whose range fits right now (lined up, unless it hunts or summons)
    const kit = self.def.kit;
    const dirKey = dx > 0 ? 'right' : 'left';
    if (this.cooldown === 0) {
      const options = (['D>J', 'D>A', 'D^A'] as Command[]).filter((cmd) => {
        if (this.profile && !this.profile.commands.includes(cmd)) return false;
        // Reserve enough energy for Sevrin's next signature.
        if (this.profile?.boss && self.def.ultimateId === 'sevrin' && this.bossUltimateCd === 0 && self.ultimateCharge >= 65 && self.mp < 80) return false;
        const m = kit[cmd], [lo, hi] = this.profile?.boss && m.archetype === 'geyser' ? [0, m.range ?? 260] : RANGE[m.archetype] ?? [0, 110];
        const lined = m.archetype === 'homing' || m.archetype === 'mirror' || adz < (m.archetype==='vice_meridian'?60:m.archetype==='backpressure'?45:18);
        return self.mp >= self.moveCost(m) && adx >= lo && adx <= hi && lined && (m.archetype !== 'mirror' || this.mirrorCd === 0);
      });
      if (options.length && this.rand() < 0.35 * L.skillBias) {
        const cmd = options[Math.floor(this.rand() * options.length)];
        intent.command = { trigger: cmd === 'D>J' ? 'jump' : 'attack', dir: cmd === 'D^A' ? 'up' : dirKey };
        if (kit[cmd].archetype === 'mirror') this.mirrorCd = 480;
        this.cooldown = Math.round(this.span(L.skillCd) * (this.profile?.boss && self.hp < self.maxHp * .5 ? .65 : 1));
        return intent;
      }
    }

    if (minRange > 0 && adx >= minRange && adx <= maxRange && self.mp >= self.moveCost(self.def.kit['D>A'])) return intent;

    // Align depth first, then close horizontal distance
    if (adz > 12) {
      intent.moveZ = dz > 0 ? 1 : -1;
    }
    if (adx > (minRange === 0 ? Math.min(maxRange, (self.getSpec('punch1')?.reach ?? 55) - 6) : 49)) {
      intent.moveX = toward;
    } else if (adz <= 24 && this.cooldown === 0) {
      self.facing = toward || self.facing;
      const roll = this.rand() * (this.profile ? .78 : 1);
      if (roll < L.hesitate) {
        this.decision = {};
        this.decisionTicks = 20;
        this.cooldown = 10;
      } else if (roll < 0.62) {
        const length = this.profile?.range[0] ? 1 : L === LEVELS.easy ? (this.rand() < .25 ? 2 : 1) : L === LEVELS.normal ? 2 + Number(this.rand() < .3) : 3 + Number(this.rand() < (L === LEVELS.crazy ? .7 : .4));
        if (!self.weapon) this.combo = { remaining: length - 1, state: self.state, t: self.t, queued: false };
        this.decision = {};
        this.decisionTicks = 0;
        intent.attack = true;
        this.cooldown = this.span(L.attackCd);
      } else if (roll < 0.8) {
        // A guard up in their face: one tap, then wait it out
        this.decision = {};
        this.decisionTicks = 20;
        intent.defend = true; intent.guard = true;
        this.cooldown = 20;
      } else {
        // Sidestep in depth to flank
        this.decision = { moveZ: this.rand() < 0.5 ? 1 : -1 };
        this.decisionTicks = 12;
        this.cooldown = 15;
      }
    }

    return intent;
  }

  /** Walk to a useful loose item and press attack on top of it (the game turns that into a pickup). */
  private itemPlan(self: Fighter, target: Fighter, items: ItemView[]): Partial<Intent> | null {
    if (this.profile || !this.level.items || self.weapon || self.state !== 'idle' && self.state !== 'walk') return null;
    const thirsty = self.hp < self.maxHp * 0.6 || self.mp < 30;
    let best: ItemView | null = null, bestD = Infinity;
    for (const it of items) {
      if (it.state !== 'ground' || it.y > 0) continue;
      const cls = WEAPONS[it.kind].cls;
      if (cls === 'drink' ? !thirsty : cls !== 'light') continue;
      const d = Math.hypot(it.x - self.x, (it.z - self.z) * 2);
      // Never stroll past the enemy to reach it
      if (d < bestD && d < (cls === 'drink' ? 420 : 120) && Math.abs(it.x - target.x) > 50) { best = it; bestD = d; }
    }
    if (!best) return null;
    const dx = best.x - self.x, dz = best.z - self.z;
    if (Math.abs(dx) < 30 && Math.abs(dz) < 20) return { attack: true };
    return { moveX: Math.abs(dx) > 20 ? (dx > 0 ? 1 : -1) : 0, moveZ: Math.abs(dz) > 10 ? (dz > 0 ? 1 : -1) : 0 };
  }
}
