// The reeds between the last house and the ship. Nobody has cut them since that night. Whoever wants to get through has to make his own way, and he isn't the only one in there:
// where the tips move against the wind somebody waits. Strike first, or be struck.
// Something runs through them with sickles (reaper.ts), and somebody goes through them with a lantern and calls a name (seeker.ts). What it all looks like is in sedge.ts.
import { HIDE, REED } from './kin';
import type { Hit } from './moves';
import { within } from './pace';
import { jumps } from './reaper';
import { Seeker } from './seeker';
import { Stand, LONG, LOOSE, type Clump } from './stand';
import type { Actor, World } from './world';

/** Where they stand: how far along, and then how deep in the street each of them. Where three stand side by side nobody gets past. */
const STANDS: readonly (readonly number[])[] = [
  [196, 2], [268, 4], [420, 8, 36, 64], [556, 3], [704, 6, 40], [780, 64], [930, 10, 38, 66], [1062, 5, 54], [1140, 30], [1236, 3],
  [REED.lamp, 9, 37, 65], [1480, 3], [1660, 8, 36, 64], [1740, 9, 37, 65], [1820, 7, 36, 63], [1900, 9, 35, 65], [REED.bread, 2],
  [2210, 4], ...HIDE.rows, [2980, 3],
];
/** How near one has to come until somebody in there loses his patience. How long he holds still from then on, how long he waits at most, and how often the tips give him away. */
const NEAR = { x: 84, z: 46 } as const, DRAWS = 27, PATIENCE = 400, SIGNS = 84;
/** What a blow costs somebody who believed that nobody had seen him. */
const CAUGHT = 1.7;
/** For how long it only rustles at the far end of the field, how fast the first of them then comes through it, how near it comes before it jumps, and how often one of them goes back into hiding. */
const STARTS = 54, RUNS = 2.7, SPRINGS = 96, BACK = 2;
/** What a piece of bread is worth. */
const EATS = 24;

export class Reeds extends Stand {
  readonly seeker: Seeker;
  /** The first way through them, the field, the post with the things of the others, and what he takes from there. */
  part: 'path' | 'field' | 'post' | 'free' = 'path';
  /** Something comes through the field, and one only sees them fall. */
  runs = 0; private starts = 0;
  /** So many he has found before they found him. */
  caught = 0;
  private readonly lurks = new Map<number, { c: Clump; t: number; wakes: number }>();
  private readonly hid = new Map<number, number>();

  constructor(w: World, wave: number) {
    super(STANDS); const from = w.hero.x + 30;
    for (const c of this.clumps) { const row = STANDS.find(([x]) => Math.abs(x - c.x) < 9)!; if (wave && c.x < from && row.length > 2 && c.z > 20 && c.z < 50) c.cut = LONG; c.keeps = row[0] === 420 && c.z === 36 || row[0] === 1236 ? 'birds' : row[0] === REED.bread ? 'bread' : ''; }
    this.seeker = new Seeker(w, wave > 0); w.mood = 'hope'; const y = w.yard!; if (wave > 1) this.part = 'field';
    y.put({ name: 'post', pic: 'post', x: REED.post, z: 1, still: true, stays: true });
    y.put({ name: 'way', pic: 'hull', how: 'go', x: REED.hull, back: true, near: 24, stays: true, waits: q => !q.quiet, needs: q => q.yard!.bag.has('twig') ? '' : 'i_twig' });
  }

  /* ---------- a blade goes through them ---------- */
  struck(w: World, a: Actor, hit: Hit) {
    super.struck(w, a, hit); const s = this.seeker; if (a.y > 60) return; // it is right there, and it doesn't even lift a hand
    if (!s.hidden && a.who === 'hero' && !a.struck.includes(s.a.id) && (s.a.x - a.x) * a.face > hit.from - 12 && (s.a.x - a.x) * a.face < hit.to + 8 && Math.abs(s.a.z - a.z) < hit.depth) { a.struck.push(s.a.id); s.frightened(w); }
  }
  fells(w: World, c: Clump, dir: 1 | -1, by: Actor, hit?: Hit) {
    super.fells(w, c, dir, by, hit);
    if (c.keeps === 'bread') w.yard!.put({ name: 'bread', pic: 'bread', x: c.x + 4, z: 8, near: 26, done: q => { const h = q.hero; h.hp = Math.min(h.max, h.hp + EATS); q.say({ k: 'mend', x: h.x, z: h.z }); q.cue('mpick', h.x); } });
    if (c.by) this.flushes(w, c, dir, by, hit); if (c.x === REED.lamp + LOOSE[1] && this.seeker.part === 'in') this.seeker.frightened(w);
  }
  /** Whoever sat in there. */
  private flushes(w: World, c: Clump, dir: 1 | -1, by: Actor, hit?: Hit) {
    const a = w.actors.find(q => q.id === c.by), l = a && this.lurks.get(a.id); c.by = 0; if (!a || !l) return; this.lurks.delete(a.id); a.move = ''; w.set(a, 'walk'); if (by.who !== 'hero' || !hit) { this.comes(w, a, c); return; }
    this.caught++; by.struck.push(a.id); w.hurt(a, { ...hit, dmg: hit.dmg * CAUGHT, lift: 3.4, push: 6, pull: undefined, soft: false, stop: 8, shake: 6, breaks: true }, by, dir);
  }

  /* ---------- who hides in them ---------- */
  /** The nearest of them that still stands and in which nobody sits. */
  private free(x: number, z: number, far: number, fits: (c: Clump) => boolean = () => true) { let best: Clump | null = null, d = far; for (const c of this.clumps) { const q = Math.abs(c.x - x) + Math.abs(c.z - z) * .8; if (!c.cut && !c.by && q < d && !(this.seeker.part === 'in' && Math.abs(c.x - REED.lamp) < 20) && fits(c)) { d = q; best = c; } } return best; }
  /** Somebody comes: if there are reeds where he comes from nobody sees more of him than that. */
  enters(w: World, a: Actor) { if (w.wave === 1 && this.part === 'path') { this.part = 'field'; this.runs = a.id; a.x = REED.runs; a.z = 36; w.set(a, 'lurk'); return; } const c = this.free(a.x, a.z, 74); if (c) this.goesIn(w, a, c); }
  goesIn(w: World, a: Actor, c: Clump) { a.x = c.x; a.z = c.z; a.vx = 0; c.by = a.id; c.stirs = 26; this.hid.set(a.id, (this.hid.get(a.id) ?? 0) + 1); a.move = ''; w.set(a, 'lurk'); this.lurks.set(a.id, { c, t: 0, wakes: -1 }); }
  /** Reeds somebody could go back into: not too far from him, and not where the father stands. */
  cover(w: World, a: Actor) { return (this.hid.get(a.id) ?? 0) >= BACK || this.lurks.size > 1 ? null : this.free(a.x, a.z, 230, c => Math.abs(c.x - w.hero.x) > 66 && c.x > w.cam + 40 && c.x < w.cam + 600); }
  /** In how many ticks somebody comes out of there. */
  waking(a: Actor) { const l = this.lurks.get(a.id); return l && l.wakes >= 0 ? DRAWS - l.wakes : null; }
  private comes(w: World, a: Actor, c: Clump) {
    this.lurks.delete(a.id); c.by = 0; if (!c.cut) c.opens = 20; const h = w.hero; a.face = h.x > a.x ? 1 : -1; a.wait = 0; a.move = ''; w.cue('reedrush', a.x, .92); w.say({ k: 'reeds', x: c.x, z: c.z, dir: a.face, n: 0 });
    if (a.who === 'mower') jumps(w, a); else if (a.who === 'hound') { a.vx = a.face * 5.1; a.vy = 3.5; a.y = .1; w.set(a, 'leap'); } else w.set(a, Math.abs(h.x - a.x) < 70 && a.who === 'fisher' ? 'hook' : 'walk');
  }

  /* ---------- one tick, after everybody has moved ---------- */
  fly(w: World) {
    super.fly(w); const h = w.hero;
    if (this.runs) this.rush(w); for (const a of w.actors) if (a.who === 'mower' && a.hp > 0) { const s = w.now(a); if (s.hit) this.struck(w, a, s.hit); }
    let next = [...this.lurks.values()].filter(l => l.wakes >= 0).length; for (const [id, l] of [...this.lurks]) {
      const a = w.actors.find(q => q.id === id); if (!a || a.hp <= 0 || a.move !== 'lurk') { this.lurks.delete(id); if (l.c.by === id) l.c.by = 0; continue; } l.t++; a.x = l.c.x; a.z = l.c.z; if (h.hp <= 0) continue;
      if (l.wakes >= 0) { if (++l.wakes > DRAWS) this.comes(w, a, l.c); continue; } if (l.t % SIGNS === id * 29 % SIGNS) { l.c.stirs = 22; w.cue('reedrush', a.x, 1.1); }
      if (next < 1 && l.t > 44 && (Math.abs(h.x - a.x) < NEAR.x && Math.abs(h.z - a.z) < NEAR.z || l.t > PATIENCE)) { next++; l.wakes = 0; l.c.stirs = DRAWS + 4; w.cue('reedrush', a.x, .84); }
    }
    this.seeker.tick(w, this.clumps.find(c => c.x === REED.lamp + LOOSE[1])); if (this.part === 'post' && this.seeker.part === 'lights' && !w.yard!.get('twig') && !w.yard!.bag.has('twig')) this.shines(w);
  }
  /** One sees them fall, one after the other, and it comes nearer. */
  private rush(w: World) {
    const a = w.actors.find(q => q.id === this.runs), h = w.hero; if (!a || a.hp <= 0) { this.runs = 0; return; } if (a.move !== 'lurk') { this.runs = 0; return; }
    if (this.starts++ < STARTS) { if (this.starts === 4) { w.cue('reedrush', a.x, .8); for (const c of this.clumps) if (!c.cut && Math.abs(c.x - REED.runs) < 60) c.stirs = STARTS; } return; } a.x -= RUNS; a.face = -1; a.z += within(h.z - a.z, .5);
    for (const c of this.clumps) if (!c.cut && c.x < REED.runs && c.z > 20 && Math.abs(c.x - a.x) < 14) { w.cue('mowcut', c.x); this.fells(w, c, -1, a); w.shake(2); }
    if (a.x - h.x < SPRINGS || a.x < w.cam + 90) { this.runs = 0; w.cue('mowhiss', a.x); jumps(w, a); }
  }

  /* ---------- the post ---------- */
  /** The last of them lies still. */
  won(w: World) { this.part = 'post'; this.t = 0; w.quiet = true; w.mood = 'cold'; this.seeker.returns(w); }
  /** Its light falls on the post, and among all the things of the others hangs one that he has carved himself. */
  private shines(w: World) {
    const y = w.yard!; y.put({ name: 'twig', pic: 'twig0', x: REED.post + 4, z: 3, y: 21, near: 34, pose: 'grasp', done: q => {
      const h = q.hero; this.part = 'free'; y.bag.add('twig'); h.hp = h.max; q.say({ k: 'mend', x: h.x, z: h.z }); q.cue('twig', h.x); this.seeker.sees(); y.later(26, r => r.say({ k: 'past', of: 'hide' })); y.later(120, r => r.voice('girl_again', true)); y.later(236, r => { r.mood = 'hope'; r.voice('papa_breathe'); });
    } });
  }
  /** Its light doesn't go out. */
  protected falls(c: Clump) { return !(this.seeker.part === 'in' && Math.abs(c.x - REED.lamp) < 20); }
}
