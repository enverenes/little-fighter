// Chains, link by link, and what hangs at their ends: Morrow's hook, the hooks of his room, the jailer's shackle and the chain the father throws.
// Where they fly is decided in gaoler.ts and chain.ts.
import { FIST } from './chain';
import { HAND, RATTLE } from './gaoler';
import { hand } from './hand';
import { HOOK } from './hook';
import { FINE, grain } from './ink';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

/** One link seen from the front and the next one from its edge, in pixels: `a` lit, `b` rust, `c` in the shade, `o` the dark line around it. */
const SLIM = [['..ooooooo..', '.oabaabbbo.', 'oabooooobbo', 'oao.....oco', 'obbooooobco', '.obbbcbcco.', '..ooooooo..'], ['.ooooooo.', 'oaabaabbo', 'obccbccco', '.ooooooo.']];
const THICK = [['...ooooooooo...', '.ooaabaaabboo..', '.oaabbbbbbbbbo.', 'oabbooooooobbbo', 'oabo.......obco', 'obbo.......obco', 'obbbooooooobcco', '.obbbcbbbcccco.', '..oobcccbccoo..', '...ooooooooo...'], ['..oooooooooo..', '.oaaabaaabbbo.', 'oaabbbbbbbbbco', 'obbccbbcccbcco', '.obccccccccco.', '..oooooooooo..']];
type Look = Record<string, string>;
const RUST: Look = { a: '#c4743a', b: '#8c4526', c: '#552719', o: '#08060d' }, HOT: Look = { a: '#f0a052', b: '#b0572a', c: '#69301c', o: '#08060d' }, STEEL: Look = { a: '#d9e6f5', b: '#7f93b4', c: '#3f4c6c', o: '#070912' };
/** How many ways a link can lie, over half a circle. */
const TURNS = 24;
type Point = readonly [x: number, y: number];
/** Where a figure's pictures hold the chain, ahead of the feet and above them. */
const FISTS: Record<string, Point> = { oa8: [HAND.x, HAND.y + 2], oa9: [71, 83], oa10: [15, 47], oa11: [-24, 40] };

export class Iron {
  constructor(private v: View) {}

  /** Links that have been turned once, kept: a chain across the whole room has more than a hundred of them. */
  private turned = new Map<string, HTMLCanvasElement>();
  /** A chain along a line of points, given in units on the screen. */
  private links(p: readonly Point[], look: Look, thick = false) {
    const c = this.v.g, pitch = thick ? 5.1 : 3.6; let left = 0, n = 0;
    for (let k = 1; k < p.length; k++) {
      const [ax, ay] = p[k - 1], [bx, by] = p[k], long = Math.hypot(bx - ax, by - ay); if (long < .01) continue; const ux = (bx - ax) / long, uy = (by - ay) / long, turn = Math.round(Math.atan(uy / (Math.abs(ux) < .001 ? .001 : ux)) / Math.PI * TURNS);
      for (; left <= long; left += pitch, n++) { const x = ax + ux * left, y = ay + uy * left; if (x > -8 && x < 648) { const s = this.link(n % 2, turn, look, thick), half = s.width / 2; c.drawImage(s, (Math.round(x * FINE) - half) / FINE, (Math.round(y * FINE) - half) / FINE, s.width / FINE, s.height / FINE); } } left -= long;
    }
  }
  /** One link, turned by so many steps of the half circle. The light always comes from above. */
  private link(edge: number, turn: number, look: Look, thick: boolean) {
    const key = `${look.a}${edge}${turn}${thick}`; let s = this.turned.get(key); if (s) return s;
    const rows = (thick ? THICK : SLIM)[edge], h = rows.length, w = rows[0].length, size = thick ? 18 : 14, a = turn / TURNS * Math.PI, ux = Math.cos(a), uy = Math.sin(a), by = turn ? .5 : 1; s = document.createElement('canvas'); s.width = s.height = size; const g = s.getContext('2d')!;
    for (let r = 0; r < h; r += by) for (let q = 0; q < w; q += by) { const c = look[rows[Math.floor(r)][Math.floor(q)]]; if (!c) continue; const x = q - w / 2 + .5, y = r - h / 2 + .5; g.fillStyle = c; g.fillRect(Math.round(size / 2 + x * ux - y * uy - .5), Math.round(size / 2 + x * uy + y * ux - .5), 1, 1); }
    this.turned.set(key, s); return s;
  }
  /** From one point to another, hanging through by `sag` and running in waves of `shake`. */
  private hang(ax: number, ay: number, bx: number, by: number, sag: number, shake = 0, floor = 999): Point[] {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, by - ay) / 9)), t = this.v.time; return Array.from({ length: n + 1 }, (_, k): Point => { const u = k / n; return [ax + (bx - ax) * u, Math.min(floor, ay + (by - ay) * u + Math.sin(u * Math.PI) * sag + Math.sin(u * 15 - t * .8) * shake * Math.sin(u * Math.PI))]; });
  }
  private fist(a: Actor, w: World): Point { const f = a.who === 'hero' ? hand(w.now(a).pic) : FISTS[w.now(a).pic] ?? [20, 40]; return [a.x - w.cam + a.face * f[0], STREET.top + a.z - a.y - f[1]]; }
  /** The hook or the shackle, open to the side it flies to. `turn` tilts it. */
  private piece(name: 'hook' | 'ring', x: number, y: number, dir: number, turn = 0, seen = 1) {
    const f = this.v.irons[name], c = this.v.g, px = (n: number) => Math.round(n * FINE) / FINE; c.save(); c.globalAlpha = seen; c.translate(px(x), px(y)); if (dir > 0) c.scale(-1, 1); if (turn) c.rotate(turn);
    c.drawImage(this.v.img.iron, f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, f[2] / FINE, f[3] / FINE); c.restore();
  }

  /** What lies behind the figures: the chains of the room, trembling over the lane before their hooks come. */
  under(w: World) {
    for (const r of w.gaol.runners) {
      const age = RATTLE - r.wait, y = STREET.top + r.z - 13, c = this.v.g, wide = Math.min(1, Math.max(0, age) / 10); if (r.wait > RATTLE) continue;
      c.fillStyle = `rgba(0,0,0,${.34 * wide})`; c.fillRect(0, Math.round(STREET.top + r.z), 640, 2);
      if (r.wait > 0) { const from = r.dir > 0 ? 0 : 640, to = r.dir > 0 ? 640 * wide : 640 - 640 * wide; this.links(Array.from({ length: 41 }, (_, k): Point => { const u = k / 40; return [from + (to - from) * u, y + Math.sin(u * 60 + this.v.time * 1.9) * (1.1 + 1.5 * age / RATTLE) * (1 - u * .5)]; }), HOT, true); }
      else this.links([[r.dir > 0 ? -10 : 650, y], [r.x - w.cam - r.dir * 24, y]], HOT, true);
      if (r.wait > 0) this.piece('hook', (r.dir > 0 ? 3 : 637) + Math.sin(this.v.time * 1.4) * 1.5, y, r.dir, 0, wide);
    }
    const m = w.morrow, k = w.gaol.hook; if (m && k && k.state !== 'home' && k.y < 30 && k.state !== 'held') this.drop(k.x - w.cam, STREET.top + k.z, 11);
  }
  private drop(x: number, y: number, r: number) { const c = this.v.g; c.fillStyle = 'rgba(0,0,0,.4)'; for (let i = -2; i <= 2; i++) { const e = Math.round(r * Math.sqrt(1 - i * i / 6)); c.fillRect(Math.round(x) - e, Math.round(y) + i, e * 2, 1); } }

  /** What flies in front of them. */
  over(w: World) {
    const { cam } = w, m = w.morrow, k = w.gaol.hook, v = this.v;
    if (m && k) {
      const [hx, hy] = this.fist(m, w), x = k.x - cam, y = STREET.top + k.z - k.y, back = k.state === 'back', far = Math.hypot(x - hx, y - hy), lies = STREET.top + Math.max(k.z, m.z);
      if (k.state !== 'home') this.links(this.hang(hx, hy, x - (back ? 0 : k.dir * 23), y, k.state === 'held' ? 3 : back ? Math.min(46, far * .3) : 10, k.state === 'held' ? 1.4 : k.state === 'out' ? 4 : 1, lies), RUST, true);
      this.piece('hook', x - (back ? 0 : k.dir * 22), y, k.dir, k.state === 'home' ? k.t * .5 : 0);
      if (k.state === 'out' || k.state === 'home') this.speed(x - k.dir * 26, y, k.dir, k.t);
    }
    for (const r of w.gaol.runners) if (r.wait <= 0) { const x = r.x - cam, y = STREET.top + r.z - 13; this.piece('hook', x - r.dir * 22, y, r.dir); this.speed(x - r.dir * 28, y, r.dir, v.time); }
    for (const a of w.actors) if (a.who === 'jailer' && a.move === 'lash' && w.now(a).pic === 'ja8') this.lash(a, w);
    const l = w.chain.link, h = w.hero;
    if (l) {
      const [hx, hy] = this.fist(h, w), x = l.x - cam, y = STREET.top + l.z - l.y, held = l.state === 'held' || l.state === 'ride';
      this.links(this.hang(hx, hy, x, y, held ? 1 : l.state === 'back' ? 14 : 5, held ? 1 : 3, STREET.top + Math.max(l.z, h.z)), STEEL); this.piece('ring', x, y, l.dir, l.state === 'back' ? l.t * .3 : 0);
      if (l.state === 'out') this.speed(x - l.dir * 10, y, l.dir, l.t);
    }
    const q = h.hook; if (q && q.t > HOOK.throws) { // on its way to a ring, or tight between it and his hand
      const [hx, hy] = this.fist(h, w), dx = q.x - cam - hx, dy = STREET.top - q.y + 6 - hy, u = q.on ? 1 : Math.min(1, q.way / Math.max(1, Math.hypot(dx, dy))), x = hx + dx * u, y = hy + dy * u; this.links(this.hang(hx, hy, x, y, q.on ? 0 : 5, q.on ? .7 : 3), STEEL); this.piece('ring', x, y, h.face, Math.atan2(dy, Math.abs(dx)) * -h.face);
    }
    v.ink.flush(v.g);
  }
  /** The air behind something fast: bright close to it, torn and dark farther back. */
  private speed(x: number, y: number, dir: number, t: number) {
    const i = this.v.ink, c = i.tones.cold, held = t >> 1; for (const [o, late, long] of [[-6, 7, 26], [-3, 0, 40], [1, 3, 30], [5, 10, 22]]) for (let k = 0; k < long; k++) if (grain(k * .22 + held * 3.1, o + held) > .2 + k / long * .5) i.dot(x - dir * (k + late), y + o * (1 - k / long * .4), c[Math.min(4, Math.floor(late / 6 + k / long * 3.4))]); i.flush(this.v.g);
  }
  /** The shackle shoots out of the jailer's hand and is back before the arm comes down. */
  private lash(a: Actor, w: World) {
    const first = !!w.now(a).hit, u = first ? Math.min(1, (a.t + 2) / 5) : Math.max(0, 1 - a.t / 11), x0 = a.x - w.cam + a.face * 34, y0 = STREET.top + a.z - 46, caught = a.struck.includes(w.hero.id) && w.hero.move === 'hurt', x = caught ? w.hero.x - w.cam : x0 + a.face * (8 + 72 * u), y = caught ? STREET.top + w.hero.z - 28 : y0 + 14 * u; if (u < .06 && !caught) return;
    this.links(this.hang(x0, y0, x, y, first ? -9 : 12, first ? 2 : 4), RUST); this.piece('ring', x, y, a.face); if (first) this.speed(x - a.face * 8, y, a.face, a.t);
  }
}
