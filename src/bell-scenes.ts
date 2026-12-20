// The winch fires across the quay during Broken Watch. All movement uses
// simulation ticks so pausing, slow motion and replay use the same deadline.
export const ESCAPE = 480;
export function harborRaid(t:number) {
  const clamp=(x:number)=>Math.min(1,Math.max(0,x));
  const depart=clamp((t-300)/180);
  const launch=clamp((t-45)/25);
  const haul=clamp((t-108)/140);
  const boat=345+112*clamp(t/65)-depart*depart*530;
  const link=launch*(1-haul);
  const x=boat+32+(620-boat-32)*link;
  const y=271-35*link-72*Math.sin(Math.PI*link);
  return {boat,x,y,link,escaped:t>=ESCAPE};
}

export function drawHarborRaid(c:CanvasRenderingContext2D,cam:number,t:number){
  const {boat,x,y,escaped}=harborRaid(t);
  c.save();c.translate(-Math.round(cam),0);
  const ink='#101729',gold='#ffbc46',ice='#92fff8',red='#cd3644';
  function box(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function streak(x:number,y:number,u:number,v:number,color:string,w=2){
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))/2));
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,color);
  }
  // Brass bell, lintel and a fractured bronze socket left behind.
  const shake=t>=70&&t<118?Math.round(Math.sin(t*1.5)*(118-t)/9):0;
  for(const k of [-1,1]){
    box(614+k*44,185,12,137,ink);box(616+k*44,188,4,131,'#93604a');
    box(610+k*44,312,22,10,'#332435');
  }
  box(558,178,124,15,ink);box(560,180,120,3,'#c78853');
  box(615,193,10,13,'#e3a650');
  for(let i=0;i<12;i++){
    const w=12+Math.floor(Math.sqrt(i)*3)+Math.max(0,i-8)*3;
    box(620+shake-w,205+i*4,w*2,4,'#754137');
    box(623+shake-w,205+i*4,w,4,'#d08b40');
    box(628+shake-w,205+i*4,4,4,'#ffdb83');
  }
  box(586+shake,251,68,7,'#ffc46e');box(587+shake,258,66,4,ink);
  if(t>=108)streak(632,229,620,254,ink,3);
  if(!escaped){
    const b=boat,h=279+Math.floor(Math.sin(t*.09)*2);
    for(let j=0;j<16;j++)box(b-72+(j*19+t*2)%158,h+22+j%4*3,4+j%9,2,j%2?ice:'#638bb1');
    for(let j=0;j<8;j++)box(b-74+j*4,h+j*3,145-j*7,3,j===1?'#c96d42':j===4?'#4a3140':ink);
    box(b-11,h-97,5,99,ink);
    for(let j=0;j<20;j++){
      const width=12+Math.floor(Math.sin(j*.14)*35);
      box(b-12-width,h-92+j*4,width,4,j%5===0?'#621e36':'#9e273b');
    }
    for(let j=0;j<15;j++)box(b-6+j*3,h-95+Math.sin(t*.13-j*.34)*4,3,16-j,red);
    for(const dx of [-30,9]){
      box(b+dx,h-36,14,16,ink);box(b+dx-4,h-22,22,23,ink);
      box(b+dx+4,h-31,10,3,gold);box(b+dx-6,h-24,22,4,red);
    }
    if(t>=45&&t<248){
      streak(b+30,h-8,x,y,ink,4);
      for(let j=0;j<24;j+=2)box(b+30+(x-b-30)*j/24,h-8+(y-h+8)*j/24,4,2,'#fcb887');
      box(x-5,y-6,15,7,'#f5eee3');
    }
    const hx=t<108?620+shake:x,hy=t<108?236:y;
    for(let i=0;i<9;i++){
      const w=10-Math.abs(4-i)*2;
      box(hx-w,hy-9+i*2,w*2,2,ice);box(hx-w/2,hy-9+i*2,w,2,'#fffbe0');
    }
    for(let i=0;i<8;i++)box(hx+15*Math.cos(t*.09+i*.785),hy+15*Math.sin(t*.09+i*.785),2,2,ice);
  }
  for(const birth of [70,108]){
    const age=t-birth;
    if(age>=0&&age<38)for(let j=0;j<36;j++){
      const a=j*2.4,r=age*(1+j%5*.5);
      box(620+r*Math.cos(a),236+r*Math.sin(a)+age*age*.044,4,3,birth===70?gold:ice);
    }
  }
  c.restore();
}

export function drawRescueWave(c:CanvasRenderingContext2D,x:number,z:number,age:number){
  c.save();c.globalAlpha*=1-age/36;
  for(let i=0;i<160;i++){
    const a=i*Math.PI/80,r=age*17;
    c.fillStyle=i%3?'#97fff3':'#fffbc6';
    c.fillRect(Math.round(x+Math.cos(a)*r),Math.round(z+Math.sin(a)*r*.22),6,4);
    if(i%5===0)c.fillRect(Math.round(x+Math.cos(a)*r*.85),Math.round(z+Math.sin(a)*r*.18-age),3,11);
  }
  c.restore();
}
