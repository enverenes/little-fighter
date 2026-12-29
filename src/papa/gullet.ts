// How the thing hunts that lives in the drowned town, now that it isn't deep streets but water with a raft on it (tideway.ts). It has hung out its light among all the others, and he has hauled himself to it with his own chain.
// It bites into the ends of the raft, and as long as its teeth are stuck in the wood he can reach it. It falls on the planks with its chin. It draws the whole raft to its throat, and then only his chain helps, thrown to the other side. And its own light hangs where the chain can take hold of it.
// Two pieces of the raft it takes along. Then it puts out every lamp there is, and shows him three lights on the water. One of them is its own.
// Its moves are in angler.ts, the raft in skiff.ts, what it looks like in awash.ts.
import { deep } from './hard';
import { facing } from './angler';
import type { Skiff } from './skiff';
import type { Rival } from './stretch';
import { TIPS } from './tips';
import type { Actor, World } from './world';

type End = -1 | 1; type Want = 'bite' | 'suck' | 'over' | 'tail' | 'heave' | 'lights';
/** How far out from the end it comes up. How deep its picture stands in the water, how far up it has to come at the side and behind the raft, and how low its light hangs over the water when that is all one sees. */
const OUT = 66, STANDS = 13, RISES = { side: 150, front: 200, light: 40 } as const;
/** Ticks between two of its attacks, by how much of it is left: at least so many, and up to so many more. So long before it comes up one hears where. */
const RESTS = [[62, 40], [50, 34], [44, 26]] as const, TOLD = 42;
/** So much, struck into its throat while it breathes in, and it chokes. And so much, one after the other, makes it let go. */
const CHOKES = 28, FIRM = 128;
/** After his chain has had its light it keeps it out of reach for so long. How hard its breath draws the raft, and him. How long he may swim about before it comes for him, and how long he may stand on one chimney. */
const WARY = 460, DRAWS = { raft: .075, man: .9, feet: 1.15, most: 1.9 } as const, SWIMS = 80, PERCHES = 210;
/** The three lights: how long they lie there, how far from the wood, and how slowly its own one goes up and down. */
export const LIGHTS = { lasts: 170, off: 58 } as const;
/** The wave its tail strikes over the raft: how fast it runs, how high it is, what it costs. */
export const WAVE = { v: 4.6, high: 26, dmg: 9, reach: 340 } as const;
const LIFE = 640;

/** One chimney that still stands out of the water beside the raft. */
export interface Perch { readonly x: number; readonly top: number; /** Ticks since it was bitten off, -1: it stands. */ gone: number }

export class Gullet implements Rival {
  readonly a: Actor; readonly own = true; /** It has seen him, and he it. */ up = false; /** Two thirds left, one third left; and how many pieces of the raft it still has to take for that. */ third: 0 | 1 | 2 = 0; private owes = 0;
  want: Want = 'over'; end: End = 1; private last: Want | '' = ''; private twice = false; private gulp = 0; /** Ticks since his chain had its light. */ wary = 0; /** The wave that runs just now, and those it has already met. */ wave: { x: number; from: number; dir: End; met: boolean } | null = null;
  /** For how long he has been in the water, and on one of the chimneys. */ private swum = 0; private sat = 0; /** Where the three lights are, its own one first. Nothing: there are none. */ lights: { x: number; t: number; its: boolean }[] = []; /** How dark it is, 0 to 1. */ dark = 0; /** Ticks since it was dead. */ over = -1;
  constructor(w: World, readonly skiff: Skiff, readonly place: { x0: number; x1: number; sea: number; perches: Perch[] }, x: number) { const a = this.a = w.spawn('angler', x, 0, -1, LIFE); a.x = a.lx = x; a.wait = 60; this.stays(-300); }
  private stays(y: number) { const a = this.a; a.at = this.place.sea - STANDS; a.z = -a.at; a.y = y; a.vx = a.vy = 0; a.lx = a.x; }
  /** It comes up behind the raft, under the light he has hauled himself to. */
  comes(w: World, x: number) { const a = this.a; a.x = x; this.stays(-RISES.front); this.last = 'over'; w.set(a, 'loom'); }
  begins(w: World) { this.up = true; this.a.move = ''; w.set(this.a, 'over'); }

  /** He can't get at it: it is down there. */
  get deep() { const a = this.a; return a.hp > 0 && (/^(idle|heave)$/.test(a.move) || a.y < -70); }
  get told() { const a = this.a; return a.hp > 0 && this.up && a.move === 'idle' && a.wait <= TOLD && a.wait > 0 && this.want !== 'over' && this.want !== 'heave'; }
  private get mid() { return this.skiff.mid; }
  edge(end = this.end) { return end < 0 ? this.skiff.lo : this.skiff.hi; }
  private over_(w: World) { const lo = this.skiff.lo + 30, hi = this.skiff.hi - 30; return Math.max(lo, Math.min(hi, w.hero.x)); }
  private goal(w: World) { return this.want === 'over' ? this.over_(w) : this.want === 'heave' ? w.hero.x : this.edge() + this.end * OUT; }
  /** Where its light is just now, and whether his chain could take hold of it. */
  lamp(w: World): { x: number; y: number } | null {
    const a = this.a; if (a.hp <= 0 || this.wary > 0 || !this.up || a.y < -60) return null; if (!/^(over|suck|bite|glare)$/.test(a.move) || w.now(a).hit) return null; const t = TIPS.angler?.[w.now(a).pic]; return t ? { x: a.x + a.face * t[0], y: a.at! + a.y + t[1] } : null;
  }
  /** The chain has it, and he tears it down. */
  torn(w: World) { const a = this.a; if (a.hp <= 0) return; this.wary = WARY; w.cue('mawhurt', a.x); w.cue('glass', a.x, .8, .6); w.shake(9); w.slow = 12; a.poise = 0; a.y = 0; const front = facing(a.move); a.move = ''; w.set(a, front ? 'crash' : 'gasp'); if (front) { this.skiff.sways(9); w.cue('mawslap', a.x); w.shake(12); w.say({ k: 'own', what: 'chin', x: a.x, z: -this.skiff.slab.top, y: 0, n: 1 }); } }

  /* ---------- what it does ---------- */
  think(w: World, a: Actor) {
    const h = w.hero; if (!this.up || a.hp <= 0) return;
    if (a.move === 'idle') {
      if (h.hp <= 0) return; if (this.lights.length) return; const d = this.goal(w) - a.x; a.x += Math.sign(d) * Math.min(Math.abs(d), 6.5); if (a.wait === TOLD && this.told) { w.cue('creak', this.edge()); w.cue('gurgle', this.edge(), 1.2); }
      if (a.wait > 0) { a.wait--; return; } this.rises(w, a); return;
    }
    const to = (x: number, v: number) => { const d = x - a.x; a.x += Math.sign(d) * Math.min(Math.abs(d), v); };
    if (a.move === 'loom') to(this.over_(w), 1.6); if (a.move === 'over' && !w.beat(a) && w.into(a) < 15) to(this.over_(w), 1.7); if (a.move === 'heave' && !a.step) to(h.x, 2.35);
    if (/^(rise|bite|suck|stuck|gasp)$/.test(a.move) && !w.now(a).hit) to(this.edge() + this.end * OUT, 5); // it stays at the wood, wherever that goes
    if (a.move === 'suck' && a.step === 1 && h.hp > 0 && !w.great) { if (this.skiff.v * this.end < DRAWS.most) this.skiff.v += this.end * DRAWS.raft; if (!w.now(h).safe && !h.hook && !h.grip) h.x += this.end * (h.y > 0 ? DRAWS.man : DRAWS.feet); }
  }
  private rises(w: World, a: Actor) {
    this.last = this.want; this.gulp = 0; a.poise = 0; a.x = this.goal(w); a.face = this.end < 0 ? 1 : -1; const m = this.want;
    if (m === 'over') { a.face = -1; this.stays(-RISES.front); w.set(a, 'loom'); } else if (m === 'heave') { this.stays(0); w.set(a, 'heave'); } else if (m === 'tail') { this.stays(-RISES.side); w.set(a, 'tail'); } else if (m === 'lights') this.shows(w); else { this.stays(-RISES.side); w.set(a, 'rise'); }
  }
  /** Down again, and it already knows what it wants. */
  private under(w: World, a: Actor) {
    const h = w.hero, r = w.rand(), near: End = h.x < this.mid ? -1 : 1; this.stays(0); a.move = ''; w.set(a, 'idle'); this.twice = false; this.end = w.rand() < .72 ? near : near < 0 ? 1 : -1;
    if (this.owes) { this.want = 'bite'; this.end = !this.skiff.lost[near < 0 ? 0 : 1] ? near : near < 0 ? 1 : -1; } // it still wants its piece
    else { const all: readonly Want[] = this.third === 2 ? ['lights', 'lights', 'lights', 'bite', 'over', 'heave'] : this.third ? ['bite', 'suck', 'suck', 'over', 'heave', 'tail'] : ['bite', 'bite', 'over', 'over', 'tail'], ok = all.filter(m => m !== this.last || m === 'lights'); this.want = ok[Math.floor(r * ok.length)]; }
    const [least, more] = RESTS[this.third]; a.wait = Math.round(least + w.rand() * more);
  }
  after(w: World, a: Actor) {
    const m = a.move, to = (n: string) => { a.move = ''; w.set(a, n); };
    if (m === 'loom') { to(this.up ? 'over' : 'glare'); return; } if (m === 'glare') { to('glare'); return; } if (m === 'rise') { to(this.last === 'suck' ? 'suck' : 'bite'); return; }
    if (m === 'over') { to('crash'); return; } if (m === 'crash' || m === 'recoil') { to('back'); return; } if (m === 'bite' || m === 'burst') { to('stuck'); return; }
    if (m === 'stuck' && this.owes && !this.skiff.lost[this.end < 0 ? 0 : 1]) { this.owes--; to('tear'); this.takes(w); return; }
    if (m === 'tail' && this.third && !this.twice) { this.twice = true; to('tail'); return; } if (m === 'slain') { to('sink'); return; } if (m === 'felled') { to('back'); return; }
    if ((m === 'sink' || m === 'back') && a.hp <= 0) { a.x = this.mid + (w.hero.x < this.mid ? 60 : -60); a.face = 1; this.stays(-140); to('belly'); return; } if (m === 'belly') { a.move = ''; w.set(a, 'belly'); a.step = 1; a.t = 0; return; }
    if (m === 'stuck' || m === 'suck' || m === 'gasp' || m === 'hurt') { to('sink'); return; } this.under(w, a);
  }
  /** One end of the raft goes along. Whoever still stands on it is thrown to the middle. */
  private takes(w: World) {
    const i = this.end < 0 ? 0 : 1, h = w.hero, was = this.edge(); this.skiff.tears(i); const now = this.edge(); w.flash(.35); w.slow = 20; w.say({ k: 'own', what: 'torn', x: (was + now) / 2, z: -this.skiff.slab.top, y: 0, n: this.end });
    if ((h.x - now) * this.end > -6 && h.at! + h.y < this.skiff.slab.top + 60 && h.at! + h.y > this.skiff.slab.top - 20) { h.y = Math.max(h.y, .1); h.vy = 5.4; h.vx = (now - this.end * 30 - h.x) / 30; h.off = 99; w.set(h, 'thrown'); }
  }
  /** Its tail has struck the water: a wave runs over the raft. */
  act(w: World, a: Actor) { if (a.move === 'tail' && w.now(a).pic === 'xd10' && w.beat(a) === 1 && !this.wave) { const x = this.edge() + this.end * 30; this.wave = { x, from: x, dir: this.end < 0 ? 1 : -1, met: false }; this.skiff.sways(4, this.end * .05); w.cue('seasurge', x, 1.2, .8); } }

  /* ---------- the three lights ---------- */
  private shows(w: World) {
    const a = this.a, s = this.skiff, spots = [s.lo - LIGHTS.off, s.hi + LIGHTS.off, w.hero.x < this.mid ? s.hi + LIGHTS.off + 86 : s.lo - LIGHTS.off - 86]; for (let i = 2; i > 0; i--) { const k = Math.floor(w.rand() * (i + 1)); [spots[i], spots[k]] = [spots[k], spots[i]]; }
    if (Math.abs(spots[0] - w.hero.x) > 230) [spots[0], spots[1]] = [spots[1], spots[0]]; this.lights = spots.map((x, i) => ({ x, t: 0, its: !i })); a.x = spots[0]; a.face = a.x < this.mid ? 1 : -1; this.end = a.x < this.mid ? -1 : 1; this.stays(-400); a.move = ''; w.set(a, 'idle'); a.wait = 30; w.cue('nglow', spots[0], .7); w.cue('nglow', spots[1], 1.1, .6);
  }
  /** Whether his chain or his blade could have one of them, and which. */
  light(x: number, face: number, far: number) { return this.lights.filter(q => q.t > 20 && (q.x - x) * face > -10 && Math.abs(q.x - x) < far).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0] ?? null; }
  /** He has taken one of them. If it is the right one the whole beast hangs on it. */
  picks(w: World, q: { x: number; its: boolean }) {
    const a = this.a; this.lights = []; if (q.its) { a.x = q.x; a.y = 0; this.wary = 200; a.poise = 0; a.move = ''; w.set(a, 'gasp'); w.cue('mawhurt', a.x); w.cue('glass', a.x, .8, .7); w.slow = 16; w.shake(10); return true; } this.strikes(w); return false;
  }
  /** He has waited too long, or taken the wrong one. */
  private strikes(w: World) { const a = this.a; this.lights = []; a.x = this.edge() + this.end * OUT; a.y = 0; a.move = ''; w.set(a, 'burst'); w.cue('emerge', a.x); }

  /** Once a tick, after everybody has moved. */
  fly(w: World) {
    const a = this.a, h = w.hero, s = this.skiff; if (this.wary > 0) this.wary--; this.dark += ((this.third === 2 && a.hp > 0 ? 1 : 0) - this.dark) * .025; this.act(w, a);
    for (const q of this.lights) q.t++; if (this.lights.length) { if (h.hp > 0 && this.lights[0].t > LIGHTS.lasts) this.strikes(w); else this.stays(-400); }
    const m = a.move, n = w.beat(a), k = Math.min(1, w.into(a) / w.long(a)), e = 1 - (1 - k) ** 2; a.at = this.place.sea - STANDS; a.z = -a.at; a.vx = a.vy = 0; a.lx = a.x;
    if (!this.lights.length) a.y = m === 'rise' ? -RISES.side * (1 - e) : m === 'loom' ? -RISES.front * (1 - e) : m === 'sink' ? -RISES.side * k * k : m === 'back' ? -RISES.front * k * k : m === 'tail' ? !n ? this.twice ? -40 * (1 - e) : -RISES.side * (1 - Math.min(1, e * 1.5)) : n === 2 ? -120 * k * k : 0 : m === 'belly' ? a.step === 0 ? -140 * (1 - e) : 0 : m === 'idle' || m === 'heave' ? -260 : 0;
    if (a.hp <= 0) { this.over++; this.lights = []; this.wave = null; return; } if (!this.up) return; this.runs(w);
    // whoever swims about, or keeps away on a chimney, is fetched
    const swims = !!w.stretch?.swims, on = this.place.perches.find(q => q.gone < 0 && h.y <= 0 && Math.abs(h.x - q.x) < 40 && h.at! > q.top - 2); this.swum = swims ? this.swum + 1 : 0; this.sat = on ? this.sat + 1 : Math.max(0, this.sat - 2); if (m === 'idle' && !this.owes && !this.lights.length) { if (this.swum > SWIMS && this.want !== 'heave') { this.want = 'heave'; a.wait = Math.min(a.wait, 20); } }
    if (on && this.sat > PERCHES) { this.sat = 0; on.gone = 0; w.cue('mawsnap', on.x); w.cue('rbreak', on.x); w.cue('rfall', on.x); w.shake(12); w.say({ k: 'own', what: 'chimney', x: on.x, z: -on.top, y: 0, n: 1 }); } for (const q of this.place.perches) if (q.gone >= 0) q.gone++;
    if (h.hp <= 0 || h.y > 40 || w.mount.on || !s.bears(h)) return; if (/^(bite|suck|stuck|gasp|burst)$/.test(m)) { const x = a.x + a.face * 78; if ((h.x - x) * a.face < 0) { const d = x - h.x; h.x += Math.sign(d) * Math.min(5, Math.abs(d)); h.lx = h.x; } } // its mouth is a wall
  }
  private runs(w: World) {
    const q = this.wave, h = w.hero, s = this.skiff; if (!q) return; q.x += q.dir * WAVE.v; if (Math.abs(q.x - q.from) > WAVE.reach) { this.wave = null; return; }
    if (q.met || Math.abs(q.x - h.x) > 14 || h.hp <= 0 || w.scene) return; const feet = h.at! + h.y; if (feet > s.slab.top + WAVE.high || feet < this.place.sea - 10 || w.now(h).safe) return; q.met = true; const held = /^(guard|hold)$/.test(h.move); h.hp -= held ? Math.ceil(WAVE.dmg / 3) : deep(WAVE.dmg, 'great', w.bright); h.freeze = 4; h.flash = 4; h.vx = q.dir * (held ? 2 : 4.4); w.cue('seaplunge', h.x, 1.2, .7); w.shake(5); w.kick(q.dir, 3); if (h.hp <= 0) h.hp = 0; if (h.hp <= 0) w.set(h, 'dying'); else if (!held) { h.y = Math.max(h.y, .1); h.vy = 2.6; w.set(h, 'thrown'); }
  }

  /* ---------- what it can take ---------- */
  wear(w: World, a: Actor, dmg: number) {
    const front = facing(a.move); if (a.hp <= 0) { a.hp = 0; a.poise = 0; w.slow = 60; w.flash(.8); a.move = ''; w.set(a, front ? 'felled' : 'slain'); w.stretch?.wins?.(w); return; }
    const third = a.hp <= a.max / 3 ? 2 : a.hp <= a.max * 2 / 3 ? 1 : 0; if (third > this.third) { this.third = third; this.owes++; w.phase = 2; a.poise = 0; w.slow = 26; w.flash(.35); a.move = ''; w.set(a, front ? 'recoil' : 'hurt'); if (third === 2) { w.cue('quench', this.mid, 1.2); w.cue('glass', this.mid); } return; }
    if (a.move === 'suck' && (this.gulp += dmg) >= CHOKES) { a.poise = 0; a.y = 0; a.move = ''; w.slow = 14; w.set(a, 'gasp'); return; } if (a.poise >= FIRM && !/^(gasp|hurt|recoil)$/.test(a.move)) { a.poise = 0; a.move = ''; w.set(a, front ? 'recoil' : 'hurt'); }
  }
  /** The great blow has thrown it about: there it lies. */
  stagger(w: World, a: Actor) { if (w.scene || a.hp <= 0 || /^(idle|heave)$/.test(a.move)) return; const front = facing(a.move); a.y = 0; a.poise = 0; a.move = ''; w.set(a, front ? 'crash' : 'gasp'); }
}
