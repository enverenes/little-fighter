// The one with the lantern. Every night it goes through the reeds and calls somebody. In its hand it has a shoe that is far too small for anybody here.
// It was somebody once. It does nobody any harm, and nobody has to do it any. Its pictures are in straw.ts, the reeds in reeds.ts.
import { REED } from './kin';
import { toward } from './pace';
import type { Clump } from './stand';
import type { Actor, World } from './world';

/** `in`: among the reeds, where only its light shows. Then it meets him, and later, at the post, it hangs up what it has found. */
export type Errand = 'in' | 'comes' | 'looks' | 'shows' | 'goes' | 'away' | 'back' | 'hangs' | 'lights' | 'sees' | 'leaves';
/** How fast it goes, and when it has something to bring. How near it comes to him, and from how near he hears it in there. */
const SLOW = .74, FAST = 1.06, FACE = 56, HEARD = 118;
/** For how long it lets him look: at its light, and at the shoe. For how long it hides its face when somebody has struck at it. */
const LOOKS = 128, SHOWS = 96, FEAR = 120;
/** So long he may stand in front of the reeds it is in until it comes out by itself. */
const COMES = 74;

export class Seeker {
  readonly a: Actor; part: Errand = 'in'; t = 0;
  /** So long it still holds its hands before its face. */
  fear = 0;
  /** How often he has struck at it. */
  struck = 0;
  private stood = 0;

  constructor(w: World, met: boolean) { this.a = w.person('searcher', REED.lamp, 37, -1, 30); if (met) this.part = 'away'; }
  private to(p: Errand) { this.part = p; this.t = 0; }
  /** Nobody can see it: it is not here, or the reeds are still around it. */
  get hidden() { return this.part === 'away' || this.part === 'in'; }

  /** One tick. `home`: the reeds it stands in. */
  tick(w: World, home: Clump | undefined) {
    const a = this.a, h = w.hero, gap = Math.abs(h.x - a.x); this.t++; w.moves(a);
    if (this.fear > 0) { this.fear--; w.set(a, 'cower'); if (!this.fear) { a.face = h.x > a.x ? 1 : -1; if (/^(comes|shows|goes)$/.test(this.part)) this.to('looks'); } return; }
    if (this.part === 'in') {
      if (home && this.t % 104 === 60) { home.stirs = 22; w.cue('reedrush', a.x, .9); } if (gap < HEARD) { if (home && this.stood % 34 === 0) { home.stirs = 26; w.cue('reedrush', a.x, 1); } this.stood++; }
      if (this.stood > COMES && home && !home.cut) { home.opens = 60; this.steps(); }
    } else if (this.part === 'comes') { const past = a.x < h.x - FACE + 8; if (this.walks(w, h.x - FACE, past ? h.z - 5 : h.z - 13) || past && Math.abs(a.z - h.z) < 15) { a.face = h.x > a.x ? 1 : -1; this.to('looks'); } } // past him, where nothing stands before it
    else if (this.part === 'looks') { w.set(a, 'look'); if (gap > 200) { this.to('goes'); return; } a.face = h.x > a.x ? 1 : -1; if (h.move === 'idle') h.face = a.face === 1 ? -1 : 1; if (this.t === 46) w.voice('seek_name'); if (this.t > LOOKS) this.to('shows'); }
    else if (this.part === 'shows') { w.set(a, 'show'); if (this.t > SHOWS || gap > 200) this.to('goes'); }
    else if (this.part === 'goes' || this.part === 'leaves') { this.walks(w, w.cam - 260, 7); if (this.t === (this.part === 'goes' ? 150 : 120)) w.voice(this.part === 'goes' ? 'seek_name2' : 'seek_name', true); if (a.x < w.cam - 70) this.to('away'); }
    else if (this.part === 'back') { if (this.t === 30) w.voice('seek_name2', true); if (this.walks(w, REED.post - 26, 6, true)) { a.face = 1; this.to('hangs'); w.set(a, 'hang'); } }
    else if (this.part === 'hangs') { if (this.t === 30) w.cue('wood', REED.post, 1.2); if (this.t > 70) { this.to('lights'); w.set(a, 'light'); w.yard!.put({ name: 'red', pic: 'shoe0', x: REED.post - 4, z: 2, y: 57, still: true, stays: true }); } }
    else if (this.part === 'sees') { w.set(a, 'light'); a.face = h.x > a.x ? 1 : -1; if (this.t > 150) this.to('leaves'); }
  }
  /** Out of the reeds, toward the first living thing it has met tonight. */
  private steps() { this.to('comes'); }
  /** One step of its way. Says whether it is there. */
  private walks(w: World, x: number, z: number, fast = false) { const a = this.a; w.set(a, fast ? 'hurry' : this.part === 'leaves' ? 'leave' : 'walk'); if (Math.abs(x - a.x) > 4) a.face = x > a.x ? 1 : -1; return !toward(a, x, z, fast ? FAST : SLOW); }
  /** Somebody has cut away what it stood in, or struck at it. */
  frightened(w: World) { if (this.part === 'in') this.steps(); if (this.part === 'away') return; if (!this.fear) this.struck++; this.fear = FEAR; this.a.move = ''; w.set(this.a, 'cower'); }
  /** After the last fight it comes the way he has come. */
  returns(w: World) { const a = this.a; a.x = w.cam - 40; a.z = 7; a.y = 0; a.vx = 0; this.fear = 0; this.to('back'); }
  /** He has found something of his own there. */
  sees() { this.to('sees'); }
}
