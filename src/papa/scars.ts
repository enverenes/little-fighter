// What his scars do: something happens to him, and something happens to them. Any reason goes with any effect (run.ts), so no two runs are fought alike.
import { isSmall } from './moves';
import type { Run, What, When } from './run';
import { EMBER, type Actor, type World } from './world';

/** How much one time is worth, the rarer the more, and how many ticks have to pass until it counts again. */
const WORTH: Record<When, readonly [worth: number, pause: number]> = { fall: [1, 0], last: [.7, 40], hurt: [1.5, 80], parry: [2, 0], roll: [.6, 100] };
/** The last cut of a string, whatever he fights with. */
const LAST = /^(cut4|cut5|slam|quick4|recall|haul3)$/;
/** One scar in three depths. */
const DEEP = [0, 1, 1.6, 2.2] as const;
/** What each of the plain things is worth, for every time he took it. */
export const MORE = { edge: .12, hide: .12, wing: .07, heart: 45, breath: 40 } as const;

export class Scars {
  private fresh: Partial<Record<When, number>> = {}; private down = new Set<number>(); private last = 0;
  /** Ticks since one of them last did something, for whoever draws them: which one, and when. */
  lit: { when: When; what: What; at: number } | null = null;
  constructor(readonly run: Run) {}

  /** How deep his blade goes, how much of a blow reaches him, how fast he is. */
  get edge() { return 1 + this.run.more.edge * MORE.edge; }
  get hide() { return Math.pow(1 - MORE.hide, this.run.more.hide); }
  get wing() { return 1 + this.run.more.wing * MORE.wing; }

  /** Looks at the street once a tick: who has fallen, and whether the last cut of a string has found somebody. */
  watch(w: World) {
    for (const a of w.actors) if (a.who !== 'hero' && isSmall(a.who) && a.hp <= 0 && !this.down.has(a.id)) { this.down.add(a.id); this.on(w, 'fall', a.x, a.z); }
    const h = w.hero; if (LAST.test(h.move) && (h.struck.length || h.move === 'recall' && w.beat(h) > 0) && this.last !== w.deed.n) { this.last = w.deed.n; this.on(w, 'last', h.x + h.face * 40, h.z); } else if (!LAST.test(h.move)) this.last = 0;
  }
  on(w: World, when: When, x: number, z: number) {
    const [worth, pause] = WORTH[when]; if (w.tick < (this.fresh[when] ?? 0) || w.scene && when !== 'fall') return; let any = false;
    for (const s of this.run.scars) if (s.when === when) { any = true; this.lit = { when, what: s.what, at: w.tick }; DO[s.what](w, worth * DEEP[s.n], x, z); }
    if (any) this.fresh[when] = w.tick + pause;
  }
}
const near = (w: World, x: number, n: number) => w.foes().filter(f => f.x > w.cam - 10 && f.x < w.cam + 650 && !w.now(f).safe).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x)).slice(0, n);
const DO: Record<What, (w: World, v: number, x: number, z: number) => void> = {
  life(w, v) { const h = w.hero; if (h.hp <= 0 || h.hp >= h.max) return; h.hp = Math.min(h.max, h.hp + 4 * v); w.say({ k: 'mend', x: h.x, z: h.z }); },
  rage(w, v) { w.rage = Math.min(100, w.rage + 13 * v); },
  /** Lightning comes down on whoever is nearest. */
  bolt(w, v, x) { near(w, x, Math.max(1, Math.round(v))).forEach((f: Actor, i) => w.storm.strikes(f.x, f.z, 7 + i * 7, 11 + 5 * v)); },
  /** His sword burns for a while. */
  fire(w, v) { if (w.hot <= 0) { w.cue('eglow', w.hero.x, 1.2); w.flash(.15); } w.hot = Math.min(EMBER.burns, Math.max(0, w.hot) + 150 * v); },
  /** The bell answers, only from close by. */
  ring(w, v) { const h = w.hero; w.cue('knell', h.x, 1.35); w.peals.push({ x: h.x, z: h.z, r: 8, struck: [], reach: 74 + 26 * v }); w.say({ k: 'peal', x: h.x, z: h.z }); },
  /** Iron feathers fly out of him to both sides. */
  iron(w, v) { w.quills.scatter(w, w.hero, Math.min(4, 1 + Math.round(v))); w.cue('xfan', w.hero.x); },
};
