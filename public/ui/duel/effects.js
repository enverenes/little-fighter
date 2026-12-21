// FX share the actor grid. Sample only the simulation clock so impacts freeze
// with their corresponding poses, even on high-refresh displays and replays.
(() => {
  'use strict';
  const frost=['#273051','#35609a','#63d4cf','#bcfff5','#fffada'];
  const fire=['#481c37','#a22b37','#f95932','#ffa744','#ffe6a1'];
  const blood=['#4d162c','#a3233c','#f03948','#ffa08a','#fff8d7'];
  const {sin,cos,abs,round,PI,max,min}=Math;
  const unit=u=>max(0,min(u,1));
  window.duelFX=(c,h,b,t,flash=0,stop=0)=>{
    let paint;
    const box=(x,y,w,z,col)=>{
      const ix=round(x),iy=round(y),ww=round(w),hh=round(z);
      if(iy<39||iy+hh>225||ix>479||ix+ww<0||ww<1||hh<1)return;
      if(paint!==col)c.fillStyle=paint=col;
      c.fillRect(ix,iy,ww,hh);
    };
    // Offset quadratic strokes yield sharp, tapered pixel clusters.
    function arc(x,y,d,points,width,ramp,u=1,start=0){
      const [ax,ay,bx,by,cx,cy]=points;
      const n=Math.ceil(2*max(abs(ax-bx),abs(ay-by),abs(bx-cx),abs(by-cy)));
      if(start>=u||!n)return;
      for(let j=Math.ceil(n*start);j<=n*u;j++){
        const f=j/n,g=1-f;
        const xx=x+d*(g*g*ax+2*g*f*bx+f*f*cx),yy=y+g*g*ay+2*g*f*by+f*f*cy;
        const dx=g*(bx-ax)+f*(cx-bx),dy=g*(by-ay)+f*(cy-by);
        const r=(f-start)/(u-start);
        const w=max(1,round(width*sin(PI*r)**.8));
        const vertical=abs(dx)>abs(dy);
        const stamp=(off,size,k)=>{
          if(vertical)box(xx,yy+off,1,size,ramp[k]);
          else box(xx+d*off,yy,size,1,ramp[k]);
        };
        stamp(-w,2*w+1,1);
        stamp(-w+1,2*w-1,2);
        stamp(-Math.floor(w*.45),round(w*.9),ramp===fire?3:4);
        if(w>3 && (j%19)<10)stamp(-w-3,1,3);
      }
    }
    function streak(x,y,vx,vy,width,palette){
      const n=Math.ceil(max(abs(vx),abs(vy)));if(!n)return;
      for(let i=0;i<=n;i++){
        const r=i/n, a=round(width*(1-r));
        const wide=abs(vx)>abs(vy);
        box(x+vx*r-(wide?0:a),y+vy*r-(wide?a:0),wide?1:2*a+1,wide?2*a+1:1,palette[r<.33?4:r<.68?3:2]);
      }
    }
    function flare(x,y,r,palette){
      for(let i=0;i<8;i++){
        const a=PI*i/4+.11;
        const sz=r*(i%2?.48:1);
        streak(x,y,cos(a)*sz,sin(a)*sz,r/12,palette);
      }
    }
    const X=b.x,Y=b.y,D=b.dir,P=b.p;
    if(b.phase===2 && b.hp>0){
      const spread=b.pose==='roar'?unit(P*2.6):b.pose==='stun'?.47:1;
      const shrug=b.pose==='idle'?0:b.pose==='wind'?6:b.pose==='roar'?-4:16;
      const yf=Y-88+shrug;
      // Ribbed, asymmetric ember feathers flare out from the rear shoulder.
      for(let i=5;i>=0;i--){
        const wobble=sin(t*.11-i*.41);
        const reach=spread*(91-8*i+5*wobble);
        const lift=(58-i*18+7*wobble)*spread;
        if(reach<10)continue;
        const xx=X-16*D;
        const points=[0,6+i*3,reach*.48,-lift*.2-20,reach,-lift];
        arc(xx,yf,-D,points,4-i*.27,fire);
        const f=((t+11*i)%30)/30;
        box(xx-D*(reach+f*9),yf-lift-16*f,2,3-2*f,fire[3]);
      }
      const top=Y-130+shrug;
      if(spread>.4){
        for(let i=-2;i<=2;i++){
          const high=round((14-abs(i)*3+sin(t*.2+i*4)*2)*spread);
          for(let j=0;j<high;j++){
            const w=round(2*(1-j/high)),z=X+D*(5+8*i)+D*i*j*.21;
            box(z-w,top-j,2*w+1,1,fire[j<high*.5?2:3]);
            if(w>0)box(z,top-j,1,1,fire[4]);
          }
        }
        box(X+D*5-17,top,35,2,fire[1]);
        box(X+D*5-16,top,33,1,fire[3]);
        for(let j=-2;j<=2;j++)box(X+D*5-2+abs(j),top+j,5-2*abs(j),1,fire[j===0?4:2]);
      }
    }
    if(b.hp>0 && !flash && (b.pose==='slam'||b.pose==='sweep')){
      const slam=b.pose==='slam';
      const tip=unit((P-.13)/.23),tail=unit((P-.34)/.19);
      arc(X,Y,D,slam?[13,-139,117,-106,87,-1]:[-24,-32,35,-15,104,-61],5,fire,tip,tail);
      if(P>=.36 && P<.54 && slam){
        const f=(P-.36)/.18;
        for(let i=-3;i<=3;i++){
          const x=X+D*87+i*17*f;
          streak(x,Y-2,i*6*(1-f),-(38-abs(i)*8)*(1-f),3*(1-f),fire);
        }
      }
    }
    const {x,y,dir:d,pose,p}=h;
    if(pose==='dash'||pose==='skill1'){
      for(let i=0;i<6;i++){
        const f=((t+i*5)%13)/13;
        const length=(1-f)*54*sin(PI*p);
        if(length>1)box(x-(d>0?length:0)-d*(10+30*f),y-10-i*6,length,1,pose==='dash'?blood[2]:frost[3]);
      }
    }
    const moves={
      cut:[.375,[14,-73,58,-64,84,-54],2,frost],
      cut2:[.41,[24,-58,56,-29,90,-18],3,blood],
      heavy:[.44,[5,-100,87,-95,80,-3],5,blood],
      counter:[.5,[12,-26,62,-39,94,-78],4,frost],
      skill1:[.4,[-14,-32,41,-71,105,-45],4,frost],
      skill2:[.4,[44,-3,99,-68,12,-121],5,frost],
      skill3:[.6,[20,-102,60,-68,57,0],5,blood]
    };
    if(moves[pose]){
      const [impact,path,weight,ramp]=moves[pose];
      const f=p-impact;
      arc(x,y,d,path,weight,ramp,unit(1+f/.19),unit((f-.01)/.21));
    }
    if(pose==='ultimate'){
      const frame=round(p*46);
      for(let i=0;i<5;i++){
        const f=(frame-12-i*6)/8;
        if(f<-.375||f>1)continue;
        const a=i%2?-1:1;
        arc(x,y-43,d,[-15,45*a,52,-14*a,116,-54*a],i===4?6:3,i%2?frost:blood,unit(1+f*2.67),unit(f));
      }
    }
    if(h.parrying && !flash)arc(x,y,d,[17,-82,33,-54,17,-27],2,frost);
    if(flash>0){
      const f=unit(1-flash/14);
      const xx=x+d*20,yy=y-53;
      if(f<.53)flare(xx,yy,34*(1-f*1.8),frost);
      for(let i=0;i<12;i++){
        const a=i*2.4,r=8+f*(31+i*2);
        streak(xx+cos(a)*r,yy+sin(a)*r,cos(a)*17*(1-f),sin(a)*17*(1-f),1-f,frost);
      }
    }
  };
})();
