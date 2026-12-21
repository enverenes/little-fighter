// Controller support (Steam / desktop). Uses the browser Gamepad API with the
// "standard" button layout (Xbox naming):
//   Fight:  left stick / d-pad move (stick pushed hard or d-pad double-tap runs)
//           X attack · A jump · B guard · Y energy blast
//           LB special 1 (D►A) · LT special 2 (D▲A) · RT special 3 (D►J) · RB ultimate
//           Start / Menu pauses
//   Menus:  stick / d-pad move focus between buttons · A selects · B goes back
// The first pad drives the player through the same intent path as the touch controls.
import type { Game } from './game';
import type { Command } from './characters';
import { touchInput, stickIntent, type Axis, type TouchAction } from './touch-input';

export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;
/** Button names for the three specials, in kit order. */
export const PAD_SPECIAL = ['LB', 'LT', 'RT'] as const;
const POINTER = -9000; // pointer id for touchInput; never used by a real touch
// Milliseconds, not frames: the pad is polled once per animation frame and monitors run at 60 to 240 Hz.
const DOUBLE_TAP_MS = 250;
const MENU_REPEAT_FIRST_MS = 300, MENU_REPEAT_NEXT_MS = 100;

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
  private lastTapX: Axis = 0;
  private lastTapAt = -Infinity;
  private prevX: Axis = 0;
  constructor(private target = touchInput) {}

  frame(p: PadSnapshot, facing: number, now: number) {
    const dir = padDirection(p, this.running);
    if (dir.dpad) {
      // LF2 double-tap run on the d-pad: a fresh press in the same direction within 250 ms
      if (dir.x && dir.x !== this.prevX) {
        if (dir.x === this.lastTapX && now - this.lastTapAt <= DOUBLE_TAP_MS) this.running = true;
        this.lastTapX = dir.x; this.lastTapAt = now;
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
export function pickNeighbour(from: DOMRect, dx: number, dz: number, rects: DOMRect[]): number {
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
  private heldDir = '';
  private nextRepeat = 0;
  frame(p: PadSnapshot, now: number) {
    const edge = (b: number) => !!p.buttons[b] && !this.prev[b];
    const dir = padDirection(p, false);
    const key = dir.x ? `x${dir.x}` : dir.z ? `z${dir.z}` : '';
    const fresh = key !== this.heldDir;
    const fire = !!key && (fresh || now >= this.nextRepeat);
    if (fire) this.nextRepeat = now + (fresh ? MENU_REPEAT_FIRST_MS : MENU_REPEAT_NEXT_MS);
    this.heldDir = key;
    if (fire) this.move(dir.x, dir.x ? 0 : dir.z);
    if (edge(PAD.A)) this.select();
    if (edge(PAD.B) || edge(PAD.BACK)) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    this.prev = [...p.buttons];
  }
  private move(dx: number, dz: number) {
    const list = candidates();
    const current = document.activeElement instanceof HTMLElement && list.includes(document.activeElement) ? document.activeElement : null;
    // Nothing focused yet: start on the screen's main button rather than the logo in the corner
    const next = current
      ? list[pickNeighbour(current.getBoundingClientRect(), dx, dz, list.map(el => el.getBoundingClientRect()))]
      : list.find(el => el.matches('[data-mode="0"], .fighter-grid .selected, .primary')) ?? list[0];
    if (!next) return;
    next.focus();
    next.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  private select() {
    const el = document.activeElement;
    if (el instanceof HTMLElement && el !== document.body && candidates().includes(el)) { el.click(); return; }
    // Nothing focused yet: Enter keeps the keyboard behaviour (start story, confirm fighter…)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Enter', key: 'Enter', bubbles: true }));
  }
  reset(p?: PadSnapshot) { this.prev = p ? [...p.buttons] : []; this.heldDir = ''; }
}

function snapshot(pad: Gamepad): PadSnapshot {
  return { buttons: pad.buttons.map(b => b.pressed || b.value > 0.5), axes: [...pad.axes] };
}

export function installGamepad(game: Game) {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return { update() {} };
  const fighter = new PadFighter();
  const menu = new PadMenu();
  let wasFight = false, prevStart = false, connected = false;
  // Button hints follow whichever device was used last
  const hints = (pad: boolean) => { if (document.body.classList.contains('gamepad') !== pad) document.body.classList.toggle('gamepad', pad); };
  window.addEventListener('gamepadconnected', () => { connected = true; });
  window.addEventListener('gamepaddisconnected', () => {
    connected = Array.from(navigator.getGamepads()).some(Boolean);
    fighter.reset(); hints(false);
    if (game.phase === 'fight' && !game.online && !game.paused) game.pause('manual');
  });
  window.addEventListener('keydown', e => { if (e.isTrusted) hints(false); }, true);
  return { update(now: number) {
    if (!connected) return;
    const first = Array.from(navigator.getGamepads()).find(p => p?.connected);
    if (!first) return;
    const p = snapshot(first), dir = padDirection(p, false);
    if (dir.x || dir.z || p.buttons.some(Boolean)) hints(true);
    const start = !!p.buttons[PAD.START];
    if (start && !prevStart && game.phase === 'fight' && !game.online && !game.storyCard && !game.results) {
      if (game.paused) game.resume(); else game.pause('manual');
    }
    prevStart = start;
    const modal = game.paused || !!game.storyCard || !!game.results || !!document.querySelector('#online-dialog, #mobile-sheet');
    const fight = game.phase === 'fight' && !modal && !document.hidden;
    if (fight) {
      if (!wasFight) fighter.prime(p);
      fighter.frame(p, (game.online === 'client' ? game.enemy : game.player).facing, now);
    } else {
      if (wasFight) { fighter.reset(); menu.reset(p); }
      menu.frame(p, now);
    }
    wasFight = fight;
  } };
}
