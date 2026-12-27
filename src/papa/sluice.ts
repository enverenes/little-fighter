// The smith's tower, as the boy goes through it alone. The hammer has stopped, and nobody has come out.
// He can't fight. Nobody here looks at him: those who drowned have never learned to. But they hear. Whoever hears him whistle goes there with all his weight, and here weight is worth more than a blade:
// a door that breaks, a shutter that stays open, and at the end a scale that lets the sea in. What it looks like is in leak.ts.
import type { Small } from './moves';
import { toward, within } from './pace';
import { way } from './past';
import type { Plan, Stretch } from './stretch';
import type { Actor, Pad, World } from './world';

/** How long it is. The bars nobody else fits through, the rotten door, the glowing run across the street, the plate in the ground and the shutter that hangs on it, the ring on its chain and the grate it lifts, the great scale, the stone behind it, and the sluice in the wall. */
export const WAY = { wide: 2200, bars: 150, door: 716, run: [918, 954], plate: [1066, 1142], shutter: 1296, ring: 1560, grate: 1606, scale: [1676, 1806], stone: 1868, sluice: 1992 } as const;
/** Whatever crosses the street leans: at the front edge it stands so much further right than at the back. */
export const LEAN = 56, DEEP = 74;
export const across = (x: number, z: number) => x + z / DEEP * LEAN;
/** The other way round: where he would stand at the back edge. */
export const flat = (a: { x: number; z: number }) => a.x - a.z / DEEP * LEAN;
/** How far his whistle carries. */
export const REACH = 240;
/** How fast he is, and how he jumps. How long somebody listens before he goes, how long he stands there then and waits for more, and how fast he goes home. */
const FAST = { walk: 1.2, run: 2.6, hop: 2.5, up: 4.5 } as const;
export const EARS = { hears: 26, stays: 340, home: .74 } as const;
const PACE: Partial<Record<Small, number>> = { husk: .92, ladler: 1.12, bearer: 1.05 };
/** So many pulls lift the grate, and each of them is heard. */
export const PULLS = 5;
/** What each of them weighs, and what the scale needs. */
export const WEIGHS: Partial<Record<Small, number>> = { husk: 2, ladler: 1, bearer: 2 }, NEEDS = 5;
/** How near a body in motion has to be to knock him over, and how long nothing can happen to him after that. After so many falls he stays down, and one of them is forgotten after so many ticks. */
const BODY = { x: 15, z: 9, up: 12 } as const, SPARED = 80, FALLS = [4, 3, 3] as const, FORGETS = 520;
/** The mouths in the gutter: where, from which part on, and every how many ticks. So long it glows there before it runs over, so long the drop falls, and so long it burns on the ground. */
export const MOUTHS: readonly (readonly [x: number, part: number, every: number])[] = [[842, 1, 230], [1204, 1, 260], [1586, 2, 250], [1850, 2, 270]], DROP = { warns: 56, falls: 26, burns: 80, wide: 15 } as const;
/** Who stands there, and since when he has been waiting for somebody to call him. */
const STAND: readonly (readonly [part: number, who: Small, x: number, z: number, face: 1 | -1])[] = [[0, 'bearer', 540, 24, 1], [1, 'husk', 1236, 34, -1], [2, 'ladler', 1470, 20, 1], [2, 'husk', 1924, 44, 1], [2, 'husk', 2108, 30, -1]];
/** The hammer falls three times more, and then no more. The heavy one hears it: at the first blow he turns his head, at the second he goes, at the third he runs, against the door behind which it was. It cracks and holds. So one sees what a noise is good for here, before anybody whistles. From when on he hears it, for how long he is dazed then, and from when to when one looks there. */
const BEGINS = [34, 98, 162] as const, HUSH = 300; export const LURED = { hears: 40, dazed: 84, looks: [46, 104], leaves: [222, 292] } as const;
/** The boy weighs next to nothing: under him the plate lifts the shutter by so much, and the scale goes down by so much. It is enough to see what hangs on what. */
export const LIGHT = { lifts: .15, sinks: .13 } as const;
/** After the scale has gone down: the sluice rises, the water is there, the fires go out one by one, he whistles once more, and nobody answers. */
export const LAST = { opens: 46, breaks: 96, first: 176, each: 38, fires: 5, calls: 470, sits: 640, over: 760 } as const;

/** The baskets of fire along the wall, in the order in which the water gets to them: where in the backdrop, and how high. */
export const FIRES: readonly (readonly [x: number, y: number])[] = [[762, 122], [984, 128], [676, 138], [588, 114], [500, 130]];

export interface Big { a: Actor; s: 'stands' | 'hears' | 'goes' | 'lines' | 'charges' | 'listens' | 'dazed' | 'back' | 'lies'; t: number; to: { x: number; z: number }; home: { x: number; z: number; face: 1 | -1 } }
export interface Drop { x: number; z: number; t: number; seen: boolean }
export interface Call { x: number; z: number; t: number }

export const SLUICE: Plan = {
  wide: WAY.wide, starts: [92, 800, 1366], waves: [], who: 'boy', mood: 'cold', rage: 0, line: 240, dark: 0, air: ['#1c1012', .06], back: ['#ff9a4a', .7, 'top'], wet: .22,
  lamps: [{ x: 90, color: '#ff9a3c', reach: 320, power: .8, fire: true }, { x: 420, color: '#ff8a34', reach: 330, power: .9, fire: true }, { x: 760, color: '#ffa050', reach: 260, power: .6, fire: true }], echo: .5, beds: { forge: .5, wind: .15 }, far: [['hchain', .3], ['creak', .7], ['mdrip', 1.1], ['gchain', .25]],
  thumb: { pan: -150, put: [['husk', 'uw2', 214, 300, 1], ['boy', 'ba2', 336, 302, -1], ['ladler', 'lw2', 440, 296, -1]] }, parts: 3, pieces: true, begins: (w, part, intro) => new Sluice(w, part, intro),
};

export class Sluice implements Stretch {
  t = 0; bigs: Big[] = []; drops: Drop[] = []; calls: Call[] = [];
  /** The door: whole, or since when it is broken. How far the shutter is up and how far the scale is down, 0 to 1. What stands on it. */
  broke = -1; shut = 0; down = 0; load = 0; /** Somebody has run against the door once already. */ cracked = false; /** Whether the shutter is just moving, and whether it is only the boy who stands on the plate. */ moves = false; lightly = false; private high = 0;
  /** How often he has pulled the ring, and how far the grate is up by that. */
  pulls = 0; grate = 0; private pressed = false; private clinks = 0; private on = false;
  /** Since when the sluice has been opening. */
  end = -1;
  /** How often he has fallen lately, and for how long nothing can happen to him. Since when he hasn't got up again. */
  falls = 0; spared = 0; lost = -1; private forgets = 0; private said = 0; private due = MOUTHS.map(([, , every], i) => 60 + every * (i % 2 ? .6 : .2) | 0);

  constructor(w: World, readonly part: number, intro: boolean) {
    w.quiet = true; w.wave = part; if (part > 0) this.broke = 999; const h = w.hero; h.z = 34; h.move = ''; w.set(h, intro ? 'sit' : 'idle'); if (!intro) this.t = HUSH; this.cracked = !intro || part > 0;
    for (const [p, who, x, z, face] of STAND) if (p >= part) { const a = w.spawn(who, x, z, face, 60); a.move = ''; w.set(a, 'stand'); this.bigs.push({ a, s: 'stands', t: 0, to: { x, z }, home: { x, z, face } }); }
  }

  /* ---------- the boy ---------- */
  get small() { return /^(hide|duck)$/.test(this.him); } private him = '';
  leads(w: World, a: Actor, p: Pad) {
    this.him = a.move; if (this.lost >= 0) return; if (this.end >= 0) { this.ends(w, a); return; } if (/^(whistle|fell)$/.test(a.move) || (a.move === 'pull' && !(p.guard && a.t > 14))) return;
    if (a.move === 'sit') { const [, , goes] = way(p); if (this.t < HUSH && !(this.t > LURED.leaves[0] && goes)) return; this.t = Math.max(this.t, HUSH); w.set(a, 'idle'); }
    if (a.y > 0) return; if (a.move === 'hop') w.set(a, 'idle');
    if (this.rings(a) && w.take('attack')) { a.x = WAY.ring - 7; a.face = 1; a.vx = 0; a.move = ''; w.set(a, 'pull'); this.pulls++; w.cue('gchain', a.x, .84 + this.pulls * .07); if (this.pulls === PULLS) { w.cue('gheave', WAY.grate, 1); w.shake(3); } this.stirs(a, WAY.ring + 38, a.z + 6); return; }
    if (w.take('attack')) { a.vx = 0; a.move = ''; w.set(a, 'whistle'); this.whistles(w, a); return; }
    const near = this.bigs.some(b => /^(goes|lines|charges|back)$/.test(b.s) && Math.abs(b.a.x - a.x) < 96); if (p.guard) { w.set(a, near ? 'duck' : 'hide'); return; }
    const [dx, dz, goes] = way(p); if (Math.abs(dx) > .2) a.face = dx > 0 ? 1 : -1;
    if (w.take('jump')) { w.set(a, 'hop'); a.y = .1; a.vy = FAST.up; a.vx = Math.abs(dx) > .2 ? a.face * FAST.hop : 0; return; }
    if (!goes) { w.set(a, 'idle'); return; } const fast = Math.hypot(p.x, p.z) > .72, v = fast ? FAST.run : FAST.walk; w.set(a, fast ? 'run' : 'walk'); a.x += dx * v; a.z += dz * v * .7;
  }
  /** Can he reach the ring? */
  rings(a: Actor) { return this.pulls < PULLS && a.z < 30 && Math.abs(a.x - WAY.ring) < 24; }
  /** Whoever hears it turns his head, and then he comes. The hall answers twice, quieter every time. */
  private whistles(w: World, a: Actor) {
    this.calls.push({ x: a.x, z: a.z, t: 0 }); this.stirs(a); void w;
  }
  private stirs(a: Actor, x = a.x, z = a.z) { for (const b of this.bigs) if (this.hears(b, flat(a), a.x)) { b.s = 'hears'; b.t = 0; b.to = { x, z }; } }
  /** `at`: where he stands, measured at the back edge, because everything that crosses the street leans. */
  hears(b: Big, at: number, x = at) { const c = flat(b.a); return b.s !== 'lies' && b.s !== 'charges' && b.a.hp > 0 && Math.abs(b.a.x - x) < REACH && (at < WAY.door || this.broke >= 0) && (c < WAY.shutter) === (at < WAY.shutter) && (this.pulls >= PULLS || (c < WAY.grate) === (at < WAY.grate)); }
  after(w: World, a: Actor) { if (a.move === 'fell' && this.lost >= 0) return; w.set(a, 'idle'); }
  /** Somebody has walked into him, or it was hot. Nobody has meant it. */
  private trips(w: World, dir: number, hot = false) {
    const h = w.hero; if (this.spared > 0 || this.lost >= 0 || this.end >= 0) return; this.falls++; this.forgets = FORGETS; this.spared = SPARED; h.y = 0; h.vy = 0; h.move = ''; w.set(h, 'fell'); h.vx = dir * (hot ? 4.4 : 3.4); w.shake(3); w.cue(hot ? 'burnt' : 'body', h.x, hot ? 1.2 : 1.5);
    if (this.falls >= FALLS[w.hard]) { this.lost = 0; w.say({ k: 'quiet' }); }
  }

  /* ---------- those who hear ---------- */
  mind(w: World, a: Actor) {
    const b = this.bigs.find(q => q.a === a); if (!b || b.s === 'lies' || a.move === 'dying') return true; b.t++; const v = PACE[a.who as Small] ?? 1;
    if (b.s === 'stands') w.set(a, 'stand');
    else if (b.s === 'hears') { if (b.t === 1) { w.set(a, 'stand'); a.face = b.to.x > a.x ? 1 : -1; w.cue(a.who === 'husk' ? 'ugroan' : a.who === 'ladler' ? 'lrise' : 'dlift', a.x, 1); } if (b.t > EARS.hears) { b.s = a.who === 'bearer' ? 'lines' : 'goes'; b.t = 0; } }
    else if (b.s === 'goes') { a.face = Math.abs(b.to.x - a.x) > 3 ? b.to.x > a.x ? 1 : -1 : a.face; w.set(a, 'walk'); if (!toward(a, b.to.x, b.to.z, v) || b.t > 520) { b.s = 'listens'; b.t = 0; w.set(a, 'stand'); } }
    else if (b.s === 'lines') { const dx = b.to.x - a.x, dz = b.to.z - a.z; a.face = dx > 0 ? 1 : -1; if (Math.abs(dz) > 2 || Math.abs(dx) > 146) { w.set(a, 'walk'); if (Math.abs(dz) > 2) a.z += within(dz, v * .8); if (Math.abs(dx) > 146) a.x += a.face * v; } else { b.s = 'charges'; b.t = 0; a.move = ''; w.set(a, 'charge'); } }
    else if (b.s === 'charges') { if (a.move !== 'charge') { b.s = 'listens'; b.t = 0; w.set(a, 'stand'); } }
    else if (b.s === 'dazed') { if (a.move !== 'open') w.set(a, 'open'); if (b.t > LURED.dazed) { b.s = 'back'; b.t = 0; } }
    else if (b.s === 'listens') { w.set(a, 'stand'); if (b.t > EARS.stays) { b.s = 'back'; b.t = 0; } }
    else if (b.s === 'back') { a.face = b.home.x > a.x ? 1 : -1; w.set(a, 'walk'); if (!toward(a, b.home.x, b.home.z, EARS.home)) { b.s = 'stands'; b.t = 0; a.face = b.home.face; w.set(a, 'stand'); } }
    a.wait = 9; return true;
  }

  /* ---------- what stands in the way ---------- */
  holds(w: World, a: Actor) {
    const h = a === w.hero, m = h ? 9 : 24, wall = (x: number) => { const X = across(x, a.z), was = a.px ?? a.x; a.x = was <= X ? Math.min(a.x, X - m) : Math.max(a.x, X + m); };
    if (!h) wall(WAY.bars);
    if (this.broke < 0) { const X = across(WAY.door, a.z); if (!h && a.move === 'charge' && a.x > X - 42 && a.x < X + 60) { if (this.cracked) this.breaks(w, a); else { wall(WAY.door); this.cracks(w, a); } } else wall(WAY.door); }
    if (h ? this.shut < .5 : true) wall(WAY.shutter); if (this.grate < .5) wall(WAY.grate); if (h && this.end < 0) a.x = Math.min(a.x, WAY.wide - 60);
  }
  /** The first blow only splits it. */
  private cracks(w: World, a: Actor) {
    this.cracked = true; w.shake(8); w.cue('doorbreak', a.x, .74, .7); w.cue('splint', a.x, .9, .8); w.say({ k: 'own', what: 'crack', x: across(WAY.door, a.z), z: a.z, y: 50, n: 1 }); const b = this.bigs.find(q => q.a === a); if (b) { b.s = 'dazed'; b.t = 0; } a.move = ''; w.set(a, 'open');
  }
  private breaks(w: World, a: Actor) {
    this.broke = 0; w.shake(9); w.cue('doorbreak', a.x); w.cue('splint', a.x, .8); w.say({ k: 'own', what: 'door', x: across(WAY.door, a.z), z: a.z, y: 30, n: 1 }); const b = this.bigs.find(q => q.a === a); if (b) { b.s = 'lies'; b.t = 0; } a.hp = 0; a.move = ''; w.set(a, 'thrown'); a.y = .1; a.vy = 3.6; a.vx = 3.1;
  }

  /* ---------- one tick ---------- */
  fly(w: World) {
    this.t++; const h = w.hero; for (const c of this.calls) c.t++; this.calls = this.calls.filter(c => c.t < 100); for (const c of this.calls) if (this.end < 0 && (c.t === 34 || c.t === 64)) w.say({ k: 'cue', name: 'whistle', x: c.x + (c.t === 34 ? 200 : -260), level: c.t === 34 ? .24 : .1, pitch: c.t === 34 ? .97 : .94 });
    if (this.spared > 0) this.spared--; if (this.forgets > 0 && --this.forgets === 0 && this.falls > 0) { this.falls--; this.forgets = FORGETS; }
    if (BEGINS.includes(this.t as 34)) { const i = BEGINS.indexOf(this.t as 34); w.say({ k: 'cue', name: 'anvil', x: w.cam + 560, pitch: .7, level: .8 - i * .12 }); w.say({ k: 'cue', name: 'vslam', x: w.cam + 560, pitch: .7, level: .4 - i * .1 }); w.shake(1.5 - i * .4); }
    if (this.t === LURED.hears && !this.cracked) { const b = this.bigs.find(q => q.a.who === 'bearer'); if (b) { b.s = 'hears'; b.t = 0; b.to = { x: across(WAY.door, b.a.z) + 12, z: b.a.z }; } }
    if (this.broke >= 0 && this.broke < 999) this.broke++; this.heavy(w); this.rains(w); this.grate += within(this.pulls / PULLS - this.grate, .016);
    if (this.lost >= 0) { if (++this.lost === 84) { w.over = true; w.say({ k: 'lost' }); } return; } if (this.end >= 0) { this.sea(w); return; }
    if (h.x > across(WAY.door, h.z) + 60 && w.wave < 1) w.wave = 1; if (h.x > across(WAY.shutter, h.z) + 50 && w.wave < 2) w.wave = 2;
    for (const b of this.bigs) if (/^(goes|charges|back|lines)$/.test(b.s) && b.t > 2 && h.y < BODY.up && Math.abs(b.a.x - h.x) < BODY.x && Math.abs(b.a.z - h.z) < BODY.z) { if (this.small) { if (this.said < this.t) { this.said = this.t + 50; w.cue('cloth', h.x, .8); } } else this.trips(w, b.a.face); } // whoever makes himself small is stepped over
    const X0 = across(WAY.run[0], h.z), X1 = across(WAY.run[1], h.z); if (h.y <= 0 && h.x > X0 - 2 && h.x < X1 + 2) { const back = h.x < (X0 + X1) / 2 ? -1 : 1; h.x = back < 0 ? X0 - 8 : X1 + 8; this.trips(w, back, true); }
  }
  /** What stands on the plate, and what on the scale. */
  private heavy(w: World) {
    const on = (x: readonly [number, number]) => this.bigs.filter(b => b.s !== 'lies' && b.a.hp > 0 && flat(b.a) > x[0] - 6 && flat(b.a) < x[1] + 6).reduce((n, b) => n + (WEIGHS[b.a.who as Small] ?? 0), 0);
    const p = on(WAY.plate) > 0; if (p !== this.pressed) { this.pressed = p; w.cue(p ? 'clack' : 'latch', WAY.plate[0] + 38, .8); if (p) w.shake(2); }
    const h = w.hero, his = (x: readonly [number, number]) => this.end < 0 && h.y < 3 && flat(h) > x[0] - 4 && flat(h) < x[1] + 4, light = his(WAY.plate) && !p; if (light !== this.lightly) { this.lightly = light; if (light) w.cue('clack', h.x, 1.25, .5); }
    const under = Math.abs(h.x - across(WAY.shutter, h.z)) < 14, was = this.shut, goal = p ? 1 : light ? LIGHT.lifts : 0; this.shut = Math.max(under && this.shut > .5 ? .55 : 0, was + within(goal - was, p ? 1 / 46 : goal > was ? 1 / 90 : 1 / 74)); this.moves = Math.abs(was - this.shut) > .001; this.high = Math.max(this.high, this.shut);
    if (this.moves && ++this.clinks % 9 === 0) w.cue('gchain', WAY.shutter, p ? .9 + this.shut * .3 : .8, light ? .6 : 1); if (was > 0 && this.shut === 0) { const far = this.high > .4; this.high = 0; w.cue(far ? 'gslam' : 'latch', WAY.shutter, .9); if (far) w.shake(3); }
    if (this.end >= 0) return; const l = on(WAY.scale); if (l !== this.load) { w.cue(l > this.load ? 'chaul' : 'creak', WAY.scale[0] + 60, .7 + l * .06); if (l > this.load) w.shake(2 + l * .6); this.load = l; } const low = Math.min(1, l / NEEDS + (his(WAY.scale) ? LIGHT.sinks : 0)); if (his(WAY.scale) && !this.on) w.cue('creak', h.x, 1.2, .6); this.on = his(WAY.scale); this.down += within(low - this.down, .012);
    if (this.down > .985 && l >= NEEDS) { this.end = 0; w.say({ k: 'quiet' }); w.cue('chainsnap', WAY.sluice); w.shake(6); }
  }
  /** Glowing iron runs over the edge now and then. It can be seen and heard before it falls. */
  private rains(w: World) {
    const h = w.hero; if (this.end < 0) MOUTHS.forEach(([x, part, every], i) => { if (part > w.wave + (this.broke >= 0 ? 1 : 0) || Math.abs(x - h.x) > 420) return; if (--this.due[i] > 0) return; this.due[i] = Math.round(every * [1.35, 1, .78][w.hard]); const z = Math.max(12, Math.min(62, h.z + (w.rand() - .5) * 30)); this.drops.push({ x, z, t: 0, seen: false }); w.cue('lscoop', x, .9); });
    for (const d of this.drops) { d.t++; if (d.t === DROP.warns) w.cue('cpour', d.x, 1.2); if (d.t === DROP.warns + DROP.falls) { w.cue('lsplash', d.x, 1); w.say({ k: 'own', what: 'drop', x: d.x, z: d.z, y: 0, n: 1 }); } if (d.t >= DROP.warns + DROP.falls && h.y < 4 && Math.abs(h.x - d.x) < DROP.wide && Math.abs(h.z - d.z) < 9) this.trips(w, h.x < d.x ? -1 : 1, true); } this.drops = this.drops.filter(d => d.t < DROP.warns + DROP.falls + DROP.burns);
  }

  /* ---------- the sea ---------- */
  /** So much of the fire is out. */
  get out() { return this.end < 0 ? 0 : Math.max(0, Math.min(LAST.fires, Math.floor((this.end - LAST.first) / LAST.each) + 1)); }
  private ends(w: World, a: Actor) {
    const n = this.end, x = WAY.stone, z = 5; if (a.move === 'whistle' || a.move === 'sit') { a.y = 25; a.vy = 0; return; }
    if (a.y > 24 && Math.abs(a.x - x) < 6) { a.x = x; a.z = z; a.y = 25; a.vy = 0; a.vx = 0; a.face = n < LAST.calls ? 1 : -1; if (n === LAST.calls) { a.move = ''; w.set(a, 'whistle'); this.calls.push({ x, z, t: 0 }); } else if (n >= LAST.sits) w.set(a, 'sit'); else if (n < LAST.breaks + 60) w.gapes(a); else w.set(a, 'idle'); return; }
    if (n < 24 && a.move === 'fell') return; const dx = x - a.x, dz = z - a.z; if (Math.abs(dx) > 2) a.face = dx > 0 ? 1 : -1; if (Math.abs(dx) > 30 || Math.abs(dz) > 3) { w.set(a, 'run'); if (Math.abs(dx) > 26) a.x += within(dx, 3); a.z += within(dz, 1.6); a.y = 0; a.vy = 0; return; }
    w.set(a, 'hop'); a.x += within(dx, 2.4); a.y = Math.min(25, a.y + 2.4) + .1; a.vy = 0; if (Math.abs(dx) < 3) { a.x = x; a.y = 25; }
  }
  private sea(w: World) {
    const n = ++this.end; if (n < LAST.opens && n % 8 === 0) w.cue('gchain', WAY.sluice, .7 + n / 90); if (n === LAST.opens) w.cue('gheave', WAY.sluice, .8);
    if (n === LAST.breaks) { w.cue('seagate', WAY.sluice); w.cue('seasurge', WAY.sluice, .9); w.shake(11); w.flash(.35); w.say({ k: 'own', what: 'sea', x: WAY.sluice, z: 0, y: 0, n: 1 }); }
    if (n === LAST.breaks + 26) for (const b of this.bigs) if (b.a.hp > 0) { b.s = 'lies'; b.a.hp = 0; b.a.move = ''; w.set(b.a, 'dying'); b.a.vx = b.a.x < WAY.sluice ? -4 : 3; }
    for (let i = 0; i < LAST.fires; i++) if (n === LAST.first + i * LAST.each) { w.cue('quench', w.cam + FIRES[i][0] - 440, 1 - i * .06); w.shake(2); }
    if (n === LAST.over) { w.over = true; w.say({ k: 'cleared' }); }
  }

  eye(w: World) {
    const h = w.hero, x = this.end >= 0 ? WAY.wide - 640 : h.x - 296 + h.face * 26, at = Math.max(0, Math.min(WAY.wide - 640, x)); if (h.move !== 'sit' || this.t >= LURED.leaves[1]) return at;
    const part = ([from, to]: readonly [number, number]) => { const k = Math.max(0, Math.min(1, (this.t - from) / (to - from))); return k * k * (3 - 2 * k); }; return at + (WAY.door - 420 - at) * (part(LURED.looks) - part(LURED.leaves)); // he has heard it as well, and looks where it comes from
  }
  tune(): readonly [string, number, number] { return ['', 0, 1.6]; }
  hum() { const n = this.end, sea = n >= LAST.breaks ? Math.min(1, (n - LAST.breaks) / 60) : 0; return { forge: Math.max(0, .62 * (1 - this.out / LAST.fires)), flood: sea * (n > LAST.calls - 60 ? .5 : 1), sea: sea ? .55 : 0, hearth: this.t < HUSH ? 0 : .12 * (1 - sea) }; }
}
