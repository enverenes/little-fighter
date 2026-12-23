// The rules of the story mode, without a single line about drawing or audio, so tests can play it.
// One tick is 1/60 s. x runs along the street, z is how far down the street one stands, y is height.
import { after, fly, loose, MINDS, type Bolt } from './foes';
import { isSmall, MOVES, type Hit, type Move, type Small, type Step, type Who } from './moves';
import { hangs, hidden, Snare } from './snare';
import { strike, TIMES, type Feat, type Ulti } from './ulti';

export interface Pad { x: number; z: number; attack: boolean; jump: boolean; guard: boolean; rage: boolean }
export const REST: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };

export type Place = 'village' | 'wreck' | 'church';
export type Beat =
  | { k: 'cue'; name: string; x: number; pitch?: number }
  | { k: 'voice'; name: string; ghost?: boolean }
  | { k: 'spark'; x: number; z: number; y: number; dir: number; kind: 'water' | 'blood' | 'iron' | 'stone'; big: boolean }
  | { k: 'shake'; v: number }
  | { k: 'flash'; v: number; rage?: boolean }
  | { k: 'peal'; x: number; z: number }
  /** A net comes apart: around him, or up in the air. */
  | { k: 'torn'; x: number; z: number; y?: number }
  | { k: 'lost' } | { k: 'cleared' } | { k: 'end' };

export interface Actor {
  id: number; who: Who; x: number; z: number; y: number; vx: number; vy: number; face: 1 | -1;
  move: string; step: number; t: number; hp: number; max: number;
  /** Ticks frozen by a blow, and ticks drawn white after one. */
  freeze: number; flash: number;
  /** Who the current blow already struck. */
  struck: number[];
  wait: number; poise: number; plan: string[]; aim: number; side: number; gone: boolean;
  /** Ticks left in which the bell still rings in its skull and it can't do anything at all. */
  daze: number;
}
/** The ring his own bell sends down the street. */
export interface Peal { x: number; z: number; r: number; struck: number[] }
export interface Ring { x: number; z: number; r: number; spent: boolean }

export const STREET = { top: 262, depth: 74 } as const;
export const WIDTH: Record<Place, number> = { village: 2900, wreck: 1780, church: 1000 };
const VIEW = 640, RUN = 2.55, WALK = 1.02, GRAVITY = .33, LEAP = 6.2, BUFFER = 10, PARRY = 9;
const BODY: Record<Who, { half: number; tall: number }> = { hero: { half: 9, tall: 48 }, giant: { half: 34, tall: 100 }, mender: { half: 15, tall: 84 }, fisher: { half: 11, tall: 46 }, hound: { half: 14, tall: 28 }, whaler: { half: 11, tall: 58 }, bearer: { half: 16, tall: 58 } };
const LIFE: Record<Small, number> = { fisher: 38, hound: 18, whaler: 34, bearer: 66 };
/** What one stroke of his bell costs, and how far it carries. */
export const PEAL = { price: 30, reach: 250, daze: 95 } as const;
/** Who comes out of the ground: how far from the middle of the picture, how far down the street, after how many ticks, and what it is. */
type Come = readonly [x: number, z: number, after: number, who?: Small];
/** `at`: where the street closes behind him. */
interface Wave { at: number; foes: readonly Come[] }
// Every fight in the village brings one new thing, and the last one brings all of them.
export const WAVES: readonly Wave[] = [
  { at: 420, foes: [[150, 40, 0], [-250, 24, 60]] },
  { at: 930, foes: [[190, 20, 0, 'hound'], [-230, 52, 40, 'hound'], [220, 36, 230, 'hound']] },
  { at: 1440, foes: [[255, 34, 0, 'whaler'], [130, 58, 50], [-240, 20, 150]] },
  { at: 1950, foes: [[190, 36, 0, 'bearer'], [-240, 24, 260, 'hound'], [-200, 56, 290, 'hound']] },
  { at: 2460, foes: [[210, 40, 0, 'bearer'], [-265, 26, 90, 'whaler'], [150, 14, 330], [-150, 60, 360], [240, 30, 560, 'hound'], [-240, 50, 590, 'hound']] },
];
/** In the belly of the stranded ship they also come from above, out of the ropes. */
export const HOLD: readonly Wave[] = [
  { at: 400, foes: [[96, 30, 0], [-130, 52, 26], [190, 14, 90], [-60, 16, 330, 'hound'], [60, 60, 350, 'hound']] },
  { at: 900, foes: [[200, 36, 0, 'bearer'], [-250, 34, 60, 'whaler'], [-90, 20, 210], [120, 60, 240], [0, 38, 480]] },
];
/** The net-mender: where she sits, from where he sees that it is a child, and where he stands when he tries again. */
const NEST = { x: 1560, near: 1392, again: 1330 } as const;
/** After the bell has fallen the sea comes into the church. He has the bell's voice now. */
export const FLOOD: readonly Wave[] = [
  { at: 0, foes: [[110, 30, 0], [170, 56, 10], [-120, 22, 20], [-190, 52, 30]] },
  { at: 0, foes: [[200, 40, 0, 'bearer'], [-210, 20, 40, 'hound'], [-240, 56, 50, 'hound'], [250, 14, 70, 'hound']] },
  { at: 0, foes: [[-250, 34, 0, 'whaler'], [260, 34, 30, 'whaler'], [130, 20, 60], [-120, 56, 80], [190, 60, 100, 'bearer']] },
];
const NEUTRAL = new Set(['idle', 'walk', 'run', 'land', 'guard', 'hold']);
const AIR = new Set(['rise', 'float', 'drop']);

interface Scene { len: number; beats: { at: number; act: (w: World) => void }[]; t: number; next: number; done: (w: World) => void }

export class World {
  tick = 0; cam = 0; actors: Actor[] = []; rings: Ring[] = []; beats: Beat[] = []; bolts: Bolt[] = []; peals: Peal[] = [];
  /** The powers he has won. */
  gifts = new Set<string>(); private waves: readonly Wave[] = [];
  /** The sea has come into the church after the bell fell. */
  readonly flood: boolean;
  /** He has rung his bell at least once, so nobody has to show him how any more. */
  rung = false;
  hero: Actor; giant: Actor | null = null;
  /** She waits at the end of the ship. `met`: he knows by now that she is not his daughter. */
  mender: Actor | null = null; met = false; readonly snare = new Snare();
  rage = 0; phase = 1; wave = -1; locked = false; slow = 0; over = false;
  /** 'cold' is grief, 'hope' after her voice, 'rage' once he hears her suffer. */
  mood: 'cold' | 'hope' | 'rage' = 'cold';
  scene: Scene | null = null;
  /** Where the story walks him to while a scene runs. */
  lead: number | null = null;
  /** While it runs, nobody else on the street can move. */
  great: Feat | null = null; ulti: Ulti = 'hand';
  private heavyFeet = 0; // ticks he can only walk, right after standing up
  private queue: { foe: number; in: number }[] = [];
  private ids = 1; private seed: number; private hush = false;
  private held: Pad = REST; private want = { attack: 99, jump: 99, guard: 99, rage: 99 };
  private holdA = 0; private guardAge = 99;

  constructor(public place: Place, opts: { intro?: boolean; wave?: number; seed?: number; rage?: number; flood?: boolean; gifts?: readonly string[]; rung?: boolean } = {}) {
    this.seed = opts.seed ?? 7; this.flood = !!opts.flood; this.rung = !!opts.rung;
    this.waves = place === 'village' ? WAVES : place === 'wreck' ? HOLD : opts.flood ? FLOOD : [];
    const start = place === 'church' ? opts.flood ? 420 : 190 : opts.wave ? this.waves[opts.wave] ? this.waves[opts.wave].at - 90 : NEST.again : opts.intro ? 20 : 170; opts.gifts?.forEach(g => this.gifts.add(g));
    this.hero = this.spawn('hero', start, 40, 1, 100);
    if (opts.wave) this.wave = opts.wave - 1;
    this.rage = opts.rage ?? 0;
    if (opts.flood) { // the bell lies where it fell
      const g = this.giant = this.spawn('giant', 600, 30, -1, 600); g.hp = 0; g.move = 'dying'; g.step = MOVES.giant.dying.steps.length - 1; this.gifts.add('bell'); this.rage = Math.max(this.rage, 60); this.beats = []; this.play(floodComes());
    } else if (place === 'church') {
      this.giant = this.spawn('giant', 560, 36, -1, 600); this.giant.wait = 70; this.mood = 'hope';
      if (opts.intro) this.play(churchIntro());
    } else {
      if (opts.intro) this.play(place === 'wreck' ? wreckIntro() : villageIntro()); else this.mood = 'hope';
      if (place === 'wreck' && opts.wave === HOLD.length) { this.nest(); this.met = this.locked = true; this.mood = 'cold'; this.wave = HOLD.length; this.set(this.mender!, 'rise'); }
    }
    if (!opts.intro) this.set(this.hero, 'wake');
    this.cam = this.camGoal();
  }

  /* ---------- small tools ---------- */
  rand() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  say(b: Beat) { if (!this.hush) this.beats.push(b); }
  cue(name: string, x: number, pitch?: number) { this.say({ k: 'cue', name, x, pitch }); }
  voice(name: string, ghost = false) { this.say({ k: 'voice', name, ghost }); }
  shake(v: number) { this.say({ k: 'shake', v }); }
  flash(v: number, rage = false) { this.say({ k: 'flash', v, rage }); }
  spawn(who: Who, x: number, z: number, face: 1 | -1, hp: number): Actor {
    const a: Actor = { id: this.ids++, who, x, z, y: 0, vx: 0, vy: 0, face, move: 'idle', step: 0, t: 0, hp, max: hp, freeze: 0, flash: 0, struck: [], wait: 0, poise: 0, plan: [], aim: z, side: this.ids % 2 ? 1 : -1, gone: false, daze: 0 };
    if (isSmall(who)) a.move = 'walk';
    this.actors.push(a); this.enter(a); return a;
  }
  now(a: Actor): Step { return this.def(a).steps[a.step]; }
  def(a: Actor): Move { return MOVES[a.who][a.move]; }
  set(a: Actor, move: string) {
    if (a.move === move && this.def(a).loop) return;
    a.move = move; a.step = 0; a.t = 0; a.struck = []; this.enter(a);
  }
  private enter(a: Actor) {
    const s = this.now(a);
    s.cue?.forEach(c => this.cue(c, a.x));
    if (s.shake) this.shake(s.shake);
    // a second blow in one move may strike the same body again, two pictures of one blow may not
    const before = this.def(a).steps[a.step - 1];
    if (s.hit && !before?.hit) a.struck = [];
    if (s.pic === 'wa8') this.bolts.push(loose(a)); if (s.pic === 'nb1') this.snare.throw(this, a);
    if (a.move === 'knell' && s.cue?.includes('knell')) this.peal(a);
    if (a.who === 'giant' && a.move === 'toll' && s.cue?.includes('toll') && this.phase === 2 && !this.scene) this.rings.push({ x: a.x, z: a.z, r: 26, spent: false });
  }
  play(s: Omit<Scene, 't' | 'next'>) { this.scene = { ...s, t: 0, next: 0 }; }
  private end(s: Scene) { this.scene = null; this.lead = null; s.done(this); }
  /** Jump to the end of a scene: everything it changes still happens, silently. */
  skip() {
    const s = this.scene; if (!s) return;
    this.hush = true;
    while (s.next < s.beats.length) s.beats[s.next++].act(this);
    this.hush = false; if (this.lead !== null) this.hero.x = this.lead; this.end(s);
  }
  foes() { return this.actors.filter(a => a.who !== 'hero' && a.move !== 'dying' && a.hp > 0); }
  /** Whoever has a bar of its own at the bottom of the screen. */
  get boss() { return this.giant ?? (this.met ? this.mender : null); }
  private nest() { this.mender = this.spawn('mender', NEST.x, 34, -1, 540); this.set(this.mender, 'huddle'); }

  /* ---------- one tick ---------- */
  step(pad: Pad) {
    this.tick++;
    if (this.slow > 0) this.slow--;
    const s = this.scene;
    if (s) {
      while (s.next < s.beats.length && s.beats[s.next].at <= s.t) s.beats[s.next++].act(this);
      if (++s.t >= s.len) this.end(s);
    }
    this.read(s ? REST : pad);
    const g = this.great, still = !!g && g.t < TIMES[g.kind].free;
    if (g) { strike(this, g); if (++g.t >= TIMES[g.kind].over || this.hero.move !== g.kind) this.great = null; }
    for (const a of this.actors) {
      if (still && a.who !== 'hero') { if (a.flash > 0) a.flash--; continue; }
      if (a.flash > 0) a.flash--;
      if (a.freeze > 0) { a.freeze--; continue; }
      if (a.daze > 0 && a.y <= 0 && a.move !== 'dying' && isSmall(a.who)) { a.daze--; a.x += a.vx; a.vx *= .82; continue; }
      if (a.who === 'hero') this.steer(a, this.scene ? this.led() : pad); else if (!this.scene) { if (a.who === 'giant') this.think(a); else if (a.who === 'mender') { if (this.met && a === this.mender) this.snare.think(this, a); } else if (isSmall(a.who)) { if (a.wait > 0) a.wait--; MINDS[a.who](this, a); } }
      this.advance(a); this.travel(a);
    }
    if (!still) { for (const a of this.actors) if (a.freeze === 0 && a.daze === 0) this.strike(a); this.ripple(); fly(this); this.snare.fly(this); this.crowd(); this.stage(); }
    this.actors = this.actors.filter(a => !a.gone);
    if (!this.great) this.cam += (this.camGoal() - this.cam) * (this.locked ? .05 : .09);
  }

  private led(): Pad {
    const way = this.lead === null ? 0 : this.lead - this.hero.x; if (Math.abs(way) < 2) { this.lead = null; return REST; }
    return { ...REST, x: Math.sign(way) * .5 };
  }
  private read(p: Pad) {
    for (const k of ['attack', 'jump', 'guard', 'rage'] as const) this.want[k] = p[k] && !this.held[k] ? 0 : this.want[k] + 1;
    this.holdA = p.attack ? this.holdA + 1 : 0; this.held = p;
  }
  private take(k: 'attack' | 'jump' | 'guard' | 'rage') { if (this.want[k] > BUFFER) return false; this.want[k] = 99; return true; }

  private advance(a: Actor) {
    const m = this.def(a), s = m.steps[a.step];
    if (s.move) a.x += a.face * s.move / s.ticks;
    if (++a.t < s.ticks) return;
    a.t = 0;
    if (a.step + 1 < m.steps.length) { a.step++; this.enter(a); return; }
    if (m.loop) { a.step = 0; this.enter(a); return; }
    this.finish(a);
  }
  private finish(a: Actor) {
    if (a.move === 'dying') {
      a.step = this.def(a).steps.length - 1; a.t = 0;
      if (isSmall(a.who)) a.gone = true;
      if (a.who === 'hero' && !this.over) { this.over = true; this.say({ k: 'lost' }); }
      return;
    }
    if (a.who === 'hero') {
      if (a.move === 'crouch') { this.set(a, 'rise'); a.vy = LEAP; a.y = .1; return; }
      if (a.move === 'dive') { this.set(a, 'plunge'); a.vy = Math.min(a.vy, -3.4); a.vx = a.face * 1.9; return; }
      if (a.move === 'guard') { this.set(a, 'hold'); return; }
      if (a.move === 'block' && this.held.guard) { this.set(a, 'hold'); return; }
      this.set(a, 'idle'); return;
    }
    if (isSmall(a.who)) { after(this, a); return; } if (a.who === 'mender') { this.snare.after(this, a); return; }
    const next = a.plan.shift();
    if (next) { this.turn(a); this.set(a, next); return; }
    if (a.move !== 'idle' && a.move !== 'walk') a.wait = this.phase === 2 ? 34 : 50;
    this.set(a, 'idle');
  }
  private travel(a: Actor) {
    a.x += a.vx;
    if (hangs(a)) a.vy = 0;
    else if (a.y > 0 || a.vy !== 0) {
      a.y += a.vy; a.vy -= GRAVITY * (a.move === 'plunge' ? 1.7 : 1);
      if (a.y <= 0) {
        a.y = 0; a.vy = 0; a.vx = 0;
        if (a.move === 'thrown') { if (a.hp <= 0) { this.cue('body', a.x); this.set(a, 'dying'); } else this.set(a, 'floor'); }
        else if (a.move === 'plunge') this.set(a, 'crash');
        else if (a.move === 'dive') this.set(a, 'crash');
        else if (a.move === 'leap') this.set(a, 'skid'); else if (a.move === 'tumble') this.set(a, 'floor'); else if (a.move === 'fall') this.snare.landed(this, a);
        else if (AIR.has(a.move)) this.set(a, 'land');
      }
    } else a.vx *= .82;
    const lo = this.locked && a.who === 'hero' ? this.cam + 18 : 18, hi = this.locked && a.who === 'hero' ? this.cam + VIEW - 18 : WIDTH[this.place] - 18;
    a.x = Math.max(lo, Math.min(hi, a.x)); a.z = Math.max(0, Math.min(STREET.depth, a.z));
  }

  /* ---------- the father ---------- */
  private steer(a: Actor, p: Pad) {
    this.guardAge = a.move === 'guard' || a.move === 'hold' ? this.guardAge + 1 : 0;
    if (this.heavyFeet > 0) this.heavyFeet--;
    if (a.move === 'caught') {
      if (this.rage >= 100 && this.take('rage')) { this.cue('mrip', a.x); this.say({ k: 'torn', x: a.x, z: a.z }); this.begin(); return; }
      const pull = this.take('attack') || this.take('jump') || this.take('guard'); if (this.snare.struggle(this, pull)) this.set(a, 'idle'); return;
    }
    const s = this.now(a), len = Math.hypot(p.x, p.z), dx = len > 1 ? p.x / len : p.x, dz = len > 1 ? p.z / len : p.z;
    if (AIR.has(a.move)) {
      a.vx += (dx * 2.3 - a.vx) * .12; a.z += dz * .9;
      if (dx) a.face = dx > 0 ? 1 : -1;
      if (this.take('attack')) { this.set(a, 'dive'); a.vy = Math.max(a.vy, 4.1); return; }
      const want = a.vy > 1.7 ? 'rise' : a.vy > -1.4 ? 'float' : 'drop';
      if (want !== a.move) this.set(a, want);
      return;
    }
    const calm = NEUTRAL.has(a.move);
    if (!calm && !s.free) {
      // small pull down the street toward the body in front, so a good cut is not lost by a few pixels
      if (/^(cut|slam|dash)/.test(a.move)) { const f = this.near(a, 95); if (f && Math.abs(f.z - a.z) < 34) a.z += Math.sign(f.z - a.z) * Math.min(1.3, Math.abs(f.z - a.z)); }
      return;
    }
    const face = () => { if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; };
    if (this.rage >= 100 && this.take('rage')) { face(); this.begin(); return; }
    if (this.want.guard <= BUFFER && (Math.abs(p.x) > .3 || Math.abs(p.z) > .3)) {
      this.take('guard'); face(); this.set(a, 'roll'); a.aim = Math.max(0, Math.min(STREET.depth, a.z + dz * 40)); a.vx = 0; return;
    }
    if (a.move === 'cut1' && this.holdA > 15) { face(); this.set(a, 'slam'); return; }
    if (p.guard && this.gifts.has('bell') && this.rage >= PEAL.price && this.take('attack')) { face(); this.rage -= PEAL.price; this.rung = true; a.vx = 0; this.set(a, 'knell'); return; }
    if (this.take('attack')) { face(); this.set(a, a.move === 'cut1' ? 'cut2' : a.move === 'cut2' ? 'cut3' : a.move === 'cut3' ? 'slam' : a.move === 'roll' ? 'dash' : 'cut1'); a.vx *= .5; return; }
    if (this.take('jump')) { face(); this.set(a, 'crouch'); return; }
    if (p.guard) { if (a.move !== 'guard' && a.move !== 'hold' && a.move !== 'block') { this.take('guard'); this.set(a, 'guard'); } a.vx = 0; return; }
    if (len > .2) {
      if (!calm && a.t < 3) return;
      const slow = this.heavyFeet > 0 || len < .6, v = slow ? WALK : RUN;
      face(); this.set(a, slow ? 'walk' : 'run'); a.vx = 0; a.x += dx * v; a.z += dz * v * .62; return;
    }
    if (a.move === 'walk' || a.move === 'run' || a.move === 'hold' || a.move === 'guard') this.set(a, 'idle');
  }
  /** His full bar, from the player's hand or from the story. */
  begin() { const h = this.hero, f = this.near(h, 999, true); this.rage = 0; if (f) h.face = f.x > h.x ? 1 : -1; this.rings = []; h.vx = 0; h.y = 0; h.vy = 0; this.great = { kind: this.ulti, t: 0, x: h.x }; this.set(h, this.ulti); }
  private near(a: Actor, reach: number, behind = false) {
    let best: Actor | null = null, d = reach;
    for (const f of this.foes()) { const q = Math.abs(f.x - a.x); if (q < d && (behind || (f.x - a.x) * a.face > -20)) { d = q; best = f; } }
    return best;
  }

  private peal(a: Actor) { this.peals.push({ x: a.x + a.face * 74, z: a.z, r: 8, struck: [] }); this.rings = []; this.say({ k: 'peal', x: a.x + a.face * 74, z: a.z }); for (const b of this.bolts) if (b.state === 'out') { b.state = 'down'; b.t = 0; } }
  private toll() {
    for (const p of this.peals) {
      p.r += 6.4;
      for (const f of this.foes()) {
        if (p.struck.includes(f.id) || Math.hypot(f.x - p.x, (f.z - p.z) / .3) > p.r) continue; p.struck.push(f.id);
        this.hurt(f, { dmg: isSmall(f.who) ? 7 : 16, from: 0, to: 0, depth: 0, push: 2.4, stop: 0, breaks: true }, this.hero, f.x < p.x ? -1 : 1);
        if (!isSmall(f.who)) f.poise += 45; else if (f.hp > 0) { f.daze = f.who === 'bearer' ? PEAL.daze * .7 : PEAL.daze; this.cue('daze', f.x); }
      }
    }
    this.peals = this.peals.filter(p => p.r < PEAL.reach);
  }

  /* ---------- the bell ---------- */
  private turn(a: Actor) { if (Math.abs(this.hero.x - a.x) > 6) a.face = this.hero.x > a.x ? 1 : -1; }
  private think(a: Actor) {
    const h = this.hero, dx = h.x - a.x, gap = Math.abs(dx), dz = h.z - a.z;
    if ((a.move === 'slam' || a.move === 'again') && !['b15', 'b16', 'b17', 'b18'].includes(this.now(a).pic)) a.z += Math.sign(dz) * Math.min(this.phase === 2 ? 1 : .72, Math.abs(dz));
    if (a.move !== 'idle' && a.move !== 'walk') return;
    if (h.hp <= 0) { this.set(a, 'idle'); return; }
    if (a.wait > 0) { a.wait--; if (a.move === 'walk') this.set(a, 'idle'); if (a.wait < 20) this.turn(a); return; }
    this.turn(a);
    const roll = this.rand();
    if (gap > 150 && roll < (this.phase === 2 ? .02 : .006)) { this.string(a); return; }
    if (gap > 104 || Math.abs(dz) > 26) {
      this.set(a, 'walk'); a.x += Math.sign(dx) * (gap > 96 ? (this.phase === 2 ? 1.15 : .85) : 0); a.z += Math.sign(dz) * Math.min(.7, Math.abs(dz)); return;
    }
    if (gap < 52 || roll < .32) { this.set(a, 'sweep'); if (this.phase === 2 && this.rand() < .5) a.plan = ['slam']; return; }
    if (roll < .62) this.string(a); else { this.set(a, 'slam'); if (this.phase === 2 && roll > .8) a.plan = ['sweep']; }
  }
  /** He rings his own head first: as many tolls, so many blows. */
  private string(a: Actor) {
    const n = 1 + Math.floor(this.rand() * (this.phase === 2 ? 3 : 2)) + (this.phase === 2 ? 0 : 1);
    a.plan = [...Array(n - 1).fill('toll'), 'slam', ...Array(n - 1).fill('again')]; this.set(a, 'toll');
  }
  private ripple() {
    const h = this.hero;
    for (const r of this.rings) {
      r.r += 2.9;
      const d = Math.hypot(h.x - r.x, (h.z - r.z) / .3);
      if (!r.spent && Math.abs(d - r.r) < 6 && h.y < 7 && this.hurt(h, { dmg: 9, from: 0, to: 0, depth: 0, push: 3, lift: 2.6, stop: 5, shake: 4 }, this.giant ?? h, h.x > r.x ? 1 : -1)) r.spent = true;
    }
    this.rings = this.rings.filter(r => r.r < 380); this.toll();
  }

  /* ---------- blows ---------- */
  private strike(a: Actor) {
    const hit = this.now(a).hit; if (!hit) return;
    for (const b of this.actors) {
      if ((a.who === 'hero') === (b.who === 'hero') || a.struck.includes(b.id) || b.hp <= 0) continue;
      const ahead = (b.x - a.x) * a.face, half = BODY[b.who].half;
      if (ahead < hit.from - half || ahead > hit.to + half || Math.abs(b.z - a.z) > hit.depth + (b.who === 'giant' ? 8 : b.who === 'mender' ? 5 : 0)) continue;
      if (hit.up ? b.y > hit.up : Math.abs(b.y - a.y) > 46) continue;
      a.struck.push(b.id); this.hurt(b, hit, a, a.x < b.x ? 1 : a.x > b.x ? -1 : a.face);
    }
  }
  /** Would a blow from over there be thrown back right now? */
  parries(from: number) { const h = this.hero; return (from - h.x) * h.face >= 0 && (h.move === 'guard' || h.move === 'hold') && this.guardAge <= PARRY; }
  wet(x: number, z: number, y: number) { this.say({ k: 'spark', x, z, y, dir: 1, kind: 'water', big: false }); }
  chip(x: number, z: number) { this.say({ k: 'spark', x, z, y: 3, dir: 1, kind: 'iron', big: false }); }
  /** Thrown back by a guard at the right moment. */
  private reel(a: Actor, dir: number) {
    a.plan = []; if (!isSmall(a.who)) a.poise = 0;
    if (a.who === 'hound') { a.hp -= 8; a.vx = -dir * 3; a.vy = 3.6; a.y = Math.max(a.y, .1); this.set(a, 'thrown'); } else this.set(a, a.who === 'bearer' ? 'open' : 'hurt');
  }
  /** Behind the door nothing reaches him from the front. A heavy blow strikes the door aside. */
  private clang(b: Actor, hit: Hit, by: Actor, dir: number): boolean {
    const stop = hit.breaks ? 9 : 5; b.freeze = Math.max(b.freeze, stop); by.freeze = Math.max(by.freeze, stop); this.shake(hit.breaks ? 7 : 2);
    this.say({ k: 'spark', x: b.x + b.face * 18, z: b.z, y: 32, dir: -dir, kind: 'iron', big: !!hit.breaks });
    if (hit.breaks) { b.hp -= hit.dmg * .4; b.vx = dir * 2.4; b.move = ''; this.set(b, b.hp > 0 ? 'open' : 'dying'); return true; }
    if (b.move === 'charge') this.cue('dclang', b.x); else { b.move = ''; this.set(b, 'block'); }
    if (by.y <= 0) by.vx = -dir * 2.4; return true;
  }
  hurt(b: Actor, hit: Hit, by: Actor, dir: number): boolean {
    const s = this.now(b), at = { x: b.x - dir * BODY[b.who].half * .6, z: b.z, y: b.y + BODY[b.who].tall * .55 };
    if (s.safe || b.move === 'dying') return false;
    const freeze = (n: number) => { by.freeze = Math.max(by.freeze, n); b.freeze = Math.max(b.freeze, n); };
    if (b.who === 'hero') {
      const facing = (by.x - b.x) * b.face >= 0;
      if (facing && (b.move === 'guard' || b.move === 'hold') && this.guardAge <= PARRY) {
        // struck at the very moment the blade came up: the blow comes back
        this.set(b, 'block'); this.cue('chainbreak', b.x); this.flash(.5); this.shake(7); freeze(13); this.rage = Math.min(100, this.rage + 22);
        this.say({ k: 'spark', ...at, x: b.x + b.face * 18, dir, kind: 'iron', big: true });
        if (by !== b) this.reel(by, dir);
        return true;
      }
      if (facing && !hit.breaks && (b.move === 'guard' || b.move === 'hold' || b.move === 'block')) {
        this.set(b, 'block'); b.hp = Math.max(1, b.hp - 1); this.rage = Math.min(100, this.rage + 4); freeze(6); this.shake(2);
        this.say({ k: 'spark', ...at, x: b.x + b.face * 18, dir, kind: 'iron', big: false }); return true;
      }
      b.hp -= hit.dmg; this.rage = Math.min(100, this.rage + hit.dmg * 1.1); this.cue('body', b.x);
      this.say({ k: 'spark', ...at, dir, kind: 'blood', big: hit.dmg > 14 });
    } else {
      if (hidden(b)) { b.flash = 6; this.cue('flesh', b.x); this.say({ k: 'spark', ...at, y: 14, dir, kind: 'water', big: true }); freeze(7); if (b.move === 'doll') { this.snare.burst(this, b); return true; } b.hp -= hit.dmg * 1.6; this.snare.found(this, b); this.toughen(b, 0); return true; }
      if (b.who === 'bearer' && !this.great && (by.x - b.x) * b.face > 0 && /^(walk|block|charge|rise)$/.test(b.move) && b.daze <= 0) return this.clang(b, hit, by, dir);
      const open = !isSmall(b.who) && (b.move === 'hurt' || b.move === 'stuck') || b.move === 'open' || b.daze > 0, dmg = hit.dmg * (open ? 1.3 : 1);
      b.hp -= dmg; if (!this.great) this.rage = Math.min(100, this.rage + dmg * .42);
      this.cue(b.who === 'giant' ? 'bellhit' : 'flesh', b.x);
      this.say({ k: 'spark', ...at, y: b.who === 'giant' ? 34 + this.rand() * 40 : at.y, dir, kind: b.who === 'giant' ? 'stone' : 'water', big: hit.dmg > 14 });
    }
    b.flash = hit.dmg < 8 ? 4 : 6; freeze(hit.stop); if (hit.shake) this.shake(hit.shake);
    if (!isSmall(b.who) && b.who !== 'hero') { this.toughen(b, hit.dmg); return true; }
    // once the hook is on its way down, a light cut no longer stops it
    if (b.who === 'fisher' && b.move === 'hook' && b.step > 0 && b.step < 4 && !hit.lift && b.hp > 0) return true;
    // a door that hangs open stays open, an axe that is up comes down, and who still hears the bell doesn't even flinch
    if ((b.move === 'open' || b.move === 'chop' || b.daze > 0) && !hit.lift && b.hp > 0) { if (b.move !== 'chop') b.vx = dir * 1.2; return true; }
    b.daze = 0; b.face = dir > 0 ? -1 : 1; b.vx = dir * hit.push;
    if (hit.lift) { b.vy = hit.lift; b.y = Math.max(b.y, .1); this.set(b, 'thrown'); b.t = 0; b.vx = dir * hit.push * .55; }
    else if (b.y > 0) { b.vy = 1.5; this.set(b, 'thrown'); }
    else if (b.hp <= 0) this.set(b, 'dying');
    else { b.move = ''; this.set(b, 'hurt'); }
    if (b.hp <= 0) { if (b.who === 'hero') this.slow = 50; else if (!this.foes().length) this.slow = 26; }
    return true;
  }
  private toughen(b: Actor, dmg: number) {
    b.poise += dmg; if (b.who === 'mender') { this.unravel(b); return; }
    if (b.hp <= 0) { b.hp = 0; b.plan = []; this.rings = []; this.slow = 70; this.flash(1); this.set(b, 'dying'); this.actors.forEach(o => { if (isSmall(o.who) && o.move !== 'dying') { o.hp = 0; o.y = 0; o.daze = 0; this.set(o, 'dying'); } }); this.play(bellFalls()); return; }
    if (this.phase === 1 && b.hp <= b.max / 2) { b.plan = []; b.poise = 0; this.set(b, 'hurt'); this.phase = 2; this.slow = 30; this.play(herVoice()); return; }
    if (b.poise >= (this.phase === 2 ? 130 : 115) && b.move !== 'hurt') { b.poise = 0; b.plan = []; this.set(b, 'hurt'); }
  }

  /** The same for her: half of it and she puts out the lights, all of it and nothing is left but a net. */
  private unravel(b: Actor) {
    if (b.hp <= 0) { b.hp = 0; b.y = 0; b.vy = 0; this.slow = 60; this.flash(.8); this.snare.still(this); this.set(b, 'dying'); this.play(onlyANet()); return; }
    if (this.phase === 1 && b.hp <= b.max / 2) { b.poise = 0; b.y = 0; this.phase = 2; this.slow = 24; this.snare.nets = []; b.move = ''; this.set(b, 'hurt'); this.play(lightsOut()); return; }
    if (b.poise >= (this.phase === 2 ? 130 : 110) && b.y <= 0 && b.move !== 'hurt') { b.poise = 0; b.move = ''; this.set(b, 'hurt'); }
  }

  /* ---------- keeping bodies apart, waves, camera ---------- */
  private crowd() {
    const through = (a: Actor) => hidden(a) || a.move === 'roll' || (a.move === 'dash' && !this.now(a).free);
    const h = this.hero, r = h.move === 'roll' ? h.aim : null;
    if (r !== null) h.z += (r - h.z) * .12;
    for (let i = 0; i < this.actors.length; i++) for (let j = i + 1; j < this.actors.length; j++) {
      const a = this.actors[i], b = this.actors[j];
      if (a.y > 14 || b.y > 14 || a.move === 'dying' || b.move === 'dying' || through(a) || through(b) || Math.abs(a.z - b.z) > (a.who === 'giant' || b.who === 'giant' ? 16 : 9)) continue;
      const need = (BODY[a.who].half + BODY[b.who].half) * .85, d = b.x - a.x;
      if (Math.abs(d) >= need) continue;
      const wall = a.who === 'giant' || b.who === 'giant', push = Math.min(4, (need - Math.abs(d)) * (wall ? .7 : .3)) * (d >= 0 ? 1 : -1), firm = (o: Actor) => o.who === 'giant' || o.who === 'mender';
      if (!firm(a)) a.x -= push; if (!firm(b)) b.x += push;
      if (isSmall(a.who) && isSmall(b.who)) { const lane = b.z >= a.z ? .35 : -.35; a.z -= lane; b.z += lane; }
    }
  }
  drown(x: number, z: number, hp?: number, who: Small = 'fisher') {
    const f = this.spawn(who, Math.max(this.cam + 24, Math.min(this.cam + VIEW - 24, x)), z, x > this.hero.x ? -1 : 1, hp ?? LIFE[who]);
    if (this.place === 'wreck' && who === 'fisher') { f.y = 210; f.vy = -2; this.set(f, 'tumble'); } else this.set(f, 'rise'); return f;
  }
  private stage() {
    if (this.scene || this.over || this.hero.hp <= 0) return;
    if (this.place === 'church' && !this.waves.length) {
      const g = this.giant!;
      if (this.phase === 2 && g.hp < g.max * .24 && this.wave < 9) { this.wave = 9; this.drown(this.hero.x - 150, 20, 20); this.drown(this.hero.x + 150, 60, 20); }
      return;
    }
    for (const q of this.queue) if (--q.in === 0) { const f = this.waves[this.wave].foes[q.foe]; this.drown(this.cam + VIEW / 2 + f[0], f[1], undefined, f[3]); }
    this.queue = this.queue.filter(q => q.in > 0);
    if (this.locked && !this.queue.length && !this.foes().length) {
      this.locked = false; this.hero.hp = Math.min(100, this.hero.hp + 28);
      if (this.wave === this.waves.length - 1) { if (this.place === 'wreck') this.nest(); else this.play(this.place === 'village' ? whereIsShe() : seaGoesBack()); }
    }
    if (this.waves === FLOOD) this.rage = Math.min(100, this.rage + .09); // the bell lies right there and lends him its voice
    const next = this.waves[this.wave + 1];
    if (!this.locked && next && this.hero.x > next.at) { this.wave++; this.locked = true; this.heavyFeet = 0; this.queue = next.foes.map((f, i) => ({ foe: i, in: 8 + f[2] })); }
    if (this.mender && !this.met && this.hero.x > NEST.near) { this.locked = true; this.wave = HOLD.length; this.heavyFeet = 0; this.play(notHer()); }
    if (!this.locked && !next && this.place === 'village' && this.hero.x > WIDTH.village - 60) { this.over = true; this.say({ k: 'cleared' }); }
  }
  private camGoal() {
    const free = this.hero.x - VIEW / 2 + this.hero.face * 26, w = WIDTH[this.place] - VIEW;
    if (this.locked) return this.place === 'church' ? 170 : Math.min(w, Math.max(0, (this.waves[this.wave]?.at ?? WIDTH[this.place]) - VIEW / 2 + 40));
    if (this.place === 'church' && this.giant) return Math.max(0, Math.min(w, free * .7 + (this.giant.x - VIEW / 2) * .3));
    return Math.max(0, Math.min(w, free));
  }
  weary(ticks: number) { this.heavyFeet = ticks; }
  /** A cry throws him a few steps back, without a wound. */
  shove() {
    const h = this.hero, g = (this.giant ?? this.mender)!; if (this.great || h.move === 'dying') return;
    h.y = 0; h.vy = 0; h.face = g.x > h.x ? 1 : -1; this.set(h, 'hurt'); h.vx = -h.face * Math.max(3, 17 - Math.abs(g.x - h.x) * .07);
  }
}

/* ---------- scenes: no words on screen, only what is heard and seen ---------- */
type Script = Omit<Scene, 't' | 'next'>;
// Her humming is the thread through all of it. It leads him, and the bell keeps trying to drown it.
function villageIntro(): Script {
  return {
    len: 480, beats: [
      { at: 20, act: w => { w.lead = 128; } }, // out of the sea, dragging the sword
      { at: 150, act: w => w.voice('girl_hum', true) },
      { at: 405, act: w => { w.mood = 'hope'; w.lead = 200; } },
    ], done: w => { w.set(w.hero, 'idle'); w.weary(200); },
  };
}
/** He asks the empty street, and out of the stranded ship somebody hums. */
function whereIsShe(): Script {
  return {
    len: 400, beats: [
      { at: 30, act: w => { w.set(w.hero, 'idle'); w.voice('papa_where'); } },
      { at: 200, act: w => { w.mood = 'hope'; w.voice('girl_hum', true); } },
    ], done: w => { w.mood = 'hope'; },
  };
}
function wreckIntro(): Script {
  return {
    len: 230, beats: [{ at: 10, act: w => { w.lead = 116; } }], done: w => { w.mood = 'hope'; },
  };
}
/** A child with a lantern hums his daughter's song. He walks up to her, and the song goes wrong. */
function notHer(): Script {
  return {
    len: 735, beats: [
      { at: 4, act: w => { w.mood = 'hope'; w.lead = w.mender!.x - 84; } },
      { at: 24, act: w => w.voice('false_hum') },
      { at: 300, act: w => { w.mood = 'cold'; } },
      { at: 452, act: w => w.voice('false_papa') },
      { at: 560, act: w => w.set(w.mender!, 'rise') },
      { at: 640, act: w => w.shove() },
      { at: 700, act: w => w.set(w.hero, 'idle') },
    ], done: w => { w.met = true; w.mood = 'cold'; w.set(w.mender!, 'idle'); w.mender!.wait = 40; w.set(w.hero, 'idle'); },
  };
}
/** Half of her net is cut through. She cries out, and every light in the ship goes out. */
function lightsOut(): Script {
  return {
    len: 140, beats: [
      { at: 50, act: w => { w.mender!.y = 0; w.set(w.mender!, 'wail'); } },
      { at: 62, act: w => { w.snare.dark = 1; w.shove(); } },
    ], done: w => { w.set(w.hero, 'idle'); },
  };
}
/** Only wet rope and a small lantern. Then the bell, far away: that is where the real song comes from. */
function onlyANet(): Script {
  return {
    len: 720, beats: [
      { at: 10, act: w => w.shove() },
      { at: 90, act: w => { w.set(w.hero, 'idle'); w.mood = 'cold'; } },
      { at: 300, act: w => { const h = w.hero, m = w.mender!, side = h.x < m.x ? -1 : 1; if (Math.abs(h.x - m.x) > 46) w.lead = m.x + side * 42; } },
      { at: 560, act: w => { w.lead = null; w.mood = 'rage'; w.cue('toll', w.cam + 760); w.shake(4); } },
    ], done: w => { w.mood = 'rage'; w.over = true; w.beats.push({ k: 'cleared' }); },
  };
}
/** Under the bell somebody hums. The giant hears it too, and rings until it stops. */
function churchIntro(): Script {
  return {
    len: 560, beats: [
      { at: 60, act: w => w.voice('girl_hum', true) },
      { at: 290, act: w => w.voice('boss_fear') },
      { at: 420, act: w => { w.set(w.giant!, 'toll'); } },
    ], done: w => { w.giant!.wait = 30; },
  };
}
/** The bell cracks and her voice comes out of it, until he smothers it. Behind him something whispers. */
function herVoice(): Script {
  return {
    len: 980, beats: [
      { at: 14, act: w => w.shove() },
      { at: 100, act: w => { w.set(w.hero, 'idle'); w.mood = 'hope'; w.voice('girl_hum', true); } },
      { at: 330, act: w => { w.giant!.plan = []; w.set(w.giant!, 'toll'); } },
      { at: 338, act: w => w.voice('girl_scream', true) },
      { at: 420, act: w => { w.mood = 'cold'; w.lead = w.hero.x + w.hero.face * 34; } },
      { at: 520, act: w => w.voice('demon_hear') },
      { at: 700, act: w => { w.mood = 'rage'; w.flash(.8, true); w.set(w.hero, 'howl'); } },
      { at: 776, act: w => w.begin() },
    ], done: w => {
      w.mood = 'rage'; w.rage = 100; w.hero.hp = Math.min(100, w.hero.hp + 40); w.giant!.plan = []; w.giant!.poise = 0; w.set(w.giant!, 'idle'); w.giant!.wait = 40;
      if (w.hero.move !== 'rage') w.set(w.hero, 'idle');
      w.drown(w.hero.x - 170, 18, 20); w.drown(w.hero.x + 190, 62, 20);
    },
  };
}
/** The bell's voice goes over into his blade. Then the sea wants its dead back. */
function floodComes(): Script {
  return {
    len: 250, beats: [
      { at: 30, act: w => { w.cue('knell', w.giant!.x); w.flash(.5); w.shake(5); } },
      { at: 34, act: w => w.beats.push({ k: 'peal', x: w.giant!.x - 20, z: 40 }) },
      { at: 190, act: w => { w.mood = 'rage'; w.cue('burst', w.hero.x); w.cue('emerge', w.hero.x); w.shake(8); } },
    ], done: w => { w.mood = 'rage'; },
  };
}
/** Quiet water. Far away she hums, and he goes after her. */
function seaGoesBack(): Script {
  return {
    len: 520, beats: [
      { at: 60, act: w => { w.mood = 'hope'; w.voice('girl_hum', true); } },
      { at: 200, act: w => { w.lead = 900; } },
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
/** Silence. Then the same tune, from inside the fallen bell, and he walks to it. What he finds there is told in pictures (tale.ts). */
function bellFalls(): Script {
  return {
    len: 830, beats: [
      { at: 24, act: w => w.shove() },
      { at: 210, act: w => { w.set(w.hero, 'idle'); w.voice('boss_heard'); } },
      { at: 440, act: w => { w.mood = 'hope'; w.voice('girl_song', true); } },
      { at: 530, act: w => { const h = w.hero, g = w.giant!, side = h.x < g.x ? -1 : 1, near = side === g.face ? 116 : 66; if (Math.abs(h.x - g.x) > near) w.lead = g.x + side * near; } }, // up to the anchor, or right to the bell from behind
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
