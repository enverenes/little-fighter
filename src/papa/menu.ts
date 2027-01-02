// The menu, the pause and the settings. Everything is a picture or a sign; the names in aria-label are only read aloud by screen readers.
import { FINE, grain } from './ink';
import { LIFT } from './kin';
import { MOVES, type Who } from './moves';
import { RISE } from './rise';
import { known, LANDS, LAYERS, signsOf, giveSign, TROVE, ways, type Run, type Way } from './run';
import { over, POINTS, wields, type Point, type Save } from './save';
import { each, placeAt, pointOf, stretchOf } from './stretches';
import { LENT } from './lent';
import { DEEDS, LAYS, written, type Ask, type Deed, type Held } from './hands';
import { sign, type Sign } from './signs';
import { FOLLOWS } from './two';
import { ULTIS } from './ulti';
import { ARMS, CELLS, HOLD, MIRROR, SEDGE, SPAN, STALLS, type Arm, type Pad, type Place } from './world';

export type Page = 'title' | 'map' | 'pause' | 'settings' | 'keys' | 'wall' | 'ways' | 'legs';
/** What the menu needs from the game around it. */
export interface Host {
  save: Save; pictures: Record<string, HTMLImageElement>;
  /** Where things stand on a picture that holds many. */
  pieces(on: 'mill' | 'raft' | 'lift' | 'sedge' | 'causeway' | 'rails'): Record<string, readonly number[]>;
  /** A glass float with something in it, its middle at x, y in pixels. */
  float(c: CanvasRenderingContext2D, sign: string, x: number, y: number): void;
  figure(c: CanvasRenderingContext2D, who: Who, pic: string, x: number, y: number, face?: 1 | -1): void;
  /** He on a small sheet as he goes in a flash, so long after he has gone. */
  flash(c: CanvasRenderingContext2D, pic: string, t: number): void;
  cue(name: string): void; taste(what: 'music' | 'voice' | 'fx'): void;
  /** Begin at a point of the story, or go on where he stood. */
  begin(at?: Point): void; resume(): void; restart(): void; leave(): void;
  /** To the wall in his cell, where the runs begin. From there: a new run, or on with the one he is on. */
  wall(): void; setOut(): void; goOn(): void;
  /** He takes this way out. */
  take(w: Way): void;
  /** The places the page has to be tried out, and into one of them. */
  legs(): readonly string[]; leg(p: string): void;
  /** What the last run has opened, until he sets out again. */
  opened: string[];
  /** Is he on a run now, and what he has on him at this moment. */
  running(): boolean; now(): Run | null;
  /** Something in the save changed: use it and keep it. */
  changed(): void;
  /** He stands in a fight, and not in a scene. */
  fighting(): boolean;
  /** The keys: use them as they are in the save now, tell which one is pressed next, and draw the one for something. */
  lay(): void; catch(on: ((code: string) => void) | null): void; held(): Held; cap(ask: Ask, on: Held, small?: boolean): HTMLCanvasElement;
  /** Only the desktop app has these two. */
  quit?: () => void; full?: () => void;
}
interface Item { el: HTMLElement; pick(): void; side?(way: 1 | -1): void }
/** What he can do beyond a plain press: the keys to press, and the moves that follow, played by himself. */
/** `short`: what the same keys do with the short blade in his hand, `quill`: with the feathers, `anchor`: with the anchor. */
const TRICKS: readonly { keys: readonly Deed[]; moves: readonly string[]; short?: readonly string[]; quill?: readonly string[]; anchor?: readonly string[]; gift?: string; two?: true; /** What the sea lends him: to ask for it, and to ask for another. */ sea?: 'asks' | 'next'; name: string }[] = [
  { name: 'The other blade', keys: ['attack', 'swap'], moves: [], two: true },
  { name: 'What the sea lends him', keys: ['up', 'rage'], moves: [], sea: 'asks' }, { name: 'Another of its things', keys: ['up', 'swap'], moves: [], sea: 'next' },
  { name: 'Four cuts', keys: ['attack', 'attack', 'attack', 'attack'], moves: ['cut1', 'cut2', 'cut3', 'cut4'], short: ['quick1', 'quick2', 'quick3', 'quick4'], quill: ['throw1', 'throw2', 'throw3', 'recall'], anchor: ['haul1', 'haul2', 'haul3'] },
  { name: 'Roll', keys: ['guard', 'right'], moves: ['roll'] }, { name: 'Dash', keys: ['guard', 'right', 'attack'], moves: ['roll', 'dash'], short: ['roll', 'stab'], quill: ['roll', 'graze'], anchor: ['roll', 'haul6'] }, { name: 'Dive', keys: ['jump', 'attack'], moves: ['crouch', 'dive', 'crash'], short: ['crouch', 'air5', 'drop', 'land'], quill: ['crouch', 'hail', 'drop', 'land'], anchor: ['crouch', 'heave', 'quake'] },
  { name: 'Once more out of the air', keys: ['jump', 'jump'], moves: ['crouch', 'rise', 'eddy', 'drop', 'land'], gift: 'eddy' }, { name: 'Throw a blow back', keys: ['guard'], moves: ['guard', 'block'] }, { name: 'Bell', keys: ['guard', 'attack'], moves: ['knell'], gift: 'bell' }, { name: 'Chain', keys: ['guard', 'jump'], moves: ['toss', 'reach', 'reel'], gift: 'chain' }, { name: 'Burning sword', keys: ['guard', 'rage'], moves: ['kindle', 'smoulder'], gift: 'ember' }, { name: 'Like lightning', keys: ['guard', 'right', 'jump'], moves: ['roll', 'flit'], gift: 'storm' }, { name: 'Full bar', keys: ['rage'], moves: ['howl'] },
];
const FIRST = 300, NEXT = 110; // ms until a held direction moves on again
/** With what a row of blows begins, whichever blade he holds. */
const FIRSTS: Record<Arm, string> = { sword: 'cut1', shard: 'quick1', quill: 'throw1', anchor: 'haul1' };
/** The parts in which he fights his way down a street: one dot for each fight. */
const FIGHTS: Partial<Record<Point, number>> = { chain: stretchOf('pit')!.parts, village: stretchOf('roofs')!.parts, reeds: stretchOf('marsh')!.parts, wreck: stretchOf('hulk')!.parts, cells: stretchOf('ward')!.parts, sunk: stretchOf('cistern')!.parts, den: 2, raft: stretchOf('tideway')!.parts, night: 5, rise: RISE.from.length, shells: STALLS.length + 1, bridge: SPAN.length, ruin: 2, sea: MIRROR.length, ...each(p => p.parts), causeway: stretchOf('mole')!.parts, gate: stretchOf('works')!.parts, foundry: stretchOf('works')!.parts, mill: stretchOf('works')!.parts, rails: stretchOf('delve')!.parts, lift: stretchOf('delve')!.parts, vein: stretchOf('delve')!.parts, crucible: stretchOf('delve')!.parts };
/** Where each chapter begins in POINTS. */
export const CHAPTERS = [0, POINTS.indexOf('causeway'), POINTS.indexOf('gate'), POINTS.indexOf('crucible') + 1, POINTS.indexOf('bridge'), POINTS.indexOf('sea')], COUNT = ['one', 'two', 'three', 'four', 'five', 'six'];
const LEVELS = ['calm', 'rough', 'wild'] as const;
/** What each land looks like from far away: its keeper. */
const FACE: Record<Way['land'], Point> = { shore: 'church', ship: 'wreck', gaol: 'wheel', forge: 'crucible', span: 'pier', sea: 'sea' };
const VOLUMES = ['music', 'voice', 'fx'] as const;

export class Menu {
  page: Page | null = null;
  private box: HTMLElement; private from: 'title' | 'pause' | 'wall' = 'title'; private items: Item[] = []; private at = 0; private since = 0;
  private was = { x: 0, z: 0, go: true, no: true }; private again = 0; private alive: ((time: number) => void)[] = []; private thumbs: Partial<Record<Point, HTMLCanvasElement>> = {};

  constructor(root: HTMLElement, private host: Host) { this.box = document.createElement('div'); this.box.className = 'menu'; root.append(this.box); }
  open(page: Page, on = 0) {
    if (page === 'title' || page === 'pause' || page === 'wall') this.from = page; this.host.catch(null); if (!this.page) { this.since = performance.now(); this.was.go = this.was.no = true; }
    this.page = page; this.items = []; this.alive = []; this.box.replaceChildren(); this.box.className = `menu open ${page} from-${this.from}`;
    ({ title: () => this.main(), map: () => this.map(), pause: () => this.pause(), settings: () => this.settings(), keys: () => this.keys(), wall: () => this.wall(), ways: () => this.ways(), legs: () => this.legs() })[page](); this.focus(on, true);
  }
  close() { this.host.catch(null); this.page = null; this.box.className = 'menu'; this.items = []; this.alive = []; }

  /* ---------- hands ---------- */
  /** Called for every picture on the screen while the menu is open. */
  read(p: Pad, now: number) {
    const x = Math.abs(p.x) > .4 ? Math.sign(p.x) : 0, z = Math.abs(p.z) > .4 ? Math.sign(p.z) : 0, go = p.attack || p.jump, w = this.was;
    if ((x || z) && (x !== w.x || z !== w.z || now > this.again)) { this.again = now + (x !== w.x || z !== w.z ? FIRST : NEXT); this.move(x, x ? 0 : z); }
    if (go && !w.go) this.pick(); else if (p.guard && !w.no) this.back();
    this.was = { x, z, go, no: p.guard }; for (const a of this.alive) a(now);
  }
  pick() { if (this.page && performance.now() - this.since > 200) this.items[this.at]?.pick(); }
  back() {
    if (!this.page || performance.now() - this.since < 200) return;
    if (this.page === 'keys') { this.host.cue('mback'); this.open('settings', this.items.length); } else if (this.page === 'settings' || this.page === 'map') { this.host.cue('mback'); this.open(this.from, this.page === 'map' ? 1 : 0); } else if (this.page === 'pause') this.host.resume(); else if (this.page === 'wall' || this.page === 'ways') this.yes(() => this.host.leave())();
  }
  private move(x: number, z: number) {
    const here = this.items[this.at]; if (x && here?.side) { here.side(x as 1 | -1); return; }
    const mid = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [hx, hy] = mid(here.el); let best = -1, d = 1e9;
    this.items.forEach((it, i) => { if (i === this.at) return; const [ix, iy] = mid(it.el), on = x ? (ix - hx) * x : (iy - hy) * z, off = Math.abs(x ? iy - hy : ix - hx); if (on > 6 && (z || off < it.el.offsetHeight * .5)) { const far = on + off * .6; if (far < d) { d = far; best = i; } } });
    if (best < 0 && this.page === 'map') { const n = this.items.length; best = x ? this.at + x : z > 0 ? 0 : n - 1; if (best < 0 || best >= n) return; } // past the last of a chapter the next one begins, and under the lowest is the first again
    if (best >= 0) this.focus(best);
  }
  private focus(i: number, quiet = false) {
    i = Math.max(0, Math.min(this.items.length - 1, i)); if (!quiet && i !== this.at) this.host.cue('mmove');
    this.items[this.at]?.el.classList.remove('on'); this.at = i; const el = this.items[i]?.el; el?.classList.add('on'); el?.focus({ preventScroll: true });
  }

  /* ---------- building blocks ---------- */
  private add(to: HTMLElement, el: HTMLElement, name: string, pick: () => void, side?: (way: 1 | -1) => void) {
    const n = this.items.length; el.setAttribute('aria-label', name); el.tabIndex = -1; this.items.push({ el, pick, side }); to.append(el);
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') this.focus(n); }); if (!side) el.addEventListener('click', () => { this.focus(n, true); this.pick(); }); return el;
  }
  private button(to: HTMLElement, s: Sign, name: string, act: () => void, cls = '') { const b = document.createElement('button'); b.className = 'iron ' + cls; b.innerHTML = sign(s, cls.includes('big') ? 2 : 1.5); return this.add(to, b, name, act); }
  private row(cls = '', to: HTMLElement = this.box) { const r = document.createElement('div'); r.className = 'row ' + cls; to.append(r); return r; }
  private no(el: HTMLElement) { this.host.cue('mback'); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
  private yes(act: () => void) { return () => { this.host.cue('mpick'); act(); }; }

  /* ---------- pages ---------- */
  /** His name and what there is to do. Whoever is here for the first time sees one thing to press, and hardly anything else. */
  private main() {
    const host = this.host, save = host.save, logo = document.createElement('div'); logo.className = 'logo'; this.box.append(logo); const top = this.row('tools');
    this.button(top, 'play', 'Go on', this.yes(() => host.begin()), 'big'); if (save.reach > 0) { this.button(top, 'map', 'The way so far', this.yes(() => this.open('map', POINTS.indexOf(save.at)))); if (over(save) || save.tries > 0) this.button(top, 'spiral', 'The way out, another one every time', this.yes(() => host.wall())); }
    this.button(top, 'gear', 'Settings', this.yes(() => this.open('settings'))); if (host.quit) this.button(top, 'door', 'Quit', this.yes(host.quit));
  }
  /** Every part of the story he has seen, a row for each chapter, and what he carries. */
  private map() {
    const host = this.host, save = host.save, map = document.createElement('div'); map.className = 'map'; this.box.append(map); const rows = CHAPTERS.map(() => this.row('', map));
    POINTS.forEach((p, i) => {
      const open = i <= save.reach, b = document.createElement('button'); b.className = `place ${open ? '' : 'shut'} ${p === save.at ? 'here' : ''}`; if (open) b.append(this.thumb(p)); else if (i === save.reach + 1) b.insertAdjacentHTML('beforeend', sign('lock'));
      if (p === save.at && FIGHTS[p]) { const d = this.row('dots', b); for (let k = 0; k < FIGHTS[p]!; k++) { const o = document.createElement('i'); if (k < save.wave) o.className = 'lit'; d.append(o); } }
      const at = CHAPTERS.filter(c => i >= c).length - 1; if (open) this.add(rows[at], b, `Chapter ${COUNT[at]}, part ${i - CHAPTERS[at] + 1}`, this.yes(() => host.begin(p))); else rows[at].append(b);
    });
    const low = this.row('tools'); this.button(low, 'back', 'Back', () => this.back()); this.carries(low);
  }
  private pause() {
    const host = this.host, run = host.running(), top = this.row('rest'); this.button(top, 'play', 'Go on', () => host.resume(), 'big'); if (!run && host.fighting()) this.button(top, 'again', 'Try this fight again', this.yes(() => host.restart()));
    this.button(top, host.held() === 'pad' ? 'pad' : 'board', 'Controls', this.yes(() => this.open('keys'))); this.button(top, 'gear', 'Settings', this.yes(() => this.open('settings'))); this.button(top, 'house', 'Leave', this.yes(() => host.leave())); if (run) this.carried(); else this.carries(this.row('tools'));
  }
  /** His blades and what his full bar lets loose, as far as there is a choice. */
  private carries(to: HTMLElement) { this.blades(to); if (this.host.save.ultis.length > 1) this.powers(to); }
  /** Everything he has on him on this run, large enough to read. */
  private carried() {
    const r = this.host.save.run!, w = this.host.now(), run = w ?? r, list = this.row('carried'); const put = (signs: readonly Sign[], n: number, cls: string) => { const d = document.createElement('div'); d.className = `mark ${cls}`; d.innerHTML = signs.map(s => sign(s, 1)).join('') + (n ? `<span class="row dots">${[1, 2, 3].map(i => `<i class="${i <= n ? 'lit' : ''}"></i>`).join('')}</span>` : ''); list.append(d); };
    for (const g of run.gifts) put([g], 0, 'gift'); put([run.ulti], 0, 'ulti');
    for (const s of run.scars) put(signsOf({ k: 'scar', when: s.when, what: s.what }).signs, s.n, 'scar');
    for (const [k, n] of Object.entries(run.more)) if (n) put(k === 'edge' ? ['attack', 'up'] : [k as Sign], k === 'heart' ? 0 : Math.min(3, n), 'more');
  }
  /** One, two or three skulls. */
  private levels(to: HTMLElement) {
    const s = this.host.save, names = ['Easy', 'Hard', 'Cruel'], all = LEVELS.map((l, i) => { const b = this.button(to, 'skull', names[i], () => { s.hard = i as Save['hard']; this.host.cue('mpick'); this.host.changed(); all.forEach((e, k) => e.classList.toggle('chosen', k === i)); }, `power level ${l} ${s.hard === i ? 'chosen' : ''}`); b.innerHTML = sign('skull', 1).repeat(i + 1); return b; }); return all;
  }
  /** His wall. Above, what can be found out there and what comes next. Below, the way out. */
  private wall() {
    const host = this.host, s = host.save, trove = this.row('trove'), open = known(s.marks); let next = true;
    for (const [i, t] of TROVE.entries()) {
      const d = document.createElement('div'), own = open.includes(t.opens); d.className = `find ${own ? 'own' : 'shut'} ${host.opened.includes(t.opens) ? 'new' : ''}`; d.innerHTML = sign(t.sign, 1); if (!own && next) { next = false; d.classList.add('next'); const from = i ? TROVE[i - 1].at : 0; d.style.setProperty('--part', String((s.marks - from) / (t.at - from))); } trove.append(d);
    }
    const low = this.row('tools'); this.button(low, 'play', s.run ? 'Go on' : 'Set out', this.yes(() => s.run ? host.goOn() : host.setOut()), 'big'); if (s.run) this.button(low, 'again', 'A new run', this.yes(() => host.setOut()));
    const arms = ARMS.filter(a => open.includes(a)); if (!s.run) { const names = { sword: 'The long sword', shard: 'The short blade', quill: 'The iron feathers', anchor: 'The anchor' }, all = arms.map(a => this.button(low, a, names[a], () => { s.start = a; host.cue('mpick'); host.changed(); all.forEach((e, i) => e.classList.toggle('chosen', arms[i] === a)); }, `power ${s.start === a ? 'chosen' : ''}`)); all[all.length - 1].classList.add('last'); }
    this.levels(low).forEach((b, i) => b.classList.toggle('won', s.wins[i] > 0)); this.button(low, 'house', 'Leave', this.yes(() => host.leave()), 'far');
  }
  /** Two ways out, as pictures: who waits there, what lies on the way, and whether somebody is on it who is worth more. */
  private ways() {
    const r = this.host.save.run!, path = this.row('path'); for (let i = 0; i < LAYERS; i++) { const d = document.createElement('i'); d.className = i < r.layer ? 'lit' : i === r.layer ? 'now' : ''; if (i === LAYERS - 1) d.classList.add('end'); path.append(d); }
    const two = this.row('two'); for (const w of ways(r)) {
      const b = document.createElement('button'), gift = LANDS[w.land].gift; b.className = `way ${w.grim ? 'grim' : ''}`; b.append(this.thumb(FACE[w.land], w.other)); const give = this.row('gives', b); give.innerHTML = `${w.grim ? `<span class="skull">${sign('skull')}</span>` : ''}<span>${sign(giveSign(w.gives))}${w.gives === 'scar' ? '' : sign('up', 1)}</span>${gift ? `<span class="gift">${sign(gift)}</span>` : ''}`;
      this.add(two, b, `The way to the ${w.land}`, this.yes(() => this.host.take(w)));
    }
    this.button(this.row('tools'), 'house', 'Leave', this.yes(() => this.host.leave()));
  }
  /** What there is to be tried out, as pictures. */
  private legs() { const all = this.host.legs(), each = all.length > 6 ? 4 : Math.min(3, all.length), row = () => this.row(each > 3 ? 'two four' : 'two'); let two = row(); for (const [i, p] of all.entries()) { if (i && i % each === 0) two = row(); const b = document.createElement('button'); b.className = 'way'; const [at, part] = p.split(':'); b.append(this.thumb(part ? 'flood' : pointOf(at) as Point)); this.add(two, b, part ? 'To the bells' : `To the ${pointOf(at)}`, this.yes(() => this.host.leg(p))); } }
  /** What he fights with: the one in his hand has the key for a blow under it, the one on his back the key that changes them. Until he has beaten himself a second blade there is nothing to choose. */
  private blades(to: HTMLElement) {
    const s = this.host.save, names = { sword: 'The long sword', shard: 'The short blade', quill: 'The iron feathers', anchor: 'The anchor' }; if (s.arms.length < 2) return;
    const own = ARMS.filter(a => s.arms.includes(a)), all = own.map(a => this.button(to, a, names[a], () => { wields(s, a); this.host.cue('mpick'); this.host.changed(); show(); }, 'power')), show = () => all.forEach((e, i) => { const a = own[i], k = s.arm === a ? 'attack' : s.spare === a ? 'swap' : null; e.classList.toggle('chosen', k === 'attack'); e.classList.toggle('back', k === 'swap'); e.querySelector('.cap')?.remove(); if (k && this.host.held() !== 'glass') e.append(this.host.cap(k, this.host.held() === 'pad' ? 'pad' : 'keys', true)); }); show(); all[all.length - 1].classList.add('last');
  }
  /** What his full bar lets loose: one of those he has won. */
  private powers(to: HTMLElement) {
    const s = this.host.save, all: HTMLElement[] = [], names = { hand: 'The hand', line: 'The single cut', shade: 'The shadow' };
    for (const u of ULTIS) {
      const own = s.ultis.includes(u); if (!own) continue; const b = this.button(to, u, names[u], () => { if (!own) { this.no(b); return; } s.chosen = u; this.host.cue('mpick'); this.host.changed(); all.forEach((e, i) => e.classList.toggle('chosen', ULTIS[i] === u)); }, `power ${own ? '' : 'shut'} ${s.chosen === u ? 'chosen' : ''}`); all.push(b);
    }
  }
  private settings() {
    const s = this.host.save, names = { music: 'Music', voice: 'Voices', fx: 'Effects' };
    for (const k of VOLUMES) {
      const r = document.createElement('div'); r.className = 'slide'; r.setAttribute('role', 'slider'); r.setAttribute('aria-valuemin', '0'); r.setAttribute('aria-valuemax', '10'); r.innerHTML = sign(k, 1); const bar = this.row('pips', r), pips = Array.from({ length: 10 }, () => bar.appendChild(document.createElement('i')));
      const show = () => { const v = Math.round(s[k] * 10); r.setAttribute('aria-valuenow', String(v)); pips.forEach((p, i) => { p.className = i < v ? 'lit' : ''; }); }, set = (v: number) => { v = Math.max(0, Math.min(10, v)) / 10; if (v === s[k]) return; s[k] = v; show(); this.host.changed(); this.host.taste(k); };
      const n = this.items.length; this.add(this.box, r, names[k], () => set(s[k] >= 1 ? 0 : Math.round(s[k] * 10) + 1), way => set(Math.round(s[k] * 10) + way)); show();
      const at = (e: PointerEvent) => { const q = bar.getBoundingClientRect(); set(Math.round((e.clientX - q.left) / q.width * 10 + .3)); }; r.addEventListener('pointerdown', e => { this.focus(n, true); r.setPointerCapture(e.pointerId); at(e); }); r.addEventListener('pointermove', e => { if (r.hasPointerCapture(e.pointerId)) at(e); });
    }
    this.levels(this.row('sea'));
    const low = this.row('tools');
    this.button(low, 'back', 'Back', () => this.back());
    const shake = this.button(low, 'shake', 'Shaking', () => { s.shake = !s.shake; this.host.cue('mpick'); shake.classList.toggle('chosen', s.shake); this.host.changed(); }, `far ${s.shake ? 'chosen' : ''}`);
    const full = this.host.full;
    if (full) this.button(low, 'full', 'Full screen', this.yes(full)); else if (document.fullscreenEnabled) this.button(low, 'full', 'Full screen', () => { this.host.cue('mpick'); void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); });
    this.button(low, this.host.held() === 'pad' ? 'pad' : 'board', 'Controls', this.yes(() => this.open('keys')));
  }
  /** Which key does what. Every plate holds one thing he can do, the key for it and the button on a controller; pressed, it waits for another key. Below: what comes out when keys belong together. */
  private keys() {
    const host = this.host, s = host.save, grid = this.row('deeds'), draw: (() => void)[] = []; let asked: HTMLElement | null = null;
    const does: Record<Deed, Sign> = { attack: 'attack', jump: 'jump', guard: 'guard', rage: 'rage', swap: 'swap', left: 'left', right: 'right', up: 'up', down: 'down' }, all = () => { for (const d of draw) d(); };
    for (const d of DEEDS) {
      const b = document.createElement('button'); b.className = 'iron deed'; if (d === 'left') b.classList.add('gap');
      const show = () => { b.innerHTML = d === 'left' || d === 'right' || d === 'up' || d === 'down' ? '' : sign(does[d], 1); b.append(host.cap(d, 'keys')); if (!b.children[1]) { /* an arrow needs no second sign */ } else b.append(host.cap(d, 'pad', true)); }; draw.push(show); show();
      this.add(grid, b, `Another key for: ${d}`, () => {
        host.cue('mpick'); asked?.classList.remove('waits'); asked = b; b.classList.add('waits');
        host.catch(code => { asked = null; b.classList.remove('waits'); host.catch(null); this.since = performance.now(); if (code === 'Escape' || !written(code) || code === 'Enter') { this.no(b); return; } const other = DEEDS.find(o => s.keys[o] === code), keys = { ...s.keys }; if (other) keys[other] = s.keys[d]; keys[d] = code; s.keys = keys; host.cue('mpick'); host.lay(); host.changed(); all(); tell(); });
      });
    }
    this.button(grid, 'palm', 'The other hand', () => { s.keys = { ...LAYS[LAYS[0].left === s.keys.left ? 1 : 0] }; host.cue('mpick'); host.lay(); host.changed(); all(); tell(); }, 'gap');
    const tricks = this.row('tricks'), told: (() => void)[] = [], tell = () => { for (const t of told) t(); };
    for (const t of TRICKS) {
      if (t.gift && !s.gifts.includes(t.gift) || t.two && !s.spare || t.sea && s.lent.length < (t.sea === 'next' ? 2 : 1)) continue; const d = document.createElement('div'); d.className = 'trick'; d.setAttribute('aria-label', t.name); const c = document.createElement('canvas'); c.width = 132 * FINE; c.height = 84 * FINE; d.append(c);
      const r = this.row('', d), put = () => { r.replaceChildren(...t.keys.map(k => host.cap(k, host.held() === 'pad' ? 'pad' : 'keys', true))); }; told.push(put); put(); tricks.append(d);
      if (t.sea === 'next') { const g = c.getContext('2d')!; g.imageSmoothingEnabled = false; this.alive.push(now => { g.clearRect(0, 0, c.width, c.height); host.float(g, LENT[s.lent[Math.floor(now / 900) % s.lent.length]].sign, c.width / 2, c.height / 2 + 16); }); continue; }
      const steps = (t.sea ? [LENT[s.loan ?? s.lent[0]].move] : t.two ? [FIRSTS[s.arm], FOLLOWS[s.spare!]] : s.arm === 'shard' && t.short || s.arm === 'quill' && t.quill || s.arm === 'anchor' && t.anchor || t.moves).flatMap(m => MOVES.hero[m].steps), rings = steps.findIndex(q => q.cue?.includes('knell')), all = (l: typeof steps) => l.reduce((a, q) => a + Math.min(q.ticks, 14), 0), long = all(steps) + 50, off = steps.findIndex(q => q.gone), gone = all(steps.slice(0, Math.max(0, off))), g = c.getContext('2d')!; g.scale(FINE, FINE); g.imageSmoothingEnabled = false;
      this.alive.push(now => { const at = Math.floor(now / 1000 * 50) % long; let k = at, i = 0; while (i < steps.length && k >= Math.min(steps[i].ticks, 14)) k -= Math.min(steps[i++].ticks, 14); g.clearRect(0, 0, 132, 84); const pic = i < steps.length ? steps[i].pic : MOVES.hero.idle.steps[0].pic; if (off < 0) host.figure(g, 'hero', pic, 58, 76); else host.flash(g, pic, at - gone); if (t.gift === 'bell' && i > rings) g.drawImage(host.pictures.knell, 74, 20, 55, 56); });
    }
    this.button(this.row('tools'), 'back', 'Back', () => this.back());
  }

  /** A small picture of each part of the chapter, put together from what the game itself paints. */
  private thumb(p: Point, other = false) {
    const key = (p + (other ? '+' : '')) as Point, done = this.thumbs[key]; if (done) return done;
    const o = document.createElement('canvas'), c = o.getContext('2d')!, I = this.host.pictures; o.width = 640; o.height = 360;
    if (p === 'home' || p === 'chain') { c.imageSmoothingEnabled = false; c.drawImage(I[p === 'home' ? 'home-bed' : 'cell-bound'], 40, 15, 240, 135, 0, 0, 640, 360); return this.thumbs[p] = o; }
    const still = p === 'flood' ? 'belfry-bells' : p === 'wheel' ? 'tread-fight' : p === 'out' ? 'tread-loose' : p === 'foundry' ? 'works-fire' : p === 'mill' ? 'works-maul' : p === 'lift' ? 'delve-fall' : p === 'vein' ? 'delve-ore' : p === 'crucible' ? 'delve-bowl' : stretchOf(placeAt(p))?.thumb.still; if (still) { c.imageSmoothingEnabled = false; c.drawImage(I[still], 0, 0, 640, 360); return this.thumbs[key] = o; }
    const place = p === 'flood' ? 'church' : p === 'out' ? 'cells' : p === 'risen' ? 'flooded' : p === 'plea' ? 'pier' : p === 'ruin' || p === 'gale' ? 'bridge' : p === 'child' || p === 'keeper' || p === 'turned' ? 'deep' : p === 'village' ? 'roofs' : p, line = { village: 224, reeds: 238, wreck: 226, church: 240, cells: 240, sunk: 299, rise: 0, den: 240, raft: 218, wheel: 236, foundry: 240, mill: 251, crucible: 240, night: 224, flooded: 240, shells: 240, lift: 252, bridge: 240, pier: 240, sea: 225, deep: 237, ...each(p => p.line) }[place]; c.imageSmoothingEnabled = false; c.setTransform(FINE, 0, 0, FINE, -130 * FINE, -148 * FINE);
    const wide = (im: HTMLImageElement, x: number, y: number) => c.drawImage(im, x, y, im.width / FINE, im.height / FINE); if (p === 'ruin') { this.fallen(c); return this.thumbs[key] = o; } if (p === 'gale') { c.drawImage(I['fall-far'], -330, 0, 1080, 360); c.fillStyle = 'rgba(5,4,16,.5)'; c.fillRect(0, 236, 640, 130); } else if (p === 'lift') this.lowered(c); else if (p === 'rise') this.drawn(c); else wide(I[place + '-far'], { village: -300, reeds: -60, wreck: -170, church: -100, cells: p === 'out' ? -420 : 0, sunk: -250, rise: 0, den: -250, raft: -20, wheel: -230, foundry: -420, mill: -300, crucible: -250, night: -20, flooded: 0, shells: -16, lift: 0, bridge: -330, pier: -210, sea: -250, deep: -250, ...each(p => p.thumb.pan) }[place], 0); if (p !== 'sunk' && p !== 'lift' && p !== 'rise') wide(I[place + '-floor'], place === 'sea' || place === 'deep' ? -250 : 0, line); const put = (who: Who, pic: string, x: number, y: number, face: 1 | -1 = -1) => this.host.figure(c, who, pic, x, y, face);
    const own = stretchOf(placeAt(p)); for (const n of own?.thumb.over ?? []) { c.fillStyle = 'rgba(2,4,8,.4)'; c.fillRect(0, 0, 640, 360); c.drawImage(I[n], own!.thumb.pan, 0); }
    for (const [who, pic, x, y, face] of own?.thumb.put ?? []) put(who, pic, x, y, face);
    if (p === 'reeds') this.hidden(c);
    if (p === 'wreck') { put('mender', 'nc6', 365, 300); put('hero', MOVES.hero.hold.steps[0].pic, 215, 306, 1); }
    if (p === 'church') { put('giant', 'gw0', 350, 304); put('hero', MOVES.hero.idle.steps[0].pic, 215, 306, 1); }
    if (p === 'flood') { put('bearer', 'bw1', 385, 292); put('fisher', 'fw7', 340, 302); put('hound', 'hha1', 180, 298, 1); c.fillStyle = 'rgba(20,130,140,.28)'; c.fillRect(0, 0, 640, 400); put('hero', MOVES.hero.hold.steps[0].pic, 262, 306, 1); c.globalAlpha = .8; c.drawImage(I.knell, 215, 135, 147, 150); }
    if (p === 'cells') { put('jailer', 'ja7', 372, 292); put('wretch', 'ta3', 300, 306); put('hero', MOVES.hero.hold.steps[0].pic, 205, 304, 1); }
    if (p === 'sunk') { c.fillStyle = 'rgba(2,14,18,.34)'; c.fillRect(0, 0, 640, 400); for (let i = 30; i >= 1; i--) put('eel', i < 8 ? `ea${i - 1}` : i < 15 ? `eb${i - 8}` : `ec${(i - 15) % 7}`, 338 + i * 8, 236 + Math.sin(i / 5) * 9); put('eel', 'eh2', 338, 238); put('diver', 'dv9', 226, 240, 1); }
    if (p === 'den') { put('boy', 'ba10', 392, 298, -1); put('hero', MOVES.hero.lower.steps[0].pic, 226, 306, 1); }
    if (p === 'raft') { const m = this.host.pieces('raft'), piece = (n: string, x: number, y: number) => { const q = m[n]; c.drawImage(I.raft, q[0], q[1], q[2], q[3], x - q[4] / FINE, y - q[5] / FINE, q[2] / FINE, q[3] / FINE); }; for (const n of ['left', 'mid', 'right']) piece(n, -10, 254); piece('mast', 226, 270); piece('lamp', 258, 197); put('angler', 'xd2', 452, 304); put('hero', MOVES.hero.hold.steps[0].pic, 322, 306, 1); put('boy', 'ba10', 246, 272, 1); }
    if (p === 'causeway') { const m = this.host.pieces('causeway'), piece = (n: string, x: number, y: number) => { const q = m[n]; if (q) c.drawImage(I.causeway, q[0], q[1], q[2], q[3], x - q[4] / FINE, y - q[5] / FINE, q[2] / FINE, q[3] / FINE); }; piece('lit', 236, 284); piece('fire0', 236, 284); put('hero', MOVES.hero.walk.steps[0].pic, 326, 306, 1); piece('hand0', 339, 276); }
    if (p === 'wheel') { if (other) put('yoke', 'qa9', 340, 304); else put('morrow', 'oa7', 352, 304); put('hero', MOVES.hero.idle.steps[0].pic, 205, 308, 1); }
    if (p === 'out') { put('jailer', 'jb4', 372, 296, -1); put('hero', 'Ch30', 222, 304, 1); }
    if (p === 'foundry') { put('husk', 'ua8', 340, 304); put('ladler', 'la7', 400, 290); put('hero', MOVES.hero.hold.steps[0].pic, 212, 306, 1); }
    if (p === 'mill') { const f = I.mill, m = this.host.pieces('mill'), piece = (n: string, x: number, y: number) => { const q = m[n]; c.drawImage(f, q[0], q[1], q[2], q[3], x - q[4] / FINE, y - q[5] / FINE, q[2] / FINE, q[3] / FINE); }; piece('rod', 366, 170); piece('head', 366, 276); piece('small', 452, 300); put('hero', 'O22', 240, 312, 1); }
    if (p === 'rails') { const m = this.host.pieces('rails'), piece = (n: string, x: number, y: number) => { const q = m[n]; c.drawImage(I.rails, q[0], q[1], q[2], q[3], x - q[4] / FINE, y - q[5] / FINE, q[2] / FINE, q[3] / FINE); }; piece('deck', 318, 262); piece('side', 318, 337); for (const x of [134, 184, 452, 502]) piece('wheel1', x, 351); put('ladler', 'la7', 396, 286); const l = this.host.pieces('lift').chain; c.drawImage(I.lift, l[0], l[1], l[2], l[3], 318 - l[2] / 4, 182 - l[3] / FINE, l[2] / FINE, l[3] / FINE); piece('cup', 318, 176); put('hero', 'C20', 236, 300, 1); }
    if (p === 'lift') { put('husk', 'ua8', 372, 304); put('hero', MOVES.hero.hold.steps[0].pic, 236, 308, 1); }
    if (p === 'crucible') { if (other) put('stoker', 'fb7', 352, 304); else put('sevrin', 'sa7', 352, 304); put('hero', 'C34', 205, 308, 1); }
    if (p === 'night') { const f = I.night; c.drawImage(f, 583, 296, 299, 83, 236, 262, 149.5, 41.5); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(40,120,116,.4)'; c.beginPath(); c.ellipse(372, 294, 60, 17, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; put('fisher', 'fs0', 424, 286); c.drawImage(f, 937, 296, 22, 37, 398, 246, 11, 18.5); put('pair', 'pa14', 300, 312, 1); }
    if (p === 'risen') { put('sevrin', 'sd5', 352, 304); put('hero', 'Su55', 196, 308, 1); }
    if (p === 'shells') { put('listener', 'xc4', 210, 284, 1); put('collector', 'xe4', 366, 302, -1); put('hero', MOVES.hero.hold.steps[0].pic, 226, 308, 1); }
    if (p === 'bridge') { put('warden', 'za8', 372, 296); put('shrike', 'ka7', 300, 246); put('hero', MOVES.hero.hold.steps[0].pic, 208, 306, 1); }
    if (p === 'pier') { put('veyra', 'yc10', 350, 302); put('hero', MOVES.hero.idle.steps[0].pic, 205, 308, 1); }
    if (p === 'plea') { put('veyra', 'yd3', 372, 302); c.fillStyle = 'rgba(6,5,20,.62)'; c.fillRect(0, 0, 640, 400); put('hero', 'U30', 222, 308, 1); }
    if (p === 'gale') { put('shrike', 'ka8', 372, 262); put('shrike', 'ka2', 196, 232, 1); put('hero', 'D73', 286, 306, 1); }
    if (p === 'sea') { put('lurer', 'ia1', 392, 306); put('hero', 'Aa95', 230, 304, 1); }
    if (p === 'child') { put('child', 'ga3', 345, 262); put('child', 'gh2', 292, 300); put('hero', MOVES.hero.hold.steps[0].pic, 205, 306, 1); }
    if (p === 'keeper') { put('child', 'ga3', 345, 262); put('child', 'gh1', 306, 302); put('hero', 'U30', 205, 306, 1); }
    if (p === 'turned') { put('child', 'gh1', 214, 300, 1); put('hero', MOVES.hero.hold.steps[0].pic, 372, 304, -1); }
    return this.thumbs[key] = o;
  }
  /** In the reeds: one jumps out of them, and the other half of them already lies there. */
  private hidden(c: CanvasRenderingContext2D) {
    const I = this.host.pictures.sedge, m = this.host.pieces('sedge'), piece = (n: string, x: number, y: number) => { const q = m[n]; c.drawImage(I, q[0], q[1], q[2], q[3], x - q[4] / FINE, y - q[5] / FINE, q[2] / FINE, q[3] / FINE); }, put = (who: Who, pic: string, x: number, y: number, face: 1 | -1) => this.host.figure(c, who, pic, x, y, face);
    for (const [n, x, y] of [['r0', 172, 268], ['r2', 306, 266], ['r1', 372, 270], ['r9', 262, 292], ['r5', 404, 294]] as const) piece(n, x, y); put('mower', 'xb6', 346, 262, -1); put('hero', MOVES.hero.hold.steps[0].pic, 226, 304, 1); piece('r3', 416, 330); piece('r10', 160, 326);
  }
  /** He swims, the hand comes up under him, and what he has cut loose goes with him. */
  private drawn(c: CanvasRenderingContext2D) {
    const I = this.host.pictures; c.drawImage(I['rise-far'], 0, 1500, 1280, 720, 0, 0, 640, 360); c.fillStyle = 'rgba(1,8,12,.42)'; c.fillRect(0, 0, 640, 400); c.drawImage(I['claw-sea'], 0, 0, 680, 680, 306 - 177, 300 - 156 + 88, 340, 340);
    c.save(); c.translate(292, 212); c.rotate(-.8); c.scale(1.3, 1.3); this.host.figure(c, 'diver', MOVES.diver.swim.steps[1].pic, 0, 0, 1); c.restore(); for (const [x, y] of [[258, 184], [362, 176], [346, 218], [246, 222]]) for (const [r, color] of [[5, '#ff9a3c'], [3, '#ffce74'], [2, '#ffffff']] as const) for (let v = -r; v < r; v++) c.fillStyle = color, c.fillRect(x - r + Math.abs(v + .5) + .5, y + v, (r - Math.abs(v + .5) - .5) * 2, 1);
  }
  /** The platform in the shaft, where it is hot: it hangs on a chain. */
  private lowered(c: CanvasRenderingContext2D) {
    const I = this.host.pictures, b = this.host.pieces('lift').beam, k = this.host.pieces('lift').chain, x = 84; c.drawImage(I['lift-far'], x, -806, 640, 1920); c.drawImage(I['foundry-floor'], 40, 26, 1056, 178, x + LIFT.from, LIFT.back, 528, 89); c.drawImage(I.lift, b[0], b[1], b[2], b[3], x + 55, LIFT.back + 89, 530, 32);
    for (let y = LIFT.back + 97; y > 60; y -= k[3] / FINE) c.drawImage(I.lift, k[0], k[1], k[2], k[3], x + 52, y - k[3] / FINE, k[2] / FINE, k[3] / FINE);
  }
  /** The bridge that falls: sea where there was a road, and he in the middle of his leap. */
  private fallen(c: CanvasRenderingContext2D) {
    const I = this.host.pictures; c.drawImage(I['fall-far'], -330, 0, 1080, 360); c.fillStyle = 'rgba(5,4,16,.5)'; c.fillRect(0, 236, 640, 130);
    c.save(); c.beginPath(); for (let y = 240; y < 360; y += 2) { const row = y >> 3, off = (n: number) => (grain(row * 3.7 + n, n) - .5) * 26 + (grain(y * 1.9, n + 7) - .5) * 3; c.rect(0, y, 254 + off(3), 2); c.rect(346 + off(11), y, 300, 2); } c.clip(); c.drawImage(I['bridge-floor'], 0, 240, 1080, 120); c.restore();
    this.host.figure(c, 'hero', MOVES.hero.float.steps[0].pic, 300, 262, 1);
  }
}
