// Where the chain comes from that moves every door of the prison: out of a wheel in which somebody walks. He comes up behind the water, past a cell in which a child is crying.
// What the man can't get through the boy gets through: he opens the door from the other side, and in the hall of the scales he puts on the one pan what the man on the other is too heavy for.
// Then the wheel, with Morrow in it (drum.ts, gaoler.ts). When he walks no more the chain runs out, and the wheel tears itself loose and rolls with the two of them through every wall down to the sea (loose.ts).
// The boy is in urchin.ts, the pans are in scales.ts, what it all looks like is in spokes.ts.
import { DOOR, hangs } from './keys';
import { Drum, DRUM } from './drum';
import { CELL } from './land';
import { Level, type Foe, type Site } from './level';
import { Loose } from './loose';
import { Scales } from './scales';
import type { Plan } from './stretch';
import { Urchin } from './urchin';
import type { Actor, World } from './world';

const LEFT = -8, COLS = 114, LOW = 20, PIT = 7, TOP = 32;
const PLACE: Site['boxes'] = [
  [LEFT, COLS, 0, 60],
  // the row under his own: he comes out of the water, a cell with a wall that is thinner than the others, and a door
  [LEFT + 1, 34, LOW, 27, ' '], [LEFT + 1, -4, LOW - 6, LOW, ' '],
  // the hall of the scales
  [34, 66, PIT, 50, ' '], [34, 40, PIT, LOW], [34, 41, TOP - 1, TOP], [60, 66, PIT, TOP], [47, 50, 10, 11, '='], [50, 53, 13, 14, '='], [47, 50, 16, 17, '='],
  // the way to the wheel, and the pit it hangs in
  [66, 81, TOP, 39, ' '], [80, 112, 0, 56, ' '], [80, 81, 20, TOP],
];
const ROOMS: Site['rooms'] = [{ x0: 80, x1: 112, y0: 14, y1: 60, low: 500 }, { x0: 34, x1: 66, y0: PIT - 1, y1: 50 }, { x0: LEFT, x1: 34, y0: 13, y1: 30 }, { x0: 66, x1: 98, y0: TOP - 1, y1: 44 }];
/** The middle of the wheel, and how high its lowest point is. */
export const WHEEL = { x: 96 * CELL, y: 514 } as const;
/** Where he begins: out of the water, before the scales, at the fire, and in the wheel when nothing holds it any more. In fields. */
export const BEGINS = [[-2.4, LOW], [35.2, LOW], [68, TOP], [96, 25.7]] as const;
export const HEARTHS = [{ x: 71.4, y: TOP }] as const;
const FOES: readonly Foe[] = [{ who: 'wretch', x: 28.6, y: LOW, face: -1 }, { who: 'jailer', x: 31.6, y: LOW, face: -1 }, { who: 'jailer', x: 55.6, y: PIT, face: -1, way: 2 }, { who: 'wretch', x: 46, y: PIT, face: -1 }, { who: 'wretch', x: 50.6, y: PIT, face: 1 }];
export const STARS = [{ x: 58 * CELL, y: PIT * CELL + 28 }] as const;
const SITE: Site = { left: LEFT, cols: COLS, high: 60, boxes: PLACE, rooms: ROOMS, begins: BEGINS, foes: FOES, sea: -999, gaps: [], pools: [], rings: [], rotten: [], stars: STARS, hearths: HEARTHS, thorns: [], strong: { jailer: 44, wretch: 20 }, nests: [{ x: 63.4, y: 38, face: -1, lo: 20, hi: 44, x0: 44, x1: 64 }] };
/** The wall behind which somebody cries: where it is, and how many blows it takes. The door of that cell, and the hole beside it. Where he pulls it up from the other side. */
export const WALL = { x: 12.4 * CELL, thick: 30, blows: 4 } as const, CELL_DOOR = { x: 22.4 * CELL, at: LOW * CELL, h: 6 * CELL } as const, HOLES = [{ x: 21.2 * CELL, y: LOW * CELL }, { x: 23.7 * CELL, y: LOW * CELL }, { x: 33.2 * CELL, y: LOW * CELL }, { x: 35 * CELL, y: TOP * CELL }, { x: 65 * CELL, y: TOP * CELL }, { x: 67.4 * CELL, y: TOP * CELL }] as const, LEVER = 25.4 * CELL;
/** The pans: how high they hang when nothing lies on them, and how far they go. And where the iron balls lie. */
export const PANS = { left: 41.2 * CELL, right: 54.4 * CELL, w: 5.4 * CELL, mid: LOW * CELL, way: 12 * CELL, drum: 48 * CELL, top: 49 * CELL } as const, HEAP = 39.6 * CELL;
/** The gate that falls behind him when he is in the wheel, and where that ledge ends. */
export const SHUT = { x: 79.4 * CELL, at: TOP * CELL, h: 7 * CELL, ledge: 81 * CELL } as const;
/** How still it has to be before he comes out, and how long he pushes at one ball. */
const TRUSTS = 34, PUSHES = 34, SOBS = 200, LIFE = 620;
/** After he has been left alone it is quiet for so long, and then the chain runs out for so long. */
export const RUNS_OUT = { quiet: 90, goes: 250 } as const;

export class Tread extends Level {
  readonly drum: Drum; readonly imp: Urchin; readonly scales: Scales; loose: Loose | null = null;
  /** How far each gate is down. */ readonly shut = { cell: 1, back: 0 }; /** Ticks since the wall fell, -1: it still stands. */ open = -1; blows = 0;
  /** What is going on in the wheel. */ part: 'way' | 'treads' | 'fight' | 'after' | 'loose' = 'way'; /** Ticks since that began. */ since = 0; /** For how long nobody has struck a blow. */ still = 0;
  constructor(w: World, part: number, _intro: boolean) {
    super(w, SITE); const l = this.land, slab = (...q: Parameters<Tread['slab']>) => { const s = this.slab(...q); l.slabs.push(s); return s; };
    slab('wall', WALL.x - WALL.thick / 2, WALL.thick, CELL_DOOR.at + CELL_DOOR.h + CELL, CELL_DOOR.h + CELL, false).bare = true;
    for (const [k, g] of [['cell', CELL_DOOR], ['back', SHUT]] as const) { const s = slab(k, g.x - DOOR.thick / 2, DOOR.thick, g.at + g.h, g.h, false); s.bare = true; hangs(s, g.h, 1 - this.shut[k]); }
    this.scales = new Scales(slab('left', PANS.left, PANS.w, PANS.mid, 12, true), slab('right', PANS.right, PANS.w, PANS.mid, 12, true), PANS.mid, PANS.way);
    this.drum = new Drum(WHEEL.x, WHEEL.y, l); this.imp = new Urchin(w, 16.6 * CELL, LOW * CELL, -1); this.begins(part); if (part) { this.open = 999; l.slab('wall')!.on = false; this.shut.cell = 0; hangs(l.slab('cell')!, CELL_DOOR.h, 1); }
    if (part < 3) this.keeper(w); this.sends(part); l.sees(w, true);
    if (part === 3) { l.stands(w.hero, WHEEL.x, WHEEL.y + 1); this.shut.back = 1; hangs(l.slab('back')!, SHUT.h, 0); this.tears(w); l.sees(w, true); } else if (!part) this.wall(w);
  }
  protected passed(f: { readonly x: number }, part: number) { return part > 0 && f.x < BEGINS[part][0]; }
  protected reaches(h: Actor, i: number) { const x = h.x / CELL; return i === 1 ? x > 34.6 && h.at === LOW * CELL && x < 41 : i === 2 ? x > 66.6 && h.at === TOP * CELL && x < 80 : i === 3 && this.part === 'loose'; }
  get guest() { return this.imp.hidden ? null : this.imp.a; }
  tune(w: World): readonly [string, number, number] { const m = w.morrow; return this.part === 'fight' && m ? [w.gaol.plea ? '' : w.phase === 2 ? 'cage2' : 'cage', 1, 0] : this.part === 'after' ? ['', 1, 1] : this.part === 'loose' ? ['fight', 1, 0] : ['theme', .5, 3]; }
  hum(_w: World) { const v = Math.min(1, Math.abs(this.drum.run) / 2.6); return { gaol: 1, wind: this.loose ? .5 : .1, drag: this.part === 'way' ? .3 : v, sea: this.loose ? Math.max(0, this.loose.far / 4700 - .5) : .1, hush: 0 }; }

  /* ---------- one tick ---------- */
  protected goes(w: World) {
    const h = w.hero; this.since++; this.still = w.now(h).hit ? 0 : this.still + 1; this.imp.tick(); this.gates(w); this.birds.tick(w); this.finds(w);
    if (this.open < 0) { if (this.t % SOBS === 40) w.say({ k: 'cue', name: 'sob', x: 17 * CELL, level: .5 }); } else this.open++;
    const on = this.land.on(h), said = this.scales.tick(on, (s, x, top) => this.moves(s, x, top)); if (said === 'stops') { w.cue('dclang', on ? h.x : PANS.drum, .7); w.cue('gchain', PANS.drum, .8); w.shake(on ? 5 : 2); } if (said === 'spills') { w.cue('rfall', PANS.left + 50, 1.2, .7); w.say({ k: 'own', what: 'spills', x: PANS.left + 54, z: -PIT * CELL - 20, y: 0, n: 3 }); }
    if (this.scales.speed > .7 && this.t % 23 === 0) w.cue('gchain', PANS.drum, .7 + this.scales.speed * .12, .5);
    this.land.stays = /way|treads/.test(this.part) ? null : WHEEL.x - 320; this.wheel(w); this.drum.tick(w); this.loose?.tick(w); this.falls(w);
  }
  private gates(w: World) {
    const h = w.hero, want = { cell: this.lifted ? 0 : 1, back: this.part === 'way' || this.part === 'treads' && h.x < SHUT.ledge ? 0 : 1 };
    for (const [k, g] of [['cell', CELL_DOOR], ['back', SHUT]] as const) { const was = this.shut[k]; if (was === want[k]) continue; const now = Math.max(0, Math.min(1, was + Math.sign(want[k] - was) * DOOR.gate / g.h * (want[k] ? 1 : .6))); this.shut[k] = now; hangs(this.land.slab(k)!, g.h, 1 - now); if (now === 1) { w.cue('pcrash', g.x, 1.1, .8); w.cue('dclang', g.x, .6); w.shake(9); w.say({ k: 'own', what: 'shuts', x: g.x, z: -g.at, y: 0, n: 90 }); } else if (was === 1) w.cue('gchain', g.x, .8); }
  }
  /** The boy has pulled at the lever on the other side. */ private lifted = false;

  /* ---------- the child behind the wall ---------- */
  private wall(w: World) {
    const x = WALL.x - WALL.thick / 2; w.yard!.put({ name: 'wall', x, z: -LOW * CELL, how: 'strike', need: WALL.blows, near: 40, each: (q, _me, n) => { this.blows = n; if (n === 1) q.say({ k: 'cue', name: 'boygasp', x: this.imp.a.x, level: .6 }); q.cue('rcrack', x, .9 + n * .05); q.shake(4 + n * 1.5); q.say({ k: 'spark', x, z: q.hero.z, y: 36, dir: -1, kind: 'stone', big: true }); }, done: q => {
      this.open = 0; this.blows = WALL.blows; this.land.slab('wall')!.on = false; q.cue('rbreak', x); q.cue('rfall', x + 20); q.cue('burst', x, .8); q.shake(13); q.say({ k: 'own', what: 'breach', x: WALL.x, z: -LOW * CELL, y: 0, n: 1 });
      this.imp.now({ does: 'start', for: 46, face: -1 }, { to: HOLES[0].x }, { into: 34, x: HOLES[1].x, at: LOW * CELL, face: 1 }, { to: LEVER, v: 1.7 }, { does: 'pull', for: 30, face: -1 }, { act: () => { this.lifted = true; } }, { does: 'pull', for: 34, face: -1 }, { until: r => r.hero.x > CELL_DOOR.x - 60 && this.shut.cell < .4, does: 'hide' }, { does: 'whistle', for: 30, face: 1 }, { to: HOLES[2].x }, { into: 1, x: HOLES[3].x, at: TOP * CELL, face: 1 }); this.serves(); } });
  }
  /** What he does where the man begins again. */
  private sends(part: number) {
    if (part) this.lifted = true; if (part === 1) { this.imp.stands(HOLES[3].x, TOP * CELL); this.serves(); } if (part === 2) { this.imp.stands(75.6 * CELL, TOP * CELL); this.waits2(); } if (part === 3) { this.imp.stands(WHEEL.x + 70, this.drum.rim(WHEEL.x + 70)); this.runs(); } if (!part) this.imp.now({ until: () => false, does: 'cower' });
  }

  /* ---------- the scales ---------- */
  /** As long as the man stands over there on the iron and doesn't strike at anything, he pushes one ball after another over the edge. */
  private serves() {
    const s = this.scales, calm = (w: World) => this.land.on(w.hero) === s.right && this.still > TRUSTS && s.tilt < -.9 && !s.balls, up = (w: World) => w.hero.at === TOP * CELL && w.hero.x > PANS.right && w.hero.y <= 0;
    const push = [{ to: HEAP - 12, v: 1.7 }, { does: 'pull', for: PUSHES, face: 1 as const }, { act: (w: World) => { s.balls++; w.cue('dclang', PANS.left + 40, .8 + s.balls * .08); w.cue('gchain', PANS.left + 40, .7); w.shake(3); w.say({ k: 'own', what: 'ball', x: HEAP + 14, z: -TOP * CELL, y: 0, n: s.balls }); } }, { does: 'idle', for: 44 }];
    this.imp.then({ to: HEAP - 44 }, { until: w => { this.tells(w); return calm(w) || up(w); } }, { act: w => { if (up(w)) { this.imp.then({ does: 'wave', for: 40 }, { to: HOLES[3].x }, { into: 40, x: HOLES[5].x, at: TOP * CELL, face: 1 }, { to: 75.6 * CELL }); this.waits2(); } else { this.imp.then(...push, ...push, ...push, { until: q => up(q) || !s.balls, does: 'wave' }); this.serves(); } } });
  }
  /** Up there beside the iron he whistles for him now and then, and shows him what he means. */
  private tells(w: World) { const n = this.t % 260, b = this.imp.a; if (w.hero.x < 34 * CELL) { if (b.move !== 'hide') w.set(b, 'hide'); return; } if (n === 20) { b.move = ''; w.set(b, 'whistle'); } else if (n === 52) { b.face = 1; w.set(b, 'point'); } else if (n === 150) w.set(b, 'listen'); else if (b.move === 'idle') w.set(b, 'listen'); }
  /** Before the wheel he stays behind the wall and looks. */
  private waits2() { this.imp.then({ until: () => this.part === 'after' && this.since > 60, does: 'hide' }, { act: w => this.joins(w) }); }

  /* ---------- the wheel ---------- */
  /** He has walked in there since before anybody can remember, and has his back to the door. */
  private keeper(w: World) { if (w.morrow) return; const m = w.morrow = w.spawn('morrow', WHEEL.x, 0, 1, LIFE); m.x = m.lx = WHEEL.x; m.at = WHEEL.y; m.z = -m.at; m.y = 0; m.wait = 60; m.face = 1; w.set(m, 'walk'); this.land.bend = q => this.drum.floor(q); }
  private to(p: Tread['part']) { this.part = p; this.since = 0; }
  private wheel(w: World) {
    const h = w.hero, m = w.morrow, d = this.drum;
    if (this.part === 'way' || this.part === 'treads') {
      if (m) { m.x = m.lx = WHEEL.x; m.at = WHEEL.y; m.z = -m.at; } const inside = h.x > SHUT.ledge + 6 && h.y <= 0 && h.at! < TOP * CELL;
      if (this.part === 'way') { if (m) d.rolls(-1.1); if (h.x > 78 * CELL && h.at! > 24 * CELL) this.to('treads'); return; }
      if (!inside) { if (m) d.rolls(-1.1); this.since = 0; return; }
      // the floor stops under his feet. He has felt that somebody else is on it
      if (this.since === 1 && m) { d.sees = 'hears'; w.locked = true; w.wave = this.far; for (const a of w.actors) if (a !== h && a !== m) a.gone = true; w.set(m, 'idle'); w.cue('gwheel', WHEEL.x, .7, .7); w.hero.hp = Math.max(h.hp, Math.ceil(h.max * .8)); }
      if (this.since === 70 && m) { m.face = h.x > m.x ? 1 : -1; w.set(m, 'turns'); } if (this.since === 104 && m) { w.set(m, 'roar'); w.shake(8); } if (this.since > 186 && m) { m.wait = 20; w.set(m, 'idle'); w.up = true; d.sees = 'fights'; this.to('fight'); } return;
    }
    if (this.part === 'after') {
      const n = this.since - RUNS_OUT.quiet; if (n < 0) return; if (n === 0) { w.cue('gheave', WHEEL.x, .6); w.cue('gwheel', WHEEL.x, .6); w.mood = 'cold'; } if (n > 0 && n < RUNS_OUT.goes) { if (n % 46 === 8) { w.cue(n > 140 ? 'chainsnap' : 'gchain', WHEEL.x + (w.rand() - .5) * 400, .6 + n / 600); w.shake(2 + n / 40); w.say({ k: 'own', what: 'link', x: WHEEL.x, z: -WHEEL.y - 340, y: 0, n: n / 46 | 0 }); } d.rolls(Math.sin(n / 17) * n / 260); }
      if (n >= RUNS_OUT.goes && h.y <= 0 && !w.scene) { w.wave = this.far = 3; w.cue('crelief', h.x, 1, .5); h.hp = Math.max(h.hp, Math.ceil(h.max * .8)); w.say({ k: 'mend', x: h.x, z: h.z }); this.tears(w); this.imp.now(); this.runs(); }
    }
  }
  /** He is out of it: on his knees, or worse. */
  wins(w: World) { if (this.part !== 'fight') return; w.quiet = true; w.locked = false; w.up = false; this.to('after'); this.leaves(w); }
  private leaves(w: World) { w.yard!.drop('offer'); w.mood = 'hope'; }
  /** The boy comes in to him. */
  private joins(w: World) { const d = this.drum, x = SHUT.ledge + 60; this.imp.now({ act: () => { this.imp.stands(79.9 * CELL, TOP * CELL); this.imp.hidden = false; } }, { hops: x, at: d.rim(x), for: 30 }, { to: Math.min(w.hero.x - 40, WHEEL.x + 40) }, { until: () => false, does: 'hide' }); }
  private tears(w: World) { this.to('loose'); this.loose = new Loose(this.drum); w.quiet = false; w.locked = true; w.mood = 'rage'; w.cue('pcrash', WHEEL.x, .5); w.cue('chainsnap', WHEEL.x, .6); w.cue('ground', WHEEL.x, .6); w.shake(16); w.flash(.2); w.say({ k: 'own', what: 'loose', x: WHEEL.x, z: -WHEEL.y, y: 0, n: 1 }); if (w.morrow) { w.morrow.gone = true; w.morrow = null; } }
  /** He runs ahead of him, and over whatever is missing. */
  private runs() {
    const step = (w: World) => { const b = this.imp.a, h = w.hero, d = this.drum, goal = Math.max(d.x - 90, Math.min(d.x + 190, h.x + 72)), v = Math.max(-2.2, Math.min(2.2, (goal - b.x) * .06)); b.x = b.lx = b.x + v; const ahead = d.floor(b.x + 24) === null || d.floor(b.x) === null || d.floor(b.x - 12) === null || [...d.boards()].some(q => q.x > b.x - 6 && q.x < b.x + 26) || !!this.loose?.stones.some(q => q.state === 'rolls' && q.x > b.x - 4 && q.x < b.x + 30); this.hop = ahead ? Math.min(12, this.hop + 1) : Math.max(0, this.hop - 1); b.at = d.rim(b.x); b.z = -b.at; b.y = Math.sin(this.hop / 12 * Math.PI / 2) * 24; b.vy = 0; b.face = 1; const m = this.loose && this.loose.over >= 0 ? 'hop' : b.y > 3 ? 'hop' : 'run'; if (b.move !== m) w.set(b, m); };
    this.imp.then({ until: w => { step(w); return false; } });
  }
  private hop = 0;
  /** What is torn out of the floor lets him fall under the wheel. */
  sea(_x: number) { return this.part === 'loose' ? WHEEL.y - 30 : -999; }
  protected deep() { return 40; }
  protected again(_at: number) { this.land.safe = { x: WHEEL.x, at: WHEEL.y }; }
  protected falls(w: World) { if (this.loose && this.loose.over >= 0) return; if (this.loose && this.fell < 0) { const h = w.hero; let x = WHEEL.x; for (let n = 0; n < 9 && [-40, 0, 40].some(q => this.drum.floor(x + q) === null); n++) x += 30; this.land.safe = { x, at: this.drum.rim(x) }; void h; } super.falls(w); }
  /** Nobody gets out of the wheel. */
  holds(w: World, a: Actor) { if (this.part === 'way' || this.part === 'treads' && a === w.hero && a.x < SHUT.ledge + 10) return; if (a === w.hero || a === w.morrow) { const most = a === w.hero ? DRUM.wide - 52 : DRUM.wide - 34, d = a.x - WHEEL.x; if (Math.abs(d) > most) { const x = Math.abs(a.lx! - WHEEL.x) > most && Math.abs(d) < Math.abs(a.lx! - WHEEL.x) ? a.x : Math.abs(a.lx! - WHEEL.x) > most + 2 ? a.lx! - Math.sign(d) * 2 : WHEEL.x + Math.sign(d) * most; a.x = a.lx = x; a.vx = 0; } } }
}

export const TREAD: Plan = {
  wide: 114 * CELL, starts: BEGINS.map(([x]) => x * CELL), waves: [], mood: 'cold', rage: 0, line: 262, air: ['#7d9a96', .1], back: ['#cfe6dc', .4, 'top'], echo: .36, beds: { gaol: 1, wind: .1 }, far: [['hchain', .5], ['creak', .5], ['wail', .3], ['dclang', .24]],
  lamps: [], pieces: true, art: ['tread-far', 'tread-pit', 'tread-way', 'tread-port', 'ward-cells', 'ward-den', 'tread-thumb', 'tread-fight', 'tread-loose'], thumb: { still: 'tread-thumb', pan: -200, put: [['hero', 'Su55', 200, 304, 1]] }, parts: 4, begins: (w, part, intro) => new Tread(w, part, intro),
};
