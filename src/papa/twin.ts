// The one who waits at the end of every run: himself. He has the father's four weapons and his powers, one after the other, and he goes down into the water in between.
// His moves are drawn with the father's own pictures, a little slower than the father, so that one can see them coming.
import type { Hit, Move, Step } from './moves';
import { within } from './pace';
import { laidDown } from './scenes';
import type { Actor, Arm, World } from './world';

const pics = (sheet: string, list: readonly number[], ticks: number, extra: Record<number, Partial<Step>> = {}): Step[] => list.map(i => ({ pic: sheet + i, ticks, ...extra[i] }));
const safe = (steps: Step[]): Step[] => steps.map(s => ({ ...s, safe: true }));
const CUT: Hit = { dmg: 11, from: -4, to: 56, depth: 15, push: 2.4, stop: 5, shake: 3 }, THRUST: Hit = { dmg: 13, from: 0, to: 82, depth: 14, push: 3, stop: 6, shake: 4 };
const DOWN: Hit = { dmg: 18, from: -6, to: 78, depth: 18, push: 5, lift: 3, stop: 8, shake: 6, breaks: true }, PASS: Hit = { dmg: 13, from: -40, to: 60, depth: 16, push: 4, lift: 2.6, stop: 6, shake: 4 };
const NICK: Hit = { dmg: 6, from: -6, to: 44, depth: 15, push: 1.2, stop: 3, shake: 2 }, RIP: Hit = { dmg: 14, from: -8, to: 54, depth: 17, push: 4, lift: 2.8, stop: 7, shake: 5 };
const SWING: Hit = { dmg: 16, from: -8, to: 74, depth: 21, push: 5, lift: 2.4, stop: 8, shake: 6, breaks: true }, TURN: Hit = { ...SWING, from: -64, to: 68, depth: 25 }, FALL: Hit = { dmg: 22, from: -4, to: 78, depth: 22, push: 6, lift: 4, stop: 12, shake: 11, breaks: true };
const TUG: Hit = { dmg: 12, from: 20, to: 150, depth: 12, push: 0, pull: 8, stop: 8, shake: 5 };

export const twin: Record<string, Move> = {
  idle: { loop: true, steps: Array.from({ length: 12 }, (_, i) => ({ pic: 'idle' + i, ticks: 7, ...(i ? {} : { cue: ['cloth'] }) })) },
  walk: { loop: true, steps: Array.from({ length: 12 }, (_, i) => ({ pic: 'walk' + i, ticks: 5, ...(i % 6 === 1 ? { cue: ['istep'] } : {}) })) },
  run: { loop: true, steps: Array.from({ length: 12 }, (_, i) => ({ pic: 'run' + i, ticks: 4, ...(i % 6 ? {} : { cue: ['istep'] }) })) },
  /** Down into the water, and up again somewhere else with something else in his hand. */
  sink: { steps: safe([{ pic: 'roll9', ticks: 12, cue: ['ihurt'] }, { pic: 'jump9', ticks: 40, cue: ['idie'] }, { pic: 'jump9', ticks: 34 }]) },
  rise: { steps: safe([{ pic: 'idle0', ticks: 44, cue: ['irise'] }, { pic: 'idle3', ticks: 10, cue: ['cloth'] }]) },
  /* the long sword, and the bell */
  cut: { steps: [{ pic: 'c11', ticks: 18, cue: ['guard'] }, ...pics('c', [12, 13], 3), ...pics('c', [14, 15, 16], 2, { 14: { cue: ['icut'] } }).map(s => ({ ...s, move: 6, hit: CUT })), { pic: 'c18', ticks: 5 }, ...pics('c', [20, 22, 24, 25, 26, 27], 3, { 25: { cue: ['icut'] } }), { pic: 'c29', ticks: 2, move: 10 }, { pic: 'c30', ticks: 3, move: 12, hit: THRUST }, { pic: 'c31', ticks: 3, move: 4, hit: THRUST }, { pic: 'c33', ticks: 9 }, { pic: 'c35', ticks: 14, cue: ['cloth'] }, { pic: 'c59', ticks: 6 }] },
  smash: { steps: [...pics('s', [16, 19, 21, 24, 26], 3, { 16: { cue: ['cloth'] } }), { pic: 's28', ticks: 17, cue: ['guard'] }, ...pics('s', [31, 33], 2, { 31: { cue: ['icut'] } }).map(s => ({ ...s, move: 8 })), { pic: 's35', ticks: 2, hit: DOWN }, { pic: 's36', ticks: 8, hit: DOWN, cue: ['ground'], shake: 6 }, ...pics('s', [40, 48, 52, 56, 60], 6, { 56: { cue: ['cloth'] } })] },
  charge: { steps: [{ pic: 'd25', ticks: 18, cue: ['guard'] }, ...pics('d', [27, 28, 29, 30, 31], 2, { 27: { cue: ['icut'] } }).map(s => ({ ...s, move: 15 })), ...pics('d', [32, 35, 36], 3).map(s => ({ ...s, move: 24, hit: PASS })), ...pics('d', [40, 44, 46], 4, { 44: { cue: ['istep'] } }).map(s => ({ ...s, move: 6 })), { pic: 'd58', ticks: 12 }, { pic: 'd61', ticks: 9 }] },
  /** On `s36` the bell runs over the water. One jumps over it. */
  toll: { steps: [...pics('s', [18, 20, 22, 26], 6, { 18: { cue: ['cloth'] }, 22: { cue: ['guard'] } }), { pic: 's28', ticks: 12 }, ...pics('s', [31, 33, 35], 2, { 31: { cue: ['icut'] } }), { pic: 's36', ticks: 20, cue: ['knell'], shake: 8 }, ...pics('s', [44, 52, 58, 62], 6, { 58: { cue: ['cloth'] } })] },
  /* the short blade, and the storm */
  flurry: { steps: [{ pic: 'q0', ticks: 17, cue: ['guard'] }, ...pics('q', [1, 2], 3, { 1: { cue: ['qcut'] } }).map(s => ({ ...s, move: 6, hit: NICK })), { pic: 'q3', ticks: 7 }, ...pics('q', [4, 5], 3, { 4: { cue: ['qcut'] } }).map(s => ({ ...s, move: 6, hit: NICK })), { pic: 'q6', ticks: 7 }, ...pics('q', [7, 8], 3, { 7: { cue: ['qcut'] } }).map(s => ({ ...s, move: 7, hit: NICK })), { pic: 'q9', ticks: 14, cue: ['guard'] }, { pic: 'q10', ticks: 4, move: 9, cue: ['qstab'], hit: RIP }, { pic: 'q11', ticks: 26, cue: ['cloth'] }] },
  /** Gone, and behind the father. On `m2` he stands there and waits for a moment. */
  pounce: { steps: [{ pic: 'm0', ticks: 13, cue: ['flit'] }, ...safe([{ pic: 'm1', ticks: 7 }]), { pic: 'm2', ticks: 21, cue: ['guard'] }, { pic: 'm3', ticks: 6, move: 8, cue: ['fcut'], hit: RIP }, { pic: 'm4', ticks: 26, cue: ['cloth'] }] },
  /* the feathers: he keeps away, and throws */
  volley: { steps: [{ pic: 'x0', ticks: 15, cue: ['guard'] }, { pic: 'x1', ticks: 5, cue: ['xthrow'] }, { pic: 'x2', ticks: 6 }, { pic: 'x3', ticks: 9 }, { pic: 'x5', ticks: 6, cue: ['xthrow'] }, { pic: 'x5', ticks: 14, cue: ['cloth'] }] },
  fan: { steps: [{ pic: 'x6', ticks: 22, cue: ['guard'] }, { pic: 'x7', ticks: 6, cue: ['xfan'] }, { pic: 'x8', ticks: 26, cue: ['cloth'] }] },
  /** Straight through the father's reach and out of it again. */
  away: { steps: [{ pic: 'm0', ticks: 6, cue: ['flit'], safe: true }, { pic: 'm1', ticks: 6, safe: true }, { pic: 'x3', ticks: 12, cue: ['istep'] }] },
  /* the anchor, and the end of it */
  haul: { steps: [{ pic: 'v0', ticks: 19, cue: ['adrag'] }, { pic: 'v1', ticks: 6, cue: ['guard'] }, { pic: 'v2', ticks: 5 }, { pic: 'v3', ticks: 7, move: 14, cue: ['aswing'], hit: SWING }, { pic: 'v3', ticks: 7 }, { pic: 'v2', ticks: 9 }, { pic: 'v8', ticks: 7, move: 12, cue: ['aspin'], hit: TURN }, { pic: 'v3', ticks: 7, move: 8, hit: TURN }, { pic: 'v1', ticks: 10 }, { pic: 'v0', ticks: 26, cue: ['adrag'] }] },
  crush: { steps: [{ pic: 'v1', ticks: 17, cue: ['adrag'] }, { pic: 'v4', ticks: 13, cue: ['aswing'] }, { pic: 'v5', ticks: 5, move: 10 }, { pic: 'v6', ticks: 7, move: 8, cue: ['asmash'], hit: FALL }, { pic: 'v6', ticks: 24 }, { pic: 'v7', ticks: 24, cue: ['adrag'] }] },
  yank: { steps: [{ pic: 'v2', ticks: 20, cue: ['guard'] }, { pic: 'v11', ticks: 7, move: 6, cue: ['aswing'], hit: TUG }, { pic: 'v11', ticks: 9 }, { pic: 'v7', ticks: 20, cue: ['adrag'] }] },
  /* when the father strikes him */
  ward: { steps: [{ pic: 'roll6', ticks: 4, cue: ['guard'] }, { pic: 'roll7', ticks: 40 }] },
  block: { steps: [{ pic: 'roll8', ticks: 9, cue: ['block'], move: -6 }, { pic: 'roll7', ticks: 16 }] },
  open: { steps: [{ pic: 'roll9', ticks: 14, cue: ['ihurt'], move: -12 }, { pic: 'roll10', ticks: 28, cue: ['istep'] }, { pic: 'roll11', ticks: 26 }] },
  hurt: { steps: [{ pic: 'roll9', ticks: 14, cue: ['ihurt'], move: -8 }, { pic: 'roll10', ticks: 34 }, { pic: 'roll11', ticks: 14, cue: ['istep'] }] },
  /** The father has come down on him (mount.ts). */
  pinned: { steps: [{ pic: 'jump6', ticks: 6, cue: ['ihurt'] }, { pic: 'jump7', ticks: 30 }, ...safe([{ pic: 'jump8', ticks: 10, cue: ['istep'] }, { pic: 'jump9', ticks: 9 }, { pic: 'jump10', ticks: 8, cue: ['cloth'] }, { pic: 'jump11', ticks: 8 }])] },
  /** He lays it down first. */
  dying: { steps: safe([{ pic: 'roll9', ticks: 22, cue: ['ihurt'] }, { pic: 'o0', ticks: 46, cue: ['cloth'] }, { pic: 'o1', ticks: 18, cue: ['swordlost'] }, { pic: 'o2', ticks: 60 }, { pic: 'o2', ticks: 90, cue: ['idie'] }, { pic: 'o2', ticks: 30 }]) },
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
    if (a.move === 'pounce') { if (a.step === 2) face(); return; }
    if (/^(cut|smash|charge|flurry|haul|crush|yank|volley|fan)$/.test(a.move) && a.step === 0) { face(); a.z += within(dz, .85); return; }
    if (a.move === 'smash' && a.step < 6) { a.z += within(dz, .6); return; }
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
  act(w: World, a: Actor, pic: string) {
    const h = w.hero;
    if (a.move === 'toll' && pic === 's36' || a.move === 'crush' && pic === 'v6' && a.step === 3) w.rings.push({ x: a.x + a.face * 56, z: a.z, r: 22, spent: false });
    if (a.move === 'volley' && (a.step === 1 || a.step === 4)) w.quills.against(w, a, 38, [0]); if (a.move === 'fan' && a.step === 1) w.quills.against(w, a, 36, [-.8, 0, .8]);
    if (a.move === 'pounce' && a.step === 2) this.to(w, a, h.x - h.face * 44, h.z); if (a.move === 'away' && a.step === 1) this.to(w, a, h.x + (h.x > w.cam + 320 ? -230 : 230), 14 + w.rand() * 46);
  }
  private to(w: World, a: Actor, x: number, z: number) { const was = a.x; a.x = Math.max(w.cam + 30, Math.min(w.cam + 610, x)); a.z = Math.max(4, Math.min(70, z)); a.face = w.hero.x > a.x ? 1 : -1; w.say({ k: 'flit', x: was, z: a.z, y: 26, to: a.x }); }

  wear(w: World, a: Actor) {
    if (a.hp <= 0) { a.hp = 0; a.y = 0; this.want = null; w.rings = []; w.slow = 70; w.flash(.8); a.move = ''; w.set(a, 'dying'); w.play(laidDown()); return; }
    const floor = a.max * (3 - this.stage) / 4; if (this.stage < 3 && a.hp <= floor) { a.hp = floor; a.poise = 0; this.want = null; w.slow = 16; a.move = ''; w.set(a, 'sink'); return; }
    if (a.poise >= 105 && !/^(hurt|open)$/.test(a.move)) { a.poise = 0; this.want = null; a.move = ''; w.set(a, 'hurt'); }
  }
  stagger(w: World, a: Actor) { if (w.scene || a.hp <= 0 || /^(hurt|open|sink|rise)$/.test(a.move)) return; this.want = null; a.poise = 0; a.move = ''; w.set(a, 'hurt'); }
}
