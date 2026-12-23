// What the two look like who wait between the chapters: the iron ball and the dust it throws up, the coal along the wall, and the fire in the stoker's belly.
// How they think is in bond.ts and furnace.ts, how they move in yoke.ts and stoker.ts.
import { LOADS } from './furnace';
import { FINE, grain, TONES, type Slice } from './ink';
import type { View } from './view';
import { STREET, type Actor, type World } from './world';

const TOP = STREET.top, STONE = ['#8a93a3', '#5b6478', '#8c4526'], COAL = ['#2a2426', '#4a4042', '#171315', '#6a5a52'], HOT = ['#fff0b4', '#ffb340', '#e2621e', '#a5321a'];
/** Where the round door of the stove is in his pictures, ahead of his feet and above them. Upright if a picture isn't named. */
const DOOR: Record<string, readonly [number, number]> = { fa7: [6, 25], fa8: [4, 28], fb4: [14, 32], fb5: [22, 44], fb6: [22, 40], fb7: [22, 42], fb8: [24, 40], fb9: [26, 36], fb10: [6, 48], fb11: [2, 22], fc0: [8, 26], fc1: [4, 30], fc2: [0, 12], fc3: [12, 9], fc4: [16, 30], fc5: [14, 44], fc6: [16, 40], fc7: [14, 28], fc8: [14, 24], fc9: [14, 26], fc10: [14, 26], fc11: [14, 26] };
/** How far the flame reaches in front of him, and for how many ticks it burns at full length. */
const FLAME = { from: 34, long: 176, burns: 31 } as const;

export class Lone {
  constructor(private v: View) {}
  private door(w: World, a: Actor): readonly [number, number] { return DOOR[w.now(a).pic] ?? [22, 42]; }

  /* ---------- what their sounds look like ---------- */
  react(name: string, a: Actor, y: number, w: World) {
    const v = this.v, ahead = (n: number) => a.x + a.face * n;
    const sweep = (r0: number, r1: number, far: number, high: number, flat: number, cy: number, n = 28) => { const l: Slice[] = []; for (let i = 0; i <= n; i++) { const u = i / n, q = r0 + (r1 - r0) * u, x = Math.cos(q) * a.face, d = Math.sin(q) * flat; l.push({ tx: a.x + x * far, ty: Math.min(y + 2, y - cy + d), rx: a.x + x * far * .56, ry: Math.min(y, y - cy + d * .56 - high), age: (1 - u) * 6, cut: !i, s: u * 280 }); } v.arc(l); };
    if (a.who === 'yoke') {
      if (name === 'qslam') { const x = ahead(a.move === 'crash' ? 30 : 46); v.spray(x, y, 46, STONE, 0, y); v.dust(x, y, 14); v.kick(x, y, 1.6); v.kick(x, y, -1.6); v.mark('spikes', x, y - 6, 20, 60, 'smoke', 0); v.mark('ring', x, y, 20, 68, 'smoke'); v.hush = .45; }
      if (name === 'qswing') { sweep(2.5, -.12, 80, 2, 30, 46); v.kick(ahead(56), y, a.face); }
      if (name === 'qwhip') { if (a.move === 'spin') { sweep(a.step % 4 === 1 ? 3.1 : 0, a.step % 4 === 1 ? -3.1 : -6.2, 64, 1, 12, 40, 34); v.kick(a.x, y, a.face); v.kick(a.x, y, -a.face); } else { sweep(2.2, -.05, 86, 1, 16, 52); v.mark('gash', ahead(70), y - 50, 8, 60, 'smoke', a.face > 0 ? 0 : Math.PI); } }
      if (name === 'qstep') v.dust(a.x, y, w.phase === 2 ? 4 : 7); if (name === 'qdrag' && (a.move === 'walk' || a.move === 'lurch')) v.spray(ahead(34), y - 2, a.move === 'lurch' ? 14 : 5, ['#ffc65c', '#8a93a3', '#5b6478'], -a.face, y);
      if (name === 'qroar') for (const [size, life] of [[160, 26], [112, 32], [66, 38]]) v.mark('ring', ahead(18), y - a.y - 78, life, size, 'sea');
      if (name === 'qshove') { v.mark('ring', ahead(48), y - 58, 14, 40, 'smoke'); v.kick(ahead(20), y, a.face * 1.4); }
      if (name === 'qrope') v.spray(ahead(8), y - 40, 8, ['#8a7a5a', '#5b4d38', '#7fe3e6'], 0, y); if (name === 'qhurt' && a.move !== 'lift') v.spray(ahead(6), y - 52, 14, ['#7fe3e6', '#2c8f9c', '#d6fbff'], -a.face, y);
    } else if (a.who === 'stoker') {
      const [dx, dy] = this.door(w, a);
      if (name === 'tstep') v.dust(a.x, y, 8); if (name === 'tswing' && a.move === 'sweep') { sweep(2.6, 0, 86, 1, 12, 8, 32); v.kick(ahead(64), y, a.face * 1.5); v.spray(ahead(60), y - 4, 22, ['#ffb340', '#8a93a3', '#5b6478'], a.face * 2, y); }
      if (name === 'tflop') { v.spray(a.x, y, 60, STONE, 0, y); v.dust(a.x, y, 26); for (const s of [-2, -1, 1, 2]) v.kick(a.x + s * 12, y, s); v.mark('spikes', a.x, y - 6, 22, 80, 'iron', 0); v.mark('ring', a.x, y, 22, 96, 'smoke'); v.hush = .5; }
      if (name === 'tfling') { v.spray(ahead(50), y - 78, 26, HOT, a.face * 2, y); v.mark('star', ahead(54), y - 84, 12, 30, 'iron'); } if (name === 'tscoop' && a.move !== 'getup') v.spray(ahead(a.move === 'fling' ? -14 : 50), y - (a.move === 'fling' ? 88 : 4), 10, a.move === 'fling' ? HOT : COAL, 0, y);
      if (name === 'tfeed' || name === 'tdoor') { v.spray(ahead(dx + 6), y - dy, name === 'tfeed' ? 24 : 10, HOT, a.face, y); if (name === 'tfeed') v.mark('star', ahead(dx), y - dy, 12, 34, 'iron'); }
      if (name === 'tcoal' && a.move !== 'dying') v.spray(ahead(dx), y - dy, 40, [...COAL, '#ffb340', '#e2621e'], a.face * 1.5, y); if (name === 'tgrunt') v.spray(ahead(dx), y - dy, 18, HOT, a.face, y);
      if (name === 'troar') { for (const [size, life] of [[170, 26], [120, 32], [70, 38]]) v.mark('ring', ahead(8), y - 80, life, size, 'iron'); v.spray(a.x, y - 100, 50, HOT, 0, y); } if (name === 'tblast') { v.mark('ring', ahead(dx + 10), y - dy, 18, 80, 'iron'); v.kick(ahead(-16), y, -a.face * 1.6); v.hush = .5; }
      if (name === 'tcold') for (let i = 0; i < 5; i++) v.mark('puff', ahead(dx) + (i - 2) * 6, y - dy - i * 3, 40 + i * 5, 9, 'smoke', Math.random() * 40, (i - 2) * .2, -.6);
    }
  }
  /** Coal flies when a blade goes into a heap, and smoke when he chokes on his fire. */
  coal(x: number, y: number, dir: number, big: boolean) {
    const v = this.v; v.spray(x, y, big ? 60 : 34, big ? [...COAL, ...HOT] : COAL, dir * 2, y + 12); if (big) for (let i = 0; i < 6; i++) v.mark('puff', x + (i - 2) * 7, y - i * 3, 36 + i * 5, 11, 'soot', Math.random() * 40, dir * .5 + (i - 2) * .2, -.7);
  }

  /* ---------- one tick ---------- */
  tick(w: World) {
    const a = w.stoker, v = this.v; if (!a || w.now(a).gone) return; const [dx, dy] = this.door(w, a), x = a.x + a.face * dx, y = TOP + a.z - a.y - dy, heat = w.furnace.heat;
    if (a.move === 'suck' && a.step === 1) for (let i = 0; i < 5; i++) { // the air in front of him runs into the door, and takes everything loose along
      const far = 60 + Math.random() * 230, up = (Math.random() - .5) * far * .5, k = 14 + Math.random() * 12; v.bit(x + a.face * far, y + up + 10, -a.face * far / k * 1.15, -up / k, k, ['#dfe5f2', '#7a83a2', '#ffb340', '#e2621e'][i % 4], 0);
    }
    if (a.hp > 0 && heat > 0 && v.time % (heat > 2 ? 2 : 5) === 0) v.bit(x + (Math.random() - .5) * 12, y - 4, (Math.random() - .5) * .5, -.4 - Math.random() * .8, 20 + Math.random() * 20, HOT[Math.random() * 4 | 0], -.015);
    if (a.hp > 0 && heat > 0 && !/^(bound|crash|hurt|sit)$/.test(a.move) && v.time % 16 === 0) v.mark('puff', a.x - a.face * 16, TOP + a.z - 98, 46, 6 + heat, 'soot', Math.random() * 40, -a.face * .25, -.55); // out of the pipe on his back
    if (a.move === 'shiver' && v.time % 26 === 0) v.mark('puff', a.x + a.face * 24, TOP + a.z - 82, 22, 4, 'smoke', Math.random() * 40, a.face * .4, -.1); // his breath
  }

  /* ---------- under them, on them and over them ---------- */
  /** The heaps, of which one sees less and less from the top down, and the light of his fire on the ground. */
  under(w: World) {
    const v = this.v, c = v.g, a = w.stoker;
    for (const p of w.furnace.heaps) { if (p.n <= 0 || a?.move === 'feed' && a.step === 0 && w.furnace.at === p) continue; const f = v.coal, high = Math.round(f[3] * [0, .5, .76, 1][Math.min(LOADS, p.n)]), x = p.x - w.cam + (p.hit > 12 ? p.hit % 2 ? 1 : -1 : 0); c.save(); c.translate(Math.round(x * FINE) / FINE, Math.round((TOP + p.z) * FINE) / FINE); c.drawImage(v.img.stoker, f[0], f[1], f[2], high, -f[4] / FINE, -high / FINE, f[2] / FINE, high / FINE); c.restore(); }
    if (!a) return; const fire = this.warmth(w, a); if (fire <= 0) return; const [dx, dy] = this.door(w, a), r = 74 + fire * 60; c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.globalAlpha = Math.min(.8, .2 + fire * .3) * (.88 + Math.sin(v.time / 5) * .08); c.drawImage(v.fire, a.x + a.face * (dx + 18) - w.cam - r, TOP + a.z - r * .3, r * 2, r * .6); c.globalAlpha *= .7; c.drawImage(v.fire, a.x + a.face * dx - w.cam - r * .7, TOP + a.z - a.y - dy - r * .7, r * 1.4, r * 1.4); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over';
  }
  /** How much of his fire one sees, 0 to about 1.6. */
  private warmth(w: World, a: Actor) { const pic = w.now(a).pic; return pic === 'fc10' || pic === 'fc11' ? 0 : a.hp <= 0 ? .3 : a.move === 'suck' ? 1 + Math.min(.6, a.t / 100) : a.move === 'blast' && a.step < 4 ? 1.6 : a.move === 'shiver' ? .12 : .25 + w.furnace.heat * .16; }
  /** Right after he has been painted: the iron on him glows when he has too much inside, and there is frost on him when he has nothing. */
  skin(a: Actor, w: World, x: number, y: number, pic: string) {
    if (a.who !== 'stoker' || a.hp <= 0) return; const v = this.v, c = v.g, hot = w.phase === 2 && w.up ? Math.max(0, w.furnace.heat - 1) / 3 : 0, blaze = a.move === 'stuff' && a.step > 2 ? .5 : hot * (.24 + Math.sin(v.time / 7) * .05);
    if (blaze > 0) { // brightest around the door, and less and less of it further away
      const [dx, dy] = this.door(w, a); c.globalCompositeOperation = 'lighter';
      for (const [r, part] of [[60, .3], [42, .3], [26, .4]]) { c.save(); c.beginPath(); c.arc(x + a.face * dx, y - dy, r, 0, 7); c.clip(); c.globalAlpha = blaze * part * 1.5; v.sprite('stoker', pic, x, y, a.face, '#c43a10'); c.restore(); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    else if (a.move === 'shiver') { c.globalAlpha = .26; v.sprite('stoker', pic, x, y, a.face, '#6f98c4'); c.globalAlpha = 1; }
  }
  over(w: World) {
    const a = w.stoker; if (!a || a.move !== 'blast' || a.step > 3) return; const t = [0, 7, 18, 29][a.step] + a.t; this.flame(a.x - w.cam, TOP + a.z, a.face, t, w.phase === 2 ? 1.08 : 1);
  }
  /** The whole belly at once: white at the door, torn at its end, and it rolls along the ground. */
  private flame(x: number, y: number, face: number, t: number, size: number) {
    const v = this.v, i = v.ink, c = v.g, tone = TONES.iron.map(s => i.color(s)), grow = Math.min(1, Math.max(.06, (t - 4) / 8)), gone = Math.max(0, (t - FLAME.burns) / 8), long = FLAME.long * size * grow, from = FLAME.from + gone * long * .8, high = 42; if (gone >= 1) return;
    c.globalCompositeOperation = 'lighter'; c.imageSmoothingEnabled = true; c.globalAlpha = .7 * (1 - gone); c.drawImage(v.fire, x + face * (from + long * .5) - long * .8, y - high - 74, long * 1.6, 160); c.globalAlpha = 1; c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over';
    for (let p = from * FINE; p < (FLAME.from + long) * FINE; p++) {
      const u = (p / FINE - FLAME.from) / long, wide = (7 + Math.pow(u, .7) * 34 * size) * (1 - Math.pow(u, 6) * .5), mid = y - high + u * 13, n = Math.ceil(wide * FINE);
      for (let q = -n; q <= n; q++) {
        const e = q / n, py = mid + q / FINE; if (py > y + 5) break; const roll = grain(p * .034 - t * .95, q * .055 + t * .05) * .66 + grain(p * .1 - t * 1.7, q * .13) * .34, deep = Math.abs(e) * 1.25 + u * 1.5 + gone * 1.2 - roll * 1.5; if (deep > 1.25 - u * .25) continue;
        i.speck(x + face * p / FINE, py, tone[deep < -.35 ? 0 : deep < .1 ? 1 : deep < .55 ? 2 : deep < .95 ? 3 : 4]);
      }
    }
    i.flush(c);
  }
}
