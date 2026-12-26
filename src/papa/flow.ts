// What the eye sees between two drawings. The rules know nothing of it: a blow lands when it always did, with the drawing that lands it.
import { cels } from './cels';
import { MOVES, type Move, type Who } from './moves';
import type { Frame, Spot } from './view';
import type { Actor } from './world';

/** How far a drawing on the way has come, in hundredths. */
export const PARTS = [25, 50, 75] as const;
/** Whoever is struck is struck at once: into these nobody glides. */
const SNAPS = /^(hurt|thrown|floor|dying|stuck|gasp|crash|shiver|kneel|held|caught|gripped)$/;
type Drawn = Readonly<Record<string, unknown>>;

/** What lies between two things he does, filmed in one piece: out of a run he brakes, into one he pushes himself off, after a blow the sword sinks. It is only to be looked at. He can do the next thing at any moment, and then it is over.
 *  `each`: how many ticks for one drawing; 0: one drawing for every step of the loop that comes, so his feet go as fast as the ground. */
interface Bridge { readonly l: readonly string[]; readonly each: number }
const over = (list: string, each: number): Bridge => ({ l: cels(list), each }),
  /** The sword comes back at once, one drawing for every tick, and only his cloak takes its time. */
  quick = (sword: string, cloak: string): Bridge => ({ l: [...cels(sword), ...cels(cloak).flatMap(pic => [pic, pic])], each: 1 }), lowers = over('U86-96', 2), lands = over('J72-96/2', 2), hauls = over('Aa93-97', 2), pulled = over('Ch55 T36-40', 2),
  /** Whoever stands upright goes back down into his stance. */
  rises = over('T38-40', 2), pushes = over('K31-35/2 K38-46/4 K51-71/5 K77-95/6', 0), steps = over('W1-17', 0);
/** From which move (or from whichever) into which. */
export const BRIDGES: Readonly<Record<string, Bridge>> = {
  'run>idle': over('B11-41/2 B44-70/3', 2), 'walk>idle': over('W50-96/2', 3), 'land>idle': over('J62-96/2', 2), 'roll>idle': over('O46-72/2', 2), 'hurt>idle': over('T31-40', 2), 'floor>idle': over('F88-96/2', 3), 'wake>idle': over('F90-96/2', 4),
  'cut1>idle': quick('E24-34', 'E35 E36-60/2'), 'cut2>idle': quick('L14-26/6 L27-34', 'L35-38 L42-60/6'), 'cut3>idle': over('C83-88', 2), 'cut4>idle': over('G54-70/2', 2), 'slam>idle': over('G54-70/2', 3), 'dash>idle': over('Rc58-60/2 Rc63-65 Rc67-72', 2), 'crash>idle': over('A79-97', 2),
  'guard>idle': lowers, 'hold>idle': lowers, 'block>idle': lowers, 'block>hold': over('U57-67/2', 2),
  'quick1>idle': over('Ho93-97/2', 2), 'quick2>idle': over('Sa37-40 Ho93-97/2', 2), 'quick3>idle': over('Sa47-45 Sa43 Sa41 Ho93-97/2', 2), 'quick4>idle': over('Sa86-89 Sa91-97/2', 2), 'stab>idle': over('Sb79-90 Sb92-96/2', 2),
  'throw1>idle': rises, 'throw2>idle': over('W70-96/2', 2), 'throw3>idle': over('Qu71-76 B56-70/2', 2), 'graze>idle': over('Qu71-76 B56-70/2', 2), 'recall>idle': rises, 'flit>idle': over('D92-97', 3), 'flit2>idle': over('Rc58-60/2 Rc63-65 Rc67-72', 2), 'flit3>idle': over('B44-70/3', 2), 'flitdown>idle': over('J80-96/2', 2),
  'haul1>idle': hauls, 'haul2>idle': hauls, 'haul3>idle': hauls, 'yank>idle': over('Aa89-97/2', 2), 'quake>idle': over('Ab89-97/2', 2),
  'reel>idle': pulled, 'drag>idle': pulled, 'alight>idle': lands, 'touch>idle': lands, 'howl>idle': over('Ho89-97/2', 2), 'kindle>idle': lowers, 'knell>idle': over('L14-26/6 L27-38 L42-60/6', 2), 'hand>idle': over('G54-70/2', 3),
  ...Object.fromEntries(['pick', 'grasp', 'weighs', 'drives', 'stay', 'catch', 'hark', 'climb', 'dig', 'lower'].map(m => [m + '>idle', rises])),
  '*>run': pushes, '*>walk': steps, '*>lower': over('T40-38 Ki56-72/2', 2), '*>lays': over('Y9-13/2', 3), 'bare>wade': over('Ba9-18', 0), 'wade>bare': over('Ba39-49/2', 3),
};
/** While his sword burns he stands there as he always does. */
const calm = (move: string): string => move === 'smoulder' ? 'idle' : move;
/** Into these he goes straight on: he is on his way already. */
const GOING = new Set(['walk>run', 'roll>run', 'dash>run', 'roll>walk', 'run>walk', 'flit>run', 'flit>walk', 'flit2>run', 'flit3>run', 'flitdown>run']);
const between = (was: string, move: string): Bridge | null => GOING.has(was + '>' + move) ? null : BRIDGES[was + '>' + calm(move)] ?? BRIDGES['*>' + move] ?? null;

/** The drawings on the way from one to another, as far as somebody has drawn them. The way back is the same way. */
export function way(drawn: Drawn, from: string, to: string): string[] {
  const on = PARTS.map(n => `${from}>${to}.${n}`).filter(n => n in drawn); return on.length ? on : PARTS.map(n => `${to}>${from}.${n}`).filter(n => n in drawn).reverse();
}
/** How somebody stands when nothing happens: every way in and out of a move begins or ends there. */
export function stands(who: Who): string { const m = MOVES[who], s = m.idle ?? m.stand ?? m.walk; return s ? s.steps[0].pic : ''; }

/** Whether somebody is on his feet there, so that the way in or out leads by how he stands. Whoever kneels, sits or hauls on a chain doesn't get up in between. */
const upright = (who: Who, move: string): boolean => { if (move === 'halt') return true; const m = MOVES[who], pic = m[move]?.loop ? m[move].steps[0].pic : ''; return !!pic && (pic === stands(who) || pic === m.walk?.steps[0].pic || pic === m.run?.steps[0].pic); };

/** Which drawing of a loop it is after so many ticks, and for how long already. */
function at(m: Move, t: number): [number, number] { let k = t % m.steps.reduce((n, s) => n + s.ticks, 0), i = 0; while (k >= m.steps[i].ticks) k -= m.steps[i++].ticks; return [i, k]; }

/** Where on their second sheet everybody's ways are. */
type Ways = Partial<Record<Who, Record<string, Spot>>>;
/** So many pixels of second sheets stay open at once. Whoever has not been around for longest gives theirs back. */
const OPEN = 34e6;

/** What was last to be seen of somebody. `over`: the bridge he is on, since when, and on which step it began; `ago`: so many steps later than the rules his loop has begun. */
interface Seen { move: string; step: number; pic: string; from: string; was: string; over: Bridge | null; since: number; at: number; ago: number; seen: number }

export class Flow {
  private readonly last = new WeakMap<Actor, Seen>(); private now = 0;
  private readonly ways = new Map<string, readonly string[]>(); private all: Ways = {}; private art = '';
  /** 0: on its way. */
  private readonly sheets = new Map<Who, ImageBitmap | 0>();
  constructor(private drawn: (who: Who) => Record<string, Frame>) {}

  /** The game never waits for any of this: until somebody's second sheet is there, one drawing of theirs follows the other. */
  async open(art: string) { this.art = art; try { this.all = await (await fetch(art + 'flow.json')).json() as Ways; } catch { /* then everybody moves as they are drawn */ } }
  sheet(who: Who): ImageBitmap { return this.sheets.get(who) as ImageBitmap; }
  private need(who: Who) {
    const old = this.sheets.get(who); if (old !== undefined) { this.sheets.delete(who); this.sheets.set(who, old); return; } const ways = this.all[who]; if (!ways) return; this.sheets.set(who, 0);
    void fetch(`${this.art}flow-${who}.webp`).then(r => r.blob()).then(b => createImageBitmap(b)).then(im => {
      let open = im.width * im.height; for (const s of this.sheets.values()) if (s) open += s.width * s.height; for (const [w, s] of this.sheets) { if (open <= OPEN) break; if (s) { open -= s.width * s.height; this.close(w, s); } }
      const f = this.drawn(who); for (const n in ways) f[n] = [...ways[n], 1]; this.sheets.set(who, im); this.ways.clear();
    }).catch(() => 0);
  }
  private close(who: Who, sheet: ImageBitmap) { const f = this.drawn(who); for (const n in this.all[who]) delete f[n]; this.sheets.delete(who); this.ways.clear(); sheet.close(); }

  private way(who: Who, from: string, to: string): readonly string[] {
    const key = who + '|' + from + '|' + to; let w = this.ways.get(key); if (!w) this.ways.set(key, w = from === to ? [] : way(this.drawn(who), from, to)); return w;
  }
  /** One more tick to look at. */
  tick() { this.now++; }
  /** The drawing of the bridge he is on, or none. */
  private crosses(a: Actor, d: Move, step: number, l: Seen): string | null {
    const b = l.over, n = d.steps.length; if (!b) return null; if (a.freeze > 0) l.since += this.now - l.seen; l.seen = this.now;
    const i = b.each ? Math.floor((this.now - l.since) / b.each) : (step - l.at + n) % n; if (i < b.l.length) return b.l[i]; l.over = null; if (d.loop && !d.stride) l.ago = step; return null;
  }
  /** The drawing of this moment. */
  pic(a: Actor, d: Move): string {
    let move = a.move, step = a.step, t = a.t; const halt = d.stride && a.still ? MOVES[a.who].stand ?? MOVES[a.who].idle : null; if (halt) { d = halt; move = 'halt'; [step, t] = at(halt, a.still! - 1); } // whoever has stopped in the middle of a walk stands there
    const s = d.steps[step]; let l = this.last.get(a);
    if (!l) { this.need(a.who); this.last.set(a, l = { move, step, pic: s.pic, from: s.pic, was: move, over: null, since: 0, at: 0, ago: 0, seen: 0 }); } else if (l.move !== move || l.step !== step) { if (l.move !== move) { l.over = a.who === 'hero' ? between(l.move, move) : null; l.since = l.seen = this.now; l.at = step; l.ago = 0; } l.from = l.pic; l.was = l.move; l.move = move; l.step = step; l.pic = s.pic; }
    const crossing = this.crosses(a, d, step, l); if (crossing) return crossing; if (l.ago) return d.steps[(step - l.ago + d.steps.length) % d.steps.length].pic;
    if (s.hit && !(s.ticks > 8 && d.steps[step - 1]?.hit)) return s.pic; // this one has to be seen
    const next = d.steps[step + 1], on = next?.hit && !s.hit ? this.way(a.who, s.pic, next.pic) : [], quick = s.ticks > 9 ? 2 : 1, before = s.ticks > on.length * quick + 2 ? on.length * quick : 0;
    if (s.ticks - t <= before) return on[on.length - Math.ceil((s.ticks - t) / quick)]; // the blow starts while he still seems to wait
    if (l.from === s.pic || step === 0 && SNAPS.test(move)) return s.pic; const rest = stands(a.who), again = l.was === move && (d.loop || s.ticks < 13);
    let w = this.way(a.who, l.from, s.pic); if (!w.length && l.was !== move) w = upright(a.who, l.was) ? this.way(a.who, rest, s.pic) : upright(a.who, move) ? this.way(a.who, l.from, rest) : w; if (!w.length) return s.pic;
    const own = s.ticks - before, each = Math.min(again ? 5 : 3, Math.floor((before ? own - 2 : own * (again ? .8 : .6)) / w.length)); if (each < 1) return own > 3 && t < 1 ? w[w.length >> 1] : s.pic;
    return t < each * w.length ? w[Math.floor(t / each)] : s.pic;
  }
}
