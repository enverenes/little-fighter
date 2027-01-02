// The great hammer at the end of the hall, cast as the face of somebody who sleeps, and the one who has to haul it up again on every count.
// Nobody can hurt the iron itself. Three bands hold it together, and one can only reach them while it lies on the ground.
// Whoever rings the bell takes the count away from the one at the chain. What the two look like is in press.ts.
import { bar, BEAT, crush, DROP, hammer, RAM, type Hammer } from './hammer';
import type { Hit } from './moves';
import { within } from './pace';
import { heHolds, letsGo } from './scenes';
import { EMBER, type Actor, type World } from './world';

/** How fast it comes after him, and how long it lies where it fell. Calm, rough, wild. */
const CHASE = [1.45, 1.75, 1.9] as const, LIES = [112, 94, 86] as const;
/** What the bell does to whoever hauls: so long he listens, and so long he hears nothing new after it. */
export const LISTENS = { long: 96, again: 480 } as const;
/** Two smaller ones hang on either side. They fall on two. */
const SIDES: readonly (readonly [x: number, z: number])[] = [[5400, 20], [5520, 54], [5760, 20], [5880, 54]];

type State = 'hangs' | 'drops' | 'up' | 'lies' | 'again' | 'broken';

export class Ram {
  a: Actor | null = null; state: State = 'hangs'; t = 0; bands: number = RAM.bands;
  /** So long he at the chain still listens to something else than the count, and until when he hears nothing new. */
  listens = 0; private deaf = 0; private twice = false; private tell = 1; private from = 0;
  /** Ticks since nobody makes him haul any more, since he pushes the gate up, since the father goes through it, and since it is shut again. */
  free = -1; gate = -1; through = -1; shut = -1;
  /** He has asked him in. */
  private called = false;
  /** The two small ones that fall this time. */
  sides: Hammer[] = [];
  foot: Hammer = { ...hammer(0, 2), half: 46, deep: 24 };

  /** `at once`: he has been here before. */
  wake(w: World, once = false) { const a = this.a = w.spawn('ram', once ? 5640 : 5600, 40, -1, RAM.band * RAM.bands); a.y = RAM.high + 90; this.state = 'hangs'; if (once) { this.to('up'); this.t = -50; w.locked = true; } }
  /** It comes down where nobody stands yet. */
  drop() { this.to('drops'); }
  begin() { this.to('up'); this.t = -24; this.tell = 1; }
  private to(s: State) { this.state = s; this.t = 0; }
  /** Ticks from one count to the next, now. */
  k(w: World) { return Math.round(BEAT[w.hard] * RAM.turns[Math.min(2, RAM.bands - this.bands)]); }
  /** It no longer follows him: from here on he can see where it will fall. */
  sure(w: World) { const k = this.k(w); const m = this.follows(k); return this.state === 'up' ? (this.t - m) / (2 * k - m) : this.state === 'again' ? (this.t - 22) / (RAM.again - 22) : 0; }
  /** So long it hangs over him. After that he has always as much time as he needs to get out from under it, if he runs at once. */
  private follows(k: number) { return Math.min(k * 1.5, 2 * k - 28); }

  fly(w: World) {
    const a = this.a; if (!a) return; const h = w.hero; this.t++; if (this.free >= 0) this.free++; if (this.gate >= 0) this.gate++; if (this.through >= 0) this.through++; if (this.shut >= 0) this.shut++;
    const f = this.foot; if (this.state === 'broken') {
      a.y = 0; const d = a.x - RAM.gate, away = (d > 40 ? 1 : -1) * 128; if (Math.abs(d) < 128) { a.x += within(away - d, 5 * .95 ** this.t + .4); if (this.t % 7 === 1 && this.t < 44) w.cue('cgate', a.x, 1.5); } // what bursts out of it pushes it out of the way
      if (this.called) h.z += within(8 - h.z, .5); if (!w.scene && this.through < 0 && h.hp > 0 && Math.abs(h.x - RAM.gate + 6) < 48) { this.called = true; w.play(heHolds()); } return;
    }
    if (this.state === 'hangs') { a.y = RAM.high + 90; return; }
    if (this.state === 'drops') { const u = this.t / 10; a.y = Math.max(0, (RAM.high + 90) * (1 - u * u)); if (this.t === 10) this.falls(w, a, false); return; }
    if (w.scene) { this.t--; return; } if (h.hp <= 0) { if (this.state === 'lies') this.t = 1; } if (this.deaf > 0) this.deaf--; if (this.listens > 0) this.listens--; w.set(a, this.bands < RAM.bands ? 'cracked' : 'idle');
    const k = this.k(w), chase = CHASE[w.hard] + (RAM.bands - this.bands) * .1, after = (v: number) => { a.x += within(h.x - a.x, v); a.z += within(Math.max(14, Math.min(60, h.z)) - a.z, v * .6); a.x = Math.max(w.cam + 60, Math.min(w.cam + 580, a.x)); };
    if (this.state === 'up') {
      if (this.t === 0) this.from = a.y; if (this.t === 1) { this.from = a.y; w.cue('chaul', RAM.gate); if (this.tell) w.voice('sevrin_one', true); this.choose(w, h); }
      if (this.t >= 1) { const u = Math.min(1, this.t / RAM.lift); a.y = this.from + (RAM.high - this.from) * u * u * (3 - 2 * u); if (this.t > RAM.lift * .6 && this.t < this.follows(k)) after(chase); }
      if (this.bands === 1 && this.t === Math.round(k * .3)) this.drips(w, h, k);
      if (this.t === k) { w.cue('clift', a.x); if (this.tell) w.voice('sevrin_two', true); for (const p of this.sides) { crush(w, p); w.cue('cslam', p.x, 1.24); w.shake(5); } }
      if (this.t > 2 * k - DROP.fall) { const u = (this.t - 2 * k + DROP.fall) / DROP.fall; a.y = RAM.high * (1 - u * u); } if (this.t >= 2 * k) { if (this.tell) { w.voice('sevrin_three', true); this.tell--; } this.falls(w, a, this.bands > 1); }
    } else if (this.state === 'again') { // it has no patience left: up a little, after him, and down once more
      const u = this.t / 14, v = (this.t - RAM.again + DROP.fall) / DROP.fall; a.y = v > 0 ? 92 * (1 - v * v) : 92 * Math.min(1, u) ** .6; if (this.t > 6 && this.t < 22) after(chase + 1.3); if (this.t >= RAM.again) this.falls(w, a, true);
    } else { a.y = 0; if (this.t >= LIES[w.hard] && this.listens <= 0) this.to('up'); }
    for (const p of this.sides) { p.c = this.state === 'up' ? this.t - k : p.c + 1; if (p.c < 0) p.h = p.c > -DROP.fall ? DROP.high * (1 - (1 + p.c / DROP.fall) ** 2) : DROP.high; else p.h = p.c < DROP.lies ? 0 : Math.min(DROP.high + 60, (p.c - DROP.lies) / DROP.up * DROP.high); if (p.c > 0 && p.h < DROP.clear) bar(w, p); }
    f.x = a.x; f.z = a.z; f.h = a.y; f.c = this.state === 'lies' ? this.t : 60; if (this.state === 'lies' || a.y < DROP.clear && this.t < 20) bar(w, f);
    if (w.peals.length && this.deaf <= 0) this.hears(w, a);
  }
  /** On which side of him, and which one far away from there. */
  private choose(w: World, h: Actor) {
    this.sides = []; if (this.bands === RAM.bands) return; const near = [...SIDES].sort((p, q) => Math.abs(p[0] - h.x) - Math.abs(q[0] - h.x)); for (const [x, z] of this.bands > 1 ? [near[0]] : [near[0], near[2]]) this.sides.push(hammer(x, 1, z));
  }
  /** With one band left it bleeds. It drips down on him, and lands on two. */
  private drips(w: World, h: Actor, k: number) { w.cue('cpour', h.x); w.slag.blobs.push({ x: h.x, z: h.z, y: 300, from: [h.x, h.z, 300], to: [h.x, h.z], t: 0, long: k - Math.round(k * .3), high: 0, by: null, home: false, cold: false }); }
  /** Three. */
  private falls(w: World, a: Actor, ring: boolean) {
    a.y = 0; w.cue('cslam', a.x, .82); w.shake(13); w.kick(1, 5.5, 1); this.foot.x = a.x; this.foot.z = a.z; if (this.state !== 'drops') crush(w, this.foot); if (ring) w.rings.push({ x: a.x, z: a.z, r: 34, spent: false });
    const more = this.bands === 1 && this.state === 'up' && !this.twice; this.twice = more; this.to(more ? 'again' : 'lies');
  }
  /** Somebody rings a bell, and it isn't the count. He lets the chain run through his hands and listens. */
  private hears(w: World, a: Actor) { this.deaf = LISTENS.again; this.listens = LISTENS.long; w.cue('crelief', RAM.gate); if (this.state !== 'lies') { w.cue('cslam', a.x, 1.1); w.shake(6); w.kick(1, 3, 1); this.sides = []; this.twice = false; this.to('lies'); } }

  /** A blow against the bands. Says whether it met anything. */
  struck(w: World, a: Actor, hit: Hit, by: Actor, dir: number): boolean {
    if (this.state !== 'lies' && !w.great || this.bands <= 0) return false; const burns = by.who === 'hero' && w.hot > 0 && !w.great, dmg = hit.dmg * (burns ? EMBER.edge : 1) * (hit.breaks ? 1.15 : 1); by.freeze = Math.max(by.freeze, hit.stop); a.freeze = Math.max(a.freeze, hit.stop); a.flash = 4; a.hp -= dmg; if (!w.great) w.rage = Math.min(100, w.rage + dmg * .42);
    w.cue('uclank', a.x, .72 + w.rand() * .16); w.shake(hit.breaks ? 5 : 2); w.kick(dir, hit.breaks ? 4.5 : 1.8 + hit.dmg / 7.5); w.say({ k: 'spark', x: a.x - dir * 38, z: a.z, y: 40 + w.rand() * 30, dir: -dir, kind: 'iron', big: hit.dmg > 9 });
    if (a.hp <= (this.bands - 1) * RAM.band) this.burst(w, a); return true;
  }
  private burst(w: World, a: Actor) {
    this.bands--; a.hp = this.bands * RAM.band; w.cue('cband', a.x); w.cue('cpant', RAM.gate); w.shake(11); w.kick(1, 6, -1); w.flash(.5); w.slow = 26; w.rings = []; this.listens = 0; for (const s of [-1, 1] as const) for (let i = 0; i < 2; i++) w.say({ k: 'spark', x: a.x + s * 30, z: a.z, y: 84 + i * 22, dir: s, kind: 'iron', big: true });
    if (this.bands > 0) { w.phase = 2; this.to('up'); this.t = -16; this.tell = 1; this.twice = false; return; }
    a.y = 0; this.sides = []; w.slag.still(); w.slow = 60; w.flash(1); this.to('broken'); w.set(a, 'broken'); w.play(letsGo());
  }
  /** The great blow has thrown it down. */
  stagger(w: World) { const a = this.a; if (!a || w.scene || this.bands <= 0 || this.state === 'hangs') return; a.y = 0; this.sides = []; this.twice = false; this.to('lies'); w.cue('cslam', a.x, .9); }
}
