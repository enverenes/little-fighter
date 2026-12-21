// The sunken pass. Every layer uses the same 480 x 270 texel grid.
(() => {
  const layers = [], {sin,cos,round:r,sqrt,abs,floor:F}=Math;
  function build(red){
    const layer=document.createElement('canvas');
    layer.width=480;layer.height=270;
    const c=layer.getContext('2d');
    let seed=9721;
    const rand=n=>F(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n);
    function box(x,y,w,h,k){c.fillStyle=k;c.fillRect(r(x),r(y),r(w),r(h))}
    function disc(x,y,radius,k){
      for(let j=-radius;j<=radius;j++){
        let w=F(sqrt(radius*radius-j*j));box(x-w,y+j,2*w+1,1,k)
      }
    }
    const ink='#0b1123',navy='#161c34',shade='#202d48',slate='#354b63',jade='#4b7482',
          brass='#b86243',ember=red?'#ff5144':'#ff9852',fire='#ffe499';
    const sky=red?['#1b162e','#301d3d','#512642','#843545','#b24d48','#da6a48']:
      ['#141932','#222340','#3b3456','#65465e','#a45a61','#d6755e'];
    [0,29,53,76,99,118].forEach((y,i)=>{
      box(0,y,480,157-y,sky[i]);
      if(i)for(let j=0;j<330;j++){
        let x=rand(240)*2;box(x,y-rand(6),2+rand(4),1,sky[i])
      }
    });
    for(let i=0;i<106;i++)box(rand(480),rand(69),1,1,i%4?'#756387':'#e3ac90');
    for(let i=0;i<95;i++){
      let x=rand(500)-30,y=rand(92),k=sky[Math.max(0,F(y/26)-1)];
      for(let j=0;j<6;j++)box(x+rand(46),y+rand(5),5+rand(37),1+rand(3),k)
    }
    const mx=241,my=86;
    [62,53,46,43,42].forEach((rad,i)=>disc(mx,my,rad,
      (red?['#753040','#b94143','#ea4f3c','#ffad59','#ff7140']:['#995565','#c4645e','#f2845b','#ffe7a0','#ffb66a'])[i]));
    for(let j=-41;j<=41;j++){
      let w=F(sqrt(42*42-j*j));
      if(j>4)box(mx-w,my+j,2*w+1,1,j>24?red?'#d23d36':'#fb7452':red?'#ef5031':'#ff9759');
      for(let k=0;k<2;k++){
        let q=rand(w*2);
        if(sin(j*.27)+cos(q*.21)>.45)box(mx-w+q,my+j,Math.min(2*w-q,rand(9)),1,red?'#ef5b3e':'#ffa059')
      }
    }
    for(const [x,y,w] of [[106,62,114],[263,75,77],[169,96,57],[249,107,82],[111,115,92],[40,89,84],[280,51,85]]){
      for(let i=0;i<14;i++)box(x+rand(w/2),y+rand(6),rand(w*.6)+8,1+rand(3),sky[2]);
      box(x+7,y+9,w-12,1,red?'#e74c39':'#ef8864')
    }
    // Distant volcanic ridges and mist in the valley.
    for(let i=0;i<3;i++){
      let noise=0;
      for(let x=0;x<480;x++){
        noise=noise*.89+rand(5)-2;
        const h=r(132+i*11-abs(x-240)*.19+sin(x*.06+i*2)*8+noise+sin(x*.16+i)*3);
        box(x,h,1,184-h,[red?'#753945':'#76516a','#41415b','#283650'][i]);
        if(rand(6)===0)box(x,h,1,rand(13),[sky[3],'#59516a','#344462'][i])
      }
      for(let j=0;j<46;j++)box(rand(480)-25,132+i*10+rand(8),rand(55)+12,1,i?jade:sky[4])
    }
    function gate(x,y,w,h,k){
      for(let a of [-1,1]){
        const px=x+a*F(w*.28),s=F(w*.075);
        box(px-s/2,y-h,s,h,k);box(px-s/2+1,y-h,1,h,'#99463b');
        box(px-s/2-1,y-11,s+2,11,navy);
        box(px-s/2-1,y-h+4,s+2,3,navy)
      }
      box(x-w*.42,y-h+12,w*.84,4,k);box(x-3,y-h,7,14,k);
      for(let j=-w/2;j<=w/2;j++){
        const dy=F((abs(j)*2/w)**4*6);
        box(x+j,y-h-dy,1,6,k);box(x+j,y-h-dy-2,1,3,ink);
        box(x+j,y-h-dy+5,1,1,brass)
      }
      for(let j=-w*.26;j<w*.26;j++){
        let v=y-h+18+r(cos(j/w*6)*5);
        box(x+j,v,1,1,k);if(j%8===0)box(x+j,v,2,3,slate)
      }
    }
    if(!window.brokenGate)gate(241,158,84,56,'#52243a');
    function shrine(x,y,s,n){
      box(x-s,y-1,s*2,14,navy);
      box(x-s*.6,y-n*s*2+s*.4,s*1.2,n*s*2,navy);
      box(x-1,y-n*s*2-15,2,18,navy);
      for(let i=0;i<4;i++)box(x-3,y-n*s*2-10+i*3,6,1,navy);
      for(let i=0;i<n;i++){
        let w=s*2-i*3;
        box(x-w*.54,y-s*1.7,w*1.08,s*1.7,navy);
        for(let d=-w*.46;d<w*.46;d+=5)box(x+d,y-s+2,3,s*.57,rand(3)?brass:ember);
        for(let j=-w;j<=w;j++){
          let u=abs(j)/w,dy=r((1-u)**3*s+u**6*s*.47);
          box(x+j,y-s-dy,1,r(s*.42),ink);box(x+j,y-s-dy,1,1,j>0?brass:slate);
          if(j%3===0)box(x+j,y-s-dy+1,1,2,shade)
        }
        y-=s*2
      }
    }
    shrine(82,128,11,4);shrine(125,135,8,3);shrine(36,125,8,3);shrine(402,137,8,3);
    box(0,156,480,47,'#355670');
    for(let i=0;i<660;i++){
      const x=rand(480),y=rand(46);
      let k=[slate,'#507286',shade,'#769299'][rand(4)];
      if(abs(x-237)<12+y*.7)k=[sky[4],sky[5],ember,brass][rand(4)];
      box(x,156+y,rand(21)+2,1,k)
    }
    function cliff(side,span,base,ht,k,edge){
      let z=0;
      for(let j=0;j<span;j++){
        z=z*.92+rand(5)-2;
        const h=Math.max(0,r(ht*(1-j/span)+z+6*sin(j*.075)));
        let x=side===1?j:479-j;
        box(x,base-h,1,h,k);
        if(rand(4)===0)box(x,base-h,1,rand(16),edge);
        if(rand(9)===1&&j<span*.85&&h>0){
          let a=7+rand(18);
          box(x,base-h-a,1,a,k);
          for(let u=1;u<a;u+=3)box(x-F(u*.25),base-h-a+u,F(u*.55)+1,3,k)
        }
      }
    }
    cliff(1,185,167,77,navy,shade);cliff(-1,168,166,61,navy,shade);
    cliff(-1,105,182,65,ink,navy);cliff(1,97,182,53,ink,navy);
    // A wind-shaped pine at the right edge.
    for(let i=0;i<144;i++){
      let y=144-i,x=451+sin(i*.066)*10+i*.16;
      box(x,y,19-i*.11,1,ink);box(x,y,2,1,shade);
      if(i===42||i===84||i===96){
        for(let j=0;j<i+14;j++){
          let py=y-F(j*.36)+r(5*sin(j*.09));
          box(x-j,py,1,9-F(j*.065),ink);
          if(j%5===0){
            let w=rand(28)+6,h=rand(13);
            if(j%20===0)continue;
            box(x-j-w/2,py-h,w,3+rand(5),ink);
            box(x-j-1,py-h,3,h+1,ink);
            for(let q=0;q<w;q++)box(x-j-w/2+q,py-h-rand(6),1,8,ink)
          }
        }
      }
    }
    // Wet stone causeway. Each slab has a bevel, chips, and broken reflections.
    box(0,198,480,72,ink);
    for(const [y,h,w] of [[199,8,38],[207,12,57],[219,17,76],[236,23,102],[259,24,128]]){
      for(let x=-rand(w);x<480;x+=w){
        box(x,y,w-2,h-2,y<220?shade:navy);
        box(x,y,w-2,1,y<220?jade:slate);
        box(x+1,y+1,1,h-4,slate);
        for(let i=0;i<w*h*.035;i++){
          let dx=x+rand(w-11),dy=y+rand(h-2);
          box(dx,dy,rand(10)+1,1,rand(3)?shade:ink)
        }
        for(let i=0;i<3;i++)box(x+rand(w-7),y,rand(6)+1,1,ink);
      }
    }
    for(let i=0;i<160;i++){
      let y=rand(60),x=241+rand(54+y*2)-27-y;
      box(x,201+y,rand(12)+1,1,rand(3)?slate:y<20?'#87505a':'#59384b')
    }
    for(const x of [21,459]){
      box(x-10,190,21,9,ink);box(x-5,164,11,30,ink);
      box(x-9,151,19,19,ink);box(x-10,151,21,2,slate);box(x-5,172,2,18,shade);box(x-6,154,13,12,brass);
      box(x-4,154,9,11,ember);box(x-2,155,5,9,fire);
      for(let j=-15;j<=15;j++)box(x+j,142+F(sqrt(abs(j))*2.5),1,14-F(sqrt(abs(j))*2.5),ink);
      box(x-2,138,5,8,ink);box(x-12,169,25,3,shade)
    }
    return layer
  }
  window.arena=(ctx,t=0,phase=1)=>{
    const a=phase===2?1:0;
    ctx.drawImage(layers[a]??=build(a),0,0);
    function pixel(x,y,w,h,k){ctx.fillStyle=k;ctx.fillRect(r(x),r(y),w,h)}
    const f=F(t/4);
    for(let i=0;i<82;i++){
      let y=158+i*23%39,x=90+i*53%296+sin(i+f*.2)*6;
      pixel(x,y,3+r(sin(i+f*.3)*3),1,abs(x-241)<20?'#ffc078':'#7397a3')
    }
    for(let i=0;i<7;i++){
      const x=(128+i*11+F(f*.6))%560-40,y=61+sin(i*6.7)*12+sin(i+f*.07)*3;
      const wing=r(sin(f*.65+i)*2);
      pixel(x,y,3,1,'#281d36');pixel(x-2,y+wing,2,1,'#281d36');pixel(x+3,y+wing,2,1,'#281d36')
    }
    for(let i=0;i<(a?75:28);i++){
      let v=(i*97+F(t*(.22+i%3*.09)))%260;
      pixel((i*79+v+sin(i+v*.06)*9)%480,255-v,i%3?1:2,1,i%2?'#e26b46':'#ffa465')
    }
  };
})();
