// The three great bells over the ringer's floor (belfry.ts). When he strikes his own bell in his pain the first of them tears its chain, and from then on every blow of his clapper and every toll can loosen the next: always the one closest to the man, and it strikes whoever stands under it, him or the ringer.
// Where nobody was, it stands. Whoever strikes it there makes it ring, and that is the one thing the ringer cannot bear.
import type { Actor, Beat, World } from './world';

/** Where they hang, in units, and how high their mouths are over the floor. */
const HUNG = [[2510, 126], [2680, 148], [2850, 126]] as const;
/** So long it takes until the next one can give way. For so many ticks it creaks and sways before the chain breaks; how fast it falls; how far to either side it reaches, and how much further he does; what it does to the man and to the ringer; from how far its ringing hurts him, how much, and for how long he hears nothing after that; how often it can be struck. How far his chain reaches for it, and how long it creaks when he has torn at it. */
export const BELL = { rests: 260, gives: 46, g: .46, wide: 28, his: 26, man: 24, ringer: 58, heard: 330, rings: 12, deaf: 250, holds: 3, reach: 230, torn: 12, /** The first one of all gives him so much longer to look up. */ learns: 44 } as const;
export interface Bell { readonly x: number; /** Its mouth over the floor. */ y: number; v: number; s: 'hangs' | 'gives' | 'falls' | 'stands' | 'gone'; /** Ticks since that began. */ t: number; struck: number; /** Ticks since it was struck. */ rung: number; met: boolean }

/** What has been said since somebody last listened, whether the page has taken the beats away in between or not. */
export class Ear {
  private last: Beat | null = null;
  hears(w: World): Beat[] { const l = w.beats.slice(this.last ? w.beats.lastIndexOf(this.last) + 1 : 0); this.last = w.beats[w.beats.length - 1] ?? this.last; return l; }
}

export class Bells {
  readonly all: Bell[] = HUNG.map(([x, y]) => ({ x, y, v: 0, s: 'hangs', t: 0, struck: 0, rung: 999, met: false }));
  private ear = new Ear(); private deaf = 0; private blow = -99; /** Ticks until the next one can give way. */ private rests = 24; private first = true;
  constructor(/** How high the floor is. */ private floor: number) {}
  /** Which of them is about to come down, or on its way. */
  get loose(): Bell | null { return this.all.find(b => b.s === 'gives' || b.s === 'falls') ?? null; }
  /** The one his chain reaches from where he stands: ahead of him, the nearest. */
  near(w: World, h: Actor): { x: number; y: number; far: number; pulls: () => void } | null {
    if (this.loose || h.y > 0) return null; const l = this.all.filter(b => b.s === 'hangs' && (b.x - h.x) * h.face > -20).map(b => ({ b, far: Math.hypot(b.x - h.x, b.y - 30) })).filter(q => q.far < BELL.reach).sort((a, b) => a.far - b.far)[0];
    return l ? { x: l.b.x, y: this.floor + l.b.y + 6, far: l.far, pulls: () => this.tears(w, l.b) } : null;
  }
  /** He tears one of them down himself: then it doesn't creak for long. */
  private tears(w: World, b: Bell) { this.first = false; this.rests = Math.max(this.rests, BELL.rests / 2); b.s = 'gives'; b.t = BELL.gives - BELL.torn; w.cue('dclang', b.x, .8); w.cue('gchain', b.x, 1.1, .8); this.says(w, b, 'gives'); }
  private says(w: World, b: Bell, what: string, n = 0) { w.say({ k: 'own', what, x: b.x, z: -this.floor, y: b.y, n: this.all.indexOf(b) * 10 + n }); }

  tick(w: World) {
    const g = w.giant, h = w.hero, said = this.ear.hears(w); if (this.deaf > 0) this.deaf--; for (const b of this.all) { b.t++; b.rung++; }
    if (g && w.phase === 2 && g.hp > 0 && !w.scene) { const slam = /^(slam|again)$/.test(g.move) && said.some(q => q.k === 'cue' && q.name === 'bslam'), toll = g.move === 'toll' && said.some(q => q.k === 'cue' && q.name === 'toll'); if (this.rests > 0) this.rests--; if (slam) this.crushes(w, g); if (this.rests <= 0 && (this.first || slam || toll)) this.shakes(w); }
    for (const b of this.all) {
      if (b.s === 'gives') { const t = b.t + BELL.learns; if (t % 15 === 4) w.cue('creak', b.x, 1.3 - b.t * .012); if (t % 4 === 1) this.says(w, b, 'gives', t % 20 === 1 ? 1 : 0); if (b.t >= BELL.gives) { b.s = 'falls'; b.t = 0; w.cue('chainsnap', b.x, .85); w.cue('gchain', b.x, .8); w.shake(4); this.says(w, b, 'link'); } }
      else if (b.s === 'falls') this.falls(w, b, g);
      else if (b.s === 'stands') this.stands(w, b, g, h);
    }
  }
  /** Whatever stands where his clapper comes down is broken. */
  private crushes(w: World, g: Actor) { const x = g.x + g.face * 74; for (const b of this.all) if (b.s === 'stands' && Math.abs(b.x - x) < 52) this.breaks(w, b); }
  /** The beams shake, and the nearest bell that still hangs gives way. */
  private shakes(w: World) {
    if (this.loose) return; const first = this.first; this.first = false; this.rests = BELL.rests;
    const l = this.all.filter(b => b.s === 'hangs').sort((a, b) => Math.abs(a.x - w.hero.x) - Math.abs(b.x - w.hero.x))[0]; if (l) { l.s = 'gives'; l.t = first ? -BELL.learns : 0; w.cue('dclang', l.x, .7, .7); w.cue('gchain', l.x, 1.2, .6); }
  }
  /** What has once given way comes down, also when nobody rings any more. Then it strikes nobody. */
  private falls(w: World, b: Bell, g: Actor | null) {
    const h = w.hero; b.v += BELL.g; b.y = Math.max(0, b.y - b.v);
    if (g && g.hp > 0 && Math.abs(g.x - b.x) < BELL.wide + BELL.his && b.y < 104) { // it comes down on the one who has always hidden under one
      w.hurt(g, { dmg: BELL.ringer, from: 0, to: 0, depth: 0, push: 0, stop: 13, shake: 13, breaks: true }, h, g.x < b.x ? -1 : 1); w.cue('knell', b.x, .7); w.cue('bcrack', g.x); w.flash(.5); this.breaks(w, b); this.staggers(w, g); return;
    }
    if (g && g.hp > 0 && !b.met && h.hp > 0 && Math.abs(h.x - b.x) < BELL.wide && b.y < h.y + 58 && b.y > h.y - 12) { b.met = true; w.hurt(h, { dmg: BELL.man, from: 0, to: 0, depth: 0, push: 5, lift: 3.6, stop: 8, shake: 8, breaks: true }, g, h.x < b.x ? -1 : 1); }
    if (b.y > 0) return; b.s = 'stands'; b.t = 0; b.rung = 0; w.cue('knell', b.x, .62); w.cue('bslam', b.x, .8); w.cue('wstone', b.x, .8, .8); w.shake(13); this.says(w, b, 'lands');
  }
  private stands(w: World, b: Bell, g: Actor | null, h: Actor) {
    const hit = w.now(h).hit; if (!hit || h.freeze || w.tick - this.blow < 13 || h.y > 80) return; const d = (b.x - h.x) * h.face; if (d < hit.from - 26 || d > hit.to + 26) return;
    this.blow = w.tick; b.struck++; b.rung = 0; h.freeze = Math.max(h.freeze, 5); w.kick(h.face, 3); w.cue('bellhit', b.x, 1.1); w.cue('knell', b.x, .8 + b.struck * .12, .8); w.say({ k: 'spark', x: b.x - h.face * 20, z: -this.floor, y: 34, dir: h.face, kind: 'stone', big: true }); this.says(w, b, 'rings');
    if (g && g.hp > 0 && !w.scene && !this.deaf && Math.abs(g.x - b.x) < BELL.heard) { this.deaf = BELL.deaf; g.hp = Math.max(1, g.hp - BELL.rings); g.flash = 5; this.staggers(w, g, 'winces'); } if (b.struck >= BELL.holds) this.breaks(w, b);
  }
  private breaks(w: World, b: Bell) { b.s = 'gone'; b.t = 0; w.cue('rbreak', b.x, .8); w.cue('wstone', b.x, 1.1, .7); w.shake(7); this.says(w, b, 'breaks'); }
  /** It goes through his head. For a moment he is nobody's enemy. */
  private staggers(w: World, g: Actor, how = 'hurt') { if (g.hp <= 0) return; g.plan = []; g.poise = 0; g.move = ''; w.set(g, how); }
}
