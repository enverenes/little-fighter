// Under the shaft there is no light at all. Whatever makes a sound here can be seen for a moment, and whoever is seen has been heard.
// Far off somebody strikes iron, again and again. While that rings through the rock nobody hears a step of his; in between they hear every one.
// So he goes while it is light and stands while it is dark. The others do the opposite. What it looks like is in hush.ts.
import { CORE } from './foundry';
import type { Hit, Small } from './moves';
import { toward, within } from './pace';
import type { Plan, Stretch } from './stretch';
import type { Actor, Pad, World } from './world';

export type Kind = 'forge' | 'step' | 'blow' | 'iron' | 'fall' | 'drip' | 'door' | 'cry';
/** A sound on its way through the rock. `far`: how far it gets. `mute`: the great blow lies over it, so it is only seen. `n`: how loud. */
export interface Ring { k: Kind; x: number; z: number; t: number; far: number; mute: boolean; n: number }
/** How far a sound comes in one tick. */
export const speed = (k: Kind) => k === 'forge' || k === 'door' ? 13 : 7;
/** The great hammer: where it falls, every how many ticks, and for how many it drowns everything else. In the last fight each pause is a little longer than the one before. */
export const FORGE = { x: 3120, beat: 156, rings: 66, tires: 24, most: 300 } as const;
/** How far a running step, a landing, a blow, iron, a fall and a drop are heard. Every how many ticks a running step is one of its own. */
const FAR = { step: 150, land: 190, blow: 300, iron: 400, fall: 210, drip: 44 } as const, GAP = 18;
/** Holes in the ground: where, how wide to each side, and from how deep to how deep in the street. */
export interface Pit { x: number; half: number; z0: number; z1: number }
export const PITS: readonly Pit[] = [{ x: 452, half: 34, z0: 24, z1: 74 }, { x: 1150, half: 38, z0: 0, z1: 44 }, { x: 1905, half: 42, z0: 20, z1: 74 }, { x: 2104, half: 36, z0: 0, z1: 36 }];
/** What a fall costs, and after how many ticks he has climbed out again. */
const FALL = { costs: 9, out: 46 } as const;
/** Iron that hangs from the roof. `ore`: the roof above it is loose. */
export interface Iron { x: number; z: number; ore: boolean; t: number; hits: number; falls: number }
const IRONS: readonly (readonly [x: number, z: number, ore: boolean])[] = [[884, 12, false], [1648, 26, true], [2262, 14, true]];
/** How often it rings on by itself. In how many ticks the roof comes down after the second blow, how wide, and how long after the first one a blow counts as a second. */
const SWINGS = { n: 5, gap: 38 } as const, ROOF = { wait: 46, wide: 60, apart: 64 } as const;
/** Chains nobody sees until he walks into them. */
export const CHAINS: readonly (readonly [x: number, z: number])[] = [[1252, 52], [1330, 14], [2010, 24]];
/** Who sleeps where. The last one doesn't. */
const SLEEP: readonly (readonly [x: number, z: number, who: Small, roams?: boolean])[] = [[716, 10, 'ladler'], [1010, 50, 'husk'], [1236, 14, 'ladler'], [1396, 46, 'husk'], [1812, 40, 'husk', true], [2062, 58, 'ladler']];
/** So long one of them stirs until it has settled again; from then on a second sound wakes it. So long it listens where it has found nothing. */
const STIRS = 150, AGAIN = 16, LISTENS = 116;
/** Whoever has heard him cries out: how far that gets, for how long they all come faster than they can be cut down, and how many more of them out of the side galleries, from both sides. The first one he meets is alone. */
export const CRY = { far: 640, lasts: 460, faster: 1.7, more: [4, 6, 8], from: 830 } as const;
/** How far a blow is heard that goes in all the way. */
const SOFT = 130;
/** What is left of a blow that somebody hears coming. */
export const HEARD = .5;
/** One breath of somebody asleep. */
export const BREATH = 92;
/** How near he can be touched even if he makes no sound. */
const TOUCH = { x: 32, z: 11 } as const;
/** After the last blow: how long nothing at all is to be heard, and when the door has opened. */
export const END = { still: 128, open: 176, beat: 138 } as const;
/** Where the door is, and how far beside the one who stands in there he goes in. */
export const DOOR = 2776; const ASIDE = 30;
const ROCK: Hit = { dmg: 15, from: 0, to: 0, depth: 0, push: 3.4, lift: 2.8, stop: 8, shake: 9, breaks: true };
const NEVER = 1e9;

export const VEIN: Plan = {
  wide: 2860, starts: [60, 830, 1520, 2160], mood: 'hope', line: 240, air: ['#04060a', 0], echo: .46, beds: { shaft: .26 }, far: [['mdrip', 1.1], ['creak', .5]], wet: .3, art: ['vein-lines', 'vein-ore'], pieces: true,
  waves: [...[0, 1, 2].map(() => ({ at: NEVER, foes: [[0, 36, 0, 'husk'] as const] })), { at: 2236, foes: [[214, 26, 0, 'ladler'], [-236, 52, 40, 'husk'], [236, 22, 300, 'ladler'], [-214, 58, 470, 'ladler'], [222, 40, 700, 'husk', true], [-230, 50, 960, 'husk'], [226, 20, 1060, 'ladler']] }],
  thumb: { pan: -372, over: ['vein-lines', 'vein-ore'], put: [['husk', 'ua10', 236, 296, -1]] }, parts: 4, begins: (w, part, intro) => new Vein(w, part, intro),
};

type State = 'sleeps' | 'stirs' | 'hunts' | 'listens' | 'roams';
export interface Mind { s: State; t: number; at: { x: number; z: number } | null; home: { x: number; z: number }; goes: 1 | -1 }

export class Vein implements Stretch {
  rings: Ring[] = []; irons: Iron[]; readonly minds = new Map<number, Mind>();
  /** He, and others, on their way down. */
  fall: { x: number; z: number; t: number; pit: Pit } | null = null; readonly sinks = new Map<number, { t: number; pit: Pit }>();
  /** Ticks since the great hammer has stopped. */
  end = -1; t = 0;
  /** So many of them he has struck while they slept. So often he has been heard. */
  silent = 0; heard = 0;
  /** For so many ticks they all know that somebody is here. */
  alarm = 0; private readonly was2 = new Map<number, number>();
  private next = 34; private pause: number = FORGE.beat; private steps = 0; private drips = 60; private was = ''; private safe = { x: 60, z: 40 }; private rang = 0; private readonly acts = new Map<number, string>();

  constructor(w: World, part: number, readonly intro: boolean) {
    const from = VEIN.starts[part] ?? VEIN.starts[0]; this.safe = { x: from, z: 40 }; this.irons = IRONS.map(([x, z, ore]) => ({ x, z, ore, t: -1, hits: 0, falls: -1 }));
    for (const [x, z, who, roams] of SLEEP) if (x > from + 40) { const a = w.spawn(who, x, z, x % 4 ? -1 : 1, who === 'husk' ? 70 : 40); this.minds.set(a.id, { s: roams ? 'roams' : 'sleeps', t: x % 97, at: null, home: { x, z }, goes: -1 }); if (!roams) this.lies(w, a); }
    // the first blow is still far away when he gets off the lift; later there is always one on its way
    if (part) for (let i = 0; i < 480; i++) this.beats(); else this.rings.push({ k: 'forge', x: FORGE.x, z: 0, t: intro ? 46 : 120, far: NEVER, mute: true, n: 1 });
  }

  /* ---------- what is heard ---------- */
  /** How loud the great hammer still is there: 1 when it arrives, 0 when it has died away. */
  loud(x: number) { let most = 0; for (const r of this.rings) if (r.k === 'forge' || r.k === 'door') { const since = r.t - (r.x - x) / 13; if (since >= -2 && since < FORGE.rings) most = Math.max(most, 1 - Math.max(0, since) / FORGE.rings); } return most; }
  private sounds(k: Kind, x: number, z: number, far: number, n = 1, mute = false) { this.rings.push({ k, x, z, t: 0, far, n, mute: mute || this.loud(x) > .08 }); }
  private beats(tires = false) { for (const r of this.rings) r.t++; if (this.end < 0 && --this.next <= 0) { if (tires) this.pause = Math.min(FORGE.most, this.pause + FORGE.tires); this.next = this.pause; this.rings.push({ k: 'forge', x: FORGE.x, z: 0, t: 0, far: NEVER, mute: true, n: 1 }); } this.rings = this.rings.filter(r => r.t * speed(r.k) < (r.k === 'forge' || r.k === 'door' ? 6200 : r.far + 460)); }
  /** Who is reached by it just now. */
  private reaches(w: World) {
    for (const r of this.rings) { if (r.mute || r.k === 'drip') continue; const now = r.t * 7, was = now - 7; if (was > r.far) continue; for (const a of w.actors) { const m = this.minds.get(a.id); if (!m || a.hp <= 0) continue; const d = Math.hypot(a.x - r.x, (a.z - r.z) * 1.2); if (d >= was - 1 && d < now && d < r.far) this.hears(w, a, m, r); } }
  }
  private hears(w: World, a: Actor, m: Mind, r: Ring) {
    if (this.loud(a.x) > .08) return; const at = { x: r.x, z: r.z }, near = Math.abs(a.x - r.x) < 140;
    if (m.s === 'sleeps') { m.s = 'stirs'; m.t = r.k !== 'step' && near ? AGAIN : 0; m.at = at; this.growls(w, a, .8, 1.3); return; }
    if (m.s === 'stirs') { if (m.t >= AGAIN) { this.wakes(w, a, m, at); this.heard++; if (r.k !== 'iron' && r.k !== 'fall') this.cries(w, a, at); } return; }
    const knew = m.s === 'hunts'; if (m.s === 'roams') this.growls(w, a, 1.3, .8); m.s = 'hunts'; m.at = at; m.t = 0; if (!knew && r.k !== 'iron' && r.k !== 'fall') this.cries(w, a, at);
  }
  private wakes(w: World, a: Actor, m: Mind, at: { x: number; z: number }) { m.s = 'hunts'; m.t = 0; m.at = at; a.wait = 24; a.face = at.x > a.x ? 1 : -1; a.move = ''; if (a.who === 'husk') { w.set(a, 'open'); a.step = 2; a.t = 0; } else w.set(a, 'stand'); this.growls(w, a, 1.5, 1); }
  /** One has heard him, and now everybody does. */
  private cries(w: World, a: Actor, at: { x: number; z: number }) {
    if (this.alarm > 0 || w.locked || this.end >= 0 || a.x < CRY.from) return; this.alarm = CRY.lasts; this.rings.push({ k: 'cry', x: a.x, z: a.z, t: 0, far: CRY.far, n: 1, mute: true }); w.say({ k: 'cue', name: 'ycry', x: a.x, pitch: a.who === 'husk' ? 1.1 : 1.35, level: .75 }); w.shake(3);
    for (const q of [...w.actors]) { const m = this.minds.get(q.id); if (m && q !== a && q.hp > 0 && Math.abs(q.x - a.x) < CRY.far && m.s !== 'hunts') this.wakes(w, q, m, at); }
    for (let n = 0; n < CRY.more[w.hard]; n++) { const side = (n % 2 ? -1 : 1) * (a.x > w.hero.x ? -1 : 1), x = w.hero.x + side * (214 + (n >> 1) * 40); let z = 12 + w.rand() * 52; if (this.pit(x, z, 16)) z = z > 37 ? 10 : 66; const f = w.drown(x, z, undefined, n % 5 === 1 ? 'ladler' : 'husk'), m = this.minds.get(f.id); if (m) { m.s = 'hunts'; m.at = at; m.t = 0; } }
  }
  private growls(w: World, a: Actor, level: number, pitch: number) { w.say({ k: 'cue', name: 'ugroan', x: a.x, pitch: a.who === 'husk' ? pitch : pitch * 1.5, level }); }

  /* ---------- who lives there ---------- */
  private lies(w: World, a: Actor) { const move = a.who === 'husk' ? 'open' : 'stand'; if (a.move !== move) { a.move = ''; w.set(a, move); } a.step = a.who === 'husk' ? 1 : 0; a.t = 0; }
  enters(_w: World, a: Actor) { this.minds.set(a.id, { s: 'listens', t: LISTENS - 20, at: null, home: { x: a.x, z: a.z }, goes: 1 }); }
  /** One tick of thought. They go where it came from, not where he is, and while the hammer rings they know nothing. */
  mind(w: World, a: Actor) {
    const m = this.minds.get(a.id), h = w.hero; if (!m) return false; if (m.s !== 'sleeps' && m.s !== 'stirs') m.t++; if (a.who === 'husk' && a.hp <= CORE || this.sinks.has(a.id)) return a.hp > CORE;
    if (/^(swing|smash|jab|scoop)$/.test(a.move) && !a.step) { if (m.at && a.t < 16) { a.face = m.at.x > a.x ? 1 : -1; a.z += within(m.at.z - a.z, .5); } return true; } if (a.move !== 'walk' && a.move !== 'stand') return true;
    if (m.s === 'sleeps' || m.s === 'stirs') return true; if (this.loud(a.x) > .08 || h.hp <= 0) { w.set(a, 'stand'); return true; }
    if (Math.abs(h.x - a.x) < TOUCH.x && Math.abs(h.z - a.z) < TOUCH.z && h.y < 30 && !this.fall) { m.s = 'hunts'; m.at = { x: h.x, z: h.z }; m.t = Math.min(m.t, 20); }
    if (m.s === 'roams') { const x = m.home.x + m.goes * 74; if (!toward(a, x, m.home.z, .5)) m.goes = m.goes > 0 ? -1 : 1; a.face = m.goes; w.set(a, 'walk'); return true; }
    if (!m.at) { if (m.s === 'listens' && m.t > LISTENS) { if (w.locked) { m.s = 'hunts'; m.at = { x: h.x + (w.rand() - .5) * 130, z: h.z + (w.rand() - .5) * 30 }; m.t = 0; } else { m.s = 'sleeps'; m.t = 0; } } w.set(a, 'stand'); return true; }
    const gap = Math.abs(m.at.x - a.x), dz = m.at.z - a.z, husk = a.who === 'husk', busy = w.actors.filter(q => /^(swing|smash|jab|scoop)$/.test(q.move)).length; if (gap > 6) a.face = m.at.x > a.x ? 1 : -1;
    if (a.wait <= 0 && busy < (this.alarm > 0 ? 3 : 2) && Math.abs(dz) < 13) { if (husk && gap < 56) { w.set(a, w.rand() < .5 ? 'swing' : 'smash'); this.done(m); return true; } if (!husk && gap < 52) { w.set(a, 'jab'); this.done(m); return true; } if (!husk && gap > 88 && gap < 260 && w.slag.blobs.length < 2) { w.set(a, 'scoop'); return true; } }
    const keeps = husk ? 34 : a.wait > 0 || w.slag.blobs.length ? 150 : 40; w.set(a, toward(a, m.at.x - a.face * keeps, m.at.z, (husk ? a.wait > 0 ? .5 : 1.02 : 1.1) * (this.alarm > 0 ? CRY.faster : 1)) ? 'walk' : 'stand'); if (m.t > 420) this.done(m); return true;
  }
  /** It has struck at what it heard, and now it listens again. */
  private done(m: Mind) { m.at = null; m.s = 'listens'; m.t = 0; }

  /* ---------- holes ---------- */
  pit(x: number, z: number, more = 0) { return PITS.find(p => Math.abs(x - p.x) < p.half + more && z > p.z0 - more * .6 && z < p.z1 + more * .6) ?? null; }
  keys(w: World, p: Pad): Pad {
    const none = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false }; if (this.fall) return none;
    const h = w.hero, d = DOOR + ASIDE - h.x; return this.end > END.open && d < 34 ? { ...none, x: Math.abs(d) > 5 ? Math.sign(d) : 0, z: -1 } : p; // the last steps he goes by himself
  }
  holds(w: World, a: Actor) {
    const h = w.hero; if (this.fall && a === h) { a.x = this.fall.x; a.z = this.fall.z; a.vx = 0; return; } if (a.y > 0 || w.over) return;
    const p = this.pit(a.x, a.z, -4); if (!p) { if (a === h && !this.pit(a.x, a.z, 18)) this.safe = { x: a.x, z: a.z }; return; } if (a.hp <= 0 || w.now(a).gone) return;
    if (a === h) { this.fall = { x: a.x, z: a.z, t: 0, pit: p }; a.move = ''; w.set(a, 'thrown'); w.cue('pebble', a.x, .7); w.say({ k: 'own', what: 'falls', x: a.x, z: a.z, y: 0, n: 1 }); }
    else if (this.minds.has(a.id) && !this.sinks.has(a.id)) { this.sinks.set(a.id, { t: 0, pit: p }); a.move = ''; w.set(a, 'thrown'); w.cue(a.who === 'husk' ? 'uhurt' : 'lhurt', a.x, .9); w.say({ k: 'own', what: 'falls', x: a.x, z: a.z, y: 0, n: 2 }); }
  }
  private down(w: World) {
    const f = this.fall, h = w.hero; if (f) { f.t++; h.y = -Math.min(120, f.t * f.t * .14); if (f.t === 30) { w.cue('rfall', h.x, 1.1); w.shake(5); this.sounds('fall', f.x, f.z, FAR.fall, .8); } if (f.t >= FALL.out) { this.fall = null; h.x = this.safe.x; h.z = this.safe.z; h.y = 0; h.hp = Math.max(1, h.hp - FALL.costs); h.move = ''; w.set(h, 'floor'); h.step = w.def(h).steps.findIndex(s => s.beat === 2); h.t = 0; w.cue('getup', h.x); } }
    for (const [id, s] of this.sinks) { const a = w.actors.find(q => q.id === id); if (!a) { this.sinks.delete(id); continue; } s.t++; a.vx = 0; a.vy = 0; a.y = -Math.min(140, s.t * s.t * .14); if (s.t === 34) { w.cue('rfall', a.x, .7); w.shake(7); this.sounds('fall', a.x, a.z, FAR.fall, 1); a.hp = 0; a.gone = true; this.sinks.delete(id); this.minds.delete(id); } }
  }

  /* ---------- iron on chains, and the roof over it ---------- */
  private strikes(w: World, i: Iron) { if (i.t >= 0 && i.t < ROOF.apart || i.falls > 0 && i.falls < ROOF.wait + 30) return; i.t = 0; i.hits++; w.cue('uclank', i.x, .56); w.cue('gring', i.x, .7); w.say({ k: 'own', what: 'iron', x: i.x, z: i.z, y: 56, n: i.hits }); if (i.ore && i.hits > 1 && i.falls < 0) { i.falls = 0; w.cue('rcrack', i.x, .8, 2.6); } }
  /** They only ever strike it by mistake, and never twice for nothing: what they have made themselves would keep calling them. */
  private hangs(w: World) {
    for (const a of w.actors) { const s = w.now(a), hero = a === w.hero; if (!s.hit || a.y > 40) continue; for (const i of this.irons) { if (!hero && (!i.ore || i.falls >= 0)) continue; const d = (i.x - a.x) * a.face; if (d > s.hit.from - 14 && d < s.hit.to + 10 && Math.abs(i.z - a.z) < s.hit.depth + (hero ? 14 : 26)) this.strikes(w, i); } }
    for (const i of this.irons) {
      if (i.t >= 0 && (i.falls < 0 || i.falls > ROOF.wait)) { if (i.t % SWINGS.gap === 0 && i.t < SWINGS.n * SWINGS.gap) { const n = 1 - i.t / SWINGS.gap / (SWINGS.n + 1); this.sounds('iron', i.x, i.z, FAR.iron, n); if (i.t) w.say({ k: 'cue', name: 'uclank', x: i.x, pitch: .56, level: n * .7 }); if (i.ore && i.falls < 0) w.say({ k: 'own', what: 'dust', x: i.x, z: i.z, y: 170, n: 6 }); } i.t++; }
      if (i.falls >= 0 && i.falls < 400) { i.falls++; if (i.falls % 6 === 1 && i.falls < ROOF.wait) w.say({ k: 'own', what: 'dust', x: i.x, z: i.z, y: 170, n: 14 }); if (i.falls === ROOF.wait) this.roof(w, i); }
    }
    const h = w.hero; if (this.rang > 0) this.rang--; else if (h.y < 40 && Math.abs(h.x - (h.px ?? h.x)) > .6) for (const [x, z] of CHAINS) if (Math.abs(h.x - x) < 9 && Math.abs(h.z - z) < 12) { this.rang = 70; w.cue('gchain', x, 1.2); w.say({ k: 'own', what: 'chain', x, z, y: 40, n: 1 }); this.sounds('iron', x, z, 190, .8); }
  }
  private roof(w: World, i: Iron) {
    w.cue('rfall', i.x, .8); w.cue('rbreak', i.x, .8); w.shake(12); this.sounds('fall', i.x, 36, 420, 1.2); w.say({ k: 'own', what: 'roof', x: i.x, z: i.z, y: 0, n: 1 });
    for (const a of w.actors) { if (Math.abs(a.x - i.x) > ROOF.wide || a.hp <= 0 || a.y > 80) continue; if (a === w.hero) { w.hurt(a, ROCK, a, a.x > i.x ? 1 : -1); continue; } if (a.who === 'husk' && a.hp > CORE) { a.hp = CORE; a.daze = 0; a.poise = 0; a.vx = 0; w.set(a, 'burst'); w.say({ k: 'shell', x: a.x, z: a.z }); } else if (this.minds.has(a.id)) { a.hp = 0; a.daze = 0; w.set(a, 'dying'); } }
  }

  /* ---------- one tick, after everybody has moved ---------- */
  fly(w: World) {
    this.t++; const h = w.hero, front = (r: Ring) => r.x - r.t * 13, edge = w.cam + 630; this.beats(w.locked); for (const r of this.rings) if (r.k === 'forge' && front(r) <= edge && front(r) + 13 > edge) { const near = Math.max(0, Math.min(1, w.cam / 2200)); w.say({ k: 'cue', name: 'anvil', x: w.cam + 560, pitch: .62 + near * .12, level: .34 + near * .7 }); w.say({ k: 'cue', name: 'vslam', x: w.cam + 560, pitch: .6, level: .1 + near * .4 }); }
    for (const b of w.slag.blobs) if (b.t <= 1 && b.by) { const m = this.minds.get(b.by.id); if (m?.at) { b.to = [m.at.x, m.at.z]; this.done(m); } } // thrown at the sound, not at him
    if (this.intro) { if (this.t === 6) w.cue('gwheel', 0, .9); if (this.t === 20) w.cue('gchain', 0, .8); } // the lift goes up again, and takes the last light with it
    if (this.alarm > 0) this.alarm--; this.braced(w); this.down(w); this.noise(w); this.hangs(w); this.reaches(w); if (w.scene) return;
    if ((this.end < 0 || this.end > END.open) && --this.drips <= 0) { this.drips = 64 + Math.floor(w.rand() * 90); const x = h.x + (w.rand() - .5) * 420, z = 6 + w.rand() * 60; this.sounds('drip', x, z, FAR.drip, .7, true); w.say({ k: 'cue', name: 'mdrip', x, pitch: .8 + w.rand() * .5, level: .5 }); }
    for (const a of w.actors) { const m = this.minds.get(a.id); if (!m || a.hp <= 0) continue; if (m.s === 'sleeps' || m.s === 'stirs') this.rests(w, a, m); }
    if (!w.locked && w.wave < 2) { const part = VEIN.starts.filter(x => h.x > x - 20).length - 1; if (part > w.wave && part > 0) w.wave = Math.min(2, part); }
    if (w.locked && this.end < 0) for (const a of w.actors) if (this.minds.has(a.id) && a.x < w.cam - 40 && a.hp > 0) { a.gone = true; this.minds.delete(a.id); }
    if (this.end >= 0) this.over(w);
  }
  /** Whoever hears a blow coming turns half of it away, and stays on his feet. */
  private braced(w: World) {
    for (const a of w.actors) { const m = this.minds.get(a.id); if (!m || a === w.hero) continue; const had = this.was2.get(a.id), core = a.who === 'husk' && a.hp <= CORE; if (had !== undefined && a.hp > 0 && a.hp < had && !core && !w.great && (m.s === 'hunts' || a.daze <= 0 && m.s === 'listens') && this.loud(a.x) <= .08) { a.hp += (had - a.hp) * (1 - HEARD); if (a.move === 'hurt') { a.move = ''; w.set(a, 'stand'); a.wait = Math.min(a.wait, 6); } w.say({ k: 'cue', name: 'uclank', x: a.x, pitch: 1.3, level: .5 }); w.say({ k: 'own', what: 'turned', x: a.x, z: a.z, y: 34, n: 1 }); } this.was2.set(a.id, a.hp); }
  }
  private rests(w: World, a: Actor, m: Mind) {
    const h = w.hero, s = w.now(h); if (a.freeze > 0 || a.daze > 0) return; if (m.s === 'stirs' && ++m.t > STIRS) { m.s = 'sleeps'; m.t = 0; } if (m.s === 'sleeps' && ++m.t % BREATH === 0 && Math.abs(a.x - h.x) < 420) { w.say({ k: 'cue', name: 'ugroan', x: a.x, pitch: a.who === 'husk' ? .7 : 1.1, level: .22 }); w.say({ k: 'own', what: 'breath', x: a.x + a.face * 10, z: a.z, y: a.who === 'husk' ? 34 : 44, n: 3 }); }
    if (a.move !== 'open' && a.move !== 'stand' && a.move !== 'walk') { m.s = 'hunts'; m.at = { x: h.x, z: h.z }; m.t = 0; return; }
    // a blow it hasn't heard coming goes all the way in
    if (s.hit && h.y < 50 && !h.struck.includes(a.id)) { const d = (a.x - h.x) * h.face; if (d > s.hit.from - 12 && d < s.hit.to + 12 && Math.abs(a.z - h.z) < s.hit.depth + 4) { this.silent++; for (const r of this.rings) if (r.k === 'blow' && r.t === 0) r.far = SOFT; a.hp = a.who === 'husk' ? CORE + 1 : 1; m.s = 'hunts'; m.at = { x: h.x, z: h.z }; m.t = 0; w.say({ k: 'own', what: 'deep', x: a.x, z: a.z, y: 34, n: 1 }); return; } }
    this.lies(w, a);
  }
  /** Everything that happens there is heard, his own steps too. */
  private noise(w: World) {
    const h = w.hero, s = w.now(h), key = h.move + w.beat(h); if (h.hp > 0 && !w.scene && !this.fall) { if (h.move === 'run') { if (++this.steps % GAP === 1 && this.loud(h.x) <= .08) this.sounds('step', h.x, h.z, FAR.step, .6); } else this.steps = 0; if (key !== this.was) { if (s.hit) this.sounds('blow', h.x + h.face * 26, h.z, FAR.blow); else if (key === 'roll0' || key === 'land0') this.sounds('step', h.x, h.z, FAR.land, .8); } } this.was = key;
    for (const a of w.actors) { if (a === h || !this.minds.has(a.id)) continue; const k = a.move + a.step; if (k !== this.acts.get(a.id)) { this.acts.set(a.id, k); if (w.now(a).hit) this.sounds('blow', a.x + a.face * 30, a.z, 200, .9, true); } if (a.move === 'walk' && this.minds.get(a.id)!.s !== 'roams' && this.t % 26 === a.id % 26) this.sounds('step', a.x, a.z, 40, .5, true); }
  }

  /* ---------- the end ---------- */
  won() { this.end = 0; this.next = NEVER; this.rings = this.rings.filter(r => r.k !== 'forge' || r.x - r.t * 13 < 2500); }
  private over(w: World) {
    const e = ++this.end; if (e === 1) { w.quiet = true; for (const p of w.slag.pools) p.life = Math.min(p.life, p.t + 40); } if (e === END.still) w.cue('tdoor', DOOR, .7); if (e === END.open) w.yard!.put({ name: 'in', x: DOOR + ASIDE, far: DOOR + ASIDE - VEIN.wide + 1080, how: 'go', back: true, near: 30, stays: true, waits: q => q.hero.z > 1.4 });
    if (e >= END.open && (e - END.open) % END.beat === 40) { w.say({ k: 'cue', name: 'anvil', x: DOOR, pitch: .82, level: 1 }); w.cue('vslam', DOOR, .7); this.rings.push({ k: 'door', x: DOOR + 60, z: 0, t: 0, far: NEVER, mute: true, n: 1 }); w.say({ k: 'own', what: 'forge', x: DOOR, z: 0, y: 40, n: 1 }); w.shake(3); }
  }
  eye(w: World) { return this.end > END.still - 40 ? Math.max(0, Math.min(VEIN.wide - 640, w.hero.x - 70)) : null; }
  tune(): readonly [string, number, number] { return ['', 0, 1.2]; }
  hum(w: World) { return { heart: w.locked ? .5 : this.end >= 0 ? 0 : .16, abyss: this.end >= 0 ? 0 : .12 }; }
}
