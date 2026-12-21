// Controller support (Steam / desktop). Uses the browser Gamepad API with the
// "standard" button layout (Xbox naming):
//   Fight:  left stick / d-pad move (stick pushed hard or d-pad double-tap runs)
//           X attack · A jump · B guard · Y energy blast
//           LB special 1 (D►A) · LT special 2 (D▲A) · RT special 3 (D►J) · RB ultimate
//           Start / Menu pauses
//   Menus:  stick / d-pad move focus between buttons · A selects · B goes back
// Pad 1 drives player 1 through the same intent path as the touch controls.
// In local versus, pad 2 drives player 2 by pressing player 2's keys.
import type { Game } from './game';
import type { Command } from './characters';
import { touchInput, stickIntent, type Axis, type TouchAction } from './touch-input';
import { VS_P2_KEYS, type GameKey } from './input';

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;
const POINTER = -9000; // pointer id for touchInput; never used by a real touch
const DOUBLE_TAP_TICKS = 15;
const MENU_REPEAT_FIRST = 18, MENU_REPEAT_NEXT = 6;

export interface PadSnapshot { buttons: boolean[]; axes: number[] }

/** Direction from d-pad, else left stick (dead zone via stickIntent). */
export function padDirection(p: PadSnapshot, wasRunning: boolean) {
  const dx = (p.buttons[PAD.RIGHT] ? 1 : 0) - (p.buttons[PAD.LEFT] ? 1 : 0);
  const dz = (p.buttons[PAD.DOWN] ? 1 : 0) - (p.buttons[PAD.UP] ? 1 : 0);
  if (dx || dz) return { x: dx as Axis, z: dz as Axis, running: false, dpad: true };
  const s = stickIntent(p.axes[0] ?? 0, p.axes[1] ?? 0, 1, wasRunning);
  return { ...s, dpad: false };
}

/** Turns one pad's frames into player-1 fight input. Pure apart from the touchInput target. */
export class PadFighter {
  private prev: boolean[] = [];
  private running = false;
  private tick = 0;
  private lastTapX: Axis = 0;
  private lastTapTick = -99;
  private prevX: Axis = 0;
  constructor(private target = touchInput) {}

  frame(p: PadSnapshot, facing: number) {
    this.tick++;
    const dir = padDirection(p, this.running);
    if (dir.dpad) {
      // LF2 double-tap run on the d-pad: a fresh press in the same direction within 15 ticks
      if (dir.x && dir.x !== this.prevX) {
        if (dir.x === this.lastTapX && this.tick - this.lastTapTick <= DOUBLE_TAP_TICKS) this.running = true;
        this.lastTapX = dir.x; this.lastTapTick = this.tick;
      }
      if (!dir.x) this.running = false;
    } else this.running = dir.running;
    this.prevX = dir.x;
    this.target.move(dir.x, dir.z, this.running && dir.x !== 0);
    const edge = (b: number) => !!p.buttons[b] && !this.prev[b];
    const hold = (b: number, action: TouchAction) => {
      if (edge(b)) this.target.press(action, POINTER - b);
      else if (!p.buttons[b] && this.prev[b]) this.target.release(action, POINTER - b);
    };
    hold(PAD.X, 'attack'); hold(PAD.A, 'jump'); hold(PAD.B, 'defend');
    if (edge(PAD.Y)) this.target.projectile();
    if (edge(PAD.RB)) this.target.ultimate();
    const specials: [number, Command][] = [[PAD.LB, 'D>A'], [PAD.LT, 'D^A'], [PAD.RT, 'D>J']];
    for (const [b, command] of specials) if (edge(b)) this.target.special(command, facing);
    this.prev = [...p.buttons];
  }
  /** Start from the buttons already held, so a menu press does not leak into the fight. */
  prime(p: PadSnapshot) { this.prev = [...p.buttons]; }
  reset() {
    for (const b of [PAD.X, PAD.A, PAD.B]) for (const a of ['attack', 'jump', 'defend'] as TouchAction[]) this.target.release(a, POINTER - b);
    this.target.move(0, 0, false);
    this.prev = []; this.running = false; this.prevX = 0;
  }
}

/** Player 2 in local versus: press and release player 2's keyboard keys. */
class PadKeys {
  private down = new Set<string>();
  set(code: string, on: boolean) {
    if (on === this.down.has(code)) return;
    if (on) this.down.add(code); else this.down.delete(code);
    window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: code, bubbles: true }));
  }
  frame(p: PadSnapshot) {
    const dir = padDirection(p, false);
    const keys: Record<GameKey, boolean> = {
      left: dir.x < 0, right: dir.x > 0, up: dir.z < 0, down: dir.z > 0,
      attack: !!p.buttons[PAD.X], jump: !!p.buttons[PAD.A], defend: !!p.buttons[PAD.B],
    };
    for (const k of Object.keys(keys) as GameKey[]) this.set(VS_P2_KEYS[k], keys[k]);
  }
  reset() { for (const code of [...this.down]) this.set(code, false); }
}

const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"]), select, input';

function visible(el: HTMLElement) {
  if (el.closest('[hidden], [inert]')) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const s = getComputedStyle(el);
  return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
}

/** Candidates: inside an open dialog if there is one, otherwise the whole page. */
function candidates(): HTMLElement[] {
  const scope = Array.from(document.querySelectorAll<HTMLElement>('[aria-modal="true"], [role="dialog"], #mobile-sheet, #online-dialog')).reverse().find(visible) ?? document.body;
  return Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => visible(el) && !el.closest('#touch'));
}

/** Nearest element in a direction, weighting off-axis distance so rows and columns feel natural. */
export function pickNeighbour(from: DOMRect | null, dx: number, dz: number, rects: DOMRect[]): number {
  if (!rects.length) return -1;
  if (!from) return 0;
  const cx = from.x + from.width / 2, cy = from.y + from.height / 2;
  let best = -1, bestScore = Infinity;
  rects.forEach((r, i) => {
    const x = r.x + r.width / 2 - cx, y = r.y + r.height / 2 - cy;
    const along = dx ? x * dx : y * dz, across = dx ? Math.abs(y) : Math.abs(x);
    if (along <= 4) return;
    const score = along + across * 2.5;
    if (score < bestScore) { bestScore = score; best = i; }
  });
  return best;
}

class PadMenu {
  private prev: boolean[] = [];
  private held = 0;
  private heldDir = '';
  frame(p: PadSnapshot) {
    const edge = (b: number) => !!p.buttons[b] && !this.prev[b];
    const dir = padDirection(p, false);
    const key = dir.x ? `x${dir.x}` : dir.z ? `z${dir.z}` : '';
    if (key && key === this.heldDir) this.held++; else { this.held = 0; this.heldDir = key; }
    const fire = key && (this.held === 0 || (this.held >= MENU_REPEAT_FIRST && (this.held - MENU_REPEAT_FIRST) % MENU_REPEAT_NEXT === 0));
    if (fire) this.move(dir.x, dir.x ? 0 : dir.z);
    if (edge(PAD.A)) this.select();
    if (edge(PAD.B) || edge(PAD.BACK)) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    this.prev = [...p.buttons];
  }
  private move(dx: number, dz: number) {
    const list = candidates();
    const current = document.activeElement instanceof HTMLElement && list.includes(document.activeElement) ? document.activeElement : null;
    const i = pickNeighbour(current?.getBoundingClientRect() ?? null, dx, dz, list.map(el => el.getBoundingClientRect()));
    const next = list[i];
    if (!next) return;
    document.querySelectorAll('.pad-focus').forEach(el => el.classList.remove('pad-focus'));
    next.classList.add('pad-focus');
    next.focus({ preventScroll: false });
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  private select() {
    const el = document.activeElement;
    if (el instanceof HTMLElement && el !== document.body && candidates().includes(el)) { el.click(); return; }
    // Nothing focused yet: Enter keeps the keyboard behaviour (start story, confirm fighter…)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', key: 'Enter', bubbles: true }));
  }
  reset(p?: PadSnapshot) { this.prev = p ? [...p.buttons] : []; this.held = 0; this.heldDir = ''; }
}

function snapshot(pad: Gamepad): PadSnapshot {
  return { buttons: pad.buttons.map(b => b.pressed || b.value > 0.5), axes: [...pad.axes] };
}

export function installGamepad(game: Game) {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return { update() {} };
  const fighter = new PadFighter();
  const p2 = new PadKeys();
  const menu = new PadMenu();
  let wasFight = false, prevStart = false, connected = false;
  window.addEventListener('gamepadconnected', () => { connected = true; document.body.classList.add('gamepad'); });
  window.addEventListener('gamepaddisconnected', () => {
    connected = [...navigator.getGamepads()].some(Boolean);
    document.body.classList.toggle('gamepad', connected);
    fighter.reset(); p2.reset();
  });
  window.addEventListener('mousemove', () => document.querySelectorAll('.pad-focus').forEach(el => el.classList.remove('pad-focus')));
  return { update() {
    if (!connected) return;
    const pads = [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected);
    const first = pads[0];
    if (!first) return;
    const p = snapshot(first);
    const start = !!p.buttons[PAD.START];
    const modal = game.paused || !!game.storyCard || !!game.results || !!document.querySelector('#online-dialog, #mobile-sheet');
    const fight = game.phase === 'fight' && !modal && !document.hidden;
    if (start && !prevStart && game.phase === 'fight' && !game.online) {
      if (game.paused) game.resume(); else game.pause('manual');
    }
    prevStart = start;
    if (fight) {
      if (!wasFight) fighter.prime(p);
      const f = game.online === 'client' ? game.enemy : game.player;
      fighter.frame(p, f.facing);
      if (game.mode === 'versus' && !game.online && pads[1]) p2.frame(snapshot(pads[1]));
    } else {
      if (wasFight) { fighter.reset(); p2.reset(); menu.reset(p); }
      menu.frame(p);
    }
    wasFight = fight;
  } };
}
