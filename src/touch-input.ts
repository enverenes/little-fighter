import { EMPTY_INTENT, type Intent, type CommandInput } from './input';
import type { Command } from './characters';

export type TouchAction = 'attack' | 'jump' | 'defend';
export type Axis = -1 | 0 | 1;

/** Quantize an analog stick with a dead zone and independent diagonal axes. */
export function stickIntent(dx: number, dy: number, radius: number, wasRunning = false) {
  const distance = Math.hypot(dx, dy);
  const dead = radius * .2;
  const x: Axis = Math.abs(dx) > dead && Math.abs(dx) / Math.max(distance, 1) > .38 ? (dx > 0 ? 1 : -1) : 0;
  const z: Axis = Math.abs(dy) > dead && Math.abs(dy) / Math.max(distance, 1) > .38 ? (dy > 0 ? 1 : -1) : 0;
  // Hysteresis prevents run/walk chatter near the outside ring.
  return { x, z, running: x !== 0 && distance > radius * (wasRunning ? .67 : .87) };
}

/** Touch feeds the same intent protocol as keyboard/network, without synthetic key timers. */
export class TouchInput {
  private x: Axis = 0;
  private z: Axis = 0;
  private running = false;
  private held = new Map<TouchAction, Set<number>>();
  private attacks = false;
  private jumps = false;
  private guards = false;
  private command: CommandInput | null = null;
  private repeat = 0;
  private ultimateQueued = false;
  private projectileQueued = false;
  projectile() { this.projectileQueued = true; }
  ultimate() { this.ultimateQueued = true; }

  move(x: Axis, z: Axis, running: boolean) {
    this.running = running;
    this.x = x; this.z = z;
  }
  press(action: TouchAction, pointer: number) {
    const pointers = this.held.get(action) ?? new Set<number>();
    if (!pointers.size) {
      if (action === 'attack') { this.attacks = true; this.repeat = 0; }
      if (action === 'jump') this.jumps = true;
      if (action === 'defend') this.guards = true;
    }
    pointers.add(pointer); this.held.set(action, pointers);
  }
  release(action: TouchAction, pointer: number) { this.held.get(action)?.delete(pointer); }
  special(command: Command, facing: number) {
    const direction = this.x || facing;
    this.command = { trigger: command === 'D>J' ? 'jump' : 'attack', dir: command === 'D^A' ? 'up' : direction > 0 ? 'right' : 'left' };
  }
  consume(): Intent {
    // Holding attack chains normal attacks; jumps and specials remain single presses.
    const attackHeld = !!this.held.get('attack')?.size;
    const attack = this.attacks || (attackHeld && ++this.repeat >= 12);
    if (attack) this.repeat = 0;
    const result: Intent = { moveX: this.x, moveZ: this.z, attack, attackHeld, jump: this.jumps,
      ultimate: this.ultimateQueued, projectile: this.projectileQueued, defend: !!this.held.get('defend')?.size, guard: this.guards, command: this.command, runX: this.running ? this.x : 0, walkOnly: this.x !== 0 && !this.running };
    this.ultimateQueued = false; this.projectileQueued = false;
    this.attacks = false; this.jumps = false; this.guards = false; this.command = null;
    return result;
  }
  clear() {
    this.x = this.z = 0; this.running = false;
    this.ultimateQueued = false; this.projectileQueued = false;
    this.held.clear(); this.attacks = this.jumps = this.guards = false; this.repeat = 0; this.command = null;
  }
}
export const touchInput = new TouchInput();
export function mergeIntent(keyboard: Intent, touch: Intent): Intent {
  return { ...EMPTY_INTENT, moveX: touch.moveX || keyboard.moveX, moveZ: touch.moveZ || keyboard.moveZ,
    runX: touch.runX || keyboard.runX, attack: touch.attack || keyboard.attack, attackHeld: !!(touch.attackHeld || keyboard.attackHeld),
    ultimate: touch.ultimate || keyboard.ultimate, projectile: touch.projectile || keyboard.projectile, jump: touch.jump || keyboard.jump, defend: touch.defend || keyboard.defend,
    guard: !!(touch.guard || keyboard.guard),
    command: touch.command || keyboard.command, walkOnly: touch.moveX ? touch.walkOnly : keyboard.walkOnly };
}
