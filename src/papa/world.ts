// The rules of the story mode, without a single line about drawing or audio, so tests can play it.
// One tick is 1/60 s. x runs along the street, z is how far down the street one stands, y is height.
import { GREAT, LINES, MOVES, type Hit, type Move, type Step, type Who } from './moves';

export interface Pad { x: number; z: number; attack: boolean; jump: boolean; guard: boolean; rage: boolean }
export const REST: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };

export type Place = 'village' | 'church';
export type Beat =
  | { k: 'cue'; name: string; x: number; pitch?: number }
  | { k: 'voice'; name: string; ghost?: boolean }
  | { k: 'spark'; x: number; z: number; y: number; dir: number; kind: 'water' | 'blood' | 'iron' | 'stone'; big: boolean }
  | { k: 'shake'; v: number }
  | { k: 'flash'; v: number; rage?: boolean }
  | { k: 'tide'; x: number; z: number; dir: number }
  | { k: 'lost' } | { k: 'cleared' } | { k: 'end' };

export interface Actor {
  id: number; who: Who; x: number; z: number; y: number; vx: number; vy: number; face: 1 | -1;
  move: string; step: number; t: number; hp: number; max: number;
  /** Ticks frozen by a blow, and ticks drawn white after one. */
  freeze: number; flash: number;
  /** Who the current blow already struck. */
  struck: number[];
  wait: number; poise: number; plan: string[]; aim: number; side: number; gone: boolean;
}
/** One line of the great cut: a point of the street it runs through (x along the street, y on the picture), its slope, and when it was drawn. */
export interface Line { x: number; y: number; a: number; at: number; pic: string; face: 1 | -1 }
export interface Ring { x: number; z: number; r: number; spent: boolean }

export const STREET = { top: 262, depth: 74 } as const;
export const WIDTH: Record<Place, number> = { village: 1760, church: 1000 };
const VIEW = 640, RUN = 2.55, WALK = 1.02, GRAVITY = .33, LEAP = 6.2, BUFFER = 10, PARRY = 9;
const BODY: Record<Who, { half: number; tall: number }> = { hero: { half: 9, tall: 48 }, fisher: { half: 11, tall: 46 }, giant: { half: 34, tall: 100 } };
export const WAVES = [
  { at: 400, foes: [[150, 40, 0], [-250, 24, 50]] },
  { at: 800, foes: [[160, 18, 0], [230, 58, 40], [-240, 40, 90]] },
  { at: 1230, foes: [[140, 22, 0], [220, 56, 25], [-250, 24, 70], [-190, 60, 110]] },
] as const;
const NEUTRAL = new Set(['idle', 'walk', 'run', 'land', 'guard', 'hold']);
const AIR = new Set(['rise', 'float', 'drop']);

interface Scene { len: number; beats: { at: number; act: (w: World) => void }[]; t: number; next: number; done: (w: World) => void }

export class World {
  tick = 0; cam = 0; actors: Actor[] = []; rings: Ring[] = []; beats: Beat[] = [];
  hero: Actor; giant: Actor | null = null;
  rage = 0; phase = 1; wave = -1; locked = false; slow = 0; over = false;
  /** 'cold' is grief, 'hope' after her voice, 'rage' once he hears her suffer. */
  mood: 'cold' | 'hope' | 'rage' = 'cold';
  scene: Scene | null = null;
  /** Where the story walks him to while a scene runs. */
  lead: number | null = null;
  /** While it runs, nobody else on the street can move. */
  great: { t: number; lines: Line[] } | null = null;
  private heavyFeet = 0; // ticks he can only walk, right after standing up
  private queue: { foe: number; in: number }[] = [];
  private ids = 1; private seed: number; private hush = false;
  private held: Pad = REST; private want = { attack: 99, jump: 99, guard: 99, rage: 99 };
  private holdA = 0; private guardAge = 99;

  constructor(public place: Place, opts: { intro?: boolean; wave?: number; seed?: number; rage?: number } = {}) {
    this.seed = opts.seed ?? 7;
    const start = place === 'village' ? (opts.wave ? WAVES[opts.wave].at - 90 : opts.intro ? 20 : 170) : 190;
    this.hero = this.spawn('hero', start, 40, 1, 100);
    if (opts.wave) this.wave = opts.wave - 1;
    this.rage = opts.rage ?? 0;
    if (place === 'church') {
      this.giant = this.spawn('giant', 560, 36, -1, 600); this.giant.wait = 70; this.mood = 'hope';
      if (opts.intro) this.play(churchIntro());
    } else if (opts.intro) this.play(villageIntro()); else this.mood = 'hope';
    if (!opts.intro) this.set(this.hero, 'wake');
    this.cam = this.camGoal();
  }

  /* ---------- small tools ---------- */
  rand() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296; }
  private say(b: Beat) { if (!this.hush) this.beats.push(b); }
  cue(name: string, x: number, pitch?: number) { this.say({ k: 'cue', name, x, pitch }); }
  voice(name: string, ghost = false) { this.say({ k: 'voice', name, ghost }); }
  shake(v: number) { this.say({ k: 'shake', v }); }
  flash(v: number, rage = false) { this.say({ k: 'flash', v, rage }); }
  spawn(who: Who, x: number, z: number, face: 1 | -1, hp: number): Actor {
    const a: Actor = { id: this.ids++, who, x, z, y: 0, vx: 0, vy: 0, face, move: 'idle', step: 0, t: 0, hp, max: hp, freeze: 0, flash: 0, struck: [], wait: 0, poise: 0, plan: [], aim: z, side: 1, gone: false };
    if (who === 'fisher') a.move = 'walk';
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
    const still = !!this.great && this.great.t < GREAT.burst;
    if (this.great) this.cutAll(this.great);
    for (const a of this.actors) {
      if (still && a.who !== 'hero') { if (a.flash > 0) a.flash--; continue; }
      if (a.flash > 0) a.flash--;
      if (a.freeze > 0) { a.freeze--; continue; }
      if (a.who === 'hero') this.steer(a, this.scene ? this.led() : pad); else if (!this.scene) (a.who === 'giant' ? this.think : this.haunt).call(this, a);
      this.advance(a); this.travel(a);
    }
    if (!still) { for (const a of this.actors) if (a.freeze === 0) this.strike(a); this.ripple(); this.crowd(); this.stage(); }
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
      if (a.who === 'fisher') a.gone = true;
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
    if (a.who === 'fisher') { a.wait = a.move === 'hook' ? 40 + this.rand() * 60 : 8 + this.rand() * 26; this.set(a, 'walk'); return; }
    const next = a.plan.shift();
    if (next) { this.turn(a); this.set(a, next); return; }
    if (a.move !== 'idle' && a.move !== 'walk') a.wait = this.phase === 2 ? 34 : 50;
    this.set(a, 'idle');
  }
  private travel(a: Actor) {
    a.x += a.vx;
    if (a.y > 0 || a.vy > 0) {
      a.y += a.vy; a.vy -= GRAVITY * (a.move === 'plunge' ? 1.7 : 1);
      if (a.y <= 0) {
        a.y = 0; a.vy = 0; a.vx = 0;
        if (a.move === 'thrown') { if (a.hp <= 0) { this.cue('body', a.x); this.set(a, 'dying'); } else this.set(a, 'floor'); }
        else if (a.move === 'plunge') this.set(a, 'crash');
        else if (a.move === 'dive') this.set(a, 'crash');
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
  /** The great cut, from the player's hand or from the story. */
  begin() { const h = this.hero, f = this.near(h, 999, true); this.rage = 0; if (f) h.face = f.x > h.x ? 1 : -1; this.rings = []; h.vx = 0; h.y = 0; h.vy = 0; this.great = { t: 0, lines: [] }; this.set(h, 'rage'); }
  private cutAll(g: { t: number; lines: Line[] }) {
    const h = this.hero, foes = this.foes().filter(f => Math.abs(f.x - this.cam - VIEW / 2) < VIEW / 2 + 40), n = g.lines.length;
    if (n < GREAT.cuts.length && g.t === GREAT.cuts[n]) {
      const f = n % 3 === 2 ? undefined : foes[(n - (n / 3 | 0)) % Math.max(1, foes.length)], [slope, pic] = LINES[n], back = n % 2 ? -1 : 1, big = f?.who === 'giant' ? 62 : 30; // every third one just crosses the street
      const x = (f?.x ?? this.cam + VIEW / 2) + (this.rand() - .5) * 2 * (f ? big : 190), y = STREET.top + (f ? f.z - BODY[f.who].tall * .5 : -20) + (this.rand() - .5) * 1.5 * (f ? big : 50);
      g.lines.push({ x, y, a: slope * h.face, at: g.t, pic, face: h.face * back as 1 | -1 }); if (f) f.flash = 4;
      this.cue('rip', x, .92 + n * .05); this.shake(1.5 + n * .4);
    }
    // he comes back on the far side, with all of them behind him
    if (g.t === GREAT.back - 1) {
      const xs = foes.map(f => f.x - this.cam), room = foes.some(f => f.who === 'giant') ? 150 : 96, past = !xs.length ? VIEW / 2 + h.face * 200 : h.face > 0 ? Math.max(...xs) + room : Math.min(...xs) - room, fits = past > 60 && past < VIEW - 60;
      if (!fits && xs.length) h.face = h.face > 0 ? -1 : 1; // no room there: he came back through them once more
      h.x = this.cam + (fits || !xs.length ? past : h.face > 0 ? Math.max(...xs) + room : Math.min(...xs) - room);
      h.x = this.cam + Math.max(50, Math.min(VIEW - 50, h.x - this.cam));
    }
    if (g.t === GREAT.burst) { this.flash(.95); this.slow = 26; const at = foes.length ? foes : [h]; for (const f of at) this.say({ k: 'tide', x: f.who === 'hero' ? this.cam + VIEW / 2 : f.x, z: f.z, dir: h.face }); }
    const blow = g.t - GREAT.burst;
    if (blow >= 0 && blow % 3 === 0 && blow / 3 < GREAT.blows) {
      const last = blow / 3 === GREAT.blows - 1;
      for (const f of foes) {
        const big = f.who === 'giant'; if (!big && blow) continue;
        this.hurt(f, big ? { dmg: last ? 19 : 7, from: 0, to: 0, depth: 0, push: 0, stop: 0, shake: 5 } : { dmg: 60, from: 0, to: 0, depth: 0, push: 3.4, lift: 5.4, stop: 0, shake: 5 }, h, h.face);
      }
    }
    if (++g.t >= GREAT.over || h.move !== 'rage') this.great = null;
  }
  private near(a: Actor, reach: number, behind = false) {
    let best: Actor | null = null, d = reach;
    for (const f of this.foes()) { const q = Math.abs(f.x - a.x); if (q < d && (behind || (f.x - a.x) * a.face > -20)) { d = q; best = f; } }
    return best;
  }

  /* ---------- the drowned ---------- */
  private haunt(a: Actor) {
    const h = this.hero;
    if (a.move !== 'walk' || h.hp <= 0) return;
    const dx = h.x - a.x, dz = h.z - a.z, gap = Math.abs(dx);
    a.face = dx > 0 ? 1 : -1;
    if (a.wait > 0) a.wait--;
    const busy = this.actors.filter(o => o.who === 'fisher' && o.move === 'hook').length;
    if (a.wait <= 0 && gap < 66 && gap > 10 && Math.abs(dz) < 10 && busy < (this.wave > 0 ? 2 : 1)) { this.set(a, 'hook'); return; }
    const hang = a.wait > 0 ? 84 + a.id % 3 * 16 : 50, v = a.wait > 0 ? .7 : 1.3;
    const gx = h.x - a.face * hang, gz = a.wait > 0 ? Math.max(4, Math.min(70, h.z + (a.id % 2 ? 26 : -26))) : h.z;
    if (Math.abs(gx - a.x) > 3) a.x += Math.sign(gx - a.x) * v;
    if (Math.abs(gz - a.z) > 2) a.z += Math.sign(gz - a.z) * v * .7;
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
    this.rings = this.rings.filter(r => r.r < 380);
  }

  /* ---------- blows ---------- */
  private strike(a: Actor) {
    const hit = this.now(a).hit; if (!hit) return;
    for (const b of this.actors) {
      if ((a.who === 'hero') === (b.who === 'hero') || a.struck.includes(b.id) || b.hp <= 0) continue;
      const ahead = (b.x - a.x) * a.face, half = BODY[b.who].half;
      if (ahead < hit.from - half || ahead > hit.to + half || Math.abs(b.z - a.z) > hit.depth + (b.who === 'giant' ? 8 : 0)) continue;
      if (hit.up ? b.y > hit.up : Math.abs(b.y - a.y) > 46) continue;
      a.struck.push(b.id); this.hurt(b, hit, a, a.x < b.x ? 1 : a.x > b.x ? -1 : a.face);
    }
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
        if (by !== b) { by.plan = []; this.set(by, 'hurt'); if (by.who === 'giant') by.poise = 0; }
        return true;
      }
      if (facing && !hit.breaks && (b.move === 'guard' || b.move === 'hold' || b.move === 'block')) {
        this.set(b, 'block'); b.hp = Math.max(1, b.hp - 1); this.rage = Math.min(100, this.rage + 4); freeze(6); this.shake(2);
        this.say({ k: 'spark', ...at, x: b.x + b.face * 18, dir, kind: 'iron', big: false }); return true;
      }
      b.hp -= hit.dmg; this.rage = Math.min(100, this.rage + hit.dmg * 1.1); this.cue('body', b.x);
      this.say({ k: 'spark', ...at, dir, kind: 'blood', big: hit.dmg > 14 });
    } else {
      const open = b.who === 'giant' && b.move === 'hurt', dmg = hit.dmg * (open ? 1.3 : 1);
      b.hp -= dmg; if (by.move !== 'rage') this.rage = Math.min(100, this.rage + dmg * .42);
      this.cue(b.who === 'giant' ? 'bellhit' : 'flesh', b.x);
      this.say({ k: 'spark', ...at, y: b.who === 'giant' ? 34 + this.rand() * 40 : at.y, dir, kind: b.who === 'giant' ? 'stone' : 'water', big: hit.dmg > 14 });
    }
    b.flash = hit.dmg < 8 ? 4 : 6; freeze(hit.stop); if (hit.shake) this.shake(hit.shake);
    if (b.who === 'giant') { this.toughen(b, hit.dmg); return true; }
    // once the hook is on its way down, a light cut no longer stops it
    if (b.who === 'fisher' && b.move === 'hook' && b.step > 0 && b.step < 4 && !hit.lift && b.hp > 0) return true;
    b.face = dir > 0 ? -1 : 1; b.vx = dir * hit.push;
    if (hit.lift) { b.vy = hit.lift; b.y = Math.max(b.y, .1); this.set(b, 'thrown'); b.t = 0; b.vx = dir * hit.push * .55; }
    else if (b.y > 0) { b.vy = 1.5; this.set(b, 'thrown'); }
    else if (b.hp <= 0) this.set(b, 'dying');
    else { b.move = ''; this.set(b, 'hurt'); }
    if (b.hp <= 0) { if (b.who === 'hero') this.slow = 50; else if (!this.foes().length) this.slow = 26; }
    return true;
  }
  private toughen(b: Actor, dmg: number) {
    b.poise += dmg;
    if (b.hp <= 0) { b.hp = 0; b.plan = []; this.rings = []; this.slow = 70; this.flash(1); this.set(b, 'dying'); this.actors.forEach(o => { if (o.who === 'fisher' && o.move !== 'dying') { o.hp = 0; o.y = 0; this.set(o, 'dying'); } }); this.play(bellFalls()); return; }
    if (this.phase === 1 && b.hp <= b.max / 2) { b.plan = []; b.poise = 0; this.set(b, 'hurt'); this.phase = 2; this.slow = 30; this.play(herVoice()); return; }
    if (b.poise >= (this.phase === 2 ? 130 : 115) && b.move !== 'hurt') { b.poise = 0; b.plan = []; this.set(b, 'hurt'); }
  }

  /* ---------- keeping bodies apart, waves, camera ---------- */
  private crowd() {
    const through = (a: Actor) => a.move === 'roll' || (a.move === 'dash' && !this.now(a).free);
    const h = this.hero, r = h.move === 'roll' ? h.aim : null;
    if (r !== null) h.z += (r - h.z) * .12;
    for (let i = 0; i < this.actors.length; i++) for (let j = i + 1; j < this.actors.length; j++) {
      const a = this.actors[i], b = this.actors[j];
      if (a.y > 14 || b.y > 14 || a.move === 'dying' || b.move === 'dying' || through(a) || through(b) || Math.abs(a.z - b.z) > (a.who === 'giant' || b.who === 'giant' ? 16 : 9)) continue;
      const need = (BODY[a.who].half + BODY[b.who].half) * .85, d = b.x - a.x;
      if (Math.abs(d) >= need) continue;
      const wall = a.who === 'giant' || b.who === 'giant', push = Math.min(4, (need - Math.abs(d)) * (wall ? .7 : .3)) * (d >= 0 ? 1 : -1);
      if (a.who !== 'giant') a.x -= push; if (b.who !== 'giant') b.x += push;
      if (a.who === 'fisher' && b.who === 'fisher') { const lane = b.z >= a.z ? .35 : -.35; a.z -= lane; b.z += lane; }
    }
  }
  drown(x: number, z: number, hp: number) {
    const f = this.spawn('fisher', Math.max(this.cam + 24, Math.min(this.cam + VIEW - 24, x)), z, x > this.hero.x ? -1 : 1, hp);
    this.set(f, 'rise'); return f;
  }
  private stage() {
    if (this.scene || this.over || this.hero.hp <= 0) return;
    if (this.place === 'church') {
      const g = this.giant!;
      if (this.phase === 2 && g.hp < g.max * .24 && this.wave < 9) { this.wave = 9; this.drown(this.hero.x - 150, 20, 20); this.drown(this.hero.x + 150, 60, 20); }
      return;
    }
    for (const q of this.queue) if (--q.in === 0) { const f = WAVES[this.wave].foes[q.foe]; this.drown(this.cam + VIEW / 2 + f[0], f[1], 38); }
    this.queue = this.queue.filter(q => q.in > 0);
    if (this.locked && !this.queue.length && !this.foes().length) {
      this.locked = false; this.hero.hp = Math.min(100, this.hero.hp + 22);
      if (this.wave === WAVES.length - 1) this.play(whereIsShe());
    }
    const next = WAVES[this.wave + 1];
    if (!this.locked && next && this.hero.x > next.at) { this.wave++; this.locked = true; this.heavyFeet = 0; this.queue = next.foes.map((f, i) => ({ foe: i, in: 8 + f[2] })); }
    if (!this.locked && !next && this.hero.x > WIDTH.village - 60) { this.over = true; this.say({ k: 'cleared' }); }
  }
  private camGoal() {
    const free = this.hero.x - VIEW / 2 + this.hero.face * 26, w = WIDTH[this.place] - VIEW;
    if (this.locked) return Math.min(w, Math.max(0, WAVES[this.wave].at - VIEW / 2 + 40));
    if (this.place === 'church' && this.giant) return Math.max(0, Math.min(w, free * .7 + (this.giant.x - VIEW / 2) * .3));
    return Math.max(0, Math.min(w, free));
  }
  weary(ticks: number) { this.heavyFeet = ticks; }
  /** The bell's cry throws him a few steps back, without a wound. */
  shove() {
    const h = this.hero, g = this.giant!; if (this.great || h.move === 'dying') return;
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
/** He asks the empty street. Only the bell answers. */
function whereIsShe(): Script {
  return {
    len: 400, beats: [
      { at: 30, act: w => { w.set(w.hero, 'idle'); w.voice('papa_where'); } },
      { at: 285, act: w => { w.mood = 'rage'; w.cue('toll', w.cam + 760); w.shake(4); } },
    ], done: w => { w.mood = 'rage'; },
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
/** The bell cracks and her voice comes out of it, until he smothers it. The being asks what he has heard already. */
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
/** The being counts. Then the same tune, from inside the fallen bell, and he walks to it. What he finds there is told in pictures (tale.ts). */
function bellFalls(): Script {
  return {
    len: 1020, beats: [
      { at: 24, act: w => w.shove() },
      { at: 210, act: w => { w.set(w.hero, 'idle'); w.voice('boss_heard'); } },
      { at: 420, act: w => { w.mood = 'cold'; w.voice('demon_one'); } },
      { at: 640, act: w => { w.mood = 'hope'; w.voice('girl_song', true); } },
      { at: 720, act: w => { const h = w.hero, g = w.giant!, side = h.x < g.x ? -1 : 1, near = side === g.face ? 116 : 66; if (Math.abs(h.x - g.x) > near) w.lead = g.x + side * near; } }, // up to the anchor, or right to the bell from behind
    ], done: w => { w.over = true; w.beats.push({ k: 'end' }); },
  };
}
