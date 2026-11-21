import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT, type Intent } from '../src/input';
import { meleeOverlaps, contactOrigin } from '../src/combat';
import { findPickup, PICK_REACH } from '../src/weapons';
import { Match } from '../server/match';

const def = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const idle: Intent = { ...EMPTY_INTENT };

/** A 3v3 on the server: slot 0 casts at a line of three enemies (slots 1, 3, 5 on team 1). */
function lineUp(fighter: string, gaps: number[]) {
  const members = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id, fighter: i === 0 ? fighter : 'bastion', team: i % 2 }));
  const m = new Match('3v3', members);
  m.intro = 0;
  const [me, , ally1, , ally2] = m.fighters;
  const foes = [m.fighters[1], m.fighters[3], m.fighters[5]];
  Object.assign(me, { x: 400, z: 410, facing: 1, mp: 100 });
  ally1.x = 60; ally2.x = 90; // out of the way
  foes.forEach((f, i) => Object.assign(f, { x: 400 + gaps[i], z: 410, facing: -1 }));
  return { m, me, foes };
}

test('Iai Slash cuts through a whole line of enemies, each once', () => {
  const { m, foes } = lineUp('ronin', [40, 80, 120]);
  const hp = foes.map((f) => f.hp);
  m.input(0, { ...idle, command: { dir: 'right', trigger: 'attack' } });
  for (let i = 0; i < 70; i++) { m.input(0, idle); m.tick(); }
  const hits = foes.filter((f, i) => f.hp < hp[i]);
  assert.equal(hits.length, 3, `hit ${hits.length} of 3`);
  for (const f of foes) assert.ok(f.hitSeq === 1, 'struck exactly once');
});

test('Furnace Rush runs over every enemy in its path', () => {
  const { m, foes } = lineUp('bastion', [60, 130, 200]);
  const hp = foes.map((f) => f.hp);
  m.input(0, { ...idle, command: { dir: 'right', trigger: 'attack' } });
  for (let i = 0; i < 90; i++) { m.input(0, idle); m.tick(); }
  assert.equal(foes.filter((f, i) => f.hp < hp[i]).length, 3);
});

test('Falcon Dive lands on two bodies at once and hits both', () => {
  // Find where the dive lands, then stand two enemies there
  const probe = new Fighter('K', def('kade'), 400, 410, 1); probe.mp = 100;
  probe.update({ ...idle, command: { dir: 'right', trigger: 'attack' } });
  let landX = 400;
  for (let i = 0; i < 120 && probe.state === 'dive'; i++) { probe.update(idle); if (probe.vy < 0 && probe.y < 25) landX = probe.x; }
  const k = new Fighter('K', def('kade'), 400, 410, 1); k.mp = 100;
  const foes = [new Fighter('A', def('ronin'), landX + 10, 404, -1), new Fighter('B', def('sora'), landX + 18, 418, -1)];
  k.update({ ...idle, command: { dir: 'right', trigger: 'attack' } });
  for (let i = 0; i < 120 && k.state === 'dive'; i++) {
    k.update(idle);
    for (const f of foes) {
      if (!k.canStrike(f) || !meleeOverlaps(k, f, k.attacking!)) continue;
      f.takeHit({ damage: 20, fromX: contactOrigin(k, f), knockdown: true });
      k.hitRegistered = true; k.hitVictims.add(f);
    }
  }
  assert.ok(foes.every((f) => f.state === 'fall'), foes.map((f) => f.state).join(','));
});

test('a punch still spends itself on the first moment of contact', () => {
  const a = new Fighter('A', def('kade'), 400, 410, 1);
  const near = new Fighter('N', def('ronin'), 440, 410, -1), late = new Fighter('L', def('sora'), 440, 410, -1);
  a.update({ ...idle, attack: true });
  while (!a.inActiveFrames) a.update(idle);
  assert.ok(a.canStrike(near));
  a.hitRegistered = true; a.hitVictims.add(near);
  assert.equal(a.canStrike(late), false, 'a jab does not sweep on to a second body');
});

test('pickups: the nearest item at your feet, a reach ahead on the run, nothing with full hands', () => {
  const f = { x: 500, z: 410, facing: 1 as const, state: 'idle', weapon: null, alive: true };
  const items = [
    { x: 540, z: 412, y: 0, state: 'ground' as const, id: 'near' },
    { x: 470, z: 404, y: 0, state: 'ground' as const, id: 'behind' },
    { x: 575, z: 410, y: 0, state: 'ground' as const, id: 'ahead' },
    { x: 505, z: 470, y: 0, state: 'ground' as const, id: 'other lane' },
  ];
  assert.equal(findPickup(f, items)?.id, 'behind', 'the closest one, even just behind');
  assert.equal(findPickup(f, items.slice(2))?.id, undefined, 'too far while standing');
  assert.equal(findPickup({ ...f, state: 'run' }, items.slice(2))?.id, 'ahead', 'running reaches ahead');
  assert.equal(findPickup({ ...f, weapon: 'bat' }, items), null);
  assert.equal(findPickup({ ...f, state: 'punch1' }, items), null);
  assert.equal(findPickup(f, [{ ...items[0], y: 20 }]), null, 'still falling from the sky');
  assert.ok(PICK_REACH >= 50);
});

test('picking up steps onto the item; a running pickup slides in', () => {
  const f = new Fighter('F', def('ronin'), 500, 410, 1);
  f.grab('bat', undefined, 1, { x: 540, z: 420 });
  assert.equal(f.state, 'pickup');
  for (let i = 0; i < 8; i++) f.update(idle);
  assert.ok(Math.abs(f.x - 540) < 6 && Math.abs(f.z - 420) < 4, `stood at ${f.x.toFixed(1)},${f.z.toFixed(1)}`);
  for (let i = 0; i < 6; i++) f.update(idle);
  assert.equal(f.state, 'idle'); assert.equal(f.weapon, 'bat');
  const r = new Fighter('R', def('kaito'), 500, 410, 1);
  r.update({ ...idle, moveX: 1, runX: 1 }); for (let i = 0; i < 5; i++) r.update({ ...idle, moveX: 1 });
  assert.equal(r.state, 'run');
  r.grab('knife', undefined, 1, { x: r.x + 20, z: r.z });
  const start = r.x;
  for (let i = 0; i < 12; i++) r.update(idle);
  assert.ok(r.x > start + 20, `slid ${(r.x - start).toFixed(1)} px`);
});

test('pickup eases in, then immediately follows held movement and a buffered attack', () => {
  const f = new Fighter('F', def('ronin'), 500, 410, 1);
  f.grab('bat', undefined, 1, { x: 540, z: 420 });
  f.update(idle);
  assert.ok(f.x - 500 < 3, 'no first-frame lurch');
  f.update({ ...idle, attack: true });
  for (let i = 2; i < 12; i++) f.update(idle);
  assert.equal(f.state, 'swing', 'press during pickup is retained');
  const walker = new Fighter('W', def('kade'), 500, 410, 1);
  walker.grab('knife');
  for (let i = 0; i < 12; i++) walker.update({ ...idle, moveX: 1 });
  assert.equal(walker.state, 'walk');
  assert.ok(walker.x > 500);
});

test('pickup buffers jump and guard, respects heavy carrying, and clears on interruption', () => {
  for (const [kind, action, state] of [['knife', 'jump', 'jumpsquat'], ['box', 'jump', 'idle'], ['bat', 'guard', 'defend']] as const) {
    const f = new Fighter('F', def('kade'), 500, 410, 1);
    f.grab(kind);
    f.update({ ...idle, [action]: true });
    for (let i = 1; i < 12; i++) f.update(idle);
    assert.equal(f.state, state);
  }
  const f = new Fighter('F', def('kade'), 500, 410, 1);
  f.grab('bat'); f.update({ ...idle, attack: true });
  f.takeHit({ damage: 5, fromX: 540 });
  for (let i = 0; i < 90; i++) f.update(idle);
  assert.equal(f.state, 'idle', 'interrupted action never fires later');
});
