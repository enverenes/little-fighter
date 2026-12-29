// Under the shaft there is no light, only what makes a sound can be seen for a moment, and whoever is seen has been heard.
// Far off somebody strikes iron. While that runs through the ore the rock lights up and nobody hears a step of his; in between they hear every one. So he goes while it is light and stands while it is dark.
// Old iron plates hang there. Whoever strikes one calls them to it, and where the roof is loose the second blow brings it down. The street of this is in vein.ts, what it looks like in lode.ts.
import { CORE } from './foundry';
import type { Land } from './land';
import type { Hit, Small } from './moves';
import type { Actor, World } from './world';

export type Kind = 'forge' | 'step' | 'blow' | 'iron' | 'fall' | 'drip' | 'cry';
/** A sound on its way through the rock. `far`: how far it gets. `mute`: the great blow lies over it, so it is only seen. `n`: how loud. */
export interface Ring { readonly k: Kind; readonly x: number; readonly y: number; t: number; readonly far: number; mute: boolean; readonly n: number }
/** How fast a sound comes. The great blow: every how many ticks, for how many it drowns everything else, and how quickly it dies away. */
export const SOUND = 7, FORGE = { beat: 160, rings: 74, v: 13 } as const;
/** How far a running step, one on wood, a landing, a blow, iron, a fall and a drop are heard. Every how many ticks a running step is one of its own. */
const FAR = { step: 150, wood: 220, land: 190, blow: 300, iron: 420, fall: 260, drip: 46 } as const, GAP = 18;
/** So long one of them stirs until it has settled again; from then on a second sound wakes it. So long it listens where it has found nothing, and so long it goes after a sound at most. */
const STIRS = 150, AGAIN = 16, LISTENS = 120, HUNTS = 380;
/** Whoever has heard him cries out: how far that gets, and for how long they all come faster. */
export const CRY = { far: 460, lasts: 420, faster: 1.6 } as const;
/** How near he can be touched even if he makes no sound. One breath of somebody asleep. How often a plate rings on by itself, and how far apart. In how many ticks the roof comes down after the second blow. */
const TOUCH = 30, BREATH = 92, SWINGS = { n: 5, gap: 38 } as const;
export const ROOF = { wait: 46, wide: 62, dmg: 90 } as const;
const ROCK: Hit = { dmg: 15, from: 0, to: 0, depth: 0, push: 3.4, lift: 2.8, stop: 8, shake: 9, breaks: true };

/** Who sleeps where, in units, and whether it walks up and down instead. */
export interface Sleeper { readonly who: Small; readonly x: number; readonly y: number; readonly face: 1 | -1; readonly roams?: number }
/** An iron plate on its chains. `roof`: how high the roof over it hangs that is loose, and what lies under it. */
export interface Gong { readonly x: number; readonly y: number; readonly roof?: { readonly x: number; readonly top: number; readonly at: number } }
type State = 'sleeps' | 'stirs' | 'hunts' | 'listens' | 'roams';
export interface Mind { s: State; t: number; at: { x: number; y: number } | null; readonly home: number; readonly far: number; goes: 1 | -1 }

export class Echoes {
  rings: Ring[] = []; readonly minds = new Map<number, Mind>(); readonly gongs: { t: number; hits: number; falls: number; readonly at: Gong }[]; /** For so many ticks they all know that somebody is here. */ alarm = 0; /** So many of them he has struck in their sleep, so often he has been heard. */ silent = 0; heard = 0; t = 0;
  next = 20; /** Nobody strikes any more. */ still = false; private steps = 0; private drips = 60; private was = ''; private blow = ''; private readonly acts = new Map<number, string>(); private readonly had = new Map<number, number>();
  constructor(private readonly land: Land, /** Where somebody strikes iron. */ readonly forge: number, /** From where to where it is dark. */ readonly x0: number, readonly x1: number, readonly high: number, gongs: readonly Gong[]) { this.gongs = gongs.map(at => ({ t: -1, hits: 0, falls: -1, at })); for (let i = 0; i < 420; i++) this.beats(); }
  posts(w: World, all: readonly Sleeper[], life: (who: Small) => number) { for (const s of all) { const a = w.person(s.who, s.x, 0, s.face, life(s.who)); w.actors.push(a); this.land.stands(a, s.x, s.y); this.minds.set(a.id, { s: s.roams ? 'roams' : 'sleeps', t: s.x % 97, at: null, home: s.x, far: s.roams ?? 0, goes: s.face }); if (s.roams) w.set(a, 'walk'); else this.lies(w, a); } }
  has(a: Actor) { return this.minds.has(a.id) && a.hp > 0; }
  /** Whether somebody is down there where it is dark. */
  here(a: Actor) { return a.x > this.x0 && a.x < this.x1 && a.at! + a.y < this.high; }

  /* ---------- what is heard ---------- */
  /** How loud the great blow still is there: 1 when it arrives, 0 when it has died away. */
  loud(x: number) { let most = 0; for (const r of this.rings) if (r.k === 'forge') { const since = r.t - Math.abs(r.x - x) / FORGE.v; if (since >= -2 && since < FORGE.rings) most = Math.max(most, 1 - Math.max(0, since) / FORGE.rings); } return most; }
  /** Ticks until the next great blow arrives there. */
  until(x: number) { let least = this.next + Math.abs(this.forge - x) / FORGE.v; for (const r of this.rings) if (r.k === 'forge') { const d = Math.abs(r.x - x) / FORGE.v - r.t; if (d > 0) least = Math.min(least, d); } return least; }
  sounds(k: Kind, x: number, y: number, far: number, n = 1, mute = false) { this.rings.push({ k, x, y, t: 0, far, n, mute: mute || this.loud(x) > .08 }); }
  private beats() { for (const r of this.rings) r.t++; if (!this.still && --this.next <= 0) { this.next = FORGE.beat; this.rings.push({ k: 'forge', x: this.forge, y: 0, t: 0, far: 1e9, mute: true, n: 1 }); } this.rings = this.rings.filter(r => r.k === 'forge' ? r.t * FORGE.v < 4200 : r.t * SOUND < r.far + 420); }
  private reaches(w: World) { for (const r of this.rings) { if (r.mute || r.k === 'drip') continue; const now = r.t * SOUND, was = now - SOUND; if (was > r.far) continue; for (const a of w.actors) { const m = this.minds.get(a.id); if (!m || a.hp <= 0) continue; const d = Math.hypot(a.x - r.x, (a.at! - r.y) * 1.3); if (d >= was - 1 && d < now && d < r.far) this.hears(w, a, m, r); } } }
  private hears(w: World, a: Actor, m: Mind, r: Ring) {
    if (this.loud(a.x) > .08) return; const at = { x: r.x, y: r.y }, near = Math.abs(a.x - r.x) < 130, calls = r.k !== 'iron' && r.k !== 'fall';
    if (m.s === 'sleeps') { m.s = 'stirs'; m.t = r.k !== 'step' && near ? AGAIN : 0; m.at = at; this.growls(w, a, .8, 1.3); return; }
    if (m.s === 'stirs') { if (m.t >= AGAIN) { this.wakes(w, a, m, at); this.heard++; if (calls) this.cries(w, a, at); } return; }
    const knew = m.s === 'hunts'; if (m.s === 'roams') this.growls(w, a, 1.3, .8); m.s = 'hunts'; m.at = at; m.t = 0; if (!knew && calls) { this.heard++; this.cries(w, a, at); }
  }
  private wakes(w: World, a: Actor, m: Mind, at: { x: number; y: number }) { m.s = 'hunts'; m.t = 0; m.at = at; a.wait = 24; a.face = at.x > a.x ? 1 : -1; a.move = ''; if (a.who === 'husk') { w.set(a, 'open'); a.step = 2; a.t = 0; } else w.set(a, 'stand'); this.growls(w, a, 1.5, 1); }
  /** One has heard him, and now everybody near does. */
  private cries(w: World, a: Actor, at: { x: number; y: number }) { if (this.alarm > 0) return; this.alarm = CRY.lasts; this.rings.push({ k: 'cry', x: a.x, y: a.at!, t: 0, far: CRY.far, n: 1, mute: true }); w.say({ k: 'cue', name: 'ycry', x: a.x, pitch: a.who === 'husk' ? 1.1 : 1.35, level: .75 }); w.shake(3); for (const q of w.actors) { const m = this.minds.get(q.id); if (m && q !== a && q.hp > 0 && Math.abs(q.x - a.x) < CRY.far && m.s !== 'hunts') this.wakes(w, q, m, at); } }
  private growls(w: World, a: Actor, level: number, pitch: number) { w.say({ k: 'cue', name: 'ugroan', x: a.x, pitch: a.who === 'husk' ? pitch : pitch * 1.5, level }); }

  /* ---------- who lives there ---------- */
  private lies(w: World, a: Actor) { const move = a.who === 'husk' ? 'open' : 'stand'; if (a.move !== move) { a.move = ''; w.set(a, move); } a.step = a.who === 'husk' ? 1 : 0; a.t = 0; }
  /** One tick of thought. They go where it came from, not where he is, and while the great blow rings they know nothing. */
  mind(w: World, a: Actor): boolean {
    const m = this.minds.get(a.id), h = w.hero; if (!m || a.hp <= 0) return false; if (m.s !== 'sleeps' && m.s !== 'stirs') m.t++; if (a.who === 'husk' && a.hp <= CORE) return false;
    if (/^(swing|smash|jab|scoop)$/.test(a.move) && !a.step) { if (m.at && a.t < 16) a.face = m.at.x > a.x ? 1 : -1; return true; } if (a.move !== 'walk' && a.move !== 'stand') return true;
    if (m.s === 'sleeps' || m.s === 'stirs') return true; if (this.loud(a.x) > .08 || h.hp <= 0) { w.set(a, 'stand'); return true; }
    if (Math.abs(h.x - a.x) < TOUCH && Math.abs(h.at! + h.y - a.at!) < 40) { m.s = 'hunts'; m.at = { x: h.x, y: h.at! }; m.t = Math.min(m.t, 20); }
    const [l, r] = this.land.reach(a.x, a.at!, 16), go = (x: number, v: number) => { const to = Math.max(l, Math.min(r, x)), d = to - a.x; if (Math.abs(d) < 3) return false; a.x += Math.sign(d) * Math.min(Math.abs(d), v); return true; };
    if (m.s === 'roams') { if (!go(m.home + m.goes * m.far, .55)) m.goes = m.goes > 0 ? -1 : 1; a.face = m.goes; w.set(a, 'walk'); return true; }
    if (!m.at) { if (m.s === 'listens' && m.t > LISTENS) { m.s = m.far ? 'roams' : 'sleeps'; m.t = 0; } w.set(a, 'stand'); return true; }
    const gap = Math.abs(m.at.x - a.x), level = Math.abs(m.at.y - a.at!) < 44, husk = a.who === 'husk', busy = w.actors.filter(q => /^(swing|smash|jab|scoop)$/.test(q.move)).length; if (gap > 6) a.face = m.at.x > a.x ? 1 : -1;
    if (a.wait <= 0 && busy < 2) { if (husk && gap < 56 && level) { w.set(a, w.rand() < .5 ? 'swing' : 'smash'); this.done(m); return true; } if (!husk && gap < 52 && level) { w.set(a, 'jab'); this.done(m); return true; } if (!husk && gap > 88 && gap < 260 && Math.abs(m.at.y - a.at!) < 90 && w.slag.blobs.length < 2) { w.set(a, 'scoop'); return true; } }
    const keeps = husk ? 34 : a.wait > 0 || w.slag.blobs.length ? 150 : 40; w.set(a, go(m.at.x - a.face * keeps, (husk ? a.wait > 0 ? .5 : 1.02 : 1.1) * (this.alarm > 0 ? CRY.faster : 1)) ? 'walk' : 'stand'); if (m.t > HUNTS || a.move === 'stand' && m.t > 70) this.done(m); return true;
  }
  /** Beside a fire it hears nothing of him: says whether it was awake. */
  forgets(a: Actor) { const m = this.minds.get(a.id); if (!m || m.s === 'sleeps' || m.s === 'stirs' || m.s === 'roams') return false; this.done(m); return true; }
  /** It has struck at what it heard, and now it listens again. */
  private done(m: Mind) { m.at = null; m.s = 'listens'; m.t = 0; }

  /* ---------- one tick ---------- */
  tick(w: World) {
    this.t++; const h = w.hero, was = this.until(h.x); this.beats(); if (this.alarm > 0) this.alarm--; if (!this.here(h)) { this.was = h.move + w.beat(h); return; }
    if (this.until(h.x) > was + 1) { const near = 1 - Math.min(1, Math.abs(h.x - this.forge) / 2600); w.say({ k: 'cue', name: 'anvil', x: h.x - 300, pitch: .62 + near * .12, level: .4 + near * .6 }); w.say({ k: 'cue', name: 'vslam', x: h.x - 300, pitch: .6, level: .1 + near * .4 }); }
    for (const b of w.slag.blobs) if (b.t <= 1 && b.by) { const m = this.minds.get(b.by.id); if (m?.at) { const x = Math.max(b.by.x - 290, Math.min(b.by.x + 290, m.at.x)); (b as { to: readonly [number, number] }).to = [x, -this.land.under(x, m.at.y + 20, 6)]; this.done(m); } } // thrown at the sound, not at him
    this.braced(w); this.noise(w); this.hangs(w); this.reaches(w); if (--this.drips <= 0) { this.drips = 60 + Math.floor(w.rand() * 90); const x = h.x + (w.rand() - .5) * 440, y = this.land.under(x, h.at! + 60, 4); if (y > 0 && this.here({ ...h, x })) { this.sounds('drip', x, y, FAR.drip, .7, true); w.say({ k: 'cue', name: 'mdrip', x, pitch: .8 + w.rand() * .5, level: .5 }); } }
    for (const a of w.actors) { const m = this.minds.get(a.id); if (m && a.hp > 0 && (m.s === 'sleeps' || m.s === 'stirs')) this.rests(w, a, m); }
  }
  /** Whoever hears a blow coming turns half of it away, and stays on his feet. */
  private braced(w: World) {
    for (const a of w.actors) { const m = this.minds.get(a.id); if (!m) continue; const had = this.had.get(a.id); if (had !== undefined && a.hp > 0 && a.hp < had && !(a.who === 'husk' && a.hp <= CORE) && !w.great && (m.s === 'hunts' || m.s === 'listens') && this.loud(a.x) <= .08) { a.hp += (had - a.hp) * .5; if (a.move === 'hurt') { a.move = ''; w.set(a, 'stand'); a.wait = Math.min(a.wait, 6); } w.say({ k: 'cue', name: 'uclank', x: a.x, pitch: 1.3, level: .5 }); } this.had.set(a.id, a.hp); }
  }
  private rests(w: World, a: Actor, m: Mind) {
    const h = w.hero, s = w.now(h); if (a.freeze > 0 || a.daze > 0) return; if (m.s === 'stirs' && ++m.t > STIRS) { m.s = 'sleeps'; m.t = 0; } if (m.s === 'sleeps' && ++m.t % BREATH === 0 && Math.abs(a.x - h.x) < 380) { w.say({ k: 'cue', name: 'ugroan', x: a.x, pitch: a.who === 'husk' ? .7 : 1.1, level: .22 }); w.say({ k: 'own', what: 'breath', x: a.x + a.face * 10, z: a.z, y: a.who === 'husk' ? 34 : 44, n: a.face }); }
    if (a.move !== 'open' && a.move !== 'stand' && a.move !== 'walk') { m.s = 'hunts'; m.at = { x: h.x, y: h.at! }; m.t = 0; return; }
    if (s.hit && !h.struck.includes(a.id) && Math.abs(h.at! + h.y - a.at!) < 44) { const d = (a.x - h.x) * h.face; if (d > s.hit.from - 12 && d < s.hit.to + 12) { this.silent++; a.hp = a.who === 'husk' ? CORE + 1 : 1; m.s = 'hunts'; m.at = { x: h.x, y: h.at! }; m.t = 0; return; } } // a blow it hasn't heard coming goes all the way in
    this.lies(w, a);
  }
  /** Everything that happens there is heard, his own steps too. On wood they are louder. */
  private noise(w: World) {
    const h = w.hero, s = w.now(h), key = h.move + w.beat(h), y = h.at! + h.y; if (h.hp > 0 && !w.scene) {
      if (h.move === 'run') { if (++this.steps % GAP === 1 && this.loud(h.x) <= .08) this.sounds('step', h.x, y, this.land.cell(Math.floor(h.x / 20), Math.round(h.at! / 20) - 1) === '=' ? FAR.wood : FAR.step, .6); } else this.steps = 0;
      if (key !== this.was) { if (s.hit) this.sounds('blow', h.x + h.face * 26, y, FAR.blow); else if (/^(roll0|land0|crash\d)$/.test(key)) this.sounds('step', h.x, y, FAR.land, .8); } } this.was = key;
    for (const a of w.actors) { if (a === h || !this.minds.has(a.id)) continue; const k = a.move + a.step; if (k !== this.acts.get(a.id)) { this.acts.set(a.id, k); if (w.now(a).hit) this.sounds('blow', a.x + a.face * 30, a.at!, 200, .9, true); } if (a.move === 'walk' && this.t % 26 === a.id % 26) this.sounds('step', a.x, a.at!, 46, .5, true); }
  }

  /* ---------- iron on chains, and the roof over it ---------- */
  strikes(w: World, h: Actor, hit: Hit | undefined, cuts: (x: number, at: number) => boolean): boolean {
    const key = h.move + w.beat(h); if (!hit) { this.blow = ''; return false; } if (key === this.blow || h.freeze > 0) return false;
    for (const g of this.gongs) { if (g.t >= 0 && g.t < 20 || !cuts(g.at.x, g.at.y - 34) || g.falls > ROOF.wait) continue; this.blow = key; h.freeze = 4; g.t = 0; g.hits++; w.cue('uclank', g.at.x, .56); w.cue('gring', g.at.x, .7); w.shake(3); w.say({ k: 'own', what: 'gong', x: g.at.x, z: -g.at.y, y: 0, n: g.hits }); if (g.at.roof && g.hits > 1 && g.falls < 0) { g.falls = 0; w.cue('rcrack', g.at.roof.x, .8, 1); } return true; }
    return false;
  }
  private hangs(w: World) {
    for (const g of this.gongs) {
      if (g.t >= 0 && (g.falls < 0 || g.falls > ROOF.wait)) { if (g.t % SWINGS.gap === 0 && g.t < SWINGS.n * SWINGS.gap) { const n = 1 - g.t / SWINGS.gap / (SWINGS.n + 1); this.sounds('iron', g.at.x, g.at.y - 30, FAR.iron, n); if (g.t) w.say({ k: 'cue', name: 'uclank', x: g.at.x, pitch: .56, level: n * .7 }); if (g.at.roof && g.falls < 0) w.say({ k: 'own', what: 'dust', x: g.at.roof.x, z: -g.at.roof.top, y: 0, n: 5 }); } g.t++; }
      const r = g.at.roof; if (!r || g.falls < 0 || g.falls > 400) continue; g.falls++; if (g.falls % 6 === 1 && g.falls < ROOF.wait) w.say({ k: 'own', what: 'dust', x: r.x, z: -r.top, y: 0, n: 12 }); if (g.falls !== ROOF.wait) continue;
      w.cue('rfall', r.x, .8); w.cue('rbreak', r.x, .8); w.shake(12); this.sounds('fall', r.x, r.at, 460, 1.2); w.say({ k: 'own', what: 'roof', x: r.x, z: -r.at, y: 0, n: 1 });
      for (const a of w.actors) { if (Math.abs(a.x - r.x) > ROOF.wide || a.hp <= 0 || a.at! + a.y > r.top || a.at! < r.at - 30) continue; if (a === w.hero) { w.hurt(a, ROCK, { ...a, id: -1, who: 'ram', struck: [] }, a.x > r.x ? 1 : -1); continue; } if (a.who === 'husk' && a.hp > CORE) { a.hp = CORE; a.daze = 0; a.poise = 0; a.vx = 0; w.set(a, 'burst'); w.say({ k: 'shell', x: a.x, z: a.z }); } else if (this.minds.has(a.id)) { a.hp = 0; a.daze = 0; w.set(a, 'dying'); } }
    }
  }
}
