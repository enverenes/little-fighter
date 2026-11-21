import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, ROLL_TICKS, FLIP_MIN_T, JUGGLE_MAX, comboScale, BURN_TICKS, FREEZE_TICKS, CHAIN_SHOTS, EXTRA_HITS, EXTRA_HIT_MP } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT, type Intent } from '../src/input';
import { makeProjectile, interactProjectiles, advanceProjectiles, shotHit } from '../src/projectiles';
import { WEAPONS, DRINK_TICKS, pickDrop } from '../src/weapons';
import { Brain, LEVELS } from '../src/ai';

const def = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const idle: Intent = { ...EMPTY_INTENT };
const run = (f: Fighter, n: number, intent: Intent = idle) => { for (let i = 0; i < n; i++) f.update(intent); };
const knockDown = (f: Fighter, extra: Partial<Parameters<Fighter['takeHit']>[0]> = {}) =>
  f.takeHit({ damage: 10, fromX: f.x - 20, knockdown: true, launchVy: 7, ...extra });

test('run + guard rolls forward through attacks, then recovers', () => {
  const f = new Fighter('A', def('ronin'), 500, 400, 1);
  f.update({ ...idle, moveX: 1, runX: 1 }); assert.equal(f.state, 'run');
  f.update({ ...idle, moveX: 1, defend: true }); assert.equal(f.state, 'roll');
  const x = f.x;
  assert.equal(f.takeHit({ damage: 10, fromX: f.x - 20, knockdown: false }), 'none', 'early roll is invulnerable');
  run(f, ROLL_TICKS + 1);
  assert.equal(f.state, 'idle'); assert.ok(f.x - x > 40, `rolled ${f.x - x}px`);
});

test('jump while tumbling recovers onto the feet; too early, KO or thrown bodies cannot', () => {
  const f = new Fighter('A', def('kaito'), 500, 400, -1);
  knockDown(f);
  f.update({ ...idle, jump: true }); assert.equal(f.state, 'fall', 'not in the first ticks');
  run(f, FLIP_MIN_T);
  f.update({ ...idle, jump: true }); assert.equal(f.state, 'flip');
  assert.equal(f.takeHit({ damage: 10, fromX: f.x - 20, knockdown: true }), 'none', 'the flip is invulnerable');
  const seen = new Set<string>();
  for (let i = 0; i < 60; i++) { f.update(idle); seen.add(f.state); }
  assert.ok(seen.has('land') && !seen.has('lying'), [...seen].join(','));
  const thrown = new Fighter('T', def('kaito'), 500, 400, -1);
  knockDown(thrown); thrown.thrownBy = f; run(thrown, FLIP_MIN_T + 1);
  thrown.update({ ...idle, jump: true }); assert.equal(thrown.state, 'fall');
});

test('holding up or down drifts a jump across the depth lanes', () => {
  const f = new Fighter('A', def('sora'), 500, 400, 1);
  f.update({ ...idle, jump: true });
  run(f, 6);
  const z = f.z;
  run(f, 10, { ...idle, moveZ: 1 });
  assert.ok(f.z > z + 10, `z ${z} -> ${f.z}`); assert.ok(f.y > 0);
});

test('a falling body takes a few reduced juggle hits, then nothing lands until it is up', () => {
  const f = new Fighter('A', def('bastion'), 500, 400, -1);
  knockDown(f); run(f, 3);
  let hp = f.hp;
  for (let i = 0; i < JUGGLE_MAX; i++) {
    const scale = comboScale(f.comboHits);
    assert.equal(f.takeHit({ damage: 10, fromX: f.x - 20, knockdown: false }), 'fall');
    assert.equal(hp - f.hp, Math.max(1, Math.round(10 * 0.85 * scale)), 'juggle hits deal 85%, scaled down hit by hit'); hp = f.hp; run(f, 2);
  }
  assert.equal(f.takeHit({ damage: 10, fromX: f.x - 20, knockdown: false }), 'none');
  assert.equal(f.hittable, false);
});

test('part of the damage regenerates up to the dark-red cap after a pause', () => {
  const f = new Fighter('A', def('ronin'), 500, 400, 1);
  f.takeHit({ damage: 20, fromX: f.x - 20, knockdown: false });
  const hp = f.hp;
  assert.equal(f.hpCap, f.maxHp - 13, '35% of the damage is recoverable');
  run(f, 85); assert.equal(f.hp, hp, 'no regeneration right after a hit');
  run(f, 600); assert.ok(Math.abs(f.hp - f.hpCap) < 0.01); assert.ok(f.hp < f.maxHp);
});

test('MP refills slowly at full health, faster when hurt, and dealing damage adds a little', () => {
  const healthy = new Fighter('A', def('kaito'), 500, 400, 1), hurt = new Fighter('B', def('kaito'), 500, 400, 1);
  healthy.mp = hurt.mp = 0; hurt.hp = hurt.maxHp * 0.2;
  run(healthy, 60); run(hurt, 60);
  assert.ok(hurt.mp > healthy.mp * 2, `${healthy.mp} vs ${hurt.mp}`);
  assert.ok(healthy.mp < 60 * def('kaito').mpRegen * 0.4, 'well below the old rate');
  const f = new Fighter('C', def('kaito'), 500, 400, 1); f.mp = 10;
  f.creditDamage(5); assert.equal(f.mp, 11);
  f.creditDamage(50); assert.equal(f.mp, 14, 'capped per hit');
});

test('fire knocks down and burns while down; getting up puts it out', () => {
  const f = new Fighter('A', def('sora'), 500, 400, -1);
  assert.equal(f.takeHit({ damage: 18, fromX: f.x - 20, knockdown: false, effect: 'burn' }), 'fall');
  assert.equal(f.burnTicks, BURN_TICKS);
  const hp = f.hp;
  for (let i = 0; i < 200 && f.state !== 'getup'; i++) f.update(idle);
  assert.ok(f.hp < hp, `burned ${hp - f.hp}`);
  assert.equal(f.state, 'getup'); assert.equal(f.burnTicks, 0);
  const afterBurn = f.hp;
  run(f, 120);
  assert.equal(f.burnTicks, 0);
  assert.ok(f.hp >= afterBurn, 'fire cannot keep damaging a fighter after getting up');
});

test('ice encases the target: no actions, taps crack it sooner, the next hit shatters it', () => {
  const f = new Fighter('A', def('kade'), 500, 400, -1);
  assert.equal(f.takeHit({ damage: 18, fromX: f.x - 20, knockdown: false, effect: 'freeze' }), 'hurt');
  assert.equal(f.state, 'frozen');
  f.update({ ...idle, attack: true, moveX: 1 }); assert.equal(f.state, 'frozen'); assert.equal(f.x, 500);
  const hp = f.hp;
  assert.equal(f.takeHit({ damage: 10, fromX: f.x - 20, knockdown: false }), 'fall');
  assert.equal(hp - f.hp, Math.round(13 * comboScale(1)), 'shatter deals 125% (as the 2nd hit of the combo)');
  const g = new Fighter('B', def('kade'), 500, 400, -1);
  g.takeHit({ damage: 18, fromX: g.x - 20, knockdown: false, effect: 'freeze' });
  let ticks = 0; while (g.state === 'frozen' && ticks < 200) { g.update({ ...idle, attack: ticks % 2 === 0 }); ticks++; }
  assert.ok(ticks < FREEZE_TICKS / 2, `thawed after ${ticks} ticks of tapping`);
});

test('shots: an active blade sends them back, opposing shots cancel, freezing shots do not knock down', () => {
  const blade = new Fighter('A', def('ronin'), 500, 400, 1), caster = new Fighter('B', def('kaito'), 700, 400, -1);
  blade.state = 'punch1'; blade.t = blade.getSpec('punch1')!.startup;
  const p = makeProjectile(caster); p.x = 560; p.y = 36;
  const events = interactProjectiles([p], [blade, caster], (a, b) => a !== b);
  assert.equal(events[0]?.kind, 'reflect'); assert.equal(p.owner, blade); assert.ok(p.vx > 0);
  blade.state = 'idle'; // blade sheathed: nothing reflects, the two shots meet
  const a = makeProjectile(blade), b = makeProjectile(caster);
  a.x = 600; b.x = 612; a.y = b.y = 36;
  assert.equal(interactProjectiles([a, b], [blade, caster], (x, y) => x !== y)[0]?.kind, 'clash');
  assert.equal(advanceProjectiles([a, b], [blade, caster], (x, y) => x !== y, () => {}).length, 0);
  const sora = new Fighter('S', def('sora'), 500, 400, 1);
  assert.deepEqual(shotHit(makeProjectile(sora)).effect, 'freeze'); assert.equal(shotHit(makeProjectile(sora)).knockdown, false);
  caster.activeMove = caster.def.kit['D>A']; assert.equal(makeProjectile(caster).kind, 'dart', 'Kaito throws storm darts');
});

test('air shots preserve momentum, fire and fall; stances need footing; normals cancel into skills', () => {
  const f = new Fighter('A', def('sora'), 500, 400, 1); f.mp = 100;
  f.update({ ...idle, jump: true }); run(f, 12);
  assert.equal(f.state, 'jump');
  f.update({ ...idle, command: { dir: 'right', trigger: 'jump' } });
  assert.equal(f.state, 'special'); assert.equal(f.airMove, true);
  const y = f.y, vy=f.vy; run(f, 5); assert.notEqual(f.y, y, 'keeps moving while casting'); assert.ok(f.vy<vy,'gravity continues');
  let shots = 0;
  for (let i = 0; i < 120; i++) { f.update(idle); if (f.wantsBlast) shots++; }
  assert.equal(shots, 1); assert.equal(f.y, 0);
  const r = new Fighter('R', def('ronin'), 500, 400, 1); r.mp = 100;
  r.update({ ...idle, jump: true }); run(r, 12);
  r.update({ ...idle, command: { dir: 'up', trigger: 'attack' } });
  assert.equal(r.state, 'jump', 'Parry Stance cannot start in the air');
  const c = new Fighter('C', def('ronin'), 500, 400, 1); c.mp = 100;
  c.update({ ...idle, attack: true }); run(c, c.getSpec('punch1')!.startup);
  c.update({ ...idle, command: { dir: 'right', trigger: 'attack' } });
  assert.equal(c.state, 'dashatk', 'a punch that is out cancels into Iai Slash');
});

test('tapping attack chains extra shots for half the MP and extends multi-hits', () => {
  const still = { ...def('sora'), mpRegen: 0 }; // no regeneration, so every MP change is a cost
  const f = new Fighter('A', still, 500, 400, 1); f.mp = 100;
  f.update({ ...idle, command: { dir: 'right', trigger: 'jump' } });
  const mp = f.mp;
  let shots = 0;
  for (let i = 0; i < 200 && f.state === 'special'; i++) { f.update({ ...idle, attack: true }); if (f.wantsBlast) shots++; }
  assert.equal(shots, 1 + CHAIN_SHOTS);
  assert.equal(mp - f.mp, CHAIN_SHOTS * 14);
  const m = new Fighter('M', { ...def('kade'), mpRegen: 0 }, 500, 400, 1); m.mp = 100;
  m.update({ ...idle, command: { dir: 'up', trigger: 'attack' } }); // Hundred Fangs
  const before = m.mp;
  for (let i = 0; i < 200 && m.state === 'multihit'; i++) m.update({ ...idle, attack: true });
  assert.equal(before - m.mp, EXTRA_HITS * EXTRA_HIT_MP);
});

test('items: knives slash fast, a run throws, heavy objects slow you, drinks restore over time', () => {
  const k = new Fighter('K', def('kade'), 500, 400, 1);
  k.grab('knife'); run(k, 12);
  k.update({ ...idle, attack: true }); assert.equal(k.state, 'swing'); assert.equal(k.getSpec('swing')!.startup, 3);
  run(k, 30);
  k.update({ ...idle, moveX: 1, runX: 1 }); k.update({ ...idle, moveX: 1, attack: true });
  assert.equal(k.state, 'throwatk');
  let thrown = false; for (let i = 0; i < 20; i++) { k.update(idle); if (k.wantsThrow) thrown = k.thrownKind === 'knife'; }
  assert.ok(thrown); assert.equal(k.weapon, null);
  const h = new Fighter('H', def('ronin'), 500, 400, 1);
  h.grab('stone'); run(h, 12);
  const x = h.x; h.update({ ...idle, moveX: 1 });
  assert.ok(Math.abs(h.x - x - h.walkSpeed * 0.55) < 0.01);
  h.update({ ...idle, jump: true }); assert.notEqual(h.state, 'jumpsquat');
  h.update({ ...idle, moveX: 1, runX: 1 }); assert.notEqual(h.state, 'run');
  const d = new Fighter('D', def('sora'), 500, 400, 1);
  d.hp = 50; d.hpCap = 50; d.grab('milk'); run(d, 12);
  d.update({ ...idle, attack: true }); assert.equal(d.state, 'drink');
  run(d, DRINK_TICKS + 1);
  assert.ok(Math.abs(d.hp - 80) < 0.01, `hp ${d.hp}`); assert.equal(d.weapon, null);
  const b = new Fighter('B', def('sora'), 500, 400, 1); b.mp = 0;
  b.grab('beer'); run(b, 12); b.update({ ...idle, attack: true }); run(b, 20);
  b.takeHit({ damage: 5, fromX: b.x - 20, knockdown: false });
  assert.equal(b.weapon, 'beer'); assert.ok(b.weaponUses > 0.3 && b.weaponUses < 0.7, `left ${b.weaponUses}`);
  assert.ok(Object.values(WEAPONS).every((w) => w.weight > 0));
  assert.equal(pickDrop(0), 'bat'); assert.equal(pickDrop(0.999), 'beer');
});

test('difficulty: harder bots notice wind-ups sooner and guard more', () => {
  assert.ok(LEVELS.easy.block < LEVELS.normal.block && LEVELS.normal.block < LEVELS.hard.block && LEVELS.hard.block < LEVELS.crazy.block);
  assert.ok(LEVELS.easy.react > LEVELS.crazy.react);
  const guards = (level: 'easy' | 'crazy') => {
    let n = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const bot = new Fighter('Bot', def('kaito'), 560, 400, -1), you = new Fighter('You', def('ronin'), 500, 400, 1);
      you.state = 'punch1'; you.t = 3; // winding up, blade not out yet (startup 6)
      if (new Brain(seed, level).think(bot, you).defend) n++;
    }
    return n;
  };
  assert.equal(guards('easy'), 0, 'too slow to react to a quick jab');
  assert.ok(guards('crazy') > 45);
});
