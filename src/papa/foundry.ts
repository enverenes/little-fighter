// How the foundry thinks: the ladler who throws molten iron, the husk that no longer feels a blow, and the fire they leave on the ground.
// Their moves are in forge.ts, what the fire looks like is in heat.ts.
import { isSmall, type Hit } from './moves';
import { busy, lane, toward, turnTo, within } from './pace';
import type { Actor, World } from './world';

/** What is left of a husk once the iron is off: this much life, and this long until he lies down by himself. */
export const CORE = 12, FADES = 330;
/** A blow that breaks a guard, or a burning blade, goes this much deeper into the iron. */
const DEEP = 1.55;

/** Keeps the length of a throw between them and never throws at somebody who is already burning. */
export function ladler(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z;
  if (a.move === 'scoop' && a.step === 0) { turnTo(a, h); return; }
  if (a.move === 'jab' && a.step === 0) { turnTo(a, h); a.z += within(dz, .6); return; }
  if (a.move !== 'walk') return;
  const gap = Math.abs(h.x - a.x), wall = a.x < w.cam + 46 || a.x > w.cam + 594; turnTo(a, h);
  if (a.wait < 40 && gap < 52 && gap > 8 && Math.abs(dz) < 10 && busy(w) < 3) { w.set(a, 'jab'); return; }
  if (a.wait <= 0 && gap > 84 && gap < 270 && busy(w) < 3 && w.slag.blobs.length < 2) { w.set(a, 'scoop'); return; }
  toward(a, gap > 215 ? h.x - a.face * 196 : gap < 130 && !wall ? h.x - a.face * 168 : a.x, lane(a, h), 1.02);
}
/** It walks at him in a straight line, and nothing he does makes it stop, until the iron breaks. */
export function husk(w: World, a: Actor) {
  const h = w.hero, dz = h.z - a.z;
  if (a.hp <= CORE) { // the thin one
    if (a.move === 'walk') w.set(a, 'bare'); if (a.move !== 'bare') return; a.x -= Math.sign(h.x - a.x) * .12; if (++a.poise > FADES) { a.hp = 0; w.set(a, 'dying'); } return;
  }
  if ((a.move === 'swing' || a.move === 'smash') && a.step === 0) { if (a.t < 18) turnTo(a, h); a.z += within(dz, .5); return; }
  if (a.move !== 'walk') return;
  const gap = Math.abs(h.x - a.x); turnTo(a, h);
  if (a.wait <= 0 && gap < 58 && Math.abs(dz) < 12 && busy(w) < 3) { w.set(a, w.rand() < .55 ? 'swing' : 'smash'); return; }
  toward(a, h.x - a.face * (a.wait > 0 ? 66 : 38), h.z, a.wait > 0 ? .4 : .78);
}
/** A blow against the iron. It rings and goes on; the last one breaks it open. */
export function shell(w: World, b: Actor, hit: Hit, by: Actor, dir: number, force: number) {
  const deep = hit.breaks || w.hot > 0 ? DEEP : 1, stop = Math.max(3, hit.stop); b.hp -= force * deep * (b.move === 'open' ? 1.3 : 1);
  by.freeze = Math.max(by.freeze, stop); b.freeze = Math.max(b.freeze, stop); b.flash = 4; w.cue('uclank', b.x, .9 + w.rand() * .25); w.shake(hit.breaks ? 6 : 2); w.kick(dir, hit.breaks ? 4.5 : 1.8 + hit.dmg / 7.5);
  w.say({ k: 'spark', x: b.x - dir * 9, z: b.z, y: 36 + w.rand() * 14, dir: -dir, kind: 'iron', big: deep > 1 });
  if (b.hp <= CORE) { b.hp = CORE; b.daze = 0; b.poise = 0; b.vx = 0; w.set(b, 'burst'); w.say({ k: 'shell', x: b.x, z: b.z }); } else if (hit.breaks) b.vx = dir * 2.2;
}

/* ---------- molten iron ---------- */
/** A spoonful in the air. It comes down after `long` ticks where he stood when it was thrown. */
export interface Blob { x: number; z: number; y: number; from: readonly [x: number, z: number, y: number]; to: readonly [x: number, z: number]; t: number; long: number; high: number; by: Actor | null; home: boolean; cold: boolean }
/** Where it still burns. */
export interface Pool { x: number; z: number; r: number; t: number; life: number; /** It runs that way in a crack, one after the other: they are one stream. */ run?: 1 | -1 }
/** Fire that runs along the street away from the tongs. */
interface Fuse { x: number; z: number; dir: number; left: number; t: number; by: Actor; struck: boolean }
const DROP: Hit = { dmg: 11, from: 0, to: 0, depth: 0, push: 3, stop: 6, shake: 5 }, LINE: Hit = { dmg: 12, from: 0, to: 0, depth: 0, push: 3.4, lift: 2.6, stop: 6, shake: 5, breaks: true };
const POOLS = 26;

export class Slag {
  blobs: Blob[] = []; pools: Pool[] = []; fuses: Fuse[] = []; private stung = 0;
  /** Out of the spoon, at the place where he stands now. */
  toss(w: World, a: Actor) { const h = w.hero, dx = within(h.x - a.x, 290); this.blobs.push({ x: a.x, z: a.z, y: 50, from: [a.x + a.face * 44, a.z, 50], to: [a.x + dx, h.z], t: 0, long: 46, high: 62, by: a, home: false, cold: false }); }
  /** From over the hearth, one after the other, always at the place where he stands when it breaks loose. */
  loosen(w: World, wait: number) { const h = w.hero; this.blobs.push({ x: h.x, z: h.z, y: 300, from: [h.x, h.z, 300], to: [h.x, h.z], t: -wait, long: 44, high: 0, by: null, home: false, cold: true }); }
  /** Along the ground, in the lane he stood in. */
  fuse(a: Actor, z: number) { this.fuses.push({ x: a.x + a.face * 74, z, dir: a.face, left: 17, t: 0, by: a, struck: false }); }
  burn(x: number, z: number, r: number, life: number, run?: 1 | -1) { this.pools.push({ x, z, r, t: 0, life, run }); if (this.pools.length > POOLS) this.pools.shift(); }
  still() { this.blobs = []; this.fuses = []; for (const p of this.pools) p.life = Math.min(p.life, p.t + 40); }

  fly(w: World) {
    const h = w.hero;
    this.blobs = this.blobs.filter(b => {
      if (++b.t <= 0) { if (b.cold) { b.from = [h.x, h.z, 300]; b.to = [h.x, h.z]; b.x = h.x; b.z = h.z; } return true; }
      if (b.home && b.by) b.to = [b.by.x, b.by.z]; const u = Math.min(1, b.t / b.long), k = b.cold ? u * u : u; b.x = b.from[0] + (b.to[0] - b.from[0]) * u; b.z = b.from[1] + (b.to[1] - b.from[1]) * u; b.y = b.from[2] * (1 - k) + 4 * b.high * u * (1 - u);
      if (u < 1) return true; w.cue('lsplash', b.x); w.say({ k: 'melt', x: b.x, z: b.z, cold: b.cold });
      if (b.home) { if (b.by && b.by.hp > 0) w.hurt(b.by, { ...DROP, dmg: 30, lift: 3, push: 4, breaks: true }, h, b.by.x > h.x ? 1 : -1); this.burn(b.x, b.z, 20, 170); return false; }
      if (Math.abs(b.x - h.x) < 24 && Math.abs(b.z - h.z) < 12 && h.y < 12 && h.hp > 0 && !w.great) {
        const from = b.by ? b.by.x : h.x + h.face, turned = !!b.by && w.parries(from), dir = from > h.x ? -1 : 1;
        if (w.hurt(h, DROP, turned ? h : { ...(b.by ?? h), x: from }, dir) && turned) { b.home = true; b.t = 0; b.long = 26; b.high = 40; b.from = [h.x, h.z, 30]; return true; }
      }
      if (!b.cold) this.burn(b.x, b.z, 21, 250); return false;
    });
    this.fuses = this.fuses.filter(f => {
      if (++f.t % 3) return true; f.x += f.dir * 22; this.burn(f.x, f.z, 14, 128, f.dir < 0 ? -1 : 1); if (f.t % 9 === 0) w.cue('lsplash', f.x, 1.2);
      if (!f.struck && Math.abs(f.x - h.x) < 17 && Math.abs(f.z - h.z) < 10 && h.y < 9 && w.hot <= 0 && h.hp > 0 && !w.great) { const turned = w.parries(f.x - f.dir * 24); if (w.hurt(h, LINE, turned ? h : f.by, f.dir)) { f.struck = true; if (turned) return false; } }
      return --f.left > 0 && f.x > 0;
    });
    this.pools = this.pools.filter(p => ++p.t < p.life); const on = (a: Actor) => this.pools.some(p => p.t < p.life - 24 && Math.abs(a.x - p.x) < p.r + 3 && Math.abs(a.z - p.z) < p.r * .34 + 3);
    // he can cross it, but not stand in it; with the sword alight it is his own fire
    if (h.y < 3 && h.hp > 0 && w.hot <= 0 && !w.great && !w.now(h).safe && on(h)) { if (this.stung++ % 24 === 0) { h.hp = Math.max(1, h.hp - 4); h.flash = 4; w.cue('burnt', h.x); w.shake(1); } } else if (this.stung % 24) this.stung++; else this.stung = 0;
    for (const a of w.actors) if (isSmall(a.who) && a.who !== 'husk' && a.move === 'floor' && a.step === 0 && a.t === 1 && on(a)) { a.hp -= 9; a.flash = 5; w.cue('burnt', a.x); if (a.hp <= 0) w.set(a, 'dying'); }
  }
}
