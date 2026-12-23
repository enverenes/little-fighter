// The menu, the pause and the settings. Everything is a picture or a sign; the names in aria-label are only read aloud by screen readers.
import { FINE, grain } from './ink';
import { MOVES, type Who } from './moves';
import { known, LANDS, LAYERS, signsOf, giveSign, TROVE, ways, type Run, type Way } from './run';
import { over, POINTS, type Point, type Save } from './save';
import { SIGNS, sign, type Sign } from './signs';
import { ULTIS } from './ulti';
import { ARMS, CELLS, FORGE, HOLD, MIRROR, OUT, SPAN, WAVES, type Pad } from './world';

export type Page = 'title' | 'pause' | 'settings' | 'keys' | 'wall' | 'ways';
/** What the menu needs from the game around it. */
export interface Host {
  save: Save; pictures: Record<string, HTMLImageElement>;
  /** Where things stand on a picture that holds many. */
  pieces(on: 'mill'): Record<string, readonly number[]>;
  figure(c: CanvasRenderingContext2D, who: Who, pic: string, x: number, y: number, face?: 1 | -1): void;
  cue(name: string): void; taste(what: 'music' | 'voice' | 'fx'): void;
  /** Begin at a point of the story, or go on where he stood. */
  begin(at?: Point): void; resume(): void; restart(): void; leave(): void;
  /** To the wall in his cell, where the runs begin. From there: a new run, or on with the one he is on. */
  wall(): void; setOut(): void; goOn(): void;
  /** He takes this way out. */
  take(w: Way): void;
  /** What the last run has opened, until he sets out again. */
  opened: string[];
  /** Is he on a run now, and what he has on him at this moment. */
  running(): boolean; now(): Run | null;
  /** Something in the save changed: use it and keep it. */
  changed(): void;
  /** Only the desktop app has these two. */
  quit?: () => void; full?: () => void;
}
interface Item { el: HTMLElement; pick(): void; side?(way: 1 | -1): void }
/** What he can do beyond a plain press: the signs to press, and the moves that follow, played by himself. */
/** `short`: what the same signs do with the short blade in his hand, `quill`: with the feathers, `anchor`: with the anchor. */
const TRICKS: readonly { signs: readonly Sign[]; moves: readonly string[]; short?: readonly string[]; quill?: readonly string[]; anchor?: readonly string[]; gift?: string; name: string }[] = [
  { name: 'Four cuts', signs: ['attack', 'attack', 'attack', 'attack'], moves: ['cut1', 'cut2', 'cut3', 'slam'], short: ['quick1', 'quick2', 'quick3', 'quick4'], quill: ['throw1', 'throw2', 'throw3', 'recall'], anchor: ['haul1', 'haul2', 'haul3'] },
  { name: 'Roll', signs: ['guard', 'right'], moves: ['roll'] }, { name: 'Dash', signs: ['guard', 'right', 'attack'], moves: ['roll', 'dash'], short: ['roll', 'stab'], quill: ['roll', 'graze'], anchor: ['roll', 'yank'] }, { name: 'Dive', signs: ['jump', 'attack'], moves: ['crouch', 'dive', 'crash'], short: ['crouch', 'skim', 'drop', 'land'], quill: ['crouch', 'hail', 'drop', 'land'], anchor: ['crouch', 'heave', 'quake'] },
  { name: 'Throw a blow back', signs: ['guard'], moves: ['guard', 'block'] }, { name: 'Bell', signs: ['guard', 'attack'], moves: ['knell'], gift: 'bell' }, { name: 'Chain', signs: ['guard', 'jump'], moves: ['toss', 'reach', 'reel'], gift: 'chain' }, { name: 'Burning sword', signs: ['guard', 'rage'], moves: ['kindle', 'smoulder'], gift: 'ember' }, { name: 'Like lightning', signs: ['guard', 'right', 'jump'], moves: ['roll', 'flit'], gift: 'storm' }, { name: 'Full bar', signs: ['rage'], moves: ['howl'] },
];
const FIRST = 300, NEXT = 110; // ms until a held direction moves on again
/** The parts in which he fights his way down a street: one dot for each fight. */
const FIGHTS: Partial<Record<Point, number>> = { village: WAVES.length, wreck: HOLD.length + 1, cells: CELLS.length, sunk: 5, out: OUT.length + 1, foundry: FORGE.length + 1, mill: 5, night: 5, bridge: SPAN.length, ruin: 2, sea: MIRROR.length };
/** Where each chapter begins in POINTS. */
const CHAPTERS = [0, POINTS.indexOf('cells'), POINTS.indexOf('foundry'), POINTS.indexOf('bridge'), POINTS.indexOf('sea')], COUNT = ['one', 'two', 'three', 'four', 'five'];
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
    if (page === 'title' || page === 'pause' || page === 'wall') { this.from = page; } if (!this.page) { this.since = performance.now(); this.was.go = this.was.no = true; }
    this.page = page; this.items = []; this.alive = []; this.box.replaceChildren(); this.box.className = `menu open ${page} from-${this.from}`;
    ({ title: () => this.main(), pause: () => this.pause(), settings: () => this.settings(), keys: () => this.keys(), wall: () => this.wall(), ways: () => this.ways() })[page](); this.focus(on, true);
  }
  close() { this.page = null; this.box.className = 'menu'; this.items = []; this.alive = []; }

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
    if (this.page === 'keys') { this.host.cue('mback'); this.open('settings', this.items.length); } else if (this.page === 'settings') { this.host.cue('mback'); this.open(this.from); } else if (this.page === 'pause') this.host.resume(); else if (this.page === 'wall' || this.page === 'ways') this.yes(() => this.host.leave())();
  }
  private move(x: number, z: number) {
    const here = this.items[this.at]; if (x && here?.side) { here.side(x as 1 | -1); return; }
    const mid = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [hx, hy] = mid(here.el); let best = -1, d = 1e9;
    this.items.forEach((it, i) => { if (i === this.at) return; const [ix, iy] = mid(it.el), on = x ? (ix - hx) * x : (iy - hy) * z, off = Math.abs(x ? iy - hy : ix - hx); if (on > 6 && (z || off < it.el.offsetHeight * .5)) { const far = on + off * .6; if (far < d) { d = far; best = i; } } });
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
  private button(to: HTMLElement, s: Sign, name: string, act: () => void, cls = '') { const b = document.createElement('button'); b.className = 'round ' + cls; b.innerHTML = sign(s); return this.add(to, b, name, act); }
  private row(cls = '', to: HTMLElement = this.box) { const r = document.createElement('div'); r.className = 'row ' + cls; to.append(r); return r; }
  private no(el: HTMLElement) { this.host.cue('mback'); el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
  private yes(act: () => void) { return () => { this.host.cue('mpick'); act(); }; }

  /* ---------- pages ---------- */
  private main() {
    const host = this.host, save = host.save, top = this.row('story');
    this.button(top, 'play', 'Go on', this.yes(() => host.begin()), 'big');
    const map = document.createElement('div'); map.className = 'map'; top.append(map); const rows = CHAPTERS.map(() => this.row('', map));
    POINTS.forEach((p, i) => {
      const open = i <= save.reach, b = document.createElement('button'); b.className = `place ${open ? '' : 'shut'} ${p === save.at && save.reach > 0 ? 'here' : ''}`; b.append(this.thumb(p));
      if (!open) b.insertAdjacentHTML('beforeend', sign('lock')); else if (p === save.at && FIGHTS[p]) { const d = this.row('dots', b); for (let k = 0; k < FIGHTS[p]!; k++) { const o = document.createElement('i'); if (k < save.wave) o.className = 'lit'; d.append(o); } }
      const at = CHAPTERS.filter(c => i >= c).length - 1; this.add(rows[at], b, `Chapter ${COUNT[at]}, part ${i - CHAPTERS[at] + 1}`, () => open ? this.yes(() => host.begin(p))() : this.no(b));
    });
    const low = this.row('tools'); this.blades(low); this.powers(low); const free = over(save) || save.tries > 0, b = this.button(low, 'spiral', 'The way out, another one every time', () => free ? this.yes(() => host.wall())() : this.no(b), `spin ${free ? '' : 'shut'}`); if (!free) b.insertAdjacentHTML('beforeend', `<b>${sign('lock')}</b>`); this.button(low, 'gear', 'Settings', this.yes(() => this.open('settings')), 'far'); if (host.quit) this.button(low, 'door', 'Quit', this.yes(host.quit));
  }
  private pause() {
    const run = this.host.running(), top = this.row('rest'); this.button(top, 'play', 'Go on', () => this.host.resume(), 'big'); if (!run) this.button(top, 'again', 'Try this fight again', this.yes(() => this.host.restart()));
    this.button(top, 'gear', 'Settings', this.yes(() => this.open('settings'))); this.button(top, 'house', 'Leave', this.yes(() => this.host.leave())); if (run) { this.carried(); return; } const low = this.row('tools'); this.blades(low); this.powers(low);
  }
  /** Everything he has on him on this run, large enough to read. */
  private carried() {
    const r = this.host.save.run!, w = this.host.now(), run = w ?? r, list = this.row('carried'); const put = (signs: readonly Sign[], n: number, cls: string) => { const d = document.createElement('div'); d.className = `mark ${cls}`; d.innerHTML = signs.map(sign).join('') + (n ? `<span class="row dots">${[1, 2, 3].map(i => `<i class="${i <= n ? 'lit' : ''}"></i>`).join('')}</span>` : ''); list.append(d); };
    for (const g of run.gifts) put([g], 0, 'gift'); put([run.ulti], 0, 'ulti');
    for (const s of run.scars) put(signsOf({ k: 'scar', when: s.when, what: s.what }).signs, s.n, 'scar');
    for (const [k, n] of Object.entries(run.more)) if (n) put(k === 'edge' ? ['attack', 'up'] : [k as Sign], k === 'heart' ? 0 : Math.min(3, n), 'more');
  }
  /** Three waves, and how high they go. */
  private levels(to: HTMLElement) {
    const s = this.host.save, names = ['Calm sea', 'Rough sea', 'Wild sea'], all = LEVELS.map((l, i) => this.button(to, l, names[i], () => { s.hard = i as Save['hard']; this.host.cue('mpick'); this.host.changed(); all.forEach((e, k) => e.classList.toggle('chosen', k === i)); }, `power ${s.hard === i ? 'chosen' : ''}`)); return all;
  }
  /** His wall. Above, what can be found out there and what comes next. Below, the way out. */
  private wall() {
    const host = this.host, s = host.save, trove = this.row('trove'), open = known(s.marks); let next = true;
    for (const [i, t] of TROVE.entries()) {
      const d = document.createElement('div'), own = open.includes(t.opens); d.className = `find ${own ? 'own' : 'shut'} ${host.opened.includes(t.opens) ? 'new' : ''}`; d.innerHTML = sign(t.sign); if (!own && next) { next = false; d.classList.add('next'); const from = i ? TROVE[i - 1].at : 0; d.style.setProperty('--part', String((s.marks - from) / (t.at - from))); } trove.append(d);
    }
    const low = this.row('tools'); this.button(low, 'play', s.run ? 'Go on' : 'Set out', this.yes(() => s.run ? host.goOn() : host.setOut()), 'big'); if (s.run) this.button(low, 'again', 'A new run', this.yes(() => host.setOut()));
    const arms = ARMS.filter(a => open.includes(a)); if (!s.run) { const names = { sword: 'The long sword', shard: 'The short blade', quill: 'The iron feathers', anchor: 'The anchor' }, all = arms.map(a => this.button(low, a, names[a], () => { s.start = a; host.cue('mpick'); host.changed(); all.forEach((e, i) => e.classList.toggle('chosen', arms[i] === a)); }, `power ${s.start === a ? 'chosen' : ''}`)); all[all.length - 1].classList.add('last'); }
    this.levels(low).forEach((b, i) => b.classList.toggle('won', s.wins[i] > 0)); this.button(low, 'house', 'Leave', this.yes(() => host.leave()), 'far');
  }
  /** Two ways out, as pictures: who waits there, what lies on the way, and whether somebody is on it who is worth more. */
  private ways() {
    const r = this.host.save.run!, path = this.row('path'); for (let i = 0; i < LAYERS; i++) { const d = document.createElement('i'); d.className = i < r.layer ? 'lit' : i === r.layer ? 'now' : ''; if (i === LAYERS - 1) d.classList.add('end'); path.append(d); }
    const two = this.row('two'); for (const w of ways(r)) {
      const b = document.createElement('button'), gift = LANDS[w.land].gift; b.className = `way ${w.grim ? 'grim' : ''}`; b.append(this.thumb(FACE[w.land], w.other)); const give = this.row('gives', b); give.innerHTML = `${w.grim ? `<span class="skull">${sign('skull')}</span>` : ''}<span>${sign(giveSign(w.gives))}${w.gives === 'scar' ? '' : sign('up')}</span>${gift ? `<span class="gift">${sign(gift)}</span>` : ''}`;
      this.add(two, b, `The way to the ${w.land}`, this.yes(() => this.host.take(w)));
    }
    this.button(this.row('tools'), 'house', 'Leave', this.yes(() => this.host.leave()));
  }
  /** What he fights with. Until he has beaten himself a second blade there is nothing to choose. */
  private blades(to: HTMLElement) {
    const s = this.host.save, names = { sword: 'The long sword', shard: 'The short blade', quill: 'The iron feathers', anchor: 'The anchor' }; if (s.arms.length < 2) return;
    const own = ARMS.filter(a => s.arms.includes(a)), all = own.map(a => this.button(to, a, names[a], () => { s.arm = a; this.host.cue('mpick'); this.host.changed(); all.forEach((e, i) => e.classList.toggle('chosen', own[i] === a)); }, `power ${s.arm === a ? 'chosen' : ''}`)); all[all.length - 1].classList.add('last');
  }
  /** What his full bar lets loose: one of those he has won. */
  private powers(to: HTMLElement) {
    const s = this.host.save, all: HTMLElement[] = [], names = { hand: 'The hand', line: 'The single cut', shade: 'The shadow' };
    for (const u of ULTIS) {
      const own = s.ultis.includes(u), b = this.button(to, u, names[u], () => { if (!own) { this.no(b); return; } s.chosen = u; this.host.cue('mpick'); this.host.changed(); all.forEach((e, i) => e.classList.toggle('chosen', ULTIS[i] === u)); }, `power ${own ? '' : 'shut'} ${s.chosen === u ? 'chosen' : ''}`);
      if (!own) b.insertAdjacentHTML('beforeend', `<b>${sign('lock')}</b>`); all.push(b);
    }
  }
  private settings() {
    const s = this.host.save, names = { music: 'Music', voice: 'Voices', fx: 'Effects' };
    for (const k of VOLUMES) {
      const r = document.createElement('div'); r.className = 'slide'; r.setAttribute('role', 'slider'); r.setAttribute('aria-valuemin', '0'); r.setAttribute('aria-valuemax', '10'); r.innerHTML = sign(k); const bar = this.row('pips', r), pips = Array.from({ length: 10 }, () => bar.appendChild(document.createElement('i')));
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
    this.button(low, 'pad', 'Controls', this.yes(() => this.open('keys')));
  }
  /** Which key does what: the keyboard and the controller, drawn, and below them what comes out when signs are pressed together. */
  private keys() {
    const pics = this.row('boards'); pics.innerHTML = board() + controller();
    const tricks = this.row('tricks');
    for (const t of TRICKS) {
      const shut = !!t.gift && !this.host.save.gifts.includes(t.gift), d = document.createElement('div'); d.className = `trick ${shut ? 'shut' : ''}`; d.setAttribute('aria-label', t.name); const c = document.createElement('canvas'); c.width = 132 * FINE; c.height = 84 * FINE; d.append(c);
      const s = this.row('', d); s.innerHTML = shut ? sign('lock') : t.signs.map(sign).join(''); tricks.append(d); if (shut) continue;
      const steps = (this.host.save.arm === 'shard' && t.short || this.host.save.arm === 'quill' && t.quill || this.host.save.arm === 'anchor' && t.anchor || t.moves).flatMap(m => MOVES.hero[m].steps), rings = steps.findIndex(q => q.cue?.includes('knell')), long = steps.reduce((a, q) => a + Math.min(q.ticks, 14), 0) + 50, g = c.getContext('2d')!; g.scale(FINE, FINE); g.imageSmoothingEnabled = false;
      this.alive.push(now => { let k = Math.floor(now / 1000 * 50) % long, i = 0; while (i < steps.length && k >= Math.min(steps[i].ticks, 14)) k -= Math.min(steps[i++].ticks, 14); g.clearRect(0, 0, 132, 84); this.host.figure(g, 'hero', i < steps.length ? steps[i].pic : MOVES.hero.idle.steps[0].pic, 58, 76); if (t.gift === 'bell' && i > rings) g.drawImage(this.host.pictures.knell, 74, 20, 55, 56); });
    }
    this.button(this.row('tools'), 'back', 'Back', () => this.back());
  }

  /** A small picture of each part of the chapter, put together from what the game itself paints. */
  private thumb(p: Point, other = false) {
    const key = (p + (other ? '+' : '')) as Point, done = this.thumbs[key]; if (done) return done;
    const o = document.createElement('canvas'), c = o.getContext('2d')!, I = this.host.pictures; o.width = 640; o.height = 360;
    if (p === 'home') { c.drawImage(I.home, 180, 60, 960, 540, 0, 0, 640, 360); return this.thumbs[p] = o; }
    const place = p === 'flood' ? 'church' : p === 'out' ? 'cells' : p === 'risen' ? 'flooded' : p === 'plea' || p === 'gale' ? 'pier' : p === 'ruin' ? 'bridge' : p === 'child' || p === 'song' ? 'deep' : p, line = { village: 224, wreck: 226, church: 240, cells: 240, sunk: 299, wheel: 236, foundry: 240, mill: 251, crucible: 240, night: 224, flooded: 240, bridge: 240, pier: 240, sea: 225, deep: 237 }[place]; c.imageSmoothingEnabled = false; c.setTransform(FINE, 0, 0, FINE, -130 * FINE, -148 * FINE);
    const wide = (im: HTMLImageElement, x: number, y: number) => c.drawImage(im, x, y, im.width / FINE, im.height / FINE); if (p === 'ruin') { this.fallen(c); return this.thumbs[key] = o; } wide(I[place + '-far'], { village: -300, wreck: -170, church: -100, cells: p === 'out' ? -420 : 0, sunk: -250, wheel: -230, foundry: -420, mill: -300, crucible: -250, night: -20, flooded: 0, bridge: -330, pier: -210, sea: -250, deep: -250 }[place], 0); if (p !== 'sunk') wide(I[place + '-floor'], place === 'sea' || place === 'deep' ? -250 : 0, line); const put = (who: Who, pic: string, x: number, y: number, face: 1 | -1 = -1) => this.host.figure(c, who, pic, x, y, face);
    if (p === 'village') { put('whaler', 'wa2', 395, 288); put('hero', MOVES.hero.idle.steps[0].pic, 230, 300, 1); put('fisher', 'fish2', 320, 304); }
    if (p === 'wreck') { put('mender', 'nc6', 365, 300); put('hero', MOVES.hero.guard.steps[0].pic, 215, 306, 1); }
    if (p === 'church') { put('giant', 'b30', 350, 304); put('hero', MOVES.hero.idle.steps[0].pic, 215, 306, 1); }
    if (p === 'flood') { put('bearer', 'ba2', 385, 292); put('fisher', 'fish1', 340, 302); put('hound', 'hha1', 180, 298, 1); c.fillStyle = 'rgba(20,130,140,.28)'; c.fillRect(0, 0, 640, 400); put('hero', MOVES.hero.guard.steps[0].pic, 262, 306, 1); c.globalAlpha = .8; c.drawImage(I.knell, 215, 135, 147, 150); }
    if (p === 'cells') { put('jailer', 'ja7', 372, 292); put('wretch', 'ta3', 300, 306); put('hero', MOVES.hero.guard.steps[0].pic, 205, 304, 1); }
    if (p === 'sunk') { c.fillStyle = 'rgba(2,14,18,.34)'; c.fillRect(0, 0, 640, 400); for (let i = 30; i >= 1; i--) put('eel', i < 8 ? `ea${i - 1}` : i < 15 ? `eb${i - 8}` : `ec${(i - 15) % 7}`, 338 + i * 8, 236 + Math.sin(i / 5) * 9); put('eel', 'eh2', 338, 238); put('diver', 'dv9', 226, 240, 1); }
    if (p === 'wheel') { if (other) put('yoke', 'qa9', 340, 304); else put('morrow', 'oa7', 352, 304); put('hero', MOVES.hero.idle.steps[0].pic, 205, 308, 1); }
    if (p === 'out') { put('jailer', 'jb4', 372, 296, -1); put('hero', 'h4', 222, 304, 1); }
    if (p === 'foundry') { put('husk', 'ua8', 340, 304); put('ladler', 'la7', 400, 290); put('hero', MOVES.hero.guard.steps[0].pic, 212, 306, 1); }
    if (p === 'mill') { const f = I.mill, m = this.host.pieces('mill'), piece = (n: string, x: number, y: number) => { const q = m[n]; c.drawImage(f, q[0], q[1], q[2], q[3], x - q[4] / FINE, y - q[5] / FINE, q[2] / FINE, q[3] / FINE); }; piece('rod', 366, 170); piece('head', 366, 276); piece('small', 452, 300); put('hero', 'roll7', 240, 312, 1); }
    if (p === 'crucible') { if (other) put('stoker', 'fb7', 352, 304); else put('sevrin', 'sa7', 352, 304); put('hero', 'q9', 205, 308, 1); }
    if (p === 'night') { const f = I.night; c.drawImage(f, 583, 296, 299, 83, 236, 262, 149.5, 41.5); c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(40,120,116,.4)'; c.beginPath(); c.ellipse(372, 294, 60, 17, 0, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; put('fisher', 'fish2', 424, 286); c.drawImage(f, 937, 296, 22, 37, 398, 246, 11, 18.5); put('pair', 'pa14', 300, 312, 1); }
    if (p === 'risen') { put('sevrin', 'sd5', 352, 304); put('hero', 'e8', 196, 308, 1); }
    if (p === 'bridge') { put('warden', 'za8', 372, 296); put('shrike', 'ka7', 300, 246); put('hero', MOVES.hero.guard.steps[0].pic, 208, 306, 1); }
    if (p === 'pier') { put('veyra', 'yc10', 350, 302); put('hero', MOVES.hero.idle.steps[0].pic, 205, 308, 1); }
    if (p === 'plea') { put('veyra', 'yd3', 372, 302); c.fillStyle = 'rgba(6,5,20,.62)'; c.fillRect(0, 0, 640, 400); put('hero', 'm6', 222, 308, 1); }
    if (p === 'gale') { put('shrike', 'ka8', 372, 262); put('shrike', 'ka2', 196, 232, 1); put('hero', 'm3', 286, 306, 1); }
    if (p === 'sea') { put('lurer', 'ia1', 392, 306); put('hero', 'v0', 230, 304, 1); }
    if (p === 'child') { put('child', 'ga3', 345, 262); put('child', 'gh2', 292, 300); put('hero', MOVES.hero.guard.steps[0].pic, 205, 306, 1); }
    if (p === 'song') { put('child', 'gb6', 330, 262); put('hero', 'o3', 232, 306, 1); }
    return this.thumbs[key] = o;
  }
  /** The bridge that falls: sea where there was a road, and he in the middle of his leap. */
  private fallen(c: CanvasRenderingContext2D) {
    const I = this.host.pictures; c.drawImage(I['fall-far'], -330, 0, 1080, 360); c.fillStyle = 'rgba(5,4,16,.5)'; c.fillRect(0, 236, 640, 130);
    c.save(); c.beginPath(); for (let y = 240; y < 360; y += 2) { const row = y >> 3, off = (n: number) => (grain(row * 3.7 + n, n) - .5) * 26 + (grain(y * 1.9, n + 7) - .5) * 3; c.rect(0, y, 254 + off(3), 2); c.rect(346 + off(11), y, 300, 2); } c.clip(); c.drawImage(I['bridge-floor'], 0, 240, 1080, 120); c.restore();
    this.host.figure(c, 'hero', MOVES.hero.float.steps[0].pic, 300, 262, 1);
  }
}

/** One sign inside a drawing, `size` wide, its middle at x, y. */
const inside = (s: Sign, x: number, y: number, size: number) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})">${SIGNS[s]}</g>`;
function board() {
  const key = (x: number, y: number, w = 26, s?: Sign) => `<g class="${s ? 'key' : 'dull'}"><rect x="${x}" y="${y}" width="${w}" height="26" rx="4"/>${s ? inside(s, x + w / 2, y + 13, 18) : ''}</g>`, line = (x: number, y: number, n: number, signs: readonly (Sign | undefined)[] = []) => Array.from({ length: n }, (_, i) => key(x + i * 30, y, 26, signs[i])).join('');
  return `<svg class="board" viewBox="0 0 520 176">${key(4, 4, 26, 'pause')}${line(46, 4, 11)}${key(4, 40, 36)}${line(44, 40, 11)}${key(4, 70, 44)}${line(52, 70, 9, ['attack', 'jump', 'guard', 'rage'])}${key(322, 70, 50, 'skip')}${key(4, 100, 58)}${line(66, 100, 9)}${key(336, 100, 36)}${key(4, 130, 40)}${key(100, 130, 150)}${key(332, 130, 40)}<path class="key" d="M154 92h10"/>${key(432, 100, 26, 'jump')}${key(402, 130, 26, 'left')}${key(432, 130, 26, 'down')}${key(462, 130, 26, 'right')}</svg>`;
}
function controller() {
  const dot = (x: number, y: number, s: Sign) => `<g class="key"><circle cx="${x}" cy="${y}" r="13"/>${inside(s, x, y, 17)}</g>`;
  return `<svg class="board" viewBox="0 0 300 176"><path class="dull" d="M84 34h132c42 0 66 44 72 96 4 34-30 44-48 18l-22-30H82l-22 30c-18 26-52 16-48-18 6-52 30-96 72-96z"/><path class="dull" d="M60 28c8-10 40-12 52-4M188 24c12-8 44-6 52 4"/><g class="key"><circle cx="86" cy="76" r="20"/><circle cx="86" cy="76" r="9"/><path d="M86 50v-7M86 102v7M60 76h-7M112 76h7"/></g>${dot(214, 48, 'rage')}${dot(186, 74, 'attack')}${dot(242, 74, 'guard')}${dot(214, 100, 'jump')}<g class="key"><rect x="160" y="44" width="16" height="11" rx="5"/><path d="M165.5 47v5M170.5 47v5"/></g></svg>`;
}
