// What stands in each place, and what is left to do there when the fight is over (yard.ts has the rules).
// Whatever can be done in the street is done in the street: tale.ts only has what a street can't show.
import { HOLDS } from './gaoler';
import { hisCell, smallHand, nobodyHolds, overHer, stayHere, type Script } from './scenes';
import { Stand } from './stand';
import type { Thing } from './yard';
import type { World } from './world';

/** Her things, and one of his own. Each of them lies a little off the way, and gives him something back. */
export const FINDS = ['shoe', 'slate', 'shackles', 'toy', 'doll', 'ribbon'] as const;
export type Find = typeof FINDS[number];
/** What one of them is worth: so much more he can take. */
export const WORTH = 5;
/** He has picked up something that was hers, and for a moment nothing hurts. */
export function found(w: World, name: Find) {
  const h = w.hero; h.max += WORTH; h.hp = Math.min(h.max, h.hp + 30); w.finds = [...new Set([...w.finds, name])]; w.say({ k: 'found', name }); w.say({ k: 'mend', x: h.x, z: h.z }); w.cue('under', h.x, .7);
  w.yard!.later(16, q => q.cue('chime', q.hero.x, .8, 2));
}
const lies = (w: World, name: Find, x: number, z: number, more: Partial<Thing> = {}) => { if (!w.finds.includes(name)) w.yard!.put({ name, pic: name, x, z, near: 20, done: q => found(q, name), ...more }); };
/** It only stands there. */
const stands = (w: World, pic: string, x: number, z: number) => w.yard!.put({ name: pic, pic, x, z, still: true, stays: true });

/** Until the last of them lies still, nothing here can be used. */
const fought = (w: World) => !w.quiet;
/** An opening in a wall: he walks up to it and in. */
const way = (w: World, t: Partial<Thing>) => w.yard!.put({ name: 'way', how: 'go', back: true, near: 24, stays: true, waits: fought, ...t });
/** A gate that has to be pushed open first. */
const gate = (w: World, far: number, shut: string, open: string, cues: readonly [push: string, gives: string], t: Partial<Thing> = {}) => w.yard!.put({
  name: 'gate', pic: shut, then: open, far, back: true, how: 'hold', need: 74, near: 34, stays: true, waits: fought, each: (q, me, n) => { if (n % 3 === 0) q.cue(cues[0], me.x, .9); if (n % 4 === 1) q.cue('effort', q.hero.x); q.shake(1); },
  done: (q, me) => { q.cue(cues[1], me.x); q.shake(6); way(q, { far, x: me.x, waits: undefined, near: 26 }); if (q.lad && q.place === 'foundry') q.play(stayHere()); }, ...t,
});
/** Everything a scene does, but he can walk while it happens. */
export function meanwhile(w: World, s: Script) { for (const b of s.beats) w.yard!.later(Math.max(1, b.at), b.act); s.done(w); }

/** Where he buries what is left of his wife. */
export const GRAVE = 2606;
/** Behind the last house the reeds begin: two rows that somebody has to cut, and those behind them. */
const HEDGE = { x: 2744, rows: [[2744, 8, 36, 64], [2786, 9, 37, 65], [2812, 3], [2862, 5, 34, 62], [2894, 14, 52]] } as const;
/** The door in the prison he hung behind for three years, and what lies in front of it (his shackles). */
const MINE = 214;
/** Once he has come this far, whatever he does there. */
function passes(w: World, x: number, then: (w: World) => void) { w.yard!.later(1, q => { if (q.hero.x >= x && !q.scene) then(q); else passes(q, x, then); }); }
/** How far he has to walk back through the empty village before the sea takes him in again. */
const WEST = 1760;

/** Before anything has happened: what stands there from the beginning. */
export function furnish(w: World, o: { intro?: boolean; first?: boolean }) {
  const p = w.place, y = w.yard!;
  if (w.ruin) return;
  if (p === 'village' && w.empty) { y.west = WEST; stands(w, 'mound2', GRAVE, 14); w.stand = new Stand(HEDGE.rows, true); return; }
  if (p === 'village') {
    lies(w, 'shoe', 706, 4); buries(w); w.stand = new Stand(HEDGE.rows); y.put({ name: 'hedge', pic: '', x: HEDGE.x, z: 37, how: 'strike', near: 56, waits: fought });
    y.put({ name: 'out', pic: '', x: 2824, z: 37, how: 'go', near: 40, waits: q => fought(q) || y.bag.has('grave'), needs: () => 'i_shawl' }); // not without having looked after her
  }
  if (p === 'wreck') { way(w, { pic: 'plank', far: 994 }); lies(w, 'slate', 716, 2); stands(w, 'cuffs', 548, 5); stands(w, 'cuff', 604, 9); stands(w, 'cuffs', 1216, 3); }
  if (p === 'church') y.edge = true;
  if (p === 'wheel') y.put({ name: 'shut', far: 163, back: true, still: true, stays: true, part: o.intro ? 1 : 0 }); // the gate he comes in through; it is let down behind him (scenes.ts), and there it stays
  if (p === 'cells' && w.out === null) { if (o.intro) passes(w, MINE, q => q.play(hisCell())); way(w, { pic: 'steps', far: 1024, near: 30, done: q => { q.cue('wade', q.hero.x); q.cue('seaplunge', q.hero.x); } }); lies(w, 'shackles', 268, 3); }
  if (p === 'cells' && w.out !== null) {
    gate(w, 1022, 'door', 'door1', ['jkeys', 'jdoor']);
    if (!w.finds.includes('doll')) w.yard!.put({ name: 'cell', pic: 'door', then: 'door1', far: 493, back: true, how: 'hold', need: 60, near: 26, stays: true, each: (q, me, n) => { if (n % 9 === 0) q.cue('jkeys', me.x); }, done: (q, me) => { q.cue('jdoor', me.x); lies(q, 'doll', me.x + 14, 3); } });
  }
  if (p === 'foundry') { anvil(w); gate(w, 1000, 'iron', 'iron1', ['cgate', 'clift'], { need: 96, needs: q => q.yard!.bag.has('shard') || !o.first ? '' : 'i_shard' }); }
  if (p === 'bridge') { y.edge = true; quills(w, !!o.first); lies(w, 'ribbon', 1286, 0); }
  if (p === 'sea') { y.edge = true; boat(w, !!o.first && !!o.intro); }
}
/** Her shawl still lies where she lay. He picks it up, and it is that night again. Then he lays stones over it with his own hands. */
function buries(w: World) {
  const y = w.yard!; y.put({ name: 'shawl', pic: 'shawl', x: 2496, z: 40, near: 30, waits: fought, done: q => { y.bag.add('shawl'); q.mood = 'cold'; q.cue('cloth', q.hero.x); y.later(24, r => r.say({ k: 'seen', pic: 'raid' })); y.later(60, r => r.voice('wife_in', true)); } }); // it still sounds like her
  y.put({ name: 'grave', pic: 'stones', then: 'mound2', x: GRAVE, z: 14, how: 'hold', pose: 'dig', need: 210, near: 44, stays: true, waits: q => fought(q) || !y.bag.has('shawl'),
    each: (q, me, n) => { me.pic = me.part > .66 ? 'mound1' : me.part > .3 ? 'mound' : 'stones'; if (n % 3 === 2) q.cue('gdrag', me.x, 1.2); if (n % 6 === 3) q.cue('effort', q.hero.x); }, done: q => { y.bag.add('grave'); y.edge = true; q.cue('cloth', q.hero.x); q.play(overHer()); } });
}
/** The last of them has fallen: from now on it is his place. */
export function rest(w: World) { w.quiet = true; w.locked = false; }

/* ---------- the anvil ---------- */
/** For three years it held him by the wrist. He lays it on the anvil, and with four blows it is a blade. */
function anvil(w: World) {
  const y = w.yard!, x = 2160, free = (q: World) => fought(q) || q.arm === 'shard' || q.yard!.bag.has('shard');
  y.put({ name: 'anvil', pic: 'anvil', x, z: 6, stays: true, near: 30, waits: free, done: q => {
    q.cue('chains', x); q.cue('lscoop', x); const iron = y.put({ name: 'iron', pic: 'shackles', then: 'shard', x: x - 8, z: 7, y: 36, stays: true, how: 'strike', need: 4, near: 26, waits: r => r.quiet && y.get('iron')!.age < 24,
      each: (r, me) => { r.cue('anvil', x); r.flash(.25); r.shake(5); r.say({ k: 'spark', x: me.x, z: 7, y: 36, dir: r.hero.face, kind: 'iron', big: true }); r.say({ k: 'spark', x: me.x, z: 7, y: 36, dir: 0, kind: 'fire', big: false }); },
      done: r => { r.cue('quench', x); r.flash(.4); iron.gone = 40; y.things = y.things.filter(q2 => q2 !== iron); y.put({ name: 'blade', pic: 'shard', x: x - 8, z: 7, y: 36, near: 34, waits: () => (y.get('blade')?.age ?? 0) < 20, done: s => { y.bag.add('shard'); s.two.takes(s, 'shard'); s.cue('qcut', x); s.cue('qstab', x); s.say({ k: 'won', arm: 'shard' }); } }); } });
  } });
}
/* ---------- the feathers ---------- */
/** Two of them stand in the stones, and one in his own shoulder. */
function quills(w: World, first: boolean) {
  if (!first) return; const y = w.yard!, x = 2440;
  y.put({ name: 'quills', pic: 'quills', x, z: 10, how: 'mash', need: 3, near: 32, waits: fought, each: (q, _t, n) => { q.cue(n < 3 ? 'xcatch' : 'kclaw', x); q.shake(n < 3 ? 2 : 4); if (n === 3) { q.cue('hurt', q.hero.x); q.say({ k: 'spark', x: q.hero.x, z: q.hero.z, y: 38, dir: -q.hero.face, kind: 'blood', big: false }); } }, done: q => { q.two.takes(q, 'quill'); q.say({ k: 'won', arm: 'quill' }); q.yard!.later(30, r => r.cue('ycry', r.cam + 700)); } });
}
/* ---------- the boat ---------- */
/** His own boat has waited for him out there all this time. */
function boat(w: World, first: boolean) {
  const y = w.yard!, x = 118;
  y.put({ name: 'boat', pic: 'boat', then: 'boat1', x, z: 0, back: true, stays: true, how: 'hold', need: 100, near: 44, waits: () => !first, each: (q, me, n) => { if (n % 5 === 0) q.cue('adrag', me.x); if (n % 4 === 2) q.cue('effort', q.hero.x); if (n % 6 === 3) q.cue('creak', me.x); q.shake(1); }, done: q => { q.cue('ground', x); q.shake(8); q.wet(x, 8, 4); q.two.takes(q, 'anchor'); q.say({ k: 'won', arm: 'anchor' }); } }).pic = first ? 'boat' : 'boat1';
}

/* ---------- when somebody large has fallen ---------- */
/** Something is caught under the bell, and it rattles. He has to lift it to see what it is. */
export function underTheBell(w: World) {
  rest(w); const g = w.giant!, y = w.yard!; y.edge = false; y.later(120, q => { q.mood = 'hope'; q.cue('gchain', g.x, 1.25); }); y.later(210, q => q.cue('grattle', g.x, 1.2));
  y.put({ name: 'rim', x: g.x - g.face * -34, z: g.z, how: 'hold', need: 104, near: 58, each: (q, me, n) => { if (n % 4 === 0) q.cue('creak', me.x); if (n % 4 === 2) q.cue('effort', q.hero.x); q.shake(1); }, done: q => { q.cue('bellhit', q.hero.x, .7); q.over = true; q.say({ k: 'end' }); } });
}
/** The bell glows. He strikes it, and its voice goes over into his blade. What that costs him he sees at once. */
export function strikesIt(w: World, comes: () => Script) {
  w.quiet = true; const g = w.giant!, y = w.yard!; y.edge = false; w.gifts.delete('bell');
  y.put({ name: 'bell', x: g.x - g.face * -34, z: g.z, how: 'strike', near: 44, done: q => { q.quiet = false; y.edge = true; q.gifts.add('bell'); q.rage = Math.max(q.rage, 60); q.say({ k: 'won', gift: 'bell' }); q.play(comes()); } });
}
/** Either he has the key already, or it lies where the other one's hand was. His hook lies where it fell. */
export function morrowEnds(w: World, spared: boolean) {
  if (w.stretch?.drum) { w.stretch.wins?.(w); return; }
  rest(w); const m = w.morrow!, y = w.yard!, h = w.hero, keep = (x: number) => Math.max(70, Math.min(w.wide - 90, x)), side = m.x > w.wide / 2 ? -1 : 1;
  if (!y.bag.has('key')) y.put({ name: 'key', pic: 'key', x: keep(m.x + m.face * HOLDS.x), z: Math.min(70, m.z + 3), y: 8, near: 30, waits: () => (y.get('key')?.age ?? 0) < LET, done: q => { y.bag.add('key'); q.cue('gkey', h.x); q.cue('mpick', h.x); if (spared) q.mood = 'hope'; } });
  y.put({ name: 'hook', pic: 'hook', x: keep(m.x - side * 92), z: 40, near: 30, done: q => { q.gifts.add('chain'); q.cue('hchain', h.x); q.cue('hcatch', h.x); q.rage = Math.max(q.rage, 60); q.say({ k: 'won', gift: 'chain', ulti: 'line' }); y.later(70, r => r.say({ k: 'mine', n: 2 })); y.later(128, theSmith); } });
  y.put({ name: 'bars', far: 917, x: 0, back: true, how: 'hold', need: 96, near: 40, stays: true, needs: q => !y.bag.has('key') ? 'i_key' : !q.gifts.has('chain') ? 'i_hook' : '', each: (q, me, n) => { if (n === 0) q.cue('jkeys', me.x); if (n % 4 === 1) q.cue('chaul', me.x); if (n % 5 === 0) q.lad?.lift(q, me.x); q.shake(1); }, done: q => { q.cue('cgate', q.hero.x); q.shake(5); q.lad?.free(); way(q, { far: 917, near: 30, waits: undefined });  } });
}
/** Whoever has just struck strikes once more; he is not to pick it up with that. */
const LET = 40;
/** He stands there and doesn't know any more what he has come for. The boy knows where they have to go. */
function theSmith(w: World) { const l = w.lad, h = w.hero; if (!l) return; l.go(h.x + (l.a.x < h.x ? -46 : 46), Math.max(4, h.z - 6), 'call', 2.95); w.yard!.later(40, q => { l.does(q, 'call', h.x > l.a.x ? 1 : -1); q.voice('boy_smith'); }); w.yard!.later(240, () => l.free()); }
/** On his knees he holds out a plate of iron with the hand of a child in it. Then the iron is stronger than he was. */
export function sevrinEnds(w: World) {
  rest(w); w.hot = 0; const s = w.sevrin!, y = w.yard!, h = w.hero, side = s.face;
  y.put({ name: 'plate', pic: 'plate', x: s.x + side * 34, z: s.z + 1, y: 22, near: 34, done: q => { y.bag.add('plate'); q.cue('vcrack', h.x); q.cue('hchain', h.x); q.play(smallHand()); } });
  way(w, { far: 1036, near: 34, needs: () => y.bag.has('plate') ? '' : 'i_hand' });
}
/** Her hand lies on his blade and presses it down. He lets her. She has nothing to give him but this: he will know it again. */
export function veyraEnds(w: World) {
  rest(w); const v = w.veyra!, y = w.yard!; let said = false;
  y.put({ name: 'laid', x: v.x, z: v.z, how: 'guard', need: 230, near: 78, each: (q, me, n) => { if (!said) { said = true; q.voice('veyra_put'); } if (n % 6 === 4) q.cue('cloth', me.x, .8); },
    done: q => { q.cue('yhum', v.x, .8); q.set(v, 'fade'); y.later(150, r => r.play(nobodyHolds())); } });
}
