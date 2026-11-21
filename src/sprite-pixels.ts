/** Eight-connected opaque regions. Diagonal pixel-art outlines belong together. */
function opaqueRegions(data: Uint8ClampedArray, width: number, height: number): number[][] {
  const seen = new Uint8Array(width * height), regions: number[][] = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || data[start * 4 + 3] < 128) continue;
    const pending = [start], region: number[] = [];
    seen[start] = 1;
    while (pending.length) {
      const p = pending.pop()!, x = p % width, y = Math.floor(p / width);
      region.push(p);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
        const n = ny * width + nx;
        if (seen[n] || data[n * 4 + 3] < 128) continue;
        seen[n] = 1; pending.push(n);
      }
    }
    regions.push(region);
  }
  return regions;
}

/**
 * Kade's motion masters draw each body and its smear as one connected silhouette.
 * Tight rectangular crops also contain the previous pose's disconnected trail.
 * Isolate before measuring registration; otherwise that trail changes the scale.
 * Do not use this on sheets with detached projectiles, sparks or held items.
 */
export function isolateConnectedPose(data: Uint8ClampedArray, width: number, height: number): void {
  const regions = opaqueRegions(data, width, height);
  const body = regions.reduce<number[]>((largest, region) => region.length > largest.length ? region : largest, []);
  for (const region of regions) if (region !== body) for (const p of region) data.fill(0, p * 4, p * 4 + 4);
}

/** Remove only measured isolated specks; connected one-pixel details are untouched. */
export function removeDetachedSpecks(data: Uint8ClampedArray, width: number, height: number, maxSize: number): void {
  const regions = opaqueRegions(data, width, height);
  const largest = Math.max(0, ...regions.map(region => region.length));
  for (const region of regions) if (region.length <= maxSize && region.length < largest) {
    for (const p of region) data.fill(0, p * 4, p * 4 + 4);
  }
}
