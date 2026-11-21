/** Fixed floor reference within each authored row, including the airborne poses. */
export function kadeGroundReference(index: number): number {
  if (index < 8) return 0;
  if (index < 16) return 8;
  if (index < 20) return 16;
  if (index < 24) return 23;
  if (index < 28) return 24;
  if (index < 32) return 31;
  if (index < 40) return 32;
  return 40;
}
