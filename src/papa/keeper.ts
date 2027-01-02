// The first fight in the deep, from the moment half of it is gone. What stands there doesn't fight any more of its own accord. It does what he does: a little later, where he stood, with a hand as big as a house, and with his own voice an octave lower. And it learns: every time a little sooner.
// The place has known for a long time who comes next. His shadow down there is that hand. When he stands still, everything stands still; he never does for long.
// At the end it goes down on its knees and opens, and somebody is asleep in it. Then he gets what he has come for, and everything he has ever struck down kneels before him.
// The moves of the hand are in child.ts, what stands behind the street in waif.ts, what it all looks like in brine.ts, the scenes in scenes.ts.
import { MOVES, type Who } from './moves';
import { within } from './pace';
import type { Lad } from './lad';
import { itIsDue, itKneels, itListens, itWasHe, sheIsHere, theyGoHome } from './scenes';
import { DRAG, Grasp } from './smith';
import type { Actor, Pad, World } from './world';

/** So many ticks after him, at first and at last. In the end both of them strike at once. */
const LATE = { first: 42, last: 17 } as const;
/** From this share of what it has left on it doesn't look any more at where he stood but at where he is, until its hand comes down: then he has to get away as often as he has struck. */
const FINDS = .6;
/** But for so many ticks before its hand comes down the dark place stays where it is: that is when he has to go. */
const HANGS = 8;
/** Who holds the key begins with a light cut, and so many ticks later it has become a heavy one (world.ts). */
const BECOMES = 24;
/** How many of his it can keep in mind. */
const KEEPS = 3;
/** What he was still doing when half of it went doesn't count: from this moment of the scene on it looks at him (scenes.ts, itListens). */
const LOOKS_UP = 112;
/** So much its hand can take before it draws back, and how fast it forgets. */
const BEARS = 62, FORGETS = .1;
type Does = 'slaps' | 'hammers' | 'trails' | 'jumps' | 'raises' | 'calls';
/** What it makes of what he does. A roll is nothing: from what he has done he can only get away. */
const DEEDS: readonly (readonly [RegExp, Does])[] = [[/^(cut4|quick4|slam|crash|quake|knell)$/, 'hammers'], [/^(dash|stab|flit|haul6)$/, 'trails'], [/^(cut|quick|throw(?!n)|haul|skim|recall|graze)/, 'slaps'], [/^crouch$/, 'jumps'], [/^guard$/, 'raises']];
/** Ticks from the first drawing of a blow to the blow. */
const LEAD: Record<Does, number> = { slaps: 16, hammers: 18, trails: 8, jumps: 0, raises: 6, calls: 0 };
/** Ticks from his first drawing to his blow, and how many of them a cut of the sword has: whoever strikes with something heavier is answered later by as much. */
const lands = (move: string) => { let n = 0; for (const s of MOVES.hero[move]?.steps ?? []) { if (s.hit) return n; n += s.ticks; } return 0; }, CUT = 8;
/** It gives back what it gets: small quick blows and thrown feathers are only answered when there are two of them. */
const LIGHT = /^(quick[123]|throw(?!n)|skim)/;
/** How far behind him it begins to run after him, and how far beside the middle of the palm its wrist is. */
const RUNS = 96, WRIST = 11;
/** So long it takes to be gone from where it lies. */
const DIPS = 14;
/** What stands behind the street while its hand does that, and for how long. */
const LOOKS: Record<Does, readonly [body: 'lift' | 'reach' | 'deep' | 'look' | 'scream', ticks: number]> = { slaps: ['lift', 34], hammers: ['lift', 52], trails: ['reach', 58], jumps: ['deep', 52], raises: ['look', 40], calls: ['scream', 96] };
/** The drawings in which the hand lies there, and he can get at it. */
const LIES = (a: Actor) => /^(slaps|strikes|hammers|trails|drops)$/.test(a.move) && MOVES.child[a.move].steps[a.step].pic === 'gh6';
/** On its knees it is this much of itself, and its chest is as high as his eyes. From where on he can reach it, where he stands then and at which depth of the street, and from where on his steps take him there. */
export const KNEES = { up: .81, near: 88, stands: 62, z: 2, calls: 230 } as const;
/** How long he can look at it until he is told what to do, and again. How long he has to hold his guard until the point of the sword goes down. */
const TOLD = { first: 250, again: 900 } as const, SINKS = 54;
/** The way to her: how far, how near at last, how fast, how deep. */
export const ALLEY = { far: 640, near: 34, step: .98, deep: 26 } as const;
/** Always the same stretch of the same water: where his way begins, how wide the sea is there, and how much of the sky has gone by when the picture stands at `at`. The sun is behind them when he has reached her. */
export const SEA = { from: 560, wide: 2300, at: 430, sky: 149, goes: .28 } as const;
/** From how far away they get up out of the water, how long that takes, and how near he is when they go down on their knees. */
const RISES = { from: 176, ticks: 54 } as const, KNEELS = 74;

/** She sits in the boat and he pushes it: how far, how fast, from where on something holds him back and how much, how far before him the middle of the boat is, and at which depth of the street. */
export const BOAT = { far: 176, step: .84, heavy: .56, drags: .42, ahead: 74, z: 33 } as const;
/** Then: where he stands in it, where the boat is, and what one looks at. */
const HOME = { stands: 1352, boat: 1500, look: 1430 } as const;
/** What is left of him: how deep he is when it has him, and how deep when one only sees his hand, in parts of the depth one can wade in. How fast it goes. */
const DOWN = { first: 1, last: 1.62, fast: .0075 } as const;

/** `learns`: it shows him. `open`: somebody is asleep in it. `falls`: nothing holds it any more. `bows`: the way to her. `sails`: he brings her to the boat. `wakes`: it is he who stands there now. */
export type Part = 'learns' | 'fights' | 'kneels' | 'open' | 'falls' | 'bows' | 'sails' | 'taken' | 'wakes' | 'over';
interface Echo { at: number; does: Does; x: number; z: number; face: 1 | -1; on: boolean; born: number }
/** One of those he has struck down: which drawings, one after the other, how far he has come up, and how far down he has gone. */
export interface Dead { who: Who; pics: readonly string[]; x: number; z: number; face: 1 | -1; up: number; t: number; down: number; cue: string }
/** Where they stand: how far along the way and at which depth of the street, who, how he looks standing and then kneeling, and what one hears of it. The great ones come last. */
const ALL: readonly (readonly [far: number, z: number, who: Who, pics: readonly string[], cue: string])[] = [
  [104, 6, 'fisher', ['fs0', 'home0'], 'wade'], [128, 71, 'whaler', ['wb2', 'wb1'], 'wade'], [178, 3, 'jailer', ['jb2', 'jb1'], 'jkeys'], [204, 72, 'ladler', ['lb2', 'lb1'], 'wade'],
  [244, 7, 'whaler', ['wb2', 'wb1'], 'wade'], [270, 70, 'fisher', ['fs0', 'home0'], 'wade'], [306, 2, 'bearer', ['bb2', 'bb1'], 'plank'], [334, 72, 'husk', ['ub5', 'ub9'], 'wade'], [366, 6, 'warden', ['zb2', 'zb1'], 'cloth'], [396, 71, 'wretch', ['tb2', 'tb1'], 'wade'],
  [430, 1, 'morrow', ['od1', 'od2', 'od8'], 'gknees'], [506, 0, 'giant', ['b46', 'b47', 'b411'], 'bknees'], [580, 1, 'sevrin', ['sc8', 'sc9', 'sc10'], 'vkneel'], [660, 3, 'veyra', ['yc4', 'yc5', 'yd6'], 'ykneel'],
];

export class Keeper {
  part: Part; t = 0;
  /** How often it has answered him, and since when he has done nothing. */
  answers = 0; still = 0;
  /** Everybody he has struck down, when he goes to her. */
  dead: Dead[] = [];
  /** How far he has come on his way, 0 to 1, and how much of him is under water. */
  way = 0; sunk = 0;
  /** The sword is where he has left it: in there. `strikes`: he is on his way in with it. */
  stuck: { x: number; face: 1 | -1 } | null = null; strikes = false;
  /** She sits in the back of the boat: how she looks there. And how high a wave has lifted it, and how fast it goes. */
  aboard = ''; lift = 0; drift = 0;
  private held = 0; private echo: Echo[] = []; private was = ''; private age = 0; private from = 0; private dir: 1 | -1 = 1; private told = -9999; private warned = false; private turned = false; private aim: Echo | null = null; private found = false; private light = false; private sure = 0;

  constructor(w: World, learns: boolean, wakes = false) { this.part = wakes ? 'wakes' : learns ? 'learns' : 'fights'; if (learns && !wakes) w.play(itListens()); }
  goesOn(part: Part) { this.part = part; this.t = 0; }
  /** Nothing of it is left to win against. */
  get free() { return this.part !== 'learns' && this.part !== 'fights'; }
  /** How long it needs just now. */
  late(w: World) { const a = w.child!, k = Math.max(0, Math.min(1, a.hp / (a.max / 2))); return Math.round(LATE.last + (LATE.first - LATE.last) * k); }

  /** It has learnt that he gets away. */
  finds(w: World) { const a = w.child!; return a.hp < a.max / 2 * FINDS; }

  /** What comes down next, when and where: the dark place in the water. `falls`: so many ticks before that its hand begins to come down. */
  get next(): { readonly at: number; readonly x: number; readonly z: number; readonly face: 1 | -1; readonly does: Does; readonly falls: number } | null { const e = this.echo[0]; return e ? { at: this.sure + LEAD[e.does], x: e.x, z: e.z, face: e.face, does: e.does, falls: LEAD[e.does] } : null; }
  /** When its hand can begin with it. From where it lies it strikes again at once; otherwise it has to be gone first. */
  private due(w: World, a: Actor, e: Echo) {
    const at = e.at - LEAD[e.does]; let n = w.tick; if (a.move === 'idle') return Math.max(at, n);
    for (const [i, s] of MOVES.child[a.move].steps.entries()) { if (i < a.step) continue; const rest = s.ticks - (i === a.step ? a.t : 0); if (at < n + rest && s.pic === 'gh6' && a.move !== 'raises') return Math.max(at, n) + (/^(slaps|raises)$/.test(e.does) && Math.abs(e.x - a.x) < 84 ? 0 : DIPS); n += rest; } return Math.max(at, n);
  }
  /** How far the sky has gone by out there: it is a long way, and the sky is only as wide as it is. */
  pan(cam: number) { return -(SEA.sky + (cam - SEA.at) * SEA.goes); }
  /** One tick, whatever happens. */
  fly(w: World) {
    const a = w.child, h = w.hero; if (!a) return; this.t++;
    if (this.part === 'learns' || this.part === 'fights') { this.walks(w, h); this.watches(w, h); this.gives(w, a, h); }
    else if (this.part === 'taken') this.drags(w, h); else if (this.part === 'bows') this.rise(w, h); else if (this.part === 'open' && !w.scene && this.gap(w) < KNEES.calls && /^(walk|run)$/.test(h.move)) h.z += within(KNEES.z - h.z, .9);
    if (this.strikes) { const side = h.x < w.waif.x ? -1 : 1; h.x += within(w.waif.x + side * KNEES.stands - h.x, 2.6); h.z += within(KNEES.z - h.z, 2.4); }
  }
  /** Where he goes, it goes: always as far from him as he is from it. */
  private walks(w: World, h: Actor) { const s = w.waif; s.wades(w, s.stands(w, h), 2.2); if (Math.abs(h.x - s.x) > 60) s.face = h.x > s.x ? 1 : -1; }

  /* ---------- it does what he does ---------- */
  /** What he has just begun. */
  private watches(w: World, h: Actor) {
    const now = h.step * 1000 + h.t, fresh = h.move !== this.was || now < this.age; this.was = h.move; this.age = now; if (/^(idle|lower)$/.test(h.move)) this.still++; else this.still = 0; if (!fresh || h.hp <= 0 || w.child!.move === 'hurt' || this.part === 'learns' && this.t < LOOKS_UP) return;
    const does = DEEDS.find(([is]) => is.test(h.move))?.[1]; if (does && LIGHT.test(h.move) && (this.light = !this.light)) return; if (does) this.minds(w, h, does, this.late(w) + Math.max(0, lands(h.move) - CUT));
  }
  private minds(w: World, h: Actor, does: Does, late: number) {
    const e: Echo = { at: w.tick + late, does, x: h.x, z: h.z, face: h.face, on: false, born: w.tick }, last = this.echo[this.echo.length - 1]; if (does === 'raises' && this.echo.length) return;
    if (h.move === 'slam' && last && w.tick - last.born < BECOMES) { this.echo[this.echo.length - 1] = e; return; } // his heavy blow begins like a light one, and that is no blow of its own
    if (this.echo.length < KEEPS) this.echo.push(e); else if (does === 'hammers' && !last.on) this.echo[this.echo.length - 1] = { ...e, at: last.at }; // of a long string it keeps the last, heavy one
  }
  /** His full bar: it can do that as well (world.ts, when his has run its course). */
  storms(w: World) { if (w.scene || this.part !== 'fights') return; this.echo = []; this.minds(w, w.hero, 'calls', 34); }
  /** The hand. Until its turn has come it lies where he stood, and otherwise under his feet. */
  private gives(w: World, a: Actor, h: Actor) {
    const s = w.waif, e = this.echo[0]; if (a.freeze > 0) return; if (a.poise > 0) a.poise = Math.max(0, a.poise - FORGETS);
    if (a.move === 'hurt') { this.echo = []; this.aim = null; s.shade = 0; return; }
    if (a.move === 'upright') { if (!/^(guard|hold|block)$/.test(h.move)) { this.said(w, 'drops'); w.set(a, 'drops'); } return; }
    if (this.aim && w.now(a).hit) this.aim = null; if (this.aim) { const to = this.aim.x - this.aim.face * WRIST; a.x += within(to - a.x, 8); a.z += within(this.aim.z - a.z, 4); }
    if (this.part === 'fights' && this.finds(w)) { if (!this.found) { this.found = true; s.show('look', 74); w.cue('ocry', s.x, .62, .8); } if (e && /^(slaps|hammers)$/.test(e.does) && w.tick < this.due(w, a, e) - HANGS) { e.x = h.x; e.z = h.z; } } if (e) this.sure = this.due(w, a, e);
    if (a.move === 'idle') { const on = e && w.tick > e.at - this.late(w) + 3; if (on) { a.x += within(e.x - a.x, 14); a.z += within(e.z - a.z, 9); s.shade = Math.min(1, Math.max(.4, s.shade) + 1 / this.late(w)); } else { a.x += within(h.x - a.x, 9); a.z += within(h.z - a.z, 5); s.shade += (.36 - s.shade) * .08; } } else s.shade = Math.max(0, s.shade - .09);
    if (!e || w.tick < e.at - LEAD[e.does]) return;
    if (a.move === 'idle') { this.echo.shift(); this.begins(w, a, h, e); return; }
    if (!LIES(a)) return; this.echo.shift(); if (/^(slaps|raises)$/.test(e.does) && Math.abs(e.x - a.x) < 84) { if (e.does === 'raises') return; this.aim = e; this.said(w, 'slaps'); a.face = e.face; a.struck = []; w.set(a, 'strikes'); return; } this.echo.unshift({ ...e, at: w.tick + LEAD[e.does] }); w.set(a, 'dip');
  }
  private begins(w: World, a: Actor, h: Actor, e: Echo) {
    a.y = 0; a.struck = []; a.face = e.face; a.x = e.x - e.face * WRIST; a.z = e.z; this.aim = null; this.said(w, e.does);
    if (e.does === 'calls') { a.x = Math.max(w.cam + 90, Math.min(w.cam + 550, h.x + (h.x > w.cam + 320 ? -132 : 132))); a.move = ''; w.set(a, 'call'); for (let i = 0; i < 4; i++) w.storm.call(w, i * 30, a, 44, 11); return; }
    if (e.does === 'raises') { if (!/^(guard|hold|block)$/.test(h.move)) { w.set(a, 'idle'); return; } a.x = e.x + e.face * 78; a.face = -e.face as 1 | -1; } if (e.does === 'trails') a.x = e.x - e.face * RUNS; a.move = ''; w.set(a, e.does);
  }
  /** What stands there moves along, and cries out as he did. */
  private said(w: World, does: Does | 'drops') {
    this.answers++; const [body, ticks] = LOOKS[does === 'drops' ? 'slaps' : does]; w.waif.show(body, ticks); if (does === 'hammers' || does === 'calls') w.cue('hya', w.waif.x, .5, .9); else if (does !== 'raises' && this.answers % 2) w.cue('effort', w.waif.x, .5, .8);
  }
  /** Nobody thinks here. */
  think() { /* it only does what he does (gives) */ }
  /** What follows when a move of the hand has run its course. */
  after(w: World, a: Actor) { if (a.move === 'raises') { w.set(a, 'upright'); return; } if (a.move === 'limp') return; a.y = 0; w.set(a, 'idle'); }
  /** What its pictures set loose. */
  act(w: World, a: Actor) { if (a.move === 'hammers' && a.step === 2 && !w.scene) w.rings.push({ x: a.x, z: a.z, r: 20, spent: false }); }
  /** He has reached it. */
  wear(w: World, a: Actor) {
    if (this.part !== 'fights') { a.hp = Math.max(1, a.hp); return; } if (a.hp <= 0) { a.hp = 1; this.echo = []; this.goesOn('kneels'); w.play(itKneels()); return; }
    w.waif.show('pain', 12); if (a.poise >= BEARS && a.move !== 'hurt') this.stagger(w, a);
  }
  stagger(w: World, a: Actor) { if (w.scene || a.move === 'hurt' || this.part !== 'fights') return; this.echo = []; this.aim = null; w.waif.shade = 0; a.poise = 0; a.y = 0; a.move = ''; w.set(a, 'hurt'); w.waif.show('pain', 46); w.storm.still(); }
  /** His full bar needs something to strike. */
  drawn(w: World, a: Actor) { const h = w.hero; this.echo = []; this.aim = null; if (a.move === 'idle') { a.x = Math.max(w.cam + 60, Math.min(w.cam + 580, h.x + h.face * 96)); a.z = h.z; a.move = ''; w.set(a, 'slaps'); w.stepTo(a, 5); } }
  /** It forgets what it was about to do. */
  quiet(w: World) { const a = w.child!; this.echo = []; this.aim = null; w.rings = []; w.waif.shade = 0; w.storm.still(); a.y = 0; a.poise = 0; }

  /* ---------- somebody is asleep in it ---------- */
  /** How far he still is from where he could end it. */
  private gap(w: World) { return Math.abs(w.waif.x - w.hero.x); }
  /** His keys, wherever they mean something else than in a fight. */
  steers(w: World, h: Actor, p: Pad): boolean {
    if (w.scene) return false; if (this.part === 'bows') { this.leads(w, h, p); return true; } if (this.part === 'sails') { this.pushes(w, h, p); return true; } if (this.part !== 'open') return false;
    const near = this.gap(w) < KNEES.near; if (this.t > (this.told < 0 ? TOLD.first : this.told + TOLD.again)) { this.told = this.t; w.voice('demon_finish'); }
    if (near && h.y <= 0 && w.take('attack')) { w.play(itWasHe()); return true; }
    // he can try to lay it down. Here he can't yet
    if (h.move === 'lays') { if (!p.guard) w.set(h, 'idle'); return true; } if (h.move !== 'hold' || !p.guard) this.held = 0; else if (++this.held > SINKS) { this.held = 0; h.vx = 0; w.set(h, 'lays'); w.cue('adrag', h.x, .8); if (!this.warned) { this.warned = true; this.told = this.t; w.voice('demon_drown'); } return true; }
    return false;
  }
  /** What the picture asks him for: to go there, or to strike. */
  asks(w: World): 'on' | 'off' | 'blade' | null {
    if (w.scene) return null; const to = (d: number) => d > 0 ? 'on' : 'off'; if (this.part === 'open') return this.gap(w) < KNEES.near ? this.t > 90 ? 'blade' : null : this.t > 70 ? to(w.waif.x - w.hero.x) : null; if (this.part === 'bows' || this.part === 'sails') return this.t > 80 && this.way < .04 ? to(this.dir) : null; return null;
  }

  /* ---------- the way to her ---------- */
  /** She stands out there, and nobody else is to be seen. */
  bows(w: World) {
    const h = w.hero, s = w.waif, d = 1; w.wide = SEA.wide; h.x = SEA.from; h.z = 40; this.goesOn('bows'); this.from = h.x; this.dir = d; this.way = 0; h.face = d; s.x = h.x + d * ALLEY.far; s.small = w.person('girl', s.x, 40, -d as 1 | -1, 100); w.set(s.small, 'stand'); w.set(h, 'bare');
    this.dead = ALL.map(([far, z, who, pics, cue]) => ({ who, pics, x: h.x + d * far, z, face: -d as 1 | -1, up: 0, t: 0, down: 0, cue }));
  }
  private leads(w: World, h: Actor, p: Pad) {
    const d = this.dir, k = this.way = Math.max(0, Math.min(1, (h.x - this.from) * d / (ALLEY.far - ALLEY.near))); this.sunk += (.1 + k * .5 - this.sunk) * .03; h.z += within(40 - h.z, .5); h.face = d; h.y = 0; h.vx = 0; const g = w.waif.small!;
    if (!this.turned && k > .8) { this.turned = true; w.set(g, 'reach'); w.voice('girl_papa'); }
    if (p.x * d > .2) { w.set(h, 'wade'); h.x += d * ALLEY.step * (1 - this.sunk * .3); } else w.set(h, 'bare'); if (k >= 1) { this.goesOn('over'); w.play(sheIsHere()); }
  }
  /** One after the other they come up out of the sea, and stand there. When he is with them they go down on their knees. */
  private rise(w: World, h: Actor) {
    for (const q of this.dead) {
      const far = (q.x - h.x) * this.dir; if (q.up <= 0) { if (far > RISES.from) continue; w.cue('emerge', q.x, .8 + (q.x % 7) * .05, .34); } if (q.up < 1) { q.up = Math.min(1, q.up + 1 / RISES.ticks); continue; }
      if (q.t === 0 && (far > KNEELS || q.up < 1)) continue; const each = q.pics.length > 2 ? 17 : 13, was = q.down; q.down = Math.min(q.pics.length - 1, Math.floor(++q.t / each)); if (q.t === 1) w.cue('cloth', q.x, .8, .5); if (q.down > was && q.down === q.pics.length - 1) { w.cue(q.cue, q.x, .9, q.pics.length > 2 ? .8 : .5); if (q.pics.length > 2) w.shake(2); }
    }
  }

  /* ---------- the boat ---------- */
  /** Somebody else rows now: he is to bring her home. She sits behind him and looks back. */
  boards(w: World) {
    const h = w.hero, d = this.dir; this.goesOn('sails'); this.way = 0; this.from = h.x; w.waif.small = null; this.aboard = 'gw0'; h.y = 0; h.z = 40; h.face = d; w.set(h, 'leans'); this.sunk = .5; this.rows(w, w.lad!);
  }
  /** Where the boat is as long as he has a hand on it, and afterwards. Says whether it is anybody's business but the boy's. */
  rows(w: World, l: Lad): boolean {
    const a = l.a, h = w.hero, d = this.dir; if (!this.aboard) { // what happens now is nothing for a boy. He rows out of it, and stays away until he is needed
      if (!this.free) return false; if (l.away) return true; a.y = 0; a.z = 2; a.face = -1; if (a.move !== 'row') w.set(a, 'row'); a.x -= 1.7; if (this.part === 'bows' || a.x < w.cam - 80 || a.x > w.cam + 720) l.away = true; w.moves(a); return true;
    }
    l.away = false; a.y = 0; a.z = BOAT.z; this.lift = Math.max(0, this.lift - .02);
    if (this.part === 'sails') { a.x = h.x + d * BOAT.ahead; a.face = d; if (!/^(row|sit)$/.test(a.move)) w.set(a, 'sit'); } else { a.x += this.drift * d; if (this.drift > .05 && !/^(row|start|duck)$/.test(a.move)) w.set(a, 'row'); }
    if (this.part !== 'wakes') w.waif.x = a.x; w.moves(a); return true;
  }
  /** He brings her as far as he can. The water is up to his belt, and after a while something in it doesn't want him to go on. */
  private pushes(w: World, h: Actor, p: Pad) {
    const d = this.dir, k = this.way = Math.max(0, Math.min(1, (h.x - this.from) * d / BOAT.far)); this.sunk += (.52 + k * .3 - this.sunk) * .03; h.face = d; h.y = 0; h.vx = 0;
    if (p.x * d > .2) { w.set(h, 'shoves'); h.x += d * BOAT.step * (k > BOAT.heavy ? BOAT.drags : 1); w.set(w.lad!.a, 'row'); } else { w.set(h, 'leans'); w.set(w.lad!.a, 'sit'); } if (k >= 1) { this.goesOn('taken'); w.play(itIsDue()); }
  }
  /** What once came out of the ground for him. This time nothing whispers, and nobody asks him. */
  comes(w: World) { const h = w.hero, g = w.smith.grasp = new Grasp(h.x, h.z); g.t = DRAG.come; h.vx = h.vy = 0; w.shake(6); }
  private drags(w: World, h: Actor) { const g = w.smith.grasp; if (!g) return; g.t++; const to = h.move === 'upheld' ? DOWN.last : DOWN.first; if (g.t > DRAG.come + 24 && this.sunk < to) this.sunk = Math.min(to, this.sunk + DOWN.fast); }

  /* ---------- and then it is he ---------- */
  /** The same water, and he isn't to be seen on it any more. The boat has got a little way. */
  gone(w: World) {
    const h = w.hero, s = w.waif, l = w.lad!, d = this.dir = 1; w.wide = SEA.wide; h.x = HOME.stands - 10; h.z = 40; w.set(h, 'gone'); this.aboard = 'gw0'; this.drift = .3; s.up = 0; s.x = HOME.stands; s.look = HOME.look; s.face = d; l.a.x = HOME.boat; l.a.face = d; const a = w.child!; a.x = HOME.stands; a.hp = 1; w.set(a, 'idle'); w.play(theyGoHome());
  }
  /** His hand is next to them, and he only wanted to touch the boat. */
  touches(w: World) { const a = w.child!, l = w.lad!.a; a.x = l.x - 62; a.z = 44; a.face = 1; a.move = ''; w.set(a, 'rises'); }
  /** That is what it does. */
  waves(w: World) { const l = w.lad!; this.lift = 1; this.drift = 1.9; this.aboard = 'gw1'; l.a.move = ''; w.set(l.a, 'duck'); w.cue('oslam', l.a.x, 1, .7); w.shake(8); }
}
