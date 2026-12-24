// What yard.ts puts into the street, drawn: doors and openings stand behind everybody, everything else in its place among them.
import { HORIZON, type View } from './view';
import { STREET, type World } from './world';
import { THRESHOLD, type Thing } from './yard';

const TOP = STREET.top, half = (v: number) => Math.round(v * 2) / 2;
/** Where the opening of a wall lies, seen from the middle of its drawing, in units. */
const MOUTH: Record<string, number> = { hull: 4, plank: 6, steps: -12, door1: 12 };
/** These glow a little by themselves. */
const WARM = new Set(['iron', 'iron1', 'anvil']);
/** The portcullis is painted into the hall of the wheel, half open: the piece of it that has to come down, in pixels of that picture, and how far. */
const BARS = { x: 1758, y: 300, w: 154, h: 88, down: 82 } as const;

export class Props {
  private order: Thing[] = []; private at = 0;
  /** What has just been taken, on its way to him. */
  private took: { pic: string; x: number; y: number; t: number }[] = [];
  constructor(private v: View) {}
  fresh() { this.took = []; }
  taken(pic: string, x: number, y: number) { this.took.push({ pic, x, y, t: 0 }); }
  tick(w: World) {
    for (const o of this.took) o.t++; const h = w.hero;
    this.took = this.took.filter(o => { if (o.t < 22) return true; this.v.spray(h.x, TOP + h.z - 30, 14, ['#fff3d6', '#ffd58a', '#c9d6e8'], 0, TOP + h.z); return false; });
    if (w.yard) for (const t of w.yard.things) if (t.pic === 'shackles' && t.how === 'strike' && this.v.time % 5 === 0) this.v.bit(t.x + (Math.random() - .5) * 16, TOP + t.z - t.y - 6, (Math.random() - .5) * .4, -.5 - Math.random() * .6, 40, '#ffb04a', 0);
  }
  piece(name: string, x: number, y: number, flip = false) {
    const f = this.v.frames.props[name], c = this.v.g; if (!f) return; const w = f[2] / 2, h = f[3] / 2; c.imageSmoothingEnabled = false;
    if (flip) { c.save(); c.translate(half(x), half(y)); c.scale(1, -1); c.drawImage(this.v.img.props, f[0], f[1], f[2], f[3], half(-w / 2), 0, w, h); c.restore(); return; } c.drawImage(this.v.img.props, f[0], f[1], f[2], f[3], half(x - w / 2), half(y - h), w, h);
  }
  /** Behind everybody: the walls, and what of them the wet ground gives back. */
  back(w: World) {
    this.order = []; this.at = 0; if (!w.yard) return; const c = this.v.g;
    for (const t of w.yard.things) {
      if (!t.back) { this.order.push(t); continue; }
      if (t.name === 'bars') { const up = t.gone ? 1 : t.part, y = Math.round((1 - Math.min(1, up)) * BARS.down / 2) * 2; if (y > 0) c.drawImage(this.v.img['wheel-far'], BARS.x, BARS.y, BARS.w, BARS.h, BARS.x / 2 + this.v.pan, (BARS.y + y) / 2, BARS.w / 2, BARS.h / 2); continue; }
      if (!t.pic) continue; const x = t.x - w.cam - (MOUTH[t.pic] ?? 0), shake = t.hit < 3 && !t.gone ? (t.hit % 2 ? .5 : -.5) : 0; if (x < -160 || x > 800) continue; const foot = t.far ? HORIZON[w.place] + 2 : TOP + 4;
      c.save(); c.beginPath(); c.rect(0, foot - 2, 640, 30); c.clip(); c.globalAlpha = .2; this.piece(t.pic, x, foot, true); c.restore(); this.piece(t.pic, x + shake, foot); if (WARM.has(t.pic)) this.v.warmth(x, foot - 2, t.gone ? 70 : 34, .3 + Math.sin(this.v.time / 9) * .04);
    }
    this.order.sort((a, b) => a.z - b.z);
  }
  /** Everything that stands further back than `depth`, and has not been drawn yet. */
  upto(w: World, depth: number) { while (this.at < this.order.length && this.order[this.at].z <= depth) this.one(w, this.order[this.at++]); }
  private one(w: World, t: Thing) {
    if (!t.pic) return; const c = this.v.g, time = this.v.time, x = t.x - w.cam, y = TOP + t.z - t.y; if (x < -90 || x > 730) return;
    if (t.hangs) {
      const [up, side] = w.yard!.hang(t), f = this.v.frames.props[t.pic], top = y - up - f[3] / 2; let k = 0;
      for (let at = top + 3; at > -8; at -= 4, k++) { const s = half(side * (at / Math.max(1, top)) * .9), a = half(at); if (k % 2) { c.fillStyle = '#0c0b0e'; c.fillRect(half(x + s) - 1, a - 4, 2, 5); c.fillStyle = '#6b5a4c'; c.fillRect(half(x + s) - .5, a - 3.5, 1, 4); } else { c.fillStyle = '#0c0b0e'; c.fillRect(half(x + s) - 2, a - 4, 4, 5); c.fillStyle = '#8a7462'; c.fillRect(half(x + s) - 1.5, a - 3.5, 3, 4); c.fillStyle = '#1a1614'; c.fillRect(half(x + s) - .5, a - 2.5, 1, 2); } }
      this.v.warmth(x + side, y - up - 14, 26 + Math.floor(time / 8 % 4), .55); this.halo(x + side, y - up - 12, time); this.piece(t.pic, x + side, y - up); this.glint(x + side, y - up - 14, time);
    } else {
      if (t.y < 20) { c.globalAlpha = .45; c.fillStyle = '#04060c'; const f = this.v.frames.props[t.pic], n = Math.round(f[2] / 4) * .8; for (let i = -2; i <= 2; i++) c.fillRect(half(x - n * (1 - Math.abs(i) * .22)), half(TOP + t.z + i * .5), half(2 * n * (1 - Math.abs(i) * .22)), .5); c.globalAlpha = 1; }
      if (t.pic === 'mound2') this.v.warmth(x - 8, y - 10, 34, .42); const bob = t.y > 0 && t.y < 30 && !t.stays ? Math.sin(time / 22 + t.x) * 1.5 : 0; this.piece(t.pic, x, y - bob + (t.y ? 0 : 1)); if (t.pic === 'shackles' && t.how === 'strike') this.v.warmth(x, y - 6, 20, .8); if (t.pic === 'anvil') this.v.warmth(x + 20, y - 18, 22, .35 + Math.sin(time / 7) * .06);
      if (!t.still && (!t.stays || t.how !== 'strike')) this.glint(x, y - this.v.frames.props[t.pic][3] / 4, time + t.x * 7);
    }
  }
  /** Short rays around something that shouldn't be overlooked, turning in steps. */
  private halo(x: number, y: number, time: number) {
    const c = this.v.g, turn = Math.floor(time / 7) % 8; for (let i = 0; i < 8; i++) { const a = (i + turn / 8) * Math.PI / 4, n = i % 2 ? 5 : 8; for (let k = 0; k < n; k++) { const r = 17 + k * 1.5; c.fillStyle = k < 2 ? '#fff0c0' : k < 5 ? '#e8b04e' : '#8a5a20'; if ((k + i) % 3 || k < 3) c.fillRect(half(x + Math.cos(a) * r), half(y + Math.sin(a) * r), 1, 1); } }
  }
  /** Now and then light runs over what can be taken. */
  private glint(x: number, y: number, time: number) {
    const n = Math.floor(time % 96 / 4); if (n > 5) return; const c = this.v.g, r = [1, 2, 4, 3, 2, 1][n]; c.fillStyle = '#ffffff'; x = half(x + 5); y = half(y - 5);
    c.fillRect(x - r, y - .5, r * 2 + .5, 1); c.fillRect(x - .25, y - r, 1, r * 2); if (r > 2) { c.fillStyle = '#ffe9b8'; c.fillRect(x - 1, y - 1.5, 2.5, 3); }
  }
  /** In front of everybody: what flies to him, and the key that belongs to what he stands at. */
  front(w: World) {
    const h = w.hero; for (const o of this.took) { const k = o.t / 22, e = k * k * (3 - 2 * k), x = o.x + (h.x - o.x) * e, y = o.y + (TOP + h.z - 26 - o.y) * e - Math.sin(k * Math.PI) * 26; this.piece(o.pic, x - w.cam, y); }
  }
  signs(w: World) {
    const y = w.yard, t = y?.at(w), hud = this.v.hud; if (!y || !t || w.locked && !t.needs) return; const miss = t.needs?.(w), f = this.v.frames.props[t.pic], high = t.name === 'bars' || t.how === 'go' ? 66 : t.hangs ? t.y + 46 : Math.max(t.y + (f ? Math.min(84, f[3] / 2) : 60) + 6, 62), x = (t.x - w.cam) * 2, at = ((t.far ? HORIZON[w.place] : TOP) + (t.back ? 0 : t.z) - high) * 2;
    if (miss) { hud.lack(this.v.g, miss, x, at + 20); return; }
    hud.want(this.v.g, { keys: [t.how === 'go' ? 'up' : t.how === 'guard' ? 'guard' : 'attack'], how: t.how === 'hold' || t.how === 'guard' ? 'hold' : t.how === 'mash' ? 'mash' : 'press', part: t.part || undefined, thing: t.with }, x, at + 26);
  }
  /** How far back he goes there, in units. */
  into(w: World) { return this.dim(w) * (w.yard?.through?.at.far ? TOP - HORIZON[w.place] : 7); }
  /** How far the dark of a door has closed over him, 0 to 1. */
  dim(w: World) { const g = w.yard?.through; return g ? Math.min(1, g.t / (THRESHOLD - 10)) : 0; }
}
