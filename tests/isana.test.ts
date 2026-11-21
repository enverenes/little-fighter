import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, GRAB_DIST, type HitParams } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT, type Intent } from '../src/input';
import { makeProjectile, advanceProjectiles, shotHit } from '../src/projectiles';
import { resolveGrabs } from '../src/grab';
import { resolveUltimates, LEVIATHAN_CRASH } from '../src/ultimates';
import { skillSpriteState } from '../src/skill-animation';
import type { Projectile } from '../src/game';
import { Match } from '../server/match';

const def = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const idle: Intent = { ...EMPTY_INTENT };
const rivals = (a: Fighter, b: Fighter) => a !== b;
const hit = (_a: Fighter, b: Fighter, p: HitParams) => { b.takeHit(p); };
const command = (f: Fighter, cmd: 'D>A' | 'D^A' | 'D>J'): Intent =>
  ({ ...idle, command: { dir: cmd === 'D^A' ? 'up' : f.facing > 0 ? 'right' : 'left', trigger: cmd === 'D>J' ? 'jump' : 'attack' } });

/** The shared per-tick order of the local game and the online match, for the pieces Harpoon Line touches. */
function tick(fs: Fighter[], shots: Projectile[], intents = new Map<Fighter, Intent>()) {
  for (const f of fs) f.update(intents.get(f) ?? idle);
  for (const f of fs) if (f.wantsBlast) { shots.push(makeProjectile(f)); f.wantsBlast = false; }
  resolveGrabs(fs, rivals, hit);
  return advanceProjectiles(shots, fs, rivals, (p, f) => f.takeHit(shotHit(p)));
}

test('Harpoon Line hooks a rival down the lane, hauls it to arm\'s length and ends in a catch', () => {
  const isana = new Fighter('I', def('isana'), 500, 400, 1), foe = new Fighter('R', def('ronin'), 740, 404, -1);
  isana.mp = 100;
  let shots = tick([isana, foe], [], new Map([[isana, command(isana, 'D>A')]]));
  assert.equal(isana.state, 'special');
  let hooked = false;
  for (let i = 0; i < 90 && isana.state !== 'catching'; i++) {
    shots = tick([isana, foe], shots);
    if (foe.reeledBy === isana) { hooked = true; assert.equal(foe.state, 'caught'); assert.equal(skillSpriteState(isana), 'skill_reel'); }
  }
  assert.ok(hooked, 'the harpoon connected and hooked');
  assert.equal(isana.state, 'catching');
  assert.equal(foe.grabbedBy, isana); assert.equal(isana.grabbed, foe);
  assert.ok(Math.abs(foe.x - (isana.x + GRAB_DIST)) < 1, `held at ${foe.x - isana.x}`);
  assert.equal(foe.hp, foe.maxHp - 8);
  assert.equal(shots.length, 0);
  // From here it is an ordinary catch: strikes, then a throw
  isana.update({ ...idle, attack: true }); assert.equal(isana.state, 'catchpunch');
});

test('a guarded, missed or broken line catches nothing and Isana recovers', () => {
  // Guarded: blocked on the shaft, the harpoon comes back
  {
    const isana = new Fighter('I', def('isana'), 500, 400, 1), foe = new Fighter('R', def('ronin'), 700, 400, -1);
    isana.mp = 100;
    let shots = tick([isana, foe], [], new Map([[isana, command(isana, 'D>A')]]));
    for (let i = 0; i < 100 && isana.state !== 'idle'; i++) {
      shots = tick([isana, foe], shots, new Map([[foe, { ...idle, guard: i % 8 === 0 }]]));
      assert.notEqual(foe.state, 'caught');
    }
    assert.equal(isana.state, 'idle'); assert.equal(shots.length, 0); assert.equal(isana.lineOut, false);
    assert.ok(foe.hp > foe.maxHp - 2, 'only chip damage through a guard');
  }
  // Missed: out to the end of the line and back, in well under two seconds
  {
    const isana = new Fighter('I', def('isana'), 500, 400, 1), far = new Fighter('R', def('ronin'), 1200, 400, -1);
    isana.mp = 100;
    let shots = tick([isana, far], [], new Map([[isana, command(isana, 'D>A')]]));
    let farthest = 0, ticks = 0;
    for (; ticks < 120 && isana.state !== 'idle'; ticks++) {
      shots = tick([isana, far], shots);
      for (const p of shots) farthest = Math.max(farthest, p.x - 500);
    }
    assert.equal(isana.state, 'idle'); assert.equal(shots.length, 0);
    assert.ok(farthest >= 290 && farthest < 330, `line reached ${farthest}`);
    assert.ok(ticks < 80, `recovered after ${ticks} ticks`);
    assert.equal(far.hp, far.maxHp);
  }
  // Broken: Isana knocked down mid-haul lets go of the rival
  {
    const isana = new Fighter('I', def('isana'), 500, 400, 1), foe = new Fighter('R', def('ronin'), 720, 400, -1);
    isana.mp = 100;
    let shots = tick([isana, foe], [], new Map([[isana, command(isana, 'D>A')]]));
    for (let i = 0; i < 40 && foe.reeledBy !== isana; i++) shots = tick([isana, foe], shots);
    assert.equal(foe.reeledBy, isana);
    isana.takeHit({ damage: 6, fromX: isana.x + 30, knockdown: true });
    shots = tick([isana, foe], shots);
    assert.equal(foe.reeledBy, null); assert.notEqual(foe.state, 'caught'); assert.equal(isana.reelTarget, null);
    for (let i = 0; i < 40 && shots.length; i++) shots = tick([isana, foe], shots);
    assert.equal(shots.length, 0);
  }
});

test('Keelbreaker launches ahead, leaves the rear safe; Whalefall lands on the rival', () => {
  const m = new Match('3v3', Array.from({ length: 6 }, (_, i) => ({ id: String(i), fighter: i === 0 ? 'isana' : 'ronin', team: (i % 2) as 0 | 1 })));
  m.intro = 0;
  const [isana, front, , behind, , far] = m.fighters;
  isana.x = 800; isana.z = 400; isana.facing = 1; isana.mp = 100;
  front.x = 890; front.z = 400; front.facing = -1;
  behind.x = 740; behind.z = 404;
  far.x = 1300;
  for (const ally of [m.fighters[2], m.fighters[4]]) ally.x = 200;
  m.input(0, command(isana, 'D>J'));
  for (let i = 0; i < 12; i++) m.tick();
  assert.equal(front.hp, front.maxHp, 'the planting animation gives opponents a warning');
  for (let i = 0; i < 8; i++) m.tick();
  assert.equal(front.state, 'fall', 'the upward hook launches the opponent');
  assert.ok(front.y > 0);
  assert.equal(behind.hp, behind.maxHp, 'the hook only reaches forward');
  assert.equal(far.hp, far.maxHp);

  const duel = new Match('1v1', [{ id: '0', fighter: 'isana', team: 0 }, { id: '1', fighter: 'kade', team: 1 }]);
  duel.intro = 0;
  const [a, b] = duel.fighters;
  a.x = 600; a.z = 400; a.facing = 1; a.mp = 100; b.x = 760; b.z = 410;
  duel.input(0, command(a, 'D^A'));
  let flew = false;
  for (let i = 0; i < 60 && b.hp === b.maxHp; i++) { duel.tick(); flew ||= a.state === 'leap' && a.y > 30; }
  assert.ok(flew, 'vaults high');
  assert.ok(b.hp < b.maxHp); assert.equal(b.state, 'fall');
});

test('Keelbreaker can be guarded and works facing left', () => {
  for (const guarded of [false,true]) {
    const m=new Match('1v1',[{id:'0',fighter:'isana',team:0},{id:'1',fighter:'ronin',team:1}]);
    m.intro=0;const [a,b]=m.fighters;
    a.x=800;a.z=400;a.facing=-1;a.mp=100;b.x=710;b.z=400;b.facing=1;
    m.input(0,command(a,'D>J'));
    for(let i=0;i<20;i++){if(guarded)m.input(1,{...idle,guard:true});m.tick();}
    if(guarded)assert.notEqual(b.state,'fall');
    else {assert.equal(b.state,'fall');assert.ok(b.hp<b.maxHp);}
  }
});

test('Leviathan buries everyone in the band ahead on the crash and nobody behind her', () => {
  for (const facing of [1, -1] as const) {
    const isana = new Fighter('I', def('isana'), 800, 400, facing);
    isana.ultimateCharge = 100; isana.mp = 100;
    isana.update({ ...idle, ultimate: true });
    assert.equal(isana.state, 'ultimate');
    const near = new Fighter('N', def('ronin'), 800 + facing * 60, 360, -facing);
    const deep = new Fighter('D', def('kaito'), 800 + facing * 420, 460, -facing);
    const back = new Fighter('B', def('bastion'), 800 - facing * 70, 400, facing);
    const all = [isana, near, deep, back];
    for (let t = 1; t < LEVIATHAN_CRASH; t++) {
      isana.ultimateAge = t; resolveUltimates(all, rivals, hit);
      assert.ok(near.hp === near.maxHp && deep.hp === deep.maxHp, `nothing lands before the crash (t ${t})`);
    }
    for (let t = LEVIATHAN_CRASH; t < LEVIATHAN_CRASH + 8; t++) { isana.ultimateAge = t; resolveUltimates(all, rivals, hit); }
    assert.equal(near.maxHp - near.hp, 50); assert.equal(deep.maxHp - deep.hp, 50);
    assert.equal(near.state, 'fall'); assert.ok(near.vy >= 12);
    assert.equal(back.hp, back.maxHp);
  }
});

test('online: the line, the haul and the catch run on the authoritative match and serialize', () => {
  const m = new Match('1v1', [{ id: '0', fighter: 'isana', team: 0 }, { id: '1', fighter: 'sora', team: 1 }]);
  m.intro = 0;
  const [isana, sora] = m.fighters;
  isana.x = 600; isana.z = 400; isana.facing = 1; isana.mp = 100; sora.x = 820; sora.z = 400;
  m.input(0, command(isana, 'D>A'));
  let sawLine = false;
  for (let i = 0; i < 90 && isana.state !== 'catching'; i++) {
    m.tick();
    const wire = JSON.parse(JSON.stringify(m.state(1)));
    const line = wire.projectiles.find((p: { kind?: string }) => p.kind === 'harpoon');
    if (line) { sawLine = true; assert.equal(line.owner, 0); assert.ok(['out', 'reel', 'back'].includes(line.phase)); }
  }
  assert.ok(sawLine);
  assert.equal(isana.state, 'catching'); assert.equal(sora.state, 'caught'); assert.equal(sora.grabbedBy, isana);
});
