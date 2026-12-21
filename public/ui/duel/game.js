(()=>{
const cv=document.querySelector('canvas'),c=cv.getContext('2d',{alpha:false});
c.imageSmoothingEnabled=false;
function fit(){
 const d=devicePixelRatio,s=Math.min(innerWidth/480,innerHeight/270)*d,k=(s<1?s:Math.floor(s))/d;
 cv.style.width=480*k+'px';cv.style.height=270*k+'px'
}
fit();addEventListener('resize',fit);
const ink='#100f20',paper='#ffe4ae',ice='#76e1cf',red='#f35a4d',gold='#ffab54',dim='#574460',dark='#25233c';
const glyphs='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>!/-';
const bits='0e11111f111111 1e11111e11111e 0f10101010100f 1e11111111111e 1f10101e10101f 1f10101e101010 0f10101311110f 1111111f111111 0e04040404040e 0702020212120c 11121418141211 1010101010101f 111b1515111111 11191915131311 0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211 0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 11111115151b11 11110a040a1111 11110a04040404 1f01020408101f 0e11131519110e 040c040404040e 0e11010204081f 1e01010e01011e 02060a121f0202 1f10101e01011e 0e10101e11110e 1f010204080808 0e11110e11110e 0e11110f01010e 01020408040201 10080402040810 04040404040004 01010204081010 0000001f000000'.split(' ').map(g=>g.match(/../g).map(x=>parseInt(x,16)));
function box(x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function label(str,x,y,col=paper,s=1){
 x=Math.round(x-str.length*3*s);
 for(const ch of str){const g=bits[glyphs.indexOf(ch)];if(g)for(let j=0;j<7;j++)for(let i=0;i<5;i++)if(g[j]&(16>>i))box(x+i*s,y+j*s,s,s,col);x+=6*s}
}
function plate(x,y,w,h,col=dim){
 box(x+2,y,w-4,h,ink);box(x,y+2,w,h-4,ink);box(x+2,y+1,w-4,1,col);box(x+2,y+h-2,w-4,1,col);
 for(const a of [x+1,x+w-2])box(a,y+2,1,h-4,col)
}
let b,h,mode='title',t=0,stop=0,shake=0,fx=[],keys=new Set(),taps=new Set(),pointers=new Map(),sound,finish=0,flash=0;
let wave=0,scene=0,prior='title',chain=0,comboEnd=0;
function reset(){
 b={x:353,y:216,hp:400,dir:-1,pose:'idle',p:0,phase:1,stun:0};
 h={x:107,y:216,hp:100,dir:1,energy:20,pose:'idle',p:0};
 fx=[];scene=chain=comboEnd=finish=stop=shake=flash=wave=0;keys.clear();taps.clear()
}
reset();
function tone(f,len,type='triangle',end=40,vol=.13){
 if(!sound)return;
 const o=sound.createOscillator(),g=sound.createGain(),z=sound.currentTime;o.type=type;o.frequency.setValueAtTime(f,z);o.frequency.exponentialRampToValueAtTime(end,z+len);g.gain.setValueAtTime(vol,z);g.gain.exponentialRampToValueAtTime(.0001,z+len);o.connect(g).connect(sound.destination);o.start();o.stop(z+len)
}
function start(){
 if(window.AudioContext){sound??=new AudioContext();sound.resume()}
 if(mode==='outro'||mode==='intro')return;
 const intro=mode==='title'||mode==='won';
 if(mode!=='pause')reset();
 mode=intro?'intro':'play';tone(250,.6)
}
function pause(){if(mode==='play'){mode='pause';keys.clear();taps.clear()}else if(mode==='pause')start()}
const buttons=[['ArrowLeft','<',5,34],['ArrowRight','>',42,34],['ShiftLeft','SHIFT',79,47],['KeyS','S JUMP',129,48],['KeyD','D PARRY',180,52],['KeyA','A CUT',235,47],['KeyQ','Q GALE',285,45],['KeyW','W RISE',333,45],['KeyE','E DIVE',381,45],['KeyR','R ULT',429,46]];
function browse(k){
 if(mode==='gallery'){
   if(k==='Escape'||k==='KeyG')mode=prior;else gallery.key(k);
   return true
 }
 if(k==='KeyG'&&['pause','title','won','lost'].includes(mode)){prior=mode;mode='gallery';return true}
 return false
}
function press(k){keys.add(k);taps.add(k)}
onkeydown=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;const k=e.code==='ShiftRight'?'ShiftLeft':e.code;
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 if(browse(k))return;
 if(k==='Escape')pause();else if(mode!=='play'&&(k==='Enter'||k==='Space'))start();else if(mode==='play')press(k)};
onkeyup=e=>keys.delete(e.code==='ShiftRight'?'ShiftLeft':e.code);
onblur=()=>{if(mode==='play')pause()};
cv.onpointerdown=e=>{
 const r=cv.getBoundingClientRect(),x=480*(e.clientX-r.left)/r.width,y=270*(e.clientY-r.top)/r.height;
 if(mode==='gallery')return browse(gallery.tap(x,y));
 if(mode!=='play'&&y>224&&x>322&&browse('KeyG'))return;
 if(mode!=='play')return start();
 if(y<38&&Math.abs(x-240)<22)return pause();
 const a=buttons.find(([,,l,w])=>x>=l&&x<l+w&&y>227);if(a){cv.setPointerCapture(e.pointerId);pointers.set(e.pointerId,a[0]);press(a[0])}
};
cv.onlostpointercapture=e=>{keys.delete(pointers.get(e.pointerId));pointers.delete(e.pointerId)};
function spray(x,y,col,n=18){
 for(let i=0;i<n;i++){let a=Math.random()*6.28,v=1+Math.random()*4;fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,life:9+Math.random()*10,col:i%3?col:paper})}
}
function tick(){
 if(mode==='pause'||mode==='won'||mode==='lost')return;
 if(stop){stop--;return}
 if(mode==='gallery')return gallery.tick();
 t++;
 if(mode==='title'){b.p=(t%96)/95;h.p=(t%84)/83;return}
 if(mode==='intro'||mode==='outro'){
   const entry=mode==='intro';
   if(entry){
    if(scene===34)tone(430,.17,'square',81,.043);
    if(scene===63)tone(160,.85,'sawtooth',27,.09);
    if(scene===108)tone(92,.72,'sine',610);
    if(scene===146)tone(410,.28);
   }else if(scene===35||scene===137)for(const f of [293,440,586])tone(f,1.4,'sine',f*1.01,.053);
   if(++scene>=(entry?180:210)){mode=entry?'play':'won';scene=0}
   return
 }
 if(shake)shake--;if(flash)flash--;if(wave)wave--;
 fx=fx.filter(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.18;return --q.life>0});
 const ev=[];
 if(!h.hp||!b.hp){
   if(!b.hp)bossTick(b,h,ev);else heroTick(h,b,keys,taps,ev);
   if(++finish>=68)mode=b.hp?'lost':'outro';
   return
 }
 const phase=b.phase;
 heroTick(h,b,keys,taps,ev);taps.clear();bossTick(b,h,ev);
 if(phase!==b.phase){spray(b.x,168,red,72);shake=12;tone(160,1,'sawtooth',25,.08)}
 for(const e of ev){
  if(e.type==='strike'){
   if(b.pose==='roar')continue;
   const armored=!b.open&&['cut','cut2','heavy'].includes(e.pose);
   b.hp=Math.max(0,b.hp-Math.ceil(e.damage*(armored?.32:1)));
   if(['cut','cut2','heavy'].includes(e.pose))h.energy=Math.min(100,h.energy+7);
   chain=t<comboEnd?chain+1:1;comboEnd=t+76;
   spray(e.x,e.y,armored?dim:gold,e.final?30:12);stop=e.final?5:2;shake=e.final?4:2;
   tone(armored?740:190,.13,'triangle',armored?280:32);
   if(!b.hp){stop=11;shake=10;spray(b.x,162,gold,84);tone(140,1);break}
  }else{
   if(e.kind==='jump'){wave=15;for(let i=0;i<480;i+=12)spray(i,216,ice,4)}
   else spray(e.x,b.pose==="sweep"?162:213,gold,30);
   shake=6;tone(95,.32);
   if(Math.abs(h.x-e.x)>e.r||h.invulnerable||(e.kind==='jump'&&h.y<200))continue;
   if(e.kind==='parry'&&h.parrying){
    b.stun=52;b.hp=Math.max(0,b.hp-13);h.riposte=1;h.energy=Math.min(100,h.energy+25);stop=8;flash=14;
    spray(h.x+h.dir*20,164,ice,50);tone(1350,.46,'sine',780)
   }else{
    comboEnd=0;h.hp=Math.max(0,h.hp-e.damage);h.hurt=16;stop=5;shake=8;spray(h.x,h.y-48,red);tone(108,.21,'sawtooth',32,.07)
   }
  }
 }
}
function meter(x,y,w,f,col){
 box(x-2,y-2,w+4,10,ink);box(x,y,w,6,dark);box(x,y,w*f,6,col);if(f)box(x,y,w*f,1,paper)
}
function render(){
 if(mode==='gallery')return gallery.draw(c,box,label,plate);
 if(mode==='intro'||mode==='outro')return cinema(c,mode,scene);
 if(mode==='won'){cinema(c,'outro',209);endCard();return}
 box(0,0,480,270,ink);c.save();
 if(shake)c.translate(Math.round(Math.sin(t*7)*shake*.55),Math.round(Math.cos(t*3)*shake*.32));
 arena(c,t,b.phase);brokenGate(c,t,mode==='title'?1:0);
 for(const q of [h,b]){
 const r=q===h?20:42;
 for(let i=-3;i<=3;i++){let w=r-2*i*i;box(q.x-w,216+i,w*2,1,ink)}
 }
 const col=b.cue==='jump'?ice:b.cue==='dash'?red:gold;
 if(b.cue&&b.hp&&h.hp&&!flash){
  let l=Math.max(0,b.target-b.radius),r=Math.min(480,b.target+b.radius);
  box(l,217,r-l,2,col);
  for(let i=l;i<r-6;i+=10)box(i,214,5,2,col)
 }
 morrow(c,b.x,b.y,b.dir,b.pose,b.p,t);
 ronin(c,h.x,h.y,h.dir,h.pose,h.p,t);
 duelFX(c,h,b,t,flash,stop);
 if(wave)for(let i=0;i<480;i+=4){
 const height=Math.round((11+7*Math.sin(i*5+t*.3))*wave/15);
 box(i,216-height,4,height,ice);box(i,216-height,4,2,paper)
 }
 for(const q of fx){box(q.x,q.y,2,1,q.col);box(q.x-q.vx,q.y-q.vy,1,1,q.col)}
 c.restore();
 if(mode==='title'){
  plate(157,20,166,50,gold);label('KESSAI',241,30,red,3);label('KESSAI',240,28,paper,3);label('THE DROWNED GATE',240,55,ice);
  plate(158,231,164,27,gold);label('ENTER / TAP TO FIGHT',240,241,t%60<45?paper:gold);framesButton();
  return
 }
 plate(7,6,207,28);plate(266,6,207,28);
 label('RONIN',31,11);label('MORROW',445,11);label(b.phase===2?'II':'I',281,11,gold);
 meter(14,22,193,h.hp/100,red);meter(273,22,193,b.hp/400,gold);
 box(14,34,193,4,ink);box(14,34,193*h.energy/100,3,ice);
 for(let i=1;i<5;i++)box(14+193*i/5,34,1,4,ink);
 label('SP '+h.energy,168,11,ice);
 if(chain>1&&t<comboEnd){plate(7,46,66,17);label(chain+' HITS',40,51,gold)}
 plate(226,6,28,24);box(235,13,3,10,paper);box(242,13,3,10,paper);
 if(b.hp&&h.hp&&(flash||b.cue||b.pose==='roar'||b.stun)){
 const msg=flash?'DEFLECT!':b.stun?'STRIKE!':b.pose==='roar'?'RISING TIDE':b.cue==='parry'?'D PARRY':b.cue==='dash'?'SHIFT DASH':'S JUMP';
 plate(197,43,86,18,flash?ice:col);label(msg,240,48,flash?ice:col);
 if(b.cue&&!flash){
 let n=Math.min(40,b.left);
 box(239-n,62,2,4,paper);box(240+n,62,2,4,paper);box(233,63,14,2,col)
 }
 }
 for(const [k,s,x,w] of buttons){
 const cost=k==='KeyR'?100:['KeyQ','KeyW','KeyE'].includes(k)?20:0;const a=keys.has(k)||k==='KeyR'&&h.energy>=100;
 plate(x,233,w,30,a?ice:dim);
 label(s,x+w/2,245,a?ice:h.energy<cost?'#948199':cost?gold:paper)
 }
 if(mode!=='play')endCard()
}
function framesButton(){plate(334,231,120,27);label('G / FRAMES',394,241,ice)}
function endCard(){
 framesButton();
 plate(143,88,194,65,gold);label(mode==='pause'?'PAUSED':mode==='won'?'GATE BROKEN':'FALLEN',240,101,paper,2);
 label(mode==='pause'?'ENTER / RESUME':'ENTER / FIGHT AGAIN',240,131,ice)
}
let prev=0,acc=0;
function frame(now){
 acc+=Math.min(100,now-prev)*.06;prev=now;
 while(acc>=1){tick();acc--}
 render();requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
})();
