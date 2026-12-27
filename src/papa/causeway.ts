// The causeway out to the prison. Once somebody lit the lamps here every evening, for those who were still out on the water. Nobody has for three years.
// He takes the flame from the first of them and carries it from post to post. As long as he holds the light he has no hand free for the sword.
// The drowned stay at the edge of the light, and the more of them stand around it the smaller it gets. The sea fears nothing. What it looks like is in posts.ts.
import { crowds, LEVELS } from './hard';
import type { Hit } from './moves';
import { within } from './pace';
import type { Script } from './scenes';
import type { Plan, Stretch } from './stretch';
import type { Actor, Pad, Wave, World } from './world';

/** Where the posts stand, how far from the wall of the street, how near he has to be, and how long the way is. The first one has never gone out. */
export const CAUSE = { posts: [220, 590, 1010, 1470, 1950, 2430], foot: 16, near: 36, wide: 2760 } as const;
/** How far a light reaches: on its post, on the stones, in his hand. How much of it is left when they stand all around it. And how much faster than an exhausted man he walks with it. */
export const REACH = { post: 126, stones: 98, hand: 86, least: .4, pace: .58 } as const;
/** The sea: from which post on it comes, how long it draws its breath, how many ticks it runs over the stones and off them again, and how long it is quiet. */
export const TIDE = { from: 2, breath: 150, runs: 42, off: 78, rest: 400 } as const;
/** He looks back: when he has turned round, how long the fog takes, when each light comes out of it, the nearest first and last of all the one before his village, and when it closes again. And where in the picture he stands. */
export const BACK = { turns: 66, fades: 40, fires: [128, 156, 186, 218, 254, 296], ends: 424, x: 520, z: 26 } as const;
/** Who comes out of the water, and when he is where. */
const COMES: readonly Wave[] = [
  { at: 730, foes: [[170, 24, 0, 'fisher'], [205, 54, 50, 'fisher']] },
  { at: 870, foes: [[180, 46, 0, 'fisher'], [-180, 22, 60, 'fisher'], [210, 18, 130, 'fisher']] },
  { at: 1170, foes: [[180, 20, 0, 'hound'], [200, 56, 40, 'fisher']] },
  { at: 1320, foes: [[190, 34, 0, 'fisher'], [-170, 54, 40, 'hound'], [210, 60, 120, 'fisher']] },
  { at: 1610, foes: [[210, 36, 0, 'bearer'], [-190, 20, 90, 'fisher']] },
  { at: 1780, foes: [[200, 20, 0, 'fisher'], [-180, 56, 60, 'hound'], [215, 50, 130, 'hound']] },
  { at: 2090, foes: [[160, 36, 0, 'shrike'], [-190, 20, 80, 'fisher'], [200, 60, 120, 'fisher']] },
  { at: 2260, foes: [[205, 34, 0, 'bearer'], [150, 56, 70, 'shrike'], [-190, 20, 150, 'fisher']] },
];
/** Who doesn't come into the light. Whoever carries a door in front of him doesn't see it, and whoever comes from above falls into it. */
const FEARS = /^(fisher|hound|whaler|wretch|husk|echo|lurer)$/;
const WASH: Hit = { dmg: 16, from: 0, to: 0, depth: 0, push: 5, lift: 3.4, stop: 5, shake: 7, breaks: true }, FIRST: Hit = { ...WASH, dmg: 7 }, SWEPT: Hit = { ...WASH, dmg: 46 }, FLARE: Hit = { dmg: 15, from: 0, to: 0, depth: 0, push: 6, lift: 2.6, stop: 4, shake: 3, breaks: true };
const NONE: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };

export const CAUSEWAY: Plan = {
  wide: CAUSE.wide, starts: [70, ...CAUSE.posts.slice(1, 5).map(x => x - 30)], waves: [], mood: 'cold', line: 240, air: ['#10222c', .2], echo: .12, beds: { sea: .8, wind: .5 }, far: [['toll', .16], ['creak', .3], ['grattle', .3]],
  art: ['causeway-wave', 'causeway-back'], pieces: true, back: ['#b4cbe8', .85, 'top'], glints: [{ on: 'far', at: [430, 118, 96, 96], n: 40, color: '#c9d8e8' }, { on: 'far', at: [0, 150, 1080, 88], n: 46, color: '#8fa3bc' }, { on: 'floor', at: [0, 250, 1080, 84], n: 30, color: '#93a8c0' }], wet: .8,
  thumb: { pan: -20, put: [] }, parts: 5, begins: (w, part, intro) => new Causeway(w, part, intro),
};

export class Causeway implements Stretch {
  /** How many posts burn besides the first, and for how many ticks each of them has: less than nothing while it is dark. */
  lit: number; readonly since: number[];
  /** The light he carries: in his hand, on the stones, or neither. How brightly it burns, 0 to 1, and for how long he has had it. */
  hand = false; down: { x: number; z: number; t: number } | null = null; glow = 1; took = 999;
  /** Where it went out last, and how long ago. How often that was. */
  out: { x: number; z: number; y: number; t: number } | null = null; lost = 0;
  /** The sea: less than nothing while it draws its breath, then ticks since it broke over the stones. */
  tide: number | null = null; private calm = 170; private readonly wet = new Set<number>();
  /** He holds on to a post, and how often he has while the sea ran over him. How often he has put the light down. */
  held = 0; set = 0;
  /** He looks back. Then he goes. */
  looks = false; done = false; private ends = -1;
  /** How often the sea has come, and whether it has had him yet: the first time it only takes his feet away. */
  private risen = 0; private had = false;
  private readonly waves: readonly Wave[]; private readonly came = new Set<number>(); private queue: { in: number; dx: number; z: number; who?: Wave['foes'][number][3]; grim?: boolean }[] = [];
  private alone = 0; private readonly water: Actor; private catches = false;

  constructor(w: World, part: number, intro: boolean) {
    this.lit = part; this.since = CAUSE.posts.map((_, i) => i <= part ? 999 : -1); w.wave = part; this.waves = crowds(COMES, w.hard); this.water = w.person('fisher', 0, 0, 1, 1);
    COMES.forEach((g, i) => { if (g.at < CAUSE.posts[part]) this.came.add(i); }); if (intro) w.play(this.comes());
  }
  private comes(): Script { return { len: 150, beats: [{ at: 0, act: w => { w.lead = 134; } }, { at: 100, act: w => { w.cue('toll', CAUSE.wide, .8); } }], done: () => { /* now it is his */ } }; }

  /* ---------- light ---------- */
  /** The one he carries or has put down, and how far it reaches just now. */
  light(w: World): { x: number; z: number; r: number } | null {
    const k = REACH.least + (1 - REACH.least) * this.glow, h = w.hero; return this.hand ? { x: h.x + h.face * 10, z: h.z, r: REACH.hand * k } : this.down ? { x: this.down.x, z: this.down.z, r: REACH.stones * k } : null;
  }
  /** Every light there is. */
  lights(w: World) { const l = this.light(w), all = CAUSE.posts.filter((_, i) => this.since[i] >= 0).map((x, i) => ({ x, z: CAUSE.foot as number, r: REACH.post * Math.min(1, (this.since[i] + 6) / 26) })); return l ? [...all, l] : all; }
  /** The post he stands at, or -1. */
  at(w: World) { const h = w.hero; return h.z > 58 ? -1 : CAUSE.posts.findIndex(x => Math.abs(x - h.x) < CAUSE.near); }
  /** One that is still dark, if he stands at it with the light in his hand. */
  dark(w: World) { return this.hand && !this.catches && this.at(w) > this.lit; }
  /** Where he could take a light: from the stones, or from a post that burns. Not while somebody is at him. */
  takes(w: World): 'stones' | 'post' | null {
    const h = w.hero, d = this.down; if (this.hand || h.y > 0 || h.hp <= 0 || w.scene || this.looks || this.done) return null; const i = this.at(w);
    if (w.foes().some(f => Math.abs(f.x - h.x) < 92 && Math.abs(f.z - h.z) < 34 && f.move !== 'rise')) return null; if (d && Math.abs(d.x - h.x) < 34 && Math.abs(d.z - h.z) < 26) return 'stones'; return i >= 0 && this.since[i] >= 0 ? 'post' : null;
  }
  /** It goes out. */
  private douse(w: World, x: number, z: number, y: number) { this.hand = false; this.down = null; this.out = { x, z, y, t: 0 }; this.lost++; w.cue('candle', x); w.cue('quench', x, 1.5); }

  /* ---------- what his keys do ---------- */
  keys(w: World, p: Pad): Pad {
    const h = w.hero, free = h.y <= 0 && (/^(idle|walk|run|land|guard|hold)$/.test(h.move) || !!w.now(h).free); if (this.looks) return NONE;
    if (!this.hand) { const from = free && !p.guard ? this.takes(w) : null; if (from && w.take('attack')) this.take(w, from); return p; }
    w.take('jump'); w.take('rage'); w.take('swap');
    if (free && w.take('attack')) { if (this.dark(w)) this.kindle(w); else this.put(w); }
    if (p.guard) return { ...NONE, guard: true }; const len = Math.hypot(p.x, p.z), k = len > .2 ? Math.min(.55, len) / len : 0;
    if (k && h.move === 'walk') { h.t += REACH.pace; h.x += p.x * k / .55 * REACH.pace; h.z += p.z * k / .55 * REACH.pace * .62; } return { ...NONE, x: p.x * k, z: p.z * k };
  }
  private take(w: World, from: 'stones' | 'post') {
    const h = w.hero, x = from === 'post' ? CAUSE.posts[this.at(w)] : this.down!.x; if (Math.abs(x - h.x) > 4) h.face = x > h.x ? 1 : -1; h.vx = 0; h.move = ''; w.set(h, from === 'post' ? 'grasp' : 'pick'); if (from === 'post') { if (this.down) this.douse(w, this.down.x, this.down.z, 8); this.glow = 1; w.cue('eglow', x, 1.5); }
    w.cue('latch', x, 1.5); this.hand = true; this.down = null; this.out = null; this.took = 0;
  }
  private put(w: World) { const h = w.hero; this.hand = false; this.set++; this.down = { x: h.x + h.face * 13, z: Math.min(72, h.z + 2), t: 0 }; h.vx = 0; h.move = ''; w.set(h, 'pick'); w.cue('clack', h.x, .8); }
  private kindle(w: World) {
    const h = w.hero, i = this.at(w), x = CAUSE.posts[i]; this.catches = true; if (Math.abs(x - h.x) > 4) h.face = x > h.x ? 1 : -1; h.vx = 0; h.move = ''; w.set(h, 'grasp'); w.cue('latch', x, 1.3);
    w.yard!.later(13, () => {
      this.catches = false; for (let j = this.lit + 1; j <= i; j++) this.since[j] = 0; this.lit = i; this.glow = 1; w.cue('eburst', x, 1.25); w.cue('eglow', x); w.say({ k: 'own', what: 'lit', x, z: CAUSE.foot, y: 74, n: i }); h.hp = Math.min(h.max, h.hp + 26 * LEVELS[w.hard].heal); w.say({ k: 'mend', x: h.x, z: h.z });
      const last = i === CAUSE.posts.length - 1; if (!last) w.wave = i; for (const f of w.foes()) { if (last) { f.hp = 0; f.y = 0; f.daze = 0; w.set(f, 'dying'); } else if (Math.abs(f.x - x) < REACH.post) { this.water.x = f.x - f.face * 30; w.hurt(f, FLARE, this.water, f.x > x ? 1 : -1); } }
      if (i >= TIDE.from && !this.risen) this.calm = 60; if (last) { this.queue = []; this.ends = 0; if (this.tide !== null && this.tide < -60) this.tide = null; }
    });
  }

  /* ---------- the sea ---------- */
  /** He holds on to a post. */
  grips(w: World) { return /^(guard|hold|block)$/.test(w.hero.move) && this.at(w) >= 0; }
  private sea(w: World) {
    const h = w.hero; if (this.tide === null) { if (this.lit < TIDE.from || this.lit === CAUSE.posts.length - 1 || h.hp <= 0 || --this.calm > 0) return; this.tide = -TIDE.breath; this.risen++; w.cue('seabreath', h.x, .62, 2.2); w.cue('creak', h.x, .7, 1.5); return; }
    const t = ++this.tide; if (t === -86) w.cue('under', h.x, .7, 1.3); if (t === -34) w.cue('seasurge', h.x, .72, 1.8); if (t === 0) { w.cue('ohurt', h.x, .8); w.cue('seastroke', h.x, .5, 2); w.shake(7); }
    if (t >= 0 && t < TIDE.runs) {
      const front = -10 + t * 3; if (t % 5 === 0) w.shake(3); if (this.down && this.down.z <= front) this.douse(w, this.down.x, this.down.z, 6);
      for (const a of [...w.actors]) {
        if (a.z > front || a.y > 60 || a.hp <= 0 || a.move === 'dying') continue; const his = a === h; if (his && this.grips(w)) { if (!this.wet.has(a.id)) { this.wet.add(a.id); this.held++; w.cue('block', a.x, .7); w.cue('wade', a.x); } if (t % 6 === 0) w.wet(a.x - 8, a.z, 30); continue; }
        if (this.wet.has(-a.id)) continue; this.wet.add(-a.id); const dir = w.rand() < .5 ? 1 : -1; this.water.x = a.x - a.face * 30; if (his && this.hand) this.douse(w, a.x, a.z, 30); a.z = Math.min(74, a.z + 18); w.hurt(a, his ? this.had ? WASH : FIRST : SWEPT, this.water, dir); if (his) this.had = true; w.wet(a.x, a.z, 20);
      }
    }
    if (t >= TIDE.runs + TIDE.off) { this.tide = null; this.wet.clear(); this.calm = TIDE.rest + Math.floor(w.rand() * 130) - this.lit * 25; }
  }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const h = w.hero; this.took++; this.since.forEach((s, i) => { if (s >= 0) this.since[i]++; }); if (this.down) this.down.t++; if (this.out) this.out.t++; if (this.looks || w.scene) return;
    if (this.hand && /^(hurt|thrown|floor|dying|caught|gripped|dragged)$/.test(h.move)) { this.hand = false; this.down = { x: h.x + h.face * 8, z: h.z, t: 0 }; w.cue('clack', h.x, .7); }
    this.sea(w); if (h.hp <= 0) return; if (this.ends >= 0) { if (++this.ends > 110 && this.tide === null && h.y <= 0 && /^(idle|walk|run|land|guard|hold)$/.test(h.move)) { this.ends = -1; this.looks = true; w.play(this.back()); } return; }
    const l = this.light(w), all = w.foes();
    if (l) { const near = all.filter(f => FEARS.test(f.who) && f.move !== 'rise' && f.y < 20 && Math.hypot(f.x - l.x, (f.z - l.z) * 1.5) < l.r + 40).length; this.glow = Math.max(0, Math.min(1, this.glow + (near ? -near * (this.hand ? .0034 : .0008) : .009))); }
    for (const f of all) {
      if (w.tick % 2 && f.wait > 0 && FEARS.test(f.who) && this.lights(w).some(q => Math.abs(f.x - q.x) < q.r + 30)) f.wait++; const d = this.down; if (!d) continue; const hit = w.now(f).hit, dx = d.x - f.x;
      if (hit && f.y < 40 && dx * f.face > hit.from - 4 && dx * f.face < hit.to + 4 && Math.abs(d.z - f.z) < hit.depth + 2) { this.douse(w, d.x, d.z, 6); w.cue('clack', d.x, .6); continue; }
      if (f.who === 'bearer' && f.move === 'walk') { if (f.wait <= 0 && Math.abs(dx) < 46 && Math.abs(d.z - f.z) < 13) { f.face = dx > 0 ? 1 : -1; w.set(f, 'chop'); } else { f.x += Math.sign(dx) * .4; f.z += within(d.z - f.z, .4); } } // it is the light he has come for
    }
    this.waves.forEach((g, i) => { if (!this.came.has(i) && h.x > g.at) { this.came.add(i); for (const [dx, z, after, who, grim] of g.foes) this.queue.push({ in: 8 + after, dx, z, who, grim }); } });
    for (const q of this.queue) if (--q.in <= 0) w.drown(h.x + q.dx, q.z, undefined, q.who, q.grim); this.queue = this.queue.filter(q => q.in > 0);
    this.alone = l || !this.lit || this.at(w) >= 0 || this.done ? 0 : this.alone + 1; if (this.alone > 280 && all.length < 2) { this.alone = 90; w.drown(h.x - h.face * 190, 20 + Math.floor(w.rand() * 40)); } // out there without a light nobody is alone for long
  }
  holds(w: World, a: Actor) {
    if (a === w.hero || !FEARS.test(a.who) || a.y > 0 || !/^(walk|stand|idle)$/.test(a.move)) return;
    for (const l of this.lights(w)) { const dz = (a.z - l.z) * 1.5, dx = a.x - l.x, need = Math.sqrt(Math.max(0, l.r * l.r - dz * dz)); if (Math.abs(dx) < need) a.x += (dx >= 0 ? 1 : -1) * Math.min(2.5, need - Math.abs(dx)); }
  }

  /* ---------- the way back ---------- */
  private back(): Script {
    const up = BACK.turns + BACK.fades, down = BACK.ends + BACK.fades;
    return { len: down + BACK.fades, brief: [[BACK.turns, BACK.fires[5] + 40], [BACK.ends, down + BACK.fades]], beats: [
      { at: 0, act: v => { v.hero.vx = 0; v.set(v.hero, 'idle'); v.cue('cloth', v.hero.x); } }, { at: 34, act: v => { v.hero.face = -1; v.cue('step', v.hero.x); } },
      { at: up, act: v => { v.hero.z = BACK.z; v.cam = this.eye(v); } }, ...BACK.fires.map((at, i) => ({ at, act: (v: World) => v.cue('eglow', v.hero.x, 1 - i * .07, .35) })), { at: down, act: v => { v.hero.face = 1; v.cam = this.eye(v); } },
    ], done: v => { this.looks = false; this.done = true; v.quiet = true; v.hero.face = 1; v.yard!.edge = true; } };
  }
  /** While the whole row is to be seen: for how long he has been looking. Otherwise null. */
  seen(w: World) { const t = w.scene?.t ?? 0; return this.looks && t >= BACK.turns + BACK.fades && t < BACK.ends + BACK.fades ? t : null; }
  /** How thick the fog is, 0 to 1. It closes twice: before the picture changes, and before it is with him again. */
  fog(w: World) { const t = w.scene?.t ?? 0, near = (at: number) => 1 - Math.abs(t - at - BACK.fades) / BACK.fades; return this.looks ? Math.max(0, near(BACK.turns), near(BACK.ends)) : 0; }
  eye(w: World) { const h = w.hero; return Math.max(0, Math.min(w.wide - 640, this.seen(w) !== null ? h.x - BACK.x : h.x - 320 + h.face * 26 + (this.hand ? h.face * 20 : 0))); }
  tune(w: World): readonly [string, number, number] { return w.foes().length && !w.scene && w.hero.hp > 0 ? ['fight', 1, 0] : ['', 1, 1]; }
  hum(w: World) { const t = this.tide, k = t === null ? 0 : t < 0 ? (t + TIDE.breath) / TIDE.breath * .7 : t < TIDE.runs ? 1 : Math.max(0, 1 - (t - TIDE.runs) / TIDE.off) * .8, l = this.light(w) ?? CAUSE.posts.map((x, i) => ({ x, r: this.since[i] })).find(p => p.r >= 0 && Math.abs(p.x - w.cam - 320) < 200); return { flood: k, blaze: l ? .12 : 0 }; }
}
