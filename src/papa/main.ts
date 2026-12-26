// The story mode from its menu to the end of the first chapter. Nothing here is ever written on screen.
import { CHAIN } from './chain';
import { desk } from './desk';
import { MOVES, type Who } from './moves';
import type { Find } from './ends';
import { Glass } from './glass';
import { Hands } from './hands';
import { LIFT } from './kin';
import { Lessons } from './lesson';
import { Menu, type Host } from './menu';
import type { Night } from './night';
import { Pact } from './pact';
import type { From, Memory } from './past';
import { ended, FRESH, GIFTS, load, over, POINTS, reached, store, wields, win, type Point } from './save';
import { RISE, type Rise } from './rise';
import { LANDS, onward as past, setOut, type Run } from './run';
import { dress } from './signs';
import { Sound } from './sound';
import type { Den } from './den';
import type { Sunk } from './sunk';
import { underfoot } from './soles';
import { each, stretchOf } from './stretches';
import { TALES, type Note, type Panel } from './tale';
import { TIMES, ULTIS } from './ulti';
import { View } from './view';
import { ARMS, EMBER, PEAL, STREET, World, type Pad, type Place } from './world';

type Mode = 'load' | 'begin' | 'title' | Panel | 'play' | 'fall' | 'pass' | 'done' | 'hub' | 'ways';
const TICK = 1000 / 60;
const root = document.querySelector<HTMLElement>('#papa')!, canvas = root.querySelector('canvas')!;
const view = new View(canvas), sound = new Sound(), hands = new Hands(root), save = load();
let mode: Mode = 'load', t = 0, world: World | null = null, dark = 1, bank = 0, last = 0, loaded = [0, 0], faint = false, pact = new Pact(), line = 0;

/* ---------- what is heard underneath ---------- */
/** These loops and no others, each this loud. */
function beds(on: Record<string, number>, fade = 2) { for (const n of sound.playing()) if (!(n in on)) sound.loop(n, 0, fade); for (const [n, level] of Object.entries(on)) sound.loop(n, level, fade); }
/** What a keeper is fought to, when it is met on a run. */
const KEEPS: Partial<Record<Who, string>> = { giant: 'boss', mender: 'mourn', morrow: 'cage', sevrin: 'march', veyra: 'lament', yoke: 'brothers', stoker: 'stove' };
/** While he lays his brother down, or picks up his coals, nobody plays. It begins again when he screams. */
const lonely = (w: World) => /^(scream|pant)$/.test(w.yoke?.move ?? '') || !!w.stoker?.hp && w.phase === 2 && (w.scene?.t ?? 0) >= 176;
/** The street is nearly empty of music, every fight has its own, and it goes silent when somebody has to be heard. */
function music(w: World) {
  const g = w.giant, sc = w.scene; let want = '', level = .8, fade = 2;
  if (w.past) [want, level, fade] = w.past.tune(w);
  else if (w.stretch) { [want, level, fade] = w.stretch.tune?.(w) ?? [w.locked ? 'fight' : '', .8, .8]; for (const [n, k] of Object.entries(w.stretch.hum?.(w) ?? {})) if (n !== 'breath' && n !== 'heart') sound.loop(n, k, .5); } // his breath and his heart are his own as well: listen() asks both
  else if (w.raft) { const r = w.raft, p = r.part; want = p === 'maw' ? w.hero.hp > 0 ? 'maw' : '' : p === 'light' || r.shine !== null ? 'evening' : p === 'board' ? w.locked ? 'fight' : '' : /^(drift|loose|lands|free)$/.test(p) || p === 'won' && r.lamp ? 'shore' : ''; level = want === 'evening' ? .16 + (r.shine ?? 0) * .4 : want === 'shore' ? .5 : .9; fade = want === 'maw' ? .5 : want === 'fight' ? .8 : 3; } // the light brings the evening at home with it, and takes it away again
  else if (w.market) { const p = w.market.part; want = p === 'hoard' ? w.hero.hp > 0 && !sc ? 'market' : '' : p === 'fight' ? 'fight' : p === 'stalls' && !w.market.woken ? 'hope' : ''; level = want === 'hope' ? .62 : .92; fade = want === 'hope' ? 2.4 : want ? .5 : p === 'hers' || p === 'taken' ? 1.2 : 2.4; } // as soon as the first of them turns its head it is quiet
  else if (w.reeds) { const r = w.reeds, s = r.seeker.part; want = w.locked ? r.runs ? '' : 'fight' : r.part === 'post' || r.part === 'free' && w.mood !== 'hope' ? '' : 'hope'; level = want === 'hope' ? /^(looks|shows)$/.test(s) ? .28 : .7 : .85; fade = want === 'fight' || r.runs ? .4 : 2.2; } // while the other one calls its name nobody plays over it
  else if (w.lift) { const p = w.lift.part; want = w.hero.hp > 0 && /^(down|stop|ride)$/.test(p) ? 'lift' : ''; level = p === 'down' ? .7 : .92; fade = want ? 1.4 : .2; } // when the chain breaks nobody plays any more
  else if (w.quiet) fade = 2; // the place is his: nothing but the wind
  else if (w.run?.lair) { const k = w.boss; want = !k || k.hp <= 0 || sc ? '' : w.twin ? 'mirror' : w.mother.dark ? 'blind' : KEEPS[k.who] ?? 'boss'; if (sc && (sc.len === 128 || w.phase === 2 && w.up && w.boss && lonely(w))) want = KEEPS[w.boss!.who] ?? 'boss'; level = want === 'mourn' ? 1 : .92; fade = want ? .8 : 3; }
  else if (w.place === 'village') { want = w.locked ? 'fight' : 'theme'; level = w.locked ? .8 : 1; fade = w.locked ? .8 : 3; } // the one cello of the first picture. It has nobody to answer it
  else if (w.place === 'wreck') { want = w.met ? w.mender!.hp > 0 ? 'mourn' : '' : w.locked && !sc ? 'fight' : ''; level = want === 'mourn' ? 1 : .8; fade = 1.2; }
  else if (w.yoke ?? w.stoker) { const k = (w.yoke ?? w.stoker)!; want = w.up && k.hp > 0 && (!sc || lonely(w)) ? KEEPS[k.who]! : ''; level = .95; fade = want ? .6 : 2.4; }
  else if (w.place === 'cells') { want = w.locked ? 'fight' : ''; fade = .8; }
  else if (w.place === 'wheel') { want = !w.gaol.plea && (!sc || w.phase === 2 && sc.t > 380) ? 'cage' : ''; level = .95; fade = .8; } // on his knees he hears nothing but the water
  else if (w.place === 'foundry') { want = w.locked ? 'fight' : ''; fade = .8; }
  else if (w.mill) want = ''; // the count is all the music there is
  else if (w.place === 'crucible') { want = !w.smith.grasp && !sc ? 'march' : ''; level = .95; fade = .8; } // when the hands come there is only the water under the floor
  else if (w.place === 'flooded') { want = w.sevrin!.hp > 0 && (!sc || sc.t > 108) ? 'ember' : ''; level = .95; fade = .25; }
  else if (w.den) { want = w.locked ? 'fight' : ''; fade = .8; }
  else if (w.sunk || w.rise) want = ''; // his own heart, and what moves in the dark
  else if (w.night) want = ''; // only the fire, the lanterns and her
  else if (w.ruin) { const g = w.ruin.hang; want = w.gale ? sc ? '' : 'lament' : w.ruin.loose && w.hero.hp > 0 && !(g && g.held > 0) ? 'chase' : ''; level = .95; fade = want ? .35 : 1.6; } // while he holds him nobody plays
  else if (w.place === 'bridge') { want = w.locked ? 'fight' : ''; fade = .8; }
  else if (w.place === 'pier') { const n = w.mother; want = n.plea || sc || n.mercy > 0 || w.veyra!.hp <= 0 ? '' : n.dark ? 'blind' : 'lament'; level = want === 'blind' ? .8 : .95; fade = want === 'blind' ? 2 : .5; } // as long as she only asks, nobody plays
  else if (w.place === 'sea') { want = w.locked ? 'mirror' : ''; level = .9; fade = 1.2; }
  else if (w.place === 'deep') { const s = w.waif; want = sc || s.bare >= 0 ? '' : s.small ? 'hush' : s.known ? 'shore' : 'giant'; level = want === 'shore' ? .5 : .95; fade = want === 'giant' ? .6 : 3; } // while he hums nobody else plays, and least of all while she does
  else if (w.flood) { want = sc ? sc.len > 300 && sc.t > 60 ? 'shore' : '' : 'fight'; level = want === 'shore' ? .7 : .85; fade = want === 'fight' ? .3 : 3; }
  else if (g!.hp > 0) { want = !sc || w.phase === 2 && sc.t > 700 ? 'boss' : ''; fade = 1.4; } else { want = sc && sc.t > 440 ? 'shore' : ''; level = .7; fade = 3; }
  for (const n of ['theme', 'fight', 'boss', 'mourn', 'shore', 'cage', 'march', 'ember', 'lament', 'blind', 'mirror', 'giant', 'hush', 'brothers', 'stove', 'chase', 'evening', 'maw', 'market', 'lift', 'hope', 'cove', 'homeward']) sound.loop(n, n === want ? level : 0, n === want ? fade : w.raft?.part === 'dark' ? .1 : w.gaol.plea || w.smith.grasp || w.veyra || w.child ? .5 : 2.4);
  if (w.lift) { const l = w.lift; sound.loop('plunge', l.part === 'falls' ? 1 : l.part === 'brakes' ? .55 : 0, l.part === 'falls' ? .12 : .8); sound.loop('forge', .12 + .5 * Math.min(1, l.at / LIFT.deep), 1); }
  if (w.smith.grasp) { sound.loop('void', w.smith.grasp.t > 40 ? .9 : 0, 1); sound.loop('forge', Math.max(0, .5 - w.smith.grasp.depth * .5), 1); }
}
/** Now and then something far away: a beam gives, a gust, the storm. Never on a beat, never from the same side. */
const FAR: Record<Place, readonly (readonly [cue: string, level: number])[]> = { home: [['creak', .5], ['seastroke', .16]], village: [['creak', 1], ['creak', .7], ['wail', .7], ['thunder', .5]], hide: [['reedrush', .3], ['birds', .1], ['creak', .3]], cove: [['creak', .3], ['seastroke', .14], ['birds', .06]], hers: [['mdrip', .4], ['seastroke', .1]], reeds: [['reedrush', .4], ['reedrush', .3], ['birds', .16], ['creak', .5], ['wail', .3]], wreck: [['creak', 1], ['creak', .8], ['mdrip', 1.6], ['mdrip', 1.2], ['deep', .3]], church: [['creak', 1], ['thunder', .9], ['wail', .55], ['deep', .4]], cells: [['mdrip', 1.5], ['tmoan', .3], ['tmoan', .22], ['gchain', .3], ['jkeys', .22]], sunk: [['gurgle', .5], ['seachoir', .14], ['creak', .5], ['gchain', .25], ['deep', .3]], rise: [['gurgle', .4], ['creak', .4], ['gchain', .22], ['deep', .34], ['toll', .06]], raft: [['creak', 1], ['creak', .7], ['wail', .3], ['gchain', .16], ['toll', .1]], shells: [['chime', 1], ['chime', .7], ['creak', .6], ['murmur', .4], ['wail', .25]], lift: [['gchain', .3], ['creak', .9], ['wail', .6], ['ugroan', .22], ['hchain', .2]], den: [['mdrip', 1.4], ['mdrip', 1], ['creak', .5], ['gchain', .16]], wheel: [['gwheel', .3], ['mdrip', 1.5], ['creak', .8], ['thunder', .4]],
  night: [['pcrash', .22], ['creak', 1], ['wail', .5], ['palarm', .1], ['toll', .16]], foundry: [['vcount', .2], ['lsplash', .25], ['creak', .8], ['ugroan', .3], ['hchain', .25]], mill: [['hchain', .3], ['creak', .8], ['lsplash', .2]], crucible: [['creak', .8], ['hchain', .3], ['lsplash', .2]], flooded: [['mdrip', 1.6], ['creak', 1], ['thunder', .7], ['wail', .4]], bridge: [['thunder', .9], ['wail', .7], ['kshriek', .22], ['ycry', .18]], pier: [['thunder', .8], ['wail', .7], ['creak', .7]],
  sea: [['odrip', 1], ['creak', .7], ['nglow', .22], ['toll', .1], ['ocry', .1]], deep: [['odrip', 1], ['deep', .3]], ...each(p => p.far) };
let far = 4;
function around(w: World) {
  if ((far -= 1 / 60) > 0) return; far = 4 + Math.random() * 6;
  if (w.great || w.rise && (w.rise.shut >= 0 || w.rise.bereft >= 0 && w.rise.bereft < 240) || w.hide?.shut || w.carry?.lost || w.den?.part === 'silence' || w.raft && /^(wedge|asks|told|dark)$/.test(w.raft.part) || w.lift && /^(snaps|falls|brakes)$/.test(w.lift.part) || w.market && (/^(taken|burst)$/.test(w.market.part) || w.market.hears) || w.reeds && /^(looks|shows|hangs|sees)$/.test(w.reeds.seeker.part)) return; const l = FAR[w.place], [cue, level] = l[Math.random() * l.length | 0]; sound.cue(cue, (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .45), level);
}
function say(name: string, ghost = false) {
  const long = sound.voice(name, ghost); if (name.startsWith('demon')) view.hear(long);
  return long;
}
function play(n: Note) {
  if (n.hush) sound.hush();
  if (n.space !== undefined) sound.space(n.space);
  if (n.deaf !== undefined) sound.deafen(n.deaf);
  if (n.loop) sound.loop(n.loop, n.level ?? 1, n.fade);
  if (n.cue) sound.cue(n.cue, n.pan, n.level, n.pitch);
  if (n.voice) say(n.voice, n.ghost);
  if (n.quake) view.hit(n.quake);
}

/* ---------- the way through the chapter ---------- */
// Story pictures (tale.ts): what follows each of them.
const AFTER: Record<Panel, () => void> = { yard: () => { back(); dark = .4; }, home: () => go('raid'), raid: () => go('cell'), cell: () => go('deal'), deal: () => begin('village'), bell: () => begin('flood'), mine1: () => back(), mine2: () => back(), mine3: () => back(),
  gaol: () => enter('causeway', { intro: true }), wall: () => back(), slain: () => begin('out'), tower: () => begin('raft'),
  plate: () => enter('crucible', { intro: true }), sinks: () => enter('sluice', { intro: true }), slip: () => go('deep'), deep: () => begin('rise'),
  found: () => enter('pier', { half: 'plea' }), hollow: () => enter('pier', { half: 'plea' }), calm: () => begin('ebb'),
  her: () => remember('hers', () => { reached(save, 'song'); enter('deep', { half: 'song', intro: true }); }), back: () => enter('deep', { half: 'last', intro: true }), hold: () => go('sink'), sink: () => remember('carry', () => go('dawn')), dawn: () => go('done'), loose: () => toWays(),
};
let lessons = new Lessons(save.learned);
let pressed = false;
/** Which of the presses a picture waits for comes next, whether it waits right now and for how long, and how long a press that came too early still counts, in seconds. */
let stop = 0, waits = false, stood = 0, early = 9; const EARLY = .35;
/** Her hand: how much closer one press pulls her, how fast she slips, how much faster with every second, and after how many of them no press helps any more. */
const GRIP = { pull: .1, loss: .0026, more: .0011, end: 9.5, least: 4.2 } as const;
let grip = 1, gone = 0;
const panel = () => mode in AFTER ? mode as Panel : null;
function go(next: Mode) { mode = next; t = 0; line = 0; stop = 0; waits = false; stood = 0; early = 9; grip = .8; gone = 0; dark = next === 'play' || panel() ? 1 : dark; }
function enter(place: Place, opts: ConstructorParameters<typeof World>[1]) {
  if (!opts?.past) held = then = null;
  world = new World(place, { hard: save.hard, seed: Date.now() % 100000, gifts: save.gifts, rung: save.rung, roped: save.roped, lit: save.lit, flown: save.flown, arm: save.arm, spare: save.spare, finds: save.finds, first: place === 'foundry' && !save.arms.includes('shard') || place === 'bridge' && !save.arms.includes('quill'), ...opts, ...(place === 'night' ? { gifts: [] } : {}) }); if (!world.run) world.ulti = save.chosen; view.fresh(); faint = false; go('play');
  air.wet = ({ hide: .06, cove: .06, hers: .3, home: .08, village: .1, reeds: .07, wreck: .2, church: .24, cells: .24, sunk: .3, rise: .34, den: .26, raft: .1, shells: .2, lift: .3, wheel: .26, foundry: .22, mill: .28, crucible: .26, night: .1, flooded: .3, bridge: .12, pier: .14, sea: .16, deep: .2 , ...each(p => p.echo) }[place]); air.beds = ({ hide: { marsh: .7, wind: .1, sea: .1 }, cove: { sea: .5, lap: .3 }, hers: { gaol: .5, lap: .12 }, home: opts?.past === 'lost' ? { wind: .8, sea: .08 } : opts?.past ? { sea: .26 } : { sea: .34 }, village: { sea: .55, wind: .8 }, reeds: { marsh: 1, wind: .24, sea: .12 }, wreck: { hull: 1.2, sea: .16 }, church: { sea: .75, wind: .35, lap: .5 }, cells: { gaol: .9, lap: .25 }, sunk: { sunk: 1 }, rise: { abyss: 1 }, den: { gaol: .4, lap: .3 }, raft: { raft: 1, wind: .22 }, shells: { shellwind: 1, sea: .14 }, lift: { shaft: 1, forge: .12 }, wheel: { gaol: .6, hearth: .5, wind: .2 }, foundry: { forge: 1 }, mill: { mill: 1, forge: .4 }, crucible: { forge: 1 }, night: { blaze: 1, sea: .35, wind: .3 }, flooded: { flood: opts?.intro ? .7 : .9 }, bridge: opts?.fall ? { gale: 1, sea: .7, ruin: .5 } : { gale: 1, sea: .5 }, pier: opts?.half === 'dark' ? { gale: .3, sea: .3 } : { gale: opts?.half ? .8 : 1, sea: .6 }, sea: { stillsea: .8 }, deep: { stillsea: opts?.half ? .5 : .8, sea: .15 }, ...each(p => p.beds) }[place] as Record<string, number>); breathe();
}
/** What the place he is in sounds like, for when a picture has come in between. */
const air = { wet: 0, beds: {} as Record<string, number> };
function breathe(fade?: number) { sound.space(air.wet); beds(air.beds, fade); music(world!); }
/** A gift has cost him what it costs. He stands where he stood, and it goes on. */
function back() { go('play'); breathe(1.2); }
/* ---------- what he remembers ---------- */
/** The street he stands in while he is somewhere else, and what it sounds like there. Or what comes instead of it once he is back. Which memory it is, and where it took hold of him. */
let held: World | null = null, then: (() => void) | null = null, heard = { wet: 0, beds: {} as Record<string, number> }, lost: { of: Memory; from?: From } = { of: 'hide' };
const SCENE: Record<Memory, Place> = { hide: 'hide', cove: 'cove', hers: 'hers', lost: 'home', carry: 'home' };
/** It comes over him. He goes on standing where he stands, but it is evening, and years ago. */
function remember(of: Memory, after: (() => void) | null = null) {
  const w = after ? null : world, h = w?.hero, from = w && h ? { x: h.x, z: h.z, cam: w.cam } : undefined; view.recall.melts(from ? from.x - from.cam : 320, from ? STREET.top + from.z - 30 : 190, false, of === 'lost' || of === 'hers');
  heard = { ...air }; lost = { of, from }; enter(SCENE[of], { past: of, from }); held = w; then = after; dark = 0;
}
/** And then he only stands there again. In the reeds he has really walked about, looking for somebody. */
function wakes() {
  const w = world!, h = w.hero, [x, y] = w.past!.rests(w), after = then; view.recall.melts(x, y, true, lost.of === 'lost' || lost.of === 'hers'); if (after) { then = null; after(); return; }
  if (!held) return; world = held; held = null; if (w.hide) { const a = world.hero; a.x = h.x; a.z = h.z; a.face = h.face; world.cam = w.cam; } Object.assign(air, heard); view.fresh(); back(); dark = 0;
}
/** Begins at a point of the story and remembers it. In the village he goes on at the fight he had reached. */
function begin(at: Point, wave = 0) {
  if (at === 'home') { reached(save, at); pact = new Pact(); enter('home', {}); return; }
  // the anchor lies in his boat: until he has it, he comes with the blade he had
  const arm = save.arm, spare = save.spare, first = at === 'sea' && !save.arms.includes('anchor'); reached(save, at, wave);
  if (at === 'causeway' && !wave) { enter('village', { empty: true }); return; } if (at === 'sluice' && !wave) { beds({}, .6); go('sinks'); return; } if (stretchOf(at)) { enter(at as Place, wave ? { wave } : { intro: true }); return; }
  if (at === 'sunk' || at === 'rise') { enter(at, wave ? { wave } : { intro: true }); return; }
  if (at === 'reeds' || at === 'den' || at === 'raft' || at === 'shells' || at === 'lift') { enter(at, wave ? { wave } : { intro: true }); return; }
  if (at === 'mill') { enter('mill', wave ? { wave } : { intro: true }); return; } if (at === 'crucible') { beds({ forge: .8 }, 1); go('plate'); return; } if (at === 'night') { enter('night', wave ? { wave } : { intro: true }); return; }
  if (at === 'pier') { enter('pier', { intro: true }); return; } if (at === 'plea') { beds({ gale: .5, sea: .6 }, 1); go('found'); return; } if (at === 'gale') { enter('bridge', { fall: true, wave: 2 }); return; } if (at === 'ruin') { enter('bridge', wave ? { fall: true, wave } : { fall: true, intro: true }); return; }
  if (at === 'child') { enter('deep', { intro: true }); return; } if (at === 'song') { beds({ stillsea: .5 }, 1); go('her'); return; }
  if (at === 'risen') { enter('flooded', { intro: true }); return; }
  if (at === 'out') enter('cells', wave ? { out: save.spared ?? true, wave } : { out: save.spared ?? true, intro: true }); else if (at === 'wheel') enter(at, { intro: true });
  else if (at === 'village' || at === 'wreck' || at === 'cells' || at === 'foundry' || at === 'bridge' || at === 'sea') enter(at, { ...(first ? { arm, spare, first } : {}), ...(wave ? { wave } : { intro: true }) }); else enter('church', at === 'flood' ? { flood: true, intro: true } : { intro: true });
}
/* ---------- the run ---------- */
/** What the last run has opened, and how far the newest scratch on the wall has got. */
let opened: string[] = [], cut = 1;
/** His cell. With `r` a run has just ended there. */
function toWall(r?: Run, won = false) {
  opened = r ? ended(save, r, won) : opened; cut = r ? 0 : 1; world = null; view.fresh(); sound.space(.24); beds(won ? { gaol: .5, lap: .25, hush: .8 } : { gaol: .8, lap: .25 }, 2); go('hub'); wait = r ? 2.6 : .3; dark = 1;
}
function newRun() { if (save.run) ended(save, save.run, false); opened = []; save.run = setOut(Date.now(), save.marks, save.start, save.hard); store(save); beds({ sea: .3 }, .4); go('loose'); }
/** Where to? Into the sea there is only one way, and he knows it. */
function toWays() { if (save.run!.way) { stage(); return; } world = null; view.fresh(); sound.space(.1); beds({ sea: .45, wind: .3 }, 2); go('ways'); wait = .2; }
/** The street or the keeper he stands before. The run is kept as it was at the door, and he fights with a copy of it. */
function stage() { const r = save.run!, land = LANDS[r.way!.land]; r.hard = Math.min(r.hard, save.hard) as Run['hard']; store(save); enter(r.lair ? land.lair : land.street, { run: structuredClone(r) }); }
function further() { const w = world!, r = w.run!; if (past(r, w.hero.hp, w.rage)) { toWall(r, true); return; } save.run = r; store(save); if (r.way) stage(); else toWays(); }

/** One place is behind him: what comes next. */
function onward() { const w = world!; if (w.run) further(); else if (w.eve) { if (!save.learned.includes('walk')) save.learned.push('walk'); store(save); beds({}, 1.2); go('home'); } else if (w.empty) { beds({ sea: .55, wind: .8 }, 1); go('gaol'); } else if (w.place === 'causeway') begin('cells'); else if (w.place === 'village') begin('reeds'); else if (w.reeds) begin('wreck'); else if (w.place === 'wreck') begin('church'); else if (w.place === 'church') begin('causeway'); else if (w.place === 'foundry') begin('mill'); else if (w.mill) begin('rails'); else if (w.place === 'rails') begin('lift'); else if (w.lift) begin('vein'); else if (w.place === 'vein') begin('crucible'); else if (w.place === 'sluice') { beds({}, .8); begin('night'); } else if (w.rise) { const own = w.rise.own.length; begin('risen'); world!.rage = Math.min(100, 60 + own * 6); } else if (w.place === 'bridge') begin('pier'); else if (w.place === 'flooded') { win(save, 'ember', 'shade'); store(save); begin('shells'); } else if (w.market) begin('frost'); else if (w.place === 'frost') begin('bridge'); else if (w.place === 'wheel') { save.spared = w.gaol.mercy; win(save, 'chain', 'line'); store(save); if (save.spared) begin('out'); else { beds({ gaol: .2, lap: .5 }, 1); go('slain'); } } else if (w.place === 'sea') begin('child'); else if (w.den) begin('wheel'); else if (w.raft) begin('gate'); else if (w.place === 'gate') begin('foundry'); else if (w.place === 'ebb') begin('sea'); else if (w.out === null) begin('sunk'); else { beds({}, 1); go('tower'); } }
/** The shore. The menu comes up after `wait` seconds, or at the first press. */
let wait = 0;
function title(after = .5) { world = null; sound.anew(); view.dawn = over(save); wait = after; dark = 1; view.fresh(); sound.space(.1); beds(view.dawn ? { sea: .35, hush: .5 } : { sea: .4, wind: .3, theme: 1.4 }, 3); go('title'); }

/* ---------- the menu ---------- */
let sample = 0;
const host: Host = {
  save, pictures: view.img, pieces: on => view.pieces(on), figure: (...a) => view.figure(...a), flash: (...a) => view.levin.small(...a), cue: n => sound.cue(n),
  taste(what) { const now = performance.now(); if (what === 'music' || now - sample < (what === 'voice' ? 1400 : 120)) return; sample = now; if (what === 'voice') sound.voice('girl_papa'); else sound.cue('chainbreak', 0, .6); },
  begin(at) { menu.close(); hands.calm(); if (at) begin(at); else begin(save.at, save.wave); },
  resume() { menu.close(); hands.calm(); sound.resume(); sound.hold(false); last = performance.now(); }, fighting: () => mode === 'play' && !!world && !world.scene, lay: () => { hands.lay(save.keys); }, catch: on => hands.catch(on), held: () => hands.held, cap: (ask, on, small) => view.hud.drawn(ask, on, hands.written(on), small),
  restart() { this.resume(); again(); },
  leave() { const run = !!world?.run; menu.close(); hands.calm(); sound.resume(); sound.hold(false); sound.hush(); if (run || mode === 'ways') toWall(); else title(); },
  wall() { menu.close(); toWall(); }, setOut() { menu.close(); hands.calm(); newRun(); }, goOn() { menu.close(); hands.calm(); if (save.run!.layer || save.run!.way) toWays(); else go('loose'); },
  take(w) { menu.close(); hands.calm(); save.run!.way = w; stage(); }, get opened() { return opened; }, running: () => !!world?.run, now: () => world?.run ?? null,
  changed() { store(save); settle(); if (!world) return; world.hard = save.hard; if (world.run) world.run.hard = Math.min(world.run.hard, save.hard) as Run['hard']; else { world.ulti = save.chosen; world.arm = save.arm; world.two.spare = save.spare; } },
  quit: desk?.quit, full: desk?.full,
};
const menu = new Menu(root, host);
function settle() { sound.levels(save); view.calm = !save.shake; hands.lay(save.keys); }
function pause() { if (menu.page || !(mode === 'play' && world || panel())) return; sound.cue('mback'); sound.hold(true); if (skippable()) window.setTimeout(() => { if (menu.page && skippable()) sound.sleep(); }, 260); menu.open('pause'); }
/** The fight he fell in, from its beginning. If he fell on the way to it, still not from further back than where he has come from. */
function again() { const w = world!; if (w.past && !w.eve) { const h = held, t = then; enter(w.place, { past: lost.of, from: lost.from }); held = h; then = t; } else if (w.run) toWall(w.run); else if (w.ruin) enter('bridge', w.gale ? { fall: true, wave: 2 } : w.wave > 0 ? { fall: true, wave: 1 } : { fall: true }); else if (w.place === 'pier') enter('pier', w.phase === 2 ? { half: 'dark' } : {}); else if (w.place === 'deep') enter('deep', w.waif.small ? { half: 'last', intro: true } : w.waif.known ? { half: 'song' } : {}); else if (w.place !== 'church') { const n = Math.max(w.wave, save.at === w.place ? save.wave : 0); enter(w.place, { out: w.out, ...(n > 0 ? { wave: n } : {}) }); } else enter('church', w.flood ? { flood: true } : {}); }

const told = () => !!panel() || mode === 'play' && !!world?.scene, skippable = () => told() || mode === 'play' && !!world?.past && !world.eve;
/** How long the key that ends a scene has been held, 0 to 1, and for how long anybody is reminded that there is one. It ends one scene, and has to be let go before it ends another. */
let holding = 0, remind = 0, spent = false;
function holds() {
  if (!skippable() || menu.page) { holding = 0; remind = 0; return; } const busy = mode === 'slip', on = hands.skips && !(busy && hands.held === 'pad');
  if (!on) spent = false; holding = on && !spent ? holding + 1 / 46 : Math.max(0, holding - .08); if (on) remind = 60; else if (remind > 0) remind--; if (holding >= 1) { holding = 0; spent = true; skip(); }
}
function skip() {
  const p = panel();
  if (p) { if (t > .5) { sound.hush(); AFTER[p](); } } else if (mode === 'play' && world?.scene && world.scene.t > 20) { sound.hush(); world.skip(); }
  else if (mode === 'play' && world?.past && !world.eve && t > .5) { sound.hush(); wakes(); }
}
hands.onPress = () => { if (told() && !waits) remind = Math.max(remind, 110); void sound.wake(); if (mode === 'begin') title(); else if ((mode === 'title' || mode === 'hub') && !menu.page && t > .3) wait = 0; };
hands.onEnter = () => { if (menu.page) menu.pick(); };
hands.onPause = () => { if (menu.page) { if (/^(title|wall|ways)$/.test(menu.page)) menu.pick(); else menu.back(); } else pause(); };
// While the later chapters are being built, and only in the browser: 9 in the menu opens everything that can be won, 0 begins from nothing again.
if (!desk) hands.onKey = code => { if (menu.page !== 'title' || code !== 'Digit9' && code !== 'Digit0') return; if (code === 'Digit9') Object.assign(save, { reach: POINTS.length - 1, ultis: [...ULTIS], gifts: [...GIFTS], arms: [...ARMS], finished: POINTS.length }); else Object.assign(save, FRESH, { finds: [], learned: [], gifts: [], ultis: ['hand'], arms: ['sword'], wins: [0, 0, 0] }); sound.cue('mpick'); host.changed(); menu.open('title'); };
root.querySelector('.skip')!.addEventListener('click', skip); root.querySelector('.halt')!.addEventListener('click', pause);
settle();
// A mouse that lies still is out of the picture.
let resting = 0; const stir = () => { root.style.cursor = ''; clearTimeout(resting); resting = window.setTimeout(() => { root.style.cursor = 'none'; }, 2500); };
addEventListener('pointermove', stir); stir();

/* ---------- one tick ---------- */
function listen(w: World) {
  let paid = 0, kept: Panel | '' = '', dreams: Memory | '' = '', woke = false;
  for (const b of w.beats) {
    view.react(b, w);
    if (b.k === 'cue') { const pan = (b.x - w.cam - 320) / 420; const on = underfoot(w.place, b.name); if (on) for (const [n, l, p] of on) sound.cue(n, pan, l * (b.level ?? 1), p * (b.pitch ?? 1)); else sound.cue(b.name, pan, b.level ?? 1, b.pitch); }
    else if (b.k === 'voice') { say(b.name, b.ghost); if (b.name === 'girl_hum' || b.name === 'girl_song') sound.cue('under', 0, .8); }
    else if (b.k === 'shake') { if (save.shake && b.v >= 5) hands.rumble(Math.min(1, b.v / 14), 60 + b.v * 9); }
    else if (b.k === 'quiet') sound.hush();
    else if (b.k === 'lost') { go('fall'); beds({ sea: .4, wind: .3 }); }
    else if (b.k === 'home') { beds({ sea: .3 }, 1.5); go('hollow'); return; }
    else if (b.k === 'cleared') go('pass');
    else if (b.k === 'end' && w.run) { beds({ hush: .8, stillsea: .5 }, 2); go('pass'); }
    else if (b.k === 'turn') { if (!world!.run) { save.arm = b.arm; save.spare = b.spare; } store(save); if (b.strikes) hands.rumble(.5, 90); }
    else if (b.k === 'won') { if (b.gift) win(save, b.gift, b.ulti); if (b.arm) wields(save, b.arm); store(save); sound.cue('pact', 0, .8); hands.rumble(.8, 260); }
    else if (b.k === 'mine') paid = b.n; else if (b.k === 'seen') kept = b.pic; else if (b.k === 'past') dreams = b.of; else if (b.k === 'woke') woke = true; else if (b.k === 'found') { if (!save.finds.includes(b.name as Find)) save.finds.push(b.name as Find); store(save); }
    else if (b.k === 'end') {
      if (w.ruin) { remember('lost', () => { beds({ sea: .5 }, 2); go('calm'); }); return; } if (w.place === 'crucible') { begin('sluice'); return; } if (w.night) { go('slip'); return; } if (w.sunk) { begin('den'); return; }
      if (w.place === 'deep') { if (w.waif.small) { beds({ hush: .9, stillsea: .5 }, 2); go('hold'); } else if (w.waif.known) go('back'); else { reached(save, 'song'); beds({ stillsea: .5 }, 1.5); go('her'); } return; }
      if (w.place === 'pier') { begin(w.veyra!.hp <= 0 ? 'ruin' : 'plea'); return; }
      go('bell'); }
  }
  w.beats = []; if (mode !== 'play') return; if (paid) { beds({}, .3); go(`mine${paid}` as Panel); return; } if (kept) { go(kept); return; } if (dreams) { remember(dreams); return; } if (woke) { wakes(); return; }
  if (w.mill && !w.over) { const r = w.mill.ram; sound.loop('mill', w.mill.still || r.free >= 0 ? .16 : r.a ? .5 : 1, w.mill.still ? .5 : 1.4); }
  if (w.ruin) { const g = w.ruin.hang, hears = !!g && g.says >= 0 && g.took < 0; sound.loop('ruin', w.ruin.done || w.mood === 'hope' || hears ? 0 : Math.max(.3, Math.min(1.1, 1.5 - (w.hero.x - w.ruin.edge) / 330)), .4); if (g) { sound.loop('gale', hears ? .08 : 1, .5); sound.loop('sea', hears ? .3 : .7, .5); } }
  if (w.gale && save.at !== 'gale') reached(save, 'gale'); if (w.mother.dark) { sound.loop('gale', .3, 1.2); sound.loop('sea', .3, 1.2); }
  if (w.den) rooms(w.den);
  around(w); const l = w.run || w.past || w.den || w.raft || w.lift || w.market || w.reeds || w.night || w.sunk || w.rise || w.stretch ? null : pact.listen(w); if (l) say(l); sound.hold(!!w.great && w.great.t < TIMES[w.great.kind].free); music(w);
  if (!w.run && w.place !== 'church' && !w.sevrin && !w.veyra && !w.child && w.wave > save.wave) reached(save, w.ruin ? w.gale ? 'gale' : 'ruin' : w.out === null ? w.place as Point : 'out', w.wave); if (!w.run && (w.rung && !save.rung || w.roped && !save.roped || w.lit && !save.lit || w.flown && !save.flown)) { save.rung = w.rung; save.flown = w.flown; save.roped = w.roped; save.lit = w.lit; store(save); }
  const h = w.hero, hum = h.hp > 0 ? MOVES[h.who][h.move].hum : undefined; if (w.past) { if (w.wait) { sound.loop('void', w.wait.hum, 1.6); sound.loop('lap', w.wait.wet, .6); } if (w.carry?.lost) sound.loop('wind', w.carry.still ? .06 : .8, .5); sound.loop('breath', 0, .3); sound.loop('heart', 0, .5); hands.ready(NONE); root.classList.remove('scene', 'caught'); return; } if (w.night) { lurking(w, w.night); return; } if (w.sunk) { diving(w, w.sunk); return; } if (w.rise) { rising(w, w.rise); return; } if (w.stretch?.leads) { for (const n of ['breath', 'heart', 'drag']) sound.loop(n, 0, .5); hands.ready(NONE); root.classList.remove('scene', 'caught'); return; }
  const here = w.stretch?.hum?.(w); sound.loop('breath', Math.max(hum === 'breath' ? .55 : 0, here?.breath ?? 0), .3); sound.loop('drag', hum === 'drag' ? .8 : 0, .08);
  sound.loop('heart', h.hp > 0 ? Math.max(h.hp < 28 ? .75 : 0, here?.heart ?? 0) : 0, .5);
  if (h.hp > 0 && h.hp < 28 && !faint && !w.scene) { faint = true; sound.cue('under', 0, .8); }
  hands.other(w.two.spare); hands.ready({ full: w.rage >= 100, two: !!w.two.spare, other: !w.two.rest, bell: w.gifts.has('bell'), loud: w.rage >= PEAL.price, chain: w.gifts.has('chain'), long: w.rage >= CHAIN.price, ember: w.gifts.has('ember'), hot: w.rage >= EMBER.price && w.hot <= 0 }); root.classList.toggle('scene', !!w.scene); root.classList.toggle('caught', /^(caught|gripped|dragged|sink)$/.test(h.move));
}
/** Where he can't fight there is nothing for a thumb to press but the first few. */
const NONE = { full: false, two: false, other: false, bell: false, loud: false, chain: false, long: false, ember: false, hot: false };
/** That night: his heart, louder the nearer a light comes, and the many feet of those who march. */
function lurking(w: World, n: Night) {
  const h = w.hero, near = n.guards.reduce((d, g) => /^(down|claw)$/.test(g.state) ? d : Math.min(d, Math.abs(g.a.x - h.x)), 999), many = n.guards.filter(g => g.state === 'march').reduce((d, g) => Math.min(d, Math.abs(g.a.x - h.x)), 999);
  sound.loop('heart', n.guards.some(g => /^(spot|hunt|hold)$/.test(g.state)) || n.arms ? .95 : near < 260 ? .75 : .3, .5);
  sound.loop('many', n.arms ? Math.max(.25, Math.min(1.1, 1.5 - (h.x - n.edge) / 330)) : many < 640 ? 1.05 - many / 640 * .9 : 0, .5); hands.ready(NONE); root.classList.toggle('scene', !!w.scene); root.classList.toggle('caught', h.move === 'seized');
}
/** While he waits for an answer even the prison is quiet. The sea is heard as soon as her wall is open, the lamp as soon as there is one. */
function rooms(d: Den) { const k = d.part === 'silence' ? .12 : 1; sound.loop('gaol', .4 * k, .5); sound.loop('lap', .3 * k, .5); sound.loop('sea', d.lit[1] * .42 * k, 1); sound.loop('hearth', d.lit[2] * .4 * k, 1); }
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
/** The picture stands still until he does it himself. */
function byHand(p: Panel, on: boolean) {
  const s = TALES[p].stops?.[stop]; early = on && !pressed ? 0 : early + 1 / 60; pressed = on; waits = !!s && t >= s.at; if (!s || !waits) return;
  t = s.at; if (early <= EARLY) { early = 9; stop++; waits = false; stood = 0; play(s); hands.rumble(.5, 90); return; }
  if (s.while) { const was = stood % s.while.every; for (const n of s.while.notes) if (n.at >= was && n.at < was + 1 / 60) play(n); } stood += 1 / 60;
}
function tick(pad: Pad) {
  const p = panel(); if (p && !view.ready(p, t)) return; // the film of this moment is still being unpacked: the story waits for it
  t += 1 / 60;
  if (p) {
    const s = TALES[p]; if (s.stops) byHand(p, pad.attack || pad.jump || pad.guard); while (line < s.notes.length && s.notes[line].at <= t) play(s.notes[line++]);
    if (p === 'slip') cling(pad.attack || pad.jump || pad.guard); if (mode === p && t >= s.len) AFTER[p]();
  } else if (mode === 'play' && world) { dark = Math.max(0, dark - .012); world.step(pad); if (lessons.learned !== save.learned) lessons = new Lessons(save.learned); if (lessons.watch(world)) store(save); view.lesson = lessons.shown; listen(world); }
  else if (mode === 'title') { dark = Math.max(0, dark - .012); if (t > wait && !menu.page) menu.open('title'); }
  else if (mode === 'hub') {
    dark = Math.max(0, dark - .014); if (cut < 1 && t > 1.1) { if (!cut) sound.cue('scratch', 0, 1.2); cut = Math.min(1, cut + .055); }
    if (cut === 1 && line === 0 && opened.length && t > 1.9) { line = 1; sound.cue('eglow', 0, .9); sound.cue('under', 0, .7); } if (t > wait && !menu.page) { cut = 1; menu.open('wall'); }
  } else if (mode === 'ways') { dark = Math.max(0, dark - .03); if (t > wait && !menu.page) menu.open('ways'); }
  else if (mode === 'fall') {
    const short = !!world?.night || !!world?.stretch?.leads; dark = Math.min(1, dark + (short ? .016 : .01));
    if (t > 1 && line === 0) { line = 1; const l = short ? null : pact.fallen(); if (l) say(l); else sound.cue('under', 0, 1); }
    if (t > (short ? 3 : 5.2) || t > 1.6 && (pad.attack || pad.jump)) again(); // whoever wants to go on doesn't have to wait
  } else if (mode === 'pass') { dark = Math.min(1, dark + .02); if (t > 1.6) onward(); }
  else if (mode === 'done') { // the same shore, and nobody stands on it any more
    dark = Math.min(1, dark + .012); if (line === 0) { line = 1; beds({ sea: .4 }, 3); save.at = 'home'; save.wave = 0; save.finished = POINTS.length; store(save); } if (t > 2.6) title(11);
  }
  view.tick(mode === 'play' || mode === 'fall' ? world : null, panel(), t);
}
function draw() {
  const p = panel(); view.hud.asked = []; if (p) root.classList.remove('scene');
  root.classList.toggle('skippable', skippable()); root.classList.toggle('fight', (mode === 'play' || mode === 'slip' || !!p && !!TALES[p].stops) && !menu.page);
  if (mode === 'load' || mode === 'begin') { view.title(.8); view.begin((loaded[0] + loaded[1]) / 2, mode === 'begin'); }
  else if (mode === 'title') view.title(1 - dark); else if (mode === 'hub') view.wall(save.tries, save.wins[0] + save.wins[1] + save.wins[2], cut, 1 - dark); else if (mode === 'ways') view.behind('gaol-far', (1 - dark) * .34);
  else if (p === 'slip') { view.panel(p, t, Math.min(1, t / .5) * Math.max(0, Math.min(1, (3.6 - gone) / 1.2))); if (!gone) view.press(); }
  else if (p) view.panel(p, t, Math.min(1, t / (TALES[p].shots[0].fade ?? 1.2), (TALES[p].len - t) / .9));
  else if (world) { view.draw(world); view.dark(menu.page ? .62 : dark); }
  if (p && waits && !menu.page) { const s = TALES[p].stops!, next = s[stop + 1], mash = !!next && next.at - s[stop].at < .8 || stop > 0 && s[stop].at - s[stop - 1].at < .8; view.hud.want(view.g, { keys: ['attack'], how: mash ? 'mash' : 'press' }, 640, 640); }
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
  draw(); glass.show();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sound.sleep(); } else { sound.resume(); last = performance.now(); } });
draw(); requestAnimationFrame(frame);
view.dawn = over(save); void Promise.all([sound.load(p => { loaded[0] = p; }), view.load(p => { loaded[1] = p; })]).then(() => { dress(root, view.img.ui, view.frames.ui); if (mode !== 'load') return; mode = 'begin'; if (desk) hands.onPress(); }); // a browser wants a press before it lets anything be heard

// For automated play-throughs: stop the clock and turn it by hand.
(window as unknown as { __papa: unknown }).__papa = {
  hold: (v: boolean) => { still = v; }, /** Unpacks every film of a tale at once, so that its clock can be turned without waiting. */ films: async (p: Panel | null) => { const l = view.reels; l.keep = false; l.want([]); if (p) { await l.all(TALES[p].shots.map(s => s.pic).filter(n => !view.img[n])); l.keep = true; } }, tick, draw, enter, remember, go, begin, title, toWall, newRun, stage, save, menu, sound, view, get world() { return world; }, get mode() { return mode; }, get t() { return t; }, get waits() { return waits; },
};
