import { loadExternalSprites, getExternalSprite } from '../src/sprites';
import { CHARACTERS } from '../src/characters';
import { Fighter } from '../src/fighter';
import { drawFighter } from '../src/render';

loadExternalSprites();
const canvas = document.querySelector<HTMLCanvasElement>('#preview')!, ctx = canvas.getContext('2d')!;
const walkCanvas = document.querySelector<HTMLCanvasElement>('#walk-preview')!, wc = walkCanvas.getContext('2d')!;
const ids = ['ronin', 'kaito', 'bastion', 'kade', 'sora'];
const states = ['idle', 'walk', 'defend', 'dizzy', 'hurt', 'pickup', 'fall'] as const;
const labels = ['MEVCUT BEKLEME', 'YÜRÜME', 'BLOK', 'SERSEMLEME', 'DARBE', 'EŞYA ALMA', 'DÜŞÜŞ / KALKIŞ'];
let paused = false, ticks = 0, previous = performance.now();
document.querySelector('#pause')!.addEventListener('click', e => { paused = !paused; (e.target as HTMLElement).textContent = paused ? 'Oynat' : 'Duraklat'; });
document.querySelector('#step')!.addEventListener('click', () => { paused = true; ticks += 1; document.querySelector('#pause')!.textContent = 'Oynat'; });
function draw(now: number) {
  if (!paused) ticks += Math.min(100, now - previous) * .06 * Number((document.querySelector('#speed') as HTMLSelectElement).value);
  previous = now;
  wc.fillStyle = '#18232c'; wc.fillRect(0,0,600,600); wc.imageSmoothingEnabled = false;
  wc.font = '13px system-ui'; wc.fillStyle = '#a3b4c0'; wc.fillText('ÖNCE / SAYFA A',145,27); wc.fillText('YENİ / 8 KARE',405,27);
  ids.forEach((id,row)=>{
    const y = 125 + row*110, def = CHARACTERS.find(c=>c.id===id)!;
    wc.fillStyle = '#e7bb7d'; wc.font = 'bold 13px system-ui'; wc.fillText(id.toUpperCase(),14,y-27);
    const facing = (document.querySelector('#mirror') as HTMLInputElement).checked ? -1 : 1;
    ['walk_sheet_a','walk'].forEach((state,col)=>{
      const x=190+col*260, sprite=getExternalSprite(id,state);
      wc.save(); wc.beginPath(); wc.rect(x-90,y-90,180,108); wc.clip();
      wc.strokeStyle='#425761'; wc.beginPath();wc.moveTo(x-90,y);wc.lineTo(x+90,y);wc.stroke();
      const offset=(ticks*def.walkSpeed*facing)%20;
      for(let n=-6;n<=6;n++){wc.fillStyle='#324751';wc.fillRect(Math.round(x+n*20-offset),y+2,1,5);}
      if(sprite){
        const index=Math.floor(ticks*(def.walkSpeed/2.2)/sprite.clip.tpf)%sprite.frames.length;
        const origin=sprite.origins[index];wc.translate(x,y);wc.scale(facing,1);
        wc.drawImage(sprite.frames[index],-origin.x,-origin.y);
      }
      wc.restore();
    });
  });
  ctx.fillStyle = '#18232c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = '11px system-ui'; ctx.fillStyle = '#a3b4c0';
  labels.forEach((label, i) => ctx.fillText(label, 128 + i * 150, 30));
  ids.forEach((id, row) => {
    const y = 150 + row * 130;
    ctx.fillStyle = row % 2 ? '#1c2a33' : '#1a2730'; ctx.fillRect(0, y - 105, 1200, 126);
    ctx.fillStyle = '#e7bb7d'; ctx.font = 'bold 16px system-ui'; ctx.fillText(id.toUpperCase(), 20, y - 38);
    for (let col = 0; col < states.length; col++) {
      const x = 180 + col * 150;
      ctx.strokeStyle = '#344851'; ctx.beginPath(); ctx.moveTo(x - 65, y); ctx.lineTo(x + 65, y); ctx.stroke();
      const f = new Fighter(id, CHARACTERS.find(c => c.id === id)!, x, y, (document.querySelector('#mirror') as HTMLInputElement).checked ? -1 : 1);
      f.state = states[col]; f.t = Math.floor(ticks % (f.state === 'hurt' ? 30 : f.state === 'pickup' ? 36 : f.state === 'defend' ? 70 : 120));
      if (f.state === 'walk') { f.t = Math.floor(ticks); f.vx = 2.2; }
      if (f.state === 'dizzy') f.t = Math.floor(ticks);
      if (col === 6) {
        const age = Math.floor(ticks % 100);
        if (age < 26) { f.state = 'fall'; f.t = age; f.y = Math.sin(age / 26 * Math.PI) * 28; }
        else if (age < 74) { f.state = 'lying'; f.t = age - 26; }
        else if (age < 90) { f.state = 'getup'; f.t = age - 74; }
        else f.state = 'idle';
      }
      // Game art is already 56 physical pixels high; the atlas can be inspected at 1:1 here.
      drawFighter(ctx, f, 0);
    }
  });
  const count = ids.filter(id => getExternalSprite(id, 'walk')?.authoredMotion).length;
  document.querySelector('#status')!.textContent = count === 5 ? '5 / 5 karakter hazır' : `${count} / 5 karakter yüklendi`;
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
