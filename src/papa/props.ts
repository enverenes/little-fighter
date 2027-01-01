// What yard.ts puts into the street, drawn: doors and openings stand behind everybody, everything else in its place among them.
import { cast } from './glow';
import { on, patch } from './ink';
import { shadeOn } from './shine';
import { HORIZON, type View } from './view';
import { STREET, type World } from './world';
import { GRIPS, stands, THRESHOLD, type Thing } from './yard';

const TOP = STREET.top, W = 640, half = (v: number) => Math.round(v * 2) / 2;
/** Where the opening of a wall lies, seen from the middle of its drawing, in units. */
const MOUTH: Record<string, number> = { hull: 4, plank: 6, steps: -12, door1: 12 };
/** What is left of a house is wider than its door, and its beams lie out into the street: how far the middle of the drawing is from the door, and how far its lowest stone lies before the foot of the wall. */
const LIES: Record<string, readonly [dx: number, dy: number]> = { house: [18.5, 21], house1: [18.5, 21] };
/** These glow a little by themselves. */
const WARM = new Set(['iron', 'iron1', 'anvil']);
/** Both gates are painted into the hall of the wheel, half open: the piece of them that has to come down, in pixels of that picture, and how far. */
const BARS = { y: 300, w: 154, h: 88, down: 82 } as const, GATES: Record<string, number> = { bars: 1758, shut: 248 };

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
    const im = this.v.thing(name, x), c = this.v.g; if (!im) return; const w = im.width / 2, h = im.height / 2; c.imageSmoothingEnabled = false; // half a unit is left free on every side
    if (flip) { c.save(); c.translate(half(x), half(y)); c.scale(1, -1); c.drawImage(im, half(-(w - 1) / 2) - .5, -.5, w, h); c.restore(); return; } c.drawImage(im, half(x - (w - 1) / 2) - .5, half(y - h + 1) - .5, w, h);
  }
  /** Behind everybody: the walls, and what of them the wet ground gives back. */
  /** Where it stands in the picture. What belongs to the wall far behind him goes with that wall. */
  private spot(t: Thing, w: World) { return (t.far ? stands(t.far, w.cam, w.wide) : t.x) - w.cam; }
  back(w: World) {
    this.order = []; this.at = 0; if (!w.yard) return; const c = this.v.g;
    for (const t of w.yard.things) {
      if (!t.back) { this.order.push(t); continue; }
      const at = GATES[t.name]; if (at) { const up = t.gone ? 1 : t.part, y = Math.round((1 - Math.min(1, up)) * BARS.down / 2) * 2; if (y > 0) c.drawImage(this.v.img['wheel-far'], at, BARS.y, BARS.w, BARS.h, at / 2 + this.v.pan, (BARS.y + y) / 2, BARS.w / 2, BARS.h / 2); continue; }
      if (!t.pic) continue; const x = this.spot(t, w) - (MOUTH[t.pic] ?? 0), shake = t.hit < 3 && !t.gone ? (t.hit % 2 ? .5 : -.5) : 0; if (x < -160 || x > 800) continue; const foot = t.far ? HORIZON[w.place] + 2 : TOP + 4;
      c.save(); c.beginPath(); c.rect(0, foot - 2, 640, 30); c.clip(); c.globalAlpha = .2; this.piece(t.pic, x, foot, true); c.restore(); this.piece(t.pic, x + shake, foot); if (WARM.has(t.pic)) this.v.warmth(x, foot - 2, t.gone ? 70 : 34, .3 + Math.sin(this.v.time / 9) * .04);
    }
    this.order.sort((a, b) => a.z - b.z);
  }
  /** Everything that stands further back than `depth`, and has not been drawn yet. */
  upto(w: World, depth: number) { while (this.at < this.order.length && this.order[this.at].z <= depth) this.one(w, this.order[this.at++]); }
  private one(w: World, t: Thing) {
    if (!t.pic) return; const c = this.v.g, time = this.v.time, x = t.x - w.cam, y = TOP + t.z - t.y, own = LIES[t.pic], far = 90 + (own ? this.v.frames.props[t.pic][2] / 4 : 0); if (x < -far || x > W + far) return;
    if (t.gone > GRIPS && !t.stays) return; const calls = t.how === 'press' && !t.still && (!t.stays || !!t.held) && !t.gone && !t.waits?.(w);
    if (own) { this.piece(t.pic, x + own[0], y + own[1]); return; }
    if (t.y < 20) { c.fillStyle = shadeOn(w.place, .45, '4,6,12'); const f = this.v.frames.props[t.pic], n = Math.round(f[2] / 4) * .8; for (let i = -1; i <= 1; i++) patch(c, x - n * (1 - Math.abs(i) * .36), Math.round(TOP + t.z) + i, 2 * n * (1 - Math.abs(i) * .36), 1); }
    if (t.pic === 'mound2') cast(this.v.g, 'warm', x - 6, y + 1, 40, 9, .42); const bob = t.y > 0 && t.y < 30 && !t.stays ? Math.sin(time / 22 + t.x) * 1.5 : 0; this.piece(t.pic, x, y - bob + (t.y ? 0 : 1), t.turned); if (t.pic === 'shackles' && t.how === 'strike') this.v.warmth(x, y - 6, 20, .8); if (t.pic === 'anvil') this.v.warmth(x + 20, y - 18, 22, .35 + Math.sin(time / 7) * .06);
    if (calls) this.v.wisps.rises(w, x, y - Math.max(4, this.v.frames.props[t.pic][3] / 2 - 9), t.x); else if (!t.still && (!t.stays || t.how !== 'strike')) this.glint(x, y - this.v.frames.props[t.pic][3] / 4, time + t.x * 7);
    if (t.pic === 'key') { const middle = y - this.v.frames.props.key[3] / 4; this.v.warmth(x, middle, 26 + Math.floor(time / 8 % 4), .5); this.halo(x, middle, time); }
  }
  /** Short rays around something that shouldn't be overlooked, turning in steps. */
  private halo(x: number, y: number, time: number) {
    const c = this.v.g, turn = Math.floor(time / 7) % 8; for (let i = 0; i < 8; i++) { const a = (i + turn / 8) * Math.PI / 4, n = i % 2 ? 5 : 8; for (let k = 0; k < n; k++) { const r = 17 + k * 1.5; c.fillStyle = k < 2 ? '#fff0c0' : k < 5 ? '#e8b04e' : '#8a5a20'; if ((k + i) % 3 || k < 3) c.fillRect(half(x + Math.cos(a) * r), half(y + Math.sin(a) * r), 1, 1); } }
  }
  /** Now and then light runs over what can be taken. */
  private glint(x: number, y: number, time: number) {
    const n = Math.floor(time % 96 / 4); if (n > 5) return; const c = this.v.g, r = [1, 2, 4, 3, 2, 1][n]; c.fillStyle = '#ffffff'; x = on(x + 5); y = Math.round(y - 5);
    c.fillRect(x - r, y, r * 2 + 1, 1); c.fillRect(x, y - r, 1, r * 2 + 1); if (r > 2) { c.fillStyle = '#ffe9b8'; c.fillRect(x - 1, y - 1, 3, 3); }
  }
  /** In front of everybody: what flies to him, and the key that belongs to what he stands at. */
  front(w: World) {
    const h = w.hero; for (const o of this.took) { const k = o.t / 22, e = k * k * (3 - 2 * k), x = o.x + (h.x - o.x) * e, y = o.y + (TOP + h.z - 26 - o.y) * e - Math.sin(k * Math.PI) * 26; this.piece(o.pic, x - w.cam, y); }
  }
  signs(w: World) {
    const y = w.yard, t = y?.at(w), hud = this.v.hud; if (!y || !t || w.locked && !t.needs) return; const miss = t.needs?.(w), f = this.v.frames.props[t.pic], high = t.name === 'bars' || t.how === 'go' ? 66 : Math.max(t.y + (f ? Math.min(84, f[3] / 2) : 60) + 6, 62) + (t.how === 'press' && (!t.stays || t.held) && f ? 34 : 0), x = this.spot(t, w) * 2, at = ((t.far ? HORIZON[w.place] : TOP) + (t.back ? 0 : t.z) - high + Math.round(w.land?.high ?? 0)) * 2;
    if (miss) { hud.lack(this.v.g, miss, x, at + 20); return; }
    hud.want(this.v.g, { keys: [t.how === 'go' ? 'up' : t.how === 'guard' ? 'guard' : 'attack'], how: t.how === 'hold' || t.how === 'guard' ? 'hold' : t.how === 'mash' ? 'mash' : 'press', part: t.part || undefined, thing: t.with }, x, at + 26);
  }
  /** How far back he goes there, in units. */
  into(w: World) { return this.dim(w) * (w.yard?.through?.at.far ? TOP - HORIZON[w.place] : 7); }
  /** How far the dark of a door has closed over him, 0 to 1. */
  dim(w: World) { const g = w.yard?.through; return g ? Math.min(1, g.t / (THRESHOLD - 10)) : 0; }
}
