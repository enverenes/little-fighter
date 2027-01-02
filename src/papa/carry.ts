// He carries her home. She has fallen asleep by the water, and it isn't far.
// He goes this way twice. The first time the storm has just taken her out of his head (main.ts, after "Who?"): the street has no colour, what he carries isn't there, and he stops where somebody once asked him something. In front of his own door he no longer knows why he holds his arms like that, and goes away again.
// The second time is the very end, when both of them have sunk. Nothing is missing. Somebody asks, somebody calls, and there is an answer. Whoever plays goes in when he wants to.
// The door, and who stands in it, is drawn in doorway.ts.
import { BEAR, POST } from './kin';
import { within } from './pace';
import { way, type Past, type Shows } from './past';
import type { Actor, Pad, World } from './world';
import { stands } from './yard';

/** How far he goes in a tick with her, how far without anybody, and in how many ticks he is up on the step. */
const FAST = .93, ALONE = 1.15, UP = 40;
/** Where he stops: when she asks, when he answers, and when he goes on. The first time nobody asks, and after a while he goes on. */
const ASKS = { hers: 30, his: 156, on: 240, none: 150 } as const;
/** On the step: when she calls for her mother in her sleep, when her mother strokes her hair and answers, when she makes room for them, and when he can go in. */
const MEETS = { calls: 24, strokes: 66, here: 104, room: 226, open: 268 } as const;
/** When the hole in the door begins to crumble and how long it takes, then the one in his arms. When he lets his arms sink, when he turns round, and when he has gone far enough. */
const LOSES = { hers: 46, long: 44, his: 112, arms: 262, turns: 330, far: 462 } as const;
/** They are in. When she turns round and how long she looks out. When each drawing of the door comes: she shuts it slowly, somebody is asleep. When the last note of their song comes, when it gets dark behind the window, and when it is over. */
const SHUTS = { turns: 30, looks: 136, door: [0, 9, 18, 27, 37, 47, 58, 69], last: 40, dark: 116, over: 250 } as const;

/** The last note of their song, as a pitch of the harp. */
const LAST = 2 ** (-7.3 / 12);

type Part = 'way' | 'asks' | 'on' | 'step' | 'meets' | 'in' | 'looks' | 'shuts' | 'night' | 'over';

export class Carry implements Past {
  part: Part = 'way'; readonly wife: Actor | null = null;
  /** How far behind the street he is, and how far she is. Whether she stands in the room and no longer in the door. */
  up = 0; sill: number = BEAR.sill; back = false;
  /** How far the door is shut, 0 to 9: with 8 there is still light under it. Whether there is a light in the house. How much of the hole in the door has crumbled, 0 to 1. */
  leaf = 0; light = true; gone = 0;
  /** The scratches beside the door, for post.ts: the one of that evening is there as well. */
  readonly mark = 1; t = 0;
  private n = 0; private walked = 0; private called = false;

  constructor(w: World, readonly lost: boolean) {
    w.quiet = true; const h = w.hero; h.x = lost ? BEAR.again : BEAR.from; h.z = 16; h.face = 1; h.move = ''; w.set(h, this.stays); w.cam = this.eye(w);
    if (!lost) this.wife = w.spawn('wife', stands(BEAR.she, w.pane, w.wide), 0, -1, 100);
  }
  private get walks() { return this.lost ? 'lacks' : 'bears'; }
  private get stays() { return this.lost ? 'misses' : 'rests'; }
  private to(p: Part) { this.part = p; this.n = 0; }
  /** He stands where she asked him. Not even the wind says anything. */
  get still() { return this.lost && this.part === 'asks'; }
  /** Is this one in the house already? */
  inside(a: Actor) { return a === this.wife ? this.back : this.part === 'in'; }
  /** He is in front of the door. */
  private near(a: Actor) { return this.part === 'on' && a.x > BEAR.near; }

  /* ---------- he ---------- */
  lead(w: World, a: Actor, p: Pad) {
    if (this.part === 'meets') { if (!this.lost && this.n > MEETS.open && (p.z < -.3 || w.take('attack'))) this.to('in'); return; } if (this.part !== 'way' && this.part !== 'on') return;
    const [dx, dz, goes] = way(p); if (this.near(a) && p.z < -.3) { this.to('step'); return; } if (!goes) { w.set(a, this.stays); return; } if (Math.abs(p.x) > .2) a.face = p.x > 0 ? 1 : -1;
    w.set(a, this.walks); this.walked += Math.abs(dx); a.x = Math.max(BEAR.from - 80, Math.min(BEAR.he + 24, a.x + dx * FAST)); a.z = Math.max(6, Math.min(48, a.z + dz * FAST * .6));
  }
  /** Up to the door, and there he stands beside it. */
  private climbs(w: World, h: Actor) {
    const d = BEAR.he - h.x, k = Math.min(1, this.n / UP); if (Math.abs(d) > 1) h.face = d > 0 ? 1 : -1; h.x += within(d, FAST); h.z += within(-h.z, 1.2); this.up = POST.step * k;
    if (k < 1 || Math.abs(d) > .5 || h.z > 0) { w.set(h, this.walks); return; } h.x = BEAR.he; h.face = 1; w.set(h, this.stays); this.to('meets');
  }

  /* ---------- the way ---------- */
  mind() { /* she waits for them: fly */ }
  fly(w: World) {
    const h = w.hero, her = this.wife, n = ++this.n; this.t++; if (her) her.x = stands(this.back ? BEAR.room : BEAR.she, w.pane, w.wide);
    if (this.part === 'way') { if (h.x >= BEAR.asks) { h.face = 1; w.set(h, this.stays); this.to('asks'); } return; }
    if (this.part === 'asks') {
      if (this.lost) { if (n === 70) w.cue('cloth', h.x); if (n > ASKS.none) this.to('on'); return; }
      if (n === ASKS.hers) w.voice('girl_home'); if (n === ASKS.his) w.voice('papa_almost'); if (n > ASKS.on) this.to('on'); return;
    }
    if (this.part === 'on') { if (her && !this.called && h.x > BEAR.sees) { this.called = true; w.set(her, 'call'); w.voice('wife_in'); } return; }
    if (this.part === 'step') { this.climbs(w, h); return; }
    if (this.part === 'meets') { if (this.lost) this.forgets(w, h, n); else this.meets(w, her!, n); return; }
    if (this.part === 'in') {
      w.set(h, 'bears'); h.face = 1; h.x += FAST; this.up = Math.min(BEAR.sill, this.up + .7); if (h.x > BEAR.he + 20) w.set(her!, 'watches'); if (h.x < BEAR.gone) return; w.set(h, 'within'); this.to('looks'); return;
    }
    if (this.part === 'looks') { if (n === SHUTS.turns) w.set(her!, 'holds'); if (n > SHUTS.looks) { this.to('shuts'); w.cue('latch', BEAR.he); } return; }
    if (this.part === 'shuts') { this.leaf = SHUTS.door.filter(t => t <= n).length; if (this.leaf < 8) return; w.set(her!, 'within'); this.to('night'); return; }
    if (this.part === 'night') { // whoever plays has stayed outside
      if (n === SHUTS.last) w.say({ k: 'cue', name: 'harp', x: BEAR.he, level: .85, pitch: LAST }); if (n === SHUTS.dark - 12) w.cue('candle', BEAR.he + 60); if (n === SHUTS.dark) { this.light = false; this.leaf = 9; } if (n > SHUTS.over) { this.to('over'); w.say({ k: 'woke' }); }
    }
  }
  /** Three of them, on a step. */
  private meets(w: World, her: Actor, n: number) {
    if (n === MEETS.calls) w.voice('girl_mama'); if (n === MEETS.strokes) w.set(her, 'strokes'); if (n === MEETS.here) w.voice('wife_here'); if (n === MEETS.room) { this.back = true; this.sill = BEAR.sill + 3; w.set(her, 'turns'); }
  }
  /** First the one in the door, whom he has not known for a long time, and then the one in his arms. After that there is nothing left that could be missing. */
  private forgets(w: World, h: Actor, n: number) {
    if (n === LOSES.hers) w.cue('ashen', BEAR.he + 24); if (n > LOSES.hers) this.gone = Math.min(1, (n - LOSES.hers) / LOSES.long); if (n === LOSES.his) w.set(h, 'loses');
    if (n === LOSES.arms) { h.who = 'dad'; h.move = ''; w.set(h, 'bare'); } if (n === LOSES.turns) { h.face = -1; w.set(h, 'stroll'); } if (n === LOSES.turns + 34) this.light = false;
    if (n > LOSES.turns) { h.x -= ALONE; this.up = Math.max(0, this.up - POST.step / UP); if (this.up <= 0) h.z = Math.min(18, h.z + .4); } if (n > LOSES.far) { this.to('over'); w.say({ k: 'woke' }); }
  }
  after(w: World, a: Actor) { if (a === this.wife) { w.set(a, 'idle'); return; } w.set(a, a.who === 'dad' ? this.part === 'over' ? 'stroll' : 'bare' : a.move === 'loses' ? 'hollow' : this.stays); }
  landed() { /* he doesn't jump with her in his arms */ }

  /* ---------- for whoever plays ---------- */
  shows(w: World): Shows | null {
    if (this.near(w.hero) || !this.lost && this.part === 'meets' && this.n > MEETS.open + 20) return { keys: ['up'] };
    return this.part === 'way' && this.walked < 40 && this.n > 90 ? { keys: ['on'], how: 'hold' } : null;
  }
  slows() { return false; }
  eye(w: World) { return Math.max(0, Math.min(BEAR.cam, w.hero.x - BEAR.ahead)); }
  /** The first time the door goes out last. The second time the lantern does, that hangs there for whoever isn't home yet. */
  rests(): readonly [number, number] { return this.lost ? [BEAR.she + 420 - BEAR.cam, 176] : [411, 128]; }
  tune(): readonly [string, number, number] { return this.lost ? ['', 0, 1] : ['homeward', /^(shuts|night|over)$/.test(this.part) ? 0 : .62, this.part === 'way' ? 3 : 2]; }
}
