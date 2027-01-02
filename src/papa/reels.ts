// The films of the story (tale.ts, strips.ts). Each is a sheet of up to a hundred drawings, as large as six screens.
// Packed they all fit into the memory; unpacked only a few of them would. So they are fetched in the background, one after another in the order of the story, and only what is seen now and next is unpacked.

/** So often a film that didn't come is asked for again, and so long one waits in between, in milliseconds. After that the story goes on without it. */
const TRIES = 4, AGAIN = 700;

export class Reels {
  private packed = new Map<string, Promise<Blob>>(); private open = new Map<string, ImageBitmap>(); private busy = new Set<string>(); private lost = new Map<string, number>(); private wanted: readonly string[] = [];
  /** For automated play-throughs: nothing that has been opened is ever put away. */
  keep = false;
  constructor(private art: string) {}
  /** Fetches them all, one after another, so that nothing else has to wait for them. */
  async fetch(names: readonly string[]) { for (const n of names) await this.get(n).catch(() => undefined); }
  private get(name: string) {
    let p = this.packed.get(name); if (p) return p; p = fetch(`${this.art}${name}.webp`).then(r => { if (!r.ok) throw new Error('film missing: ' + name); return r.blob(); });
    p.catch(() => this.packed.delete(name)); this.packed.set(name, p); return p;
  }
  /** What is needed now, and soon. Everything else is put away. */
  want(names: readonly string[]) {
    this.wanted = names; if (!this.keep) for (const [n, b] of this.open) if (!names.includes(n)) { b.close(); this.open.delete(n); }
    for (const n of names) if (!this.open.has(n) && !this.busy.has(n) && !this.gone(n)) void this.unpack(n);
  }
  private async unpack(name: string) {
    this.busy.add(name);
    try { const b = await createImageBitmap(await this.get(name)); if (this.keep || this.wanted.includes(name)) this.open.set(name, b); else b.close(); this.lost.delete(name); }
    catch { this.lost.set(name, (this.lost.get(name) ?? 0) + 1); await new Promise(ok => setTimeout(ok, AGAIN)); }
    this.busy.delete(name);
  }
  private gone(name: string) { return (this.lost.get(name) ?? 0) >= TRIES; }
  /** The story may go on: this film lies ready, or it will never come. */
  ready(name: string) { return this.open.has(name) || this.gone(name); }
  film(name: string): ImageBitmap | undefined { return this.open.get(name); }
  /** Waits until all of these lie ready. */
  async all(names: readonly string[]) { this.want(names); while (names.some(n => !this.ready(n))) { await new Promise(ok => setTimeout(ok, 15)); this.want(names); } }
}
