import type { WeaponKind } from './weapons';

/** Local origin is the grip, not the centre of the object. Heavy objects rest on this palm. */
export function drawItem(ctx: CanvasRenderingContext2D, kind: WeaponKind, mode: 'held' | 'loose' | number) {
  const grip = typeof mode === 'number' ? mode : mode === 'held' ? 1 : 0;
  const polygon = (color: string, points: number[]) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath(); ctx.fill();
  };
  ctx.save();
  if (kind === 'bat') {
    ctx.translate(-12 * (1 - grip), 0);
    // A slim tapered wooden club, with a narrow wrapped grip and a bevel along the barrel.
    polygon('#67452e', [-5,-1.5, 4,-1.3, 19,-2.6, 28,-2.3, 30,-1, 30,1, 28,2.3, 19,2.6, 4,1.3, -5,1.5]);
    polygon('#bb8850', [4,-.8, 19,-1.7, 28,-1.5, 29,-.5, 29,.6, 18,1.5, 4,.7]);
    polygon('#e1b477', [5,-.9, 19,-1.8, 27,-1.5, 27,-.6, 18,-.5, 5,0]);
    ctx.fillStyle='#8b684b'; ctx.fillRect(-4,-1.3,8,2.6);
    ctx.fillStyle='#c6a174'; for(let x=-3;x<4;x+=2)ctx.fillRect(x,-1.3,.7,2.6);
  } else if (kind === 'knife') {
    ctx.translate(-8 * (1 - grip), 0);
    // The blade has a shaped silhouette; no black rectangle underneath its transparent corners.
    polygon('#6f7881', [4,-2, 15,-2, 22,-.2, 16,2, 4,2]);
    polygon('#dce4e5', [5,-1.2, 15,-1.2, 21,-.2, 5,.2]);
    polygon('#a7b9c0', [5,.2, 21,-.2, 16,1.3, 5,1.3]);
    ctx.fillStyle='#705040'; ctx.fillRect(-4,-1.6,8,3.2);
    ctx.fillStyle='#a88057'; ctx.fillRect(-3,-1.2,6,.8);
    ctx.fillStyle='#b7bdba'; ctx.fillRect(3.5,-2.5,1.2,5);
  } else if (kind === 'stone') {
    ctx.translate(0, 7 * (1 - grip));
    polygon('#56616a', [-11,-5,-9,-11,-4,-16,3,-16,9,-12,12,-6,8,-1,1,1,-7,-1]);
    polygon('#899294', [-9,-6,-7,-11,-3,-14,3,-14,7,-10,3,-5,-4,-3]);
    polygon('#b3b9b2', [-7,-11,-3,-14,3,-14,6,-11,0,-10,-3,-6]);
    polygon('#707b80', [3,-5,7,-10,9,-6,6,-2,0,-1,-4,-3]);
    polygon('#626e75', [-9,-6,-4,-3,0,-1,-6,-2]);
  } else if (kind === 'box') {
    ctx.translate(0, 8 * (1 - grip));
    polygon('#775134', [-10,-16,8,-17,11,-14,11,-1,-8,0,-11,-3]);
    polygon('#b58b54', [-9,-15,8,-15,8,-2,-9,-2]);
    polygon('#d2aa70', [-9,-15,8,-15,8,-13,-9,-13]);
    polygon('#8e613b', [8,-15,10,-13,10,-2,8,-2]);
    ctx.fillStyle='#7b5434'; ctx.fillRect(-8,-9,15,1);
    polygon('#d2a46a', [-8,-14,-6,-14,7,-4,7,-2,5,-2,-8,-12]);
    ctx.fillStyle='#79563b';ctx.fillRect(-8,-14,1,1);ctx.fillRect(6,-3,1,1);
  } else {
    // Neck at the grip; the body hangs from the hand instead of the hand floating beside it.
    ctx.rotate(Math.PI / 2 * (1 - grip)); ctx.translate(-7 * (1 - grip),0);
    const milk=kind==='milk', beer=kind==='beer';
    polygon(milk?'#bac6c3':beer?'#644526':'#356450', [-4,-1.8,2,-1.8,5,-3.5,14,-3.5,17,-1.5,17,1.5,14,3.5,5,3.5,2,1.8,-4,1.8]);
    polygon(milk?'#eee9d9':beer?'#b78037':'#77a789', [3,-1,6,-2.4,14,-2.4,15,-1,15,1,13,2,6,2,3,1]);
    ctx.fillStyle=milk?'#587fa2':beer?'#d5b371':'#a7c0aa';ctx.fillRect(-4,-2,2,4);
    ctx.fillStyle=milk?'#7299af':beer?'#dfcb8b':'#bfd5b9';ctx.fillRect(8,-2.4,4,4.8);
    ctx.fillStyle='#f0edcf';ctx.fillRect(5,-2.2,8,.7);
  }
  ctx.restore();
}
