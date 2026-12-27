// The last fight once more, the other way round. Who kills what stands down here takes its place, and he has killed it. Now somebody comes for him, and she has his sword.
// Whoever plays has the same keys as ever. They move the great hand now, and what stands behind the street bends, screams and suffers along with it. She fights by herself (heir.ts), with everything he could do.
// Then the water shows what neither of them sees (below.ts). He can go on, and one of the two dies, and whoever is left stays down here. Or he takes his hand off her, and goes home.
// The moves of the hand are in child.ts, what it all looks like in brine.ts, the scenes in scenes.ts.
import { Below } from './below';
import { Heir } from './heir';
import { within } from './pace';
import { fallsApart, heHoldsHer, nobodyLeft, sheComes, sheKnows } from './scenes';
import { DRAG, Grasp } from './smith';
import type { Actor, Pad, World } from './world';
import type { Hit } from './moves';

/** How much sea there is, where in the middle of it the hand waits, where she stands when she has come, and from where she comes. Nobody ever gets to its end. */
export const AWAY = { wide: 100000, hand: 50000, stands: 50230, comes: 50514, cam: 49838 } as const;
/** The sky behind it: how far along it they begin, how much of it goes by with every step, how much there is, and before which part of it he comes home. */
export const SKIES = { at: 63.5, goes: .1594, most: 440, home: 362 } as const;
/** How much he can take: as much as he once had to take from what stood here. */
const LIFE = 900;
/** How fast the hand gets on, in units a tick: over the water, with the palm up, under it, on its way down, and when it goes home. */
const GAIT = { creeps: 1.95, wards: 1.05, under: 4.6, aims: 1.5, home: 1.3 } as const;
/** How long it can stay under, how long it lies still there before it comes up, and how long the sky needs until it hears him again. */
const DIVE = { most: 78, rises: 13 } as const, SKY = 540;
/** So much his hand can take before it draws back, and how fast it forgets. */
const BEARS = 96, FORGETS = .09;
/** For how long she only stands there and looks at it when it has come up, unless he strikes first. */
const LOOKS = 190;
/** How long a key that came too early still counts. */
const EARLY = 12;
/** When he holds her in his fist: so long they have to have fought, and so much has to be left of her or of him at most, or so long he hasn't struck. Less than `least` he doesn't leave of her before that. */
const HOLDS = { after: 840, her: 52, him: .62, calm: 640, least: 34 } as const;
/** So many ticks without a blow of his, and he lays it down. */
const STILL = 150;
/** The way home: how long it is at least and at most, and when something falls off him, somebody asks, and somebody answers. */
const WAY = { least: 1450, most: 2060 } as const, SHEDS = [.2, .4, .6, .78] as const, ASKS = [.3, .64] as const;
/** From here on she doesn't strike any more. And how she goes backwards before him: how much room she leaves the hand, and the man, how fast at most, and from where on she lets him come. */
const DOUBTS = .72, BACKS = { hand: 124, him: 118, pace: 1.3, stands: .74 } as const;
/** The last of it he goes as a man: how far that is, how near he comes to her, how fast, how deep he stands in it at first, where she strikes him once more, and how near she then comes to him. */
export const WADE = { far: 330, near: 38, step: .92, deep: 27, blows: [.2, .5], hand: 25 } as const;
/** The place is never empty: so long it takes until it has her. */
const TAKES = 300;
/** Out of which blow the next one follows. */
const NEXT: Readonly<Record<string, string>> = { swats: 'swipes', swipes: 'pounds' };
const RESTS = /^(lies|creeps|rests)$/, PALM = /^(wards|shields)$/;
/** How high she hangs in each drawing of the hand that has her. */
const HANGS: Readonly<Record<string, number>> = { gh0: 2, gh1: 22, gh9: 37, gh10: 36 };
/** And how high she is when the blade is in it, how far to the side, how far she falls to there, and how fast. */
const STABS = { on: 58, by: 15, from: 35, fast: 7 } as const;
/** So far to the back he draws her when he has her: there the water in front of him has room for all of him. */
const REACH = 8;
type Keys = 'attack' | 'jump' | 'guard' | 'rage';
/** `waits`: nobody has touched a key yet. `man`: nothing is left of it but him. */
export type Part = 'waits' | 'fights' | 'knows' | 'man' | 'over';

export class Turned {
  readonly heir = new Heir(); readonly below = new Below(); part: Part = 'waits';
  /** Ticks since this part began, and since he has last raised his hand against her. */
  t = 0; calm = 0;
  /** Which of its moves this is, counted from the first: so she knows a new one when she sees it. */
  blow = 0;
  /** For how many ticks he has had her in his fist, 0: he hasn't. */
  grip = 0;
  /** How far home he is, 0 to 1, whether he is on his way this very moment, and what has fallen off him. */
  way = 0; going = false; shed = 0; private from = 0; private long: number = WAY.least; private asked = 0;
  /** He himself, when nothing else is left of it, how deep he still stands in it, and how often she has struck him. */
  man: Actor | null = null; sunk = 0; private struck = 0;
  /** She comes to him, and then both of them go home. */
  nears = false; homewards = false;
  /** What one looks at instead of them. */
  look: number | null = null;
  /** The sky behind was as far as this when one looked from there. */
  private sky0: number = SKIES.at; private cam0: number = AWAY.cam;
  private sinksIn = false; private held: Pad | null = null; private want: Record<Keys, number> = { attack: 99, jump: 99, guard: 99, rage: 99 }; private sky = 0; private under = 0; private rises = 0;

  begins(w: World, a: Actor, intro: boolean) {
    const s = w.waif; a.hp = a.max = LIFE; a.x = AWAY.hand; a.z = 34; a.face = 1; s.x = AWAY.hand - 34; s.face = 1; w.hero.face = -1; w.hero.z = 34; w.mood = 'cold'; if (intro) { this.look = AWAY.cam; w.play(sheComes()); }
  }
  /** The keys are his. She has her own. */
  takes(w: World, pad: Pad): Pad {
    for (const k of ['attack', 'jump', 'guard', 'rage'] as const) this.want[k] = pad[k] && !this.held?.[k] ? 0 : this.want[k] + 1; this.held = pad; const a = w.child!;
    if (this.part === 'waits' && !w.scene && (Math.abs(pad.x) > .2 || Math.abs(pad.z) > .2 || pad.attack || pad.jump || pad.guard || pad.rage || this.t > 360)) this.wakes(w, a);
    if (w.scene || this.part === 'waits' || this.part === 'over') return this.heir.rests(); if (this.part === 'man') return this.heir.faces(w, this.man!, this.strikesHim()); if (this.yields) return this.heir.yields(w, a); if (this.part === 'fights' && this.t < LOOKS && this.blow < 1) return this.heir.rests(); const left = w.hero.hp / w.hero.max;
    return this.heir.mind(w, a, this.part === 'knows' ? .8 : .64 + (1 - left) * .2, this.part === 'knows' ? 1.25 - this.way : 1, this.below.joined >= 0);
  }
  private take(k: Keys): boolean { if (this.want[k] > EARLY) return false; this.want[k] = 99; return true; }
  /** A key goes down, and what moves is not she. */
  private wakes(w: World, a: Actor) { this.goesOn('fights'); w.waif.show('look', 78); a.move = ''; w.set(a, 'rises'); }
  goesOn(part: Part) { this.part = part; this.t = 0; this.calm = 0; }
  /** From the moment the water shows who they are there is nothing of him left to count. */
  get free() { return this.part !== 'waits' && this.part !== 'fights'; }
  /** He has her by the hand, down there, and has come so far that she only looks at him. */
  private get yields() { return this.part === 'knows' && this.below.joined >= 0 && this.way > DOUBTS; }
  /** Who plays to it (music.ts). At the end nobody does. */
  tune(w: World): readonly [name: string, level: number, fade: number] {
    if (this.homewards) return ['homeward', .7, 4]; const p = this.part; if (w.scene || p === 'waits' || p === 'man' || p === 'over' || w.hero.hp <= 0) return ['', 1, 3]; const b = this.below, left = w.child!.hp / w.child!.max; if (b.joined >= 0) return ['homeward', .34 + this.way * .5, 3]; if (b.down >= 0) return ['', 1, 2]; return [p === 'knows' ? 'known' : left > .85 ? 'giant' : left > .74 ? 'giant2' : 'giant3', 1, 3];
  }
  /** She goes backwards before him, and never takes her eyes off him. Then no key moves her. */
  leads(w: World, h: Actor): boolean {
    if (w.scene || h.y > 0 || h.hp <= 0 || !/^(idle|walk|run|land|guard|hold)$/.test(h.move)) return false; const m = this.man, to = m ? this.part === 'man' && !this.strikesHim() ? m : null : this.yields && h.x > w.child!.x + 60 ? w.child! : null; if (!to) return false;
    const room = m ? BACKS.him : BACKS.hand, far = h.x - to.x; h.face = -1; h.vx = 0; if (far < room && !(m && this.way > BACKS.stands)) { h.x += Math.min(BACKS.pace, .3 + (room - far) * .12); w.set(h, 'walk'); } else w.set(h, 'idle'); return true;
  }

  /* ---------- the hand ---------- */
  /** One tick of it. */
  think(w: World, a: Actor) {
    const p = this.held, h = w.hero; if (!p || a.hp <= 0 || this.part === 'waits' || this.part === 'man') return; if (this.sky > 0) this.sky--; if (a.poise > 0) a.poise = Math.max(0, a.poise - FORGETS); this.going = false;
    if (a.move === 'under') { this.dives(w, a, p); return; }
    if (!w.now(a).free) { if (/^(swats|pounds)$/.test(a.move) && !w.now(a).hit && a.step < 2) { a.x += within(p.x * GAIT.aims, GAIT.aims); a.z += within(h.z - a.z, .8); } return; } // it can still be steered while it is up there
    if (this.part === 'over') { this.creeps(w, a, p, .5); return; }
    if (this.want.rage <= EARLY && this.sky <= 0) { this.take('rage'); this.calls(w, a); return; }
    if (this.take('attack')) { this.strikes(w, a, p); return; } if (this.take('jump')) { this.raises(w); this.goes(w, a, 'dives'); this.under = 0; this.rises = 0; w.waif.show('deep', 120); return; }
    if (this.below.down >= 0) { this.home(w, a, p); return; }
    if (p.guard) { if (!PALM.test(a.move)) { this.faces(a, h, p); this.goes(w, a, 'wards'); } a.x += (Math.abs(p.x) > .2 ? p.x : 0) * GAIT.wards; a.z += (Math.abs(p.z) > .2 ? p.z : 0) * GAIT.wards * .62; return; } if (a.move === 'shields') { w.set(a, 'lowers'); return; }
    this.creeps(w, a, p, 1);
  }
  private creeps(w: World, a: Actor, p: Pad, fast: number) {
    const dx = Math.abs(p.x) > .2 ? p.x : 0, dz = Math.abs(p.z) > .2 ? p.z : 0; if (!dx && !dz) { if (a.move === 'creeps') w.set(a, 'lies'); return; } if (dx && Math.sign(dx) !== a.face) { if (RESTS.test(a.move)) w.set(a, 'turns'); return; }
    w.set(a, 'creeps'); a.x += dx * GAIT.creeps * fast; a.z += dz * GAIT.creeps * .62 * fast;
  }
  private goes(w: World, a: Actor, move: string) { this.blow++; a.vx = 0; a.move = ''; w.set(a, move); }
  /** Where the keys point, and if they point nowhere, to her. */
  private faces(a: Actor, h: Actor, p: Pad) { a.face = Math.abs(p.x) > .2 ? p.x > 0 ? 1 : -1 : h.x >= a.x ? 1 : -1; }
  /** He raises it against her. Whatever had begun down there is over. */
  private raises(w: World) { this.calm = 0; if (this.below.down < 0) return; this.below.again(); this.way = 0; this.asked = 0; w.waif.show('scream', 40); w.cue('ocry', w.waif.x, .8, .7); }
  private strikes(w: World, a: Actor, p: Pad) {
    const next = NEXT[a.move] ?? 'swats'; this.faces(a, w.hero, p); this.raises(w); this.goes(w, a, next); w.waif.show(next === 'swipes' ? 'reach' : 'lift', next === 'pounds' ? 46 : 30);
  }
  /** Under her feet. It comes up where the key is let go, or when it has to breathe. */
  private dives(w: World, a: Actor, p: Pad) {
    const s = w.waif; if (this.rises > 0) { s.shade = Math.min(1, s.shade + .06); if (--this.rises === 0) { s.shade = 0; a.face = w.hero.x >= a.x ? 1 : -1; this.calm = 0; this.goes(w, a, 'grasps'); s.show('look', 40); } return; }
    this.under++; s.shade = Math.min(.72, .3 + this.under / 30); a.x += p.x * GAIT.under; a.z += p.z * GAIT.under * .55; if (this.under > 8 && !p.jump || this.under > DIVE.most) { this.rises = DIVE.rises; s.shade = Math.max(s.shade, .8); w.cue('odrip', a.x); }
  }
  /** Four times the sky strikes where she stands. */
  private calls(w: World, a: Actor) { this.sky = SKY; this.raises(w); this.faces(a, w.hero, this.held!); this.goes(w, a, 'calls'); w.waif.show('scream', 90); w.cue('ocry', w.waif.x, .8); w.shake(8); for (let i = 0; i < 4; i++) w.storm.call(w, 10 + i * 26, a, 44, 8); }
  /** What follows when a move of the hand has run its course. */
  after(w: World, a: Actor) {
    if (a.move === 'dives') { w.set(a, 'under'); return; } if (a.move === 'wards') { w.set(a, this.held?.guard && !w.scene ? 'shields' : 'lowers'); return; } if (a.move === 'clutches') { w.set(a, 'holds'); return; } if (a.move === 'sinks') { w.set(a, 'idle'); return; } w.set(a, this.below.down >= 0 ? 'rests' : 'lies');
  }
  /** What its pictures set loose. */
  act(w: World, a: Actor) { if (a.move === 'turns' && a.step === 1) a.face = a.face > 0 ? -1 : 1; if (a.move === 'pounds' && a.step === 2 && !w.scene) w.rings.push({ x: a.x, z: a.z, r: 20, spent: false }); }

  /* ---------- her blows ---------- */
  /** The open palm stops everything but what she does with all her strength. If it has only just come up, it throws her back. */
  blocks(w: World, a: Actor, by: Actor, hit: Hit, dir: number): boolean {
    if (!PALM.test(a.move) || by.who !== 'hero') return false; const x = (a.x + by.x) / 2; if (hit.breaks) { a.hp -= hit.dmg * .6; this.winces(w, a); by.freeze = Math.max(by.freeze, 7); return true; }
    if (a.move === 'wards') { this.goes(w, a, 'flings'); w.cue('nback', x); w.shake(8); w.flash(.3); a.freeze = by.freeze = 9; by.vy = 3.4; by.y = Math.max(by.y, .1); by.hp = Math.max(1, by.hp - 3); w.set(by, 'thrown'); by.vx = -dir * 4.6; w.say({ k: 'spark', x, z: a.z, y: 34, dir: -dir, kind: 'water', big: true }); this.below.laughs(w); return true; }
    a.hp -= 1; a.freeze = Math.max(a.freeze, 3); by.freeze = Math.max(by.freeze, 5); by.vx = -dir * 2.6; w.cue('bellhit', x, .7, .7); w.shake(2); w.say({ k: 'spark', x, z: a.z, y: 34, dir: -dir, kind: 'stone', big: false }); return true;
  }
  /** What is left of her when he strikes: not less than this. */
  get least() { return this.part === 'fights' ? HOLDS.least : -99; }
  /** She has reached it. While he goes home he lets her. */
  wear(w: World, a: Actor) {
    if (this.below.joined >= 0) { a.hp = Math.max(a.max * (1 - this.way) * .5 + 1, a.hp); w.waif.show('pain', 10); a.poise = 0; return; } if (a.hp <= 1) { a.hp = 1; if (this.part === 'knows' && !w.scene) { this.goesOn('over'); w.play(nobodyLeft()); return; } }
    w.waif.show('pain', 14); if (a.poise >= BEARS && a.move !== 'winces' && a.move !== 'rests') this.winces(w, a);
  }
  winces(w: World, a: Actor) { a.poise = 0; a.y = 0; a.hp = Math.max(1, a.hp); this.goes(w, a, 'winces'); w.waif.show('pain', 44); w.waif.shade = 0; w.storm.still(); }

  /* ---------- the fist, and what it opens for ---------- */
  /** Under her feet. */
  goesUnder(w: World) { const a = w.child!; a.move = ''; w.set(a, 'under'); a.x = w.hero.x - 13; a.z = Math.max(16, Math.min(34, w.hero.z)); this.sinksIn = true; }
  /** He has her. */
  private holds(w: World, a: Actor) { w.rings = []; w.storm.still(); w.waif.shade = 0; this.part = 'knows'; w.play(heHoldsHer()); }
  takesHer(w: World, a: Actor) { const h = w.hero; a.face = 1; a.x = h.x - 13; a.z = Math.max(16, Math.min(34, h.z)); a.y = 0; h.y = Math.max(h.y, .1); h.vx = h.vy = 0; this.grip = 1; this.goes(w, a, 'clutches'); w.set(h, 'clutched'); }
  opens(w: World, a: Actor) { const h = w.hero; this.grip = 0; this.goes(w, a, 'lets'); h.vy = 1.4; h.vx = 2.6; h.face = -1; w.set(h, 'drop'); }
  /** One moment he wasn't here, and she has got free. */
  stabs(w: World) { const h = w.hero; h.x += STABS.by - 4; h.y = STABS.on + STABS.from; h.face = -1; w.set(h, 'stabs'); }
  /** The blade is in. */
  bleeds(w: World, a: Actor) { const h = w.hero; h.y = STABS.on; h.freeze = a.freeze = 7; a.flash = 5; w.cue('flesh', h.x, .8, 1.4); w.cue('body', h.x, .6, 1.4); w.cue('skewer', h.x, .85, 1.1); w.cue('ohurt', w.waif.x, .85); w.shake(8); w.say({ k: 'spark', x: h.x, z: a.z, y: STABS.on - 4, dir: -1, kind: 'blood', big: true }); }
  /** She hangs where the fist is. */
  private hangs(w: World, a: Actor) { const h = w.hero; this.grip++; h.vx = h.vy = 0; a.z += within(REACH - a.z, .55); const down = h.move === 'stabs'; h.x = a.x + (down ? STABS.by : 4) * a.face; h.z = a.z - 9; h.y += within((down ? STABS.on : HANGS[w.now(a).pic] ?? 20) - h.y, down ? STABS.fast : 4.5); }

  /* ---------- she has won ---------- */
  /** What once came out of the ground for him comes for her now, and it is the same hands. */
  goesDown(w: World) { const h = w.hero, g = w.smith.grasp = new Grasp(h.x, h.z); g.t = DRAG.come; h.y = 0; h.vx = h.vy = 0; w.set(h, 'sink'); w.shake(6); }
  private drags(w: World, g: Grasp) { g.t++; if (g.t < DRAG.come + DRAG.close) return; if (g.depth < 1) w.smith.deeper(w, g, 1 / TAKES); else g.after++; }

  /* ---------- home ---------- */
  /** In the water he has her by the hand, and she waits for him to go. */
  private home(w: World, a: Actor, p: Pad) {
    const b = this.below; if (a.move !== 'creeps') w.set(a, 'rests'); if (b.joined < 0 || p.x < .3) { if (a.move === 'creeps') { a.move = ''; w.set(a, 'rests'); } return; } if (a.face < 0) { if (a.move !== 'turns') w.set(a, 'turns'); return; }
    if (this.way <= 0) { this.from = a.x; this.long = Math.max(WAY.least, Math.min(WAY.most, (SKIES.home - this.behind(w.cam)) / SKIES.goes)); } const was = this.way; this.going = true; w.set(a, 'creeps'); a.x += GAIT.home; a.z += within(30 - a.z, .3); b.goes(GAIT.home); this.way = Math.max(.001, (a.x - this.from) / this.long);
    if (this.shed < SHEDS.length && this.way > SHEDS[this.shed]) this.sheds(w, this.shed++);
    if (this.asked < ASKS.length && was <= ASKS[this.asked] && this.way > ASKS[this.asked]) { const n = this.asked++; w.voice('girl_home', true); w.yard?.later(96, () => { w.waif.show('sing', 80); w.cue('voice_papa_almost', w.waif.x, n ? .7 : .5, 1.1); }); }
    if (this.way >= 1) { this.part = 'man'; this.t = 0; w.play(fallsApart()); }
  }
  /** What had grown on him lets go of him, piece by piece: the iron, the boats, the bells, the lights. */
  private sheds(w: World, n: number) { const s = w.waif; w.cue(['ochain', 'oiron', 'obell', 'osink'][n], s.x, .9 - n * .08, .8); w.shake(5); s.show('pain', 26); w.say({ k: 'shed', n, x: s.x }); }

  /* ---------- a man ---------- */
  /** What falls apart there throws her back as far as the wave goes. */
  washes(w: World) { const h = w.hero, to = w.child!.x + 210; h.face = -1; h.vy = 3; h.y = Math.max(h.y, .1); h.vx = Math.max(2, Math.min(6.4, (to - h.x) / 19)); w.set(h, 'thrown'); w.cue('osweep', h.x); w.shake(6); }
  /** Where the hand has gone under somebody stands up, and he is not larger than she. */
  standsUp(w: World, a: Actor) { const m = this.man = w.person('man', a.x + 6, 34, 1, 100); this.sunk = 1; this.from = m.x; this.way = 0; this.struck = 0; w.set(m, 'bare'); w.cue('nburst', m.x); w.set(a, 'idle'); }
  /** Is it time for her to strike him? */
  private strikesHim(): boolean { return this.struck < WADE.blows.length && this.way > WADE.blows[this.struck]; }
  /** To her, through the water, and through everything she still does to him. */
  private wades(w: World) {
    const m = this.man!, h = w.hero; if (w.scene || this.part === 'over') return; this.sunk += (Math.max(0, .92 - this.way * 1.15) - this.sunk) * .03; if (m.move === 'struck') return;
    if (this.held && this.held.x > .2 && h.x - m.x > WADE.near) { w.set(m, 'wade'); m.x += WADE.step * (1 - this.sunk * .3); this.below.goes(WADE.step); this.going = true; this.way = (m.x - this.from) / WADE.far; } else { this.going = false; w.set(m, 'bare'); }
    if (this.way >= 1 || this.struck >= 2 && this.way > .8 && h.x - m.x <= WADE.near + 4) { this.goesOn('over'); w.play(sheKnows()); }
  }
  /** Her blade reaches him, and he goes on standing. */
  hurts(w: World) { const m = this.man!; if (m.move === 'struck') return; this.struck++; m.flash = 5; m.freeze = w.hero.freeze = 6; m.face = 1; w.set(m, 'struck'); m.x -= 5; w.cue('flesh', m.x); w.say({ k: 'spark', x: m.x, z: m.z, y: 30, dir: -1, kind: 'blood', big: true }); }

  /* ---------- and everything else ---------- */
  /** What stands behind the street goes where its hand goes, and looks at her. */
  fly(w: World) {
    const a = w.child!, s = w.waif, h = w.hero, b = this.below; this.t++; this.calm++; b.tick(w, this.man ?? a); if (a.move !== 'under') s.shade = Math.max(0, s.shade - .07); if (this.grip > 0) this.hangs(w, a); if (b.warm > 0) for (const q of [a, h]) if (q.z > 34) q.z -= Math.min(q.z - 34, .8); // so that there is room for them in the water
    if (this.sinksIn) { s.shade = Math.min(1, s.shade + .03); if (this.grip > 0) { this.sinksIn = false; s.shade = 0; } }
    if (w.smith.grasp) this.drags(w, w.smith.grasp); if (h.hp <= 0 && h.move === 'dying' && h.y <= 0) this.fell(w, a);
    if (this.man) { if (/^cut/.test(h.move) && w.now(h).hit && !w.scene && Math.abs(h.x - this.man.x) < 66) this.hurts(w); w.moves(this.man); if (this.man.flash > 0) this.man.flash--; if (this.nears && !this.homewards) { const far = h.x - this.man.x > WADE.hand; w.set(h, far ? 'wade' : 'bare'); if (far) h.x -= WADE.step * .7; } if (this.homewards) { for (const q of [this.man, h]) { q.face = 1; w.set(q, 'wade'); q.x += WADE.step; } b.goes(WADE.step); } this.wades(w); } if (w.scene) return; s.x += within((a.x - 34 - s.x) * .05, 2.1); if (Math.abs(h.x - s.x) > 46) s.face = h.x > s.x ? 1 : -1; const up = 1 - this.way * .42; if (this.part === 'fights' || this.part === 'knows') s.up += within(up - s.up, .004);
    if (this.part === 'fights' && this.t > HOLDS.after && a.move !== 'under' && (h.hp <= HOLDS.her || a.hp <= a.max * HOLDS.him || this.calm > HOLDS.calm) && !/^(roll|thrown)$/.test(h.move)) this.holds(w, a);
    if (this.part === 'knows' && b.down < 0 && this.calm > STILL && RESTS.test(a.move)) { b.lays(a); w.set(a, 'rests'); s.show('look', 60); }
  }
  /** She lies there. He can't do anything any more, and he can still move his hand. */
  private fell(w: World, a: Actor) { if (this.part === 'over') return; this.goesOn('over'); w.rings = []; w.storm.still(); w.waif.shade = 0; w.say({ k: 'quiet' }); w.waif.show('look'); if (!RESTS.test(a.move)) this.goes(w, a, 'lowers'); this.below.begun = true; const y = w.yard; y?.later(330, () => { w.waif.show('cry'); w.cue('osob', w.waif.x); }); y?.later(430, () => { this.below.ends = true; }); y?.later(660, () => { w.over = true; w.say({ k: 'lost' }); }); }
  /** Shows how to go on, once he has stood there long enough with her hand in his. */
  get asks() { return this.part === 'knows' && this.below.joined > 230 && this.way < .02 || this.part === 'man' && this.way < .02 && this.t > 420; }
  /** How much of the sky lies to the left of the picture. */
  behind(cam: number): number { return Math.max(0, Math.min(SKIES.most, this.sky0 + (cam - this.cam0) * SKIES.goes)); }
  /** Something else is seen for a moment. Afterwards one looks from where the way home has all of the sky before it. */
  turnsAway(w: World) { this.sky0 = SKIES.at; this.cam0 = w.cam; }
  /** He, his hand and she, as far as all three find room. */
  eye(w: World): number { if (this.look !== null) return this.look; const h = w.hero.x, a = this.man?.x ?? w.child!.x, l = Math.min(a, h, this.man ? a : w.waif.x + 30), r = Math.max(a, h), mid = (l + r) / 2 - 320; return Math.max(0, Math.min(w.wide - 640, Math.max(r + 110 - 640, Math.min(l - 90, mid)))); }
}
