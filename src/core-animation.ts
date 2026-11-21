import type { ResolvedClip } from './sprites';

/** Sheet A: six walk poses, guard, dizzy, recoil, knockdown and recovery. */
export const CORE_ANIMATIONS: Record<string, { frames: number[]; clip: ResolvedClip }> = {
  walk: { frames: [0, 1, 2, 3, 4, 5], clip: { kind: 'loop', tpf: 6 } },
  defend: { frames: [6, 7], clip: { kind: 'seq', tpf: 3 } },
  dizzy: { frames: [8, 9, 10, 11], clip: { kind: 'loop', tpf: 10 } },
  hurt: { frames: [12, 13], clip: { kind: 'seq', tpf: 7 } },
  caught: { frames: [12, 13], clip: { kind: 'seq', tpf: 6 } }, // held by a catcher: recoils on each strike (Sheet B brings the real hold)
  guardbreak: { frames: [12, 13, 9], clip: { kind: 'seq', tpf: 6 } },
  fall: { frames: [15, 16, 17], clip: { kind: 'seq', tpf: 5 } },
  fall_ko: { frames: [12, 15, 16, 17, 18], clip: { kind: 'seq', tpf: 6 } },
  lying_pre: { frames: [17, 18], clip: { kind: 'seq', tpf: 4 } },
  lying: { frames: [18], clip: { kind: 'seq', tpf: 1 } },
  lying_dead: { frames: [18], clip: { kind: 'seq', tpf: 1 } },
  getup: { frames: [19, 20, 21, 23], clip: { kind: 'seq', tpf: 4 } },
  pickup: { frames: [21, 20, 22, 20, 21, 23], clip: { kind: 'seq', tpf: 2 } },
};

/** Airborne and bounce poses follow physics; the ground impact must not play in mid-air. */
export function coreFallFrame(t: number, segment: number): number {
  return segment === 1 ? 2 : t < 5 ? 0 : 1;
}

export function isKeyedPixel(r: number, g: number, b: number, a: number): boolean {
  return a < 128 || (r > 180 && b > 180 && g < 100);
}

/** Only grounded poses may be registered to their opaque foot bounds. */
export function coreGround(index: number, bottom: number, impactGround: number): number {
  return index === 15 || index === 16 ? impactGround : bottom;
}
