// What his word has given him besides what his arm has always known (sworn.ts): breath, the split ground, the turned blow, the step nobody can stop. Nobody has it who hasn't sworn it.
import type { Oath } from './sworn';
import type { Actor, World } from './world';
import { isSmall } from './moves';

/** BREATH: whoever rolls through a blow at the last moment has so many ticks in which everybody else goes at a third of the pace, and then not again for a while. */
export const BREATH = { lasts: 78, every: 3, rests: 200 } as const;
/** SPLIT: from where the heavy blow comes down the ground tears open before him: how far, how fast, and what comes up out of it to whoever stands there. */
export const SPLIT = { from: 46, far: 170, speed: 8.5, half: 13, up: 26, hit: { dmg: 10, from: 0, to: 0, depth: 0, push: 1.4, lift: 4.2, stop: 4 } } as const;
/** TURNED: so much of a blow goes back to whoever dealt it if he meets it at the right moment. */
export const TURNED = 1.25;
/** What nobody stops any more once he is STEADY. */
const HEAVY = /^(slam|cut4|heave|quake)$/;
interface Tear { x: number; at: number; dir: number; gone: number; struck: number[] }

export class Given {
  /** For how long everybody else is slow. */ breath = 0; private rests = 0; readonly tears: Tear[] = [];
  has(w: World, o: Oath) { return !!w.sworn?.has(o); }
  /** A blow has gone through him while he rolled. */
  slips(w: World, by: Actor) { if (this.rests > 0 || !this.has(w, 'breath')) return; this.breath = BREATH.lasts; this.rests = BREATH.rests; w.cue('seabreath', w.hero.x, 1.1); w.cue('under', w.hero.x, 1, .7); w.say({ k: 'breath', x: by.x, z: by.z }); }
  /** Whether somebody stands still for this tick, because it is his breath and not theirs. */
  waits(w: World, a: Actor) { return this.breath > 0 && a !== w.hero && w.tick % BREATH.every !== 0; }
  /** Even struck he goes on with it. */
  steady(w: World, h: Actor) { return HEAVY.test(h.move) && this.has(w, 'steady'); }
  /** A drawing of his in which a blow lands. */
  lands(w: World, h: Actor) { if (h.move !== 'slam' || h.y > 0 || !this.has(w, 'split')) return; this.tears.push({ x: h.x + h.face * SPLIT.from, at: h.at ?? 0, dir: h.face, gone: 0, struck: [] }); w.cue('ground', h.x, .7); }
  tick(w: World) {
    if (this.breath > 0) this.breath--; else if (this.rests > 0) this.rests--; const l = w.land;
    for (const t of this.tears) {
      const was = Math.floor(t.gone / 14); t.x += t.dir * SPLIT.speed; t.gone += SPLIT.speed; if (l && (l.under(t.x, t.at + 4, 4) !== t.at || l.stone(t.x, t.at + 6))) { t.gone = Infinity; continue; } // it runs as far as the ground does
      if (Math.floor(t.gone / 14) > was) w.say({ k: 'tears', x: t.x, z: l ? -t.at : w.hero.z, n: was, dir: t.dir });
      for (const f of w.foes()) { if (t.struck.includes(f.id) || f.hp <= 0 || Math.abs(f.x - t.x) > SPLIT.half + (isSmall(f.who) ? 6 : 16) || l && Math.abs(f.at! + f.y - t.at) > SPLIT.up || !l && f.y > SPLIT.up) continue; t.struck.push(f.id); w.hurt(f, SPLIT.hit, w.hero, t.dir); }
    }
    for (let i = this.tears.length - 1; i >= 0; i--) if (this.tears[i].gone > SPLIT.far) this.tears.splice(i, 1);
  }
}
