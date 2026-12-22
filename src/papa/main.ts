// The story mode from its first picture to the end of the first chapter. Nothing here is ever written on screen.
import { MOVES } from './moves';
import { Hands } from './hands';
import { Sound } from './sound';
import { View } from './view';
import { World, type Pad } from './world';

type Mode = 'load' | 'begin' | 'home' | 'raid' | 'cell' | 'play' | 'fall' | 'pass' | 'end';
const TICK = 1000 / 60;
const root = document.querySelector<HTMLElement>('#papa')!, canvas = root.querySelector('canvas')!;
const view = new View(canvas), sound = new Sound(), hands = new Hands(root);
let mode: Mode = 'load', t = 0, world: World | null = null, dark = 1, bank = 0, last = 0, loaded = [0, 0], pressed = false, faint = false;

// Story pictures: what is heard, and when, in seconds.
type Panel = 'home' | 'raid' | 'cell';
const SCRIPT: Record<Panel, { len: number; next: () => void; beats: [number, () => void][] }> = {
  home: { len: 19.4, next: () => go('raid'), beats: [
    [.1, () => { sound.space(.06); sound.loop('hearth', .9, 1.5); sound.loop('sea', .12, 2); }],
    [1.3, () => void sound.voice('girl_song')],
    [10.7, () => void sound.voice('girl_papa')],
    [12.1, () => void sound.voice('papa_sleep')],
    [17.4, () => { sound.cue('toll', .5, .55); view.hit(0, 2); sound.loop('hearth', 0, 2); }],
  ] },
  raid: { len: 9.4, next: () => go('cell'), beats: [
    [.05, () => { sound.space(.1); sound.loop('hearth', 0, .1); sound.loop('sea', .5, 1); sound.cue('scene_raid', 0, 1); view.hit(.5, 8); }],
    [1.5, () => void sound.voice('girl_scream')],
    [3.6, () => { sound.voice('papa_no'); view.hit(.2, 6, true); }],
    [6, () => void sound.voice('girl_scream', true)],
    [7.8, () => { sound.cue('toll', 0, 1); view.hit(.25, 5); }],
  ] },
  cell: { len: 20.6, next: () => enter('village', { intro: true }), beats: [
    [.1, () => { sound.space(.3); sound.loop('sea', .15, 1); sound.cue('scene_cell', 0, .55); }],
    [1.5, () => void sound.voice('papa_count')],
    [11.4, () => void sound.voice('girl_hum', true)],
    [13.4, () => sound.loop('heart', .8, .4)],
    [16.8, () => { sound.cue('scream'); view.hit(.35, 8, true); }],
    [18.3, () => { sound.cue('chainbreak'); view.hit(.5, 12); }],
    [19.1, () => { sound.cue('chainbreak'); sound.cue('burst'); view.hit(1, 16); sound.loop('heart', 0, .2); }],
  ] },
};
const panel = () => mode in SCRIPT ? mode as Panel : null;
let line = 0;

function go(next: Mode) { mode = next; t = 0; line = 0; dark = next === 'play' || panel() ? 1 : dark; }
function enter(place: 'village' | 'church', opts: ConstructorParameters<typeof World>[1]) {
  world = new World(place, { seed: Date.now() % 100000, ...opts }); view.fresh(); faint = false; go('play');
  sound.space(place === 'church' ? .24 : .1); sound.loop('sea', place === 'church' ? .75 : .55, 2); sound.loop('heart', 0); sound.loop('hearth', 0);
  sound.loop('shore', place === 'village' ? .8 : 0, 2); sound.loop('boss', place === 'church' && !opts?.intro ? .8 : 0, 1);
}
function press() {
  void sound.wake();
  if (mode === 'begin' && !pressed) { pressed = true; void sound.wake().then(() => go('home')); }
  if (mode === 'end' && t > 3) { pressed = false; world = null; go('begin'); sound.loop('shore', 0, 1); }
}
function skip() {
  const p = panel();
  if (p) { if (t > .5) { sound.hush(); SCRIPT[p].next(); } }
  else if (mode === 'play' && world?.scene && world.scene.t > 20) { sound.hush(); world.skip(); }
}
hands.onPress = press; hands.onSkip = skip;
root.querySelector('.skip')!.addEventListener('click', skip);

function listen(w: World) {
  for (const b of w.beats) {
    view.react(b, w);
    if (b.k === 'cue') sound.cue(b.name, (b.x - w.cam - 320) / 420, 1);
    else if (b.k === 'voice') sound.voice(b.name, b.ghost);
    else if (b.k === 'lost') { go('fall'); sound.loop('boss', 0, 2); sound.loop('shore', 0, 2); }
    else if (b.k === 'cleared') go('pass');
    else if (b.k === 'end') { go('end'); }
  }
  w.beats = [];
  const h = w.hero, hum = h.hp > 0 ? MOVES.hero[h.move].hum : undefined;
  sound.loop('breath', hum === 'breath' ? .55 : 0, .3); sound.loop('drag', hum === 'drag' ? .8 : 0, .08);
  sound.loop('heart', h.hp > 0 && h.hp < 28 ? .75 : 0, .5);
  if (h.hp > 0 && h.hp < 28 && !faint && !w.scene) { faint = true; sound.voice('girl_hum', true); }
  if (w.place === 'church') sound.loop('boss', w.giant!.hp > 0 && (!w.scene || w.phase === 2 && w.scene.t > 730) ? .8 : 0, 1.4);
  if (w.place === 'church' && w.giant!.hp <= 0) sound.loop('shore', w.scene && w.scene.t > 640 ? .7 : 0, 3);
  hands.ready(w.rage >= 100); root.classList.toggle('scene', !!w.scene);
}
function tick(pad: Pad) {
  t += 1 / 60;
  const p = panel();
  if (p) {
    const s = SCRIPT[p]; while (line < s.beats.length && s.beats[line][0] <= t) s.beats[line++][1]();
    if (t >= s.len) s.next();
  } else if (mode === 'play' && world) { dark = Math.max(0, dark - .012); world.step(pad); listen(world); }
  else if (mode === 'fall' && world) {
    dark = Math.min(1, dark + .01);
    if (t > 1 && line === 0) { line = 1; sound.voice('girl_hum', true); }
    if (t > 4.6) { const w = world; if (w.place === 'church') enter('church', {}); else enter('village', w.wave < 0 ? {} : { wave: w.wave }); }
  } else if (mode === 'pass') { dark = Math.min(1, dark + .02); if (t > 1.6) enter('church', { intro: true }); }
  else if (mode === 'end') { dark = Math.min(1, dark + .006); }
  view.tick(mode === 'play' || mode === 'fall' || mode === 'end' ? world : null);
}
function draw() {
  const p = panel();
  root.classList.toggle('skippable', !!panel() || mode === 'play' && !!world?.scene); root.classList.toggle('fight', mode === 'play');
  if (mode === 'load' || mode === 'begin') { if (loaded[1] >= 1) view.panel('home', 0, 1); view.begin((loaded[0] + loaded[1]) / 2, mode === 'begin' && !pressed); }
  else if (p) view.panel(p, t / SCRIPT[p].len, Math.min(1, t / 1.2, (SCRIPT[p].len - t) / .9));
  else if (world) { view.draw(world); view.dark(dark); if (mode === 'end' && t > 4) view.begin(1, true); }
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
