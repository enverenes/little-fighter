// Who plays, and how loud: one look at the world for every tick, and the answer is one piece or none. The pieces are in score.ts, only the lullaby has its own (sound.ts, OWN).
// It is quiet for a long time, so that it means something when it isn't. When somebody has to be heard nobody plays, and the drums begin on a blow and end on a blow.
import type { Who } from './moves';
import type { Want } from './score';
import { OATH } from './scenes';
import { TIMES } from './ulti';
import type { World } from './world';

/** What each of the great ones is fought to, and what its second half is fought to. */
const KEEPS: Partial<Record<Who, readonly [string, string]>> = { giant: ['boss', 'boss2'], mender: ['mourn', 'mourn2'], morrow: ['cage', 'cage2'], sevrin: ['march', 'ember'], veyra: ['lament', 'blind'], yoke: ['brothers', 'brothers2'], stoker: ['stove', 'stove2'] };
/** The tick of a full bar on which it falls upon them. */
const LANDS = { hand: TIMES.hand.shut, line: TIMES.line.fall, shade: TIMES.shade.blows[2] } as const;
/** So many ticks after the first blow of the drum it is only as loud as his rage. */
const DRAWS = 420;
/** In these scenes somebody screams on this tick, and that begins the second half. */
const SCREAMS = { morrow: 136, roused: 34, stoker: 176, dark: 62 } as const;

export class Music {
  /** He has been fighting here. Until the next ones come he is alone. */
  private fought = false; private struck = false;
  /** For how many ticks they have been drumming. */
  private drummed = 0;
  enters() { this.fought = this.struck = false; this.drummed = 0; }

  /** With a full bar the world holds its breath, and when it falls upon them the song comes back with everything it has. Not in the mill, where only the hammers count, and not against her. */
  breath(w: World): 'holds' | 'strikes' | '' {
    const g = w.great; if (!g) { this.struck = false; return ''; }
    if (w.child) return g.t < TIMES[g.kind].free ? 'holds' : ''; if (g.t <= LANDS[g.kind]) return 'holds'; if (this.struck || w.mill) return ''; this.struck = true; return 'strikes';
  }

  plays(w: World): Want {
    const [name, level, fade] = this.where(w), sc = w.scene, out = w.raft?.part === 'dark' ? .1 : w.gaol.plea || w.smith.grasp || w.veyra || w.child ? .5 : 2.4;
    // They begin as loud as they can and draw back. Then it is his rage that makes them louder again.
    if (name === 'fight' || name === 'lift' || name === 'chase') { this.fought = name === 'fight'; const k = Math.max(Math.min(1, w.rage / 100), 1 - this.drummed++ / DRAWS); return { name, level: level * (.5 + .5 * k), fade, out }; }
    this.drummed = 0;
    if (name === 'mirror') this.fought = true; else if (name || sc || w.quiet || w.hero.hp <= 0) this.fought = false;
    return !name && this.fought && w.more && !w.locked ? { name: 'alone', level: 1, fade: .05, out } : { name, level, fade, out };
  }

  private where(w: World): readonly [name: string, level: number, fade: number] {
    const sc = w.scene, alive = w.hero.hp > 0, fight = w.locked ? 'fight' : '', at = (t: number) => !!sc && sc.t > t, half = w.phase === 2 ? 1 : 0;
    if (w.past) return w.past.tune(w);
    if (w.stretch) return w.stretch.tune?.(w) ?? [fight, 1, 1];
    if (w.raft) { const r = w.raft, p = r.part; if (p === 'maw') return [alive ? 'maw' : '', 1, 0]; if (p === 'light' || r.shine !== null) return ['hope', .4 + (r.shine ?? 0) * .6, 3]; return [p === 'board' ? fight : /^(drift|loose|lands|free)$/.test(p) || p === 'won' && r.lamp ? 'drift' : '', 1, 3]; } // the light brings something warm with it, and takes it away again
    if (w.market) { const p = w.market.part; return [p === 'hoard' ? alive && !sc ? 'market' : '' : p === 'fight' ? 'fight' : p === 'stalls' && !w.market.woken ? 'hope' : '', 1, 2.4]; } // as soon as the first of them turns its head it is quiet
    if (w.reeds) { const r = w.reeds; if (w.locked) return [r.runs || r.part === 'path' && w.wave === 1 ? '' : 'fight', 1, 0]; return [r.part === 'post' || r.part === 'free' && w.mood !== 'hope' ? '' : 'hope', /^(looks|shows)$/.test(r.seeker.part) ? .35 : 1, 2.2]; } // while the other one calls its name nobody plays over it, and what runs towards him through the reeds one has to hear
    if (w.lift) { const p = w.lift.part; return [alive && /^(down|stop|ride)$/.test(p) ? 'lift' : '', p === 'down' ? .7 : 1, 0]; } // when the chain breaks nobody plays any more
    if (w.place === 'village' && w.yard?.bag.has('shawl') && !w.yard.bag.has('grave')) return ['years', .8, 2]; // it has begun to play when nobody was left (tale.ts, raid), and it plays until she lies under her stones
    if (w.quiet) return ['', 1, 1]; // the place is his: nothing but the wind
    if (w.run?.lair) {
      const k = w.boss, [first, second] = k && KEEPS[k.who] || ['boss', 'boss2']; if (!k || k.hp <= 0) return ['', 1, 1]; if (w.twin) return [sc ? '' : 'mirror', 1, 0]; if (!sc) return [w.mother.dark || half ? second : first, 1, 0];
      if (w.mender) return [half && !at(SCREAMS.dark) ? first : '', 1, 0]; return [half && (w.yoke || w.stoker ? this.lonely(w) : sc.len === 128 && at(w.veyra ? SCREAMS.dark : SCREAMS.roused)) ? second : '', 1, 0];
    }
    if (w.place === 'village') return [fight || (w.more ? 'theme' : ''), 1, 3]; // before his house it is quiet
    if (w.place === 'wreck') { const m = w.mender; if (!w.met) return [sc ? '' : fight, 1, 0]; return [!m || m.hp <= 0 ? '' : !half ? 'mourn' : !sc ? 'mourn2' : at(SCREAMS.dark) ? '' : 'mourn', 1, 0]; } // she puts out every light, and with them whoever plays
    const lone = w.yoke ?? w.stoker; if (lone) return [w.up && lone.hp > 0 && (!sc || this.lonely(w)) ? KEEPS[lone.who]![half] : '', 1, 0];
    if (w.place === 'wheel') return [w.gaol.plea ? '' : !sc ? KEEPS.morrow![half] : half && at(SCREAMS.morrow) ? 'cage2' : '', 1, 0]; // on his knees he hears nothing but the water
    if (w.mill || w.sunk || w.rise || w.night) return ['', 1, 1]; // the hammers count; his own heart; the fire, the lanterns and her
    if (w.place === 'crucible') return [w.smith.grasp || sc ? '' : 'march', 1, 0]; // when the hands come there is only the water under the floor
    if (w.place === 'flooded') return [w.sevrin!.hp > 0 && (!sc || at(OATH.out)) ? 'ember' : '', 1, 0]; // he speaks, nobody else does, and then he breaks out of the water
    if (w.ruin) { const g = w.ruin.hang; return [w.gale ? sc ? '' : 'gale' : w.ruin.loose && alive && !(g && g.held > 0) ? 'chase' : '', 1, 0]; } // while he holds him nobody plays
    if (w.place === 'pier') { const n = w.mother; return [n.plea || sc || n.mercy > 0 || w.veyra!.hp <= 0 ? '' : n.dark ? 'blind' : 'lament', 1, 0]; } // as long as she only asks, nobody plays
    if (w.place === 'sea') return [w.locked ? 'mirror' : '', 1, 0];
    if (w.turned) return w.turned.tune(w); if (w.keeper) return [w.keeper.part === 'fights' && w.hero.hp > 0 ? 'giant3' : '', 1, w.keeper.free ? .6 : 2]; if (w.place === 'deep') { const s = w.waif, left = w.child ? w.child.hp / w.child.max : 1; return [sc || s.bare >= 0 ? '' : s.small ? 'hush' : s.known ? 'known' : left > .83 ? 'giant' : left > .66 ? 'giant2' : 'giant3', s.small ? .95 : 1, 3]; } // while he hums nobody else plays, and least of all while she does
    if (w.flood) return sc ? [sc.len > 300 && at(60) && !at(330) ? 'shore' : '', 1, 3] : ['fight', 1, 0]; // and when somebody screams out there, nobody
    if (w.giant) return [w.giant.hp > 0 && !sc ? KEEPS.giant![half] : '', 1, 0];
    return [fight, 1, 0];
  }
  /** While he lays his brother down, or picks up his coals, nobody plays. It begins again when he screams. */
  private lonely(w: World) { return /^(scream|pant)$/.test(w.yoke?.move ?? '') || !!w.stoker?.hp && w.phase === 2 && (w.scene?.t ?? 0) > SCREAMS.stoker; }
}
