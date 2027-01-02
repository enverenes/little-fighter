// Draws the story mode on 1280x720 pixels, the fight and the story pictures alike. The fight is measured in units, 640 across and 360 down:
// two pixels each. The pictures of the figures are kept in pixels, so whoever draws one divides its size by FINE.
import { DRIVE } from './mount';
import { Hud, type Want } from './hud';
import type { Ask } from './hands';
import { Forty } from './forty';
import { Hum } from './hum';
import { corner, NEAR as PIECE, type Lens } from './lens';
import { Lights } from './lights';
import { Lone } from './lone';
import { Boards } from './boards';
import { Casks } from './casks';
import { Shaft } from './shaft';
import { Stones } from './stones';
import { Pearls } from './pearls';
import { REED } from './kin';
import { Sedge } from './sedge';
import { Through } from './through';
import { Drift } from './drift';
import { Jolts } from './jolt';
import { HUNG } from './hung';
import { Kicks, rattles } from './kick';
import { Brine, onWater } from './brine';
import { Burning } from './burning';
import type { Shown } from './lesson';
import { FINDS } from './ends';
import { Props } from './props';
import { Spectres } from './spectres';
import { Wisps } from './wisps';
import { Press } from './press';
import { Fathom } from './fathom';
import type { Rise } from './rise';
import { looks } from './looks';
import { Silt } from './silt';
import type { Land } from './land';
import type { Spire } from './spire';
import type { Look, Name } from './stretch';
import { each, NAMES, STRETCHES } from './stretches';
import type { Sunk } from './sunk';
import { CHAIN } from './chain';
import { Crumble } from './crumble';
import type { Giant } from './colossus';
import { Doorway } from './doorway';
import { Dusk, inStorm, veiled } from './dusk';
import type { Past } from './past';
import { Recall } from './recall';
import { Feats } from './feats';
import type { Feat } from './ulti';
import type { Bolt } from './foes';
import { Heat } from './heat';
import { Iron } from './iron';
import { DEEP, FINE, grain, Ink, laid, LONG, nets, patch, type Tone, TONES } from './ink';
import { Flares, type Size, type Wet } from './flare';
import { ABOVE, Flow, nearest } from './flow';
import { Gore } from './gore';
import { Pierced } from './pierced';
import { Skins } from './skins';
import { Welts } from './welts';
import { Mint } from './mint';
import { Bolts } from './bolt';
import { gleam } from './gleam';
import { cast, drift, haze, open, rim, shed, wisp, streak } from './glow';
import { ASH, EARTH, FLAME, Strokes, COLD, SILK, WATER, shines, type Glow, type Ground } from './strokes';
import { Swings } from './swings';
import { Struck, type Cut } from './struck';
import { HANGS, tatter } from './tatters';
import { GHOST, type Shade } from './given';
import { SHADE, SHADES, Wraiths } from './wraiths';
import { INK, Stark } from './stark';
import { Outcry } from './outcry';
import { wounded } from './wound';
import { isSmall, MOVES, type Who } from './moves';
import { HIGH, Painter, ROW, scratched, WIDE } from './paint';
import { Reels } from './reels';
import { STRIPS } from './strips';
import { FILM, FILMS, TALES, type Panel } from './tale';
import { inLight, shadeOn, Shine, SOAKED, tonesIn, type Sky } from './shine';
import { SHORE, shore } from './title';
import { PLEA } from './nest';
import { FLIT, flies } from './flash';
import { HANG, RUIN } from './ruin';
import { hidden, type Net } from './snare';
import { sunken } from './mirror';
import { HOLE, Rooms } from './rooms';
import { Post } from './post';
import { whose } from './whose';
import { air, ARMS } from './bounds';
import { EMBER, PEAL, STREET, WIDTH, type Actor, type Beat, type Place, type World } from './world';

/** Where a picture lies in its sheet and the point between its feet, all in pixels. */
/** Where a drawing lies on its sheet, and where its feet are. The last number is only there if it lies on the second sheet, with everything between the drawings. */
export type Spot = [x: number, y: number, w: number, h: number, ax: number, ay: number];
export type Frame = Spot | [...Spot, way: 1 | 2 | 3];
/** Marks a drawing of hers that lies on her own sheet. */
export const OWN = 3;
/** With the anchor in his hand he is drawn on a sheet of its own. */
const HEFT = 4, TWINS = 5, BARE = 6;
/** What she does in her own way, and behind it everything he does: whatever has not been drawn for her yet she does like him. */
const hers = (his: Record<string, Frame>, own?: Record<string, Frame>): Record<string, Frame> => own ? Object.assign(Object.create(his), Object.fromEntries(Object.entries(own).map(([n, f]) => [n, [...f, OWN]]))) : his;
const W = 640, H = 360, ART = 'papa/art/';
/** Where the air is full of smoke. */
/** What the cold takes from a place. */
const CHILL = '#d2dbf1';
const SMOKY: ReadonlySet<Sky> = new Set(['village', 'night', 'foundry', 'mill', 'crucible']);
/** Rain, tide or a leaking hull: there is a film of water on the stones or the planks, and whoever comes down on them throws it to the side. */
const SLICK: ReadonlySet<Sky> = new Set(['reeds', 'hide', 'cove', 'wreck', 'church', 'cells', 'den', 'wheel', 'gate', 'causeway', 'sluice', 'shells', 'bridge', 'pier', 'ebb', 'mole']);
/** Things so close to the eye that they pass faster than the street: what, and where in their own row, in units. The first five stand up from below, the others hang from above. */
const NEAR: Record<Place, readonly (readonly [thing: string, x: number, deep: number])[]> = {
  home: [['posts', 20, 84], ['net', 520, -34], ['rocks', 1090, 74]],
  village: [['posts', 60, 66], ['net', 470, -14], ['rocks', 880, 52], ['fence', 1450, 56], ['ropes', 1890, -30], ['posts', 2330, 74], ['rocks', 2820, 50], ['net', 3260, -8], ['fence', 3700, 58], ['posts', 4080, 62]],
  wreck: [['ribs', 40, 46], ['ropes', 420, -20], ['net', 960, -10], ['ribs', 1420, 50], ['sail', 1830, -36], ['ropes', 2280, -26], ['ribs', 2560, 44]],
  church: [['rail', -10, 92], ['sail', 330, -40], ['rocks', 1010, 54], ['chains', 760, -44], ['rail', 1330, 88]],
  cells: [['chains', 90, -30], ['bars', 560, -64], ['posts', 1010, 86], ['chains', 1420, -44], ['bars', 1900, -58], ['rocks', 2330, 70], ['chains', 2700, -26], ['bars', 3180, -62], ['chains', 3560, -40]],
  wheel: [['chains', 60, -50], ['rocks', 470, 76], ['chains', 830, -34], ['rail', 1320, 100]],
  foundry: [['chains', 40, -40], ['posts', 520, 84], ['bars', 930, -66], ['chains', 1340, -30], ['rocks', 1820, 68], ['chains', 2250, -46], ['bars', 2700, -60], ['posts', 3160, 86], ['chains', 3560, -34]],
  mill: [['chains', 60, -40], ['bars', 700, -66], ['posts', 1290, 88], ['chains', 1990, -44], ['chains', 2720, -34], ['posts', 3420, 90], ['chains', 4470, -46], ['bars', 5230, -62], ['posts', 5560, 92], ['chains', 6330, -40], ['rocks', 6900, 72], ['chains', 7300, -36], ['bars', 7660, -70]],
  rise: [],
  sunk: [['chains', 420, -36], ['rocks', 1010, 74], ['bars', 1640, -60], ['chains', 2280, -44], ['posts', 2900, 92], ['chains', 3520, -30], ['ribs', 4170, 60], ['bars', 4900, -64], ['chains', 5480, -40], ['rocks', 6090, 76], ['chains', 6720, -34], ['net', 7300, -20], ['bars', 7930, -58], ['chains', 8420, -42], ['rocks', 9040, 74], ['chains', 9560, -36], ['rocks', 10240, 80], ['chains', 10700, -48]],
  den: [],
  raft: [],
  lift: [],
  hide: [], cove: [],
  reeds: [['reeds', 60, 66], ['reeds1', 520, 74], ['reeds', 1010, 60], ['reeds', 1230, 82], ['reeds1', 1700, 70], ['reeds', 2240, 64], ['reeds1', 2700, 78], ['reeds', 3190, 66], ['reeds1', 3420, 80], ['reeds', 3920, 62], ['reeds', 4380, 74]],
  shells: [['ribs', 20, 58], ['net', 520, -22], ['rocks', 980, 62], ['ropes', 1430, -30], ['ribs', 1980, 54], ['net', 2620, -16], ['rocks', 3080, 66], ['ropes', 3420, -28]],
  crucible: [['chains', 20, -46], ['rail', 520, 104], ['chains', 900, -38], ['rocks', 1330, 74]],
  night: [['posts', 640, 74], ['net', 980, -14], ['fence', 1700, 62], ['ropes', 2360, -28], ['rocks', 3100, 60], ['posts', 3900, 80], ['net', 4700, -10], ['fence', 5600, 66], ['posts', 6500, 78], ['ropes', 7400, -26], ['rocks', 8300, 62], ['fence', 9200, 70], ['net', 10100, -12]],
  flooded: [['chains', 20, -46], ['rocks', 420, 70], ['chains', 900, -38], ['rail', 1300, 100]],
  bridge: [['rail', -20, 100], ['ropes', 420, -30], ['rocks', 860, 66], ['posts', 1330, 84], ['rail', 1800, 102], ['net', 2260, -16], ['rocks', 2700, 68], ['posts', 3120, 86], ['ropes', 3540, -28]],
  pier: [['rocks', 30, 72], ['net', 470, -18], ['rail', 900, 104], ['rocks', 1360, 70]],
  sea: [['posts', 90, 78], ['fence', 640, 74], ['ribs', 1240, 70], ['posts', 1900, 84], ['rocks', 2440, 74], ['fence', 3010, 78], ['posts', 3620, 80]],
  deep: [['ribs', -40, 92], ['posts', 1880, 90]], ...each(p => p.near ?? []), };
export const HORIZON: Record<Place, number> = { home: 226, village: 224, wreck: 226, church: 240, cells: 240, sunk: 299, rise: 299, den: 240, wheel: 236, foundry: 240, mill: 251, crucible: 240, night: 224, flooded: 240, bridge: 240, pier: 240, sea: 225, deep: 237, raft: 218, shells: 240, lift: 252, reeds: 238, hide: 238, cove: 256, ...each(p => p.line) };
/** Prisoners who no longer get up: where along the street they sit with their backs to the wall, and which way they face. They lift their heads when he comes by. */
const SEATED: Partial<Record<Place, readonly (readonly [x: number, face: number])[]>> = { cells: [[236, -1], [596, 1], [742, -1], [1190, 1], [1316, 1], [1742, -1], [1880, 1], [2330, -1], [2462, 1]] };
interface Bit { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; /** As it is said, or already as it is seen here. */ color: string | number; fall: number; floor: number }
/** A ball of smoke or steam that rises for a while. Everything quicker is drawn by hand: flare.ts. */
interface Mark { x: number; y: number; age: number; life: number; size: number; tone: Tone; turn: number; vx: number; vy: number }
/** Small signs, painted pixel by pixel: `#` is a pixel. They stand for keys, never for words. */
/** What the parts of the game call a thing he can do, and the key for it. */
/** What nobody has to do. */
const ASIDE: readonly string[] = [...FINDS, 'cell'];
const KEY: Record<string, Ask> = { shield: 'guard', blade: 'attack', leap: 'jump', flame: 'rage', turn: 'swap', down: 'down', up: 'up', on: 'right', off: 'left' }, FOR: Record<string, string> = { shield: 'i_shield', blade: 'i_blade', leap: 'i_leap', flame: 'i_rage', turn: 'i_swap' };
/** The bell he rings hangs over the street for this many ticks and falls apart into water. */
const TOLL = { life: 58, stages: 10 };
interface Ghost { who: Who; pic: string; x: number; y: number; face: number; age: number }

/** The next whole pixel. */
/** Room for somebody who lies, to every side of their middle. */
const LAIN = 88;
const half = (v: number) => Math.round(v * FINE) / FINE;
/** As a ball in the air he turns around his middle, not around his boots: so much higher than he lies on the ground. */
const TUCKS = 15, balled = (pic: string) => /^O\d/.test(pic);
// the father stays in front of whoever stands level with him
/** Where it is warm the dark behind a door is brown, everywhere else it is blue. */
const WARM: ReadonlySet<Sky> = new Set(['home', 'dusk', 'hide', 'cove', 'foundry', 'mill', 'crucible'] as Sky[]);
/** How much of the light on the ground is left there. */
const DARKER: Partial<Record<Sky, number>> = { bridge: .64, pier: .7, cells: .7, den: .72, flooded: .74, wheel: .74, foundry: .74, reeds: .8, crucible: .84, wreck: .88, ...each(p => p.dark ?? 0) };
/** It has broken out of him, and he still has breath. */
const cries = (a: Actor, w: World) => a.move === 'howl' && w.beat(a) > 0 && w.beat(a) < 5;
const depth = (a: Actor) => a.z + (a.who === 'hero' ? 7 : 0) + a.id * .001;

/** How the water darkens what lies in it, in flat steps: from which row on, and by how much more. */
const SINKS = [[0, .3], [14, .14], [30, .16], [48, .18]] as const;
export class View {
  /** What is shown. The fight paints on it in units. */
  readonly ctx: CanvasRenderingContext2D; g: CanvasRenderingContext2D; readonly ink = new Ink();
  readonly img: Record<string, HTMLImageElement> = {}; /** He with his sword on fire: a drawing is only kindled when it is seen for the first time, each on a small sheet of its own. */ private readonly fires = new Map<Frame, Frame>(); private readonly embers = new Map<Frame, HTMLCanvasElement>();
  frames!: Record<Who | 'hands' | 'blaze' | 'glow' | 'heir' | Name, Record<string, Frame>> & { shade: Record<string, Giant>; front: Record<string, Frame>; iron: Record<string, Frame>; ruin: Record<string, Frame>; night: Record<string, Frame>; mill: Record<string, Frame>; sunk: Record<string, Frame>; fx: Record<string, Frame>; ui: Record<string, Frame>; props: Record<string, readonly number[]>; raft: Record<string, Frame>; lift: Record<string, Frame>; sedge: Record<string, Frame>; heel: Record<string, readonly [x: number, y: number, w: number, h: number, ax: number, ay: number]>; latch: Record<string, Frame>; oath: Record<string, readonly number[]> };
  readonly shine = new Shine((who, f) => this.leaf(who, f), (who, pic) => this.frames[who as Who][pic]);
  readonly flow = new Flow(who => this.frames[who], (who, f) => this.leaf(who, f));
  private kindles() { const { hero, blaze } = this.frames; for (const n in hero) if (!blaze[n]) { const f = hero[n], own: Frame = [0, 0, f[2], f[3], f[4], f[5]]; this.fires.set(own, f); blaze[n] = own; } }
  private ember(f: Frame, of: Frame) { let c = this.embers.get(f); if (c) return c; this.embers.set(f, c = this.heat2.kindled(this.leaf('hero', of), of)); if (this.embers.size > 200) this.embers.delete(this.embers.keys().next().value!); return c; }
  /** A drawing of light as it is to be seen here: the dust and the stone in it have the colour of the ground, and the rest is red while his blade burns. `made`: the tones it has instead, for the light of his doubles and for that of a flash. */
  private lit(pic: string, f: Frame, on: Ground, hot: boolean, made?: readonly string[]) {
    const key = pic + on + hot + this.ink.where + (made?.join('') ?? ''), old = this.glowing.get(key); if (old) return old; const [x, y, w, h] = f; const c = this.sheet(w, h); c.getContext('2d')!.drawImage(this.img.glow, x, y, w, h, 0, 0, w, h);
    if (made || /^[BKDARG]/.test(pic)) { const g = c.getContext('2d', { willReadFrequently: true })!, d = g.getImageData(0, 0, w, h), p = new Uint32Array(d.data.buffer), earth = this.earth(on), to = new Map([...EARTH.map((e, i) => [this.ink.color(e), earth[i]] as const), ...(made ? FLAME.map((e, i) => [this.ink.color(e), this.ink.color(made[i])] as const) : [])]); for (let i = 0; i < p.length; i++) p[i] = to.get(p[i]) ?? p[i]; g.putImageData(d, 0, 0); }
    this.glowing.set(key, c); if (this.glowing.size > 160) this.glowing.delete(this.glowing.keys().next().value!); return c;
  }
  /** What rises under his feet: the ground of this place itself, only a little lighter, and at sea the water. */
  private earth(on: Ground = this.soil) { return this.ink.tones[on === 'sea' ? 'tide' : on === 'soot' ? 'soot' : 'smoke']; }
  /** Whoever leaves himself behind (wraiths.ts), and the light of his shadow's blade. */
  readonly wraiths = new Wraiths(this); private readonly dim = new Strokes(); private twin: Shade | null = null;
  private readonly glowing = new Map<string, HTMLCanvasElement>();
  /** What the ground is made of where he stands, and whether it is she who has the sword. */
  private soil: Ground = 'stone'; private silk = false;
  /** A dot of the steel that burns in his hand, in units from his feet and the way he looks. */
  steel(w: World): readonly [number, number] | null {
    const f = this.frames.blaze[this.shows(w.hero, w)], of = f && this.fires.get(f), hot = of && this.heat2.steel(this.ember(f, of)); if (!hot?.length) return null;
    const n = hot[Math.random() * hot.length | 0]; return [(n % f[2] - f[4]) / FINE, (Math.floor(n / f[2]) - f[5]) / FINE];
  }
  /** The sheet on which a drawing lies. */
  leaf(who: string, f: Frame): CanvasImageSource { return who === 'blaze' ? this.ember(f, this.fires.get(f)!) : f.length < 7 ? this.img[who] : (f as readonly number[])[6] === OWN ? this.img.heirs : (f as readonly number[])[6] === HEFT ? this.img['hero-anchor'] : (f as readonly number[])[6] === TWINS ? this.img['hero-twin'] : (f as readonly number[])[6] === BARE ? this.img['hero-bare'] : (f as readonly number[])[6] === 2 ? this.flow.sway.draw(f) : this.flow.draw(f); }
  private bits: Bit[] = []; private marks: Mark[] = []; readonly hud: Hud = new Hud(this); /** The silver (coins.ts). */ readonly mint = new Mint(() => this.ink); /** He as lightning. */ readonly levin = new Bolts(this); readonly gore = new Gore(); readonly flares = new Flares(() => this.img.fx, pic => this.frames.fx[pic] as Spot | undefined, this.ink);
  /** What a boot or a hammer throws up from the ground here. */
  dirt: Tone = 'smoke'; private ghosts: Ghost[] = [];
  /** The heights of the ground, where it has any: light ends where stone begins. */
  private land?: World['land'];
  private quake = 0; private readonly kicks = new Kicks(); private flash = 0; private struck = new Struck(); private stark = new Stark(); /** The light his blows leave in the air. */ readonly strokes = new Strokes(); /** And the light of those who look like him. */ private readonly others = new Map<number, Strokes>(); private bars = 0; private storm = 0; time = 0; private hpShown = 100; private bossShown = 1; hush = 0; private words = 0;
  private fog!: HTMLCanvasElement; private smoke!: HTMLCanvasElement; private edge!: HTMLCanvasElement;

  /** Nothing but the picture itself: no signs, no bars. */
  bare = false;
  /** The player wants no shaking. */
  calm = false;
  /** He has laid it down: from now on the shore is empty. */
  dawn = false;
  /** Her needle on its way down, and how dark it is in the ship just now. */
  readonly swings = new Swings(() => this.ink); private night = 0; private wraps = new Map<string, HTMLCanvasElement>(); private shade2!: CanvasRenderingContext2D;
  private paint: Painter; /** The films of the story. */ readonly reels = new Reels(ART); private feats: Feats; private bells: HTMLCanvasElement[] = []; private ringing: { x: number; y: number; age: number; face: number }[] = [];

  readonly wisps = new Wisps(this); private readonly spectres = new Spectres(this); private readonly forty = new Forty(); private readonly hum = new Hum(); private iron = new Iron(this); readonly post = new Post(this); private stones = new Stones(this); private doorway = new Doorway(this); readonly heat2 = new Heat(this); readonly skins = new Skins((who, pic) => this.frames[who][pic], (who, f) => this.leaf(who, f)); readonly pierced = new Pierced(this); readonly welts = new Welts(this); private dusk = new Dusk(this); private brine = new Brine(this); readonly lights = new Lights(this); readonly props = new Props(this); private lone = new Lone(this); private crumble = new Crumble(this); private burning = new Burning(this); private stamps = new Press(this); private silt = new Silt(this); private fathom = new Fathom(this); private readonly looks: Record<Name, Look> = looks(this); private rooms = new Rooms(this); private boards = new Boards(this); private casks = new Casks(this); private cradle = new Shaft(this); private pearls = new Pearls(this); readonly sedge = new Sedge(this); private through = new Through(this); readonly jolts = new Jolts(); readonly drift = new Drift(); readonly recall = new Recall(this); cam = 0;

  constructor(public canvas: HTMLCanvasElement) {
    canvas.width = W * FINE; canvas.height = H * FINE; this.ctx = this.g = canvas.getContext('2d', { alpha: false })!;
    this.paint = new Painter(this.ctx, this.img, this.reels); this.shade2 = this.sheet(W, H).getContext('2d')!; this.feats = new Feats(this);
  }
  async load(progress: (part: number) => void) {
    const names = ['logo', 'wisp', 'buoy', 'hoop', 'parry', 'shatter', 'beast', 'harpoon', 'gather', 'bolt', 'slam', 'star', 'winds', 'hero', 'hero-anchor', 'hero-twin', 'hero-bare', 'glow', 'giant', 'mender', 'fisher', 'hound', 'whaler', 'bearer', 'jailer', 'wretch', 'morrow', 'sevrin', 'ladler', 'husk', 'veyra', 'shrike', 'warden', 'hands', 'front', 'iron', 'knell', 'village-far', 'village-floor', 'late-far', 'late-floor', 'dusk-far', 'dusk-floor', 'lost-far', 'lost-floor', 'latch', 'hide-far', 'hide-floor', 'cove-far', 'cove-floor', 'sedge-gold', 'wreck-far', 'wreck-floor', 'church-far', 'church-floor', 'cells-far', 'cells-floor', 'wheel-far', 'wheel-floor', 'foundry-far', 'foundry-floor', 'crucible-far', 'crucible-floor', 'flooded-far', 'flooded-floor', 'bridge-far', 'bridge-floor', 'pier-far', 'pier-floor', 'sea-far', 'sea-floor', 'deep-far', 'deep-floor', 'child', 'lurer', 'yoke', 'stoker', 'raft-far', 'raft-floor', 'raft', 'angler', 'shells-far', 'shells-floor', 'lift-far', 'lift', 'listener', 'collector', 'reeds-far', 'reeds-floor', 'sedge', 'searcher', 'mower', 'claw', 'shade', 'ruin', 'fall-far', 'night-far', 'night-floor', 'night', 'pair', 'home-far', 'home-floor', 'home-deep', 'dad', 'girl', 'wife', 'boy', 'den-far', 'den-floor', 'den-gaps', 'den-wall', 'mill-far', 'mill-floor', 'mill', 'ram', 'rise-far', 'claw-sea', ...NAMES.flatMap(n => [n + '-far', n + '-floor', ...STRETCHES[n].art ?? [], ...(STRETCHES[n].pieces ? [n] : [])]), 'heel', 'heel-hull', 'heel-out', 'sunk-far', 'sunk-dark', 'sunk', 'diver', 'eel', 'fx', 'ui', 'props', 'cell-wall', 'cell-hand', 'cell-bound', 'home-bed', 'wave', 'smite', 'oath', 'cell-dream']; let done = 0;
    this.frames = await (await fetch(ART + 'frames.json')).json(); if (this.frames.heir) names.push('heir'); await Promise.all(NAMES.filter(n => STRETCHES[n].pieces).map(async n => { this.frames[n] = await (await fetch(`${ART}${n}.json`)).json(); }));
    this.frames.heel = await (await fetch(ART + 'heel.json')).json(); this.frames.oath = await (await fetch(ART + 'oath.json')).json();
    const one = (n: string) => new Promise<void>((ok, no) => {
      const i = new Image(); i.onload = () => { this.img[n] = i; progress(++done / names.length); ok(); }; i.onerror = () => no(new Error('picture missing: ' + n)); i.src = `${ART}${n}.webp`;
    });
    await this.reels.all([this.dawn ? SHORE.dawn : SHORE.night]); await Promise.all(names.map(one)); void this.flow.open(ART); void this.reels.fetch(FILMS.filter(n => [...HUNG].some(p => TALES[p].shots.some(s => s.pic === n)))); // something to look at first, and what is seen last comes last
    this.feats.prepare(); this.burning.prepare(); this.frames.blaze = {}; for (const [n, f] of Object.entries((this.frames as unknown as { heft?: Record<string, number[]> }).heft ?? {})) this.frames.hero[n + '~'] = [...f, HEFT] as unknown as Frame; for (const [n, f] of Object.entries((this.frames as unknown as { twins?: Record<string, number[]> }).twins ?? {})) this.frames.hero[n + '^'] = [...f, TWINS] as unknown as Frame; for (const [n, f] of Object.entries((this.frames as unknown as { bare?: Record<string, number[]> }).bare ?? {})) this.frames.hero[n + '_'] = [...f, BARE] as unknown as Frame; this.kindles(); this.frames.echo = this.frames.twin = this.frames.man = this.frames.hero; this.frames.heir = hers(this.frames.hero, this.frames.heir); this.img.heirs = this.img.heir; this.img.echo = this.img.twin = this.img.heir = this.img.man = this.img.hero;
    const bell = this.img.knell; this.bells = Array.from({ length: TOLL.stages }, (_, i) => { // it is eaten away from the rim up, pixel by pixel
      const c = this.sheet(bell.width, bell.height), g = c.getContext('2d')!; g.drawImage(bell, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), k = i / (TOLL.stages - 1);
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (grain(x * .08, y * .035) * .75 + (1 - y / c.height) * .35 < k * 1.15 - .06) d.data[(y * c.width + x) * 4 + 3] = 0; g.putImageData(d, 0, 0); return c;
    });
    this.fog = haze([128, 152, 184], 46, 3); this.smoke = haze([150, 74, 58], 46, 40);
    this.edge = rim([0, 0, 0], .56);
  }
  private sheet(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  tint(i: HTMLImageElement, color: string) { const c = this.sheet(i.width, i.height), g = c.getContext('2d')!; g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }

  /* ---------- what a beat of the fight looks like ---------- */
  react(b: Beat, w: World) {
    if (b.k === 'own' && b.what === 'hoard') { const y = STREET.top + b.z; this.flares.add('howl', b.x, y - 4, 1, 'amber'); this.flares.add('glint', b.x, y - 8, 2, 'amber'); return; }
    this.look(w)?.react?.(b, w); if (w.heel) this.casks.react(b);
    if (b.k === 'taken') { if (b.held) this.wisps.closes(b.pic, b.x, STREET.top + b.z - b.y); else this.props.taken(b.pic, b.x, STREET.top + b.z - b.y); } if (b.k === 'star' || b.k === 'gets' && b.what === 'word') this.wisps.closes('', w.hero.x, STREET.top + w.hero.z - w.hero.y - 34); if (b.k === 'won' && !(w.land && b.arm)) { const h = w.hero, x = w.land ? h.x : b.x ?? h.x, y = STREET.top + h.z - (w.land ? 34 : b.up ?? 30); const warm = b.arm && b.arm !== 'sword'; this.flares.add('crush', x, y, 2, warm ? 'iron' : 'cold'); this.spray(x, y, 40, ['#fff3d6', '#9fe3f0', warm ? '#ffb04a' : '#6e96ba'], 0, STREET.top + h.z); this.hit(4); }
    if (b.k === 'knock') this.rooms.knock(b.x, STREET.top + b.z - b.y, !!w.eve); if (b.k === 'breach') this.rooms.breach(b.x); if (w.den && b.k === 'spark' && b.kind === 'stone') this.rooms.struck(b.x);
    if (b.k === 'back') this.lights.back(b.x, b.z, b.n); if (b.k === 'turn') { const h = w.hero, y = STREET.top + b.z - b.y; this.flares.add('glint', b.x + h.face * 10, y - 34, b.strikes ? 3 : 2, 'iron'); if (b.strikes) { this.flares.add('clash', b.x + h.face * 16, y - 32, 2, 'iron', h.face); this.spray(b.x + h.face * 12, y - 32, 18, ['#fff3d6', '#cfeaff', '#ffd27a'], h.face * 1.6, y); } }
    if (b.k === 'shed') this.brine.shed(b.n, b.x); if (b.k === 'stab') this.stabbed(w, b.x, STREET.top + b.z, b.n, b.who);
    if (b.k === 'took') this.lights.took(b.prize, b.x, b.z); if (b.k === 'mend') this.lights.mended(b.x, b.z);
    if (b.k === 'shake') this.quake = Math.max(this.quake, b.v); if (b.k === 'kick' && !this.calm) this.kicks.hit(b.dir, b.v, b.up);
    if (b.k === 'flash') { this.flash = Math.max(this.flash, b.v); if (!this.calm) this.struck.hit(b.v, b.rage); }
    if (b.k === 'stark' && !this.calm) this.stark.strikes();
    if (b.k === 'spark' && b.kind === 'coal') { this.lone.coal(b.x, STREET.top + b.z - b.y, b.dir, b.big); return; }
    if (b.k === 'spark' && b.kind === 'fire') { this.spray(b.x, STREET.top + b.z - b.y, 6, ['#ffeaa4', '#ffb340', '#e2621e'], 0, STREET.top + b.z); return; }
    if (b.k === 'melt') this.molten(b.x, STREET.top + b.z, b.cold); if (b.k === 'shards') this.pearls.shards(b.x, b.z, b.y, b.n); if (b.k === 'frees') this.pearls.frees(b.x, b.z, b.y, b.n); if (b.k === 'reeds') this.sedge.falls(b.x, b.z, b.dir, b.n); if (b.k === 'shell') { const y = STREET.top + b.z; this.spray(b.x, y - 34, 60, ['#5a4436', '#3c2c26', '#8a6a4c', '#ffb340'], 0, y); this.flares.add('crush', b.x, y - 34, 3, 'wood'); this.flares.add('land', b.x, y, 3, 'soot'); this.dust(b.x, y, 14); this.hush = .45; }
    if (b.k === 'spark' && b.wet) { const y = STREET.top + b.z; this.spray(b.x, y - b.y, 16, ['#cfe0f0', '#8fb4cf', '#5f82a6', '#4a6684'], 0, y); if (b.y < 16) this.flares.add('crown', b.x, y + 1, 1, 'tide'); return; }
    if (b.k === 'spring') { const y = STREET.top + b.z - b.y; this.flares.add('crush', b.x, y, 3, 'cold', w.hero.face); this.flares.add('land', b.x, y, 3, 'cold'); this.spray(b.x, y, 18, ['#ffffff', '#bdb8b6', '#6b5c52'], 0, STREET.top + b.z); return; }
    if (b.k === 'breath') { const h = w.hero; for (let i = 0; i < 3; i++) this.puff(h.x + h.face * (9 + i * 5), STREET.top + h.z - h.y - 28 - i * 2, 30 + i * 7, 4 + i, 'cold', 0, h.face * .35, -.22); return; }
    if (b.k === 'spark' && b.met) { this.spectres.meets(b.x, b.z - b.y, w.hero.face); this.hush = Math.max(this.hush, .62); this.spray(b.x, STREET.top + b.z - b.y, 10, ['#fff4cf', '#ffc65c', '#ff8a2b'], b.dir * 1.6, STREET.top + b.z); return; }
    if (b.k === 'spark' && b.floor) { const y = STREET.top + b.z; this.flares.add('crush', b.x, y - 3, 3, this.dirt); this.spray(b.x, y, 22, ['#a7a4a8', '#77757f', '#4c4b56'], 0, y); return; }
    if (b.k === 'spark') {
      const y = STREET.top + b.z - b.y, col = { water: [] as string[], blood: [] as string[], iron: ['#fff4cf', '#ffc65c', '#ff8a2b'], stone: ['#c9b27a', '#8b7646', '#a4d6d8'], fire: ['#ffeaa4', '#ffb340', '#e2621e'], coal: [] as string[], wood: ['#ffe6b0', '#c99a5c', '#7a5530'] }[b.kind], bleeds = b.kind === 'blood' || b.kind === 'water';
      if (b.kind === 'wood') { this.flares.add('glint', b.x, y, 1, 'iron'); this.spray(b.x, y, b.big ? 16 : 7, col, b.dir * .6, STREET.top + b.z); return; } // two sticks, and nobody is hurt
      const steel = b.kind === 'iron', way = b.dir < 0 ? -1 : 1;
      if (w.great && w.great.kind !== 'shade') { if (!bleeds) this.spray(b.x, y, 8, col, b.dir * 1.6, STREET.top + b.z); return; } // those two paint their own blood
      const back = b.big ? 3 : 2, at = steel || b.kind === 'blood' ? null : this.welts.lands(w, b);
      if (at?.big) { // into somebody large: everything that happens there happens on his body, where the blade is, and goes the way it goes
        this.flares.add('hit', at.x, at.y, b.big ? 2 : 1, w.hot > 0 ? 'iron' : 'cold', way); if (b.kind === 'stone' && at.high > .74) { this.flares.add('clash', at.x, at.y, 2, 'iron', way); this.spray(at.x, at.y, b.big ? 20 : 10, col, b.dir * 1.2, STREET.top + b.z); } // up there it is iron
        this.flares.gush(at.x, at.y, b.big ? 3 : 2, w.stoker ? 'iron' : 'sea', w.hero.face, at.way); this.gore.spurt(w.stoker ? 'fire' : 'sea', at.x, at.y, STREET.top + b.z, w.hero.face, at.way, b.big ? 2 : 1); this.hush = Math.max(this.hush, b.big ? .62 : .26); return;
      }
      this.flares.add('hit', at?.x ?? b.x, at?.y ?? y, 1, steel || w.hot > 0 ? 'iron' : 'cold', way); // the point itself is small; all that is large bursts behind them, so that one sees both of them against it
      if (steel) this.flares.add('clash', b.x, y, back, 'iron', way, 0, b.big); else if (b.kind === 'stone') { this.flares.add('crush', b.x, y, back, 'cold', way, 0, true); this.flares.add('clash', b.x, y, 2, 'iron', way); }
      else { this.flares.add(b.big ? 'crush' : 'hit', b.x, y, back, w.hot > 0 ? 'iron' : 'cold', way, 0, true); const of = b.kind === 'water' ? 'sea' : 'blood'; if (w.sunk || w.rise) this.gore.cloud(of, b.x, y, b.big ? 90 : 50, b.dir * 1.3); else { this.flares.gush(b.x + way * 8, y - 2, b.big ? 3 : 2, of, way, at?.way ?? -.3, true); this.gore.burst(of, b.x + way * 21, y - 3, STREET.top + b.z, b.dir, b.big ? 2 : 1, !onWater(w.place), 21); } }
      this.hush = Math.max(this.hush, b.big ? .62 : .26);
      if (!bleeds) this.spray(b.x, y, b.big ? 26 : 13, col, b.dir * 1.6, STREET.top + b.z);
    }
    if (b.k === 'flit') { this.dusk.streak(b.x, STREET.top + b.z - b.y, b.to); this.levin.goes(b, b.n === undefined && !!w.twin); }
    if (b.k === 'rends') this.levin.rends(); if (b.k === 'opens') this.levin.opens(b); if (b.k === 'fizz') { this.flares.add('spark', b.x, STREET.top + b.z - b.y, 1, 'storm', w.hero.face); this.spray(b.x, STREET.top + b.z - b.y, 5, ['#dfcdff', '#a47ff2'], 0, STREET.top + b.z); }
    if (b.k === 'lent') this.spectres.says(b.what, b.x, b.s);
    if (b.k === 'peal') { this.ringing.push({ x: b.x, y: STREET.top + b.z, age: 0, face: w.hero.face }); this.spray(b.x, STREET.top + b.z - 4, 50, ['#b6fff6', '#85cac8', '#4c7680'], 0, STREET.top + b.z); this.flares.add('crown', b.x, STREET.top + b.z, 3, 'sea'); this.hush = .55; this.storm = Math.max(this.storm, .3); }
    if (b.k === 'torn') { const y = STREET.top + b.z; for (const [n, col] of [[34, ['#8fa5ad', '#71889a', '#465866']], [16, ['#dfe8e6', '#59858c', '#a4d6d8']]] as const) this.spray(b.x, y - (b.y ?? 26), n, [...col], 0, y); this.flares.add('crush', b.x, y - (b.y ?? 26), 2, 'cold'); }
    if (b.k === 'leaves') this.forty.leaves(b.x, STREET.top + b.z, b.n); if (b.k === 'hums') this.hum.answers(w.hero.x, STREET.top + w.hero.z, w.hero.face, b.n);
    if (b.k === 'heal') { const y = STREET.top + b.z; for (let i = 0; i < 26; i++) this.bit(b.x + (Math.random() - .5) * 40, y - Math.random() * 40, (w.waif.x - b.x) * .006 + (Math.random() - .5) * .6, -1 - Math.random() * 1.4, 60 + Math.random() * 40, ['#fff6d8', '#ffe2a8', '#ffc27a'][i % 3], -.004); this.flares.add('glint', b.x, y - 30, 3, 'iron'); }
    if (b.k === 'cue') {
      if (w.sunk) { this.silt.react(b.name, b.x, w); return; } if (w.rise) { this.fathom.react(b.name, b.x, w); return; } if (w.raft) this.boards.react(b.name, b.x, w); if (inStorm(w)) this.gale(b.name, b.x, w); if (onWater(w.place) || w.arm === 'anchor') this.brine.splash(b.name, b.x, w);
      if (b.name === 'hcatch' || b.name === 'gcatch') { this.flares.add('clash', b.x, STREET.top + w.hero.z - 30, 2, b.name === 'hcatch' ? 'cold' : 'iron'); }
      const a = whose(b.name, b.x, w.actors); if (!a) return; const y = STREET.top + a.z, firm = (x: number) => !w.land || w.land.open(x, a.at!); // where there is no ground nothing comes out of it
      if (b.name === 'ground' && a.who === 'hero' && /^(cut4|slam|hand)$/.test(a.move)) return; // the blade alone is seen there, nothing comes up out of the ground
      if (b.name === 'ground') { const drawn = a.who === 'hero' && /^(crash|cut4|slam|dash|hand|burst)$/.test(a.move), x = a.x + a.face * (a.move === 'dash' ? 58 : drawn ? 28 : a.move === 'crash' ? 50 : 76); if (!firm(x)) return; this.spray(x, y, drawn ? 9 : 24, drawn ? ['#ec6252', '#746a72', '#5b525a', '#3c343c'] : ['#9fb4e0', '#5b6478', '#d8ecff'], 0, y); if (!drawn) { this.kick(x, y, 1); this.kick(x, y, -1); } if (!drawn && a.move !== 'crash') { this.flares.add('land', x, y + 2, 3, this.dirt); this.flares.add('crush', x, y - 4, 3, w.hot > 0 ? 'iron' : this.dirt); } }
      if (b.name === 'bslam' && firm(a.x + a.face * 86)) { // where the bell comes down the stones burst, and the water on them stands up behind it
        const full = !!w.now(a).hit, x = a.x + a.face * (full ? 94 : 86); this.spray(x, y, full ? 70 : 46, ['#8a93a3', '#5b6478', '#9ff0ef'], 0, y); this.dust(x, y, 12); for (const s of [-1, 1]) this.kick(x + s * (full ? 22 : 0), y, s * 1.5); this.flares.add('land', x, y + 2, 4, this.dirt); this.hush = .5;
        if (full) { this.flares.add('crown', x, y - 1, 4, 'cold', 1, 0, true); this.flares.add('crush', x, y - 2, 3, this.dirt, 1, 1, true); } this.flares.add('clash', x + a.face * (full ? 20 : 0), y - (full ? 3 : 6), 2, 'iron');
      }
      if (b.name === 'glass') this.flares.add('glint', a.x - a.face * 26, y - 14, 2, 'cold');
      if (b.name === 'bstep' || b.name === 'bknees') this.dust(a.x, y, 8);
      if (b.name === 'runstep' && this.flares.wet?.(a.x, y) === 'film') this.drops(a.x - a.face * 6, y, 4, -a.face * 1.5); // his heels throw it up behind him
      if (b.name === 'dstep') this.dust(a.x, y, 4); if (b.name === 'skid' && a.who === 'hound' || b.name === 'hleap') this.kick(a.x - a.face * 14, y, -a.face);
      if ((b.name === 'dram' || b.name === 'dchop') && firm(a.x + a.face * 42)) { const x = a.x + a.face * 42; this.flares.add('land', x, y + 1, 2, this.dirt); this.kick(x, y, a.face); this.spray(x, y, 16, ['#8a93a3', '#5b6478', '#9ff0ef'], a.face, y); }
      if (b.name === 'dbreak') { const x = a.x + a.face * 16; this.spray(x, y - 34, 34, ['#9a7a52', '#5e4630', '#c9a877', '#39291c'], -a.face * 1.4, y); this.flares.add('crush', x, y - 34, 2, 'wood'); }
      if (w.raft && a.who === 'hero' && /^(land|fall|roll)$/.test(b.name)) this.spray(a.x, y, b.name === 'fall' ? 16 : 8, ['#dcecf6', '#8fb0d0', '#4f7096'], b.name === 'roll' ? -a.face * .8 : 0, y); // out of the joints of the planks
      if (b.name === 'land' || b.name === 'fall') { if (a.who === 'hero') for (const f of [1, -1] as const) this.strokes.puff(a.x - f * 4, a.z, f, 0, w.land, true); else { this.kick(a.x, y, .7); this.kick(a.x, y, -.7); } } if (b.name === 'roll') { if (a.who === 'hero') this.strokes.puff(a.x, a.z, a.face, 0, w.land); else this.kick(a.x - a.face * 8, y, -a.face * 1.2); }
      if (b.name === 'toll') this.howl(a.x + a.face * 8, y - 84, 3, 'sea', 20);
      if (b.name === 'scream') { this.dust(a.x, y, 16); this.spray(a.x, y - 26, 40, ['#c4202b', '#ff5a3c', '#5b0a10'], 0, y); }
      if (b.name === 'knell') this.flares.add('crown', a.x + a.face * 46, y, 3, 'sea');
      if (a.who === 'mender') this.weaves(b.name, a, y); this.lone.react(b.name, a, y, w); this.clatter(b.name, a, y, w); this.smithy(b.name, a, y);
      if (b.name === 'fdie' || b.name === 'frise') this.spray(a.x, y - 8, 18, ['#a4d6d8', '#59858c', '#d6fbff'], 0, y);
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
  pieces(on: 'mill' | 'raft' | 'lift' | 'sedge' | 'causeway' | 'rails') { return this.frames[on as 'mill']; }
  /** The box of one picture, of somebody or of something under water. The sheet of the dark, and the shade around the picture. */
  box(who: string, pic: string) { return this.frames[who as Who][pic]; }
  get veil() { return this.shade2; }
  get rim() { return this.edge; }
  get coal() { return this.frames.stoker.heap; }
  /** What the sounds of the prison look like. */
  private clatter(name: string, a: Actor, y: number, w: World) {
    const ahead = (n: number) => a.x + a.face * n, stone = ['#8a93a3', '#5b6478', '#c4743a'];
    if (name === 'gslam') { const x = ahead(46); this.spray(x, y, 46, stone, 0, y); this.dust(x, y, 14); this.kick(x, y, 1.6); this.kick(x, y, -1.6); this.flares.add('land', x, y + 2, 4, this.dirt); this.flares.add('clash', x, y - 6, 3, 'iron'); this.hush = .5; }
    if (name === 'gwhip') { const back = w.beat(a) > 3; this.kick(ahead(back ? -70 : 80), y, back ? -a.face : a.face); this.spray(ahead(back ? -80 : 84), y - 6, 14, stone, back ? -a.face : a.face, y); }
    if (name === 'gstep' || name === 'gfall') this.dust(a.x, y, name === 'gfall' ? 22 : 8); if (name === 'gknees') { this.dust(a.x, y, 24); this.kick(a.x, y, 1.6); this.kick(a.x, y, -1.6); this.flares.add('land', a.x, y + 2, 3, this.dirt); }
    if (name === 'groar') this.howl(ahead(8), y - 88, 4, 'iron', 14);
    if (name === 'gheave') { this.spray(ahead(20), y - 10, 40, stone, 0, y); this.dust(a.x, y, 14); }
    if (name === 'gstruck' && a.move !== 'hurt') this.gore.burst('blood', ahead(14), y - 50, y, -a.face, 1);
    if (name === 'gkey') this.flares.add('glint', ahead(61), y - 60, 1, 'iron');
    if (name === 'jdoor') { this.flares.add('glint', ahead(13), y - 55, 2, 'iron'); for (const s of [-70, 70]) { this.dust(a.x + s, STREET.top + 4, 10); this.spray(a.x + s, STREET.top, 9, ['#8d7c58', '#5d5240', '#3c3730'], 0, STREET.top + 5); } }
    if (name === 'jkeys' && a.move === 'call') this.howl(ahead(16), y - 54, 1, 'iron', 10);
    if (name === 'tgrab') this.flares.add('dust', ahead(12), y, 1, this.dirt, -a.face as 1 | -1); if (name === 'hchain') this.flares.add('glint', ahead(42), y - 37, 1, 'cold');
    if (name === 'skid' && a.move === 'dragged') { this.kick(ahead(8), y, a.face); this.kick(ahead(-4), y, a.face * .6); }
  }
  /** Iron that has come down: it bursts, or the water swallows it. */
  private molten(x: number, y: number, cold: boolean) {
    this.spray(x, y - 4, 34, cold ? ['#d6fbff', '#7fa9b8', '#ffb340', '#dfe5f2'] : ['#fff0b4', '#ffb340', '#e2621e', '#a5321a'], 0, y); this.flares.add(cold ? 'crown' : 'melt', x, y + 1, 2, cold ? 'sea' : 'iron');
    if (cold) for (let i = 0; i < 5; i++) this.puff(x + (i - 2) * 9, y - 4, 34 + i * 4, 9, 'smoke', Math.random() * 40, (i - 2) * .3, -.7);
  }
  /** What the sounds of the foundry look like, and what he himself won there. */
  private smithy(name: string, a: Actor, y: number) {
    const ahead = (n: number) => a.x + a.face * n, hot = ['#fff0b4', '#ffb340', '#e2621e', '#a5321a'];
    if (name === 'vslam') { const x = ahead(52); this.spray(x, y - 4, 64, hot, 0, y); this.dust(x, y, 14); this.kick(x, y, 1.6); this.kick(x, y, -1.6); this.flares.add('land', x, y + 2, 4, this.dirt); this.flares.add('melt', x, y + 1, 3, 'iron'); this.flares.add('clash', x, y - 8, 3, 'iron'); this.hush = .5; }
    if (name === 'vsweep') { this.kick(ahead(50), y, a.face); }
    if (name === 'vstep') this.dust(a.x, y, 8); if (name === 'vkneel') { this.dust(a.x, y, 20); this.kick(a.x, y, 1.4); this.kick(a.x, y, -1.4); } if (name === 'vfall') { this.dust(a.x, y, 40); this.spray(a.x, y - 30, 60, ['#3c3a40', '#77716c', '#a9a29a', '#ffb340'], 0, y); this.flares.add('land', a.x, y + 2, 4, this.dirt); }
    if (name === 'vdip') this.spray(ahead(-20), y - 108, 18, hot, 0, y);
    if (name === 'vcatch') { this.flares.add('clash', ahead(32), y - 72, 3, 'iron'); this.hush = .6; } if (name === 'vpour') { this.spray(ahead(72), y - 8, 40, hot, a.face * 2, y); this.flares.add('melt', ahead(74), y + 1, 3, 'iron'); }
    if (name === 'vshout') this.howl(ahead(8), y - 96, 4, 'iron', 14);
    if (name === 'vcrack') this.spray(a.x, y - 66, 50, hot, 0, y); if (name === 'vthrow') this.kick(a.x, y, -a.face);
    if (name === 'lthrow') this.spray(ahead(42), y - 46, 18, hot, a.face, y);
    if (name === 'umould') { this.spray(a.x, y - 30, 34, [...hot, '#5a4436', '#3c2c26'], 0, y); this.dust(a.x, y, 12); } if (name === 'lrise') this.dust(a.x, y, 9);
    if (name === 'uslam') { const x = ahead(34); this.spray(x, y - 3, 40, hot, 0, y); this.dust(x, y, 10); this.kick(x, y, 1.2); this.kick(x, y, -1.2); this.flares.add('melt', x, y + 1, 2, 'iron'); this.hush = .35; } if (name === 'ustep') this.dust(a.x, y, 4);
    if (name === 'eglow') { this.flares.add('crush', ahead(28), y - 34, 3, 'iron'); this.spray(ahead(28), y - 34, 40, hot, a.face, y); }
    if (name === 'eburst') { this.spray(a.x, y - 6, 120, ['#d6fbff', '#7fa9b8', '#ffb340', '#8a93a3', '#5b6478'], 0, y); this.dust(a.x, y, 30); this.flares.add('crown', a.x, y + 2, 4, 'sea'); this.flares.add('melt', a.x, y + 1, 3, 'iron'); this.kick(a.x, y, 2); this.kick(a.x, y, -2); this.storm = 1; }
    if (name === 'ghands' || name === 'ggrab') this.spray(a.x, y, 26, ['#0b1720', '#1c3a48', '#2c5a6c'], 0, y);
  }
  /** What the sounds of the bridge look like, those that belong to nobody first. */
  private gale(name: string, x: number, w: World) {
    const violet = ['#ffffff', '#ddd0ff', '#9a82c8', '#5a4588'], dark = ['#2c2740', '#15121f', '#6a6480', '#8c81b2'];
    if (name === 'ybolt') { const f = w.storm.falls.find(q => Math.abs(q.x - x) < .01), y = STREET.top + (f?.z ?? 36); this.storm = 1; this.spray(x, y - 4, 60, violet, 0, y); this.kick(x, y, 1.5); this.kick(x, y, -1.5); this.flares.add('shock', x, y + 2, f?.all ? 4 : 3, 'storm'); this.hush = .3; return; }
    if (name === 'zrod') { this.flares.add('clash', x, STREET.top + w.hero.z - 30, 3, 'iron'); return; } if (name === 'xcatch') { this.flares.add('glint', x + w.hero.face * 20, STREET.top + w.hero.z - 36, 1, 'storm'); return; }
    const a = whose(name, x, w.actors); if (!a) return; const y = STREET.top + a.z, ahead = (n: number) => a.x + a.face * n;
    if (name === 'ywing') { for (let i = 0; i < 5; i++) { this.kick(ahead(30 + i * 34), y - 4 + i * 2, a.face * (2.2 - i * .2)); } this.spray(ahead(40), y - 40, 26, dark, a.face * 5, y); this.flares.add('howl', ahead(30), y - 44, 3, 'storm', a.face); }
    if (name === 'ycut') this.spray(ahead(48), y - 30, 14, dark, a.face * 2, y);
    if (name === 'yglide') { for (let i = 0; i < 4; i++) this.kick(ahead(i * 26), y, a.face * 1.6); this.spray(a.x, y - 4, 30, ['#c6b9e5', '#8c81ab', '#48415e'], a.face * 3, y); }
    if (name === 'yland') { this.spray(a.x, y, 60, [...violet, '#8a93a3'], 0, y); this.dust(a.x, y, 18); this.kick(a.x, y, 2); this.kick(a.x, y, -2); this.flares.add('shock', a.x, y + 2, 4, 'storm'); this.flares.add('land', a.x, y + 2, 4, this.dirt); this.hush = .5; }
    if (name === 'yleap') { this.kick(a.x, y, 1.6); this.kick(a.x, y, -1.6); this.spray(a.x, y - 20, 30, dark, 0, y); } if (name === 'ycry' && a.move === 'cry') { this.howl(ahead(6), y - 70, 4, 'storm', 14); this.storm = 1; }
    if (name === 'ycall' && a.who === 'veyra') this.flares.add('glint', ahead(10), y - 92, 2, 'storm'); if (name === 'yhurt' || name === 'yfall' || name === 'ydie') this.bleeds(a, -6, 44, name === 'yhurt' ? 16 : 40, dark); if (name === 'ykneel') { this.dust(a.x, y, 12); this.kick(a.x, y, 1); this.kick(a.x, y, -1); }
    if (name === 'khurt' || name === 'kdie' || name === 'kfall') this.bleeds(a, 0, 16, 14, dark); if (name === 'kfall') { this.dust(a.x, y, 9); this.kick(a.x, y, 1); this.kick(a.x, y, -1); } if (name === 'kshriek') this.flares.add('howl', ahead(12), y - a.y - 22, 1, 'storm', a.face);
    if (name === 'zplant') { this.flares.add('clash', ahead(21), y - 3, 2, 'iron'); this.spray(ahead(21), y, 22, ['#fff4cf', '#ffc65c', '#8a93a3'], 0, y); this.dust(ahead(21), y, 6); }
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
  /** The light of a lamp, on whatever stands near it. */
  warmth(x: number, y: number, r: number, a: number) { cast(this.g, 'warm', x, y, r, r, a); }
  /** A warm light that hangs in the air or in the water. */
  glimmer(x: number, y: number, r: number, a: number) { shed(this.g, 'warm', x, y, r, r, a); }
  /** And a cold one. */
  cold(x: number, y: number, r: number, a: number) { shed(this.g, 'cold', x, y, r, r, a); }
  /** A tall light standing on the ground at x, y. */
  shaft(x: number, y: number, wide: number, high: number, a: number, cold: boolean) { const c = this.g; c.save(); c.beginPath(); c.rect(x - wide, y - high * 1.1, wide * 2, high * 1.1 + 4); c.clip(); shed(c, cold ? 'cold' : 'warm', x, y, wide, high, a); c.restore(); }
  puff(x: number, y: number, life: number, size: number, tone: Tone, turn = 0, vx = 0, vy = 0) { this.marks.push({ x, y, age: 0, life, size, tone, turn: turn || Math.random() * 99, vx, vy }); }
  /** Dust thrown up by a boot: a few balls that roll away along the ground. `way` says where to and how hard. */
  kick(x: number, y: number, way: number) { this.flares.add('dust', x, y + 1, Math.abs(way) > 1.3 ? 2 : 1, this.dirt, way < 0 ? 1 : -1); }
  /** Somebody cries out, or something rings: it tears the wet and the dust out of the air around it, to all sides, and once more after `again` ticks. */
  howl(x: number, y: number, size: Size, tone: Tone, again = 0) { this.torn(x, y, size, tone); if (again) this.cries.push({ x, y, size: size > 1 ? size - 1 as Size : 1, tone, wait: again }); }
  private cries: { x: number; y: number; size: Size; tone: Tone; wait: number }[] = [];
  private torn(x: number, y: number, size: Size, tone: Tone) {
    const n = 14 + size * 9, of = TONES[tone], gusts = Array.from({ length: 4 + size }, () => [Math.random() * Math.PI * 2, .5 + Math.random() * .8]); for (let i = 0; i < n; i++) { // in gusts of its own strength each: all round and evenly it would be a drawn ring
      const [at, hard] = gusts[i % gusts.length], stray = Math.random() < .28, far = Math.random(), a = stray ? Math.random() * Math.PI * 2 : at + (Math.random() - .5) * .66, r = 3 + far * (10 + size * 6), fast = (2.2 + size * .8) * (stray ? .25 + Math.random() * .5 : hard * (.4 + far * .8));
      this.bits.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * .9, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast * .85, life: 9 + Math.random() * 14, age: 0, size: 1, color: of[1 + i % 3], fall: .05, floor: 999 });
    }
  }
  spray(x: number, y: number, n: number, col: string[], push: number, floor: number) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = .6 + Math.random() * 2.9; this.bits.push({ x, y, vx: Math.cos(a) * v + push * Math.random() * 1.6, vy: Math.sin(a) * v - 1.5, life: 22 + Math.random() * 26, age: 0, size: Math.random() < .3 ? 2 : 1, color: col[i % col.length], fall: .17, floor: floor + Math.random() * 6 - 2 }); }
  }
  /** Somebody cries out, and drops fly: out of the wound as long as one is open, and else from about their chest. */
  bleeds(a: Actor, side: number, up: number, n: number, col: string[]) { const p = this.welts.where(a); this.spray(p?.x ?? a.x + a.face * side, p?.y ?? STREET.top + a.z - a.y - up, n, col, p?.dir ?? -a.face, STREET.top + a.z); }
  /** The sword goes into something from above, so many times deeper, or out of it again (9): pierced.ts. The ground under it feels only the first time. */
  private stabbed(w: World, x: number, floor: number, n: number, who: Who) {
    this.pierced.stab(w, n, who); if (n) { this.hush = Math.max(this.hush, n === 9 ? .6 : .3); return; } this.hush = Math.max(this.hush, .8); if (w.raft) return; this.dust(x, floor, 14); this.flares.add('land', x, floor + 2, 3, this.dirt);
  }
  /** What lies on wet ground, thrown up in drops: all round, or to one side. */
  private drops(x: number, y: number, n: number, push: number) {
    const of = this.ink.tones.tide; for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - .5) * 8, y: y - 1, vx: (Math.random() - .5) * 2.4 + push * Math.random(), vy: -.4 - Math.random() * 1.7, life: 26, age: 0, size: 1, color: of[1 + i % 3], fall: .17, floor: y + Math.random() * 5 - 2 });
  }
  dust(x: number, y: number, n: number) {
    if (this.dirt === 'sea' || this.flares.wet?.(x, y)) { this.drops(x, y, n >> 1, 0); return; } // no dust flies up from wet planks either
    for (let i = 0; i < n; i++) this.bits.push({ x: x + (Math.random() - .5) * 26, y: y - 1, vx: (Math.random() - .5) * 2.6, vy: -.3 - Math.random() * 1.3, life: 14 + Math.random() * 14, age: 0, size: 1, color: this.earth()[1 + i % 3], fall: .09, floor: y + Math.random() * 3 });
  }

  /** While he screams: dust is pushed out over the ground in rings and embers are torn upward. */
  private fury(x: number, y: number, t: number) { if (t & 1) return; const out = (Math.random() - .5) * 70; this.bits.push({ x: x + out, y: y - Math.random() * 5, vx: out * .012, vy: -1.2 - Math.random() * 2.2, life: 20 + Math.random() * 20, age: 0, size: 1, color: ['#c4202b', '#ff5a3c', '#7c121d'][t % 3], fall: -.03, floor: 999 }); }

  /** One tick of everything that only exists to be looked at. */
  tick(w: World | null, tale: Panel | null = null, t = 0) {
    this.time++; this.flow.tick(); this.flow.tense = !!w && !w.scene && w.foes().some(f => Math.abs(f.x - w.hero.x) < 240); this.flow.above = !!w && ABOVE.test(w.hero.move); this.flow.ride = w?.mount.on ?? null; this.flow.great = w?.great ?? null; this.struck.tick(); this.stark.tick(); this.recall.tick(); if (this.words > 0) this.words--; this.paint.loud += ((this.words > 0 ? 1 : 0) - this.paint.loud) * .05; this.feats.tick(w); if (tale) this.paint.tick(tale, t); this.quake *= .86; this.kicks.tick(); this.flash *= .87; this.storm *= .9;
    const look = w ? this.look(w) : undefined, gap = look?.gap ? (x: number, y: number) => look.gap!(w!, x, y) : undefined, solid = w?.land && ((x: number, y: number) => w.land!.stone(x, STREET.top - y));
    this.cries = this.cries.filter(q => --q.wait > 0 || (this.torn(q.x, q.y, q.size, q.tone), false));
    this.bits = this.bits.filter(b => { b.x += b.vx; b.y += b.vy; b.vy += b.fall; b.vx *= .97; if (b.y > b.floor) { if (gap?.(b.x, b.floor)) b.floor = 9999; else { b.y = b.floor; b.vx *= .5; b.vy = 0; } } return ++b.age < b.life && !(solid?.(b.x, b.y) && b.y < b.floor - 3); });
    this.marks = this.marks.filter(m => { m.x += m.vx; m.y += m.vy; m.vx *= .9; return ++m.age < m.life; }); this.gore.strip = w?.land ? 5 : 99; this.gore.tick(w?.ruin ? (x, y) => this.crumble.bare(w, x, y - STREET.top) : w && look?.bare ? (x, y) => look.bare!(w, x, y) : undefined, !!w && (w.place === 'church' || inStorm(w)), gap); this.flares.tick(); if (w) { this.hud.tick(w); this.lights.tick(w); } this.hush *= .84; this.ringing = this.ringing.filter(r => ++r.age < TOLL.life); this.ghosts = this.ghosts.filter(g => ++g.age < HANGS);
    if (!w) return; const high = w.land ? this.look(w) as Spire : null, wet: Wet | null = onWater(w.place) || w.place === 'flooded' ? 'water' : w.raft || SLICK.has(w.place) ? 'film' : null; this.flares.wet = this.strokes.wet = high ? (x, y) => high.wet(w, x, y) ? 'water' : SLICK.has(w.place) ? 'film' : null : wet && (() => wet); this.strokes.splash = (x, z, face) => this.kick(x, STREET.top + z, face);
    { const h = w.hero, beat = this.time % 54; if (h.who === 'hero' && h.hp > 0 && wounded(h.hp, h.max) === 2 && !w.sunk && !w.rise && !w.scene && !w.great && !onWater(w.place)) for (let n = beat === 0 ? 4 : beat === 11 ? 2 : beat % 13 === 6 ? 1 : 0; n > 0; n--) this.gore.drip('blood', h.x + h.face * 4 + (Math.random() - .5) * 9, STREET.top + h.z - h.y - 20 - Math.random() * 12, STREET.top + h.z + Math.random() * 6 - 1); } // whoever is badly hurt leaves a trail, and with every beat of his heart there is more of it
    if (w.slow) this.flash *= .8; const won = this.won(w); if (won) { if (won[0] !== this.telling) { this.telling = won[0]; this.told = 0; } this.told++; }
    if (w.great && w.great.t < 26) for (let i = 0; i < 3; i++) { // drops lift off the ground and are drawn into the raised blade
      const a = Math.random() * Math.PI * 1.7 - .55, r = 60 + Math.random() * 110, h = w.hero, k = 20; this.bits.push({ x: h.x + h.face * 42 + Math.cos(a) * r, y: STREET.top + h.z - 74 - Math.sin(a) * r * .6, vx: -Math.cos(a) * r / k * 1.3, vy: Math.sin(a) * r * .6 / k, life: k, age: 0, size: i ? 1 : 2, color: ['#eaf6ff', '#8ea5c2', '#9fe3f0'][i], fall: 0, floor: 999 });
    }
    this.bars += ((w.scene ? 1 : 0) - this.bars) * .08; this.hpShown += (Math.max(0, w.hero.hp) - this.hpShown) * .09;
    if (w.boss) { this.flow.need(w.boss.who); this.bossShown += (Math.max(0, w.boss.hp / w.boss.max) - this.bossShown) * .07; } // some of them lie under water and are not looked at before they come out
    this.cam = w.cam; this.forty.tick(w.land ? w.land.high : 0); this.hum.tick(); this.jolts.tick(w); this.drift.tick(w); this.pierced.tick(w); this.welts.tick(w); this.swings.tick(w); this.spectres.tick(w); if (w.mill) this.stamps.tick(w); this.dusk.tick(w); this.levin.tick(w); this.brine.tick(w); this.night += ((w.mother.dark ? 1 : w.raft ? w.raft.dark : w.snare.dark) - this.night) * .06; this.storm = Math.max(this.storm, w.storm.lit / 30); this.heat2.tick(w); this.lone.tick(w); this.props.tick(w); this.wisps.tick(w); if (w.den) this.rooms.tick(); if (w.raft) this.boards.tick(w); if (w.lift) this.cradle.tick(w); this.pearls.tick(w); this.sedge.tick(w); this.stones.tick(w); this.doorway.tick(w); this.crumble.tick(w); if (w.night) this.burning.tick(w, w.night); if (w.sunk) this.silt.tick(w, w.sunk); if (w.rise) this.fathom.tick(w, w.rise); if (w.heel) this.casks.tick(w); this.look(w)?.tick?.(w);
    const h = w.hero; if (h.who === 'hero') this.strokes.tick(w, h, this.flow.pic(h, w.def(h)), w.def(h)); this.doubles(w); this.wraiths.tick(w, STREET.top); this.strays(w);
    if ((h.move === 'ride' || h.move === 'mount' || h.move === 'vault') && this.time % (h.move === 'mount' && w.beat(h) > 2 ? 1 : 3) === 0 && !h.freeze) this.ghosts.push({ who: 'hero', pic: this.with(w.now(h).pic, w.arm), x: h.x, y: STREET.top + h.z - h.y, face: h.face, age: 0 });
    if (cries(h, w) && !h.freeze) { this.fury(h.x, STREET.top + h.z, this.time); this.outcry.cry(h.x, STREET.top + h.z - 46, STREET.top + h.z); } this.outcry.tick(this.fling, w.place === 'church' ? this.wet() : [], STREET.top, w.cam);
    if (w.carry?.lost) { if (this.time % 12 === 0) this.bits.push({ x: w.cam + Math.random() * 760, y: -4 + Math.random() * 240, vx: -.2 - Math.random() * .25, vy: .1 + Math.random() * .16, life: 300, age: 0, size: 1, color: Math.random() < .3 ? '#8b9698' : '#596265', fall: 0, floor: 999 }); }
    else if (w.past) { if (this.time % 9 === 0) this.bits.push({ x: w.cam + Math.random() * (W + 80), y: 150 + Math.random() * 160, vx: -.1 - Math.random() * .16, vy: -.04 - Math.random() * .08, life: 300, age: 0, size: 1, color: ['#ffe2a0', '#ffc27a', '#e8a86a'][this.time % 3], fall: 0, floor: 999 }); } // dust and seeds, and the last sun in them
    else if (w.empty) { if (this.time % 9 === 0) this.bits.push({ x: w.cam + Math.random() * 760, y: -4 + Math.random() * 240, vx: -.35 - Math.random() * .4, vy: .1 + Math.random() * .2, life: 300, age: 0, size: 1, color: Math.random() < .3 ? '#8fb2bd' : '#45606f', fall: 0, floor: 999 }); } // the same ashes, but nothing glows in them any more
    else if (w.place === 'village') { if (this.time % 5 === 0) this.bits.push({ x: w.cam + Math.random() * 760, y: -4 + Math.random() * 220, vx: -.5 - Math.random() * .5, vy: .15 + Math.random() * .3, life: 260, age: 0, size: 1, color: Math.random() < .3 ? '#f08a3c' : '#8c4a40', fall: 0, floor: 999 }); }
    else if (w.sunk || w.rise) { /* what drifts there belongs to the water: silt.ts, fathom.ts */ }
    else if (w.place === 'wreck') { if (this.time % 11 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 26 + Math.random() * 30, vx: 0, vy: 1, life: 90, age: 0, size: 1, color: Math.random() < .5 ? '#7fa9b8' : '#4d6f80', fall: .16, floor: STREET.top + Math.random() * 80 }); if (this.time % 7 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 60 + Math.random() * 180, vx: .12, vy: -.05, life: 200, age: 0, size: 1, color: '#4a5a68', fall: 0, floor: 999 }); }
    else if (w.place === 'cells') { if (this.time % 9 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 4 + Math.random() * 60, vx: 0, vy: 1, life: 90, age: 0, size: 1, color: Math.random() < .5 ? '#7fa9b8' : '#4d6f80', fall: .16, floor: STREET.top + Math.random() * 80 }); }
    else if (w.place === 'foundry' || w.place === 'mill') { if (this.time % 3 === 0) this.bits.push({ x: w.cam + Math.random() * (W + 60), y: 236 - Math.random() * 6, vx: -.1 - Math.random() * .4, vy: -.35 - Math.random() * .9, life: 120 + Math.random() * 120, age: 0, size: Math.random() < .15 ? 2 : 1, color: ['#ffb04a', '#e2621e', '#8c3a1c'][this.time % 3], fall: -.001, floor: 999 }); }
    else if (w.place === 'crucible') { if (this.time % 2 === 0) this.bits.push({ x: w.cam + 540 + this.pan + (Math.random() - .5) * 70, y: 230 - Math.random() * 10, vx: (Math.random() - .5) * 1.6, vy: -.6 - Math.random() * 1.4, life: 80 + Math.random() * 110, age: 0, size: Math.random() < .2 ? 2 : 1, color: ['#ffd07a', '#ffb04a', '#e2621e', '#8c3a1c'][this.time % 4], fall: -.003, floor: 999 }); }
    else if (w.place === 'flooded') { if (this.time % 5 === 0) this.bits.push({ x: w.cam + Math.random() * W, y: 4 + Math.random() * 60, vx: 0, vy: 1, life: 90, age: 0, size: 1, color: Math.random() < .5 ? '#b4d8ff' : '#5d86a8', fall: .16, floor: STREET.top + Math.random() * 80 }); if (this.time % 3 === 0) for (const x of [60, 1024]) this.bits.push({ x: w.cam + this.pan + x + (Math.random() - .5) * 90, y: 232, vx: (Math.random() - .5) * 1.4, vy: -.6 - Math.random(), life: 40, age: 0, size: 1, color: '#cfe4f6', fall: .05, floor: 240 }); if (this.time % 700 === 350) this.storm = 1; }
    else if (inStorm(w)) { if (w.mood !== 'hope' && (this.time % 540 === 200 || this.time % 910 === 640)) this.storm = .8; }
    else if (onWater(w.place)) { if (this.time % 13 === 0) this.bits.push({ x: w.cam + Math.random() * (W + 80), y: 130 + Math.random() * 190, vx: -.12 - Math.random() * .15, vy: -.03, life: 240, age: 0, size: 1, color: w.place === 'sea' ? '#7f8fb0' : '#a88a9c', fall: 0, floor: 999 }); }
    else if (w.place === 'wheel') { if (this.time % 4 === 0) this.bits.push({ x: w.cam + 540 + this.pan + (Math.random() - .5) * 90, y: 232 - Math.random() * 34, vx: (Math.random() - .5) * .8, vy: -.5 - Math.random() * .9, life: 90 + Math.random() * 90, age: 0, size: 1, color: ['#ffb04a', '#e2621e', '#8c3a1c'][this.time % 3], fall: -.003, floor: 999 }); }
    else if (this.time % 610 === 300 && w.place !== 'frost') this.storm = 1;
  }

  private look(w: World) { return w.stretch ? this.looks[w.place as Name] : undefined; }
  /* ---------- one picture ---------- */
  draw(w: World) { this.drift.shown(w, () => this.paints(w)); }
  private paints(w: World) {
    this.land = w.land; const sky = this.sky = w.carry ? w.carry.lost ? 'lost' : 'dusk' : w.empty ? 'late' : w.place; if (Feats.hold(w.great) > .5) this.ink.comes('gone', c => c, c => c); else this.ink.comes(sky, (c, t) => tonesIn(c, sky, t), c => inLight(c, sky)); nets(w.cam); // where a great blow has taken the place away, its light is gone too
    this.reels.want([]); if (w.sunk) { this.under(w, w.sunk); return; } if (w.rise) { this.ascent(w, w.rise); return; } if (w.land) { this.tall(w, w.land); return; } const cut = this.struck.now; if (cut) { this.cut(w, cut); return; } if (this.stark.now >= 0) { this.lightning(w, this.stark.now); return; }
    if (this.calm) this.quake = 0; const c = this.g, q = this.quake, sx = (Math.random() - .5) * q, sy = (Math.random() - .5) * q * .8, cam = w.cam, line = HORIZON[w.place];
    c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.fillStyle = '#05070c'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(half(sx) + this.kicks.x, half(sy) + this.kicks.y);
    const far = w.den ? this.rooms.painting(w) : this.img[sky + '-far'], floor = w.den ? this.rooms.painting(w, true) : this.ground(sky), room = (w.ruin ? RUIN.wide : WIDTH[w.place]) - W;
    const pan = w.lift ? 0 : w.raft ? this.boards.pan(w) : w.turned ? half(-w.turned.behind(cam)) : w.wide > WIDTH.deep && w.keeper ? half(w.keeper.pan(cam)) : half(-cam / room * (1080 - W)), back = () => c.drawImage(far, pan, 0, 1080, line); this.pan = pan; if (w.ruin) this.crumble.far(w, pan, this.storm); else if (w.lift) this.cradle.wall(w); else back(); const look = this.look(w); if (w.heel) this.casks.far(w, pan); look?.far?.(w, pan); if (w.night) this.burning.far(pan);
    if (w.veyra && w.scene && w.scene.t < 9) { this.stark.of(sky + '-far', far as HTMLImageElement, 0); this.stark.of(sky + '-floor', floor, 0, true); }
    if (this.storm > .05 && !w.ruin && w.place !== 'rails') { c.globalCompositeOperation = 'lighter'; c.globalAlpha = this.storm * .5; back(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    this.shine.lit = w.den ? this.rooms.lamps(w) : null; this.shine.hung = w.raft ? this.boards.hung(w) : w.lift ? this.cradle.hung(w) : look?.hung?.(w) ?? []; this.shine.glitter(c, sky, 'far', x => x + pan, this.time);
    const water = onWater(w.place); if (water) { c.drawImage(floor, pan, line, 1080, H - line); this.brine.evening(w, line); this.shine.glitter(c, w.place, 'floor', x => x + pan, this.time); this.brine.water(w, line); } // it belongs to the horizon, so it moves with it
    else if (w.raft) this.boards.sea(w, line); else if (w.lift) this.cradle.deck(w); else if (w.ruin) this.crumble.street(w); else if (look?.street?.(w, line)) { /* it has its own */ } else for (const x of laid(cam)) c.drawImage(floor, half(x), line, LONG, H - line);
    if (!water && !w.ruin && !w.raft && !look?.street) for (const at of laid(cam)) this.shine.glitter(c, sky, 'floor', x => at + x, this.time + Math.round((at + cam) / LONG) * 400);
    if (w.heel) this.casks.deck.paint(w.heel, cam, floor); c.fillStyle = '#05070c'; c.fillRect(-10, H, W + 20, 12); if (w.raft) c.translate(0, half(this.boards.bob)); // everything that stands on the planks goes along with them
    const great = w.great, dusk = Feats.hold(great), him = w.hero;
    if (w.yard && dusk < .5) this.props.back(w); look?.behind?.(w); // a door belongs to its wall: the mist, the cold and the dark lie on both
    const smoky = SMOKY.has(sky); this.dirt = w.raft ? 'sea' : w.place !== 'village' && smoky ? 'soot' : 'smoke'; this.soil = water ? 'sea' : smoky ? 'soot' : 'stone'; this.silk = !!w.turned; if (!w.lift && w.place !== 'rails') this.mist(sky, cam, line - 26, smoky ? .55 : water || w.raft ? .45 : w.past ? .2 : .8, .3); if (w.child) this.brine.behind(w); this.lantern(w, cam);
    this.gore.lying(this.ink, cam); this.ink.flush(c); if (great) this.feats.back(w, great, line);
    if (w.mood === 'cold') { c.globalCompositeOperation = 'multiply'; c.fillStyle = CHILL; c.fillRect(-12, -12, W + 24, H + 24); c.globalCompositeOperation = 'source-over'; } // the place goes cold, never the two who stand in it
    const crawl = Math.max(this.spectres.dark, w.slow > 0 && !great ? Math.min(.5, w.slow / 24) : 0); if (this.hush > .03 && !great && !w.raft) { c.fillStyle = `rgba(6,6,16,${this.hush})`; c.fillRect(-12, -12, W + 24, H + 24); }
    look?.under?.(w); if (w.heel && dusk < .5) this.casks.under(w); this.ink.flush(c); if (w.mill) this.stamps.under(w); if (w.raft) this.boards.under(w, great ? 1 - dusk : 1, great ? 0 : Math.max(crawl, this.hush));
    for (const r of w.rings) { let k = this.waves.get(r); if (k === undefined) this.waves.set(r, k = Math.floor(Math.random() * 97)); const hot = w.place === 'crucible' || w.place === 'foundry' || !!w.mill, still = Math.max(.25, 1 - r.r / 420); if (hot) cast(c, 'fire', r.x - cam, STREET.top + r.z, r.r * 1.12, r.r * .36, .7 * still); this.ink.surge(r.x - cam, STREET.top + r.z, r.r, still, hot ? 'iron' : 'sea', k); } for (const r of w.peals) for (const o of [0, 26, 60]) if (r.r > o) this.ink.surge(r.x - cam, STREET.top + r.z, r.r - o, Math.max(.2, (1 - r.r / PEAL.reach) * (o ? .7 : 1.4))); this.marked(cam, true); this.outcry.ring(this.ink, cam, STREET.top, true); this.ink.flush(c);
    if (crawl && !w.raft) { c.fillStyle = `rgba(4,6,14,${crawl})`; c.fillRect(-12, -12, W + 24, H + 24); } // the place goes dark while time crawls, and only the two of them are left
    if (w.eve) this.post.home(w.eve); if (w.carry) { if (!w.carry.lost) this.post.home(w.carry, true); this.doorway.under(w); } if (w.lights.length) this.lights.under(w); this.seated(w, cam, dusk); if (water) this.brine.under(w); this.heat2.under(w); this.pearls.under(w); this.sedge.under(w); this.stones.under(w); this.lone.under(w); this.crumble.under(w); if (w.night) this.burning.under(w, w.night); if (!great || dusk < .5) this.dusk.under(w); this.iron.under(w); this.tolling(cam); if (dusk < .5) for (const a of w.everybody) if (!w.now(a).gone && !(w.raft && (a.who === 'angler' || w.raft.climbs.has(a.id))) && !(water && a === w.lad?.a) && !(a === him && (w.den?.back || this.props.dim(w) === 1)) && !(veiled(w, a) && this.night > .6 && !w.mother.seen)) { const low = this.brine.sunk(a, w); const bare = this.crumble.bare(w, a.x, a.z); if (low < 40 && !bare) this.mirrored(a, w, cam, low); if (!sunken(a) && !low && !bare && !w.carry?.inside(a)) this.shadow(a, cam, this.stair(a, w)); }
    if (!great) { for (const a of w.actors) if (a.y > 20 && a.hp > 0 && (a.move === 'tumble' || a.who === 'shrike' && a.move === 'rise')) this.lands(a.x - cam, STREET.top + a.z, 1 - Math.min(1, a.y / 230)); this.ink.flush(c); } // whoever comes from above is announced on the ground
    this.levin.under(w); this.glows(cam, true, w.hot > 0); for (const g of this.ghosts) { const s = this.skins.get(g.who, g.pic); if (s) tatter(this.ink, s, g.x - cam, g.y, g.face, g.age); } this.ink.flush(c); this.wraiths.draw(cam); this.ink.flush(c); this.spectres.behind(w);
    if (w.mill) this.stamps.begin(w); const taken = this.stamps.taken(w); if (w.night) this.burning.all(w, w.night); else for (const a of [...w.everybody].sort((a, b) => depth(a) - depth(b))) { if (w.mill) this.stamps.upto(w, depth(a)); if (w.yard && dusk < .5) this.props.upto(w, a.z); if (w.stand) this.sedge.upto(w, a.z); look?.upto?.(w, a.z); if (w.heel && dusk < .5) this.casks.upto(w, a.z); if (a.who === 'ram') this.stamps.rod(w, a); if (great && this.feats.figure(a, w, great)) continue; this.actor(a, w, cam, a === him ? taken : great?.kind === 'hand' && a.y > 12 ? dusk * .3 : dusk); } this.doorway.over(w); if (w.mill) this.stamps.upto(w, 999); if (w.stand) this.sedge.upto(w, 999); look?.upto?.(w, 999); if (w.heel && dusk < .5) this.casks.upto(w, 999); if (w.yard && dusk < .5) { this.props.upto(w, 999); this.props.front(w); this.wisps.front(w); } if (!great && !w.night && !w.past && !w.empty) this.through.over(w, cam);
    if (w.mender && w.mender.y > 0) this.rigged(w.mender, cam, this.shows(w.mender, w)); for (const b of w.bolts) this.harpoon(b, cam); this.iron.over(w); this.heat2.over(w); this.lone.over(w); this.crumble.over(w); if (w.heel && dusk < .5) this.casks.over(w); for (const n of w.snare.nets) this.net(n, cam); if (him.move === 'caught') this.meshed(him, w, cam); if (w.night) this.burning.over(w, w.night); if (/^(caught|gripped|dragged|seized)$/.test(him.move) || him.move === 'sink' && !w.turned && w.beat(him) > 0 && w.smith.grasp!.depth < .8) this.tap(him, cam); this.levin.over(w); this.dusk.over(w); if (!great || dusk < .5) { this.pearls.over(w); this.sedge.over(w); } if (water) this.brine.over(w); this.ink.flush(c); this.swings.paint(c, cam, STREET.top);
    this.shadowed(w, cam); if (this.feats.drawWaves(cam) || this.spectres.before(w)) this.actor(him, w, cam); this.spectres.over(w); if (great) this.feats.front(w, great); this.ink.flush(c); if (dusk < 1 || great?.kind !== 'line') this.glows(cam, false, w.hot > 0); this.outcry.ring(this.ink, cam, STREET.top, false); this.forty.over(this.ink, cam); this.hum.over(this.ink, cam); this.loose(cam); this.marked(cam, false); this.ink.flush(c); if (w.place === 'church') this.rain(cam); if (inStorm(w)) this.dusk.rain(w);
    look?.over?.(w); this.ink.flush(c); if (!w.lift && w.place !== 'rails') this.mist(sky, cam * 1.25, H - 36, smoky ? .4 : w.past ? .15 : w.raft ? .3 : .85, .5); if (!w.ruin && !w.turned) this.near(w.place, cam, great ? 1 - dusk : 1); if (w.den) this.rooms.over(w, great ? 1 - dusk : 1); if (w.raft) this.boards.over(w, great ? 1 - dusk : 1); if (w.lift) this.cradle.over(w, great ? 1 - dusk : 1); this.gloom(w, cam);
    c.restore(); this.hem(half(sx) + this.kicks.x, half(sy) + this.kicks.y); if (w.lens) this.closer(w.lens, cam);
    look?.light?.(w); this.light(w); if (w.den) this.rooms.shut(w); if (w.run) this.lights.over(w); this.lights.drawn(w); if (w.past) this.evening(w, w.past); else if (w.night) { const s = this.burning.signs(w, w.night); if (s) this.ask(w, s[0], !!s[1]); } else { this.hud.sees = a => (this.night < .5 || !!w.raft) && !veiled(w, a) && !hidden(a); c.save(); c.translate(half(sx) + this.kicks.x, half(sy) + this.kicks.y + (w.raft ? half(this.boards.bob) : 0)); this.hud.warn(w); c.restore(); if (w.turned?.asks && !w.scene) this.hud.over(w.turned.man ?? w.child!, w, { keys: ['right'], how: 'hold' }, w.turned.man ? 62 : 44); this.hud.takes(w.hero, w); this.unarmed = w.surf && !w.surf.taken || /^(shackled|tears)$/.test(w.hero.move) ? 1 : this.unarmed + ((w.waif.beyond || w.keeper?.free || w.turned?.part === 'man' || w.turned?.part === 'over' ? 1 : 0) - this.unarmed) * .06; this.hud.gauges(w, this.hpShown, this.bossShown, (1 - this.bars) * (1 - this.unarmed)); if (w.sevrin) this.heat2.marks(w, w.sevrin); } if (!w.run && !w.night && !w.past) { this.props.signs(w); const k = look?.signs?.(w); if (k) this.ask(w, k.keys, !!k.now, k.sign, k.how, k.part); else if (!w.yard?.at(w)) this.teach(w); }
    this.lids();
  }
  /** 1: his sword is gone for good. Nobody counts wounds any more. */ private unarmed = 0;
  /** In what he remembers he has no bars and no blade, only the keys he will need. */
  private evening(w: World, e: Past) { const v = w.eve, s = e.shows(w); if (w.hide) this.recall.lids(w.hide.shut); if (v?.girl && v.aims) gleam(this, v.girl, w, 'guard', v.aims / 2); if (s) this.ask(w, s.keys, !!s.now, v ? undefined : '', s.how, s.part); else this.props.signs(w); } // with the sticks a sign says what the key is for; later there is neither a blade nor a shield
  /** The same under water, where nobody stands on anything. */
  private under(w: World, s: Sunk) {
    if (this.calm) this.quake = 0; const c = this.g, q = this.quake; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.fillStyle = '#020a0d'; c.fillRect(0, 0, W, H); const ox = half((Math.random() - .5) * q) + this.kicks.x, oy = half((Math.random() - .5) * q * .8) + this.kicks.y; c.save(); c.translate(ox, oy + half(this.silt.low));
    this.silt.back(w, s); this.marked(w.cam, true); this.ink.flush(c); this.silt.swim(w, s); this.ink.flush(c); this.swings.paint(c, w.cam, STREET.top + 37); this.loose(w.cam); this.marked(w.cam, false); this.ink.flush(c); this.near(w.place, w.cam, 1); this.silt.front(w, s); c.restore(); this.hem(ox, oy);
    this.silt.faint(s); this.light(w); this.hud.gauges(w, this.hpShown, this.bossShown, 1 - this.bars); const n = this.silt.signs(w, s); if (n) this.ask(w, n[0], !!n[1], undefined, w.hero.move === 'held' ? 'mash' : undefined); this.lids();
  }
  /** And up again. There is only one direction, so the picture has no sides. */
  private ascent(w: World, r: Rise) {
    if (this.calm) this.quake = 0; const c = this.g, q = this.quake; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.fillStyle = '#020a0d'; c.fillRect(0, 0, W, H); const ox = half((Math.random() - .5) * q) + this.kicks.x, oy = half((Math.random() - .5) * q * .8) + this.kicks.y; c.save(); c.translate(ox, oy);
    this.fathom.back(w, r); this.marked(0, true); this.ink.flush(c); this.fathom.swim(w, r); this.ink.flush(c); this.swings.paint(c, 0, STREET.top + 37); this.loose(0); this.marked(0, false); this.ink.flush(c); this.fathom.front(w, r); c.restore(); this.hem(ox, oy);
    this.light(w); this.hud.gauges(w, this.hpShown, this.bossShown, r.shut < 0 ? 1 - this.bars : 0); const n = this.fathom.signs(w, r); if (n) this.ask(w, n[0], !!n[1], undefined, w.hero.move === 'held' ? 'mash' : undefined); this.lids();
  }
  /** A place with heights (land.ts): behind it the backdrop, and everything that belongs to the stone goes up and down with it. */
  private tall(w: World, l: Land) {
    if (this.calm) this.quake = 0; const c = this.g, q = this.quake, cam = w.cam, up = Math.round(l.high), great = w.great, look = this.look(w) as Spire, near = w.everybody.filter(a => great || Math.abs(a.x - cam - W / 2) < W / 2 + 90 && Math.abs(up - (a.at ?? 0) - a.y - 90) < H);
    c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.fillStyle = '#04060c'; c.fillRect(0, 0, W, H); c.save(); const ox = half((Math.random() - .5) * q) + this.kicks.x, oy = half((Math.random() - .5) * q * .8) + this.kicks.y; c.translate(ox, oy); this.pan = 0; this.dirt = 'smoke'; this.soil = 'stone'; this.silk = false; this.shine.lit = null; this.shine.hung = [];
    look.far(w); c.translate(0, up); this.ink.up = up; look.street(w); this.gore.lying(this.ink, cam); this.ink.flush(c); this.heat2.under(w);
    const crawl = Math.max(this.spectres.dark, w.slow > 0 && !great ? Math.min(.5, w.slow / 24) : 0); if (crawl) { c.fillStyle = `rgba(4,6,14,${crawl})`; c.fillRect(-12, -up - 12, W + 24, H + 24); }
    for (const r of w.rings) look.wave(r.x - cam, STREET.top + r.z, r.r, Math.max(.25, 1 - r.r / 420)); for (const r of w.peals) for (const o of [0, 26, 60]) if (r.r > o) look.wave(r.x - cam, STREET.top + r.z, r.r - o, Math.max(.2, (1 - r.r / PEAL.reach) * (o ? .7 : 1.4)));
    this.marked(cam, true); this.outcry.ring(this.ink, cam, STREET.top, true); this.ink.flush(c); this.tolling(cam); for (const a of near) if (!w.now(a).gone && !a.grip && a.y < 90 && !look.wet(w, a.x, STREET.top + a.z)) this.shadow(a, cam); this.levin.under(w); this.glows(cam, true, w.hot > 0);
    for (const g of this.ghosts) { c.globalAlpha = .38 * (1 - g.age / 13); this.sprite(g.who, g.pic, g.x - cam, g.y, g.face, '#8ea5c2'); } c.globalAlpha = 1; this.wraiths.draw(cam); this.spectres.behind(w);
    this.mint.draw(w, w.purse, this.time, true); this.ink.flush(c); near.sort((a, b) => (a === w.hero ? 1 : 0) - (b === w.hero ? 1 : 0)); if (great) this.painted(w, great, look, near, up); else for (const a of near) { if (a === w.hero) this.spectres.before(w); this.shine.own = look.lamps(a); this.actor(a, w, cam, look.dim(w, a)); } this.shine.own = null; if (!great) { this.shadowed(w, cam); this.spectres.over(w); }
    if (w.mender && w.mender.y > 0) this.rigged(w.mender, cam, this.shows(w.mender, w), -up); for (const n of w.snare.nets) this.net(n, cam); if (w.hero.move === 'caught' && !great) this.meshed(w.hero, w, cam);
    this.mint.draw(w, w.purse, this.time, false); for (const b of w.bolts) this.harpoon(b, cam); this.iron.over(w); this.heat2.over(w); this.levin.over(w); this.ink.flush(c); this.swings.paint(c, cam, STREET.top); this.glows(cam, false, w.hot > 0); this.outcry.ring(this.ink, cam, STREET.top, false); this.loose(cam); this.marked(cam, false); this.ink.flush(c);
    const open = Feats.hold(great) < .5; if (!great) this.sheen(w, look, near); if (open) look.over(w); if (open && w.yard) { this.props.front(w); this.wisps.front(w); } if (!great) this.forty.over(this.ink, cam); this.ink.flush(c); c.translate(0, -up); this.ink.up = 0; if (open) look.front(w); this.ink.flush(c); this.gloom(w, cam, up); c.restore(); this.hem(ox, oy); // the painting of a great blow has no walls
    look.light(w); this.light(w); if (this.bare) return; this.hud.up = up; this.hud.sees = () => true; c.save(); c.translate(ox, oy + up); this.hud.warn(w); c.restore(); this.hud.takes(w.hero, w); this.unarmed = w.surf && !w.surf.taken || /^(shackled|tears)$/.test(w.hero.move) ? 1 : this.unarmed * .94; this.hud.gauges(w, this.hpShown, this.bossShown, (1 - this.bars) * (1 - this.unarmed)); this.props.signs(w); const k = look.signs(w); if (k) this.ask(w, k.keys, !!k.now, undefined, k.how, k.part); else if (w.hero.move === 'caught' && !great) this.hud.over(w.hero, w, { keys: ['attack'], how: 'mash' }, w.snare.hung ? 78 : 66); else if (!w.yard?.at(w)) this.teach(w); this.hud.up = 0; this.lids();
  }
  /** Still water in a place with heights: everything over it is painted once more, upside down, and lies in the water row by row, never quite still. */
  private sheen(w: World, look: Spire, near: readonly Actor[]) {
    const p = look.pool(w); if (!p) return; const c = this.g, cam = w.cam, g = this.deep, up = this.ink.up; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; g.fillStyle = '#04060c'; g.fillRect(0, 0, W, p.high); this.g = g;
    g.setTransform(1, 0, 0, -1 / p.sky[0], 0, p.sky[1] / p.sky[0]); look.far(w); g.setTransform(1, 0, 0, -1, 0, p.y); look.street(w); this.spectres.behind(w); for (const a of near) { this.shine.own = look.lamps(a); this.actor(a, w, cam, look.dim(w, a)); } this.shine.own = null; this.spectres.before(w); this.spectres.over(w);
    for (const b of w.bolts) this.harpoon(b, cam); this.iron.over(w); this.levin.over(w); this.ink.flush(g); this.swings.paint(g, cam, STREET.top); this.glows(cam, false, w.hot > 0); this.loose(cam); this.ink.flush(g); this.g = c;
    const t = this.time, wide = p.x1 - p.x0; c.save(); c.beginPath(); for (const [a, b] of p.parts) c.rect(a, p.y, b - a, p.high); c.clip(); c.globalAlpha = p.thin ?? 1; for (let r = 0; r < p.high; r++) { const d = Math.round(Math.sin(t / 12 + r * .47) * (.35 + r * .035) + Math.sin(t / 27 - r * .16) * r * .03); c.drawImage(g.canvas, 0, r, W, 1, d, p.y + r, W, 1); if (d) c.drawImage(g.canvas, d > 0 ? 0 : W - 1, r, 1, 1, d > 0 ? 0 : W + d, p.y + r, Math.abs(d), 1); }
    for (const [n, a] of SINKS) { c.fillStyle = `rgba(${p.tone ?? '5,12,26'},${a * p.dark})`; c.fillRect(p.x0, p.y + n, wide, p.high); } c.restore();
  }
  private readonly deep = Object.assign(document.createElement('canvas'), { width: W, height: DEEP }).getContext('2d')!;
  /** A great blow in a place with heights: its painting lies over everything, and everybody stands in it as high as he stands in the picture. */
  private painted(w: World, f: Feat, look: Spire, near: readonly Actor[], up: number) {
    const c = this.g, cam = w.cam, dusk = Feats.hold(f), z = near.map(a => a.z); for (const a of near) a.z = up - (a.at ?? 0); c.translate(0, -up); this.ink.up = 0; this.feats.back(w, f, 214);
    for (const a of near) { if (dusk > .5 && a !== w.hero && f.of && !f.of.includes(a.id) || this.feats.figure(a, w, f)) continue; this.shine.own = look.lamps(a); this.actor(a, w, cam, a === w.hero ? 0 : f.kind === 'hand' && a.y > 12 ? dusk * .3 : dusk); }
    if (this.feats.drawWaves(cam)) this.actor(w.hero, w, cam); this.feats.front(w, f); this.ink.flush(c); near.forEach((a, i) => { a.z = z[i]; }); c.translate(0, up); this.ink.up = up;
  }
  /** Where a push has left nothing at the edge of the picture, the edge goes on. */
  private hem(ox: number, oy: number) {
    const c = this.g, all = c.canvas, x = Math.round(ox * FINE), y = Math.round(oy * FINE), w = all.width, h = all.height; if (!x && !y) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false;
    if (x > 0) c.drawImage(all, x, 0, FINE, h, 0, 0, x, h); if (x < 0) c.drawImage(all, w + x - FINE, 0, FINE, h, w + x, 0, -x, h); if (y > 0) c.drawImage(all, 0, y, w, FINE, 0, 0, w, y); if (y < 0) c.drawImage(all, 0, h + y - FINE, w, FINE, 0, h + y, w, -y); c.restore();
  }
  /** Twice as near: a quarter of the picture, every dot of it four wide. */
  private closer(l: Lens, cam: number) {
    const c = this.g, g = this.coarse.getContext('2d')!, [x, y] = corner(l, cam, STREET.top); g.imageSmoothingEnabled = false; g.drawImage(c.canvas, 0, 0, W, H); this.bars = 1;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.drawImage(this.coarse, x, y, PIECE.w, PIECE.h, 0, 0, W * FINE, H * FINE); c.restore();
  }
  /** The two black bars while a scene runs, and what a very hard blow makes of the picture. */
  private lids() {
    const c = this.g; if (this.bars > .01) { const b = 34 * this.bars; c.fillStyle = '#000'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b + 1); }
  }
  /** One picture with its feet at x, y, as it is or painted over in one colour. */
  sprite(who: Who, pic: string, x: number, y: number, face: number, over = '', c = this.g) {
    const f = this.frames[who][pic]; if (!f) return; const im = over ? this.shine.over(who, pic, over) : null, [w, h] = [f[2] / FINE, f[3] / FINE];
    c.save(); c.translate(half(x), half(y)); if (this.flipped(who, face)) c.scale(-1, 1); if (im) c.drawImage(im, -f[4] / FINE, -f[5] / FINE, w, h); else c.drawImage(this.leaf(who, f), f[0], f[1], f[2], f[3], -f[4] / FINE, -f[5] / FINE, w, h); c.restore();
  }
  /** The same, as it stands in its place: outlined, in the colour of the air and lit from where the lights hang. */
  standing(a: Actor, pic: string, x: number, y: number, place: Sky, seen: number, as: string = a.who) {
    const f = this.frames[a.who][pic]; if (!f) return; const c = this.g, flip = this.flipped(a.who, a.face), lit = this.shine.lights(place, x, this.pan, this.time, seen), im = this.shine.dressed(as, pic, place, flip ? lit.map(l => ({ ...l, side: -l.side as -1 | 0 | 1 })) : lit); if (!im) return;
    c.save(); c.translate(half(x), half(y)); if (flip) c.scale(-1, 1); c.drawImage(im, -(f[4] + 1) / FINE, -(f[5] + 1) / FINE, im.width / FINE, im.height / FINE); c.restore();
  }
  /** Something that lies or stands in the street, in the light of the place. */
  /** What is painted but has to be drawn in front of everybody takes on the cold of its place like the wall it belongs to. */
  private readonly cooled = new Map<HTMLImageElement, HTMLCanvasElement>();
  chill(w: World, im: HTMLImageElement): HTMLImageElement | HTMLCanvasElement {
    if (w.mood !== 'cold') return im; let m = this.cooled.get(im); if (m) return m; this.cooled.set(im, m = document.createElement('canvas')); m.width = im.width; m.height = im.height; const g = m.getContext('2d')!;
    g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = CHILL; g.fillRect(0, 0, m.width, m.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0); return m;
  }
  thing(name: string, x: number, face = 1) { const lit = this.shine.lights(this.sky, x, this.pan, this.time, 1); return this.shine.dressed('props', name, this.sky, face < 0 ? lit.map(l => ({ ...l, side: -l.side as -1 | 0 | 1 })) : lit); }
  /** He is drawn looking to the right, everybody else to the left. */
  flipped(who: Who, face: number) { return (who === 'hero' || who === 'diver' || who === 'pair' || who === 'dad' || who === 'girl' || who === 'boy' || who === 'echo' || who === 'twin' || who === 'angler' || who === 'listener' || who === 'collector' || who === 'mower' || who === 'searcher' || who === 'man' || who === 'crowned') !== face > 0; }
  private readonly grounds = new Map<Sky, HTMLCanvasElement>(); /** No two waves look alike. */ private readonly waves = new WeakMap<object, number>();
  /** The ground of a place, darker than it was painted where fights are hard to see on it: whoever stands there has to stand out. */
  ground(sky: Sky): HTMLCanvasElement | HTMLImageElement {
    const im = this.img[sky + '-floor'], dark = DARKER[sky]; if (!dark) return im; let m = this.grounds.get(sky); if (m) return m; m = document.createElement('canvas'); m.width = im.width; m.height = im.height; const g = m.getContext('2d')!; g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply';
    for (let y = 0; y < m.height; y++) { const k = 1 - (1 - dark) * Math.min(1, y / 34), v = Math.round(255 * k); g.fillStyle = `rgb(${v},${v},${Math.min(255, v + 5)})`; g.fillRect(0, y, m.width, 1); } this.grounds.set(sky, m); return m;
  }
  /** The picture of this moment: what he does, or the blow he has just taken. */
  shows(a: Actor, w: World) { const pic = this.flow.pic(a, w.def(a)); if (a === w.hero && a.who === 'hero') { const own = w.stretch?.unarmed ? this.empty(pic) : this.with(pic, w.arm); if (own !== pic) return own; } return this.pierced.shows(a, w) ?? (w.heel ? this.casks.braced(a, w) : null) ?? this.jolts.pic(a, this.flow.bends) ?? pic; }
  /** The same drawing with what he holds just now in his hand: the anchor, or the two short blades. Where there is none, the one with the sword. */
  with(pic: string, arm: string | null) { const own = pic + (arm === 'anchor' ? '~' : arm === 'shard' ? '^' : ''); return this.frames.hero[own] ? own : pic; }
  /** And with nothing in it. Between two drawings the nearer one. */
  empty(pic: string) { const own = pic + '_', near = nearest(pic) + '_'; return this.frames.hero[own] ? own : this.frames.hero[near] ? near : pic; }
  turned(a: Actor) { return this.flipped(a.who, a.face); }
  /** Whoever hides on purpose, or in the dark. */
  unseen(w: World, a: Actor) { return hidden(a) || veiled(w, a) || !!w.raft?.climbs.has(a.id) || a.who === 'angler' || a.who === 'ram' && !!w.stretch; }
  /** The line around somebody, over whatever hides him. */
  lined(a: Actor, pic: string, x: number, y: number, color: string) {
    const f = this.frames[a.who][pic], im = this.shine.ring(a.who, pic, color); if (!f || !im) return; const c = this.g; c.save(); c.translate(half(x), half(y)); if (this.turned(a)) c.scale(-1, 1); c.drawImage(im, -(f[4] + 1) / FINE, -(f[5] + 1) / FINE, im.width / FINE, im.height / FINE); c.restore();
  }
  /** Where the painting of the place starts on the screen: its lights hang there. */
  pan = 0;
  /** Whose light and air it is that everybody in the street stands in. */
  private sky: Sky = 'village';
  /** How far behind the street somebody stands: on the step in front of his door. */
  private stair(a: Actor, w: World) { const m = w.carry; return m ? a === m.wife ? m.sill : m.up : w.eve && a !== w.eve.wife ? w.eve.up : 0; }
  private mirrored(a: Actor, w: World, cam: number, low = 0) { const lost = w.turned ? w.warm : a === w.hero ? Math.max(this.props.dim(w), w.waif.once?.warm ?? Math.min(1, this.stair(a, w) / 20)) : Math.min(1, this.stair(a, w) / 20); if (lost >= 1) return;
    const s = w.stretch, much = s?.sheen?.(a.x, a.z); let far = 15; if (much !== undefined) { if (!much) return; far = 1; while (far < 15 && s!.sheen!(a.x, a.z + far * 3)) far++; } // the picture ends where the ice does
    this.g.globalAlpha = 1 - lost; this.shine.mirror(this.g, this.sky, w.turned && a === w.hero ? 'heir' : a.who, this.shows(a, w), half(a.x - cam + this.jolts.x(a)), half(STREET.top + a.z), Math.max(a.y, low * .8), this.flipped(a.who, a.face), this.time, far, much); this.g.globalAlpha = 1; }
  /** Somebody who is only down there: he stands in the water with his feet at y, and nobody stands on them. */
  below(who: Who, pic: string, x: number, y: number, up: number, face: number, seen: number) { this.g.globalAlpha = seen; this.shine.mirror(this.g, 'deep', who, pic, half(x), half(y), up, this.flipped(who, face), this.time, 24, .96, .2, '#ffdf9c'); this.g.globalAlpha = 1; }
  /** One figure on any sheet, with its feet at x, y, and the light that this drawing of him has. */
  figure(c: CanvasRenderingContext2D, who: Who, pic: string, x: number, y: number, face: 1 | -1 = 1, made?: readonly string[]) {
    this.sprite(who, pic, x, y, face, '', c); const f = who === 'hero' && shines(pic) ? this.frames.glow[pic] : null, im = f && this.lit(pic, f, 'stone', false, made ?? ASH); if (!f || !im) return;
    c.save(); c.translate(x, y); c.scale(face, 1); c.drawImage(im, -f[4], .5 - f[5], f[2], f[3]); c.restore();
  }
  actor(a: Actor, w: World, cam: number, dusk = 0) {
    if (a.who === 'ram' && w.stretch) return; const on = a === w.hero ? this.pierced.rides(w) : null; if (on) { this.pierced.rider(w, on, cam, dusk); return; } this.stood(a, w, cam, dusk); this.pierced.over(a, w, cam);
  }
  private stood(a: Actor, w: World, cam: number, dusk: number) {
    if (w.raft && this.boards.takes(w, a, dusk)) return; if (w.carry) { this.doorway.figure(w, w.carry, a, cam); return; }
    if (a === w.lad?.a && onWater(w.place)) { this.brine.skiff(w, a); return; }
    if (a.who === 'hero' && w.ruin?.down) { const c = this.g; c.save(); c.beginPath(); c.rect(-10, -10, W + 20, this.crumble.sill(w) + 10); c.clip(); this.body(a, w, cam, dusk, 0); c.restore(); return; }
    if (w.den?.back && a === w.hero) { const c = this.g, d = w.den; c.save(); if (d.low > 0) { c.beginPath(); c.rect(-10, -10, W + 20, HOLE.edge + 10); c.clip(); } this.body(a, w, cam, dusk, d.low - d.back); c.restore(); return; }
    const step = this.stair(a, w); if (step) { this.body(a, w, cam, dusk, -Math.max(0, step - (a === w.hero ? this.props.into(w) : 0))); return; }
    if (a === w.hero && a.move === 'sink' && this.shows(a, w).startsWith('Sm')) this.body({ ...a, move: 'gone', step: 0, t: 0 }, w, cam, dusk, 0); // what he has let go of doesn't go down with him
    const low = this.brine.sunk(a, w); if (low > 0) { const c = this.g, y = STREET.top + a.z; c.save(); c.beginPath(); c.rect(a.x - cam - 90, y - 130, 180, 130); c.clip(); this.body(a, w, cam, dusk, low); c.restore(); } else this.body(a, w, cam, dusk, a.move === 'eddy' && balled(w.now(a).pic) ? -TUCKS : 0);
  }
  /** The light of his blows, in front of everybody, or the dust from under his boots, behind them. `over`: as one flat shape. */
  private glows(cam: number, low: boolean, hot: boolean, over = '') {
    const c = this.g, put = (g: Glow, of: Strokes) => {
      const pic = g.of.l[g.i], f = this.frames.glow[pic]; if (!f || g.t < 0 || low && this.flares.wet?.(g.x, STREET.top + g.z)) return; const im = over ? this.shine.over('glow', pic, over) : this.lit(pic, f, this.soil, hot && of === this.strokes, of === this.dim ? SHADES : of !== this.strokes ? WATER : g.flash ? COLD : this.silk ? SILK : hot ? undefined : ASH); if (!im) return;
      const held = !!this.land && air(c, this.land, cam, STREET.top, g.x, g.y - g.z, -g.z, pic, Math.max(104, f[4], f[2] - f[4]) + 2, Math.max(118, f[5])); c.save(); c.translate(half(g.x - cam), half(STREET.top + g.z - g.y)); if (g.face < 0) c.scale(-1, 1); const blade = g !== of.own && g.of.own, part = (u: number, v: number, w: number, h: number) => { if (w > 0 && h > 0) c.drawImage(im, u, v, w, h, u - f[4], v + .5 - f[5], w, h); };
      if (blade) { const v = Math.max(0, Math.min(f[3], f[5] - blade[1])), u = Math.max(0, Math.min(f[2], f[4] + blade[0])); part(0, 0, f[2], v); part(u, v, f[2] - u, f[3] - v); } else part(0, 0, f[2], f[3]); c.restore(); if (held) c.restore();
    };
    for (const s of [...this.others.values(), this.dim, this.strokes]) { for (const g of s.loose) if (!!g.of.rises === low) put(g, s); if (!low && s.own && !(s === this.strokes && this.spectres.rings)) put(s.own, s); }
  }
  /** The light of his doubles goes on for a moment after they have gone under. */
  private doubles(w: World) {
    const here = w.actors.filter(a => a.who === 'echo' || a.who === 'twin'); for (const [id, s] of this.others) if (!here.some(a => a.id === id) && !s.outlives()) this.others.delete(id);
    for (const a of here) { let s = this.others.get(a.id); if (!s) this.others.set(a.id, s = new Strokes()); s.tick(w, a, this.flow.pic(a, w.def(a)), w.def(a)); }
  }
  /** His shadow (given.ts): it gathers out of the air behind whoever he has struck, strikes with a light of its own, and is gone again. */
  private pose(w: World, s: Shade) { const l = MOVES.hero[s.move].steps; return this.with(l[Math.min(s.step, l.length - 1)].pic, w.arm); }
  private strays(w: World) {
    const s = w.given.shade; if (!s) { if (this.twin) { const q = this.twin; this.wraiths.leave('hero', this.pose(w, q), q.x, STREET.top + q.z - q.y, q.face, SHADE, 14); this.twin = null; } this.dim.outlives(); return; }
    this.twin = { ...s }; if (s.wait > 0) return; this.dim.tick(w, { ...w.hero, move: s.move, step: s.step, t: s.t, x: s.x, y: s.y, z: s.z, face: s.face, freeze: 0 }, MOVES.hero[s.move].steps[s.step].pic, MOVES.hero[s.move]);
  }
  private shadowed(w: World, cam: number) { const s = w.given.shade; if (s) this.wraiths.shadow(this.pose(w, s), s.x - cam, STREET.top + s.z - s.y, s.face, Math.min(1, (GHOST.after - Math.max(0, s.wait)) / GHOST.forms)); }
  /** While it is set everybody is nothing but a shape in one colour. */
  private only: Cut | null = null;
  /** The moment of a very hard blow (struck.ts). */
  private cut(w: World, cut: Cut) {
    const c = this.g, cam = w.cam, hit = w.everybody.filter(a => a.freeze > 0 && a.flash > 0 && !w.now(a).gone).sort((a, b) => (a === w.hero ? 1 : 0) - (b === w.hero ? 1 : 0))[0]; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.fillStyle = cut.air; c.fillRect(0, 0, W, H); c.save(); c.translate(this.kicks.x, this.kicks.y + (w.raft ? half(this.boards.bob) : 0));
    this.only = cut; for (const a of [...w.everybody].sort((a, b) => depth(a) - depth(b))) if (!veiled(w, a) && !hidden(a)) this.actor(a, w, cam); this.only = null; c.globalAlpha = 1;
    this.ink.flush(c); this.swings.paint(c, cam, STREET.top); this.glows(cam, false, false, cut.line); if (hit) this.struck.through(c, hit.x - cam, STREET.top + hit.z - hit.y - 34, cut); c.restore(); if (w.lens) this.closer(w.lens, cam);
    if (!w.run && !w.night && !w.past) this.hud.gauges(w, this.hpShown, this.bossShown, (1 - this.bars) * (1 - this.unarmed)); this.lids();
  }
  /** It has struck beside them (stark.ts): the place in two, three, four colours, and whoever stands in it. */
  private lightning(w: World, n: number) {
    const c = this.g, cam = w.cam, line = HORIZON[w.place], pan = half(-cam / (WIDTH[w.place] - W) * (1080 - W)); c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; const now = w.den ? this.rooms.now(w) : ''; c.drawImage(this.stark.of(this.sky + '-far' + now, now ? this.rooms.painting(w) : this.img[this.sky + '-far'], n), pan, 0, 1080, line);
    const floor = this.stark.of(this.sky + '-floor' + now, now ? this.rooms.painting(w, true) : this.ground(this.sky), n, true); for (const x of laid(cam)) c.drawImage(floor, half(x), line, LONG, H - line);
    this.only = n < 2 ? { air: INK, him: INK, them: INK, line: INK, rim: '#e9e6ff' } : null; for (const a of [...w.everybody].sort((a, b) => depth(a) - depth(b))) if (!veiled(w, a) && !hidden(a)) this.actor(a, w, cam); this.only = null; c.globalAlpha = 1; if (w.lens) this.closer(w.lens, cam); this.lids();
  }
  body(a: Actor, w: World, cam: number, dusk: number, down: number) { const low = down + (w.great ? 0 : this.look(w)?.dips?.(w, a) ?? 0); // the painting of a great blow has no walls that could hide any of him
    const held = !!w.land && !w.great && !a.grip && air(this.g, w.land, cam, STREET.top, a.x, a.at! + a.y, a.at!, '', ...ARMS[a.who === 'hero' || isSmall(a.who) ? 'small' : 'large']); const lean = !w.great ? this.look(w)?.leans?.(w, a) ?? 0 : 0; if (Math.abs(lean) < .03) this.bodily(a, w, cam, dusk, low); else this.floats(a, w, cam, dusk, low, lean); if (held) this.g.restore();
  }
  /** Beside the picture somebody is painted as they are drawn, and what comes of it when they lie in the water. */
  private readonly aside = [2, 1].map(k => { const m = document.createElement('canvas'); m.width = m.height = LAIN * 2 * k; const g = m.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingEnabled = false; return g; });
  /** Whoever swims: every dot of them is turned by itself around their middle, so that none of them gets another size. */
  private floats(a: Actor, w: World, cam: number, dusk: number, low: number, lean: number) {
    const c = this.g, [g, to] = this.aside, x = half(a.x - cam), y = half(STREET.top + a.z - a.y + low) - 28, n = LAIN * 2; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n * FINE, n * FINE); g.setTransform(FINE, 0, 0, FINE, (LAIN - x) * FINE, (LAIN - y) * FINE);
    this.g = g; this.bodily(a, w, cam, dusk, low); this.g = c; const from = new Uint32Array(g.getImageData(0, 0, n * FINE, n * FINE).data.buffer), d = to.createImageData(n, n), p = new Uint32Array(d.data.buffer), k = lean * a.face, cos = Math.cos(k), sin = Math.sin(k);
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const i = u - LAIN + .5, j = v - LAIN + .5, s = Math.floor(i * cos - j * sin + LAIN), t = Math.floor(i * sin + j * cos + LAIN); if (s >= 0 && t >= 0 && s < n && t < n) p[v * n + u] = from[(t * FINE + 1) * n * FINE + s * FINE + 1]; }
    to.putImageData(d, 0, 0); c.drawImage(to.canvas, x - LAIN, y - LAIN, n, n);
  }
  private bodily(a: Actor, w: World, cam: number, dusk: number, low: number) {
    const s = w.now(a), pic = this.shows(a, w), c = this.g; if (s.gone) return; const [rx, ry] = rattles(a); let x = a.x - cam + this.jolts.x(a) + rx, y = STREET.top + a.z - a.y + low + ry;
    if (cries(a, w)) x += this.time >> 1 & 1;
    if (a.daze > 0 && a.y <= 0) x += (a.daze >> 1) % 2 ? 1 : -1;
    if (isSmall(a.who) && a.move === 'dying' && a.step === MOVES[a.who].dying.steps.length - 1) { c.globalAlpha = 1 - a.t / s.ticks; y += a.t * .06; }
    const his = a.who === 'hero', gone = a === w.hero ? this.props.dim(w) : 0; if (gone) { y -= Math.round(this.props.into(w)); dusk = Math.max(dusk, gone * 1.4); if (gone > .7) c.globalAlpha = (1 - gone) / .3; }
    const ends = isSmall(a.who) && a.move === 'dying' ? (a.step + a.t / s.ticks) / MOVES[a.who].dying.steps.length : 0;
    if (this.only) { if (this.only.rim) this.lined(a, pic, x, y, this.only.rim); this.sprite(a.who, pic, x, y, a.face, his ? this.only.him : this.only.them); return; }
    this.standing(a, pic, x, y, this.sky, ends ? 0 : 1 - Math.min(1, dusk), (his && w.turned ? 'heir' : his && w.hot > 0 ? 'blaze' : a.who === 'man' ? 'man~' + Math.round(w.turned!.sunk * SOAKED) : w.turned && a.who === 'child' ? 'child*' : a.grim ? a.who + '!' : a.who) + (his && a === w.hero && wounded(a.hp, a.max) ? '~' + wounded(a.hp, a.max) : '')); this.lone.skin(a, w, x, y, pic); if (a.who === 'ram') this.stamps.glow(w, a, x, y);
    if (ends) { const was = c.globalAlpha; c.globalAlpha = was * Math.round(Math.min(.78, .2 + ends * 1.1) * 8) / 8; this.sprite(a.who, pic, x, y, a.face, '#07080f'); c.globalAlpha = was; } // whoever rises out of the water glows, whoever falls back into it goes out
    if (dusk > 0) { c.globalAlpha = Math.min(1, dusk * .62) * (gone > .7 ? (1 - gone) / .3 : 1); this.sprite(a.who, pic, x, y, a.face, gone && WARM.has(this.sky) ? '#170d07' : this.sky === 'delve' ? '#05060a' : '#0a1424'); c.globalAlpha = 1; }
    // a blow turns him white and then red; what it does to all the others is in welts.ts
    if (his && a.flash > 0 && (a.move !== 'dying' || a.freeze > 0)) { const white = a.flash > 3; if (!white) c.globalAlpha = .5; this.sprite(a.who, pic, x, y, a.face, white ? '#ffffff' : '#d01c34'); }
    c.globalAlpha = 1; if (!his) { this.welts.light(a, pic, half(x), half(y)); this.welts.over(a, w, half(x), half(y)); }
  }
  /** The bell he won, as large as a house, hanging over the place where his blade went in. It swings once and turns back into water. */
  private tolling(cam: number) {
    const c = this.g; for (const r of this.ringing) {
      const k = r.age / TOLL.life, from = Math.max(0, (k - .3) / .7), im = this.bells[Math.min(TOLL.stages - 1, Math.floor(from * TOLL.stages))], turn = Math.round(Math.sin(r.age / 6.5) * (1 - k) * 9) / 40 * r.face, down = r.age < 5 ? (5 - r.age) * 14 : 0;
      c.save(); c.translate(half(r.x - cam), half(r.y - 158 - down)); c.rotate(turn); if (r.age < 3) c.globalCompositeOperation = 'lighter'; c.drawImage(im, -im.width / FINE / 2, 0, im.width / FINE, im.height / FINE); c.restore();
      if (r.age % 3 === 0 && k > .25) for (let i = 0; i < 4; i++) this.bits.push({ x: r.x + (Math.random() - .5) * 130, y: r.y - 20 - Math.random() * 110, vx: 0, vy: .5, life: 40, age: 0, size: Math.random() < .4 ? 2 : 1, color: ['#b6fff6', '#85cac8', '#4c7680'][i % 3], fall: .16, floor: r.y + Math.random() * 10 });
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
    if (b.state === 'out' || b.state === 'home') for (const [o, long, c] of [[-1, 26, '#cfeaff'], [2, 18, '#87add5']] as const) for (let k = 0; k < long; k++) if (grain(k * .4, b.t * 3.1 + o) > k / long * .8) i.dot(x - dir * (36 + k), y + o, i.color(c));
  }
  /** What the net-mender's sounds look like. */
  private weaves(name: string, a: Actor, y: number) {
    if (name === 'msweep') { this.spray(a.x + a.face * 58, y, 18, ['#7fa9b8', '#4d6f80', '#d6fbff'], a.face, y); this.kick(a.x + a.face * 58, y, a.face); }
    if (name === 'mfall') { this.spray(a.x, y, 40, ['#7fa9b8', '#6b5a44', '#d6fbff'], 0, y); this.dust(a.x, y, 12); this.kick(a.x, y, 1.4); this.kick(a.x, y, -1.4); this.flares.add('land', a.x, y + 2, 3, this.dirt); this.flares.add('crown', a.x, y + 1, 2, 'sea'); this.hush = .4; }
    if (name === 'mpull' && a.move === 'huddle') this.howl(a.x, y - 22, 1, 'sea', 12); // the only one of the three who goes on sewing
    if (name === 'mwail') this.howl(a.x, y - 74, 3, 'sea', 14);
    if (name === 'mhurt') this.bleeds(a, 0, 46, 24, ['#3c7263', '#255048', '#a9bbd3']);
  }
  /** A casting net: knotted meshes run from the knot to a rim with beads on it, the same ones that hang on her cloak. `at` says where a point of it is, `a` round the rim and `u` from the knot to the rim, and whether that is its near side. `rots`: so much of it has come undone. */
  private web(at: (a: number, u: number) => readonly [x: number, y: number, near: boolean], rots = 0) {
    const i = this.ink, n = 11, rows = [0, .34, .6, .82, 1], end = rows.length - 1, p = (j: number, k: number) => at((k + j / 2) / n * Math.PI * 2, rows[j]);
    const rope = (a: ReturnType<typeof at>, b: ReturnType<typeof at>, c: string, id: number) => { if (rots && grain(id * 1.7, 3.1) < rots) return; i.line(a[0], a[1] + 1, b[0], b[1] + 1, i.color('#0d0f14')); i.line(a[0], a[1], b[0], b[1], i.color(c)); };
    for (const near of [false, true]) {
      for (let j = 1; j <= end; j++) for (let k = 0; k < n; k++) { const q = p(j, k); if (q[2] !== near) continue; rope(p(j - 1, k), q, near ? '#8fa5ad' : '#465866', j * 40 + k); if (j > 1) rope(p(j - 1, k + 1), q, near ? '#71889a' : '#384855', j * 40 + k + 20); }
      for (let k = 0; k < n; k++) {
        const q = p(end, k); if (q[2] !== near) continue; rope(q, p(end, k + 1), near ? '#dfe8e6' : '#71889a', 300 + k); if (rots && grain(k * 2.3, 7.7) < rots) continue; const [x, y] = [Math.round(q[0]), Math.round(q[1])], c = k % 2 ? ['#f3ead0', '#c9b98d'] : ['#d6fbff', '#6fb3bc'];
        for (let u = -1; u < 3; u++) for (let v = -1; v < 3; v++) i.dot(x + u, y + v, i.color(u < 0 || v < 0 || u > 1 || v > 1 ? '#0d0f14' : c[u || v ? 1 : 0]));
      }
    }
  }
  /** It leaves her hand as a twist of rope, opens on its way and comes mouth first, with the beads ahead and the knot trailing after. */
  private net(n: Net, cam: number) {
    const x = n.x - cam, y = STREET.top + n.z - n.y; if (n.state === 'floor') { this.lies(x, y, 25, 7, n.x, Math.max(0, n.t - 44) / 36); return; }
    const k = Math.min(1, n.t / 13), v = Math.hypot(n.vx, n.vy), ax = n.vx / v, ay = -n.vy / v, wide = 4 + 16 * k, long = 13 + 17 * k, lags = (u: number) => (1 - u) ** 2 * (5 * Math.sin(n.t * .5 - u * 3) + 7 * k), i = this.ink;
    const at = (on: number, up: number) => [x + ax * on - ay * up, y + ay * on + ax * up] as const, back = (u: number) => at(-long * (1 - u), -lags(u) * Math.sign(ax));
    for (let u = 0; u < 1; u += .06) { const [px, py] = back(-u * .8), c = u * 20 % 5 < 3 ? '#71889a' : '#465866'; i.dot(px, py + 1, i.color('#0d0f14')); i.dot(px, py, i.color(c)); } // the end of the rope she held
    this.web((a, u) => { const r = wide * (.12 * u + .88 * u ** .75) * (1 + .2 * u * Math.sin(a * 2 + n.t * .55) + .1 * u * Math.sin(a * 5 - n.t * .9)), up = Math.sin(a) * r, on = Math.cos(a) * r * .4 + u * u * (5 * Math.sin(a * 3 + n.t * .7) + 3), [px, py] = back(u); return [px + ax * on - ay * up, py + ay * on + ax * up, Math.cos(a) < 0]; });
  }
  /** Fallen on the ground, in folds. */
  lies(x: number, y: number, r: number, deep: number, seed: number, rots = 0) { this.web((a, u) => [x + Math.cos(a) * r * u * (1 + .12 * Math.sin(a * 2 + seed)), y - 2 * (1 - u) + Math.sin(a) * deep * u * (1 + .25 * Math.sin(a * 3 + seed)), Math.sin(a) > 0], rots); }
  /** The net drawn tight around one of his pictures. Every picture is made once for each pull. */
  private wrap(pic: string, face: number, turn: number, who: Who = 'hero') {
    const key = who + pic + face + turn, old = this.wraps.get(key); if (old) return old; const S = 120 * FINE, pad = 8 - Math.floor(turn * 2 / 3), c = this.sheet(S, S), g = c.getContext('2d', { willReadFrequently: true })!; g.setTransform(FINE, 0, 0, FINE, 0, 0); this.sprite(who, pic, 60, 100, face, '', g);
    const d = g.getImageData(0, 0, S, S), solid = new Uint8Array(S * S), wide = new Uint8Array(S * S); let n = 0, mx = 0, my = 0; for (let i = 0; i < S * S; i++) if (d.data[i * 4 + 3] > 90) { n++; mx += i % S; my += Math.floor(i / S); } mx /= n; my /= n;
    for (let i = 0; i < S * S; i++) solid[i] = d.data[i * 4 + 3] > 90 && ((i % S - mx) / 58) ** 2 + ((Math.floor(i / S) - my) / 66) ** 2 < 1 ? 1 : 0; // the blade sticks out of it
    for (let y = pad; y < S - pad; y++) for (let x = pad; x < S - pad; x++) if (solid[y * S + x]) for (let v = -pad; v <= pad; v++) for (let u = -pad; u <= pad; u++) if (u * u + v * v <= pad * pad + 1) wide[(y + v) * S + x + u] = 1;
    const paint = (i: number, hex: string) => { for (let k = 0; k < 3; k++) d.data[i * 4 + k] = parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16); d.data[i * 4 + 3] = 255; }, step = 15; d.data.fill(0);
    for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
      const i = y * S + x, bend = Math.round(Math.sin(y * .08 + turn) * 4), p = ((x + bend + y + turn * 2) % step + step) % step, q = ((x + bend - y - turn) % step + step) % step;
      if (!wide[i]) { if (wide[i - 1] || wide[i + 1] || wide[i - S] || wide[i + S]) paint(i, '#0d0f14'); } else if (!wide[i - 1] || !wide[i + 1] || !wide[i - S] || !wide[i + S]) paint(i, '#a9bbc0'); else if (!p && !q || p + q === 1) paint(i, '#dfe8e6'); else if (!p) paint(i, '#8fa5ad'); else if (!q) paint(i, '#71889a');
    }
    g.putImageData(d, 0, 0); this.wraps.set(key, c); return c;
  }
  /** The net around him: it follows his shape and tightens with every pull. */
  private meshed(h: Actor, w: World, cam: number) {
    const x = Math.round(h.x - cam), y = Math.round(STREET.top + h.z - h.y); if (w.snare.hung) this.gathers(x, y, this.crest(w.now(h).pic, h.face, w.snare.tugs)); else this.lies(x + Math.round(this.crest(w.now(h).pic, h.face, w.snare.tugs).x * .7), y, 23, 5, w.snare.tugs * 1.3); this.ink.flush(this.g); this.g.drawImage(this.wrap(w.now(h).pic, h.face, w.snare.tugs), x - 60, y - 100, 120, 120);
  }
  /** Where a net that somebody hangs in is drawn together, seen from his feet, and how high he reaches at both sides of that. */
  crest(pic: string, face: number, turn: number, who: Who = 'hero'): { x: number; y: number; tops: readonly number[] } {
    const key = who + pic + face + turn, old = this.crests.get(key); if (old) return old; const S = 120 * FINE, d = this.wrap(pic, face, turn, who).getContext('2d')!.getImageData(0, 0, S, S).data, tops: number[] = []; let n = 0, m = 0;
    for (let x = 0; x < 120; x++) { let y = 0; while (y < 120 && d[(y * FINE * S + x * FINE) * 4 + 3] < 90) y++; tops.push(y - 100); if (y < 120) { n++; m += x; } } const x = Math.round(m / Math.max(1, n)), q = { x: x - 60, y: Math.min(...tops.slice(x - 14, x + 15)) - 15, tops: [-15, -9, -3, 4, 10, 16].map(k => tops[x + k] ?? 0) }; this.crests.set(key, q); return q;
  }
  private readonly crests = new Map<string, { x: number; y: number; tops: readonly number[] }>();
  /** Its cords from there down to him. */
  private gathers(x: number, y: number, q: { x: number; y: number; tops: readonly number[] }) { const i = this.ink; q.tops.forEach((t, k) => { const u = [-15, -9, -3, 4, 10, 16][k], n = t - q.y + 2; for (let v = 0; v <= n; v++) { const a = x + q.x + Math.round(u * (v / n) ** 1.25), b = y + q.y + v; i.dot(a + 1, b, i.color('#0d0f14')); i.dot(a, b, i.color(k % 2 ? '#8fa5ad' : '#a9bbc0')); } }); }
  /** Somebody else who hangs in one of them (webs.ts). */
  netted(who: Who, pic: string, face: number, x: number, y: number, turn: number, place: Sky) { this.standing({ who, face } as Actor, pic, x, y, place, 1); this.gathers(x, y, this.crest(pic, face, turn, who)); this.ink.flush(this.g); this.g.drawImage(this.wrap(pic, face, turn, who), x - 60, y - 100, 120, 120); }
  /** Something holds him: over his head the sign for what sets him free. */
  private tap(h: Actor, cam: number) {
    this.ink.flush(this.g); this.hud.want(this.g, { keys: ['attack'], how: 'mash' }, (h.x - cam) * FINE, (STREET.top + h.z - 66) * FINE);
  }
  /** Those who sit along the wall. They don't fight and nobody can hurt them any more. On his way out the last ones are gone: only the two brothers are there. */
  private seated(w: World, cam: number, dusk: number) {
    if (dusk > .5) return; // there is no wall any more for them to sit at
    for (const [i, [at, face]] of (SEATED[w.place] ?? []).entries()) {
      const x = at - cam; if (x < -40 || x > W + 40 || w.out !== null && at > 2280) continue; const pic = Math.abs(at - w.hero.x) < 96 ? 'tb11' : Math.floor(this.time / 210 + i * .37) % 7 ? 'tb10' : 'tb11', y = STREET.top - 9, a = { who: 'wretch', face } as Actor;
      if (dusk < .5) this.shine.mirror(this.g, w.place, 'wretch', pic, half(x), half(y), 0, this.flipped('wretch', face), this.time); this.standing(a, pic, x, y, w.place, 1 - dusk);
    }
  }
  /** The rope she hangs from, and where on the planks she will come down. */
  private rigged(a: Actor, cam: number, pic: string, top = 0) {
    const x = a.x - cam, y = STREET.top + a.z - a.y, i = this.ink; if (a.move === 'fall') return; const [tx, ty] = a.move === 'climb' ? [a.face * 25, 112] : [-a.face * 2, 104];
    if (y - ty > top) for (let v = top; v < y - ty; v++) { const s = Math.round(Math.sin((v - top + this.time * 2) * .02) * 1.5 * (1 - (v - top) / (y - ty - top))); i.dot(x + tx + s, v, i.color(v % 4 < 2 ? '#8f8062' : '#5b4d38')); i.dot(x + tx + s + 1, v, i.color('#0d0f14')); }
    if (a.move === 'climb') return; const k = a.move === 'aim' ? 1 - a.t / 19 : 1, f = STREET.top + a.z; i.flush(this.g); this.above(a, pic, x, f, k);
  }
  /** She has put out the lights. Only lanterns, the blade and a little of the moon are left, in flat steps like everything else here. */
  /** What stands between the eye and the street. Of what stands below only the tips are seen, so it never hides a fight. */
  private near(place: Place, cam: number, seen: number) {
    if (seen < .05) return; const c = this.g; c.globalAlpha = seen;
    for (const [thing, at, deep] of NEAR[place]) {
      const f = this.frames.front[thing], w = f[2] / FINE, h = f[3] / FINE, x = half(at - cam * 1.45 - f[4] / FINE + this.casks.hangs(thing)), stands = f[5] > 0; if (x > W + 12 || x + w < -12) continue;
      const im = this.shine.shade(thing, this.sky); if (im) c.drawImage(im, x, stands ? H - h + deep : deep, w, h);
    }
    c.globalAlpha = 1;
  }
  private gloom(w: World, cam: number, up = 0) {
    const k = this.night * (1 - Feats.hold(w.great)) * (w.mother.dark ? 1 - this.dusk.bright(w) * .72 : 1); if (k < .03) return; const g = this.shade2; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = '#04070d'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
    const hole = (x: number, y: number, r: number, m = 1) => open(g, x, y, r * 1.12, m, r * .92);
    if (inStorm(w) || w.raft) for (const [x, y, r, m] of w.raft ? this.boards.lamps(w) : this.dusk.lamps(w)) hole(x, y, r, m); else for (const a of w.actors) {
      const x = a.x - cam, y = STREET.top + a.z - a.y + up;
      if (a.who === 'hero') hole(x, y - 24, 62, .8); else if (hidden(a)) hole(x + a.face * 5, y - 16, a.move === 'huddle' ? 44 + Math.sin(this.time / 17) * 7 : 42 + (grain(this.time * .21, a.id * 9) - .5) * 14); else if (a.who === 'mender') hole(x, y - (a.y > 0 ? 40 : 46), a.move === 'dying' ? 40 : 78);
    }
    for (const n of w.snare.nets) hole(n.x - cam, STREET.top + n.z - n.y + up, 30, .7); for (const [x, s, r, m] of this.spectres.shines(w)) hole(x - cam, STREET.top + s + up, r, m);
    const c = this.g; c.globalAlpha = Math.min(1, k * .93); c.drawImage(g.canvas, 0, 0); c.globalAlpha = 1;
    for (const a of w.actors) if (hidden(a)) shed(c, 'cold', a.x - cam + a.face * 3, STREET.top + a.z - 20 + up, 30, 30, .55 * k); this.dusk.heard(w, k);
  }
  /** Something he does for the first time (lesson.ts). */
  lesson: Shown | null = null;
  private teach(w: World) {
    if (w.keeper?.free) { const a = w.keeper.asks(w); if (a) this.ask(w, [a], false, '', a === 'blade' ? undefined : 'hold'); return; }
    const under = w.mount.ready(w), on = w.mount.on; if (under) { const [front, up] = w.mount.spot(w, under); this.hud.over({ ...under, x: under.x + under.face * front }, w, { keys: ['attack'], now: true }, up + 26); return; }
    if (on) { if (on.part === 'in' && on.deep < DRIVE.most) this.ask(w, ['blade'], false, '', 'mash'); return; }
    if (this.lesson) { this.ask(w, this.lesson.keys, this.lesson.now, this.lesson.thing ? '' : undefined, this.lesson.how, undefined, this.lesson.thing); return; }
    if (w.ruin && !w.gale) {
      const r = w.ruin, g = r.hang, h = w.hero; if (w.scene) return; if (g) { if (g.held > 20 && g.took < 0) { if (g.says < 0) this.ask(w, ['blade'], false, undefined, 'mash'); else if (g.says > HANG.says) this.ask(w, ['blade'], false, 'i_bolt'); } return; }
      const q = r.holes.find(o => o.z0 <= 0 && o.z1 >= 74 && (h.y > 0 ? o.x1 : o.x0) > h.x), far = q ? q.x0 - h.x : 999; if (q && q.x1 - q.x0 > 70) { if (!w.flown && far < 230) this.ask(w, h.y > 0 ? ['leap'] : ['leap', 'leap'], h.y > 0 || far < 40, 'i_bolt'); } else if (!r.leapt && far < 190) this.ask(w, ['leap'], far < 40); return;
    }
    const g = w.mother.plea; if (g && !w.scene) { const at = g.t % (PLEA.calm + PLEA.warn + PLEA.blow); if (at >= PLEA.calm - 8) this.ask(w, ['shield'], !!g.braced); return; }
    const s = w.waif; if (s.known) { if (w.scene) return; if (s.way) { if (s.way.t > 100 && !s.way.said && w.hero.move === 'bare') this.ask(w, ['on'], false); } else if (s.bare >= 0) { if (s.bare > 90) this.ask(w, ['blade'], false, ''); } else if (w.hero.move === 'lays') this.ask(w, ['shield'], !!s.laid); else if (s.sees) this.ask(w, ['shield'], false); return; }
    const won = this.won(w); if (won && this.told % 1500 < 330) this.ask(w, won[1], false, won[0]);
  }
  /** Until he has used what he won for the first time, the keys for it stand over his head: guard and blade for the bell, guard and leap for the chain, guard and scream for the burning sword. */
  private won(w: World): readonly [sign: string, keys: readonly string[]] | null {
    const g = w.gifts, r = w.rage; if (w.scene || w.hero.hp <= 0 || /^(caught|gripped|dragged|seized|sink|gone|hurt|thrown|floor|ups?)$/.test(w.hero.move)) return null; if (g.has('storm') && !w.flown && r >= FLIT.price) return ['i_bolt', ['shield', 'on', 'leap']];
    if (g.has('eddy') && w.place === 'hulk' && !w.back && w.land && !w.land.hopped && !this.wisps.shows && w.hero.y <= 0) return ['', ['leap', 'leap']];
    if (g.has('ember') && !w.lit && w.hot <= 0) return r >= EMBER.price ? ['i_flame', ['shield', 'flame']] : null; if (g.has('chain') && !w.roped && !w.land) return r >= CHAIN.price ? ['i_chain', ['shield', 'leap']] : null; return g.has('bell') && !w.rung && r >= PEAL.price ? ['i_bell', ['shield', 'blade']] : null;
  }
  /** Which sign that is and how long it has been there: it goes after five seconds and comes back only now and then. */
  private telling = ''; private told = 0;
  /** The keys for something, over his head. `now`: this is the moment. */
  private ask(w: World, what: readonly string[], now: boolean, sign?: string, how?: Want['how'], part?: number, thing?: string) {
    const keys = what.map(s => KEY[s]); this.hud.over(w.hero, w, { keys, now, sign: sign ?? (keys.length === 1 ? FOR[what[0]] : undefined), how: how ?? (what[0] === 'shield' && what.length === 1 ? 'hold' : undefined), part, thing, either: what[0] === 'up' }, (w.rise && w.rise.shut >= 0 ? 128 : w.mount.on ? 94 : w.sunk || w.rise ? 46 : 66) + this.stair(w.hero, w));
  }
  /** Something is about to come down there: its shadow grows, and what is loose above it comes down first, in crumbs. `k`: how near it is, 0 to 1. */
  lands(x: number, y: number, k: number, tone = '#cbb3a4') {
    const c = this.g, i = this.ink, r = 9 + k * 10, n = Math.round(r * .3), col = [i.color(tone), i.color('#6b5c58')]; c.fillStyle = `rgba(6,4,10,${.24 + k * .4})`; for (let u = -n; u <= n; u++) { const e = half(r * Math.sqrt(1 - u * u / (n * n + n))); c.fillRect(half(x) - e, half(y) + u, e * 2, 1); }
    for (let q = 0; q < 6 + k * 8; q++) { const u = (this.time * (.028 + grain(q * 2.3, 5) * .016) + grain(q * 3.7, 1)) % 1, side = grain(q * 5.1, 7) * 2 - 1, gx = x + side * r * .9, gy = y + (grain(q * 7.7, 3) * 2 - 1) * n * .8, h = 74 * (1 - u * u); i.dot(half(gx), half(gy - h), col[q % 2]); if (u > .35) i.dot(half(gx), half(gy - h - 1), col[1]); }
  }
  /** Something is about to come down here: its shadow, in whole rows. */
  falls(x: number, y: number, r: number) { const c = this.g, h = Math.round(r * .24); c.fillStyle = 'rgba(0,0,0,.5)'; for (let v = -h; v <= h; v++) { const e = Math.round(r * Math.sqrt(1 - v * v / (h * h + h))); c.fillRect(Math.round(x) - e, Math.round(y) + v, e * 2, 1); } }
  /** The shadow of somebody who is up in the air: as wide as the drawing one sees, a thin line under a wing and broad under the body. `k`: how near the ground, 0 to 1. */
  above(a: Actor, pic: string, x: number, y: number, k: number) {
    const s = this.skins.get(a.who, pic); if (!s) { this.falls(x, y, 14 + k * 12); return; } const key = a.who + pic; let thick = this.shades.get(key);
    if (!thick) { const n = Array.from({ length: s.w }, (_, u) => { let q = 0; for (let v = 0; v < s.h; v++) if (s.px[v * s.w + u] >>> 24) q++; return q; }); thick = n.map((_, u) => { let q = 0; for (let d = -3; d <= 3; d++) q += n[u + d] ?? 0; return Math.round(Math.sqrt(q / 7) * .5); }); this.shades.set(key, thick); }
    const c = this.g, back = this.turned(a) ? -1 : 1, x0 = Math.round(x), y0 = Math.round(y); c.fillStyle = `rgba(0,0,0,${.36 + k * .24})`; for (let u = 0; u < s.w; u++) { const t = thick[u]; if (t) c.fillRect(x0 + back * (u - s.ax), y0 - t, 1, t * 2); }
  }
  private readonly shades = new Map<string, number[]>();
  private shadow(a: Actor, cam: number, step = 0) {
    const c = this.g, k = Math.max(.35, 1 - a.y / 110) * (a.who === 'giant' ? 46 : a.who === 'morrow' ? 42 : a.who === 'sevrin' ? 36 : a.who === 'stoker' ? 38 : a.who === 'yoke' ? 27 : a.who === 'husk' ? 26 : a.who === 'wretch' ? 27 : a.who === 'mender' ? 30 : a.who === 'bearer' ? 25 : a.who === 'veyra' ? 27 : a.who === 'shrike' ? 24 : a.who === 'girl' ? 12 : a.who === 'boy' ? 14 : a.who === 'wife' ? 16 : 20); c.fillStyle = shadeOn(this.sky);
    const y = Math.round(STREET.top + a.z + 1 - step), x = Math.round(a.x - cam), h = Math.round(k * .2); for (let i = -h; i <= h; i++) { const r = Math.round(k * Math.sqrt(1 - i * i / (h * h + h))); c.fillRect(x - r, y + i, r * 2, 1); }
  }
  private loose(cam: number) {
    for (const b of this.bits) {
      if (b.life - b.age < 7 && b.age % 2) continue; const c = typeof b.color === 'number' ? b.color : this.ink.seen(b.color), x = Math.round(b.x) - cam, y = Math.round(b.y), v = Math.max(Math.abs(b.vx), Math.abs(b.vy)), n = Math.min(4, Math.round(v * 1.1)), sx = Math.abs(b.vx) > v * .4 ? Math.sign(b.vx) : 0, sy = Math.abs(b.vy) > v * .4 ? Math.sign(b.vy) : 0;
      for (let i = 0; i <= n; i++) this.ink.dot(x - sx * i, y - sy * i, c); if (b.size > 1) { this.ink.dot(x + 1, y, c); this.ink.dot(x, y + 1, c); this.ink.dot(x + 1, y + 1, c); } // level, upright or straight across: never a slanted line
    }
    this.gore.flying(this.ink, cam, false);
  }
  /** `under` paints what lies behind the figures: the dust. */
  private marked(cam: number, under: boolean) {
    if (under) this.gore.flying(this.ink, cam, true); if (under) for (const m of this.marks) this.flares.wisp(this.g, m.x - cam, m.y, m.size, m.age / m.life, m.turn, m.tone); this.ink.flush(this.g); this.flares.draw(this.g, cam, under);
  }
  private readonly outcry = new Outcry(); private readonly fling = (x: number, y: number, vx: number, vy: number, life: number, color: string, fall: number, floor: number) => { this.bits.push({ x, y, vx, vy, life, age: 0, size: 1, color, fall, floor }); };
  /** Where one of the hundred drops of the rain is on the screen. */
  private drop(i: number, cam: number): [x: number, y: number] { return [((i * 97.3 - this.time * 2.1 - cam * (.6 + i % 3 * .25)) % 700 + 700) % 700 - 30, (i * 53.7 + this.time * (7 + i % 5)) % 400 - 20]; }
  /** All of them, in the street. */
  private wet() { return Array.from({ length: 100 }, (_, i) => { const [x, y] = this.drop(i, this.cam); return [x + this.cam, y]; }).flat(); }
  private rain(cam: number) {
    const c = this.g; for (let i = 0; i < 100; i++) { const near = i % 3 === 2, [x, y] = this.drop(i, cam); if (this.outcry.dry(x + cam, y)) continue; c.fillStyle = near ? '#8ba0bd' : '#40546f'; streak(c, x, y, near ? 3 : 2, near ? 11 : 6); }
  }
  private mist(place: Sky, cam: number, y: number, a: number, v: number) {
    drift(this.g, SMOKY.has(place) ? this.smoke : this.fog, cam * .7 - this.time * v * .4, y + 2, a);
  }
  /** Her light: a small glow that waits further down the street whenever the way is clear, or over what he still has to do there. */
  private lantern(w: World, cam: number) {
    if (!w.run && w.gifts.has('storm') || w.place === 'frost' || !!w.stretch?.leads || w.surf && !w.surf.taken || w.ruin?.hang || w.raft && w.raft.part !== 'free' || w.lift && !w.yard?.next(w)) return; // whoever doesn't know her any more doesn't see it
    if (w.night || w.past || w.lights.length || w.run?.lair || !w.quiet && (w.place === 'church' || w.place === 'wheel' || w.place === 'flooded' || w.place === 'pier' || w.sevrin || w.child) || w.locked || w.scene || w.foes().length) return;
    const to = w.reeds?.part === 'post' ? { x: REED.post } : w.quiet && w.yard?.next(w, ASIDE); if (w.den && !to) return; const far = to ? Math.max(-170, Math.min(170, to.x - w.hero.x)) : w.empty ? -170 : 170; if (Math.abs(far) < 44) return; const c = this.g, x = half(w.hero.x + far + Math.sin(this.time / 40) * 9 - cam), y = half(STREET.top - 14 + Math.sin(this.time / 26) * 5); wisp(c, x, y, this.time);
  }
  /** The whole picture in dots of one size, two pixels wide and high. */
  private coarse = this.sheet(W, H);
  grid() { const g = this.coarse.getContext('2d')!, c = this.g; g.imageSmoothingEnabled = false; g.drawImage(c.canvas, 0, 0, W, H); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.drawImage(this.coarse, 0, 0, W * FINE, H * FINE); c.restore(); }
  private light(w: World) {
    const c = this.g; if (this.flash < .3 && w.place !== 'frost') { c.globalAlpha = w.past && !w.carry?.lost ? .4 : w.great?.kind === 'line' ? 1 - Feats.hold(w.great) : 1; c.drawImage(this.edge, 0, 0, W, H); c.globalAlpha = 1; }
  }
  /* ---------- story pictures ---------- */
  /** The being speaks for so many seconds: its light burns brighter in the pictures. Nothing shows in the fight. */
  hear(seconds: number) { this.words = Math.round(seconds * 60); }
  /** Her hand in his, 1 to 0, and for how many seconds it has been gone. */
  held(grip: number, lost: number) { this.paint.grip = grip; this.paint.lost = lost; }
  /** Whether the film of this moment has come yet. */
  ready(name: Panel, t: number) { return this.paint.ready(name, t); }
  /** `t` in seconds from the start of the tale, `seen` 0 to 1. */
  panel(name: Panel, t: number, seen: number) {
    if (this.calm) this.quake = 0; const c = this.ctx; this.paint.draw(name, t, this.quake);
    const tale = TALES[name], bar = tale.cuts ? 34 : 26, left = (tale.len - t) / .9, b = Math.ceil((tale.wide === undefined ? bar * (tale.opens ? Math.max(0, Math.min(1, left)) : 1) : bar + (tale.wide - bar) * Math.max(0, Math.min(1, t / .9, left))) / 2) * 2; c.fillStyle = '#000'; c.fillRect(0, 0, W, b); c.fillRect(0, H - b, W, b); this.paint.shut(1 - seen);
  }
  /** Over a picture: a key beats where he has to press. */
  press() { const c = this.ctx; c.setTransform(FINE, 0, 0, FINE, 0, 0); this.hud.want(c, { keys: ['attack'], how: 'mash' }, 640, 640); }
  /** The film behind the menu goes on where another one has stopped that showed the same picture for so many seconds. */
  goesOn(seconds: number) { this.since = seconds ? this.time - Math.round(seconds * 60) : 0; }
  private since = 0;
  /** The shore behind the menu, `seen` 0 to 1. */
  title(seen: number) {
    const film = this.dawn ? SHORE.dawn : SHORE.night; this.reels.want([film]); shore(this.ctx, this.reels.film(film), this.time - this.since, this.dawn); this.dark(1 - seen);
  }
  /** The wall in his cell: a stroke for every run, and the drawing of his family is the warmer the more of them he won. `k`: how far the newest stroke has got. */
  wall(n: number, wins: number, k: number, seen: number) {
    this.reels.want([]); const c = this.ctx, t = this.time; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.imageSmoothingEnabled = false; scratched(c, this.img, n, k);
    if (wins) { const p = Math.min(1, .45 + wins * .12) * (.86 + Math.sin(t / 31) * .07 + Math.sin(t / 73) * .07); this.glimmer(238, 118, 170, p * .8); this.glimmer(232, 112, 96, p * .8); }
    for (let i = 0; i < 7; i++) { const long = 170 + i * 37 % 90, at = (t + i * 61) % long / long, x = [54, 121, 366, 414, 451, 534, 587][i], y = 40 + i * 53 % 120; c.globalAlpha = Math.min(1, at * 6) * .8; c.fillStyle = '#a8d4e0'; if (at < .55) patch(c, x, y, 1, 1 + at * 3); else patch(c, x, y + (at - .55) ** 2 * 1500, 1, 2); } c.globalAlpha = 1; // water beads, and falls
    c.drawImage(this.edge, 0, 0, W, H); this.dark(1 - seen);
  }
  /** One film going on behind something else. */
  behind(pic: keyof typeof STRIPS, seen: number) { this.reels.want([pic]); const c = this.ctx, film = this.reels.film(pic), l: readonly number[] = Object.values(STRIPS[pic])[0], i = l[Math.floor(this.time * FILM / 60) % l.length]; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.imageSmoothingEnabled = false; if (film) c.drawImage(film, i % ROW * WIDE, Math.floor(i / ROW) * HIGH, WIDE, HIGH, 0, 0, W, H); this.dark(1 - seen); }
  /** Shakes everything. */
  hit(quake: number) { this.quake = Math.max(this.quake, quake); }
  /** Where the fire is by which he sits, on the screen. */
  spot(w: World): readonly [number, number] { const q = w.stretch?.hearths, f = q?.all[Math.max(0, q.at)]; return f ? [f.x * 20 - w.pane, 248 - f.y * 20 + Math.round(w.land!.high)] : [W / 2, H / 2]; }
  dark(a: number) { if (a <= 0) return; const c = this.ctx; c.setTransform(FINE, 0, 0, FINE, 0, 0); c.globalAlpha = Math.min(1, a); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  /** The only sign before the menu: it beats, and any key will do. `part` fills while things load. */
  begin(part: number, ready: boolean) {
    const c = this.ctx, p = .75 + Math.sin(this.time / 26) * .25; c.setTransform(FINE, 0, 0, FINE, 0, 0);
    if (!ready) { c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(360, 290, 160, 2); c.fillStyle = '#e39a4e'; c.fillRect(360, 290, 160 * part, 2); return; }
    c.setTransform(1, 0, 0, 1, 0, 0); this.hud.icon(c, 'i_play', 884 + (p > .75 ? 3 : 0), 580, 2);
  }
  fresh() { this.wisps.fresh(); this.spectres.fresh(); this.cries = []; this.kicks.rest(); this.drift.fresh(); this.pierced.fresh(); this.welts.fresh(); this.swings.fresh(); this.skins.fresh(); this.wraiths.fresh(); this.dim.fresh(); this.twin = null; this.struck.rest(); this.stark.rest(); this.forty.fresh(); this.hum.fresh(); this.strokes.fresh(); this.others.clear(); this.outcry.rest(); this.dusk.fresh(); this.levin.fresh(); this.boards.fresh(); this.casks.fresh(); this.cradle.fresh(); this.pearls.fresh(); this.sedge.fresh(); this.through.fresh(); this.jolts.fresh(); this.stones.fresh(); this.brine.fresh(); this.crumble.fresh(); this.burning.fresh(); this.silt.fresh(); this.fathom.fresh(); for (const l of Object.values(this.looks)) l.fresh?.(); this.night = 0; this.ringing = []; this.bits = []; this.marks = []; this.gore.fresh(); this.flares.fresh(); this.hud.fresh(); this.lights.fresh(); this.props.fresh(); this.ghosts = []; this.hush = 0; this.quake = this.flash = this.bars = this.storm = 0; this.hpShown = 100; this.bossShown = 1; this.feats.fresh(); this.paint.fresh(); }
}
