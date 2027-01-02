// The market under the ribs, between the flooded cellar and the bridge. What people have paid with is sold here: every shell holds something that somebody once heard and doesn't remember any more.
// The boy has waited for him there. They listen to a few strangers. Then to a woman who laughs and calls two people in. He puts her back. He doesn't know her.
// Behind him somebody comes for her who takes everything. What it all looks like is in pearls.ts, how the Collector fights in hoard.ts, what the buyers hear in ears.ts.
import { Hoard } from './hoard';
import { MART } from './kin';
import { farCry, foundHim, notHis } from './scenes';
import type { Actor, World } from './world';

/** Where the buyers stand in the beginning, each with its head in somebody else's summer. */
const BUYERS = [[716, 20], [792, 52], [874, 13], [946, 46]] as const;
/** From where on the boy gets curious, and from where on it is too late in any case. */
const CURIOUS = 628, LATE = 1072;
/** Where the second fight begins if he has not laid his hand on the third shell, and how long it takes until they have crept up when he has. */
const PAST = 1330, CREEPS = 70;
/** How long somebody has to listen to hear all of it. */
const HEARS = 168, HEARS_HER = 250;
const LINES = ['lost_piece', 'lost_whistle', 'lost_eyes', 'lost_lamp'] as const;
/** For how many ticks voices stream out of him, and when the last of them is hers. */
const STREAMS = 330, LAST = 392, BURSTS = 90;

export type Stretch = 'waits' | 'stalls' | 'fight' | 'calm' | 'hers' | 'taken' | 'hoard' | 'burst' | 'free';

export class Market {
  part: Stretch = 'waits'; t = 0;
  readonly hoard: Hoard;
  /** What is left of her: a light that goes along with him until here. `stays`: since when it has not gone any further. */
  her: { x: number; y: number; z: number; t: number; stays: number } | null = null;
  /** The shell he holds his hand to right now: where, how far he has got, and whether it is hers. */
  hears: { x: number; part: number; own: boolean } | null = null;
  /** Somebody has woken them. */
  woken = false;
  private creeps = -1; private slip = 0; private reach = 0;

  constructor(w: World, wave: number) {
    this.hoard = new Hoard(w); w.quiet = true; w.mood = wave ? 'cold' : 'hope'; const y = w.yard!;
    for (const [n, x] of MART.racks.entries()) y.put({ name: 'rack', pic: 'strings', then: 'strings1', x, z: 5, turned: n % 2 > 0, how: 'strike', near: 42, stays: true, still: true, done: (q, t) => this.torn(q, t.x) });
    for (const [x, z] of [[132, 4], [438, 2], [1072, 3], [1330, 66], [1668, 4], [2040, 3], [2268, 60]] as const) y.put({ name: 'heap', pic: 'heap', x, z, still: true, stays: true });
    for (const [i, x] of MART.ears.entries()) y.put({ name: 'shell' + i, pic: 'conch', x, z: 5, how: 'hold', pose: 'hark', need: HEARS, near: 36, stays: true, waits: q => !q.quiet || i > 1 && this.part === 'stalls', each: (q, me, n) => this.lends(q, me.x, n, LINES[i]), done: q => this.heard(q, i) });
    y.put({ name: 'hers', pic: wave > 1 ? 'conch1' : 'conch', then: 'conch', x: MART.hers, z: 5, how: 'hold', pose: 'hark', need: HEARS_HER, near: 36, stays: true, still: wave > 1, waits: () => this.part !== 'hers', each: (q, me, n) => this.lends(q, me.x, n, 'wife_laugh', 'wife_in'), done: q => { this.to('taken'); q.play(notHis()); } });
    if (wave > 1) { this.hoard.a.x = MART.hers - 60; this.hunts(w); return; } if (wave) { this.to('calm'); this.woken = true; return; }
    for (const [x, z] of BUYERS) { const a = w.spawn('listener', x, z, x % 4 ? -1 : 1, 36); w.set(a, 'wait'); a.t = x % 90; }
  }
  private to(p: Stretch) { this.part = p; this.t = 0; }
  /** He holds it to his ear for as long as he likes, and somebody talks. */
  private lends(w: World, x: number, n: number, first: string, then = '') { if (!n) { w.say({ k: 'quiet' }); w.cue('chime', x, .8); w.voice(first); } else if (n === 15 && then) w.voice(then); this.hears = { x, part: n / 25, own: !!then }; }
  private heard(w: World, i: number) {
    this.hears = null; w.cue('chime', w.hero.x, 1.2); const l = w.lad!, y = w.yard!; if (i === 0) { l.does(w, 'smile'); y.later(70, () => l.free()); }
    if (i === 1) { y.later(26, q => l.does(q, 'whistle', q.hero.x > l.a.x ? 1 : -1)); y.later(74, q => l.does(q, 'smile')); y.later(130, () => l.free()); } // he can, too
    if (i === 2 && this.part === 'calm') this.creeps = CREEPS;
  }

  /* ---------- one tick, after everything else ---------- */
  fly(w: World) {
    this.t++; const h = w.hero, l = w.lad!; this.hoard.fly(w); this.drift(w); if (h.hp <= 0) return;
    if (this.hears && h.move !== 'hark') { this.hears = null; w.say({ k: 'quiet' }); } // he has taken his hand away
    if (this.part === 'waits') { if (this.t === 1) { l.a.x = MART.boy; l.a.z = 12; l.does(w, 'sleep', -1); } if (h.x > MART.boy - 116 && !w.scene) { this.to('stalls'); w.play(foundHim()); } }
    if (this.part === 'stalls' && !w.scene) this.sneaks(w);
    if (this.part === 'fight' && !w.locked) { this.to(w.wave > 0 ? 'hers' : 'calm'); w.quiet = true; w.mood = 'cold'; }
    if (this.part === 'calm') { if (this.creeps > 0 && --this.creeps === 0 || h.x > PAST) this.fights(w, 1); }
    if (this.part === 'burst') this.streams(w);
  }
  /** On tiptoe between them, and then a string tears. */
  private sneaks(w: World) {
    const l = w.lad!, h = w.hero, at = MART.racks[MART.slips], s = w.now(h); if (this.woken) return;
    if (s.hit && w.actors.some(a => a.who === 'listener' && Math.abs(a.x - h.x) < 78 && Math.abs(a.z - h.z) < 26)) { this.wakes(w, h.x); return; } // he has struck one of them
    if (h.x < CURIOUS && !this.slip) return; if (!this.slip) { this.slip = 1; l.go(at - 30, 9, 'listen', 1.75); return; }
    if (l.a.move === 'listen') this.slip++; if (this.slip === 58) l.does(w, 'give', 1); if (this.slip >= 58 && ++this.reach > 14 || h.x > LATE) { const t = w.yard!.things.find(q => q.name === 'rack' && q.x === at && !q.gone); if (t) { t.gone = 1; t.part = 1; t.pic = t.then; t.hit = 0; this.torn(w, at); } else this.wakes(w, at); }
  }
  /** The cords of a rack tear. Whoever was in there calls once, and everybody who lives from listening has to listen. */
  private torn(w: World, x: number) {
    w.cue('shellbreak', x); w.shake(4); w.say({ k: 'frees', x: x + 14, z: 8, y: 60, n: 6 }); w.say({ k: 'shards', x: x + 14, z: 8, y: 50, n: 26 }); const l = w.scene ? null : this.hoard.line(); if (l) w.voice(l, true);
    if (this.part === 'stalls' && !this.woken) { this.wakes(w, x); return; } if (w.quiet) return;
    for (const a of w.actors) if (a.who === 'listener' && a.hp > 0 && a.y <= 0 && !/^(dying|rise)$/.test(a.move) && Math.abs(a.x - x) < 330) { a.face = x > a.x ? 1 : -1; a.vx = 0; a.daze = 0; w.ears.forgets(a); a.move = ''; w.set(a, 'open'); }
    this.hoard.robbed(w, x);
  }
  /** One after the other they turn their heads. */
  private wakes(w: World, x: number) {
    if (this.woken) return; this.woken = true; const l = w.lad!; l.does(w, 'start', w.hero.x > l.a.x ? 1 : -1); w.say({ k: 'quiet' }); w.mood = 'cold';
    w.actors.filter(a => a.who === 'listener').forEach((a, i) => w.yard!.later(16 + i * 13, q => { a.face = x > a.x ? 1 : -1; a.move = ''; q.set(a, 'turns'); })); w.yard!.later(104, q => { l.free(); this.fights(q, 0); });
  }
  private fights(w: World, wave: number) { this.to('fight'); this.creeps = -1; this.hears = null; w.quiet = false; w.lad!.free(); w.rush(wave); for (const a of w.actors) if (a.who === 'listener') { w.ears.hears(a, w.hero.x, w.hero.z); a.wait = 20 + a.id % 4 * 26; if (a.move === 'wait') w.set(a, 'walk'); } }
  /** From here on it is him or all the voices of the world. */
  hunts(w: World) { this.to('hoard'); const a = this.hoard.a; w.quiet = false; w.up = true; w.locked = true; w.wave = 2; w.phase = 1; w.mood = 'cold'; a.wait = 50; a.move = ''; w.set(a, 'idle'); a.face = w.hero.x > a.x ? 1 : -1; w.lad?.free(); w.lad?.stay(1); }

  /* ---------- where nobody can go ---------- */
  holds(w: World, a: Actor) {
    if (a.who === 'hero' && this.part === 'hers') a.x = Math.min(MART.hers + 66, a.x); if (this.part !== 'hoard' && this.part !== 'taken') return;
    if (a.who === 'collector') a.x = Math.max(MART.lo + 56, Math.min(MART.hi - 56, a.x)); else if (a.who === 'hero' && this.part === 'hoard') a.x = Math.max(MART.lo + 8, Math.min(MART.hi - 8, a.x));
  }

  /* ---------- what was in him ---------- */
  /** The one that doesn't go home. It has found somebody it knows. */
  private drift(w: World) {
    const g = this.her, h = w.hero; if (!g) return; g.t++; const stop = h.x >= MART.stops || g.stays > 0, x = stop ? MART.stops - 6 : h.x - h.face * 25, y = (stop ? 56 : 47) + Math.sin(g.t / 37) * 4; g.x += (x - g.x) * .035; g.y += (y - g.y) * .04; g.z += ((stop ? 34 : Math.max(4, h.z - 6)) - g.z) * .05;
    if (!stop) return; if (++g.stays === 70 && w.lad && !w.scene) { w.lad.go(MART.stops + 30, 16, 'sad'); w.yard!.later(150, q => q.lad!.free()); }
  }
  /** The house has broken, and they all go home. */
  wins(w: World) { const a = this.hoard.a; this.to('burst'); this.t = BURSTS; w.rings = []; w.quiet = true; w.locked = false; w.mood = 'hope'; w.lad?.stay(1); if (a.move !== 'dying') { a.move = ''; w.set(a, 'dying'); } }
  private streams(w: World) {
    const a = this.hoard.a, t = this.t - BURSTS; if (t > 0 && t < STREAMS && t % 3 === 0) w.say({ k: 'frees', x: a.x - a.face * 14, z: a.z, y: t < 96 ? 128 : 64, n: t < 96 ? 4 : t < 220 ? 2 : 1 });
    if (t === 60) w.lad!.go(a.x + (w.hero.x > a.x ? 104 : -104), 10, 'point', 2.2); if (t === 250) w.lad!.does(w, 'smile');
    if (t === LAST) { w.voice('wife_in', true); this.her = { x: a.x, y: 96, z: a.z, t: 0, stays: 0 }; }
    if (t === LAST + 170) farCry(w, w.cam + 760); if (t === LAST + 200) w.lad!.does(w, 'start', 1); if (t === LAST + 270) w.lad!.does(w, 'point', 1); if (t === LAST + 370) { this.to('free'); w.lad!.free(); w.yard!.edge = true; } // out there it calls, and that is where they have to go
  }

  /* ---------- what is in the picture ---------- */
  eye(w: World): number | null {
    const h = w.hero, a = this.hoard.a; if (this.part === 'taken') return Math.max(MART.lo + 20, Math.min(w.wide - 640, (h.x + a.x) / 2 - 320 + 20)); if (this.part !== 'hoard' && this.part !== 'burst') return null;
    const seen = (h.x * 1.15 + a.x) / 2.15 - 320; return Math.max(MART.lo - 36, Math.min(w.wide - 640, Math.max(h.x - 566, Math.min(h.x - 74, seen))));
  }
}
