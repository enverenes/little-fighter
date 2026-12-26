// The storm over the bridge: where lightning is about to come down, the rods that call it, and the two who live in it.
// Their moves are in gale.ts, what the lightning looks like is in dusk.ts.
import { isSmall, type Hit } from './moves';
import { busy, lane, toward, turnTo, within } from './pace';
import type { Actor, World } from './world';

/** How high a shrike flies. */
export const SKY = 64;
/** Whoever is in one of these moves is held up by its wings. */
const WINGS: Partial<Record<Actor['who'], ReadonlySet<string>>> = { shrike: new Set(['rise', 'walk', 'hang', 'swoop', 'fling']), veyra: new Set(['mount', 'soar', 'stoop']) };
export const aloft = (a: Actor) => !!WINGS[a.who]?.has(a.move);

/** Circles over him out of reach. Then it hangs still and comes down in one long curve, or throws its feathers. */
export function shrike(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z;
  if (a.move === 'rise') { a.y -= 2.6; turnTo(a, h); if (a.y <= SKY) { a.y = SKY; w.set(a, 'walk'); } return; }
  if (a.move === 'hang') { turnTo(a, h); a.z += within(dz, .9); a.y += within(SKY + 8 - a.y, .8); return; }
  if (a.move === 'swoop') { // down to his chest and up again on the other side
    a.aim++; a.x += a.face * 5.4; const u = Math.min(1, a.aim / 46), v = 2 * u - 1; a.y = 9 + (SKY - 5) * v * v; return;
  }
  if (a.move === 'fling') { if (a.step === 0) turnTo(a, h); return; }
  if (a.move !== 'walk') return;
  const gap = Math.abs(h.x - a.x); turnTo(a, h); a.y += within(SKY + Math.sin(w.tick / 17 + a.id * 2) * 5 - a.y, 1.8);
  if (a.wait <= 0 && a.y > SKY - 12 && busy(w) < 3) {
    if (gap > 74 && gap < 160 && Math.abs(dz) < 20) { a.aim = 0; w.set(a, 'hang'); return; }
    if (gap > 150 && gap < 300 && w.rand() < .05) { w.set(a, 'fling'); return; }
  }
  const far = 118 + a.id % 3 * 22; toward(a, h.x + a.side * far, a.wait > 0 ? lane(a, h) : h.z, 1.9);
}
/** Puts his rods where the father wants to stand, and keeps out of their way himself. */
export function warden(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z;
  if (a.move === 'plant' && a.step === 0) { turnTo(a, h); return; }
  if (a.move === 'stab' && a.step === 0) { turnTo(a, h); a.z += within(dz, .6); return; }
  if (a.move !== 'walk') return;
  const gap = Math.abs(h.x - a.x), wall = a.x < w.cam + 46 || a.x > w.cam + 594; turnTo(a, h);
  if (a.wait < 40 && gap < 60 && gap > 8 && Math.abs(dz) < 10 && busy(w) < 3) { w.set(a, 'stab'); return; }
  if (a.wait <= 0 && gap < 128 && Math.abs(dz) < 26 && busy(w) < 3 && w.storm.rods.length < 2) { w.set(a, 'plant'); return; }
  toward(a, a.wait > 0 ? gap < 120 && !wall ? h.x - a.face * 150 : gap > 190 ? h.x - a.face * 170 : a.x : h.x - a.face * 88, a.wait > 0 ? lane(a, h) : h.z, a.wait > 0 ? 1.1 : 1.25);
}

/* ---------- lightning ---------- */
/** One place where it will come down: `t` runs up to `wait`, then it strikes, and for `GLOW` ticks more it can be seen. Below zero it still follows him. */
export interface Fall { x: number; z: number; t: number; wait: number; r: number; dmg: number; by: Actor | null; /** It doesn't ask whose side anybody is on. */ all: boolean; /** The father has called it down himself. */ his?: boolean }
/** One iron rod: it stands, flies where his blade sent it, or sticks in somebody. */
export interface Rod { x: number; z: number; y: number; vx: number; t: number; state: 'stand' | 'fly' | 'stuck'; foe: Actor | null; by: Actor }
export const GLOW = 16;
/** How long a rod waits for its lightning, how long once it has found somebody, how fast and how far it flies when it is struck. */
export const ROD = { waits: 116, soon: 16, speed: 9, way: 30, r: 40 } as const;
const BITE: Hit = { dmg: 0, from: 0, to: 0, depth: 0, push: 3.6, lift: 2.8, stop: 6, shake: 6, breaks: true };

export class Storm {
  falls: Fall[] = []; rods: Rod[] = [];
  /** Ticks for which the last lightning still lights everything. */
  lit = 0;
  /** Where he stands in `after` ticks. */
  call(w: World, after: number, by: Actor, wait = 44, dmg = 16) { this.falls.push({ x: w.hero.x, z: w.hero.z, t: -after, wait, r: 26, dmg, by, all: false }); }
  at(x: number, z: number, by: Actor | null, wait: number, dmg = 16) { this.falls.push({ x, z, t: 0, wait, r: 26, dmg, by, all: false }); }
  /** One of his scars calls it, and it knows whom he means. */
  strikes(x: number, z: number, wait: number, dmg: number) { this.falls.push({ x, z, t: 0, wait, r: 24, dmg, by: null, all: true, his: true }); }
  plant(a: Actor) { this.rods.push({ x: a.x + a.face * 21, z: a.z + 1, y: 0, vx: 0, t: 0, state: 'stand', foe: null, by: a }); }
  still() { this.falls = this.falls.filter(f => f.t >= f.wait); this.rods = []; }

  fly(w: World) {
    const h = w.hero; if (this.lit > 0) this.lit--;
    this.rods = this.rods.filter(r => {
      r.t++; const hit = w.now(h).hit, ahead = (r.x - h.x) * h.face;
      if (r.state === 'stand' && hit && r.vx === 0 && ahead > hit.from - 6 && ahead < hit.to + 6 && Math.abs(r.z - h.z) < hit.depth + 3 && h.y < 40) { r.state = 'fly'; r.vx = h.face * ROD.speed; r.y = 22; r.t = 0; h.freeze = Math.max(h.freeze, 4); w.cue('zrod', r.x); w.shake(4); w.say({ k: 'spark', x: r.x, z: r.z, y: 26, dir: h.face, kind: 'iron', big: true }); return true; }
      if (r.state === 'fly') {
        r.x += r.vx; const f = w.foes().find(q => Math.abs(q.x - r.x) < 17 && Math.abs(q.z - r.z) < 15 && q.y < 80 && !w.now(q).safe);
        if (f) { r.state = 'stuck'; r.foe = f; r.t = ROD.waits - ROD.soon; w.hurt(f, { ...BITE, dmg: 8, lift: undefined, push: 2, stop: 4 }, { ...h, x: r.x - r.vx }, Math.sign(r.vx)); w.cue('xstick', r.x); return true; }
        if (r.t > ROD.way) { r.state = 'stand'; r.y = 0; r.t = ROD.waits - ROD.soon; w.cue('zplant', r.x, 1.3); w.chip(r.x, r.z); }
        return true;
      }
      if (r.state === 'stuck') { const f = r.foe!; r.x = f.x; r.z = f.z + 1; r.y = 16 + f.y; if (f.gone) { r.state = 'stand'; r.foe = null; r.y = 0; } }
      if (r.t === 20 || r.t === 62 || r.t === ROD.waits - ROD.soon) w.cue('yspark', r.x, r.t < 30 ? .9 : r.t < 70 ? 1.05 : 1.25);
      if (r.t < ROD.waits) return true;
      this.falls.push({ x: r.x, z: r.z, t: 0, wait: 0, r: ROD.r, dmg: 15, by: null, all: true }); return false;
    });
    this.falls = this.falls.filter(f => {
      f.t++; if (f.t <= 0) { f.x = h.x; f.z = h.z; return true; }
      if (f.t === 1 && f.wait > 1) w.cue('yspark', f.x);
      if (f.t === Math.max(1, f.wait)) this.strike(w, f);
      return f.t < f.wait + GLOW;
    });
  }
  private strike(w: World, f: Fall) {
    const h = w.hero, on = (a: Actor) => Math.abs(a.x - f.x) < f.r && Math.abs(a.z - f.z) < f.r * .4 + 2 && a.y < 90, dir = (a: Actor) => a.x < f.x ? -1 : 1; w.cue('ybolt', f.x); w.shake(6); this.lit = 26;
    if (h.hp > 0 && !w.great && !f.his && on(h)) w.hurt(h, { ...BITE, dmg: f.dmg }, { ...(f.by ?? h), x: f.x - dir(h) }, dir(h));
    if (f.all) for (const a of w.foes()) if (on(a)) w.hurt(a, { ...BITE, dmg: f.his ? f.dmg : isSmall(a.who) ? 30 : 20 }, { ...h, x: f.x - dir(a) }, dir(a));
  }
}
