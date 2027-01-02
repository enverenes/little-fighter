// What the water shows in the last fight: an evening, and in it the two of them as they were. Under the hand that could crush her stands a man with a stick, under her who wants to kill it a girl of six with a smaller one, and they play.
// Neither of the two up there knows it from the other. Only whoever looks down sees both. What it looks like is in brine.ts.
import { MOVES, type Who } from './moves';
import { within } from './pace';
import type { Actor, World } from './world';

/** One of them, down there: which drawing, where, how high in the air, and which way he looks. */
export interface Seen { who: Who; pic: string; x: number; z: number; up: number; face: 1 | -1 }
/** How long he takes to lay his stick down, when she does it too, when she has done it, and when she runs. */
const LAYS = 34, HERS = [50, 76, 104] as const;
/** How fast she runs to him, and how near she comes. */
const RUNS = 2.4, HAND = 15;
/** She laughs, but not every time, and she says it even more rarely: so many ticks lie between. */
const FUN = 210, AGAIN = 780, SAYS = 3;
const row = (sheet: string, n: number, way: number, each: number) => sheet + ((Math.floor(way / each) % n + n) % n);
/** Before the blow, while it lands, and after it. */
const stroke = (a: Actor, who: 'hero' | 'child'): 0 | 1 | 2 => { const s = MOVES[who][a.move].steps, first = s.findIndex(q => q.hit); let last = first; while (s[last + 1]?.hit) last++; return first < 0 || a.step < first ? 0 : a.step <= last ? 1 : 2; };

export class Below {
  /** How much of that evening can be seen, 0 to 1. It comes by itself once it has begun, and goes when it is over. */
  warm = 0; begun = false; ends = false;
  /** Ticks since he has laid down what he had in his hand, and since she has had hold of that hand. -1 before that. */
  down = -1; joined = -1; /** He has her in his arms. */ hugs = false;
  /** Where she is, once she has left the place under the other one. */
  private x = 0; private stick = 0; private twig = 0; private fun = -FUN; private said = -AGAIN; private says = 0; private far = 0; private lay = 0;

  /** One tick. `calm`: nobody up there raises his hand against the other any more. */
  tick(w: World, a: Actor) {
    if (this.ends) this.warm = Math.max(0, this.warm - .01); else if (this.begun && this.warm < 1) this.warm = Math.min(1, this.warm + .011); if (this.down < 0) return; const t = ++this.down, h = w.hero;
    if (t === LAYS) this.soft(w, 'wood', a.x); if (t === HERS[0]) this.soft(w, 'cloth', h.x); if (t === HERS[1]) { this.x = h.x; this.twig = h.x - 12; this.soft(w, 'wood', h.x); }
    if (t < HERS[2] || this.joined >= 0) { if (this.joined >= 0) this.joined++; return; }
    const to = a.x + HAND * (this.x > a.x ? 1 : -1), d = to - this.x; this.x += within(d, RUNS); if (t % 14 === 0) this.soft(w, 'patter', this.x); if (Math.abs(d) < 1) { this.joined = 0; this.soft(w, 'cloth', a.x); }
  }
  private soft(w: World, name: string, x: number) { w.cue(name, x, 1, .4); }
  /** He lays it down. */
  lays(a: Actor) { if (this.down >= 0) return; this.down = 0; this.stick = a.x + 20 * a.face; this.lay = a.x; }
  /** He has raised his hand once more, and she holds a stick again. */
  again() { this.down = this.joined = -1; }
  /** She goes along with him. `by`: so far they have come this tick. */
  goes(by: number) { this.far += by; }
  /** The one up there has been struck. The one down there has been tickled. */
  laughs(w: World) { if (this.warm < .6 || this.down >= 0) return; if (w.tick - this.fun > FUN) { this.fun = w.tick; w.cue('giggle', w.hero.x, 1, .7); } if (this.says < SAYS && w.tick - this.said > AGAIN) { this.said = w.tick; this.says++; w.yard?.later(34, () => w.voice('girl_again', true)); } }

  /** What lies there: his stick and hers. */
  get lying(): readonly [name: 'stick' | 'twig', x: number][] { return this.down < 0 ? [] : [...(this.down > LAYS ? [['stick', this.stick] as ['stick', number]] : []), ...(this.down > HERS[1] ? [['twig', this.twig] as ['twig', number]] : [])]; }
  /** The two of them, at this moment. */
  seen(w: World, a: Actor, time: number): Seen[] {
    if (this.warm <= 0) return []; const h = w.hero; if (w.turned!.grip > 0) return [{ who: 'pair', pic: 'pb11', x: a.x, z: a.z, up: 0, face: a.face }];
    if (this.hugs) return [{ who: 'pair', pic: 'pa14', x: a.x, z: a.z, up: 0, face: 1 }];
    if (this.joined >= 0) return [{ who: 'pair', pic: w.turned!.going || w.turned!.homewards ? row('pw', 12, this.far, 4.25) : 'pi' + Math.floor(time / 13) % 6, x: a.x, z: a.z, up: 0, face: 1 }];
    const dad: Seen = { who: 'dad', pic: this.down >= 0 ? this.down < LAYS ? 'db9' : this.down > HERS[2] ? 'db11' : 'db10' : him(a, w, time), x: this.down >= 0 ? this.lay : a.x, z: a.z, up: a.move === 'calls' ? 9 : 0, face: a.face };
    if (this.down >= HERS[1]) return [dad, { who: 'girl', pic: this.down < HERS[2] ? 'gb10' : row('gf', 8, this.x, 5), x: this.x, z: h.z + (a.z - h.z) * Math.min(1, (this.down - HERS[1]) / 60), up: 0, face: a.x > this.x ? 1 : -1 }];
    return [dad, { who: 'girl', pic: this.down >= HERS[0] ? 'gb9' : her(h, w, time), x: h.x, z: h.z, up: h.y * .4, face: h.face }];
  }
}
/** What the hand does up there he does down here with a stick. */
function him(a: Actor, w: World, time: number): string {
  const m = a.move; if (w.hero.hp <= 0) return Math.abs(a.x - w.hero.x) < 62 ? 'db11' : m === 'creeps' ? row('dw', 12, a.x * a.face, 4.25) : 'db10'; // there is nothing to play any more
  if (/^(swats|swipes|pounds)$/.test(m)) return ['da8', 'da9', a.step === MOVES.child[m].steps.length - 1 ? 'da11' : 'da10'][stroke(a, 'child')]; if (m === 'creeps') return row('ds', 12, a.x * a.face, 4.25);
  if (/^(wards|shields|lowers)$/.test(m)) return 'db8'; if (/^(dives|under|winces)$/.test(m)) return 'db6'; if (m === 'grasps') return a.step < 4 ? 'db11' : 'da0'; if (m === 'calls') return 'db7'; if (m === 'flings') return 'da9'; return time % 128 < 70 ? 'da0' : 'da1';
}
/** And what she does up there with a sword she does down here with a twig, and nothing in the world is funnier. */
function her(h: Actor, w: World, time: number): string {
  const m = h.move; if (/^(hurt|thrown)$/.test(m)) return 'gb8'; if (m === 'dying' && h.y <= 0) return 'gw0'; if (m === 'floor') return w.beat(h) < 2 ? 'gw' + Math.floor(time / 9) % 2 : 'gb11'; if (/^(guard|hold|block)$/.test(m)) return 'ga10'; if (/^(dive|plunge|crash)$/.test(m)) return 'gb7';
  if (/^(cut\d|slam|dash)$/.test(m)) { const n = stroke(h, 'hero'); return /^cut[24]$/.test(m) ? ['gb6', 'gb7', 'gb7'][n] : ['ga6', 'ga7', 'ga8'][n]; } if (h.y > 0) return 'ga9'; if (m === 'roll') return row('gf', 8, h.x * h.face, 5); if (m === 'walk' || m === 'run') return row('gs', 8, h.x * h.face, 5); return time % 64 < 34 ? 'ga0' : 'ga1';
}
