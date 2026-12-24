// The same reeds, years before anybody came through them with a sickle: it is a golden evening, and she has hidden.
// He remembers it when he takes her wooden sword from the post (reeds.ts). There, whatever makes the tips move wants his life. Here it is her, and she can't stop laughing.
// Whoever plays closes his eyes when he does, and has nothing but his ears then (recall.ts).
import { HIDE } from './kin';
import { within } from './pace';
import { way, type From, type Past, type Shows } from './past';
import { Stand, type Clump } from './stand';
import type { Actor, Pad, World } from './world';

/** When he says each of the numbers, and when he may look. How often she catches him looking too early until he lets it be, and how long it takes to close one's eyes. */
const COUNT = [12, 60, 108, 156, 204] as const, LOOKS = 256, CAUGHT = 2, LID = { down: 15, up: 11 } as const;
/** How fast they are, she on her toes too. How far he reaches into the reeds, and for how long they stay open. */
const FAST = { dad: 1.8, girl: 2.6, toes: 1.5, turns: 3.4 } as const, REACH = { from: -14, to: 64, deep: 27 } as const, OPEN = 48;
/** Every so many ticks the tips above her move, and every second time one hears why. */
const SIGNS = 92;
/** So near he has to come before she creeps out. How close she stays behind him, and what is too much for her: so many turns, or so many reeds with nobody in them, or simply so long. */
const NEAR = 118, BEHIND = 25, BURSTS = { turns: 3, tries: 2, first: 170, last: 520 } as const;

/** Where there is nothing but boards, and he goes down on his knees for her. */
const OUT = { x: 2664, z: 40 } as const;

type Part = 'asks' | 'counts' | 'peeked' | 'seeks' | 'found' | 'behind' | 'bursts' | 'arms' | 'over';

export class Hide extends Stand implements Past {
  part: Part = 'asks'; readonly girl: Actor; readonly wife: Actor;
  /** How far his eyes are closed, 0 to 1. */
  shut = 0;
  /** The first, the second or the third place she has found for herself, and how often he has looked too early. */
  round = 1; private early = 0;
  /** Ticks since this part of it began. How long he has done nothing. How many reeds he has opened. */
  private n = 0; private idle = 0; private tried = 0; private turned = 0; private side: 1 | -1 = 1; private said = false; private at: Clump; private goal: Clump | null = null;

  constructor(w: World, private from: From) {
    super(HIDE.rows); w.quiet = true; const h = w.hero; h.x = Math.max(HIDE.wife + 60, Math.min(HIDE.cam + 390, from.x)); h.z = Math.max(8, Math.min(54, from.z)); h.move = ''; w.set(h, 'bare');
    this.wife = w.spawn('wife', HIDE.wife, 1, 1, 100); this.girl = w.spawn('girl', h.x + 30, h.z + 2, -1, 100); w.set(this.girl, 'stand'); this.at = this.near(2790, 10); this.near(2797, 39).keeps = 'birds';
  }
  protected stops(a: Actor) { return a.who === 'dad' && this.part !== 'bursts'; }
  private near(x: number, z: number) { return this.clumps.reduce((a, c) => Math.hypot(c.x - x, c.z - z) < Math.hypot(a.x - x, a.z - z) ? c : a); }
  private to(p: Part) { this.part = p; this.n = 0; this.idle = 0; }
  /** She is off, across the boards first and then along them, and never right through him. Says when she is there. */
  private runs(w: World, x: number, z: number, v: number = FAST.girl) {
    const g = this.girl, h = w.hero, dx = x - g.x, lane = Math.abs(dx) > 60 && Math.abs(h.z - z) < 13 ? h.z > 30 ? h.z - 20 : h.z + 20 : z, dz = lane - g.z; if (Math.abs(dx) > 1) g.face = dx > 0 ? 1 : -1;
    g.x += within(dx, v); g.z += within(dz, v * .5); return Math.abs(dx) < 1 && Math.abs(dz) < 1;
  }
  private looks(at: number) { const g = this.girl; g.face = at > g.x ? 1 : -1; }
  private stirs(w: World, c: Clump, loud = .7) { c.stirs = 26; w.say({ k: 'cue', name: 'reedrush', x: c.x, level: loud, pitch: 1.15 }); }
  private laughs(w: World, x: number, level = .8) { w.say({ k: 'cue', name: 'titter', x, level }); }

  /* ---------- he ---------- */
  lead(w: World, a: Actor, p: Pad) {
    const counts = this.part === 'counts' && this.n < LOOKS + 40, closes = p.guard && (counts || this.part === 'asks' && this.n > 20) || counts && this.early >= CAUGHT && this.n < LOOKS;
    this.shut = Math.max(0, Math.min(1, this.shut + (closes ? 1 / LID.down : -1 / LID.up))); if (!/^(seeks|behind)$/.test(this.part) || a.who !== 'dad') return;
    const [dx, dz, goes] = way(p); this.idle++; if (a.move === 'parts') return; if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1;
    if (w.take('attack')) { this.idle = 0; w.set(a, 'parts'); return; } if (!goes) { w.set(a, 'bare'); return; }
    this.idle = 0; w.set(a, 'stroll'); a.x = Math.max(HIDE.cam + 40, Math.min(HIDE.cam + 602, a.x + dx * FAST.dad)); a.z = Math.max(4, a.z + dz * FAST.dad * .62);
  }
  /** The reeds in front of his hand. */
  private ahead(h: Actor) { let best: Clump | null = null, d = 99; for (const c of this.clumps) { const far = (c.x - h.x) * h.face, deep = Math.abs(c.z - h.z); if (far < REACH.from || far > REACH.to || deep > REACH.deep) continue; const q = Math.abs(far - 22) + deep * .8; if (q < d) { d = q; best = c; } } return best; }
  /** He pushes them apart. Is she in there? */
  private opens(w: World, h: Actor) {
    const c = this.ahead(h); if (!c) return; c.opens = OPEN; c.stirs = 0; const birds = c.keeps === 'birds'; c.keeps = ''; w.say({ k: 'reeds', x: c.x, z: c.z, dir: h.face, n: birds ? 9 : 0 }); if (birds) { w.cue('birds', c.x); h.vx = -h.face * 2.2; }
    if (this.part === 'seeks' && c === this.at && this.girl.move === 'hid') { this.finds(w, c); return; } this.tried++;
    if (!this.said) { this.said = true; w.voice('papa_nothere'); } if (this.part === 'seeks' && this.round === 2 && this.at !== c) { this.wife.face = this.at.x > this.wife.x ? 1 : -1; w.set(this.wife, 'call'); this.stirs(w, this.at, 1); this.laughs(w, this.at.x, 1); } else if (this.tried % 2 === 0 || birds) { w.set(this.wife, 'laugh'); if (birds) w.voice('wife_laugh'); }
  }
  private finds(w: World, c: Clump) { const g = this.girl, h = w.hero; this.to('found'); g.x = c.x; g.z = Math.min(72, c.z + 1); this.looks(h.x); w.set(g, 'reach'); w.voice('girl_laugh'); w.set(this.wife, 'laugh'); }

  /* ---------- she, and everything else ---------- */
  mind() { /* what she does depends on what he does: fly */ }
  fly(w: World) {
    super.fly(w); this.n++; const h = w.hero, g = this.girl, n = this.n; if (h.move === 'parts' && h.step === 1 && h.t === 0) this.opens(w, h);
    if (this.part === 'asks') { if (n === 84 && !this.early) w.voice('girl_peek'); if (this.shut >= 1) { this.to('counts'); this.goal = this.at; } return; }
    if (this.part === 'counts') { this.counts(w, h, g, n); return; }
    if (this.part === 'peeked') { if (n < 96) return; if (n === 96) w.set(g, 'fly'); if (g.move === 'fly' && this.runs(w, h.x + 30, h.z + 2)) { g.face = -1; w.set(g, 'stand'); this.to('asks'); } return; }
    if (this.part === 'seeks') { this.hides(w, h, g, n); return; }
    if (this.part === 'found') { if (n === 34 && this.round > 1) w.voice('papa_laugh'); if (n < 62) return; this.round++; this.at = this.round === 2 ? this.near(2474, 35) : this.near(2784, 66); this.goal = this.round === 2 ? this.near(2398, 8) : this.at; w.set(g, 'fly'); this.said = false; this.to('seeks'); return; }
    if (this.part === 'behind') { this.creeps(w, h, g, n); return; }
    if (this.part === 'bursts') this.bursts(w, h, g, n); else if (this.part === 'arms') { if (n === 10) w.voice('girl_laugh'); if (n === 40) w.set(this.wife, 'laugh'); if (n === 170) { this.to('over'); w.say({ k: 'woke' }); } }
  }
  /** He counts, and hears her run. */
  private counts(w: World, h: Actor, g: Actor, n: number) {
    const i = COUNT.indexOf(n as 12); if (i >= 0) w.voice(`papa_n${i + 1}`); if (n === 22) w.set(g, 'fly');
    if (g.move === 'fly' && this.runs(w, this.at.x, this.at.z)) { w.set(g, 'hid'); this.stirs(w, this.at, 1); } if (n === 178) this.laughs(w, this.at.x, 1);
    if (n < LOOKS && this.shut < .45 && this.early < CAUGHT) { this.early++; this.to('peeked'); if (g.x > this.at.x - 52) { this.stirs(w, this.at); g.x = this.at.x - 52; g.z = 24; } this.looks(h.x); w.set(g, 'stand'); w.voice('girl_peeked'); w.set(this.wife, 'laugh'); return; }
    if (n >= LOOKS && this.shut < .5) { if (g.move !== 'hid') { g.x = this.at.x; g.z = this.at.z; w.set(g, 'hid'); } this.said = false; this.to('seeks'); }
  }
  /** She is in there somewhere. The second time she has gone on to the next reeds before he comes, the third time she doesn't stay in them at all. */
  private hides(w: World, h: Actor, g: Actor, n: number) {
    if (this.goal && g.move !== 'hid') { if (!this.runs(w, this.goal.x, this.goal.z)) return; w.set(g, 'hid'); this.stirs(w, this.goal, 1); this.goal = null; this.n = 0; g.x = this.at.x; g.z = this.at.z; return; }
    if (this.round < 3) { if (n % SIGNS === 40 && !this.at.opens) this.stirs(w, this.at); if (n % (SIGNS * 2) === 58) this.laughs(w, this.at.x); return; }
    const birds = this.near(2797, 39); if (n % SIGNS === 40 && birds.keeps) this.stirs(w, birds);
    if (n > 20 && Math.abs(this.at.x - h.x) < NEAR) { g.x = this.at.x - 8; g.z = 73; g.face = -1; w.set(g, 'sneak'); this.side = h.face; this.tried = 0; this.to('behind'); }
  }
  /** Right behind his back, whichever way he looks. */
  private creeps(w: World, h: Actor, g: Actor, n: number) {
    if (h.face !== this.side) { this.side = h.face; this.turned++; this.laughs(w, g.x, .55); } const x = h.x - h.face * BEHIND, far = Math.abs(x - g.x), out = far > BEHIND + 14; if (n === 40) { w.set(this.wife, 'laugh'); w.voice('wife_unseen'); }
    const v = this.turned ? FAST.turns : FAST.toes + (far > 90 ? .5 : 0), z = out && !this.turned ? 73 : out ? h.z - 9 : h.z - 3; if (far > 2) { g.face = x > g.x ? 1 : -1; g.x += within(x - g.x, v); w.set(g, this.turned && out ? 'fly' : 'sneak'); } else { g.face = h.face; w.set(g, h.move === 'stroll' ? 'sneak' : 'stand'); } g.z += within(Math.max(1, z) - g.z, this.turned ? 1.8 : 1.1);
    const enough = this.turned >= BURSTS.turns || this.tried >= BURSTS.tries || n > BURSTS.last; if (n > BURSTS.first && enough && far < 6 && !/^parts$/.test(h.move)) { g.face = h.face; w.set(h, 'bare'); w.set(g, 'reach'); w.voice('girl_here'); this.to('bursts'); }
  }
  /** The whole time! She gets away from him once more, out where nothing stands in the way, and then she has had enough of it. */
  private bursts(w: World, h: Actor, g: Actor, n: number) {
    if (n === 34) { h.face = g.x > h.x ? 1 : -1; this.wife.face = h.x > this.wife.x ? 1 : -1; w.set(this.wife, 'laugh'); } if (n === 70) w.voice('papa_laugh'); if (n < 92) return; if (n === 92) w.set(g, 'fly');
    if (h.move !== 'kneel') {
      if (g.move === 'fly' && this.runs(w, OUT.x - 46, OUT.z)) { this.looks(h.x); w.set(g, 'reach'); this.laughs(w, g.x); } if (n < 112) return; const dx = OUT.x - h.x, dz = OUT.z - h.z, l = Math.hypot(dx, dz);
      if (l > FAST.dad) { if (Math.abs(dx) > 2) h.face = dx > 0 ? 1 : -1; w.set(h, 'stroll'); h.x += dx / l * FAST.dad; h.z += dz / l * FAST.dad; } else { h.x = OUT.x; h.z = OUT.z; h.face = -1; w.set(h, 'bare'); if (g.move === 'fly') return; w.set(h, 'kneel'); this.n = 200; } return;
    }
    if (n === 216) w.set(g, 'fly'); if (n > 216 && this.runs(w, h.x + h.face * 8, h.z)) { g.gone = true; h.who = 'pair'; h.move = ''; w.set(h, 'hugs'); this.to('arms'); }
  }
  after(w: World, a: Actor) { w.set(a, a === this.wife ? 'idle' : a.who === 'pair' ? 'held' : a === w.hero ? 'bare' : 'stand'); }
  landed() { /* nobody jumps here */ }

  /* ---------- for whoever plays ---------- */
  shows(w: World): Shows | null {
    if (this.part === 'asks') return this.n > (this.early ? 10 : 110) ? { keys: ['shield'], how: 'hold' } : null; if (this.part === 'counts') return this.n < LOOKS ? { keys: ['shield'], how: 'hold', part: Math.max(.02, this.n / LOOKS) } : null;
    return this.part === 'seeks' && w.hero.move !== 'parts' && (this.round === 1 || this.idle > 200) && !!this.ahead(w.hero) ? { keys: ['blade'] } : null;
  }
  slows() { return false; }
  /** At first everything is where it was. Then the eye goes back until every one of her hiding places is in the picture. */
  eye() { return this.part === 'asks' && this.n < 100 ? this.from.cam : HIDE.cam; }
  rests(w: World): readonly [number, number] { return [w.hero.x + 6 * w.hero.face - w.cam, 262 + w.hero.z - 32]; }
  /** With his eyes closed he hears her better than any harp. */
  tune(): readonly [string, number, number] { return this.shut > .5 ? ['evening', .22, .5] : ['evening', this.part === 'over' ? 0 : .62, 1.6]; }
}
