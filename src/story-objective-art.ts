import { PILOT_LAMP, BOAT_SLIP } from './homecoming';
import { storySteam, type StoryObjectiveProp, type StoryObjectiveRuntime } from './story-objectives';
import type { RouteId } from './campaign';

const INK = '#101e2a', SLATE = '#405260', STEEL = '#809599', IVORY = '#eadfc4', GOLD = '#c6a16a', TEAL = '#92b8aa';
const pixel = (n: number) => Math.round(n / 2) * 2;

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color; ctx.fillRect(pixel(x), pixel(y), w, h);
}
function label(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, detail?: string) {
  ctx.textAlign = 'center'; ctx.font = 'bold 10px system-ui';
  const width = Math.max(78, ctx.measureText(text).width + 20, detail ? ctx.measureText(detail).width + 16 : 0);
  rect(ctx, x - width / 2, y - 13, width, detail ? 31 : 19, '#101e2aeb');
  ctx.fillStyle = IVORY; ctx.fillText(text, pixel(x), pixel(y));
  if (detail) { ctx.font = '9px system-ui'; ctx.fillStyle = TEAL; ctx.fillText(detail, pixel(x), pixel(y + 12)); }
}
function progress(ctx: CanvasRenderingContext2D, x: number, y: number, fraction: number, width = 82) {
  rect(ctx, x - width / 2, y, width, 6, INK);
  rect(ctx, x - width / 2 + 2, y + 2, Math.round((width - 4) * Math.min(1, Math.max(0, fraction))), 2, TEAL);
}

/** Below all fighters: muted hold zones and a clearly bounded steam lane. */
export function drawStoryObjectiveGround(ctx: CanvasRenderingContext2D, state: StoryObjectiveRuntime, camX: number) {
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (state.zone) {
    const { x, z, radius } = state.zone, left = x - camX;
    ctx.fillStyle = state.holding ? '#92b8aa20' : '#10253230';
    ctx.strokeStyle = state.holding ? TEAL : '#6b8b8a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(pixel(left), z + 3, radius, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Four compact corner marks keep the objective recognizable without a glow.
    for (const side of [-1, 1]) rect(ctx, left + side * (radius - 8) - 3, z + 1, 6, 4, TEAL);
  }
  const steam = storySteam(state);
  if (steam) {
    const left = 100 - camX, right = 1500 - camX;
    ctx.fillStyle = steam.active ? '#b9cfcd34' : '#c6a16a16';
    ctx.fillRect(left, steam.z - steam.halfDepth, right - left, steam.halfDepth * 2);
    ctx.strokeStyle = steam.active ? '#a0bcb8' : '#9b815b'; ctx.lineWidth = 2;
    ctx.setLineDash(steam.active ? [] : [10, 10]);
    for (const z of [steam.z - steam.halfDepth, steam.z + steam.halfDepth]) {
      ctx.beginPath(); ctx.moveTo(left, z); ctx.lineTo(right, z); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (steam.active) for (let x = 140; x < 1500; x += 84) {
      const rise = 10 + (Math.floor(steam.age / 3) + x / 14) % 5 * 2;
      rect(ctx, x - camX, steam.z - 4, 14, 5, '#4f656b');
      rect(ctx, x - camX + 4, steam.z - rise, 6, rise - 3, '#b7cbcba0');
      rect(ctx, x - camX, steam.z - rise - 4, 14, 4, '#b7cbcb70');
    }
  }
  if (state.kind === 'cooling' && state.props.every(p => p.hits === 0) && !state.exitReached) {
    const x = 1400 - camX;
    rect(ctx, x - 4, 368, 8, 105, '#92b8aa28');
    label(ctx, x, 347, 'CHANNEL EXIT', 'CLEAR GUARDS · MOVE HERE');
  }
  ctx.restore();
}

/** A small civilian silhouette drawn on a deliberate 2px grid. */
function person(ctx: CanvasRenderingContext2D, x: number, z: number, coat: string, small = false, step = 0, mara = false) {
  const s = small ? .75 : 1;
  ctx.save(); ctx.translate(pixel(x), pixel(z)); ctx.scale(s, s);
  rect(ctx, -8, -2, 18, 4, '#07131f55');
  rect(ctx, -7, -15, 6, 15 - step, '#283844'); rect(ctx, 3, -15, 6, 15 + step, '#283844');
  rect(ctx, -11, -39, 24, 26, INK); rect(ctx, -9, -37, 20, 24, coat);
  rect(ctx, -13, -34, 5, 20, coat); rect(ctx, 10, -34, 5, 20, coat);
  rect(ctx, -5, -50, 13, 14, '#ba9075'); rect(ctx, -7, -52, 16, 6, mara ? '#77716a' : '#332e30');
  rect(ctx, -7, -47, 4, 9, mara ? '#77716a' : '#332e30');
  rect(ctx, 4, -44, 2, 2, INK);
  if (mara) {
    rect(ctx, -13, -53, 8, 8, '#77716a');
    rect(ctx, -8, -37, 17, 4, IVORY); rect(ctx, 3, -34, 4, 18, '#cfc2a7');
    rect(ctx, -5, -31, 4, 6, GOLD);
  }
  ctx.restore();
}

/** Behind the combat plane: a ferry, pump works and the people being protected. */
export function drawStoryObjectiveScenery(ctx: CanvasRenderingContext2D, state: StoryObjectiveRuntime, camX: number) {
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (state.kind === 'ferry') {
    const released = state.releasedAt !== null, drift = released ? Math.min(120, (state.ticks - state.releasedAt!) / 5) : 0;
    const x = 830 - camX + drift, z = 317;
    rect(ctx, x - 90, z - 5, 180, 12, '#433d37'); rect(ctx, x - 80, z + 7, 160, 8, '#222b31');
    rect(ctx, x - 64, z - 31, 128, 5, '#584b3e'); rect(ctx, x - 61, z - 27, 5, 23, '#67563f'); rect(ctx, x + 57, z - 27, 5, 23, '#67563f');
    for (let i = 0; i < 5; i++) person(ctx, x - 45 + i * 24, z - 4, ['#556775', '#77644f', '#5d7169'][i % 3], true);
    rect(ctx, x - 81, z - 16, 6, 9, '#e3bf7b'); rect(ctx, x + 74, z - 16, 6, 9, '#e3bf7b');
  }
  if (state.kind === 'pumps') {
    const x = 800 - camX, stopped = state.progress >= 360;
    rect(ctx, x - 60, 282, 120, 45, '#23333d'); rect(ctx, x - 56, 286, 112, 37, '#3d5158');
    for (const dx of [-42, 34]) { rect(ctx, x + dx, 264, 10, 59, STEEL); rect(ctx, x + dx + 2, 264, 3, 59, '#b5c4b5'); }
    rect(ctx, x - 15, 293, 30, 24, '#16232d'); rect(ctx, x - 9, 298, 18, 14, stopped ? TEAL : '#ac8d63');
    if (!stopped) for (const dx of [-37, 39]) rect(ctx, x + dx, 326, 4, 12 + Math.floor(state.ticks / 8) % 3 * 3, '#8bada866');
    // The wheel is visually above its usable floor zone, leaving fighters readable.
    const wheelX = x, wheelY = 354;
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(wheelX, wheelY, 19, 0, Math.PI * 2); ctx.stroke();
    const angle = stopped ? 0 : state.progress / 30;
    for (let spoke = 0; spoke < 4; spoke++) {
      const a = angle + spoke * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(wheelX, wheelY); ctx.lineTo(pixel(wheelX + Math.cos(a) * 18), pixel(wheelY + Math.sin(a) * 18)); ctx.stroke();
    }
    rect(ctx, x - 3, wheelY - 3, 6, 6, IVORY);
    label(ctx, x, 266, stopped ? 'PUMPS STOPPED' : 'PUMP WHEEL', stopped ? 'THE CELLS ARE OPEN' : 'HOLD THE RING');
    progress(ctx, x, 288, state.progress / 360);
    if (stopped) for (let i = 0; i < 4; i++) person(ctx, x + 96 + i * 25, 327, i % 2 ? '#6b7267' : '#677584', false, i % 2 * 2);
  }
  if (state.kind === 'crossing') {
    const x = 820 - camX;
    rect(ctx, x - 145, 316, 290, 5, '#3b484d');
    for (let i = 0; i < 7; i++) { rect(ctx, x - 140 + i * 46, 282, 4, 36, '#4b4a42'); rect(ctx, x - 142 + i * 46, 279, 8, 10, '#d4b377'); }
    const walking = state.holding ? state.progress / 480 : 0;
    for (let group = 0; group < 3; group++) {
      const passed = group < state.groups;
      for (let i = 0; i < 3; i++) {
        const offset = passed ? 175 + group * 65 : -190 - group * 66 + (group === state.groups ? walking * 340 : 0);
        person(ctx, x + offset + i * 22, 315, ['#657268', '#7b695d', '#5c7380'][group], i === 1, state.holding ? Math.floor(state.ticks / 10) % 2 * 2 : 0);
      }
    }
    label(ctx, x, 265, state.groups === 3 ? 'EVERYONE IS ACROSS' : 'LANTERN CROSSING', `${state.groups} OF 3 GROUPS SAFE`);
    if (state.groups < 3) progress(ctx, x, 288, state.progress / 480);
  }
  ctx.restore();
}

/** Insert with fighters in the normal depth-sorted draw list. */
export function drawStoryObjectiveProp(ctx: CanvasRenderingContext2D, prop: StoryObjectiveProp, camX: number) {
  const x = pixel(prop.x - camX), z = prop.z, broken = prop.hits === 0;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  rect(ctx, x - 22, z - 1, 44, 6, '#07131f80');
  if (prop.kind === 'lock') {
    rect(ctx, x - 18, z - 10, 36, 12, '#31414b'); rect(ctx, x - 10, z - 30, 20, 21, '#586166'); rect(ctx, x - 15, z - 34, 30, 7, '#839292');
    if (!broken) {
      rect(ctx, x - 20, z - 19, 40, 5, '#b09365'); rect(ctx, x - 8, z - 23, 16, 18, '#715c3c');
      rect(ctx, x - 5, z - 22, 10, 13, GOLD); rect(ctx, x - 1, z - 18, 3, 5, INK);
    } else { rect(ctx, x - 29, z - 5, 12, 4, '#907b58'); rect(ctx, x + 17, z - 7, 16, 4, '#907b58'); }
  } else if (prop.kind === 'seal') {
    rect(ctx, x - 26, z - 14, 52, 14, '#354852'); rect(ctx, x - 8, z - 51, 16, 40, '#5a7279'); rect(ctx, x - 6, z - 51, 4, 40, '#93a7a5');
    rect(ctx, x - 20, z - 49, 40, 26, broken ? '#4b6868' : '#8a6c49');
    rect(ctx, x - 16, z - 53, 32, 34, broken ? '#537e74' : '#b29160');
    rect(ctx, x - 12, z - 49, 24, 26, '#233b45'); rect(ctx, x - 3, z - 47, 6, 22, broken ? TEAL : GOLD);
    if (!broken) rect(ctx, x - 10, z - 39, 20, 6, GOLD);
  } else {
    rect(ctx, x - 23, z - 12, 46, 14, '#34414e'); rect(ctx, x - 17, z - 65, 34, 53, '#45525c'); rect(ctx, x - 13, z - 61, 26, 45, '#202e3c');
    rect(ctx, x - 23, z - 71, 46, 8, '#728284'); rect(ctx, x - 5, z - 79, 10, 8, '#839290');
    if (!broken) {
      const color = prop.active ? GOLD : '#65727b';
      rect(ctx, x - 7, z - 53, 14, 29, color); rect(ctx, x - 11, z - 32, 22, 8, color); rect(ctx, x - 3, z - 24, 6, 7, '#d7c49a');
      rect(ctx, x - 1, z - 49, 2, 18, prop.active ? IVORY : '#8c9b9c');
    } else { rect(ctx, x - 9, z - 27, 6, 8, '#697574'); rect(ctx, x + 2, z - 25, 10, 6, '#697574'); }
  }
  if (!broken) {
    const text = prop.kind === 'lock' ? 'MOORING LOCK' : prop.kind === 'seal' ? 'PRESSURE SEAL' : 'RESONATOR';
    label(ctx, x, z - (prop.kind === 'anchor' ? 120 : 110), text, prop.active ? `${prop.hits} ${prop.hits === 1 ? 'HIT' : 'HITS'} TO BREAK` : 'CLEAR THE OTHER GUARD');
  }
  ctx.restore();
}

export const STORY_BELL = { x: 1180, z: 410 } as const;
export const MARA_POSITION = { x: 1090, z: 380 } as const;

/** The same physical bell frames Kade's opening and the return at dawn. */
export function drawStoryBell(ctx: CanvasRenderingContext2D, camX: number, phase: 'opening' | 'epilogue', tick = 0, rung = false) {
  const x = STORY_BELL.x - camX, z = STORY_BELL.z;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  rect(ctx, x - 53, z - 2, 106, 8, '#09162080');
  for (const side of [-1, 1]) {
    rect(ctx, x + side * 43 - 5, z - 112, 10, 114, '#3c3734');
    rect(ctx, x + side * 43 - 4, z - 112, 3, 114, '#867158');
    rect(ctx, x + side * 43 - 12, z - 4, 24, 7, '#5d6260');
  }
  rect(ctx, x - 59, z - 115, 118, 11, '#66513d'); rect(ctx, x - 61, z - 117, 122, 4, '#ad8c5e');
  rect(ctx, x - 3, z - 105, 6, 19, '#73624d');
  rect(ctx, x - 11, z - 91, 22, 7, '#bb965b'); rect(ctx, x - 20, z - 84, 40, 33, '#8b6e43');
  rect(ctx, x - 24, z - 72, 48, 26, '#aa8750'); rect(ctx, x - 29, z - 50, 58, 7, '#d4b17a');
  rect(ctx, x - 17, z - 81, 6, 30, '#dfbd80'); rect(ctx, x + 15, z - 76, 6, 30, '#6e583e');
  rect(ctx, x - 4, z - 43, 8, 12, phase === 'epilogue' ? '#e3c58a' : '#a98a58');
  rect(ctx, x - 2, z - 32, 4, 20, '#8f7c59');
  if (!rung) label(ctx, x, z - 137, phase === 'opening' ? 'THE HARBOR BELL' : 'A BELL FOR THE LIVING', 'APPROACH · ATTACK TO RING');
  else if (tick % 90 < 60) label(ctx, x, z - 137, 'THE COAST ANSWERS');
  ctx.restore();
}

/** Scripted residents never enter the combat actor list or receive attacks. */
export function drawHarborResidents(ctx: CanvasRenderingContext2D, camX: number, routes: readonly (RouteId | null)[], phase: 'opening' | 'epilogue', tick = 0) {
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const survivors = phase === 'opening' ? 5 : 7 + routes.filter(r => r === 'refuge').length * 2;
  for (let i = 0; i < survivors; i++) {
    const x = 330 + i * 52, z = 332 + (i % 3) * 5;
    person(ctx, x - camX, z, ['#697567', '#6f5b4d', '#4b6477', '#796963'][i % 4], i % 5 === 2);
    if (phase === 'epilogue' && routes[Math.floor(i / 3) % 5] === 'refuge') rect(ctx, x - camX + 12, z - 26, 6, 8, '#d1b277');
  }
  person(ctx, MARA_POSITION.x - camX, MARA_POSITION.z, '#354d5b', false, 0, true);
  label(ctx, MARA_POSITION.x - camX, MARA_POSITION.z - 73, 'MARA', phase === 'opening' ? 'HARBOR KEEPER' : 'WELCOME HOME');
  ctx.restore();
}

/** Ilen's low-sided pilot boat rides below the quay. The lit lamp moves with its bearer. */
export function drawPilotBoat(ctx: CanvasRenderingContext2D, step: string, boatX: number, pilot: {x:number;z:number}, cam: number, tick: number) {
  const guiding = step === 'guide';
  const waiting = step === 'pilot' || step === 'return';
  const x = (waiting || guiding ? boatX : BOAT_SLIP.x - 28) - cam;
  const y = 281 + (Math.floor(tick / 24) % 2) * 2;
  ctx.save();
  for (let i = 0; i < 4; i++) person(ctx, x - 28 + 18*i, y, ['#896658','#657671','#485d71','#76645e'][i], true);
  // A white pilot pennant makes the low blue hull readable against the dawn water.
  rect(ctx,x-37,y-54,3,53,'#443a38');
  rect(ctx,x-34,y-54,21,8,'#f2e5c9');
  rect(ctx,x-34,y-50,15,3,'#ad5947');
  rect(ctx,x-55,y-8,110,8,'#b68c58');
  rect(ctx,x-50,y,100,10,'#396888');
  rect(ctx,x-38,y+8,76,5,'#293c4a');
  rect(ctx,x+25,y-22,31,4,'#ab9475');
  if (waiting || guiding) {
    const lampX = (guiding ? pilot.x + 17 : PILOT_LAMP.x) - cam;
    const lampY = guiding ? pilot.z - 54 : PILOT_LAMP.z - 26;
    if (waiting) rect(ctx,lampX-5,lampY,10,26,'#655344');
    rect(ctx,lampX-6,lampY-13,12,18,INK);
    rect(ctx,lampX-4,lampY-10,8,11,'#ffd781');
    const mark = guiding ? BOAT_SLIP : PILOT_LAMP;
    label(ctx,mark.x-cam,mark.z-105,guiding?'EAST SLIP':'PILOT LAMP',guiding?'BRING THE BOAT HERE':'ATTACK TO LIFT');
  }
  ctx.restore();
}
