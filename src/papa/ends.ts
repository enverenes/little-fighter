// What stands in each place, and what is left to do there when the fight is over (yard.ts has the rules).
// Whatever can be done in the street is done in the street: tale.ts only has what a street can't show.
import type { Script } from './scenes';
import type { Thing } from './yard';
import type { World } from './world';

/** Her things, and one of his own. Each of them lies a little off the way, and gives him something back. */
export const FINDS = ['shoe', 'slate', 'shackles', 'toy', 'doll', 'ribbon'] as const;
export type Find = typeof FINDS[number];
/** What one of them is worth: so much more he can take. */
export const WORTH = 5;
/** He has picked up something that was hers. */
export function found(w: World, name: Find) { const h = w.hero; h.max += WORTH; h.hp = Math.min(h.max, h.hp + 30); w.say({ k: 'found', name }); w.say({ k: 'mend', x: h.x, z: h.z }); w.cue('under', h.x); }
const lies = (w: World, name: Find, x: number, z: number, more: Partial<Thing> = {}) => { if (!w.finds.includes(name)) w.yard!.put({ name, pic: name, x, z, near: 20, done: q => { found(q, name); q.yard!.later(26, r => r.voice(name === 'shackles' ? 'papa_breathe' : name === 'doll' || name === 'shoe' ? 'girl_papa' : 'girl_hum', name !== 'shackles')); }, ...more }); };

/** Until the last of them lies still, nothing here can be used. */
const fought = (w: World) => !w.quiet;
/** An opening in a wall: he walks up to it and in. */
const way = (w: World, t: Partial<Thing>) => w.yard!.put({ name: 'way', how: 'go', back: true, near: 24, stays: true, waits: fought, ...t });
/** A gate that has to be pushed open first. */
const gate = (w: World, far: number, shut: string, open: string, cues: readonly [push: string, gives: string], t: Partial<Thing> = {}) => w.yard!.put({
  name: 'gate', pic: shut, then: open, far, back: true, how: 'hold', need: 74, near: 34, stays: true, waits: fought, each: (q, me, n) => { if (n % 3 === 0) q.cue(cues[0], me.x, .9); if (n % 4 === 1) q.cue('effort', q.hero.x); q.shake(1); },
  done: (q, me) => { q.cue(cues[1], me.x); q.shake(6); way(q, { far, x: me.x, waits: undefined, near: 26 }); }, ...t,
});
/** Everything a scene does, but he can walk while it happens. */
export function meanwhile(w: World, s: Script) { for (const b of s.beats) w.yard!.later(Math.max(1, b.at), b.act); s.done(w); }

/** Before anything has happened: what stands there from the beginning. */
export function furnish(w: World, o: { intro?: boolean; first?: boolean }) {
  const p = w.place, y = w.yard!;
  if (w.ruin || w.gale) return;
  if (p === 'village') { way(w, { pic: 'hull', x: 2778 }); lies(w, 'shoe', 706, 4); }
  if (p === 'wreck') { way(w, { pic: 'plank', far: 994 }); lies(w, 'slate', 716, 2); }
  if (p === 'church') y.edge = true;
  if (p === 'cells' && w.out === null) { way(w, { pic: 'steps', far: 1024, near: 30, done: q => { q.cue('wade', q.hero.x); q.cue('seaplunge', q.hero.x); } }); lies(w, 'shackles', 268, 3); }
  if (p === 'cells' && w.out !== null) {
    gate(w, 1022, 'door', 'door1', ['jkeys', 'jdoor']);
    if (!w.finds.includes('doll')) w.yard!.put({ name: 'cell', pic: 'door', then: 'door1', far: 493, back: true, how: 'hold', need: 60, near: 26, stays: true, each: (q, me, n) => { if (n % 3 === 0) q.cue('jkeys', me.x); }, done: (q, me) => { q.cue('jdoor', me.x); lies(q, 'doll', me.x + 14, 3); } });
  }
  if (p === 'foundry') { anvil(w); gate(w, 1000, 'iron', 'iron1', ['cgate', 'clift'], { need: 96, needs: q => q.yard!.bag.has('shard') || !o.first ? '' : 'i_shard' }); }
  if (p === 'bridge') { y.edge = true; quills(w, !!o.first); lies(w, 'ribbon', 1286, 0); }
  if (p === 'sea') { y.edge = true; boat(w, !!o.first && !!o.intro); }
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
      done: r => { r.cue('quench', x); r.flash(.4); iron.gone = 40; y.things = y.things.filter(q2 => q2 !== iron); y.put({ name: 'blade', pic: 'shard', x: x - 8, z: 7, y: 36, near: 34, waits: () => (y.get('blade')?.age ?? 0) < 20, done: s => { y.bag.add('shard'); s.arm = 'shard'; s.cue('qcut', x); s.cue('qstab', x); s.say({ k: 'won', arm: 'shard' }); s.yard!.later(40, v => v.voice('girl_hum', true)); } }); } });
  } });
}
/* ---------- the feathers ---------- */
/** Two of them stand in the stones, and one in his own shoulder. */
function quills(w: World, first: boolean) {
  if (!first) return; const y = w.yard!, x = 2440;
  y.put({ name: 'quills', pic: 'quills', x, z: 10, how: 'mash', need: 3, near: 32, waits: fought, each: (q, _t, n) => { q.cue(n < 3 ? 'xcatch' : 'kclaw', x); q.shake(n < 3 ? 2 : 4); if (n === 3) { q.cue('hurt', q.hero.x); q.say({ k: 'spark', x: q.hero.x, z: q.hero.z, y: 38, dir: -q.hero.face, kind: 'blood', big: false }); } }, done: q => { q.arm = 'quill'; q.say({ k: 'won', arm: 'quill' }); q.yard!.later(30, r => r.cue('ycry', r.cam + 700)); } });
}
/* ---------- the boat ---------- */
/** His own boat has waited for him out there all this time. */
function boat(w: World, first: boolean) {
  const y = w.yard!, x = 118;
  y.put({ name: 'boat', pic: 'boat', then: 'boat1', x, z: 0, back: true, stays: true, how: 'hold', need: 100, near: 44, waits: () => !first, each: (q, me, n) => { if (n % 5 === 0) q.cue('adrag', me.x); if (n % 4 === 2) q.cue('effort', q.hero.x); if (n % 6 === 3) q.cue('creak', me.x); q.shake(1); }, done: q => { q.cue('ground', x); q.shake(8); q.wet(x, 8, 4); q.arm = 'anchor'; q.say({ k: 'won', arm: 'anchor' }); } }).pic = first ? 'boat' : 'boat1';
}

/* ---------- when somebody large has fallen ---------- */
/** Out of the bell comes the song. He has to lift it to see what is under it. */
export function underTheBell(w: World) {
  rest(w); const g = w.giant!, y = w.yard!; y.edge = false; y.later(170, q => { q.mood = 'hope'; q.voice('girl_song', true); });
  y.put({ name: 'rim', x: g.x - g.face * -34, z: g.z, how: 'hold', need: 104, near: 58, each: (q, me, n) => { if (n % 4 === 0) q.cue('creak', me.x); if (n % 4 === 2) q.cue('effort', q.hero.x); q.shake(1); }, done: q => { q.cue('bellhit', q.hero.x, .7); q.over = true; q.say({ k: 'end' }); } });
}
/** The bell glows. He strikes it, and its voice goes over into his blade. */
export function strikesIt(w: World, comes: () => Script) {
  w.quiet = true; const g = w.giant!, y = w.yard!; y.edge = false; w.gifts.delete('bell');
  y.put({ name: 'bell', x: g.x - g.face * -34, z: g.z, how: 'strike', near: 44, done: q => { q.quiet = false; y.edge = true; q.gifts.add('bell'); q.rage = Math.max(q.rage, 60); q.say({ k: 'won', gift: 'bell' }); q.play(comes()); } });
}
/** The wheel turns once more, and a chain comes down with his key on it. His hook lies where it fell. */
export function morrowEnds(w: World, spared: boolean) {
  rest(w); const m = w.morrow!, y = w.yard!, h = w.hero, keep = (x: number) => Math.max(70, Math.min(w.wide - 90, x)), side = m.x > w.wide / 2 ? -1 : 1;
  w.cue('gwheel', m.x);
  y.put({ name: 'key', pic: 'key', x: keep(m.x + side * 78), z: 22, y: 30, hangs: true, near: 24, waits: () => (y.get('key')?.age ?? 0) < LET, done: q => { y.bag.add('key'); q.cue('gkey', h.x); q.cue('mpick', h.x); q.yard!.later(50, r => r.voice(spared ? 'papa_breathe' : 'demon_good')); if (spared) q.yard!.later(190, r => { r.mood = 'hope'; r.voice('girl_hum', true); }); } });
  y.put({ name: 'hook', pic: 'hook', x: keep(m.x - side * 92), z: 40, near: 30, done: q => { q.gifts.add('chain'); q.cue('hchain', h.x); q.cue('hcatch', h.x); q.rage = Math.max(q.rage, 60); q.say({ k: 'won', gift: 'chain', ulti: 'line' }); } });
  y.put({ name: 'bars', far: 917, x: 0, back: true, how: 'hold', need: 96, near: 40, stays: true, needs: () => y.bag.has('key') ? '' : 'i_key', each: (q, me, n) => { if (n === 0) q.cue('jkeys', me.x); if (n % 4 === 1) q.cue('chaul', me.x); q.shake(1); }, done: q => { q.cue('cgate', q.hero.x); q.shake(5); way(q, { far: 917, near: 30, waits: undefined }); } });
}
const LET = 58;
/** On his knees he holds out a plate of iron with the hand of a child in it. Then the iron is stronger than he was. */
export function sevrinEnds(w: World) {
  rest(w); w.hot = 0; const s = w.sevrin!, y = w.yard!, h = w.hero, side = s.face;
  y.put({ name: 'plate', pic: 'plate', x: s.x + side * 34, z: s.z + 1, y: 22, near: 34, done: q => { y.bag.add('plate'); q.cue('vcrack', h.x); q.cue('hchain', h.x); q.voice('sevrin_mercy'); y.later(330, r => r.voice('girl_hum', true)); } });
  way(w, { far: 1036, near: 34, needs: () => y.bag.has('plate') ? '' : 'i_hand' });
  const falls = (q: World) => { if (y.bag.has('plate') && Math.abs(q.hero.x - s.x) > 90 && s.move !== 'crumble') q.set(s, 'crumble'); else y.later(12, falls); }; y.later(120, falls);
}
/** Her hand lies on his blade. As long as he holds it still, the storm goes over into it. */
export function veyraEnds(w: World) {
  rest(w); const v = w.veyra!, y = w.yard!; let said = false;
  y.put({ name: 'laid', x: v.x, z: v.z, how: 'guard', need: 250, near: 78, each: (q, me, n) => { if (!said) { said = true; q.voice('veyra_put'); } if (n % 5 === 4) { q.cue('yspark', q.hero.x); q.storm.lit = Math.max(q.storm.lit, 6 + me.part * 16); q.say({ k: 'spark', x: q.hero.x + q.hero.face * 26, z: q.hero.z, y: 10 + me.part * 26, dir: q.hero.face, kind: 'iron', big: false }); q.shake(1 + me.part * 3); } },
    done: q => { q.storm.lit = 60; q.cue('ybolt', q.hero.x); q.flash(.8); q.shake(9); q.gifts.add('storm'); q.say({ k: 'won', gift: 'storm' }); q.set(v, 'fade'); y.later(70, r => { r.over = true; r.say({ k: 'end' }); }); } });
}
