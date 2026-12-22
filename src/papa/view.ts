// Draws the story mode. Pictures are 640x360 pixels shown at twice that, so things can glide by half a pixel.
import { GreatCut } from './great';
import { GREAT, MOVES, type Who } from './moves';
import { Painter } from './paint';
import { PICTURES, type Panel } from './tale';
import { STREET, WIDTH, type Actor, type Beat, type Place, type World } from './world';

type Frame = [x: number, y: number, w: number, h: number, ax: number, ay: number];
const W = 640, H = 360, ART = 'papa/art/';
const HORIZON: Record<Place, number> = { village: 224, church: 240 };
interface Bit { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; color: string; fall: number; floor: number }
interface Burst { x: number; y: number; age: number; life: number; size: number; color: string; turn: number }
/** One slice of the light behind the blade; `cut` starts a new stroke. */
interface Slice { tx: number; ty: number; rx: number; ry: number; age: number; cut: boolean }
interface Ghost { who: Who; pic: string; x: number; y: number; face: number; age: number; tint: 'red' | 'blue' }

const TRAIL = 11;
const half = (v: number) => Math.round(v * 2) / 2;
// the father stays in front of whoever stands level with him
const depth = (a: Actor) => a.z + (a.who === 'hero' ? 7 : 0) + a.id * .001;

export class View {
  readonly ctx: CanvasRenderingContext2D;
  private img: Record<string, HTMLImageElement> = {};
  private frames!: Record<Who, Record<string, Frame>>;
  private tinted: Record<string, HTMLCanvasElement> = {};
  private bits: Bit[] = []; private bursts: Burst[] = []; private ghosts: Ghost[] = []; private trail: Slice[] = []; private stroke = ''; private blade: [number, number, number, number] | null = null; private turn = 0;
  private quake = 0; private flash = 0; private flashRage = false; private bars = 0; private storm = 0; private time = 0; private hpShown = 100; private bossShown = 1; private heat = 0;
  private fog!: HTMLCanvasElement; private glow!: HTMLCanvasElement; private warm!: HTMLCanvasElement; private abyss!: HTMLCanvasElement; private edge!: HTMLCanvasElement; private redEdge!: HTMLCanvasElement;

  private paint: Painter; private great: GreatCut;

  constructor(public canvas: HTMLCanvasElement) {
    canvas.width = W * 2; canvas.height = H * 2; this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.paint = new Painter(this.ctx, this.img, () => this.warm); this.great = new GreatCut(this.ctx);
  }
  async load(progress: (part: number) => void) {
    const names = ['hero', 'fisher', 'giant', 'village-far', 'village-floor', 'church-far', 'church-floor', ...PICTURES]; let done = 0;
    this.frames = await (await fetch(ART + 'frames.json')).json();
    await Promise.all(names.map(n => new Promise<void>((ok, no) => {
      const i = new Image(); i.onload = () => { this.img[n] = i; progress(++done / names.length); ok(); }; i.onerror = () => no(new Error('picture missing: ' + n)); i.src = `${ART}${n}.webp`;
    })));
    for (const n of ['hero', 'fisher', 'giant']) { this.tinted[n + 'white'] = this.tint(this.img[n], '#ffffff'); this.tinted[n + 'dusk'] = this.tint(this.img[n], '#0a1424'); }
    this.tinted.herored = this.tint(this.img.hero, '#c01822'); this.tinted.heroblue = this.tint(this.img.hero, '#7fa9d8'); this.tinted.herolight = this.tint(this.img.hero, '#d9f1ff');
    this.fog = this.soft(256, 64, 'rgba(150,176,205,'); this.glow = this.soft(128, 128, 'rgba(120,220,235,'); this.warm = this.soft(128, 128, 'rgba(255,214,150,');
    this.abyss = this.under(this.img['cell-deep']); this.edge = this.vignette('0,0,0', .78); this.redEdge = this.vignette('150,8,14', .85);
  }
  private sheet(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  private tint(i: HTMLImageElement, color: string) { const c = this.sheet(i.width, i.height), g = c.getContext('2d')!; g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }
  private soft(w: number, h: number, rgba: string) {
    const c = this.sheet(w, h), g = c.getContext('2d')!; g.scale(1, h / w); const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, rgba + '.55)'); r.addColorStop(.5, rgba + '.18)'); r.addColorStop(1, rgba + '0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); return c;
  }
  /** The lower half of the picture from under the cell, faded out at its upper rim. */
  private under(i: HTMLImageElement) {
    const c = this.sheet(1280, 500), g = c.getContext('2d')!; g.drawImage(i, 0, 220, 1280, 500, 0, 0, 1280, 500); g.globalCompositeOperation = 'destination-in';
    const r = g.createLinearGradient(0, 0, 0, 500); r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(.13, 'rgba(0,0,0,1)'); r.addColorStop(.7, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 1280, 500); return c;
  }
  private vignette(rgb: string, a: number) {
    const c = this.sheet(W / 4, H / 4), g = c.getContext('2d')!; g.scale(1, H / W); const r = g.createRadialGradient(W / 8, W / 8, W * .1, W / 8, W / 8, W * .165);
    r.addColorStop(0, `rgba(${rgb},0)`); r.addColorStop(1, `rgba(${rgb},${a})`); g.fillStyle = r; g.fillRect(0, 0, W / 4, W / 4); return c;
  }

  /* ---------- what a beat of the fight looks like ---------- */
  react(b: Beat, w: World) {
    if (b.k === 'shake') this.quake = Math.max(this.quake, b.v);
    if (b.k === 'flash') { this.flash = Math.max(this.flash, b.v); this.flashRage = !!b.rage; }
    if (b.k === 'spark') {
      const y = STREET.top + b.z - b.y, col = { water: ['#7fe3e6', '#2c8f9c', '#d6fbff'], blood: ['#8f1019', '#c4202b', '#4a070c'], iron: ['#fff4cf', '#ffc65c', '#ff8a2b'], stone: ['#c9b27a', '#8b7646', '#7fe3e6'] }[b.kind];
      this.bursts.push({ x: b.x, y, age: 0, life: b.big ? 11 : 8, size: b.big ? 34 : 21, color: b.kind === 'blood' ? '#ff5a5a' : b.kind === 'iron' ? '#ffe9a8' : '#e9feff', turn: Math.random() * 3 });
      this.spray(b.x, y, b.big ? 26 : 13, col, b.dir * 1.6, STREET.top + b.z);
    }
    if (b.k === 'tide') {
      const y = STREET.top + b.z; this.great.burst(); for (let i = 0; i < 3; i++) this.great.wave(b.x + b.dir * i * 74, y + (i % 2 ? 9 : 0), b.dir, i * 7);
      this.spray(b.x, y - 20, 40, ['#d8ecff', '#7fa9d8', '#eaf6ff'], b.dir, y);
    }
    if (b.k === 'cue') {
      const near = (n: string) => w.actors.find(a => Math.abs(a.x - b.x) < .01 && MOVES[a.who][a.move].steps[a.step].cue?.includes(n));
      const a = near(b.name); if (!a) return; const y = STREET.top + a.z;
      if (b.name === 'ground') { const x = a.x + a.face * (a.move === 'crash' ? 50 : 76); this.spray(x, y, 30, ['#8fb7ff', '#5b6478', '#d8ecff'], 0, y); this.dust(x, y, 10); if (a.move !== 'crash') this.bursts.push({ x, y: y - 4, age: 0, life: 13, size: 40, color: '#cfeaff', turn: 0 }); }
      if (b.name === 'bslam') { this.spray(a.x + a.face * 86, y, 46, ['#8a93a3', '#5b6478', '#9ff0ef'], 0, y); this.dust(a.x + a.face * 86, y, 12); }
      if (b.name === 'glass') this.bursts.push({ x: a.x - a.face * 26, y: y - 14, age: 0, life: 11, size: 26, color: '#eaf6ff', turn: .4 });
      if (b.name === 'bstep' || b.name === 'bknees') this.dust(a.x, y, 8);
      if (b.name === 'land' || b.name === 'fall' || b.name === 'roll') this.dust(a.x, y, 4);
      if (b.name === 'toll') this.bursts.push({ x: a.x + a.face * 8, y: y - 84, age: 0, life: 26, size: 90, color: '#9ff0ef', turn: 0 });
      if (b.name === 'scream') { this.dust(a.x, y, 16); this.spray(a.x, y - 26, 40, ['#c4202b', '#ff5a3c', '#5b0a10'], 0, y); }
      if (b.name === 'fdie' || b.name === 'frise') this.spray(a.x, y - 8, 18, ['#7fe3e6', '#2c8f9c', '#d6fbff'], 0, y);
    }
  }
  private spray(x: number, y: number, n: number, col: string[], push: number, floor: number) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = .6 + Math.random() * 2.9; this.bits.push({ x, y, vx: Math.cos(a) * v + push * Math.random() * 1.6, vy: Math.sin(a) * v - 1.5, life: 22 + Math.random() * 26, age: 0, size: Math.random() < .3 ? 2 : 1, color: col[i % col.length], fall: .17, floor: floor + Math.random() * 6 - 2 }); }
  }
  private dust(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - .5) * 26, y: y - 1, vx: (Math.random() - .5) * 2.2, vy: -Math.random() * .7, life: 18 + Math.random() * 18, age: 0, size: 2, color: '#56617a', fall: -.005, floor: 999 });
  }

  /** While he screams: dust is pushed out over the ground in rings and embers are torn upward. */
  private fury(x: number, y: number, t: number) {
    if (t % 9 === 0) for (let i = 0; i < 46; i++) { const a = i / 46 * Math.PI * 2, v = 4.6 + Math.random() * 1.6; this.bits.push({ x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .27, life: 18 + Math.random() * 14, age: 0, size: i % 3 ? 2 : 1, color: ['#6b7488', '#a3202a', '#454d60', '#e2553c'][i % 4], fall: 0, floor: 999 }); }
    for (let i = 0; i < 3; i++) { const out = (Math.random() - .5) * 74; this.bits.push({ x: x + out, y: y - Math.random() * 6, vx: out * .012, vy: -1.4 - Math.random() * 2.6, life: 20 + Math.random() * 18, age: 0, size: Math.random() < .35 ? 2 : 1, color: ['#c4202b', '#ff5a3c', '#5b0a10', '#ffb08a'][i + (Math.random() < .2 ? 1 : 0)], fall: -.03, floor: 999 }); }
  }

  /** Adds the way the blade went since the last picture, bent around the body, so few pictures still give one clean arc. */
  private sweep(w: World) {
    const h = w.hero, now = w.now(h), turn = now.spin, key = h.id + h.move + h.step;
    if (!h.freeze) { for (const s of this.trail) s.age++; this.trail = this.trail.filter(s => s.age < TRAIL); }
    if (!now.blade && turn === undefined) { this.stroke = ''; this.blade = null; return; }
    if (key === this.stroke) return;
    const flat = (u: number): [number, number, number, number] => { const x = Math.cos(u * Math.PI * 2), y = Math.sin(u * Math.PI * 2); return [x * 64, -50 - y * 13, x * 27, -50 - y * 6]; };
    const b = now.blade ?? flat(turn!);
    const from = this.blade, cy = -25, polar = (x: number, y: number) => [Math.hypot(x, y - cy), Math.atan2(y - cy, x)] as const, low = (y: number) => h.y > 0 || y < 2 ? y : 2 + (y - 2) * .2, // on the ground the arc flattens instead of dipping under the stones
      put = (q: readonly number[], cut: boolean) => this.trail.push({ tx: h.x + h.face * q[0], ty: STREET.top + h.z - h.y + low(q[1]), rx: h.x + h.face * q[2], ry: STREET.top + h.z - h.y + q[3], age: 0, cut });
    if (!from) put(b, true);
    else if (turn !== undefined) for (let i = 1, n = Math.max(1, Math.ceil((turn - this.turn) / .03)); i <= n; i++) put(flat(this.turn + (turn - this.turn) * i / n), false);
    else {
      const [r0, a0] = polar(from[0], from[1]), [r1, a1] = polar(b[0], b[1]), [s0] = polar(from[2], from[3]), [s1] = polar(b[2], b[3]);
      let way = a1 - a0; if (way > Math.PI) way -= Math.PI * 2; if (way < -Math.PI) way += Math.PI * 2;
      const n = Math.max(2, Math.ceil(Math.abs(way) / .16));
      for (let i = 1; i <= n; i++) { const k = i / n, a = a0 + way * k, r = r0 + (r1 - r0) * k, s = s0 + (s1 - s0) * k; put([Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a) * s, cy + Math.sin(a) * s], false); }
    }
    this.stroke = key; this.blade = b; this.turn = turn ?? 0;
  }
  /** Drawn small and scaled up without smoothing, so the light has the same pixels as the figures. */
  private ribbon(cam: number, rage: boolean) {
    const t = this.trail; if (t.length < 2) return;
    const o = this.small ??= this.sheet(W, H), c = o.getContext('2d')!; c.clearRect(0, 0, W, H);
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1], b = t[i]; if (b.cut) continue;
      const k = 1 - b.age / TRAIL, head = i / (t.length - 1), q = (.25 + .75 * k) * (.35 + .65 * head), mix = (r: number, v: number) => r + (v - r) * q; // the inner edge closes toward the tip as it fades
      const ax = mix(a.tx, a.rx), ay = mix(a.ty, a.ry), bx = mix(b.tx, b.rx), by = mix(b.ty, b.ry);
      c.fillStyle = rage ? `rgba(225,48,40,${.55 * k * k * head})` : `rgba(96,178,232,${.5 * k * k * head})`;
      c.beginPath(); c.moveTo(a.tx - cam, a.ty); c.lineTo(b.tx - cam, b.ty); c.lineTo(bx - cam, by); c.lineTo(ax - cam, ay); c.closePath(); c.fill();
      c.strokeStyle = rage ? `rgba(255,196,170,${k})` : `rgba(226,246,255,${k})`; c.lineWidth = .4 + 3 * k * head; c.beginPath(); c.moveTo(a.tx - cam, a.ty); c.lineTo(b.tx - cam, b.ty); c.stroke();
    }
    this.ctx.globalCompositeOperation = 'lighter'; this.ctx.drawImage(o, 0, 0, W, H); this.ctx.globalCompositeOperation = 'source-over';
  }
  private small: HTMLCanvasElement | null = null;

  /** One tick of everything that only exists to be looked at. */
  tick(w: World | null, tale: Panel | null = null, t = 0) {
    this.time++; this.great.tick(); if (tale) this.paint.tick(tale, t); this.quake *= .86; this.flash *= .87; this.storm *= .9;
    this.bits = this.bits.filter(b => { b.x += b.vx; b.y += b.vy; b.vy += b.fall; b.vx *= .97; if (b.y > b.floor) { b.y = b.floor; b.vx *= .5; b.vy = 0; } return ++b.age < b.life; });
    this.bursts = this.bursts.filter(b => ++b.age < b.life); this.ghosts = this.ghosts.filter(g => ++g.age < 13);
    if (!w) return;
    if (w.slow) this.flash *= .8;
    if (w.great && w.great.t < GREAT.burst) this.great.split(w.great.lines, w.cam);
    if (w.great && w.great.t < GREAT.cuts[0] - 6) for (let i = 0; i < 3; i++) { // drops lift off the ground and are drawn into the blade
      const a = Math.random() * Math.PI, r = 60 + Math.random() * 110, h = w.hero, k = 20; this.bits.push({ x: h.x + Math.cos(a) * r, y: STREET.top + h.z - 14 - Math.sin(a) * r * .6, vx: -Math.cos(a) * r / k * 1.3, vy: Math.sin(a) * r * .6 / k, life: k, age: 0, size: i ? 1 : 2, color: ['#eaf6ff', '#7fa9d8', '#9fe3f0'][i], fall: 0, floor: 999 });
    }
    this.bars += ((w.scene ? 1 : 0) - this.bars) * .08; this.hpShown += (Math.max(0, w.hero.hp) - this.hpShown) * .09;
    if (w.giant) this.bossShown += (Math.max(0, w.giant.hp / w.giant.max) - this.bossShown) * .07;
    this.heat += ((w.mood === 'rage' ? 1 : 0) - this.heat) * .03;
    const h = w.hero, rage = h.move === 'howl'; this.sweep(w);
    if ((rage || h.move === 'roll' || h.move === 'plunge' || h.move === 'dash' && !w.now(h).free || h.move === 'dive') && this.time % 3 === 0 && !h.freeze) this.ghosts.push({ who: 'hero', pic: w.now(h).pic, x: h.x, y: STREET.top + h.z - h.y, face: h.face, age: 0, tint: rage ? 'red' : 'blue' });
    if (rage && /^r[345]/.test(w.now(h).pic) && !h.freeze) this.fury(h.x, STREET.top + h.z, this.time);
    if (w.place === 'village') { if (this.time % 5 === 0) this.bits.push({ x: w.cam + Math.random() * 760, y: -4 + Math.random() * 220, vx: -.5 - Math.random() * .5, vy: .15 + Math.random() * .3, life: 260, age: 0, size: 1, color: Math.random() < .3 ? '#d8632a' : '#6d7588', fall: 0, floor: 999 }); }
    else if (this.time % 610 === 300) this.storm = 1;
  }

  /* ---------- one picture ---------- */
  draw(w: World) {
    const c = this.ctx, q = this.quake, sx = (Math.random() - .5) * q, sy = (Math.random() - .5) * q * .8, cam = w.cam, line = HORIZON[w.place];
    c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = false; c.fillStyle = '#05070c'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(half(sx), half(sy));
    const far = this.img[w.place + '-far'], floor = this.img[w.place + '-floor'], room = WIDTH[w.place] - W;
    c.drawImage(far, half(-cam / room * (1080 - W)), 0);
    if (this.storm > .05) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.storm * .5; c.drawImage(far, half(-cam / room * (1080 - W)), 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    for (let i = Math.floor(cam / 1080); i * 1080 < cam + W; i++) {
      c.save(); c.translate(half(i * 1080 - cam), line); if (i % 2) { c.translate(1080, 0); c.scale(-1, 1); } c.drawImage(floor, 0, 0); c.restore();
    }
    c.fillStyle = '#05070c'; c.fillRect(-10, H, W + 20, 12);
    const great = w.great, dusk = great ? GreatCut.dusk(great.t) : 0, him = w.hero, aside = great && great.t <= GREAT.burst;
    this.mist(cam, line - 26, .5, .3); this.lantern(w, cam);
    if (dusk > 0) this.deep(dusk);
    for (const r of w.rings) this.ring(r.x - cam, STREET.top + r.z, r.r);
    for (const a of w.actors) if (!w.now(a).gone) this.shadow(a, cam);
    for (const g of this.ghosts) { c.globalAlpha = .38 * (1 - g.age / 13); this.sprite(g.who, g.pic, g.x - cam, g.y, g.face, this.tinted[g.who + g.tint]); } c.globalAlpha = 1;
    for (const a of [...w.actors].sort((a, b) => depth(a) - depth(b))) if (a !== him || !great && !this.great.flood) this.actor(a, w, cam, a === him ? 0 : dusk);
    if (great) this.great.strokes(great.lines, great.t, cam, (l, x, y, a) => { c.globalAlpha = a; this.sprite('hero', l.pic, x, y + 24, l.face, this.tinted.herolight); c.globalAlpha = 1; });
    if (aside) { c.restore(); this.great.shardsAt(great.t); c.save(); this.actor(him, w, cam); }
    this.great.wavesAt(this.img.wave, cam); if (!aside && (great || this.great.flood)) this.actor(him, w, cam); this.ribbon(cam, false); this.loose(cam); if (w.place === 'church') this.rain(cam);
    this.mist(cam * 1.25, H - 34, .55, .5);
    c.restore();
    if (!aside) this.great.shardsAt(0);
    this.light(w); this.gauges(w);
    if (this.bars > .01) { const b = 34 * this.bars; c.fillStyle = '#000'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b + 1); }
    if (this.flash > .02) { c.globalAlpha = Math.min(1, this.flash); c.fillStyle = this.flashRage ? '#b30f1a' : '#eaf6ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  private sprite(who: Who, pic: string, x: number, y: number, face: number, from: CanvasImageSource) {
    const f = this.frames[who][pic]; if (!f) return; const c = this.ctx, right = who === 'hero' ? face > 0 : face < 0;
    c.save(); c.translate(half(x), half(y)); if (!right) c.scale(-1, 1); c.drawImage(from, f[0], f[1], f[2], f[3], -f[4], -f[5], f[2], f[3]); c.restore();
  }
  private actor(a: Actor, w: World, cam: number, dusk = 0) {
    const s = w.now(a), c = this.ctx; if (s.gone) return; let x = a.x - cam, y = STREET.top + a.z - a.y;
    if (a.freeze > 1 && a.flash > 0) x += a.freeze % 2 ? 1.5 : -1.5;
    if (/^r[345]/.test(s.pic)) x += this.time % 2 ? .5 : -.5;
    if (a.who === 'fisher' && s.pic === 'fish27' && a.move === 'dying') { c.globalAlpha = 1 - a.t / s.ticks; y += a.t * .06; }
    if (a.who === 'hero') { // a thin cold outline, so he never drowns in a bigger body behind him
      c.globalAlpha = .5; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1]]) this.sprite('hero', s.pic, x + ox, y + oy, a.face, this.tinted.heroblue); c.globalAlpha = 1;
    }
    this.sprite(a.who, s.pic, x, y, a.face, this.img[a.who]);
    if (dusk > 0) { c.globalAlpha = dusk * .62; this.sprite(a.who, s.pic, x, y, a.face, this.tinted[a.who + 'dusk']); c.globalAlpha = 1; }
    if (a.flash > 2) { c.globalAlpha = a.who === 'giant' ? .5 : .75; this.sprite(a.who, s.pic, x, y, a.face, this.tinted[a.who + 'white']); }
    c.globalAlpha = 1;
  }
  /** While he gathers himself the street sinks into the deep, and something down there keeps a small light burning. */
  private deep(k: number) {
    const c = this.ctx; c.fillStyle = `rgba(3,7,15,${.9 * k})`; c.fillRect(-12, -12, W + 24, H + 24);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55 * k; c.drawImage(this.abyss, 0, 0, W, 250); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  private shadow(a: Actor, cam: number) {
    const c = this.ctx, k = Math.max(.35, 1 - a.y / 110) * (a.who === 'giant' ? 46 : 20); c.fillStyle = 'rgba(0,0,0,.42)';
    c.beginPath(); c.ellipse(a.x - cam, STREET.top + a.z + 1, k, k * .2, 0, 0, Math.PI * 2); c.fill();
  }
  private ring(x: number, y: number, r: number) {
    const c = this.ctx, k = Math.max(0, 1 - r / 380); c.save(); c.beginPath(); c.rect(-10, STREET.top - 16, W + 20, 120); c.clip();
    for (const [d, a, wdt] of [[0, .95, 3], [-7, .5, 2], [-15, .25, 2]]) { if (r + d < 4) continue; c.strokeStyle = `rgba(150,245,240,${a * (.35 + k * .65)})`; c.lineWidth = wdt; c.beginPath(); c.ellipse(x, y, r + d, (r + d) * .3, 0, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  }
  private loose(cam: number) {
    const c = this.ctx;
    for (const b of this.bits) { c.globalAlpha = Math.min(1, (b.life - b.age) / 10); c.fillStyle = b.color; c.fillRect(half(b.x - cam), half(b.y), b.size, b.size); }
    for (const b of this.bursts) {
      const k = b.age / b.life, x = b.x - cam; c.globalAlpha = 1 - k; c.strokeStyle = b.color; c.fillStyle = b.color;
      if (b.life > 20) { c.lineWidth = 2; c.beginPath(); c.arc(x, b.y, b.size * k, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(x, b.y, b.size * k * .7, 0, Math.PI * 2); c.stroke(); continue; }
      for (let i = 0; i < 7; i++) { const a = b.turn + i * .9, r0 = b.size * k * .8, r1 = b.size * (.45 + k * .7) * (i % 2 ? 1 : .6); c.lineWidth = Math.max(.5, 2.4 * (1 - k)); c.beginPath(); c.moveTo(x + Math.cos(a) * r0, b.y + Math.sin(a) * r0); c.lineTo(x + Math.cos(a) * r1, b.y + Math.sin(a) * r1); c.stroke(); }
      if (b.age < 3) { const s = b.size * .34; c.beginPath(); c.arc(x, b.y, s, 0, Math.PI * 2); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  private rain(cam: number) {
    const c = this.ctx; c.strokeStyle = 'rgba(165,195,225,.26)'; c.lineWidth = .5; c.beginPath();
    for (let i = 0; i < 90; i++) { const v = 7 + i % 5, x = ((i * 97.3 - this.time * 2.1 - cam * (.6 + i % 3 * .25)) % 700 + 700) % 700 - 30, y = (i * 53.7 + this.time * v) % 400 - 20; c.moveTo(x, y); c.lineTo(x - 3, y + 10); }
    c.stroke();
  }
  private mist(cam: number, y: number, a: number, v: number) {
    const c = this.ctx; c.globalAlpha = a; c.imageSmoothingEnabled = true;
    for (let i = 0; i < 6; i++) { const x = ((i * 211 + this.time * v * (i % 2 ? .3 : .5) - cam * .7) % 1100 + 1100) % 1100 - 330; c.drawImage(this.fog, x, y + Math.sin(this.time / 90 + i * 2) * 4, 330, 46); }
    c.globalAlpha = 1; c.imageSmoothingEnabled = false;
  }
  /** Her light: a small glow that waits further down the street whenever the way is clear. */
  private lantern(w: World, cam: number) {
    if (w.place !== 'village' || w.locked || w.scene || w.foes().length) return;
    const c = this.ctx, x = w.hero.x + 170 + Math.sin(this.time / 40) * 9 - cam, y = STREET.top - 14 + Math.sin(this.time / 26) * 5; c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'lighter';
    c.globalAlpha = .75 + Math.sin(this.time / 9) * .12; c.drawImage(this.glow, x - 34, y - 34, 68, 68); c.globalAlpha = 1; c.fillStyle = '#dffcff'; c.fillRect(half(x - 1), half(y - 1), 2.5, 2.5); c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
  }
  private light(w: World) {
    const c = this.ctx; c.imageSmoothingEnabled = true; c.drawImage(this.edge, 0, 0, W, H);
    if (w.mood === 'cold') { c.fillStyle = 'rgba(34,52,92,.2)'; c.fillRect(0, 0, W, H); }
    const hurt = w.hero.hp > 0 && w.hero.hp < 28 ? .55 + Math.sin(this.time / 9.5) * .25 : 0, a = Math.max(hurt, this.heat * (.34 + Math.sin(this.time / 24) * .07), w.hero.move === 'howl' ? .68 : 0) * (w.great ? 1 - GreatCut.dusk(w.great.t) : 1);
    if (a > .02) { c.globalAlpha = Math.min(1, a); c.drawImage(this.redEdge, 0, 0, W, H); c.globalAlpha = 1; }
    c.imageSmoothingEnabled = false;
  }
  private gauges(w: World) {
    const c = this.ctx, a = 1 - this.bars; if (a < .05) return; c.globalAlpha = a;
    const bar = (x: number, y: number, wd: number, h: number, part: number, lag: number, col: string, top: string) => {
      c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(x - 1.5, y - 1.5, wd + 3, h + 3); c.fillStyle = '#e8d9b0'; c.fillRect(x, y, wd * Math.max(0, lag), h); c.fillStyle = col; c.fillRect(x, y, wd * Math.max(0, part), h); c.fillStyle = top; c.fillRect(x, y, wd * Math.max(0, part), 1);
    };
    bar(16, 15, 128, 6, w.hero.hp / 100, this.hpShown / 100, '#8f1720', '#d2404a');
    const full = w.rage >= 100, p = .6 + Math.sin(this.time / 6) * .4; bar(16, 25, 92, 3, w.rage / 100, w.rage / 100, full ? `rgb(255,${120 + p * 110 | 0},70)` : '#b8622a', full ? '#fff3c4' : '#e39a4e');
    if (full) { // a small flame: the scream is ready
      c.fillStyle = '#ff8a3c'; const f = Math.sin(this.time / 4); c.beginPath(); c.moveTo(113, 30); c.quadraticCurveTo(109, 25, 114 + f, 17); c.quadraticCurveTo(122, 25, 118, 30); c.fill(); c.fillStyle = '#ffe9a8'; c.fillRect(114.5, 26, 2, 3);
    }
    if (w.giant && w.giant.hp > 0) bar(170, H - 20, 300, 5, w.giant.hp / w.giant.max, this.bossShown, w.phase === 2 ? '#1f8f92' : '#6f6a4c', w.phase === 2 ? '#8ff5ee' : '#b9ad78');
    c.globalAlpha = 1;
  }

  /* ---------- story pictures ---------- */
  /** `t` in seconds from the start of the tale, `seen` 0 to 1. */
  panel(name: Panel, t: number, seen: number) {
    const c = this.ctx; this.paint.draw(name, t, this.quake);
    c.imageSmoothingEnabled = true; c.drawImage(this.edge, 0, 0, W, H); c.imageSmoothingEnabled = false;
    if (this.flash > .02) { c.globalAlpha = Math.min(1, this.flash); c.fillStyle = this.flashRage ? '#b30f1a' : '#eaf6ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    c.fillStyle = '#000'; c.fillRect(0, 0, W, 26); c.fillRect(0, H - 26, W, 26); this.dark(1 - seen);
  }
  hit(flash: number, quake: number, red = false) { this.flash = Math.max(this.flash, flash); this.quake = Math.max(this.quake, quake); if (flash) this.flashRage = red; }
  dark(a: number) { if (a <= 0) return; const c = this.ctx; c.setTransform(2, 0, 0, 2, 0, 0); c.globalAlpha = Math.min(1, a); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  /** The only sign on the first picture: a plain triangle. `part` fills while things load. */
  begin(part: number, ready: boolean) {
    const c = this.ctx, p = .75 + Math.sin(this.time / 26) * .25; c.setTransform(2, 0, 0, 2, 0, 0); this.dark(.45);
    if (!ready) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(240, 180, 160, 2); c.fillStyle = '#e39a4e'; c.fillRect(240, 180, 160 * part, 2); return; }
    c.globalAlpha = p; c.fillStyle = '#f3e6cf'; c.beginPath(); c.moveTo(308, 158); c.lineTo(342, 180); c.lineTo(308, 202); c.closePath(); c.fill(); c.globalAlpha = 1;
  }
  fresh() { this.bits = []; this.bursts = []; this.ghosts = []; this.trail = []; this.quake = this.flash = this.bars = this.storm = 0; this.hpShown = 100; this.bossShown = 1; this.great.fresh(); this.paint.fresh(); }
}
