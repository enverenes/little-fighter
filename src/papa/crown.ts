// The Crowned One. The sea has gone out because he holds it back: he wants to look at somebody, and nobody is to disturb him. He has put one after the other into the place that is never empty.
// He doesn't ask how strong somebody is. He looks whether he steps back. His blade comes down behind whoever stands before him and comes home along the ground, and where he vanishes the way out is where he comes back: towards him, every time.
// He himself never takes a step back. He has to be driven, blow by blow, and then he does as he has always done and gives the sea a sign. From then on it stands behind the father, and it keeps whatever ground he wins.
// His moves are in scythe.ts, how he comes and goes in omen.ts, what his blade leaves in the sand in strand.ts.
import type { Ebb } from './ebb';
import type { Hit, Step } from './moves';
import { BEFORE, heChooses, seaStands } from './omen';
import type { Rival } from './stretch';
import type { Actor, World } from './world';

const within = (v: number, most: number) => Math.max(-most, Math.min(most, v));
type Want = 'hook' | 'sweep' | 'butt' | 'lean' | 'fade' | 'toll';
export const LIFE = 660;
/** Where the scythe stands, from where he sees it, where he stands when he tries again, and what the picture shows until the sea gets up. */
export const SPOT = { stands: 3180, seen: 2985, again: 2960, left: 2790 } as const;
/** Ticks between two of his attacks, in each half: at least so many, and up to so many more. */
const RESTS = [[46, 34], [30, 26]] as const;
/** So long one sees where he has been, when he goes faster than somebody can look. */
export const TEARS = 15;
/** So near to the edge of the picture he goes and no nearer: nobody is to see only half of him. */
const EDGE = 54;
/** So much, one after the other, brings him to his knee. How fast he comes nearer, and how near. For so many ticks he lets somebody stand at his feet, and never answers it twice with the same. */
const FIRM = 120, FLOATS = 1.15, NEAR = 84, BEARS = 58;
/** His blow: how far before him the point comes down and to where it comes home, how he wants somebody to stand for it and how far he goes for that in a tick, how long he waits with it at least, how much longer, and at most, how wide, high and deep the blade is on its way home, and in how many ticks it is there. */
export const HOOK = { tip: 86, home: 38, stands: 62, goes: 43, least: 5, more: 24, waits: 60, wide: 12, high: 16, deep: 15, long: 12 } as const;
/** How fast he flies, how far behind him the blade runs along the ground, how wide it is, and how far he goes on once it has passed. */
export const FLIGHT = { fast: 7.3, back: 56, wide: 13, on: 40 } as const;
/** What runs round somebody: half its length and depth, in how many ticks it is closed, when he comes back and when it ends, and half the width of the way out. */
export const ROUND = { x: 92, z: 30, runs: 30, comes: 60, gap: 17 } as const;
/** The sea behind the father: how far, on each level; how long it waits for a blow of his and how fast it comes then; how far it leaps when it is told to, and when he goes into it himself. Nearer than this it isn't told to. How fast it is, and further than here it doesn't come. */
export const SEA = { keeps: [286, 256, 236], waits: 200, creeps: .4, leaps: 74, taken: 44, room: 170, fast: 3.6, last: 3760 } as const;
/** What his blade does when it is somewhere else than in his hands: on its way home, on its way behind him, where it goes round, and when that closes. */
const BLADE = { from: 0, to: 0, depth: 0 } as const, HOMES: Hit = { ...BLADE, dmg: 20, push: 1, stop: 9, shake: 7 }, TRAILS: Hit = { ...BLADE, dmg: 15, push: 3.4, lift: 3.6, stop: 9, shake: 7 }, WALL: Hit = { ...BLADE, dmg: 10, push: 5, stop: 6, shake: 4 }, REAPS: Hit = { ...BLADE, dmg: 30, push: 2, lift: 4.4, stop: 14, shake: 13, breaks: true };

/** A line his blade has drawn into the sand: from where to where, and for how long it has been there. */
export interface Furrow { x0: number; x: number; z: number; t: number }
/** What goes round somebody: its middle, since when, and on which side it is open. */
export interface Ring { x: number; z: number; t: number; side: 1 | -1 }

export class Crown implements Rival {
  readonly a: Actor; up = false;
  /** Ticks since the sea has got up. 0: he still holds it back. */
  stood = 0;
  furrows: Furrow[] = []; ring: Ring | null = null;
  /** Where he has been a moment ago: he goes so fast that it tears him to threads. */
  torn: Furrow[] = [];
  /** Where the point of his blade is just now, when it touches the ground. */
  tip: number | null = null;
  /** Where his crown lies, once he has laid it down. */
  laid: { x: number; z: number } | null = null;
  /** How often he has caught him, and how often he went the right way. */
  caught = 0; missed = 0;
  /** What he is going to do next, if that is clear. He begins with what he is. */
  plan: Want[] = ['hook', 'hook', 'sweep', 'lean'];
  private last: Want | '' = ''; private again = 0; private wait = 0; private was = 0; private met = false; private holds = false; private close = 0; private behind = 0; private n = 0; private rung = -9999; private taken = 0; private kept = true; private under = 0; private slides = 0; private goes: number | null = null; private to = -9999; private struck = 0;

  constructor(w: World, private e: Ebb, again: boolean) { this.a = w.spawn('crowned', SPOT.stands, 30, -1, LIFE); w.set(this.a, 'shut'); this.was = w.hero.x; if (again) this.begins(w, 70); }
  /** The sea stands behind him. */
  get half() { return this.stood > 0; }
  /** Now it counts. */
  begins(w: World, wait: number) { const a = this.a; this.up = true; w.locked = true; w.phase = 1; a.face = w.hero.x > a.x ? 1 : -1; a.move = ''; w.set(a, 'idle'); a.wait = wait; }
  /** It gets up, far out on the left. */
  rises(w: World) { this.stood = 1; this.e.front = w.hero.x - 660; this.e.pace = 0; this.to = w.hero.x - SEA.keeps[w.hard] - 16; }
  second(w: World) { if (!this.stood) this.rises(w); this.e.front = Math.max(this.e.front, this.to - 60); w.phase = 2; this.plan = ['hook', 'toll', 'fade']; this.last = ''; this.struck = w.tick; const a = this.a; a.face = w.hero.x > a.x ? 1 : -1; a.move = ''; w.set(a, 'idle'); a.wait = 44; }
  /** He has done what he is there for. */
  ends(w: World) { this.up = false; this.a.gone = true; w.phase = 1; w.mood = 'rage'; this.e.runs(w); }

  /* ---------- what is heard ---------- */
  /** Nobody plays as long as he holds it back. */
  tune(w: World): readonly [string, number, number] { return this.half && this.a.hp > 0 && w.hero.hp > 0 ? ['chase', 1, 0] : ['', 1, .4]; }
  hum(w: World) { const gap = Math.max(0, Math.min(1, 1 - (w.hero.x - this.e.front - 60) / 420)), k = Math.min(1, this.stood / 120) * (this.a.hp > 0 ? 1 : .4), none = { wind: this.half ? .2 : .12, sea: .03, gale: 0, ruin: 0, lap: 0, void: this.half ? 0 : .34, heart: 0 }; return this.half ? { ...none, sea: k * (.4 + gap * .4), gale: k * (.1 + gap * .5), ruin: k * (.3 + gap * .5) } : none; }

  /* ---------- what he does ---------- */
  think(w: World, a: Actor) {
    const h = w.hero; this.n++; if (a.move !== 'idle' && a.move !== 'walk') { this.acts(w, a, h); return; } if (h.hp <= 0) { w.set(a, 'idle'); return; }
    const gap = Math.abs(h.x - a.x); if ((h.x - a.x) * a.face >= 0) this.behind = 0; else if (++this.behind > 9) { this.behind = 0; a.face = a.face > 0 ? -1 : 1; }
    this.close = gap < 44 ? this.close + 1 : Math.max(0, this.close - 2); if (this.close > BEARS && !this.behind) { this.close = 0; this.does(w, a, this.last !== 'butt' ? 'butt' : this.can(w, 'fade', gap) ? 'fade' : 'lean'); return; }
    if (a.wait > 0) { a.wait--; if (gap > NEAR) { w.set(a, 'walk'); a.x += a.face * FLOATS; a.z += within(h.z - a.z, .5); } else w.set(a, 'idle'); return; }
    if (!this.behind) this.does(w, a, this.picks(w, h, gap));
  }
  private can(w: World, m: Want, gap: number) { return m === 'fade' ? this.n - this.rung > 820 && this.a.hp < this.a.max * .8 : m === 'toll' ? this.half && w.hero.x - this.e.front > SEA.room : m === 'butt' ? gap < 56 : m === 'sweep' ? gap < 170 : gap < 230; }
  /** Never the same three times. */
  private picks(w: World, h: Actor, gap: number): Want {
    const next = this.plan.shift(); if (next && this.can(w, next, gap)) return next;
    const near: Want[] = ['butt', 'sweep', 'sweep', 'hook', 'hook', 'lean', 'lean', 'fade', 'toll'], mid: Want[] = ['hook', 'hook', 'hook', 'sweep', 'sweep', 'lean', 'lean', 'fade', 'fade', 'toll'], far: Want[] = ['lean', 'lean', 'hook', 'toll'], all = (gap < 46 ? near : gap < 170 ? mid : far).filter(m => this.can(w, m, gap) && !(m === this.last && this.again)); return all[Math.floor(w.rand() * all.length)] ?? (gap < 170 ? 'hook' : 'lean');
  }
  private does(w: World, a: Actor, m: Want) { this.again = m === this.last ? this.again + 1 : 0; this.last = m; this.met = this.holds = false; this.taken = 0; if (m === 'fade') this.rung = this.n; this.wait = HOOK.least + Math.floor(w.rand() * HOOK.more); a.move = ''; w.set(a, m); }
  private keeps(w: World, a: Actor) { a.x = Math.max(w.cam + EDGE, Math.min(w.cam + 640 - EDGE, a.x)); }
  /** Forward, never back: until somebody stands so far before him, and no faster than this. */
  private comes(w: World, a: Actor, before: number, most: number) {
    const d = (w.hero.x - a.x) * a.face - before, x0 = a.x; if (d <= 0) return; a.x += a.face * Math.min(d, most); this.keeps(w, a); if (Math.abs(a.x - x0) < 8) return;
    const q = this.torn[this.torn.length - 1]; if (q && q.t < 4) { q.x = a.x; q.t = 0; } else this.torn.push({ x0, x: a.x, z: a.z, t: 0 });
  }
  private acts(w: World, a: Actor, h: Actor) {
    const m = a.move, beat = w.beat(a), t = w.into(a), off = (h.x - a.x) * a.face, follows = (v: number) => { a.z += within(h.z - a.z, v); }, looks = (v: number) => { if (off < 0) a.face = a.face > 0 ? -1 : 1; follows(v); };
    if (m === 'hook') {
      if (beat === 0 || beat === 1 && t < 16) looks(1.1); else if (beat === 1) follows(.6);
      else if (beat === 2) { // it is up there. Whoever goes away from him is waited for: it comes down where he has got to
        const flees = off > 0 && ((h.x - this.was) * a.face > .7 || h.move === 'roll'); follows(.7); this.comes(w, a, HOOK.stands + 26, 3.4); if (t >= this.wait && !flees || t >= HOOK.waits) w.stepTo(a, w.def(a).steps.findIndex(s => s.beat === 3));
      } else if (beat === 3) this.comes(w, a, HOOK.stands, HOOK.goes); else if (beat === 6) this.drags(w, a, h, t);
    }
    if (m === 'sweep') { if (beat === 0 || beat === 1 && t < 10) looks(.9); else if (beat === 2) this.comes(w, a, 72, 34); }
    if (m === 'butt' && !beat && t < 8) looks(.7); if (m === 'lean' && t < 17) looks(1.3);
  }
  /** The blade comes home along the ground, and takes along whoever stands there. */
  private drags(w: World, a: Actor, h: Actor, t: number) {
    const x = a.x + a.face * (HOOK.tip - (HOOK.tip - HOOK.home) * Math.min(1, (t + 1) / HOOK.long)); this.draws(x); if (this.holds) { h.vx = 0; h.x = x - a.face * 7; return; }
    if (this.met || !this.reaches(h, x, a.z, HOOK.wide)) return; const how = this.meets(w, a, h, HOMES, x, -a.face as 1 | -1); if (how) this.met = true; if (how === 'hit') { this.holds = true; this.caught++; }
  }
  private draws(x: number) { this.tip = x; const f = this.furrows[this.furrows.length - 1]; if (f) f.x = x; }
  private cuts(x: number, z: number) { this.tip = x; this.furrows.push({ x0: x, x, z, t: 0 }); }
  private reaches(h: Actor, x: number, z: number, wide: number) { return h.hp > 0 && h.y <= HOOK.high && Math.abs(h.x - x) <= wide && Math.abs(h.z - z) <= HOOK.deep; }
  /** His blade somewhere else than in his hands: it is met from where it is. Turned back at the right moment, it throws him down. */
  private meets(w: World, a: Actor, h: Actor, hit: Hit, x: number, dir: 1 | -1): '' | 'hit' | 'held' | 'thrown' {
    const turned = w.parries(x); if (!w.hurt(h, hit, turned ? h : { ...a, x }, dir)) return ''; if (turned) { this.drops(w, a); a.freeze = 13; return 'thrown'; } a.freeze = Math.max(a.freeze, hit.stop); return h.move === 'block' ? 'held' : 'hit';
  }
  /** On his knee. */
  private drops(w: World, a: Actor) { this.clears(w); if (this.under) this.stands(w, a); this.keeps(w, a); a.move = ''; w.set(a, 'hurt'); }
  act(w: World, a: Actor, s: Step) {
    if (w.scene || a.hp <= 0) return; const before = w.def(a).steps[a.step - 1]; if (before && before.beat === s.beat) return; const own = (what: string, x: number) => w.say({ k: 'own', what, x, z: a.z, y: 0, n: a.face });
    if (a.move === 'hook' && s.beat === 4) { this.cuts(a.x + a.face * HOOK.tip, a.z); own('point', this.tip!); } if (a.move === 'hook' && s.beat === 6) own('homes', this.tip ?? a.x);
    if (a.move === 'sweep' && s.beat === 3) own('swept', a.x); if (a.move === 'toll' && s.beat === 2) { own('told', a.x + a.face * 16); this.tells(SEA.leaps); w.cue('seasurge', this.e.front); }
  }
  private rests(w: World, a: Actor, part = 1) { const [least, more] = RESTS[this.half ? 1 : 0]; a.wait = Math.round((least + w.rand() * more) * part); this.tip = null; this.holds = false; a.move = ''; w.set(a, 'idle'); }
  after(w: World, a: Actor) {
    const m = a.move, to = (n: string) => { a.move = ''; w.set(a, n); }; if (w.scene) { to(({ rises: 'waits', forms: 'waits', toll: 'waits', fade: 'gone', crumble: 'gone', hurt: 'kneels', dying: 'kneels' } as Record<string, string>)[m] ?? 'idle'); return; } if (a.hp <= 0) return;
    if (m === 'hook') { this.tip = null; if (!this.met) this.missed++; to(this.holds ? 'back' : 'stuck'); } else if (m === 'stuck') to('back'); else if (m === 'lean') { this.slides = 0; this.cuts(a.x, a.z); to('glide'); } else if (m === 'fade') this.goesRound(w, a); else if (m === 'forms' && this.ring) this.reaps(w, a); else if (m === 'butt' && Math.abs(w.hero.x - a.x) > 74 && w.hero.hp > 0 && w.rand() < .6) this.does(w, a, 'lean'); else this.rests(w, a, this.holds || m === 'hurt' ? .5 : 1);
  }

  /* ---------- smoke ---------- */
  /** He flies through him and doesn't touch him. Behind him comes the blade. Where the picture ends he stands still and it goes on until it is with him; where the sea begins he goes on. */
  private flies(w: World, a: Actor, h: Actor) {
    const wet = this.half && a.face < 0, end = w.cam + (a.face > 0 ? 640 - EDGE : EDGE), there = !wet && (end - a.x) * a.face <= FLIGHT.fast; a.x = there ? end : a.x + a.face * FLIGHT.fast; if (there) this.slides += 8;
    const back = Math.max(8, FLIGHT.back - this.slides), x = a.x - a.face * back; this.draws(x); if (!this.met && this.reaches(h, x, a.z, FLIGHT.wide)) { const how = this.meets(w, a, h, TRAILS, x, a.face); if (how === 'thrown') return; if (how) this.met = true; if (how === 'hit') this.caught++; }
    if (wet && x < this.e.front + 6) { this.tip = null; w.say({ k: 'own', what: 'dives', x: this.e.front, z: a.z, y: 0, n: 1 }); w.cue('emerge', a.x, .8); this.tells(SEA.taken); this.under = 46; a.move = ''; w.set(a, 'gone'); return; }
    if (back <= 8 || !wet && (x - h.x) * a.face >= FLIGHT.on) { this.tip = null; a.move = ''; w.set(a, 'halts'); }
  }
  /** He is there again, where the father has to go. */
  private stands(w: World, a: Actor) { const h = w.hero; this.under = 0; a.x = h.x + (this.half || h.x < w.cam + 320 ? 128 : -128); a.z = h.z; this.keeps(w, a); a.face = h.x > a.x ? 1 : -1; a.move = ''; w.set(a, 'forms'); }
  /** Where he has been there is nobody. Something begins to go round the father. */
  private goesRound(w: World, a: Actor) {
    const h = w.hero, x = Math.max(w.cam + 18 + ROUND.x, Math.min(w.cam + 622 - ROUND.x, h.x)), z = Math.max(26, Math.min(48, h.z)), out = ROUND.x + 34, right = x + out < w.cam + 640 - EDGE, left = x - out > Math.max(w.cam + EDGE, this.half ? this.e.front + 70 : 0), side = right && (!left || w.rand() < (this.half ? .75 : .5)) ? 1 : -1;
    this.ring = { x, z, t: 0, side }; this.kept = true; a.x = x + side * out; a.z = z; a.face = side > 0 ? -1 : 1; a.move = ''; w.set(a, 'gone'); w.cue('cwring', x);
  }
  /** Is somebody in there, and is he where it is open? */
  inside(r: Ring, x: number, z: number) { return ((x - r.x) / ROUND.x) ** 2 + ((z - r.z) / ROUND.z) ** 2 < 1; }
  open(r: Ring, x: number, z: number) { return (x - r.x) * r.side > ROUND.x * .5 && Math.abs(z - r.z) < ROUND.gap; }
  /** Has it already been here? It begins on one side of the way out, goes along the back, and ends on the other. */
  drawn(r: Ring, x: number, z: number) { const u = Math.atan2((r.z - z) / ROUND.z, (x - r.x) * r.side / ROUND.x) / (Math.PI * 2); return (u < 0 ? u + 1 : u) < r.t / ROUND.runs; }
  private rounds(w: World, a: Actor, h: Actor) {
    const r = this.ring!, now = this.inside(r, h.x, h.z); r.t++; if (now !== this.kept && h.hp > 0 && this.drawn(r, h.x, h.z) && !this.open(r, h.x, h.z)) { // he has run into it
      const dx = h.x - r.x, dz = h.z - r.z, k = (this.kept ? .92 : 1.08) / Math.max(.01, Math.hypot(dx / ROUND.x, dz / ROUND.z)), out = dx > 0 ? 1 : -1; h.x = r.x + dx * k; h.z = r.z + dz * k; if (this.meets(w, a, h, WALL, h.x + (this.kept ? out : -out) * 8, (this.kept ? -out : out) as 1 | -1) === 'thrown') return;
    } else this.kept = now;
    if (r.t === ROUND.comes) { a.move = ''; w.set(a, 'forms'); }
  }
  /** It closes. Whoever is still in there is reaped, and whoever has gone towards him stands before him, and he has both hands full. */
  private reaps(w: World, a: Actor) {
    const r = this.ring!, h = w.hero; this.ring = null; w.say({ k: 'own', what: 'reaped', x: r.x, z: r.z, y: 0, n: r.side }); w.shake(7); w.kick(-r.side, 5); if (h.hp > 0 && this.inside(r, h.x, h.z)) { if (this.meets(w, a, h, REAPS, h.x + h.face, -r.side as 1 | -1) === 'thrown') return; this.caught++; } else this.missed++; a.move = ''; w.set(a, 'gasp');
  }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const a = this.a, h = w.hero; for (const f of this.furrows) f.t++; this.furrows = this.furrows.filter(f => f.t < 420); for (const f of this.torn) f.t++; this.torn = this.torn.filter(f => f.t < TEARS); if (this.stood) this.stood++;
    if (this.up && a.hp > 0 && !w.scene) { if (a.move === 'glide' && !a.freeze) this.flies(w, a, h); else if (this.under > 0 && --this.under === 0) this.stands(w, a); if (this.ring && !h.freeze) this.rounds(w, a, h); }
    if (this.goes !== null && !a.freeze) { const d = this.goes - a.x; a.x += d * .12; this.draws(a.x + a.face * HOOK.home); if (Math.abs(d) < 1) { this.goes = null; this.tip = null; } } if (this.laid && w.scene && h.x < a.x + 60 && h.z < a.z + 15) h.z += .3;
    if (this.half) this.sea(w, h); this.was = h.x;
  }
  /** It comes nearer by so much. */
  private tells(by: number) { this.to = Math.min(SEA.last, Math.max(this.to, this.e.front) + by); }
  /** What he has won lies before him, and what lies behind him belongs to the sea. It waits for his blows, but not for long. When the other one is down it stands still, as he does. */
  private sea(w: World, h: Actor) {
    const e = this.e, a = this.a, on = a.hp > 0; if (e.carried > 0) { e.carried--; h.x += 1.5; } if (e.spent > 0) e.spent--;
    if (on && !w.scene) { this.to = Math.max(this.to, Math.min(SEA.last, Math.min(h.x, /^(gone|glide|forms)$/.test(a.move) ? h.x : a.x) - SEA.keeps[w.hard])); if (w.tick - this.struck > SEA.waits) this.to = Math.min(SEA.last, this.to + SEA.creeps); }
    e.pace += ((on && e.spent <= 0 ? Math.max(0, Math.min(SEA.fast, (this.to - e.front) * .09)) : 0) - e.pace) * .2; e.front += e.pace; if (this.stood % 58 === 0) { w.shake(2); w.cue('rfall', e.front, .5 + w.rand() * .1, 1.2); } if (on && !w.scene && h.hp > 0 && e.spent <= 0 && !e.carried && h.x < e.front + 16) e.breaks(w, h);
  }
  /** What stands behind him is always to be seen. */
  eye(w: World) { return this.half ? Math.max(SPOT.left, Math.max(this.e.front - 64, Math.min(w.hero.x, this.a.gone ? w.hero.x : Math.max(this.a.x, w.hero.x - 60)) - 330)) : SPOT.left; }

  /* ---------- what he can take ---------- */
  wear(w: World, a: Actor, dmg: number) {
    const h = w.hero, away = /^(gone|glide|forms)$/.test(a.move); this.struck = w.tick; this.taken += dmg; if (this.half && !away) a.vx = (a.x >= h.x ? 1 : -1) * (.5 + Math.min(30, dmg) * .085);
    if (a.hp <= 0) { a.hp = 0; this.clears(w); a.vx = 0; w.locked = false; w.slow = 70; w.flash(.9); w.say({ k: 'quiet' }); this.falls(w, a, h); w.play(heChooses()); return; }
    if (!this.half && a.hp <= a.max / 2) { a.hp = a.max / 2; this.clears(w); a.vx = 0; w.slow = 30; w.flash(.4); a.move = ''; w.set(a, 'hurt'); w.play(seaStands()); return; }
    if (!away && a.move !== 'hurt' && (a.poise >= FIRM || a.move === 'toll' && !w.beat(a) && this.taken >= 24)) this.drops(w, a);
  }
  /** The last blow drives him so far that both can stand there, and his blade draws the last line. Into the sea nobody drives him: there he stops. */
  private falls(w: World, a: Actor, h: Actor) {
    const away = a.x >= h.x ? 1 : -1, least = Math.max(w.cam + EDGE, this.half ? this.e.front + 92 : 0); a.face = -away as 1 | -1; this.goes = Math.max(Math.min(least, a.x), Math.min(w.cam + 640 - EDGE, h.x + away * BEFORE)); this.cuts(a.x + a.face * HOOK.home, a.z); a.move = ''; w.set(a, 'dying');
  }
  private clears(w: World) { this.a.poise = 0; this.tip = null; this.ring = null; this.holds = false; w.rings = []; }
  /** The great blow has thrown him about. */
  stagger(w: World, a: Actor) { if (this.up && !w.scene && a.hp > 0) this.drops(w, a); }
}
