import { controlIcon } from './ability-icons';
import { portraitSource } from './sprites';
import type { Game } from './game';
import { isTouchDevice, isNative, tactile } from './platform';
import { preferences, savePreferences, DIFFICULTIES, type Difficulty } from './preferences';

type Toggle = Exclude<keyof typeof preferences, 'difficulty' | 'match' | 'arena'>;
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard', crazy: 'Crazy' };
/** Four-way bot difficulty picker, shared by the settings sheet and the solo fighter select. */
export const difficultyPicker = () => `<div class="segmented" role="radiogroup" aria-label="Bot difficulty">${DIFFICULTIES.map(d => `<button type="button" role="radio" aria-checked="${preferences.difficulty === d}" data-difficulty="${d}">${DIFFICULTY_LABEL[d]}</button>`).join('')}</div>`;
/** Store a picked difficulty and reflect it on every picker on screen. */
export function pickDifficulty(d: Difficulty) {
  preferences.difficulty = d; savePreferences();
  document.querySelectorAll<HTMLElement>('[data-difficulty]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.difficulty === d)));
}
import { audio } from './audio';
import { music } from './music';

/** Phone HUD, first-fight coaching, interruption recovery, and persistent control preferences. */
export class MobileExperience {
  private hud = document.createElement('div');
  private sheet: HTMLElement | null = null;
  private rotate = document.createElement('div');
  private screen: 'pause' | 'settings' | 'coach' = 'pause';
  private wasFight = false;
  private beforeSheet: HTMLElement | null = null;
  private lastHealth = 0;
  private wasPortrait = false;

  constructor(private game: Game) {
    audio.muted = !preferences.effects;
    if (music.enabled !== preferences.music) music.toggle();
    this.hud.id = 'phone-hud';
    this.hud.innerHTML = `<div class="phone-player"><img class="hud-portrait" data-p1-portrait alt=""><div class="hud-name"><strong data-p1-name></strong><span>YOU</span></div><div class="phone-health" role="progressbar" aria-label="Your health"><b data-p1-cap></b><i data-p1-hp></i></div><div class="phone-energy" role="progressbar" aria-label="Your energy"><i data-p1-mp></i></div></div><div class="phone-round"><button aria-label="Pause game" class="pause-button">${controlIcon('pause')}</button><span data-score>0 : 0</span></div><div class="phone-player opponent"><img class="hud-portrait" data-p2-portrait alt=""><div class="hud-name"><strong data-p2-name></strong><span data-opponent>BOT</span></div><div class="phone-health" role="progressbar" aria-label="Opponent health"><b data-p2-cap></b><i data-p2-hp></i></div><div class="phone-energy" role="progressbar" aria-label="Opponent energy"><i data-p2-mp></i></div></div>`;
    this.hud.hidden = true; document.body.append(this.hud);
    this.hud.querySelector('button')!.addEventListener('click', () => { game.pause('manual'); tactile(); });
    this.rotate.id = 'rotate-phone'; this.rotate.hidden = true;
    this.rotate.setAttribute('role', 'dialog'); this.rotate.setAttribute('aria-modal', 'true'); this.rotate.setAttribute('aria-label', 'Rotate your phone');
    this.rotate.innerHTML = `<div class="rotate-icon">▯</div><span class="eyebrow">A LITTLE MORE ROOM TO FIGHT</span><h2>Turn your phone sideways.</h2><p>Your thumbs take the edges.<br>The fight takes center stage.</p><button class="primary" data-rotate-back>Back to fighters</button>`;
    this.rotate.querySelector('button')!.addEventListener('click', () => { game.disconnectOnline(); game.openSelect(); });
    document.body.append(this.rotate);
    window.addEventListener('mobilesettings', () => this.show('settings'));
    window.addEventListener('mobileback', () => { if (this.screen === 'settings' && game.paused) this.show('pause'); else this.close(true); });
    window.addEventListener('keydown', e => {
      if (!this.sheet) return;
      if (e.code === 'Escape') { e.preventDefault(); this.close(true); }
      if (e.code === 'Tab') {
        const focusable = Array.from(this.sheet.querySelectorAll<HTMLElement>('button:not(:disabled), input'));
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    });
  }
  update() {
    const g = this.game;
    const fight = g.phase === 'fight';
    this.hud.hidden = !fight || !!g.storyCard || !!g.results;
    document.body.classList.toggle('battle-paused', g.paused);
    if (fight && !this.wasFight && isTouchDevice && !preferences.trained && !g.online) g.pause('coach');
    this.wasFight = fight;
    const portrait = fight && !g.storyCard && !g.results && isTouchDevice && matchMedia('(orientation: portrait)').matches;
    this.rotate.hidden = !portrait;
    if (portrait && !g.paused) g.pause('rotate');
    if (g.paused && fight && !this.sheet) this.show(g.pauseReason === 'coach' ? 'coach' : 'pause');
    if (!g.paused && this.sheet && this.screen !== 'settings') this.close(false);
    this.sheet?.toggleAttribute('inert', portrait);
    if (portrait !== this.wasPortrait) {
      if (portrait) this.rotate.querySelector('button')?.focus();
      else (this.sheet?.querySelector('[data-resume]') as HTMLElement | null)?.focus();
      this.wasPortrait = portrait;
    }
    if (!fight) return;
    // In a brawl the right-hand bar follows the rival you are fighting; the centre shows who is left
    const you = g.online === 'client' ? g.enemy : g.player, other = g.online === 'client' ? g.player : g.hudEnemy;
    const text = (selector: string, value: string) => { const el = this.hud.querySelector(selector)!; if (el.textContent !== value) el.textContent = value; };
    const panel = this.hud.querySelector<HTMLElement>('.opponent')!;
    if (panel.hidden !== !other) panel.hidden = !other;
    text('[data-p1-name]', you.def.name); if (other) text('[data-p2-name]', other.def.name);
    text('[data-opponent]', g.activeBoss ? (g.activeBoss.hp<g.activeBoss.maxHp*.5?'BOSS · ENRAGED':'BOSS') : g.hudEnemyLabel);
    const opponentDetail = this.hud.querySelector<HTMLElement>('[data-opponent]')!;
    opponentDetail.hidden = opponentDetail.textContent?.toLowerCase() === other?.def.name.toLowerCase();
    // Story progress is already presented with the objective. Keeping it out of
    // the narrow pause column prevents wrapped act labels from stretching bars.
    const score = g.story ? '' : g.isTest ? 'TRAINING' : g.hudStatus ?? `${g.wins[g.online === 'client' ? 1 : 0]} : ${g.wins[g.online === 'client' ? 0 : 1]}`;
    text('[data-score]', score);
    this.hud.querySelector<HTMLElement>('[data-score]')!.hidden = !score;
    this.hud.dataset.mode = g.story ? 'story' : g.isTest ? 'practice' : 'versus';
    for (const [i, f] of ([[1,you],[2,other]] as const).filter((e): e is readonly [1 | 2, NonNullable<typeof other>] => !!e[1])) {
      const portrait = this.hud.querySelector<HTMLImageElement>(`[data-p${i}-portrait]`)!;
      const source = portraitSource(f.def.spriteId ?? f.def.id);
      if (portrait.getAttribute('src') !== source) portrait.src = source;
      portrait.classList.toggle('wraith', f.wraith); // a Tide Wraith wears the sea's colours
      for (const kind of ['hp','mp'] as const) {
        const bar = this.hud.querySelector<HTMLElement>(`[data-p${i}-${kind}]`)!;
        const max = kind === 'hp' ? f.maxHp : f.maxMp;
        bar.style.transform = `scaleX(${Math.max(0, f[kind] / max)})`;
        const parent = bar.parentElement!; parent.setAttribute('aria-valuenow', String(Math.round(f[kind]))); parent.setAttribute('aria-valuemax', String(max)); parent.setAttribute('aria-valuemin', '0');
        parent.classList.toggle('low', kind === 'hp' && f.hp / f.maxHp < .3);
      }
      this.hud.querySelector<HTMLElement>(`[data-p${i}-cap]`)!.style.transform = `scaleX(${Math.max(0, Math.max(f.hp, f.hpCap) / f.maxHp)})`;
    }
    if (isTouchDevice && you.hp < this.lastHealth && !g.paused) tactile(true);
    this.lastHealth = you.hp;
  }
  private close(resume: boolean) {
    this.sheet?.remove(); this.sheet = null;
    document.getElementById('interface')?.removeAttribute('inert');
    this.hud.removeAttribute('inert');
    if (resume) {
      if (this.screen === 'coach') { preferences.trained = true; savePreferences(); }
      this.game.resume();
    }
    this.beforeSheet?.focus();
  }
  private show(screen: 'pause' | 'settings' | 'coach') {
    if (!this.sheet) this.beforeSheet = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.sheet?.remove(); this.screen = screen;
    this.game.clearControls();
    const panel = document.createElement('section'); panel.id = 'mobile-sheet';
    panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','true'); panel.setAttribute('aria-label', screen === 'settings' ? 'Game settings' : screen === 'coach' ? 'Touch controls' : 'Game paused');
    const title = screen === 'settings' ? 'Make it feel right.' : screen === 'coach' ? 'Your thumbs. Your moves.' : this.game.online ? 'Take a breath.' : 'The coast can wait.';
    panel.innerHTML = `<div class="sheet-card"><div class="sheet-heading"><div><span class="eyebrow">${screen === 'settings' ? 'YOUR SETUP' : screen === 'coach' ? 'READY IN THREE MOVES' : this.game.online ? 'ONLINE MATCH CONTINUES' : 'FIGHT PAUSED'}</span><h2>${title}</h2></div><button data-close aria-label="${screen === 'coach' ? 'Start playing' : 'Close'}">×</button></div>${screen === 'settings' ? this.settingsMarkup() : screen === 'coach' ? this.coachMarkup() : `<p class="pause-message">${this.game.online ? 'An online duel keeps running while this menu is open.' : this.game.pauseReason === 'background' ? 'Welcome back. Resume whenever you’re ready.' : 'Your fight is right where you left it.'}</p><div class="pause-actions"><button class="primary" data-resume>Resume fight <span>▶</span></button><button data-settings>Controls & sound <span>⚙︎</span></button>${isTouchDevice ? '<button data-coach>Touch controls guide <span>?</span></button>' : ''}<button data-leave>${this.game.online ? 'Leave online match' : 'Choose another fighter'} <span>↗︎</span></button></div>`}</div>`;
    document.body.append(panel); this.sheet = panel;
    document.getElementById('interface')?.setAttribute('inert',''); this.hud.setAttribute('inert','');
    panel.querySelector('[data-close]')!.addEventListener('click', () => this.close(true));
    panel.querySelector('[data-resume]')?.addEventListener('click', () => this.close(true));
    panel.querySelector('[data-settings]')?.addEventListener('click', () => this.show('settings'));
    panel.querySelector('[data-coach]')?.addEventListener('click', () => this.show('coach'));
    panel.querySelector('[data-leave]')?.addEventListener('click', () => {
      this.game.disconnectOnline(); this.close(false); this.game.openSelect();
    });
    panel.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach(button => {
      button.addEventListener('click', () => { pickDifficulty(button.dataset.difficulty as Difficulty); tactile(); });
    });
    panel.querySelectorAll<HTMLInputElement>('[data-pref]').forEach(input => {
      input.addEventListener('change', () => {
        const key = input.dataset.pref as Toggle;
        preferences[key] = input.checked;
        if (key === 'music' && music.enabled !== input.checked) music.toggle();
        if (key === 'effects') audio.muted = !input.checked;
        savePreferences(); tactile();
      });
    });
    (panel.querySelector('[data-resume]') as HTMLElement ?? panel.querySelector('button'))?.focus();
  }
  private coachMarkup() {
    return `<div class="coach-grid"><article><span class="coach-symbol">◎</span><h3>Slide to move</h3><p>Drag the thumbstick in any direction. Push to its outer ring to run.</p></article><article><span class="coach-symbol">⚔︎</span><h3>Hold to combo</h3><p>Hold Attack: the 4th hit launches. Tap Jump to chase, Attack in the air. Jump twice to air dash.</p></article><article><span class="coach-symbol">✦</span><h3>Tap for a special</h3><p>The three skill buttons use energy. They light up when a move is ready.</p></article></div><div class="coach-footer"><span>You can swap sides and enlarge controls in Settings.</span><button class="primary" data-resume>Let’s fight <span>→</span></button></div>`;
  }
  private settingsMarkup() {
    const rows: Array<[Toggle,string,string]> = [
      ['leftHanded','Swap control sides','Movement on the right, attacks on the left'],
      ['largeControls','Larger controls','Extra room for your thumbs'],
      ['haptics','Haptic feedback', isNative ? 'Light feedback for actions and impacts' : 'Available in the Android and iOS apps'],
      ['music','Music','The sound of the Sundered Coast'],
      ['effects','Sound effects & voices','Combat sounds and fighter voices'],
    ];
    const shown = isTouchDevice ? rows : rows.filter(([key]) => key === 'music' || key === 'effects');
    return `<div class="settings-list"><div class="settings-row"><span><strong>Bot difficulty</strong><small>How hard the solo opponent fights</small></span>${difficultyPicker()}</div>${shown.map(([key,title,detail]) => `<label><span><strong>${title}</strong><small>${detail}</small></span><input type="checkbox" data-pref="${key}" ${preferences[key] ? 'checked' : ''} aria-label="${title}"><i class="switch"></i></label>`).join('')}</div><div class="settings-footer"><span>Saved automatically on this device. <a href="/audio/credits.html">Audio credits</a></span><button class="primary" data-resume>Done <span>✓</span></button></div>`;
  }
}
