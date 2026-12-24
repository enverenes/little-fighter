// Flat stones on a still evening. Whoever hits the moment sends one on over the water, and every touch is a note of their song; she counts as well as she can.
// He remembers it on the raft, when the boy asks what she was like (raft.ts). By then somebody is missing in it: further up the beach there is only a hole in the shape of her mother, for that was the price of the bell. Nobody there wonders, only she waits for an answer.
// Then it is her turn, and hers goes down. He throws a second one after it. He will do that once more, at the end (tale.ts, sink). What it looks like is in stones.ts.
import { COVE } from './kin';
import { within } from './pace';
import { way, type Past, type Shows } from './past';
import { note, NOTES } from './tune';
import type { Actor, Pad, World } from './world';

/** So long a stone is on its way from one touch to the next: a beat of the song. How high it goes in between. */
const BEAT = { first: 40, hop: 44 } as const, HIGH = [16, 24, 17, 12, 8, 6] as const;
/** So many ticks off the moment he may be, before it and after it. Every stone that sinks makes it easier. */
const OFF = [12, 12, 11, 10, 9, 9] as const, LATE = 7, EASIER = { each: 3, most: 12 } as const;
/** How far they walk in a tick. How near the water one has to be, and how near her mother it gets quiet. */
const FAST = { dad: 1.5, girl: 2.5, slow: 1.05 } as const, EDGE = 5, QUIET = [60, 210] as const;
/** She waits for an answer for so long. */
const WAITS = 200;
/** What is said over her stone, and when he can do something again. */
const SAYS = { where: 52, down: 176, dark: 268, his: 420 } as const;

export interface Stone { i: number; t: number; long: number; from: readonly [number, number, number]; to: readonly [number, number]; high: number; hit: boolean | null; whose: 'his' | 'hers' | 'last' }
export interface Ring { x: number; y: number; t: number; big: number }
type Part = 'asks' | 'skips' | 'far' | 'calls' | 'waits' | 'comes' | 'hers' | 'dark' | 'last' | 'alone' | 'over';

export class Cove implements Past {
  part: Part = 'asks'; readonly girl: Actor; stone: Stone | null = null; rings: Ring[] = [];
  /** How often it has touched the water this time, and how many have gone down before. */
  count = 0; private sunk = 0; private n = 0;
  /** Where hers went down, and his after it. From where he threw. */
  private down: readonly [number, number] = [0, 0]; private thrown: number = COVE.he;

  constructor(w: World) { w.quiet = true; const h = w.hero; h.x = COVE.he; h.z = 8; w.cam = COVE.cam; h.move = ''; w.set(h, 'bare'); this.girl = w.spawn('girl', COVE.he - 27, 7, 1, 100); w.set(this.girl, 'stand'); }
  private to(p: Part) { this.part = p; this.n = 0; }
  /** Where the stone is just now: over which spot of the water, and how high. */
  at(s: Stone): readonly [x: number, y: number, high: number] { const k = Math.min(1, s.t / s.long); return [s.from[0] + (s.to[0] - s.from[0]) * k, s.from[1] + (s.to[1] - s.from[1]) * k, s.from[2] * (1 - k) + 4 * s.high * k * (1 - k)]; }
  /** How far off the moment he may be for this touch. */
  private off(i: number) { return OFF[i] + Math.min(EASIER.most, this.sunk * EASIER.each); }
  /** Is it now? */
  now() { const s = this.stone; return !!s && s.whose === 'his' && s.hit === null && s.t >= s.long - this.off(s.i); }
  /** Where it touches the water, the first time, the second time: every one further out, and the last ones where the sun lies on it. */
  private spot(x: number, i: number): readonly [number, number] { const side = COVE.sun > x ? 1 : -1, first = x + side * 46; return [first + (COVE.sun - first) * COVE.far[i], COVE.rows[i]]; }
  private ring(x: number, y: number, big = 1) { this.rings.push({ x, y, t: 0, big }); }

  /* ---------- he ---------- */
  lead(w: World, a: Actor, p: Pad) {
    if (a.who !== 'dad' || /^(alone|over)$/.test(this.part)) return; const press = w.take('attack'); if (/^(picks|throws)$/.test(a.move)) return; const s = this.stone;
    if (s) { if (press && s.whose === 'his' && s.hit === null) s.hit = this.now(); w.set(a, 'bare'); return; }
    if (this.part === 'last') { const x = this.girl.x - 29; if (Math.abs(a.x - x) + Math.abs(a.z - EDGE) > 3) { this.walks(w, a, x, EDGE); return; } a.x = x; a.face = 1; w.set(a, 'picks'); return; }
    if (press && this.part === 'asks' && this.n > 14) { a.face = COVE.sun > a.x ? 1 : -1; w.set(a, 'picks'); return; } if (press && this.part === 'dark' && this.n > SAYS.his) { this.to('last'); return; }
    const [dx, dz, goes] = way(p); if (!goes || this.part === 'hers' || this.part === 'dark') { w.set(a, 'bare'); return; } if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1;
    w.set(a, 'stroll'); a.x = Math.max(COVE.cam + 34, Math.min(COVE.wife - 40, a.x + dx * FAST.dad)); a.z = Math.max(3, Math.min(40, a.z + dz * FAST.dad * .6));
  }
  private walks(w: World, a: Actor, x: number, z: number) { const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz) || 1, v = Math.min(l, FAST.dad); if (Math.abs(dx) > 1) a.face = dx > 0 ? 1 : -1; w.set(a, 'stroll'); a.x += dx / l * v; a.z += dz / l * v; }
  /** It leaves his hand. */
  private throws(w: World, a: Actor) {
    const last = this.part === 'last', to = last ? [this.down[0] + 11, this.down[1] + 2] as const : this.spot(a.x, 0); this.count = 0; this.thrown = a.x; w.cue('twig', a.x, 1.3);
    this.stone = { i: 0, t: 0, long: BEAT.first, from: [a.x + a.face * 17, 262 + a.z, 25], to, high: HIGH[0], hit: null, whose: last ? 'last' : 'his' }; if (!last) this.to('skips');
  }

  /* ---------- she, and the water ---------- */
  mind() { /* what she does depends on the stones: fly */ }
  private runs(w: World, x: number, z: number, v: number, move: 'fly' | 'sneak') { const g = this.girl, dx = x - g.x, dz = z - g.z; if (Math.abs(dx) < 1 && Math.abs(dz) < 1) return true; if (Math.abs(dx) > 1) g.face = dx > 0 ? 1 : -1; w.set(g, move); g.x += within(dx, v); g.z += within(dz, v * .5); return false; }
  fly(w: World) {
    this.n++; const h = w.hero, g = this.girl; for (const r of this.rings) r.t++; this.rings = this.rings.filter(r => r.t < 150); if (h.move === 'throws' && h.step === 1 && h.t === 0) this.throws(w, h); if (this.stone) this.flies(w, this.stone); const n = this.n;
    if (this.part === 'asks' || this.part === 'skips') { if (g.move === 'cheer') return; const x = h.x - h.face * 27, z = Math.max(2, h.z - 1); if (this.part === 'asks' && Math.abs(g.x - x) > 20 && !this.runs(w, x, z, FAST.girl, 'fly')) return; g.face = COVE.sun > g.x ? 1 : -1; w.set(g, 'stand'); return; }
    if (this.part === 'far') { if (n === 40) w.set(g, 'reach'); if (n === 74) w.voice('papa_laugh'); if (n > 156) this.to('calls'); return; }
    if (this.part === 'calls') { if (!this.runs(w, COVE.wife - 46, 13, FAST.girl, 'fly')) return; g.face = 1; w.set(g, 'reach'); w.voice('girl_look'); this.to('waits'); return; }
    if (this.part === 'waits') { if (n === 84) { w.set(g, 'tall'); if (h.move === 'bare') h.face = 1; } if (n > 84 + WAITS) this.to('comes'); return; } // nobody says anything
    if (this.part === 'comes') { if (!this.runs(w, COVE.he + 26, EDGE, FAST.slow, 'sneak')) return; g.face = 1; w.set(g, 'lobs'); this.to('hers'); return; }
    if (this.part === 'hers') { if (g.move === 'lobs' && g.step === 1 && g.t === 0) { w.cue('twig', g.x, 1.5); const [x, y] = this.spot(g.x, 0); this.down = [x, y - 2]; this.stone = { i: 0, t: 0, long: 36, from: [g.x + 9, 262 + g.z, 20], to: this.down, high: 20, hit: false, whose: 'hers' }; } return; }
    if (this.part === 'dark') { if (n === SAYS.where) w.voice('girl_where'); if (n === SAYS.down) w.voice('papa_down'); if (n === SAYS.dark) w.voice('girl_dark'); return; }
    if (this.part === 'alone') {
      if (n === 24) this.ring(this.down[0], this.down[1], 1.6); if (n === 62) w.voice('girl_alone'); if (n < 184 || h.who === 'pair' && n < 420) return; if (h.who === 'pair') { this.to('over'); w.say({ k: 'woke' }); return; }
      if (this.runs(w, h.x - 21, h.z - 2, FAST.slow, 'sneak')) { g.gone = true; h.who = 'pair'; h.x -= 2; h.face = 1; h.move = ''; w.set(h, 'idle'); w.cue('cloth', h.x); this.n = 300; } // she takes his hand
    }
  }
  private flies(w: World, s: Stone) {
    s.t++; const late = s.whose === 'his' ? Math.min(LATE, this.off(s.i)) : 0; if (s.t < s.long || s.hit === null && s.t < s.long + late) return; const [x, y] = s.to;
    if (s.whose === 'his' && s.hit) { this.touches(w, s, x, y); return; }
    this.stone = null; this.ring(x, y, 2); w.say({ k: 'cue', name: 'plop', x, level: s.whose === 'last' ? 1.25 : 1, pitch: s.whose === 'last' ? .78 : s.whose === 'hers' ? 1.1 : 1 });
    if (s.whose === 'hers') { this.down = [x, y]; this.to('dark'); return; } if (s.whose === 'last') { w.say({ k: 'cue', name: 'harp', x, level: .9, pitch: note(NOTES - 1) }); this.to('alone'); return; }
    this.sunk++; this.to('asks'); if (this.sunk % 2) w.say({ k: 'cue', name: 'titter', x: this.girl.x, level: .7 });
  }
  /** Once more! */
  private touches(w: World, s: Stone, x: number, y: number) {
    const i = s.i; this.count = i + 1; this.ring(x, y, 1 - i * .13); w.say({ k: 'cue', name: 'skip', x, level: 1 - i * .1, pitch: 1 + i * .07 }); w.say({ k: 'cue', name: 'harp', x, level: .72, pitch: note(i) }); w.voice(`girl_n${i + 1}`); w.set(this.girl, 'cheer'); this.girl.t = 0;
    if (i + 1 >= COVE.far.length) { this.stone = null; this.to('far'); return; }
    this.stone = { i: i + 1, t: 0, long: BEAT.hop, from: [x, y, 0], to: this.spot(this.thrown, i + 1), high: HIGH[i + 1], hit: null, whose: 'his' };
  }
  after(w: World, a: Actor) {
    if (a.who === 'pair') { w.set(a, 'idle'); return; } if (a === w.hero) { w.set(a, a.move === 'picks' ? 'throws' : 'bare'); return; }
    w.set(a, 'stand');
  }
  landed() { /* nobody jumps here */ }

  /* ---------- for whoever plays ---------- */
  shows(w: World): Shows | null {
    const s = this.stone; if (s?.whose === 'his') return s.hit === null ? { keys: ['blade'], now: this.now() } : null; if (/^(picks|throws)$/.test(w.hero.move)) return null;
    return this.part === 'asks' && this.n > (this.sunk ? 14 : 100) || this.part === 'dark' && this.n > SAYS.his ? { keys: ['blade'] } : null;
  }
  slows() { return false; }
  eye() { return COVE.cam; }
  rests(w: World): readonly [number, number] { return [w.hero.x - w.cam, 262 + w.hero.z - 26]; }
  /** The nearer he comes to where she isn't, the quieter it gets. When their girl has called her, it stops. */
  tune(w: World): readonly [string, number, number] {
    if (/^(waits|comes|hers|dark|last)$/.test(this.part)) return ['cove', 0, 1.2]; const far = Math.abs(w.hero.x - COVE.wife); return ['cove', (this.part === 'alone' || this.part === 'over' ? .4 : .6) * Math.max(0, Math.min(1, (far - QUIET[0]) / (QUIET[1] - QUIET[0]))), 1.2];
  }
}
