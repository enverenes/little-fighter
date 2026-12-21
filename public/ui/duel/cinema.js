// The Drowned Gate. Timelines are deterministic, with one world pixel per texel.
(() => {
  const {round:r,sin,cos,abs,floor}=Math;
  const ink='#0b1123', navy='#161c34', rust='#99463b', wood='#52243a',brass='#b86243',
    ember='#ff7140',fire='#ffda8d',jade='#377995',aqua='#76e1cf',ivory='#eefff4';
  const clamp=n=>Math.max(0, Math.min(1,n));
  const mix=(a,b,u)=>r(a+(b-a)*u);
  const smooth=u=>u*u*(3-2*u);
  function rect(c,x,y,w,h,k) {
    c.fillStyle=k;c.fillRect(r(x),r(y),r(w),r(h));
  }
  function stroke(c,x,y,u,v,k,size=1){
    const n=Math.max(1,abs(r(u-x)),abs(r(v-y)));
    for(let i=0;i<=n;i++)rect(c,mix(x,u,i/n),mix(y,v,i/n),size,size,k)
  }
  function star(c,x,y,L,color){
    rect(c,x-L,y,L*2+1,1,color);rect(c,x,y-L,1,L*2+1,color);
    rect(c,x-1,y-1,3,3,ivory)
  }
  // Separate timbers and snapped ropes sag down once the middle support breaks.
  function gate(c,t,mended=0) {
    const broken=1-mended;
    for(const side of [-1,1]){
      const post=241+side*23,base=side===1?7:4;
      for(let y=103;y<=155;y++){
        const bend=r(broken*side*base*(155-y)/52);
        const x=post+bend;
        rect(c,x-4,y,8,1,ink);
        rect(c,x-3,y,5,1,y>=145?navy:wood);
        rect(c,x-side*3,y,1,1,y<145?rust:brass);
        if(y===141||y===144||y===109)rect(c,x-5,y,10,1,ink)
      }
      for(let d=1;d<=43;d++){
        const x=241+side*d;
        const cut=broken*(side===1?12:7);
        const tilt=r((24-d)*broken*(side===1?.64:.36));
        const y=102-floor((d/43)**4*6)+tilt;
        if(d>cut){
          rect(c,x,y-2,1,8,ink);
          rect(c,x,y+1,1,4,wood);
          rect(c,x,y+5,1,1,brass);
          if(d<36){
            rect(c,x,y+12,1,4,ink);
            rect(c,x,y+12,1,2,rust)
          }
        }else if(d>cut-4)rect(c,x,y+2,1,1,ink);
        if(d<24&&d>cut){
          const z=y+17+r(5*cos(d*.066)+broken*(23-d)*.52);
          rect(c,x,z,1,1,wood);
          if(d%7===0) {
            const lean=r(sin(t*.086+d)*1.5);
            stroke(c,x,z+1,x+lean,z+4,'#e3ac90');
            rect(c,x+lean-1,z+4,2,1,brass);
          }
        }
      }
    }
    if(mended>.8){
      rect(c,237,101,9,17,ink);
      rect(c,238,104,7,11,brass);
      rect(c,239,105,5,9,wood);
      star(c,241,110,2,aqua)
    }
  }
  window.brokenGate=gate;

  // Soul lights are hand plotted mask shapes with a drifting flame trail.
  function soul(c,x,y,t,stolen=false){
    const mid=stolen?ember:aqua,outer=stolen?wood:jade;
    for(let i=1;i<10;i++){
      rect(c,x-2+sin(t*.18+i*.52)*2,y-2-i,i>6?1:3,1,i>4?outer:mid);
    }
    for(let j=-4;j<=4;j++){
      const w=[5,5,4,4,2][abs(j)];
      rect(c,x-w,y+j,2*w+1,1,outer);
      rect(c,x-w+1,y+j,2*w-1,1,mid)
    }
    rect(c,x-3,y-2,7,5,ivory);rect(c,x-2,y-1,1,2,navy);rect(c,x+2,y-1,1,2,navy)
  }
  function halo(c,t,size,k){
    for(let i=0;i<56;i++){
      const a=i*Math.PI/28+t*.012;
      rect(c,241+size*cos(a),135+size*sin(a),1,1,k);
      if(i%7===0)rect(c,240+(size+2)*cos(a),134+(size+2)*sin(a),3,3,k)
    }
  }
  function sparks(c,x,y,age,color){
    if(age<0||age>42)return;
    for(let i=0;i<48;i++){
      const angle=i*2.4, speed=(i%7+2)*.45;
      const a=age*speed;
      const dx=x+cos(angle)*a,dy=y+sin(angle)*a+age*(age-24)*.074;
      if(dy>216||age>24+i%19)continue;
      stroke(c,dx,dy,dx+cos(angle)*speed,dy+sin(angle)*speed,i%4?color:ivory)
    }
  }
  function shadow(c,x,w){
    for(let i=-3;i<=3;i++)rect(c,x-w+i*i,216+i,2*w-2*i*i,1,ink)
  }
  function bars(c,n){
    rect(c,0,0,480,n,ink);rect(c,0,270-n,480,n,ink)
  }
  function opening(c,t){
    const fracture=clamp((t-34)/17), landing=clamp((t-35)/28);
    const bx=mix(241,353,smooth(landing)),by=216-r(29*(1-landing)+46*sin(landing*Math.PI));
    const rush=clamp((t-109)/38);
    const hx=mix(-68,107,1-(1-rush)**2);
    arena(c,t,1);
    gate(c,t,1-fracture);
    if(t<50)halo(c,t,17+sin(t*.16)*2+fracture*32,t<30?aqua:ember);
    if(t>24&&t<=43){
      const n=clamp((t-24)/10);
      for(let i=-3;i<=3;i++){
        const x=241+i*3;
        stroke(c,x,134,x+8*n,134-67*n,i===0?ivory:ink);
        stroke(c,x,134,x-3*n,134+43*n,i===0?ivory:ink)
      }
    }
    if(t>=34&&t<85){
      // Falling pieces of the lintel.
      for(let i=0;i<26;i++){
        const d=t-34,u=241+d*sin(i*2.4)*(1+i%4),v=103-d*(i%8)*.64+d*d*.13;
        if(v>212)continue;
        stroke(c,u,v,u+cos(d*.25+i)*(i%7+2),v+sin(d*.25+i)*(i%7+2),i%4?wood:brass,2)
      }
    }
    if(t>=35){
      shadow(c,bx,12+landing*29);
      const pose=t<70?'entrance':t<119?'roar':'idle';
      morrow(c,bx,by,-1,pose,t<70?(t-35)/34:t<119?(t-70)/48:(t-119)/84,t)
    }
    for(let i=0;i<3;i++){
      const a=i*2.094+Math.min(t,34)*.064;
      const u=clamp((t-68-i*5)/31),j=smooth(u);
      if(u>=1)continue;
      const x=mix(241+cos(a)*(10+fracture*23),348,j);
      const y=mix(135+sin(a)*(9+fracture*18),123,j)-r(sin(u*Math.PI)*32);
      if(u>0)stroke(c,x,y,x-10*sin(u*3),y-4,ember);
      soul(c,x,y,t+i*8,u>.63)
    }
    sparks(c,241,115,t-34,fire);sparks(c,353,215,t-63,ember);
    if(t>=96&&t<117)star(c,349,122,r(21*sin((t-96)*.15)),ember);
    if(t>=109){
      shadow(c,hx,20);
      ronin(c,hx,216,1,t<137?'run':t<147?'dash':'idle',
        t<137?(t-109)%18/18:t<147?(t-137)/9:(t-147)/84,t);
      sparks(c,90,216,t-145,fire)
    }
    bars(c,r(29*clamp((180-t)/24)))
  }
  function ending(c,t){
    const rebuild=smooth(clamp((t-95)/42));
    arena(c,t,t<137?2:1);gate(c,t,rebuild);
    shadow(c,107,20);ronin(c,107,216,1,'idle',t%84/84,t);
    if(t<85){
      // Dissolve the fallen boss in integer scanlines, starting at the feet.
      const h=clamp((t-36)/49);
      if(!h){shadow(c,353,42);morrow(c,353,216,-1,'fall',1,t)}
      else {
        const mask=window.cinema.mask??=document.createElement('canvas');
        if(mask.width!==480||mask.height!==270){mask.width=480;mask.height=270}
        const g=mask.getContext('2d');g.clearRect(0,0,480,270);
        morrow(g,353,216,-1,'fall',1,t);
        for(let j=0;j<120;j++){
          if(j<h*127+(j*53%17)-12)continue;
          c.drawImage(mask,248,216-j,219,1,248,216-j,219,1)
        }
        for(let i=0;i<68;i++){
          const a=i*2.4;
          rect(c,353+sin(a)*44+h*i*.44,217-h*127-i%17,2,1,i%3?ember:fire)
        }
      }
    }
    sparks(c,350,181,t-35,ember);
    if(t>=35)for(let i=0;i<3;i++){
      const u=clamp((t-35-i*6)/74),a=i*2.094+(t-108)*.066;
      const rise=clamp((t-145-i*6)/48);
      const x=mix(350,241,smooth(u))+r(cos(a)*u*14);
      const y=mix(181,135,smooth(u))+r(sin(a)*u*12-sin(u*Math.PI)*(70+i*13)-rise*162);
      if(u>0)soul(c,x,y,t+i*8,u<.26)
    }
    if(t>=108&&t<168)halo(c,t,16+Math.max(0,t-137)*1.6,aqua);
    sparks(c,241,110,t-137,aqua);
    if(t>=134&&t<151)star(c,241,110,r(29*sin((t-134)*.18)),aqua);
    bars(c,r(29*clamp(t/20)))
  }
  window.cinema=(c,kind,t)=>{
    c.save();c.imageSmoothingEnabled=false;
    if(kind==='intro')opening(c,t);else ending(c,t);
    c.restore()
  }
})();
