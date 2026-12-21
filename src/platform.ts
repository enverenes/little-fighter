import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import type { Game } from './game';
import { audio } from './audio';
import { preferences } from './preferences';

export const isNative = Capacitor.isNativePlatform();
/** Running inside the desktop (Steam) app; see desktop/preload.cjs. */
export const desktopApp = (window as unknown as { kessaiDesktop?: { quit(): void } }).kessaiDesktop;
// Touch-screen laptops and Steam Deck report touch points, but the desktop app is played with keys or a controller
export const isTouchDevice = !desktopApp && (isNative || navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch'));
let lastHaptic = 0;
export function tactile(strong = false) {
  if (!preferences.haptics || performance.now() - lastHaptic < 65) return;
  lastHaptic = performance.now();
  if (isNative) void Haptics.impact({ style: strong ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
}

export async function installPlatform(game: Game) {
  document.body.classList.toggle('touch-device', isTouchDevice);
  document.body.classList.toggle('native-app', isNative);
  game.mobile = isTouchDevice;
  const background = () => {
    game.clearControls();
    if (game.matchmaking.searching) { game.matchmaking.close(); game.matchmaking.onStatus?.('Search cancelled while the app was in the background.'); }
    if (game.matchmaking.active) game.matchmaking.suspend();
    else if (game.online) game.disconnectOnline('Match ended because the app went into the background.');
    if (game.phase === 'fight') game.pause('background');
    audio.suspend();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) background(); else game.matchmaking.resume(); });
  window.addEventListener('blur', () => { if (game.phase === 'fight' && !game.online) game.pause('background'); game.clearControls(); });
  window.addEventListener('pagehide', background);
  // Browser rotation pauses solo; native builds stay landscape in either direction.
  const rotation = () => {
    game.clearControls();
    if (isTouchDevice && matchMedia('(orientation: portrait)').matches && game.phase === 'fight') game.pause('rotate');
  };
  window.addEventListener('orientationchange', rotation);
  if (!isNative) return;
  await Promise.allSettled([
    // Info.plist and Android's sensorLandscape allow BOTH landscape directions.
    // The v7 orientation plugin's 'landscape' value locks iOS to only one side.
    StatusBar.hide(),
    App.addListener('appStateChange', ({ isActive }) => { if (!isActive) background(); else game.matchmaking.resume(); }),
    App.addListener('backButton', () => {
      if (document.querySelector('#online-dialog')) { game.toggleOnlineMenu(); return; }
      if (document.querySelector('#mobile-sheet')) { window.dispatchEvent(new Event('mobileback')); return; }
      if (game.phase === 'fight') game.pause('manual');
      else if (game.phase === 'select') game.backFromSelection();
      else if (game.phase !== 'title') game.openTitle();
      else void App.minimizeApp();
    }),
  ]);
  // Assets are local; let the first menu paint before dismissing the native launch screen.
  requestAnimationFrame(() => { void SplashScreen.hide().catch(() => {}); });
}
