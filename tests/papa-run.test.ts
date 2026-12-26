// The run and the three levels: which way there is, what lies on it, what a scar does, who waits at the end, and what stays.
import assert from 'node:assert/strict';
import test from 'node:test';
import { crowds, LEVELS, type Hard } from '../src/papa/hard';
import { isSmall } from '../src/papa/moves';
import { known, LANDS, LAYERS, marks, mendRun, offers, onward, setOut, signsOf, spoils, street, take, TROVE, ways, WHATS, WHENS, WORN, type Prize, type Run } from '../src/papa/run';
import { FRESH, mend } from '../src/papa/save';
import { SIGNS } from '../src/papa/signs';
import { HOLD, STREET, WAVES, WIDTH, World, type Beat, type Pad } from '../src/papa/world';
import { goThrough } from './papa-player';

const REST: Pad = { x: 0, z: 0, attack: false, jump: false, guard: false, rage: false };
const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const HIT = { dmg: 60, from: 0, to: 0, depth: 0, push: 1, stop: 0 } as const;
function gather(w: World, ticks: number, pad: (i: number) => Pad = () => REST) { const out: Beat[] = []; for (let i = 0; i < ticks; i++) { w.step(pad(i)); out.push(...w.beats); w.beats = []; } return out; }
/** Every run there is: many seeds, everything open or nothing, always the first or always the second way. */
function* runs() { for (let s = 1; s <= 60; s++) for (const had of [0, 60, 200]) for (const side of [0, 1]) yield { r: setOut(s * 977, had, 'sword'), side }; }
/** Before the keeper of one land, or on its street. */
function at(land: Run['way'] & object, layer: number, lair: boolean, more: Partial<Run> = {}) { const r = { ...setOut(5, 200, 'sword'), layer, lair, way: land, ...more }, w = new World(lair ? LANDS[land.land].lair : LANDS[land.land].street, { run: r, seed: 3 }); gather(w, 70); return w; }
const shore = { land: 'shore', gives: 'scar', grim: false } as const, sea = { land: 'sea', gives: 'heart', grim: false } as const;

test('every way leads through four different lands and ends in the sea', () => {
  const seen = new Set<string>();
  for (const { r, side } of runs()) {
    for (let i = 0; i < LAYERS; i++) {
      if (!r.way) { const two = ways(r); assert.equal(two.length, 2); assert.equal(two[0].land === two[1].land, r.known.filter(k => k in LANDS && !r.been.includes(k as 'sea')).length < 2, 'another place, as long as there is one'); assert.notEqual(two[0].gives, two[1].gives); assert.deepEqual(two, ways(r), 'the same way, however often he looks'); for (const q of two) assert.ok(r.known.includes(q.land) && !r.been.includes(q.land)); r.way = two[side]; }
      assert.equal(onward(r, 80, 10), false); assert.equal(onward(r, 80, 10), i === LAYERS - 1);
    }
    assert.equal(r.been[4], 'sea'); assert.equal(new Set(r.been).size, LAYERS); seen.add(r.been.join());
  }
  assert.ok(seen.size > 40, `only ${seen.size} different ways`);
});
test('whoever comes out of the ground does it on the street, more of them the further he is, and only the light needs water', () => {
  const crowd = Array(LAYERS).fill(0);
  for (const { r, side } of runs()) for (let i = 0; i < LAYERS; i++) {
    if (!r.way) r.way = ways(r)[side]; const all = street(r), place = LANDS[r.way.land].street; assert.equal(all.length, 3); assert.deepEqual(all, street(r));
    for (const w of all) { assert.ok(w.foes.length >= 2 && w.at + 420 < WIDTH[place], `${place} ${w.at}`); crowd[i] += w.foes.length; for (const [x, z, after, who] of w.foes) { assert.ok(isSmall(who) && z >= 0 && z <= STREET.depth && after >= 0 && Math.abs(x) < 300); if (who === 'lurer') assert.equal(place, 'sea'); } }
    assert.equal(all[2].foes.some(f => f[4]), r.way.grim); onward(r, 80, 10); onward(r, 80, 10);
  }
  for (let i = 1; i < LAYERS - 1; i++) assert.ok(crowd[i] > crowd[i - 1], crowd.join()); // in the sea they are fewer, but heavier
});
test('he is only ever offered what he can find by now, and never the same thing twice in a row', () => {
  const of = (p: Prize) => p.k === 'scar' ? [p.when, p.what] : p.k === 'more' && p.of !== 'heart' ? [p.of] : p.k === 'arm' ? [p.arm] : [];
  for (const { r, side } of runs()) for (let i = 0; i < LAYERS; i++) {
    if (!r.way) r.way = ways(r)[side];
    for (const l of [offers(r, 0), offers(r, 1), offers(r, 2), spoils(r)]) { const names = l.map(p => signsOf(p).signs.join()); assert.equal(new Set(names).size, names.length); for (const p of l) { for (const k of of(p)) assert.ok(r.known.includes(k), k); for (const s of signsOf(p, r).signs) assert.ok(SIGNS[s], s); if (p.k === 'arm') assert.notEqual(p.arm, r.arm); if (p.k === 'gift') assert.ok(!r.gifts.includes(p.gift)); } if (l.length) take(r, l[side % l.length]); }
    assert.ok(offers(r, 1).length > 1 && offers(r, 2).length > 0 && spoils(r).length === 3); assert.ok(r.gifts.length <= WORN && r.scars.every(s => s.n <= 3)); onward(r, 80, 10); onward(r, 80, 10);
  }
});
test('what he has done opens one thing after the other, for good', () => {
  assert.equal(known(0).length + TROVE.length, known(9999).length); TROVE.forEach((t, i) => { assert.ok(!i || t.at > TROVE[i - 1].at); assert.ok(!known(t.at - 1).includes(t.opens) && known(t.at).includes(t.opens) && SIGNS[t.sign]); });
  const r = setOut(1, 0, 'sword'); assert.equal(marks(r, false), 0); r.fights = 4; r.keepers = 1; assert.equal(marks(r, false), 7); assert.equal(marks(r, true), 17);
});
test('a run that was put away comes back as it was, and a broken one does not', () => {
  const r = setOut(77, 60, 'shard', 2); r.way = ways(r)[0]; for (const p of offers(r, 0)) take(r, p); onward(r, 61.4, 20); const s = mend(JSON.parse(JSON.stringify({ ...FRESH, run: r, tries: 4, wins: [1, 0, 2], marks: 60, start: 'quill', hard: 2 })));
  assert.deepEqual(s.run, r); assert.equal(s.tries, 4); assert.deepEqual(s.wins, [1, 0, 2]); assert.equal(s.start, 'quill'); assert.equal(s.hard, 2);
  for (const bad of [{ layer: 9 }, { arm: 'gun' }, { scars: [{ when: 'never', what: 'life', n: 1 }] }, { way: { land: 'moon', gives: 'scar', grim: false } }, { hp: 'x' }, { lair: true, way: null }, { more: null }, { hard: 4 }]) assert.equal(mendRun({ ...r, ...bad }), null, JSON.stringify(bad));
  const old = mend({ v: 3, at: 'sea' }); assert.equal(old.run, null); assert.equal(old.hard, 1); assert.deepEqual(old.wins, [0, 0, 0]); assert.equal(mend({ start: 'anchor', marks: 0 }).start, 'sword', 'not yet found');
});
test('after a fight lights stand on the street: he takes one, the others go out, and the way is open', () => {
  const w = at(shore, 0, false); w.hero.x = 420; for (let i = 0; i < 900 && !w.lights.length; i++) { w.step(REST); w.hero.hp = 100; if (i % 20 === 0) w.foes().forEach(f => w.hurt(f, HIT, w.hero, 1)); }
  assert.equal(w.lights.length, 3); assert.equal(w.run!.fights, 1); w.beats = []; const l = w.lights[1]; gather(w, 40); w.hero.x = l.x; w.hero.z = l.z; const out = gather(w, 60, i => press({ attack: i === 3 }));
  assert.ok(out.some(b => b.k === 'took')); assert.equal(w.lights.length, 0); assert.equal(w.run!.scars.length + w.run!.more.edge + w.run!.more.hide + w.run!.more.wing + w.run!.more.breath, 1);
});
test('somebody larger than life takes more, hits harder and is worth two rewards', () => {
  const w = at({ land: 'gaol', gives: 'heart', grim: true }, 2, false); w.wave = 1; w.hero.x = 1340; for (let i = 0; i < 500 && !w.actors.some(a => a.grim); i++) { w.step(REST); w.hero.hp = 100; }
  const g = w.actors.find(a => a.grim)!; assert.ok(g && g.max > 100 && isSmall(g.who)); for (let i = 0; i < 2500 && !w.lights.length; i++) { w.step(REST); w.hero.hp = 100; if (i % 20 === 0) w.foes().forEach(f => w.hurt(f, { ...HIT, breaks: true }, w.hero, 1)); }
  assert.equal(w.lights.length, 1, w.foes().map(f => f.who + f.move).join()); gather(w, 40); const pick = () => { const l = w.lights.find(q => !q.gone)!; w.hero.x = l.x; w.hero.z = l.z; gather(w, 90, i => press({ attack: i === 30 })); }; const most = w.run!.most; pick(); assert.equal(w.run!.most, most + 20); assert.equal(w.hero.max, most + 20);
});
test('every reason goes with every effect, and all of them do something', () => {
  for (const when of WHENS) for (const what of WHATS) {
    const w = at(shore, 1, false, { scars: [{ when, what, n: 2 }], hp: 50 }); w.hero.x = 420; w.hero.z = 40; gather(w, 200); w.hero.hp = 50; w.rage = 10; w.hot = 0; w.quills.all.length = 0; w.peals.length = 0; w.storm.falls.length = 0; const f = w.foes()[0]; assert.ok(f); f.x = w.hero.x + 60; f.z = 40;
    w.scars!.on(w, when, f.x, f.z); const did = { life: w.hero.hp > 50, rage: w.rage > 10, bolt: w.storm.falls.length > 0, fire: w.hot > 0, ring: w.peals.length > 0, iron: w.quills.all.length > 0 }; assert.ok(did[what], `${when} ${what}`); assert.equal(w.scars!.lit?.when, when);
  }
});
test('a second heart catches him once', () => {
  const w = at(shore, 0, false); w.run!.more.breath = 1; w.scene = null; const by = w.actors[0]; w.hurt(w.hero, { ...HIT, dmg: 500 }, { ...by, who: 'fisher', id: 99 }, 1); assert.ok(w.hero.hp > 0 && w.run!.more.breath === 0);
  gather(w, 200); w.hurt(w.hero, { ...HIT, dmg: 500 }, { ...by, who: 'fisher', id: 99 }, 1); assert.ok(w.hero.hp <= 0);
});
test('on a run the keepers have nothing left to tell: they fight, fall, and leave three things behind', () => {
  for (const land of ['shore', 'ship', 'gaol', 'forge', 'span'] as const) {
    const w = at({ land, gives: 'scar', grim: false }, 0, true), k = w.boss!, said: string[] = []; assert.equal(k.who, LANDS[land].keeper); assert.ok(k.max < new World(LANDS[land].lair, land === 'ship' ? { wave: HOLD.length } : {}).boss!.max);
    for (let i = 0; i < 4000 && !w.lights.length; i++) { w.step(REST); w.hero.hp = 100; for (const b of w.beats) if (b.k === 'voice') said.push(b.name); w.beats = []; if (i % 40 === 0 && !w.scene && k.hp > 0) w.hurt(k, HIT, w.hero, 1); }
    assert.ok(k.hp <= 0 && w.lights.length === 3, land); assert.deepEqual(said.filter(v => !/^(girl_hum|papa_)/.test(v)), [], `${land}: ${said}`);
    gather(w, 40); const l = w.lights[0]; w.hero.x = l.x; w.hero.z = l.z; const out = gather(w, 200, i => press({ attack: i === 30 })); assert.ok(out.some(b => b.k === 'cleared'), land); if (LANDS[land].gift) assert.deepEqual(w.run!.gifts, [LANDS[land].gift]);
  }
});
test('at the end he stands there himself, with every weapon he ever had, and lays them down', () => {
  const w = at(sea, 4, true), t = w.twin!, arms: string[] = [], moves = new Set<string>(); assert.equal(w.child, null); assert.equal(w.boss, t); let ended = false;
  for (let i = 0; i < 9000 && !ended; i++) { w.step(REST); w.hero.hp = w.hero.max; moves.add(t.move); if (arms[arms.length - 1] !== w.himself.arm) arms.push(w.himself.arm); ended = w.beats.some(b => b.k === 'end'); w.beats = []; if (i % 70 === 0 && !w.scene && t.hp > 0) w.hurt(t, { ...HIT, dmg: 40, breaks: true }, w.hero, -1); }
  assert.ok(ended); assert.deepEqual(arms, ['sword', 'shard', 'quill', 'anchor']); for (const m of ['sink', 'rise', 'dying']) assert.ok(moves.has(m), m); assert.ok(moves.size > 12, [...moves].join());
});
test('three levels: how deep their blows go, how many come, and nothing else about the way', () => {
  const lost = ([0, 1, 2] as Hard[]).map(hard => { const w = new World('village', { hard, seed: 5 }); w.scene = null; w.hurt(w.hero, { ...HIT, dmg: 20 }, { ...w.hero, who: 'fisher', id: 99 }, 1); return 100 - w.hero.hp; }); assert.deepEqual(lost, LEVELS.map(l => 20 * l.wound));
  const n = ([0, 1, 2] as Hard[]).map(h => crowds(WAVES, h).reduce((a, w) => a + w.foes.length, 0)); assert.ok(n[0] < n[1] && n[1] < n[2]); assert.equal(crowds(WAVES, 1), WAVES); assert.ok(([0, 2] as Hard[]).every(h => crowds(WAVES, h).length === WAVES.length));
});
test('a fair player wins every run on a calm sea, some on a rough one, few on a wild one, and none of them ever gets stuck', () => {
  const TRIES = [14, 28, 14], won = ([0, 1, 2] as Hard[]).map(hard => { let n = 0; for (let s = 1; s <= TRIES[hard]; s++) { const g = goThrough(s, { hard, marks: s % 2 * 200, arm: (['sword', 'shard', 'quill', 'anchor'] as const)[s % 2 ? s % 4 : 0] }); assert.ok(!g.how.startsWith('stuck'), `${hard} ${s} ${g.how}`); if (g.won) n++; } return n / TRIES[hard]; });
  assert.ok(won[0] > .9 && won[1] > .2 && won[1] < won[0] && won[2] < won[1], won.join());
});
