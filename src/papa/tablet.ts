// What he sees in the fire before he gives his word: himself, in four strokes and a blade (growth.ts). It lies in the picture like soot wiped off with one hand, on the side where neither he nor the fire is.
import { ASKS, bears, edge, force, GROWS, type Grown, type Stat } from './grown';
import { GROWTH, type Growth, type Row } from './growth';
import { grain, FINE } from './ink';
import { LENT } from './lent';
import { IRON, ofLimb } from './sworn';
import { ARMED } from './two';
import type { View } from './view';
import type { Arm, World } from './world';

const PW = 1280, WIDE = 500, HIGH = 62, TOP = 192, INK = { word: '#efe4c6', dim: '#8f8470', dark: '#4a4238', amber: '#ffb54a', red: '#d8574a', back: [10, 8, 11] } as const;
const SIGNS: Record<Stat, string> = { life: 'i_heart', strength: 'i_shake', agility: 'i_wing', will: 'i_flame' }, NAMES: Record<Row, string> = { life: 'LIFE', strength: 'STRENGTH', agility: 'AGILITY', will: 'WILL', blade: '', sea: '', word: 'OATHS', road: '' }, BLADES: Record<Arm, string> = { sword: 'LONG SWORD', shard: 'SHORT BLADE', quill: 'FEATHERS', anchor: 'ANCHOR' };
const added = (n: number) => `+${Math.round((n - 1) * 100)}%`;
/** What one of them does for him, as it is and as it would be. */
function does(r: Row, g: Grown, arm: Arm): string { return r === 'life' ? String(GROWS.life + bears(g)) : r === 'will' ? added(force(g)) : added(edge(g, arm)); }

export class Tablet {
  private soot: HTMLCanvasElement | null = null; /** How much is forged into the blade that lies there. */ private forged = 0; private time = 0;
  constructor(private readonly v: View) {}
  /** Soot, wiped on in long strokes: whole in the middle, and at both ends it runs out dry. */
  private wiped(rows: number) {
    const w = (WIDE + 90) / FINE, h = (rows * HIGH + 86) / FINE; if (this.soot && this.soot.height === h) return this.soot; const c = this.soot = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!, d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) { const band = Math.floor(y / 5), out = 10 + grain(band * 3.7, 2) * 26, end = Math.min(y, h - 1 - y); for (let x = 0; x < w; x++) { const side = Math.min(x, w - 1 - x), dry = side < out ? 1 - side / out : 0, thin = end < 7 ? 1 - end / 7 : 0, n = grain(x * .05, y * .9 + band) * .65 + grain(x * .3, y * 1.3) * .35; if (n < Math.max(dry, thin) * .95) continue; const o = (y * w + x) * 4; d.data[o] = INK.back[0]; d.data[o + 1] = INK.back[1]; d.data[o + 2] = INK.back[2]; d.data[o + 3] = 226; } }
    g.putImageData(d, 0, 0); return c;
  }
  draw(q: Growth, w: World, fire: readonly [x: number, y: number]) {
    this.time++; const g = this.v.g, hud = this.v.hud, o = q.open, rows = q.rows, right = fire[0] < 330, X = right ? PW - WIDE - 70 : 70, Y = TOP; if (o <= 0) return;
    this.throws(q, w, fire); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; const s = this.wiped(rows.length), far = Math.round(s.width * o); // it is wiped on from the side of the fire
    const from = right ? 0 : s.width - far; g.save(); g.beginPath(); g.rect(X - 45 + from * FINE, Y - 56, far * FINE, s.height * FINE); g.clip(); g.drawImage(s, X - 45, Y - 56, s.width * FINE, s.height * FINE);
    this.forged = q.arm === 'quill' ? 0 : ofLimb([...w.sworn ?? []], q.arm).length; for (const [i, r] of rows.entries()) this.row(g, q, r, X, Y + i * HIGH, i === q.pick);
    hud.sum(g, X + WIDE - 8, Y - 38, q.purse.have, 3, Math.floor(this.time / 6), q.no < 8 && this.time % 4 < 2, false, q.no < 24 ? INK.red : INK.word); if (q.purse.iron || rows[q.pick] === 'blade') hud.sum(g, X + 78, Y - 34, q.purse.iron, 2, 0, false, true);
    g.restore(); if (o < 1 || q.going >= 0) { g.setTransform(FINE, 0, 0, FINE, 0, 0); return; }
    if (q.has(q.row)) hud.want(g, { keys: ['attack'], how: q.row === 'word' || q.row === 'blade' || q.row === 'sea' ? 'press' : 'hold', now: true, part: q.part }, right ? X - 34 : X + WIDE + 40, Y + q.pick * HIGH + 50);
    g.setTransform(FINE, 0, 0, FINE, 0, 0);
  }
  private row(g: CanvasRenderingContext2D, q: Growth, r: Row, x: number, y: number, on: boolean) {
    const hud = this.v.hud, now = q.grown, stat = r !== 'blade' && r !== 'word' && r !== 'road' && r !== 'sea' ? r : null, grew = q.grew === r && q.age < GROWTH.glows, cost = q.costs(r), rich = q.has(r), arm = q.arm, name = r === 'blade' ? BLADES[arm] : r === 'sea' ? LENT[q.loan!].name : r === 'road' ? q.goal : NAMES[r];
    hud.buoys.glass(g, x + 22, y + 21, stat ? SIGNS[stat] : r === 'blade' ? ARMED[arm] : r === 'sea' ? LENT[q.loan!].sign : r === 'road' ? 'i_flame' : 'i_spiral', grew ? 2 : on ? 1 : 0); const l = x + 60, tone = on ? INK.word : INK.dim; const past = hud.text(g, name, l, y + 3, 2, q.turned < 8 && on && (r === 'blade' || r === 'sea' || r === 'road') ? '#fffdf0' : tone); 
    if ((r === 'blade' ? q.arms : r === 'sea' ? q.loans : r === 'road' ? q.ways : []).length > 1) for (const [k, side] of [[l - 12 - 2, -1], [past + 8, 1]] as const) for (let i = 0; i < 4; i++) { g.fillStyle = on ? INK.amber : INK.dark; g.fillRect(side > 0 ? k + i * 2 : k + 6 - i * 2, y + 4 + i * 2, 2, 14 - i * 4); } // to the side lies the next one
    if (r === 'road') hud.text(g, q.land, x + 336, y + 11, 2, on ? INK.amber : INK.dark);
    if (r === 'sea') { const has = Math.round(LENT[q.loan!].price * 1.2 / 2) * 2; hud.buoys.stick(g, 'rage', l - 2, y + 24, 124); g.fillStyle = on ? '#ad5722' : '#6e3a18'; g.fillRect(l, y + 28, has, 6); g.fillStyle = on ? '#e8ab5a' : '#ad5722'; g.fillRect(l, y + 28, has, 2); g.fillStyle = on ? '#ffe9a8' : INK.dim; g.fillRect(l + has, y + 28, 2, 6); } // so much of his bar
    if (r === 'word' || r === 'road' || r === 'sea') return;
    // so many notches, and the taller ones are where it begins to cost more than it gives
    const n = stat ? now.stats[stat] : this.forged, top = stat ? GROWS.top : IRON.length, step = stat ? 8 : 32; for (let i = 0; i < top; i++) { const high = stat && (i === 9 || i === 14 || i === 19) ? 10 : 6, last = grew && i === n - 1; g.fillStyle = last ? this.time % 6 < 3 ? '#fffdf0' : INK.amber : i < n ? on ? INK.amber : '#a8743a' : on && i === n && rich ? this.time % 40 < 20 ? '#8a6230' : INK.dark : INK.dark; g.fillRect(l + i * step, y + 34 - high, step - 4, high + (last ? 2 : 0)); }
    // the letter: how much the blade in his hand asks for it
    if (stat && stat !== 'life') { const k = ASKS[arm][stat === 'strength' ? 0 : stat === 'agility' ? 1 : 2]; hud.letter(g, k, x + 238, y + 8, 3, k === '-' ? INK.dark : k === 'S' || k === 'A' ? '#ffd98a' : on ? INK.word : INK.dim); }
    if (stat) { const t = String(n); hud.text(g, t, x + 302 - t.length * 9, y + 8, 3, grew ? '#fffdf0' : tone); }
    if (stat && (on || r === 'life')) { const is = does(r, now, arm), will = on && cost ? does(r, q.next(r), arm) : is; let at = x + 336; at = hud.text(g, is, at, y + (on && cost ? 2 : 11), 2, will === is ? tone : INK.dim); if (will !== is) { at = hud.text(g, ' > ', at, y + 2, 2, INK.dim); hud.text(g, will, at, y + 2, 2, INK.amber); } }
    if (on && cost) { hud.sum(g, x + WIDE - 8, y + 24, cost, 2, 0, false, false, q.purse.have >= cost ? INK.word : INK.red); }
    if (on) { const c = Math.round(WIDE * Math.min(1, q.since / 9)); g.fillStyle = '#7a5a30'; for (let i = 0; i < c; i += 2) if (grain(i * .09, y) > .32) g.fillRect(x + i, y + 48, 2, 2); }
  }
  /** What he has paid flies out of his hand into the fire, and the fire takes it. */
  private throws(q: Growth, w: World, fire: readonly [x: number, y: number]) {
    if (q.age > 46) return; const g = this.v.g, h = w.hero, hx = h.x - w.pane + h.face * 10, hy = fire[1] - 20, i = this.v.ink; g.setTransform(1, 0, 0, 1, 0, 0);
    for (let k = 0; k < 7; k++) { const u = (q.age - k * 1.5) / 15; if (u <= 0 || u >= 1) continue; const x = hx + (fire[0] - hx) * u, y = hy + (fire[1] - 8 - hy) * u - Math.sin(u * Math.PI) * (14 + k * 2); this.v.mint.sign(g, Math.round(x) * FINE, Math.round(y) * FINE, FINE, Math.floor(q.age * .7) + k); }
    g.setTransform(FINE, 0, 0, FINE, 0, 0); for (let k = 0; k < 34; k++) { const t = q.age - 12 - grain(k, 1) * 9; if (t < 0) continue; const y = t * (1.1 + grain(k, 2) * 1.5) - t * t * .012, x = (grain(k, 3) - .5) * 20 + Math.sin(t * .2 + k) * 2.4; if (t > 14 + grain(k, 4) * 24) continue; i.dot(fire[0] + x, fire[1] - 14 - y, i.color(t < 6 ? '#fffbe6' : t < 14 ? '#ffd98a' : t < 22 ? '#e79a3c' : '#7a2c18')); } i.flush(g);
  }
}
