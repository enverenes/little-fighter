(()=>{
const clips=[
 {idle:12,run:16,jump:16,cut:12,cut2:12,heavy:12,dash:10,parry:9,counter:9,skill1:16,skill2:16,skill3:16,ultimate:32,hurt:8,fall:12},
 {idle:12,run:16,wind:20,slam:28,sweep:28,stun:16,roar:32,fall:20,entrance:20,leap:16}
];
window.duelClips=clips;
let actor=0,index=0,frame=0,play=true,age=0;
function current(){return Object.entries(clips[actor])[index]}
const controls=[['ESC BACK','Escape',7,62],['F FIGHTER','KeyF',74,72],['< MOVE','ArrowUp',151,54],['MOVE >','ArrowDown',210,54],['<','ArrowLeft',269,42],['PLAY','Space',316,108],['>','ArrowRight',429,43]];
function key(code){
 const n=Object.keys(clips[actor]).length,count=current()[1];
 if(code==='KeyF'){actor=1-actor;index=frame=age=0}
 if(code==='Space')play=!play;
 if(code==='ArrowUp'||code==='ArrowDown'){index=(index+n+(code==='ArrowUp'?-1:1))%n;frame=age=0}
 if(code==='ArrowLeft'||code==='ArrowRight'){play=false;frame=(frame+count+(code==='ArrowLeft'?-1:1))%count}
}
window.gallery={
 key,
 tap(x,y){if(y<227)return;const button=controls.find(([,,l,w])=>x>=l&&x<l+w);return button?.[1]},
 tick(){if(play&&++age%4===0)frame=(frame+1)%current()[1]},
 draw(c,box,label,plate){
  const [pose,n]=current(),accent=actor?'#ffab54':'#76e1cf';
  box(0,0,480,270,'#111221');
  for(let x=0;x<480;x+=16)for(let y=36;y<205;y+=16)box(x,y,15,15,'#1e1e30');
  box(0,205,480,1,'#675375');
  label(actor?'MORROW':'RONIN',59,14,accent,2);
  label((({skill1:'GALE',skill2:'RISE',skill3:'DIVE'})[pose]||pose).toUpperCase(),240,14,undefined,2);
  label('FRAME '+(frame+1)+' / '+n,422,17);
  for(let i=-1;i<=1;i++){
   const j=(frame+n+i)%n;
   if(i!==0)label(i===-1?'PREV':'NEXT',240+i*160,48,'#968da6');
   (actor?morrow:ronin)(c,222+i*160,205,1,pose,j/(n-1),j*4);
  }
  const size=Math.floor(436/n);
  for(let i=0;i<n;i++)box(240-Math.floor(n*size/2)+i*size,214,size-2,5,i===frame?accent:'#51465f');
  for(const [s,k,x,w] of controls){
    plate(x,229,w,34,k==='Space'?accent:undefined);
    label(k==='Space'?(play?'PAUSE':'PLAY'):s,x+w/2,242);
  }
 }
}
})();
