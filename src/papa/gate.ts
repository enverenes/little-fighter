// The gate under the tower. It only stays open as long as somebody holds it.
// The boy has the free hands, so the boy turns the wheel, and the chain draws the gate up tooth by tooth. They come for him, not for the father. Whoever has him by the collar tears him off, and the whole gate comes down.
// It comes down on whoever stands under it, too, and the boy has noticed that.
// What it all looks like is in winch.ts.
import type { Lad } from './lad';
import type { Hit, Small } from './moves';
import { toward, within } from './pace';
import type { Plan, Stretch } from './stretch';
import type { Actor, World } from './world';
import type { Thing } from './yard';

/** How long the way is, from where he sees gate and wheel, where they stand in the street from there, and where in the picture behind it. From where on the boy runs ahead. */
export const YARD = { wide: 1400, cam: 760, gate: 1020, wheel: 1200, sees: 850 } as const;
export const FAR = { gate: YARD.gate - 320, wheel: YARD.wheel - 320 } as const;
/** Half the opening, how deep into the street the points reach when they come down, and how high one tooth of the wheel lifts them. */
export const ARCH = { half: 52, deep: 17, tooth: 5 } as const;
/** So many teeth it is up when it is open, and after each fight. From so many on somebody fits through under it. */
export const TEETH = 24, NOTCH = [8, 16, TEETH] as const, FITS = 10;
/** Ticks for one tooth, as a boy turns it, and when the chain is slack and he only takes in what he has had already. */
const TURN = { slow: 92, fast: 7 } as const;
/** He stands so far beside the wheel. How near one of them has to be to take hold of him, and how long he clings to the wheel then. */
const SPOT = -30, GRIP = 25, CLINGS = [84, 62, 48] as const;
/** What it costs when they have torn him off, and when he has let go himself. */
const COSTS = { torn: 2, let: .6 } as const;
/** How long he whistles before he lets it fall on somebody, and how long until he does that again. */
const LETS = { warns: 40, again: 620 } as const;
/** How long he stays hidden at least, and how far away they all have to be until he comes back. */
const HIDES = { least: 70, near: 66 } as const;
/** What comes down with the gate. */
const CRUSH: Hit = { dmg: 60, from: 0, to: 0, depth: 0, push: 4, lift: 3.2, stop: 0, shake: 4, breaks: true }, HIM: Hit = { ...CRUSH, dmg: 16 };
/** Where the gutter over the wall runs over, and every so many ticks. */
export const SPOUTS = [902, 1112, 1300] as const;
const RUNS = [0, 330, 260] as const;
/** The chain jams at this tooth, and so many blows it takes until the bolt is out. */
export const JAM = { at: 12, blows: 5, x: YARD.wheel + 2 } as const;

/** Somebody who comes: how long after the one before him, who, from where, and whether he goes for the boy. */
export interface Call { in: number; who: Small; from: 'west' | 'east' | 'gate'; boy?: true; grim?: true }
/** Three times. Each time the gate is a third higher when it is over. */
export const COMES: readonly (readonly Call[])[] = [
  [{ in: 40, who: 'fisher', from: 'west', boy: true }, { in: 420, who: 'hound', from: 'east', boy: true }, { in: 60, who: 'fisher', from: 'west' }, { in: 300, who: 'fisher', from: 'west', boy: true }, { in: 50, who: 'fisher', from: 'east', boy: true }],
  [{ in: 70, who: 'ladler', from: 'gate' }, { in: 150, who: 'fisher', from: 'west', boy: true }, { in: 330, who: 'hound', from: 'west', boy: true }, { in: 80, who: 'hound', from: 'east', boy: true }, { in: 240, who: 'bearer', from: 'west' }, { in: 260, who: 'ladler', from: 'gate', boy: true }],
  [{ in: 60, who: 'fisher', from: 'west', boy: true }, { in: 60, who: 'fisher', from: 'east', boy: true }, { in: 330, who: 'husk', from: 'gate' }, { in: 200, who: 'hound', from: 'west', boy: true }, { in: 200, who: 'jailer', from: 'east', boy: true }, { in: 240, who: 'ladler', from: 'gate' }, { in: 60, who: 'fisher', from: 'west', boy: true }],
];
/** So many of them may be there at the same time, and how soon the next one comes. How fast each of them goes for the boy. */
const MOST = [2, 3, 5] as const, SOON = [1.15, .85, .7] as const, PACE: Partial<Record<Small, number>> = { fisher: .95, hound: 1.75, ladler: .8, jailer: .74 };

/** On the way there. He turns it for the first time. A fight. It is wedged, and he brings bread. The last tooth, and both of them at the gate. The wedge breaks. He winds it up once more, and hangs on it. The father goes in. It has come down behind him. */
export type Leg = 'comes' | 'first' | 'turns' | 'rests' | 'both' | 'breaks' | 'back' | 'open' | 'goes' | 'shut';
/** What the boy's hands do. */
export type Hands = 'free' | 'runs' | 'turns' | 'gripped' | 'torn' | 'lets' | 'points' | 'hangs';

export const GATE: Plan = {
  wide: YARD.wide, starts: [60, 1110, 1110], waves: [0, 1, 2].map(() => ({ at: 1e6, foes: [[0, 30, 0, 'fisher']] })), mood: 'hope', boy: true, line: 236, air: ['#2a1410', .15], back: ['#ffb27c', .8, 'top'], wet: .28,
  lamps: [{ x: 60, color: '#ffb468', reach: 430, power: .95 }, { x: FAR.gate, color: '#ff9a3c', reach: 330, power: 1, fire: true }, { x: FAR.wheel + 60, color: '#ffc070', reach: 200, power: .7, fire: true }, { x: 528, color: '#ff9a3c', reach: 170, power: .55, fire: true }],
  glints: [{ on: 'far', at: [6, 146, 380, 60], n: 34, color: '#ffe0a0' }, { on: 'floor', at: [958, 240, 118, 90], n: 34, color: '#ffae5a' }, { on: 'floor', at: [60, 240, 220, 60], n: 16, color: '#ffc27c' }], echo: .2, beds: { sea: .4, wind: .45, forge: .3 }, near: [['chains', 1716, -56]], far: [['gchain', .3], ['creak', .5], ['toll', .12]],
  thumb: { pan: -380, put: [['husk', 'ua8', 298, 262, 1], ['fisher', 'fw1', 404, 296, 1], ['hero', 'q9', 236, 306, 1], ['boy', 'ba6', 372, 300, -1]] }, parts: 3, pieces: true, begins: (w, part, intro) => new Gate(w, part, intro),
};

export class Gate implements Stretch {
  part: Leg = 'comes'; t = 0; hands: Hands = 'free'; since = 0;
  /** Which fight, how high the gate is, how high it has been, and how fast it falls just now. In teeth. */
  stage = 0; up = 0; best = 0; falls = 0; private down = false;
  /** How far the wheel has gone round, in teeth, for whoever draws it. */
  round = 0;
  /** Ticks since it came down last. */
  crash = 999;
  /** Who goes for the boy, and how well he was when he last did. Who has him. Who comes out from under the gate just now. */
  readonly hunts = new Map<number, number>(); by = -1; readonly out = new Map<number, number>();
  /** Who still stands behind the bars and waits, and where he is going to stand. */
  inside: { who: Small; x: number; at: number }[] = [];
  /** The bolt in the chain: not yet, stuck, out again. */
  jam: 'no' | 'stuck' | 'out' = 'no';
  /** The wheel is wedged. Ticks since the wedge broke. */
  wedge = false; broke = -1;
  /** The boy has seen somebody under the points and will let go. How long until he looks again. */
  cool = 200;
  /** Which spout runs over next, and in how many ticks. */
  spout = 1; runs: number = RUNS[1];
  /** What he should have an eye on: her light waits there, and it goes out once he is there. */
  private readonly here: Thing;
  private calls: Call[] = []; private wait = 0; private side = 1; private way: Call['from'] | '' = '';

  constructor(w: World, part: number, intro: boolean) {
    void intro; const y = w.yard!; this.stage = part; if (part) { this.best = this.up = NOTCH[part - 1]; this.part = 'rests'; this.wedge = true; this.jam = part > 1 ? 'out' : 'no'; }
    y.put({ name: 'bolt', pic: '', x: JAM.x, z: 5, how: 'strike', need: JAM.blows, near: 22, stays: true, waits: () => this.jam !== 'stuck', each: (q, _t, n) => this.gives(q, n), done: q => this.loose(q) });
    y.put({ name: 'gate', pic: '', x: YARD.gate, far: FAR.gate, back: true, how: 'go', near: 34, stays: true, waits: () => this.part !== 'open', done: q => { this.to('goes'); q.say({ k: 'quiet' }); } });
    this.here = y.put({ name: 'here', pic: '', x: YARD.wheel, z: 30, near: 0, stays: true, waits: q => q.locked }); w.quiet = true;
    this.stands(); for (const i of this.inside) i.x = i.at;
  }
  private to(p: Leg) { this.part = p; this.t = 0; }
  private does(h: Hands) { this.hands = h; this.since = 0; }
  /** Whoever comes from inside has been standing there behind the bars all the time. */
  private stands() {
    const still = [...this.calls, ...COMES.slice(this.part === 'turns' ? this.stage + 1 : this.stage).flat()].filter(c => c.from === 'gate'); for (const at of [-27, 25]) { const n = this.inside.length, c = still[n]; if (c && n < 2 && !this.inside.some(i => i.at === at)) this.inside.push({ who: c.who, x: at < 0 ? -84 : 84, at }); }
    for (const i of this.inside) i.x += within(i.at - i.x, .55);
  }
  /** How high the points are over the ground, in units. */
  get high() { return this.up * ARCH.tooth; }
  /** He holds it, or the wedge does. */
  get held() { return this.wedge || /^(turns|gripped|lets|points|hangs)$/.test(this.hands); }
  under(a: Actor, more = 0) { return Math.abs(a.x - YARD.gate) < ARCH.half + more && a.z < ARCH.deep + more; }

  /* ---------- one tick ---------- */
  fly(w: World) {
    this.t++; this.since++; this.crash++; if (this.broke >= 0) this.broke++; if (this.cool > 0) this.cool--; const h = w.hero; for (const [id, t] of this.out) if (t > 60) this.out.delete(id); else this.out.set(id, t + 1);
    this.gate(w); this.stands(); if (h.hp <= 0) return;
    if (this.part === 'comes' && h.x > YARD.sees) { this.to('first'); this.does('runs'); }
    if (this.part === 'first' && this.up >= 1.5 && (h.x > YARD.gate - 60 || this.t > 420)) this.begins(w);
    if (this.part === 'turns') this.fights(w);
    if (this.part === 'rests') this.rests(w);
    if (this.part === 'both') this.both(w);
    if (this.part === 'breaks') this.breaks(w);
    if (this.part === 'back' && this.up >= TEETH - .01 && this.hands === 'turns') { this.does('hangs'); this.to('open'); this.here.x = YARD.gate; w.cue('creak', YARD.wheel, .7); }
    if (this.part === 'open') { if (this.t % 210 === 90) { w.cue('creak', YARD.wheel, .74); w.cue('cpant', YARD.wheel, 1.7); } if (this.t % 640 === 40) w.cue('whistle', YARD.wheel, .94); } // both hands are taken, but he can whistle
    if (this.part === 'goes') this.goes(w);
    if (this.part === 'shut') this.shut(w);
  }

  /* ---------- the gate and the wheel ---------- */
  private gate(w: World) {
    const was = this.up; if (!this.held && this.up > 0) { if (!this.down) { this.down = true; this.falls = .06; w.cue('grattle', YARD.wheel, 1.25, 1.5); w.cue('gwheel', YARD.wheel, 1.5, 1.5); } this.falls += .075; this.up = Math.max(0, this.up - this.falls); this.round -= was - this.up; if (this.up === 0) this.lands(w); return; }
    this.down = false; this.falls = 0; if (this.hands !== 'turns' || this.jam === 'stuck') return; const a = w.lad!.a, low = this.up < this.best - .02, top = this.part === 'back' ? TEETH : NOTCH[this.stage], tooth = Math.floor(this.up + .001);
    if (this.up >= top) return; if (low) a.t++; else if (a.move !== 'pull' || a.step === 0) return; // only when he hangs on it does it move
    this.up = Math.min(top, this.up + (low ? 1 / TURN.fast : 60 / 44 / TURN.slow)); this.round += this.up - was; this.best = Math.max(this.best, this.up);
    if (Math.floor(this.up + .001) > tooth) { const pitch = .74 + this.up * .026; if (low) { w.say({ k: 'cue', name: 'clack', x: YARD.wheel, pitch: pitch * 1.1, level: .55 }); if (tooth % 4 === 0) w.say({ k: 'cue', name: 'grattle', x: YARD.wheel, pitch, level: .7 }); } else { w.cue('clack', YARD.wheel, pitch); w.cue('chaul', YARD.wheel, .8 + this.up * .02); w.shake(1); } }
    if (this.jam === 'no' && this.stage === 1 && this.up >= JAM.at) this.jams(w);
  }
  /** All of it, at once, on whatever stands there. */
  private lands(w: World) {
    this.crash = 0; this.down = false; this.falls = 0; w.cue('cgate', YARD.gate, .8); w.cue('gslam', YARD.gate, .9); w.shake(11); w.say({ k: 'own', what: 'crash', x: YARD.gate, z: 2, y: 0, n: 1 });
    for (const a of [...w.foes(), ...(this.part === 'shut' ? [] : [w.hero])]) if (a.hp > 0 && a.y < 40 && this.under(a)) { const him = a === w.hero; w.hurt(a, him ? HIM : CRUSH, w.hero, a.x > YARD.gate ? 1 : -1); if (him || a.hp > 0) a.z = Math.max(a.z, ARCH.deep + 4); w.say({ k: 'spark', x: a.x, z: a.z, y: 20, dir: 0, kind: 'iron', big: true }); }
  }
  /** Something stands across in the chain. The boy can see it, but he can't reach it. */
  private jams(w: World) { this.jam = 'stuck'; this.does('points'); w.cue('chainbreak', JAM.x, .8); w.cue('creak', YARD.wheel, .6); w.shake(6); w.say({ k: 'own', what: 'jam', x: JAM.x, z: 5, y: 40, n: 0 }); }
  private gives(w: World, n: number) { w.cue('dclang', JAM.x, .84 + n * .07); w.shake(3); w.say({ k: 'spark', x: JAM.x, z: 6, y: 42, dir: 0, kind: 'iron', big: n > 3 }); }
  private loose(w: World) { this.jam = 'out'; w.cue('chainbreak', JAM.x, 1.1); w.cue('chaul', YARD.wheel, 1.2); w.shake(6); if (this.hands === 'points') this.does('turns'); w.say({ k: 'own', what: 'loose', x: JAM.x, z: 6, y: 42, n: 0 }); }

  /* ---------- the fights ---------- */
  private begins(w: World) {
    w.quiet = false; w.rush(this.stage); this.to('turns'); this.wedge = false; this.calls = COMES[this.stage].filter((_, i, all) => w.hard > 0 || i < all.length - 1); if (w.hard === 2) this.calls.push({ in: 90, who: 'hound', from: this.stage % 2 ? 'east' : 'west', boy: true }, { in: 70, who: 'fisher', from: this.stage % 2 ? 'west' : 'east', boy: true }); this.wait = this.calls[0].in; this.hold(w);
  }
  /** It isn't over as long as the gate isn't up, or as long as somebody is still to come. */
  private hold(w: World) { w['queue'] = this.calls.length || this.up < NOTCH[this.stage] - .01 || this.falls ? [{ foe: 0, in: 1e6 }] : []; }
  private fights(w: World) {
    if (!w.locked) { this.over(w); return; } this.hold(w); const there = w.foes().length, c = this.calls[0]; if (c) { if (!there) this.wait = Math.min(this.wait, 46); if (--this.wait <= 0 && there < MOST[w.hard] && (c.from !== 'gate' || this.up >= FITS && this.held)) this.comes(w, c); }
    if (RUNS[this.stage] && --this.runs <= 0) this.spills(w);
  }
  private comes(w: World, c: Call) {
    this.calls.shift(); this.wait = (this.calls[0]?.in ?? 0) * SOON[w.hard]; this.way = c.from; const near = c.from === 'gate' ? this.inside.findIndex(i => i.who === c.who) : -1, x = c.from === 'gate' ? YARD.gate + (this.inside[near]?.x ?? 0) : c.from === 'west' ? YARD.cam + 20 : YARD.cam + 620;
    if (near >= 0) this.inside.splice(near, 1); const a = w.drown(x, c.from === 'gate' ? 1 : 16 + w.rand() * 44, undefined, c.who, c.grim); this.way = ''; if (!c.boy) return;
    this.hunts.set(a.id, a.hp); if (this.hands === 'turns' && w.lad!.a.move === 'pull') w.set(w.lad!.a, 'whistle'); else w.cue('whistle', w.lad!.a.x, 1.12); w.say({ k: 'own', what: 'after', x: a.x, z: a.z, y: 50, n: a.id });
  }
  /** Out from under the gate they come upright, and everybody else as always. */
  enters(w: World, a: Actor) { if (this.way !== 'gate') return; a.z = 1; a.y = 0; a.vy = 0; w.set(a, 'walk'); a.wait = 70; this.out.set(a.id, 0); w.cue('gstep', a.x, .9); }
  /** Whoever goes for the boy goes for the boy, until somebody strikes him. */
  mind(w: World, a: Actor): boolean {
    if (this.out.has(a.id)) { a.face = w.hero.x > a.x ? 1 : -1; return true; } const was = this.hunts.get(a.id); if (was === undefined) return false;
    if (a.hp < was || a.daze > 0 || w.scene) { this.lets(w, a); return false; } if (this.by === a.id) return true; if (a.move !== 'walk' && a.move !== 'stand') return true;
    const b = w.lad!.a, side = a.x > YARD.wheel + SPOT ? 1 : -1, x = YARD.wheel + SPOT + side * 19; w.set(a, 'walk'); a.face = -side as 1 | -1; toward(a, x, Math.abs(a.x - x) > 92 ? Math.max(24, a.z) : 7, PACE[a.who as Small] ?? .9);
    if (Math.abs(a.x - x) < 5 && a.z < 14) { if (/^(turns|points|lets)$/.test(this.hands) && Math.abs(b.x - a.x) < GRIP + 6) this.grips(w, a); else if (this.hands !== 'runs' && this.hands !== 'gripped') this.lets(w, a); } return true;
  }
  /** He has better things to do than the boy now. */
  private lets(w: World, a: Actor) { this.hunts.delete(a.id); a.wait = 24; if (this.by !== a.id) return; this.by = -1; if (this.hands === 'gripped') { this.does(this.jam === 'stuck' ? 'points' : 'turns'); w.set(w.lad!.a, 'idle'); w.cue('patter', YARD.wheel); } }
  private grips(w: World, a: Actor) { this.by = a.id; this.does('gripped'); const b = w.lad!.a; b.move = ''; w.set(b, 'dangle'); b.face = a.x > b.x ? 1 : -1; w.cue('creak', YARD.wheel, .8, 2.4); w.cue('gchain', YARD.wheel, 1.3, 2.2); w.say({ k: 'own', what: 'grip', x: b.x, z: b.z, y: 30, n: a.id }); }
  /** Where the hot gutter runs over, it comes down in a line across the whole street. */
  private spills(w: World) { const x = SPOUTS[this.spout]; this.runs = RUNS[this.stage] * [1.4, 1, .8][w.hard]; w.cue('lscoop', x, .9, 1.5); w.cue('cpour', x, 1.1, 1.5); w.say({ k: 'own', what: 'spill', x, z: 0, y: 0, n: this.spout }); for (const [i, z] of [14, 36, 58].entries()) w.slag.blobs.push({ x, z: 2, y: 223, from: [x, 2, 223], to: [x, z], t: -i * 7, long: 64, high: 0, by: null, home: false, cold: false }); this.spout = (this.spout + 1 + (w.rand() < .5 ? 1 : 0)) % 3; }

  /* ---------- the boy ---------- */
  boy(w: World, lad: Lad): boolean {
    const a = lad.a, spot = YARD.wheel + SPOT; if (this.part === 'comes' || w.hero.hp <= 0) return false; if (this.part === 'goes' || this.part === 'shut') return this.last(w, lad);
    if (this.hands === 'free') return this.part === 'both' || this.part === 'breaks' ? this.near(w, lad) : false;
    if (this.hands === 'runs') { if (lad.step(w, spot, 4, 2.95)) { a.face = 1; a.move = ''; w.set(a, 'pull'); this.wedge = false; this.does(this.jam === 'stuck' ? 'points' : 'turns'); w.cue('tap', spot, .8); } return true; }
    if (this.hands !== 'torn') { a.x += within(spot - a.x, 2); a.z += within(4 - a.z, 1); }
    if (this.hands === 'turns') { a.face = 1; if (!/^(pull|whistle)$/.test(a.move)) w.set(a, 'pull'); if (this.up >= NOTCH[this.stage] - .01 && this.part === 'turns' && a.move === 'pull' && a.step === 1 && a.t > 30) a.t = 30; this.looks(w, a); return true; } // it is as high as it goes: he hangs on it and waits
    if (this.hands === 'points') { a.face = 1; if (a.move !== 'point') { a.move = ''; w.set(a, 'point'); } return true; }
    if (this.hands === 'lets') { if (!/^(whistle|idle)$/.test(a.move)) w.set(a, 'whistle'); if (this.since < LETS.warns) return true; if (this.under(w.hero, 6) || !w.foes().some(f => this.under(f, 4))) { this.does('turns'); a.move = ''; w.set(a, 'pull'); this.cool = 60; return true; } this.best = Math.max(this.stage ? NOTCH[this.stage - 1] : 0, this.best - COSTS.let); this.cool = LETS.again; this.does('torn'); this.side = 0; a.move = ''; w.set(a, 'start'); return true; }
    if (this.hands === 'gripped') { const f = w.actors.find(q => q.id === this.by); if (!f || f.hp <= 0) { this.by = -1; this.does(this.jam === 'stuck' ? 'points' : 'turns'); w.set(a, 'idle'); return true; } if (a.move !== 'dangle') w.set(a, 'dangle'); if (this.since % 18 === 4) w.cue('creak', YARD.wheel, 1 + this.since * .006); if (this.since > CLINGS[w.hard]) { this.side = f.x > a.x ? -1 : 1; this.lets(w, f); this.best = Math.max(this.stage ? NOTCH[this.stage - 1] : 0, this.best - COSTS.torn); this.does('torn'); w.cue('boygasp', a.x); a.move = ''; w.set(a, 'start'); w.say({ k: 'own', what: 'torn', x: a.x, z: a.z, y: 24, n: 0 }); } return true; }
    if (this.hands === 'torn') { if (!this.side) { if (this.since > 40 && this.crash < 900 && this.crash > 6) this.back(w); return true; } if (this.since < 10) return true; if (lad.step(w, Math.max(YARD.cam + 30, Math.min(YARD.wide - 30, YARD.wheel + this.side * 124)), 0, 2.95)) { a.face = -this.side as 1 | -1; const near = Math.min(...w.foes().map(f => Math.hypot(f.x - a.x, (f.z - a.z) * 1.6)), 999); if (a.move !== (near < 50 ? 'duck' : 'hide')) w.set(a, near < 50 ? 'duck' : 'hide'); } if (this.since > HIDES.least && !w.foes().some(f => Math.abs(f.x - YARD.wheel) < HIDES.near)) this.back(w); return true; }
    if (this.hands === 'hangs') { a.face = -1; if (a.move !== 'hang') { a.move = ''; w.set(a, 'hang'); } return true; }
    return true;
  }
  private back(w: World) { this.does('runs'); w.set(w.lad!.a, 'idle'); }
  /** Somebody stands under the points, and the father doesn't. */
  private looks(w: World, a: Actor) { if (this.cool > 0 || this.part !== 'turns' || this.up < 6 || this.jam === 'stuck' || this.under(w.hero, 10) || !w.foes().some(f => f.hp > 0 && f.y < 10 && this.under(f, -4) && f.move !== 'dying')) return; this.does('lets'); a.move = ''; w.set(a, 'whistle'); w.cue('jkeys', YARD.gate, 1.2); w.say({ k: 'own', what: 'lets', x: YARD.gate, z: 0, y: 0, n: 0 }); }

  /* ---------- between the fights ---------- */
  /** It is up a third more. He knocks a wedge into the wheel, and there is bread. */
  private over(w: World) { this.hunts.clear(); this.by = -1; w.quiet = true; w.slag.still(); this.wedge = true; this.does('free'); w.cue('tap', YARD.wheel, .7); w.cue('stick', YARD.wheel); this.stage++; this.to(this.stage > 2 ? 'both' : 'rests'); if (this.stage > 2) this.here.x = YARD.gate; }
  won() { /* over() has seen it */ }
  private rests(w: World) { const busy = w.lad!['gift'] > 0 || w.lad!.a.move === 'give'; if (this.hands === 'free' && this.t > 70 && !busy) this.does('runs'); if (this.hands === 'turns' && this.since > 20) this.begins(w); }
  /** Now both of them could go in. He is so proud of it that he waits for him right in front of it. */
  private near(w: World, lad: Lad) { const a = lad.a; if (lad['gift'] > 0 || a.move === 'give') return false; if (this.part === 'breaks') return true; if (lad.step(w, YARD.gate + ARCH.half + 14, 20, 2.95)) { a.face = w.hero.x > a.x ? 1 : -1; if (a.move !== 'wave') { a.move = ''; w.set(a, 'wave'); } } return true; }
  private both(w: World) { const h = w.hero, a = w.lad!.a; if (a.move === 'wave' && this.t > 60 && (Math.abs(h.x - YARD.gate) < 96 || this.t > 620)) { this.to('breaks'); w.cue('creak', YARD.wheel, .9); } }
  /** The wedge is only wood. */
  private breaks(w: World) {
    const t = this.t, lad = w.lad!, a = lad.a; if (t === 26) w.cue('creak', YARD.wheel, 1.15); if (t === 40) { a.move = ''; w.set(a, 'start'); a.face = 1; } if (t === 50) { w.cue('splint', YARD.wheel, .9); this.broke = 0; } if (t === 62) { this.wedge = false; w.cue('twig', YARD.wheel, .7); }
    if (t === 150) { a.move = ''; w.set(a, 'idle'); a.face = -1; } if (t === 210) a.face = w.hero.x > a.x ? 1 : -1; if (t === 260) { this.to('back'); this.does('runs'); this.here.x = YARD.wheel; }
  }
  /** He stops under the points and looks back. Then he goes in. */
  private goes(w: World) {
    const g = w.yard!.through, h = w.hero; if (!g) return; if (this.t < 150) { g.t = Math.min(g.t, 1); if (this.t > 26) { if (h.move !== 'idle') w.set(h, 'idle'); h.face = this.t < 118 ? 1 : -1; } if (this.t === 78) w.cue('whistle', YARD.wheel, 1.16); if (this.t === 149) { h.move = ''; w.set(h, 'walk'); } return; }
    if (g.t > 41) g.t = 41; if (this.t > 214) { this.does('free'); this.to('shut'); }
  }
  private shut(w: World) { const g = w.yard!.through; if (g && this.t < 400) g.t = 41; }
  /** He sees him go. Then he can't hold it any longer. It is a long way down from there, and he sits down where he will hear him when he comes back. */
  private last(w: World, lad: Lad): boolean {
    const a = lad.a; if (this.part === 'goes') { if (a.move !== 'hang') w.set(a, 'hang'); a.face = -1; return true; }
    if (this.t < 60) { if (a.move !== 'start' || this.t === 1) { a.move = ''; w.set(a, 'start'); } a.face = -1; return true; } if (this.t < 100) { w.set(a, 'idle'); return true; }
    if (lad.step(w, YARD.gate + 22, 3, 1.12)) { a.face = -1; if (this.t > 214 && a.move !== 'sit') { a.move = ''; w.set(a, 'sit'); } else if (this.t <= 214) w.set(a, 'idle'); } return true;
  }

  /* ---------- the engine asks ---------- */
  eye() { return this.part === 'comes' ? null : YARD.cam; }
  /** The gate is a wall as long as it is shut, and nobody walks through the wheel. */
  holds(w: World, a: Actor) { if (this.part !== 'comes' && a === w.hero && a.x < YARD.cam + 18) a.x = YARD.cam + 18; }
  tune(w: World): readonly [string, number, number] { return this.part === 'turns' ? ['fight', .8, 1.2] : w.hero.hp <= 0 ? ['', .8, 1] : ['', .8, 1.6]; }
  hum() { return { forge: .25 + this.high / 400 }; }
}
