import { installUltimate } from './ultimate-ui';
import { abilityPresentation, controlIcon, type ControlIcon } from './ability-icons';
import type { Game } from './game';
import type { Command } from './characters';
import { touchInput, stickIntent, type TouchAction } from './touch-input';
import { isTouchDevice, tactile } from './platform';
import { preferences } from './preferences';
import { WEAPONS } from './weapons';
import './mobile.css';

export const hasTouch = () => isTouchDevice;

/** Captured pointers keep movement/actions independent and guarantee release outside the control. */
export function installTouchControls(game: Game) {
  const updateUltimate = installUltimate(game);
  if (!isTouchDevice) return { update: updateUltimate };
  const root = document.createElement('div');
  root.id = 'touch';
  root.setAttribute('aria-label', 'Battle controls');
  root.innerHTML = `
    <div class="stick-zone" aria-label="Movement joystick"><div class="stick-base"><span class="stick-north">↑</span><span class="stick-west">←</span><span class="stick-east">→</span><span class="stick-south">↓</span><div class="stick-knob"></div></div><span class="stick-label">MOVE <i>·</i> PUSH TO RUN</span></div>
    <div class="combat-zone"><div class="touch-skills">${['D>A','D^A','D>J'].map((cmd, i) => `<button class="touch-skill" data-skill="${cmd}" aria-label="Special move ${i + 1}"><span class="skill-symbol" aria-hidden="true"></span><span class="skill-name"></span><small></small></button>`).join('')}</div><div class="touch-actions"><button data-touch="defend" class="touch-action guard" aria-label="Guard: tap just before a hit"><span aria-hidden="true">${controlIcon('guard')}</span><strong>GUARD</strong></button><button data-touch="jump" class="touch-action jump" aria-label="Jump"><span aria-hidden="true">${controlIcon('jump')}</span><strong>JUMP</strong></button><button data-touch="attack" class="touch-action attack" aria-label="Attack; hold to combo"><span aria-hidden="true">${controlIcon('fist')}</span><strong>ATTACK</strong></button></div></div>`;
  document.body.append(root);
  // Keep the ultimate in the same thumb cluster, including mirrored/large layouts.
  const ultimate = document.querySelector<HTMLButtonElement>('.ultimate-control');
  if (ultimate) root.querySelector('.combat-zone')!.append(ultimate);
  const stick = root.querySelector<HTMLElement>('.stick-zone')!;
  const base = root.querySelector<HTMLElement>('.stick-base')!;
  const knob = root.querySelector<HTMLElement>('.stick-knob')!;
  let stickPointer: number | null = null, centerX = 0, centerY = 0, radius = 48, running = false;
  const pointers = new Map<number, { button: HTMLButtonElement; action: TouchAction }>();
  const active = () => game.phase === 'fight' && !game.paused && !document.hidden && !matchMedia('(orientation: portrait)').matches;
  const move = (e: PointerEvent) => {
    const dx = e.clientX - centerX, dy = e.clientY - centerY;
    const next = stickIntent(dx, dy, radius, running);
    if (next.running && !running) tactile();
    running = next.running; touchInput.move(next.x, next.z, running);
    const distance = Math.hypot(dx, dy), scale = Math.min(1, radius / Math.max(1, distance));
    knob.style.transform = `translate(${dx * scale}px,${dy * scale}px)`;
    base.classList.toggle('running', running);
    stick.querySelector('.stick-label')!.textContent = running ? 'RUNNING' : 'MOVE · PUSH TO RUN';
  };
  stick.addEventListener('pointerdown', (e) => {
    if (!active() || stickPointer !== null) return;
    e.preventDefault(); stickPointer = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    const rect = base.getBoundingClientRect();
    centerX = rect.x + rect.width / 2; centerY = rect.y + rect.height / 2; radius = rect.width * .48;
    base.classList.add('held'); move(e);
  });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickPointer) { e.preventDefault(); move(e); } });
  const endStick = (e: PointerEvent) => {
    if (e.pointerId !== stickPointer) return;
    stickPointer = null; running = false; touchInput.move(0, 0, false);
    knob.style.transform = ''; base.classList.remove('held', 'running');
    stick.querySelector('.stick-label')!.textContent = 'MOVE · PUSH TO RUN';
  };
  for (const type of ['pointerup','pointercancel','lostpointercapture']) stick.addEventListener(type, endStick as EventListener);
  root.querySelectorAll<HTMLButtonElement>('[data-touch]').forEach(button => {
    button.addEventListener('pointerdown', e => {
      if (!active()) return;
      e.preventDefault(); button.setPointerCapture(e.pointerId);
      const action = button.dataset.touch as TouchAction;
      pointers.set(e.pointerId, { button, action }); touchInput.press(action, e.pointerId);
      button.classList.add('held'); tactile(action === 'attack');
    });
    const end = (e: PointerEvent) => {
      const held = pointers.get(e.pointerId); if (!held) return;
      touchInput.release(held.action, e.pointerId); pointers.delete(e.pointerId);
      if (![...pointers.values()].some(p => p.button === button)) button.classList.remove('held');
    };
    for (const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type, end as EventListener);
    // VoiceOver/Switch Control synthesizes click without a physical pointer.
    button.addEventListener('click', e => {
      if (e.detail !== 0 || !active()) return;
      const action = button.dataset.touch as TouchAction;
      touchInput.press(action, -1);
      if (action === 'defend') { button.classList.toggle('held'); if (!button.classList.contains('held')) touchInput.release(action, -1); }
      else touchInput.release(action, -1);
    });
  });
  root.querySelectorAll<HTMLButtonElement>('[data-skill]').forEach(button => {
    const cast = () => {
      if (!active() || button.disabled) return;
      const fighter = game.online === 'client' ? game.enemy : game.player;
      const command = button.dataset.skill as Command;
      if (fighter.mp < fighter.moveCost(fighter.def.kit[command]) || !fighter.alive) return;
      touchInput.special(command, fighter.facing); tactile(true);
    };
    button.addEventListener('pointerdown', e => { e.preventDefault(); cast(); });
    // Assistive technologies/keyboard emit clicks with no physical pointer.
    button.addEventListener('click', e => { if (e.detail === 0) cast(); });
  });
  const clear = () => {
    if (stickPointer !== null && stick.hasPointerCapture(stickPointer)) stick.releasePointerCapture(stickPointer);
    stickPointer = null; running = false; knob.style.transform = ''; base.classList.remove('held', 'running');
    for (const [id, held] of pointers) { if (held.button.hasPointerCapture(id)) held.button.releasePointerCapture(id); }
    pointers.clear(); root.querySelectorAll('.held').forEach(el => el.classList.remove('held')); touchInput.clear();
  };
  window.addEventListener('clearcontrols', clear);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  root.addEventListener('contextmenu', e => e.preventDefault());
  const settings = () => { root.classList.toggle('left-handed', preferences.leftHanded); root.classList.toggle('large-controls', preferences.largeControls); };
  settings(); window.addEventListener('preferenceschange', settings);
  // Grab context: while holding, the same two buttons strike and throw; while held, both struggle
  const attackButton = root.querySelector<HTMLButtonElement>('[data-touch="attack"]')!;
  const jumpButton = root.querySelector<HTMLButtonElement>('[data-touch="jump"]')!;
  const relabel = (button: HTMLButtonElement, symbol: ControlIcon, text: string, aria: string) => {
    const label = button.querySelector('strong')!;
    if (label.textContent === text) return;
    label.textContent = text; button.querySelector('span')!.innerHTML = controlIcon(symbol); button.setAttribute('aria-label', aria);
  };
  let wasActive = false, wasGrabbing = false;
  return { update() {
    updateUltimate();
    const enabled = active();
    if (!enabled && wasActive) clear();
    wasActive = enabled; root.hidden = !enabled;
    if (!enabled) return;
    const f = game.online === 'client' ? game.enemy : game.player;
    const holding = f.state === 'catching' || f.state === 'catchpunch' || f.state === 'throwing';
    const held = f.state === 'caught', frozen = f.state === 'frozen', struggling = held || frozen;
    // Items change what ATTACK does: swing a light weapon (throw it on the run or in the air), throw
    // bottles and heavy objects, drink milk or beer
    const item = f.weapon ? WEAPONS[f.weapon].cls : null;
    // Standing (or running) over an item: ATTACK picks it up, and says so
    const pick = !holding && !struggling && !item ? game.pickupFor(f) : null;
    const [attackSymbol, attackText, attackAria]: [ControlIcon, string, string] = holding ? ['fist', 'STRIKE', 'Strike the held opponent']
      : struggling ? ['fist', 'TAP!', frozen ? 'Tap to crack the ice' : 'Tap to break free']
      : item === 'light' ? (f.state === 'run' || f.y > 0 ? ['throw', 'THROW', 'Throw your weapon'] : ['blade', 'SWING', 'Swing your weapon; throw it while running or jumping'])
      : item === 'thrown' || item === 'heavy' ? ['throw', 'THROW', 'Throw what you carry']
      : item === 'drink' ? ['drink', 'DRINK', 'Drink it']
      : pick ? ['pickup', 'PICK UP', `Pick up the ${WEAPONS[pick.kind].label.toLowerCase()}`] : ['fist', 'ATTACK', 'Attack; hold to combo'];
    relabel(attackButton, attackSymbol, attackText, attackAria);
    relabel(jumpButton, holding ? 'throw' : struggling ? 'fist' : 'jump', holding ? 'THROW' : struggling ? 'TAP!' : 'JUMP', holding ? 'Throw the held opponent toward the stick direction' : struggling ? 'Tap to break free' : 'Jump');
    root.classList.toggle('grab-mode', holding); root.classList.toggle('caught-mode', struggling);
    root.classList.toggle('heavy-carry', item === 'heavy');
    root.classList.toggle('pickup-ready', !!pick);
    if ((holding || held) && !wasGrabbing) tactile(true);
    wasGrabbing = holding || held;
    root.querySelectorAll<HTMLButtonElement>('[data-skill]').forEach(button => {
      const move = f.def.kit[button.dataset.skill as Command];
      const cost = f.moveCost(move);
      button.classList.toggle('bell-ready', f.bellTicks > 0);
      const art = abilityPresentation(move);
      const name = button.querySelector('.skill-name')!;
      if (name.textContent !== art.name) name.textContent = art.name;
      if (button.dataset.icon !== art.icon) {
        button.dataset.icon = art.icon;
        button.querySelector('.skill-symbol')!.innerHTML = controlIcon(art.icon);
      }
      // Skills also fire in the air (the ones that can) and out of a punch that is already out
      const ready = f.canStartMove(button.dataset.skill as Command);
      const available = (ready || f.canQueueMove(button.dataset.skill as Command)) && game.introTimer === 0 && game.koTimer === 0;
      button.disabled = !available;
      button.dataset.state = game.introTimer > 0 || game.koTimer > 0 || !f.alive ? 'unavailable'
        : holding || held || frozen || item === 'heavy' ? 'blocked'
        : f.mp < cost ? 'low-energy' : available ? ready ? 'ready' : 'queueable' : 'recovering';
      button.setAttribute('aria-label', `${move.name}, ${cost} energy${available ? '' : ', unavailable'}`);
      button.title = `${move.name} · ${cost} energy`;
      button.querySelector('small')!.textContent = game.introTimer > 0 ? 'GET READY' : game.koTimer > 0 ? 'ROUND OVER'
        : holding ? 'HOLDING' : held ? 'CAUGHT' : frozen ? 'FROZEN' : f.mp < cost ? `${Math.floor(f.mp)}/${cost} MP`
        : available ? ready ? `${cost} MP` : `QUEUE ${cost}` : f.y > 0 || f.state === 'jump' ? 'GROUND ONLY' : item === 'heavy' ? 'HANDS FULL' : 'RECOVERING';
      button.style.setProperty('--charge', `${Math.min(100, f.mp / cost * 100)}%`);
    });
  } };
}
