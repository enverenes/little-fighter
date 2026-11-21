import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, GRAB_DIST, GRAB_HOLD, comboScale, type HitParams } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT, type Intent } from '../src/input';
import { resolveGrabs, throwDamage, grabStrikeDamage } from '../src/grab';
import { Brain } from '../src/ai';
import { Match } from '../server/match';

const def = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const idle: Intent = { ...EMPTY_INTENT };
const hit = (_a: Fighter, b: Fighter, p: HitParams) => { b.takeHit(p); };

/** One simulation tick in the same order as the game and the server: updates, then grabs. */
function step(fs: Fighter[], intents: Intent[] = [], enemies = (a: Fighter, b: Fighter) => a !== b) {
  fs.forEach((f, i) => f.update(intents[i] ?? idle));
  resolveGrabs(fs, enemies, hit);
}

function caughtPair() {
  const a = new Fighter('A', def('ronin'), 500, 400, 1);
  const v = new Fighter('V', def('kaito'), 560, 400, -1);
  v.state = 'dizzy'; v.t = 0;
  for (let i = 0; i < 30 && a.state !== 'catching'; i++) step([a, v], [{ ...idle, moveX: 1 }]);
  return { a, v };
}

test('walking into a dizzy enemy catches it; a standing enemy cannot be caught', () => {
  const { a, v } = caughtPair();
  assert.equal(a.state, 'catching'); assert.equal(v.state, 'caught');
  assert.equal(a.grabbed, v); assert.equal(v.grabbedBy, a);
  assert.equal(v.x, a.x + GRAB_DIST); assert.equal(v.z, a.z); assert.equal(v.facing, -1);

  const b = new Fighter('B', def('ronin'), 500, 400, 1), w = new Fighter('W', def('kaito'), 560, 400, -1);
  for (let i = 0; i < 40; i++) step([b, w], [{ ...idle, moveX: 1 }]);
  assert.notEqual(b.state, 'catching'); assert.equal(w.grabbedBy, null);
});

test('grab strikes keep the victim held; the third knocks it down and frees the catcher', () => {
  const { a, v } = caughtPair();
  for (let n = 1; n <= 3; n++) {
    const hp = v.hp, scale = comboScale(v.comboHits);
    step([a, v], [{ ...idle, attack: true }]);
    assert.equal(a.state, 'catchpunch');
    for (let i = 0; i < 30 && a.state === 'catchpunch'; i++) step([a, v]);
    assert.equal(v.hp, hp - Math.max(1, Math.round(grabStrikeDamage(a, n === 3) * scale)), 'grab strikes scale like any combo hit');
    if (n < 3) { assert.equal(v.state, 'caught'); assert.equal(a.state, 'catching'); }
  }
  assert.equal(v.state, 'fall'); assert.equal(a.state, 'idle');
  assert.equal(a.grabbed, null); assert.equal(v.grabbedBy, null);
});

test('jump throws forward; the body takes the throw damage when it lands', () => {
  const { a, v } = caughtPair();
  step([a, v], [{ ...idle, jump: true }]);
  assert.equal(a.state, 'throwing');
  for (let i = 0; i < 20 && v.state === 'caught'; i++) step([a, v]);
  assert.equal(v.state, 'fall'); assert.equal(v.thrownBy, a); assert.ok(v.vx > 0); assert.ok(v.x > a.x);
  const hp = v.hp, from = v.x;
  for (let i = 0; i < 60 && v.thrownBy; i++) step([a, v]);
  assert.equal(v.thrownBy, null);
  assert.equal(v.hp, hp - throwDamage(a));
  assert.ok(v.x - from > 120, `thrown ${v.x - from}px`);
  for (let i = 0; i < 200 && v.state !== 'idle'; i++) step([a, v]);
  assert.equal(v.state, 'idle'); assert.equal(a.state, 'idle');
});

test('back + jump turns the catcher around and throws the other way', () => {
  const { a, v } = caughtPair();
  step([a, v], [{ ...idle, jump: true, moveX: -1 }]);
  for (let i = 0; i < 20 && v.state === 'caught'; i++) step([a, v]);
  assert.equal(a.facing, -1); assert.ok(v.vx < 0); assert.ok(v.x < a.x);
});

test('the hold times out, and mashing shortens it', () => {
  const { a, v } = caughtPair();
  for (let i = 0; i < GRAB_HOLD + 2; i++) step([a, v]);
  assert.equal(a.state, 'idle'); assert.equal(a.grabbed, null);
  assert.notEqual(v.state, 'caught'); assert.equal(v.grabbedBy, null);

  const m = caughtPair();
  let ticks = 0;
  while (m.v.state === 'caught' && ticks < GRAB_HOLD) { step([m.a, m.v], [idle, { ...idle, attack: ticks % 2 === 0 }]); ticks++; }
  assert.ok(ticks < GRAB_HOLD / 2, `broke free after ${ticks} ticks`);
});

test('touch: the thumb can stay on the stick — attack strikes, jump throws toward the stick', () => {
  const { a, v } = caughtPair();
  step([a, v], [{ ...idle, moveX: 1, runX: 1, attack: true }]);
  assert.equal(a.state, 'catchpunch', 'attack with the stick held forward is a strike, not a throw');
  for (let i = 0; i < 30 && a.state === 'catchpunch'; i++) step([a, v], [{ ...idle, moveX: 1, runX: 1 }]);
  step([a, v], [{ ...idle, moveX: 1, runX: 1, jump: true }]);
  assert.equal(a.state, 'throwing'); assert.equal(a.throwDir, 1);
});

test('a run into a dizzy enemy catches it, as a pushed touch stick runs', () => {
  const a = new Fighter('A', def('kade'), 400, 400, 1);
  const v = new Fighter('V', def('sora'), 560, 400, -1);
  v.state = 'dizzy';
  step([a, v], [{ ...idle, moveX: 1, runX: 1 }]);
  assert.equal(a.state, 'run');
  for (let i = 0; i < 40 && a.state !== 'catching'; i++) step([a, v], [{ ...idle, moveX: 1, runX: 1 }]);
  assert.equal(a.state, 'catching'); assert.equal(v.state, 'caught');
});

test('a stick held in the run ring is not a struggle; taps and flicks are', () => {
  const held = caughtPair();
  let ticks = 0;
  while (held.v.state === 'caught' && ticks < GRAB_HOLD + 5) { step([held.a, held.v], [idle, { ...idle, moveX: -1, runX: -1 }]); ticks++; }
  // Only the first push counts (one struggle); holding it there adds nothing
  assert.ok(ticks > GRAB_HOLD - 10, `holding the stick freed the victim after ${ticks} ticks`);
  const flick = caughtPair();
  ticks = 0;
  while (flick.v.state === 'caught' && ticks < GRAB_HOLD) { step([flick.a, flick.v], [idle, { ...idle, moveX: ticks % 4 < 2 ? 1 : -1 }]); ticks++; }
  assert.ok(ticks < GRAB_HOLD / 2, `flicking broke free after ${ticks} ticks`);
});

test('a catcher knocked out of the hold releases its victim', () => {
  const { a, v } = caughtPair();
  assert.equal(a.takeHit({ damage: 6, fromX: a.x - 40, knockdown: false }), 'hurt');
  step([a, v]);
  assert.equal(a.grabbed, null); assert.equal(v.grabbedBy, null); assert.equal(v.state, 'hurt');
});

test('a thrown body crashes into another enemy of the thrower, never a teammate', () => {
  const a = new Fighter('A', def('bastion'), 500, 400, 1);
  const v = new Fighter('V', def('kaito'), 560, 400, -1);
  const foe = new Fighter('Foe', def('kade'), 640, 400, -1);
  const ally = new Fighter('Ally', def('sora'), 610, 400, -1);
  const team = new Map([[a, 0], [ally, 0], [v, 1], [foe, 1]]);
  const enemies = (x: Fighter, y: Fighter) => team.get(x) !== team.get(y);
  const fs = [a, v, foe, ally];
  v.state = 'dizzy';
  for (let i = 0; i < 30 && a.state !== 'catching'; i++) step(fs, [{ ...idle, moveX: 1 }], enemies);
  assert.equal(v.state, 'caught');
  step(fs, [{ ...idle, jump: true, moveX: 1 }], enemies);
  for (let i = 0; i < 20 && v.state === 'caught'; i++) step(fs, [], enemies);
  assert.equal(v.thrownBy, a);
  for (let i = 0; i < 60 && v.thrownBy; i++) step(fs, [], enemies);
  assert.ok(foe.hp < foe.maxHp, 'the foe in the path is hit');
  assert.equal(ally.hp, ally.maxHp, 'teammates are never hit');
});

test('the online match resolves catches and throws on the server', () => {
  const m = new Match('1v1', [{ id: '0', fighter: 'ronin', team: 0 }, { id: '1', fighter: 'kaito', team: 1 }]);
  m.intro = 0;
  const [a, v] = m.fighters;
  a.x = 700; v.x = 760; a.z = v.z = 400; a.facing = 1; v.state = 'dizzy'; v.t = 0;
  for (let i = 0; i < 30 && a.state !== 'catching'; i++) { m.input(0, { ...EMPTY_INTENT, moveX: 1 }); m.tick(); }
  assert.equal(a.state, 'catching'); assert.equal(v.state, 'caught');
  assert.equal(m.state(1).fighters[1].state, 'caught');
  m.input(0, { ...EMPTY_INTENT, jump: true, moveX: 1 }); m.tick();
  for (let i = 0; i < 90 && (v.state === 'caught' || v.thrownBy); i++) m.tick();
  assert.ok(v.hp < v.maxHp); assert.equal(v.grabbedBy, null);
});

test('the bot struggles when held and strikes or throws when holding', () => {
  const brain = new Brain(5);
  const { a, v } = caughtPair();
  let struggled = false;
  for (let i = 0; i < 20; i++) if (brain.think(v, a).attack) struggled = true;
  assert.ok(struggled);
  a.t = 10;
  assert.equal(brain.think(a, v).attack, true);
});
