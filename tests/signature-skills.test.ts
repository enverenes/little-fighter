import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, type HitParams } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT, type Intent } from '../src/input';
import { makeProjectile, advanceProjectiles } from '../src/projectiles';
import { resolveSkills, makeClones, tickClones, type Hazard } from '../src/skills';
import { Match } from '../server/match';

const def = (id: string) => CHARACTERS.find((c) => c.id === id)!;
const still = (id: string) => ({ ...def(id), mpRegen: 0 }); // every MP change is a cost
const idle: Intent = { ...EMPTY_INTENT };
const rivals = (a: Fighter, b: Fighter) => (a.cloneOf ?? a) !== (b.cloneOf ?? b);
const hit = (_a: Fighter, b: Fighter, p: HitParams) => { b.takeHit(p); };
const cast = (f: Fighter, cmd: 'D>A' | 'D^A' | 'D>J') =>
  f.update({ ...idle, command: { dir: cmd === 'D^A' ? 'up' : f.facing > 0 ? 'right' : 'left', trigger: cmd === 'D>J' ? 'jump' : 'attack' } });

test('Storm Darts: one dart on a tap, a volley while attack is held (MP per extra dart)', () => {
  const count = (held: boolean) => {
    const f = new Fighter('K', still('kaito'), 500, 400, 1); f.mp = 100;
    cast(f, 'D>A'); assert.equal(f.state, 'special');
    let darts = 0;
    for (let i = 0; i < 120 && f.state === 'special'; i++) { f.update({ ...idle, attackHeld: held }); if (f.wantsBlast) { darts++; f.activeMove && makeProjectile(f); } }
    return { darts, mp: f.mp };
  };
  assert.equal(count(false).darts, 1);
  const volley = count(true);
  assert.equal(volley.darts, 6); assert.equal(volley.mp, 100 - 18 - 5 * 5);
  const f = new Fighter('K', def('kaito'), 500, 400, 1); f.activeMove = f.def.kit['D>A'];
  const dart = makeProjectile(f);
  assert.equal(dart.kind, 'dart'); assert.equal(dart.knockdown, false);
});

test('Cyclone drags nearby enemies in, spins longer while attack is held, and ends in a launch', () => {
  const k = new Fighter('K', still('kaito'), 500, 400, 1), e = new Fighter('E', def('ronin'), 620, 420, -1);
  k.mp = 100; cast(k, 'D>J'); assert.equal(k.state, 'whirl');
  const gap = e.x - k.x;
  for (let i = 0; i < 20; i++) { k.update({ ...idle, attackHeld: true }); resolveSkills([k, e], rivals, [], hit); }
  assert.ok(e.x - k.x < gap - 20, `pulled from ${gap} to ${e.x - k.x}`);
  assert.ok(k.spinExtra > 0 && k.mp < 100 - 30);
  const short = new Fighter('S', still('kaito'), 500, 400, 1); short.mp = 100; cast(short, 'D>J');
  let ticks = 0; while (short.state === 'whirl' && ticks < 300) { short.update(idle); ticks++; }
  let held = 0; const long = new Fighter('L', still('kaito'), 500, 400, 1); long.mp = 100; cast(long, 'D>J');
  while (long.state === 'whirl' && held < 300) { long.update({ ...idle, attackHeld: true }); held++; }
  assert.ok(held > ticks + 40, `${ticks} vs ${held}`);
  const f = new Fighter('F', def('kaito'), 500, 400, 1); f.mp = 100; cast(f, 'D>J');
  const spec = () => f.attacking!;
  while (f.t < spec().startup + spec().active - 2) f.update(idle);
  assert.equal(spec().knockdown, true); assert.ok((spec().launchVy ?? 0) >= 8);
});

test('Furnace Rush charges in armor, leaves burning floor, and the floor sets enemies alight', () => {
  const b = new Fighter('B', still('bastion'), 400, 400, 1); b.mp = 100;
  cast(b, 'D>A'); assert.equal(b.state, 'rush'); assert.equal(b.armored, true);
  let hazards: Hazard[] = []; const x0 = b.x;
  for (let i = 0; i < 60 && b.state === 'rush'; i++) { b.update(idle); hazards = resolveSkills([b], rivals, hazards, hit).hazards; }
  assert.ok(b.x - x0 > 150, `charged ${b.x - x0}px`);
  assert.ok(hazards.filter((h) => h.kind === 'fire').length >= 5);
  const patch = hazards[2];
  const e = new Fighter('E', def('kade'), patch.x, patch.z, -1);
  resolveSkills([b, e], rivals, hazards, hit);
  assert.equal(e.state, 'fall'); assert.ok(e.burnTicks > 0);
  const hp = e.hp; resolveSkills([b, e], rivals, hazards, hit);
  assert.equal(e.hp, hp, 'a burning body is not relit every tick');
});

test('Falcon Spirit hunts an enemy off the lane and strikes it twice', () => {
  const k = new Fighter('K', def('kade'), 400, 380, 1), e = new Fighter('E', def('ronin'), 640, 460, -1);
  k.mp = 100; cast(k, 'D>J');
  let shots: ReturnType<typeof makeProjectile>[] = [];
  let strikes = 0;
  for (let i = 0; i < 260; i++) {
    k.update(idle); e.update(idle);
    if (k.wantsBlast) shots.push(makeProjectile(k));
    shots = advanceProjectiles(shots, [k, e], rivals, (p, f) => { strikes++; f.takeHit({ damage: p.damage, fromX: p.x - p.vx, knockdown: false }); });
    if (e.state === 'hurt' || e.state === 'dizzy') e.state = 'idle';
  }
  assert.equal(strikes, 2, 'two passes');
});

test('Tide Mirror: allied bots pursue enemies while owner is idle, never cast, break and fade', () => {
  const s = new Fighter('S', still('sora'), 500, 400, 1); s.mp = 100;
  cast(s, 'D>A'); assert.equal(s.state, 'cast');
  let spawn = null;
  for (let i = 0; i < 20 && !spawn; i++) { s.update(idle); spawn = resolveSkills([s], rivals, [], hit).spawns[0] ?? null; }
  assert.ok(spawn); let clones = makeClones(spawn!);
  const e=new Fighter('Enemy',def('ronin'),650,400,-1);
  assert.equal(clones.length, 2); assert.ok(clones.every((c) => c.cloneOf === s && c.damageScale === 0.5));
  const x = clones.map(c=>c.x);let attacks=0;
  for(let i=0;i<150;i++) {
    clones=tickClones(clones,[s,e,...clones],rivals);
    for(const c of clones){if(c.inActiveFrames)attacks++;assert.equal(c.activeMove,null);}
  }
  assert.ok(clones.every((c,i)=>c.x>x[i]+30),'clones close distance without owner input');
  assert.ok(attacks>0,'clones attack on their own');assert.equal(s.x,500,'owner stays still');
  clones[0].state='punch1';assert.equal(clones[0].attackDamage(),Math.round(def('sora').punchDamage[0]*.5));
  clones[0].takeHit({damage:3,fromX:clones[0].x-20,knockdown:false});
  clones=tickClones(clones,[s,e],rivals);assert.equal(clones.length,1);
  for(let i=0;i<400;i++)clones=tickClones(clones,[s,e],rivals);
  assert.equal(clones.length,0);
});

test('allied reflections never target teammates and disappear with their owner',()=>{
  const s=new Fighter('S',def('sora'),500,400,1),ally=new Fighter('Ally',def('kade'),620,400,1);
  let clones=makeClones({owner:s,count:2,lifetime:360});
  for(let i=0;i<100;i++){clones=tickClones(clones,[s,ally],()=>false);assert.ok(clones.every(c=>!c.attacking));}
  s.hp=0;clones=tickClones(clones,[s,ally],()=>false);assert.equal(clones.length,0);
});

test('Frost Geyser erupts under the enemy ahead after a warning and launches it', () => {
  const s = new Fighter('S', still('sora'), 400, 400, 1), e = new Fighter('E', def('bastion'), 580, 420, -1);
  s.mp = 100; cast(s, 'D^A'); assert.equal(s.state, 'cast');
  let hazards: Hazard[] = [];
  for (let i = 0; i < 14; i++) { s.update(idle); hazards = resolveSkills([s, e], rivals, hazards, hit).hazards; }
  const g = hazards.find((h) => h.kind === 'geyser')!;
  assert.ok(g && Math.abs(g.x - e.x) < 1 && Math.abs(g.z - e.z) < 1, 'aimed at the enemy');
  const hp = e.hp;
  for (let i = 0; i < 20 && e.state !== 'fall'; i++) { s.update(idle); hazards = resolveSkills([s, e], rivals, hazards, hit).hazards; }
  assert.equal(e.state, 'fall'); assert.ok(e.vy > 8); assert.ok(e.hp < hp);
});

test('online: reflections and hazards are simulated on the server and sent to every player', () => {
  const m = new Match('1v1', [{ id: '0', fighter: 'sora', team: 0 }, { id: '1', fighter: 'bastion', team: 1 }]);
  m.intro = 0;
  const [sora, bastion] = m.fighters;
  sora.x = 500; bastion.x = 900; sora.mp = bastion.mp = 100;
  m.input(0, { ...EMPTY_INTENT, command: { dir: 'right', trigger: 'attack' } });
  m.input(1, { ...EMPTY_INTENT, command: { dir: 'left', trigger: 'attack' } });
  for (let i = 0; i < 30; i++) m.tick();
  const st = m.state(0);
  assert.equal(st.clones?.length, 2); assert.ok(st.clones!.every((c) => c.owner === 0));
  assert.ok((st.hazards ?? []).some((h) => h.kind === 'fire' && h.owner === 1));
  m.input(0, { ...EMPTY_INTENT, moveX: 1 });
  const cx = m.clones.map((c) => c.x);
  for (let i = 0; i < 10; i++) { m.input(0, { ...EMPTY_INTENT, moveX: 1 }); m.tick(); }
  assert.ok(m.clones.every((c, i) => c.x > cx[i]), 'clones close on opponents online');
});

test('online allied reflections damage opponents without owner inputs or friendly fire',()=>{
  const m=new Match('3v3',Array.from({length:6},(_,i)=>({id:String(i),fighter:i===0?'sora':'bastion',team:i%2 as 0|1})));
  m.intro=0;m.fighters.forEach((f,i)=>{f.x=i%2?610:470;f.z=400;});
  m.fighters[0].mp=100;m.input(0,{...idle,command:{dir:'right',trigger:'attack'}});
  for(let i=0;i<260;i++)m.tick();
  assert.ok([1,3,5].some(i=>m.fighters[i].hp<m.fighters[i].maxHp));
  for(const i of [0,2,4])assert.equal(m.fighters[i].hp,m.fighters[i].maxHp);
});

test('chained airborne projectiles never reset gravity or freeze the caster',()=>{
  for(const id of ['sora','kade']){
    const f=new Fighter(id,def(id),500,400,1);f.y=65;f.vy=-1;f.vx=2;f.mp=100;
    f.startMove('D>J',f.def.kit['D>J']);let previous=f.y,shots=0;
    for(let t=0;t<100;t++){
      f.update({...idle,attack:t===22});
      if(previous>0){assert.ok(f.y<previous,'continues descending through startup and release');previous=f.y;}
      if(f.wantsBlast)shots++;
    }
    assert.equal(f.y,0);assert.ok(f.x>500);assert.ok(shots>=1);
  }
});
