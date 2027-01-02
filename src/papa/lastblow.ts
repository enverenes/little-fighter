// Whoever loses his footing goes down on his knees, and whoever kneels before him can be ended with one blow. The big ones he climbs instead (mount.ts). How his arm does it is in taught.ts: with the long sword in, and up out of him; with the short blade the same, only sooner; and the anchor simply comes down.
import { isSmall, KNEELS, MOVES, type Hit, type Who } from './moves';
import { turnTo } from './pace';
import type { Actor, Arm, World } from './world';

/** Of so much of all he has he loses his footing if it comes quickly enough, one blow within so many ticks of the last; and so long after that nobody gets him down like this again. */
export const WORN = { of: .6, least: 24, lets: 80, again: 420, light: .5 } as const;
/** Nobody stands there and lets himself be cut to pieces. Whoever has taken so many light blows without a pause strikes back through the next one, and nothing light stops him any more, nor anybody whose own blow is so few ticks away. A heavy blow does, and a blade raised in time. */
export const DEFIES = { after: 2, close: 16 } as const;
const BACK: Partial<Record<Who, string>> = { fisher: 'hook', whaler: 'stab', bearer: 'chop', jailer: 'lash', warden: 'swing', ladler: 'scoop' };
/** From how near he ends somebody, how far behind him he still notices him, how much higher or lower, and how far in front of him they kneel while the blade is in them. */
export const NEAR = { ahead: 74, behind: 34, high: 16, holds: { sword: 50, shard: 40, anchor: 44, quill: 50 } as Record<Arm, number> } as const;
/** What it does to whoever has been given more than the others (they live on if it isn't enough), and what comes back to him for it. */
export const DEALS = { grim: 46, heals: 6, rage: 14 } as const;
const WITH: Partial<Record<Arm, string>> = { sword: 'ends1', shard: 'ends2', anchor: 'ends3' };
const OUT: Record<string, Hit> = { ends1: { dmg: 0, from: 0, to: 0, depth: 0, push: 3.4, lift: 4.6, stop: 11, shake: 10, breaks: true }, ends2: { dmg: 0, from: 0, to: 0, depth: 0, push: 1.6, lift: 3.2, stop: 8, shake: 6, breaks: true }, ends3: { dmg: 0, from: 0, to: 0, depth: 0, push: .4, stop: 15, shake: 14, breaks: true } };
export const kneels = (b: Actor) => b.move === 'kneels' && b.step >= MOVES[b.who].kneels.steps.findIndex(s => s.act === 'kneels') && b.step < MOVES[b.who].kneels.steps.length - 1;

export class LastBlow {
  private worn = new Map<number, { n: number; last: number; again: number }>(); /** Whom he is ending. */ on: Actor | null = null; /** What has already been done to them: the clock stands still while the blade is in. */ private did = '';
  private of(b: Actor) { let q = this.worn.get(b.id); if (!q) this.worn.set(b.id, q = { n: 0, last: -999, again: -999 }); return q; }
  private can(b: Actor) { return isSmall(b.who) && b.who in KNEELS && b.hp > 0 && b.y <= 0 && !/^(dying|floor|thrown|rise|kneels|bare|lurk)$/.test(b.move); }
  /** Down he goes: a blow of his own came back to him, or there were too many at once. */
  breaks(w: World, b: Actor, dir: number): boolean {
    if (!w.land || !this.can(b)) return false; const q = this.of(b); if (w.tick < q.again) return false; q.n = 0; q.again = w.tick + WORN.again; b.daze = 0; b.vx = dir * 1.1; b.face = dir > 0 ? -1 : 1; b.move = ''; w.set(b, 'kneels'); w.cue('bknees', b.x, .55, 1.5); w.cue('daze', b.x, .5); return true;
  }
  /** A light blow has met somebody small: does he go on with his own, or begin one? */
  defies(w: World, b: Actor): boolean {
    if (b.y > 0 || b.daze > 0 || !isSmall(b.who) || kneels(b)) return false; const s = MOVES[b.who][b.move]?.steps, own = BACK[b.who];
    if (s && own) { let n = -b.t; for (let i = b.step; i < s.length && n <= DEFIES.close; i++) { if (s[i].hit) return true; n += s[i].ticks; } if (b.stung && b.move === own && !b.step) return true; }
    if (!own || !MOVES[b.who][own] || (b.pressed ?? 0) < DEFIES.after || !/^(walk|stand|hurt|block)$/.test(b.move)) return false;
    b.pressed = 0; b.stung = true; b.vx = 0; turnTo(b, w.hero); b.move = ''; w.set(b, own); return true;
  }
  /** A blow of his has gone home. */
  wears(w: World, b: Actor, dmg: number, dir: number, heavy = false): boolean { if (!w.land || !this.can(b)) return false; const q = this.of(b); if (w.tick - q.last > WORN.lets) q.n = 0; q.last = w.tick; q.n += dmg * (heavy ? 1 : WORN.light); return q.n >= Math.max(WORN.least, b.max * WORN.of) && this.breaks(w, b, dir); }
  /** He strikes, and somebody kneels before him. */
  asks(w: World, h: Actor): string | null {
    if (!w.land || h.y > 0) return null; const m = WITH[w.arm]; if (!m) return null; let best: Actor | null = null, far = 999; for (const f of w.foes()) { if (!kneels(f) || Math.abs(w.land.apart(h, f)) > NEAR.high) continue; const d = (f.x - h.x) * h.face - w.half(f); if (d > NEAR.ahead || d < -NEAR.behind - w.half(f) * 2 || Math.abs(d) >= far) continue; far = Math.abs(d); best = f; }
    if (!best) return null; this.on = best; this.did = ''; h.face = best.x >= h.x ? 1 : -1; return m;
  }
  tick(w: World) {
    const b = this.on, h = w.hero; if (!b) return; if (!/^ends\d$/.test(h.move) || b.gone || b.hp <= 0) { this.on = null; return; }
    if (h.freeze) return; const act = w.now(h).act, first = !!act && act !== this.did, holds = NEAR.holds[w.arm]; b.vx = 0; b.t = Math.min(b.t, 2); b.face = -h.face as 1 | -1;
    if (act) this.did = act;
    const goal = b.x - h.face * holds; if (w.land!.under(goal, h.at! + 1, 4) === h.at) h.x += Math.max(-7, Math.min(7, goal - h.x)); else b.x += Math.max(-7, Math.min(7, h.x + h.face * holds - b.x));
    if (act === 'cuts' && first) { h.freeze = b.freeze = w.arm === 'shard' ? 6 : 9; b.flash = 5; w.shake(6); w.kick(h.face, 4); w.cue('skewer', b.x); w.say({ k: 'spark', x: b.x, z: b.z, y: 30, dir: h.face, kind: 'blood', big: true }); }
    if (act === 'tears' && first) {
      this.on = null; if (b.grim) b.hp = Math.max(.1, b.hp - DEALS.grim * w.keen); else b.hp = .1; const hit = OUT[h.move]; b.move = ''; w.set(b, 'hurt'); w.ends(b, { ...hit, dmg: b.grim && b.hp > 1 ? 1 : 9 }, h.face); w.cue(w.arm === 'anchor' ? 'asmash' : 'rip', b.x); if (b.hp <= 0) w.slow = Math.max(w.slow, 18);
      h.hp = Math.min(h.max, h.hp + DEALS.heals); w.rage = Math.min(100, w.rage + DEALS.rage); for (const k of [1, -1] as const) w.say({ k: 'spark', x: b.x, z: b.z, y: 34, dir: k, kind: 'blood', big: true });
    }
  }
}
