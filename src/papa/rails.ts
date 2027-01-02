// The rails between the hammers and the shaft. He gets onto a wagon and strikes its brake off, and from then on nobody can stop it any more.
// The wagon stands still in the picture and the mountain runs past it: what hangs from the roof comes along the lanes, a piece of the way is missing, and where it goes down steeply everything slides.
// Whatever can hurt him hurts the others as well. What it all looks like is in cart.ts.
import { crowds, LEVELS } from './hard';
import { isSmall, type Hit, type Small } from './moves';
import { within } from './pace';
import type { Plan, Stretch } from './stretch';
import type { Actor, Wave, World } from './world';

/** The wagon in the picture: its two ends at the back board, how much further out they are in front, its first and its last wheels, the three lanes along it and how wide each of them is. */
export const WAGON = { from: 112, to: 528, flare: 32, first: 504, last: 136, lanes: [12, 37, 62], half: 13 } as const;
/** Where it ends for somebody who stands so far in front of the back board. */
export const ends = (z: number): [number, number] => { const k = WAGON.flare * Math.max(0, Math.min(74, z)) / 74; return [WAGON.from - k, WAGON.to + k]; };
/** Where its brake stands. */
export const BRAKE = { x: 482, z: 10 } as const;
/** Whoever stands at the very back (0) comes along on the other track and climbs over, whoever has 100 and a lane instead of a depth hangs in a tub and jumps out of it, everybody else drops from the gangways under the roof. Nobody comes by himself: the way there says when. */
const RIDERS: readonly Wave[] = [
  { at: 1e9, foes: [[-130, 0, 0], [150, 0, 70], [30, 40, 330, 'husk'], [-60, 0, 560, 'jailer']] },
  { at: 1e9, foes: [[150, 0, 0, 'ladler'], [-150, 0, 40], [40, 40, 300, 'husk'], [-60, 0, 500, 'jailer'], [160, 0, 760]] },
  { at: 1e9, foes: [[165, 0, 30, 'ladler'], [-150, 0, 0], [40, 101, 220, 'husk'], [-50, 102, 440, 'jailer'], [60, 100, 480, 'husk'], [-150, 0, 700, 'ladler'], [120, 0, 760]] },
  { at: 1e9, foes: [[110, 0, 0, 'bearer', true], [-150, 0, 50], [170, 0, 360, 'ladler'], [-90, 0, 560], [20, 40, 740, 'jailer'], [-150, 0, 900]] },
];

/** Iron that hangs from the roof, on a chain that runs the same way, only slower: so many ticks before it is there he hears it, how much of his speed it comes along with, so far in front of it and behind it it still strikes, and what it does to him and to the others. */
export const IRON = { warns: 84, pace: .62, rings: [84, 56, 28], half: 25 } as const;
/** What it tears out of him on each level: on the wild one he gets less of it back, so it takes less. */
const TEARS = [9, 18, 13] as const;
const STRUCK: Hit = { dmg: 16, from: 0, to: 0, depth: 0, push: 4.6, lift: 3.1, stop: 6, shake: 6, breaks: true }, SWEPT: Hit = { ...STRUCK, dmg: 30, push: 6.4, lift: 3.8, stop: 4 };
/** A piece of the way that isn't there any more: so many ticks before it he hears it, so long they are in the air, how high the wagon flies, and what it does to whoever stands on it when it comes down. */
export const GAP = { warns: 110, air: 58, high: 30 } as const;
const JOLT: Hit = { dmg: 11, from: 0, to: 0, depth: 0, push: 1.2, lift: 3.6, stop: 5, shake: 9, breaks: true }, SHAKEN: Hit = { ...JOLT, dmg: 14, lift: 4.2 };
/** How fast everything slides where it goes down, how much of that it takes for him, for how long somebody can stand at the edge of it, and what the wheels do to him. */
export const LEAN = { slides: 1.5, his: .84, holds: 34, dmg: 11, eases: 30 } as const;
/** From the other track onto the planks: so many ticks before somebody jumps his cart is to be seen, how much higher he stands there, and how hard he jumps. From how high the others come, and how high one stands in a tub. */
export const CART = { comes: 130, ledge: 48, hop: 2.2, above: 330, tub: 40 } as const;
/** The end: how long the shaft may take, how long he is in the air over it, how high, and what it costs him if he doesn't jump. So many ticks later the wagon is down there. */
export const END = { fight: 1600, waits: 54, flies: 62, high: 74, dmg: 16, falls: 120 } as const;

/** What happens in a fight, again and again, and how fast they go there. `iron`: in these lanes. `lean`: to which side, and for how long. */
type Deed = readonly [at: number, what: 'iron' | 'gap' | 'lean', how: readonly number[]];
const PARTS: readonly { v: number; every: number; deeds: readonly Deed[] }[] = [
  { v: 6.4, every: 470, deeds: [[60, 'iron', [0, 1, 2]], [290, 'iron', [0, 1]]] },
  { v: 8.4, every: 660, deeds: [[70, 'iron', [1, 2]], [230, 'gap', []], [470, 'iron', [0, 1, 2]]] },
  { v: 10.4, every: 800, deeds: [[300, 'lean', [1, 150]], [560, 'iron', [0, 1, 2]], [650, 'lean', [-1, 140]]] },
  { v: 11.6, every: 720, deeds: [[80, 'iron', [0, 1, 2]], [220, 'gap', []], [400, 'iron', [1, 2]], [490, 'lean', [1, 150]], [610, 'iron', [0, 1]]] },
];

export type Leg = 'stands' | 'rolls' | 'again' | 'fight' | 'lull' | 'ends' | 'leaps' | 'there';
/** A tub, a bucket or a crate on its chain. `bare`: the first one, which only pushes him. */
export interface Iron { x: number; lane: number; pic: number; bare: boolean; met: number[]; rides: Hung | null }
/** Somebody who comes in it, until he jumps out. */
export interface Hung { who: Small; on: number; foe: number }
/** Somebody on the other track, and the cart he comes in. `due`: ticks until he jumps. After that it falls behind. */
export interface Cart { who: Small; on: number; foe: number; x: number; to: number; due: number; v: number }
/** Somebody who has gone over the end. The mountain takes him along. */
export interface Lost { who: Small; pic: string; face: 1 | -1; x: number; z: number; y: number; v: number; under: boolean }

export class Rails implements Stretch {
  leg: Leg = 'stands'; t = 0;
  /** How fast it goes, and how far it has come. */
  v = 0; at = 0;
  /** The fight that comes next, or that is being fought. */
  next = 0;
  readonly irons: Iron[] = []; carts: Cart[] = []; lost: Lost[] = [];
  /** Lanes in which something is coming, and how many ticks it still needs until it is at the wagon. */
  called: { lanes: readonly number[]; in: number } | null = null;
  /** Where the rails end and for how long. `air`: ticks since the wheels have left them. `up`: how high they fly. */
  gap: { x: number; long: number; bare: boolean } | null = null; air = 0; up = 0;
  /** Which way it leans, -1 to 1, and for how long still. */
  lean = 0; private tips = 0; private leans = 0;
  /** No light at all but what the wheels strike from the rails, and where the long tunnel begins in which that is so. */
  dark = 0; cave = -1e9;
  /** The end of the rails for good, and where the rock begins again behind the shaft. How deep the wagon has fallen. `alone`: he jumped himself. */
  end = 1e4; brink = 1e4; fell = 0; alone = true; private from = { x: 0, z: 0 };
  /** He has done it once: he is not shown it again. */
  rolled = false; leapt = false; held = false;
  /** How long he has been standing at the edge while everything slides. */
  edge = 0; private beat = 0; private readonly slips = new Map<number, number>(); private readonly waves: readonly Wave[];

  constructor(w: World, part: number, _intro: boolean) {
    w.quiet = true; this.waves = crowds(RIDERS, w.hard); this.next = part; if (part) { this.leg = 'again'; this.v = PARTS[part].v; this.at = 4000 + part * 5000; this.rolled = this.leapt = true; this.held = part > 2; return; }
    w.yard!.put({ name: 'brake', x: BRAKE.x, z: BRAKE.z, how: 'strike', need: 3, near: 26, stays: true, each: q => { q.cue('dclang', BRAKE.x, 1.2); q.shake(3); q.say({ k: 'spark', x: BRAKE.x, z: BRAKE.z, y: 20, dir: 1, kind: 'iron', big: false }); }, done: q => this.off(q) });
  }
  private to(l: Leg) { this.leg = l; this.t = 0; }
  /** They stand on it, and it goes. */
  get rides() { return this.leg !== 'stands' && this.leg !== 'leaps' && this.leg !== 'there'; }
  /** The wheels are on the rails. */
  get runs() { return this.v > .1 && !this.air && this.rides; }
  eye() { return 0; }

  /* ---------- one tick ---------- */
  /** The brake is off, and it won't go on again. */
  private off(w: World) { w.cue('chainsnap', BRAKE.x); w.cue('liftbrake', BRAKE.x, .8); w.shake(7); this.own(w, 'off', BRAKE.x, BRAKE.z, 20); this.to('rolls'); }
  private own(w: World, what: string, x: number, z = 0, y = 0, n = 0) { w.say({ k: 'own', what, x, z, y, n }); }

  fly(w: World) {
    const h = w.hero; this.t++; this.at += this.v; if (this.leg === 'stands') return;
    if (this.rides) { this.goes(w); this.hangs(w); this.flies(w); this.tilts(w); } this.beside(w); this.behind(); this.drops(w); if (h.hp <= 0) return;
    if (h.move === 'roll' && this.irons.length) this.rolled = true;
    if (this.leg === 'rolls') this.rolls(w); else if (this.leg === 'again') { if (this.t === 20) this.comes(w, this.next); } else if (this.leg === 'lull') this.lull(w); else if (this.leg === 'fight') this.fight(w); else if (this.leg === 'ends') this.ends(w); else if (this.leg === 'leaps') this.leaps(w); else this.there(w);
  }
  /** How fast it is on its way to being. It takes its time to get there and never gets slower. */
  private goes(w: World) {
    const want = this.leg === 'ends' ? 12.4 : this.leg === 'rolls' ? Math.min(5.4, .3 + this.t * .02) : PARTS[Math.min(3, this.next)].v * (this.lean > .3 ? 1.12 : 1); if (!this.air) this.v += within(want - this.v, .035);
    const n = Math.max(9, Math.round(150 / Math.max(1, this.v))); if (this.runs && this.t % n === 0) { w.cue('gstep', this.t % (n * 2) ? WAGON.last : WAGON.first, 1.25 + this.v * .02, .6); w.shake(this.v > 8 ? 1.2 : .7); } // every joint of the rails
  }

  /* ---------- what comes along the way ---------- */
  /** Bells hang in front of whatever hangs lower than a man. */
  iron(w: World, lanes: readonly number[], bare = false, rides: Hung | null = null) {
    this.called = { lanes, in: IRON.warns }; w.cue('toll', WAGON.to + 40, 1.3, .85); const x = WAGON.to + WAGON.flare + IRON.half + this.v * IRON.pace * IRON.warns; for (const l of lanes) this.irons.push({ x: x + (1 - l) * 26, lane: l, pic: rides ? 2 : (l + this.t) % 3, bare, met: [], rides });
  }
  private hangs(w: World) {
    if (this.called) { this.called.in--; if (IRON.rings.includes(this.called.in as 56)) w.cue('toll', WAGON.to + 20, 1.3 + (84 - this.called.in) * .004, .75); if (this.called.in < -20) this.called = null; }
    for (const i of this.irons) {
      const was = i.x; i.x -= this.v * IRON.pace; if (was > WAGON.to && i.x <= WAGON.to) w.cue('gchain', WAGON.to, 1.3);
      for (const a of w.actors) {
        if (i.met.includes(a.id) || a.hp <= 0 || a.x < i.x - IRON.half || a.x > was + IRON.half || Math.abs(a.z - WAGON.lanes[i.lane]) > WAGON.half || /^(roll|floor|dying|flit\w*|kneel|wake)$/.test(a.move) || w.great) continue; i.met.push(a.id);
        const hero = a.who === 'hero', by = { ...a, id: -1, who: 'ram', move: 'idle', x: i.x + 30, struck: [] } as Actor; if (!w.hurt(a, hero ? { ...STRUCK, dmg: i.bare ? 1 : TEARS[w.hard] / LEVELS[w.hard].wound } : SWEPT, by, -1)) continue; w.cue('cslam', a.x, 1.35); this.own(w, 'struck', a.x, a.z, 40);
      }
    }
    for (let k = this.irons.length - 1; k >= 0; k--) if (this.irons[k].x < -70) this.irons.splice(k, 1);
  }
  /** Here it goes on only on the other side. */
  break(w: World, bare = false) { this.gap = { x: WAGON.first + this.v * GAP.warns, long: this.v * GAP.air, bare }; w.cue('palarm', WAGON.to, .8); w.cue('creak', WAGON.to, .7); }
  private flies(w: World) {
    const g = this.gap; if (!g) return; g.x -= this.v; const left = (g.x - WAGON.first) / this.v; if (!this.air && left > 0 && (left | 0) === 50) w.cue('palarm', WAGON.to, .9);
    if (left > 0) return; if (!this.air) { w.cue('gheave', 320, .9); w.cue('liftstop', WAGON.first, 1.4); w.shake(5); this.own(w, 'off rails', WAGON.first); }
    this.air++; const u = Math.min(1, this.air / GAP.air); this.up = GAP.high * 4 * u * (1 - u); if (u < 1) return; this.lands(w, g.bare); this.gap = null; this.air = 0; this.up = 0;
  }
  /** Iron on iron. Whoever stands on the planks just then doesn't stand there any longer. */
  private lands(w: World, bare: boolean) {
    w.cue('uslam', 320, 1.1); w.cue('liftstop', 320, 1.1); w.shake(13); w.kick(1, 5.5, 1); w.flash(.22); this.own(w, 'lands', 320); if (w.hero.y > 3) this.leapt = true;
    for (const a of w.actors) { if (a.y > 3 || a.hp <= 0 || w.great || /^(floor|dying|wake)$/.test(a.move)) continue; const hero = a.who === 'hero', by = { ...a, id: -1, who: 'ram', move: 'idle', x: a.x + a.face * 20, struck: [] } as Actor; w.hurt(a, hero ? { ...JOLT, dmg: bare ? 1 : JOLT.dmg / Math.max(1, LEVELS[w.hard].wound) } : SHAKEN, by, a.x > 320 ? 1 : -1); }
  }
  /** Down it goes, or round a bend: everything slides to one end, and the wheels scream. */
  tilt(w: World, side: number, ticks: number) { this.tips = side; this.leans = ticks; w.cue('liftbrake', side > 0 ? WAGON.to : WAGON.from, .7); w.cue('creak', 320, .8); }
  private tilts(w: World) {
    if (this.leans > 0 && --this.leans === 0) { this.tips = 0; if (this.lean) this.held = true; } this.lean += within(this.tips - this.lean, 1 / LEAN.eases); if (Math.abs(this.lean) < .02) { this.lean = this.tips; this.edge = 0; this.slips.clear(); return; }
    if (this.leans % 46 === 20) w.cue('liftbrake', this.lean > 0 ? WAGON.to : WAGON.from, 1.15 + Math.abs(this.lean) * .2); if (Math.abs(this.lean) < .5) return;
    for (const a of w.actors) {
      if (a.y > 0 || a.move === 'dying' || a.freeze > 0 || w.great) continue; const hero = a.who === 'hero'; a.x += this.lean * LEAN.slides * (hero ? LEAN.his * (a.move === 'roll' ? .3 : 1) : 1);
      const [lo, hi] = ends(a.z), out = this.lean > 0 ? a.x >= hi - 10 : a.x <= lo + 10; if (hero) { this.edge = out ? this.edge + 1 : Math.max(0, this.edge - 2); if (this.edge > LEAN.holds) this.slip(w, a); continue; }
      const n = out ? (this.slips.get(a.id) ?? 0) + 1 : 0; this.slips.set(a.id, n); if (n > LEAN.holds && isSmall(a.who)) this.over(w, a);
    }
  }
  /** Over the end, onto the wheels, and with both hands back up again. */
  private slip(w: World, h: Actor) {
    this.edge = 0; const right = this.lean > 0, level = LEVELS[w.hard].wound; h.hp = Math.max(1, h.hp - LEAN.dmg * level); h.flash = 6; w.cue('body', h.x); w.cue('liftbrake', h.x, 1.4); w.shake(7); w.kick(right ? 1 : -1, 3.5); w.say({ k: 'spark', x: h.x, z: h.z, y: 4, dir: right ? 1 : -1, kind: 'iron', big: true });
    const [lo, hi] = ends(h.z); h.x = right ? hi - 12 : lo + 12; h.y = .1; h.vy = 4.6; h.vx = right ? -3.6 : 3.6; w.set(h, 'thrown');
  }

  /* ---------- who gets on ---------- */
  /** They come alongside, each in his own cart, and from then on it is a fight. */
  comes(w: World, n: number) {
    this.next = n; w.cue('jkeys', 420, .9); for (const [k, f] of this.waves[n].foes.entries()) if (f[1] === 0) { const to = 320 + f[0], x = to < 320 ? -90 : 730; this.carts.push({ who: f[3] ?? 'fisher', on: n, foe: k, x, to, due: CART.comes + 8 + f[2], v: 0 }); } else if (f[1] >= 100) { const l = f[1] - 100, need = IRON.warns + (WAGON.to + WAGON.flare + IRON.half + (1 - l) * 26 - 320 - f[0]) / (PARTS[n].v * IRON.pace); w.yard!.later(Math.max(1, Math.round(CART.comes + 8 + f[2] - need)), q => this.iron(q, [l], false, { who: f[3] ?? 'fisher', on: n, foe: k })); }
    w.yard!.later(CART.comes, q => { q.quiet = false; q.rush(n); this.beat = 0; this.to('fight'); });
  }
  private beside(w: World) {
    for (const c of this.carts) {
      if (--c.due > 0) { if (c.due === 96) w.cue('gwheel', c.to < 320 ? 40 : 600, 1.4); if (c.due < 100) c.x += (c.to - c.x) * .07; continue; } // he waits beside it until it is his turn
      if (c.due < -16) { c.v += this.rides ? .13 + c.foe * .03 : 0; c.x -= c.v; } if (c.due === -20) w.cue('liftbrake', c.x, 1.3); // nobody drives it any more
    }
    this.carts = this.carts.filter(c => c.x > -110);
  }
  enters(w: World, a: Actor) {
    if (a.z > 74) { a.z = WAGON.lanes[a.z - 100]; const t = this.irons.find(q => q.rides && q.rides.on === w.wave && q.rides.who === a.who && q.x > WAGON.from + 20 && q.x < WAGON.to - 20); if (t) { t.rides = null; t.met.push(a.id); a.x = t.x; a.z = WAGON.lanes[t.lane]; a.y = CART.tub; a.vy = 3; a.face = w.hero.x > a.x ? 1 : -1; a.wait = 30 + w.rand() * 30; w.set(a, 'walk'); w.cue('gchain', a.x, .9); w.cue('dclang', a.x, .8); this.jumps.add(a.id); return; } }
    const c = this.carts.find(q => q.on === w.wave && Math.abs(q.to - a.x) < 1 && q.due < 6 && q.due > -9); if (!c) { a.y = CART.above; a.vy = 0; if (a.who !== 'husk') w.set(a, 'thrown'); w.cue('gchain', a.x, 1.3); return; }
    c.due = 0; a.z = 0; a.y = CART.ledge; a.vy = CART.hop; a.wait = 26 + w.rand() * 40; w.set(a, 'walk'); w.cue('gstep', a.x, 1.3); this.jumps.add(a.id);
  }
  private readonly jumps = new Set<number>();
  /** Whoever jumps over comes down a step into the wagon. */
  private drops(w: World) { for (const id of this.jumps) { const a = w.actors.find(q => q.id === id); if (!a || a.hp <= 0 || a.y <= 0) { this.jumps.delete(id); if (a) { w.cue('gstep', a.x); w.shake(1.5); } continue; } if (a.move === 'walk' && a.z < 16) a.z = Math.min(16, a.z + .5); } }

  /* ---------- the ends of the wagon ---------- */
  holds(w: World, a: Actor) {
    const [lo, hi] = ends(a.z); if (this.leg === 'stands') { a.x = Math.max(18, Math.min(hi - 9, a.x)); return; } if (this.leg === 'leaps') return; if (this.leg === 'there') { a.x = Math.max(this.brink + 10, w.yard!.edge ? a.x : Math.min(596, a.x)); return; }
    if (a.who === 'hero' || !isSmall(a.who)) { a.x = Math.max(lo + 9, Math.min(hi - 9, a.x)); return; } if (a.y > 0 && /^(thrown|flung)$/.test(a.move)) return;
    if ((a.x < lo - 2 || a.x > hi + 2) && /^(thrown|flung|floor|dying)$/.test(a.move)) { this.over(w, a); return; } a.x = Math.max(lo + 9, Math.min(hi - 9, a.x));
  }
  /** Nobody climbs back up there but he. */
  private over(w: World, a: Actor) { const under = a.x > 320; this.lost.push({ who: a.who as Small, pic: w.now(a).pic, face: a.face, x: a.x + (under ? 12 : -12), z: a.z, y: 0, v: 1.5, under }); a.gone = true; a.hp = 0; w.cue('flit', a.x, .7); w.cue('body', a.x, .8); if (under) { w.shake(5); w.cue('dclang', WAGON.first, .8); } }
  private behind() { for (const l of this.lost) { l.v += .4; l.y = Math.min(34, l.y + l.v); l.x -= this.leg === 'leaps' || this.leg === 'there' ? 0 : this.v * .9; } this.lost = this.lost.filter(l => l.x > -80); }

  /* ---------- the way itself ---------- */
  /** At first he is alone on it, and what hangs there only pushes him. */
  private rolls(w: World) {
    const t = this.t; if (t === 26) { w.cue('gchain', 320, .8); w.cue('gwheel', 320); w.shake(3); } if (t === 210) this.iron(w, [0, 1, 2], true); if (t === 420) this.iron(w, [0, 1, 2], !this.rolled); if (t === 580) this.comes(w, 0);
  }
  private fight(w: World) {
    const p = PARTS[this.next], n = this.beat++ % p.every; for (const [at, what, how] of p.deeds) if (at === n) { if (what === 'iron') this.iron(w, how); else if (what === 'gap') this.break(w); else this.tilt(w, how[0], how[1]); }
    if (this.next === 3 && this.t > END.fight) { this.to('ends'); return; } if (this.t < 30 || w.locked) return; w.quiet = true; this.next++; if (this.next === 2) this.cave = this.at; this.to(this.next > 3 ? 'ends' : 'lull');
  }
  private lull(w: World) {
    const t = this.t; if (this.next === 1) { if (t === 90) this.break(w, true); if (t === 400) this.comes(w, 1); return; }
    if (this.next === 2) { this.dark += within((t > 70 && t < 540 ? 1 : 0) - this.dark, .02); if (t === 60) w.cue('creak', 320, .6); if (t === 470) this.tilt(w, 1, 190); if (t === 560) this.comes(w, 2); return; } // for a while there is nothing but the wheels
    if (t === 100) this.comes(w, 3);
  }

  /* ---------- the end of the rails ---------- */
  /** All the bells that are left. The rails end, and this time there is nothing on the other side that a wagon could land on. */
  private ends(w: World) {
    const t = this.t, h = w.hero; this.dark = 0; if (t < 190 && t % 24 === 4) w.cue('toll', WAGON.to + 30, 1.5, .6);
    if (this.end > 9e3) { if (t < 70 || this.gap || this.irons.some(i => i.x > WAGON.from)) return; // first what is still on its way
      this.tips = 0; this.leans = 0; this.end = WAGON.first + this.v * 120; w.cue('palarm', WAGON.to, .7); return;
    }
    if (w.great && (this.fell || this.end - this.v <= WAGON.first)) return; // it waits until he has done with them
    this.end -= this.v; if (this.end > WAGON.first) return; if (!this.fell) { w.cue('liftstop', WAGON.first, 1.2); w.cue('gheave', 320, .7); w.shake(8); this.own(w, 'off rails', WAGON.first); w.quiet = true; } this.fell++;
    if (h.y > 2 && h.vy > 0) this.away(w, true); else if (this.fell > END.waits) this.away(w, false);
  }
  /** He lets go of it. Everybody else goes down with it. */
  private away(w: World, alone: boolean) {
    const h = w.hero; this.alone = alone; this.from = { x: h.x, z: h.z }; this.leapt = true; this.brink = h.x + this.v * END.flies - 34; this.to('leaps'); w.locked = false; w.quiet = true; w.slow = Math.max(w.slow, 40); w.cue(alone ? 'jump' : 'effort', h.x); w.cue('flit', h.x, .6);
    if (!alone) { h.hp = Math.max(1, h.hp - END.dmg * LEVELS[w.hard].wound); h.flash = 6; w.set(h, 'thrown'); w.cue('body', h.x); } this.carts = []; for (const a of w.actors) if (a !== h) { this.lost.push({ who: a.who as Small, pic: w.now(a).pic, face: a.face, x: a.x, z: a.z, y: 0, v: 0, under: false }); a.gone = true; }
  }
  private leaps(w: World) {
    const h = w.hero, u = Math.min(1, this.t / END.flies); this.brink -= this.v; this.end -= this.v; this.fell++; h.x = this.from.x + Math.sin(u * 1.57) * 26; h.face = 1; h.y = Math.max(.1, END.high * 4 * u * (1 - u)); h.vy = END.high * 4 * (1 - 2 * u) / END.flies; for (const l of this.lost) l.y += l.v; if (this.t === 42) { w.cue('cslam', 560, .8); w.cue('dclang', 560, .7); w.shake(9); this.own(w, 'smash', 560); } // it meets the rock on the other side
    if (u < 1) return; h.y = 0; h.vy = 0; h.vx = 0; w.set(h, this.alone ? 'land' : 'floor'); w.cue('body', h.x); w.shake(9); this.own(w, 'lands', h.x); this.to('there');
  }
  /** He stands on rock again, and far below it is still on its way. */
  private there(w: World) {
    const t = this.t; this.v *= .86; if (this.v < .05) this.v = 0; this.brink -= this.v; this.end -= this.v; if (t < 26) w.hero.vx = 0; if (t === 40) this.lost = []; for (const [at, level] of [[34, .5], [60, .3], [84, .16]]) if (t === at) w.say({ k: 'cue', name: 'dclang', x: 120, pitch: .9 - at * .002, level }); if (t === END.falls) { w.cue('uslam', 60, .5); w.cue('under', 60, .7); w.shake(3); this.own(w, 'below', this.brink); } if (t === END.falls + 60) w.yard!.edge = true; // nobody gets out before he has heard it
  }
  tune(w: World): readonly [string, number, number] { const loud = this.rides && w.hero.hp > 0 && (this.leg === 'fight' || this.leg === 'again' || this.leg === 'ends' || this.leg === 'lull' && this.next !== 2 || this.carts.length > 0); return [loud && !this.fell ? 'chase' : '', this.leg === 'lull' ? .7 : 1, 0]; }
  /** The wheels on the rails, the wind, and the fires they pass. In the air only the wind is left. */
  hum(): Readonly<Record<string, number>> { const k = Math.min(1, this.v / 11); return { mill: this.runs ? .2 + k * .55 : 0, plunge: this.air || this.leg === 'leaps' ? .9 : k * k * .4, forge: this.dark > .5 || this.leg === 'there' ? 0 : .35, shaft: this.leg === 'there' ? .7 : 0 }; }
}
export const RAILS: Plan = {
  wide: 660, starts: [44, 300, 300, 300], waves: RIDERS, mood: 'hope', rage: 60, line: 236, air: ['#2a1410', .12], back: ['#ffb06a', .8], echo: 0.24, beds: {}, far: [['hchain', .3], ['creak', .6]],
  art: ['rails-wall', 'rails-fast', 'lift-far'], pieces: true, thumb: { pan: -250, put: [] }, parts: 4, begins: (w, part, intro) => new Rails(w, part, intro),
};
