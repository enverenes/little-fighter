// The belly of the stranded ship never lies quite still: every now and then the sea lifts it, and whatever is in there goes to the lower side.
// First the timbers groan and the lamps begin to swing. Then the planks lean for two seconds: whoever stands firm stays where he is, the light ones among the drowned fall, the door of a bearer swings open,
// and barrels that were tied down break loose and roll, through friend and foe. He can jump over them, let them burst on his blade, or strike them back. What it looks like is in casks.ts.
import { isSmall, type Hit } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** Ticks for which it groans, until it leans as far as it will, for which it stays like that, and until it lies level again. */
export const ROLL = { warn: 66, tips: 18, holds: 88, back: 34 } as const;
/** Ticks between two of them: at least so many and at most so many more. Where she sits it happens less often. How long it is quiet when a fight has just begun. */
export const CALM = { least: 540, more: 240, nest: 860, first: 210 } as const;
/** How fast the planks take him along, and those who drowned. How much of it he feels in the middle of a blow. */
const SLIDE = { his: 1.2, theirs: 1.45, busy: .5 } as const;
/** A barrel: how large it is, how fast it gets, how deep in the street it reaches, over which height it passes under somebody, how many it goes through, and how fast it goes back when he has struck it. */
export const CASK = { r: 17, v: 5.4, back: 7.6, deep: 12, high: 22, most: 3 } as const;
/** Before its rope gives it comes a little way into the picture: from where, how fast, and for how long. Then the rope is tight. */
const CREEPS = { far: 22, v: 1.25, long: 42 } as const;
/** What it does to him, to them, and to them when it was him who sent it. Before the first fight it only pushes him. */
const HITS: Record<'him' | 'them' | 'sent', Hit> = {
  him: { dmg: 9, from: 0, to: 0, depth: 0, push: 5, lift: 2.8, stop: 5, shake: 5 }, them: { dmg: 11, from: 0, to: 0, depth: 0, push: 5, lift: 3.4, stop: 4, shake: 3, breaks: true }, sent: { dmg: 24, from: 0, to: 0, depth: 0, push: 6.4, lift: 3.8, stop: 6, shake: 5, breaks: true },
};
/** Whom the lean throws off his feet, and who only loses his hold. */
const LIGHT = /^(fisher|hound|wretch)$/, DOWN = /^(thrown|floor|dying|rise|tumble|leap|skid|open)$/;
/** On guard he stands firm. */
export const FIRM = /^(guard|hold|block)$/;
const HELD = /^(caught|gripped|dragged|seized|dying)$/;

export interface Cask { id: number; x: number; z: number; dir: 1 | -1; v: number; /** Ticks until its rope gives. */ tied: number; /** How far it has rolled. */ way: number; sent: boolean; soft: boolean; met: number[]; gone: boolean }

export class Heel {
  /** Ticks since it began to groan, 0 while it lies still. Which side goes down, and how far it leans just now, from -1 to 1. */
  t = 0; dir: 1 | -1 = -1; lean = 0;
  /** How often it has leaned, how often he has stood firm, and how many barrels he has sent back. */
  times = 0; firm = 0; sent = 0;
  casks: Cask[] = [];
  /** The first one comes while he is still alone, and is only there to be learned from. */
  private taught: boolean; private wait: number = CALM.first; private ids = 0; private stood = false; private was = -9; private up = 0;

  constructor(w: World) { this.taught = w.wave >= 0; }

  /** It leans far enough that he has to do something about it. */
  get steep() { return Math.abs(this.lean) > .4; }
  /** Now is the time to stand firm: it is about to lean, or leans. */
  get calls() { return this.t > 20 && this.t < ROLL.warn + ROLL.tips + ROLL.holds; }
  /** The barrel that comes at him, if there is one. */
  comes(w: World): Cask | null { const h = w.hero; return this.casks.find(c => !c.gone && c.tied <= 0 && !c.sent && (h.x - c.x) * c.dir > -8 && Math.abs(h.x - c.x) < 120 && Math.abs(h.z - c.z) < CASK.deep + 6) ?? null; }
  /** Nothing of the kind while somebody speaks, while it is dark, or while he can't help himself. */
  private busy(w: World) { const m = w.mender; return !!w.scene || w.over || w.quiet || !!w.great || w.hero.hp <= 0 || w.snare.dark > .02 || !!m && m.hp <= 0 || !!m && w.met && HELD.test(w.hero.move) || !!m && !w.met && w.hero.x > m.x - 330; }

  /* ---------- one tick, after everybody has moved ---------- */
  fly(w: World) {
    if (w.wave !== this.was) { this.was = w.wave; if (w.locked && !this.t) this.wait = w.met ? CALM.first + 160 : CALM.first; }
    if (this.t) this.rolls(w); else if (!this.busy(w)) { if (!this.taught) { if (w.hero.x > 150 && w.hero.move !== 'wake' && ++this.up > 12) { this.taught = true; this.begins(w, -1, true); } } else if (w.locked && w.foes().length && --this.wait <= 0) this.begins(w, (w.hero.x > w.cam + 320) === (w.rand() < .8) ? 1 : -1, false); }
    this.roll(w);
  }
  /** It begins to groan, and one sees which barrels are tugging at their ropes: on the side that goes up. */
  begins(w: World, dir: 1 | -1, soft: boolean) {
    this.t = 1; this.dir = dir; this.stood = false; const from = dir > 0 ? w.cam - CREEPS.far : w.cam + 640 + CREEPS.far, n = soft || w.wave <= 0 || w.met ? 1 : 2, his = Math.max(10, Math.min(64, w.hero.z)), other = his > 37 ? his - 34 : his + 34;
    this.casks = this.casks.filter(c => !c.gone); for (let i = 0; i < n; i++) this.casks.push({ id: ++this.ids, x: from, z: i ? other : his, dir, v: 0, tied: ROLL.warn + i * 24, way: 0, sent: false, soft, met: [], gone: false });
    w.cue('creak', w.cam + 320, .62); w.cue('seasurge', w.cam + (dir > 0 ? 40 : 600), .8);
  }
  private rolls(w: World) {
    const t = this.t++, full = ROLL.warn + ROLL.tips, end = full + ROLL.holds; if (t === 22) w.cue('chains', w.cam + 220, .9); if (t === 30 || t === 50) for (const c of this.casks) if (c.tied > 0) w.cue('wrope', c.x, t === 30 ? .8 : 1); if (t === 46) w.cue('creak', w.cam + 320, .8); if (t < ROLL.warn && t % 16 === 14) w.cue('plank', this.dir > 0 ? w.cam + 60 + t * 4 : w.cam + 580 - t * 4, .4 + t / 80); // the boards it will roll over clap: deck.ts
    if (w.scene || w.over || w.hero.hp <= 0) { if (t < end) this.t = end; } // whoever speaks now is listened to
    const want = t < ROLL.warn ? .16 * Math.min(1, t / 30) : t < full ? .16 + .84 * (t - ROLL.warn) / ROLL.tips : t < end ? 1 : Math.max(0, 1 - (t - end) / ROLL.back); this.lean += within(want * this.dir - this.lean, .07);
    if (t === ROLL.warn) { w.cue('raftbump', w.cam + 320, .7); w.shake(5); } if (t === full) this.topples(w); if (t === full + 30) w.cue('creak', w.cam + 320, .7); if (t === end) w.cue('raftbump', w.cam + 320, .9);
    if (t >= ROLL.warn && t < end) for (const a of w.actors) this.slides(w, a);
    if (t >= end + ROLL.back) { this.t = 0; this.lean = 0; this.times++; if (this.stood) this.firm++; this.wait = (w.met ? CALM.nest : CALM.least) + Math.round(w.rand() * CALM.more); }
  }
  /** Everybody goes a little toward the lower side, all the time. */
  private slides(w: World, a: Actor) {
    if (a.y > 0 || a.freeze > 0 || HELD.test(a.move) || !isSmall(a.who) && a.who !== 'hero') return; const him = a === w.hero;
    if (him && FIRM.test(a.move)) { this.stood = true; return; } if (him && w.now(a).safe) return;
    a.x += this.lean * (him ? SLIDE.his * (/^(idle|run|walk|land)$/.test(a.move) ? 1 : SLIDE.busy) : SLIDE.theirs); a.x = Math.max(18, Math.min(w.wide - 18, a.x)); if (him && w.locked) a.x = Math.max(w.cam + 18, Math.min(w.cam + 622, a.x));
  }
  /** It has come down on one side: the light ones lose their feet, and the door is too heavy to be held up. */
  private topples(w: World) {
    for (const a of w.actors) {
      if (!isSmall(a.who) || a.hp <= 0 || a.y > 0 || a.daze > 0 || DOWN.test(a.move)) continue;
      if (LIGHT.test(a.who)) { a.vx = this.dir * 1.6; a.vy = 1.9; a.y = .1; a.face = this.dir > 0 ? -1 : 1; w.set(a, 'thrown'); w.cue('body', a.x, 1.1); } else if (a.who === 'bearer') { a.move = ''; a.vx = this.dir * 1.5; w.set(a, 'open'); w.cue('dclang', a.x, .8); }
    }
  }

  /* ---------- the barrels ---------- */
  private roll(w: World) {
    for (const c of this.casks) {
      if (c.gone) continue; if (c.tied > 0) { if (this.t < CREEPS.long) c.x += c.dir * CREEPS.v; if (--c.tied > 0) continue; w.cue('snap', c.x, .8); w.cue('hoardroll', c.x, 1.25); w.say({ k: 'own', what: 'snaps', x: c.x, z: c.z, y: 0, n: c.dir }); }
      if (!c.sent) c.v += within((this.lean * c.dir > .3 ? CASK.v : CASK.v * .62) - c.v, .24); c.x += c.v * c.dir; c.way += c.v; if (Math.floor(c.way / 74) !== Math.floor((c.way - c.v) / 74)) w.cue('wood', c.x, .62);
      if (c.dir < 0 ? c.x < 22 : c.x > w.wide - 22) { this.bursts(w, c); continue; } if (c.x < w.cam - 60 || c.x > w.cam + 700) { c.gone = true; w.cue('dbreak', c.x, 1.3); continue; }
      if (!w.scene && !w.over) this.meets(w, c);
    }
    if (this.casks.some(c => c.gone)) this.casks = this.casks.filter(c => !c.gone);
  }
  private meets(w: World, c: Cask) {
    for (const a of w.actors) {
      if (a.hp <= 0 || c.gone || c.met.includes(a.id) || a.y > CASK.high || w.now(a).gone || Math.abs(a.z - c.z) > CASK.deep || Math.abs(a.x - c.x) > CASK.r + 5) continue; const him = a === w.hero;
      if (him) { if (c.sent || HELD.test(a.move) || w.now(a).safe) continue; c.met.push(a.id); this.catches(w, c, a); return; }
      if (a.who === 'mender') { if (a.y > 0 || a.move === 'huddle' || a.move === 'doll') continue; c.met.push(a.id); this.bursts(w, c); if (w.now(a).safe) return; w.hurt(a, HITS[c.sent ? 'sent' : 'them'], a, c.dir); if (a.hp > 0 && !w.scene && !/^(hurt|dying)$/.test(a.move)) { a.plan = []; a.poise = 0; a.move = ''; w.set(a, 'hurt'); } return; }
      if (!isSmall(a.who) || /^(thrown|dying|tumble)$/.test(a.move)) continue; c.met.push(a.id); w.hurt(a, HITS[c.sent ? 'sent' : 'them'], a, c.dir); if (a.who === 'bearer' || c.met.length >= CASK.most) { this.bursts(w, c); return; } c.v *= .9;
    }
  }
  /** It comes against him. On his guard it bursts. The first one only pushes him over. */
  private catches(w: World, c: Cask, h: Actor) {
    const firm = FIRM.test(h.move); this.bursts(w, c); if (firm) { this.stood = true; h.move = ''; w.set(h, 'block'); w.rage = Math.min(100, w.rage + 5); w.shake(4); return; }
    if (c.soft) { h.vx = c.dir * 3.4; h.move = ''; w.set(h, 'hurt'); w.shake(4); return; } w.hurt(h, HITS.him, h, c.dir);
  }
  private bursts(w: World, c: Cask) { c.gone = true; w.cue('dbreak', c.x, 1.25); w.cue('splint', c.x, .9); w.shake(3); w.say({ k: 'own', what: 'bursts', x: c.x, z: c.z, y: CASK.r, n: c.dir }); }
  /** He strikes one: it goes back the way he strikes, and now it is his. */
  struck(w: World, a: Actor, hit: Hit) {
    for (const c of this.casks) {
      if (c.gone || c.sent || c.tied > 0) continue; const far = (c.x - a.x) * a.face; if (Math.abs(c.z - a.z) > hit.depth + CASK.deep || far < hit.from - CASK.r || far > hit.to + CASK.r + 4 || a.y > 50) continue;
      c.sent = true; c.dir = a.face; c.v = CASK.back; c.met = []; this.sent++; a.freeze = Math.max(a.freeze, 5); w.shake(4); w.cue('dclang', c.x, 1.3); w.cue('hoardroll', c.x, 1.45); w.say({ k: 'own', what: 'sent', x: c.x, z: c.z, y: CASK.r, n: c.dir }); w.rage = Math.min(100, w.rage + 6);
    }
  }
}
