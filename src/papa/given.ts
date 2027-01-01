// What his word has given him besides what his arm has always known (sworn.ts). Nobody has it who hasn't sworn it. How it looks when his arm does it is in taught.ts; this file knows when, and what comes of it.
import { isSmall, MOVES, type Hit } from './moves';
import type { Oath } from './sworn';
import type { Actor, Pad, World } from './world';

/** BREATH: whoever rolls through a blow at the last moment has so many ticks in which everybody else goes at a third of the pace, and then not again for a while. */
export const BREATH = { lasts: 78, every: 3, rests: 200 } as const;
/** TURNED: so much of a blow goes back to whoever dealt it if he meets it at the right moment. */
export const TURNED = 1.25;
/** GHOST: so long after him his shadow strikes, and in so many of these ticks it gathers behind whoever he has struck, from the other side if it can stand there, so much of his blow it is worth, and so long until there is another one. */
export const GHOST = { after: 15, forms: 11, worth: .45, rests: 170 } as const;
/** WING: how often in one leap a blow that goes home holds him up so that another one can follow, and how fast he rises then. SPRING: how fast he comes off whoever he has come down on, and how often. */
export const WING = { times: 4, up: 2.3 } as const, SPRING = { up: 6.8, times: 3 } as const;
/** BLOOD: so much more of what he has lost comes back with every blow. RISES: with so much of his life he gets up again, once until he has sat by a fire. */
export const BLOOD = 1.7, RISES = .35;
/** KINDLED: for so many ticks his blade burns after a blow he has thrown back. */
export const KINDLED = 210;
/** TREMOR: how far the stones carry it, and what it does there. MILL: how often it goes round at most. */
export const TREMOR = { far: 150, hit: { dmg: 9, from: 0, to: 0, depth: 0, push: 1.2, lift: 3.4, stop: 3, breaks: true } as Hit } as const, MILL = 4;
/** GATHER: every blow of the anchor is worth so much more than the one before, so many times, for so long. ANSWER: what a blow is worth after he was struck in the middle of one, for how long, and how long until he can take another one like that. CRUSH: what it is worth on whoever lies there. */
export const GATHER = { each: .04, most: 5, lasts: 150 } as const, ANSWER = { worth: 1.12, lasts: 80, rests: 1200 } as const, CRUSH = 1.6;
/** BLEED: after so many cuts he bleeds, so often, each time so much. BURST: what the last cut of the four gets out of him then. NUMB: how long somebody struck from behind doesn't know where he is, and how long until that works again. */
export const BLEED = { cuts: 4, times: 6, every: 20, dmg: 3, great: 2 } as const, BURST = 16, NUMB = { daze: 75, rests: 260, great: 16 } as const;
/** FOUR: so many cuts in one leap. HOP: how far he goes from one to the next, and how high. */
export const FOUR = 4, HOP = { far: 175, up: 3.3, fast: 5 } as const;
/** THROUGH: what whoever he rolls through gets from it. */
export const THROUGH: Hit = { dmg: 8, from: 0, to: 0, depth: 0, push: .6, stop: 3, shake: 2 };
/** What nobody stops any more once he is STEADY. */
const HEAVY = /^(slam|cut[489]|heave|quake|haul[34])$/, HAULS = /^haul\d$/;
/** His shadow: where it strikes and which of his moves it does. */
export interface Shade { x: number; at: number; y: number; z: number; face: 1 | -1; move: string; step: number; t: number; wait: number; struck: number[] }
interface Wound { cuts: number; left: number; t: number; numb: number }

export class Given {
  /** For how long everybody else is slow. */ breath = 0; private rests = 0; /** His shadow, while it strikes. */ shade: Shade | null = null; private gone = 0;
  /** He has got up once already. */ risen = false; /** How often in this leap he has been held up, and come off somebody. */ private held = 0; private sprung = 0;
  /** How often it went round, how heavy it has become and for how long, and for how long he answers. */ private turns = 0; heavy = 0; private keeps = 0; anger = 0; private calm = 0;
  private wounds = new Map<number, Wound>(); private dazes: [Actor, number][] = []; private through: number[] = []; private second = false; private own = false; private goes: Actor | null = null;
  has(w: World, o: Oath) { return !!w.sworn?.has(o); }
  private wound(b: Actor) { let q = this.wounds.get(b.id); if (!q) this.wounds.set(b.id, q = { cuts: 0, left: 0, t: 0, numb: 0 }); return q; }
  bleeds(b: Actor) { return (this.wounds.get(b.id)?.left ?? 0) > 0; }
  /** A blow has gone through him while he rolled. */
  slips(w: World, by: Actor) { if (this.rests > 0 || !this.has(w, 'breath')) return; this.breath = BREATH.lasts; this.rests = BREATH.rests; w.cue('seabreath', w.hero.x, 1.1); w.cue('under', w.hero.x, 1, .7); w.say({ k: 'breath', x: by.x, z: by.z }); }
  /** Whether somebody stands still for this tick, because it is his breath and not theirs. */
  waits(w: World, a: Actor) { return this.breath > 0 && a !== w.hero && w.tick % BREATH.every !== 0; }
  /** Even struck he goes on with it. */
  steady(w: World, h: Actor) { const answers = HAULS.test(h.move) && this.calm <= 0 && this.has(w, 'answer'); if (answers) { this.anger = ANSWER.lasts; this.calm = ANSWER.rests; } return answers || HEAVY.test(h.move) && this.has(w, 'steady'); }
  /** What would have broken through his guard doesn't. */
  bears(w: World) { return w.arm === 'anchor' && this.has(w, 'bulwark'); }
  /** He was dead, and isn't. */
  gets(w: World, h: Actor) { if (this.risen || !this.has(w, 'rises') || w.scene) return false; this.risen = true; h.hp = h.max * RISES; w.flash(.8); w.shake(8); w.cue('eburst', h.x, .8); w.cue('beat', h.x, 1.3, .8); w.say({ k: 'mend', x: h.x, z: h.z }); return true; }
  /** By a fire he may fall once more. */
  sits() { this.risen = false; }
  /** Whether a blow of his finds somebody it wouldn't find otherwise: whoever lies on the ground. */
  finds(w: World, b: Actor, hit: Hit) { return b.move === 'floor' && isSmall(b.who) && !!hit.breaks && w.arm === 'anchor' && this.has(w, 'crush'); }
  /** What a blow of his is worth on him. */
  worth(w: World, b: Actor): number {
    if (this.own) return 1; const m = w.hero.move; let n = 1; if (w.arm === 'anchor') { if (this.has(w, 'gather')) n *= 1 + GATHER.each * this.heavy; if (this.anger > 0) n *= ANSWER.worth; if (b.move === 'floor') n *= CRUSH; } if (m === 'quick4' && this.has(w, 'burst') && this.bleeds(b)) n *= 1.25; return n;
  }

  /** He strikes, on the ground: what he does instead of what he would have done. Nothing: he does that. */
  asks(w: World, a: Actor, p: Pad): string | null {
    if (w.arm === 'sword') {
      if (/^cut\d$/.test(a.move) && p.x * a.face < -.3 && this.has(w, 'parting') && w.foes().some(f => (f.x - a.x) * a.face > -10 && Math.abs(f.x - a.x) < 130) && this.ground(w, a, -a.face, 70)) return 'cut7';
      if (a.move === 'run' && this.has(w, 'lunge') && this.ground(w, a, a.face, 90)) return 'cut0';
      if (a.move === 'cut3' && this.has(w, 'round')) return 'cut8'; if ((a.move === 'cut4' || a.move === 'cut8') && this.has(w, 'fifth')) return 'cut9';
    } else if (w.arm === 'anchor' && a.move === 'run') { if (this.has(w, 'fetch')) return 'yank'; if (this.has(w, 'hitch')) return 'haul6'; }
    return null;
  }
  /** He goes on holding the key. */
  holds(w: World, a: Actor, since: number): string | null {
    if (w.arm !== 'anchor' || since < 14) return null; if (a.move === 'haul1' && this.has(w, 'tremor')) return 'haul4';
    if (/^haul[125]$/.test(a.move) && this.has(w, 'mill')) { if (a.move === 'haul1') { this.turns = 0; return 'haul5'; } if (this.turns < MILL - 1) { this.turns++; return 'haul5'; } } return null;
  }
  private ground(w: World, a: Actor, dir: number, far: number) { return !w.land || w.land.under(a.x + dir * far, a.at! + 1, 5) === a.at || w.land.stone(a.x + dir * far, a.at! + 4); }
  /** How often he cuts in one leap with the short blade. */
  cuts(w: World) { return this.has(w, 'four') ? FOUR : w.land ? 2 : 3; }
  /** In the turn of his sword, once the blade has been round, he asks for another one. */
  again(w: World, a: Actor) { return a.move === 'dive' && a.step > MOVES.hero.dive.steps.findIndex(s => s.pic === 'A25') && w.arm === 'sword' && !!w.land && this.has(w, 'twice'); }
  /** A roll begins. With the short blade there may be a second one right after it. */
  rolls(w: World): boolean { this.through = []; if (w.arm !== 'shard' || !this.has(w, 'flicker')) return false; this.second = !this.second; return this.second; }
  /** The other blade may follow at once. */
  swift(w: World, from: string) { return from === 'shard' && this.has(w, 'swift'); }

  /** A blow of his has gone home. */
  home(w: World, b: Actor) {
    if (this.own) return; const h = w.hero, m = h.move;
    if (h.y > 0 && w.land) {
      if (m === 'plunge' && this.has(w, 'spring') && this.sprung < SPRING.times) { this.sprung++; w.rests(); w.set(h, 'airspring'); h.vy = SPRING.up; h.vx = h.face * .9; w.cue('jump', h.x, 1.1); w.cue('land', h.x, 1, 1.2); w.shake(5); w.say({ k: 'spring', x: h.x, z: h.z, y: h.y }); }
      else if (this.has(w, 'wing') && this.held < WING.times && m !== 'plunge') { this.held++; w.rests(); h.vy = Math.max(h.vy, WING.up); }
      if (/^(skim|air[45])$/.test(m) && this.has(w, 'hop')) { const f = w.foes().filter(f => f !== b && f.hp > 0 && f.move !== 'dying' && Math.abs(f.x - h.x) < HOP.far && Math.abs(w.land!.apart(h, f)) < 70).sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x))[0]; if (f) { h.face = f.x > h.x ? 1 : -1; h.vx = h.face * HOP.fast; h.vy = HOP.up; w.rests(); } }
    }
    if (w.arm === 'shard') {
      const q = this.wound(b); if (this.has(w, 'burst') && m === 'quick4' && (q.left > 0 || !this.has(w, 'bleed') && q.cuts >= 3)) { q.left = q.cuts = 0; this.deals(w, b, BURST); w.cue('flesh', b.x, .8, 1.3); w.say({ k: 'spark', x: b.x, z: b.z, y: b.y + 34, dir: h.face, kind: 'blood', big: true }); }
      else if (++q.cuts >= BLEED.cuts && this.has(w, 'bleed')) { q.cuts = 0; q.left = BLEED.times; q.t = BLEED.every; }
      if (this.has(w, 'numb') && q.numb <= 0 && (h.x - b.x) * b.face < 0) { q.numb = NUMB.rests; if (isSmall(b.who)) this.dazes.push([b, NUMB.daze]); else b.poise += NUMB.great; w.cue('daze', b.x); }
    }
    if (w.arm === 'anchor') { this.heavy = Math.min(GATHER.most, this.heavy + 1); this.keeps = GATHER.lasts; this.anger = 0; if (m === 'haul6') this.goes = b; }
    if (!this.shade && this.gone <= 0 && this.has(w, 'ghost') && MOVES.hero[m]?.steps[h.step]?.hit && !/^(plunge|crash|dive2)$/.test(m)) { const away = Math.max(44, Math.abs(b.x - h.x)), over = h.y > 0 || this.ground(w, h, h.face, Math.abs(b.x - h.x) + away); this.shade = { x: over ? b.x + h.face * away : h.x - h.face * 26, at: h.at ?? 0, y: h.y, z: h.z, face: over ? -h.face as 1 | -1 : h.face, move: m, step: this.begin(m, h.step), t: 0, wait: GHOST.after, struck: [] }; this.gone = GHOST.rests; w.cue('dash', h.x, .62, .8); w.cue('cloth', h.x, .6, .9); }
  }
  /** Where his shadow begins: a few drawings before the blade is there. */
  private begin(m: string, step: number) { const l = MOVES.hero[m].steps; let i = step; while (i > 0 && l[i - 1].hit) i--; return Math.max(0, i - 4); }
  private deals(w: World, b: Actor, dmg: number) { b.hp -= dmg * w.keen; b.flash = 4; if (b.hp <= 0) { b.hp = .1; this.strikes(w, b, { dmg: 1, from: 0, to: 0, depth: 0, push: 1, stop: 0 }, w.hero.face); } }
  private strikes(w: World, b: Actor, hit: Hit, dir: number) { this.own = true; w.hurt(b, hit, w.hero, dir); this.own = false; }
  /** The tremor runs through the stones: whoever stands on the same ones. */
  lands(w: World, h: Actor) {
    if (h.move !== 'haul4') return; for (const f of w.foes()) { if (f.hp <= 0 || f.y > 2 || Math.abs(f.x - h.x) > TREMOR.far || Math.abs(f.x - h.x) < 80 && (f.x - h.x) * h.face > 0 || w.land && f.at !== h.at) continue; if (isSmall(f.who)) this.strikes(w, f, TREMOR.hit, f.x < h.x ? -1 : 1); }
  }
  tick(w: World) {
    const h = w.hero; if (this.breath > 0) this.breath--; else if (this.rests > 0) this.rests--; if (this.gone > 0) this.gone--; if (this.anger > 0) this.anger--; if (this.calm > 0) this.calm--; if (this.keeps > 0 && !--this.keeps) this.heavy = 0; if (h.y <= 0) this.held = this.sprung = 0;
    for (const [b, n] of this.dazes) if (b.hp > 0 && b.y <= 0 && b.move !== 'dying') b.daze = Math.max(b.daze, n); this.dazes = [];
    for (const f of w.foes()) { const q = this.wounds.get(f.id); if (!q) continue; if (q.numb > 0) q.numb--; if (q.left > 0 && f.hp > 0 && f.move !== 'dying' && !w.now(f).safe && --q.t <= 0) { q.t = BLEED.every; q.left--; w.say({ k: 'spark', x: f.x, z: f.z, y: f.y + 30, dir: -f.face as 1 | -1, kind: 'blood', big: false }); if (isSmall(f.who)) this.deals(w, f, BLEED.dmg); else { f.hp = Math.max(1, f.hp - BLEED.great); f.flash = 3; } } }
    if (h.move === 'roll' && w.arm === 'shard' && this.has(w, 'through')) for (const f of w.foes()) { if (this.through.includes(f.id) || f.hp <= 0 || Math.abs(f.x - h.x) > 20 + w.half(f) || w.land && Math.abs(w.land.apart(h, f)) > 34) continue; this.through.push(f.id); this.strikes(w, f, THROUGH, h.face); const q = this.wound(f); if (++q.cuts >= BLEED.cuts && this.has(w, 'bleed')) { q.cuts = 0; q.left = BLEED.times; q.t = BLEED.every; } w.cue('qcut', f.x); }
    if (this.goes) { const f = this.goes, gap = Math.abs(f.x - h.x) - w.half(f) - 34; if (h.move !== 'haul6' || gap <= 0 || f.hp <= 0) this.goes = null; else if (!h.freeze) h.x += h.face * Math.min(12, gap); }
    const s = this.shade; if (!s || s.wait-- > 0) return; const l = MOVES.hero[s.move].steps, now = l[s.step]; if (!s.t) for (const c of now.cue ?? []) if (!/^(effort|step)/.test(c)) w.cue(c, s.x, .74, .7); if (now.hit) for (const f of w.foes()) {
      if (s.struck.includes(f.id) || f.hp <= 0) continue; const ahead = (f.x - s.x) * s.face, half = w.half(f); if (ahead < now.hit.from - half || ahead > now.hit.to + half || w.land && Math.abs((f.at ?? 0) + f.y - s.at - s.y) > 50) continue; s.struck.push(f.id); this.strikes(w, f, { ...now.hit, dmg: now.hit.dmg * GHOST.worth, push: .5, lift: undefined, pull: undefined, breaks: undefined, stop: 2, shake: 0 }, s.face);
    }
    if (!w.great) s.x += s.face * (now.move ?? 0) / now.ticks; if (++s.t >= now.ticks) { s.t = 0; if (++s.step >= l.length || l[s.step].free || !l[s.step].hit && l[s.step - 1].hit && s.struck.length) this.shade = null; }
  }
}
