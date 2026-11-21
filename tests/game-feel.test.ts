import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, LAND_TICKS, GETUP_TICKS } from '../src/fighter';
import { CHARACTERS } from '../src/characters';
import { EMPTY_INTENT } from '../src/input';
import { playableBoss } from '../src/roster';
import { Brain } from '../src/ai';
import { HITSTOP, classifyHit, HIT_INDEX } from '../src/combat-feedback';
import { CameraImpulse, PositionInterpolation } from '../src/render-timing';
import { basicAttackFrame } from '../src/basic-animation';
import { Match } from '../server/match';
import type { Difficulty } from '../src/preferences';

const ROSTER = [...CHARACTERS,...(['warden','glasswitch','regent','sevrin'] as const).map(playableBoss)];
const tap = { ...EMPTY_INTENT, attack: true };
const make = (def = CHARACTERS[0]) => new Fighter(def.name, def, 500, 400, 1);
const step = (f: Fighter, n: number) => { for (let i=0;i<n;i++) f.update(EMPTY_INTENT); };

test('every hero buffers a landing attack and preserves landing duration', () => {
  for (const def of ROSTER) {
    const f=make(def); f.state='land';
    f.update(tap); assert.equal(f.state,'land');
    step(f,LAND_TICKS-2); assert.equal(f.state,'land');
    f.update(EMPTY_INTENT); assert.equal(f.state,'punch1',def.name); assert.equal(f.t,0);
    const a=f.attacking!; step(f,a.startup+a.active+a.recovery); assert.equal(f.state,'idle','one tap starts one action');
  }
});

test('recovery buffers accept jump and commands, expire early taps, and preserve full commitment', () => {
  const jump=make(); jump.state='runatk'; const a=jump.attacking!;
  jump.t=a.startup+a.active+a.recovery-6;
  jump.update({...EMPTY_INTENT,jump:true}); step(jump,5); assert.equal(jump.state,'jumpsquat');
  const skill=make(); skill.state='swing'; const b=skill.attacking!; skill.t=b.startup+b.active+b.recovery-4;
  skill.update({...EMPTY_INTENT,command:{dir:'left',trigger:'attack'}}); step(skill,3);
  assert.equal(skill.moveCmd,'D>A'); assert.equal(skill.facing,-1);
  const early=make(); early.state='runatk'; early.update(tap); step(early,60); assert.equal(early.state,'idle');
  const normal=make(); normal.update(tap); const n=normal.attacking!;
  normal.t=n.startup+n.active+n.recovery-3; normal.update({...EMPTY_INTENT,jump:true});step(normal,2);assert.equal(normal.state,'jumpsquat');
});

test('hitstop preserves a recovery buffer and interruption discards it', () => {
  const f=make(); f.state='land';f.freeze=5;f.update(tap);step(f,4);
  assert.equal(f.t,0);step(f,LAND_TICKS);assert.equal(f.state,'punch1');
  const interrupted=make();interrupted.state='land';interrupted.update(tap);
  interrupted.takeHit({damage:7,fromX:400,knockdown:false});step(interrupted,40);assert.equal(interrupted.state,'idle');
});

test('wake-up buffering keeps protection during recovery and drops it when the attack starts', () => {
  const f=make();f.state='getup';f.t=GETUP_TICKS-3;f.update(tap);
  assert.equal(f.state,'getup');step(f,2);assert.equal(f.state,'punch1');assert.equal(f.invuln,0);
});

test('direction plus attack turns immediately, while a queued turn waits for the next strike', () => {
  for (const def of ROSTER) {
    const f=make(def);f.update({...tap,moveX:-1});assert.equal(f.facing,-1);
    f.update({...tap,moveX:1});assert.equal(f.facing,-1);
    let active=0;
    while(f.state==='punch1'){if(f.inActiveFrames){active++;assert.equal(f.facing,-1);}f.update(EMPTY_INTENT);}
    assert.equal(active,f.getSpec('punch1')!.active);assert.equal(f.state,'punch2');assert.equal(f.facing,1);
  }
});

test('turning into a vulnerable rival selects the finisher in the authoritative match', () => {
  const match=new Match('duel',[
    {id:'a',name:'A',fighter:'ronin',team:0}, {id:'b',name:'B',fighter:'kaito',team:1},
  ] as any);match.intro=0;
  const [a,b]=match.fighters;a.x=600;a.facing=1;b.x=560;b.z=a.z;b.state='dizzy';
  match.input(0,{...tap,moveX:-1});match.tick();
  assert.equal(a.facing,-1);assert.equal(a.state,'finisher');
});

test('light contacts are 67 ms; launch, finisher and KO keep longer hitstop online', () => {
  assert.equal(HITSTOP.light,5);assert.equal(HITSTOP.heavy,10);assert.equal(HITSTOP.finisher,12);assert.equal(HITSTOP.ko,18);
  for(const kind of ['light','heavy','finisher','launch','ko'] as const){
    const match=new Match('duel',[{id:'a',name:'A',fighter:'ronin',team:0},{id:'b',name:'B',fighter:'kaito',team:1}] as any);match.intro=0;
    const [a,b]=match.fighters;a.x=600;b.x=630;b.z=a.z;a.state=kind==='finisher'?'finisher':kind==='light'?'punch1':'runatk';
    if(kind==='launch')a.def={...a.def,attackOverrides:{...a.def.attackOverrides,runatk:{...a.getSpec('runatk'),launchVy:10}}};
    if(kind==='ko')b.hp=1;
    a.t=a.attacking!.startup-1;match.tick();
    assert.equal(b.hit?.k,HIT_INDEX[kind],kind);assert.equal(b.freeze,HITSTOP[kind]);assert.equal(a.freeze,HITSTOP[kind]);
  }
  assert.equal(classifyHit('blocked',0,{damage:30,fromX:0,knockdown:true}),'chip');
});

test('bots use bounded difficulty-specific strings and leave recovery openings', () => {
  for (const difficulty of ['easy','normal','hard','crazy'] as Difficulty[]) {
    let found=false;
    for(let seed=1;seed<=30&&!found;seed++){
      const bot=make();bot.mp=0;const target=make();target.x=530;target.mp=0;
      const brain=new Brain(seed,difficulty);let strikes=0,started=false,last=bot.state;
      for(let tick=0;tick<600;tick++){
        bot.update(brain.think(bot,target));
        if(['punch1','punch2','finisher'].includes(bot.state)&&bot.state!==last){strikes++;started=true;}
        if(started&&bot.state==='idle'){
          found=true;assert.ok(strikes>=1&&strikes<=4,`${difficulty}: ${strikes}`);
          if(difficulty==='normal')assert.ok(strikes===2||strikes===3,`normal: ${strikes}`);
          for(let pause=0;pause<10;pause++){bot.update(brain.think(bot,target));assert.ok(!bot.attacking,'punishable pause');}
          break;
        }
        last=bot.state;
      }
    }
    assert.ok(found,difficulty);
  }
});

test('a bot abandons its follow-up when the target leaves its reach', () => {
  const bot=make();bot.mp=0;const target=make();target.x=530;const brain=new Brain(1,'normal');
  for(let t=0;t<600&&bot.state!=='punch1';t++)bot.update(brain.think(bot,target));
  assert.equal(bot.state,'punch1');target.x=1200;
  while(bot.state==='punch1')bot.update(brain.think(bot,target));assert.equal(bot.state,'idle');assert.equal(bot.comboQueued,false);
});

test('interpolated views smooth movement without changing simulation or interpolating teleports/hitstop', () => {
  const interpolation=new PositionInterpolation();const f=make();interpolation.capture([f]);f.x+=6;f.z+=2;f.y=8;
  const midway=interpolation.view(f,.5);assert.equal(midway.x,503);assert.equal(midway.z,401);assert.equal(midway.y,4);assert.equal(f.x,506);
  midway.x=0;assert.equal(f.x,506);assert.equal(midway.def,f.def);
  f.freeze=4;assert.equal(interpolation.view(f,.5),f);f.freeze=0;f.hidden=true;assert.equal(interpolation.view(f,.5),f);
  f.hidden=false;f.x=900;assert.equal(interpolation.view(f,.5),f);
});

test('camera impulses keep their real duration at 60, 120 and 144 Hz', () => {
  for(const hz of [60,120,144]){
    const impulse=new CameraImpulse();impulse.add([4,3,-2,1,0],[]);
    const samples:Array<[number,number]>=[];
    for(let i=0;i<Math.ceil(hz*.2);i++)samples.push(impulse.sample(60/hz));
    assert.equal(samples[0][0],4);
    for(let i=Math.ceil(hz*5/60);i<samples.length;i++)assert.equal(samples[i][0],0,`${hz} Hz duration`);
    assert.ok(samples.slice(0,Math.ceil(hz*4/60)).some(p=>p[0]<0));
  }
});

test('attack animation holds contact and uses all authored recoil keys before a combo link', () => {
  const spec={startup:6,active:4,recovery:12};const poses={pre:[0,1],hit:2,post:[3,4,5]};
  assert.equal(basicAttackFrame(0,spec,poses,false),0);assert.equal(basicAttackFrame(6,spec,poses,false),2);
  assert.equal(basicAttackFrame(8,spec,poses,false),2);assert.equal(basicAttackFrame(9,spec,poses,false),3);
  const queued=Array.from({length:6},(_,i)=>basicAttackFrame(10+i,spec,poses,true));
  assert.ok(queued.includes(4));assert.equal(queued.at(-1),5);
  assert.equal(basicAttackFrame(10,spec,{pre:[0],hit:1,post:[2]},false),2);
});
