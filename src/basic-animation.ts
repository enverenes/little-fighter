import type { AttackSpec } from './fighter';

/** Contact holds, then authored follow-through/recoil keys settle into the next wind-up. */
export function basicAttackFrame(t: number, spec: Pick<AttackSpec, 'startup' | 'active' | 'recovery'>,
  phased: { pre: number[]; hit: number; post: number[] }, queued: boolean): number {
  if (t < spec.startup) return phased.pre.length
    ? phased.pre[Math.min(phased.pre.length-1, Math.floor(Math.pow(Math.max(0,t)/spec.startup,.65)*phased.pre.length))] : phased.hit;
  const contactEnd = spec.startup+spec.active;
  // When there are several recoil keys, the first is the extended follow-through.
  const recoilStart = contactEnd-(phased.post.length > 1 ? 1 : 0);
  if (t < recoilStart || !phased.post.length) return phased.hit;
  const recovery = queued ? Math.ceil(spec.recovery/2) : spec.recovery;
  const progress = Math.max(0, (t-recoilStart)/Math.max(1,recovery+contactEnd-recoilStart));
  return phased.post[Math.min(phased.post.length-1, Math.floor(Math.pow(progress,.7)*phased.post.length))];
}
