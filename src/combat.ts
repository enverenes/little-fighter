import type { Fighter, AttackSpec } from './fighter';

/** The hurt volume includes the body, not just its center. No dead zone at overlap. */
export function meleeOverlaps(attacker: Pick<Fighter,'x'|'z'|'y'|'facing'>, target: Pick<Fighter,'x'|'z'|'y'>, spec: Pick<AttackSpec,'reach'|'bothSides'|'laneReach'>): boolean {
  if (spec.reach <= 0) return false;
  const forward = (target.x - attacker.x) * attacker.facing;
  const bodyRadius = 14;
  return (spec.bothSides ? Math.abs(forward) <= spec.reach + bodyRadius : forward >= -bodyRadius && forward <= spec.reach + bodyRadius)
    && Math.abs(target.z - attacker.z) <= (spec.laneReach ?? 28) && Math.abs(target.y - attacker.y) <= 50;
}

/** A super punch is contextual: a vulnerable rival must be in front and within contact range. */
export function finisherInReach(attacker: Fighter, target: Fighter, facing = attacker.facing): boolean {
  return target.alive && (target.state === 'dizzy' || target.state === 'guardbreak')
    && target.y < 25 && meleeOverlaps({ x: attacker.x, z: attacker.z, y: attacker.y, facing }, target, attacker.getSpec('finisher')!);
}

export function contactOrigin(attacker: Pick<Fighter,'x'|'facing'>, target: Pick<Fighter,'x'>): number {
  // Exact overlap still has a meaningful attack direction for guards and knockback.
  return Math.abs(target.x - attacker.x) <= 14 ? target.x - attacker.facing : attacker.x;
}
