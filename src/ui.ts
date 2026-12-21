import { arenaCanvas } from './arena-registry';
import { adventureMarkup } from './campaign-ui';
import type { AllyOrder } from './story-allies';
import { bossSignature } from './boss-ultimates';
import { CAMPAIGN, readStorySave, RELICS, STORY_DIFFICULTIES, CAMP_CHOICES, eligibleRelics, storyEncounter, RULES, type StoryDifficulty, type RelicId, type StoryCard, type RouteId, type CampId } from './campaign';
import { STORY_ENEMIES, type EnemyKind } from './story-enemies';
import { WEAPONS, type WeaponKind } from './weapons';
import { isTouchDevice, desktopApp } from './platform';
import { PAD_SPECIAL } from './gamepad';
import { preferences, savePreferences, type Difficulty } from './preferences';
import { difficultyPicker, pickDifficulty } from './mobile';
import { arenaPicker, pickArena, resultsMarkup } from './battle-ui';
import { MATCH_HINT, type BattleResult } from './brawl';
import type { ArenaId } from './preferences';
import { Game } from './game';
import { CHARACTERS, ultimateName, type CharacterDef } from './characters';
import {rosterKey} from './roster';
import { getExternalSprite, portraitSource } from './sprites';
import { music } from './music';
import { audio } from './audio';
import './ui.css';

const roles = ['Precision / Counter', 'Speed / Combos', 'Power / Armor', 'Pressure / Rushdown', 'Flow / Energy', 'Reach / Control'];
const fighterRole=(d:CharacterDef)=>d.spriteId?.startsWith('enemy-')?'Boss / Signature moves':roles[CHARACTERS.findIndex(c=>c.id===d.id)]??'Coastal fighter';
const tap = (code: string) => {
  window.dispatchEvent(new KeyboardEvent('keydown', { code }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code }));
};

/** DOM menus stay sharp at any resolution; the arena retains its pixel grid. */
export class GameUI {
  private root = document.createElement('main');
  private phase = '';
  private lastSelection = -1;
  private lastFrame = -1;
  private preview = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private scene: HTMLCanvasElement | null = null;
  private shownStoryCard: StoryCard | null = null;
  private storyEl: HTMLElement | null = null;
  private shownResult: BattleResult | null = null;
  private resultEl: HTMLElement | null = null;

  constructor(private game: Game) {
    this.root.id = 'interface';
    document.body.append(this.root);
    window.addEventListener('enemy-sprites-ready',()=>{
      this.root.querySelectorAll<HTMLButtonElement>('[data-fighter]').forEach(button=>{
        const def=this.game.roster[Number(button.dataset.fighter)];
        const portrait=button.querySelector<HTMLImageElement>('img');
        if(def&&portrait)portrait.src=portraitSource(rosterKey(def));
      });
      const selected=this.game.phase==='select'?this.game.roster[this.game.p1Sel]:this.game.roster[this.preview];
      const featured=this.root.querySelector<HTMLImageElement>('[data-featured-portrait]');
      if(selected&&featured)featured.src=portraitSource(rosterKey(selected));
    });
    this.root.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!button || button.disabled) return;
      const action = button.dataset.action;
      if (button.dataset.difficulty) { pickDifficulty(button.dataset.difficulty as Difficulty); audio.play('ui_move'); return; }
      if (button.dataset.arena) { pickArena(button.dataset.arena as ArenaId); audio.play('ui_move'); return; }
      if (button.dataset.fighter !== undefined) {
        this.preview = Number(button.dataset.fighter);
        if (game.phase === 'select') game.chooseFighter(this.preview);
        this.lastSelection = -1;
        audio.play('ui_move');
      }
      if (action === 'test' || action === 'endless') game.beginLocal(action === 'endless' ? 'stage' : 'test');
      if (action === 'practice') game.openSetup('test');
      if (action === 'survival') game.openSetup('stage');
      if (action === 'back-mode') game.backFromSelection();
      if (action === 'adventure') game.openAdventure();
      if(action==='story-resume'){game.resumeStory();return;}
      if(button.dataset.allyOrder){
        game.setAllyOrder(button.dataset.allyOrder as AllyOrder);
        if(isTouchDevice){const panel=this.root.querySelector<HTMLDetailsElement>('.story-party-panel');if(panel){panel.open=false;panel.querySelector<HTMLElement>('summary')?.focus({preventScroll:true});}}
        return;
      }
      if(button.dataset.storyDifficulty){
        const id=button.dataset.storyDifficulty as StoryDifficulty;
        if(id in STORY_DIFFICULTIES&&(id!=='tempest'||readStorySave()?.completed)){game.storyDifficulty=id;this.phase='';audio.play('ui_move');}return;
      }
      if (button.dataset.chapter !== undefined) game.beginLocal('story', Number(button.dataset.chapter));
      if (action === 'story-next') game.advanceStory();
      if (action === 'story-skip-walk') game.skipStoryWalk();
      if (button.dataset.relic) game.chooseStoryReward(button.dataset.relic as RelicId);
      if (action === 'test-reset') game.resetTest();
      if (action === 'test-bot' && game.isTest) { game.trainingBot = !game.trainingBot; game.enemy.name = game.trainingBot ? 'Sparring bot' : 'Practice dummy'; }
      if (button.dataset.item && button.dataset.item in WEAPONS) game.spawnTestItem(button.dataset.item as WeaponKind);
      if(action==='test-item-drop'){
        const kind=this.root.querySelector<HTMLSelectElement>('[data-test-item-select]')?.value;
        if(kind&&kind in WEAPONS)game.spawnTestItem(kind as WeaponKind);
      }
      if (action === 'online') game.toggleOnlineMenu();
      if (action === 'help') game.phase = 'help';
      if (action === 'home') game.openTitle();
      if (action === 'roster') game.openSelect();
      if (action === 'confirm') game.confirmSelection();
      if (action === 'previous' || action === 'next') tap(action === 'previous' ? 'ArrowLeft' : 'ArrowRight');
      if (action === 'music') { preferences.music = music.toggle(); savePreferences(); }
      if (action === 'settings') window.dispatchEvent(new Event('mobilesettings'));
      if (action === 'pause') game.pause('manual');
      if (action === 'quit') desktopApp?.quit();
      if (action === 'fullscreen') {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.().catch(() => {});
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || document.querySelector('#online-dialog') || document.querySelector('#mobile-sheet')) return;
      if (game.storyCard && e.repeat && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        return;
      }
      if (e.code === 'Enter' && !(e.target instanceof HTMLButtonElement) && !e.repeat) {
        if (game.phase === 'title') game.activateTitleItem();
        else if (game.phase === 'select') game.confirmSelection();
        else if (game.storyCard) { e.preventDefault(); (this.storyEl?.querySelector<HTMLButtonElement>('[data-story-next]') ?? this.storyEl?.querySelector<HTMLButtonElement>('[data-story-continue]'))?.click(); }
      }
      if (e.code === 'Escape' && game.phase !== 'fight' && !game.online) {
        if (game.phase === 'select') game.backFromSelection();
        else game.openTitle();
      }
    });
  }

  update(now: number) {
    const g = this.game;
    document.body.dataset.phase = g.phase;
    document.body.dataset.story=String(!!g.story && g.phase==='fight');
    document.body.dataset.practice=String(g.isTest && g.phase==='fight');
    document.body.dataset.storyPhase=g.phase==='fight'?(g.story?.phase??''):'';
    document.body.classList.toggle('story-modal',!!g.storyCard || !!g.results);
    this.updateStory();
    if (g.results !== this.shownResult) this.showResults(g.results);
    const screenKey=g.phase==='fight'?`fight:${g.matchKind}:${rosterKey((g.online==='client'?g.enemy:g.player).def)}:${g.story?.phase??''}`:`${g.phase}:${g.setupKind}:${preferences.match}:${g.roster.map(rosterKey).join(',')}`;
    if(this.preview>=g.roster.length)this.preview=0;
    if (this.phase !== screenKey) {
      window.scrollTo(0, 0);
      this.phase = screenKey;
      this.lastSelection = -1;
      this.render();
    }
    this.root.querySelector<HTMLButtonElement>('[data-action="music"]')?.setAttribute('aria-pressed', String(music.enabled));
    const musicLabel = this.root.querySelector('[data-music-label]');
    if (musicLabel) musicLabel.textContent = music.enabled ? 'Music on' : 'Music off';
    if (g.phase === 'fight' && g.isTest) {
      const bot = this.root.querySelector<HTMLButtonElement>('[data-action="test-bot"]');
      if (bot) { bot.textContent = g.trainingBot ? 'Bot: on' : 'Dummy: still'; bot.setAttribute('aria-pressed', String(g.trainingBot)); }
    }
    if(g.phase==='fight'){
      const f=g.online==='client'?g.enemy:g.player;
      this.root.querySelectorAll<HTMLElement>('[data-battle-skill]').forEach(el=>{
        const m=f.def.kit[el.dataset.battleSkill as keyof typeof f.def.kit];
        el.classList.toggle('unavailable',f.mp<m.mp);
      });
      const boss=g.activeBoss,warning=this.root.querySelector<HTMLElement>('[data-boss-warning]');
      if(warning){warning.hidden=!boss||boss.ultimateAge<0;
        if(boss&&boss.ultimateAge>=0){warning.querySelector('strong')!.textContent=ultimateName(boss.def.ultimateId!);warning.querySelector('span')!.textContent=bossSignature(boss)!.hint;}}
      return;
    }
    if (g.phase === 'help' || g.phase === 'adventure' || g.phase === 'setup') return;
    const arena = this.root.querySelector<HTMLElement>('[aria-label="Arena"]');
    if (arena) arena.hidden = preferences.match === 'story';
    const selected = g.phase === 'select' ? (g.online === 'client' || (g.mode === 'versus' && g.p1Locked) ? g.p2Sel : g.p1Sel) : this.preview;
    if (selected !== this.lastSelection) { this.lastSelection = selected; this.updateDetails(selected); }
    this.root.querySelectorAll<HTMLButtonElement>('[data-fighter]').forEach((el, i) => {
      el.classList.toggle('selected', selected === i);
      el.setAttribute('aria-pressed', String(selected === i));
      el.disabled = g.phase === 'select' && (g.online === 'client' || (g.p1Locked && (g.mode !== 'versus' || g.p2Locked)));
      const badge = el.querySelector('.fighter-marker')!;
      badge.textContent = g.phase === 'select' && (g.online || g.mode === 'versus') && g.p1Sel === i && g.p2Sel === i && g.p1Locked && g.p2Locked ? 'P1 + P2 READY' : g.phase === 'select' && g.p1Sel === i && g.p1Locked ? 'P1 READY' : g.phase === 'select' && (g.online || g.mode === 'versus') && g.p2Sel === i && g.p2Locked ? 'P2 READY' : selected === i ? 'SELECTED' : String(i + 1).padStart(2,'0');
    });
    this.root.querySelectorAll<HTMLElement>('[data-mode]').forEach(el => el.classList.toggle('keyboard-active', g.titleIndex === Number(el.dataset.mode)));
    const confirm = this.root.querySelector<HTMLButtonElement>('[data-action="confirm"]');
    const ready = g.p1Locked && (g.mode !== 'versus' && !g.online || g.p2Locked);
    const waiting = !ready && ((g.online === 'host' && g.p1Locked) || (g.online === 'client' && g.p2Locked));
    if (confirm) {
      confirm.textContent = ready ? 'Entering the arena…' : waiting ? 'Waiting for opponent…' : `${preferences.match==='story'?'Start story with':preferences.match==='stage'?'Survive with':'Practice with'} ${g.roster[selected]?.name ?? CHARACTERS[0].name}  →`;
      confirm.disabled = ready || (g.online === 'host' && g.p1Locked) || (g.online === 'client' && g.p2Locked);
    }
    const turn = this.root.querySelector('[data-turn]');
    if (turn) turn.textContent = ready ? 'FIGHTERS READY' : waiting ? 'LOCKED IN · WAITING FOR OPPONENT' : g.online === 'client' || (g.mode === 'versus' && g.p1Locked) ? 'PLAYER 02 · CHOOSE YOUR FIGHTER' : `02 / CHOOSE YOUR FIGHTER · ${this.modeLabel().toUpperCase()}`;
    const frame = Math.floor(now / (1000 / 30));
    if (frame === this.lastFrame) return;
    this.lastFrame = frame;
    const t = this.reduced.matches ? 0 : now / 1000;
    if (this.scene) this.drawScene(this.scene, selected, t);
  }

  private render() {
    const g = this.game;
    if (g.phase === 'adventure') { this.root.innerHTML = adventureMarkup(g.storyDifficulty); this.scene = null; return; }
    if (g.phase === 'setup') { this.root.innerHTML = this.setupMarkup(); this.scene = null; return; }
    if (g.phase === 'fight') {
      this.root.innerHTML = `<div class="fight-tools"><button data-action="roster" ${g.online === 'client' ? 'disabled' : ''} aria-label="Choose fighters">↔ <span>Fighters</span></button><button data-action="music" aria-label="Toggle music"><span data-music-label>Music on</span></button><button data-action="home" ${g.online ? 'disabled' : ''} aria-label="Return to main menu">⌂ <span>Menu</span></button></div>${g.isTest ? `<details class="test-tools" aria-label="Practice controls" ${isTouchDevice ? '' : 'open'}><summary>Practice tools</summary><div class="test-actions"><strong>CHARACTER TEST</strong><button data-action="test-bot" aria-pressed="${g.trainingBot}">Dummy: still</button><button data-action="test-reset">Reset</button><button data-action="roster">Change fighter</button></div><div class="test-items"><span>DROP ITEM</span>${isTouchDevice ? `<select data-test-item-select aria-label="Practice item">${(Object.keys(WEAPONS) as WeaponKind[]).map(kind=>`<option value="${kind}">${kind==='bat'?'Stick':kind[0].toUpperCase()+kind.slice(1)}</option>`).join('')}</select><button data-action="test-item-drop">Drop item</button>` : (Object.keys(WEAPONS) as WeaponKind[]).map(kind => `<button data-item="${kind}">${kind === 'bat' ? 'Stick' : kind[0].toUpperCase() + kind.slice(1)}</button>`).join('')}</div><small>HP / energy refill · Ultimate ready · Attack near an item to pick it up</small></details>` : ''}`;
      if (g.story) this.root.insertAdjacentHTML('beforeend', `<aside class="campaign-status"><span data-story-progress></span><div class="story-objective-wrap"><strong data-story-objective></strong></div><button data-action="story-next" data-story-go hidden>Continue →</button><button data-action="story-skip-walk" data-story-skip-walk hidden>Skip walk →</button></aside><details class="story-party-panel" hidden><summary data-story-party-label>Friends</summary><div data-story-party></div><div class="story-ally-orders" role="group" aria-label="Orders for your companions"><button data-ally-order="fight" title="Fight nearby enemies">Fight</button><button data-ally-order="follow" title="Come back and follow you">Come</button><button data-ally-order="stay" title="Hold this position and fight enemies within reach">Stay</button></div></details><details class="story-field-guide"><summary>Journey & build</summary><div class="story-relics" data-story-relics aria-label="Relics collected this run"></div><small class="guide-challenge" data-story-challenge></small><div data-story-guide></div></details>`);
      const fieldGuide=this.root.querySelector<HTMLDetailsElement>('.story-field-guide');
      if(fieldGuide)fieldGuide.addEventListener('toggle',()=>{g.storyReading=fieldGuide.open&&g.phase==='fight';g.clearControls();});
      const f=g.online==='client'?g.enemy:g.player;
      this.root.insertAdjacentHTML('beforeend',`<div class="battle-skills" aria-label="Your special moves">${Object.entries(f.def.kit).map(([cmd,m],i)=>`<div data-battle-skill="${cmd}"><strong>${m.name}</strong><small><span class="key-hint">GUARD ${i===1?'↑':'→'} ${i===2?'JUMP':'ATK'}</span><span class="pad-hint">${PAD_SPECIAL[i]}</span> <span>${m.mp} MP</span></small></div>`).join('')}</div><div class="battle-key-hint">${g.mode==='solo'?'<span class="key-hint">ARROWS move · A attack · S jump · D guard · Q blast · R ultimate</span><span class="pad-hint">STICK move · X attack · A jump · B guard · Y blast · RB ultimate</span>':'P1 WASD + F / G / H · P2 ARROWS + , / . / /'}</div><aside class="boss-warning" data-boss-warning hidden role="status"><strong></strong><span></span></aside>`);
      this.scene = null; return;
    }
    const select = g.phase === 'select';
    this.root.innerHTML = `
      <div class="menu-shell">
        <header class="topbar">
          <button class="brand" data-action="home" aria-label="Kessai home" ${g.online ? 'disabled' : ''}><span class="brand-mark">斬</span><span>KESSAI<small>THE SUNDERED COAST</small></span></button>
          <nav aria-label="Main navigation"><button data-action="home" class="${g.phase === 'title' ? 'active' : ''}" ${g.online ? 'disabled' : ''}>Play</button><button data-action="practice" ${g.online ? 'disabled' : ''}>Practice</button><button data-action="help" data-mode="4" class="${g.phase === 'help' ? 'active' : ''}" ${g.online ? 'disabled' : ''}>How to play</button></nav>
          <div class="utilities"><button data-action="settings" aria-label="Controls and sound settings">⚙︎</button><button data-action="music" aria-label="Toggle music"><span class="sound-bars">▂▆▃</span><span data-music-label>Music on</span></button><button data-action="fullscreen" aria-label="Toggle fullscreen">⛶</button>${desktopApp ? '<button data-action="quit">Quit</button>' : ''}</div>
        </header>
        ${g.phase === 'help' ? this.helpMarkup() : `
        <section class="hero ${select ? 'select-hero' : 'home-hero'}">
          <div class="scene-wrap"><canvas class="showcase" width="900" height="560" aria-label="Fighters on the Sundered Coast"></canvas><img class="featured-portrait" data-featured-portrait alt="" hidden><div class="scene-vignette"></div><div class="scene-location"><span class="live-dot"></span> ${g.phase==='title'||preferences.match==='story'?'HARBOR ROAD':preferences.arena.toUpperCase()} <span>THE SUNDERED COAST</span></div><div class="scene-caption">${select ? `<span data-role></span><strong data-scene-name></strong><span class="scene-count">01 <i>/</i> ${String(g.roster.length).padStart(2,'0')}</span>` : '<span>THE SUNDERED COAST</span><strong>A city worth fighting for.</strong>'}</div></div>
          <div class="hero-copy">
            ${select ? `<div class="selection-mode"><span>${this.modeLabel()}</span><button data-action="back-mode" ${g.online ? 'hidden' : ''}>← Mode settings</button></div>` : ''}
            <div class="eyebrow">${select ? '<span data-turn>02 / CHOOSE YOUR FIGHTER</span>' : '<span class="short-rule"></span> 01 / CHOOSE YOUR MODE'}</div>
            ${select ? `<h1 class="selected-name" data-name></h1><div class="fighter-title" data-title></div><p class="fighter-bio" data-bio></p><div class="stats" data-stats></div><div class="moves" data-moves></div><div class="select-actions"><button class="primary" data-action="confirm">Lock in fighter →</button>${g.online === 'client' ? '<button data-action="previous" aria-label="Previous fighter">←</button><button data-action="next" aria-label="Next fighter">→</button>' : ''}</div>${g.mode === 'solo' && !g.online ? preferences.match==='story' ? `<div class="story-selection-note"><strong>KADE’S JOURNEY · ACT 1</strong><span>Recruit friends to unlock them. Change leaders at camp. ${g.storyDifficulty==='journey'?'Journey lets you retry each encounter.':'Defeat ends this run; recruited fighters and records stay.'}</span></div>` : `<div class="story-selection-note"><strong>${this.modeLabel().toUpperCase()} · ${preferences.arena.toUpperCase()}</strong><span>${MATCH_HINT[preferences.match]}</span></div>` : ''}<p class="selection-hint">${isTouchDevice ? 'Tap a fighter below. Find your fighting style.' : g.mode === 'versus' ? 'P1: A / D + F to lock · P2: ← / → + comma to lock' : '<span class="key-hint">← → to choose · Enter to lock in</span><span class="pad-hint">Stick to choose · A to lock in · B to go back</span>'}${g.online || isTouchDevice ? '' : '<span class="key-hint"> · Esc to go back</span>'}</p>` : `
            <h1 class="game-title"><b class="arcade-wordmark">KESSAI</b><span>RISE. FIGHT. REPEAT.</span></h1>
            <p class="hero-description">A stolen bell. A city worth saving.<br>Write your legend on the Sundered Coast.</p>
            <div class="home-mode-grid" aria-label="Game modes">
              <button data-action="adventure" data-mode="0" class="home-mode story-mode"><span class="mode-kicker">THE MAIN JOURNEY</span><strong>Story mode</strong><small>Five acts. Your road. Your legend.</small><span class="mode-entry">Begin your journey <b>→</b></span></button>
              <button data-action="online" data-mode="1" class="home-mode online-mode"><span class="mode-kicker">FIGHT TOGETHER</span><strong>Online arena</strong><small>1v1 duels & 3v3 team battles.</small><span class="mode-entry">Choose your match <b>→</b></span></button>
            </div>
            <div class="start-hint"><span class="key-hint"><kbd>ENTER</kbd></span><span class="pad-hint"><kbd>A</kbd></span> for Story <span>·</span> Choose a mode, then your fighter.</div>`}
          </div>
        </section>
        ${select ? `        <section class="roster" aria-label="Fighter roster"><div class="section-label"><span>CHOOSE YOUR FIGHTER</span><span>${String(g.roster.length).padStart(2,'0')} FIGHTERS <i>/</i> ${g.roster.length * 3} SIGNATURE MOVES</span></div><div class="fighter-grid">${g.roster.map((d, i) => `<button class="fighter-card" data-fighter="${i}" style="--fighter:${d.fx.aura}" aria-label="Select ${d.name}"><img class="fighter-portrait" src="${portraitSource(rosterKey(d))}" alt="" width="256" height="256" draggable="false"><span class="card-copy"><small>${d.lore.title}</small><strong>${d.name}</strong><span>${fighterRole(d)}</span></span><span class="fighter-marker">${String(i + 1).padStart(2,'0')}</span><span class="card-arrow">↗︎</span></button>`).join('')}</div></section>` : `<section class="other-modes" aria-label="Other ways to play"><div><span class="eyebrow">OFF THE STORY PATH</span><p>A little practice. Or one more wave.</p></div><button data-action="survival" data-mode="2"><span class="other-mode-icon">∞</span><span><strong>Survival</strong><small>Hold the line against rising waves</small></span><b>→</b></button><button data-action="practice" data-mode="3"><span class="other-mode-icon">⚔</span><span><strong>Training</strong><small>Try fighters, moves, and items</small></span><b>→</b></button></section>`}`}
        <footer><span><span class="live-dot"></span> BUILT FOR THE FIGHT.</span><span>A tribute to the classics. A new story to tell. <a href="/audio/credits.html">Audio credits</a></span><span>BASE SPRITES BY LUIZMELO <i>·</i> CC0</span></footer>
      </div>`;
    if (g.phase === 'title') {
      const extras = this.root.querySelector('.other-modes');
      if (extras) this.root.querySelector('.hero-copy')?.append(extras);
    }
    this.scene = this.root.querySelector('.showcase');
  }

  private modeLabel() {
    if (this.game.online) return 'Online arena';
    return preferences.match === 'story' ? 'Story mode' : preferences.match === 'stage' ? 'Endless survival' : 'Character test';
  }

  private setupMarkup() {
    const endless = this.game.setupKind === 'stage';
    return `<section class="adventure-screen mode-setup"><button class="adventure-back" data-action="home">← Main menu</button><div class="eyebrow">${endless ? 'ENDLESS SURVIVAL' : 'PRACTICE'} · 01 / MODE SETTINGS</div><h1>${endless ? 'Hold the <em>line.</em>' : 'Find your <em>flow.</em>'}</h1><p class="adventure-lead">${endless ? 'Mixed enemy waves. Recurring bosses. Survive for as long as you can.' : 'A dedicated space to test every fighter, move, and item. Health and energy refill so you can keep experimenting.'}</p><div class="mode-setup-panel"><div><span class="eyebrow">${endless ? 'SURVIVAL RULES' : 'CHARACTER TEST'}</span><h2>${endless ? 'One more wave.' : 'Make it feel natural.'}</h2><p>${endless ? 'The pressure rises with every wave. Choose the challenge and arena, then pick your fighter.' : 'Start with a still dummy. Turn on the sparring bot, drop any item, or reset the arena whenever you like.'}</p><div class="practice-facts">${endless ? '<span>Infinite waves</span><span>Boss encounters</span><span>Score chase</span>' : '<span>Every fighter available</span><span>Every item</span><span>Ultimate ready</span>'}</div></div><div class="mode-settings"><span class="setup-label">${endless ? 'ENEMY DIFFICULTY' : 'SPARRING BOT DIFFICULTY'}</span>${difficultyPicker()}<span class="setup-label">ARENA</span>${arenaPicker(true)}<button class="primary" data-action="${endless ? 'endless' : 'test'}">Choose your fighter →</button><small>Mode → Fighter → ${endless ? 'Survive' : 'Practice'}</small></div></div></section>`;
  }

  private updateStory() {
    const g = this.game, card = g.storyCard;
    if (card !== this.shownStoryCard) {
      this.storyEl?.remove(); this.storyEl = null; this.shownStoryCard = card;
      if (card) {
        const el = document.createElement('section'); el.className = 'story-overlay';
        el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', card.title);
        const run=g.story!,report=card.report;
        const reportMarkup=report?`<div class="story-clear-report"><b class="story-grade">${report.grade}</b><div><strong>+${report.score} score</strong><span>${report.seconds}s · ${report.taken} HP lost · ${report.challenge?'Bonus completed · +1 reroll':'Bonus missed'}</span></div></div>`:'';
        const bossUnlock=card.unlock?`<div class="story-recruit"><img src="${portraitSource(`enemy-${card.unlock}`)}" alt="" width="48" height="48"><span><strong>${STORY_ENEMIES[card.unlock].name} joins the roster</strong><small>Permanently available in Story and Survival.</small></span></div>`:'';
        const heroUnlocks=(card.unlockHeroes??[]).map(id=>{const hero=CHARACTERS.find(c=>c.id===id);return hero?`<div class="story-recruit"><img src="${portraitSource(id)}" alt="" width="48" height="48"><span><strong>${hero.name} unlocked</strong><small>Choose them at camp · Available in Story and Survival.</small></span></div>`:'';}).join('');
        const unlock=bossUnlock+heroUnlocks;
        let campLeader=rosterKey(g.player.def);
        let choices='';
        if(card.kind==='reward')choices=`${reportMarkup}${unlock}<div class="relic-choices ${card.rewards!.length===4?'four-choices':''}">${card.rewards!.map(id=>`<button data-relic="${id}"><span aria-hidden="true">${RELICS[id].icon}</span><em>${RELICS[id].family}${RELICS[id].cap<99?` · ${run.relics.filter(r=>r===id).length} / ${RELICS[id].cap}`:''}</em><strong>${RELICS[id].name}</strong><small>${RELICS[id].detail}</small></button>`).join('')}</div><button class="story-reroll" data-story-reroll ${run.rerolls<=0||eligibleRelics(g.player.hp/g.player.maxHp,g.player.ultimateCharge,run.relics).length<=card.rewards!.length?'disabled':''}>Reroll choices · ${run.rerolls} left ↻</button>`;
        else if(card.kind==='route')choices=`<div class="story-decision-choices">${CAMPAIGN[run.chapter].routes.map((r,i)=>`<button data-story-route="${i===0?'refuge':'challenge'}"><span>${i===0?'✚ RESCUE & RECOVER':'✦ CHALLENGE & REWARD'}</span><strong>${r.name}</strong><small>${r.detail}</small></button>`).join('')}</div>`;
        else if(card.kind==='camp')choices=`<fieldset class="camp-leaders"><legend>Who leads the next stretch?</legend><div role="radiogroup" aria-label="Party leader">${g.storyLeaders.map(hero=>`<button type="button" role="radio" aria-checked="${hero.id===campLeader}" data-camp-leader="${hero.id}"><img src="${portraitSource(hero.id)}" alt="" width="40" height="40"><span><strong>${hero.name}</strong><small>${hero.hp>0?`${Math.ceil(hero.hp)} / ${Math.ceil(hero.maxHp)} HP`:'Fallen · rests here'}</small></span></button>`).join('')}</div></fieldset><p class="camp-commit-note">Choose preparation to rest and depart with <strong data-camp-leader-name>${g.player.def.name}</strong>.</p><div class="relic-choices camp-preparations">${Object.entries(CAMP_CHOICES).map(([id,c])=>`<button data-story-camp="${id}" ${id==='train'&&run.relics.filter(r=>r==='edge').length>=RELICS.edge.cap?'disabled':''}><span aria-hidden="true">${c.icon}</span><strong>${c.name}</strong><small>${c.detail}</small></button>`).join('')}</div>`;
        el.innerHTML=`<article class="story-card ${['reward','route','camp','finale-report'].includes(card.kind)?'reward-card':''} ${card.kind==='camp'?'camp-card':''}"><span class="eyebrow">${card.eyebrow}</span><h2>${card.title}</h2><p>${card.kind==='camp'?'Choose a leader and preparation. Everyone rests once before departing.':card.text}</p>${choices}<small class="story-save-note">${g.storySaved?'Journey saved. Leaving during a fight retries its entrance.':'Saving is unavailable in this browser. Keep this page open to finish your run.'}</small></article>`;
        el.style.setProperty('--story-accent', CAMPAIGN[run.chapter].tint);
        {
          el.classList.add('story-choice-scene');
          const progress = document.createElement('div'); progress.className = 'story-act-track'; progress.setAttribute('aria-label', `Act ${run.chapter+1} of ${CAMPAIGN.length}`);
          progress.innerHTML = CAMPAIGN.map((chapter,i)=>`<span class="${i===run.chapter?'current':i<run.chapter?'complete':''}"><b>${i<run.chapter?'✓':i+1}</b><small>${chapter.location}</small></span>`).join('');
          el.querySelector('.story-card')!.prepend(progress);
        }
        el.querySelectorAll<HTMLButtonElement>('[data-relic]').forEach(b=>b.onclick=()=>g.chooseStoryReward(b.dataset.relic as RelicId));
        el.querySelectorAll<HTMLButtonElement>('[data-story-route]').forEach(b=>b.onclick=()=>g.chooseStoryRoute(b.dataset.storyRoute as RouteId));
        el.querySelectorAll<HTMLButtonElement>('[data-camp-leader]').forEach(b=>b.onclick=()=>{
          campLeader=b.dataset.campLeader!;
          el.querySelectorAll<HTMLButtonElement>('[data-camp-leader]').forEach(option=>option.setAttribute('aria-checked',String(option.dataset.campLeader===campLeader)));
          const name=el.querySelector('[data-camp-leader-name]');if(name)name.textContent=g.storyLeaders.find(hero=>hero.id===campLeader)?.name??g.player.def.name;
          audio.play('ui_move');
        });
        el.querySelectorAll<HTMLButtonElement>('[data-story-camp]').forEach(b=>b.onclick=()=>g.chooseStoryCamp(b.dataset.storyCamp as CampId,campLeader));
        const reroll=el.querySelector<HTMLButtonElement>('[data-story-reroll]');if(reroll)reroll.onclick=()=>g.rerollStoryReward();
        const next=el.querySelector<HTMLButtonElement>('[data-story-continue]');if(next)next.onclick=()=>{g.advanceStory();audio.play('ui_confirm');};
        el.addEventListener('keydown',event=>{
          const leader=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-camp-leader]');
          if(leader&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
            event.preventDefault();const options=Array.from(el.querySelectorAll<HTMLButtonElement>('[data-camp-leader]'));
            const direction=event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1;
            const next=options[(options.indexOf(leader)+direction+options.length)%options.length];next.focus();next.click();return;
          }
          if(event.key!=='Tab')return;
          const buttons=Array.from(el.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
          const first=buttons[0],last=buttons[buttons.length-1];
          if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
          else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
        });
        document.body.append(el); this.storyEl = el; (el.querySelector<HTMLButtonElement>('[data-story-next]') ?? el.querySelector<HTMLButtonElement>('button:not(:disabled)'))?.focus({preventScroll:true});
      }
    }
    const s = g.phase === 'fight' ? g.story : null;
    if (!s) return;
    const progress = this.root.querySelector('[data-story-progress]');
    if (progress) progress.textContent = s.phase==='opening'?'HARBOR ROAD · BEFORE THE SILENCE':s.phase==='epilogue'?'HARBOR ROAD · DAWN':`ACT ${s.chapter+1} · AREA ${s.encounter+1} / ${CAMPAIGN[s.chapter].encounters.length} · ${STORY_DIFFICULTIES[s.difficulty].name.toUpperCase()}`;
    const objective = this.root.querySelector('[data-story-objective]'); if (objective) objective.textContent = g.storyObjective;
    const challenge=this.root.querySelector('[data-story-challenge]');if(challenge)challenge.textContent=g.storyChallenge;
    const guide=this.root.querySelector<HTMLElement>('[data-story-guide]');
    const party=g.storyParty;
    const partyPanel=this.root.querySelector<HTMLDetailsElement>('.story-party-panel');if(partyPanel)partyPanel.hidden=!party.length||g.storyPeaceful;
    const partyLabel=this.root.querySelector('[data-story-party-label]');if(partyLabel)partyLabel.textContent=`Friends · ${party.filter(a=>a.hp>0).length}/${party.length} standing`;
    const partyList=this.root.querySelector<HTMLElement>('[data-story-party]'),partyKey=party.map(a=>`${a.id}:${Math.ceil(a.hp)}`).join(',');
    if(partyList&&partyList.dataset.key!==partyKey){partyList.dataset.key=partyKey;partyList.innerHTML=party.map(a=>`<div class="story-ally ${a.hp>0?'':'fallen'}"><img src="${portraitSource(a.fighter)}" alt="" width="26" height="26"><span><strong>${a.name}</strong><small>${a.hp>0?`${Math.ceil(a.hp)} / ${a.maxHp} HP`:'Fallen · returns at camp'}</small></span><meter min="0" max="${a.maxHp}" value="${Math.max(0,a.hp)}" aria-label="${a.name} health"></meter></div>`).join('');}
    this.root.querySelectorAll('[data-ally-order]').forEach(b=>b.setAttribute('aria-pressed',String((b as HTMLElement).dataset.allyOrder===s.allyOrder)));
    const guideKey=`${s.chapter}:${s.encounter}:${s.relics.join(',')}:${s.routes.join(',')}:${s.score}:${s.revived}:${partyKey}`;
    if(guide&&guide.dataset.key!==guideKey){
      guide.dataset.key=guideKey;
      const e=storyEncounter(s.chapter,s.encounter,s.routes[s.chapter]);
      // Four short lines: the fight, how to win it, who is with you, what you carry. No scrolling, little reading.
      const owned=(Object.keys(RELICS) as RelicId[]).filter(id=>s.relics.includes(id));
      guide.innerHTML=`<strong>${e.name} · ${RULES[e.rule].name}</strong><p>${g.storyTip}</p><p><b>Friends</b> ${party.length?party.map(a=>`${a.name} ${a.hp>0?`${Math.ceil(a.hp)} HP`:'down'}`).join(' · '):'Cut a captive free to recruit them.'}</p><p><b>Relics</b> ${owned.map(id=>`${RELICS[id].icon} ${RELICS[id].name}${s.relics.filter(r=>r===id).length>1?` ×${s.relics.filter(r=>r===id).length}`:''}`).join(' · ')||'None yet'}</p><small>${s.score} score · ${s.difficulty==='journey'?'Retry on defeat':'Defeat ends the run'}</small>`;
    }
    const relics=this.root.querySelector<HTMLElement>('[data-story-relics]');
    if(relics&&relics.dataset.ids!==s.relics.join(',')){
      relics.dataset.ids=s.relics.join(',');
      relics.innerHTML=s.relics.map(id=>`<span title="${RELICS[id].name}: ${RELICS[id].detail}" aria-label="${RELICS[id].name}: ${RELICS[id].detail}">${RELICS[id].icon}</span>`).join('');
    }
    const go = this.root.querySelector<HTMLElement>('[data-story-go]'); if (go) go.hidden = s.gateX === null;
    const skip=this.root.querySelector<HTMLButtonElement>('[data-story-skip-walk]');if(skip){skip.hidden=!g.storyPeaceful||!!s.card;skip.textContent=s.phase==='epilogue'?'Skip homecoming →':'Skip walk →';}
  }

  /** The LF2-style result table over the arena when a brawl or a stage run ends. */
  private showResults(r: BattleResult | null) {
    this.shownResult = r;
    this.resultEl?.remove(); this.resultEl = null;
    if (!r) return;
    const el = document.createElement('section');
    el.id = 'battle-results';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${r.title}. Battle results`);
    el.innerHTML = resultsMarkup(r);
    el.addEventListener('click', (event) => {
      const b = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-result]');
      if (!b) return;
      audio.play('ui_confirm');
      if (b.dataset.result === 'retry') this.game.retryStoryEncounter();
      else if (b.dataset.result === 'again') this.game.restartBattle();
      else if (b.dataset.result === 'fighters') this.game.openSelect();
      else this.game.openTitle();
    });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); if(r.retryable)this.game.openTitle();else this.game.openSelect(); } });
    document.body.append(el);
    this.resultEl = el;
    audio.play(r.outcome === 'lose' ? 'ui_move' : 'ui_lock');
    el.querySelector<HTMLButtonElement>('.primary')?.focus();
  }

  private helpMarkup() {
    const versus = this.game.mode === 'versus';
    if (isTouchDevice) return `<section class="help-screen"><div class="eyebrow">TOUCH CONTROLS</div><h1>Made for your <span>thumbs.</span></h1><div class="help-grid"><article><span>01 / MOVE</span><h2>Slide. Sprint. Dodge.</h2><p>Drag the thumbstick to move in any direction. Push to the outside ring to run; tap Guard while running to roll. Hold up or down in a jump to drift across lanes.</p></article><article><span>02 / FIGHT</span><h2>Keep it flowing.</h2><p>Hold Attack for the 4-hit chain: the last hit launches. Tap Jump as it lands to chase them up, then Attack up to three times in the air; the third spikes them into a bounce. Tap Jump again mid-air to dash. Any hit that lands can cancel into a skill. Walk or run into a dizzy opponent to grab: Attack strikes, Jump throws toward the stick. Knocked flying? Tap Jump to land on your feet.</p></article><article><span>03 / DEFEND</span><h2>Read their next move.</h2><p>Tap Guard just before a hit lands: it blocks from the front for a moment, and every hit it stops keeps it up. Keep moving to avoid unblockable sweeps. Hit an incoming shot to send it back. Caught or frozen? Tap buttons to break free.</p></article><article><span>04 / SPECIALS</span><h2>One tap. Full power.</h2><p>Tap a skill above the attack buttons, even mid-jump or right after a punch. Energy refills slowly, faster when you are hurt. Hold Attack during Storm Darts or Cyclone to keep them going; after a shot, tap Attack to fire again.</p></article><article><span>05 / ITEMS</span><h2>Grab what the tide brings.</h2><p>Tap Attack on an item to pick it up. Weapons swing; run or jump and tap Attack to throw them. Stones and crates are carried, then thrown. Milk heals, beer restores energy.</p></article></div><button class="primary" data-action="home">Ready to fight →</button><p>Training lets you try every fighter. Story begins with Kade; rescue friends to unlock them and change leaders at camp. Journey retries the current encounter after defeat. Veteran and Tempest begin again at Act 1. Endless survival is a separate mode. Online matchmaking is available from the main menu. Swap control sides, enlarge buttons, and adjust sound in Settings.</p></section>`;
    return `<section class="help-screen"><div class="eyebrow">THE BASICS</div><h1>Every legend<br>starts with a <span>first hit.</span></h1><p>Control your lane. Read your opponent. Make your opening count.</p><div class="help-grid"><article><span>01 / MOVEMENT</span><h2>Find your footing.</h2><p>${versus ? 'P1 uses W A S D. P2 uses the arrow keys.' : '<span class="key-hint">Use the arrow keys to move.</span><span class="pad-hint">Use the left stick to move; push it all the way to run.</span>'} Up and down change your depth lane. Double-tap left or right to run; guard while running to roll. Hold up or down in a jump to drift across lanes.</p></article><article><span>02 / COMBAT</span><h2>Make it connect.</h2><p>${versus ? 'P1: F attack, G jump, H guard. P2: comma attack, period jump, slash guard.' : '<span class="key-hint"><kbd>A</kbd> attacks. <kbd>S</kbd> jumps. Tap <kbd>D</kbd> just before a hit to guard.</span><span class="pad-hint"><kbd>X</kbd> attacks. <kbd>A</kbd> jumps. Tap <kbd>B</kbd> just before a hit to guard. <kbd>START</kbd> pauses.</span>'} Keep tapping attack for the 4-hit chain: the last hit launches. Jump as it lands to follow, attack up to three times in the air (the third spikes), and jump again mid-air to dash. Any hit that lands can cancel into a skill. Walk into a dizzy opponent to grab: attack strikes, jump throws (hold a direction to aim). Knocked flying? Jump to land on your feet.</p></article><article><span>03 / SPECIALS</span><h2>Unleash your blade.</h2><p><span class="key-hint">Tap guard, a direction, then attack or jump in quick succession.</span><span class="pad-hint"><kbd>LB</kbd>, <kbd>LT</kbd> and <kbd>RT</kbd> fire your three specials. <kbd>RB</kbd> is your ultimate.</span> They also work mid-jump or out of a punch. Energy regenerates slowly, faster when you are hurt. Hold attack during Storm Darts or Cyclone to keep them going; after a shot, attack again to fire more.</p></article><article><span>04 / THE ARENA</span><h2>Leave one standing.</h2><p>Guard is a quick timed block that faces forward; sweeps break through. Part of the damage you take heals back (the dark-red bar). Empty your opponent’s health to win. Win untouched for a perfect. Character test gives you a practice dummy, optional sparring bot and unlimited energy. Story has five acts and 20 encounters: choose a route in each act, clear enemies, pick a relic, and follow GO. Optional challenges earn score and rerolls; camp choices help you recover. You can continue a saved run from the journey menu. Journey retries the current encounter after defeat; Veteran and Tempest restart the run. Rescue friends to unlock heroes and switch leaders at camp. Defeating a boss unlocks them for future runs. Endless keeps sending waves until you fall. Online arena has matchmaking.</p></article><article><span>05 / ITEMS</span><h2>Grab what the tide brings.</h2><p>Attack on an item picks it up. Weapons swing; attack while running or jumping to throw. Stones and crates are carried and thrown. Milk heals, beer restores energy. Hit a shot with an attack to send it back.</p></article></div><button class="primary" data-action="home">Ready to fight →</button><span class="selection-hint"><span class="key-hint">Esc to return</span><span class="pad-hint">B to return</span></span></section>`;
  }

  private updateDetails(index: number) {
    const d = this.game.roster[index] ?? CHARACTERS[0];
    const portrait = this.root.querySelector<HTMLImageElement>('[data-featured-portrait]');
    if (portrait) { portrait.src = portraitSource(rosterKey(d)); portrait.alt = `${d.name}, ${d.lore.title}`; portrait.hidden = this.game.phase !== 'select'; }
    this.root.style.setProperty('--accent', d.fx.aura);
    const text = (selector: string, value: string) => { const el = this.root.querySelector(selector); if (el) el.textContent = value; };
    text('[data-name]', d.name); text('[data-title]', d.lore.title); text('[data-bio]', d.spriteId?.startsWith('enemy-') ? d.lore.bio : d.lore.bio.split('. ')[0] + '.');
    text('[data-scene-name]', d.name); text('[data-role]', fighterRole(d));
    const count = this.root.querySelector('.scene-count'); if (count) count.innerHTML = `0${index + 1} <i>/</i> ${String(this.game.roster.length).padStart(2,'0')}`;
    const stats = this.root.querySelector('[data-stats]');
    if (stats) stats.innerHTML = Object.entries(d.stats).map(([name, value]) => `<div role="img" aria-label="${name}: ${value} of 5"><span>${name}</span><div>${Array.from({ length: 5 }, (_, i) => `<i class="${i < value ? 'filled' : ''}"></i>`).join('')}</div></div>`).join('');
    const moves = this.root.querySelector('[data-moves]');
    if (moves) moves.innerHTML = Object.values(d.kit).map((m, i) => `<div><span>${m.name}</span><span><span class="key-hint"><kbd>GUARD</kbd> <kbd>${i === 1 ? '↑' : '→'}</kbd> <kbd>${i === 2 ? 'JUMP' : 'ATK'}</kbd></span><span class="pad-hint"><kbd>${PAD_SPECIAL[i]}</kbd></span><small>${m.mp} MP</small></span></div>`).join('');
  }

  private sprite(ctx: CanvasRenderingContext2D, def: CharacterDef, t: number, x: number, y: number, scale: number, showcase = false) {
    // Use the authored frame origin, not each frame's changing bounding box: feet stay planted.
    const attack = showcase && t % 9 > 6.8 && t % 9 < 7.7;
    const spr = getExternalSprite(rosterKey(def), attack ? 'punch1' : 'idle');
    if (!spr) return;
    const index = attack ? Math.min(spr.frames.length - 1, Math.floor((t % 9 - 6.8) * spr.frames.length / .9)) : Math.floor(t * 60 / spr.clip.tpf) % spr.frames.length;
    const box = spr.boxes[index], origin = spr.origins[index];
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(spr.frames[index], box.x, box.y, box.w, box.h, Math.round(x + (box.x - origin.x) * scale), Math.round(y + (box.y - origin.y) * scale), box.w * scale, box.h * scale);
    ctx.restore();
  }

  private drawScene(canvas: HTMLCanvasElement, index: number, t: number) {
    const c = canvas.getContext('2d')!, w = 900, h = 560;
    const d = this.game.roster[index] ?? CHARACTERS[0];
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#061225'; c.fillRect(0, 0, w, h);
    const arena = arenaCanvas(this.game.phase === 'title' || preferences.match === 'story' ? 'harbor' : preferences.arena);
    if (arena) {
      const crop = arena.height * w / h;
      c.drawImage(arena, (arena.width - crop) * .5, 0, crop, arena.height, 0, 0, w, h);
    }
    // The same authored sprites and arena as combat, at integer scale.
    c.fillStyle = '#04101c99'; c.fillRect(270, 468, 155, 8); c.fillRect(580, 468, 155, 8);
    this.sprite(c, d, t, 350, 473, 3, true);
    if (this.game.phase === 'title') {
      c.save(); c.translate(660, 0); c.scale(-1, 1);
      this.sprite(c, CHARACTERS[(index + 1) % CHARACTERS.length], t + 3, 0, 473, 3, true);
      c.restore();
    }

  }
}

