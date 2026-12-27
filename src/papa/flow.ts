// What the eye sees between two drawings. The rules know nothing of it: a blow lands when it always did, with the drawing that lands it.
import { cels, round } from './cels';
import { MOVES, type Move, type Who } from './moves';
import { PHASES, Sway } from './sway';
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
  /** The hand that he had raised sinks, and from the ground he comes up again. */
  sinks = over('Vu16-17 Su50-54', 3), gives = over('Vu18 Vu17 Su50-54', 3), gets = over('Ha38-54/2 Vu16-17 Su50-54', 2), bends = over('Vu14-15', 2), lifts = over('Vu17-16', 3), dips = over('Vu15', 1),
  /** Out of a run he brakes and straightens up. If he has hardly begun he only straightens up. */
  brakes = over('Bu13-39/2 Vu3-4 Wu11-19/2 Vu5-6 Su50-54', 2), checks = over('Wu15-19/2 Vu5-6 Su50-54', 2),
  runs = (first: string): Bridge => over(first + ' Ku35 Ku38 Ku42 Ku46 Ku51 Ku57 Ku63 Ku69 Ku75 Ku81 Ku87 Ku93 Ku95', 0);
/** From which move (or from whichever) into which. Two of them only the eye knows: 'low', the sword ready behind him, is how every blow ends; 'ease' is how he stands when nobody wants anything of him. */
export const BRIDGES: Readonly<Record<string, Bridge>> = {
  'low>ease': over('Wu3-19/2 Vu5-6 Su50-54', 2), 'run>ease': brakes, 'land>low': over('J62-96/2', 2), 'roll>low': over('O46-72/2', 2), 'hurt>low': over('T31-40', 2), 'floor>low': over('F88-96/2', 3), 'wake>low': over('F90-96/2', 4),
  'cut1>low': quick('E24-34', 'E35 E36-60/2'), 'cut2>low': quick('L14-26/6 L27-34', 'L35-38 L42-60/6'), 'cut3>low': over('C83-88', 2), 'cut4>low': over('G54-70/2', 2), 'slam>low': over('G54-70/2', 3), 'dash>low': over('Rc58-60/2 Rc63-65 Rc67-72', 2), 'crash>low': over('A79-97', 2),
  'guard>low': lowers, 'hold>low': lowers, 'block>low': lowers, 'block>hold': over('U57-67/2', 2),
  'quick1>low': over('Ho93-97/2', 2), 'quick2>low': over('Sa37-40 Ho93-97/2', 2), 'quick3>low': over('Sa47-45 Sa43 Sa41 Ho93-97/2', 2), 'quick4>low': over('Sa86-89 Sa91-97/2', 2), 'stab>low': over('Sb79-90 Sb92-96/2', 2),
  'throw1>low': over('T38-40', 2), 'throw2>low': over('W70-96/2', 2), 'throw3>low': over('Qu71-76 B56-70/2', 2), 'graze>low': over('Qu71-76 B56-70/2', 2), 'recall>ease': over('Vu20-21 Su50-54', 3), 'flit>low': over('D92-97', 3), 'flit2>low': over('Rc58-60/2 Rc63-65 Rc67-72', 2), 'flit3>low': over('B44-70/3', 2), 'flitdown>low': over('J80-96/2', 2),
  'haul1>low': hauls, 'haul2>low': hauls, 'haul3>low': hauls, 'yank>low': over('Aa89-97/2', 2), 'quake>low': over('Ab89-97/2', 2),
  'reel>low': pulled, 'drag>low': pulled, 'alight>low': lands, 'touch>low': lands, 'howl>low': over('Ho89-97/2', 2), 'kindle>low': lowers, 'knell>low': over('L14-26/6 L27-38 L42-60/6', 2), 'hand>low': over('G54-70/2', 3),
  'weighs>ease': sinks, 'drives>ease': sinks, 'stay>ease': sinks, 'climb>ease': sinks, 'grasp>ease': gives, 'hark>ease': gives, 'pick>ease': gets, 'dig>ease': gets, 'catch>ease': gets,
  'ease>pick': bends, 'ease>drives': bends, 'ease>dig': bends, 'ease>climb': bends, 'ease>catch': bends, 'ease>grasp': lifts, 'ease>weighs': lifts, 'ease>stay': lifts, 'ease>hark': over('Vu17-18', 3),
  ...Object.fromEntries(['cut1', 'slam', 'guard', 'roll', 'crouch', 'toss', 'throw1', 'throw2', 'throw3', 'hail', 'quick1', 'kindle', 'howl', 'knell', 'hand', 'line', 'shade', 'haul1', 'yank', 'stab'].map(m => ['ease>' + m, dips])),
  '*>run': runs('Vu12-13'), 'ease>run': runs('Vu1-2'), 'walk>run': over('Vu11 Ku33 Ku35 Ku38 Ku42 Ku46 Ku51 Ku57 Ku63 Ku69 Ku75 Ku81 Ku87 Ku93 Ku95', 0), '*>walk': over('Wu5 Wu9 Wu12 Wu15 Wu18-24/2', 0), 'ease>walk': over('Vu7-8 Wu19-24', 0), '*>lays': over('Y9-13/2', 3), 'bare>wade': over('Ba9-18', 0), 'wade>bare': over('Ba39-49/2', 3),
};
/** Low, the sword ready behind him: so he waits for a moment after every blow. */
export const LOW: Move = { loop: true, steps: round('I1-95/2', 5) };
/** So long he keeps it ready while somebody is near who wants something of him, and so long if nobody is, in ticks. */
const READY = 44, ALONE = 4;
/** What the rules call it when he does nothing. */
const RESTS = new Set(['idle', 'smoulder', 'lower']);
/** Whoever stops in the middle of a step ends it first: with one foot under him or with the other, whichever is nearer. */
export const HALTS: readonly Bridge[] = Array.from({ length: 32 }, (_, i) => { const to = [9, 25, 41].find(p => p >= i - 3)!, l = Array.from({ length: Math.max(0, to - i) }, (_, k) => 'Wu' + (25 + (i + k + 1) % 32)); return { each: 2, l: [...l, ...cels(to === 25 ? 'Vu22-23' : 'Vu9-10'), ...cels('Su50-54')] }; });
/** Into these he goes straight on: he is on his way already. */
const GOING = new Set(['roll>run', 'dash>run', 'roll>walk', 'run>walk', 'flit>run', 'flit>walk', 'flit2>run', 'flit3>run', 'flitdown>run']);
const between = (was: string, move: string): Bridge | null => GOING.has(was + '>' + move) ? null : BRIDGES[was + '>' + move] ?? BRIDGES['*>' + move] ?? null;

/** The drawings on the way from one to another, as far as somebody has drawn them. The way back is the same way. */
export function way(drawn: Drawn, from: string, to: string): string[] {
  const on = PARTS.map(n => `${from}>${to}.${n}`).filter(n => n in drawn); return on.length ? on : PARTS.map(n => `${to}>${from}.${n}`).filter(n => n in drawn).reverse();
}
/** So long it takes to breathe in and out again, in ticks. The bigger, the slower; and whoever has been struck pants. */
export const breathes = (high: number, struck: boolean): number => Math.round((46 + high / 5) * (struck ? .7 : 1));
/** A drawing that is held for so long is held. In a shorter one he draws himself together, up to the moment he goes on. */
const HOLDS = 40;
/** And a blow that goes on for so long is no blow but a stream of fire, or a leap. */
const LASTS = 24;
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
interface Seen { move: string; step: number; pic: string; from: string; was: string; over: Bridge | null; since: number; at: number; ago: number; seen: number; /** The drawing that is held, since when, and when somebody last looked. */ held?: string; kept?: number; looked?: number }

export class Flow {
  private readonly last = new WeakMap<Actor, Seen>(); private now = 0; /** Whether somebody is near who wants something of him. */ tense = false;
  private readonly ways = new Map<string, readonly string[]>(); private all: Ways = {}; private art = '';
  /** 0: on its way. */
  private readonly sheets = new Map<Who, ImageBitmap | 0>();
  readonly sway: Sway;
  constructor(private drawn: (who: Who) => Record<string, Frame>, leaf: (who: string, f: Frame) => CanvasImageSource = () => null!) { this.sway = new Sway(who => drawn(who as Who), leaf); }

  /** The game never waits for any of this: until somebody's second sheet is there, one drawing of theirs follows the other. */
  async open(art: string) { this.art = art; void this.sway.open(art).catch(() => 0); try { this.all = await (await fetch(art + 'flow.json')).json() as Ways; } catch { /* then everybody moves as they are drawn */ } }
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
  /** He, when he does nothing: after a blow he keeps his sword ready for a moment, then he straightens up, and there he stands and breathes. */
  private rest(a: Actor, d: Move, l: Seen): string {
    const turns = (to: string, over: Bridge | null) => { l.was = l.move; l.move = to; l.over = over; l.since = l.seen = this.now; };
    if (l.move !== 'low' && l.move !== 'ease') { const was = l.move, low = was + '>low' in BRIDGES; turns(low ? 'low' : 'ease', was === 'walk' ? HALTS[l.step % 32] : was === 'run' && this.now - l.since < 16 ? checks : between(was, low ? 'low' : 'ease')); }
    if (a.freeze > 0) l.since += this.now - l.seen; l.seen = this.now; let t = this.now - l.since;
    if (l.over) { const i = Math.floor(t / l.over.each); if (i < l.over.l.length) return l.pic = l.over.l[i]; l.over = null; l.since = this.now; t = 0; }
    if (l.move === 'low' && t >= (this.tense ? READY : ALONE)) { turns('ease', BRIDGES['low>ease']); return l.pic = l.over!.l[0]; }
    const m = l.move === 'low' ? LOW : d; return l.pic = m.steps[at(m, t)[0]].pic;
  }
  /** The drawing of this moment. */
  pic(a: Actor, d: Move): string { const pic = this.shown(a, d); return a.who === 'hero' ? pic : this.alive(a, d, pic); }
  /** Nobody stands stock-still. Only a blow that lands does, unless it goes on and on, and the dead: for them no ways are known. */
  private alive(a: Actor, d: Move, pic: string): string {
    const l = this.last.get(a)!, s = d.steps[a.step]; if (l.held !== pic) { l.held = pic; l.kept = l.looked = this.now; } if (a.freeze > 0) l.kept! += this.now - l.looked!; l.looked = this.now;
    const t = this.now - l.kept!; if (t < 2 || !this.sway.has(a.who, pic)) return pic;
    let all = t + s.ticks - a.t; for (let i = a.step + 1; d.steps[i]?.pic === pic; i++) all += d.steps[i].ticks; if (s.hit && all < LASTS) return pic;
    const turn = d.loop || a.still || all >= HOLDS ? t / breathes(this.drawn(a.who)[pic][3], SNAPS.test(a.move)) % 1 : Math.min(1, t / Math.max(8, all - 2)) ** .8 / 2; return this.sway.name(a.who, pic, Math.floor(turn * PHASES));
  }
  private shown(a: Actor, d: Move): string {
    let move = a.move, step = a.step, t = a.t; if (a.paused) { ({ move, step, t } = a.paused); d = MOVES[a.who][move]; } const halt = d.stride && a.still ? MOVES[a.who].stand ?? MOVES[a.who].idle : null; if (halt) { d = halt; move = 'halt'; [step, t] = at(halt, a.still! - 1); } // whoever has stopped in the middle of a walk stands there
    const s = d.steps[step]; let l = this.last.get(a);
    if (a.who === 'hero' && RESTS.has(move)) { if (!l) { this.need(a.who); this.last.set(a, l = { move: 'ease', step, pic: s.pic, from: s.pic, was: 'ease', over: null, since: this.now, at: 0, ago: 0, seen: this.now }); } return this.rest(a, d, l); }
    if (!l) { this.need(a.who); this.last.set(a, l = { move, step, pic: s.pic, from: s.pic, was: move, over: null, since: 0, at: 0, ago: 0, seen: 0 }); } else if (l.move !== move || l.step !== step) { if (l.move !== move) { l.over = a.who === 'hero' && !(move === 'run' && l.over === brakes && this.now - l.since < 14) ? between(l.move, move) : null; l.since = l.seen = this.now; l.at = step; l.ago = 0; } l.from = l.pic; l.was = l.move; l.move = move; l.step = step; l.pic = s.pic; }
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
