const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
c.imageSmoothingEnabled=false;
const foes=[
 ['warden','Morrow','THE BREAKWATER','saltworks','#ffbe63',235,['maul','quake','charge','maul'],['chain','quake','charge','quake','maul']],
 ['sevrin','Sevrin','THE KILN','foundry','#ff6c44',250,['furnace','charge','vent','chain'],['vent','chain','furnace','charge','vent']],
 ['glasswitch','Veyra','THE MIRROR','harbor','#86f6ff',300,['shards','blink','chain','shards'],['mirror','blink','shards','chain','mirror']],
 ['regent','Nacre','THE DROWNED KING','tidegate','#c6acff',310,['tide','chain','blink','crown'],['crown','mirror','tide','chain','charge','crown']]
];
const gold='#ffd785',red='#ff4656',white='#fff6dc',cyan='#77f9ff',ink='#080b19',floor=291;
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),sign=x=>x<0?-1:1,round=Math.round;
const held=new Set(),tap=new Set(),art={},clips={},dust=[],effects=[],ghosts=[];
let manifest,index=0,def,hero,boss,phase,clock,freeze,shake,flash,intro,transition,step,mode='load',serial=0,combo,lastHit,muted=false,audio,win=0;
const image=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
const base='/sprites/runtime/';
async function load(i){
 const id=++serial;mode='load';index=i;def=foes[i];overlay(def[1],'Loading…',true);
 [...$('roster').children].forEach((b,k)=>b.classList.toggle('active',k===i));
 try{
 manifest??=await fetch(base+'manifest.json').then(r=>r.json());
 const enemy='enemy-'+foes[i][0];
 const files=new Set();
 for(const [key,v] of Object.entries(manifest.sprites)){
  const [who,pose]=key.split('/');
  if((who===enemy||who==='ronin')&&/^(idle|run|jump|jumpatk|defend|hurt|fall|punch1|punch2|finisher|guardbreak|skill_dash|skill_ultimate|skill_riposte|enemy-skill-[abc]|enemy-ultimate)$/.test(pose)){
   clips[key]=v;v.frames.forEach(n=>files.add(n));
  }
 }
 const list=[...files].filter(n=>!art[n]);
 await Promise.all([image('/arenas/'+foes[i][3]+'-cinematic-v1.png').then(a=>art["bg"+i]=a),
 image(base+'portrait-'+enemy+'.png').then(a=>art[enemy]=a),
 ...Array.from({length:10},async()=>{while(list.length){const n=list.pop();art[n]=await image(base+manifest.images[n])}})]);
 if(serial!==id)return;
 art.bg=art["bg"+i];reset();intro=0;mode='ready';paint();overlay(def[1],'Draw blade   /   Enter');
 }catch(e){if(id===serial){mode='error';overlay('Artwork unavailable','Reload')}}
}
function overlay(title,label,disabled=false){$('veil').hidden=false;$('title').textContent=title;$('play').textContent=label;$('play').disabled=disabled}
function reset(){
 hero={id:'ronin',x:158,y:0,v:0,dir:1,hp:110,pose:'idle',t:0,age:0,inv:0,energy:0,dash:0,parry:0,queued:0,chain:0};
 boss={id:'enemy-'+def[0],x:481,y:0,dir:-1,hp:def[5],pose:'idle',age:0,wait:32,stun:0,guard:0,hit:0,move:null};
 intro=94;phase=1;clock=step=shake=flash=freeze=transition=combo=win=0;lastHit=-100;
 held.clear();tap.clear();dust.length=ghosts.length=effects.length=0;
}
function sound(hz,duration,gain=.06,type='triangle',end=hz*.4){
 if(!audio||muted)return;const a=audio,o=a.createOscillator(),g=a.createGain(),t=a.currentTime;
 o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);
 g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(a.destination);o.start();o.stop(t+duration);
}
function play(){
 if(mode==='load')return;if(mode==='error')return load(index);
 if(window.AudioContext){audio??=new AudioContext();audio.resume()}
 if(mode==='won'&&index<3)return load(index+1);
 if(mode!=='paused'){reset();sound(95,.85,.16);sound(520,.65,.04,'sine')}
 mode='play';$('veil').hidden=true;tap.clear();held.clear();
}
function pause(){if(mode==='play'){mode='paused';overlay('Paused','Resume')}else if(mode==='paused')play()}
$('pause').onclick=pause;$('play').onclick=play;$('sound').onclick=()=>{$('sound').textContent=(muted=!muted)?'Sound off':'Sound on'};
foes.forEach((f,i)=>{const b=document.createElement('button');b.textContent='0'+(i+1)+'   '+f[1];b.style.setProperty('--tone',f[4]);b.onclick=()=>load(i);$('roster').append(b)});
const controls={ArrowLeft:'←',ArrowRight:'→',KeyA:'Cut',KeyS:'Jump',KeyD:'Parry',ShiftLeft:'Dash',KeyE:'Pierce',KeyR:'Eclipse'};
function down(key){if(!held.has(key))tap.add(key);held.add(key)}
for(const [key,label] of Object.entries(controls)){
 const b=document.createElement('button');b.innerHTML='<i>'+(key.startsWith('Key')?key[3]:key==='ShiftLeft'?'⇧':'')+'</i> '+label;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(key)};
 b.onlostpointercapture=()=>held.delete(key);$('keys').append(b);
}
onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Enter'||e.code==='Escape'){e.preventDefault();if(!e.repeat)e.code==='Escape'?pause():mode!=='play'&&play();return}
 if(controls[e.code]){e.preventDefault();if(!e.repeat)down(e.code)}};
onkeyup=e=>held.delete(e.code);onblur=()=>{held.clear();if(mode==='play')pause()};
function burst(x,y,color,n=20){
 for(let j=0;j<n;j++){const a=Math.random()*6.283,v=1+Math.random()*6;dust.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-1,life:9+Math.random()*18,color:j%3?color:white})}
}
function fx(x,y,col,size,angle=0,ring=false){effects.push({x,y,col,size,angle,ring,t:0})}
function echo(f){ghosts.push({...f,life:10})}
function hitBoss(d,posture,parried=false){
 const b=boss;if(b.hp<=0)return;
 if(!parried&&!b.stun&&hero.pose!=="skill_ultimate"&&hero.pose!=="skill_dash"){
  const armored=b.move&&b.move.t<=b.move.wind+(b.move.repeat-1)*b.move.delay;
  if(armored){b.armorFlash=9;d=Math.ceil(d*.25);posture=Math.ceil(posture*.25)}
  else if(!b.move){d=Math.ceil(d*.65);posture=Math.ceil(posture*.65)}
 }
 b.hp=Math.max(0,b.hp-d);b.hit=5;b.guard+=b.stun?0:posture;
 hero.energy=Math.min(100,hero.energy+(parried?28:8));
 combo=clock-lastHit<65?combo+1:1;lastHit=clock;
 freeze=parried?7:3;shake=parried?7:3;
 burst(b.x,floor-b.y-55,parried?cyan:gold);sound(120,.16,.13,'triangle',32);
 if(b.guard>=100||parried){b.guard=0;b.move=null;b.y=0;b.stun=parried?48:55;b.wait=12;b.pose='guardbreak';b.age=0;fx(b.x,floor-53,cyan,94,0,true);sound(1250,.46,.08,'sine',700)}
 if(!b.hp){win=95;freeze=10;flash=5;shake=10;fx(b.x,floor-60,white,400,-.45);sound(90,1,.21)}
}
function hurt(d,canParry){
 const h=hero;if(h.inv||h.hp<=0)return;
 if(canParry&&h.pose==='defend'&&h.t>=10){
  h.inv=28;h.parry=0;h.pose='skill_riposte';h.t=18;h.age=0;
  h.dir=sign(boss.x-h.x);h.x=clamp(boss.x-h.dir*52,30,610);
  hitBoss(18,100,true);flash=3;fx(h.x,floor-44,white,165,-.42*h.dir);return;
 }
 h.hp=Math.max(0,h.hp-d);h.inv=31;h.pose='hurt';h.age=0;h.t=15;h.x=clamp(h.x+sign(h.x-boss.x)*25,26,614);freeze=5;shake=7;
 combo=0;burst(h.x,floor-42,red);sound(78,.26,.18,'sawtooth',24);
 if(!h.hp){mode='lost';overlay('Fallen','Retry   /   Enter')}
}
function player(){
 const h=hero,b=boss,axis=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
 for(const k of ['inv','dash','parry','queued','t'])if(h[k]>0)h[k]--;
 h.age++;h.y=Math.max(0,h.y+h.v);h.v=h.y?h.v-.64:0;
 if(tap.has('KeyA'))h.queued=10;
 const free=!h.t,canCancel=free||(['punch1','punch2','finisher','jumpatk'].includes(h.pose)&&h.age>=8);
 function act(p,t){h.pose=p;h.t=t;h.age=0;h.dir=sign(b.x-h.x)}
 if(canCancel){
  if(tap.has('KeyR')&&h.energy>=100){act('skill_ultimate',60);h.energy=0;h.inv=65;sound(170,.8,.11,'sine',1300)}
  else if(tap.has('KeyD')&&!h.parry){act('defend',19);h.parry=32;sound(440,.12)}
  else if(tap.has('ShiftLeft')&&!h.dash){act('dash',14);h.dir=axis||h.dir;h.inv=18;h.dash=33;sound(230,.17)}
  else if(tap.has('KeyE')&&h.energy>=20){act('skill_dash',21);h.energy-=20;h.inv=13}
  else if(tap.has('KeyS')&&!h.y){act('jump',0);h.v=12.8;h.y=1;burst(h.x,floor,white,7)}
  else if(free&&(h.queued||held.has('KeyA'))){
   h.chain=clock-lastHit>40?0:(h.chain+1)%3;
   act(h.y?'jumpatk':['punch1','punch2','finisher'][h.chain],h.chain===2?23:15);h.queued=0;
  }
 }
 if(!h.t){
  h.dir=sign(b.x-h.x);h.x+=axis*4.1;
  const p=h.y?'jump':axis?'run':'idle';if(h.pose!==p)h.age=0;h.pose=p;if(axis)h.dir=axis;
 }else if(h.pose==='dash'||h.pose==='skill_dash'){
  if(h.age%2===0)echo(h);
  h.x+=h.dir*(h.pose==='dash'?9: h.age<12?13:0);
  if(h.pose==='skill_dash'&&h.age<13&&!h.struck&&Math.abs(h.x-b.x)<96){hitBoss(21,22);h.struck=true;fx(h.x,floor-48,cyan,146,-.12)}
 }else if(h.pose==='skill_ultimate'){
  if([10,18,26,34,42,51].includes(h.age)){
   echo(h);h.x=clamp(b.x+(h.age%16<8?-64:64),28,612);h.dir=sign(b.x-h.x);
   fx(b.x,floor-50,h.age===51?white:red,250,h.age*1.721);hitBoss(h.age===51?22:6,6);h.energy=0;
  }
 }else if(['punch1','punch2','finisher','jumpatk'].includes(h.pose)){
  if(h.age<6&&Math.abs(h.x-b.x)>55)h.x+=h.dir*3;
  if(h.age===5){
   const end=h.pose==='finisher';sound(345,.1,.045,'sawtooth');
   fx(h.x+h.dir*53,floor-h.y-40,end?gold:'#ff5261',end?84:61,(h.chain===1?.42:-.42)*h.dir);
   if(Math.abs(h.x-b.x)<110&&Math.abs(h.y-b.y)<89)hitBoss(end?16:9,end?21:11);
  }
 }
 if(h.pose!=='skill_dash')h.struck=false;
 h.x=clamp(h.x,26,614);
}
// Windup, recovery, damage. Gold strokes are interruptible by a perfect guard.
const moves={maul:[47,36,22],chain:[30,34,12],charge:[40,38,18],quake:[44,37,20],furnace:[57,34,22],vent:[39,24,16],blink:[32,28,17],shards:[43,30,16],mirror:[34,32,17],crown:[49,34,22],tide:[42,34,21]};
function pattern(){
 const b=boss,h=hero;b.age++;if(b.hit)b.hit--;if(b.armorFlash)b.armorFlash--;
 if(b.stun){b.stun--;b.pose='guardbreak';return}
 if(!b.move){
  b.dir=sign(h.x-b.x);const close=Math.abs(b.x-h.x)<114;
  b.pose=close?'idle':'run';if(!close)b.x+=b.dir*(phase===1?2.1:2.9);
  if(--b.wait>0)return;
  const seq=def[5+phase],kind=seq[step++%seq.length],spec=moves[kind];
  const wind=spec[0]-(phase===2?5:0);
  const low=['quake','tide'].includes(kind),zone=['furnace','vent','shards','crown'].includes(kind);
  const repeat=kind==='chain'?3:kind==='mirror'||kind==='tide'?2:1;
  b.move={kind,wind,t:0,low,zone,repeat,delay:kind==='tide'?39:kind==='chain'?21:28,damage:spec[2],recover:spec[1],marks:[],from:b.x};
  b.age=0;
 }
 const m=b.move,k=m.kind;m.t++;
 const n=Math.min(m.repeat-1,Math.max(0,Math.floor((m.t-m.wind+m.delay-1)/m.delay)));
 const t=m.t-m.wind-n*m.delay;
 if(m.t===1||t===1-m.delay&&n>0){
  m.target=h.x;m.from=b.x;b.dir=sign(h.x-b.x);
  if(k==='blink'||k==='mirror'){echo(b);b.x=clamp(h.x-h.dir*92,40,600);b.dir=sign(h.x-b.x);m.from=b.x;burst(b.x,floor-50,def[4])}
  m.marks=k==='crown'?[90,205,320,435,550]:k==='shards'?[h.x-119,h.x,h.x+119]:k==='furnace'?[h.x-52,h.x+52]:[h.x];
  sound(155,.22,.05,'sine',340);
 }
 const pose=m.low?'enemy-skill-b':m.zone?'enemy-ultimate':k==='chain'?['punch1','punch2','finisher'][n]:k==='maul'?'enemy-skill-a':'enemy-skill-c';
 b.pose=pose;b.progress=t<0?clamp(.42+t*.009,0,.42):clamp(.57+t*.035);
 if(k==='maul')b.y=t<0?Math.sin(Math.PI*clamp(-t/32))*65:0;
 if(!m.zone&&!m.low&&t<0&&t>=-8){
  const dest=clamp(m.target-b.dir*53,30,610);
  b.x+=(dest-b.x)/(-t);if(t%2===0)echo(b)
 }
 if(t===0){
  shake=5;sound(95,.29,.14,'triangle',25);burst(b.x,floor,def[4],22);
  if(m.zone){
   for(const x of m.marks){effects.push({element:index===1?'fire':'crystal',x,y:floor,col:def[4],size:k==='furnace'?62:39,angle:0,t:0});
    fx(x,185,red,134,Math.PI/2);burst(x,floor,def[4]);}
   if(m.marks.some(x=>Math.abs(x-h.x)<(k==='furnace'?62:39)))hurt(m.damage,false)
  }else if(m.low){
   fx(b.x,floor,def[4],360,0,true);
   for(let x=0;x<=640;x+=64){
    effects.push({element:'wave',x,y:floor,col:def[4],size:32,angle:0,t:0});
    burst(x,floor,def[4],9)
   }
   if(h.y<31)hurt(m.damage,false);
  }else{
   fx(b.x+b.dir*49,floor-43,gold,100,b.dir*(n%2?-.6:.56));
   if(Math.abs(h.x-b.x)<112&&h.y<90)hurt(m.damage,true);
  }
 }
 if(n===m.repeat-1&&t>=m.recover){b.move=null;b.wait=phase===1?20:10;b.age=0;b.progress=null}
}
function tick(){
 if(freeze>0){freeze--;return}
 clock++;shake*=.81;flash=Math.max(0,flash-1);
 for(const list of [dust,effects,ghosts])for(let i=list.length-1;i>=0;i--){
  const v=list[i];if(list===dust){v.x+=v.vx;v.y+=v.vy;v.vy+=.22}
  if(list===effects?++v.t>12:--v.life<=0)list.splice(i,1)
 }
 if(win){boss.pose='fall';boss.progress=clamp((95-win)/35);boss.y=Math.sin(Math.PI*clamp((95-win)/36))*48;
  if(!--win){mode='won';overlay(index===3?'Crown shattered':'Duel won',index===3?'Fight again':'Next   /   '+foes[index+1][1])}return}
 if(intro){if(tap.size)intro=1;intro--;tap.clear();return}
 if(transition){transition--;tap.clear();return}
 if(phase===1&&boss.hp<=def[5]/2){
  phase=2;step=0;transition=62;boss.move=null;boss.stun=0;boss.guard=0;boss.y=0;boss.pose='enemy-ultimate';boss.progress=.6;boss.wait=24;
  burst(boss.x,floor-58,def[4],70);fx(boss.x,floor-58,def[4],260,0,true);sound(80,.84,.16,'sawtooth',33);return
 }
 player();tap.clear();if(!win)pattern();
}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
function text(s,x,y,size,col=white,align='center'){
 c.font='900 '+size+'px system-ui';c.textAlign=align;c.fillStyle=ink;c.fillText(s,x+1,y+2);c.fillStyle=col;c.fillText(s,x,y);
}
function line(x,y,u,v,col,width=1){
 c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function sprite(f,echo=false){
 const pose=f.pose==='dash'?'skill_dash':f.pose;
 const clip=clips[f.id+'/'+pose]||clips[f.id+'/idle'],n=clip.frames.length;
 let frame=Math.floor(f.age/(pose==='run'?4:9))%n;
 if(f.id==='ronin'&&f.t)frame=Math.min(n-1,Math.floor(f.age*n/(f.age+f.t)));
 if(f.id!=='ronin'&&(f.move||transition||win))frame=Math.min(n-1,Math.floor((f.progress||0)*n));
 const im=art[clip.frames[frame]],o=clip.origins[frame],box=clip.boxes[frame];
 c.save();c.translate(round(f.x),floor-round(f.y));c.scale(f.dir,1);
 if(echo){c.globalAlpha=f.life*.044;c.globalCompositeOperation='lighter'}
 else if(f.hit>2||f.pose==='hurt'&&f.age<3)c.filter='brightness(3.5)';
 const scale=f.id==='ronin'?1.65:1.83;
 c.drawImage(im,box.x,box.y,box.w,box.h,round((box.x-o.x)*scale),round((box.y-o.y)*scale),round(box.w*scale),round(box.h*scale));
 c.restore()
}
function warnings(){
 const m=boss.move;if(!m||boss.stun||win)return '';
 const next=m.t<=m.wind?m.wind-m.t:Math.ceil((m.t-m.wind)/m.delay)*m.delay+m.wind-m.t;
 if(m.t>m.wind+(m.repeat-1)*m.delay)return '';
 const col=m.low?cyan:m.zone?red:gold,lit=next<=9;
 if(m.zone){
  const w=m.kind==='furnace'?62:39;
  for(const x of m.marks){
   rect(x-w,0,w*2,floor,lit?'#ff304746':'#ef284622');
   rect(x-w,floor-5,w*2,6,col);rect(x-w,0,2,291,col);rect(x+w,0,2,291,col);
   for(let i=0;i<8;i++)rect(x-3,260-((i*35+clock*3)%204),6,11,col);
  }
 }else if(m.low){
  rect(0,floor-23,640,23,lit?'#80faff99':'#80faff33');rect(0,floor-2,640,3,col);
  for(let j=0;j<640;j+=28){line(j,floor-7,j+6,floor-14,col,2);line(j+6,floor-14,j+12,floor-7,col,2)}
 }else{
  const x=boss.x,y=floor-boss.y-133;
  for(const d of [-1,1])line(x+d*(10+next),y,x+d*3,y,col,3);
  line(x,y-10,x,y+10,lit?white:col,3);
  if(lit)rect(x-3,y-3,7,7,white)
 }
 const s=m.zone?'DASH   ·   ⇧':m.low?'JUMP   ·   S':'PARRY   ·   D';
 rect(274,49,92,21,ink);text(s,320,64,11,col);return s
}
function meter(x,y,w,value,col){
 rect(x-2,y-2,w+4,11,ink);rect(x,y,w,7,'#382331');rect(x,y,w*clamp(value),7,col);rect(x,y,w*clamp(value),1,white)
}
function paint(){
 c.setTransform(1,0,0,1,0,0);
 const h=hero,b=boss,col=def[4],j=shake;
 c.save();c.translate(round((Math.random()-.5)*j),round((Math.random()-.5)*j));
 const zoom=win?1.13:transition?1.09:intro?1+.13*intro/94:h.pose==='skill_ultimate'?1.06:1;
 c.translate(320,215);c.scale(zoom,zoom);c.translate(-320,-215);
 const x=clamp((h.x+b.x)/1280);
 c.drawImage(art.bg,-4-x*140,-4,790,370);
 rect(0,0,640,360,phase===2?'#32082842':'#0b0c2126');
 const grad=c.createLinearGradient(0,220,0,370);grad.addColorStop(0,'#080c1900');grad.addColorStop(1,'#030511dd');rect(0,220,640,150,grad);
 if(phase===2){
  for(let i=0;i<17;i++){
   const px=(i*47+clock*.16)%700-32;
   const ht=40+30*Math.sin(i+clock*.06);
   rect(px,216-ht,8,ht,col+'36');rect(px+2,206-ht,2,ht,col+'80');
  }
 }
 for(let i=0;i<76;i++){
  const px=(i*127+clock*(i%4+.5)*.26)%650,py=(i*71+350-clock*(i%3+1)*.21%350)%350;
  rect(px,py,i%4?1:3,2,i%2?col+'aa':'#fff5da77')
 }
 if(h.pose==='skill_ultimate')rect(0,0,640,360,'#18051dbb');
 const cue=warnings();
 for(const f of [h,b]){c.fillStyle='#060817ad';c.beginPath();c.ellipse(f.x,floor,38-f.y*.11,6,0,0,Math.PI*2);c.fill()}
 ghosts.forEach(f=>sprite(f,true));sprite(b);sprite(h);
 if(h.pose==='defend'&&h.t>=10){c.strokeStyle=cyan;c.lineWidth=3;c.beginPath();c.arc(h.x,floor-42,52,0,7);c.stroke()}
 if(b.armorFlash&&!b.stun)text("ARMOR",b.x,floor-104,10,gold);
 if(b.stun)text('BREAK',b.x,floor-143,12,cyan);
 for(const v of effects){
  const p=v.t/13;c.save();c.globalAlpha=1-p;c.translate(v.x,v.y);c.rotate(v.angle);
  if(v.element){
   const rise=Math.min(1,p*6+.18),width=v.size;
   for(let i=-3;i<=3;i++){
    const dx=i*width/4,ht=rise*(v.element==='wave'?32:196)*(1-.18*Math.abs(i)+.13*Math.sin(i*4+v.x));
    const lean=v.element==='fire'?Math.sin(p*11+i)*13:i*5;
    c.beginPath();c.moveTo(dx-width/4,0);c.lineTo(dx+lean,-ht);
    c.lineTo(dx+width/4,0);c.fillStyle=v.col;c.fill();
    line(dx,0,dx+lean,-ht*.91,white,2)
   }
  }else if(v.ring){
   c.strokeStyle=v.col;c.lineWidth=5*(1-p);c.beginPath();c.ellipse(0,0,v.size*p,v.size*p*(v.y===floor?.15:1),0,0,Math.PI*2);c.stroke()
  }else{
   for(let i=-v.size;i<v.size;i+=2){
    const w=(1-Math.abs(i/v.size))*(1-p)*12;
    const yy=(i*i/v.size)*.15;
    rect(i,yy-w/2,2,w,v.col);rect(i,yy,2,Math.max(1,w*.35),white)
   }
  }
  c.restore()
 }
 for(const d of dust)line(d.x,d.y,d.x-d.vx*2,d.y-d.vy*2,d.color,2);
 c.restore();
 if(flash)rect(0,0,640,360,'#ffeedd48');
 rect(0,0,640,45,'#050a17ca');text('RONIN',19,19,13,white,'left');text(def[1].toUpperCase(),621,19,13,white,'right');
 meter(19,25,246,h.hp/110,'#ff5b63');meter(375,25,246,b.hp/def[5],col);
 rect(19,36,h.energy*2.46,4,cyan);rect(375,36,b.guard*2.46,4,gold);
 text('0'+(index+1),320,23,20,gold);text(phase===1?'I':'II',320,39,11);
 if(combo>1&&clock-lastHit<65)text(combo+' HITS',23,82,18,gold,'left');
 text('E  '+(h.energy>=20?'READY':'20')+'     /     R  '+h.energy+'%',18,345,11,h.energy>=100?white:cyan,'left');
 if(intro||transition){
  const t=intro||transition,slide=Math.max(0,t-(intro?79:47),15-t)*29;
  c.save();c.translate(slide,0);
  c.beginPath();c.moveTo(0,85);c.lineTo(640,54);c.lineTo(640,216);c.lineTo(0,248);c.closePath();c.clip();
  rect(0,40,640,215,'#090b18ed');c.drawImage(art[b.id],335,-19+t*.45,310,310);
  for(let i=0;i<24;i++)line(280+i*4,60,207+i*4,242,ink,6);
  text(intro?def[2]:'PHASE   II',32,133,14,col,'left');text(intro?def[1].toUpperCase():['RUPTURE','MELTDOWN','REFRACTION','UNDERTOW'][index],30,184,38,white,'left');
  c.restore();line(0,247,640,215,col,2)
 }
 const hint=cue|| (h.energy===100?'R   /   ECLIPSE READY':b.stun?'POSTURE BROKEN  ·  ATTACK':'');
 if($('cue').textContent!==hint)$('cue').textContent=hint
}
let last=0,acc=0;
function loop(now){
 if(mode==='play'){
  acc+=Math.min(100,now-last)*.06;
  while(acc>=1&&mode==='play'){tick();acc--}
  paint();
 }else acc=0;
 last=now;requestAnimationFrame(loop)
}
load(0);requestAnimationFrame(loop);
