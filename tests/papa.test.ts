import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { MOMENT_CUES, MOVES, type Small } from '../src/papa/moves';
import { LINES, Pact } from '../src/papa/pact';
import { FRESH, POINTS, mend, reached, win } from '../src/papa/save';
import { ROUND, Sound } from '../src/papa/sound';
import { PICTURES, TALES } from '../src/papa/tale';
import { TIMES, ULTIS } from '../src/papa/ulti';
import { REST, World, type Actor, type Arm, type Beat, type Pad } from '../src/papa/world';
import { fight } from './papa-player';

const list = JSON.parse(readFileSync('public/papa/sound/list.json', 'utf8')) as { takes: Record<string, number>; loops: Record<string, number> };
const frames = JSON.parse(readFileSync('public/papa/art/frames.json', 'utf8')) as Record<string, Record<string, number[]>>;
const press = (p: Partial<Pad>): Pad => ({ ...REST, ...p });
const all = Object.entries(MOVES).flatMap(([who, moves]) => Object.entries(moves).map(([name, move]) => ({ who, name, move })));
function gather(w: World, ticks: number, pad: (i: number) => Pad = () => REST) { const out: Beat[] = []; for (let i = 0; i < ticks; i++) { w.step(pad(i)); out.push(...w.beats); w.beats = []; } return out; }

test('every move of every character has its own sound', () => {
  for (const { who, name, move } of all) assert.ok(move.hum || move.steps.some(s => s.cue?.length), `${who} ${name} is silent`);
});
test('every sound a move asks for exists, in every take', () => {
  const cues = new Set([...MOMENT_CUES, ...all.flatMap(({ move }) => move.steps.flatMap(s => s.cue ?? []))]);
  for (const c of cues) { assert.ok(list.takes[c] > 0, `no takes of ${c}`); for (let i = 1; i <= list.takes[c]; i++) assert.ok(existsSync(`public/papa/sound/${c}_${i}.mp3`), `${c}_${i}`); }
  for (const { move } of all) if (move.hum) assert.ok(list.loops[move.hum] > 0 && existsSync(`public/papa/sound/loop_${move.hum}.mp3`));
});
test('every spoken line and picture exists', () => {
  const code = ['world', 'main', 'scenes', 'gaoler', 'snare', 'smith'].map(f => readFileSync(`src/papa/${f}.ts`, 'utf8')).join('');
  for (const m of code.matchAll(/voice\('(\w+)'/g)) assert.ok(existsSync(`public/papa/sound/voice_${m[1]}.mp3`), m[1]);
  for (const { who, name, move } of all) for (const s of move.steps) assert.ok(frames[who][s.pic], `${who} ${name} ${s.pic}`);
});
test('every story picture and everything heard over it exists, in order and in time', () => {
  for (const p of PICTURES) assert.ok(existsSync(`public/papa/art/${p}.webp`), p);
  for (const [name, t] of Object.entries(TALES)) {
    t.notes.forEach((n, i) => {
      assert.ok(n.at < t.len && (!i || n.at >= t.notes[i - 1].at), `${name} ${n.at}`);
      if (n.cue) assert.ok(list.takes[n.cue] !== undefined, n.cue); if (n.loop) assert.ok(list.loops[n.loop] > 0, n.loop); if (n.voice) assert.ok(existsSync(`public/papa/sound/voice_${n.voice}.mp3`), n.voice);
    });
    t.shots.forEach((s, i) => assert.ok(i ? s.at > t.shots[i - 1].at : s.at === 0, `${name} ${s.pic}`));
  }
});
test('nothing leaves the speakers above full scale, however loud it gets', () => {
  const c = ROUND.curve(); for (let i = 1; i < c.length; i++) assert.ok(c[i] >= c[i - 1]); assert.ok(c[c.length - 1] <= .95 && c[0] >= -.95);
  assert.ok(Math.abs(ROUND.bend(.5) - .5) < 1e-9, 'normal loudness stays untouched');
});
test('the story never writes a word on the screen', () => {
  for (const f of readdirSync('src/papa')) assert.doesNotMatch(readFileSync('src/papa/' + f, 'utf8'), /fillText|strokeText|innerText|textContent/, f);
  assert.equal(readFileSync('papa.html', 'utf8').replace(/<head>[\s\S]*<\/head>/, '').replace(/<[^>]+>/g, '').trim(), '');
});

const duel = () => { const w = new World('church', { seed: 3 }); w.set(w.hero, 'idle'); w.giant!.wait = 1e9; w.hero.z = w.giant!.z; w.hero.x = w.giant!.x - 80; w.beats = []; return w; };
test('four quick presses run through four different cuts', () => {
  const w = duel(), seen: string[] = [];
  for (let i = 0; i < 190; i++) { w.step(press({ attack: i % 8 === 0 })); if (seen[seen.length - 1] !== w.hero.move) seen.push(w.hero.move); }
  assert.deepEqual(seen.slice(0, 4), ['cut1', 'cut2', 'cut3', 'slam']); assert.ok(w.giant!.hp < w.giant!.max - 50);
});
test('attacking out of a roll carries him through his enemy, attacking in the air turns him over once', () => {
  const w = duel(), from = w.hero.x, before = w.giant!.hp, seen = new Set<string>(); w.step(press({ guard: true, x: 1 }));
  for (let i = 0; i < 110; i++) { w.step(press({ attack: i === 8 })); seen.add(w.hero.move); }
  assert.ok(seen.has('dash')); assert.ok(w.hero.x - from > 120, 'passed through'); assert.ok(w.giant!.hp <= before - 18, 'two cuts');
  const v = duel(), air: string[] = []; v.step(press({ jump: true }));
  for (let i = 0; i < 120; i++) { v.step(press({ attack: i === 8 })); if (air[air.length - 1] !== v.hero.move) air.push(v.hero.move); }
  assert.deepEqual(air.slice(-4), ['dive', 'plunge', 'crash', 'idle']);
});
for (const kind of ULTIS) test(`his full bar, "${kind}": nobody can touch him, nothing small survives it, and he ends on his feet`, () => {
  const w = duel(), g = w.giant!, before = g.hp, seen: string[] = [], T = TIMES[kind], first = kind === 'hand' ? TIMES.hand.shut : kind === 'line' ? TIMES.line.fall : TIMES.shade.blows[0]; w.ulti = kind; w.rage = 100; w.set(g, 'slam');
  for (let i = 0; i < 240; i++) {
    const t = w.great?.t; w.step(press({ rage: i === 0 })); if (seen[seen.length - 1] !== w.hero.move) seen.push(w.hero.move);
    if (t !== undefined && t < first) assert.equal(g.hp, before, 'no blow before its time'); if (i > T.over) { assert.equal(w.great, null); assert.equal(g.y, 0, 'he stands on the street again'); break; }
  }
  assert.deepEqual(seen, [kind, 'idle']); assert.ok(before - g.hp > 55 && before - g.hp < 90, String(before - g.hp)); assert.equal(w.hero.hp, 100);
  const v = new World('village', { seed: 5 }); v.scene = null; v.wave = 1; for (const x of [90, 150, 230]) v.drown(v.hero.x + x, 20 + x / 5, 38); for (let i = 0; i < 110; i++) { v.step(REST); v.hero.hp = 100; }
  v.ulti = kind; v.rage = 100; for (let i = 0; i < T.over + 90; i++) v.step(press({ rage: i === 0 })); assert.equal(v.foes().length, 0); assert.equal(v.actors.length, 1, 'their bodies are gone'); assert.equal(v.hero.hp, 100);
});
test('a roll passes through the slam, a raised blade at the right moment throws it back', () => {
  const hit = (act: (w: World, pic: string, t: number) => Pad) => { const w = duel(); w.set(w.giant!, 'slam'); for (let i = 0; i < 140; i++) w.step(act(w, w.now(w.giant!).pic, w.giant!.t)); return w; };
  assert.ok(hit(() => REST).hero.hp < 100, 'standing still hurts');
  assert.equal(hit((_, pic, t) => press(pic === 'b15' && t > 1 ? { guard: true, x: 1 } : {})).hero.hp, 100, 'rolled');
  let stagger = false; const p = hit((w, pic) => { stagger ||= w.giant!.move === 'hurt'; return press({ guard: pic === 'b15' || pic === 'b16' || pic === 'b17' }); });
  assert.equal(p.hero.hp, 100, 'parried'); assert.ok(stagger, 'the bell reels');
});
test('the ring of a toll must be jumped', () => {
  const ring = (jump: boolean) => { const w = duel(); w.phase = 2; w.hero.x = w.giant!.x - 180; w.set(w.giant!, 'toll'); for (let i = 0; i < 140; i++) { const r = w.rings[0]; w.step(press({ jump: jump && !!r && 180 - r.r < 38 })); } return w.hero.hp; };
  assert.ok(ring(false) < 100); assert.equal(ring(true), 100);
});
test('half beaten, the bell lets him hear her, and the father answers with rage', () => {
  const w = duel(); w.giant!.hp = w.giant!.max / 2 + 1; w.hurt(w.giant!, { dmg: 5, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, w.hero, 1);
  const b = gather(w, 1100), said = b.filter(x => x.k === 'voice').map(x => (x as { name: string }).name);
  assert.deepEqual(said, ['girl_hum', 'girl_scream', 'demon_hear']); assert.equal(w.phase, 2); assert.equal(w.mood, 'rage'); assert.ok(b.some(x => x.k === 'cue' && x.name === 'scream'));
});
test('skipping a scene leaves the same fight behind, without its voices', () => {
  const w = new World('village', { intro: true, seed: 1 }); w.step(REST); w.beats = []; w.skip();
  assert.equal(w.scene, null); assert.equal(w.hero.move, 'idle'); assert.equal(w.mood, 'hope'); assert.equal(w.beats.filter(b => b.k === 'voice').length, 0);
});

test('he stays on his feet: after his blows, after what his full bar does, and after the bell has fallen', () => {
  const low = (pic: string) => /^grief/.test(pic) || /^d(8|11|14|17|20|23|49|5\d)$/.test(pic) && pic !== 'd58';
  for (const [name, m] of Object.entries(MOVES.hero)) for (const s of m.steps) assert.ok(!low(s.pic), `${name} ${s.pic}`);
  const w = duel(), g = w.giant!; w.hero.x = g.x - 190; w.hurt(g, { dmg: 999, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, w.hero, 1);
  const seen = new Set<string>(), said: string[] = [];
  for (let i = 0; i < 1100 && !w.over; i++) { w.step(REST); seen.add(w.hero.move); for (const b of w.beats) if (b.k === 'voice') said.push(b.name); w.beats = w.beats.filter(b => b.k === 'end'); }
  assert.deepEqual([...seen].sort(), ['hurt', 'idle', 'walk']); assert.deepEqual(said, ['boss_heard', 'girl_song']); assert.ok(Math.abs(g.x - w.hero.x) < 120, 'he walked to her voice'); assert.ok(w.beats.some(b => b.k === 'end'));
});
test('the being makes its offer, and he takes it before the chains break', () => {
  const said = TALES.deal.notes.filter(n => n.voice).map(n => n.voice), free = TALES.deal.shots.find(s => s.pic === 'cell-free')!;
  assert.deepEqual(said, ['demon_lives', 'girl_hum', 'demon_price', 'papa_take', 'demon_good']);
  assert.ok(TALES.deal.notes.every(n => !n.voice || n.at < free.at)); assert.ok(TALES.deal.notes.some(n => n.cue === 'pact'));
});
test('the being whispers rarely: once in the village, never over a fight or a scene, and not at every fall', () => {
  for (const l of Object.values(LINES)) assert.ok(existsSync(`public/papa/sound/voice_${l}.mp3`), l);
  const w = new World('village', { seed: 4 }), p = new Pact(), heard = (ticks: number) => { let n = 0; for (let i = 0; i < ticks; i++) if (p.listen(w)) n++; return n; };
  assert.equal(heard(3000), 0); w.wave = 1; w.locked = true; assert.equal(heard(3000), 0, 'not while he fights');
  w.locked = false; w.play({ len: 9999, beats: [], done: () => {} }); assert.equal(heard(3000), 0, 'not over a scene'); w.scene = null; assert.equal(heard(6000), 1);
  assert.deepEqual([1, 2, 3, 4, 5].map(() => p.fallen()), [LINES.up, null, null, LINES.up, null]);
});

const clear = (who: Small, dx: number, o: { gifts?: string[]; seed?: number; arm?: Arm } = {}) => { // the two of them alone on an open street
  const w = new World('village', { seed: o.seed ?? 5, gifts: o.gifts, arm: o.arm }); w.scene = null; w.wave = 4; for (let i = 0; i < 80; i++) w.step(REST); w.hero.x = 700; w.cam = 380; const f = w.drown(700 + dx, w.hero.z, undefined, who); f.x = 700 + dx; while (f.move === 'rise') w.step(REST); w.hero.hp = 100; w.hero.face = dx > 0 ? 1 : -1; return { w, f, h: w.hero };
};
test('a hound sinks to the ground before it springs; a cut in that moment stops it, a blade held up at the last moment throws it down', () => {
  const leap = (pad: (w: World, f: Actor) => Pad) => { const { w, f, h } = clear('hound', 120); f.wait = 0; const seen = new Set<string>(); for (let i = 0; i < 400 && !(seen.has('skid') || seen.has('floor') || seen.has('dying')); i++) { w.step(pad(w, f)); seen.add(f.move); } return { hp: h.hp, seen }; };
  const still = leap(() => REST); assert.ok(still.hp < 100 && still.seen.has('spring'));
  const back = leap((w, f) => press({ guard: f.move === 'leap' && Math.abs(f.x - w.hero.x) < 52 })); assert.equal(back.hp, 100); assert.ok(back.seen.has('thrown'));
});
test('a harpoon pulls him in; it can be stepped aside, jumped, blocked, or sent back into its owner', () => {
  const shot = (pad: (w: World) => Pad) => { const { w, f, h } = clear('whaler', 230); w.set(f, 'cast'); const x = h.x, seen = new Set<string>(); let pulled = 0; for (let i = 0; i < 170; i++) { w.step(pad(w)); seen.add(h.move); pulled = Math.max(pulled, h.x - x); } return { hp: h.hp, foe: f.hp, pulled, bolts: w.bolts.length, f, seen }; };
  const near = (w: World) => { const b = w.bolts[0]; return b?.state === 'out' ? b.x - w.hero.x : 999; };
  const hit = shot(() => REST); assert.equal(hit.hp, 89); assert.ok(hit.pulled > 40, String(hit.pulled)); assert.equal(hit.bolts, 0, 'hauled back');
  assert.equal(shot(w => press({ jump: near(w) < 95 })).hp, 100, 'jumped'); assert.equal(shot(w => press(near(w) < 200 ? { z: -1 } : {})).hp, 100, 'stepped aside');
  const held = shot(() => press({ guard: true })); assert.ok(held.hp >= 98 && held.pulled < 5 && held.seen.has('block'), 'blocked');
  const back = shot(w => press({ guard: near(w) < 60 })); assert.equal(back.hp, 100); assert.ok(back.foe <= 34 - 30, 'his own iron');
});
test('nothing gets through the door from the front; a heavy blow opens it, and his back is bare', () => {
  const { w, f, h } = clear('bearer', 46), push = (dmg: number, breaks = false) => { h.x = f.x + f.face * 40; f.freeze = 0; w.hurt(f, { dmg, from: 0, to: 0, depth: 0, push: 0, stop: 0, breaks }, h, -f.face); };
  f.wait = 999; push(20); assert.equal(f.hp, 66); assert.equal(f.move, 'block'); for (let i = 0; i < 30; i++) w.step(REST);
  push(20, true); assert.equal(f.move, 'open'); assert.equal(f.hp, 58); push(10); assert.equal(f.hp, 45, 'open, and it hurts more'); assert.equal(f.move, 'open');
  while (f.move === 'open') w.step(REST); h.x = f.x - f.face * 40; w.hurt(f, { dmg: 10, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, h, f.face); assert.equal(f.hp, 35, 'from behind');
});
test('the bell he won stuns every small one it reaches, breaks open the door, costs a part of his bar, and answers nobody who has not won it', () => {
  const ring = (gifts: string[], rage: number) => { const { w, f, h } = clear('bearer', 150, { gifts }), g = w.drown(h.x - 90, 30, undefined, 'fisher'); while (g.move === 'rise') { w.step(REST); f.wait = 99; } h.hp = 100; w.rage = rage; for (let i = 0; i < 70; i++) { f.wait = g.wait = 99; w.step(press({ guard: true, attack: i === 6 })); } return { w, f, g }; };
  const a = ring(['bell'], 50); assert.ok(a.w.rung); assert.ok(a.g.daze > 20 && a.f.daze > 10, `${a.g.daze} ${a.f.daze}`); assert.equal(a.f.move, 'open'); assert.ok(a.w.rage < 40);
  const x = a.g.x; a.g.wait = 0; for (let i = 0; i < 15; i++) a.w.step(REST); assert.ok(Math.abs(a.g.x - x) < 1, 'it stands and hears nothing else');
  assert.ok(!ring([], 50).w.rung); assert.ok(!ring(['bell'], 20).w.rung);
});

/** Alone with the net-mender, after he has seen through her. */
function hold(set: (w: World, h: Actor, m: Actor) => void = () => {}, seed = 3) {
  const w = new World('wreck', { seed, wave: 2 }); gather(w, 185); const h = w.hero, m = w.mender!; h.x = w.cam + 260; h.z = 34; m.x = h.x + 120; m.z = 34; m.face = -1; m.wait = 999; w.set(m, 'idle'); w.set(h, 'idle'); h.face = 1; set(w, h, m); return { w, h, m };
}
test('her net closes around him until he tears it or waits long enough; it can be cut, rolled under, or sent back over her', () => {
  const thrown = (pad: (i: number, w: World) => Pad = () => REST) => { const { w, h, m } = hold((w, _, m) => w.set(m, 'cast')); let was = false; for (let i = 0; i < 90; i++) { w.step(pad(i, w)); m.wait = 999; was ||= h.move === 'caught'; } return { w, h, m, was }; };
  const a = thrown(); assert.ok(a.was, 'standing still he is caught');
  const free = (press1: boolean) => { const { w, h } = hold(); w.mender!.hp = 1e6; w.snare.catch(w); let i = 0; while (h.move === 'caught' && i < 400) { w.step(press({ attack: press1 && i % 6 < 3 })); w.mender!.x = w.cam + 600; w.set(w.mender!, 'idle'); i++; } return i; };
  const quick = free(true), slow = free(false); assert.ok(quick < 45 && slow > 150 && slow < 220, `${quick} ${slow}`);
  const near = (w: World, d: number) => w.snare.nets.some(n => n.state === 'air' && Math.abs(n.x - w.hero.x) < d);
  const cut = thrown((i, w) => press({ attack: near(w, 74) })); assert.ok(!cut.was && cut.h.hp === 100, 'cut out of the air');
  const roll = thrown((i, w) => press({ guard: near(w, 60), x: near(w, 60) ? 1 : 0 })); assert.ok(!roll.was, 'rolled under');
  let back = false; const parry = hold((w, _, m) => w.set(m, 'cast')); for (let i = 0; i < 120; i++) { parry.w.step(press({ guard: near(parry.w, 34) || parry.w.hero.move === 'guard' })); back ||= parry.m.move === 'hurt'; } assert.ok(back, 'thrown back over her');
});
test('she comes down where he stood; whoever moves finds her needle stuck in the planks', () => {
  const drop = (go: boolean) => { const { w, h, m } = hold((w, _, m) => { m.wait = 0; w.snare.drops = 1; w.set(m, 'climb'); }); let stuck = 0, high = 0; for (let i = 0; i < 300 && !stuck; i++) { w.step(press({ x: go && m.move === 'fall' ? -1 : 0 })); high = Math.max(high, m.y); if (m.move === 'stuck') stuck = i; } for (let i = 0; i < 6; i++) w.step(REST); return { hp: h.hp, stuck, high }; };
  const stay = drop(false), away = drop(true); assert.ok(stay.stuck && stay.high > 100 && stay.hp < 100, JSON.stringify(stay)); assert.ok(away.stuck && away.hp === 100, JSON.stringify(away));
});
test('half beaten she puts out the lights: three children sit there, only one hums, and only the right one bleeds', () => {
  const dark = () => { const { w, h, m } = hold(); m.hp = m.max / 2 + 1; w.hurt(m, { dmg: 4, from: 0, to: 60, depth: 20, push: 1, stop: 1 }, h, 1); const seen: Beat[] = []; for (let i = 0; i < 400 && m.move !== 'huddle'; i++) { w.step(REST); seen.push(...w.beats); w.beats = []; } assert.equal(m.move, 'huddle'); assert.equal(w.phase, 2); assert.equal(w.snare.dark, 1); assert.ok(seen.some(b => b.k === 'cue' && b.name === 'mwail')); return { w, h, m, dolls: w.actors.filter(a => a.move === 'doll') }; };
  const strike = (w: World, h: Actor, at: Actor) => { h.x = at.x - 34; h.z = at.z; h.face = 1; w.set(h, 'cut1'); for (let i = 0; i < 40 && !h.struck.length; i++) w.step(REST); };
  const right = dark(); assert.equal(right.dolls.length, 2); const hums = gather(right.w, 180).filter((b): b is Extract<Beat, { k: 'cue' }> => b.k === 'cue' && b.name === 'mhum'); assert.ok(hums.length && hums.every(b => Math.abs(b.x - right.m.x) < 2), 'the hum comes from her');
  const hp = right.m.hp; strike(right.w, right.h, right.m); assert.ok(right.m.hp < hp && right.m.move === 'hurt'); right.w.step(REST); assert.ok(!right.w.actors.some(a => a.move === 'doll'), 'the others were never there'); assert.ok(right.w.snare.dark < 1);
  const wrong = dark(), before = wrong.m.hp; strike(wrong.w, wrong.h, wrong.dolls[0]); assert.equal(wrong.m.hp, before); assert.equal(wrong.h.move, 'caught'); assert.ok(wrong.m.y > 100, 'she is over him');
  const none = dark(); gather(none.w, 600); assert.ok(!none.w.actors.some(a => a.move === 'doll'), 'she does not wait for ever');
});
test('in the ship they drop out of the rigging, and whatever ends them in the air, they land', () => {
  const w = new World('wreck', { seed: 2, wave: 0 }); w.hero.x = 420; let high = 0; for (let i = 0; i < 90; i++) { w.step(REST); high = Math.max(high, ...w.actors.map(a => a.y)); } assert.ok(high > 150);
  const f = w.drown(w.hero.x + 90, 30); w.step(REST); f.y = 0; for (let i = 0; i < 5; i++) w.step(REST); assert.notEqual(f.move, 'tumble');
});
test('a jailer keeps the length of his chain between them: it drags him in, it can be jumped, blocked, or sent back', () => {
  const lash = (pad: (w: World, f: Actor) => Pad) => { const { w, f, h } = clear('jailer', 84); w.set(f, 'lash'); const x = h.x; let pulled = 0; for (let i = 0; i < 90; i++) { f.wait = 99; w.step(pad(w, f)); pulled = Math.max(pulled, h.x - x); } return { hp: h.hp, foe: f.hp, pulled }; };
  const now = (w: World, f: Actor) => w.now(f).pic === 'ja7' || w.now(f).pic === 'ja6';
  const hit = lash(() => REST); assert.ok(hit.hp < 100 && hit.pulled > 24, JSON.stringify(hit)); assert.equal(lash((w, f) => press({ jump: now(w, f) })).hp, 100, 'jumped');
  const held = lash(() => press({ guard: true })); assert.ok(held.hp >= 98 && held.pulled < 5, JSON.stringify(held));
});
test('he opens doors, but never more than the street can hold', () => {
  const { w, f } = clear('jailer', 200); for (let k = 0; k < 6; k++) { w.set(f, 'call'); for (let i = 0; i < 80; i++) { f.wait = 99; w.step(REST); w.hero.hp = 100; if (k === 0 && i === 79) assert.equal(w.actors.filter(a => a.who === 'wretch').length, 2); } }
  const v = clear('jailer', 200); v.f.poise = 0; let most = 0; for (let i = 0; i < 3000; i++) { v.w.step(REST); v.h.hp = 100; v.h.x = 700; most = Math.max(most, v.w.actors.filter(a => a.who === 'wretch').length); } assert.ok(most >= 2 && most <= 6, String(most));
});
test('wretches hold on to his legs until he tears loose; a blade in the way keeps them off, and shaking them off can end them', () => {
  const grab = (pad: (i: number) => Pad, hp = 20) => { const { w, f, h } = clear('wretch', 34); f.hp = hp; w.set(f, 'lunge'); let held = 0; for (let i = 0; i < 300; i++) { w.step(pad(i)); if (h.move === 'gripped') held++; else if (held) break; f.wait = 99; } for (let i = 0; i < 160; i++) { f.wait = 99; w.step(REST); } return { held, hp: h.hp, f }; };
  const free = grab(i => press({ attack: i > 30 && i % 6 < 3 })), slow = grab(() => REST); assert.ok(free.held > 4 && free.held < 60, String(free.held)); assert.ok(slow.held > 150 && slow.held < 230 && slow.hp < 100 && slow.hp > 60, JSON.stringify([slow.held, slow.hp]));
  assert.equal(grab(() => press({ guard: true })).held, 0, 'kept off'); const last = grab(i => press({ attack: i > 30 && i % 6 < 3 }), 4); assert.ok(last.f.gone || last.f.move === 'dying', `${last.f.move} ${last.f.hp}`);
});
test('nobody small waits where he cannot follow', () => {
  const w = new World('cells', { seed: 3 }); w.scene = null; w.hero.x = 440; for (let i = 0; i < 40; i++) w.step(REST); assert.ok(w.locked); const f = w.drown(500, 20, undefined, 'whaler'); f.x = w.cam - 80; for (let i = 0; i < 120; i++) { w.step(REST); w.hero.hp = 100; } assert.ok(f.x >= w.cam + 10, `${f.x} ${w.cam}`);
});

/** Alone with Morrow. */
function gaol(set: (w: World, h: Actor, m: Actor) => void = () => {}, seed = 3, gifts: string[] = []) { const w = new World('wheel', { seed, gifts }), h = w.hero, m = w.morrow!; for (let i = 0; i < 70; i++) { m.wait = 99; w.step(REST); } h.x = m.x - 200; h.z = m.z; h.face = 1; m.face = -1; w.set(m, 'idle'); m.wait = 999; set(w, h, m); return { w, h, m }; }
test('his hook brings the father to him, unless it is jumped, blocked, torn out in time, or sent back to its owner', () => {
  const cast = (pad: (w: World, i: number) => Pad) => { const { w, h, m } = gaol((w, _, m) => w.set(m, 'hook')); const seen = new Set<string>(); let near = 999; for (let i = 0; i < 260; i++) { w.step(pad(w, i)); seen.add(h.move); seen.add('m ' + m.move); near = Math.min(near, m.x - h.x); if (m.move === 'idle' || m.move === 'walk') { m.wait = 999; } } return { hp: h.hp, foe: m.hp, max: m.max, seen, near, hook: w.gaol.hook }; };
  const gap = (w: World) => w.gaol.hook?.state === 'out' ? w.gaol.hook.x - w.hero.x : 999;
  const hit = cast(() => REST); assert.ok(hit.seen.has('dragged') && hit.seen.has('m snap') && hit.near < 90 && hit.hp < 85, JSON.stringify([...hit.seen, hit.near, hit.hp])); assert.equal(hit.hook, null, 'hauled back');
  const jump = cast(w => press({ jump: gap(w) < 120 })); assert.ok(!jump.seen.has('dragged') && jump.hp === 100, 'jumped'); const held = cast(() => press({ guard: true })); assert.ok(!held.seen.has('dragged') && held.hp >= 98, 'blocked');
  const torn = cast((w, i) => press({ attack: w.hero.move === 'dragged' && i % 4 < 2 })); assert.ok(torn.seen.has('dragged') && !torn.seen.has('m snap') && torn.hp > 85, JSON.stringify([...torn.seen, torn.hp]));
  const back = cast(w => press({ guard: gap(w) < 50 })); assert.equal(back.hp, 100); assert.ok(back.max - back.foe >= 16 && back.seen.has('m hurt'), 'his own hook');
});
test('a chain of the room rattles before its hook comes, and whoever is in the air or in another lane is not hit', () => {
  const run = (pad: (w: World) => Pad) => { const { w, h } = gaol(); w.gaol.release(w); assert.equal(w.gaol.runners.length, 1); let first = 0; for (let i = 1; i < 200; i++) { w.step(pad(w)); w.morrow!.wait = 999; if (!first && h.hp < 100) first = i; } assert.equal(w.gaol.runners.length, 0); return { hp: h.hp, first }; };
  const near = (w: World) => w.gaol.runners.some(r => r.wait <= 0 && Math.abs(r.x - w.hero.x) < 95), stay = run(() => REST); assert.ok(stay.hp < 100 && stay.first > 60, JSON.stringify(stay));
  assert.equal(run(w => press({ jump: near(w) })).hp, 100, 'jumped'); assert.equal(run(w => press({ z: w.gaol.runners.some(r => r.wait < 16) ? -1 : 0 })).hp, 100, 'stepped aside');
});
test('beaten, he kneels and begs: a blade that rests lets him live, five more blows do not', () => {
  const beg = () => { const s = gaol((w, h, m) => { w.phase = 2; m.hp = 3; h.x = m.x - 50; }); s.w.hurt(s.m, { dmg: 9, from: 0, to: 0, depth: 0, push: 0, stop: 1 }, s.h, 1); assert.ok(s.w.gaol.plea && s.m.hp > 0); return s; };
  const a = beg(), seen = new Set<string>(), said: string[] = []; let end = false; for (let i = 0; i < 1500 && !end; i++) { a.w.step(REST); seen.add(a.m.move); for (const b of a.w.beats) { if (b.k === 'voice') said.push(b.name); end ||= b.k === 'end'; } a.w.beats = []; }
  assert.ok(end); assert.equal(a.w.gaol.mercy, true); assert.ok(['kneel', 'beg', 'give'].every(m => seen.has(m)), [...seen].join()); assert.ok(said.includes('morrow_please') && said.includes('girl_hum')); assert.equal(a.h.hp, 100, 'he never lifts a hand again');
  const b = beg(); end = false; seen.clear(); for (let i = 0; i < 2500 && !end; i++) { b.w.step(press({ attack: i % 12 < 3 })); seen.add(b.m.move); end = b.w.beats.some(x => x.k === 'end'); b.w.beats = []; } assert.ok(end); assert.equal(b.w.gaol.mercy, false); assert.ok(seen.has('struck') && seen.has('dying') && !seen.has('give'), [...seen].join());
});
test('the chain he takes from him: the small ones come to him, to whoever is bigger he goes himself, and it answers nobody who has not won it', () => {
  const pull = (who: Small, gifts: string[], rage = 50) => { const { w, f, h } = clear(who, 170, { gifts }); f.wait = 999; w.rage = rage; const seen = new Set<string>(), x = h.x; for (let i = 0; i < 90; i++) { w.step(press({ guard: i < 12, jump: i === 6 })); seen.add(h.move); if (seen.has('reel') && h.move === 'idle') break; } return { w, f, h, seen, gap: Math.abs(f.x - h.x), went: Math.abs(h.x - x) }; };
  for (const who of ['jailer', 'whaler', 'wretch'] as const) { const a = pull(who, ['chain']); assert.ok(a.seen.has('reel') && a.gap < 60 && a.f.daze > 20 && a.went < 10, `${who} ${[...a.seen]} ${a.gap} ${a.f.daze}`); assert.ok(a.w.roped && a.w.rage < 45); }
  assert.ok(!pull('jailer', []).seen.has('toss')); assert.ok(!pull('jailer', ['chain'], 8).seen.has('toss'), 'not without the strength for it');
  const { w, h, m } = gaol(w => { w.rage = 40; }, 3, ['chain']), before = m.hp, seen = new Set<string>(); for (let i = 0; i < 90; i++) { m.wait = 999; w.step(press({ guard: i < 12, jump: i === 6 })); seen.add(h.move); } assert.ok(seen.has('ride') && seen.has('touch') && m.x - h.x < 90 && before - m.hp >= 15, `${[...seen]} ${m.x - h.x} ${before - m.hp}`); assert.equal(h.y, 0);
});
test('the way out remembers what he did: whoever was spared is followed by no wretch', () => {
  const met = (out: boolean) => { const w = new World('cells', { seed: 3, out, gifts: ['bell', 'chain'] }), who = new Set<string>(); w.waves.forEach(v => v.foes.forEach(f => who.add(f[3] ?? ''))); return who; };
  assert.ok(!met(true).has('wretch') && met(false).has('wretch'));
});

test('a fair player gets through the village and the ship; the bell can be beaten, and can beat him', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8], v = seeds.map(s => fight('village', s)), n = seeds.map(s => fight('wreck', s)), c = seeds.map(s => fight('church', s)), f = seeds.map(s => fight('church', s, { flood: true }));
  assert.ok(v.filter(r => r.how === 'cleared').length >= 7 && v.every(r => r.how !== 'stuck'), JSON.stringify(v)); assert.ok(f.filter(r => r.how === 'end').length >= 6 && f.every(r => r.how !== 'stuck'), JSON.stringify(f)); assert.ok(c.every(r => r.how !== 'stuck'), JSON.stringify(c));
  assert.ok(n.filter(r => r.how === 'cleared').length >= 4 && n.every(r => r.how !== 'stuck'), JSON.stringify(n));
  const won = c.filter(r => r.how === 'end').length; assert.ok(won >= 3 && won < c.length, JSON.stringify(c));
});
test('a fair player gets through the prison, past Morrow, and out again', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8], gifts = ['bell', 'chain'], n = seeds.map(s => fight('cells', s)), m = [...seeds, 9, 10, 11, 12].map(s => fight('wheel', s)), o = seeds.flatMap(s => [fight('cells', s, { out: true, gifts }), fight('cells', s, { out: false, gifts })]);
  assert.ok(n.filter(r => r.how === 'cleared').length >= 7 && n.every(r => r.how !== 'stuck'), JSON.stringify(n)); assert.ok(o.filter(r => r.how === 'cleared').length >= 14 && o.every(r => r.how !== 'stuck'), JSON.stringify(o));
  const won = m.filter(r => r.how === 'end').length; assert.ok(won >= 6 && m.every(r => r.how !== 'stuck'), JSON.stringify(m));
});

/* ---------- the foundry ---------- */
const alight = (w: World, ticks = 300) => { w.hot = ticks; w.hero.step = 0; };
test('molten iron comes down where he stood: whoever moves is not hit, what lies there burns whoever stays, and a blade at the right moment sends it home', () => {
  const toss = (pad: (w: World, i: number) => Pad) => { const { w, f, h } = clear('ladler', 170); w.set(f, 'scoop'); let pools = 0; for (let i = 0; i < 150; i++) { f.wait = 999; w.step(pad(w, i)); pools = Math.max(pools, w.slag.pools.length); } return { hp: h.hp, foe: f, pools }; };
  const down = (w: World) => w.slag.blobs.some(b => !b.home && b.t > b.long - 7), stay = toss(() => REST), step = toss((w, i) => press({ z: i > 40 && i < 80 ? 1 : 0 })), back = toss(w => press({ guard: down(w) }));
  assert.ok(stay.pools === 1 && stay.hp < 86, `${stay.hp}`); assert.equal(step.hp, 100, 'stepped aside'); assert.ok(back.hp >= 98 && (back.foe.hp < 20 || back.foe.gone), `${back.hp} ${back.foe.hp}`);
  const { w, h } = clear('ladler', 260); w.slag.burn(h.x, h.z, 21, 400); for (let i = 0; i < 100; i++) w.step(REST); assert.ok(h.hp < 90 && h.hp > 60, String(h.hp)); const was = h.hp; alight(w); for (let i = 0; i < 100; i++) w.step(REST); assert.equal(h.hp, was, 'with the sword alight it is his own fire');
});
test('a husk feels nothing until the iron breaks; what was inside cannot fight and lies down by itself', () => {
  const { w, f, h } = clear('husk', 40), seen = new Set<string>(); f.wait = 9999; let i = 0; for (; i < 600 && f.move !== 'burst'; i++) { w.step(press({ attack: i % 8 === 0 })); f.wait = 9999; h.hp = 100; seen.add(f.move); if (f.move !== 'burst') assert.ok(!/hurt|thrown|floor/.test(f.move), f.move); }
  assert.ok(i > 60 && i < 400, String(i)); assert.equal(f.hp, 12); h.x = f.x - 260; for (i = 0; i < 700 && !f.gone; i++) { w.step(REST); seen.add(f.move); } assert.ok(f.gone && seen.has('bare') && seen.has('dying') && !seen.has('swing') && !seen.has('smash'), [...seen].join()); assert.equal(h.hp, 100);
});

/** Alone with Sevrin, who waits for as long as the test wants him to. */
function smith(place: 'crucible' | 'flooded' = 'crucible', arm: 'sword' | 'shard' = 'sword') { const w = new World(place, { seed: 3, arm }), h = w.hero, a = w.sevrin!; a.wait = 999; for (let i = 0; i < 70; i++) { a.wait = 999; w.step(REST); } h.x = a.x - 60; h.z = a.z; h.face = 1; a.face = -1; w.beats = []; return { w, h, a, deed(kind: 'cut' | 'roll' | 'jump') { const seen = new Set<string>(), hp = a.hp; for (let i = 0; i < 110; i++) { a.wait = 999; w.step(press(kind === 'cut' ? { attack: i === 0 } : kind === 'roll' ? { guard: i === 0, x: i === 0 ? Math.sign(a.x - h.x) : 0, attack: i === 9 } : { jump: i === 0, attack: i === 14 })); seen.add(h.move); if (h.move === 'idle') { h.x = a.x - 60; h.z = a.z; h.face = 1; } } w.rage = 0; return { seen, cost: h.hp, took: hp - a.hp }; } }; }
test('Sevrin counts: the third blow of the same kind is taken out of the air, another kind starts him over', () => {
  const a = smith(), said: string[] = []; const hear = () => { for (const b of a.w.beats) if (b.k === 'voice') said.push(b.name); a.w.beats = []; };
  assert.ok(a.deed('cut').took > 0); assert.equal(a.w.smith.marks, 1); hear(); assert.ok(a.deed('cut').took > 0); assert.equal(a.w.smith.marks, 2); hear(); const third = a.deed('cut'); hear(); assert.equal(third.took, 0); assert.ok(third.seen.has('seized') && third.seen.has('thrown') && a.h.hp < 90, `${[...third.seen]} ${a.h.hp}`); assert.deepEqual(said, ['sevrin_one', 'sevrin_two', 'sevrin_three']);
  const b = smith(); for (const k of ['cut', 'cut', 'roll', 'cut', 'cut', 'jump', 'cut'] as const) { const d = b.deed(k); assert.ok(d.took > 0 && !d.seen.has('seized'), `${k} ${d.took} ${[...d.seen]}`); } assert.equal(b.h.hp, 100);
});
test('two rounds with the short blade are one to him; a burning blade is one he should not have caught', () => {
  const a = smith('crucible', 'shard'); for (let i = 0; i < 4; i++) assert.ok(!a.deed('cut').seen.has('seized'), String(i)); assert.equal(a.w.smith.marks, 2); assert.ok(a.deed('cut').seen.has('seized'));
  const b = smith('flooded'); alight(b.w, 9999); b.deed('cut'); b.deed('cut'); let reeled = false; const hurt = b.w.set.bind(b.w); b.w.set = (x, m) => { reeled ||= x === b.a && m === 'hurt'; hurt(x, m); }; const d = b.deed('cut'); assert.ok(reeled && !d.seen.has('seized') && d.took > 0, `${reeled} ${d.took}`);
});
test('his fire runs along the lane the father stood in, the ring of his hammer must be jumped', () => {
  const pour = (pad: (w: World, i: number) => Pad) => { const { w, h, a } = smith(); h.x = a.x - 190; w.set(a, 'pour'); for (let i = 0; i < 130; i++) { w.step(pad(w, i)); if (a.move === 'idle') a.wait = 999; } return h.hp; }; assert.ok(pour(() => REST) < 90); assert.equal(pour((_, i) => press({ z: i > 32 && i < 60 ? -1 : 0 })), 100, 'stepped aside');
  const slam = (pad: (w: World) => Pad) => { const { w, h, a } = smith(); h.x = a.x - 150; w.set(a, 'slam'); for (let i = 0; i < 130; i++) { w.step(pad(w)); if (a.move === 'idle') a.wait = 999; } return h.hp; }; assert.ok(slam(() => REST) < 100); assert.equal(slam(w => press({ jump: w.rings.some(r => r.r > 34 && r.r < 50) })), 100, 'jumped');
});
test('half beaten he bows his head, and the floor takes the father: pulling makes it longer, never different', () => {
  const sink = (pad: (i: number) => Pad) => { const { w, h, a } = smith(), said: string[] = []; a.hp = a.max / 2 + 1; w.hurt(a, { dmg: 9, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, h, 1); let n = 0, end = false; for (; n < 2000 && !end; n++) { w.step(pad(n)); for (const b of w.beats) { end ||= b.k === 'end'; if (b.k === 'voice') said.push(b.name); assert.notEqual(b.k, 'lost'); } w.beats = []; } assert.ok(end && w.phase === 1 && h.move === 'gone' && h.hp > 0 && a.hp === a.max / 2 && said.includes('sevrin_sleep'), `${end} ${h.move} ${a.hp} ${said}`); return n; };
  const still = sink(() => REST), fought = sink(i => press({ attack: i % 8 < 3 })); assert.ok(fought > still + 60 && fought < still * 2, `${still} ${fought}`);
});
test('he comes back up through the floor with fire on his sword, and that is the end of the counting', () => {
  const w = new World('flooded', { seed: 3, intro: true }), seen = new Set<string>(), said: string[] = []; for (let i = 0; i < 900 && (w.scene || i < 5); i++) { w.step(REST); seen.add(w.hero.move); seen.add('s ' + w.sevrin!.move); for (const b of w.beats) if (b.k === 'voice') said.push(b.name); w.beats = []; }
  assert.ok(['under', 'burst', 's away', 's startle', 's shout'].every(m => seen.has(m)), [...seen].join()); assert.ok(said.includes('sevrin_counted') && w.hot > 0 && w.phase === 2 && w.sevrin!.hp === w.sevrin!.max / 2, `${said} ${w.hot}`);
  w.sevrin!.hp = 1; w.hurt(w.sevrin!, { dmg: 9, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, w.hero, 1); let end = false; for (let i = 0; i < 900 && !end; i++) { w.step(REST); end = w.beats.some(b => b.k === 'end'); w.beats = []; } assert.ok(end); assert.equal(w.now(w.sevrin!).pic, 'sd9', 'he still kneels when the picture of it begins');
});
test('the fire on his sword: it costs a part of his bar, burns on in whoever it hits, and answers nobody who has not won it', () => {
  const light = (gifts: string[], rage = 60) => { const { w, h } = clear('bearer', 260, { gifts }); w.rage = rage; for (let i = 0; i < 60; i++) w.step(press({ guard: i < 16, rage: i === 8 })); return { w, h }; };
  const a = light(['ember']); assert.ok(a.w.hot > 300 && a.w.rage < 40 && a.w.lit, `${a.w.hot} ${a.w.rage}`); assert.equal(light([]).w.hot, 0); assert.equal(light(['ember'], 10).w.hot, 0, 'not without the strength for it');
  const { w, f, h } = clear('jailer', 44); alight(w); w.hurt(f, { dmg: 4, from: 0, to: 0, depth: 0, push: 0, stop: 0 }, h, 1); const hp = f.hp; assert.ok(f.burn > 0); for (let i = 0; i < 100; i++) { f.wait = 999; w.step(REST); } assert.ok(f.hp < hp - 5, `${hp} ${f.hp}`);
});
test('the short blade: four quick cuts, three more in the air, one up out of a roll', () => {
  const run = (pad: (i: number) => Pad, ticks = 110) => { const { w, h } = clear('bearer', 260, { arm: 'shard' }), seen: string[] = []; for (let i = 0; i < ticks; i++) { w.step(pad(i)); if (seen[seen.length - 1] !== h.move) seen.push(h.move); } return seen; };
  assert.deepEqual(run(i => press({ attack: i % 8 === 0 }), 90).slice(0, 4), ['quick1', 'quick2', 'quick3', 'quick4']); assert.ok(run(i => press({ jump: i === 0, attack: i > 10 && i < 40 && i % 6 === 0 })).filter(m => m === 'skim').length >= 1); assert.ok(run(i => press({ guard: i === 0, x: i === 0 ? 1 : 0, attack: i === 9 })).includes('stab'));
});
test('a fair player gets through the foundry, past Sevrin with either blade, and past what is left of him', () => {
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], gifts = ['bell', 'chain'], won = (place: 'foundry' | 'crucible' | 'flooded', opts = {}) => { const r = seeds.map(s => fight(place, s, { gifts, ...opts })); assert.ok(r.every(x => x.how !== 'stuck'), JSON.stringify(r)); return r.filter(x => x.how !== 'lost').length; };
  const f = won('foundry'), c = won('crucible'), s = won('crucible', { arm: 'shard' }), r = won('flooded'), b = won('crucible', { stubborn: true }); assert.ok(f >= 8 && c >= 7 && s >= 6 && r >= 8, `${f} ${c} ${s} ${r}`); assert.ok(b < c, 'who always does the same is worse off');
});

test('what was saved comes back, and nothing broken or invented gets in', () => {
  for (const junk of [null, 3, 'x', [], { at: 'moon', wave: 99, music: 7, ultis: 'all', gifts: ['sword'] }]) { const m = mend(junk); assert.deepEqual({ ...m, wave: 0 }, { ...FRESH, wave: 0 }); assert.ok(m.wave <= 4); }
  const s = mend(null); reached(s, 'village', 3); assert.deepEqual([s.at, s.wave, s.reach], ['village', 3, 1]); reached(s, 'flood'); reached(s, 'flood'); assert.deepEqual(s.gifts, ['bell'], 'the bell is his, once');
  reached(s, 'home'); assert.deepEqual([s.at, s.wave, s.reach], ['home', 0, 4], 'going back keeps what he has seen'); assert.deepEqual(mend(JSON.parse(JSON.stringify(s))), s);
  assert.equal(mend({ at: 'church', reach: 2 }).reach, 3, 'saved before there was a ship'); assert.equal(mend({ at: 'home', reach: 3 }).reach, 4); assert.equal(mend({ at: 'home', reach: 1 }).reach, 1);
  assert.equal(mend({ chosen: 'shade' }).chosen, 'hand', 'only what he has won'); assert.equal(mend({ chosen: 'shade', ultis: ['shade'] }).chosen, 'shade');
  win(s, 'chain', 'line'); win(s, 'chain', 'line'); s.spared = false; s.roped = true; const again = mend(JSON.parse(JSON.stringify(s))); assert.deepEqual([again.gifts, again.ultis, again.spared, again.roped], [['bell', 'chain'], ['hand', 'line'], false, true]); assert.equal(mend({ spared: 'yes' }).spared, null);
  assert.deepEqual([mend({ v: 2, at: 'home', reach: POINTS.indexOf('out') }).reach, mend({ v: 2, at: 'out', reach: POINTS.indexOf('out') }).reach], [POINTS.indexOf('foundry'), POINTS.indexOf('out')], 'who had finished goes on from the foundry');
  assert.equal(mend({ arm: 'shard' }).arm, 'sword', 'only a blade he has'); const c = mend(null); reached(c, 'crucible'); assert.deepEqual([c.arms, c.arm, c.gifts], [['sword', 'shard'], 'shard', ['bell']]); reached(c, 'risen'); assert.ok(c.gifts.includes('ember'));
});

test('music asked for while the sounds are still being unpacked starts as soon as they are', async () => {
  let started = 0; const g = globalThis as Record<string, unknown>, was = [g.AudioContext, g.fetch];
  // Just enough of a sound card: everything can be connected to everything, and started loops are counted.
  const node = (more = {}): object => new Proxy(more, { get: (o: Record<string, unknown>, k: string) => k in o ? o[k] : o[k] = /^(connect)$/.test(k) ? (to: unknown) => to : k === 'start' ? () => { started++; } : Object.assign(() => {}, { value: 0, setTargetAtTime() {}, cancelScheduledValues() {} }) });
  const kind = (_: object, k: string) => k === 'currentTime' ? 0 : k === 'sampleRate' ? 100 : k === 'state' ? 'running' : k === 'resume' ? async () => {} : k === 'decodeAudioData' ? async () => ({ duration: 1 }) : k === 'createBuffer' ? (_: number, n: number) => ({ getChannelData: () => new Float32Array(n), length: n, numberOfChannels: 2 }) : k === 'then' ? undefined : () => node();
  g.AudioContext = function () { return new Proxy({}, { get: kind }); }; g.fetch = async (url: string) => ({ ok: true, json: async () => ({ takes: {}, loops: { theme: 4, sea: 4 } }), arrayBuffer: async () => new ArrayBuffer(8), url });
  try {
    const s = new Sound(); await s.load(() => {}); const up = s.wake(); s.loop('theme', 1); s.loop('sea', 1); s.loop('sea', 0); assert.deepEqual(s.playing(), ['theme']); assert.equal(started, 0);
    await up; assert.deepEqual(s.playing(), ['theme']); assert.equal(started, 1);
  } finally { [g.AudioContext, g.fetch] = was; }
});
