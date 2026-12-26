import {preloadJourneyArt} from './journey-art';
import { OnlineHUD } from './online-hud';
import { MobileExperience } from './mobile';
import { installPlatform } from './platform';
import { GameUI } from './ui';
import { Game } from './game';
import { drawFighter } from './render';
import { initSfx } from './sfx';
import { loadExternalSprites } from './sprites';
import { audio } from './audio';
import { installTouchControls } from './touch';
import { installGamepad } from './gamepad';
import { preferences } from './preferences';
import { preloadArenaArt, arenaSource } from './arena-registry';
import './story-scenes.css';
import './arcade-theme.css';
import './mobile-lobby.css';
import './phone-fight.css';

document.body.classList.add('arcade-theme');
document.body.style.setProperty('--menu-arena', `url("${arenaSource('harbor')}")`);

initSfx();

const canvas = document.getElementById('game') as HTMLCanvasElement;
const game = new Game(canvas);
game.assetsReady = false;
const artworkStatus = document.createElement('div');
artworkStatus.id = 'artwork-status';
artworkStatus.setAttribute('role', 'status');
artworkStatus.innerHTML = '<p>Loading fighter artwork…</p>';
document.body.append(artworkStatus);
function prepareArtwork() {
  artworkStatus.innerHTML = '<p>Loading fighter artwork…</p>';
  void Promise.all([preloadArenaArt().then(preloadJourneyArt), loadExternalSprites((loaded, total) => {
    artworkStatus.querySelector('p')!.textContent = loaded === total
      ? 'Preparing combat effects…'
      : `Loading fighter artwork… ${Math.round(loaded / Math.max(1, total) * 100)}%`;
  })]).then(() => {
    game.clearControls();
    game.assetsReady = true;
    artworkStatus.remove();
    document.body.classList.remove('artwork-loading');
  }).catch(error => {
    console.error(error);
    artworkStatus.innerHTML = '<p>Fighter artwork could not load.</p><button type="button">Retry</button>';
    artworkStatus.querySelector('button')!.addEventListener('click', prepareArtwork, { once: true });
  });
}
prepareArtwork();
void installPlatform(game);
const ui = new GameUI(game);
const onlineHud = new OnlineHUD(game);
const mobile = new MobileExperience(game);
const touch = installTouchControls(game);
const gamepad = installGamepad(game);

// Exposed for debugging in the console
(window as unknown as { __game: Game }).__game = game;
(window as unknown as { __drawFighter: typeof drawFighter }).__drawFighter = drawFighter;
(window as unknown as { __audio: typeof audio }).__audio = audio;
(window as unknown as { __touch: typeof touch }).__touch = touch;
(window as unknown as { __prefs: typeof preferences }).__prefs = preferences;

const TICK_MS = 1000 / 60;
let last = performance.now();
let acc = 0;
let drewFight = false;
let lastHudFrame = -1;
let lastDraw = 0;
let drawBudget = 0;
document.addEventListener('visibilitychange', () => { last = performance.now(); acc = 0; });

function frame(now: number) {
  if(document.hidden) { last=now; acc=0; requestAnimationFrame(frame); return; }
  const elapsed = Math.max(0, Math.min(now - last, 100));
  acc += elapsed;
  last = now;
  drawBudget = Math.min(TICK_MS * 2, drawBudget + elapsed);
  while (acc >= TICK_MS) {
    game.capturePositions();
    game.update();
    acc -= TICK_MS;
  }
  if (game.assetsReady) gamepad.update(now);
  game.matchmaking.present();
  const waiting = !game.assetsReady && game.phase === 'fight';
  document.body.classList.toggle('artwork-loading', waiting);
  // 90/120 Hz phone displays should not double the canvas workload. Inputs and
  // network presentation still run on every animation callback.
  if (game.assetsReady && game.phase === 'fight' && (!game.paused || game.online || !drewFight)
    && (!game.mobile || !drewFight || drawBudget >= TICK_MS * .75)) {
    game.draw(acc / TICK_MS, lastDraw ? now - lastDraw : elapsed);
    lastDraw = now;
    drawBudget = Math.max(0, drawBudget - TICK_MS);
  }
  drewFight = game.assetsReady && game.phase === 'fight';
  // Combat/input stays at 60 Hz; bars and menu DOM need only 30 updates a second.
  const hudFrame = Math.floor(now / (1000 / 30));
  if (hudFrame !== lastHudFrame) {
    lastHudFrame = hudFrame;
    if(game.assetsReady) { mobile.update(); onlineHud.update(); }
    ui.update(now);
    if(game.assetsReady)touch.update();
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
