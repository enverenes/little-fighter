// The story mode from its first picture to the end of the first chapter. Nothing here is ever written on screen.
import { MOVES } from './moves';
import { Hands } from './hands';
import { Pact } from './pact';
import { Sound } from './sound';
import { TALES, type Note, type Panel } from './tale';
import { TIMES, ULTIS, type Ulti } from './ulti';
import { View } from './view';
import { World, type Pad } from './world';

type Mode = 'load' | 'begin' | Panel | 'play' | 'fall' | 'pass' | 'end';
const TICK = 1000 / 60;
const root = document.querySelector<HTMLElement>('#papa')!, canvas = root.querySelector('canvas')!;
const view = new View(canvas), sound = new Sound(), hands = new Hands(root);
let mode: Mode = 'load', t = 0, world: World | null = null, dark = 1, bank = 0, last = 0, loaded = [0, 0], pressed = false, faint = false, pact = new Pact();

// Story pictures (tale.ts): what follows each of them.
const AFTER: Record<Panel, () => void> = { home: () => go('raid'), raid: () => go('cell'), cell: () => go('deal'), deal: () => enter('village', { intro: true }), bell: () => go('end') };
/** For the owner to choose from: 1, 2 and 3 pick one of the three ideas for the full bar, and fill it. */
let ulti: Ulti = 'hand';
addEventListener('keydown', e => { const u = ULTIS[+e.key - 1]; if (!u) return; ulti = u; if (world) { world.ulti = u; world.rage = 100; } });
const panel = () => mode in AFTER ? mode as Panel : null;
function say(name: string, ghost = false) {
  const long = sound.voice(name, ghost); if (name.startsWith('demon')) view.hear(long);
  return long;
}
function play(n: Note) {
  if (n.space !== undefined) sound.space(n.space);
  if (n.loop) sound.loop(n.loop, n.level ?? 1, n.fade);
  if (n.cue) sound.cue(n.cue, n.pan, n.level);
  if (n.voice) say(n.voice, n.ghost);
  if (n.flash || n.quake) view.hit(n.flash ?? 0, n.quake ?? 0, n.red);
}
/** Now and then something far away: a beam gives, a gust, the storm. Never on a beat, never from the same side. */
const FAR: Record<'village' | 'church', readonly [cue: string, level: number][]> = { village: [['creak', 1], ['creak', .7], ['wail', .7], ['thunder', .5]], church: [['creak', 1], ['thunder', .9], ['wail', .55], ['deep', .4]] };
let far = 4;
function around(w: World) {
  if ((far -= 1 / 60) > 0) return; far = 4 + Math.random() * 6;
  if (w.great) return; const l = FAR[w.place], [cue, level] = l[Math.random() * l.length | 0]; sound.cue(cue, (Math.random() < .5 ? -1 : 1) * (.35 + Math.random() * .45), level);
}
let line = 0;

function go(next: Mode) { mode = next; t = 0; line = 0; dark = next === 'play' || panel() ? 1 : dark; }
function enter(place: 'village' | 'church', opts: ConstructorParameters<typeof World>[1]) {
  world = new World(place, { seed: Date.now() % 100000, ...opts }); world.ulti = ulti; view.fresh(); faint = false; go('play');
  sound.space(place === 'church' ? .24 : .1); sound.loop('sea', place === 'church' ? .75 : .55, 2); sound.loop('heart', 0); sound.loop('hearth', 0); sound.loop('void', 0); sound.loop('lap', place === 'church' ? .5 : 0, 1); sound.loop('wind', place === 'village' ? .8 : .35, 2);
  sound.loop('shore', place === 'village' ? .8 : 0, 2); sound.loop('boss', place === 'church' && !opts?.intro ? .8 : 0, 1);
}
function press() {
  void sound.wake();
  if (mode === 'begin' && !pressed) { pressed = true; pact = new Pact(); void sound.wake().then(() => go('home')); }
  if (mode === 'end' && t > 2) { pressed = false; go('begin'); }
}
function skip() {
  const p = panel();
  if (p) { if (t > .5) { sound.hush(); AFTER[p](); } }
  else if (mode === 'play' && world?.scene && world.scene.t > 20) { sound.hush(); world.skip(); }
}
hands.onPress = press; hands.onSkip = skip;
root.querySelector('.skip')!.addEventListener('click', skip);

function listen(w: World) {
  for (const b of w.beats) {
    view.react(b, w);
    if (b.k === 'cue') sound.cue(b.name, (b.x - w.cam - 320) / 420, 1, b.pitch);
    else if (b.k === 'voice') { say(b.name, b.ghost); if (b.name === 'girl_hum' || b.name === 'girl_song') sound.cue('under', 0, .8); }
    else if (b.k === 'lost') { go('fall'); sound.loop('boss', 0, 2); sound.loop('shore', 0, 2); }
    else if (b.k === 'cleared') go('pass');
    else if (b.k === 'end') { go('bell'); }
  }
  w.beats = []; around(w); if (mode === 'play') { const l = pact.listen(w); if (l) say(l); } sound.hold(!!w.great && w.great.t < TIMES[w.great.kind].free);
  const h = w.hero, hum = h.hp > 0 ? MOVES.hero[h.move].hum : undefined;
  sound.loop('breath', hum === 'breath' ? .55 : 0, .3); sound.loop('drag', hum === 'drag' ? .8 : 0, .08);
  sound.loop('heart', h.hp > 0 && h.hp < 28 ? .75 : 0, .5);
  if (h.hp > 0 && h.hp < 28 && !faint && !w.scene) { faint = true; sound.voice('girl_hum', true); sound.cue('under', 0, .6); }
  if (w.place === 'church') sound.loop('boss', w.giant!.hp > 0 && (!w.scene || w.phase === 2 && w.scene.t > 700) ? .8 : 0, 1.4);
  if (w.place === 'church' && w.giant!.hp <= 0) sound.loop('shore', w.scene && w.scene.t > 440 ? .7 : 0, 3);
  hands.ready(w.rage >= 100); root.classList.toggle('scene', !!w.scene);
}
function tick(pad: Pad) {
  t += 1 / 60;
  const p = panel();
  if (p) {
    const s = TALES[p]; while (line < s.notes.length && s.notes[line].at <= t) play(s.notes[line++]);
    if (t >= s.len) AFTER[p]();
  } else if (mode === 'play' && world) { dark = Math.max(0, dark - .012); world.step(pad); listen(world); }
  else if (mode === 'fall' && world) {
    dark = Math.min(1, dark + .01);
    if (t > 1 && line === 0) { line = 1; const l = pact.fallen(); if (l) say(l); else sound.voice('girl_hum', true); }
    if (t > 5.2) { const w = world; if (w.place === 'church') enter('church', {}); else enter('village', w.wave < 0 ? {} : { wave: w.wave }); }
  } else if (mode === 'pass') { dark = Math.min(1, dark + .02); if (t > 1.6) enter('church', { intro: true }); }
  else if (mode === 'end' && line === 0) { line = 1; world = null; for (const n of sound.playing()) sound.loop(n, 0, 2); }
  view.tick(mode === 'play' || mode === 'fall' ? world : null, panel(), t);
}
function draw() {
  const p = panel();
  root.classList.toggle('skippable', !!panel() || mode === 'play' && !!world?.scene); root.classList.toggle('fight', mode === 'play');
  if (mode === 'load' || mode === 'begin') { if (loaded[1] >= 1) view.panel('home', 0, 1); view.begin((loaded[0] + loaded[1]) / 2, mode === 'begin' && !pressed); }
  else if (p) view.panel(p, t, Math.min(1, t / (p === 'raid' ? .12 : 1.2), (TALES[p].len - t) / .9));
  else if (world) { view.draw(world); view.dark(dark); }
  else if (mode === 'end') { view.dark(1); if (t > 2) view.begin(1, true); }
}
let still = false;
function frame(now: number) {
  requestAnimationFrame(frame); if (still) return;
  const pad = hands.read(), gap = Math.min(100, now - last); last = now;
  bank += gap * (mode === 'play' && world && world.slow > 0 ? .38 : 1);
  while (bank >= TICK) { bank -= TICK; tick(pad); hands.spent(); }
  draw();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sound.sleep(); else { sound.resume(); last = performance.now(); } });
draw(); requestAnimationFrame(frame);
void Promise.all([sound.load(p => { loaded[0] = p; }), view.load(p => { loaded[1] = p; })]).then(() => { if (mode === 'load') mode = 'begin'; });

// For automated play-throughs: stop the clock and turn it by hand.
(window as unknown as { __papa: unknown }).__papa = {
  hold: (v: boolean) => { still = v; }, tick, draw, enter, go, sound, view, get world() { return world; }, get mode() { return mode; }, get t() { return t; },
};
