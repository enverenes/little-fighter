// The way down to the smith. The boy has stayed above. Others get on where it stops, some of them drop onto it still shut in the iron they were cast in, and then the chains don't hold any longer.
// At the bottom stands what was cast there last: a mould as high as a house, in the shape of a child. It has burst from the inside.
// What it all looks like is in shaft.ts.
import { LIFT } from './kin';
import { isSmall, type Hit, type Small } from './moves';
import { within } from './pace';
import type { Actor, Wave, World } from './world';

/** How fast it goes by itself and with others on it, how quickly it gets there, and how softly it stops. */
const SPEED = { free: 1, with: .32 }, PULL = .02, STOP = .012;
/** So long nobody moves after a fight before it goes on. */
const LULL = 100;
/** From a gangway over its railing onto the plates: how much higher they stand there, and how hard they jump. */
const LEDGE = 10, HOP = 3.9;
/** From how high the others come. */
const ABOVE = 330;
/** What the mould does to somebody it lands on. */
const CRUSH: Hit = { dmg: 15, from: 0, to: 0, depth: 0, push: 5, lift: 3, stop: 8, shake: 6, breaks: true }, UNDER = { x: 32, z: 15 } as const;
/** Every so many ticks something runs over up there where it is hot. */
const DRIPS = 150;
/** When the first chain breaks and when the others do. */
const SNAPS = [84, 152, 160, 170] as const;
/** The fall: how much faster with every tick, how fast at most, how much of that the brake takes away before it grips, how many pulls it needs, and after how long it is too late. */
const FALL = { pull: .35, most: 15, less: 7, pulls: 14, late: 520, dmg: 34 } as const;
/** So much way it needs at least to come to a stand. */
const WAY = 580;

export type Leg = 'top' | 'down' | 'stop' | 'ride' | 'snaps' | 'falls' | 'brakes' | 'bottom';
/** Somebody behind the railing of a gangway who watches him come down. */
export interface Waiting { who: Small; x: number; on: number }
/** Somebody who has gone over the end. */
export interface Lost { who: Small; pic: string; face: 1 | -1; x: number; z: number; y: number; v: number }

export class Lift {
  part: Leg = 'top'; t = 0;
  /** How far down it is, and how fast it goes just now. */
  at = 0; v = 0;
  /** So many lengths of the same wall lie between the heat and the bottom. Without end as long as it falls. */
  loops = Infinity;
  /** The fight that comes next, or that is being fought. */
  next = 0;
  /** Ticks since each of the four chains broke: in front on the left and on the right, then the two behind. */
  readonly broke: [number, number, number, number] = [-1, -1, -1, -1];
  waits: Waiting[] = []; lost: Lost[] = [];
  /** Who is still in the air on the way onto the plates. */
  readonly drops = new Map<number, number>();
  /** How many he has thrown down the shaft. */
  over = 0;
  /** How hard the brake bites: ticks since it was last pulled. */
  bites = 99;
  /** He has seen what stands down there, and the door is open. */
  seen = false; open = false;
  private eases = 0;

  constructor(w: World, waves: readonly Wave[], wave: number) {
    for (const [on, v] of waves.entries()) if (on >= wave) for (const f of v.foes) if (f[1] === 0) this.waits.push({ who: f[3]!, x: 320 + f[0], on });
    w.quiet = true; w.mood = 'cold'; const y = w.yard!; y.put({ name: 'brake', pic: 'brake', x: LIFT.brake, z: 3, still: true, stays: true, how: 'mash', need: FALL.pulls, near: 48, pose: 'grasp', each: (q, _t, n) => this.pulls(q, n), done: q => this.grips(q) });
    if (!wave) { y.put({ name: 'lever', pic: 'lever', x: LIFT.lever, z: 5, stays: true, near: 30, pose: 'grasp', done: q => this.starts(q) }); return; }
    y.put({ name: 'lever', pic: 'lever', x: LIFT.lever, z: 5, stays: true, still: true }); this.next = wave; this.at = wave > 1 ? LIFT.hot - 110 : LIFT.stops[1] - 80; this.to('down');
  }
  private to(p: Leg) { this.part = p; this.t = 0; }
  /** Where the bottom is, as far as there is one. */
  get end() { return LIFT.deep + (this.loops < 1e6 ? this.loops : 0) * (LIFT.loop[1] - LIFT.loop[0]); }
  /** How far above its place at the bottom it still is. Without end as long as it falls. */
  get left() { return this.loops < 1e6 ? this.end - this.at : Infinity; }

  /* ---------- the ride ---------- */
  private starts(w: World) { const x = LIFT.lever, y = w.yard!; w.cue('clift', x); w.shake(3); y.later(26, q => { q.cue('gchain', 90); q.cue('gchain', 550, .9); }); y.later(44, q => { this.to('down'); q.cue('gstep', 320); q.shake(6); }); for (const [i, p] of [1, .84, 1.12].entries()) y.later(58 + i * 34, q => q.cue('toll', 200 + i * 110, p)); } // the bells up there haven't been rung for a long time
  /** On towards `to`, never faster than `most`. Says when it is there. */
  private rolls(to: number, most: number) { const left = to - this.at; this.v += within(Math.min(most, Math.sqrt(2 * STOP * Math.max(0, left)) + .04) - this.v, PULL); this.at = left < .5 ? to : Math.min(to, this.at + this.v); return this.at === to; }
  /** With others on it it gets slower the nearer it comes to where it must not be yet. */
  private crawls(to: number) { this.v += within(Math.min(SPEED.with, (to - this.at) * .004) - this.v, PULL); this.at += this.v; }

  /** One tick, after everything else. */
  fly(w: World) {
    this.t++; this.bites++; const h = w.hero; for (const i of [0, 1, 2, 3] as const) if (this.broke[i] >= 0) this.broke[i]++;
    this.lands(w); for (const l of this.lost) { l.v += .4; l.y += l.v; } this.lost = this.lost.filter(l => l.y < 460);
    if (h.hp <= 0) { this.v += within(-this.v, .1); this.at += this.v; return; }
    if (this.part === 'down') this.down(w);
    if ((this.part === 'stop' || this.part === 'ride') && this.t > 20 && !w.locked) { this.next++; w.quiet = true; w.slag.still(); this.to(this.next > 2 ? 'snaps' : 'down'); if (this.next > 2) return; }
    if (this.part === 'stop') { this.v = 0; if (this.next === 1 && !this.waits.length && !this.drops.size && this.t > 60) { this.to('ride'); w.cue('gstep', 320); w.cue('gchain', 550); w.shake(4); } }
    if (this.part === 'ride') { this.crawls(this.next === 1 ? LIFT.hot - 60 : LIFT.snaps); if (this.next === 2 && this.t % DRIPS === 60) this.spills(w); }
    if (this.part === 'snaps') this.snaps(w);
    if (this.part === 'falls') this.falls(w);
    if (this.part === 'brakes') this.brakes(w);
  }
  private down(w: World) {
    const n = this.next; if (n && this.t < LULL) { this.v = 0; return; } if (n && this.t === LULL) { w.cue('gstep', 320); w.cue('gchain', 90, .9); w.shake(3); }
    const to = n < 2 ? LIFT.stops[n] : LIFT.hot, was = this.at, there = this.rolls(to, SPEED.free); if (was < to - 74 && this.at >= to - 74 && n < 2) w.cue('jkeys', 420, .9); // somebody is waiting down there
    if (n === 2 ? this.at > to - 40 : there) { this.to(n === 2 ? 'ride' : 'stop'); if (n < 2) { w.cue('gstep', 320); w.shake(5); } w.quiet = false; w.rush(n); }
  }
  /** Where it is hot something runs over now and then: at the place where he stands, or beside it. */
  private spills(w: World) { const h = w.hero, x = Math.max(LIFT.lo, Math.min(LIFT.hi, h.x + (w.rand() - .5) * 120)), z = Math.max(4, Math.min(70, h.z + (w.rand() - .5) * 30)); w.cue('lscoop', x, 1.2); w.slag.blobs.push({ x, z, y: 300, from: [x, z, 300], to: [x, z], t: 0, long: 46, high: 0, by: null, home: false, cold: false }); }

  /* ---------- who gets on ---------- */
  /** Over the railing, or out of the dark above. */
  enters(w: World, a: Actor) {
    this.drops.set(a.id, 0); const g = this.waits.findIndex(q => q.on === w.wave && Math.abs(q.x - a.x) < 1); if (g < 0) { a.y = ABOVE; a.vy = 0; if (a.who !== 'husk') w.set(a, 'thrown'); w.cue('gchain', a.x, 1.3); return; }
    this.waits.splice(g, 1); a.z = 0; a.y = LEDGE; a.vy = HOP; a.wait = 26 + w.rand() * 40; w.set(a, 'walk'); w.cue('gstep', a.x, 1.3);
  }
  /** Shut in its iron it comes down like iron. */
  private lands(w: World) {
    for (const [id, t] of this.drops) {
      const a = w.actors.find(q => q.id === id); if (!a || a.hp <= 0) { this.drops.delete(id); continue; } this.drops.set(id, t + 1); if (a.y > 0) { if (a.who === 'husk') a.t = 0; if (a.move === 'walk') a.z = Math.min(16, a.z + .5); continue; }
      this.drops.delete(id); if (a.who !== 'husk') { w.cue(a.move === 'walk' ? 'gstep' : 'land', a.x); w.shake(2); continue; } const h = w.hero; w.cue('uslam', a.x); w.shake(9); w.kick(1, 4, 1); w.say({ k: 'spark', x: a.x, z: a.z, y: 4, dir: 0, kind: 'iron', big: true });
      if (Math.abs(h.x - a.x) < UNDER.x && Math.abs(h.z - a.z) < UNDER.z && h.y < 30) w.hurt(h, CRUSH, a, h.x > a.x ? 1 : -1);
    }
  }
  /** Nobody can stand beside it. Whoever flies out over the end goes all the way down, but not he. */
  holds(w: World, a: Actor) {
    if (!isSmall(a.who)) { a.x = Math.max(LIFT.lo, Math.min(LIFT.hi, a.x)); return; } if (a.y > 0 && /^(thrown|flung)$/.test(a.move)) return;
    if ((a.x < LIFT.from - 3 || a.x > LIFT.to + 3) && /^(thrown|flung|floor|dying)$/.test(a.move)) { this.lost.push({ who: a.who as Small, pic: w.now(a).pic, face: a.face, x: a.x, z: a.z, y: 0, v: 2 }); a.gone = true; a.hp = 0; this.over++; w.cue('flit', a.x, .7); w.yard!.later(74, q => { q.cue('body', a.x, .6); q.cue('under', a.x, 1.4); }); return; }
    a.x = Math.max(LIFT.from + 9, Math.min(LIFT.to - 9, a.x));
  }

  /* ---------- the fall ---------- */
  /** First nothing. Then one of them breaks, and it hangs askew for as long as one can hold his breath. */
  private snaps(w: World) {
    const t = this.t; this.v += within((t < SNAPS[0] ? 0 : t < SNAPS[0] + 4 ? 3 : 0) - this.v, t < SNAPS[0] ? .02 : 1); this.at += this.v; if (t === 40) w.cue('creak', 90, .8); if (t === 118) w.cue('creak', 540, .7);
    const i = SNAPS.indexOf(t as 84); if (i >= 0) { this.broke[i as 0] = 0; w.cue('chainsnap', i % 2 ? 560 : 80, [1, .92, 1.1, 1.2][i]); w.shake(i ? 13 : 9); w.kick(i % 2 ? -1 : 1, i ? 5.5 : 4, 1); w.flash(i ? .3 : .4); if (!i) w.hero.vx = 0; }
    if (t > SNAPS[3] + 4) { this.to('falls'); w.yard!.get('brake')!.still = false; }
  }
  private falls(w: World) {
    const b = w.yard!.get('brake'); this.v += within(FALL.most - FALL.less * (b?.part ?? 0) - this.v, FALL.pull); this.at += this.v; if (this.t % 5 === 0) w.shake(1.4); if (this.t === 66) w.cue('weight', 320, .8); if (this.t === 170) { w.cue('uslam', 320, .6); w.cue('under', 320); w.shake(5); } // what kept it in balance is down there already
    if (this.t === FALL.late) this.ends(); if (this.left <= 0) this.crashes(w);
  }
  /** One pull at the brake. */
  private pulls(w: World, _n: number) { this.bites = 0; w.cue('liftbrake', LIFT.brake); w.cue('effort', LIFT.brake); w.shake(3); this.v *= .96; }
  /** From here on there is a bottom. It is so far away that nobody can see it yet. */
  private ends() { const [a, b] = LIFT.loop; let n = 0; while (LIFT.deep + n * (b - a) - this.at < WAY) n += 2; this.loops = n; }
  private grips(w: World) { if (this.loops > 1e6) this.ends(); this.to('brakes'); this.v = Math.max(2, this.v); this.eases = this.v * this.v / 2 / Math.max(20, this.left); w.cue('liftbrake', LIFT.brake, .9); w.flash(.25); }
  private brakes(w: World) {
    this.bites = Math.min(this.bites, 4 + 14 * (1 - Math.min(1, this.v / 5))); this.v = Math.min(this.v, Math.sqrt(2 * this.eases * Math.max(0, this.left)) + .12); this.at = Math.min(this.end, this.at + this.v); if (this.t % 26 === 13) w.cue('liftbrake', this.t % 52 === 13 ? 60 : 580, .75 + this.v * .03); if (this.t % 4 === 0) w.shake(1 + this.v * .16);
    if (this.left > .2) return; w.cue('liftstop', 320); w.shake(11); this.stands(w);
  }
  /** He was too slow. The bottom isn't. */
  private crashes(w: World) { const h = w.hero; this.at = this.end; w.yard!.get('brake')!.gone = 1; w.cue('liftstop', 320, .8); w.cue('uslam', 320, .8); w.shake(20); w.flash(.7); h.hp = Math.max(1, h.hp - FALL.dmg); h.flash = 6; h.y = .1; h.vy = 4.4; h.vx = -h.face * 2; w.set(h, 'thrown'); this.stands(w); }

  /* ---------- the bottom ---------- */
  private stands(w: World) {
    this.v = 0; this.at = this.end; this.to('bottom'); w.mood = 'cold'; const y = w.yard!;
    y.later(70, () => y.put({ name: 'mould', x: LIFT.mould, z: 0, back: true, stays: true, how: 'hold', pose: 'hark', need: 130, near: 58, done: q => this.sees(q) }));
  }
  /** It is as high as a house. Whoever stood in it was a child. And far below, under the sea, something turns over in its sleep. */
  private sees(w: World) {
    this.seen = true; const y = w.yard!, h = w.hero; h.face = 1; y.later(150, q => { q.cue('under', 320, .8); q.shake(4); }); y.later(178, q => { q.cue('gchain', 100, .8); q.cue('gchain', 540, .9); });
    y.later(200, () => y.put({ name: 'gate', x: LIFT.door, z: 0, back: true, stays: true, how: 'hold', need: 74, near: 36, each: (q, me, n) => { if (n % 3 === 0) q.cue('cgate', me.x, .9); if (n % 4 === 1) q.cue('effort', q.hero.x); q.shake(1); }, done: (q, me) => { this.open = true; q.cue('clift', me.x); q.shake(6); y.put({ name: 'way', how: 'go', x: LIFT.door, z: 0, back: true, stays: true, near: 28 }); } }));
  }
}
