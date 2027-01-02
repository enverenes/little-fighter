// The sea has frozen. Everything is white here, and nobody who has stood still has ever moved again.
// Whoever stands gets cold. Where the wind has swept the snow away the ice is thin: it holds him and the boy, but nobody who weighs more, and no blow from above. Further out the snow hides it, and only the boy's feet know where it holds.
// What it looks like is in floe.ts.
import { LEVELS } from './hard';
import type { Lad } from './lad';
import type { Small, Who } from './moves';
import type { Plan, Stretch } from './stretch';
import type { Actor, Pad, World } from './world';

/** One field of the ice, and how many of them lie beside and behind each other. */
export const FIELD = { w: 48, d: 74 / 3, cols: 70, rows: 3 } as const;
/** Where it is thin and can be seen: from which field to which, at the back, in the middle and in front. */
const THIN = [[[18, 23], [16, 24], [17, 23]], [[31, 41], [30, 42], [31, 42]]] as const;
/** Where snow lies over it: fields, then rows. Each of them goes all at once. */
export const HIDDEN = [[49, 51, 1, 2], [54, 56, 0, 1], [59, 61, 1, 2], [64, 65, 0, 1]] as const;
/** The boy's way across. */
export const TRAIL = [[2262, 40], [2334, 11], [2506, 11], [2584, 63], [2746, 63], [2824, 11], [2986, 11], [3064, 63], [3176, 63], [3232, 25]] as const;
/** From where on he goes ahead, how far, where the last of them stands, and how near the father comes to him. */
export const LAST = { lead: 2236, ahead: 128, x: 3264, z: 22, stops: 3204, watch: 3040 } as const;
/** How cold he gets: after so many ticks on one spot it begins. What it takes and gives a tick, how much of it always stays out here, and what it does to him in the end. */
export const COLD = { after: 34, stands: .36, wet: .07, moves: .13, works: .3, fire: 1.2, least: 14, weak: 55, every: 44, dmg: 3, leaves: 14 } as const;
/** From a crack that can't be stopped any more to the water. How long the hole stays open, and how long a crack takes to heal. */
export const GIVES = 46, OPEN = 430, HEALS = 900;
/** Under the ice: so long until he comes up, and what it costs him. */
export const DIP = { hit: 14, up: 62, dmg: 9, cold: 36, wet: 420 } as const;
/** Where boats froze in with a fire basket on board. The one he comes back to burns. */
export const BOATS = [[330, 5], [1392, 5], [2092, 5]] as const;
/** The end: how fast the ice climbs up on him, from when on he can fight it, how little it helps alone and how much when somebody pulls at him, how often it takes, and when the boy has seen it. */
export const RIME = { grow: 1 / 240, begins: 60, sign: .3, alone: .03, both: .12, pulls: 7, comes: 170 } as const;
/** The wind out of the storm: from where to where it reaches them, how long it holds its breath, how long it is to be heard before it is there, how long it lasts, what it takes a tick, how hard it pushes, and how near one has to stand behind somebody. */
export const GUST = { at: [[420, 770], [2190, 3050]], first: 70, rests: 330, heard: 64, lasts: 190, cold: .46, pushes: 1.25, lee: 34, deep: 17 } as const;
/** How much harder all of this is where he wanted it to be: how fast the cold bites, how short the wind rests, and how early the last one hears them. */
const BITES = [1, 1.35, 1.8] as const, RESTS = [1, .78, .56] as const, NEARS = [56, 84, 104] as const;
/** The last one doesn't stop after one rush: so many in a row on each level, while the ice goes down behind him. */
export const RUSHES = [1, 2, 3] as const;
/** The two who hold hands. The boy stands there for a moment. */
const PAIR = { x: 1322, from: 1216, to: 1400, long: 150 } as const;
/** Who is too heavy. */
const HEAVY: ReadonlySet<string> = new Set(['bearer', 'husk', 'jailer', 'warden', 'stoker']);
const FEET = /^(walk|run|idle|stand|guard|hold|charge|haul)$/, CALM = /^(idle|walk|run|land|guard|hold)$/, FALLS = /^(slam|crash|quake)$/;

export interface Field { s: 0 | 1 | 2 | 3 | 4; t: number; hid: number }
/** Somebody who has stopped. `wakes`: in which fight he moves again, and never if there is none. `t`: ticks since it began to crack. `low`: how deep he stands in the ice. */
export interface Still { who: Who; pic?: string; x: number; z: number; face: 1 | -1; wakes?: number; low?: number; t: number; gone?: boolean }
const STILL: readonly Omit<Still, 't'>[] = [
  { who: 'dad', pic: 'dw8', x: 196, z: 3, face: 1 }, { who: 'wife', pic: 'wb1', x: 478, z: 9, face: 1 }, { who: 'searcher', pic: 'xs1', x: 604, z: 2, face: 1 },
  { who: 'fisher', x: 706, z: 20, face: 1, wakes: 0 }, { who: 'fisher', x: 1012, z: 3, face: 1 }, { who: 'fisher', x: 1176, z: 56, face: -1, wakes: 0 }, { who: 'whaler', x: 1204, z: 14, face: -1, wakes: 0 },
  { who: 'pair', pic: 'pi0', x: 1322, z: 7, face: 1 },
  { who: 'fisher', x: 1420, z: 58, face: 1, wakes: 1 }, { who: 'whaler', x: 1716, z: 2, face: 1 }, { who: 'bearer', x: 1872, z: 34, face: -1, wakes: 1 }, { who: 'fisher', x: 1916, z: 62, face: -1, wakes: 1 },
  { who: 'bearer', x: 1560, z: 12, face: 1, wakes: 2 }, { who: 'bearer', x: 2050, z: 48, face: -1, wakes: 2 }, { who: 'whaler', x: 2076, z: 18, face: -1, wakes: 2 }, { who: 'wife', pic: 'wa4', x: 2176, z: 6, face: -1 },
  { who: 'dad', pic: 'dw6', x: 2424, z: 48, face: 1, low: 26 }, { who: 'husk', x: 2316, z: 24, face: 1 }, { who: 'bearer', x: 2546, z: 36, face: 1, wakes: 3 }, { who: 'searcher', pic: 'xs2', x: 2664, z: 14, face: 1, low: 34 }, { who: 'fisher', x: 2790, z: 36, face: 1 }, { who: 'wife', pic: 'wb3', x: 2900, z: 44, face: 1, low: 22 }, { who: 'whaler', x: 3032, z: 34, face: 1 }, { who: 'wife', pic: 'wa4', x: 3118, z: 18, face: -1, low: 20 },
];

export const FROST: Plan = {
  wide: 3360, starts: [60, 1296, 1440, 2170], mood: 'hope', rage: 30, boy: true, art: ['frost-way'], line: 226, air: ['#cfe0ec', .1], back: ['#eaf6ff', .5, 'top'], wet: .12, echo: .07, beds: { wind: .7 },
  waves: [{ at: 900, foes: [[-234, 20, 74, 'fisher'], [236, 56, 96, 'fisher'], [264, 14, 230, 'whaler']] }, { at: 1660, foes: [[172, 34, 80, 'bearer'], [-280, 58, 170, 'fisher'], [216, 62, 260, 'fisher'], [-296, 20, 460, 'fisher'], [300, 14, 620, 'whaler']] }, { at: 1790, foes: [[-270, 12, 76, 'bearer'], [220, 48, 210, 'bearer'], [246, 18, 330, 'whaler'], [-300, 60, 470, 'fisher'], [304, 66, 640, 'fisher']] }],
  far: [['creak', .7], ['wail', .4], ['glass', .2], ['thunder', .16]], lamps: [], thumb: { pan: -520, put: [['boy', 'ba0', 262, 292, 1], ['hero', 'Su55', 214, 304, 1]] }, parts: 4, begins: (w, part) => new Frost(w, part),
};

export class Frost implements Stretch {
  readonly fields: Field[] = Array.from({ length: FIELD.cols * FIELD.rows }, () => ({ s: 0, t: 0, hid: -1 })); private readonly thins = new Uint8Array(FIELD.cols * FIELD.rows);
  readonly still: Still[]; readonly fires = BOATS.map(([x, z]) => ({ x, z, t: -1 }));
  /** Each hidden place: ticks since somebody stepped on it. */
  readonly gives = HIDDEN.map(() => -1);
  cold: number = COLD.least; stood = 0; wet = 0;
  /** He is under the ice: since when, where, and where he comes out. */
  dip: { t: number; x: number; z: number; to: number; at: number; hp: number } | null = null;
  /** Who has gone down, and what is left to be seen of it. */
  sunk: { who: Who; face: 1 | -1; pic: string; x: number; z: number; t: number }[] = [];
  /** Where the boy has set his feet. */
  prints: { x: number; z: number }[] = [];
  /** The boy and the last of them: 0 on his way, 1 he stands before him, 2 it lies in the open hand, 3 he goes on, 4 he has come back. */
  bids = 0; private bt = 0; private leg = 0; private warned = 0;
  /** The ice on himself: how far up, how often he has pulled, and since when. */
  rime: { t: number; k: number; n: number; hit: number } | null = null; free = 0; drowned = 0;
  /** The last one of those who can still move is after them. */
  late = false; /** How often he has come on again. */ rushes = 0; /** For so many ticks he couldn't get any colder. */ numb = 0; private pressed = false;
  /** Ticks since the wind could first be heard, and how long it still rests. */
  gust = -1; private rests: number = GUST.first; private stays = 0; private blew = false; private second = false;
  private readonly feet = new Map<number, { i: number; t: number }>(); private readonly was = new Map<number, [number, number]>(); private at = { x: 0, z: 0 };

  constructor(w: World, readonly part: number) {
    for (const lake of THIN) for (const [r, [a, b]] of lake.entries()) for (let c = a; c <= b; c++) this.thins[r * FIELD.cols + c] = 1;
    for (const [n, [a, b, r0, r1]] of HIDDEN.entries()) for (let r = r0; r <= r1; r++) for (let c = a; c <= b; c++) { const i = r * FIELD.cols + c; this.thins[i] = 1; this.fields[i].hid = n; }
    this.still = STILL.map(s => ({ ...s, t: -1, gone: s.wakes !== undefined && s.wakes < part })); if (part) for (const f of this.fires) if (f.x < w.hero?.x || f.x < FROST.starts[part] + 120) f.t = 400; if (part >= 3) w.wave = 3;
  }

  /* ---------- the ice ---------- */
  index(x: number, z: number) { const c = Math.floor(x / FIELD.w), r = Math.max(0, Math.min(2, Math.floor(z / FIELD.d))); return c < 0 || c >= FIELD.cols ? -1 : r * FIELD.cols + c; }
  isThin(i: number) { return i >= 0 && this.thins[i] === 1; }
  /** Bare ice is a mirror, snow gives nothing back. */
  sheen(x: number, z: number) { const i = this.index(x, z); return this.isThin(i) && this.fields[i].hid < 0 ? .4 : 0; }
  /** Water under these feet? */
  open(x: number, z: number) { const i = this.index(x, z); return i >= 0 && this.fields[i].s === 4; }
  /** So many cracks more. The third one can't be stopped. */
  strain(w: World, i: number, n = 1) {
    if (!this.isThin(i)) return; const f = this.fields[i]; if (f.s >= 3) return; const x = (i % FIELD.cols + .5) * FIELD.w; if (f.hid >= 0) { this.steps(w, f.hid); return; }
    f.s = Math.min(3, f.s + n) as Field['s']; f.t = 0; w.cue('rcrack', x, f.s > 2 ? 1.05 : 1.5 - f.s * .12, f.s > 2 ? 1.6 : 2.2); if (f.s > 1) w.cue('glass', x, .55, 1.3); if (f.s === 3) this.calls(w); w.shake(f.s); w.say({ k: 'own', what: 'crack', x, z: (Math.floor(i / FIELD.cols) + .5) * FIELD.d, y: 0, n: f.s });
  }
  /** Somebody stands where he shouldn't. All of it is going to go. */
  private steps(w: World, n: number) { if (this.gives[n] >= 0) return; this.gives[n] = 0; const [a, b] = HIDDEN[n], x = (a + b + 1) / 2 * FIELD.w; w.cue('rcrack', x, 1, 2); w.cue('glass', x, .5, 1.4); w.shake(4); this.calls(w); for (const f of this.fields) if (f.hid === n) { f.s = 3; f.t = 0; } w.say({ k: 'own', what: 'crack', x, z: 37, y: 0, n: 3 }); }
  /** He whistles before it breaks. */
  private calls(w: World) { const l = w.lad; if (!l || l.away || this.warned > 0 || this.rime) return; this.warned = 150; if (l.a.move !== 'whistle' && !l.told) w.set(l.a, 'whistle'); }
  private breaks(w: World) {
    for (const [i, f] of this.fields.entries()) {
      if (!f.s) continue; f.t++; const c = i % FIELD.cols, r = Math.floor(i / FIELD.cols), x = (c + .5) * FIELD.w;
      if (f.s === 3 && f.t >= GIVES) { f.s = 4; f.t = 0; w.cue('rbreak', x, 1.5); w.cue('seaplunge', x, 1.3); w.shake(6); w.say({ k: 'own', what: 'breaks', x, z: (r + .5) * FIELD.d, y: 0, n: 1 }); if (f.hid < 0) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (r + dr) * FIELD.cols + c + dc, o = this.fields[j]; if (r + dr >= 0 && r + dr < 3 && this.isThin(j) && o.s < 2) { o.s++; o.t = 0; } } }
      else if (f.s === 4 && f.t >= OPEN) { f.s = f.hid >= 0 ? 0 : 1; f.t = 0; if (f.hid >= 0) this.gives[f.hid] = -1; }
      else if (f.s < 3 && f.t >= HEALS) { f.s--; f.t = 0; }
    }
  }
  /** What everybody weighs. */
  private weighs(w: World) {
    for (const a of w.actors) {
      if (a.y > 0 || a.hp <= 0 || a.gone) continue; const i = this.index(a.x, a.z), hero = a === w.hero, s = w.now(a);
      if (this.isThin(i) && this.fields[i].hid >= 0 && !(hero && this.dip) && a.who !== 'shrike') this.steps(w, this.fields[i].hid);
      if (hero) { if (FALLS.test(a.move) && s.hit && a.t === 0 && !a.freeze) this.strain(w, this.index(a.x + a.face * 30, a.z)); continue; }
      if (/^(floor)$/.test(a.move) && a.step === 0 && a.t === 0) this.strain(w, i); if (!HEAVY.has(a.who) || !FEET.test(a.move) && !s.hit) continue;
      const f = this.feet.get(a.id); if (!f || f.i !== i) { this.feet.set(a.id, { i, t: 0 }); if (!this.late) this.strain(w, i); else if (f && i >= 0) this.sinks(w, i); } else if (++f.t % 58 === 0) this.strain(w, i);
      if (s.hit && a.t === 0) this.strain(w, this.index(a.x + a.face * 34, a.z));
    }
  }
  /** So far out not even the good ice holds one of them. It breaks behind him, step by step, until it is faster than he is. Never all the way across: somebody has to be able to go on. */
  private sinks(w: World, i: number) { const f = this.fields[i]; if (f.hid >= 0) { this.steps(w, f.hid); return; } const c = i % FIELD.cols; let holds = 0; for (let r = 0; r < FIELD.rows; r++) { const o = this.fields[r * FIELD.cols + c]; if (o !== f && o.s < 3 && o.hid < 0) holds++; } if (!holds) return; this.thins[i] = 1; if (f.s < 3) { f.s = 3; f.t = 0; w.cue('rcrack', (i % FIELD.cols + .5) * FIELD.w, .9, 1.6); w.shake(3); } }

  /** Nobody walks into the water by himself. Whoever is thrown does, and whoever stands there when it opens. */
  holds(w: World, a: Actor) {
    if (a === w.hero && !this.free && a.x > LAST.stops) { a.x = LAST.stops; a.vx = Math.min(0, a.vx); }
    const [x, z] = this.was.get(a.id) ?? [a.x, a.z]; if (a.y <= 0 && a.hp > 0 && FEET.test(a.move) && this.open(a.x, a.z) && !this.open(x, z)) { if (!this.open(x, a.z)) a.x = x; else if (!this.open(a.x, z)) a.z = z; else { a.x = x; a.z = z; } if (a !== w.hero) a.z = Math.max(0, Math.min(74, a.z + (Math.round(a.id) % 2 ? .8 : -.8))); if (this.open(a.x, a.z)) { a.x = x; a.z = z; } }
    this.was.set(a.id, [a.x, a.z]);
  }
  private falls(w: World) {
    for (const a of w.actors) if (a !== w.hero && !a.gone && a.y <= 0 && a.move !== 'rise' && a.who !== 'shrike' && this.open(a.x, a.z)) { this.sunk.push({ who: a.who, face: a.face, pic: w.now(a).pic, x: a.x, z: a.z, t: 0 }); a.gone = true; a.hp = 0; this.drowned++; w.rage = Math.min(100, w.rage + (HEAVY.has(a.who) ? 16 : 6)); w.cue('seaplunge', a.x); w.cue(HEAVY.has(a.who) ? 'thunder' : 'gurgle', a.x, HEAVY.has(a.who) ? 1.6 : .9); w.shake(HEAVY.has(a.who) ? 9 : 4); w.say({ k: 'own', what: 'splash', x: a.x, z: a.z, y: 0, n: HEAVY.has(a.who) ? 3 : 2 }); }
    for (const s of this.sunk) { s.t++; if (s.t === 70) w.cue('gurgle', s.x, .8); } this.sunk = this.sunk.filter(s => s.t < 200);
    const h = w.hero; if (!this.dip && h.hp > 0 && h.y <= 0 && !w.great && !w.scene && this.open(h.x, h.z)) this.under(w, h);
  }
  /** He goes in, it is dark and loud, and he comes out where it holds. */
  private under(w: World, h: Actor) {
    let to = h.x, at = h.z; const good = (x: number, z: number) => { const i = this.index(x, z); return x > 24 && x < FROST.wide - 40 && i >= 0 && this.fields[i].s < 3 && !(this.fields[i].hid >= 0); };
    const ahead = (z: number) => { let n = 0; for (let k = 0; k < 5; k++) if (good(h.x + 24 + k * FIELD.w, z)) n++; return n; }, rows = [h.z, 12, 37, 62]; if (!w.locked) rows.sort((p, q) => ahead(q) - ahead(p)); // on the way he comes out where it goes on
    out: for (let d = 1; d < 20; d++) for (const s of [h.face, -h.face]) for (const r of rows) if (good(h.x + s * d * 24, r)) { to = h.x + s * (d * 24 + 8); at = r; break out; }
    this.dip = { t: 0, x: h.x, z: h.z, to: good(to, at) ? to : h.x + h.face * (Math.abs(to - h.x)), at, hp: h.hp }; h.vx = h.vy = 0; h.freeze = 0; h.move = ''; w.set(h, 'thrown'); w.cue('seaplunge', h.x, .9); w.shake(8); w.say({ k: 'own', what: 'splash', x: h.x, z: h.z, y: 0, n: 3 });
  }
  private dives(w: World, d: NonNullable<Frost['dip']>) {
    const h = w.hero; d.t++; h.vx = h.vy = 0; h.flash = 0; h.freeze = 0; h.y = -260; h.x = d.x; h.z = d.z; if (h.move !== 'thrown') { h.move = ''; w.set(h, 'thrown'); } h.t = 0; h.step = 0;
    if (d.t === DIP.hit) { d.hp -= DIP.dmg * LEVELS[w.hard].wound; this.cold = Math.min(96, this.cold + DIP.cold); this.wet = DIP.wet; w.cue('seachoke', d.x); } h.hp = d.hp;
    if (d.hp <= 0) { if (d.t === DIP.up) { w.over = true; w.say({ k: 'lost' }); } return; } if (d.t === DIP.up - 22) { w.cue('ghands', d.x, 1.5); w.say({ k: 'own', what: 'under', x: d.to, z: d.at, y: 0, n: 1 }); }
    if (d.t < DIP.up) return; h.x = d.to; h.z = d.at; h.y = 0; h.move = ''; w.set(h, 'floor'); this.was.set(h.id, [h.x, h.z]); this.dip = null; w.cue('seagasp', h.x); w.say({ k: 'own', what: 'climbs', x: h.x, z: h.z, y: 0, n: 2 });
  }

  /* ---------- the cold ---------- */
  /** How near he is to a fire, 0 to 1. */
  warm(x: number, z = 20) { let k = 0; for (const f of this.fires) if (f.t > 20) k = Math.max(k, 1 - Math.hypot(f.x - x, (f.z - z) * .6) / 96); return Math.max(0, k); }
  /** Does somebody stand between him and the storm? */
  lee(x: number, z: number) { return this.still.find(s => !s.gone && s.t < 0 && s.x - x > -8 && s.x - x < GUST.lee && Math.abs(s.z - z) < GUST.deep); }
  /** How hard it blows, 0 to 1. */
  get blast() { const t = this.gust - GUST.heard; return this.gust < 0 || t < 0 ? 0 : Math.max(0, Math.min(1, t / 16, (GUST.lasts - t) / 34)); }
  private blows(w: World) {
    const h = w.hero; if (this.gust < 0) { if (GUST.at.some(([a, b]) => h.x > a && h.x < b) && !w.locked && !this.dip && !w.scene && this.bids < 1 && --this.rests <= 0 || this.squall(w)) { this.gust = 0; w.cue('wail', h.x + 240, .8, 2.4); w.cue('creak', h.x + 160, 1.2, 1.3); } return; }
    this.gust++; if (this.gust === GUST.heard - 6) w.cue('waim', h.x + 200, .55, 2); if (this.gust > GUST.heard + GUST.lasts) { this.gust = -1; this.rests = GUST.rests * RESTS[w.hard]; return; } const k = this.blast; if (!k || this.dip || h.hp <= 0) return;
    if (!this.lee(h.x, h.z)) { this.cold = Math.min(100, this.cold + GUST.cold * k * BITES[w.hard]); if (h.move !== 'roll') h.x = Math.max(24, h.x - GUST.pushes * k); } for (const a of w.foes()) if (!HEAVY.has(a.who)) a.x -= k * .6;
  }
  /** Once it comes in the middle of the second fight. */
  private squall(w: World) { if (this.blew || !w.hard || !w.locked || w.wave !== 2 || this.dip || w.foes().length < 3) return false; return this.blew = true; }
  private freezes(w: World) {
    const h = w.hero, moved = Math.hypot(h.x - this.at.x, h.z - this.at.z) > .2; this.at = { x: h.x, z: h.z }; if (this.wet > 0) this.wet--; this.stood = moved || !CALM.test(h.move) ? 0 : this.stood + 1; if (this.dip || h.hp <= 0 || w.scene) return;
    const near = this.warm(h.x, h.z); let d = near > .08 ? -COLD.fire * Math.min(1, near * 1.8) : this.gust >= 0 && this.lee(h.x, h.z) ? -COLD.moves : this.stood > COLD.after ? COLD.stands : !CALM.test(h.move) ? -COLD.works : this.wet > 0 ? COLD.wet : -COLD.moves; if (near > .08) this.wet = 0;
    if (d > 0) d *= BITES[w.hard]; if (d < 0 && near <= .08 && this.cold < COLD.least) d = .05; this.cold = Math.max(near > .08 ? 0 : Math.min(this.cold, COLD.least), Math.min(100, this.cold + d)); if (this.cold > COLD.weak) w.rage = Math.max(0, w.rage - .07);
    if (this.cold < 100) this.numb = 0; else if (++this.numb % COLD.every === 0) { w.cue('tshiver', h.x, .8); if (h.hp > COLD.leaves) { h.hp = Math.max(COLD.leaves, h.hp - COLD.dmg * LEVELS[w.hard].wound); w.say({ k: 'own', what: 'bites', x: h.x, z: h.z, y: 30, n: 1 }); } }
  }
  /** A blow of his next to it, and the flint in the basket does the rest. */
  private lights(w: World) {
    const h = w.hero, s = w.now(h); for (const f of this.fires) { if (f.t >= 0) { f.t++; continue; } if (s.hit && Math.abs(h.x - f.x) < 62 && h.z < 34 && h.y < 30) { f.t = 0; w.cue('clack', f.x, 1.4); w.cue('pfire', f.x); w.shake(2); w.say({ k: 'own', what: 'fire', x: f.x, z: f.z, y: 14, n: 1 }); } }
  }

  /* ---------- those who stopped ---------- */
  /** First it cracks on them, and only then they move. */
  private wakes(w: World) {
    if (w.hard === 2 && !this.second && w.locked && w.wave === 1 && w.foes().length > 0 && w.foes().length < 4 && this.still.every(s => s.wakes !== 1 || s.gone)) { this.second = true; w.cue('creak', w.hero.x + 200, .7); w.drown(w.hero.x + 230, 34, undefined, 'bearer'); }
    for (const s of this.still) {
      if (s.gone || s.wakes === undefined) continue;
      if (s.wakes === 3) { if (s.t < 0 && w.wave >= 2 && !w.locked && w.hero.x > s.x - NEARS[w.hard] && !this.dip) s.t = 0; if (s.t >= 64 && (w.hero.x > s.x + 22 || s.t > 150)) { s.gone = this.late = true; w.drown(s.x, s.z, 60, 'bearer'); } }
      else if (s.t < 0 && w.locked && w.wave === s.wakes) s.t = 0;
      if (s.t < 0) continue; s.t++; if (s.t % 24 === 10) { w.cue(s.t > 40 ? 'glass' : 'creak', s.x, 1.5 + s.t % 5 * .1); w.say({ k: 'own', what: 'dust', x: s.x, z: s.z, y: 40, n: 3 }); }
    }
  }
  /** He was standing here all the time. */
  enters(w: World, a: Actor) {
    if (this.late) { const s = this.still.find(q => q.wakes === 3)!; this.out(w, a, s); a.face = w.hero.x > a.x ? 1 : -1; a.freeze = 0; a.move = ''; w.set(a, 'charge'); return; } let best: Still | null = null; for (const s of this.still) if (!s.gone && s.wakes === w.wave && s.who === a.who && (!best || Math.abs(s.x - a.x) < Math.abs(best.x - a.x))) best = s; if (best) { best.gone = true; this.out(w, a, best); }
  }
  private out(w: World, a: Actor, s: Still) { a.x = s.x; a.z = s.z; a.y = 0; a.face = s.face; a.wait = 24; a.move = ''; w.set(a, 'walk'); a.freeze = 24; this.was.set(a.id, [a.x, a.z]); w.cue('glass', s.x, .8); w.cue('shellbreak', s.x, 1.2); w.shake(4); w.say({ k: 'own', what: 'out', x: s.x, z: s.z, y: 30, n: HEAVY.has(a.who) ? 3 : 2 }); }

  /** The last one, once he runs, runs on. He turns a little towards him at the start of every rush and then no more. */
  mind(w: World, a: Actor) {
    if (!this.late || a.who !== 'bearer' || a.hp <= 0 || a.move !== 'charge') return false; const h = w.hero; if (!this.rushes) this.rushes = 1; if (!a.step) a.face = h.x > a.x ? 1 : -1;
    if (a.step === 13 && this.rushes < RUSHES[w.hard] && h.hp > 0 && !this.dip && h.x > a.x + 14) { this.rushes++; a.move = ''; w.set(a, 'charge'); a.step = 1; a.t = 0; w.cue('dcharge', a.x, 1.1); w.shake(3); }
    if (this.rushes > 1 && a.step >= 1 && a.step < 5) a.z += Math.max(-.7, Math.min(.7, h.z - a.z)); return a.step > 0;
  }

  /* ---------- the boy ---------- */
  boy(w: World, l: Lad): boolean {
    const a = l.a, h = w.hero; if (this.warned > 0) this.warned--; if (this.gust > 14 && !w.locked && h.hp > 0) { const far = (q: Still) => Math.abs(q.x - Math.max(a.x, h.x + 20)), s = this.still.reduce<Still | null>((b, q) => q.gone || q.low || q.t >= 0 || far(q) > 130 || b && far(b) < far(q) ? b : q, null); if (!s || l.step(w, s.x - 13, s.z - 2, 3.6)) { a.face = 1; w.set(a, 'duck'); } return true; } if (a.move === 'duck' && !w.locked) w.set(a, 'idle');
    if (!w.locked && h.hp > 0 && h.x > PAIR.from && h.x < PAIR.to && this.stays < PAIR.long && this.part < 2) { if (l.step(w, PAIR.x - 48, 13, 2.4)) { this.stays++; a.face = 1; w.set(a, 'idle'); } return true; }
    if (w.locked || h.hp <= 0 || h.x < LAST.lead && !this.prints.length || /^(whistle|give|start|call)$/.test(a.move)) return false; const [px, pz] = [a.x, a.z];
    while (this.leg < TRAIL.length - 1 && TRAIL[this.leg][0] < a.x - 60) this.leg++;
    if (this.leg < TRAIL.length - 1 || this.bids < 1) {
      const [x, z] = TRAIL[this.leg], late = this.leg >= TRAIL.length - 1; if (a.x > h.x + LAST.ahead && !late) { if (/^(walk|run)$/.test(a.move)) w.set(a, 'idle'); a.face = -1; return true; }
      if (l.step(w, x, z, a.x < h.x + 20 ? 3.9 : a.x < h.x + 74 ? 3.2 : 2.1)) { if (!late) this.leg++; else if (h.x > LAST.watch) { this.bids = 1; this.bt = 0; w.set(a, 'idle'); a.face = 1; } else { w.set(a, 'idle'); a.face = 1; } } this.treads(px, pz, a); return true;
    }
    this.bt++;
    if (this.bids === 1) { a.face = 1; if (this.bt < 92) w.set(a, 'idle'); else if (this.bt === 92) { a.move = ''; w.set(a, 'give'); w.cue('cloth', a.x); this.bids = 2; this.bt = 0; w.say({ k: 'own', what: 'given', x: LAST.x, z: LAST.z, y: 30, n: 1 }); } return true; }
    if (this.bids === 2) { a.face = 1; if (this.bt < 70) w.set(a, 'idle'); else if (l.step(w, 3318, 44, 1.12)) { this.bids = 3; this.bt = 0; } this.treads(px, pz, a); return true; }
    if (this.bids === 3) { const r = this.rime; if (r && r.t > RIME.comes) { if (l.step(w, h.x + 25, h.z + 1, 3)) { this.bids = 4; this.bt = 0; } this.treads(px, pz, a); } else { w.set(a, 'idle'); a.face = -1; } return true; }
    a.face = -1; if (this.free) { if (this.free > 60) return false; w.set(a, 'idle'); } else if (this.bt % 58 === 2) { a.move = ''; w.set(a, 'pull'); } return true;
  }
  private treads(x: number, z: number, a: Actor) { const l = this.prints[this.prints.length - 1]; if ((x !== a.x || z !== a.z) && (!l || Math.hypot(a.x - l.x, (a.z - l.z) * 1.6) > 13)) { this.prints.push({ x: a.x, z: a.z }); if (this.prints.length > 260) this.prints.shift(); } }

  /* ---------- the end of it ---------- */
  /** While he is under the ice, or it is on him, his keys do nothing else. */
  keys(w: World, p: Pad): Pad { if (!this.dip && !this.rime) return p; this.pressed = this.pull(w) || this.pressed; return { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false }; }
  private pull(w: World) { const a = w.take('attack'), b = w.take('jump'), c = w.take('guard'); w.take('rage'); w.take('swap'); return a || b || c; }
  /** He stands before the last one, and it isn't even cold any more. */
  private lasts(w: World) {
    const h = w.hero, r = this.rime; if (!r) { if (!this.free && this.bids >= 2 && h.x > LAST.stops - 14 && h.y <= 0 && CALM.test(h.move) && h.hp > 0) { this.rime = { t: 0, k: .02, n: 0, hit: 99 }; h.vx = 0; h.face = 1; h.move = ''; w.set(h, 'idle'); } return; }
    const press = this.pull(w) || this.pressed; this.pressed = false; r.t++; r.hit++; h.vx = 0; h.face = 1; if (r.t > 24) h.freeze = Math.max(h.freeze, 2); r.k = Math.min(1, r.k + RIME.grow * (this.bids === 4 && r.hit < 40 ? .2 : 1)); const both = this.bids === 4 && this.bt > 14; if (r.t === 30 || r.t === 120) w.cue('creak', h.x, 1.7);
    if (press && r.t > RIME.begins && r.hit > 5) { if (both) r.n++; r.hit = 0; r.k = Math.max(RIME.sign * .6, r.k - (both ? RIME.both : RIME.alone)); w.cue('rcrack', h.x, 1.7); w.cue('effort', h.x, .9); w.shake(2); w.say({ k: 'own', what: 'dust', x: h.x, z: h.z, y: 20 + r.n * 3, n: 5 }); }
    if (r.n >= RIME.pulls) { this.rime = null; this.free = 1; this.cold = 0; h.freeze = 0; w.cue('glass', h.x, .7); w.cue('shellbreak', h.x); w.cue('crelief', h.x); w.shake(8); w.yard!.edge = true; w.say({ k: 'own', what: 'out', x: h.x, z: h.z, y: 34, n: 3 }); }
  }

  /* ---------- one tick ---------- */
  fly(w: World) {
    if (w.over) return; if (this.free) this.free++; if (this.dip) this.dives(w, this.dip); else this.weighs(w); this.lasts(w); this.breaks(w); this.falls(w); this.lights(w); this.blows(w); if (!this.rime && !this.free) this.freezes(w); this.wakes(w);
  }
  won(w: World) { w.wave = 3; }
  tune(w: World): [string, number, number] { return [w.locked ? 'fight' : '', 1, 0]; }
  /** The further out they come the nearer the storm is. At the end nothing is to be heard any more. */
  hum(w: World) { const x = w.hero.x / FROST.wide, k = this.rime ? Math.max(0, 1 - this.rime.k * 1.15) : 1; const b = this.blast; return { wind: (this.dip ? .1 : .7 + b * .5) * k, gale: Math.max(b * .8, x > .5 ? (x - .5) * .5 * k : 0), breath: this.cold > 40 && !this.dip ? (this.cold - 40) / 60 * .55 * k : 0, hearth: this.warm(w.hero.x) * .8, heart: this.rime ? .35 * (1 - k) : 0, void: this.dip ? .7 : 0 }; }
}
