import type { Fighter } from './fighter';
import { BELL_WINDOW } from './bell';

// Rows are native texels. 1 = shaded edge, 2 = enamel, 3 = rim, 4 = hot core.
// The crest builds from the inside out on release, then breaks into embers.
const crests: Record<string,string[]> = {
  kade: [
    '3               3','23             32',' 223    33   322 ',' 13223 3443 32231','  1233344433321  ',
    '   12234443221   ','  3222234322223  ','   11123432111   ','      32323      ','     32 3 23     ','        2        '],
  ronin: [
    '    32223    ','  32     23  ',' 32       23 ',' 2     4   2 ','3     44    3',
    '2    443    2','2   443     2','2  343      2','3 323   333 3',' 223  322 32 ','  3311   32  ','    33333    '],
  kaito: [
    '       34   ','     3443   ','    3443    ','   3443     ','  343333333 ',' 344444443  ',
    ' 22223443   ','     343    ','    343     ','   33       ','  3         '],
  bastion: [
    '     3     ','     23    ','  3  223   ','  232322  3',' 3223432323',' 223444322 ',
    '32234443223','33333333333','  1212121  ','  2323232  ','  1111111  '],
  sora: [
    '     4     ','    343    ','   32423   ','3  32423  3','23 32423 32','22332423322',
    ' 223343322 ','  2234322  ',' 333343333 ','31  333  13','     2     '],
  isana: [
    '33           33',' 323       323 ',' 32233   33223 ','  32343334323  ','   323444323   ',
    '     23432     ','      343      ','    3324233    ','  32  343  23  ','      343      ','       3       '],
  warden:[' 333   333 ','32 23 32 23','32  343  23',' 323 4 323 ','  3234323  ','   33433   ','    343    ','   32 23   ','   32 23   ','    333    '],
  glasswitch:['     3     ','    343    ',' 3  343  3 ','323 343 323',' 323343323 ','  3234323  ','   33433   ','    343    ','     3     '],
  sevrin:['333333333',' 32   23 ','  32223  ','   343   ','    4    ','   343   ','  34443  ',' 3444443 ','333333333'],
  regent:['     4     ','3   343   3','23  323  32','23232323232',' 234444432 ','  3333333  ','  2222222  ','  3434343  ','   11111   '],
};

const tau = Math.PI*2;
export function drawBellArt(c:CanvasRenderingContext2D,f:Fighter,x:number,y:number) {
  if (!f.alive || f.hidden || f.cloneOf || (f.def.spriteId && !f.def.ultimateId)) return;
  const key=f.def.ultimateId??f.def.id;
  const crest=crests[key];
  if(!crest)return;
  const ult=f.state==='ultimate'||f.state==='powerup';
  const cast=f.bellCast>0;
  const ready=f.bellTicks>0;
  const skill=!!f.moveCmd && !!f.activeMove;
  if(!ready&&!skill&&!ult&&!cast)return;
  const palette=['','#172037',f.def.fx.aura,f.def.fx.accent,'#fffbdc'];
  const age=cast?24-f.bellCast:ready?BELL_WINDOW-f.bellTicks:f.t;
  const scale=ult?3:2;
  c.save();
  c.translate(Math.round(x),Math.round(y-39));
  c.scale(f.facing*scale,scale);
  const dot=(u:number,v:number,col:number,w=1,h=1)=>{
    c.fillStyle=palette[col]; c.fillRect(Math.round(u),Math.round(v),w,h);
  };
  // Follow the simulation clock, so hitstop freezes the leading edge too.
  const attack=f.attacking;
  if(skill && attack && (attack.reach>0||f.state==='slam') && f.state!=='special' &&
    (f.state!=='multihit'||f.segIndex<f.moveHits)){
    const t=f.animT-attack.startup;
    const duration=attack.active;
    if(t>=0 && t<duration+3){
      const p=Math.min(1,(t+1)/duration);
      const reach=attack.reach/scale;
      c.save();
      c.globalAlpha*=Math.min(1,(duration+3-t)/4);
      if(f.state==='multihit'||f.state==='dashatk'||f.state==='rush'){
        const punch=f.state==='multihit';
        // The last fist launches. Unfold two feather trails up the launch axis.
        if(punch && f.segIndex===f.moveHits-1){
          for(let wing=-1;wing<=1;wing+=2){
            for(let j=0;j<20;j++){
              const q=j/20;
              const u=reach-2+wing*(q*q*9+1);
              const v=6-j*(.7+p*.65)-t*1.4;
              dot(u,v,2,3,2);
              dot(u+1,v,j<11?4:3);
              if(j%4===0)dot(u+wing*4,v+2,3,1,3);
            }
          }
        }
        const slope=punch?(f.segIndex%2?-.25:.16):-.08;
        const tip=reach*(punch ? .65+.35*p : 1);
        const height=punch?(f.segIndex%2?2:-4):0;
        for(let i=0;i<tip+(punch?0:22);i++){
          const v=height-slope*i;
          dot(tip-i,v,2,1,i<6?4:2);
          if(i<tip*.8)dot(tip-i,v+1,4);
          if(i%5<3)dot(tip-i,v-2-(i%3),3);
        }
        for(let j=-1;j<=1;j+=2)for(let i=0;i<6;i++)
          dot(tip-i*.6,height+i*j, i<3?4:3);
      } else if(f.state==='slam'){
        for(const side of [-1,1])for(let j=1;j<=5;j++){
          const h=Math.max(0,Math.round(18-j*2-Math.abs(t-j+1)*3));
          for(let i=0;i<h;i++)dot(side*(j*5+i*.45),18-i,i>h-3?4:i>h/2?3:2,Math.ceil((h-i)/4));
        }
      } else {
        const spin=f.state==='whirl';
        const end=spin?t*.58:(p-.5)*2.6;
        const up=!!attack.launchVy;
        for(let i=0;i<42;i++){
          const a=end-i*.041;
          const u=Math.cos(a)*reach,v=Math.sin(a)*(spin?7:reach*.85)*(up?-1:1);
          dot(u,v,i<9?4:3);
          if(i<32)dot(u*.93,v*.93,2,2,2);
          if(i<20)dot(u*.88,v*.88,4);
        }
      }
      c.restore();
    }
  }
  // A contracting dial gives a precise visual deadline, including hitstop.
  if(ready){
    for(let i=0;i<32*f.bellTicks/BELL_WINDOW;i++){
      const a=tau*i/32-Math.PI/2;
      dot(Math.cos(a)*21,Math.sin(a)*21,i%4===0?4:2,1,i%4===0?2:1);
    }
    if(age<12)for(let i=0;i<12;i++){
      const a=tau*i/12,r=7+age*1.6;
      dot(12+Math.cos(a)*r,Math.sin(a)*r,i%2?4:3,2);
    }
  }
  const span=ult?40:cast?24:16;
  if((skill||ult||cast)&&age<span){
    const p=age/span;
    c.globalAlpha*=Math.min(1,(1-p)*3, (age+1)*.35);
    const cx=ult?-19:-23,cy=-7-Math.floor(p*6);
    const radius=10+Math.floor(p*5);
    for(let i=0;i<56;i++){
      const a=tau*(i/56+p*.23);
      if(i%14<11)dot(cx+radius*Math.cos(a),cy+radius*Math.sin(a),i%14===0?4:2);
    }
    crest.forEach((row,j)=>{
      for(let i=0;i<row.length;i++){
        const color=Number(row[i]);if(!color)continue;
        const dx=i-Math.floor(row.length/2),dy=j-Math.floor(crest.length/2);
        if(Math.abs(dx)+Math.abs(dy)>age*4+3)continue;
        const scatter=Math.max(0,p-.65)*((j*7+i*3)%9);
        dot(cx+dx*(1+scatter*.25),cy+dy-scatter,color);
      }
    });
    for(let i=0;i<9;i++) {
      const q=(p+i*.37)%1;
      dot(cx-9-q*14,cy+(i*13%25)-11-q*4,i%3===0?4:2,1+Math.floor((1-q)*4));
    }
  }
  c.restore();
}
