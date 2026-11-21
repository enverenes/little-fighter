import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, COMBO_CAP, type FighterState } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';
import { finisherInReach } from '../src/combat';
import { Match } from '../server/match';
import { storyEnemyDef } from '../src/story-enemies';

const tap = { ...EMPTY_INTENT, attack: true };
const fighter = (id = 'ronin') => new Fighter(id, CHARACTERS.find(c => c.id === id)!, 500, 400, 1);
const run = (f: Fighter, ticks: number) => { for (let i = 0; i < ticks; i++) f.update(EMPTY_INTENT); };
function finishAttack(f: Fighter): number {
  const state = f.state;
  let ticks = 0;
  while (f.state === state && ticks < 100) { f.update(EMPTY_INTENT); ticks++; }
  assert.ok(ticks < 100, `${state} must end`);
  return ticks;
}

test('all ten playable fighters chain jab, cross, heavy and launcher from early taps without an idle gap', () => {
  const defs = [...CHARACTERS, ...(['warden', 'glasswitch', 'regent', 'sevrin'] as const).map(storyEnemyDef)];
  for (const def of defs) {
    const f = new Fighter(def.name, def, 500, 400, 1);
    f.update(tap);
    // The launcher plays out its full recovery, then a fresh string starts
    for (const [next, step] of [['punch2', 1], ['punch1', 2], ['finisher', 3], ['punch1', 0]] as const) {
      const spec = f.attacking!;
      f.update(tap); // a second tap in startup, before the contact window
      let activeTicks = 0;
      const state = f.state;
      while (f.state === state) {
        if (f.inActiveFrames) activeTicks++;
        f.update(EMPTY_INTENT);
      }
      assert.equal(f.state, next, `${def.name} continues the string`);
      assert.equal(f.chainStep, step, `${def.name} chain position`);
      assert.equal(activeTicks, spec.active, `${def.name} keeps every contact tick`);
      assert.equal(f.t, 0, 'follow-up starts with its full wind-up');
    }
    const spec = f.attacking!;
    assert.equal(finishAttack(f), spec.startup + spec.active + spec.recovery, 'stopping taps keeps normal recovery');
    assert.equal(f.state, 'idle');
  }
});

test('follow-ups start in recovery; a late tap also links directly', () => {
  for (const state of ['punch1', 'punch2'] as const) {
    const early = fighter(); early.state = state;
    const spec = early.attacking!;
    early.update(tap);
    const duration = 1 + finishAttack(early);
    assert.ok(duration > spec.startup + spec.active, 'does not cancel contact frames');
    assert.ok(duration < spec.startup + spec.active + spec.recovery, 'does not wait for all recovery');
    const late = fighter(); late.state = state;
    run(late, spec.startup + spec.active + spec.recovery - 1);
    late.update(tap);
    assert.equal(late.state, state === 'punch1' ? 'punch2' : 'punch1');
  }
});

test('a connected chain hit links the moment its active window closes; the 4th hit launches', () => {
  const f = fighter(), v = fighter('kaito'); v.x = 540; v.facing = -1;
  f.update(tap); f.update(tap);
  const spec = f.attacking!;
  while (!f.inActiveFrames) f.update(EMPTY_INTENT);
  f.hitRegistered = true; // the game resolved contact
  for (let i = 0; i < 30 && f.state === 'punch1'; i++) f.update(EMPTY_INTENT);
  assert.equal(f.state, 'punch2');
  assert.equal(f.chainStep, 1);
  f.chainStep = 3; f.state = 'finisher'; f.t = 0;
  assert.ok(f.launching);
  const launch = f.attacking!;
  assert.ok((launch.launchVy ?? 0) >= 9 && launch.knockdown, 'the launcher pops the victim up');
  assert.equal(v.takeHit({ damage: 10, fromX: f.x, knockdown: true, launchVy: launch.launchVy, knockVx: launch.knockVx }), 'fall');
  assert.ok(!v.canFlip, 'a launched body cannot air-recover straight away');
  assert.ok(spec.startup + spec.active < spec.startup + spec.active + spec.recovery);
});

test('jump-cancelling a connected launcher chases the body with an instant high jump', () => {
  const f = fighter(); f.state = 'finisher'; f.chainStep = 3; f.t = 0;
  const a = f.attacking!;
  for (let i = 0; i < a.startup; i++) f.update(EMPTY_INTENT);
  f.hitRegistered = true;
  f.update({ ...EMPTY_INTENT, jump: true });
  assert.equal(f.state, 'jump', 'no crouch');
  assert.ok(f.vy > 11);
});

test('air chain: connected jump attacks link up to three, the last spikes, and one air dash per jump', () => {
  const f = fighter('kade');
  f.update({ ...EMPTY_INTENT, jump: true });
  for (let i = 0; i < 10; i++) f.update(EMPTY_INTENT);
  f.update({ ...EMPTY_INTENT, jump: true, moveX: 1 });
  assert.equal(f.state, 'airdash');
  assert.ok(f.vx > f.runSpeed);
  f.update(EMPTY_INTENT); f.update(EMPTY_INTENT);
  f.update({ ...EMPTY_INTENT, jump: true });
  assert.equal(f.state, 'airdash', 'a second jump press does not restart the dash');
  f.update({ ...EMPTY_INTENT, attack: true });
  assert.equal(f.state, 'jumpatk'); assert.equal(f.airChain, 1);
  for (let n = 2; n <= 3; n++) {
    const a = f.attacking!;
    while (f.t < a.startup + 2) f.update(EMPTY_INTENT);
    f.hitRegistered = true;
    f.update({ ...EMPTY_INTENT, attack: true });
    assert.equal(f.state, 'jumpatk'); assert.equal(f.airChain, n);
  }
  assert.equal(f.attacking!.launchVy, 0, 'the third air hit is a spike');
  const v = fighter('ronin'); v.state = 'fall'; v.y = 60; v.vy = 2;
  assert.equal(v.takeHit({ damage: 10, fromX: v.x - 20, knockdown: true, spike: true }), 'fall');
  assert.ok(v.vy < 0 && v.groundBounce);
  for (let i = 0; i < 40 && v.vy <= 0; i++) v.update(EMPTY_INTENT);
  assert.equal(v.state, 'fall', 'bounces off the floor instead of landing');
  assert.ok(v.vy > 4);
});

test('combo damage scales down hit by hit, and a long combo drops out of reach', () => {
  const v = fighter('bastion'); v.state = 'fall'; v.y = 80;
  const hp0 = v.hp;
  v.takeHit({ damage: 20, fromX: v.x - 20, knockdown: false });
  const first = hp0 - v.hp;
  for (let i = 0; i < 4; i++) { v.y = 80; v.takeHit({ damage: 20, fromX: v.x - 20, knockdown: false }); }
  const hp1 = v.hp; v.y = 80;
  v.takeHit({ damage: 20, fromX: v.x - 20, knockdown: false });
  assert.ok(hp1 - v.hp < first, 'a late hit lands for less');
  assert.ok(v.comboHits >= 6 && v.comboDmg > 0);
  v.comboHits = COMBO_CAP; v.juggle = 0;
  assert.equal(v.juggleable, false);
});

test('hitstop preserves taps on both basic attacks and the finisher without advancing their clock', () => {
  for (const state of ['punch1', 'punch2', 'finisher'] as const) {
    const f = fighter(); f.state = state; f.freeze = 4;
    f.update(tap); run(f, 3);
    assert.equal(f.t, 0); assert.equal(f.comboQueued, true);
    finishAttack(f);
    assert.equal(f.state, state === 'punch1' ? 'punch2' : 'punch1');
  }
});

test('a queued follow-up checks finisher availability when it links, and a finisher keeps full recovery', () => {
  for (const state of ['punch1', 'punch2'] as const) {
    const f = fighter(); f.state = state;
    f.update(tap);
    f.finisherReady = true; // the opponent becomes vulnerable after the tap was buffered
    finishAttack(f);
    assert.equal(f.state, 'finisher');
    const spec = f.attacking!;
    f.update(tap);
    assert.equal(1 + finishAttack(f), spec.startup + spec.active + spec.recovery);
    assert.equal(f.state, 'punch1', 'a new string starts after the committed finisher');

    const escaped = fighter(); escaped.state = state; escaped.finisherReady = true;
    escaped.update(tap); escaped.finisherReady = false;
    finishAttack(escaped);
    assert.equal(escaped.state, state === 'punch1' ? 'punch2' : 'punch1', 'does not retain stale finisher availability');
  }
  const fresh = fighter(); fresh.finisherReady = true; fresh.update(tap);
  assert.equal(fresh.state, 'finisher', 'a fresh attack still punishes a stunned opponent');
  const noTap = fighter(); noTap.update(tap); noTap.finisherReady = true;
  finishAttack(noTap); assert.equal(noTap.state, 'idle', 'stun alone never starts an attack');
});

test('mashing queues at most one follow-up and holding attack alone does not repeat', () => {
  const f = fighter(); f.update(tap);
  for (let i = 0; i < f.attacking!.startup + 1; i++) f.update(tap);
  finishAttack(f); assert.equal(f.state, 'punch2');
  finishAttack(f); assert.equal(f.state, 'idle', 'old taps cannot carry into a third attack');
  const held = fighter(); held.update({ ...tap, attackHeld: true });
  for (let i = 0; i < 100; i++) held.update({ ...EMPTY_INTENT, attackHeld: true });
  assert.equal(held.state, 'idle');
});

test('being hit clears the queued attack and a skill cancel takes priority', () => {
  const f = fighter(); f.update(tap); f.update(tap);
  assert.equal(f.takeHit({ damage: 6, fromX: 530, knockdown: false }), 'hurt');
  assert.equal(f.comboQueued, false);
  run(f, 100); assert.equal(f.state, 'idle');
  for (const state of ['punch1', 'punch2'] as const) {
    const skill = fighter(); skill.state = state; skill.mp = 100;
    skill.update(tap); run(skill, skill.attacking!.startup - 1);
    skill.update({ ...tap, command: { dir: 'right', trigger: 'attack' } });
    assert.equal(skill.state, 'dashatk'); assert.equal(skill.comboQueued, false);
    run(skill, 100); assert.equal(skill.state, 'idle');
  }
});

test('item attacks retain their timing and do not queue unarmed follow-ups', () => {
  const f = fighter(); f.weapon = 'knife'; f.update(tap);
  assert.equal(f.state, 'swing');
  const spec = f.attacking!;
  f.update(tap);
  assert.equal(1 + finishAttack(f), spec.startup + spec.active + spec.recovery);
  assert.equal(f.state, 'idle'); assert.equal(f.comboQueued, false);
});

test('finishers require a living vulnerable target in front, in the same lane and near the ground', () => {
  const f = fighter(), target = fighter(); target.x = 550;
  for (const state of ['dizzy', 'guardbreak'] as const) {
    target.state = state; assert.ok(finisherInReach(f, target));
    target.x = 470; assert.ok(!finisherInReach(f, target)); target.x = 550;
    target.z = 429; assert.ok(!finisherInReach(f, target)); target.z = 400;
    target.y = 25; assert.ok(!finisherInReach(f, target)); target.y = 0;
    target.x = f.x + f.getSpec('finisher')!.reach + 15;
    assert.ok(!finisherInReach(f, target)); target.x = 550;
  }
  target.state = 'hurt'; assert.ok(!finisherInReach(f, target));
  target.state = 'dizzy'; target.hp = 0; assert.ok(!finisherInReach(f, target));
});

test('online repeated taps deliver a full basic string ending in a launcher', () => {
  for (const def of CHARACTERS) {
    const m = new Match('1v1', [{ id: '0', fighter: def.id, team: 0 }, { id: '1', fighter: 'bastion', team: 1 }]);
    m.intro = 0;
    const [a, b] = m.fighters; a.x = 500; b.x = 530; a.z = b.z = 400;
    const entries: FighterState[] = [];
    let last: FighterState = 'idle';
    for (let t = 0; t < 160 && b.state !== 'fall'; t++) {
      if (t % 8 === 0) {
        m.input(0, tap);
        m.input(0, EMPTY_INTENT); // release between server ticks must not lose the tap
      }
      m.tick();
      if (a.state !== last) { entries.push(a.state); last = a.state; }
    }
    // Every hero's string: jab, cross, heavy, launcher
    const expected = ['punch1', 'punch2', 'punch1', 'finisher'];
    assert.deepEqual(entries, expected, def.id);
    assert.equal(b.state, 'fall', `${def.id} finisher connects`);
    assert.ok(b.hp < b.maxHp);
  }
});

test('online finisher selects any eligible rival instead of being masked by a nearer ally or unstunned enemy', () => {
  const m = new Match('3v3', Array.from({ length: 6 }, (_, i) => ({ id: String(i), fighter: 'ronin', team: i % 2 as 0 | 1 })));
  m.intro = 0;
  m.fighters.forEach(f => { f.x = 1200; f.z = 470; });
  const [a, nearer, ally, stunned] = m.fighters;
  a.x = 500; a.z = 400;
  nearer.x = 510; nearer.z = 400;
  ally.x = 505; ally.z = 400; ally.state = 'dizzy';
  stunned.x = 550; stunned.z = 400; stunned.state = 'dizzy';
  m.input(0, tap); m.tick(); assert.equal(a.state, 'finisher');
});

test('flow: a landed strike dashes out of its recovery, a whiff stays committed longer, and walking stops on release', () => {
  const cancelTick = (hit: boolean) => {
    const f = fighter('kade');
    f.update(tap);
    const a = f.attacking!;
    while (f.t < a.startup + a.active) f.update(EMPTY_INTENT);
    if (hit) f.hitRegistered = true;
    for (let i = 0; i < a.recovery; i++) {
      f.update({ ...EMPTY_INTENT, moveX: 1, runX: 1 });
      if (f.state === 'run') return i;
    }
    return Infinity;
  };
  assert.ok(cancelTick(true) <= 4, 'a hit dashes out almost at once');
  assert.ok(cancelTick(false) > cancelTick(true), 'a whiff waits longer');
  const w = fighter('kade');
  for (let i = 0; i < 6; i++) w.update({ ...EMPTY_INTENT, moveX: 1 });
  const x = w.x;
  w.update(EMPTY_INTENT);
  assert.equal(w.state, 'idle');
  assert.equal(w.x, x, 'the last stride stops on release');
  for (let i = 0; i < 8; i++) w.update(EMPTY_INTENT);
  assert.equal(w.vx, 0);
});

test('flow: a connected launcher hands control back right after its hitstop', () => {
  for (const def of CHARACTERS.filter(d => !d.ultimateId)) {
    const m = new Match('1v1', [{ id: '0', fighter: def.id, team: 0 }, { id: '1', fighter: 'bastion', team: 1 }]);
    m.intro = 0;
    const [a, b] = m.fighters; a.x = 500; b.x = 530; a.z = b.z = 400;
    let launchedAt = -1, actedAt = -1;
    for (let t = 0; t < 200 && actedAt < 0; t++) {
      if (t % 8 === 0) { m.input(0, tap); m.input(0, EMPTY_INTENT); }
      const was = a.state;
      m.tick();
      if (launchedAt < 0 && was === 'finisher' && b.state === 'fall') launchedAt = t;
      if (launchedAt >= 0 && was === 'finisher' && a.state !== 'finisher') actedAt = t;
    }
    assert.ok(launchedAt >= 0, `${def.id} launches`);
    // Hitstop plus a few ticks; the old full recovery took about 38
    assert.ok(actedAt - launchedAt <= 22, `${def.id}: ${actedAt - launchedAt} ticks stuck after the launcher`);
  }
});

test('flow: a press made once a strike is spent is never dropped', () => {
  const ATTACKS = new Set<FighterState>(['punch1', 'punch2', 'finisher', 'runatk', 'jumpatk']);
  const startsAttack = (f: Fighter, max = 80) => { for (let i = 0; i < max; i++) { f.update(EMPTY_INTENT); if (ATTACKS.has(f.state) && f.t <= 1) return true; } return false; };
  // Early in a whiffed run attack's recovery
  const r = fighter('kade');
  for (let i = 0; i < 8; i++) r.update({ ...EMPTY_INTENT, moveX: 1, runX: 1 });
  r.update(tap);
  const a = r.attacking!;
  while (r.t < a.startup + a.active + 1) r.update(EMPTY_INTENT);
  r.update(tap);
  assert.ok(startsAttack(r), 'run attack recovery');
  // During a whiffed air attack: comes out on landing
  const air = fighter('kade');
  air.update({ ...EMPTY_INTENT, jump: true });
  for (let i = 0; i < 8; i++) air.update(EMPTY_INTENT);
  air.update(tap);
  const j = air.attacking!;
  while (air.t < j.startup + j.active + 1) air.update(EMPTY_INTENT);
  air.update(tap);
  assert.ok(startsAttack(air), 'air attack into the landing');
  // In the jump crouch: an air attack straight off the ground
  const sq = fighter('kade');
  sq.update({ ...EMPTY_INTENT, jump: true });
  assert.equal(sq.state, 'jumpsquat');
  sq.update(tap);
  for (let i = 0; i < 5 && sq.state !== 'jumpatk'; i++) sq.update(EMPTY_INTENT);
  assert.equal(sq.state, 'jumpatk', 'jump crouch');
  // Right after raising the guard
  const g = fighter('kade');
  g.update({ ...EMPTY_INTENT, guard: true });
  assert.equal(g.state, 'defend');
  g.update(tap);
  assert.ok(startsAttack(g, 20), 'guard');
});
