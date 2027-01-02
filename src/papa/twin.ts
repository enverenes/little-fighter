// The one who waits at the end of every run: himself. He has the father's four weapons and his powers, one after the other, and he goes down into the water in between.
// His moves are drawn with the father's own pictures, a little slower than the father, so that one can see them coming.
import { beats, round, safe } from './cels';
import type { Hit, Move, Step } from './moves';
import { within } from './pace';
import { laidDown } from './scenes';
import { LIFTS, RISES, paces } from './tide';
import type { Actor, Arm, World } from './world';

const CUT: Hit = { dmg: 11, from: -4, to: 56, depth: 15, push: 2.4, stop: 5, shake: 3 }, BACK: Hit = { dmg: 13, from: -4, to: 62, depth: 16, push: 3, stop: 6, shake: 4 };
const DOWN: Hit = { dmg: 18, from: -6, to: 78, depth: 18, push: 5, lift: 3, stop: 8, shake: 6, breaks: true }, PASS: Hit = { dmg: 13, from: -40, to: 60, depth: 16, push: 4, lift: 2.6, stop: 6, shake: 4 };
const NICK: Hit = { dmg: 6, from: -6, to: 44, depth: 15, push: 1.2, stop: 3, shake: 2 }, RIP: Hit = { dmg: 14, from: -8, to: 54, depth: 17, push: 4, lift: 2.8, stop: 7, shake: 5 };
const SWING: Hit = { dmg: 16, from: -8, to: 74, depth: 21, push: 5, lift: 2.4, stop: 8, shake: 6, breaks: true }, TURN: Hit = { ...SWING, from: -64, to: 68, depth: 25 }, FALL: Hit = { dmg: 22, from: -4, to: 78, depth: 22, push: 6, lift: 4, stop: 12, shake: 11, breaks: true };
const TUG: Hit = { dmg: 12, from: 20, to: 150, depth: 12, push: 0, pull: 8, stop: 8, shake: 5 };

export const twin: Record<string, Move> = {
  idle: { loop: true, steps: round('I1-95/2', 3, { 0: { cue: ['cloth'] }, 24: { cue: ['cloth'] } }) },
  walk: paces,
  run: { loop: true, stride: 119, rest: [7, 22], steps: round('Ru23-52', 1, { 0: { cue: ['istep'] }, 15: { cue: ['istep'] } }) },
  /** Down into the water, and up again somewhere else with something else in his hand. He doesn't take his eyes off the father. */
  sink: { steps: safe(beats([12, 'T10-20/2', { cue: ['ihurt'] }], [40, 'T22-28/2 Ki60-72/4 Ki73-92/2', { cue: ['idie'] }], [34, 'Ki92'])) },
  rise: { steps: safe(beats([44, RISES, { cue: ['irise'] }], [10, LIFTS, { cue: ['cloth'] }])) },
  /* the long sword, and the bell */
  cut: {
    steps: beats([18, 'C9 C10 C10 C10', { cue: ['guard'] }], [6, 'C11-12'], [4, 'C13-15', { move: 12, cue: ['icut'], hit: CUT }], [2, 'C16-17', { move: 6, hit: CUT }], [5, 'C18-20'],
      [9, 'C22-25'], [9, 'C26-28', { cue: ['icut'] }], [2, 'C29-30', { move: 10 }], [3, 'C31-32', { move: 12 }], [3, 'C33-34', { move: 4, hit: BACK }], [9, 'C35-38'], [14, 'C39-44', { cue: ['cloth'] }], [6, 'L2-10/2']),
  },
  smash: {
    steps: beats([15, 'H5-17/2', { cue: ['cloth'] }], [15, 'Yb1-2', { cue: ['guard'] }], [6, 'Yb3-7', { move: 16, cue: ['icut'] }], [2, 'Yb8', { hit: DOWN }], [8, 'Yb9', { hit: DOWN, cue: ['ground'], shake: 6 }], [12, 'Yb10-12'], [12, 'C44-45 L2 L3-13/2', { cue: ['cloth'], light: 'none' }], [6, 'L14-26/6 L27', { light: 'none' }]),
  },
  charge: {
    steps: beats([18, 'D22-28', { cue: ['guard'] }], [10, 'D29-34', { move: 75, cue: ['icut'] }], [9, 'D54-60', { move: 72, hit: PASS }], [4, 'D72-73', { move: 6 }], [4, 'D74-75', { move: 6, cue: ['istep'] }], [4, 'D76-78', { move: 6 }], [12, 'D79-85/2'], [9, 'D86-90']),
  },
  /** Where he strikes the ground the bell runs over the water. One jumps over it. */
  toll: {
    steps: beats([24, 'H5-17', { cue: ['cloth'] }], [12, 'Yb1-2', { cue: ['guard'] }], [6, 'Yb3-7', { cue: ['icut'] }], [20, 'Yb8-10', { cue: ['knell'], shake: 8, act: 'tolls' }], [12, 'Yb11-12'], [12, 'C44-45 L2 L3-13/2', { cue: ['cloth'], light: 'none' }]),
  },
  /* the short blade, and the storm */
  flurry: {
    steps: beats([17, 'Sa6-16', { cue: ['guard'] }], [6, 'Sa17-19', { move: 12, cue: ['qcut'], hit: NICK }], [7, 'Sa20-25 Sa27'], [6, 'Sa28-29', { move: 12, cue: ['qcut'], hit: NICK }], [7, 'Sa30-31 Sa33 Sa40 Sa43 Sa45-46'], [6, 'Sa47-48', { move: 14, cue: ['qcut'], hit: NICK }], [14, 'Sa49-63/2 Sa65-66', { cue: ['guard'] }],
      [4, 'Sa67-68', { move: 9, cue: ['qstab'], hit: RIP }], [26, 'Sa69-83', { cue: ['cloth'] }]),
  },
  /** Gone, and behind the father. There he stands and waits for a moment. */
  pounce: { steps: beats([13, 'D22-29', { cue: ['flit'] }], [7, 'D30-33', { safe: true }], [21, 'C9 C10 C10 C10', { cue: ['guard'], act: 'appears' }], [6, 'C12-17', { move: 8, cue: ['fcut'], hit: RIP }], [26, 'C18-20 C22-28 E2-10/4', { cue: ['cloth'] }]) },
  /* the feathers: he keeps away, and throws */
  volley: { steps: beats([15, 'Qu4-14', { cue: ['guard'] }], [5, 'Qu15-17', { cue: ['xthrow'], act: 'looses' }], [6, 'Qu17-19'], [9, 'Qu21-27'], [6, 'Qu28-31', { cue: ['xthrow'], act: 'looses' }], [14, 'Qu32-38', { cue: ['cloth'] }]) },
  fan: { steps: beats([22, 'Qu43-54', { cue: ['guard'] }], [6, 'Qu56-58', { cue: ['xfan'], act: 'looses' }], [26, 'Qu59-70', { cue: ['cloth'] }]) },
  /** Straight through the father's reach and out of it again. */
  away: { steps: beats([6, 'D28-30', { cue: ['flit'], safe: true }], [6, 'D31-33', { safe: true, act: 'appears' }], [12, 'D79-88/2', { cue: ['istep'] }]) },
  /* the anchor, and the end of it */
  haul: {
    steps: beats([19, 'Aa6-13', { cue: ['adrag'] }], [6, 'Aa14-19', { cue: ['guard'] }], [5, 'Aa20 Aa22 Aa24-26'], [7, 'Aa27-28', { move: 14, cue: ['aswing'], hit: SWING }], [7, 'Aa28-29'], [9, 'Aa30-31'], [7, 'Aa32-36', { move: 12, cue: ['aspin'], hit: TURN }], [7, 'Aa37-41', { move: 8, hit: TURN }], [10, 'Aa42-46'], [26, 'Aa80-92', { cue: ['adrag'] }]),
  },
  crush: { steps: beats([17, 'Aa6-13', { cue: ['adrag'] }], [13, 'Aa46-56 Aa58', { cue: ['aswing'] }], [5, 'Aa60-62', { move: 10 }], [7, 'Aa63-65', { move: 8, cue: ['asmash'], act: 'tolls', hit: FALL }], [24, 'Aa66-78'], [24, 'Aa79-92', { cue: ['adrag'] }]) },
  yank: { steps: beats([20, 'Ab1-9', { cue: ['guard'] }], [7, 'Ay1-5', { move: 6, cue: ['aswing'], hit: TUG }], [9, 'Ay6-13'], [20, 'Ay14-18 Aa84-92', { cue: ['adrag'] }]) },
  /* when the father strikes him */
  ward: { steps: beats([4, 'U4 U6 U7', { cue: ['guard'] }], [40, 'U17-35/2']) },
  block: { steps: beats([9, 'U42-50', { cue: ['block'], move: -6 }], [16, 'U53-61/2 U17-23/2']) },
  open: { steps: beats([14, 'T10-16', { cue: ['ihurt'], move: -12 }], [28, 'T17-28', { cue: ['istep'] }], [26, 'T29-40']) },
  hurt: { steps: beats([14, 'T10-16', { cue: ['ihurt'], move: -8 }], [34, 'T17-28'], [14, 'T29-40', { cue: ['istep'] }]) },
  /** The father has come down on him (mount.ts). */
  pinned: { steps: beats([6, 'F19-21', { cue: ['ihurt'] }], [30, 'F22-31 F40'], [10, 'F52-60/2', { cue: ['istep'], safe: true }], [9, 'F62-68/2', { safe: true }], [8, 'F70-76/2', { cue: ['cloth'], safe: true }], [8, 'F78-86/2', { safe: true }]) },
  /** He lays it down first. */
  dying: { steps: safe(beats([22, 'T10-28/2', { cue: ['ihurt'] }], [46, 'Y15-25/2', { cue: ['cloth'] }], [18, 'Y27-29/2 Yw1-5', { cue: ['swordlost'] }], [60, 'Ba51-65'], [90, 'Ba65-51', { cue: ['idie'] }], [30, 'Ba51'])) },
};
type Want = 'cut' | 'smash' | 'charge' | 'toll' | 'flurry' | 'pounce' | 'volley' | 'fan' | 'away' | 'haul' | 'crush' | 'yank';
/** What he does with each of them: far away, half way, and close by. */
const WAYS: Record<Arm, readonly [far: readonly Want[], mid: readonly Want[], close: readonly Want[]]> = {
  sword: [['charge', 'toll', 'charge'], ['charge', 'smash', 'cut', 'toll'], ['cut', 'smash', 'cut', 'charge']],
  shard: [['pounce', 'pounce'], ['pounce', 'flurry', 'pounce'], ['flurry', 'pounce', 'flurry']],
  quill: [['volley', 'fan', 'volley'], ['fan', 'volley', 'away'], ['away', 'fan', 'away']],
  anchor: [['yank', 'toll', 'yank'], ['yank', 'crush', 'haul'], ['haul', 'crush', 'haul']],
};
/** From how close he begins each of them. Whatever is not here he can do from anywhere. */
const REACH: Partial<Record<Want, number>> = { cut: 62, smash: 66, flurry: 50, haul: 70, crush: 70, yank: 140 };
/** The father's own blows, as somebody sees them who knows them all. */
const COMING = /^(cut1|cut2|quick1|quick2|throw1|dash|stab|graze|haul1)$/;

export class Himself {
  /** Which quarter of him this is, and with what he fights in each. */
  stage = 0; order: Arm[] = ['sword', 'shard', 'quill', 'anchor'];
  private want: Want | null = null; private last: Want | null = null; private deed = -1; private since = 0;
  get arm() { return this.order[this.stage]; }

  think(w: World, a: Actor) {
    const h = w.hero, dx = h.x - a.x, gap = Math.abs(dx), dz = h.z - a.z, face = () => { if (gap > 6) a.face = h.x > a.x ? 1 : -1; };
    if (a.move === 'pounce') { if (w.beat(a) === 2) face(); return; }
    if (/^(cut|smash|charge|flurry|haul|crush|yank|volley|fan)$/.test(a.move) && !w.beat(a)) { face(); a.z += within(dz, .85); return; }
    if (a.move === 'smash' && w.beat(a) < 2) { a.z += within(dz, .6); return; }
    if (!/^(idle|walk|run)$/.test(a.move)) return; if (h.hp <= 0) { w.set(a, 'idle'); return; }
    face(); if (gap < 100 && Math.abs(dz) < 20 && COMING.test(h.move) && w.beat(h) < 3 && this.deed !== w.deed.n) { this.deed = w.deed.n; if (w.rand() < .3) { w.set(a, 'ward'); return; } }
    const go = (x: number, z: number, v: number) => { const ax = Math.max(w.cam + 30, Math.min(w.cam + 610, x)) - a.x, az = Math.max(6, Math.min(68, z)) - a.z; if (Math.abs(ax) > 4) a.x += within(ax, v); if (Math.abs(az) > 2) a.z += within(az, v * .7); w.set(a, Math.abs(ax) > 4 || Math.abs(az) > 2 ? v > 1.6 ? 'run' : 'walk' : 'idle'); };
    if (a.wait > 0) { a.wait--; go(h.x - a.face * (this.arm === 'quill' ? 210 : 112), h.z + (a.id % 2 ? 18 : -18), 1.15); return; }
    if (!this.want) { const l = WAYS[this.arm][gap > 170 ? 0 : gap > 84 ? 1 : 2], ok = l.filter(q => q !== this.last); this.want = ok[Math.floor(w.rand() * ok.length)] ?? l[0]; this.since = 0; }
    const q = this.want, far = REACH[q] ?? 999; if (++this.since > 170) { this.want = null; return; }
    if (gap < far && (Math.abs(dz) < 13 || !REACH[q] && q !== 'charge')) { this.last = q; this.want = null; w.set(a, q); } else go(h.x - a.face * (far - 14), h.z, 2.15);
  }
  after(w: World, a: Actor) {
    const r = w.rand(), h = w.hero;
    if (a.move === 'sink') { this.stage++; w.phase = this.stage > 1 ? 2 : 1; const side = a.x > h.x ? -1 : 1, x = h.x + side * 170; a.x = x > w.cam + 40 && x < w.cam + 600 ? x : h.x - side * 170; a.z = h.z; a.face = h.x > a.x ? 1 : -1; this.want = this.last = null; w.set(a, 'rise'); return; }
    if (a.move === 'rise') { a.wait = 14; w.rings.push({ x: a.x, z: a.z, r: 24, spent: false }); w.cue('eburst', a.x); w.shake(6); w.set(a, 'idle'); return; }
    if (this.stage > 2 && r < .3 && /^(haul|crush|yank|toll)$/.test(a.move)) { this.last = 'pounce'; w.set(a, 'pounce'); return; } // at the end he remembers everything
    if (a.move === 'away' && r < .7) { a.face = h.x > a.x ? 1 : -1; this.last = 'fan'; w.set(a, 'fan'); return; }
    a.wait = a.move === 'ward' || a.move === 'block' ? 4 : a.move === 'hurt' || a.move === 'open' ? 10 : (26 - this.stage * 3) + r * 26; w.set(a, 'idle');
  }
  act(w: World, a: Actor, what: NonNullable<Step['act']>) {
    const h = w.hero;
    if (what === 'tolls') w.rings.push({ x: a.x + a.face * 56, z: a.z, r: 22, spent: false });
    if (what === 'looses') w.quills.against(w, a, a.move === 'fan' ? 36 : 38, a.move === 'fan' ? [-.8, 0, .8] : [0]);
    if (what === 'appears') { if (a.move === 'pounce') this.to(w, a, h.x - h.face * 44, h.z); else this.to(w, a, h.x + (h.x > w.cam + 320 ? -230 : 230), 14 + w.rand() * 46); }
  }
  private to(w: World, a: Actor, x: number, z: number) { const was = a.x; a.x = Math.max(w.cam + 30, Math.min(w.cam + 610, x)); a.z = Math.max(4, Math.min(70, z)); a.face = w.hero.x > a.x ? 1 : -1; w.say({ k: 'flit', x: was, z: a.z, y: 26, to: a.x }); }

  wear(w: World, a: Actor) {
    if (a.hp <= 0) { a.hp = 0; a.y = 0; this.want = null; w.rings = []; w.slow = 70; w.flash(.8); a.move = ''; w.set(a, 'dying'); w.play(laidDown()); return; }
    const floor = a.max * (3 - this.stage) / 4; if (this.stage < 3 && a.hp <= floor) { a.hp = floor; a.poise = 0; this.want = null; w.slow = 16; a.move = ''; w.set(a, 'sink'); return; }
    if (a.poise >= 105 && !/^(hurt|open)$/.test(a.move)) { a.poise = 0; this.want = null; a.move = ''; w.set(a, 'hurt'); }
  }
  stagger(w: World, a: Actor) { if (w.scene || a.hp <= 0 || /^(hurt|open|sink|rise)$/.test(a.move)) return; this.want = null; a.poise = 0; a.move = ''; w.set(a, 'hurt'); }
}
