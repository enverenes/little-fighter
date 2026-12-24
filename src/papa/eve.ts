// The last evening: he has come home from the sea, she has fetched him from his boat, and beside the house lie two wooden swords.
// Nobody can be hurt here. She does whatever he does, a little later, and so whoever plays this learns what he will need, and what it was for.
// He also learns here how one lays a sword down. That is the last thing he will do.
import { HOME, LIGHTS, POST } from './kin';
import { within } from './pace';
import type { Past, Shows } from './past';
import type { Actor, Pad, World } from './world';
import { stands } from './yard';

/* ---------- the street in front of the house ---------- */
/** She does it too, so many ticks later. Whoever fights her at the end knows this (waif.ts). */
export const LATE = 21;
/** How they walk, and how she pulls him along once she can't wait any longer. How he walks with the stick, and with her in his arms. */
const STEP = { walk: 1.35, run: 2.3, eager: 105, dad: 1.5, bring: 1.52, girl: 2.5 } as const;
/** How often she has to have done a thing after him until she wants the next one, and after how many tries it is enough. How long a key has to stay down until he lays it down. */
const CUTS = 3, BLOCKS = 2, TRIES = 5, LAYS = 56;
const APART = 46, AIM = 34;
/** Up on the step before the door: in how many ticks, how far from her he stands with his arm over her head, and what happens when once the new mark is there. */
const UP = 34, REACH = 21, SEES = { much: 58, hop: 112, goes: 204 } as const;

export type Part = 'hand' | 'off' | 'stick' | 'cut' | 'leap' | 'guard' | 'called' | 'down' | 'arms' | 'door' | 'post' | 'look';

export class Eve implements Past {
  part: Part = 'hand'; t = 0; girl: Actor | null = null; wife: Actor;
  /** How long he has kept the key down, 0 to 1: then he lays it down. */
  laid = 0;
  /** How far behind the street the two of them are, up on the step. How much of the new mark there is, 0 to 1. */
  up = 0; mark = 0;
  /** How far he has done what she wants, and how often he has not. */
  done = 0; missed = 0;
  /** His stick was there. */
  private met = false; private gait = 0; private rang = false; private idle = 0; private rest = 0; private echo: { at: number; move: string }[] = []; private cuts = 0; private held = 0; private walked = 0; private asked = 0;

  constructor(w: World) {
    this.wife = w.spawn('wife', HOME.wife, 1, -1, 100); w.quiet = true;
    w.yard!.put({ name: 'stick', pic: 'stick', x: HOME.stick, z: 44, still: true, stays: true }); w.yard!.put({ name: 'twig', pic: 'twig', x: HOME.twig, z: 40, still: true, stays: true });
    w.yard!.put({ name: 'little', pic: 'toy', x: HOME.boat, z: 66, still: true, stays: true }); // where it still lies that night (burning.ts), and then it goes where she goes: silt.ts, waif.ts, the last two pictures
    w.yard!.put({ name: 'in', pic: '', back: true, far: HOME.door, x: HOME.door, z: 0, how: 'go', near: 22, waits: () => this.part !== 'arms' || this.t < 60, done: q => { q.yard!.through = null; this.to('door'); } }); // not in yet: she wants to know something first
  }
  private to(p: Part) { this.part = p; this.t = 0; this.done = 0; this.missed = 0; this.idle = 0; this.walked = 0; this.rest = 40; }
  private drop(w: World, name: 'stick' | 'twig', x: number, z: number) { w.yard!.put({ name, pic: name, x, z, still: true, stays: true }); }
  private lift(w: World, name: 'stick' | 'twig') { w.yard!.things = w.yard!.things.filter(t => t.name !== name); }
  /** Her little sword over her head: how many ticks until it comes down. */
  get aims() { const g = this.girl; return g?.move === 'aim' ? AIM - g.t : 0; }

  /* ---------- one tick ---------- */
  fly(w: World) {
    const h = w.hero, g = this.girl; this.t++; this.idle++; if (this.rest > 0) this.rest--;
    if (this.part === 'hand') { if (!this.rang && h.x > HOME.bell) { this.rang = true; w.say({ k: 'cue', name: 'toll', x: h.x + 60, level: .3 }); } if (h.x >= HOME.lets) this.letsGo(w, h); return; }
    if (this.part === 'off' && g) { // she runs ahead, and hers is in her hands long before he has even bent down
      if (g.move === 'fly') { g.x += Math.min(STEP.girl, HOME.twig - 6 - g.x); g.z += within(44 - g.z, 1); if (g.x >= HOME.twig - 6.5) w.set(g, 'take'); }
      if (g.move === 'cheer') this.to('stick'); return;
    }
    if (this.part === 'stick' && this.t === 240) w.voice('girl_papa');
    if (this.part === 'called') { if (this.t === 24) { w.set(this.wife, 'call'); w.voice('wife_in'); } if (this.t === 108) w.voice('girl_again'); }
    if (this.part === 'down') this.lays(w, h);
    if (this.part === 'door' || this.part === 'post' || this.part === 'look') this.measures(w, h);
    if (this.part === 'arms') { if (this.t === 1) w.voice('papa_laugh'); if (this.t === 46) w.voice('girl_laugh'); if (h.x > HOME.wife - 130 && this.wife.move === 'idle' && !this.asked) { this.asked = 1; w.set(this.wife, 'laugh'); } }
  }
  private letsGo(w: World, h: Actor) {
    this.to('off'); h.who = 'dad'; h.move = ''; h.face = 1; w.set(h, 'stand'); const g = this.girl = w.spawn('girl', h.x + 18, h.z, 1, 100); g.move = ''; w.set(g, 'fly'); w.voice('girl_laugh');
  }
  /** His lies on the ground. She looks at it, and lays hers down as well, as she does everything. Then he opens his arms. */
  private lays(w: World, h: Actor) {
    const g = this.girl!; if (h.move === 'lay' || !g) return; if (h.move === 'idle' || h.move === 'guard') { w.set(h, 'lay'); return; }
    if (this.t === 34) { this.drop(w, 'stick', h.x + 22 * h.face, h.z + 3); w.set(h, 'stand'); } if (this.t === LATE + 30) w.set(g, 'lay'); if (this.t === LATE + 56) this.drop(w, 'twig', g.x + 13 * g.face, g.z + 3); if (this.t === 74) w.set(h, 'kneel');
    if (g.move === 'fly') { const d = h.x + 15 * h.face - g.x; g.face = d > 0 ? 1 : -1; g.z += within(h.z - g.z, 1.2); g.x += within(d, STEP.girl); if (Math.abs(d) < 3) { g.gone = true; this.girl = null; h.who = 'pair'; h.move = ''; w.set(h, 'lift'); this.to('arms'); } }
  }

  /** He puts her down in front of the stones beside the door, and she stands as straight as she can. */
  private measures(w: World, h: Actor) {
    const at = stands(POST.at, w.cam, w.wide), g = this.girl, t = this.t, runs = (x: number, then: () => void) => { const d = x - g!.x; g!.face = d > 0 ? 1 : -1; g!.x += within(d, STEP.girl * .7); if (Math.abs(d) < 1) then(); };
    if (this.part === 'door') {
      this.up = POST.step * Math.min(1, t / UP); if (h.who === 'pair') { const d = at - REACH - h.x; h.z += within(-h.z, 1.2); h.x += within(d, .9); h.face = 1; if (h.move !== 'sets') w.set(h, t >= UP && Math.abs(d) < 1 ? 'sets' : 'bring'); if (t === UP) this.wife.face = 1; }
      else if (g?.move === 'fly') runs(at - 2, () => { g.face = -1; w.set(g, 'tall'); this.to('post'); }); return;
    }
    if (this.part === 'post') { if (t === 8) w.voice('girl_grow'); if (t === 26) w.set(h, 'level'); if (h.move === 'mark' && h.step === 1) { if (h.t % 3 === 0 && this.mark < 1) w.say({ k: 'knock', x: at + this.mark * 6 - 2, z: 0, y: POST.step + POST.marks[3] }); this.mark = Math.min(1, this.mark + 1 / 12); } return; }
    for (let i = 0; i < 4; i++) if (t === LIGHTS.from + i * LIGHTS.each) w.say({ k: 'cue', name: 'chime', x: at, level: .35, pitch: .8 + i * .1 });
    if (!g) return; if (t === 6) w.set(g, 'fly'); if (g.move === 'fly' && t < SEES.goes) runs(at + 25, () => { g.face = -1; w.set(g, 'stand'); });
    if (t === SEES.much) w.voice('papa_much'); if (t === SEES.hop) { w.set(g, 'reach'); w.voice('girl_laugh'); w.set(this.wife, 'laugh'); }
    if (t === SEES.goes) { w.set(g, 'fly'); w.set(h, 'stand'); } if (t > SEES.goes && g.move === 'fly') runs(h.x + 8, () => { g.gone = true; this.girl = null; h.who = 'pair'; h.move = ''; h.face = -1; w.set(h, 'walk'); w.yard!.through = { t: 0, at: w.yard!.get('in')! }; });
  }

  /* ---------- he ---------- */
  lead(w: World, a: Actor, p: Pad) {
    const len = Math.hypot(p.x, p.z), dx = len > 1 ? p.x / len : p.x, dz = len > 1 ? p.z / len : p.z, go = len > .2, face = () => { if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1; };
    if (this.part === 'hand') {
      if (!go) { this.gait = Math.max(0, this.gait - 3); w.set(a, 'idle'); return; } face(); const fast = ++this.gait > STEP.eager; if (this.gait === STEP.eager) w.voice('girl_laugh');
      this.walked += Math.abs(dx); w.set(a, fast ? 'run' : 'walk'); const v = fast ? STEP.run : STEP.walk; a.x = Math.max(40, a.x + dx * v); a.z += dz * v * .6; return;
    }
    if (this.part === 'arms') { if (this.t < 40 || a.move === 'lift') return; if (w.yard!.handle(w, a, p, true)) { w.set(a, 'bring'); return; } if (!go) { w.set(a, 'held'); return; } face(); this.walked += Math.abs(dx); w.set(a, 'bring'); a.x = Math.max(880, a.x + dx * STEP.bring); a.z += dz * STEP.bring * .62; return; }
    if (this.part === 'post') { if (a.move === 'level' && this.t > 40 && w.take('attack')) w.set(a, 'mark'); return; }
    if (/^(off|down|door|look)$/.test(this.part)) return;
    if (this.part === 'stick') { if (a.move === 'stand' && w.take('attack')) { w.set(a, 'take'); a.x = HOME.stick - 14; a.face = 1; } return; }
    if (a.y > 0) { a.vx += (dx * 1.7 - a.vx) * .1; a.z += dz * .8; return; }
    const free = /^(idle|walk|guard)$/.test(a.move) || !!w.now(a).free; if (!free) return;
    if (this.part === 'called') { this.held = p.guard && !go ? this.held + 1 : Math.max(0, this.held - 3); this.laid = Math.min(1, this.held / LAYS); if (this.laid >= 1) { this.to('down'); this.echo = []; w.set(a, 'lay'); return; } }
    if (w.take('attack')) { if (go) face(); w.set(a, 'cut'); a.vx = a.face * .9; this.copies(w, 'cut'); return; }
    if (w.take('jump')) { if (go) face(); w.set(a, 'crouch'); this.copies(w, 'crouch'); return; }
    if (p.guard) { if (a.move !== 'guard') { w.take('guard'); w.set(a, 'guard'); this.copies(w, 'guard'); } a.vx = 0; const g = this.girl; if (g && !go) a.face = g.x > a.x ? 1 : -1; return; }
    if (go) { face(); w.set(a, 'walk'); a.x = Math.max(890, Math.min(1236, a.x + dx * STEP.dad)); a.z += dz * STEP.dad * .62; return; }
    if (a.move !== 'idle' && (a.move === 'walk' || a.move === 'guard' || w.now(a).free && a.t > 6)) { w.set(a, 'idle'); const g = this.girl; if (g) a.face = g.x > a.x ? 1 : -1; }
  }
  /** Whatever he does, she does. */
  private copies(w: World, move: string) { this.idle = 0; this.echo.push({ at: w.tick + LATE, move }); }

  /* ---------- she ---------- */
  mind(w: World, a: Actor) {
    if (a !== this.girl || !/^(stick|cut|leap|guard|called)$/.test(this.part)) return; const h = w.hero, near = () => { a.face = h.x > a.x ? 1 : -1; };
    const busy = a.y > 0 || !/^(idle|run|guard)$/.test(a.move);
    while (this.echo.length && this.echo[0].at <= w.tick) { if (busy && this.part === 'leap' && this.echo[0].move === 'crouch') return; const e = this.echo.shift()!; if (busy) continue; near(); w.set(a, e.move === 'cut' ? this.cuts++ % 2 ? 'back' : 'cut' : e.move); if (e.move === 'cut' && this.cuts % 3 === 1) w.cue('hya', a.x); return; }
    if (busy || a.move === 'guard' && h.move === 'guard') return;
    if (this.part === 'stick') { near(); w.set(a, 'idle'); return; }
    // she stays where his stick can just reach hers
    const side = a.x >= h.x ? 1 : -1, to = Math.max(870, Math.min(1262, h.x + side * APART)), d = to - a.x, z = h.z - a.z;
    if (Math.abs(d) > (a.move === 'run' ? 2 : 12) || Math.abs(z) > 5) { const v = Math.min(1.9, .5 + Math.abs(d) * .05); a.x += within(d, v); a.z += within(z, 1); if (Math.abs(d) > 40) a.face = d > 0 ? 1 : -1; else near(); w.set(a, 'run'); return; }
    near(); w.set(a, 'idle'); if (this.part === 'guard' && this.rest <= 0 && h.y <= 0) w.set(a, 'aim');
  }
  /** Her blow comes down. */
  private lands(w: World, a: Actor) {
    const h = w.hero, dir = h.x > a.x ? 1 : -1; this.met = false; if (Math.abs(h.x - a.x) > APART + 22) return;
    if (h.move === 'guard' && (a.x - h.x) * h.face > 0) { w.set(h, 'clash'); h.vx = dir * .8; w.say({ k: 'spark', x: h.x + h.face * 24, z: h.z, y: 30, dir: -dir, kind: 'wood', big: true }); w.shake(1.5); this.met = true; if (!this.done++) w.set(this.wife, 'laugh'); }
    else { this.missed++; w.cue('cloth', h.x); }
  }
  /** She has seen enough of this one. */
  private next(w: World) {
    if (this.part === 'cut' && this.done >= CUTS) this.to('leap'); else if (this.part === 'leap' && this.done >= 1) this.to('guard');
    else if (this.part === 'guard' && (this.done >= BLOCKS || this.done + this.missed >= TRIES)) { this.to('called'); w.say({ k: 'seen', pic: 'yard' }); }
  }
  /** What comes after a move that has run its course. */
  after(w: World, a: Actor) {
    if (a === this.wife) { w.set(a, 'idle'); return; }
    if (a === w.hero) {
      if (a.move === 'sets') { a.who = 'dad'; a.move = ''; w.set(a, 'stand'); const g = this.girl = w.spawn('girl', a.x + 9, 0, 1, 100); g.move = ''; w.set(g, 'fly'); return; } if (a.move === 'mark') { w.set(a, 'stand'); this.to('look'); return; }
      if (a.who === 'pair') { w.set(a, 'held'); return; } if (a.move === 'crouch') { w.set(a, 'rise'); a.vy = 5.2; a.y = .1; return; }
      if (a.move === 'take') { this.lift(w, 'stick'); w.set(a, 'idle'); this.to('cut'); return; } if (a.move === 'lay') { w.set(a, 'stand'); return; }
      w.set(a, 'idle'); return;
    }
    if (a.move === 'crouch') { w.set(a, 'rise'); a.vy = 4.7; a.y = .1; return; } if (a.move === 'take') { this.lift(w, 'twig'); w.set(a, 'cheer'); return; }
    if (a.move === 'aim') { w.set(a, 'strike'); this.lands(w, a); return; }
    if (a.move === 'strike') { this.rest = 54; w.set(a, this.met ? 'pushed' : 'laugh'); if (this.met) a.vx = -a.face * 2.6; else w.voice('girl_laugh'); return; }
    if (a.move === 'pushed' || a.move === 'laugh') { w.set(a, 'idle'); if (this.part === 'guard') this.next(w); return; }
    if (a.move === 'lay') { w.set(a, 'empty'); return; } if (a.move === 'empty') { w.set(a, 'fly'); w.voice('girl_papa'); return; }
    const cut = a.move === 'cut' || a.move === 'back', h = w.hero; w.set(a, 'idle'); if (!cut) return;
    if (h.move === 'cut' && Math.abs(h.x - a.x) < APART + 16) this.meet(w, h, a); if (this.part === 'cut') { this.done++; this.next(w); }
  }
  /** Stick on stick. */
  private meet(w: World, h: Actor, a: Actor) { w.cue('clack', (h.x + a.x) / 2); w.say({ k: 'spark', x: (h.x + a.x) / 2, z: h.z, y: 26, dir: h.face, kind: 'wood', big: false }); }
  landed(w: World, a: Actor) { w.set(a, 'land'); if (a === this.girl && this.part === 'leap') { this.done++; this.next(w); } }

  /** The key he needs, or nothing: whoever is at it already is left alone. */
  shows(w: World): Shows | null {
    if (this.part === 'hand') return this.walked < 46 && this.t > 60 ? { keys: ['on'], how: 'hold' } : null; if (this.part === 'stick') return w.hero.move === 'stand' ? { keys: ['blade'] } : null;
    if (this.part === 'cut') return !this.done && this.t > 20 || this.idle > 50 ? { keys: ['blade'] } : null; if (this.part === 'leap') return this.t > 26 && w.hero.y <= 0 && w.hero.move !== 'crouch' ? { keys: ['leap'] } : null;
    if (this.part === 'guard') return this.aims ? { keys: ['shield'], how: 'hold', now: true } : null; if (this.part === 'called') return this.t > 160 || this.laid > 0 ? { keys: ['shield'], how: 'hold', part: this.laid || undefined } : null;
    if (this.part === 'post') return w.hero.move === 'level' && this.t > 44 ? { keys: ['blade'] } : null;
    return this.part === 'arms' && this.t > 110 && this.walked < 60 ? { keys: ['on'], how: 'hold' } : null;
  }
  /** Time waits a little for whoever does it for the first time. */
  slows() { return this.part === 'guard' && this.aims > 0 && !this.done; }
  rests(): readonly [number, number] { return [320, 180]; }
  tune(): readonly [string, number, number] { return ['evening', .8, 3]; }
  /** Where the eye goes: with them, and from the moment she lets go it rests on the house. */
  eye(w: World) { return this.part === 'hand' ? Math.max(0, Math.min(HOME.cam, w.hero.x - (w.hero.face > 0 ? 250 : 330))) : HOME.cam; }
}
