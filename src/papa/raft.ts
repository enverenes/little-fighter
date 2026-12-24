// The night on the raft, on the way to the tower that burns. The boy asks what she is like, and he can't say it. Then those come up who have heard them.
// And then somebody has left a light on for them, far out on the water, like a window at home. He reaches for it with his own hand.
// What it all looks like is in boards.ts, what holds the light in maw.ts.
import { RAFT } from './kin';
import { Maw, type End } from './maw';
import { isSmall } from './moves';
import { within } from './pace';
import { noWindow } from './scenes';
import type { Actor, World } from './world';

/** Ticks until the boy comes over to him, how long nobody comes between two fights, how long the light needs to get here, and how long it waits. */
const COMES = 240, LULL = 200, DRIFTS = 470, WAITS = 1100;
/** So long he needs for the few words he still has, and after so many ticks without an answer the boy doesn't wait any more. */
const SAYS = 300, PATIENT = 1000;
/** How far below the planks they begin to climb: behind the raft, and in front of it. In how many ticks they are up. */
const CLIMB = { back: 38, front: 52, ticks: 36 } as const;
/** How far the raft has come by the end of each stretch, 0 to 1, and how fast it goes. */
const WAY: Record<Stretch, number> = { drift: .16, asks: .2, told: .24, board: .42, calm: .46, light: .56, dark: .58, maw: .78, won: .86, lands: 1, free: 1 }, SPEED = .00042;

export type Stretch = 'drift' | 'asks' | 'told' | 'board' | 'calm' | 'light' | 'dark' | 'maw' | 'won' | 'lands' | 'free';

export class Raft {
  part: Stretch = 'drift'; t = 0; way = 0;
  /** Which of the two ends are gone, and for how long. */
  readonly lost: [boolean, boolean] = [false, false]; readonly torn: [number, number] = [0, 0];
  /** His lantern on the mast burns. How dark it is without it, and how near the quay is, 0 to 1. */
  lamp = true; dark = 0; quay = 0;
  /** He has the lantern of the beast in his hand. */
  carries = false;
  /** The light over the water: how near, 0 to 1. Null as long as there is none. */
  shine: number | null = null;
  /** Who is still on the way up, on which side, and since when. */
  readonly climbs = new Map<number, { back: boolean; t: number }>();
  /** How many he has thrown over the edge. */
  over = 0;
  readonly maw = new Maw();
  private lull = 0; private said = -1;

  constructor(w: World, wave: number) {
    w.quiet = true; w.mood = 'hope'; if (!wave) return; this.way = WAY[wave > 2 ? 'dark' : 'told'];
    if (wave < 3) { this.to('board'); this.t = -999; w.mood = 'cold'; w.yard!.later(70, q => this.board(q, wave)); return; }
    this.maw.comes(w, RAFT.to + 65, true); this.hunts(w);
  }
  private to(p: Stretch) { this.part = p; this.t = 0; }
  /** The first and the last place on it where somebody can stand. */
  get lo() { return this.lost[0] ? RAFT.left + 6 : RAFT.from + 14; }
  get hi() { return this.lost[1] ? RAFT.right - 6 : RAFT.to - 14; }
  /** Where the wood ends: on the left, and on the right. */
  get port() { return this.lost[0] ? RAFT.left : RAFT.from; }
  get shore() { return this.lost[1] ? RAFT.right : RAFT.to; }

  /* ---------- one tick, after everything else ---------- */
  fly(w: World) {
    this.t++; const h = w.hero, l = w.lad!; this.way += within(WAY[this.part] - this.way, SPEED * (this.part === 'lands' ? 2.4 : 1)); for (const i of [0, 1] as const) if (this.lost[i]) this.torn[i]++;
    for (const [id, c] of this.climbs) { const a = w.actors.find(q => q.id === id); if (!a || a.move !== 'rise' || ++c.t >= CLIMB.ticks) { this.climbs.delete(id); if (a && a.y < 0) { a.y = 0; w.wet(a.x, a.z, 4); w.cue('wood', a.x); } continue; } const k = c.t / CLIMB.ticks; a.y = -(c.back ? CLIMB.back : CLIMB.front) * (1 - k * k * (3 - 2 * k)); }
    this.dark += ((this.part === 'maw' && !this.lamp ? .84 : 0) - this.dark) * .03; if (h.hp <= 0) { this.maw.fly(w); return; }
    if (this.part === 'drift') { if (this.t === COMES) l.go(h.x + (l.a.x > h.x ? 40 : -40), Math.max(6, h.z - 6), 'idle'); if (this.t > COMES + 30 && (Math.abs(l.a.x - h.x) < 58 && l.a.move === 'idle' || this.t > COMES + 260)) this.asks(w); }
    if (this.part === 'asks') { const t = w.yard!.get('says'); if (t) { t.x = h.x; t.z = h.z; if (this.said >= 0 && ++this.said > SAYS + 24) { t.gone = 1; this.told(w); } else if (this.said < 0 && this.t > PATIENT) { t.gone = 1; this.told(w); } } }
    if (this.part === 'board' && !w.locked && !w.quiet) { if (++this.lull === LULL && w.wave < 2) w.rush(w.wave + 1); } else this.lull = 0;
    if (this.part === 'calm' && this.t === LULL) this.window(w);
    if (this.part === 'light') this.nears(w);
    this.maw.fly(w); if (this.part === 'lands') this.lands(w);
  }

  /* ---------- what she was like ---------- */
  private asks(w: World) {
    this.to('asks'); const l = w.lad!, h = w.hero; l.does(w, 'idle', h.x > l.a.x ? 1 : -1); w.voice('boy_like');
    w.yard!.later(120, q => q.yard!.put({ name: 'says', x: q.hero.x, z: q.hero.z, how: 'guard', near: 999, need: SAYS, each: r => { if (this.said >= 0) return; this.said = 0; r.voice('papa_small'); r.hero.face = r.lad!.a.x > r.hero.x ? 1 : -1; }, done: r => this.told(r) }));
  }
  /** Small. Loud. Like... And there is nobody there any more whom he could mean. */
  private told(w: World) {
    if (this.part !== 'asks') return; this.to('told'); const y = w.yard!, knock = (at: number, v: number) => y.later(at, q => { q.cue('under', q.cam + 320, 1.1); q.cue('wood', q.cam + 300); q.shake(v); });
    if (this.said >= 0) y.later(50, q => q.voice('demon_mine')); y.later(150, q => { q.mood = 'cold'; q.lad!.does(q, 'sad'); }); y.later(330, q => q.cue('creak', q.cam + 60)); knock(400, 3); knock(456, 5); y.later(470, q => q.lad!.does(q, 'start')); knock(508, 8); y.later(530, q => this.board(q, 1));
  }

  /* ---------- those who climb ---------- */
  private board(w: World, wave: number) { this.to('board'); w.quiet = false; w.mood = 'cold'; w.lad!.free(); w.lad!.stay(w.hero.x < RAFT.mast ? 1 : -1); w.rush(wave); }
  /** Over the edge behind, or over the one in front. */
  enters(w: World, a: Actor) { const back = a.z < 30; a.z = back ? RAFT.back : RAFT.front - 2; a.x = Math.max(this.lo + 10, Math.min(this.hi - 10, a.x)); a.y = -(back ? CLIMB.back : CLIMB.front); a.vy = 0; this.climbs.set(a.id, { back, t: 0 }); w.cue('wade', a.x); }
  /** Nobody can walk on water. Whoever flies out over the end of the raft falls in, but not he. */
  holds(w: World, a: Actor) {
    if (a.who === 'angler' || this.climbs.has(a.id)) return; const lo = this.lo, hi = this.quay >= 1 ? RAFT.wide - 18 : this.hi, flies = a.y > 3 && /^(thrown|flung)$/.test(a.move);
    if (this.quay < 1 || a.x < this.shore) a.z = Math.max(RAFT.back, Math.min(RAFT.front, a.z));
    if (isSmall(a.who)) { if (flies) return; if (/^(thrown|flung|floor|dying)$/.test(a.move) && (a.x < lo - 14 || a.x > hi + 14)) { a.gone = true; a.hp = 0; this.over++; w.cue('seaplunge', a.x, 1.2); w.shake(3); return; } a.x = Math.max(lo, Math.min(hi, a.x)); return; }
    if (flies) a.x = Math.max(RAFT.from + 14, Math.min(this.quay >= 1 ? hi : RAFT.to - 14, a.x)); else a.x += within(Math.max(lo, Math.min(hi, a.x)) - a.x, 8); // where the wood is gone he is on his way to where it isn't
  }
  /** The last of them is gone. */
  won(w: World) { this.to('calm'); w.quiet = true; w.locked = false; w.mood = 'hope'; }

  /* ---------- the light ---------- */
  private window(w: World) { this.to('light'); this.shine = 0; w.yard!.later(70, q => q.lad!.does(q, 'start', 1)); w.yard!.later(130, q => q.lad!.go(RAFT.to - 66, 8, 'wave', 2.4)); }
  private nears(w: World) {
    this.shine = Math.min(1, this.t / DRIFTS); if (this.t === DRIFTS) { w.cue('nglow', RAFT.light, .8); w.yard!.put({ name: 'light', x: RAFT.light, z: 0, y: 20 + 1, back: true, near: 40, pose: 'grasp', done: q => this.reached(q) }); }
    if (this.t > DRIFTS + WAITS) { const t = w.yard!.get('light'); if (t && !w.yard!.through) { t.gone = 1; this.reached(w); } }
  }
  private reached(w: World) { this.to('dark'); w.play(noWindow()); }
  /** From here on it is either the two of them or the thing underneath. */
  hunts(w: World) { this.to('maw'); this.shine = null; w.quiet = false; w.up = true; w.locked = true; w.wave = 3; w.mood = 'cold'; w.lad?.free(); }

  /* ---------- what it takes, and what is left ---------- */
  /** One end of the raft goes along. Whoever still stands on it is thrown to the middle. */
  tears(w: World, end: End) {
    const i = end < 0 ? 0 : 1; this.lost[i] = true; const edge = i ? this.hi : this.lo; w.flash(.4); w.slow = 20; for (const a of w.everybody) { if (a.who === 'angler' || (a.x - edge) * end < 0) continue; a.vy = 4.8; a.y = Math.max(a.y, .1); a.vx = (edge - end * 34 - a.x) / 30; if (a === w.hero) w.set(a, 'thrown'); }
    w.lad!.stay(end < 0 ? 1 : -1);
  }
  /** A wave has put out the lantern on the mast. */
  dims(w: World) { w.yard!.later(40, q => { this.lamp = false; q.cue('glass', RAFT.mast + 32); q.cue('quench', RAFT.mast + 32, 1.2); q.shake(5); for (let i = 0; i < 4; i++) q.wet(RAFT.mast + 20 + i * 8, 10, 60); }); }
  /** It is dead before it knows it. What is left of it is a lantern. */
  wins(w: World) {
    this.to('won'); this.climbs.clear(); w.yard!.later(1, q => { q.quiet = true; q.locked = false; q.mood = 'hope'; });
    w.yard!.later(520, q => { const x = Math.max(this.lo + 40, Math.min(this.hi - 40, q.hero.x + (q.hero.x < (this.lo + this.hi) / 2 ? 70 : -70))); q.cue('wood', x); q.cue('gchain', x, 1.3); q.wet(x, 34, 6); q.yard!.put({ name: 'lamp', x, z: 34, done: r => { this.carries = true; r.cue('mpick', r.hero.x); r.cue('gchain', r.hero.x, 1.4); r.yard!.put({ name: 'hook', x: RAFT.mast + 26, z: 12, y: 24, near: 44, pose: 'grasp', done: s => this.lights(s) }); } }); });
  }
  /** He hangs it where his own was. */
  private lights(w: World) { this.lamp = true; this.carries = false; w.cue('plamp', RAFT.mast + 30); w.cue('gchain', RAFT.mast + 30, 1.2); w.yard!.later(50, q => q.lad!.go(RAFT.mast - 30, 10, 'smile')); w.yard!.later(210, q => q.lad!.does(q, 'sleep')); w.yard!.later(330, () => this.to('lands')); }
  /** The iron quay under the tower comes out of the dark. */
  private lands(w: World) {
    if (this.quay >= 1) return; this.quay = Math.min(1, this.quay + 1 / 420); if (this.quay < 1) return; this.to('free'); w.shake(7); w.cue('raftbump', this.shore); w.lad!.does(w, 'start', 1); w.yard!.later(50, q => q.lad!.free()); w.yard!.edge = true;
  }

  /* ---------- what is in the picture ---------- */
  eye(w: World) {
    const h = w.hero, a = this.maw.a, free = h.x - 320 + h.face * 20; if (this.part === 'maw' && a && !a.gone && w.up) { const it = a.move === 'heave' ? h.x : a.x, seen = (h.x * 1.2 + it) / 2.2 - 320; return Math.max(0, Math.min(360, Math.max(h.x - 560, Math.min(h.x - 80, seen)))); }
    if (this.part === 'light' || this.part === 'dark') return Math.max(120, Math.min(300, free + 60)); return Math.max(this.part === 'free' || this.part === 'lands' ? 60 : 100, Math.min(this.part === 'free' || this.part === 'lands' ? 360 : 260, free));
  }
}
