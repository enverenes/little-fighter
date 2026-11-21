import {
  Fighter, WORLD_W, GRAB_REACH, GRAB_LANE, GRAB_DIST, GRAB_MAX_HITS, GRAB_MASH_TICKS, THROW_BODY_DAMAGE,
  type HitParams,
} from './fighter';

// LF2 catch rules, shared by the local game and the authoritative online match:
// walking or running into a dizzy enemy holds it; attack strikes (the third strike knocks
// down), jump throws it toward the held stick direction, the victim taps or flicks the stick
// to shorten the hold, and a thrown body crashes into the thrower's enemies before it slams
// into the ground.

export type GrabHit = (source: Fighter, target: Fighter, params: HitParams, contact: { x: number; y: number }) => void;

const HOLDING = new Set(['catching', 'catchpunch', 'throwing']);

const power = (f: Fighter) => (f.powered ? 1.65 : 1);
export const grabStrikeDamage = (f: Fighter, last: boolean) => Math.round(f.def.punchDamage[last ? 1 : 0] * power(f));
export const throwDamage = (f: Fighter) => Math.round(f.def.punchDamage[1] * 2 * power(f));

/** The held victim stands in front of the catcher; the throw wind-up lifts it overhead. */
function pin(a: Fighter, v: Fighter) {
  const spec = a.state === 'throwing' ? a.getSpec('throwing') : undefined;
  const lift = spec ? Math.min(1, a.t / spec.startup) : 0;
  v.x = Math.max(30, Math.min(WORLD_W - 30, a.x + a.facing * GRAB_DIST * (1 - 0.45 * lift)));
  v.z = a.z;
  v.y = 34 * lift;
  v.vx = 0; v.vz = 0; v.vy = 0;
  v.facing = -a.facing as 1 | -1;
}

function hold(a: Fighter, v: Fighter, hit: GrabHit) {
  if (!HOLDING.has(a.state) || !a.alive || v.grabbedBy !== a || v.state !== 'caught' || !v.alive) {
    // The catcher was interrupted, or the victim was knocked out of the grip by someone else
    a.endCatch();
    if (v.grabbedBy === a) v.breakFree(a.x);
    return;
  }
  if (v.mash > 0) { a.grabTicks = Math.max(0, a.grabTicks - v.mash * GRAB_MASH_TICKS); v.mash = 0; }
  if (a.wantsGrabHit) {
    a.wantsGrabHit = false;
    const last = ++a.grabHits >= GRAB_MAX_HITS;
    hit(a, v, {
      damage: grabStrikeDamage(a, last), fromX: a.x, knockdown: last, ignoreBlock: true,
      launchVy: last ? 5 : undefined, knockVx: last ? 4 : undefined, fall: 0, guard: 0,
    }, { x: v.x - a.facing * 8, y: 42 });
    if (v.state !== 'caught') { a.endCatch(); v.grabbedBy = null; return; }
  }
  if (a.wantsRelease) {
    a.wantsRelease = false;
    a.throwVictim(v, throwDamage(a));
    return;
  }
  if (a.state === 'catching' && a.grabTicks <= 0) {
    a.endCatch();
    v.breakFree(a.x);
    return;
  }
  pin(a, v);
}

function tryCatch(a: Fighter, fighters: Fighter[], enemies: (a: Fighter, b: Fighter) => boolean) {
  // Touch players push the stick into the run ring, so a run catches as well as a walk
  if ((a.state !== 'walk' && a.state !== 'run') || !a.alive || a.grabbed || a.grabbedBy || a.y > 0) return;
  for (const v of fighters) {
    if (v === a || !enemies(a, v) || !v.alive || v.state !== 'dizzy' || v.grabbedBy || v.grabbed || v.y > 0 || v.invulnerable) continue;
    const forward = (v.x - a.x) * a.facing;
    if (forward < 0 || forward > GRAB_REACH || Math.abs(v.z - a.z) > GRAB_LANE) continue;
    a.startCatch(v);
    pin(a, v);
    return;
  }
}

function fly(v: Fighter, fighters: Fighter[], enemies: (a: Fighter, b: Fighter) => boolean, hit: GrabHit) {
  const by = v.thrownBy!;
  if (v.state !== 'fall' && !v.wantsThrowLand) { v.thrownBy = null; v.throwHits.clear(); return; }
  // Before the first bounce the body is a projectile for the thrower's side
  if (v.segIndex === 0 && v.y > 0) {
    for (const o of fighters) {
      if (o === v || o === by || !enemies(by, o) || !o.hittable || v.throwHits.has(o)) continue;
      // The tumbling body (~20 px thick at height v.y) against a standing body (~58 px tall)
      if (Math.abs(o.x - v.x) > 34 || Math.abs(o.z - v.z) > 24 || v.y > o.y + 58 || v.y + 20 < o.y) continue;
      v.throwHits.add(o);
      hit(by, o, {
        damage: Math.round(THROW_BODY_DAMAGE * power(by)), fromX: v.x - Math.sign(v.vx || -v.facing) * 40,
        knockdown: true, launchVy: 5, knockVx: 5, fall: 70, guard: 60,
      }, { x: (o.x + v.x) / 2, y: v.y + 24 });
    }
  }
  if (v.wantsThrowLand) {
    v.wantsThrowLand = false;
    const damage = v.throwDamage;
    v.thrownBy = null; v.throwDamage = 0; v.throwHits.clear();
    hit(by, v, { damage, fromX: v.x + v.facing * 20, knockdown: true, slam: true }, { x: v.x, y: 8 });
  }
}

/** Once per simulation tick, after every fighter has updated and before melee contacts are collected. */
export function resolveGrabs(fighters: Fighter[], enemies: (a: Fighter, b: Fighter) => boolean, hit: GrabHit) {
  for (const a of fighters) if (a.grabbed) hold(a, a.grabbed, hit);
  for (const v of fighters) if (v.grabbedBy && v.state === 'caught' && v.grabbedBy.grabbed !== v) v.breakFree(v.grabbedBy.x);
  for (const a of fighters) tryCatch(a, fighters, enemies);
  for (const v of fighters) if (v.thrownBy) fly(v, fighters, enemies, hit);
}
