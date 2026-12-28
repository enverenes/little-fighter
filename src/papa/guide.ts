// The one with the lantern, where the reeds close over him and nobody sees his own hand (marsh.ts). Every night it goes through them and calls somebody. In its hand it has a shoe that is far too small for anybody here.
// It does nobody any harm. It knows the way, and where it goes there is light: whoever frightens it stands in the dark. Its pictures are in straw.ts.
import { CELL } from './land';
import type { Cane } from './canes';
import type { Actor, World } from './world';

/** `in`: among the reeds, where only its light shows. Then it meets him, and goes ahead of him to where they end. Later, at the post, it hangs up what it has found. */
export type Errand = 'in' | 'comes' | 'looks' | 'shows' | 'leads' | 'ends' | 'back' | 'hangs' | 'lights' | 'sees' | 'leaves' | 'away';
/** Where it stands at first, where the reeds end, and where the post is, in units. */
export interface Round { readonly from: number; readonly ends: number; readonly post: number; readonly at: number }
/** How fast it goes, ahead of him and when it has something to bring. How near it comes to him, from how near he hears it in there, and how long he may stand there until it comes out by itself. */
const SLOW = 1, FAST = 1.5, FACE = 54, HEARD = 128, COMES = 60;
/** For how long it lets him look: at its light, and at the shoe. For how long it hides its face when somebody has struck at it, or right beside it. From how near a blow does that. How far ahead of him it goes, and from how near it goes on. */
const LOOKS = 96, SHOWS = 78, FEAR = 110, NEAR = 52, AHEAD = 176, ON = 120;

export class Guide {
  readonly a: Actor; part: Errand; t = 0; /** So long it still holds its hands before its face. */ fear = 0; /** How bright its light is just now, from nothing to all of it. */ light = 1; private stood = 0; private waits = false;
  constructor(w: World, readonly round: Round, begins: Errand) { this.part = begins; const a = this.a = w.person('searcher', begins === 'ends' ? round.ends : round.from, -round.at, -1, 30); a.at = round.at; a.z = -round.at; a.lx = a.x; if (begins === 'ends') a.face = 1; }
  private to(p: Errand) { this.part = p; this.t = 0; }
  /** Nobody can see it: it is not here, or the reeds are still around it. */
  get hidden() { return this.part === 'away' || this.part === 'in'; }
  tick(w: World, home: Cane | undefined, reeds: readonly Cane[]) {
    const a = this.a, h = w.hero, gap = Math.abs(h.x - a.x), near = Math.abs(h.at! - a.at!) < 60; this.t++; if (this.part !== 'away') w.moves(a); this.light += ((this.fear > 0 ? .12 : 1) - this.light) * (this.fear > 0 ? .16 : .05);
    if (!this.hidden && near) { const hit = w.now(h).hit; if (hit && !h.freeze && this.fear < FEAR - 30 && Math.abs(a.x - h.x) < NEAR + 14 && ((a.x - h.x) * h.face > -10)) this.frightened(w); else if (w.actors.some(q => q !== h && w.now(q).hit && Math.abs(q.x - a.x) < NEAR && q.at === a.at)) this.frightened(w); }
    if (this.fear > 0) { this.fear--; w.set(a, 'cower'); if (!this.fear) a.face = h.x > a.x ? 1 : -1; return; } for (const c of reeds) if (!c.cut && !this.hidden && Math.abs(c.x - a.x) < 26 && c.opens < 6) { c.opens = 16; if (c.stirs < 3) c.stirs = 8; }
    switch (this.part) {
      case 'in': if (home && this.t % 104 === 60 && gap < 420) { home.stirs = 22; w.cue('reedrush', a.x, .9); } if (gap < HEARD && near) { if (home && this.stood % 34 === 0) { home.stirs = 26; w.cue('reedrush', a.x, 1); } this.stood++; } if (this.stood > COMES || home?.cut) { if (home && !home.cut) home.opens = 60; this.to('comes'); } break;
      case 'comes': if (this.walks(w, h.x + (a.x > h.x ? FACE : -FACE), SLOW) || gap < FACE + 6) { a.face = h.x > a.x ? 1 : -1; this.to('looks'); } break;
      case 'looks': w.set(a, 'look'); a.face = h.x > a.x ? 1 : -1; if (this.t === 34) w.voice('seek_name'); if (this.t > LOOKS || gap > 200) this.to('shows'); break;
      case 'shows': w.set(a, 'show'); if (this.t > SHOWS || gap > 200) this.to('leads'); break;
      case 'leads': { const ahead = a.x - h.x; this.waits = this.waits ? ahead > ON : ahead > AHEAD; if (this.waits) { w.set(a, this.t % 400 < 130 ? 'look' : 'idle'); a.face = -1; return; } if (this.walks(w, this.round.ends, ahead < 40 ? FAST * 1.5 : ahead < 100 ? FAST : SLOW)) this.to('ends'); break; }
      case 'ends': w.set(a, 'idle'); break;
      case 'back': if (this.t === 30) w.voice('seek_name2', true); if (this.walks(w, this.round.post - 26, FAST)) { a.face = 1; this.to('hangs'); w.set(a, 'hang'); } break;
      case 'hangs': if (this.t === 30) w.cue('wood', this.round.post, 1.2); if (this.t > 70) { this.to('lights'); w.set(a, 'light'); w.yard!.put({ name: 'red', pic: 'shoe0', x: this.round.post - 4, z: -this.round.at + 1, y: 57, still: true, stays: true }); } break;
      case 'sees': w.set(a, 'light'); a.face = h.x > a.x ? 1 : -1; if (this.t > 150) this.to('leaves'); break;
      case 'leaves': this.walks(w, this.round.from, SLOW); if (Math.abs(a.x - w.cam - 320) > 400) this.to('away'); break;
    }
  }
  /** One step of its way, over boards that no longer carry anybody else. Where there is none left it stands. Says whether it is there. */
  private walks(w: World, x: number, v: number) {
    const a = this.a, l = w.land!, d = x - a.x; if (Math.abs(d) <= v) { a.x = x; return true; } const s = Math.sign(d); a.face = s > 0 ? 1 : -1; if (l.under(a.x + s * 12, a.at! + 1, 1) < a.at! - 1) { w.set(a, 'idle'); return false; } w.set(a, v > SLOW ? 'hurry' : this.part === 'leaves' ? 'leave' : 'walk'); a.x += s * v; a.lx = a.x; return false;
  }
  /** Somebody has cut away what it stood in, or struck at it, or beside it. */
  frightened(w: World) { if (this.part === 'in') this.to('comes'); if (this.part === 'away') return; if (this.fear < FEAR - 30) { this.a.move = ''; w.set(this.a, 'cower'); } this.fear = FEAR; }
  /** It is quiet, and it goes on to the post. */
  returns(w: World) { const a = this.a; if (this.part === 'away' || a.x < w.cam - 300) { a.x = Math.max(this.round.from, w.cam - 40); a.lx = a.x; } this.fear = 0; this.to('back'); }
  /** He has found something of his own there. */
  sees() { this.to('sees'); }
}
export const field = (n: number) => n * CELL;
