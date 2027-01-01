// The story mode from its menu to the end of the first chapter. Nothing here is ever written on screen.
import { CHAIN } from './chain';
import { desk } from './desk';
import { MOVES } from './moves';
import { Music } from './music';
import type { Find } from './ends';
import { Glass } from './glass';
import { Hands } from './hands';
import { DREAMS, HUNG, WHOLE } from './hung';
import { LIFT } from './kin';
import { Lessons } from './lesson';
import { Menu, type Host } from './menu';
import type { Night } from './night';
import { Pact } from './pact';
import type { From, Memory } from './past';
import { Boughs } from './boughs';
import { copy, fresh } from './grown';
import { Growth } from './growth';
import { placeOf, ROADS, roads, type Road } from './roads';
import { Tablet } from './tablet';
import { beaten, ended, FRESH, GIFTS, KEPT, load, over, owes, POINTS, reached, store, wields, win, type Point } from './save';
import { RISE, type Rise } from './rise';
import { LANDS, onward as past, setOut, type Run } from './run';
import { dress } from './signs';
import type { PartName } from './score';
import { Sound } from './sound';
import type { Den } from './den';
import type { Sunk } from './sunk';
import { underfoot } from './soles';
import { each, partOf, placeAt, pointOf, stretchOf } from './stretches';
import { LETGO, TALES, type Note, type Panel, MORN } from './tale';
import { LOANS } from './lent';
import { FORKS, type Oath } from './sworn';
import { ULTIS } from './ulti';
import { View } from './view';
import { LIMBS, Vows } from './vows';
import { ARMS, EMBER, PEAL, STREET, World, type Pad, type Place } from './world';

type Mode = 'load' | 'begin' | 'title' | Panel | 'play' | 'fall' | 'pass' | 'done' | 'hub' | 'ways';
const TICK = 1000 / 60;
const root = document.querySelector<HTMLElement>('#papa')!, canvas = root.querySelector('canvas')!;
/** The page says that it is only these places, to be tried out: one after the other, or whichever is picked. What it keeps, it keeps for itself. */
const trial = root.dataset.trial?.split(' '); if (trial) KEPT.under = `kessai-${trial[trial.length - 1]}`; // each a place, or a part of one: `belfry:5`
const view = new View(canvas), sound = new Sound(), hands = new Hands(root), save = load();
const boughs = new Boughs(view), tablet = new Tablet(view);
/** The tree of his oaths, while he sits by a fire and looks at it. How many words and how much iron he is lent in a trial, so that there is something to try. */
let vows: Vows | null = null, growth: Growth | null = null; const LENDS = 4, ROPES = 5, IRONS = 8;
/** What he can do: what he has sworn, and the great blow since one of the great ones has fallen. */
const known = (): Oath[] => beaten(save) ? [...save.oaths, 'great'] : [...save.oaths];
let mode: Mode = 'load', t = 0, world: World | null = null, dark = 1, bank = 0, last = 0, loaded = [0, 0], faint = false, pact = new Pact(), line = 0;

/* ---------- what is heard underneath ---------- */
/** These loops and no others, each this loud. */
function beds(on: Record<string, number>, fade = 2) { for (const n of sound.playing()) if (!(n in on)) sound.loop(n, 0, fade); for (const [n, level] of Object.entries(on)) sound.loop(n, level, fade); }
const pieces = new Music();
/** Who plays now, and what the place itself adds where it changes with what he does. */
function music(w: World) {
  sound.tune(pieces.plays(w));
  if (!w.past && w.stretch) for (const [n, k] of Object.entries(w.stretch.hum?.(w) ?? {})) if (n !== 'breath' && n !== 'heart') sound.loop(n, k, .5); // his breath and his heart are his own as well: listen() asks both
  if (w.lift) { const l = w.lift; sound.loop('plunge', l.part === 'falls' ? 1 : l.part === 'brakes' ? .55 : 0, l.part === 'falls' ? .12 : .8); sound.loop('forge', .12 + .5 * Math.min(1, l.at / LIFT.deep), 1); }
  if (w.smith.grasp) { sound.loop('void', w.smith.grasp.t > 40 ? .9 : 0, 1); if (!w.turned) sound.loop('forge', Math.max(0, .5 - w.smith.grasp.depth * .5), 1); }
}
/** Now and then something far away: a beam gives, a gust, the storm. Never on a beat, never from the same side. */
const FAR: Record<Place, readonly (readonly [cue: string, level: number])[]> = { home: [['creak', .5], ['seastroke', .16]], village: [['creak', 1], ['creak', .7], ['wail', .7], ['thunder', .5]], hide: [['reedrush', .3], ['birds', .1], ['creak', .3]], cove: [['creak', .3], ['seastroke', .14], ['birds', .06]], reeds: [['reedrush', .4], ['reedrush', .3], ['birds', .16], ['creak', .5], ['wail', .3]], wreck: [['creak', 1], ['creak', .8], ['mdrip', 1.6], ['mdrip', 1.2], ['deep', .3]], church: [['creak', 1], ['thunder', .9], ['wail', .55], ['deep', .4]], cells: [['mdrip', 1.5], ['tmoan', .3], ['tmoan', .22], ['gchain', .3], ['jkeys', .22]], sunk: [['gurgle', .5], ['seachoir', .14], ['creak', .5], ['gchain', .25], ['deep', .3]], rise: [['gurgle', .4], ['creak', .4], ['gchain', .22], ['deep', .34], ['toll', .06]], raft: [['creak', 1], ['creak', .7], ['wail', .3], ['gchain', .16], ['toll', .1]], shells: [['chime', 1], ['chime', .7], ['creak', .6], ['murmur', .4], ['wail', .25]], lift: [['gchain', .3], ['creak', .9], ['wail', .6], ['ugroan', .22], ['hchain', .2]], den: [['mdrip', 1.4], ['mdrip', 1], ['creak', .5], ['gchain', .16]], wheel: [['gwheel', .3], ['mdrip', 1.5], ['creak', .8], ['thunder', .4]],
  night: [['pcrash', .22], ['creak', 1], ['wail', .5], ['palarm', .1], ['toll', .16]], foundry: [['vcount', .2], ['lsplash', .25], ['creak', .8], ['ugroan', .3], ['hchain', .25]], mill: [['hchain', .3], ['creak', .8], ['lsplash', .2]], crucible: [['creak', .8], ['hchain', .3], ['lsplash', .2]], flooded: [['mdrip', 1.6], ['creak', 1], ['thunder', .7], ['wail', .4]], bridge: [['thunder', .9], ['wail', .7], ['kshriek', .22], ['ycry', .18]], pier: [['thunder', .8], ['wail', .7], ['creak', .7]],
  sea: [['odrip', 1], ['creak', .7], ['nglow', .22], ['toll', .1], ['ocry', .1]], deep: [['odrip', 1], ['deep', .3]], ...each(p => p.far) };
let far = 4;
function around(w: World) {
  if ((far -= 1 / 60) > 0) return; far = 4 + Math.random() * 6;
  if (w.great || w.rise && (w.rise.shut >= 0 || w.rise.bereft >= 0 && w.rise.bereft < 240) || w.hide?.shut || w.carry?.lost || w.den?.part === 'cries' || w.raft && /^(wedge|asks|told|dark)$/.test(w.raft.part) || w.lift && /^(snaps|falls|brakes)$/.test(w.lift.part) || w.market && (/^(taken|burst)$/.test(w.market.part) || w.market.hears) || w.reeds && /^(looks|shows|hangs|sees)$/.test(w.reeds.seeker.part)) return; const l = FAR[w.place], [cue, level] = l[Math.random() * l.length | 0]; sound.cue(cue, (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .45), level);
}
function say(name: string, ghost = false) {
  const long = sound.voice(name, ghost); if (name.startsWith('demon')) view.hear(long);
  return long;
}
/** One piece, and how long it takes until it is there, or until it is gone. */
const piece = (name: PartName | '', level = 1, fade = 1) => ({ name, level, fade, out: fade });
function play(n: Note) {
  if (n.hush) sound.hush();
  if (n.space !== undefined) sound.space(n.space);
  if (n.deaf !== undefined) sound.deafen(n.deaf);
  if (n.loop) sound.loop(n.loop, n.level ?? 1, n.fade); if (n.tune !== undefined) sound.score.want(piece(n.tune, n.level, n.fade));
  if (n.cue) sound.cue(n.cue, n.pan, n.level, n.pitch);
  if (n.voice) say(n.voice, n.ghost);
  if (n.quake) view.hit(n.quake);
}

/* ---------- the way through the chapter ---------- */
// Story pictures (tale.ts): what follows each of them.
const AFTER: Record<Panel, () => void> = { chain: () => enter(placeAt('chain') as Place, { intro: true }), yard: () => { back(); dark = .4; }, home: () => begin('church'), raid: () => back(), years: () => back(), bell: () => begin('flood'), mine1: () => back(), mine2: () => back(), mine3: () => back(),
  gaol: () => enter(placeAt('causeway') as Place, { intro: true }), slain: () => begin('out'), tower: () => begin('raft'),
  plate: () => enter('crucible', { intro: true }), sinks: () => enter('sluice', { intro: true }), slip: () => go('deep'), deep: () => begin('rise'),
  found: () => enter('pier', { half: 'plea' }), hollow: () => enter('pier', { half: 'plea' }), calm: () => begin('ebb'),
  her: () => enter('deep', { half: 'song', intro: true }), back: () => enter('deep', { half: 'last', intro: true }), hold: () => go('sink'), sink: () => remember('carry', () => go('dawn')), dawn: () => go('done'), loose: () => toWays(), twig: cutsBack, palm: cutsBack, arms: cutsBack, asleep: cutsBack, woke: cutsBack,
  embrace: cutsBack, parts: () => go('both'), both: () => go('parts'), lets: () => go('takes'), takes: () => { beds({ sea: .5, stillsea: .4 }, 2); enter('deep', { half: 'wakes' }); }, grows: () => begin('turned'), morning: () => title(0, MORN.ends - MORN.child),
};
let lessons = new Lessons(save.learned);
let pressed = false;
/** Which of the presses a picture waits for comes next, whether it waits right now and for how long, and how long a press that came too early still counts, in seconds. */
let stop = 0, waits = false, stood = 0, early = 9; const EARLY = .35; /** For how many seconds he has been pressing, and nothing comes of it. */ let numb = 0;
/** Her hand: how much closer one press pulls her, how fast she slips, how much faster with every second, and after how many of them no press helps any more. */
const GRIP = { pull: .1, loss: .0026, more: .0011, end: 9.5, least: 4.2 } as const;
let grip = 1, gone = 0; /** He has a key down, and that is her hand. */ let clasped = false;
const panel = () => mode in AFTER ? mode as Panel : null;
/** A film that doesn't hang here yet: what comes after it comes at once. */
function without(p: Panel) { if (p === 'parts' || p === 'both') go('lets'); else if (p === 'morning') title(); else AFTER[p](); }
function go(next: Mode) {
  if (next in AFTER && !HUNG.has(next as Panel)) { without(next as Panel); return; } mode = next; t = 0; line = 0; stop = 0; waits = false; stood = 0; early = 9; numb = 0; sings = 0; grip = .8; gone = 0; clasped = false; dark = next === 'play' || panel() ? 1 : dark; const p = panel(); if (p || next === 'done') sound.score.want(piece(''));
}
function enter(place: Place, opts: ConstructorParameters<typeof World>[1]) {
  if (!opts?.past) held = then = null;
  vows = null; growth = null; world = new World(place, { grown: copy(save.grown), purse: { have: save.purse, lost: save.lost, iron: save.iron }, hard: save.hard, seed: Date.now() % 100000, gifts: save.gifts, lent: save.lent, loan: save.loan, rung: save.rung, roped: save.roped, lit: save.lit, flown: save.flown, arm: save.arm, spare: save.spare, more: save.arms, finds: save.finds, stars: save.stars, trove: save.trove, fires: save.fires, sworn: known(), homed: save.homed, lean: !WHOLE, first: place === 'foundry' && !save.arms.includes('shard') || place === 'bridge' && !save.arms.includes('quill'), ...opts, ...(place === 'night' ? { gifts: [] } : {}) }); if (!world.run) world.ulti = save.chosen; view.fresh(); faint = false; pieces.enters(); go('play');
  air.wet = ({ hide: .06, cove: .06, home: .08, village: .1, reeds: .07, wreck: .2, church: .24, cells: .24, sunk: .3, rise: .34, den: .26, raft: .1, shells: .2, lift: .3, wheel: .26, foundry: .22, mill: .28, crucible: .26, night: .1, flooded: .3, bridge: .12, pier: .14, sea: .16, deep: .2 , ...each(p => p.echo) }[place]); air.beds = ({ hide: { marsh: .7, wind: .1, sea: .1 }, cove: { sea: .5, lap: .3 }, home: opts?.past === 'lost' ? { wind: .8, sea: .08 } : opts?.past ? { sea: .26 } : { sea: .34 }, village: { sea: .55, wind: .8 }, reeds: { marsh: 1, wind: .24, sea: .12 }, wreck: { hull: 1.2, sea: .16 }, church: { sea: .75, wind: .35, lap: .5 }, cells: { gaol: .9, lap: .25 }, sunk: { sunk: 1 }, rise: { abyss: 1 }, den: { gaol: .4, lap: .3 }, raft: { raft: 1, wind: .22 }, shells: { shellwind: 1, sea: .14 }, lift: { shaft: 1, forge: .12 }, wheel: { gaol: .6, hearth: .5, wind: .2 }, foundry: { forge: 1 }, mill: { mill: 1, forge: .4 }, crucible: { forge: 1 }, night: { blaze: 1, sea: .35, wind: .3 }, flooded: { flood: opts?.intro ? .7 : .9 }, bridge: opts?.fall ? { gale: 1, sea: .7, ruin: .5 } : { gale: 1, sea: .5 }, pier: opts?.half === 'dark' ? { gale: .3, sea: .3 } : { gale: opts?.half ? .8 : 1, sea: .6 }, sea: { stillsea: .8 }, deep: { stillsea: opts?.half ? .5 : .8, sea: .15 }, ...each(p => p.beds) }[place] as Record<string, number>); breathe();
}
/** What the place he is in sounds like, for when a picture has come in between. */
const air = { wet: 0, beds: {} as Record<string, number> };
function breathe(fade?: number) { sound.space(air.wet); beds(air.beds, fade); music(world!); }
/** A gift has cost him what it costs. He stands where he stood, and it goes on. */
function back() { go('play'); breathe(1.2); }
/** The same without a breath in between: the next picture is the blow. */
function cutsBack() { go('play'); breathe(.08); dark = 0; }
/* ---------- what he remembers ---------- */
/** The street he stands in while he is somewhere else, and what it sounds like there. Or what comes instead of it once he is back. Which memory it is, and where it took hold of him. */
let held: World | null = null, then: (() => void) | null = null, heard = { wet: 0, beds: {} as Record<string, number> }, lost: { of: Memory; from?: From } = { of: 'hide' };
const SCENE: Record<Memory, Place> = { hide: 'hide', cove: 'cove', lost: 'home', carry: 'home' };
/** It comes over him. He goes on standing where he stands, but it is evening, and years ago. */
function remember(of: Memory, after: (() => void) | null = null) {
  if (!DREAMS) { after?.(); return; }
  const w = after ? null : world, h = w?.hero, from = w && h ? { x: h.x, z: h.z, cam: w.pane } : undefined; view.recall.melts(from ? from.x - from.cam : 320, from ? STREET.top + from.z - 30 : 190, false, of === 'lost');
  heard = { ...air }; lost = { of, from }; enter(SCENE[of], { past: of, from }); held = w; then = after; dark = 0;
}
/** Before him lies the way out of the ship, and over there a bell begins to toll. The last time he heard it he came home from the sea, and she stood there and waited for him. */
function evening(w: World) { const h = w.hero; view.recall.melts(h.x - w.pane, STREET.top + h.z - 30, false); sound.cue('toll', .5, .8, .8); begin('home'); dark = 0; }
/** And then he only stands there again. In the reeds he has really walked about, looking for somebody. */
function wakes() {
  const w = world!, h = w.hero, [x, y] = w.past!.rests(w), after = then; view.recall.melts(x, y, true, lost.of === 'lost'); if (after) { then = null; after(); return; }
  if (!held) return; world = held; held = null; if (w.hide) { const a = world.hero; a.x = h.x; a.z = h.z; a.face = h.face; world.cam = w.cam; } Object.assign(air, heard); view.fresh(); back(); dark = 0;
}
/** Begins at a point of the story and remembers it. In the village he goes on at the fight he had reached. */
function begin(at: Point, wave = 0) {
  if (at === 'chain' && !wave) { reached(save, at); pact = new Pact(); beds({}, .3); go('chain'); return; } if (at === 'home') { reached(save, at); enter('home', {}); return; }
  // the anchor lies in his boat: until he has it, he comes with the blade he had
  const arm = save.arm, spare = save.spare, first = at === 'sea' && !save.arms.includes('anchor'); if (at === 'village' && !wave) save.homed = null; reached(save, at, wave || (stretchOf(placeAt(at)) ? partOf(at) : 0));
  if (at === 'causeway' && !wave && WHOLE) { enter('village', { empty: true }); return; } if (at === 'sluice' && !wave) { beds({}, .6); go('sinks'); return; } if (at === 'flood') { enter('belfry', { flood: true }); return; } if (stretchOf(placeAt(at))) { const from = wave || partOf(at); enter(placeAt(at) as Place, from ? { wave: from } : { intro: true }); return; }
  if (at === 'sunk' || at === 'rise') { enter(at, wave ? { wave } : { intro: true }); return; }
  if (at === 'reeds' || at === 'den' || at === 'raft' || at === 'shells' || at === 'lift') { enter(at, wave ? { wave } : { intro: true }); return; }
  if (at === 'mill') { enter('mill', wave ? { wave } : { intro: true }); return; } if (at === 'crucible') { beds({ forge: .8 }, 1); go('plate'); return; } if (at === 'night') { enter('night', wave ? { wave } : { intro: true }); return; }
  if (at === 'pier') { enter('pier', { intro: true }); return; } if (at === 'plea') { beds({ gale: .5, sea: .6 }, 1); go('found'); return; } if (at === 'gale') { enter('bridge', { fall: true, wave: 2 }); return; } if (at === 'ruin') { enter('bridge', wave ? { fall: true, wave } : { fall: true, intro: true }); return; }
  if (at === 'child') { enter('deep', { intro: true }); return; } if (at === 'keeper' || at === 'turned') { enter('deep', { half: at, intro: true }); return; }
  if (at === 'risen') { enter('flooded', { intro: true }); return; }
  if (at === 'out') enter('cells', wave ? { out: save.spared ?? true, wave } : { out: save.spared ?? true, intro: true }); else if (at === 'wheel') enter(at, { intro: true });
  else if (at === 'village' || at === 'wreck' || at === 'cells' || at === 'foundry' || at === 'bridge' || at === 'sea') enter(at, { ...(first ? { arm, spare, first } : {}), ...(wave ? { wave } : { intro: true }) }); else enter('church', { intro: true });
}
/* ---------- the run ---------- */
/** What the last run has opened, and how far the newest scratch on the wall has got. */
let opened: string[] = [], cut = 1;
/** His cell. With `r` a run has just ended there. */
function toWall(r?: Run, won = false) {
  opened = r ? ended(save, r, won) : opened; cut = r ? 0 : 1; world = null; view.fresh(); sound.space(.24); beds(won ? { gaol: .5, lap: .25, hush: .8 } : { gaol: .8, lap: .25 }, 2); sound.score.want(piece(won ? '' : 'wall', 1, 4)); go('hub'); wait = r ? 2.6 : .3; dark = 1;
}
function newRun() { if (save.run) ended(save, save.run, false); opened = []; save.run = setOut(Date.now(), save.marks, save.start, save.hard); store(save); beds({ sea: .3 }, .4); go('loose'); }
/** Where to? Into the sea there is only one way, and he knows it. */
function toWays() { if (save.run!.way) { stage(); return; } world = null; view.fresh(); sound.space(.1); beds({ sea: .45, wind: .3 }, 2); sound.score.want(piece('ways', 1, 3)); go('ways'); wait = .2; }
/** The street or the keeper he stands before. The run is kept as it was at the door, and he fights with a copy of it. */
function stage() { const r = save.run!, land = LANDS[r.way!.land]; r.hard = Math.min(r.hard, save.hard) as Run['hard']; store(save); enter(r.lair ? land.lair : land.street, { run: structuredClone(r) }); }
function further() { const w = world!, r = w.run!; if (past(r, w.hero.hp, w.rage)) { toWall(r, true); return; } save.run = r; store(save); if (r.way) stage(); else toWays(); }

/** One place is behind him: what comes next. */
/** The fire he has come from or has last sat at while he goes back through a place he has behind him (trove.ts). */
let road: Road | null = null;
/** The places where he can go back, in their order, and whether he has this one behind him. */
const DEMO = ['roofs', 'marsh', 'hulk', 'belfry'], behind = (p: string) => DEMO.includes(p) && POINTS.every((q, i) => placeAt(q) !== p || i < save.reach);
/** From one fire to another one. Where he hasn't been to the end yet he goes on with it. */
function travels(to: Road) { const p = placeOf(to) as Place, back = behind(p); road = back ? to : null; enter(p, { wave: ROADS[to][1], back }); }
/** Out at the end of a place he only came back to: into the next one he knows, or on where he had stopped. */
function returned(p: string) { const next = DEMO[DEMO.indexOf(p) + 1]; road = null; if (next && behind(next)) enter(next as Place, { back: true }); else if (trial && !(next ? placeAt(save.at) === next : trial.includes(placeAt(save.at)))) title(); else begin(save.at, save.wave); }
function onward() { const w = world!; if (w.back) returned(w.place); else if (trial) { const n = trial.indexOf(w.eve ? 'hulk' : w.place) + 1; if (n && n < trial.length && !trial[n].includes(':')) tries(trial[n], true); else title(); } else if (w.run) further(); else if (w.eve) { beds({}, 1.2); go('home'); } else if (w.empty) { beds({ sea: .55, wind: .8 }, 1); go('gaol'); } else if (w.place === 'causeway' || w.place === 'mole') begin('cells'); else if (w.place === 'village' || w.place === 'roofs') begin('reeds'); else if (w.reeds || w.place === 'marsh') begin('wreck'); else if (w.place === 'church' || w.place === 'belfry') begin('causeway'); else if (w.place === 'foundry') begin('mill'); else if (w.mill) begin('rails'); else if (w.place === 'rails') begin('lift'); else if (w.lift) begin('vein'); else if (w.place === 'vein') begin('crucible'); else if (w.place === 'sluice') { beds({}, .8); begin('night'); } else if (w.rise) { const own = w.rise.own.length; begin('risen'); world!.rage = Math.min(100, 60 + own * 6); } else if (w.place === 'bridge') begin('pier'); else if (w.place === 'flooded') { win(save, 'ember', 'shade'); store(save); begin('shells'); } else if (w.market) begin('frost'); else if (w.place === 'frost') begin('bridge'); else if (w.place === 'cistern') begin('den'); else if (w.place === 'pit') begin('village'); else if (w.place === 'tread') begin('raft'); else if (w.place === 'tideway') begin('gate'); else if (w.place === 'works') begin('rails'); else if (w.place === 'wheel') { save.spared = w.gaol.mercy; win(save, 'chain', 'line'); store(save); if (save.spared) begin('out'); else { beds({ gaol: .2, lap: .5 }, 1); go('slain'); } } else if (w.place === 'sea') begin('child'); else if (w.den) begin('wheel'); else if (w.raft) begin('gate'); else if (w.place === 'gate') begin('foundry'); else if (w.place === 'ebb') begin('sea'); else if (w.out === null || w.place === 'ward') begin('sunk'); else { beds({}, 1); go('tower'); } }
/** The shore. The menu comes up after `wait` seconds, or at the first press. `runs`: the last film ends with this picture and has shown it for so many seconds. Then nothing gets dark, the last note rings on, and it is quiet for a while before the song begins. */
let wait = 0, sings = 0; const QUIET = 7;
/** One of the places to be tried out, from its beginning, or only that part of it. He has what he would have there in the story: his sword, what he has sworn, and from the tower on the chain. In the first place everything begins anew. Later on he is lent the blades that lie further back; whoever comes `on` foot from the place before only has what he has found. */
function tries(what: string, on = false) {
  const [p, part] = what.split(':') as [Place, string?], n = Number(part ?? 0), at = POINTS.indexOf(pointOf(p) as Point), tower = POINTS.indexOf('church'); if (!on && !n && what === trial![0]) Object.assign(save, { gifts: [], arms: ['sword'], arm: 'sword', spare: null, trove: [], stars: [], fires: [], reach: 0, lent: [], loan: null }); const has = [...new Set([...save.trove.filter(q => on || n || !q.startsWith(p + ':')).map(q => q.split(':')[1]), ...(on ? save.arms : at > tower || n ? ['shard', 'anchor'] : at === tower ? ['shard'] : [])])], arms = (['sword', 'anchor', 'shard'] as const).filter(q => q === 'sword' || has.includes(q)), arm = on && arms.includes(save.arm as 'sword') ? save.arm : 'sword'; Object.assign(save, { at: pointOf(p, n), wave: n, gifts: [...(n || at > POINTS.indexOf('flood') || p !== 'belfry' && save.gifts.includes('chain') ? ['chain'] : []), ...(p !== 'hulk' && Math.max(save.reach, at) >= POINTS.indexOf('home') ? ['eddy'] : [])], ultis: ['hand'], arms: [...arms], chosen: 'hand', arm, spare: arms.find(q => q !== arm) ?? null, trove: n ? save.trove : save.trove.filter(q => !q.startsWith(p + ':')), lent: at > 0 || on || n ? [...LOANS] : [], loan: save.loan ?? (at > 0 || on || n ? LOANS[0] : null), ropes: Math.max(save.ropes, ROPES), iron: on ? save.iron : Math.max(save.iron, IRONS), reach: Math.max(save.reach, at), stars: n ? save.stars : save.stars.filter(q => !q.startsWith(p)), fires: n ? save.fires : save.fires.filter(q => !q.startsWith(p)) }); store(save);
  enter(p, { intro: true, ...(n ? { wave: n } : {}) });
}
function title(after = .5, runs = 0) { if (trial && !trial[1]) { tries(trial[0]); return; } world = null; vows = growth = null; if (trial) { view.fresh(); wait = .1; dark = 1; beds({ sea: .4, wind: .3 }, 2); go('ways'); return; } sound.score.anew(); view.dawn = over(save); wait = after; dark = runs ? 0 : 1; view.fresh(); view.goesOn(runs); sound.space(.1); beds(view.dawn ? { sea: .35 } : { sea: .4, wind: .3 }, 3); if (!runs) sound.score.want(piece(view.dawn ? 'whole' : 'title', 1, .3)); go('title'); if (runs) sings = QUIET; }

/* ---------- the menu ---------- */
let sample = 0;
const host: Host = {
  save, pictures: view.img, pieces: on => view.pieces(on), figure: (...a) => view.figure(...a), float: (c, sign, x, y) => view.hud.buoys.glass(c, x, y, sign, 1), flash: (...a) => view.levin.small(...a), cue: n => sound.cue(n),
  taste(what) { const now = performance.now(); if (what === 'music' || now - sample < (what === 'voice' ? 1400 : 120)) return; sample = now; if (what === 'voice') sound.voice('girl_papa') || sound.voice('papa_breathe'); else sound.cue('chainbreak', 0, .6); },
  begin(at) { menu.close(); hands.calm(); if (at) begin(at); else begin(save.at, save.wave); },
  resume() { menu.close(); hands.calm(); sound.resume(); sound.hold(false); last = performance.now(); }, fighting: () => mode === 'play' && !!world && !world.scene, lay: () => { hands.lay(save.keys); }, catch: on => hands.catch(on), held: () => hands.held, cap: (ask, on, small) => view.hud.drawn(ask, on, hands.written(on), small),
  restart() { this.resume(); again(); },
  leave() { const run = !!world?.run; menu.close(); hands.calm(); sound.resume(); sound.hold(false); sound.hush(); if (!trial && (run || mode === 'ways')) toWall(); else title(); },
  wall() { menu.close(); toWall(); }, setOut() { menu.close(); hands.calm(); newRun(); }, goOn() { menu.close(); hands.calm(); if (save.run!.layer || save.run!.way) toWays(); else go('loose'); },
  legs: () => trial ?? [], leg(p) { menu.close(); hands.calm(); tries(p); },
  take(w) { menu.close(); hands.calm(); save.run!.way = w; stage(); }, get opened() { return opened; }, running: () => !!world?.run, now: () => world?.run ?? null,
  changed() { store(save); settle(); if (!world) return; world.hard = save.hard; if (world.run) world.run.hard = Math.min(world.run.hard, save.hard) as Run['hard']; else { world.ulti = save.chosen; world.arm = save.arm; world.two.spare = save.spare; } },
  quit: desk?.quit, full: desk?.full,
};
const menu = new Menu(root, host);
function settle() { sound.levels(save); view.calm = !save.shake; hands.lay(save.keys); }
function pause() { if (menu.page || !(mode === 'play' && world || panel())) return; sound.cue('mback'); sound.hold(true); if (skippable()) window.setTimeout(() => { if (menu.page && skippable()) sound.sleep(); }, 260); menu.open('pause'); }
/** The fight he fell in, from its beginning. If he fell on the way to it, still not from further back than where he has come from. */
function again() { const w = world!; if (w.past && !w.eve) { const h = held, t = then; enter(w.place, { past: lost.of, from: lost.from }); held = h; then = t; } else if (w.run) toWall(w.run); else if (w.ruin) enter('bridge', w.gale ? { fall: true, wave: 2 } : w.wave > 0 ? { fall: true, wave: 1 } : { fall: true }); else if (w.place === 'pier') enter('pier', w.phase === 2 ? { half: 'dark' } : {}); else if (w.turned) enter('deep', { half: 'turned' }); else if (w.keeper) enter('deep', { half: 'keeper' }); else if (w.place === 'deep') enter('deep', w.waif.small ? { half: 'last', intro: true } : w.waif.known ? { half: 'song' } : {}); else if (w.place === 'belfry' && w.flood) enter('belfry', { flood: true }); else if (w.back) enter(w.place, { back: true, ...(road && placeOf(road) === w.place ? { wave: ROADS[road][1] } : {}) }); else if (w.place !== 'church') { const n = Math.max(w.wave, save.at === pointOf(w.place) ? save.wave : 0); enter(w.place, { out: w.out, ...(n > 0 ? { wave: n } : {}) }); } else enter('church', w.flood ? { flood: true } : {}); }

const told = () => !!panel() || mode === 'play' && !!world?.scene, skippable = () => told() || mode === 'play' && !!world?.past;
/** How long the key that ends a scene has been held, 0 to 1, and for how long anybody is reminded that there is one. It ends one scene, and has to be let go before it ends another. */
let holding = 0, remind = 0, spent = false;
function holds() {
  // where his hand has something to do, the same button on a controller doesn't end the scene, and nothing says that it would
  if (!skippable() || menu.page || (mode === 'slip' || mode === 'parts') && hands.held === 'pad') { holding = 0; remind = 0; return; } const on = hands.skips;
  if (!on) spent = false; holding = on && !spent ? holding + 1 / 46 : Math.max(0, holding - .08); if (on) remind = 60; else if (remind > 0) remind--; if (holding >= 1) { holding = 0; spent = true; skip(); }
}
function skip() {
  const p = panel();
  if (p) { if (t > .5) { sound.hush(); if (p === 'parts' || p === 'both') go('lets'); else AFTER[p](); } } else if (mode === 'play' && world?.scene && world.scene.t > 20) { sound.hush(); world.skip(); }
  else if (mode === 'play' && world?.past && t > .5) { sound.hush(); if (world.eve) onward(); else wakes(); }
}
hands.onPress = () => { if (told() && !waits) remind = Math.max(remind, 110); void sound.wake(); if (mode === 'begin') title(); else if ((mode === 'title' || mode === 'hub') && !menu.page && t > .3) wait = 0; };
hands.onEnter = () => { if (menu.page) menu.pick(); };
hands.onPause = () => { if (menu.page) { if (/^(title|wall|ways|legs)$/.test(menu.page)) menu.pick(); else menu.back(); } else pause(); };
// While the later chapters are being built, and only in the browser: 9 in the menu opens everything that can be won, 0 begins from nothing again.
if (!desk) hands.onKey = code => { if (menu.page !== 'title' || code !== 'Digit9' && code !== 'Digit0') return; if (code === 'Digit9') Object.assign(save, { reach: POINTS.length - 1, oaths: FORKS.map(f => f.sides[0]), ultis: [...ULTIS], gifts: [...GIFTS], arms: [...ARMS], finished: POINTS.length }); else Object.assign(save, FRESH, { finds: [], stars: [], oaths: [], learned: [], gifts: [], ultis: ['hand'], arms: ['sword'], wins: [0, 0, 0], grown: fresh() }); sound.cue('mpick'); host.changed(); menu.open('title'); };
root.querySelector('.skip')!.addEventListener('click', skip); root.querySelector('.halt')!.addEventListener('click', pause);
settle();
// A mouse that lies still is out of the picture.
let resting = 0; const stir = () => { root.style.cursor = ''; clearTimeout(resting); resting = window.setTimeout(() => { root.style.cursor = 'none'; }, 2500); };
addEventListener('pointermove', stir); stir();

/* ---------- one tick ---------- */
function listen(w: World) {
  let paid = 0, kept: Panel | '' = '', dreams: Memory | '' = '', woke = false;
  for (const b of w.beats) {
    w.painted(() => view.react(b, w));
    if (b.k === 'cue') { const pan = (b.x - w.cam - 320) / 420; const on = underfoot(w.place, b.name); if (on) for (const [n, l, p] of on) sound.cue(n, pan, l * (b.level ?? 1), p * (b.pitch ?? 1)); else sound.cue(b.name, pan, b.level ?? 1, b.pitch); }
    else if (b.k === 'voice') say(b.name, b.ghost);
    else if (b.k === 'shake') { if (save.shake && b.v >= 5) hands.rumble(Math.min(1, b.v / 14), 60 + b.v * 9); } else if (b.k === 'kick') { if (save.shake) hands.rumble(Math.min(1, .14 + b.v * .09), 24 + b.v * 12); }
    else if (b.k === 'quiet') sound.hush(); else if (b.k === 'strikes') sound.score.strike(b.part, 1, 32, 32);
    else if (b.k === 'lost') { go('fall'); beds({ sea: .4, wind: .3 }); }
    else if (b.k === 'home') { beds({ sea: .3 }, 1.5); go('hollow'); return; }
    else if (b.k === 'cleared') { if ((w.place === 'wreck' && !w.run) || w.place === 'hulk' && !w.back) { evening(w); return; } go('pass'); }
    else if (b.k === 'end' && w.run) { beds({ hush: .8, stillsea: .5 }, 2); go('pass'); }
    else if (b.k === 'turn') { if (!world!.run) { save.arm = b.arm; save.spare = b.spare; } store(save); if (b.strikes) hands.rumble(.5, 90); }
    else if (b.k === 'rests') { if (!growth && !vows) { growth = new Growth(copy(save.grown), w.purse, w.two.all(w), owes(save, trial ? LENDS : 0) > 0 || save.oaths.length > 0, w.boss && w.boss.hp > 0 || w.run ? [] : roads(save.fires, sits(w)), w.lent.all, w.lent.loan); if (w.back && sits(w) in ROADS) road = sits(w) as Road; w.given.sits(); sound.cue('eglow', .4, .6); } }
    else if (b.k === 'purse') { save.purse = w.purse.have; save.iron = w.purse.iron; save.lost = w.purse.lost; store(save); }
    else if (b.k === 'woken') { if (!save.fires.includes(b.of)) save.fires.push(b.of); store(save); hands.rumble(.7, 200); }
    else if (b.k === 'gets') { if (!save.trove.includes(b.of)) save.trove.push(b.of); if (b.what === 'cord') save.ropes++; store(save); hands.rumble(.6, 220); }
    else if (b.k === 'loan') { save.loan = b.of; store(save); }
    else if (b.k === 'star') { if (!save.stars.includes(b.of)) save.stars.push(b.of); store(save); } else if (b.k === 'won') { if (b.gift) win(save, b.gift, b.ulti); if (w.flood && w.place === 'belfry') reached(save, 'flood'); if (b.arm) wields(save, b.arm); store(save); sound.cue('pact', 0, .8); hands.rumble(.8, 260); }
    else if (b.k === 'mine') paid = HUNG.has(`mine${b.n}` as Panel) ? b.n : 0; else if (b.k === 'seen') { if (HUNG.has(b.pic) || b.pic === 'parts') kept = b.pic; } else if (b.k === 'soon') { if (HUNG.has(b.pic)) view.ready(b.pic, 0); } else if (b.k === 'past') dreams = DREAMS ? b.of : ''; else if (b.k === 'woke') woke = true; else if (b.k === 'homed') { save.homed = b.is; store(save); } else if (b.k === 'found') { if (!save.finds.includes(b.name as Find)) save.finds.push(b.name as Find); store(save); }
    else if (b.k === 'end') {
      if (w.ruin) { remember('lost', () => { beds({ sea: .5 }, 2); go('calm'); }); return; } if (w.place === 'crucible' || w.place === 'delve') { if (trial) onward(); else begin('sluice'); return; } if (w.night) { go('slip'); return; } if (w.sunk) { begin('den'); return; }
      if (w.turned) { beds({ sea: .5, stillsea: .5 }, 3); go('done'); return; } if (w.keeper) { beds({}, 1.5); go('grows'); return; } if (w.place === 'deep') { if (w.waif.small) { beds({ hush: .9, stillsea: .5 }, 2); go('hold'); } else if (w.waif.known) go('back'); else go('her'); return; }
      if (w.place === 'pier') { begin(w.veyra!.hp <= 0 ? 'ruin' : 'plea'); return; }
      go('bell'); }
  }
  w.beats = []; if (mode !== 'play') return; if (paid) { beds({}, .3); go(`mine${paid}` as Panel); return; } if (kept) { go(kept); return; } if (dreams) { remember(dreams); return; } if (woke) { wakes(); return; }
  if (w.mill && !w.over) { const r = w.mill.ram; sound.loop('mill', w.mill.still || r.free >= 0 ? .16 : r.a ? .5 : 1, w.mill.still ? .5 : 1.4); }
  if (w.ruin) { const g = w.ruin.hang, hears = !!g && g.says >= 0 && g.took < 0; sound.loop('ruin', w.ruin.done || w.mood === 'hope' || hears ? 0 : Math.max(.3, Math.min(1.1, 1.5 - (w.hero.x - w.ruin.edge) / 330)), .4); if (g) { sound.loop('gale', hears ? .08 : 1, .5); sound.loop('sea', hears ? .3 : .7, .5); } }
  if (w.gale && save.at !== 'gale') reached(save, 'gale'); if (w.keeper && save.at === 'child') reached(save, 'keeper'); if (w.mother.dark) { sound.loop('gale', .3, 1.2); sound.loop('sea', .3, 1.2); }
  if (w.den) rooms(w.den);
  around(w); const l = w.run || w.past || w.den || w.raft || w.lift || w.market || w.reeds || w.night || w.sunk || w.rise || w.stretch ? null : pact.listen(w); if (l) say(l); const b = pieces.breath(w); sound.hold(b === 'holds', b === 'strikes' ? .015 : undefined); if (b === 'strikes') sound.score.strike('climax', 1, 4.2, 4.2); if (w.scene && w.scene.t < 2) sound.score.yields(); if (w.hero.hp > 0) music(w); else if (sound.score.playing) sound.score.falls();
  if (!w.run && w.place !== 'church' && !w.flood && !w.sevrin && !w.veyra && !w.child && !w.back && w.wave > save.wave) reached(save, w.ruin ? w.gale ? 'gale' : 'ruin' : w.out === null ? pointOf(w.place, w.wave) as Point : 'out', w.wave); if (!w.run && w.place === 'tread' && w.wave === 3 && !save.gifts.includes('chain')) { save.spared = w.gaol.mercy; win(save, 'chain', 'line'); store(save); } if (!w.run && (w.rung && !save.rung || w.roped && !save.roped || w.lit && !save.lit || w.flown && !save.flown)) { save.rung = w.rung; save.flown = w.flown; save.roped = w.roped; save.lit = w.lit; store(save); }
  const h = w.hero, hum = h.hp > 0 ? MOVES[h.who][h.move].hum : undefined; if (w.past) { if (w.carry?.lost) sound.loop('wind', w.carry.still ? .06 : .8, .5); sound.loop('breath', 0, .3); sound.loop('heart', 0, .5); hands.ready(NONE); root.classList.remove('scene', 'caught'); return; } if (w.night) { lurking(w, w.night); return; } if (w.sunk) { diving(w, w.sunk); return; } if (w.rise) { rising(w, w.rise); return; } if (w.stretch?.leads) { for (const n of ['breath', 'heart', 'drag']) sound.loop(n, 0, .5); hands.ready(NONE); root.classList.remove('scene', 'caught'); return; }
  const here = w.stretch?.hum?.(w); sound.loop('breath', Math.max(hum === 'breath' && !w.turned ? .55 : 0, here?.breath ?? 0), .3); sound.loop('drag', hum === 'drag' ? .8 : 0, .08);
  sound.loop('heart', h.hp > 0 ? Math.max(h.hp < 28 ? .75 : 0, here?.heart ?? 0) : 0, .5);
  if (h.hp > 0 && h.hp < 28 && !faint && !w.scene) { faint = true; sound.cue('under', 0, .8); sound.score.numbs(); }
  hands.other(w.two.spare); hands.ready({ great: w.knows('great') || w.lent.here(w), full: w.rage >= (w.lent.here(w) ? w.lent.price : 100), two: !!w.two.spare, other: !w.two.rest, bell: w.gifts.has('bell'), loud: w.rage >= PEAL.price, chain: w.gifts.has('chain'), long: w.rage >= CHAIN.price, ember: w.gifts.has('ember'), hot: w.rage >= EMBER.price && w.hot <= 0 }); root.classList.toggle('scene', !!w.scene); root.classList.toggle('caught', /^(caught|gripped|dragged|sink)$/.test(h.move));
}
/** Where he can't fight there is nothing for a thumb to press but the first few. */
const NONE = { great: false, full: false, two: false, other: false, bell: false, loud: false, chain: false, long: false, ember: false, hot: false };
/** That night: his heart, louder the nearer a light comes, and the many feet of those who march. */
function lurking(w: World, n: Night) {
  const h = w.hero, near = n.guards.reduce((d, g) => /^(down|claw)$/.test(g.state) ? d : Math.min(d, Math.abs(g.a.x - h.x)), 999), many = n.guards.filter(g => g.state === 'march').reduce((d, g) => Math.min(d, Math.abs(g.a.x - h.x)), 999);
  sound.loop('heart', n.guards.some(g => /^(spot|hunt|hold)$/.test(g.state)) || n.arms ? .95 : near < 260 ? .75 : .3, .5);
  sound.loop('many', n.arms ? Math.max(.25, Math.min(1.1, 1.5 - (h.x - n.edge) / 330)) : many < 640 ? 1.05 - many / 640 * .9 : 0, .5); hands.ready(NONE); root.classList.toggle('scene', !!w.scene); root.classList.toggle('caught', h.move === 'seized');
}
/** While somebody is crying behind his wall even the prison is quiet. The sea is heard as soon as the first wall is open, the lamp as soon as there is one. */
function rooms(d: Den) { const k = d.part === 'cries' ? .3 : 1; sound.loop('gaol', .4 * k, .8); sound.loop('lap', .3 * k, .8); sound.loop('sea', d.lit[1] * .42, 1); sound.loop('hearth', d.lit[2] * .4, 1); }
/** Under water he hears his heart, and the less air he has the louder it is. When the tide comes in, that too. */
function diving(w: World, s: Sunk) {
  const h = w.hero, thin = Math.max(0, 1 - s.air / 55), e = s.eel; sound.loop('heart', h.hp <= 0 ? 0 : Math.max(.22 + thin * .8, w.up || /^(aims|rushes)$/.test(e.state) && !e.far ? .7 : 0), .5); sound.loop('sunk', s.breathes ? .55 : 1, .4); sound.loop('flood', Math.max(s.flow * .8, e.state === 'sucks' ? .9 : 0), .5);
  hands.ready(NONE); root.classList.toggle('scene', !!w.scene); root.classList.toggle('caught', h.move === 'held');
}
/** On the way up it is his heart again. Where the hand is it beats harder, in its fist there is nothing else, and after what it takes back from him not even that. */
function rising(w: World, r: Rise) {
  const h = w.hero, c = r.claw.s, shut = r.shut >= 74 && r.out < 0, gone = r.bereft >= 0 && r.bereft < 170, k = r.high(h) / RISE.shuts; sound.loop('heart', h.hp <= 0 || r.out >= 0 || gone ? 0 : shut ? 1 : c === 'holds' || c === 'gathers' || c === 'shoots' ? .85 : .22 + (h.hp < 28 ? .4 : 0), .3);
  sound.loop('abyss', shut || r.out > 20 ? 0 : gone ? .2 : 1 - k * .4, shut ? .15 : .8); sound.loop('forge', shut ? 0 : r.out >= 0 ? .6 : Math.max(0, k - .55) * .8, .8); sound.loop('void', c !== 'rests' && !shut && r.out < 0 ? .4 : 0, .7);
  hands.ready(NONE); root.classList.toggle('scene', !!w.scene); root.classList.toggle('caught', h.move === 'held');
}
/** Her hand is in his, and nothing he does is enough. */
function cling(on: boolean) {
  if (gone) { gone += 1 / 60; view.held(0, gone); if (gone > 3.2) { sound.hush(); AFTER.slip(); } return; }
  grip = Math.max(t < GRIP.least ? .14 : 0, grip - GRIP.loss - GRIP.more * t); if (on && !pressed) { grip = Math.min(1, grip + GRIP.pull * Math.max(0, 1 - t / GRIP.end)); sound.cue('cloth', 0, 1.2); view.hit(3); } pressed = on;
  view.held(grip, 0); if (grip <= 0) { gone = 1 / 60; line = 80; sound.hush(); sound.voice('girl_scream'); sound.cue('pgasp', .2); view.hit(8); }
}
/** Her hand is in his once more. This time he can hold it as long as he likes, and that is just it. Whoever lets the key go lets her go. */
function holdsOn(on: boolean) {
  if (on && !clasped) { sound.cue('cloth', 0, 1.1); view.hit(2); } if (!on && clasped) { if (t > LETGO.least) { go('lets'); hands.rumble(.4, 120); return; } view.hit(2); } clasped = on;
}
/** The picture stands still until he does it himself. */
function byHand(p: Panel, on: boolean) {
  const s = TALES[p].stops?.[stop]; early = on && !pressed ? 0 : early + 1 / 60; pressed = on; waits = !!s && t >= s.at; if (!s || !waits) return;
  t = s.at; const his = early <= EARLY, late = stood > (s.patience ?? Infinity); stood += 1 / 60;
  if (s.nothing) { if (his || numb) numb += 1 / 60; if (numb > s.nothing || late && !numb) { stop++; waits = false; stood = numb = 0; } return; } // he presses, and that is all
  if (his || late) { early = 9; stop++; waits = false; stood = 0; play(s); if (his) hands.rumble(s.patience ? .15 : .5, 90); return; }
  if (s.while) { const was = (stood - 1 / 60) % s.while.every; for (const n of s.while.notes) if (n.at >= was && n.at < was + 1 / 60) play(n); }
}
/** By the fire: the world waits, and he gives his word. */
function gives(w: World, v: Vows, pad: Pad) {
  v.tick(pad); for (const [name, pan, level, pitch] of v.says) sound.cue(name, pan, level, pitch); if (v.gives) { save.iron = w.purse.iron; w.swears(known()); store(save); hands.rumble(.8, 260); } if (v.undoes) { save.ropes = v.ropes; save.iron = w.purse.iron; w.swears(known()); store(save); hands.rumble(.5, 400); }
  if (v.shut) { vows = null; w.stretch?.hearths?.rises(w); }
}
/** By which fire he sits. */
const sits = (w: World) => w.place + (w.stretch?.hearths?.at ?? -1);
/** Before that he gives silver to the fire (growth.ts). */
function grows(w: World, g: Growth, pad: Pad) {
  g.tick(pad); for (const [name, pan, level, pitch] of g.says) sound.cue(name, pan, level, pitch);
  if (g.gives === 'grows') { w.grows(g.grown); save.grown = copy(g.grown); save.purse = w.purse.have; save.iron = w.purse.iron; store(save); hands.rumble(.6, 200); }
  if (g.gives === 'loan') { w.lent.loan = save.loan = g.loan; store(save); }
  if (g.gives === 'road') { travels(g.road!); return; }
  if (g.gives === 'word') { growth = null; vows = new Vows(save.oaths, owes(save, trial ? LENDS : 0), ['all', ...LIMBS.filter(l => (w.two.all(w) as readonly string[]).includes(l))], w.gifts, save.ropes, w.purse, g.limb); return; } if (g.shut) { growth = null; w.stretch?.hearths?.rises(w); }
}
function tick(pad: Pad) {
  const p = panel(); if (p && !view.ready(p, t)) return; // the film of this moment is still being unpacked: the story waits for it
  t += 1 / 60;
  if (p) {
    const s = TALES[p]; if (s.stops) byHand(p, pad.attack || pad.jump || pad.guard); while (line < s.notes.length && s.notes[line].at <= t) play(s.notes[line++]);
    if (p === 'slip') cling(pad.attack || pad.jump || pad.guard); if (p === 'parts') holdsOn(pad.attack || pad.jump || pad.guard); if (mode === p && t >= s.len) AFTER[p]();
  } else if (mode === 'play' && world && growth) { grows(world, growth, pad); } else if (mode === 'play' && world && vows) { gives(world, vows, pad); }
  else if (mode === 'play' && world) { dark = Math.max(0, dark - .012); world.step(pad); if (lessons.learned !== save.learned) lessons = new Lessons(save.learned); if (!world.turned && lessons.watch(world)) store(save); view.lesson = world.turned ? null : lessons.shown; listen(world); }
  else if (mode === 'title') { dark = Math.max(0, dark - .012); if (sings && t > sings) { sings = 0; sound.score.want(piece('whole', 1, .3)); } if (t > wait && !menu.page) menu.open('title'); }
  else if (mode === 'hub') {
    dark = Math.max(0, dark - .014); if (cut < 1 && t > 1.1) { if (!cut) sound.cue('scratch', 0, 1.2); cut = Math.min(1, cut + .055); }
    if (cut === 1 && line === 0 && opened.length && t > 1.9) { line = 1; sound.cue('eglow', 0, .9); sound.cue('under', 0, .7); } if (t > wait && !menu.page) { cut = 1; menu.open('wall'); }
  } else if (mode === 'ways') { dark = Math.max(0, dark - .03); if (t > wait && !menu.page) menu.open(trial ? 'legs' : 'ways'); }
  else if (mode === 'fall') {
    const high = !!world?.land, short = high || !!world?.night || !!world?.stretch?.leads; dark = Math.min(1, dark + (high ? .022 : short ? .016 : .01));
    if (t > 1 && line === 0) { line = 1; const l = short || world?.turned ? null : pact.fallen(); if (!l || !say(l)) sound.cue('under', 0, 1); }
    if (t > (high ? 1.5 : short ? 3 : 5.2) || t > (high ? .7 : 1.6) && (pad.attack || pad.jump)) again(); // whoever wants to go on doesn't have to wait
  } else if (mode === 'pass') { dark = Math.min(1, dark + .02); if (t > 1.6) onward(); }
  else if (mode === 'done') { // both of them have gone home, and it is over: now comes the morning
    dark = Math.min(1, dark + .012); if (line === 0) { line = 1; beds({ sea: .4 }, 3); save.at = FRESH.at; save.wave = 0; save.finished = POINTS.length; store(save); } if (t > 2.2) go('morning');
  }
  if (vows ? boughs.sees(vows) : boughs.leaves()) return; const on = mode === 'play' || mode === 'fall' ? world : null, all = () => view.tick(on, panel(), t); if (on) on.painted(all); else all();
}
function draw() {
  const p = panel(); view.hud.asked = []; if (p) root.classList.remove('scene');
  root.classList.toggle('skippable', skippable()); root.classList.toggle('fight', (mode === 'play' || mode === 'slip' || mode === 'parts' || !!p && !!TALES[p].stops) && !menu.page);
  if (mode === 'load' || mode === 'begin') { view.title(.8); view.begin((loaded[0] + loaded[1]) / 2, mode === 'begin'); }
  else if (mode === 'title') view.title(1 - dark); else if (mode === 'hub') view.wall(save.tries, save.wins[0] + save.wins[1] + save.wins[2], cut, 1 - dark); else if (mode === 'ways') { if (trial) view.title((1 - dark) * .4); else view.behind('gaol-far', (1 - dark) * .34); }
  else if (p === 'slip') { view.panel(p, t, Math.min(1, t / .5) * Math.max(0, Math.min(1, (3.6 - gone) / 1.2))); if (!gone) view.press(); }
  else if (p === 'parts') { view.panel(p, t, 1); if (!clasped && t > .6) view.hud.want(view.g, { keys: ['guard'], how: 'hold' }, 640, 640); else if (clasped && t > LETGO.shows) view.hud.want(view.g, { keys: ['guard'], how: 'mash' }, 640, 640); }
  else if (p) view.panel(p, t, TALES[p].cuts ? 1 : Math.min(1, t / (TALES[p].shots[0].fade ?? 1.2), TALES[p].opens ? 1 : (TALES[p].len - t) / .9));
  else if (world) { const w = world; view.hud.counted = !!growth; if (!vows || vows.open < 1) w.painted(() => view.draw(w)); if (vows) boughs.draw(vows, view.spot(w)); if (growth) tablet.draw(growth, w, view.spot(w)); view.dark(menu.page ? .62 : dark); }
  if (p && waits && !menu.page) { const s = TALES[p].stops!, next = s[stop + 1], mash = !!next && next.at - s[stop].at < .8 || stop > 0 && s[stop].at - s[stop - 1].at < .8; view.hud.want(view.g, numb ? { keys: ['attack'], how: 'press', now: true, part: 1e-4 } : { keys: ['attack'], how: mash ? 'mash' : 'press' }, 640, 640); } // the key goes down, and nothing answers
  view.recall.over(); if (p && menu.page) view.dark(.62); if (skippable() && remind > 0 && !menu.page && hands.held !== 'glass') view.hud.want(view.g, { keys: ['skip'], how: 'hold', part: holding }, 1236, 702);
  view.grid(); if (hands.held === 'glass') { const a = view.hud.asked.join(' '); if (root.dataset.ask !== a) root.dataset.ask = a; }
}
let still = false; const glass = new Glass(view.canvas);
function frame(now: number) {
  requestAnimationFrame(frame); if (still) return;
  const pad = hands.read(), gap = Math.min(100, now - last); last = now; view.hud.held = hands.held; view.hud.caps = hands.caps; view.hud.pad = pad;
  if (menu.page) { menu.read(pad, now); hands.spent(); }
  if (!menu.page || mode === 'title' || mode === 'hub' || mode === 'ways') { // a paused fight stands still
    bank += gap * (mode === 'play' && world && world.slow > 0 ? .38 : 1);
    while (bank >= TICK) { bank -= TICK; holds(); tick(pad); if (!menu.page) hands.spent(); }
  }
  draw(); sound.score.tick(); glass.show();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sound.sleep(); } else { sound.resume(); last = performance.now(); } });
draw(); requestAnimationFrame(frame);
view.dawn = over(save); void Promise.all([sound.load(p => { loaded[0] = p; }), view.load(p => { loaded[1] = p; })]).then(() => { dress(root, view.img.ui, view.frames.ui); if (mode !== 'load') return; mode = 'begin'; if (desk) hands.onPress(); }); // a browser wants a press before it lets anything be heard

// For automated play-throughs: stop the clock and turn it by hand.
(window as unknown as { __papa: unknown }).__papa = {
  hold: (v: boolean) => { still = v; }, /** Unpacks every film of these tales at once, so that their clocks can be turned without waiting. */ films: async (of: Panel | readonly Panel[] | null) => { const l = view.reels, all = [of ?? []].flat() as Panel[]; l.keep = false; l.want([]); if (all.length) { await l.all(all.flatMap(p => TALES[p].shots.map(s => s.pic)).filter(n => !view.img[n])); l.keep = true; } }, tick, draw, enter, remember, go, begin, title, toWall, newRun, stage, save, menu, sound, view, get world() { return world; }, get mode() { return mode; }, get t() { return t; }, get waits() { return waits; },
};
