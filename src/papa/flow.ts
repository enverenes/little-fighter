// What the eye sees between two drawings. The rules know nothing of it: a blow lands when it always did, with the drawing that lands it.
import { cels, round } from './cels';
import { FINE } from './ink';
import { RISES, type Ride } from './mount';
import { MOVES, type Move, type Step, type Who } from './moves';
import { PHASES, Sway } from './sway';
import { TIMES, type Feat } from './ulti';
import type { Frame, Spot } from './view';
import type { Actor } from './world';

/** How far a drawing on the way has come, in hundredths. Not every way has all of them: the longer it is and the slower somebody goes it, the more were drawn. */
export const PARTS = [12, 25, 37, 50, 62, 75, 87] as const;
/** The great one in the sea moves so slowly that her ways may have twice as many. */
export const FINER = [10, 12, 18, 25, 31, 37, 43, 50, 56, 62, 68, 75, 81, 87, 93] as const;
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
  'low>ease': over('Wu3-19/2 Vu5-6 Su50-54', 2), 'run>ease': brakes, 'land>low': over('J62-96/2', 2), 'pull>low': over('F94 F96', 2), 'scales>low': over('F94 F96', 2), 'scales1>low': over('F94 F96', 2), 'scales2>low': over('F94 F96', 2), 'treads>scythe': over('Ya15 Ya17', 2), 'scythe>treads': over('Ya18-14', 2), 'roll>low': over('O66-72/2', 2), 'hurt>low': over('T31-40', 2), 'floor>low': over('F88-96/2', 3), 'wake>low': over('F90-96/2', 4),
  'cut1>low': quick('E24-34', 'E35 E36-60/2'), 'cut2>low': quick('L14-26/6 L27-34', 'L35-38 L42-60/6'), 'cut3>low': over('C83-88', 2), 'cut6>low': over('Xd17-18', 2), 'cut4>low': over('G54-70/2', 2), 'slam>low': over('G54-70/2', 3), 'dash>low': over('Rc58-60/2 Rc63-65 Rc67-72', 2), 'crash>low': quick('L14-26/6 L27-34', 'L35-38 L42-60/6'),
  'guard>low': lowers, 'hold>low': lowers, 'block>low': lowers, 'block>hold': over('U57-67/2', 2),
  'quick1>low': over('Ho93-97/2', 2), 'quick2>low': over('Sa37-40 Ho93-97/2', 2), 'quick3>low': over('Sa47-45 Sa43 Sa41 Ho93-97/2', 2), 'quick4>low': over('Sa86-89 Sa91-97/2', 2), 'stab>low': over('Sb79-90 Sb92-96/2', 2),
  'throw1>low': over('T38-40', 2), 'throw2>low': over('W70-96/2', 2), 'throw3>low': over('Qu71-76 B56-70/2', 2), 'graze>low': over('Qu71-76 B56-70/2', 2), 'recall>ease': over('Vu20-21 Su50-54', 3), 'flit>low': over('D92-97', 3), 'flit2>low': over('Rc58-60/2 Rc63-65 Rc67-72', 2), 'flit3>low': over('B44-70/3', 2), 'flitdown>low': over('J80-96/2', 2),
  'haul1>low': hauls, 'haul2>low': hauls, 'haul3>low': hauls, 'haul6>low': over('Aa89-97/2', 2), 'quake>low': over('Ab89-97/2', 2),
  'reel>low': pulled, 'drag>low': pulled, 'alight>low': lands, 'touch>low': lands, 'howl>low': over('Ho89-97/2', 2), 'kindle>low': lowers, 'knell>low': over('L14-26/6 L27-38 L42-60/6', 2), 'lent1>low': lowers, 'lent2>low': over('L14-26/6 L27-38 L42-60/6', 2), 'lent3>low': over('Ho89-97/2', 2), 'hand>low': over('G54-70/2', 3),
  'weighs>ease': sinks, 'drives>ease': sinks, 'stay>ease': sinks, 'climb>ease': sinks, 'grasp>ease': gives, 'hark>ease': gives, 'pick>ease': gets, 'dig>ease': gets, 'catch>ease': gets,
  'ease>pick': bends, 'ease>drives': bends, 'ease>dig': bends, 'ease>climb': bends, 'ease>catch': bends, 'ease>grasp': lifts, 'ease>weighs': lifts, 'ease>stay': lifts, 'ease>hark': over('Vu17-18', 3),
  ...Object.fromEntries(['cut1', 'slam', 'guard', 'roll', 'crouch', 'toss', 'throw1', 'throw2', 'throw3', 'hail', 'quick1', 'kindle', 'howl', 'knell', 'lent1', 'lent2', 'lent3', 'hand', 'line', 'shade', 'haul1', 'haul6', 'haul7', 'stab'].map(m => ['ease>' + m, dips])),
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

/** The drawings on the way from one to another, as far as somebody has drawn them, each with how far it has come (0 to 1). The way back is the same way. */
export type Way = readonly (readonly [number, string])[];
export function way(drawn: Drawn, from: string, to: string, parts: readonly number[] = PARTS): Way {
  const on = (a: string, b: string) => parts.map(n => [n / 100, `${a}>${b}.${n}`] as const).filter(([, n]) => n in drawn), there = on(from, to); return there.length ? there : on(to, from).reverse().map(([n, pic]) => [1 - n, pic] as const);
}
/** Some ways lead by other drawings, because nobody gets there straight: the bell swings through between his legs before it is behind him, and whoever puts his shovel away takes it down first. The way back is the same. Whoever was filmed on their way goes as in the film. */
export const VIAS: Partial<Record<Who, Readonly<Record<string, string>>>> = {
  giant: { 'b20>gw5': 'b36 b36b', 'b20>gw13': 'b36 b36b', 'b11>b12': 'b211', 'b43>bu1': 'b20' },
  mender: { 'nb8>nc0': 'na9', 'nc0>nb3': 'na9' },
  sevrin: { 'sc0>sa6': 'sb0' },
  morrow: { 'ob5>oc0': 'ob11', 'oc0>oc4': 'ob10' },
  yoke: { 'qb5>qb1': 'qw1', 'qd4>qb0': 'qd0' },
  stoker: { 'fa11>fb0': 'fa5', 'fb0>fa6': 'fa5', 'fb0>fb8': 'fb6' },
  veyra: { 'yb9>yc0': 'ya6', 'yb5>yc0': 'yc3', 'yc0>yb2': 'yb1', 'yc9>yc0': 'yc7', 'yc0>yc8': 'yc7' },
  collector: { 'xe7>xe3': 'xe2', 'xe0>xe2': 'xe3', 'xe9>xe0': 'xe3', 'xf9>xe0': 'xe9 xe3', 'xf9>xe3': 'xe9', 'xe0>xf1': 'xf0', 'xf6>xe3': 'xe2', 'xe5>xe0': 'xe3' },
  angler: { 'xd0>xd4': 'xd7', 'xd5b>xd0': 'xd7', 'xd0>xd4b': 'xd7', 'xd0>xd5': 'xd7', 'xd10>xd0': 'xd11' },
};
/** So long it takes to breathe in and out again, in ticks. The bigger, the slower; and whoever has been struck pants. */
export const breathes = (high: number, struck: boolean): number => Math.round((46 + high / 5) * (struck ? .7 : 1));
/** Moves in which somebody only stands there and breathes. */
const CALM = /^(idle|stand|pant)$/;
/** A drawing that is held for so long is held. In a shorter one he draws himself together, up to the moment he goes on. */
const HOLDS = 40, SWIMS = 24;
/** Whoever lies there shorter than that, but at least so long, heaves once, as deep as there is time for: before he goes on the breath is out again. */
const GASPS = 12;
/** And a blow that goes on for so long is no blow but a stream of fire, or a leap. */
const LASTS = 24;
/** How somebody stands when nothing happens: every way in and out of a move begins or ends there. */
export function stands(who: Who): string { const m = MOVES[who], s = m.idle ?? m.stand ?? m.walk; return s ? s.steps[0].pic : ''; }

/** From one drawing of somebody's walk to the next one with both feet under them, whichever is nearer: with both of them, or nothing if it is no drawing of their walk. */
function treads(who: Who, pic: string): string[] {
  const w = MOVES[who].walk, all = w?.steps.map(s => s.pic) ?? [], n = all.length, i = all.indexOf(pic); if (i < 0 || !w?.rest) return []; const l = w.rest.flatMap(r => [(r - i + n) % n, (r - i + n) % n - n]).sort((a, b) => Math.abs(a) - Math.abs(b) || b - a), go = l[0]; return Array.from({ length: Math.abs(go) + 1 }, (_, k) => all[(i + Math.sign(go) * k + n) % n]);
}

/** Whether somebody is on his feet there, so that the way in or out leads by how he stands. Whoever kneels, sits or hauls on a chain doesn't get up in between. */
const upright = (who: Who, move: string): boolean => { if (move === 'halt') return true; const m = MOVES[who], pic = m[move]?.loop ? m[move].steps[0].pic : ''; return !!pic && (pic === stands(who) || pic === m.walk?.steps[0].pic || pic === m.run?.steps[0].pic); };

/** A blow that lands is seen for so long as it is drawn, in ticks; then whoever struck it goes on. */
export const LANDS = 6;
/** And a drawing on the way is seen for so long at most. Whoever has more time than that waits first, and breathes, and sets out later. */
const SLOW = 6;
/** Whoever is down already and is struck again gives way along the way they came, so far of it, and has come back after so many ticks. */
const REELS = /^(hurt|stuck|gasp|kneel|held)$/, GIVES = .7, COMES = 14;
/** Whoever lies there gets up in one go, evenly, through everything that still comes until they stand: `list` holds every drawing of it with the two it lies between, `begin` is when the first of them is seen, counted from when they lay down in step `from`. None is seen for longer than `UPS` ticks. A blow throws them back by so many, and somebody who comes down on them by one every `DOWNS` ticks. */
interface Up { from: number; begin: number; each: number; list: readonly (readonly [pic: string, from: string, to: string, far: number])[] }
const FALLEN = /^(hurt|stuck|gasp|crash)$/, UPS = 3.5, THROWN = 3, DOWNS = 2;
/** What a full bar lets loose stops them for so long in the first moment of it, before they go down. And the great shadow slows them by so much. */
const STOPS = 5, SLOWS = 2 / 3;
/** While he gathers it, and between the blows of the great shadow, time runs out for them: within so many ticks it is as slow as this or slower, so that what is left before their blow lasts as long as he needs. Afterwards the rules catch up with the picture, which waits for them at half speed. */
const CRAWLS = 1 / 4, FADES = 12;
/** So many ticks further on in what they do, but never into a blow that hasn't landed, nor past the end. */
function later(d: Move, step: number, t: number, by: number): [number, number] {
  for (t += by; t >= d.steps[step].ticks; step = (step + 1) % d.steps.length) { const next = d.steps[step + 1] ?? (d.loop ? d.steps[0] : null); if (!next || strikes(next)) return [step, d.steps[step].ticks - 1]; t -= d.steps[step].ticks; } return [step, t];
}
/** So many ticks they have until something comes down, or until the end. And whether by then they only draw themselves together: that part goes by as fast as ever, or he would stand there after all. */
function room(d: Move, step: number, t: number): [number, boolean] { let n = -t; for (let i = 0; i < d.steps.length; i++) { const k = (step + i) % d.steps.length, next = d.steps[k + 1] ?? (d.loop ? d.steps[0] : null); n += d.steps[k].ticks; if (!next || strikes(next)) return [n - 1, !!next && !i]; } return [999, false]; }
/** Whoever is to strike lets go so long before it lands, at the earliest: until then they draw themselves together. */
const LETS = 18;
/** Whether something comes down there: a blow, a tail on the water, a bell that is struck, knees on stone, a cry that breaks out. The ground shakes under it, and the way there begins slowly and ends all at once. */
const strikes = (s: Step): boolean => !!s.hit || (s.shake ?? 0) >= 4;
/** A drawing seen no longer than this right before the blow is already part of the fall. */
const FALLS = 5;
/** After a blow, or when they come to themselves again, they go back to how they stand. After anything else nobody knows what they will do next, so they stay as they are. */
const homes = (move: string, d: Move): boolean => move === 'hurt' || d.steps.some(s => s.hit);
/** However fast it comes down in the end, even the last of its drawings is seen for more than a tick, or nobody would have drawn them for anybody. */
const SHOWS = .6;
/** And a long fall is let go of so much earlier: more than two ticks for every drawing, up to so many. */
const LONGEST = 26;
/** Everything they fall through before a blow: from the pose they held last (`from`) by each drawing that is only passed, down to the one that strikes, `rest` ticks after that step is over. */
interface Fall { from: number; rest: number; list: readonly (readonly [pic: string, from: string, to: string, far: number])[] }
/** How far along a way: slowly at first when a blow is to follow, or as fast at the end as at the start. */
const eases = (u: number, ticks: number, blow: boolean, drawn = 0): number => blow ? u ** Math.min(Math.max(1.6, Math.min(3, 1.3 + ticks / 14)), Math.max(1.3, SHOWS * ticks / (drawn + 1))) : u, SLOWLY = 1.3 + LETS / 14;

/** What only a film could give lies on the second sheet too, and whoever has none of it moves as they did before. `a=n`: one breath of somebody who stands or lies there like that, drawing after drawing, and then from the start again. `a!k.n`: struck there, they take the blow and come back; there are several of these, `a!0.n` is for whatever falls on them from above, and `a!9.n` for as long as he stands on them with his blade in them. `a/n`: there they turn round, seen from the side they turn to. So long each of them is seen, in ticks. */
const EACH = 3, TURNS = 2;
/** His blows that come down on somebody. */
export const ABOVE = /^(dive|plunge|crash|stab|quake)$/;
/** A way with so many drawings comes out of a film: each of them is worth seeing. */
const FILMED = 5;
/** The key drawing that is nearest to any other one. */
export const nearest = (pic: string): string => { const own = /^(\w+)[=!/]/.exec(pic); if (own) return own[1]; const [from, to, n] = pic.split(/[>.]/); return n === undefined ? pic : +n >= 50 ? to : from; };

/** Which drawing of a loop it is after so many ticks, and for how long already. */
function at(m: Move, t: number): [number, number] { let k = t % m.steps.reduce((n, s) => n + s.ticks, 0), i = 0; while (k >= m.steps[i].ticks) k -= m.steps[i++].ticks; return [i, k]; }

/** Where on their second sheet everybody's ways are. */
type Ways = Partial<Record<Who, Record<string, Spot>>>;
/** So many pixels of second sheets stay open at once. Whoever has not been around for longest gives theirs back. */
const OPEN = 14e6, LONG = 600;
/** So many drawings off them are kept as large as all others are. */
const KEPT = 40;

/** What was last to be seen of somebody. `over`: the bridge he is on, since when, and on which step it began; `ago`: so many steps later than the rules his loop has begun. */
interface Seen { move: string; step: number; pic: string; from: string; was: string; over: Bridge | null; since: number; at: number; ago: number; seen: number; /** Everybody but him: the drawing they set out for, how far they have come from `pic`, and how far they were already on the way in when this step began. */ to: string; far: number; got: number; /** By this drawing they come in: their own, or how they stand. */ via: string; /** So many steps of what they do are not theirs to show, because they come from somewhere else: until then they go straight to the drawing of that step. */ joins: number; /** How brightly they shone last, when they were struck, and which of the films of that is shown (-1: none). */ flash: number; blow: number; kind?: number; /** With that blow began what they do now. */ opens?: boolean; /** Since when something great has them in its grip. */ grip?: number; /** So many ticks before their blow lands they let go. */ drop?: number; /** So many ticks they have breathed on while the rules stood still, and when that was last counted. */ ahead?: number; eyed?: number; /** How far the rules were then. */ clock?: number; /** How far they have got up, and since when they go down again because he comes down on them. */ up?: number; falls?: number; /** Where they looked last, when they turned round, and how much later than the rules what they do now begins because of it. */ face?: number; turned?: number; late?: number; /** How long this step had lasted when somebody last looked. */ t?: number; /** Everybody but him: the drawing that was really seen last. */ shown?: string; /** The drawing that is held, since when, and when somebody last looked. */ held?: string; kept?: number; looked?: number }

export class Flow {
  private readonly last = new WeakMap<Actor, Seen>(); private now = 0; /** Whether somebody is near who wants something of him. */ tense = false;
  /** Whether his blow comes down from above. */ above = false;
  /** Onto whom he is leaping, or in whom he has his blade (mount.ts). The rules hold them still all that time. */ ride: Ride | null = null;
  /** What a full bar has let loose (ulti.ts). It holds the whole street, but whoever is struck by it isn't made of stone: they go on breaking down by the clock of the picture. */ great: Feat | null = null;
  private get grips(): boolean { const g = this.great; return !!g && g.kind !== 'shade' && g.t < TIMES[g.kind].free; }
  /** While he only gathers it nobody may do anything, but they go on breathing. */
  private get gathers(): boolean { const g = this.great; return !!g && g.t < (g.kind === 'hand' ? TIMES.hand.up : g.kind === 'line' ? TIMES.line.cut : TIMES.shade.free); }
  private readonly ways = new Map<string, Way>(); private readonly counts = new Map<string, number>(); private readonly calms = new Map<Move, Move>(); private all: Ways = {}; private art = '';
  /** 0: on its way. */
  private readonly sheets = new Map<Who, ImageBitmap | 0>(); /** When somebody was last looked at. */ private readonly eyed = new Map<Who, number>();
  readonly sway: Sway;
  constructor(private drawn: (who: Who) => Record<string, Frame>, leaf: (who: string, f: Frame) => CanvasImageSource = () => null!) { this.sway = new Sway(who => drawn(who as Who), leaf); }

  /** The game never waits for any of this: until somebody's second sheet is there, one drawing of theirs follows the other. */
  async open(art: string) { this.art = art; void this.sway.open(art).catch(() => 0); try { this.all = await (await fetch(art + 'flow.json')).json() as Ways; } catch { /* then everybody moves as they are drawn */ } }
  sheet(who: Who): ImageBitmap { return this.sheets.get(who) as ImageBitmap; }
  /** Where a drawing lies on the second sheet of somebody. One pixel is kept there for every dot: these sheets are large. */
  private readonly lies = new WeakMap<Frame, readonly [who: Who, x: number, y: number]>(); private readonly made = new Map<Frame, HTMLCanvasElement>();
  /** A drawing off a second sheet, on a sheet of its own and as large as all others. */
  draw(f: Frame): HTMLCanvasElement {
    const old = this.made.get(f); if (old) { this.made.delete(f); this.made.set(f, old); return old; } const [who, x, y] = this.lies.get(f)!, all = this.sheets.get(who), c = document.createElement('canvas'), w = f[2], h = f[3]; c.width = w; c.height = h;
    const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; if (all) g.drawImage(all, x, y, w / FINE, h / FINE, 0, 0, w, h); if (this.made.size >= KEPT) this.made.delete(this.made.keys().next().value!); this.made.set(f, c); return c;
  }
  /** Whoever is looked at needs their second sheet, however late the list of all of them came, and keeps it for as long as they are there. */
  need(who: Who) {
    this.eyed.set(who, this.now); if (this.sheets.has(who)) return; const ways = this.all[who]; if (!ways) return; this.sheets.set(who, 0);
    void fetch(`${this.art}flow-${who}.webp`).then(r => r.blob()).then(b => createImageBitmap(b)).then(im => {
      let open = im.width * im.height; for (const s of this.sheets.values()) if (s) open += s.width * s.height; for (const [w] of [...this.eyed].sort((a, b) => a[1] - b[1])) { const s = this.sheets.get(w); if (open <= OPEN || this.now - this.eyed.get(w)! < LONG) break; if (s) { open -= s.width * s.height; this.close(w, s); } }
      const f = this.drawn(who); for (const n in ways) { const [x, y, w, h, ax, ay] = ways[n], own: Frame = [0, 0, w, h, ax, ay, 1]; f[n] = own; this.lies.set(own, [who, x / FINE, y / FINE]); } this.sheets.set(who, im); this.forgets();
    }).catch(() => void setTimeout(() => this.sheets.delete(who), 4000));
  }
  private close(who: Who, sheet: ImageBitmap) { const f = this.drawn(who); for (const n in this.all[who]) delete f[n]; this.sheets.delete(who); this.forgets(); sheet.close(); }
  private forgets() { this.ways.clear(); this.counts.clear(); this.ups.clear(); this.falls.clear(); }
  /** How many drawings there are of what somebody does there, beginning with the first. On the way from one drawing to another nobody was filmed. */
  private many(who: Who, of: string): number { const key = who + '|' + of; let n = this.counts.get(key); if (n === undefined) { const f = this.drawn(who); n = 0; if (!of.includes('>')) while (of + (n + 1) in f) n++; this.counts.set(key, n); } return n; }
  /** Struck there, which of the films of it is to be seen: never the same one twice in a row, and one of its own for whatever comes from above. */
  private takes(who: Who, pic: string, last = 0): number { const has = (k: number) => this.many(who, `${pic}!${k}.`) > 0; if (this.above && has(0)) return 0; let n = 0; while (has(n + 1)) n++; return n ? Math.max(0, last) % n + 1 : has(0) ? 0 : -1; }
  /** Struck there, the drawing of this moment, or none any more. */
  private flinches(who: Who, pic: string, l: Seen): string | null { const of = `${pic}!${l.kind ?? -1}.`, i = Math.floor((this.now - l.blow) / EACH); return i < this.many(who, of) ? of + (i + 1) : null; }

  /** With a blade in them from above: the drawing so many ticks after it went deeper. They throw themselves about under it, and then they breathe. Nothing if nobody was ever filmed like that. */
  writhes(who: Who, pic: string, t: number): string | null {
    const of = `${pic}!9.`, n = this.many(who, of), i = Math.floor(t / EACH) - n; if (!n) return null; if (i < 0) return of + (i + n + 1);
    const k = Math.floor(i / 2) % (this.many(who, pic + '=') + 1); return k ? `${pic}=${k}` : pic;
  }

  /** Whether every bit of the way from one drawing to another has really been drawn. */
  filmed(who: Who, from: string, to: string): boolean { return way(this.drawn(who), from, to).length >= FILMED; }
  private way(who: Who, from: string, to: string): Way {
    const key = who + '|' + from + '|' + to; let w = this.ways.get(key); if (!w) this.ways.set(key, w = from === to ? [] : this.by(who, from, to)); return w;
  }
  /** The drawings one leads by, with both of them: straight on, or by a third one. Nothing if nobody has drawn a way. */
  private leads(who: Who, from: string, to: string): string[] {
    const n = way(this.drawn(who), from, to).length, there = VIAS[who]?.[from + '>' + to], back = VIAS[who]?.[to + '>' + from]; if (n >= FILMED) return [from, to]; return there ? [from, ...there.split(' '), to] : back ? [from, ...back.split(' ').reverse(), to] : n ? [from, to] : [];
  }
  /** Out of the middle of a walk the foot comes down first, and only then somebody strikes: straight away, or by how they stand. */
  private halts(who: Who, from: string, to: string): string[] {
    const l = treads(who, from); if (!l.length || treads(who, to).length) return []; // one step of a walk after the other leads nowhere else
    const foot = l[l.length - 1], rest = stands(who), on = this.leads(who, foot, to); if (on.length) return [...l, ...on.slice(1)];
    const a = this.leads(who, foot, rest), b = this.leads(who, rest, to); return b.length ? [...l, ...a.length ? a.slice(1) : [rest], ...b.slice(1)] : [];
  }
  /** A way, by all the drawings it leads by. */
  private by(who: Who, from: string, to: string): Way {
    const drawn = this.drawn(who), straight = this.leads(who, from, to), l = straight.length ? straight : this.halts(who, from, to), n = l.length - 1; if (n < 2) return n < 1 ? [] : way(drawn, from, to);
    return l.slice(1).flatMap((pic, i) => [...way(drawn, l[i], pic).map(([p, name]) => [(i + p) / n, name] as const), ...i < n - 1 ? [[(i + 1) / n, pic] as const] : []]);
  }
  private readonly ups = new Map<string, Up | null>();
  /** Where somebody lies, and how they get up again. Nothing for whoever only wavers, or has something to do there first. */
  private up(who: Who, move: string, d: Move): Up | null {
    if (d.loop || !FALLEN.test(move)) return null; const key = who + '|' + move, old = this.ups.get(key); if (old !== undefined) return old;
    const s = d.steps, from = s.reduce((k, q, i) => q.ticks > s[k].ticks ? i : k, 0), after = s.slice(from + 1), lies = s[from], list: [string, string, string, number][] = []; let up: Up | null = null;
    if (lies.ticks >= LASTS && after.length && !after.some(q => q.hit || q.pic === lies.pic)) {
      const by = after.map(q => q.pic), n = by.length; if (homes(move, d) && by[n - 1] !== stands(who)) by.push(stands(who)); let was = lies.pic;
      for (const [i, pic] of by.entries()) { for (const [far, name] of this.way(who, was, pic)) list.push([name, was, pic, far]); if (i < n) list.push([pic, pic, pic, 0]); was = pic; }
      const all = s.slice(from).reduce((k, q) => k + q.ticks, 0), begin = Math.min(lies.ticks - 1, Math.max(lies.ticks - RISES, Math.round(lies.ticks / 2), Math.round(all - list.length * UPS))); if (list.length > n) up = { from, begin, each: (all - begin) / list.length, list };
    }
    this.ups.set(key, up); return up;
  }
  private readonly falls = new Map<string, readonly (readonly [pic: string, from: string, to: string, far: number])[]>();
  /** Every drawing from the first moment of it until they lie there. */
  private down(who: Who, move: string, d: Move, until: number) {
    const key = who + '|' + move; let l = this.falls.get(key); if (!l) this.falls.set(key, l = d.steps.slice(1, until + 1).flatMap(({ pic }, i) => { const was = d.steps[i].pic; return [...this.way(who, was, pic).map(([far, name]) => [name, was, pic, far] as const), ...i < until - 1 ? [[pic, pic, pic, 0] as const] : []]; })); return l;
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
  pic(a: Actor, d: Move): string { this.need(a.who); if (a.who === 'hero') return this.shown(a, d); this.looks(a); const pic = this.shown(a, d); return this.round(a, d) ?? this.alive(a, d, pic); }
  /** Whoever looks the other way now has turned round, if anybody has drawn it. */
  private looks(a: Actor) { const l = this.last.get(a); if (!l) return; if (l.face && l.face !== a.face && !SNAPS.test(a.move)) l.turned = this.now; l.face = a.face; }
  /** Whoever is in the middle of something when time runs out for them. */
  private crawls(a: Actor): boolean { const g = this.great; return this.gathers || !!g && g.kind === 'shade' && g.t < TIMES.shade.blows[2] && a.freeze > 0; }
  private pace(g: Feat, [all, draws]: [number, boolean], had: number): number {
    const left = all - had, lasts = Math.max(1, (g.kind === 'hand' ? TIMES.hand.up : g.kind === 'line' ? TIMES.line.cut : TIMES.shade.blows[2]) - g.t); if (!draws) return Math.max(0, Math.min(CRAWLS, left / lasts), Math.min(1 - g.t / FADES, left / FADES / 2));
    if (left > LETS) return 1; const u = Math.max(0, 1 - left / LETS), p = u ** SLOWLY; return (Math.min(1, p + (1 - p) / lasts) ** (1 / SLOWLY) - u) * LETS; // a blow begins slowly: every drawing of it is seen for as long as the others here
  }
  /** So many ticks of turning round are still to come. */
  private turning(who: Who, l: Seen): number { const all = this.many(who, stands(who) + '/') * TURNS; return l.turned === undefined ? 0 : Math.min(all, Math.max(0, all - (this.now - l.turned))); }
  /** The drawing in which they turn round: while they stand or walk, or before they begin with what they turned round for. */
  private round(a: Actor, d: Move): string | null {
    const l = this.last.get(a)!; if (l.turned === undefined) return null; if (a.freeze > 0) l.turned++; const left = this.turning(a.who, l); if (!left || !(l.late || upright(a.who, l.move))) { l.turned = undefined; return null; }
    const of = stands(a.who) + '/', n = this.many(a.who, of); return of + (n - Math.ceil(left / TURNS) + 1);
  }
  /** Nobody stands stock-still. Only a blow that lands does, unless it goes on and on, and the dead: for them no ways are known. */
  private alive(a: Actor, d: Move, pic: string): string {
    const l = this.last.get(a)!, s = d.steps[a.step]; if (l.held !== pic) { l.held = pic; l.kept = l.looked = this.now; } if (a.freeze > 0 && this.ride?.b !== a) l.kept! += this.now - l.looked!; l.looked = this.now;
    const t = this.now - l.kept!; if (t < 2) return pic; let all = t + s.ticks - a.t; for (let i = a.step + 1; d.steps[i]?.pic === pic; i++) all += d.steps[i].ticks; const up = this.up(a.who, a.move, d); if (up?.from === a.step) all = t + up.begin - a.t; if (s.hit && all < LASTS) return pic;
    const goes = d.loop || a.still || all >= (a.who === 'angler' ? SWIMS : HOLDS), long = goes ? Math.min(d.loop || a.still ? Infinity : all, breathes(this.drawn(a.who)[pic]?.[3] ?? 0, SNAPS.test(a.move)) * (a.move === 'pant' ? .55 : 1)) : 0, n = goes || all >= GASPS ? this.many(a.who, pic + '=') : 0; if (n) { const k = Math.floor(t / EACH), i = goes ? Math.floor(t / Math.max(EACH, long / (n + 1))) % (n + 1) : Math.max(0, Math.min(k, Math.floor(all / EACH) - 1 - k, (n + 1) >> 1)); return i ? `${pic}=${i}` : pic; }
    if (!this.sway.has(a.who, pic)) return pic; const turn = goes ? t / long % 1 : Math.min(1, t / Math.max(8, all - 2)) ** .8 / 2; return this.sway.name(a.who, pic, Math.floor(turn * PHASES));
  }
  /** A move in which nothing happens as one long breath. */
  private calm(d: Move, pic: string): Move { let m = this.calms.get(d); if (!m) this.calms.set(d, m = { loop: true, steps: [{ pic, ticks: d.steps.reduce((n, s) => n + s.ticks, 0) }] }); return m; }
  private shown(a: Actor, d: Move): string {
    let move = a.move, step = a.step, t = a.t; if (a.paused) { ({ move, step, t } = a.paused); d = MOVES[a.who][move]; } const halt = d.stride && a.still ? MOVES[a.who].stand ?? MOVES[a.who].idle : null; if (halt) { d = halt; move = 'halt'; [step, t] = at(halt, a.still! - 1); } // whoever has stopped in the middle of a walk stands there
    if (a.who !== 'hero' && (halt || CALM.test(move)) && d.steps.length > 1 && this.many(a.who, d.steps[0].pic + '=')) { for (let i = 0; i < step; i++) t += d.steps[i].ticks; step = 0; d = this.calm(d, d.steps[0].pic); } // there is a film of how they stand
    let l = this.last.get(a);
    if (l && a.who !== 'hero' && l.move === move) {
      const clock = d.steps.slice(0, step).reduce((n, q) => n + q.ticks, t), past = Math.min(6, this.now - (l.eyed ?? this.now)), went = clock - (l.clock ?? clock), had = l.ahead ?? 0; l.eyed = this.now; l.clock = clock;
      if (d.loop && !d.stride && CALM.test(move)) { if (this.gathers) l.ahead = had + past; if (l.ahead) [step, t] = at(d, clock + l.ahead); }
      else { l.ahead = this.crawls(a) ? had + past * this.pace(this.great!, room(d, step, t), had) : !t && l.step !== step && strikes(d.steps[step]) ? 0 : Math.max(0, had - Math.max(went, 0) / 2); if (l.ahead >= 1) [step, t] = later(d, step, t, Math.floor(l.ahead)); }
    }
    const s = d.steps[step];
    if (a.who === 'hero' && RESTS.has(move)) { if (!l) { this.last.set(a, l = { move: 'ease', step, pic: s.pic, from: s.pic, was: 'ease', over: null, since: this.now, at: 0, ago: 0, seen: this.now, to: '', far: 0, got: 0, via: s.pic, joins: 0, flash: 0, blow: -99 }); } return this.rest(a, d, l); }
    if (!l) { this.last.set(a, l = { move, step, pic: s.pic, from: s.pic, was: move, over: null, since: 0, at: 0, ago: 0, seen: 0, to: s.pic, far: 0, got: 0, via: s.pic, joins: 0, flash: 0, blow: -99 }); if (a.who !== 'hero') return l.shown = this.glides(a, d, step, t, l); }
    if (a.who !== 'hero') { if (l.move !== move || l.step !== step) this.turns(a.who, d, move, step, s.pic, l); return l.shown = this.glides(a, d, step, t, l); }
    if (l.move !== move || l.step !== step) { if (l.move !== move) { l.over = !(move === 'run' && l.over === brakes && this.now - l.since < 14) ? between(l.move, move) : null; l.since = l.seen = this.now; l.at = step; l.ago = 0; } l.from = l.pic; l.was = l.move; l.move = move; l.step = step; l.pic = s.pic; }
    return this.crosses(a, d, step, l) ?? (l.ago ? d.steps[(step - l.ago + d.steps.length) % d.steps.length].pic : s.pic);
  }
  /** Everybody but him, when their next step begins: where they are on the way to its drawing. Whoever was going there anyway goes on from where they are. */
  private turns(who: Who, d: Move, move: string, step: number, pic: string, l: Seen) {
    l.t = 0; const s = d.steps[step], left = step === 0 && l.move !== move && !s.hit && !SNAPS.test(move) && !upright(who, move) ? this.turning(who, l) : 0; l.late = s.ticks - left >= LANDS ? left : 0;
    if (l.joins > step && l.move === move && l.step < step) { l.step = step; return; }
    const on = l.far > 0 && l.to === pic, back = l.far > 0 && !on && l.pic === pic, rest = stands(who), has = (a: string, b: string) => this.way(who, a, b).length > 0, near = l.far > 0 ? nearest(l.shown!) : l.pic;
    l.got = on ? l.far : back ? 1 - l.far : 0; l.from = on ? l.pic : back ? l.to : near; l.via = pic;
    if (step === 0 && SNAPS.test(move)) l.from = pic; else if (l.from !== pic && l.move !== move && !has(l.from, pic)) { if (upright(who, l.move) && has(rest, pic)) l.from = rest; else if (upright(who, move) && has(l.from, rest)) l.via = rest; }
    if (l.move !== move) l.up = l.falls = l.ahead = undefined; if (!step) l.grip = undefined; l.joins = l.move === move ? 0 : move === 'halt' ? this.settles(who, d, step, l) : this.joins(who, move, step, l); l.was = l.move; l.move = move; l.step = step; l.pic = l.to = pic; l.far = 0;
  }
  /** Whoever stops with something heavy behind them needs longer than one breath to bring it to the front: until that step they are on their way, one drawing after the other. */
  private settles(who: Who, d: Move, step: number, l: Seen): number {
    const long = this.way(who, l.from, stands(who)).length; let n = 0, k = step; if (step || long < d.steps[0].ticks) return 0; while (k < d.steps.length && n <= long) n += d.steps[k++].ticks; return k;
  }
  /** Which step it is that somebody goes straight to. A walk begins a little before both feet are next to each other, for those who have something heavy to bring behind them first; and whoever has it behind them already doesn't bring it to the front once more to swing it. */
  private joins(who: Who, move: string, step: number, l: Seen): number {
    const d = MOVES[who][move], from = l.far >= .5 ? l.to : l.pic; if (!d) return 0; if (d.stride || d.rest) { const k = d.rest?.find(r => r > step) ?? 0; return step === d.first && this.way(who, stands(who), d.steps[k].pic).length ? (l.from = stands(who), k) : 0; }
    const t = step ? [] : treads(who, from), foot = t[t.length - 1]; if (!foot || this.leads(who, foot, d.steps[0].pic).length) return 0;
    for (let k = 1; k < 4 && d.steps[k] && !d.steps[k].hit; k++) if (this.leads(who, foot, d.steps[k].pic).length) { l.from = from; return k; } return 0;
  }
  /** Whoever is struck in passing bends over it a little and straightens up again (jolt.ts): the drawing so far along the way from how they stand, or none if nobody has drawn one. */
  readonly bends = (a: Actor, to: string, p: number): string | null => { const from = stands(a.who); if (this.many(a.who, from + '!1.')) return null; const pic = upright(a.who, a.move) ? this.spot(a.who, from, to, p) : from; return pic === from ? null : pic; };
  /** The drawing that is so far along the way from one to another. Each is seen for as long as the others: where one is missing, nobody waits for it. */
  spot(who: Who, from: string, to: string, p: number): string { const w = this.way(who, from, to), i = Math.floor(p * (w.length + 1) + 1e-6); return i > 0 && w.length ? w[Math.min(i, w.length) - 1][1] : from; }
  /** The fall they are in, or are about to begin, if every part of it is drawn. It is one movement: whatever is swung goes over the top and down to the ground faster and faster, and stops nowhere in between. */
  private fall(who: Who, d: Move, step: number): Fall | null {
    let to = step + 1, from = step; while (d.steps[to] && !strikes(d.steps[to]) && d.steps[to].ticks <= FALLS) to++; if (!d.steps[to] || !strikes(d.steps[to])) return null;
    while (from > 0 && d.steps[from].ticks <= FALLS && !strikes(d.steps[from]) && !d.steps[from - 1].hit) from--; if (to - from < 2) return null; const list: [string, string, string, number][] = []; let rest = 0;
    for (let k = from; k < to; k++) { const [a, b] = [d.steps[k].pic, d.steps[k + 1].pic], w = this.way(who, a, b); if (k > from) { rest += d.steps[k].ticks; list.push([a, a, b, 0]); } if (!w.length && a !== b) return null; for (const [far, pic] of w) list.push([pic, a, b, far]); }
    return d.steps[from].ticks + rest < 1.5 * (list.length + 1) ? null : { from, rest, list }; // too short for so many: then only the last part of it falls
  }
  /** The drawing of that fall, `left` ticks before it lands. */
  private drops(f: Fall, left: number, l: Seen, holds: string): string {
    const all = l.drop ?? LETS, i = left > all ? 0 : Math.floor(eases(1 - left / all, all, true, f.list.length) * (f.list.length + 1) + 1e-6); if (i < 1) return holds; const [pic, from, to, far] = f.list[Math.min(i, f.list.length) - 1]; l.pic = from; l.to = to; l.far = far; return pic;
  }
  /** Everybody but him. A drawing is a place they come by, not one where they stop: they are on the way to the next one all the time, slowly at first when a blow is to follow; and the blow lands with its own drawing, on its own tick. */
  private glides(a: Actor, d: Move, step: number, t: number, l: Seen): string {
    const who = a.who, s = d.steps[step], next = d.steps[step + 1] ?? (d.loop ? d.steps[0] : null), to = next ? next.pic : homes(l.move, d) ? stands(who) : s.pic, then = d.steps[step + 2], blow = !!next && !s.hit && (strikes(next) || !!then && next.ticks <= FALLS && strikes(then)), up = !!d.loop && upright(who, l.move), hurts = up ? stands(who) : d.loop && !this.many(who, s.pic + '!1.') ? d.steps[0].pic : s.pic; let ticks = s.ticks, at = t; l.far = 0; l.to = to; if (step === 0 && l.late) { at = Math.max(0, at - l.late); ticks -= l.late; }
    if (t < (l.t ?? 0) && d.loop) { l.from = l.via = s.pic; l.got = 0; } l.t = t; // a loop of one step begins again, but nobody comes in twice
    if (a.freeze > 0 && !this.grips) l.blow += (this.now - l.seen) * (this.great ? SLOWS : 1); l.seen = this.now; if (a.flash > 3 && a.flash > l.flash) { l.blow = this.now; l.opens = step === 0 && t < 2; l.kind = this.takes(who, hurts, l.kind); } l.flash = a.flash; if (up || d.loop && !REELS.test(l.move)) { const f = this.flinches(who, hurts, l); if (f) return f; }
    const rise = this.up(who, l.move, d), stage = (i: number) => { const [pic, from, on, far] = rise!.list[i]; l.pic = from; l.to = on; l.far = far; return pic; };
    if (this.ride?.b === a && !s.hit && this.ride.part !== 'off') { // while he is in the air they go on breaking down, and under his blade they are where they broke down to
      if (rise && l.up !== undefined) { const i = l.up - Math.floor((this.now - (l.falls ??= this.now)) / DOWNS); if (i >= 0) return stage(i); l.up = l.falls = undefined; l.from = l.via = l.pic = l.to = d.steps[rise.from].pic; l.got = 0; }
      const w = this.way(who, l.from, l.via).filter(([n]) => n > l.got + 1e-6), i = this.ride.part === 'up' ? Math.floor((t + this.ride.t) / (w.length < FILMED ? EACH : 2)) : w.length; if (i < w.length) return w[i][1]; l.from = l.via = s.pic; l.got = 0; return s.pic;
    }
    if (rise && step < rise.from && !s.hit && (l.grip !== undefined || this.grips)) { // between the fingers, or cut in the dark: down they go, and with every squeeze they throw themselves about
      const all = this.down(who, l.move, d, rise.from), lies = d.steps[rise.from].pic, t = this.now - (l.grip ??= this.now) - STOPS, i = Math.floor(t / 2); if (t < 0) return s.pic;
      if (i < all.length) { const [pic, from, on, far] = all[i]; l.pic = from; l.to = on; l.far = far; return pic; } l.pic = l.from = l.via = l.to = lies; l.got = 0; return this.writhes(who, lies, this.now - Math.max(l.blow, l.grip + STOPS + all.length * 2)) ?? lies;
    }
    if (l.joins > step) { const all = d.steps.slice(d.first ?? 0, l.joins), n = all.reduce((k, x) => k + x.ticks, 0), u = (all.slice(0, step - (d.first ?? 0)).reduce((k, x) => k + x.ticks, 0) + t) / n, w = this.way(who, l.from, l.to = l.move === 'halt' ? stands(who) : d.steps[l.joins].pic), i = Math.floor(u * (w.length + 1)); l.pic = l.from; if (i < 1) return l.from; const [far, pic] = w[Math.min(i, w.length) - 1]; l.far = far; return pic; }
    if (rise && step >= rise.from) {
      const u = d.steps.slice(rise.from, step).reduce((k, q) => k + q.ticks, 0) + t - rise.begin, i = Math.min(rise.list.length - 1, Math.floor(u / rise.each - (step > 0 && !l.opens ? THROWN * Math.max(0, 1 - (this.now - l.blow) / COMES) : 0))); l.up = u >= 0 && i >= 0 ? i : undefined; if (l.up !== undefined) return stage(i); if (step > rise.from || u >= 0) { l.pic = l.to = d.steps[rise.from].pic; return l.pic; }
    }
    const fall = s.hit || REELS.test(l.move) ? null : this.fall(who, d, step); if (fall && step > fall.from) return this.drops(fall, d.steps.slice(fall.from + 1, step + 1).reduce((n, q) => n - q.ticks, fall.rest) + ticks - at, l, s.pic);
    if (s.hit) { const lands = next?.hit ? Math.ceil(ticks / 2) : Math.min(ticks, LANDS); if (at < lands) return s.pic; at -= lands; ticks -= lands; } // this one has to be seen
    else { const w = l.got > 0 && strikes(s) ? [] : this.way(who, l.from, l.via).filter(([n]) => n > l.got + 1e-6), all = w.length && Math.min(ticks - 1, Math.max(w.length, Math.round(Math.min(w.length * 3, ticks * .55)))); if (at < all) { const [n, pic] = w[Math.floor((1 - (1 - at / all) ** (all < w.length * 1.4 ? 1 : 1.4)) * w.length)]; l.to = l.from; l.far = 1 - n; return pic; } at -= all; ticks -= all; } // whatever comes down is down when it is heard
    if (fall) { l.drop = Math.min(Math.max(LETS, Math.min(LONGEST, Math.round(2.2 * (fall.list.length + 1)))), ticks + fall.rest); return this.drops(fall, ticks - at + fall.rest, l, s.pic); }
    const w = this.way(who, s.pic, to), most = (w.length + 1) * (this.many(who, s.pic + '=') ? EACH : SLOW), waits = Math.max(0, ticks - (blow ? LETS : most)), p = !w.length || at < waits || rise?.from === step ? 0 : Math.min(eases((at - waits) / (ticks - waits), ticks - waits, blow, w.length), blow ? 1 : (at - waits) / (w.length + 1) / (w.length >= FILMED && next && !next.hit && next.ticks > w.length * 2 ? 2 : 1)); // never two drawings in one tick, and of a filmed way each is seen for two: what is left of the way belongs to the next step
    if (REELS.test(l.move) && p < .2) { const f = this.flinches(who, s.pic, l); if (f) return f; }
    if (step > 0 && REELS.test(l.move) && !l.opens) { const give = GIVES * Math.max(0, 1 - (this.now - l.blow) / COMES) ** 1.5; if (give > p + .1) return this.spot(who, d.steps[step - 1].pic, s.pic, 1 + p - give); }
    const i = Math.floor(p * (w.length + 1) + 1e-6); if (i < 1) return s.pic; const [far, pic] = w[Math.min(i, w.length) - 1]; l.far = far; return pic;
  }
}
