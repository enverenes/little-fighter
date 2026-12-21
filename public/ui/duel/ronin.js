// Ronin | salt-wind school. All coordinates are drawn on the gameplay pixel grid.
(()=>{
const palette='100f20 25233c 302950 474573 7475a0 979ec5 442138 a23443 e9a06f fde5b5 9b8059 f7c65b ffe4ae 751539 cf2145 ff504b ff9970 7985a6 bcbcd0 eae2cd fffadc 3eb4db 9cf6ff ffffff'.split(' ').map(a=>'#'+a);
const head=[
'        0   00    ',
'   00  0k000k0  00',
'    0k0kkkjkk000k0',
' 00 0jkkkjkjkkjk0 ',
'  0kjkkjjkjkkjkkk0',
'00jjjkjjjjkjkjjj00',
' 0jijjjijijjjiij0 ',
'  0ijjiijijij0ij0 ',
' 0iihihh0ii08i0i0 ',
'000hi00g8000800h0 ',
'  0hh088870bk0 00 ',
' 0h000780880880   ',
' 00 0d07778880    ',
'   0eeed00670     ',
'  0feffffed00     ',
'   0deeeeed0      ',
'    0000000       '].map(s=>Array.from(s,x=>x===' '?-1:parseInt(x,36)));
const {round:r,sin,cos,PI}=Math,clamp=n=>Math.min(1,Math.max(0,n));
window.ronin=function(c,x,y,dir,pose='idle',p=0,t=0){
 x=r(x);y=r(y);p=clamp(p);
 function box(k,a,b,w=1,h=1){
  c.fillStyle=palette[k];c.fillRect(x+dir*r(a)-(dir<0?w:0),y+r(b),w,h)
 }
 function line(k,a,b,u,v,w=1){
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-a),Math.abs(v-b)))),d=w>>1;
  for(let j=0;j<=n;j++)box(k,a+(u-a)*j/n-d,b+(v-b)*j/n-d,w,w)
 }
 function poly(k,...a){
  let low=500,high=-500;
  for(let i=1;i<a.length;i+=2){a[i]=r(a[i]);low=Math.min(low,a[i]);high=Math.max(high,a[i])}
  for(let j=low;j<high;j++){
   const xs=[];
   for(let i=0,m=a.length-2;i<a.length;m=i,i+=2){
    const b=a[i+1],d=a[m+1];
    if((b<=j)!==(d<=j))xs.push(r(a[i]+(a[m]-a[i])*(j-b)/(d-b)))
   }
   xs.sort((a,b)=>a-b);
   for(let i=1;i<xs.length;i+=2)box(k,xs[i-1],j,1+xs[i]-xs[i-1]);
  }
 }
 const run=pose==='run',air=pose==='jump',dash=pose==='dash',hit=pose==='hurt',fall=pose==='fall',guard=pose==='parry',rev=pose==='cut2',ult=pose==='ultimate',heavy=pose==='heavy',swing=pose==='cut'||rev||ult||heavy;
 if(ult) p=p<.21?p*.23/.21:p>.86?.44+(p-.86)*4:.23+((p-.21)%.13)*3;
 const cycle=Math.floor(t/3)*PI/5,walk=sin(cycle),breath=r(1.3*sin(t*.085)),wave=Math.floor(t/4);
 const wind=clamp(p/(heavy?.33:.23)),snap=clamp((p-(heavy?.33:.23))/(heavy?.22:.21)),strike=1-(1-snap)**2,recover=clamp((p-.66)/.34),impact=sin(PI*snap),drive=strike-recover;
 const collapse=fall?clamp(p*1.5):0;
 const hip=run?-4:dash?-6:hit?-4:fall?-7*collapse:swing?9*drive-4*(wind-strike):0;
 const H=r(-23+(run?Math.abs(walk)*4:dash?11:guard?3:air?0:fall?11*collapse:swing?(heavy?7:4)*drive+3*(wind-strike):breath));
 const lean=r(run?11:dash?16:hit?-11:fall?-17*collapse:guard?3:swing?3-10*(wind-strike)+9*drive:3);
 const X=hip+lean,Y=H-18+r(Math.abs(lean)*.37+collapse*10);
 const hx=X+(hit?-4:fall?-7:2),hy=Y-15+r(collapse*5);
 const front=run?17*walk:air?12:dash?14:fall?19:13+(swing?7*drive:0);
 const back=run?-17*walk:air?-17:dash?-28:fall?9:-13;
 function leg(foot,z,f){
  const side=f?1:-1,u=hip+side*4,v=H+1;
  const k=(u+foot)*.5+4+(air&&f?6:0),l=Math.min((v+z)*.5-1,z-4)-(air&&f?7:0);
  line(0,k,l,foot,z-4,7);line(1,k,l,foot,z-4,5);
  line(f?4:3,k+2,l,foot+1,z-4,2);
  box(0,foot-3,z-4,10,4);box(1,foot-2,z-4,7,3);box(3,foot+2,z-3,4);
  box(10,foot-2,z-6,5,1);
  poly(0,u-7,v-5,u+6,v-4,k+6,l,k+4,l+5,k-5,l+4,k-7,l+1);
  poly(f?2:1,u-6,v-4,u+5,v-3,k+5,l,k+3,l+3,k-4,l+3,k-6,l);
  poly(f?4:3,u+2,v-3,u+5,v-1,k+4,l,k+3,l+1);
  poly(f?3:2,u-4,v-3,u,v,k-2,l+3,k-5,l);
  line(1,u,v,k,l+2);
 }
 leg(back,run?-Math.max(0,9*cos(cycle)):air?-7:0,false);
 leg(front,run?-Math.max(0,-9*cos(cycle)):air?-11:0,true);
 // Saya and brass bindings.
 const tip=hip-34,tipY=Math.min(-5,H+10);
 line(0,tip,tipY,hip+6,H-3,5);line(2,tip,tipY,hip+6,H-3,3);
 line(4,tip,tipY-1,hip+5,H-4);box(11,tip,tipY-1,2,3);
 // Two tapered scarf tails with staggered cloth motion.
 for(let j=1;j>=0;j--){
  let a=X-1,b=Y-3;
  for(let i=1;i<=7;i++){
   const u=X-i*(j?4:6),v=Y-3+(dash||run?-i*.85:air?-i*1.6:i*(j?1.9:.65))+sin(wave*.6-i*.85+j)*i*.72-5*drive;
   const w=i<3?5:i<6?4:2;
   poly(0,a,b-w,u,v-w+1,u,v+1,a,b+2);
   poly(j?13:14,a,b-w+1,u,v-w+2,u,v,a,b+1);
   if(!j)line(i%3?15:16,a,b-w+1,u,v-w+2);
   a=u;b=v;
  }
 }
 // Back arm and lamellar coat.
 const freeX=X+(dash||swing?-18:10),freeY=Y+(guard?2:10);
 line(0,X,Y,freeX,freeY,8);line(2,X,Y,freeX,freeY,6);box(10,freeX-2,freeY-2,5,2);
 poly(0,X-9,Y-2,X+6,Y-4,X+10,Y+3,hip+8,H,hip+15,Math.min(-1,H+12),hip+6,H+10,hip-1,H+6,hip-10,H+13,hip-23,H+11,hip-12,H,hip-8,H-4);
 poly(2,X-8,Y-1,X+5,Y-3,X+8,Y+3,hip+6,H,hip+12,H+10,hip,H+4,hip-11,H+11,hip-20,H+10,hip-10,H,hip-6,H-4);
 poly(3,X-7,Y-1,X+5,Y-2,hip+1,H-3,hip-5,H-3);
 poly(1,X-6,Y+1,X+1,Y+6,hip+4,H-1,hip,H-2);
 line(4,X+6,Y+1,hip+3,H-4,2);line(11,X+6,Y+2,hip+4,H-6);
 poly(4,hip-6,H,hip-10,H+7,hip-18,H+9);
 line(10,hip-18,H+10,hip-10,H+10);line(10,hip-10,H+10,hip-4,H+6);
 box(0,hip-8,H-4,16,6);box(13,hip-7,H-3,14,4);box(15,hip-6,H-3,13);
 box(11,hip+2,H-3,4,4);box(6,hip+3,H-2,2,2);
 for(let b=0;b<head.length;b++)for(let a=0;a<head[b].length;a++){
  const k=head[b][a];if(k>=0)box(k,hx+a-9,hy+b)
 }
 if(fall){line(0,X,Y+4,X+9,-4,6);line(2,X,Y+4,X+9,-4,4);line(17,X+9,-3,X+45,-2,2);line(20,X+11,-4,X+45,-3);return}
 const handX=r(X+(swing?10-17*(wind-strike)+10*drive:guard?13:dash?-9:run?-8:hit?-8:10));
 const handY=r(Y+(swing?10+(rev?6:-26)*(wind-strike)+(rev?-16:1)*drive-6*impact:guard?8:dash?8:run?11:hit?14:13));
 const elbowX=r((X-6+handX)/2-3),elbowY=r((Y+handY)/2+6);
 line(0,X-6,Y+2,elbowX,elbowY,10);line(0,elbowX,elbowY,handX,handY,8);
 line(2,X-6,Y+2,elbowX,elbowY,8);line(1,elbowX,elbowY,handX,handY,6);
 line(4,elbowX,elbowY-2,handX,handY-2);
 for(let j=0;j<3;j++){
  const a=X-11+j,b=Y+j*3;
  box(0,a-1,b,10,4);box(3,a,b,8,3);box(4,a,b,6);box(11,a+1,b+1);
 }
 const angle=swing?.23*(1-wind+recover)+(rev?1.65:-2.15)*(wind-strike)+(rev?-.84:heavy?.59:.32)*drive:guard?-1.35:dash||run?2.96:hit?1.18:air?-.65:.23;
 function sword(a,fx){
  const u=cos(a),v=sin(a),len=heavy?39:35;
  const seg=(k,i,j,d,w=1,e=d)=>line(k,handX+u*i-v*d,handY+v*i+u*d,handX+u*j-v*e,handY+v*j+u*e,w);
  if(fx){seg(ult?22:17,12,len,0,1,-2);return}
  seg(0,-9,6,0,5);seg(6,-9,5,0,3);seg(11,-9,-8,0,3);
  seg(0,5,len,0,4,-2);seg(17,5,len,0,3,-2);seg(ult?22:20,6,len,-1,1,-3);
  seg(23,len-3,len+2,-2,1,-4);
  seg(0,5,5,-5,3,5);seg(11,5,5,-5,1,5);seg(12,5,5,-4,1,-2);
  box(0,handX-3,handY-3,7,7);box(3,handX-2,handY-2,5,5);box(10,handX-2,handY-2,5);box(11,handX+1,handY-2,2)
 }
 if(swing&&snap>0&&snap<1){
  const d=rev?1:-1;
  for(let i=1;i<=17;i++){
   let a=angle+d*i*.071;
   line(ult?21:17,handX+cos(a)*32,handY+sin(a)*32,handX+cos(a)*36,handY+sin(a)*36,2);
   box(ult?22:23,handX+cos(a)*37,handY+sin(a)*37,3,3)
  }
  sword(angle+d*.56,true)
 }
 sword(angle,false)
};
})();
