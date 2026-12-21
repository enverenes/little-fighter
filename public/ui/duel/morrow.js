// Morrow, keeper of the drowned gate. Coordinates are in native arena pixels.
window.morrow = function(c,x,y,dir,pose='idle',p=0,t=0){
 const {sin,cos,round,abs,min,max,PI}=Math, clamp=v=>max(0,min(1,v)),ease=v=>clamp(v)**2*(3-2*clamp(v));
 const K='#100f20',S='#25233c',D='#20354a',M='#2d5563',T='#3e8387',H='#76b8ad',L='#b3e0c7',
 B='#573035',C='#a45a36',G='#da8a40',Y='#ffcd70',F='#ffe4ae',R='#83332e';
 c.save();c.translate(round(x),round(y));c.scale(dir,1);
 function box(col,x,y,w=1,h=1){c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h))}
 function line(col,x,y,u,v,w=1){
  const n=max(1,Math.ceil(max(abs(u-x),abs(v-y))));
  c.fillStyle=col;
  for(let i=0;i<=n;i++)c.fillRect(round(x+(u-x)*i/n),round(y+(v-y)*i/n),w,w);
 }
 function poly(col,...a){
  c.fillStyle=col;
  let low=1e3,high=-1e3;
  for(let i=0;i<a.length;i++){a[i]=round(a[i]);if(i%2){low=min(low,a[i]);high=max(high,a[i])}}
  let xs=[];
  for(let j=low;j<high;j++){
   xs.length=0;
   for(let i=0,k=a.length-2;i<a.length;k=i,i+=2){
    const y0=a[k+1],y1=a[i+1];
    if((y0>j)!=(y1>j))xs.push(round(a[k]+(a[i]-a[k])*(j-y0)/(y1-y0)));
   }
   xs.sort((u,v)=>u-v);
   for(let i=0;i<xs.length;i+=2)c.fillRect(xs[i],j,xs[i+1]-xs[i],1);
  }
 }
 function local(x,y,draw){c.save();c.translate(round(x),round(y));draw();c.restore()}
 function stud(x,y){box(K,x-2,y-1,5,3);box(C,x-1,y-2,3,4);box(Y,x,y-2,2,2)}
 const run=pose==='run',stun=pose==='stun',fall=pose==='fall',wind=pose==='wind',attack=pose==='slam'||pose==='sweep',roar=pose==='roar',sweep=pose==='sweep';
 const beat=Math.floor(t/3)*.72,walk=run?sin(beat):0,breathe=sin(Math.floor(t/5)*.5);
 const draw=wind?ease(p):attack?1-ease(p/.36):0,hit=attack?ease(p/.36)*(1-ease((p-.65)/.35)):0;
 const down=fall?ease(p*1.7):0,weak=stun?.82+sin(t*.3)*.045:down,shout=roar?sin(p*PI):0;
 const X=round(-10*draw+14*hit+7*weak+5*Number(run)-5*shout);
 const Y0=round(-67+2*breathe+5*abs(walk)-7*draw+(sweep?6:15)*hit+13*weak-7*shout+2*down);
 // Sailcloth splits around the moving greaves.
 for(let i=0;i<4;i++){
  const a=X-29+i*6,b=a-16+round(4*sin(t*.14+i)+5*draw-14*Number(run)),v=-10-i*4-abs(walk)*7;
  poly(K,a,Y0-10,a+17,Y0,b+11,v-4,b-8,v+3,b-3,v-9,b-14,v-5);
  poly(i%2?D:M,a+2,Y0,a+10,Y0,b+5,v-7,b-4,v,b,v-10,b-9,v-8);
  line(T,a+2,Y0,b-7,v-11);line(C,b-7,v-12,b+5,v-10,2);
 }
 for(const d of [1,-1]){
  const f=d*(22+walk*17),lift=run?max(0,d*cos(beat))*11:0,knee=f+3+d*weak*4;
  line(K,d*11-12,Y0+13,knee-12,-39-lift,24);line(S,d*11-9,Y0+15,knee-9,-38-lift,18);
  local(f,-lift,()=>{
   poly(K,-12,-35,11,-37,10,-14,18,-10,20,-1,-13,-1);
   poly(D,-10,-30,9,-30,6,-13,14,-10,17,-5,-10,-5);
   poly(M,1,-30,9,-30,6,-11,1,-14);line(T,7,-25,5,-13,2);
   for(let i=0;i<3;i++){line(K,-10,-22+i*4,5,-20+i*4);line(M,-8,-21+i*4,-3,-20+i*4)}
   poly(B,-10,-10,6,-12,16,-9,17,-6,-10,-6);line(G,6,-12,15,-9,2);box(H,7,-5,10,1);box(M,-9,-5,12);
   local(knee-f,-30+weak*6,()=>{
    poly(K,-14,-7,3,-13,14,-8,11,5,2,10,-12,5);
    poly(M,-11,-6,3,-10,12,-7,9,3,1,7,-10,3);
    poly(T,3,-10,12,-7,9,2,2,6);line(H,3,-10,11,-7);
    line(D,-10,-2,0,3,2);stud(3,-2)
   })
  })
 }
 local(X,Y0,()=>{
  // Ribbed brigandine and the hanging tabard.
  poly(K,-30,-21,21,-25,31,-8,17,21,21,36,4,53,-23,38,-19,16);
  poly(D,-24,-16,23,-19,24,-4,15,14,-18,17);
  for(let i=0;i<3;i++){
   const j=i*5;
   poly(K,-16,j-7,8,j,22,j-6,19,j,7,j+6,-18,j);
   line(M,-13,j-5,7,j+2,3);line(T,8,j+2,18,j-3,2);line(H,14,j,18,j-2)
  }
  poly(M,-17,18,16,15,19,34,5,49,-21,36);poly(S,-12,18,3,21,-6,41,-20,35);
  poly(B,1,20,15,18,16,36,6,47,-1,41);line(G,0,37,6,44,2);line(Y,6,44,15,33);line(C,8,25,7,39,2);
  box(K,-21,13,39,9);box(B,-18,15,34,5);box(G,-13,15,28);
  poly(K,-3,16,6,10,15,16,6,25);poly(G,0,16,6,12,12,16,6,22);stud(6,17);
  for(let i=0;i<8;i++){const u=-19+i*3,v=19+round(sin(i*.43)*7);box(K,u-1,v-1,6,5);box(i%2?C:Y,u,v,4,2)}
  // Carapace.
  poly(K,-27,-24,9,-31,29,-19,27,-6,8,5,-21,-6);
  poly(M,-21,-22,8,-27,26,-18,24,-7,8,2,-20,-8);
  poly(T,8,-22,24,-18,23,-8,8,0);
  poly(D,-16,-19,8,-13,22,-18,9,-5);
  line(G,-14,-12,8,-2,2);line(Y,8,-2,24,-11,2);line(L,20,-10,24,-13);
  // Helmet. The brass crest sweeps backwards in the wake.
  local(9+weak*6,-24+weak*10-shout*5,()=>{
   poly(K,-16,-8,-7,-17,5,-17,14,-10,15,8,7,16,-11,10);
   poly(M,-14,-7,-6,-15,4,-15,12,-9,13,7,7,12,-9,8);
   poly(D,-12,-5,-2,-13,3,-12,0,7,-10,7);
   poly(T,2,-14,5,-14,12,-8,2,-7);line(H,-6,-14,4,-15);line(L,5,-14,11,-9);
   poly(K,-5,-6,14,-7,14,2,7,5,-6,1);
   box(C,0,-4,14,4);box(Y,2,-3,11,2);box(F,6,-3,7);
   line(C,-6,-9,13,-9,2);line(Y,3,-9,13,-9);
   poly(B,5,-8,9,-8,8,11,5,12);box(G,6,-8,2,16);box(Y,6,-7,1,8);
   for(let i=0;i<3;i++)box(K,-3+i*3,3,2,5);
   line(K,-9,-3,-18,-9,6);poly(K,-21,-9,-23,-23,-16,-13,-6,-8,-8,2);
   poly(C,-19,-9,-21,-18,-16,-11,-7,-7,-8,-1);line(Y,-20,-16,-17,-10);line(G,-17,-10,-9,-6,2);stud(-9,-3)
  })
 })
 const q=1-hit-draw,angle=(.77+walk*.2-weak*.38-shout*1.9)*q+draw*(-1.81)+(sweep?-.04:.47)*hit;
 const hx=round((39+walk*11+weak*9)*q +27*draw+(sweep?40:45)*hit);
 const hy=round((Y0+11+walk*6-weak*2-shout*16)*q-98*draw+(sweep?-29:-44)*hit);
 function arm(ax,ay,bx,by){
  const ex=(ax+bx)/2-5,ey=(ay+by)/2+8;
  for(const [v,col] of [[11,K],[9,D],[5,M]]){
   line(col,ax-v,ay-v,ex-v,ey-v,2*v);line(col,ex-v,ey-v,bx-v,by-v,2*v)
  }
  line(T,ex+1,ey-8,bx,by-8,2);line(B,ex-2,ey-8,ex-2,ey+5,4);line(G,ex,ey-8,ex,ey+4)
 }
 function fist(a,b){
  local(a,b,()=>{
   poly(K,-10,-6,1,-11,11,-7,11,6,4,11,-9,8);
   poly(D,-8,-5,1,-9,9,-6,9,5,4,8,-7,6);
   for(let i=0;i<3;i++){box(M,-3+i*4,-6+i,3,10);box(H,-3+i*4,-6+i,3,2)}
   box(B,-9,-6,4,13);box(G,-8,-6,2,9);stud(-6,-5);
   line(K,-3,2,7,4,2);line(T,-3,4,6,6);
  })
 }
 arm(X+20,Y0-8,hx,hy);
 // Forged anchor. Project the integer scan-line mesh along the moving haft.
 const u=cos(angle),v=sin(angle);
 local(hx,hy,()=>{
  function iron(col,...a){const b=[];for(let i=0;i<a.length;i+=2)b.push(a[i]*u-a[i+1]*v,a[i]*v+a[i+1]*u);poly(col,...b)}
  iron(K,-29,-5,49,-5,49,5,-29,5);iron(B,-27,-3,41,-3,41,3,-27,3);iron(G,-26,-3,41,-3,41,-1,-26,-1);
  for(let i=-26;i<33;i+=7)iron(C,i,-3,i+2,-3,i+5,3,i+3,3);
  iron(K,-30,-7,-24,-7,-24,7,-30,7);iron(G,-29,-5,-26,-5,-26,5,-29,5);
  for(let i of [-1,1]){
   iron(K,29,0,32,i*10,44,i*17,39,i*20,30,i*15,36,i*31,55,i*21,63,0);
   iron(M,34,0,35,i*9,48,i*17,40,i*24,34,i*20,37,i*28,53,i*20,61,0);
   iron(T,44,i*23,53,i*16,59,0,61,0,53,i*20,37,i*28);
   iron(H,37,i*28,52,i*18,60,0,62,0,54,i*21);
   iron(L,36,i*29,45,i*22,46,i*24);
   iron(B,32,0,34,i*10,47,i*17,43,i*12,39,0);
   iron(G,33,0,35,i*9,40,i*11,37,0)
  }
  iron(K,35,0,46,-12,60,0,46,12);
  iron(G,38,0,46,-9,57,0,46,9);
  iron(B,40,0,46,-6,54,0,46,6);
  iron(F,43,0,46,-4,50,0,46,4);
 })
 fist(hx,hy);
 const fx=round((-24+walk*15+weak*11)*q+31*draw+21*hit),fy=round((Y0+30-abs(walk)*7-shout*22)*q-76*draw+(sweep?-24:-51)*hit);
 arm(X-22,Y0-7,fx,fy);
 local(X-22,Y0-11,()=>{
  poly(K,-24,-13,-15,-8,-5,-17,9,-15,19,-7,20,8,8,18,-15,13,-21,5,-18,-3);
  poly(D,-18,2,-8,-11,7,-13,16,-5,18,6,7,15,-14,10);
  poly(M,-17,0,-8,-12,6,-14,16,-6,6,2);
  poly(T,-17,0,-8,-12,6,-14,1,-10);
  line(H,-10,-10,5,-14,2);line(L,2,-14,7,-13);
  poly(C,-21,-10,-13,-6,-7,1,-16,-3);line(Y,-20,-9,-14,-6);
  for(let j of [0,7]){line(B,-17,1+j,7,6+j,3);line(G,-16,1+j,7,6+j);line(Y,7,6+j,17,j,2)}
  stud(-10,6);stud(1,8);stud(13,6)
 })
 fist(fx,fy);
 c.restore();
}
