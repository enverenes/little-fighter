// The night they came: a street of the village that burns, he has nothing in his hands but hers, and nobody can be beaten.
// First they hide from those who search, then he carries her and runs. What it looks like is in burning.ts.
import { run } from './drowned';
import { LEVELS, type Hard } from './hard';
import type { Move, Small, Step } from './moves';
import { within } from './pace';
import { noBoat, sheIsLight } from './scenes';
import type { Actor, Pad, World } from './world';

/* ---------- the two of them ---------- */
/** One round on two legs: the left one comes down at its beginning, the right one halfway. */
const pace = (sheet: string, n: number, ticks: number, cue: string): Step[] => Array.from({ length: n }, (_, i) => ({ pic: sheet + i, ticks, ...(i % (n / 2) ? {} : { cue: [cue] }) }));
export const pair: Record<string, Move> = {
  idle: { loop: true, steps: Array.from({ length: 6 }, (_, i) => ({ pic: 'pi' + i, ticks: 13, ...(i ? {} : { cue: ['cloth'] }) })) },
  walk: { loop: true, stride: 48.6, steps: pace('pw', 12, 3, 'pstep') },
  /** Hand in hand, as fast as her legs can go. */
  run: { loop: true, stride: 69, steps: pace('pr', 10, 3, 'prun') },
  /** Down on his knees around her. */
  hide: { loop: true, steps: [{ pic: 'pa14', ticks: 400, cue: ['phuddle'] }] },
  /** She has begun to cry. A finger on his lips. */
  hush: { steps: [{ pic: 'pa15', ticks: 58, cue: ['cloth'] }] },
  shove: { steps: [{ pic: 'pi0', ticks: 4 }, { pic: 'pb12', ticks: 19, cue: ['pshove'], move: 7 }, { pic: 'pi0', ticks: 9 }] },
  /** Her legs give way, and he pulls her up again. */
  trip: { steps: [{ pic: 'pb13', ticks: 46, cue: ['ptrip', 'pgasp'] }, { pic: 'pi0', ticks: 8, cue: ['cloth'] }] },
  seized: { loop: true, steps: [{ pic: 'pa14', ticks: 26, cue: ['pfear'] }, { pic: 'pa14', ticks: 20, cue: ['cloth'] }] },
  /** He picks her up, to jump or to run. */
  lift: { steps: [{ pic: 'pb11', ticks: 6, cue: ['plift'] }] },
  rise: { loop: true, steps: [{ pic: 'pb10', ticks: 99, cue: ['cloth'] }] },
  land: { steps: [{ pic: 'pb11', ticks: 5, cue: ['land'] }] },
  held: { loop: true, steps: [{ pic: 'pb11', ticks: 110, cue: ['cloth'] }] },
  hugs: { steps: [{ pic: 'pb10', ticks: 30, cue: ['cloth'] }, { pic: 'pb11', ticks: 12, cue: ['plift'] }] },
  carry: { loop: true, stride: 73.5, steps: pace('pk', 10, 3, 'prun') },
  /** The same on an evening when nobody is after them (eve.ts). */
  bring: { loop: true, stride: 51, steps: pace('pm', 12, 3, 'pstep') },
  /** Home, when she has fallen asleep (carry.ts). And the same when there is nobody in his arms, until he notices, or no longer does. */
  bears: { loop: true, stride: 51, steps: pace('pm', 12, 5, 'pstep') },
  rests: { loop: true, steps: [{ pic: 'pc16', ticks: 150, cue: ['cloth'] }] },
  lacks: { loop: true, stride: 51, steps: pace('pn', 12, 5, 'pstep') },
  misses: { loop: true, steps: [{ pic: 'pc12', ticks: 150, cue: ['cloth'] }] },
  loses: { steps: [{ pic: 'pc14', ticks: 15, cue: ['ashen'] }, { pic: 'pc15', ticks: 15 }, { pic: 'pc13', ticks: 30 }] },
  hollow: { loop: true, steps: [{ pic: 'pc13', ticks: 200, cue: ['cloth'] }] },
  within: { loop: true, steps: [{ pic: 'pc16', ticks: 200, gone: true, cue: ['cloth'] }] },
  /** He puts her down. */
  sets: { steps: [{ pic: 'pb11', ticks: 6, cue: ['cloth'] }, { pic: 'pb10', ticks: 10 }, { pic: 'pa15', ticks: 14, cue: ['patter'] }] },
  /** With her in his arms he goes down on one knee and gets up again. */
  stumble: { steps: [{ pic: 'pb10', ticks: 7, cue: ['ptrip'], move: 10 }, { pic: 'pb13', ticks: 27, cue: ['pgasp'] }, { pic: 'pb11', ticks: 8, cue: ['plift'] }] },
  down: { loop: true, steps: [{ pic: 'pi0', ticks: 90, cue: ['cloth'] }] },
  shield: { loop: true, steps: [{ pic: 'pb12', ticks: 90, cue: ['pshove'] }] },
  /** Only their fingertips. */
  reach: { loop: true, steps: [{ pic: 'pb14', ticks: 200, cue: ['pgasp'] }] },
  empty: { loop: true, steps: [{ pic: 'pb15', ticks: 400, cue: ['pgasp'] }] },
};
/** What he can't stop doing once he has begun. */
const FIXED = new Set(['hush', 'shove', 'trip', 'lift', 'land', 'stumble', 'down', 'shield', 'reach', 'empty']);
const STILL = new Set(['hide', 'hush']);

/* ---------- the street ---------- */
/** Four places he remembers, and the water at the end of it. `turn`: where the march begins, `fall`: where the house comes down. */
export const NIGHT = { wide: 7900, from: [110, 1000, 1945, 2600, 4980], turn: 1990, fall: 2430, arms: 2600, shore: 7480 } as const;
export const PACE = { walk: 1.35, run: 2.3, carry: 2.45, breath: 130 } as const;
/** The light of a lantern: how far it reaches ahead of whoever carries it, and how far to either side. */
export const LIGHT = { long: 168, back: 12, wide: 46 } as const;
/** How long he may stand in it, how long she may cry before somebody hears it, and how hard a hand holds. Calm, rough, wild. */
const EYES = [58, 40, 28] as const, CRIES = [112, 88, 66] as const, HOLD = [5, 7, 8] as const, LIES = [220, 176, 128] as const, TORN = 150;
export type Shape = 'boat' | 'cart' | 'kegs' | 'rack' | 'chest' | 'wall';
/** Something large enough for two to crouch in front of. Those who search walk behind it. */
export interface Cover { x: number; z: number; shape: Shape }
export const COVERS: readonly Cover[] = [
  { x: 430, z: 26, shape: 'boat' }, { x: 790, z: 26, shape: 'cart' },
  { x: 1090, z: 26, shape: 'kegs' }, { x: 1400, z: 26, shape: 'rack' }, { x: 1735, z: 26, shape: 'chest' },
  { x: 2110, z: 26, shape: 'boat' },
];
/** Who walks up and down in front of which houses. */
const WATCH: readonly { who: Small; from: number; to: number; at: number; face: 1 | -1 }[] = [
  { who: 'fisher', from: 340, to: 900, at: 860, face: -1 },
  { who: 'whaler', from: 1120, to: 1500, at: 1330, face: 1 }, { who: 'jailer', from: 1650, to: 1905, at: 1880, face: -1 },
];
/** Fire on the ground: it burns from `z - 11` to `z + 11`. */
export interface Fire { x: number; z: number; shape: 'thatch' | 'ash' }
const FIRES: readonly Fire[] = [{ x: 1250, z: 58, shape: 'thatch' }, { x: 2275, z: 60, shape: 'ash' }];
/** A burning beam. It lies across the whole street, its near end further along than its far one. `t` runs up to `wait`, then it is down. */
export interface Beam { x: number; t: number; wait: number }
/** Where a beam lies for somebody who stands `z` down the street. */
export const across = (b: Beam, z: number) => b.x - 38 + z * 1.03;
/** Something on his way when he runs. */
type Thing = { k: 'beam'; x: number; near?: number; wait?: number } | { k: 'fire'; x: number; z: number } | { k: 'claw'; x: number; z: number; who?: Small };
export const WAY: readonly Thing[] = [
  { k: 'beam', x: 2960 }, { k: 'fire', x: 3180, z: 18 }, { k: 'fire', x: 3215, z: 40 }, { k: 'fire', x: 3400, z: 60 }, { k: 'fire', x: 3435, z: 38 }, { k: 'claw', x: 3640, z: 20 }, { k: 'claw', x: 3790, z: 52 },
  { k: 'beam', x: 3980, near: 190, wait: 46 }, { k: 'claw', x: 4170, z: 37 }, { k: 'fire', x: 4300, z: 14 }, { k: 'fire', x: 4300, z: 62 }, { k: 'beam', x: 4470 }, { k: 'claw', x: 4640, z: 18 }, { k: 'claw', x: 4670, z: 40 }, { k: 'beam', x: 4850, near: 176, wait: 44 },
  // the second half: they come out of the ground side by side, and the roofs come down on both of them
  { k: 'claw', x: 5180, z: 56 }, { k: 'claw', x: 5210, z: 34 }, { k: 'beam', x: 5380, near: 170, wait: 42 }, { k: 'beam', x: 5510 }, { k: 'fire', x: 5700, z: 16 }, { k: 'fire', x: 5730, z: 38 }, { k: 'claw', x: 5870, z: 64 }, { k: 'fire', x: 6040, z: 60 }, { k: 'fire', x: 6070, z: 38 }, { k: 'claw', x: 6170, z: 60 },
  { k: 'beam', x: 6290, near: 164, wait: 42 }, { k: 'claw', x: 6440, z: 22, who: 'whaler' }, { k: 'claw', x: 6470, z: 50 }, { k: 'beam', x: 6610 }, { k: 'fire', x: 6790, z: 36 }, { k: 'claw', x: 6900, z: 14 }, { k: 'claw', x: 6900, z: 60 }, { k: 'beam', x: 7060, near: 160, wait: 42 }, { k: 'beam', x: 7190 },
];
/** They come after him by their distance: near they are slower than he is, far away they are faster. */
const NEAR = 150, FAR = 262;

/* ---------- those who search ---------- */
type State = 'pace' | 'look' | 'spot' | 'hunt' | 'seek' | 'hold' | 'down' | 'march' | 'claw';
export interface Guard {
  a: Actor; from: number; to: number; state: State; t: number;
  /** How sure he is that somebody is there: 0, and at EYES he screams. */
  doubt: number;
  /** Where he heard or saw something, and the lane he keeps to. */
  at: number; lane: number;
  /** He stands on this picture instead of walking on. */
  stands: boolean;
}
const LANES = [8, 14, 5, 17, 10, 19, 6, 13, 9] as const;

export class Night {
  guards: Guard[] = []; beams: Beam[] = []; fires: Fire[] = [];
  /** What the two of them crouch behind, and whether nobody can see them there. */
  cover: Cover | null = null; breath: number = PACE.breath;
  /** The march through the burning street: how long ago it began. How long she has been crying, and how often she has. */
  march = -1; cries = -1; cried = 0; hushed = false;
  /** He carries her, they are behind him, up to `edge`. */
  arms = false; loose = false; edge = -999; done = false; past = false;
  /** How often they were seen, held, and how often he fell. */
  seen = 0; grabs = 0; falls = 0; private pull = 0; private torn = 0; private grace = 0; private next = 0; private hot = 0; private push = 0;

  constructor(w: World, readonly part: number) {
    const from = NIGHT.from[part]; this.arms = part > 2; while (this.next < WAY.length && WAY[this.next].x < from) this.next++;
    if (!this.arms) WATCH.forEach(g => { if (g.to > from) this.watch(w.spawn(g.who, g.at, 9, g.face, 999), g.from, g.to); });
    this.fires.push(...FIRES.filter(f => f.x > from - 400)); if (part === 1 || !part) this.beams.push({ x: 1590, t: -1, wait: 52 }); if (this.arms) { this.edge = from - 330; this.past = true; }
    for (const t of WAY) if (t.x > from) { if (t.k === 'fire') this.fires.push({ x: t.x, z: t.z, shape: Math.round(t.x / 10) % 2 ? 'thatch' : 'ash' }); else if (t.k === 'beam' && t.near === undefined) this.beams.push({ x: t.x, t: 0, wait: 0 }); }
  }
  private watch(a: Actor, from: number, to: number, state: State = 'pace', lane = 9): Guard { const g: Guard = { a, from, to, state, t: 0, doubt: 0, at: a.x, lane, stands: false }; a.move = 'walk'; this.guards.push(g); return g; }
  /** Crouched behind something, and nobody can see them. */
  hidden(h: Actor) { return !!this.cover && STILL.has(h.move) && Math.abs(h.x - this.cover.x) < 26; }
  /** Is he in the light of this one? */
  lit(a: Actor, h: Actor) { const d = (h.x - a.x) * a.face; return d > -LIGHT.back && d < LIGHT.long && Math.abs(h.z - a.z) < LIGHT.wide; }
  /** Does somebody hold a light, or does he lie on the ground? */
  burns(g: Guard) { return g.state !== 'down' && g.state !== 'claw' && g.a.move === 'walk'; }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const h = w.hero; if (w.over) return; if (this.done) this.edge = Math.min(h.x - 64, this.edge + 1.1); if (this.grace > 0) this.grace--; if (this.hot > 0) this.hot--;
    for (const b of this.beams) if (b.t >= 0 && b.t < b.wait && ++b.t === b.wait) this.lands(w, b);
    const n = NIGHT.from.findIndex(x => x > h.x), here = Math.min(this.arms ? 4 : 2, (n < 0 ? NIGHT.from.length : n) - 1); if (here > w.wave && !this.done) w.wave = here;
    if (this.arms) this.chase(w, h); else this.quiet(w, h); if (w.scene || this.done) return; this.burnt(w, h);
  }
  /** Fire on the ground and beams across it. It hurts nobody much, but it costs time, and she cries out. */
  private burnt(w: World, h: Actor) {
    if (h.y > 11 || this.hot > 0 || h.move === 'seized' || h.move === 'stumble' || h.move === 'trip') return;
    const f = this.fires.find(q => Math.abs(q.x - h.x) < 27 && Math.abs(q.z - h.z) < 11), b = this.beams.find(q => q.t >= q.wait && Math.abs(across(q, h.z) - h.x) < 11); if (!f && !b) return;
    this.hot = 70; this.falls++; w.say({ k: 'spark', x: h.x, z: h.z, y: 14, dir: -h.face, kind: 'fire', big: true }); w.cue('pfire', h.x); w.shake(4); h.y = 0; h.vy = 0;
    if (this.arms) { w.set(h, 'stumble'); h.vx = b ? 2.6 : .8; } else { h.vx = -h.face * 4.4; w.set(h, 'trip'); this.noise(w, h.x, 240); }
  }
  private lands(w: World, b: Beam) {
    const h = w.hero; w.cue('pcrash', b.x); w.shake(8); w.flash(.25); for (let i = 0; i < 4; i++) w.say({ k: 'spark', x: across(b, i * 22), z: i * 22, y: 6, dir: i % 2 ? 1 : -1, kind: 'fire', big: true });
    if (!this.arms) this.noise(w, b.x, 420, true); if (Math.abs(across(b, h.z) - h.x) < 24 && h.y < 40 && !this.done) this.burnt(w, { ...h, x: across(b, h.z), y: 0 }), h.y = 0;
  }
  /** Something was heard: whoever is near enough looks that way. */
  noise(w: World, x: number, r: number, loud = false) {
    for (const g of this.guards) if (Math.abs(g.a.x - x) < r && /^(pace|look|seek)$/.test(g.state)) { this.to(g, loud ? 'look' : 'seek'); g.at = x; g.a.face = x > g.a.x ? 1 : -1; w.cue('pnotice', g.a.x); }
  }
  private to(g: Guard, s: State) { g.state = s; g.t = 0; }

  /* ---------- first they hide ---------- */
  private quiet(w: World, h: Actor) {
    const beam = this.beams.find(b => b.t === -1); if (beam && h.x > beam.x - 150 && !w.scene) { beam.t = 0; w.cue('pbeam', beam.x); }
    if (this.march < 0 && h.x > NIGHT.turn && !w.scene) { // here they come, all of them
      this.march = 0; const from = Math.max(h.x + 430, w.cam + 700); LANES.forEach((z, i) => this.watch(w.spawn((['fisher', 'whaler', 'fisher', 'jailer', 'bearer', 'fisher', 'whaler', 'fisher', 'jailer'] as const)[i], from + i * 44, z, -1, 999), 0, 0, 'march', z));
      w.cue('plamp', from - 60);
    }
    if (this.march >= 0 && !this.past) this.passing(w, h);
    if (this.past && !this.loose && h.x > NIGHT.fall && h.y <= 0 && !w.scene && h.move !== 'seized') { this.loose = true; this.guards = []; w.actors.forEach(a => { if (a !== h) a.gone = true; }); w.play(sheIsLight()); }
  }
  /** Those with the lanterns walk by, and out of fear she begins to cry, three times. */
  private passing(w: World, h: Actor) {
    const row = this.guards.filter(g => g.state === 'march'); if (!row.length && !this.guards.some(g => /^(spot|hunt|hold|down)$/.test(g.state) && g.lane !== 9)) { this.past = true; this.cries = -1; return; }
    const first = row[0]?.a.x ?? 9999; this.march++; if (this.march % 38 === 0) w.cue('plamp', row[this.march / 38 % Math.max(1, row.length) | 0]?.a.x ?? h.x, .9 + this.march % 5 * .04);
    if (this.cries < 0 && this.cried < 3 && this.hidden(h) && h.move === 'hide' && first < h.x + 150 - this.cried * 130) { this.cries = 0; this.cried++; w.say({ k: 'cue', name: 'sob', x: h.x, level: 1.1, pitch: 1.12 }); }
    if (this.cries >= 0 && ++this.cries > CRIES[w.hard]) { this.cries = -1; w.cue('palarm', h.x); w.shake(4); this.seen++; this.cover = null; for (const g of this.guards) { this.to(g, 'hunt'); g.a.face = h.x > g.a.x ? 1 : -1; } }
  }
  /** Out of the sea they come as well. There is nowhere left to go. */
  rise(w: World) { for (const [x, z, who] of [[96, 20, 'fisher'], [128, 54, 'whaler'], [70, 66, 'fisher'], [150, 34, 'jailer']] as const) { const g = this.watch(w.spawn(who, w.hero.x + x, z, -1, 999), 0, 0, 'hold', z); w.set(g.a, 'rise'); } }
  /** One tick of thought of one of them. */
  mind(w: World, a: Actor) {
    const g = this.guards.find(q => q.a === a), h = w.hero; if (!g) return; g.t++; g.stands = false; const gap = Math.abs(h.x - a.x), look = () => { a.face = h.x > a.x ? 1 : -1; };
    if (g.state === 'claw') { if (a.move === 'walk') { g.stands = true; look(); this.grab(w, g, h); } return; }
    if (g.state === 'down') { if (a.move === 'walk') { this.to(g, 'seek'); g.at = h.x; } return; }
    if (g.state === 'hold') { g.stands = true; look(); return; } if (a.move !== 'walk') return;
    if (/^(pace|look|seek|march)$/.test(g.state)) {
      const sees = this.lit(a, h) && !this.hidden(h) && h.move !== 'seized' && !w.scene;
      if (sees) { if (g.doubt === 0) w.cue('pnotice', a.x); g.doubt += gap < 84 || h.move === 'run' ? 2 : 1; g.at = h.x; g.stands = true; if (g.doubt >= EYES[w.hard]) { this.spot(w, g, h); return; } if (g.doubt > 4) return; } else g.doubt = Math.max(0, g.doubt - .4);
      if (!sees && g.doubt > 0 && g.state === 'pace') { g.stands = true; return; } // he holds his lantern still and listens
      if (h.move === 'run' && gap < 118 && (h.x - a.x) * a.face < 0 && g.state === 'pace') { this.to(g, 'look'); g.at = h.x; look(); w.cue('pnotice', a.x); }
    }
    const go = (v: number, z = g.lane) => { a.x += a.face * v; a.z += within(z - a.z, .7); };
    if (g.state === 'march') { a.face = -1; go(1.25); if (a.x < w.cam - 90) { a.gone = true; this.guards = this.guards.filter(q => q !== g); } }
    else if (g.state === 'pace') { if (g.from === g.to) { g.stands = true; return; } if (a.face < 0 ? a.x <= g.from : a.x >= g.to) { this.to(g, 'look'); g.at = a.x + a.face; w.cue('plamp', a.x); return; } go(.82); }
    else if (g.state === 'look') { g.stands = true; if (g.t > 84) { this.to(g, 'pace'); a.face = a.x >= g.to ? -1 : a.x <= g.from ? 1 : a.face; } }
    else if (g.state === 'seek') { const d = g.at - a.x; if (Math.abs(d) > 46 && g.t < 260) { a.face = d > 0 ? 1 : -1; go(1.15); } else this.to(g, 'look'); }
    else if (g.state === 'spot') { g.stands = true; look(); if (g.t > 30) this.to(g, 'hunt'); }
    else if (g.state === 'hunt') {
      if (gap > 380 || this.hidden(h) && gap > 104) { this.to(g, 'seek'); g.at = h.x - Math.sign(h.x - a.x) * 40; g.doubt = 0; return; }
      if (gap > 9) look(); if (this.grab(w, g, h)) return; if (gap > 12) go(1.78, h.z); else a.z += within(h.z - a.z, 1.4);
    }
  }
  /** He has seen them, and everybody near him hears it. */
  private spot(w: World, g: Guard, h: Actor) { this.seen++; this.to(g, 'spot'); g.doubt = 0; w.cue('palarm', g.a.x); w.shake(3); for (const o of this.guards) if (o !== g && Math.abs(o.a.x - g.a.x) < 380 && /^(pace|look|seek|march)$/.test(o.state)) { this.to(o, o.state === 'march' ? 'hunt' : 'seek'); o.at = h.x; } }
  private grab(w: World, g: Guard, h: Actor): boolean {
    const a = g.a; if (Math.abs(h.x - a.x) > 20 || Math.abs(h.z - a.z) > 13 || h.y > 14 || w.scene || this.grace > 0 || this.done) return false;
    if (this.arms) { if (h.move === 'stumble' || this.hot > 0) return false; this.hot = 70; this.falls++; w.cue('hcatch', h.x); w.shake(5); w.kick(h.face, 2.6); w.set(h, 'stumble'); return true; }
    if (h.move === 'seized') { if (g.state !== 'hold') { this.to(g, 'hold'); this.torn -= 26; } return true; }
    this.to(g, 'hold'); this.pull = 0; this.torn = TORN; this.grabs++; this.cries = -1; h.vx = 0; h.y = 0; h.vy = 0; w.say({ k: 'quiet' }); w.cue('hcatch', h.x); w.shake(6); w.kick(g.a.x > h.x ? -1 : 1, 3); w.set(h, 'seized'); return true;
  }
  /** They hold her arm, and he tears her loose, or he doesn't. */
  private struggle(w: World, h: Actor, press: boolean) {
    const need = HOLD[w.hard] + Math.min(3, this.grabs - 1) + this.guards.filter(g => g.state === 'hold').length - 1;
    if (press) { this.pull++; w.shake(2); w.cue('cloth', h.x, 1.1); }
    if (this.pull >= need) { this.grace = 70; this.breath = PACE.breath; w.set(h, 'shove'); for (const g of this.guards) if (g.state === 'hold') this.fell(w, g, h); return; }
    if (--this.torn <= 0) this.lose(w);
  }
  /** How much of his strength he has already put into it, for the sign over his head. */
  get tug() { return this.pull; }
  /** Thrown on his back by a man who has no weapon. He'll get up again. */
  private fell(w: World, g: Guard, h: Actor) { const a = g.a, d = a.x >= h.x ? 1 : -1; this.to(g, 'down'); a.face = -d as 1 | -1; a.y = .1; a.vy = 2.4; a.vx = d * 2.7; a.move = ''; w.set(a, 'thrown'); w.say({ k: 'spark', x: a.x, z: a.z, y: 30, dir: d, kind: 'water', big: true }); }
  private lose(w: World) { const h = w.hero; w.over = true; h.y = 0; h.vx = 0; w.say({ k: 'quiet' }); w.set(h, 'empty'); w.cue('palarm', h.x); w.say({ k: 'lost' }); }

  /* ---------- then he carries her and runs ---------- */
  private chase(w: World, h: Actor) {
    if (this.done) return; if (!this.loose) { if (!w.scene) this.loose = true; return; }
    if (h.x > NIGHT.shore - 90 && h.y <= 0 && h.move !== 'stumble') { this.done = true; w.play(noBoat()); return; }
    for (; this.next < WAY.length; this.next++) {
      const t = WAY[this.next], near = t.k === 'claw' ? 250 : t.k === 'beam' ? t.near ?? 0 : 0; if (h.x < t.x - near) break;
      if (t.k === 'claw') { const a = w.spawn(t.who ?? 'fisher', t.x, t.z, -1, 999), g = this.watch(a, t.x, t.x, 'claw', t.z); g.lane = t.z; w.set(a, 'rise'); } else if (t.k === 'beam' && t.near) { this.beams.push({ x: t.x, t: 0, wait: t.wait! }); w.cue('pbeam', t.x); }
    }
    const far = h.x - this.edge, v = far > FAR ? 4.3 : far > NEAR ? 2.42 : Math.min(2.42, 1.5 * LEVELS[w.hard].chase + far / NEAR * .84), was = Math.floor(this.edge / 74); this.edge = Math.min(NIGHT.shore - 220, this.edge + v);
    if (Math.floor(this.edge / 74) !== was) { w.cue(was % 5 === 0 ? 'palarm' : was % 2 ? 'fgrowl' : 'plamp', this.edge - 20, .9 + was % 4 * .06); } if (far < 20) { this.lose(w); return; }
    this.guards = this.guards.filter(g => { if (g.a.x > this.edge - 60) return true; g.a.gone = true; return false; }); this.beams = this.beams.filter(b => b.x > this.edge - 500); this.fires = this.fires.filter(f => f.x > this.edge - 500);
  }
  /** The house has come down and all of them have turned round. */
  gather(w: World) { this.arms = this.loose = this.past = true; this.edge = w.hero.x - 330; w.wave = Math.max(w.wave, 3); }

  /* ---------- what he can do ---------- */
  lead(w: World, a: Actor, p: Pad) {
    if (w.scene) { const on = Math.abs(p.x) > .1; if (/^(idle|walk|held|carry)$/.test(a.move) || !a.move) { w.set(a, this.arms ? on ? 'carry' : 'held' : on ? 'walk' : 'idle'); if (on) { a.face = p.x > 0 ? 1 : -1; a.x += a.face * (this.arms ? 1.9 : 1.1); } } return; }
    if (a.move === 'seized') { this.struggle(w, a, w.take('attack') || w.take('jump') || w.take('guard')); return; }
    const len = Math.hypot(p.x, p.z), dx = len > 1 ? p.x / len : p.x, dz = len > 1 ? p.z / len : p.z, go = len > .2;
    if (a.y > 0) { a.vx += (dx * (this.arms ? 2.5 : 1.9) - a.vx) * .1; a.z += dz * .9; return; }
    if (this.cries >= 0 && w.take('attack')) { const first = !this.hushed; this.cries = -1; this.hushed = true; w.say({ k: 'quiet' }); w.set(a, 'hush'); if (first) w.voice('papa_hush'); return; }
    if (FIXED.has(a.move)) return; this.breath = Math.min(PACE.breath, this.breath + (a.move === 'run' ? 0 : a.move === 'hide' ? 1.2 : .55));
    const face = () => { if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; };
    if (w.take('jump')) { face(); this.push = a.vx = this.arms ? dx * 2.5 : dx * 1.9; this.cover = null; w.set(a, 'lift'); return; }
    if (this.arms) { if (go) { face(); w.set(a, 'carry'); a.x += dx * (dx < 0 ? 1.4 : PACE.carry); a.z += dz * 1.55; } else w.set(a, 'held'); return; }
    if (w.take('attack')) { face(); this.cover = null; w.set(a, 'shove'); this.noise(w, a.x, 200); for (const g of this.guards) { const d = (g.a.x - a.x) * a.face; if (d > -12 && d < 44 && Math.abs(g.a.z - a.z) < 20 && g.state !== 'down') this.fell(w, g, a); } return; }
    if (p.guard && !go) {
      const c = this.cover ?? COVERS.find(q => Math.abs(q.x - a.x) < 54 && Math.abs(q.z + 13 - a.z) < 34) ?? null; this.cover = c; w.set(a, 'hide');
      if (c) { a.x += within(c.x - a.x, 2.1); a.z += within(c.z + 13 - a.z, 1.4); } return;
    }
    this.cover = null; if (!go) { w.set(a, 'idle'); return; } face();
    if (p.guard && this.breath > 0) { // hand in hand, and she has short legs
      const was = this.breath; this.breath--; if (was > 44 && this.breath <= 44) w.cue('ppant', a.x); if (this.breath <= 0) { this.breath = 60; w.set(a, 'trip'); a.vx = a.face * 1.6; this.noise(w, a.x, 210); return; }
      w.set(a, 'run'); a.x += dx * PACE.run; a.z += dz * 1.4; return;
    }
    w.set(a, 'walk'); a.x += dx * PACE.walk; a.z += dz * .95;
  }
  /** What comes after a move that has run its course. */
  after(w: World, a: Actor) {
    if (a === w.hero) { if (a.move === 'lift') { w.set(a, 'rise'); a.vx = this.push; a.vy = 5.5; a.y = .1; w.cue('jump', a.x); return; } w.set(a, this.arms ? 'held' : 'idle'); return; }
    if (a.move === 'dying') { a.gone = true; return; } w.set(a, 'walk');
  }
  /** Which of them stand still, and those he threw down stay there for a while. */
  waits(w: World, a: Actor) { const g = this.guards.find(q => q.a === a); return !!g && (g.stands && a.move === 'walk' && (a.step === 1 || a.step === 4) || g.state === 'down' && a.move === 'floor' && !a.step && g.t < LIES[w.hard]); }
  /** What has to be in the picture: more of what lies ahead than of what is behind him. When they are after him, them too. */
  eye(w: World) { const h = w.hero; return Math.max(0, Math.min(NIGHT.wide - 640, h.x - (this.arms ? this.done ? 330 : 240 : 300 - w.way * 30))); }
}
/** For the tests and the odds: how many ticks he may stand in a light, and how many she may cry. */
export const patience = (hard: Hard) => ({ eyes: EYES[hard], cries: CRIES[hard], hold: HOLD[hard] });
