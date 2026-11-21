/** Render-only interpolation. Simulation objects are never changed by drawing. */
export class PositionInterpolation {
  private previous = new WeakMap<object, { x: number; z: number; y: number; hidden?: boolean }>();
  capture(items: Array<{ x: number; z: number; y: number; hidden?: boolean }>) {
    for (const f of items) this.previous.set(f, { x: f.x, z: f.z, y: f.y, hidden: f.hidden });
  }
  view<T extends { x: number; z: number; y: number; hidden?: boolean; freeze?: number }>(f: T, alpha: number): T {
    const prev = this.previous.get(f);
    // Teleports and contact freeze must appear immediately, without a trailing slide.
    if (!prev || f.freeze || prev.hidden !== f.hidden || Math.hypot(f.x-prev.x, f.z-prev.z, f.y-prev.y) > 64) return f;
    const q = Math.max(0, Math.min(1, alpha));
    return Object.assign(Object.create(f), {
      x: prev.x+(f.x-prev.x)*q, z: prev.z+(f.z-prev.z)*q, y: prev.y+(f.y-prev.y)*q,
    });
  }
}

/** Offsets are authored at 60 Hz and sampled by elapsed time on any display. */
export class CameraImpulse {
  private offsets: Array<[number, number]> = [];
  private age = 0;
  clear() { this.offsets = []; this.age = 0; }
  add(xs: number[], ys: number[]) {
    const start = Math.floor(this.age);
    for (let i = 0; i < Math.max(xs.length, ys.length); i++) {
      const at = start+i;
      const prev = this.offsets[at] ?? [0, 0];
      this.offsets[at] = [prev[0]+(xs[i]??0), prev[1]+(ys[i]??0)];
    }
  }
  sample(deltaTicks: number): [number, number] {
    const index = Math.floor(this.age), fraction = this.age-index;
    const a = this.offsets[index] ?? [0, 0], b = this.offsets[index+1] ?? [0, 0];
    const result: [number, number] = [a[0]+(b[0]-a[0])*fraction, a[1]+(b[1]-a[1])*fraction];
    this.age += Math.max(0, deltaTicks);
    if (this.age >= this.offsets.length) this.clear();
    return result;
  }
}
