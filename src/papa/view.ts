// Draws the story mode on 1280x720 pixels, the fight and the story pictures alike. The fight is measured in units, 640 across and 360 down:
// two pixels each. The pictures of the figures are kept in pixels, so whoever draws one divides its size by FINE.
import { AIR } from './breath';
import { Lights } from './lights';
import { Lone } from './lone';
import { Brine, onWater } from './brine';
import { Burning } from './burning';
import { Press } from './press';
import { Silt } from './silt';
import type { Sunk } from './sunk';
import { CHAIN } from './chain';
import { Crumble } from './crumble';
import type { Giant } from './colossus';
import { Dusk, inStorm, veiled } from './dusk';
import { Feats } from './feats';
import type { Bolt } from './foes';
import { Heat } from './heat';
import { Iron } from './iron';
import { FINE, grain, Ink, TONES, TRAIL, type Slice, type Tone } from './ink';
import { isSmall, MOVES, type Who } from './moves';
import { Painter, scratched } from './paint';
import { PICTURES, type Panel } from './tale';
import { Shine } from './shine';
import { Shore } from './title';
import { PLEA } from './nest';
import { FLIT } from './quill';
import { RUIN } from './ruin';
import { hidden, type Net } from './snare';
import { sunken } from './mirror';
import { EMBER, PEAL, STREET, WIDTH, type Actor, type Beat, type Place, type World } from './world';

/** Where a picture lies in its sheet and the point between its feet, all in pixels. */
export type Frame = [x: number, y: number, w: number, h: number, ax: number, ay: number];
const W = 640, H = 360, ART = 'papa/art/';
/** Things so close to the eye that they pass faster than the street: what, and where in their own row, in units. The first five stand up from below, the others hang from above. */
const NEAR: Record<Place, readonly (readonly [thing: string, x: number, deep: number])[]> = {
  village: [['posts', 60, 66], ['net', 470, -14], ['rocks', 880, 52], ['fence', 1450, 56], ['ropes', 1890, -30], ['posts', 2330, 74], ['rocks', 2820, 50], ['net', 3260, -8], ['fence', 3700, 58], ['posts', 4080, 62]],
  wreck: [['ribs', 40, 46], ['ropes', 420, -20], ['net', 960, -10], ['ribs', 1420, 50], ['sail', 1830, -36], ['ropes', 2280, -26], ['ribs', 2560, 44]],
  church: [['rail', -10, 92], ['sail', 330, -40], ['rocks', 1010, 54], ['chains', 760, -44], ['rail', 1330, 88]],
  cells: [['chains', 90, -30], ['bars', 560, -64], ['posts', 1010, 86], ['chains', 1420, -44], ['bars', 1900, -58], ['rocks', 2330, 70], ['chains', 2700, -26], ['bars', 3180, -62], ['chains', 3560, -40]],
  wheel: [['chains', 60, -50], ['rocks', 470, 76], ['chains', 830, -34], ['rail', 1320, 100]],
  foundry: [['chains', 40, -40], ['posts', 520, 84], ['bars', 930, -66], ['chains', 1340, -30], ['rocks', 1820, 68], ['chains', 2250, -46], ['bars', 2700, -60], ['posts', 3160, 86], ['chains', 3560, -34]],
  mill: [['chains', 60, -40], ['bars', 700, -66], ['posts', 1290, 88], ['chains', 1990, -44], ['chains', 2720, -34], ['posts', 3420, 90], ['chains', 4470, -46], ['bars', 5230, -62], ['posts', 5560, 92], ['chains', 6330, -40], ['rocks', 6900, 72], ['chains', 7300, -36], ['bars', 7660, -70]],
  sunk: [['chains', 420, -36], ['rocks', 1010, 74], ['bars', 1640, -60], ['chains', 2280, -44], ['posts', 2900, 92], ['chains', 3520, -30], ['ribs', 4170, 60], ['bars', 4900, -64], ['chains', 5480, -40], ['rocks', 6090, 76], ['chains', 6720, -34], ['net', 7300, -20], ['bars', 7930, -58], ['chains', 8420, -42], ['rocks', 9040, 74], ['chains', 9560, -36], ['rocks', 10240, 80], ['chains', 10700, -48]],
  crucible: [['chains', 20, -46], ['rail', 520, 104], ['chains', 900, -38], ['rocks', 1330, 74]],
  night: [['posts', 640, 74], ['net', 980, -14], ['fence', 1700, 62], ['ropes', 2360, -28], ['rocks', 3100, 60], ['posts', 3900, 80], ['net', 4700, -10], ['fence', 5600, 66], ['posts', 6500, 78], ['ropes', 7400, -26], ['rocks', 8300, 62], ['fence', 9200, 70], ['net', 10100, -12]],
  flooded: [['chains', 20, -46], ['rocks', 420, 70], ['chains', 900, -38], ['rail', 1300, 100]],
  bridge: [['rail', -20, 100], ['ropes', 420, -30], ['rocks', 860, 66], ['posts', 1330, 84], ['rail', 1800, 102], ['net', 2260, -16], ['rocks', 2700, 68], ['posts', 3120, 86], ['ropes', 3540, -28]],
  pier: [['rocks', 30, 72], ['net', 470, -18], ['rail', 900, 104], ['rocks', 1360, 70]],
  sea: [['posts', 90, 78], ['fence', 640, 74], ['ribs', 1240, 70], ['posts', 1900, 84], ['rocks', 2440, 74], ['fence', 3010, 78], ['posts', 3620, 80]],
  deep: [['ribs', -40, 92], ['posts', 1880, 90]],
};
const HORIZON: Record<Place, number> = { village: 224, wreck: 226, church: 240, cells: 240, sunk: 299, wheel: 236, foundry: 240, mill: 251, crucible: 240, night: 224, flooded: 240, bridge: 240, pier: 240, sea: 225, deep: 237 };
/** Prisoners who no longer get up: where along the street they sit with their backs to the wall, and which way they face. They lift their heads when he comes by. */
const SEATED: Partial<Record<Place, readonly (readonly [x: number, face: number])[]>> = { cells: [[236, -1], [596, 1], [742, -1], [1190, 1], [1316, 1], [1742, -1], [1880, 1], [2330, -1], [2462, 1]] };
interface Bit { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; color: string; fall: number; floor: number }
/** A mark that lives for a few ticks: splinters, a ring, a cut across a body, steel catching the light, a ball of dust. */
interface Mark { what: 'spikes' | 'ring' | 'gash' | 'star' | 'puff'; x: number; y: number; age: number; life: number; size: number; tone: Tone; turn: number; vx?: number; vy?: number }
/** Small signs, painted pixel by pixel: `#` is a pixel. They stand for keys, never for words. */
const SIGNS = {
  shield: ['.#######.', '#.......#', '#.......#', '#.......#', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....'],
  blade: ['.......##', '......#.#', '.....#.#.', '....#.#..', '.#.#.#...', '..#.#....', '.#.#.....', '#...#....', '.........'],
  down: ['.........', '....#....', '....#....', '..#####..', '....#....', '....#....', '....#....', '....#....', '...###...'],
  bell: ['....#....', '...###...', '..#####..', '..#####..', '..#####..', '.#######.', '#########', '....#....', '.........'],
  leap: ['....#....', '...###...', '..#.#.#..', '.#..#..#.', '....#....', '....#....', '....#....', '....#....', '.........'],
  chain: ['.###.....', '#...#....', '#..###...', '.##.#.#..', '..#.#.#..', '..#.#.##.', '...###..#', '....#...#', '.....###.'],
  flame: ['....#....', '....##...', '..#.###..', '..#####..', '.###.###.', '.##...##.', '.##...##.', '..##.##..', '...###...'],
  bolt: ['.....###.', '....###..', '...###...', '..######.', '.######..', '...###...', '..###....', '.###.....', '.#.......'],
  on: ['.........', '#...#....', '##..##...', '.##..##..', '..##..##.', '.##..##..', '##..##...', '#...#....', '.........'],
  turn: ['..#####..', '.#.....#.', '#.......#', '#....#..#', '#...###.#', '#....#..#', '.#..#..#.', '..##..#..', '.........'],
} as const;
/** The bell he rings hangs over the street for this many ticks and falls apart into water. */
const TOLL = { life: 58, stages: 10 };
interface Ghost { who: Who; pic: string; x: number; y: number; face: number; age: number; tint: 'red' | 'blue' }

/** The next whole pixel. */
const half = (v: number) => Math.round(v * FINE) / FINE;
// the father stays in front of whoever stands level with him
const depth = (a: Actor) => a.z + (a.who === 'hero' ? 7 : 0) + a.id * .001;

export class View {
  /** What is shown. The fight paints on it in units. */
  readonly ctx: CanvasRenderingContext2D; readonly g: CanvasRenderingContext2D; readonly ink = new Ink();
  readonly img: Record<string, HTMLImageElement> = {}; private blaze!: HTMLCanvasElement;
  private frames!: Record<Who | 'hands' | 'blaze', Record<string, Frame>> & { shade: Record<string, Giant>; front: Record<string, Frame>; iron: Record<string, Frame>; ruin: Record<string, Frame>; night: Record<string, Frame>; mill: Record<string, Frame>; sunk: Record<string, Frame> };
  readonly shine = new Shine(who => who === 'blaze' ? this.blaze : this.img[who], (who, pic) => this.frames[who as Who][pic]);
  private bits: Bit[] = []; private marks: Mark[] = []; private ghosts: Ghost[] = []; private trail: Slice[] = []; private stroke = ''; private blade: [number, number, number, number] | null = null; private turn = 0;
  private quake = 0; private flash = 0; private flashRage = false; private bars = 0; private storm = 0; time = 0; private hpShown = 100; private bossShown = 1; private heat = 0; hush = 0; private way = 0; private far = 0; private words = 0;
  private fog!: HTMLCanvasElement; private smoke!: HTMLCanvasElement; glow!: HTMLCanvasElement; warm!: HTMLCanvasElement; private edge!: HTMLCanvasElement; private redEdge!: HTMLCanvasElement;

  /** The player wants no shaking. */
  calm = false;
  /** He has laid it down: from now on the shore is empty. */
  dawn = false;
  /** Her needle on its way down, and how dark it is in the ship just now. */
  private arcs: Slice[][] = []; private quick: Slice[][] = []; private night = 0; private wraps = new Map<string, HTMLCanvasElement>(); private shade2!: CanvasRenderingContext2D;
  private shore: Shore | null = null; private paint: Painter; private feats: Feats; private bells: HTMLCanvasElement[] = []; private ringing: { x: number; y: number; age: number; face: number }[] = [];

  private iron = new Iron(this); private heat2 = new Heat(this); private dusk = new Dusk(this); private brine = new Brine(this); private lights = new Lights(this); private lone = new Lone(this); private crumble = new Crumble(this); private burning = new Burning(this); private stamps = new Press(this); private silt = new Silt(this); cam = 0;
  /** A round, orange glow. */
  fire!: HTMLCanvasElement; violet!: HTMLCanvasElement;

  constructor(public canvas: HTMLCanvasElement) {
    canvas.width = W * FINE; canvas.height = H * FINE; this.ctx = this.g = canvas.getContext('2d', { alpha: false })!;
    this.paint = new Painter(this.ctx, this.img, cold => cold ? this.glow : this.warm); this.shade2 = this.sheet(W, H).getContext('2d')!; this.feats = new Feats(this);
  }
  async load(progress: (part: number) => void) {
    const names = ['title-cloak', 'title-sea0', 'title-sea1', 'hero', 'giant', 'mender', 'fisher', 'hound', 'whaler', 'bearer', 'jailer', 'wretch', 'morrow', 'sevrin', 'ladler', 'husk', 'veyra', 'shrike', 'warden', 'hands', 'front', 'iron', 'knell', 'village-far', 'village-floor', 'wreck-far', 'wreck-floor', 'church-far', 'church-floor', 'cells-far', 'cells-floor', 'wheel-far', 'wheel-floor', 'foundry-far', 'foundry-floor', 'crucible-far', 'crucible-floor', 'flooded-far', 'flooded-floor', 'bridge-far', 'bridge-floor', 'pier-far', 'pier-floor', 'sea-far', 'sea-floor', 'deep-far', 'deep-floor', 'child', 'lurer', 'yoke', 'stoker', 'title-dawn', 'claw', 'shade', 'ruin', 'fall-far', 'night-far', 'night-floor', 'night', 'pair', 'mill-far', 'mill-floor', 'mill', 'ram', 'sunk-far', 'sunk-dark', 'sunk', 'diver', 'eel', ...PICTURES]; let done = 0;
    this.frames = await (await fetch(ART + 'frames.json')).json();
    const one = (n: string) => new Promise<void>((ok, no) => {
      const i = new Image(); i.onload = () => { this.img[n] = i; progress(++done / names.length); ok(); }; i.onerror = () => no(new Error('picture missing: ' + n)); i.src = `${ART}${n}.webp`;
    });
    await one('title'); await Promise.all(names.map(one)); this.paint.films.fetch(); // something to look at first
    this.feats.prepare(); this.burning.prepare(); this.blaze = this.heat2.kindled(this.img.hero); this.frames.blaze = this.frames.echo = this.frames.twin = this.frames.hero; this.img.echo = this.img.twin = this.img.hero;
    const bell = this.img.knell; this.bells = Array.from({ length: TOLL.stages }, (_, i) => { // it is eaten away from the rim up, pixel by pixel
      const c = this.sheet(bell.width, bell.height), g = c.getContext('2d')!; g.drawImage(bell, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), k = i / (TOLL.stages - 1);
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (grain(x * .08, y * .035) * .75 + (1 - y / c.height) * .35 < k * 1.15 - .06) d.data[(y * c.width + x) * 4 + 3] = 0; g.putImageData(d, 0, 0); return c;
    });
    this.shore = new Shore(this.img); this.fog = this.soft(256, 64, 'rgba(150,176,205,'); this.smoke = this.soft(256, 64, 'rgba(206,92,62,'); this.glow = this.soft(128, 128, 'rgba(120,220,235,'); this.warm = this.soft(128, 128, 'rgba(255,214,150,'); this.fire = this.soft(128, 128, 'rgba(255,128,40,'); this.violet = this.soft(128, 128, 'rgba(176,140,255,');
    this.edge = this.vignette('0,0,0', .78); this.redEdge = this.vignette('150,8,14', .85);
  }
  private sheet(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  tint(i: HTMLImageElement, color: string) { const c = this.sheet(i.width, i.height), g = c.getContext('2d')!; g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }
  private soft(w: number, h: number, rgba: string) {
    const c = this.sheet(w, h), g = c.getContext('2d')!; g.scale(1, h / w); const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, rgba + '.55)'); r.addColorStop(.5, rgba + '.18)'); r.addColorStop(1, rgba + '0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); return c;
  }
  private vignette(rgb: string, a: number) {
    const c = this.sheet(W / 4, H / 4), g = c.getContext('2d')!; g.scale(1, H / W); const r = g.createRadialGradient(W / 8, W / 8, W * .1, W / 8, W / 8, W * .165);
    r.addColorStop(0, `rgba(${rgb},0)`); r.addColorStop(1, `rgba(${rgb},${a})`); g.fillStyle = r; g.fillRect(0, 0, W / 4, W / 4); return c;
  }

  /* ---------- what a beat of the fight looks like ---------- */
  react(b: Beat, w: World) {
    if (b.k === 'took') this.lights.took(b.prize, b.x, b.z); if (b.k === 'mend') this.lights.mended(b.x, b.z);
    if (b.k === 'shake') this.quake = Math.max(this.quake, b.v);
    if (b.k === 'flash') { this.flash = Math.max(this.flash, b.v); this.flashRage = !!b.rage; }
    if (b.k === 'spark' && b.kind === 'coal') { this.lone.coal(b.x, STREET.top + b.z - b.y, b.dir, b.big); return; }
    if (b.k === 'spark' && b.kind === 'fire') { this.spray(b.x, STREET.top + b.z - b.y, 6, ['#ffeaa4', '#ffb340', '#e2621e'], 0, STREET.top + b.z); return; }
    if (b.k === 'melt') this.molten(b.x, STREET.top + b.z, b.cold); if (b.k === 'shell') { const y = STREET.top + b.z; this.spray(b.x, y - 34, 60, ['#5a4436', '#3c2c26', '#8a6a4c', '#ffb340'], 0, y); this.mark('ring', b.x, y - 34, 18, 60, 'iron'); this.mark('spikes', b.x, y - 34, 18, 46, 'smoke', 1); this.dust(b.x, y, 14); this.hush = .45; }
    if (b.k === 'spark') {
      const y = STREET.top + b.z - b.y, col = { water: ['#7fe3e6', '#2c8f9c', '#d6fbff'], blood: ['#8f1019', '#c4202b', '#4a070c'], iron: ['#fff4cf', '#ffc65c', '#ff8a2b'], stone: ['#c9b27a', '#8b7646', '#7fe3e6'], fire: ['#ffeaa4', '#ffb340', '#e2621e'], coal: [] as string[] }[b.kind];
      const steel = b.kind === 'iron', tone: Tone = steel ? 'iron' : 'blood', lean = this.way + (Math.random() - .5) * .9;
      if (w.great && w.great.kind !== 'shade') { this.spray(b.x, y, 8, col, b.dir * 1.6, STREET.top + b.z); return; } // those two paint their own blood
      if (steel) { this.mark('star', b.x, y, b.big ? 16 : 11, b.big ? 46 : 26, tone); if (b.big) this.mark('ring', b.x, y, 18, 74, tone); }
      else { this.mark('gash', b.x, y, b.big ? 15 : 11, b.big ? 250 : 130 + Math.random() * 50, tone, lean); if (b.big) this.mark('gash', b.x, y, 12, 150, tone, lean + 1 + Math.random() * .7); this.mark('ring', b.x, y, b.big ? 17 : 12, b.big ? 44 : 26, tone); }
      this.mark('spikes', b.x, y, b.big ? 17 : 12, b.big ? 40 : 23, steel ? tone : 'smoke', Math.random() * 3); this.hush = Math.max(this.hush, b.big ? .62 : .26);
      this.spray(b.x, y, b.big ? 26 : 13, col, b.dir * 1.6, STREET.top + b.z);
    }
    if (b.k === 'flit') { this.dusk.streak(b.x, STREET.top + b.z - b.y, b.to); this.spray(b.to, STREET.top + b.z - b.y, 24, ['#ffffff', '#ddd0ff', '#a07cf0'], 0, STREET.top + b.z); this.mark('star', b.to, STREET.top + b.z - b.y, 13, 50, 'storm'); this.hush = Math.max(this.hush, .4); }
    if (b.k === 'peal') { this.ringing.push({ x: b.x, y: STREET.top + b.z, age: 0, face: w.hero.face }); this.spray(b.x, STREET.top + b.z - 4, 50, ['#b6fff6', '#3ad8d6', '#148093'], 0, STREET.top + b.z); this.mark('spikes', b.x, STREET.top + b.z - 6, 18, 60, 'sea', 0); this.hush = .55; this.storm = Math.max(this.storm, .3); }
    if (b.k === 'torn') { const y = STREET.top + b.z; for (const [n, col] of [[34, ['#8a7a5a', '#5b4d38', '#b7a47c']], [16, ['#7fe3e6', '#2c8f9c', '#d6fbff']]] as const) this.spray(b.x, y - (b.y ?? 26), n, [...col], 0, y); this.mark('ring', b.x, y - (b.y ?? 26), 16, 40, 'cold'); }
    if (b.k === 'heal') { const y = STREET.top + b.z; for (let i = 0; i < 26; i++) this.bit(b.x + (Math.random() - .5) * 40, y - Math.random() * 40, (w.waif.x - b.x) * .006 + (Math.random() - .5) * .6, -1 - Math.random() * 1.4, 60 + Math.random() * 40, ['#fff6d8', '#ffe2a8', '#ffc27a'][i % 3], -.004); this.mark('ring', b.x, y - 30, 24, 54, 'iron'); }
    if (b.k === 'cue') {
      if (w.sunk) { this.silt.react(b.name, b.x, w); return; } if (inStorm(w)) this.gale(b.name, b.x, w); if (onWater(w.place) || w.arm === 'anchor') this.brine.splash(b.name, b.x, w);
      if (b.name === 'hcatch' || b.name === 'gcatch') { this.mark('star', b.x, STREET.top + w.hero.z - 30, 16, 44, 'iron'); this.mark('ring', b.x, STREET.top + w.hero.z - 30, 15, 40, b.name === 'hcatch' ? 'cold' : 'iron'); }
      const near = (n: string) => w.actors.find(a => Math.abs(a.x - b.x) < .01 && MOVES[a.who][a.move].steps[a.step].cue?.includes(n));
      const a = near(b.name); if (!a) return; const y = STREET.top + a.z;
      if (b.name === 'ground') { const x = a.x + a.face * (a.move === 'crash' ? 50 : 76); this.spray(x, y, 30, ['#8fb7ff', '#5b6478', '#d8ecff'], 0, y); this.dust(x, y, 10); this.kick(x, y, 1); this.kick(x, y, -1); if (a.move !== 'crash') { this.mark('spikes', x, y - 4, 16, 44, 'cold', 0); this.mark('ring', x, y, 18, 70, 'cold'); } }
      if (b.name === 'bslam') { this.spray(a.x + a.face * 86, y, 46, ['#8a93a3', '#5b6478', '#9ff0ef'], 0, y); this.dust(a.x + a.face * 86, y, 12); this.kick(a.x + a.face * 86, y, 1.5); this.kick(a.x + a.face * 86, y, -1.5); this.mark('spikes', a.x + a.face * 86, y - 6, 20, 62, 'smoke', 0); this.hush = .5; }
      if (b.name === 'glass') this.mark('star', a.x - a.face * 26, y - 14, 14, 40, 'cold');
      if (b.name === 'bstep' || b.name === 'bknees') this.dust(a.x, y, 8);
      if (b.name === 'dstep') this.dust(a.x, y, 4); if (b.name === 'skid' && a.who === 'hound' || b.name === 'hleap') this.kick(a.x - a.face * 14, y, -a.face);
      if (b.name === 'dram' || b.name === 'dchop') { const x = a.x + a.face * 42; this.mark('spikes', x, y - 10, 15, 36, 'smoke', 0); this.kick(x, y, a.face); this.spray(x, y, 16, ['#8a93a3', '#5b6478', '#9ff0ef'], a.face, y); }
      if (b.name === 'dbreak') { const x = a.x + a.face * 16; this.spray(x, y - 34, 34, ['#9a7a52', '#5e4630', '#c9a877', '#39291c'], -a.face * 1.4, y); this.mark('ring', x, y - 34, 16, 48, 'iron'); }
      if (b.name === 'land' || b.name === 'fall') { this.kick(a.x, y, .7); this.kick(a.x, y, -.7); } if (b.name === 'roll') this.kick(a.x - a.face * 8, y, -a.face * 1.2);
      if (b.name === 'toll') for (const [size, life] of [[96, 26], [70, 30], [44, 34]]) this.mark('ring', a.x + a.face * 8, y - 84, life, size, 'sea');
      if (b.name === 'scream') { this.dust(a.x, y, 16); this.spray(a.x, y - 26, 40, ['#c4202b', '#ff5a3c', '#5b0a10'], 0, y); }
      if (b.name === 'knell') for (const [size, life] of [[90, 22], [60, 28]]) this.mark('ring', a.x + a.face * 74, y - 6, life, size, 'sea');
      if (a.who === 'mender') this.weaves(b.name, a, y); this.lone.react(b.name, a, y, w); this.clatter(b.name, a, y); this.smithy(b.name, a, y);
      if (b.name === 'fdie' || b.name === 'frise') this.spray(a.x, y - 8, 18, ['#7fe3e6', '#2c8f9c', '#d6fbff'], 0, y);
    }
  }
  get shade() { return this.frames.shade; }
  get irons() { return this.frames.iron; }
  /** Pieces of the bridge. */
  get ruins() { return this.frames.ruin; }
  /** What stands and burns in the street of that night. */
  get nights() { return this.frames.night; }
  /** The hammers, and everything around them. */
  get mills() { return this.frames.mill; }
  /** The box of one picture, of somebody or of something under water. The sheet of the dark, and the shade around the picture. */
  box(who: string, pic: string) { return this.frames[who as Who][pic]; }
  get veil() { return this.shade2; }
  get rim() { return this.edge; }
  get coal() { return this.frames.stoker.heap; }
  /** What the sounds of the prison look like. */
  private clatter(name: string, a: Actor, y: number) {
    const ahead = (n: number) => a.x + a.face * n, stone = ['#8a93a3', '#5b6478', '#c4743a'];
    if (name === 'gslam') { const x = ahead(62); this.spray(x, y, 46, stone, 0, y); this.dust(x, y, 14); this.kick(x, y, 1.6); this.kick(x, y, -1.6); this.mark('spikes', x, y - 6, 20, 64, 'iron', 0); this.mark('ring', x, y, 20, 72, 'smoke'); this.hush = .5; }
    if (name === 'gwhip') { const back = a.step > 3, l: Slice[] = [], n = 34; for (let i = 0; i <= n; i++) { const u = i / n, r = Math.PI * (back ? u : 1 - u) , x = Math.cos(r) * a.face, d = Math.sin(r) * 13; l.push({ tx: a.x + x * 100, ty: y - 9 + d, rx: a.x + x * 56, ry: y - 12 + d * .55, age: (1 - u) * 6, cut: !i, s: u * 300 }); } this.arcs.push(l); this.kick(ahead(back ? -70 : 80), y, back ? -a.face : a.face); this.spray(ahead(back ? -80 : 84), y - 6, 14, stone, back ? -a.face : a.face, y); }
    if (name === 'gstep' || name === 'gfall') this.dust(a.x, y, name === 'gfall' ? 22 : 8); if (name === 'gknees') { this.dust(a.x, y, 24); this.kick(a.x, y, 1.6); this.kick(a.x, y, -1.6); this.mark('ring', a.x, y, 20, 60, 'smoke'); }
    if (name === 'gwhirl') this.mark('star', a.x, y - 106, 12, 30, 'iron'); if (name === 'glift') this.mark('star', ahead(-14), y - 104, 14, 28, 'iron'); if (name === 'gcoil') this.mark('star', ahead(-46), y - 24, 15, 30, 'iron');
    if (name === 'groar') for (const [size, life] of [[170, 26], [120, 32], [70, 38]]) this.mark('ring', ahead(8), y - 88, life, size, 'iron');
    if (name === 'gheave') { this.spray(ahead(20), y - 10, 40, stone, 0, y); this.dust(a.x, y, 14); }
    if (name === 'gstruck' && a.move !== 'hurt') this.spray(ahead(14), y - 50, 16, ['#8f1019', '#c4202b', '#4a070c'], -a.face, y);
    if (name === 'gkey') this.mark('star', ahead(61), y - 60, 40, 26, 'iron');
    if (name === 'jcoil') this.mark('star', ahead(-26), y - 50, 13, 24, 'iron'); if (name === 'jdoor') for (const s of [-70, 70]) { this.dust(a.x + s, STREET.top + 4, 10); this.mark('ring', a.x + s, STREET.top - 40, 18, 40, 'iron'); }
    if (name === 'jkeys' && a.move === 'call') this.mark('ring', ahead(16), y - 54, 26, 30, 'iron');
    if (name === 'tgrab') this.mark('ring', ahead(12), y - 14, 14, 24, 'smoke'); if (name === 'hchain') this.mark('star', ahead(31), y - 46, 9, 24, 'cold');
    if (name === 'skid' && a.move === 'dragged') { this.kick(ahead(8), y, a.face); this.kick(ahead(-4), y, a.face * .6); }
  }
  /** Iron that has come down: it bursts, or the water swallows it. */
  private molten(x: number, y: number, cold: boolean) {
    this.spray(x, y - 4, 34, cold ? ['#d6fbff', '#7fa9b8', '#ffb340', '#dfe5f2'] : ['#fff0b4', '#ffb340', '#e2621e', '#a5321a'], 0, y); this.mark('spikes', x, y - 5, 16, cold ? 34 : 44, cold ? 'sea' : 'iron', 0); this.mark('ring', x, y, 17, 44, cold ? 'sea' : 'iron');
    if (cold) for (let i = 0; i < 5; i++) this.mark('puff', x + (i - 2) * 9, y - 4, 34 + i * 4, 9, 'smoke', Math.random() * 40, (i - 2) * .3, -.7);
  }
  /** What the sounds of the foundry look like, and what he himself won there. */
  private smithy(name: string, a: Actor, y: number) {
    const ahead = (n: number) => a.x + a.face * n, hot = ['#fff0b4', '#ffb340', '#e2621e', '#a5321a'];
    if (name === 'vslam') { const x = ahead(60); this.spray(x, y - 4, 64, hot, 0, y); this.dust(x, y, 14); this.kick(x, y, 1.6); this.kick(x, y, -1.6); this.mark('spikes', x, y - 6, 20, 70, 'iron', 0); this.mark('star', x, y - 8, 16, 60, 'iron'); this.mark('ring', x, y, 20, 80, 'iron'); this.hush = .5; }
    if (name === 'vsweep') { const l: Slice[] = [], n = 30; for (let i = 0; i <= n; i++) { const u = i / n, q = 2.7 - u * 2.75, x = Math.cos(q) * a.face, d = Math.sin(q) * 11; l.push({ tx: a.x + x * 84, ty: y - 46 + d, rx: a.x + x * 46, ry: y - 50 + d * .55, age: (1 - u) * 6, cut: !i, s: u * 260 }); } this.arcs.push(l); this.kick(ahead(50), y, a.face); }
    if (name === 'vstep') this.dust(a.x, y, 8); if (name === 'vkneel') { this.dust(a.x, y, 20); this.kick(a.x, y, 1.4); this.kick(a.x, y, -1.4); } if (name === 'vfall') { this.dust(a.x, y, 40); this.spray(a.x, y - 30, 60, ['#3c3a40', '#77716c', '#a9a29a', '#ffb340'], 0, y); this.mark('ring', a.x, y, 24, 90, 'smoke'); }
    if (name === 'vlift') this.mark('star', ahead(-22), y - 104, 13, 26, 'iron'); if (name === 'vdip') { this.mark('star', ahead(-20), y - 112, 26, 40, 'iron'); this.spray(ahead(-20), y - 108, 18, hot, 0, y); }
    if (name === 'vcatch') { this.mark('star', ahead(32), y - 72, 18, 60, 'iron'); this.mark('ring', ahead(32), y - 72, 18, 66, 'iron'); this.hush = .6; } if (name === 'vpour') { this.spray(ahead(72), y - 8, 40, hot, a.face * 2, y); this.mark('spikes', ahead(74), y - 4, 16, 50, 'iron', 0); }
    if (name === 'vshout') for (const [size, life] of [[170, 26], [120, 32], [70, 38]]) this.mark('ring', ahead(8), y - 96, life, size, 'iron');
    if (name === 'vcrack') this.spray(a.x, y - 66, 50, hot, 0, y); if (name === 'vthrow') this.kick(a.x, y, -a.face);
    if (name === 'lscoop') this.mark('star', ahead(a.move === 'jab' ? 6 : -22), y - 14, 12, 22, 'iron'); if (name === 'lthrow') this.spray(ahead(42), y - 46, 18, hot, a.face, y);
    if (name === 'umould') { this.spray(a.x, y - 30, 34, [...hot, '#5a4436', '#3c2c26'], 0, y); this.dust(a.x, y, 12); } if (name === 'lrise') this.dust(a.x, y, 9);
    if (name === 'uslam') { const x = ahead(34); this.spray(x, y - 3, 40, hot, 0, y); this.dust(x, y, 10); this.kick(x, y, 1.2); this.kick(x, y, -1.2); this.mark('spikes', x, y - 4, 16, 48, 'iron', 0); this.hush = .35; } if (name === 'ustep') this.dust(a.x, y, 4);
    if (name === 'qcut' || name === 'qstab') this.quick.push(this.heat2.arc(a, y));
    if (name === 'eglow') { this.mark('ring', ahead(40), y - 40, 18, 70, 'iron'); this.mark('star', ahead(44), y - 42, 16, 60, 'iron'); this.spray(ahead(40), y - 40, 40, hot, a.face, y); }
    if (name === 'eburst') { this.spray(a.x, y - 6, 120, ['#d6fbff', '#7fa9b8', '#ffb340', '#8a93a3', '#5b6478'], 0, y); this.dust(a.x, y, 30); this.mark('ring', a.x, y, 26, 150, 'sea'); this.mark('ring', a.x, y, 22, 90, 'iron'); this.mark('spikes', a.x, y - 8, 22, 96, 'sea', 0); this.kick(a.x, y, 2); this.kick(a.x, y, -2); this.storm = 1; }
    if (name === 'ghands' || name === 'ggrab') this.spray(a.x, y, 26, ['#0b1720', '#1c3a48', '#2c5a6c'], 0, y);
  }
  /** What the sounds of the bridge look like, those that belong to nobody first. */
  private gale(name: string, x: number, w: World) {
    const violet = ['#ffffff', '#ddd0ff', '#a07cf0', '#5a3fae'], dark = ['#2c2740', '#15121f', '#6a6480', '#8f7fd0'];
    if (name === 'ybolt') { const f = w.storm.falls.find(q => Math.abs(q.x - x) < .01), y = STREET.top + (f?.z ?? 36); this.storm = 1; this.spray(x, y - 4, 60, violet, 0, y); this.kick(x, y, 1.5); this.kick(x, y, -1.5); this.mark('spikes', x, y - 6, 18, f?.all ? 90 : 62, 'storm', 0); this.hush = .3; return; }
    if (name === 'zrod') { this.mark('star', x, STREET.top + w.hero.z - 30, 15, 56, 'iron'); return; } if (name === 'xcatch') { this.mark('star', x + w.hero.face * 20, STREET.top + w.hero.z - 36, 9, 20, 'storm'); return; }
    const a = w.actors.find(q => Math.abs(q.x - x) < .01 && MOVES[q.who][q.move].steps[q.step].cue?.includes(name)); if (!a) return; const y = STREET.top + a.z, ahead = (n: number) => a.x + a.face * n;
    if (name === 'ywing') { for (let i = 0; i < 5; i++) { this.kick(ahead(30 + i * 34), y - 4 + i * 2, a.face * (2.2 - i * .2)); } this.spray(ahead(40), y - 40, 26, dark, a.face * 5, y); this.mark('ring', ahead(30), y - 44, 18, 90, 'storm'); }
    if (name === 'ycut') { const up = a.step > 2, l: Slice[] = [], n = 28; if (a.move === 'cut') { for (let i = 0; i <= n; i++) { const u = i / n, r = up ? .5 - u * 2.5 : -2.2 + u * 2.6, px = Math.cos(r) * a.face, v = Math.sin(r); l.push({ tx: a.x + px * (up ? 62 : 66), ty: Math.min(y + 2, y - 46 + v * 62), rx: a.x + px * 30, ry: y - 48 + v * 28, age: (1 - u) * 6, cut: !i, s: u * 200 }); } this.arcs.push(l); } this.spray(ahead(48), y - 30, 14, dark, a.face * 2, y); }
    if (name === 'yglide') { for (let i = 0; i < 4; i++) this.kick(ahead(i * 26), y, a.face * 1.6); this.spray(a.x, y - 4, 30, ['#cbb8ff', '#8f80c4', '#4a4170'], a.face * 3, y); }
    if (name === 'yland') { this.spray(a.x, y, 60, [...violet, '#8a93a3'], 0, y); this.dust(a.x, y, 18); this.kick(a.x, y, 2); this.kick(a.x, y, -2); this.mark('spikes', a.x, y - 6, 20, 84, 'storm', 0); this.mark('ring', a.x, y, 20, 90, 'storm'); this.hush = .5; }
    if (name === 'yleap') { this.kick(a.x, y, 1.6); this.kick(a.x, y, -1.6); this.spray(a.x, y - 20, 30, dark, 0, y); } if (name === 'ycry' && a.move === 'cry') { for (const [size, life] of [[190, 26], [130, 32], [76, 38]]) this.mark('ring', ahead(6), y - 70, life, size, 'storm'); this.storm = 1; }
    if (name === 'ycall' && a.who === 'veyra') this.mark('star', ahead(10), y - 92, 30, 36, 'storm'); if (name === 'yhurt' || name === 'yfall' || name === 'ydie') this.spray(ahead(-6), y - 44, name === 'yhurt' ? 16 : 40, dark, -a.face, y); if (name === 'ykneel') { this.dust(a.x, y, 12); this.kick(a.x, y, 1); this.kick(a.x, y, -1); }
    if (name === 'kclaw') this.mark('gash', ahead(18), y - a.y - 8, 10, 70, 'storm', a.face > 0 ? .5 : 2.6); if (name === 'khurt' || name === 'kdie' || name === 'kfall') this.spray(a.x, y - a.y - 16, 14, dark, 0, y); if (name === 'kfall') { this.dust(a.x, y, 9); this.kick(a.x, y, 1); this.kick(a.x, y, -1); } if (name === 'kshriek') this.mark('ring', ahead(12), y - a.y - 22, 20, 30, 'storm');
    if (name === 'zplant') { this.mark('spikes', ahead(21), y - 3, 15, 40, 'iron', 0); this.spray(ahead(21), y, 22, ['#fff4cf', '#ffc65c', '#8a93a3'], 0, y); this.dust(ahead(21), y, 6); } if (name === 'zswing') this.mark('star', ahead(a.move === 'plant' ? 6 : -18), y - (a.move === 'plant' ? 96 : 44), 13, 24, 'iron'); if (name === 'zstab') this.mark('gash', ahead(48), y - 38, 9, 84, 'cold', a.face > 0 ? 0 : Math.PI);
  }
  /** One figure as one flat shape, so faint as it has to be. */
  shape(a: Actor, x: number, y: number, pic: string, color: string, seen: number) { this.g.globalAlpha = seen; this.sprite(a.who, pic, x, y, a.face, color); this.g.globalAlpha = 1; }
  /** One spark. */
  bit(x: number, y: number, vx: number, vy: number, life: number, color: string, fall: number) { this.bits.push({ x, y, vx, vy, life, age: 0, size: Math.random() < .3 ? 2 : 1, color, fall, floor: 999 }); }
  /** One of the hands, with the dark line around it that everybody has. */
  limb(pic: string, x: number, y: number, face: number) {
    const im = this.shine.dressed('hands', pic, 'flooded', []), f = this.frames.hands[pic], c = this.g; if (!im) return; c.save(); c.translate(half(x), half(y)); if (face < 0) c.scale(-1, 1); c.drawImage(im, -(f[4] + 1) / FINE, -(f[5] + 1) / FINE, im.width / FINE, im.height / FINE); c.restore();
  }
  /** Somebody as large as she is, with her waist at x, y. */
  grand(pic: string, x: number, y: number, face: 1 | -1, seen: number) { this.g.globalAlpha = seen; this.standing({ who: 'child', face } as Actor, pic, x, y, 'deep', 1); this.g.globalAlpha = 1; }
  /** A soft warm light. */
  warmth(x: number, y: number, r: number, a: number) { const c = this.g; c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.globalAlpha = a; c.drawImage(this.warm, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over'; }
  /** And a cold one. */
  cold(x: number, y: number, r: number, a: number) { const c = this.g; c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.globalAlpha = a; c.drawImage(this.glow, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over'; }
  arc(l: Slice[]) { this.arcs.push(l); }
  /** A tall soft light standing on the ground at x, y. */
  shaft(x: number, y: number, wide: number, high: number, a: number, cold: boolean) { const c = this.g; c.save(); c.beginPath(); c.rect(x - wide, y - high * 1.1, wide * 2, high * 1.1 + 4); c.clip(); c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.globalAlpha = a; c.drawImage(cold ? this.glow : this.warm, x - wide, y - high, wide * 2, high * 2); c.restore(); }
  mark(what: Mark['what'], x: number, y: number, life: number, size: number, tone: Tone, turn = 0, vx = 0, vy = 0) { this.marks.push({ what, x, y, age: 0, life, size, tone, turn, vx, vy }); }
  /** Dust thrown up by a boot: a few balls that roll away along the ground. `way` says where to and how hard. */
  kick(x: number, y: number, way: number) { for (let i = 0; i < 3; i++) this.mark('puff', x + way * i * 5, y - 2 - i, 17 + i * 6 + Math.random() * 5, 6.5 - i * 1.3 + Math.random() * 1.6, 'smoke', Math.random() * 40, way * (.5 + i * .55), -.08 - i * .1); }
  spray(x: number, y: number, n: number, col: string[], push: number, floor: number) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = .6 + Math.random() * 2.9; this.bits.push({ x, y, vx: Math.cos(a) * v + push * Math.random() * 1.6, vy: Math.sin(a) * v - 1.5, life: 22 + Math.random() * 26, age: 0, size: Math.random() < .3 ? 2 : 1, color: col[i % col.length], fall: .17, floor: floor + Math.random() * 6 - 2 }); }
  }
  dust(x: number, y: number, n: number) {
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
    if (!h.freeze) { this.trail.forEach((s, i) => { if (++s.age === 8 && i % 3 === 0 && !s.cut) this.bits.push({ x: s.tx, y: s.ty, vx: (Math.random() - .5) * 1.4, vy: -.3 - Math.random() * .8, life: 13 + Math.random() * 12, age: 0, size: 1, color: i % 2 ? '#cfeaff' : '#68b2f4', fall: .09, floor: 999 }); }); this.trail = this.trail.filter(s => s.age < TRAIL); }
    if (!now.blade && turn === undefined) { this.stroke = ''; this.blade = null; return; }
    if (key === this.stroke) return;
    const mid = h.move === 'dash' ? -36 : -50, flat = (u: number): [number, number, number, number] => { const x = Math.cos(u * Math.PI * 2), y = Math.sin(u * Math.PI * 2); return [x * 64, mid - y * 13, x * 27, mid - y * 6]; };
    const b = now.blade ?? flat(turn!);
    const from = this.blade, cy = -25, polar = (x: number, y: number) => [Math.hypot(x, y - cy), Math.atan2(y - cy, x)] as const, low = (y: number) => h.y > 0 || y < 2 ? y : 2 + (y - 2) * .2, // on the ground the arc flattens instead of dipping under the stones
      put = (q: readonly number[], cut: boolean, behind = false) => {
        const n: Slice = { tx: h.x + h.face * q[0], ty: STREET.top + h.z - h.y + low(q[1]), rx: h.x + h.face * q[2], ry: STREET.top + h.z - h.y + q[3], age: turn === undefined ? 0 : 5, cut, s: 0, behind }, l = this.trail[this.trail.length - 1];
        if (l && !cut) { this.way = Math.atan2(n.ty - l.ty, n.tx - l.tx); this.far += Math.hypot(n.tx - l.tx, n.ty - l.ty); } else this.far += 90; n.s = this.far; this.trail.push(n);
      };
    if (!from) put(b, true);
    else if (turn !== undefined) for (let i = 1, n = Math.max(1, Math.ceil((turn - this.turn) / .03)); i <= n; i++) { const u = this.turn + (turn - this.turn) * i / n; put(flat(u), false, u % 1 < .5); }
    else {
      const [r0, a0] = polar(from[0], from[1]), [r1, a1] = polar(b[0], b[1]), [s0] = polar(from[2], from[3]), [s1] = polar(b[2], b[3]);
      let way = a1 - a0; if (way > Math.PI) way -= Math.PI * 2; if (way < -Math.PI) way += Math.PI * 2;
      const n = Math.max(2, Math.ceil(Math.abs(way) / .16));
      for (let i = 1; i <= n; i++) { const k = i / n, a = a0 + way * k, r = r0 + (r1 - r0) * k, s = s0 + (s1 - s0) * k; put([Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a) * s, cy + Math.sin(a) * s], false); }
    }
    this.stroke = key; this.blade = b; this.turn = turn ?? 0;
  }

  /** In a whirl half of the light passes behind him: the part of the trail that is there, or the rest. */
  private side(behind: boolean): Slice[] {
    const out: Slice[] = []; let last: Slice | null = null;
    for (const s of this.trail) { if (!!s.behind === behind) { if (last && !!last.behind !== behind && !s.cut) out.push({ ...last, cut: true }); out.push(s); } last = s; }
    return out;
  }

  /** One tick of everything that only exists to be looked at. */
  tick(w: World | null, tale: Panel | null = null, t = 0) {
    this.time++; if (this.words > 0) this.words--; this.paint.loud += ((this.words > 0 ? 1 : 0) - this.paint.loud) * .05; this.feats.tick(w); if (tale) this.paint.tick(tale, t); this.quake *= .86; this.flash *= .87; this.storm *= .9;
    this.bits = this.bits.filter(b => { b.x += b.vx; b.y += b.vy; b.vy += b.fall; b.vx *= .97; if (b.y > b.floor) { b.y = b.floor; b.vx *= .5; b.vy = 0; } return ++b.age < b.life; });
    this.marks = this.marks.filter(m => { m.x += m.vx!; m.y += m.vy!; m.vx! *= .9; return ++m.age < m.life; }); this.hush *= .84; this.ringing = this.ringing.filter(r => ++r.age < TOLL.life); this.ghosts = this.ghosts.filter(g => ++g.age < 13);
    if (!w) return;
    if (w.slow) this.flash *= .8;
    if (w.great && w.great.t < 26) for (let i = 0; i < 3; i++) { // drops lift off the ground and are drawn into the raised blade
      const a = Math.random() * Math.PI * 1.7 - .55, r = 60 + Math.random() * 110, h = w.hero, k = 20; this.bits.push({ x: h.x + h.face * 42 + Math.cos(a) * r, y: STREET.top + h.z - 74 - Math.sin(a) * r * .6, vx: -Math.cos(a) * r / k * 1.3, vy: Math.sin(a) * r * .6 / k, life: k, age: 0, size: i ? 1 : 2, color: ['#eaf6ff', '#7fa9d8', '#9fe3f0'][i], fall: 0, floor: 999 });
    }
    this.bars += ((w.scene ? 1 : 0) - this.bars) * .08; this.hpShown += (Math.max(0, w.hero.hp) - this.hpShown) * .09;
    if (w.boss) this.bossShown += (Math.max(0, w.boss.hp / w.boss.max) - this.bossShown) * .07;
    this.cam = w.cam; if (w.mill) this.stamps.tick(w); this.dusk.tick(w); this.brine.tick(w); this.night += ((w.mother.dark ? 1 : w.snare.dark) - this.night) * .06; this.storm = Math.max(this.storm, w.storm.lit / 30); for (const l of this.arcs) for (const s of l) s.age++; this.arcs = this.arcs.filter(l => l.some(s => s.age < TRAIL)); for (const l of this.quick) for (const s of l) s.age += 1.5; this.quick = this.quick.filter(l => l.some(s => s.age < TRAIL)); this.heat2.tick(w); this.lone.tick(w); this.crumble.tick(w); if (w.night) this.burning.tick(w, w.night); if (w.sunk) this.silt.tick(w, w.sunk);
    this.heat += ((w.mood === 'rage' ? 1 : 0) - this.heat) * .03;
    const h = w.hero, rage = h.move === 'howl'; this.sweep(w);
    if ((rage || h.move === 'roll' || h.move === 'ride' || h.move === 'flit' || h.move === 'plunge' || h.move === 'dash' && !w.now(h).free || h.move === 'dive') && this.time % 3 === 0 && !h.freeze) this.ghosts.push({ who: 'hero', pic: w.now(h).pic, x: h.x, y: STREET.top + h.z - h.y, face: h.face, age: 0, tint: rage ? 'red' : 'blue' });
    if (rage && /^r[345]/.test(w.now(h).pic) && !h.freeze) this.fury(h.x, STREET.top + h.z, this.time);
    if (w.place === 'village') { if (this.time % 5 === 0) this.bits.push({ x: w.cam + Math.random() * 760, y: -4 + Math.random() * 220, vx: -.5 - Math.random() * .5, vy: .15 + Math.random() * .3, life: 260, age: 0, size: 1, color: Math.random() < .3 ? '#f08a3c' : '#8c4a40', fall: 0, floor: 999 }); }
    else if (w.sunk) { /* what drifts there belongs to the water: silt.ts */ }
    else if (w.place === 'wreck') { if (this.time % 11 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 26 + Math.random() * 30, vx: 0, vy: 1, life: 90, age: 0, size: 1, color: Math.random() < .5 ? '#7fa9b8' : '#4d6f80', fall: .16, floor: STREET.top + Math.random() * 80 }); if (this.time % 7 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 60 + Math.random() * 180, vx: .12, vy: -.05, life: 200, age: 0, size: 1, color: '#4a5a68', fall: 0, floor: 999 }); }
    else if (w.place === 'cells') { if (this.time % 9 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 4 + Math.random() * 60, vx: 0, vy: 1, life: 90, age: 0, size: 1, color: Math.random() < .5 ? '#7fa9b8' : '#4d6f80', fall: .16, floor: STREET.top + Math.random() * 80 }); }
    else if (w.place === 'foundry' || w.place === 'mill') { if (this.time % 3 === 0) this.bits.push({ x: w.cam + Math.random() * (W + 60), y: 236 - Math.random() * 6, vx: -.1 - Math.random() * .4, vy: -.35 - Math.random() * .9, life: 120 + Math.random() * 120, age: 0, size: Math.random() < .15 ? 2 : 1, color: ['#ffb04a', '#e2621e', '#8c3a1c'][this.time % 3], fall: -.001, floor: 999 }); }
    else if (w.place === 'crucible') { if (this.time % 2 === 0) this.bits.push({ x: w.cam + 540 + this.pan + (Math.random() - .5) * 70, y: 230 - Math.random() * 10, vx: (Math.random() - .5) * 1.6, vy: -.6 - Math.random() * 1.4, life: 80 + Math.random() * 110, age: 0, size: Math.random() < .2 ? 2 : 1, color: ['#ffd07a', '#ffb04a', '#e2621e', '#8c3a1c'][this.time % 4], fall: -.003, floor: 999 }); }
    else if (w.place === 'flooded') { if (this.time % 5 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 4 + Math.random() * 60, vx: 0, vy: 1, life: 90, age: 0, size: 1, color: Math.random() < .5 ? '#b4d8ff' : '#5d86a8', fall: .16, floor: STREET.top + Math.random() * 80 }); if (this.time % 3 === 0) for (const x of [60, 1024]) this.bits.push({ x: w.cam + this.pan + x + (Math.random() - .5) * 90, y: 232, vx: (Math.random() - .5) * 1.4, vy: -.6 - Math.random(), life: 40, age: 0, size: 1, color: '#cfe4f6', fall: .05, floor: 240 }); if (this.time % 700 === 350) this.storm = 1; }
    else if (inStorm(w)) { if (w.mood !== 'hope' && (this.time % 540 === 200 || this.time % 910 === 640)) this.storm = .8; }
    else if (onWater(w.place)) { if (this.time % 13 === 0) this.bits.push({ x: w.cam + Math.random() * (W + 80), y: 130 + Math.random() * 190, vx: -.12 - Math.random() * .15, vy: -.03, life: 240, age: 0, size: 1, color: w.place === 'sea' ? '#7f8fb0' : '#a88a9c', fall: 0, floor: 999 }); }
    else if (w.place === 'wheel') { if (this.time % 4 === 0) this.bits.push({ x: w.cam + 540 + this.pan + (Math.random() - .5) * 90, y: 232 - Math.random() * 34, vx: (Math.random() - .5) * .8, vy: -.5 - Math.random() * .9, life: 90 + Math.random() * 90, age: 0, size: 1, color: ['#ffb04a', '#e2621e', '#8c3a1c'][this.time % 3], fall: -.003, floor: 999 }); }
    else if (this.time % 610 === 300) this.storm = 1;
  }

  /* ---------- one picture ---------- */
  draw(w: World) {
    if (w.sunk) { this.below(w, w.sunk); return; }
    if (this.calm) this.quake = 0; const c = this.g, q = this.quake, sx = (Math.random() - .5) * q, sy = (Math.random() - .5) * q * .8, cam = w.cam, line = HORIZON[w.place];
    c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.fillStyle = '#05070c'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(half(sx), half(sy));
    const far = this.img[w.place + '-far'], floor = this.img[w.place + '-floor'], room = (w.ruin ? RUIN.wide : WIDTH[w.place]) - W;
    const pan = half(-cam / room * (1080 - W)), back = () => c.drawImage(far, pan, 0, 1080, line); this.pan = pan; if (w.ruin) this.crumble.far(w, pan, this.storm); else back(); if (w.night) this.burning.far(pan);
    if (this.storm > .05 && !w.ruin) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.storm * .5; back(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    this.shine.glitter(c, w.place, 'far', x => x + pan, this.time);
    const water = onWater(w.place); if (water) { c.drawImage(floor, pan, line, 1080, H - line); this.shine.glitter(c, w.place, 'floor', x => x + pan, this.time); this.brine.water(w, line); } // it belongs to the horizon, so it moves with it
    else if (w.ruin) this.crumble.street(w); else for (let i = Math.floor(cam / 1080); i * 1080 < cam + W; i++) {
      c.save(); c.translate(half(i * 1080 - cam), line); if (i % 2) { c.translate(1080, 0); c.scale(-1, 1); } c.drawImage(floor, 0, 0, 1080, H - line); c.restore();
    }
    if (!water && !w.ruin) for (let i = Math.floor(cam / 1080); i * 1080 < cam + W; i++) this.shine.glitter(c, w.place, 'floor', x => i * 1080 + (i % 2 ? 1080 - x : x) - cam, this.time + i * 400);
    c.fillStyle = '#05070c'; c.fillRect(-10, H, W + 20, 12);
    const great = w.great, dusk = Feats.hold(great), him = w.hero, light: Tone = w.hot > 0 ? 'iron' : 'cold';
    const smoky = w.place === 'village' || w.place === 'night' || w.place === 'foundry' || w.place === 'mill' || w.place === 'crucible'; this.mist(w.place, cam, line - 26, smoky ? .34 : water ? .28 : .5, .3); if (w.child) this.brine.behind(w); this.lantern(w, cam);
    if (great) this.feats.back(w, great, line);
    if (this.hush > .03 && !great) { c.fillStyle = `rgba(6,6,16,${this.hush})`; c.fillRect(-12, -12, W + 24, H + 24); }
    if (w.mill) this.stamps.under(w);
    for (const r of w.rings) this.ink.surge(r.x - cam, STREET.top + r.z, r.r, Math.max(.25, 1 - r.r / (w.place === 'crucible' || w.mill ? 260 : 420)), w.place === 'crucible' || w.mill ? 'iron' : 'sea'); for (const r of w.peals) for (const o of [0, 26, 60]) if (r.r > o) this.ink.surge(r.x - cam, STREET.top + r.z, r.r - o, Math.max(.2, (1 - r.r / PEAL.reach) * (o ? .7 : 1.4))); this.marked(cam, true); this.ink.flush(c);
    if (w.slow > 0 && !great) { c.fillStyle = `rgba(4,6,14,${Math.min(.5, w.slow / 24)})`; c.fillRect(-12, -12, W + 24, H + 24); } // the place goes dark while time crawls, and only the two of them are left
    if (w.lights.length) this.lights.under(w); this.seated(w, cam, dusk); if (water) this.brine.under(w); this.heat2.under(w); this.lone.under(w); this.crumble.under(w); if (w.night) this.burning.under(w, w.night); if (!great || dusk < .5) this.dusk.under(w); this.iron.under(w); this.tolling(cam); if (dusk < .5) for (const a of w.actors) if (!w.now(a).gone && !(veiled(w, a) && this.night > .6 && !w.mother.seen)) { const low = this.brine.sunk(a, w); const bare = this.crumble.bare(w, a.x, a.z); if (low < 40 && !bare) this.mirrored(a, w, cam, low); if (!sunken(a) && !low && !bare) this.shadow(a, cam); }
    for (const g of this.ghosts) { c.globalAlpha = .38 * (1 - g.age / 13); this.sprite(g.who, g.pic, g.x - cam, g.y, g.face, g.tint === 'red' ? '#c01822' : '#7fa9d8'); } c.globalAlpha = 1;
    if (w.mill) this.stamps.begin(w); const taken = this.stamps.taken(w); if (w.night) this.burning.all(w, w.night); else for (const a of [...w.actors].sort((a, b) => depth(a) - depth(b))) { if (w.mill) this.stamps.upto(w, depth(a)); if (a.who === 'ram') this.stamps.rod(w, a); if (great && this.feats.figure(a, w, great)) continue; if (a === him) { this.ink.stroke(this.side(true), cam, light); this.ink.flush(c); } this.actor(a, w, cam, a === him ? taken : great?.kind === 'hand' && a.y > 12 ? dusk * .3 : dusk); } if (w.mill) this.stamps.upto(w, 999);
    if (w.mender && w.mender.y > 0) this.rigged(w.mender, cam); for (const b of w.bolts) this.harpoon(b, cam); this.iron.over(w); this.heat2.over(w); this.lone.over(w); this.crumble.over(w); for (const n of w.snare.nets) this.net(n, cam); if (him.move === 'caught') this.meshed(him, w, cam); if (w.night) this.burning.over(w, w.night); if (/^(caught|gripped|dragged|seized)$/.test(him.move) || him.move === 'sink' && him.step > 0 && w.smith.grasp!.depth < .8) this.tap(him, cam); this.dusk.over(w); if (water) this.brine.over(w); for (const l of this.arcs) this.ink.stroke(l, cam, w.sevrin ? 'iron' : inStorm(w) ? 'storm' : 'sea'); this.ink.flush(c);
    if (this.feats.drawWaves(cam)) this.actor(him, w, cam); if (great) this.feats.front(w, great); for (const l of this.quick) this.ink.stroke(l, cam, light); this.ink.stroke(this.side(false), cam, light); this.loose(cam); this.marked(cam, false); this.ink.flush(c); if (w.place === 'church') this.rain(cam); if (inStorm(w)) this.dusk.rain(w);
    this.mist(w.place, cam * 1.25, H - 34, smoky ? .2 : .55, .5); if (!w.ruin) this.near(w.place, cam, great ? 1 - dusk : 1); this.gloom(w, cam);
    c.restore();
    this.light(w); if (w.run) this.lights.over(w); if (w.night) { const s = this.burning.signs(w, w.night); if (s) this.over(w, s[0] as (keyof typeof SIGNS)[], s[1]); } else this.gauges(w); if (!w.run && !w.night) this.teach(w);
    this.lids();
  }
  /** The same under water, where nobody stands on anything. */
  private below(w: World, s: Sunk) {
    if (this.calm) this.quake = 0; const c = this.g, q = this.quake; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.fillStyle = '#020a0d'; c.fillRect(0, 0, W, H); c.save(); c.translate(half((Math.random() - .5) * q), half((Math.random() - .5) * q * .8 + this.silt.low));
    this.silt.back(w, s); this.marked(w.cam, true); this.ink.flush(c); this.silt.swim(w, s); for (const l of this.arcs) this.ink.stroke(l, w.cam, 'sea'); this.loose(w.cam); this.marked(w.cam, false); this.ink.flush(c); this.near(w.place, w.cam, 1); this.silt.front(w, s); c.restore();
    this.silt.faint(s); this.light(w); this.gauges(w); const n = this.silt.signs(w, s); if (n) this.over(w, n[0] as (keyof typeof SIGNS)[], n[1]); this.lids();
  }
  /** The two black bars while a scene runs, and a flash over everything. */
  private lids() {
    const c = this.g; if (this.bars > .01) { const b = 34 * this.bars; c.fillStyle = '#000'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b + 1); }
    if (this.flash > .02) { c.globalAlpha = Math.min(1, this.flash); c.fillStyle = this.flashRage ? '#b30f1a' : '#eaf6ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  /** One picture with its feet at x, y, as it is or painted over in one colour. */
  sprite(who: Who, pic: string, x: number, y: number, face: number, over = '', c = this.g) {
    const f = this.frames[who][pic]; if (!f) return; const im = over ? this.shine.over(who, pic, over) : null, [w, h] = [f[2] / FINE, f[3] / FINE];
    c.save(); c.translate(half(x), half(y)); if (this.flipped(who, face)) c.scale(-1, 1); if (im) c.drawImage(im, -f[4] / FINE, -f[5] / FINE, w, h); else c.drawImage(this.img[who], f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, w, h); c.restore();
  }
  /** The same, as it stands in its place: outlined, in the colour of the air and lit from where the lights hang. */
  standing(a: Actor, pic: string, x: number, y: number, place: Place, seen: number, as: string = a.who) {
    const f = this.frames[a.who][pic]; if (!f) return; const c = this.g, flip = this.flipped(a.who, a.face), lit = this.shine.lights(place, x, this.pan, this.time, seen), im = this.shine.dressed(as, pic, place, flip ? lit.map(l => ({ ...l, side: -l.side as -1 | 1 })) : lit); if (!im) return;
    c.save(); c.translate(half(x), half(y)); if (flip) c.scale(-1, 1); c.drawImage(im, -(f[4] + 1) / FINE, -(f[5] + 1) / FINE, im.width / FINE, im.height / FINE); c.restore();
  }
  /** He is drawn looking to the right, everybody else to the left. */
  private flipped(who: Who, face: number) { return (who === 'hero' || who === 'diver' || who === 'pair' || who === 'echo' || who === 'twin') !== face > 0; }
  /** Where the painting of the place starts on the screen: its lights hang there. */
  private pan = 0;
  private mirrored(a: Actor, w: World, cam: number, low = 0) { this.shine.mirror(this.g, w.place, a.who, w.now(a).pic, half(a.x - cam), half(STREET.top + a.z), Math.max(a.y, low * .8), this.flipped(a.who, a.face), this.time); }
  /** One figure on any sheet, with its feet at x, y. */
  figure(c: CanvasRenderingContext2D, who: Who, pic: string, x: number, y: number, face: 1 | -1 = 1) { this.sprite(who, pic, x, y, face, '', c); }
  actor(a: Actor, w: World, cam: number, dusk = 0) {
    if (a.who === 'hero' && w.ruin?.down) { const c = this.g; c.save(); c.beginPath(); c.rect(-10, -10, W + 20, this.crumble.sill(w) + 10); c.clip(); this.body(a, w, cam, dusk, 0); c.restore(); return; }
    const low = this.brine.sunk(a, w); if (low > 0) { const c = this.g, y = STREET.top + a.z; c.save(); c.beginPath(); c.rect(a.x - cam - 90, y - 130, 180, 130); c.clip(); this.body(a, w, cam, dusk, low); c.restore(); } else this.body(a, w, cam, dusk, 0);
  }
  private body(a: Actor, w: World, cam: number, dusk: number, low: number) {
    const s = w.now(a), c = this.g; if (s.gone) return; let x = a.x - cam, y = STREET.top + a.z - a.y + low;
    if (a.freeze > 1 && a.flash > 0) x += a.freeze % 2 ? 1 : -1;
    if (/^r[345]/.test(s.pic)) x += this.time >> 1 & 1;
    if (a.daze > 0 && a.y <= 0) x += (a.daze >> 1) % 2 ? 1 : -1;
    if (isSmall(a.who) && a.move === 'dying' && a.step === MOVES[a.who].dying.steps.length - 1) { c.globalAlpha = 1 - a.t / s.ticks; y += a.t * .06; }
    this.standing(a, s.pic, x, y, w.place, 1 - Math.min(1, dusk), a.who === 'hero' && w.hot > 0 ? 'blaze' : a.grim ? a.who + '!' : a.who); this.lone.skin(a, w, x, y, s.pic); if (a.who === 'ram') this.stamps.glow(w, a, x, y);
    if (dusk > 0) { c.globalAlpha = dusk * .62; this.sprite(a.who, s.pic, x, y, a.face, '#0a1424'); c.globalAlpha = 1; }
    // a blow turns the whole body into one flat shape, white and then red. On somebody large it is light on him, and he can still be seen beneath it
    const large = !isSmall(a.who) && a.who !== 'hero'; if (a.flash > (large ? 1 : 0) && a.move !== 'dying') { const hot = a.flash > 3; if (large) c.globalAlpha = hot ? .72 : .4; this.sprite(a.who, s.pic, x, y, a.face, hot ? '#ffffff' : '#e0203c'); }
    c.globalAlpha = 1;
  }
  /** The bell he won, as large as a house, hanging over the place where his blade went in. It swings once and turns back into water. */
  private tolling(cam: number) {
    const c = this.g; for (const r of this.ringing) {
      const k = r.age / TOLL.life, from = Math.max(0, (k - .3) / .7), im = this.bells[Math.min(TOLL.stages - 1, Math.floor(from * TOLL.stages))], turn = Math.round(Math.sin(r.age / 6.5) * (1 - k) * 9) / 40 * r.face, down = r.age < 5 ? (5 - r.age) * 14 : 0;
      c.save(); c.translate(half(r.x - cam), half(r.y - 158 - down)); c.rotate(turn); if (r.age < 3) c.globalCompositeOperation = 'lighter'; c.drawImage(im, -im.width / FINE / 2, 0, im.width / FINE, im.height / FINE); c.restore();
      if (r.age % 3 === 0 && k > .25) for (let i = 0; i < 4; i++) this.bits.push({ x: r.x + (Math.random() - .5) * 130, y: r.y - 20 - Math.random() * 110, vx: 0, vy: .5, life: 40, age: 0, size: Math.random() < .4 ? 2 : 1, color: ['#b6fff6', '#3ad8d6', '#148093'][i % 3], fall: .16, floor: r.y + Math.random() * 10 });
    }
  }
  /** Shaft, iron, and the rope that hangs from it back into his hands. */
  private harpoon(b: Bolt, cam: number) {
    const i = this.ink, y = STREET.top + b.z - b.y, a = b.by, dir = b.dir, back = b.state === 'back', tilt = b.state === 'down' || back && b.y < 6 ? .12 : b.state === 'out' ? .05 : 0, x = b.x - cam, line = (from: number, to: number, off: number, c: string) => { for (let k = from; k <= to; k++) i.dot(x + dir * k, y + off + k * tilt, i.color(c)); };
    if (b.state !== 'home') {
      const hx = a.x - cam + a.face * 20, hy = STREET.top + a.z - 30, tx = x - dir * 34, ty = y - 34 * tilt, far = Math.hypot(tx - hx, ty - hy), sag = b.state === 'held' ? 2 : b.state === 'out' ? 10 + Math.sin(b.t / 3) * 5 : 24, n = Math.max(6, Math.ceil(far));
      for (let k = 0; k <= n; k++) { const u = k / n, px = hx + (tx - hx) * u, py = Math.min(STREET.top + Math.max(a.z, b.z) + 2, hy + (ty - hy) * u + Math.sin(u * Math.PI) * sag + (b.state === 'out' ? Math.sin(u * 14 - b.t * .7) * 2.4 * (1 - u) : 0)); i.dot(px, py, i.color(k % 5 < 3 ? '#6b5a44' : '#3a2f24')); i.dot(px, py + 1, i.color('#1c1712')); }
    }
    line(-34, 0, 0, '#7a5c3c'); line(-34, 0, 1, '#3a2a1c'); line(0, 13, 0, '#c9d6e2'); line(0, 12, 1, '#5d6b7c'); line(2, 5, -1, '#8d9bab'); line(3, 6, 2, '#5d6b7c'); line(12, 14, 0, '#ffffff');
    if (b.state === 'out' || b.state === 'home') for (const [o, long, c] of [[-1, 26, '#cfeaff'], [2, 18, '#68b2f4']] as const) for (let k = 0; k < long; k++) if (grain(k * .4, b.t * 3.1 + o) > k / long * .8) i.dot(x - dir * (36 + k), y + o, i.color(c));
  }
  /** What the net-mender's sounds look like. */
  private weaves(name: string, a: Actor, y: number) {
    if (name === 'mcoil' && a.move !== 'rise') { const [dx, dy] = a.move === 'thrust' ? [-46, 68] : a.move === 'sweep' ? [-34, 96] : [0, a.y - 6]; this.mark('star', a.x + a.face * dx, y - dy, 15, 26, 'iron'); }
    if (name === 'mthrust' && a.move === 'thrust') this.mark('gash', a.x + a.face * 58, y - 49, 10, 130, 'cold', a.face > 0 ? 0 : Math.PI);
    if (name === 'msweep') { const l: Slice[] = [], n = 26; for (let i = 0; i <= n; i++) { const u = i / n, r = -2.1 + u * 2.55, x = Math.cos(r) * a.face, v = Math.sin(r); l.push({ tx: a.x + x * 72, ty: Math.min(y + 3, y - 34 + v * 66), rx: a.x + x * 34, ry: y - 38 + v * 32, age: (1 - u) * 7, cut: !i, s: u * 190 }); } this.arcs.push(l); this.spray(a.x + a.face * 58, y, 18, ['#7fa9b8', '#4d6f80', '#d6fbff'], a.face, y); this.kick(a.x + a.face * 58, y, a.face); }
    if (name === 'mfall') { this.spray(a.x, y, 40, ['#7fa9b8', '#6b5a44', '#d6fbff'], 0, y); this.dust(a.x, y, 12); this.kick(a.x, y, 1.4); this.kick(a.x, y, -1.4); this.mark('spikes', a.x, y - 6, 18, 54, 'smoke', 0); this.mark('ring', a.x, y, 20, 64, 'sea'); this.hush = .4; }
    if (name === 'mhum') for (const [size, life] of [[26, 44], [40, 60]]) this.mark('ring', a.x, y - 22, life, size, 'sea'); // the only one of the three whose light sings
    if (name === 'mwail') for (const [size, life] of [[150, 26], [100, 32], [60, 38]]) this.mark('ring', a.x, y - 74, life, size, 'sea');
    if (name === 'mhurt') this.spray(a.x, y - 46, 24, ['#3c7263', '#255048', '#a9bbd3'], -a.face, y);
  }
  /** A casting net: spokes of rope run from the knot to a rim with weights on it, and the knot is always a little late. */
  private web(x: number, y: number, r: number, ry: number, kx: number, ky: number, turn: number) {
    const i = this.ink, n = 11, rim = Array.from({ length: n }, (_, k) => { const a = turn + k / n * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * ry + Math.sin(k * 2.4 + turn * 3) * 1.2]; }), at = (k: number, u: number) => [kx + (rim[k % n][0] - kx) * u, ky + (rim[k % n][1] - ky) * u];
    for (const [down, spoke, ring, edge] of [[1, '#0d0f14', '#0d0f14', '#0d0f14'], [0, '#8f8062', '#6f6350', '#d9c899']] as const) {
      for (let k = 0; k < n; k++) { i.line(kx, ky + down, rim[k][0], rim[k][1] + down, i.color(spoke)); for (const u of [.36, .68]) { const a = at(k, u), b = at(k + 1, u); i.line(a[0], a[1] + down, b[0], b[1] + down, i.color(ring)); } const b = rim[(k + 1) % n]; i.line(rim[k][0], rim[k][1] + down, b[0], b[1] + down, i.color(edge)); }
    }
    for (const [bx, by] of rim) for (let u = -1; u < 3; u++) for (let v = -1; v < 3; v++) i.dot(bx + u, by + v, i.color(u < 0 || v < 0 || u > 1 || v > 1 ? '#0d0f14' : v ? '#8a5a3a' : '#d08a55'));
  }
  private net(n: Net, cam: number) {
    const x = n.x - cam, y = STREET.top + n.z - n.y; if (n.state === 'floor') { if (n.t < 56 || n.t % 4 < 2) this.web(x, y, 25, 7, x + 2, y - 1, .3); return; }
    const k = Math.min(1, n.t / 15); this.web(x, y, 8 + k * 17, 7 + k * 10, x - n.vx * 2.6 * k, y - 4 * k + n.vy * 2, n.t * .16);
  }
  /** The net drawn tight around one of his pictures. Every picture is made once for each pull. */
  private wrap(pic: string, face: number, turn: number) {
    const key = pic + face + turn, old = this.wraps.get(key); if (old) return old; const S = 120 * FINE, pad = 8 - Math.floor(turn * 2 / 3), c = this.sheet(S, S), g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(FINE, 0, 0, FINE, 0, 0); this.sprite('hero', pic, 60, 100, face, '', g);
    const d = g.getImageData(0, 0, S, S), solid = new Uint8Array(S * S), wide = new Uint8Array(S * S); let n = 0, mx = 0, my = 0; for (let i = 0; i < S * S; i++) if (d.data[i * 4 + 3] > 90) { n++; mx += i % S; my += Math.floor(i / S); } mx /= n; my /= n;
    for (let i = 0; i < S * S; i++) solid[i] = d.data[i * 4 + 3] > 90 && ((i % S - mx) / 58) ** 2 + ((Math.floor(i / S) - my) / 66) ** 2 < 1 ? 1 : 0; // the blade sticks out of it
    for (let y = pad; y < S - pad; y++) for (let x = pad; x < S - pad; x++) if (solid[y * S + x]) for (let v = -pad; v <= pad; v++) for (let u = -pad; u <= pad; u++) if (u * u + v * v <= pad * pad + 1) wide[(y + v) * S + x + u] = 1;
    const paint = (i: number, hex: string) => { for (let k = 0; k < 3; k++) d.data[i * 4 + k] = parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16); d.data[i * 4 + 3] = 255; }, step = 15; d.data.fill(0);
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = y * S + x, bend = Math.round(Math.sin(y * .08 + turn) * 4), p = ((x + bend + y + turn * 2) % step + step) % step, q = ((x + bend - y - turn) % step + step) % step;
      if (!wide[i]) { if (wide[i - 1] || wide[i + 1] || wide[i - S] || wide[i + S]) paint(i, '#0d0f14'); } else if (!wide[i - 1] || !wide[i + 1] || !wide[i - S] || !wide[i + S]) paint(i, '#d9c899'); else if (!p && !q || p + q === 1) paint(i, '#e9dcb4'); else if (!p) paint(i, '#b7a47c'); else if (!q) paint(i, '#8f8062');
    }
    g.putImageData(d, 0, 0); this.wraps.set(key, c); return c;
  }
  /** The net around him: it follows his shape and tightens with every pull. */
  private meshed(h: Actor, w: World, cam: number) {
    const x = Math.round(h.x - cam), y = Math.round(STREET.top + h.z); this.web(x, y, 21, 5, x, y - 2, .3 + w.snare.tugs * .2); this.ink.flush(this.g); this.g.drawImage(this.wrap(w.now(h).pic, h.face, w.snare.tugs), x - 60, y - 100, 120, 120);
  }
  /** Something holds him: over his head the sign for what sets him free. */
  private tap(h: Actor, cam: number) {
    const x = Math.round(h.x - cam), y = Math.round(STREET.top + h.z);
    const down = this.time % 10 < 5, px = x - 5, py = y - 76 + (down ? 2 : 0), c = this.ink.color(down ? '#ffffff' : '#7fe3e6'), d = this.ink.color('#0b1a24'); for (let v = -3; v < 12; v++) for (let u = -3; u < 12; u++) if (Math.abs(u - 4) + Math.abs(v - 4) < 12) this.ink.dot(px + u, py + v, d); this.sign('blade', px, py, c);
  }
  /** Those who sit along the wall. They don't fight and nobody can hurt them any more. On his way out the last ones are gone: only the two brothers are there. */
  private seated(w: World, cam: number, dusk: number) {
    for (const [i, [at, face]] of (SEATED[w.place] ?? []).entries()) {
      const x = at - cam; if (x < -40 || x > W + 40 || w.out !== null && at > 2280) continue; const pic = Math.abs(at - w.hero.x) < 96 ? 'tb11' : Math.floor(this.time / 210 + i * .37) % 7 ? 'tb10' : 'tb11', y = STREET.top - 9, a = { who: 'wretch', face } as Actor;
      if (dusk < .5) this.shine.mirror(this.g, w.place, 'wretch', pic, half(x), half(y), 0, this.flipped('wretch', face), this.time); this.standing(a, pic, x, y, w.place, 1 - dusk);
    }
  }
  /** The rope she hangs from, and where on the planks she will come down. */
  private rigged(a: Actor, cam: number) {
    const x = a.x - cam, y = STREET.top + a.z - a.y, i = this.ink; if (a.move === 'fall') return; const [tx, ty] = a.move === 'climb' ? [a.face * 25, 112] : [-a.face * 2, 104];
    if (y - ty > 0) for (let v = 0; v < y - ty; v++) { const s = Math.round(Math.sin((v + this.time * 2) * .02) * 1.5 * (1 - v / (y - ty))); i.dot(x + tx + s, v, i.color(v % 4 < 2 ? '#8f8062' : '#5b4d38')); i.dot(x + tx + s + 1, v, i.color('#0d0f14')); }
    if (a.move === 'climb') return; const k = a.move === 'aim' ? 1 - a.t / 19 : 1, f = STREET.top + a.z; i.ring(x, f, 12 + k * 14, 4 + k * 4, i.color(a.move === 'aim' ? '#d6fbff' : '#2c8f9c'), a.move === 'aim' ? 0 : .4);
  }
  /** She has put out the lights. Only lanterns, the blade and a little of the moon are left, in flat steps like everything else here. */
  /** What stands between the eye and the street. Of what stands below only the tips are seen, so it never hides a fight. */
  private near(place: Place, cam: number, seen: number) {
    if (seen < .05) return; const c = this.g; c.globalAlpha = seen;
    for (const [thing, at, deep] of NEAR[place]) {
      const f = this.frames.front[thing], w = f[2] / FINE, h = f[3] / FINE, x = half(at - cam * 1.45 - f[4] / FINE), stands = f[5] > 0; if (x > W + 12 || x + w < -12) continue;
      c.drawImage(this.img.front, f[0], f[1], f[2], f[3], x, stands ? H - h + deep : deep, w, h);
    }
    c.globalAlpha = 1;
  }
  private gloom(w: World, cam: number) {
    const k = this.night * (1 - Feats.hold(w.great)) * (w.mother.dark ? 1 - this.dusk.bright(w) * .72 : 1); if (k < .03) return; const g = this.shade2; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = '#04070d'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, m = 1) => { for (const [part, a] of [[1, .3], [.74, .42], [.48, .7]]) { const q = r * part; g.fillStyle = `rgba(0,0,0,${a * m})`; for (let v = -Math.round(q * .8); v <= q * .8; v++) { const e = Math.round(q * Math.sqrt(1 - v * v / (q * q * .64 + 1))); g.fillRect(Math.round(x) - e, Math.round(y) + v, e * 2, 1); } } };
    if (inStorm(w)) for (const [x, y, r, m] of this.dusk.lamps(w)) hole(x, y, r, m); else for (const a of w.actors) {
      const x = a.x - cam, y = STREET.top + a.z - a.y;
      if (a.who === 'hero') hole(x, y - 24, 62, .8); else if (hidden(a)) hole(x + a.face * 5, y - 16, a.move === 'huddle' ? 44 + Math.sin(this.time / 17) * 7 : 42 + (grain(this.time * .21, a.id * 9) - .5) * 14); else if (a.who === 'mender') hole(x, y - (a.y > 0 ? 40 : 46), a.move === 'dying' ? 40 : 78);
    }
    for (const n of w.snare.nets) hole(n.x - cam, STREET.top + n.z - n.y, 30, .7);
    const c = this.g; c.globalAlpha = Math.min(1, k * .93); c.drawImage(g.canvas, 0, 0); c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter'; for (const a of w.actors) if (hidden(a)) for (const q of [30, 19, 9]) { c.fillStyle = `rgba(20,96,108,${.16 * k})`; for (let v = -q; v <= q; v++) { const e = Math.round(Math.sqrt(q * q - v * v)); c.fillRect(Math.round(a.x - cam + a.face * 3) - e, Math.round(STREET.top + a.z - 20) + v, e * 2, 1); } } c.globalCompositeOperation = 'source-over'; this.dusk.heard(w, k);
  }
  sign(name: keyof typeof SIGNS, x: number, y: number, c: number) { SIGNS[name].forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') this.ink.dot(x + i, y + j, c); }); }
  /** Until he has used what he won for the first time, the two signs of the grip stand over his head: shield and blade for the bell, shield and leap for the chain, shield and fire for the burning sword. */
  private teach(w: World) {
    if (w.ruin) { const q = w.ruin.holes.find(o => o.z0 <= 0 && o.z1 >= 74 && o.x0 > w.hero.x); if (!w.ruin.leapt && !w.scene && q && q.x0 - w.hero.x < 190) this.over(w, ['leap'], q.x0 - w.hero.x < 40 ? '#ffffff' : ''); return; }
    const g = w.mother.plea; if (g && !w.scene) { const at = g.t % (PLEA.calm + PLEA.warn + PLEA.blow); if (at >= PLEA.calm - 8) this.over(w, ['shield'], g.braced ? '#ffffff' : ''); return; }
    const s = w.waif; if (s.known) { if (w.scene) return; if (s.way) { if (s.shade > .12) this.over(w, ['shield'], s.way.braced ? '#ffffff' : ''); } else if (w.hero.move === 'lower') this.over(w, ['shield'], s.laid ? '#fff0c8' : ''); else if (s.healed > 2) this.over(w, ['down'], this.time % 90 < 45 ? '#ffc27a' : '#6a5a48'); return; }
    if (w.gifts.has('storm') && !w.flown && !w.scene && w.hero.hp > 0 && w.rage >= FLIT.price && !/^(caught|gripped|dragged)$/.test(w.hero.move)) { this.over(w, ['turn', 'leap'], ''); this.sign('bolt', Math.round(w.hero.x - w.cam) - 5, Math.round(STREET.top + w.hero.z - w.hero.y - 91), this.ink.color('#c4a8ff')); this.ink.flush(this.g); return; }
    const ember = w.gifts.has('ember') && !w.lit && w.hot <= 0, chain = !ember && w.gifts.has('chain') && !w.roped, bell = !ember && w.gifts.has('bell') && !w.rung && !chain; if (!ember && !chain && !bell || w.scene || /^(caught|gripped|dragged|seized|sink|gone)$/.test(w.hero.move) || w.hero.hp <= 0 || w.rage < (ember ? EMBER.price : chain ? CHAIN.price : PEAL.price)) return;
    const x = Math.round(w.hero.x - w.cam), y = Math.round(STREET.top + w.hero.z - w.hero.y - 74 + Math.sin(this.time / 14) * 1.5), on = this.time % 60 < 30, c = this.ink.color(on ? '#ffffff' : '#7fe3e6'), d = this.ink.color('#0b1a24');
    for (const [i, s] of (['shield', ember ? 'flame' : chain ? 'leap' : 'blade'] as const).entries()) { const px = x - 15 + i * 18; for (let v = -3; v < 12; v++) for (let u = -3; u < 12; u++) if (Math.abs(u - 4) + Math.abs(v - 4) < 12) this.ink.dot(px + u, y + v, d); this.sign(s, px, y, c); }
    this.sign(ember ? 'blade' : chain ? 'chain' : 'bell', x - 5, y - 17, this.ink.color(ember ? '#ffb340' : '#3ad8d6')); this.ink.flush(this.g);
  }
  /** Signs in a row over his head, blinking like something to press. */
  private over(w: World, signs: readonly (keyof typeof SIGNS)[], color: string) {
    const x = Math.round(w.hero.x - w.cam), y = Math.max(44, Math.round(STREET.top + w.hero.z - w.hero.y - (w.sunk ? 52 : 74) + Math.sin(this.time / 14) * 1.5)), c = this.ink.color(color || (this.time % 30 < 15 ? '#ffffff' : '#c4a8ff')), d = this.ink.color('#0b1a24');
    for (const [i, s] of signs.entries()) { const px = x - 4 - (signs.length - 1) * 9 + i * 18; for (let v = -3; v < 12; v++) for (let u = -3; u < 12; u++) if (Math.abs(u - 4) + Math.abs(v - 4) < 12) this.ink.dot(px + u, y + v, d); this.sign(s, px, y, c); } this.ink.flush(this.g);
  }
  private shadow(a: Actor, cam: number) {
    const c = this.g, k = Math.max(.35, 1 - a.y / 110) * (a.who === 'giant' ? 46 : a.who === 'morrow' ? 42 : a.who === 'sevrin' ? 36 : a.who === 'stoker' ? 38 : a.who === 'yoke' ? 27 : a.who === 'husk' ? 26 : a.who === 'wretch' ? 27 : a.who === 'mender' ? 30 : a.who === 'bearer' ? 25 : a.who === 'veyra' ? 27 : a.who === 'shrike' ? 24 : 20); c.fillStyle = 'rgba(0,0,0,.42)';
    const y = Math.round(STREET.top + a.z + 1), x = Math.round(a.x - cam), h = Math.round(k * .2); for (let i = -h; i <= h; i++) { const r = Math.round(k * Math.sqrt(1 - i * i / (h * h + h))); c.fillRect(x - r, y + i, r * 2, 1); }
  }
  private loose(cam: number) {
    for (const b of this.bits) {
      if (b.life - b.age < 7 && b.age % 2) continue; const c = this.ink.color(b.color), x = b.x - cam;
      this.ink.line(x, b.y, x - b.vx * 1.3, b.y - b.vy * 1.3, c); if (b.size > 1) { this.ink.dot(x, b.y, c); this.ink.dot(x + 1, b.y, c); this.ink.dot(x, b.y + 1, c); this.ink.dot(x + 1, b.y + 1, c); }
    }
  }
  /** `under` paints what lies behind the figures: the dust. */
  private marked(cam: number, under: boolean) {
    for (const m of this.marks) {
      if ((m.what === 'puff') !== under) continue; const k = m.age / m.life, x = m.x - cam;
      if (m.what === 'puff') this.ink.puff(x, m.y, m.size, k, m.turn, m.tone);
      else if (m.what === 'gash') this.ink.gash(x, m.y, m.turn, m.size, m.age, m.life, m.tone);
      else if (m.what === 'spikes') this.ink.spikes(x, m.y, m.size, k, m.turn, m.tone);
      else if (m.what === 'star') this.ink.star(x, m.y, m.size, k, m.tone);
      else { const r = m.size * (1 - Math.pow(1 - k, 2.4)) + 3; this.ink.ring(x, m.y, r, r, this.ink.color(TONES[m.tone][k < .4 ? 1 : 2]), Math.max(0, k - .35)); }
    }
  }
  private rain(cam: number) {
    const c = this.g; c.strokeStyle = 'rgba(165,195,225,.26)'; c.lineWidth = .5; c.beginPath();
    for (let i = 0; i < 90; i++) { const v = 7 + i % 5, x = ((i * 97.3 - this.time * 2.1 - cam * (.6 + i % 3 * .25)) % 700 + 700) % 700 - 30, y = (i * 53.7 + this.time * v) % 400 - 20; c.moveTo(x, y); c.lineTo(x - 3, y + 10); }
    c.stroke();
  }
  private mist(place: Place, cam: number, y: number, a: number, v: number) {
    const c = this.g; c.globalAlpha = a; c.imageSmoothingEnabled = true;
    for (let i = 0; i < 6; i++) { const x = ((i * 211 + this.time * v * (i % 2 ? .3 : .5) - cam * .7) % 1100 + 1100) % 1100 - 330; c.drawImage(place === 'village' || place === 'night' || place === 'foundry' || place === 'mill' || place === 'crucible' ? this.smoke : this.fog, x, y + Math.sin(this.time / 90 + i * 2) * 4, 330, 46); }
    c.globalAlpha = 1; c.imageSmoothingEnabled = false;
  }
  /** Her light: a small glow that waits further down the street whenever the way is clear. */
  private lantern(w: World, cam: number) {
    if (w.night || w.lights.length || w.run?.lair || w.place === 'church' || w.place === 'wheel' || w.place === 'flooded' || w.place === 'pier' || w.sevrin || w.child || w.locked || w.scene || w.foes().length) return;
    const c = this.g, x = w.hero.x + 170 + Math.sin(this.time / 40) * 9 - cam, y = STREET.top - 14 + Math.sin(this.time / 26) * 5; c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'lighter';
    c.globalAlpha = .75 + Math.sin(this.time / 9) * .12; c.drawImage(this.glow, x - 34, y - 34, 68, 68); c.globalAlpha = 1; c.fillStyle = '#dffcff'; c.fillRect(half(x - 1), half(y - 1), 2.5, 2.5); c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
  }
  private light(w: World) {
    const c = this.g; c.imageSmoothingEnabled = true; c.globalAlpha = w.great?.kind === 'line' ? 1 - Feats.hold(w.great) * .75 : 1; c.drawImage(this.edge, 0, 0, W, H); c.globalAlpha = 1;
    if (w.mood === 'cold' && !w.sunk) { c.fillStyle = 'rgba(34,52,92,.2)'; c.fillRect(0, 0, W, H); }
    const hurt = w.hero.hp > 0 && w.hero.hp < 28 ? .55 + Math.sin(this.time / 9.5) * .25 : 0, a = Math.max(hurt, this.heat * (.34 + Math.sin(this.time / 24) * .07) * (1 - this.bars), w.hero.move === 'howl' ? .68 : 0) * (1 - Feats.hold(w.great));
    if (a > .02) { c.globalAlpha = Math.min(1, a); c.drawImage(this.redEdge, 0, 0, W, H); c.globalAlpha = 1; }
    c.imageSmoothingEnabled = false;
  }
  /** `part` of it is full, `lag` was full a moment ago. */
  private bar(x: number, y: number, wd: number, h: number, part: number, lag: number, col: string, top: string) {
    const c = this.g; c.fillStyle = 'rgba(0,0,0,.72)'; c.fillRect(x - 1.5, y - 1.5, wd + 3, h + 3); c.fillStyle = '#e8d9b0'; c.fillRect(x, y, wd * Math.max(0, lag), h); c.fillStyle = col; c.fillRect(x, y, wd * Math.max(0, part), h); c.fillStyle = top; c.fillRect(x, y, wd * Math.max(0, part), 1);
  }
  private gauges(w: World) {
    const c = this.g, a = 1 - this.bars; if (a < .05) return; c.globalAlpha = a;
    this.bar(16, 15, 128 * Math.min(1.7, w.hero.max / 100), 6, w.hero.hp / w.hero.max, this.hpShown / w.hero.max, '#8f1720', '#d2404a'); if (w.run) this.lights.carried(w, w.run, w.scars!);
    if (w.sunk) { const part = w.sunk.air / AIR.most, low = part < .26 && this.time % 20 < 10; this.bar(16, 25, 92, 4, part, part, low ? '#e8fdff' : '#2b8aa0', low ? '#ffffff' : '#a5eef8'); this.boss(w); c.globalAlpha = 1; return; } // down here nothing burns in him, he only has his air
    const full = w.rage >= 100, p = .6 + Math.sin(this.time / 6) * .4; this.bar(16, 25, 92, 3, w.rage / 100, w.rage / 100, full ? `rgb(255,${120 + p * 110 | 0},70)` : '#b8622a', full ? '#fff3c4' : '#e39a4e');
    if (full) { // a small flame: the scream is ready
      c.fillStyle = '#ff8a3c'; const f = Math.sin(this.time / 4); c.beginPath(); c.moveTo(113, 30); c.quadraticCurveTo(109, 25, 114 + f, 17); c.quadraticCurveTo(122, 25, 118, 30); c.fill(); c.fillStyle = '#ffe9a8'; c.fillRect(114.5, 26, 2, 3);
    }
    if (w.hot > 0) this.bar(16, 32, 92, 2, w.hot / EMBER.burns, w.hot / EMBER.burns, '#ff8a2b', '#ffeaa4'); // how long the sword still burns
    let at = 113 + (full ? 16 : 0); for (const [gift, price] of [['bell', PEAL.price], ['chain', CHAIN.price], ['ember', EMBER.price], ['storm', FLIT.price]] as const) if (w.gifts.has(gift)) { const burns = gift === 'ember'; this.sign(burns ? 'flame' : gift === 'storm' ? 'bolt' : gift, at, 21, this.ink.color(burns && w.hot > 0 ? '#ffffff' : w.rage < price ? '#33424c' : burns ? '#ffb340' : gift === 'storm' ? '#c4a8ff' : '#7ff0ea')); at += 13; } this.ink.flush(c);
    this.boss(w); c.globalAlpha = 1;
  }
  private boss(w: World) {
    const c = this.g, b = w.boss; if (b && b.hp > 0) { const wide = b.who === 'mender' || b.who === 'yoke' || b.who === 'stoker' ? 210 : 300, [low, top] = ({ giant: ['#6f6a4c', '#b9ad78'], mender: ['#3c7263', '#8fc9ac'], morrow: ['#7a4428', '#c98350'], sevrin: ['#6c5a4c', '#c4a888'], veyra: ['#55477c', '#b3a0e2'], child: ['#3d5a72', '#a9c4dc'], twin: ['#1f4f62', '#7fd0e0'], yoke: ['#5a5a3a', '#aaa878'], ram: ['#5c5450', '#b4a698'], eel: ['#4a5c3c', '#a3b87c'], stoker: ['#5f4a42', '#b09080'] } as Record<string, [string, string]>)[b.who], angry = b.who === 'morrow' || b.who === 'sevrin' || b.who === 'stoker' || b.who === 'ram' ? ['#b03a14', '#ffb04a'] : b.who === 'veyra' ? ['#6d3fc0', '#cfa8ff'] : b.who === 'child' ? ['#b8863c', '#ffe2a8'] : ['#1f8f92', '#8ff5ee']; this.bar((W - wide) / 2, H - 20, wide, 5, b.hp / b.max, this.bossShown, w.phase === 2 ? angry[0] : low, w.phase === 2 ? angry[1] : top); if (b.who === 'ram' || b.who === 'eel') { c.fillStyle = '#000'; for (const u of [1, 2]) c.fillRect((W - wide) / 2 + wide * u / 3 - 1, H - 21, 2, 7); } }
    c.globalAlpha = 1;
  }

  /* ---------- story pictures ---------- */
  /** The being speaks for so many seconds: its light burns brighter in the pictures. Nothing shows in the fight. */
  hear(seconds: number) { this.words = Math.round(seconds * 60); }
  /** Her hand in his, 1 to 0, and for how many seconds it has been gone. */
  held(grip: number, lost: number) { this.paint.grip = grip; this.paint.lost = lost; }
  /** `t` in seconds from the start of the tale, `seen` 0 to 1. */
  panel(name: Panel, t: number, seen: number) {
    if (this.calm) this.quake = 0; const c = this.ctx; this.paint.draw(name, t, this.quake);
    c.imageSmoothingEnabled = true; c.drawImage(this.edge, 0, 0, W, H); c.imageSmoothingEnabled = false;
    if (this.flash > .02) { c.globalAlpha = Math.min(1, this.flash); c.fillStyle = this.flashRage ? '#b30f1a' : '#eaf6ff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    c.fillStyle = '#000'; c.fillRect(0, 0, W, 26); c.fillRect(0, H - 26, W, 26); this.dark(1 - seen);
  }
  /** Under the sea: the sign of his blade beats where he has to press, and over the picture the light he swims to. */
  press(climb: number) {
    const c = this.ctx; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.imageSmoothingEnabled = true; c.globalCompositeOperation = 'lighter'; c.globalAlpha = Math.min(1, climb * .8); const r = 120 + climb * 330; c.save(); c.beginPath(); c.rect(0, 26, W, H - 52); c.clip(); c.drawImage(this.glow, 377 - r, 14 - r, r * 2, r * 2); c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false;
    const down = this.time % 14 < 6, x = 316, y = 296 + (down ? 2 : 0), on = this.ink.color(down ? '#ffffff' : '#ffb340'), d = this.ink.color('#0b1a24'); for (let v = -4; v < 13; v++) for (let u = -4; u < 13; u++) if (Math.abs(u - 4) + Math.abs(v - 4) < 13) this.ink.dot(x + u, y + v, d); this.sign('blade', x, y, on); this.ink.flush(c);
  }
  /** The shore behind the menu, `seen` 0 to 1. As long as only the title is loaded it stands still. */
  title(seen: number) {
    const c = this.ctx; if (this.shore) this.shore.draw(c, this.time, this.glow, this.fog, this.dawn); else if (this.img.title) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.img.title, 0, 0); } this.dark(1 - seen);
  }
  /** The wall in his cell: a stroke for every run, and the drawing of his family is the warmer the more of them he won. `k`: how far the newest stroke has got. */
  wall(n: number, wins: number, k: number, seen: number) {
    const c = this.ctx, t = this.time; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.imageSmoothingEnabled = false; scratched(c, this.img, n, k);
    if (wins) { const p = Math.min(1, .45 + wins * .12) * (.86 + Math.sin(t / 31) * .07 + Math.sin(t / 73) * .07); this.warmth(238, 118, 170, p * .8); this.warmth(232, 112, 96, p * .8); }
    for (let i = 0; i < 7; i++) { const long = 170 + i * 37 % 90, at = (t + i * 61) % long / long, x = [54, 121, 366, 414, 451, 534, 587][i], y = 40 + i * 53 % 120; c.globalAlpha = Math.min(1, at * 6) * .8; c.fillStyle = '#a8d4e0'; if (at < .55) c.fillRect(x, y, 1, 1 + at * 3); else c.fillRect(x, half(y + (at - .55) ** 2 * 1500), 1, 2.5); } c.globalAlpha = 1; // water beads, and falls
    c.imageSmoothingEnabled = true; c.drawImage(this.edge, 0, 0, W, H); c.imageSmoothingEnabled = false; this.dark(1 - seen);
  }
  /** One painting, standing still behind something else. */
  still(pic: string, seen: number) { const c = this.ctx; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.drawImage(this.img[pic], 0, 0, W, H); this.dark(1 - seen); }
  hit(flash: number, quake: number, red = false) { this.flash = Math.max(this.flash, flash); this.quake = Math.max(this.quake, quake); if (flash) this.flashRage = red; }
  dark(a: number) { if (a <= 0) return; const c = this.ctx; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = Math.min(1, a); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  /** The only sign before the menu: a plain triangle. `part` fills while things load. */
  begin(part: number, ready: boolean) {
    const c = this.ctx, p = .75 + Math.sin(this.time / 26) * .25; c.setTransform(FINE, 0, 0, FINE, 0, 0);
    if (!ready) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(360, 290, 160, 2); c.fillStyle = '#e39a4e'; c.fillRect(360, 290, 160 * part, 2); return; }
    c.globalAlpha = p; c.fillStyle = '#f3e6cf'; c.beginPath(); c.moveTo(428, 272); c.lineTo(456, 290); c.lineTo(428, 308); c.closePath(); c.fill(); c.globalAlpha = 1;
  }
  fresh() { this.dusk.fresh(); this.brine.fresh(); this.crumble.fresh(); this.burning.fresh(); this.silt.fresh(); this.paint.films.rest(); this.arcs = []; this.quick = []; this.night = 0; this.ringing = []; this.bits = []; this.marks = []; this.ghosts = []; this.trail = []; this.hush = 0; this.quake = this.flash = this.bars = this.storm = 0; this.hpShown = 100; this.bossShown = 1; this.feats.fresh(); this.paint.fresh(); }
}
