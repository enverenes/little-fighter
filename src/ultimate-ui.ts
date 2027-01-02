import { controlIcon } from './ability-icons';
import { ultimateId } from './boss-ultimates';
import { ultimateDescription } from './ultimates';
import { ultimateName } from './characters';
import type { Game } from './game';
import { touchInput } from './touch-input';
import { isTouchDevice, tactile } from './platform';

export function installUltimate(game: Game) {
  const button = document.createElement('button');
  button.className = 'ultimate-control';
  button.innerHTML = `<span class="ultimate-symbol" aria-hidden="true">${controlIcon('ultimate')}</span><span class="ultimate-name">ULT</span><small></small>`;
  button.title = 'Ultimate · R on keyboard · Requires full charge and 80 mana';
  document.body.append(button);
  const cast = () => { if (!button.disabled && !button.hidden && game.phase === 'fight' && !game.paused) { touchInput.ultimate(); tactile(true); } };
  button.addEventListener('pointerdown', e => { if (isTouchDevice) { e.preventDefault(); cast(); } });
  button.addEventListener('click', e => { if (!isTouchDevice || e.detail === 0) cast(); });
  return () => {
    const f = game.online === 'client' ? game.enemy : game.player;
    button.hidden = game.phase !== 'fight' || game.paused || !!game.storyCard || !!game.results;
    const name = ultimateName(ultimateId(f.def));
    button.title = `${ultimateDescription[ultimateId(f.def)]} Requires full charge and 80 mana · R`; 
    button.querySelector('.ultimate-name')!.textContent = isTouchDevice ? 'ULT' : name.toUpperCase();
    if (button.hidden) return;
    const canAct = ['idle','walk','run','defend'].includes(f.state) || f.state === 'skid' && f.t >= 3;
    const ready = f.ultimateReady && canAct && game.introTimer === 0 && game.koTimer === 0;
    button.disabled = !ready;
    button.classList.toggle('ready', ready);
    button.dataset.state = ready ? 'ready' : f.ultimateCharge < 100 ? 'charging'
      : f.mp < 80 ? 'low-energy' : 'recovering';
    button.style.setProperty('--ultimate-charge', `${f.ultimateCharge}%`);
    const status = f.state==='powerup' ? 'POWERING UP' : f.powered ? `POWERED · ${Math.ceil(f.powerTicks/60)}s` : f.isUltimate ? 'UNLEASHED' : f.ultimateCharge < 100 ? `${Math.floor(f.ultimateCharge)}% CHARGE · 80 MP` : f.mp < 80 ? `CHARGED · ${Math.floor(f.mp)} / 80 MP` : !canAct ? 'CHARGED · RECOVERING' : `READY · 80 MP · ${document.body.classList.contains('gamepad') ? 'RB' : 'R'}`;
    button.querySelector('small')!.textContent = isTouchDevice ? ready ? 'READY' : f.ultimateCharge < 100 ? `${Math.floor(f.ultimateCharge)}%` : f.mp < 80 ? 'LOW MP' : 'WAIT' : status;
    button.setAttribute('aria-label', `${name} ultimate, ${status}`);
  };
}
