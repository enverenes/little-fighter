import { drawJourneyDawn } from './journey-art';
import { createStoryObjective, objectiveTargets, hitStoryObjective, updateStoryObjective, storyObjectiveComplete, storyObjectiveStatus, takeObjectiveWaves, storySteamHits, splitObjectiveWaves, applyStoryRouteConsequences, type StoryObjectiveRuntime } from './story-objectives';
import { PILOT_LAMP, BOAT_SLIP, LAMP_REACH, guideSkiff } from './homecoming';
import { drawPilotBoat, drawStoryObjectiveGround, drawStoryObjectiveProp, drawStoryObjectiveScenery, drawStoryBell, drawHarborResidents } from './story-objective-art';
import { CameraImpulse, PositionInterpolation } from './render-timing';
import { HITSTOP, HIT_INDEX as K, classifyHit, type HitKind } from './combat-feedback';
import { drawShards, drawShock, drawFocusLines, invertFrame, reducedMotion, drawSlash, drawImpactRing, drawSpeedLines, type SlashKind } from './impact-fx';
/** Story companions back you up; they don't clear areas for you. A bigger party splits the damage
 *  (1.5 friends' worth at most), so five friends don't carry the late acts. Bot-playtested 2026-11-06. */
const ALLY_AI = 'normal' as const;
const ALLY_DAMAGE = 0.7;
const ALLY_PARTY_SHARE = 1.5;
import { PixelLayer, INK, TEXEL } from './pixel-fx';
import { pixelText } from './pixel-font';
export type { HitKind } from './combat-feedback';
import {drawPressurePart} from './sevrin-skill-art';
import {isPressure,pressureShape} from './sevrin-skills';
import { ultimateId, BOSS_SIGNATURES } from './boss-ultimates';
import {drawReflection} from './render';
import { BELL_WINDOW, bellMove } from './bell';
import { bellScene } from './bell-scenes';
import { CAMPAIGN, specialStoryCard, unlockStoryHero, STORY_DIFFICULTIES, actScale, RULES, encounterQueue, storyEncounter, createStoryRun, chapterCard, encounterCard, routeCard, campCard, rewardCard, transitionCard, encounterReport, recordStoryResult, discoverStoryRelic, eligibleRelics, readStorySave, saveStoryCheckpoint, unlockStoryBoss, RELICS, type RelicId, type BossUnlock, type StoryRun, type StoryCard, type StoryDifficulty, type RouteId, type CampId } from './campaign';
import { readActiveStory, captureStoryCheckpoint, persistStoryCheckpoint, validateStoryCheckpoint, clearActiveStory, type StoryCheckpoint } from './story-checkpoint';
import { rescueFor, rescueDef, allyDef, companionFromFighter, uniqueAllies, rescuedAlly, allyFighter, rememberAlly, restAllies, followAlly, type StoryCaptive, type AllyOrder } from './story-allies';
import { drawBossTell } from './enemy-effects';
import { drawCampaignScenery } from './campaign-art';
import { drawCaptive } from './story-ally-art';
import { STORY_ENEMIES, STORY_BEATS, storyEnemyDef } from './story-enemies';
import { drawUltimate, drawPrison } from './ultimate-art';
import { motionTrail, trailOpacity } from './motion-trails';
import { resolveUltimates, ultimateCenter, ultimateRelease, LEVIATHAN_CRASH } from './ultimates';
import { resolveGrabs } from './grab';
import { resolveSkills, makeClones, tickClones, type Hazard } from './skills';
import { drawHazardFloor, drawGeyserColumn, drawCyclone } from './skill-art';
import type { FighterSnap } from './net';
import { ULTIMATES } from './characters';
import { makeProjectile, advanceProjectiles, interactProjectiles, shotHit } from './projectiles';
import { WEAPONS, pickDrop, findPickup, PICKUP_CONTACT } from './weapons';
import { preferences, savePreferences, type MatchKind, type ArenaId } from './preferences';
import {
  brawlSlots, wraithDef, bossDef, emptyStats, pickTarget, endlessWave, waveHealthScale, STAGE_MAX_ON_SCREEN, WRAITH_LEVEL, GANG_HP, MATCH_LABEL,
  YOU_COLOR, TEAM_COLORS, type Role, type FighterStats, type BattleResult, type WaveSpawn,
} from './brawl';
import { Matchmaking } from './matchmaking';
import type { MatchState } from './match-protocol';
import { meleeOverlaps, contactOrigin, finisherInReach } from './combat';
import { touchInput, mergeIntent } from './touch-input';
import {
  Fighter, WORLD_W, Z_MIN, Z_MAX, JUMPSQUAT_TICKS, MOVE_STATES, AIR_CHAIN_MAX,
  type WeaponKind, type HitParams, type AttackSpec, type FighterState,
} from './fighter';
import {
  Input, EMPTY_INTENT, SOLO_KEYS, VS_P1_KEYS, VS_P2_KEYS, type Intent,
} from './input';
import { CHARACTERS, HERO_IDS, WORLD, type Command } from './characters';
import {playableRoster,rosterKey,fighterDef} from './roster';
import {applyRelic, applyRelicModifiers, relicStacks, storyHitDamage, storyGuardReward, storyKillReward, reviveStoryFighter} from './relics';
import { Brain } from './ai';
import { SHEET_TRAIL_WEAPONS, drawBackground, drawFighter, drawProjectile, drawWeapon, beginRenderFrame, lookFor, VIEW_SCALE } from './render';
import { getExternalSprite, portraitSource } from './sprites';
import { audio, type VoiceSlot } from './audio';
import { music } from './music';
import { Net, type Snapshot } from './net';

export interface Projectile {
  x: number;
  z: number;
  y: number;
  vx: number;
  owner: Fighter;
  life: number;
  damage: number;
  radius: number;
  core: string;
  glow: string;
  shape: 'orb' | 'slash';
  vy?: number;                      // air shots dip to body height; homing shots climb and dive
  vz?: number;                      // homing shots cross the depth lanes
  caster?: string;                  // whose art it keeps after a reflection
  effect?: 'burn' | 'freeze';
  reflected?: boolean;
  kind?: 'orb' | 'dart' | 'falcon' | 'harpoon';
  phase?: 'out' | 'reel' | 'back';  // harpoon: flying out, hauling a hooked rival, coming back on the line
  range?: number;                   // harpoon: length of the line
  x0?: number;                      // harpoon: where it left the hand
  knockdown?: boolean;              // darts and freezing shots stagger instead
  homing?: boolean;
  passes?: number;                  // homing: strikes left
  cooldown?: number;                // homing: ticks flying straight on after a strike
  speed?: number;
}

export interface WeaponEnt {
  kind: WeaponKind;
  x: number;
  z: number;
  y: number;
  vx: number;
  vy: number;
  state: 'ground' | 'flying';
  thrower: Fighter | null;
  spin: number;
  hp: number;    // durability left
  uses: number;  // drinks: share still in the bottle
}

interface Spark {
  x: number;
  z: number;
  y: number;
  life: number;
  color?: string;
  kind?: 'ring' | 'line' | 'star' | 'shards' | 'shock' | 'impact' | 'speed';
  max?: number;
  r?: number; dir?: number; len?: number; size?: number; core?: string; n?: number; seed?: number;
  upright?: boolean; dx?: number; dy?: number;
}

/** Which slash arc a strike draws (none for skills: they carry their own art). */
function slashFor(f: Fighter): SlashKind | null {
  switch (f.state) {
    case 'punch1': return f.chainStep === 2 ? 'heavy' : 'jab';
    case 'punch2': return 'cross';
    case 'finisher': return f.launching ? 'launch' : 'heavy';
    case 'jumpatk': return f.airChain >= AIR_CHAIN_MAX ? 'spike' : 'air';
    case 'runatk': case 'swing': return 'lunge';
    default: return null;
  }
}

// Impact classes. Hitstop is symmetric (attacker and victim freeze the same), except
// interim multi-hit slashes where the attacker keeps its rhythm (3).
// A melee contact captured before anything mutates, so two attacks landing on the same
// tick both connect (a true trade)
interface MeleeHit {
  attacker: Fighter; target: Fighter; spec: AttackSpec; dmg: number; fromX: number; launch?: number;
  facing: 1 | -1; state: FighterState; tip: number; knockVx?: number;
}

interface Particle {
  x: number; z: number; y: number; vx: number; vy: number; vz: number;
  life: number; max: number; size: number; color: string;
}

interface Ghost { f: Fighter; owner: Fighter; life: number; max: number; alpha: number }

export type Mode = 'solo' | 'versus';

// World is 960x540 units drawn onto an 800x450 canvas (or a 2x backing store on sharp screens); at
// VIEW_SCALE a 64px sprite lands on exactly 64 canvas pixels, and the camera zoom magnifies all of it.
const CAM_MARGIN = 150;   // world units kept between the outermost framed fighter and the screen edge
const CAM_REACH = 620;    // brawls frame the fighters within this distance of you
const FLOOR_BOTTOM = 500; // world y at the bottom of the screen when nobody is in the air
const BOTTLE_DAMAGE = 14;
const RESET_DELAY = 150;
const WEAPON_SPAWN_INTERVAL = 540;
const GRAVITY = 0.55;

export class Game {
  private ctx: CanvasRenderingContext2D;
  private input1: Input;
  private input2: Input;
  mode: Mode = 'solo';
  mobile = false;
  /** The bootstrap holds local simulation until the finished artwork is decoded. */
  assetsReady = true;
  paused = false;
  pauseReason: 'manual' | 'background' | 'rotate' | 'coach' = 'manual';
  player: Fighter;
  enemy: Fighter;
  fighters: Fighter[] = [];   // every main fighter in a local fight (player and enemy first)
  private brain: Brain;
  projectiles: Projectile[] = [];
  weapons: WeaponEnt[] = [];
  clones: Fighter[] = [];     // Tide Mirror reflections (copy their owner's moves)
  hazards: Hazard[] = [];     // burning floor, frost geysers
  // Local battles: a duel, LF2-style brawls (2v2, 1v3, free-for-all, 3v3) or the stage mode's waves
  matchKind: MatchKind = 'duel';
  trainingBot = false;
  story: StoryRun | null = null;
  get roster(){return playableRoster(!this.online,preferences.match==='test',this.mode==='solo'&&(preferences.match==='story'||preferences.match==='stage'));}
  private storyStart = 0;
  storyDifficulty: StoryDifficulty = 'journey';
  private pendingStory: StoryCheckpoint | null = null;
  storySaved = true;
  private storyEntrance:StoryCheckpoint|null=null;
  private storyFinalized=false;
  private objective:StoryObjectiveRuntime|null=null;
  private objectiveWaves:WaveSpawn[][]=[];
  private objectiveProxies=new Map<string,Fighter>();
  private objectiveStrikes=new WeakMap<Fighter,{state:FighterState;t:number;token:object}>();
  private pendingRecruitScenes:string[]=[];
  private boatX = PILOT_LAMP.x - 40;
  private storyBubble: { line: string; until: number } | null = null;
  private bellTarget:Fighter|null=null;
  get storyLeaders(){return [{id:rosterKey(this.player.def),name:this.player.def.name,hp:this.player.hp,maxHp:this.player.maxHp},...this.storyParty.map(a=>({id:a.fighter,name:a.name,hp:a.hp,maxHp:a.maxHp}))];}
  get storyPeaceful(){return !!this.story&&this.story.phase!=='campaign';}
  storyReading = false;
  private captives:StoryCaptive[]=[];
  private companions=new Map<Fighter,string>();
  private allyAnchors=new Map<Fighter,{x:number;z:number}>();
  get storyParty(){
    return this.story?.allies.map(a=>{
      const f=[...this.companions].find(([,id])=>id===a.id)?.[0],d=allyDef(a);
      return {id:a.id,name:d.name,fighter:rosterKey(d),hp:f?.hp??a.hp,maxHp:d.maxHp};
    })??[];
  }
  get storyRescue():string {
    const s=this.story;if(!s)return '';
    const r=rescueFor(s.chapter,s.encounter);
    return r&&r.fighter!==rosterKey(this.player.def)&&!s.allies.some(a=>a.fighter===r.fighter)?`Attack the ropes twice to free ${rescueDef(r.id).name}. They will fight alongside you.`:'';
  }
  get storyCard(): StoryCard | null {
    const card = this.story?.card;
    if (this.phase !== 'fight' || this.online || !card) return null;
    if (['reward', 'route', 'camp'].includes(card.kind)) return card;
    // The theft leads directly into the first fight. Keep its momentum.
    if (card.kind === 'intro' && this.story!.chapter === 0) return null;
    return bellScene(card, this.story!) ? card : null;
  }

  // A saved encounter can open on an old dialogue card. Resolve it before
  // the next simulation step, keeping the current stick and button inputs.
  private settleStoryNarration() {
    while (this.story?.card && !this.storyCard && !this.results && this.player.alive && this.stage && !this.online) {
      const card = this.story.card;
      if (card.kind === 'recruitment') this.storyBubble = {line:'I’ve got your back!',until:this.tick+120};
      if (card.kind === 'epilogue-talk' && card.scene === 'moored') this.storyBubble = {line:'Two strokes this time, Kade.',until:this.tick+180};
      this.advanceStory(false);
      if (this.story?.card === card) break;
    }
  }

  get storyObjective(): string {
    const s=this.story;if(!s)return '';
    if(s.phase==='opening')return 'Walk to the bell · Strike it with Attack';
    if (s.phase === 'epilogue' && s.sceneStep === 'pilot') return 'Find the west lamp rack · Attack to lift the pilot light';
    if (s.phase === 'epilogue' && s.sceneStep === 'guide') {
      if (this.player.x - this.boatX > LAMP_REACH) return 'The boat lost your light · Walk left until it follows';
      return this.boatX >= BOAT_SLIP.x - 32 ? 'At the east slip · Attack to catch the bowline' : 'Walk the light east · Keep the blue boat close';
    }
    if(s.phase==='epilogue')return 'Ring the restored Harbor bell';
    if(s.card?.kind==='reward')return 'Area clear · choose one relic';
    if(s.gateX!==null)return this.captives.length?'A friend is still tied up · free them before GO →':'Relic chosen · follow GO →';
    const e=storyEncounter(s.chapter,s.encounter,s.routes[s.chapter]);
    const remaining=(this.stage?.queue.length??0)+(this.stage?.reserve.length??0)+this.fighters.filter(f=>f.alive&&this.teamOf(f)!==0).length;
    return `${this.objective?storyObjectiveStatus(this.objective):e.objective} · ${remaining} remaining${this.captives.length?` · Free ${this.captives[0].fighter.name}`:''}`;
  }
  get storyChallenge():string {
    const s=this.story;if(!s||s.phase!=='campaign'||s.card||s.gateX!==null)return '';
    const c=storyEncounter(s.chapter,s.encounter,s.routes[s.chapter]).challenge,m=s.metrics;
    const value=c.kind==='swift'?`${Math.floor(m.ticks/60)} / ${c.target}s`:c.kind==='unbroken'?`${Math.round(m.taken)} / ${c.target} HP`:c.kind==='guard'?`${m.guards} / ${c.target}`:`${m.skills} / ${c.target}`;
    return `BONUS · ${c.label} · ${value}`;
  }
  get storyTip():string {
    const s=this.story;if(!s)return '';
    const tip=storyEncounter(s.chapter,s.encounter,s.routes[s.chapter]).tip;
    return this.objective?.consequence?`${this.objective.consequence} ${tip}`:tip;
  }
  get isTest(): boolean { return !this.online && this.matchKind === 'test'; }
  arena: ArenaId = 'tidegate';
  results: BattleResult | null = null;       // set when a brawl or stage run ends (the UI shows it)
  private teams = new Map<Fighter, number>();
  private roles = new Map<Fighter, Role>();
  private brains = new Map<Fighter, Brain>();
  private targets = new Map<Fighter, Fighter>(); // each bot's current foe
  private stats = new Map<Fighter, FighterStats>();
  private stage: { wave: number; queue: WaveSpawn[]; breather: number; banner: number; spawnCd: number; wraiths: number; cleared: number; reserve: WaveSpawn[] } | null = null;
  private battleTicks = 0;
  private lastFoe: Fighter | null = null;    // the rival you traded blows with last (the HUD's right-hand bar)
  private lastDown: Fighter | null = null;   // the latest fighter to fall (the fight-ending KO zooms on it)
  private downSeen = new Set<Fighter>();     // brawl KOs already called out
  private lag = new WeakMap<Fighter, { v: number; d: number }>(); // HUD damage-lag bars
  private sparks: Spark[] = [];
  private fxLayer = new PixelLayer(); // pixel-art effects, on the sprite pixel grid
  private particles: Particle[] = [];
  private ghosts: Ghost[] = [];
  private callouts: Array<{ text: string; f: Fighter; life: number; max: number; color: string; big?: boolean }> = [];
  private slowmo = 0;
  private koFlash = 0;
  private dimT = 0; private dimMax = 1;   // the stage darkens behind the fighters on big blows and supers
  private invertT = 0;                   // impact frame: the whole picture inverts
  private focus: { x: number; z: number; y: number; life: number; max: number; seed: number } | null = null;
  private fxSeed = 1;
  private koAnchor: [number, number] | null = null; // world x / screen y of the KO blow
  private barShake: [number, number] = [0, 0];
  private combo: [number, number] = [0, 0];
  private comboTimer: [number, number] = [0, 0];
  private frameNo = 0;
  private previousFrameNo = 0;
  private presentationAge = 0;
  private positions = new PositionInterpolation();
  private renderAlpha = 1;
  capturePositions() {
    if (!this.online && !this.matchState) this.positions.capture([...this.cast, ...this.clones, ...this.projectiles, ...this.weapons]);
  }
  private displayed<T extends { x: number; z: number; y: number }>(f: T): T {
    return this.online || this.matchState ? f : this.positions.view(f, this.renderAlpha);
  }
  private crossedFrame(period: number) { return Math.floor(this.frameNo/period) > Math.floor(this.previousFrameNo/period); }
  private shakeT = 0;
  private shakeDirX = 1;
  private camPunch = new CameraImpulse();
  // Presentation record per fighter (victim hit-flash duration), driven by the observer
  private pres = new WeakMap<Fighter, { flash: number }>();
  private camX = 0;          // left edge of the view, world units
  private camY = 0;          // top edge of the view, world units
  private camZoom = 1;
  private camClock = 0;
  private backing = 1;       // backing-store pixels per 800x450 canvas pixel
  private viewW0 = 960;      // view width in world units at zoom 1 (wider on long phone screens)
  koTimer = 0;
  private shake = 0;
  wins: [number, number] = [0, 0];
  tick = 0;

  // Character select
  phase: 'title' | 'adventure' | 'setup' | 'select' | 'fight' | 'help' = 'title';
  setupKind: 'test' | 'stage' = 'test';
  titleIndex = 0;
  private prevMenuMove = 0;
  p1Sel = 0;
  p2Sel = 1;
  p1Locked = false;
  p2Locked = false;
  private prevMove1 = 0;
  private prevMove2 = 0;
  private startTimer = 0;

  tagline = WORLD.tagline;
  howToPlay: string[] = WORLD.howToPlay;

  // Online play
  net = new Net();
  online: 'host' | 'client' | null = null;
  matchmaking = new Matchmaking();
  matchState: MatchState | null = null;
  matchFighters: Fighter[] = [];
  private events: string[] = [];
  private notice = '';
  private noticeTimer = 0;
  introTimer = 0; // round intro: inputs locked, banner shown
  private koAnnounced = false;
  private menuEl: HTMLElement | null = null;
  private menuFocus: HTMLElement | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.input1 = new Input(SOLO_KEYS);
    this.input2 = new Input(VS_P2_KEYS);
    this.player = new Fighter('You', CHARACTERS[0], 420, 400, 1);
    this.enemy = new Fighter('Bot', CHARACTERS[1], 900, 410, -1);
    this.fighters = [this.player, this.enemy];
    this.brain = new Brain(7, preferences.difficulty);
    window.addEventListener('preferenceschange', () => {
      this.brain.setDifficulty(preferences.difficulty);
      if(this.p1Sel>=this.roster.length)this.p1Sel=0;
      if(this.p2Sel>=this.roster.length)this.p2Sel=1;
    });
    window.addEventListener('keydown', (e) => {
      if (document.querySelector('#mobile-sheet')) return;
      if (this.menuEl && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.toggleOnlineMenu(); return; }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (this.menuEl && e.code !== 'KeyO') return;
      if (e.code === 'KeyO') { this.toggleOnlineMenu(); return; }
      if (e.code === 'KeyM') { const on = music.toggle(); this.notice = on ? 'Music on' : 'Music off'; this.noticeTimer = 90; return; }
      if (this.online) return; // host/client roles don't switch modes mid-session
      if (e.code === 'Digit1') this.openAdventure();
      if (e.code === 'Digit2') this.toggleOnlineMenu();
      if (e.code === 'KeyT' && this.phase !== 'fight') this.openSetup('test');
      if (e.code === 'KeyC' && this.phase === 'fight') this.openSelect();
      if (e.code === 'Escape' && this.phase === 'fight') { e.stopImmediatePropagation(); this.paused ? this.resume() : this.pause('manual'); }
    });
    this.matchmaking.onState = s => {
      this.matchState = s;
      this.applySnapshot(s.snapshot);
      this.matchFighters = s.fighters.map((snap,i) => {
        if(i===s.self)return this.enemy;
        const enemyIndex=s.members.findIndex(m=>m.team!==s.members[s.self].team);
        if(i===enemyIndex)return this.player;
        const old=this.matchFighters[i];
        const f=old?.def.id===snap.id?old:new Fighter(snap.name,CHARACTERS.find(c=>c.id===snap.id)!,snap.x,snap.z,snap.facing);
        this.fromSnap(f, snap);
        return f;
      });
      this.projectiles=(s.projectiles??[]).map(p=>({...p,owner:this.matchFighters[p.owner]}));
      this.clones=(s.clones??[]).map((snap,i)=>{
        const old=this.clones[i];
        const f=old?.def.id===snap.id?old:new Fighter(snap.name,CHARACTERS.find(c=>c.id===snap.id)!,snap.x,snap.z,snap.facing);
        this.fromSnap(f,snap); f.cloneOf=this.matchFighters[snap.owner]??null; f.cloneTicks=snap.ticks??60;
        return f;
      });
      this.hazards=(s.hazards??[]).map(h=>({...h,owner:this.matchFighters[h.owner]}));
      this.matchFighters.forEach(f=>this.soundCues(f));
    };
    this.matchmaking.onMatch = () => {
      this.online='client';this.mode='solo';this.matchKind='duel';this.results=null;this.stage=null;this.story=null;this.paused=false;this.clearControls();this.input1.setKeymap(SOLO_KEYS);
      this.menuEl?.remove();this.menuEl=null;document.getElementById('interface')?.removeAttribute('inert');
    };
    this.matchmaking.onEnd = reason => {
      this.leaveOnline(reason);
      if(!this.menuEl)this.toggleOnlineMenu();
      const status=document.getElementById('net-status');if(status)status.textContent=reason;
    };
    this.net.onState = (s) => this.applySnapshot(s);
    this.net.onConnected = () => this.startOnline();
    this.net.onClosed = (reason) => this.leaveOnline(reason);
  }

  /** Copy an authoritative fighter snapshot onto a local Fighter used only for drawing. */
  private fromSnap(f: Fighter, snap: FighterSnap) {
    Object.assign(f, {x:snap.x,z:snap.z,y:snap.y,vx:snap.vx,vy:snap.vy,facing:snap.facing,hp:snap.hp,mp:snap.mp,ultimateCharge:snap.ultimateCharge??0,powerTicks:snap.powerTicks??0,bellTicks:snap.bellTicks??0,bellCast:snap.bellCast??0,ultimateAge:snap.ultimateAge??-1,ultimateX:snap.ultimateX??snap.x,ultimateZ:snap.ultimateZ??snap.z,ultimateFacing:snap.ultimateFacing??snap.facing,slowTicks:snap.slowTicks??0,prisonTicks:snap.prisonTicks??0,hpCap:snap.cap??snap.hp,burnTicks:snap.burn??0,extraHits:snap.xh??0,chainStep:snap.cs??0,airChain:snap.ac??0,comboHits:snap.ch??0,comboDmg:snap.cd??0,state:snap.state,t:snap.t,gaitPhase:snap.gaitPhase??0,freeze:snap.freeze,hidden:snap.hidden,armored:snap.armored,invuln:snap.inv,hit:snap.hit,moveCmd:snap.move,segIndex:snap.seg,activeMove:snap.move?(snap.empowered?bellMove(f.def.kit[snap.move]):f.def.kit[snap.move]):null});
  }

  /** A fighter's team (clones fight for their owner's). */
  private teamOf(f: Fighter): number {
    const o = f.cloneOf ?? f;
    const t = this.teams.get(o);
    if (t !== undefined) return t;
    if (this.matchState) { const i = this.matchFighters.indexOf(o); if (i >= 0) return this.matchState.members[i].team; }
    return o === this.player ? 0 : 1;
  }
  /** Your side (0) or the other (1): combo counters and HUD shakes. */
  private sideOf(f: Fighter): 0 | 1 { return this.teamOf(f) === this.teamOf(this.player) ? 0 : 1; }
  private rivals = (a: Fighter, b: Fighter) => this.teamOf(a) !== this.teamOf(b);
  private get everyone(): Fighter[] { return [...this.fighters, ...this.clones]; }
  /** The fighters on screen: the online match's, else the local fight's. */
  private get cast(): Fighter[] { return this.matchFighters.length ? this.matchFighters : this.fighters; }

  /** The rival shown opposite you on the HUD: the one you are trading blows with, else the nearest. */
  get hudEnemy(): Fighter | null {
    if (this.matchKind === 'duel' || this.online) return this.enemy;
    if(this.activeBoss)return this.activeBoss;
    if (this.lastFoe?.alive && this.fighters.includes(this.lastFoe)) return this.lastFoe;
    return this.nearestRival(this.player) ?? (this.lastFoe && this.fighters.includes(this.lastFoe) ? this.lastFoe : null);
  }
  get activeBoss(): Fighter | null { return this.cast.find(f => f.alive && f.def.ultimateId && this.rivals(this.player,f)) ?? null; }
  /** What the HUD calls that rival. */
  get hudEnemyLabel(): string {
    const f = this.hudEnemy;
    if (this.online) return 'RIVAL';
    if (this.mode === 'versus') return 'P2';
    if (this.isTest) return this.trainingBot ? 'SPARRING BOT' : 'PRACTICE DUMMY';
    if (!f || this.matchKind === 'duel') return 'BOT';
    const role = this.roles.get(f);
    return role === 'wraith' ? f.name.toUpperCase() : role === 'boss' ? f.name.toUpperCase() : role === 'champion' ? 'CHAMPION' : 'ENEMY';
  }
  /** Top-centre HUD text in a brawl: rivals still standing, or the stage's wave. Null in a duel. */
  get hudStatus(): string | null {
    if (this.matchKind === 'duel' || this.online) return null;
    if (this.isTest) return 'FREE PRACTICE';
    if (this.story) return `ACT ${this.story.chapter + 1} / ${CAMPAIGN.length}`;
    if (this.stage) return `WAVE ${Math.max(1, this.stage.wave)}`;
    return `${this.fighters.filter((f) => f.alive && this.rivals(this.player, f)).length} LEFT`;
  }

  /** The rival nearest to `f` that is still standing (ahead of it counts as a little nearer). */
  private nearestRival(f: Fighter): Fighter | null {
    let best: Fighter | null = null, bestD = Infinity;
    for (const o of this.fighters) {
      if (o === f || !o.alive || !this.rivals(f, o)) continue;
      const d = Math.hypot(o.x - f.x, (o.z - f.z) * 2) - (Math.sign(o.x - f.x) === f.facing ? 40 : 0);
      if (d < bestD) { bestD = d; best = o; }
    }
    return best;
  }

  private statsOf(f: Fighter): FighterStats {
    const o = f.cloneOf ?? f;
    if (this.stage && !this.fighters.includes(o)) return emptyStats();
    let st = this.stats.get(o);
    if (!st) { st = emptyStats(); this.stats.set(o, st); }
    return st;
  }

  /** Name-tag colour: you are gold, your side blue, rivals red (or their own colour in a free-for-all). */
  private tagColor(f: Fighter): string {
    const o = f.cloneOf ?? f;
    if (o === this.player) return YOU_COLOR;
    if (this.matchKind === 'ffa') return TEAM_COLORS[this.teamOf(o) % TEAM_COLORS.length];
    return this.teamOf(o) === this.teamOf(this.player) ? TEAM_COLORS[0] : TEAM_COLORS[1];
  }

  /** Start the same battle again (the result screen's "fight again"). */
  restartBattle() {
    if (this.phase !== 'fight' || this.online) return;
    this.results = null; this.paused = false; this.clearControls();
    if (this.story) { this.storyStart = 0; this.pendingStory = null; }
    this.wins = [0, 0];
    this.reset();
  }

  clearControls() {
    this.input1.clear(); this.input2.clear(); touchInput.clear();
    window.dispatchEvent(new Event('clearcontrols'));
  }
  pause(reason: 'manual' | 'background' | 'rotate' | 'coach' = 'manual') {
    if (this.phase !== 'fight') return;
    this.paused = true; this.pauseReason = reason; this.clearControls();
  }
  resume() { this.clearControls(); this.paused = false; audio.unlock(); }
  disconnectOnline(reason = 'You left the match') {
    if (this.online) this.leaveOnline(reason);
  }

  setMode(mode: Mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.input1.setKeymap(mode === 'solo' ? SOLO_KEYS : VS_P1_KEYS);
    this.openSelect();
  }

  openTitle() {
    this.paused = false; this.clearControls(); this.results = null;
    this.phase = 'title'; this.story = null; this.storyReading=false;
    this.titleIndex = 0;
    this.p1Locked = false;
    this.p2Locked = false;
    this.koTimer = 0;
  }

  openSelect() {
    if(this.story){this.storyStart=0;this.pendingStory=null;}
    this.storyReading=false;
    if(this.p1Sel>=this.roster.length)this.p1Sel=0;
    if(this.p2Sel>=this.roster.length)this.p2Sel=1;
    this.paused = false; this.clearControls(); this.results = null;
    if (this.phase !== 'select') { this.say('announcer_choose', 'ann'); }
    this.phase = 'select';
    this.p1Locked = false;
    this.p2Locked = false;
    this.startTimer = 0;
    this.wins = [0, 0];
    this.koTimer = 0;
  }

  /** Two human players: local versus, or an online host with a connected guest. */
  private get twoHumans(): boolean {
    return this.mode === 'versus' || this.online === 'host';
  }

  // Event strings relayed to the guest: 'v:<slot>:<name>', 'loop:<name>:<key>', 'stop:<key>', else a plain sfx
  // name. Names and loop keys never contain ':'; audio.ts resolves numbered variants on both sides.
  private fx(name: string, opts?: { vol?: number; rate?: number }) {
    audio.play(name, opts);
    if (this.online === 'host') this.events.push(name);
  }

  private fxLoop(name: string, key: string) {
    audio.playLoop(name, key);
    if (this.online === 'host') this.events.push('loop:' + name + ':' + key);
  }

  private fxStop(key: string) {
    audio.stopLoop(key);
    if (this.online === 'host') this.events.push('stop:' + key);
  }

  /** Character / announcer voice line on its slot; always the BASE name (variants resolve in audio.ts). */
  private say(name: string, slot: VoiceSlot) {
    audio.voice(name, { slot });
    if (this.online === 'host') this.events.push('v:' + slot + ':' + name);
  }

  private slotOf(f: Fighter): VoiceSlot {
    return this.matchState ? `fighter-${this.matchFighters.indexOf(f)}` : f === this.player ? 'p1' : this.matchKind === 'duel' ? 'p2' : `fighter-${this.fighters.indexOf(f)}`;
  }

  /** Trauma-based screen shake (KO only): amount 0..1, direction of the blow; x-only, deterministic. */
  private hitShake(amount: number, dirX = 1) {
    this.shake = Math.min(1, this.shake + amount);
    this.shakeT = 0; this.shakeDirX = dirX;
  }

  /** Queue a camera punch: a short list of 60 Hz offsets, merged onto whatever is playing. */
  private punchCam(xs: number[], ys: number[]) {
    this.camPunch.add(xs, ys);
  }

  private burst(x: number, z: number, y: number, count: number, color: string, speed: number) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2; const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, z, y, vx: Math.cos(a) * s, vy: Math.abs(Math.sin(a)) * s * 0.8 + 0.5, vz: (Math.random() - 0.5) * 0.6, life: 18 + Math.random() * 12, max: 30, size: 2 + Math.random() * 2.5, color });
    }
  }

  private dust(x: number, z: number, count: number, spread: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({ x: x + (Math.random() - 0.5) * 10, z: z + (Math.random() - 0.5) * 6, y: 2, vx: (Math.random() - 0.5) * spread, vy: 0.6 + Math.random() * 0.8, vz: 0, life: 14 + Math.random() * 10, max: 24, size: 3 + Math.random() * 3, color: 'rgba(214, 190, 150, 0.7)' });
    }
  }

  // Sound cues derived from state changes, so every move has its own sound (host only;
  // the guest receives them as events)
  private prevState = new WeakMap<Fighter, string>();
  private prevSeg = new WeakMap<Fighter, number>();
  private prevSoundT = new WeakMap<Fighter, number>();
  private soundCues(f: Fighter) {
    const prev = this.prevState.get(f);
    const previousTick = prev===f.state ? this.prevSoundT.get(f)??-1 : -1;
    const wc = f.def.weaponClass;
    const light = `swing_${wc}_light`, heavy = `swing_${wc}_heavy`;
    const slot = this.slotOf(f);
    const loopKey = this.matchState ? `whirl-online-${this.matchFighters.indexOf(f)}` : `whirl${Math.max(0, this.fighters.indexOf(f))}`;
    const enter: Record<string, string> = {
      jumpatk: light,
      dashatk: f.activeMove?.passThrough ? 'iai' : 'dash', blink: 'blink', charge: 'charge',
      multihit: light, uppercut: 'launch', leap: 'heavy_leap', dive: 'dive', sweep: 'sweep_low',
      counterstrike: 'counter', counter: 'stance_draw', slam: 'slam_windup',
      jumpsquat: 'crouch', land: 'land', skid: 'skid', dizzy: 'dizzy', getup: 'getup', defend: 'guard', catching: 'grab',
      roll: 'dash', flip: 'jump', drink: 'drink', rush: 'charge', cast: 'stance_draw',
      lying: wc === 'greatsword' ? 'body_fall_armor' : 'body_fall',
    };
    const seg = f.segIndex;
    if (f.state !== prev) {
      if(f.state==='ultimate'||f.state==='powerup') {this.say(`${ultimateId(f.def)}_ultimate`,slot);this.fx(`ult_charge_${ultimateId(f.def)}`);}
      if(f.state === 'powerup') this.shake = 8;
      const cue = enter[f.state];
      if (cue) this.fx(cue, { vol: f.state === 'lying' && seg === 2 ? 0.6 : 1 });
      if (f.state === 'whirl') this.fxLoop('whirl_loop', loopKey);
      if (prev === 'whirl') this.fxStop(loopKey);
      this.prevState.set(f, f.state);
    }
    if (f.state === 'pickup' && previousTick < PICKUP_CONTACT && f.t >= PICKUP_CONTACT) this.fx('pickup');
    const shotSpec=f.state==='special'?f.getSpec('special'):null;
    if(shotSpec && previousTick<shotSpec.startup && f.t>=shotSpec.startup && !f.def.spriteId?.startsWith('enemy-') && ['kade','sora'].includes(f.def.id))this.fx(`shot_${f.def.id}`);
    // Harpoon Line: the throw leaves the hand; a hooked rival is snatched onto the line
    if (shotSpec && f.activeMove?.archetype === 'harpoon') {
      if (previousTick < shotSpec.startup && f.t >= shotSpec.startup) this.fx('throw', { rate: 0.8 });
      if (seg === 1 && this.prevSeg.get(f) !== 1) this.fx('grab');
    }
    const a = f.attacking;
    // Lunging heavies: the whoosh is timed so it lands on the impact frame
    if (['punch1','punch2','swing','runatk','finisher','catchpunch','throwing'].includes(f.state) && a && previousTick<Math.max(1,a.startup-2) && f.t>=Math.max(1,a.startup-2)) this.fx(f.state==='punch1'||f.state==='catchpunch'?light:heavy);
    if (f.state === 'jumpsquat' && f.freeze === 0 && f.t === JUMPSQUAT_TICKS - 2) this.fx('jump');
    if (f.state === 'multihit' && seg !== this.prevSeg.get(f) && seg > 0) this.fx(light, { rate: 1 + seg * 0.06 });
    if (f.state === 'fall' && seg === 1 && this.prevSeg.get(f) === 0) this.fx('bounce');
    this.prevSeg.set(f, seg);
    this.prevSoundT.set(f,f.t);
    if (f.state === 'charge' && a && f.freeze === 0 && f.t === a.startup) this.fx(heavy, { vol: 1.1, rate: 0.9 });
    if (f.state === 'whirl' && a && f.freeze === 0 && f.t >= a.startup && f.t < a.startup + a.active
      && (f.t - a.startup) % (f.activeMove?.hitInterval ?? 10) === 4) this.fx('spin', { vol: 0.6 });
    if (f.wantsBlink) this.fx('blink_out');
    if (f.state === 'run' && f.y === 0 && f.freeze === 0 && f.t % 12 === 0) this.fx(wc === 'greatsword' ? 'step_armor' : 'step');
  }

  private reset() {
    this.storyReading=false;
    const solo = this.mode === 'solo' && !this.online;
    this.matchKind = solo ? preferences.match : 'duel';
    this.arena = this.online ? 'tidegate' : preferences.arena;
    this.results = null; this.stage = null; this.story = null; this.battleTicks = 0; this.lastFoe = null; this.lastDown = null;
    this.captives=[];this.companions.clear();this.allyAnchors.clear();
    this.objective=null;this.objectiveWaves=[];this.objectiveProxies.clear();this.objectiveStrikes=new WeakMap();this.storyEntrance=null;this.storyFinalized=false;this.pendingRecruitScenes=[];this.storyBubble=null;this.bellTarget=null;
    this.teams.clear(); this.roles.clear(); this.brains.clear(); this.targets.clear(); this.stats.clear(); this.downSeen.clear();
    for (const f of this.fighters) this.fxStop(`whirl${this.fighters.indexOf(f)}`); // a loop never outlives its round
    if (this.matchKind === 'duel' || this.isTest) {
      const def1 = this.roster[this.p1Sel] ?? CHARACTERS[0];
      const def2 = this.roster[this.p2Sel] ?? CHARACTERS[1];
      const sameChar = def1.id === def2.id;
      const carry = this.wins[0] + this.wins[1] > 0;
      const charge1 = carry && this.player.def.id === def1.id ? this.player.ultimateCharge : 0;
      const charge2 = carry && this.enemy.def.id === def2.id ? this.enemy.ultimateCharge : 0;
      this.player = new Fighter(solo ? 'You' : 'P1', def1, 420, 400, 1);
      this.enemy = new Fighter(
        this.isTest ? (this.trainingBot ? 'Sparring bot' : 'Practice dummy') : solo ? 'Bot' : 'P2', def2, 900, 410, -1, sameChar ? def2.altColor : undefined,
      );
      this.player.ultimateCharge = this.isTest ? 100 : charge1; this.enemy.ultimateCharge = charge2;
      if (this.isTest) { this.enemy.x = 600; this.enemy.z = this.player.z; }
      this.fighters = [this.player, this.enemy];
      this.teams.set(this.player, 0); this.teams.set(this.enemy, 1);
    } else this.setupBrawl();
    this.brain = new Brain((this.tick % 1000) + 1, preferences.difficulty);
    this.projectiles = [];
    this.weapons = [];
    this.clones = [];
    this.hazards = [];
    this.sparks = [];
    this.particles = [];
    this.ghosts = [];
    this.callouts = [];
    this.slowmo = 0;
    this.koFlash = 0;
    this.dimT = 0; this.invertT = 0; this.focus = null;
    this.koAnchor = null;
    this.camPunch.clear();
    this.shake = 0;
    this.koTimer = 0;
    this.introTimer = this.isTest || this.story ? 0 : this.matchKind === 'duel' ? 100 : 70;
    this.koAnnounced = false;
    this.lag = new WeakMap();
    if (this.matchKind !== 'duel' && !this.isTest && !this.story) for (let i = 0; i < 3; i++) this.dropItem(pickDrop(Math.random()), 200 + Math.random() * (WORLD_W - 400), false);
  }

  /** You, your allies and the rest, placed LF2-style: two sides across the causeway, or four corners. */
  private setupBrawl() {
    let seed = (this.tick % 9973) + 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 4; i++) rand();
    const selected=this.pendingStory?fighterDef(this.pendingStory.fighter):this.roster[this.p1Sel];
    const slots = brawlSlots(this.matchKind, selected ?? this.roster[0] ?? CHARACTERS[3], rand);
    this.fighters = slots.map((sl, i) => {
      const f = new Fighter(sl.human ? 'You' : sl.def.name, sl.def, sl.x, sl.z, sl.facing, sl.color);
      this.teams.set(f, sl.team); this.roles.set(f, sl.role);
      // 1 v 3 is a hero against a gang: its members hit like a notch-easier bot and carry less health
      const gang = this.matchKind === '1v3' && sl.team !== 0;
      if (!sl.human) this.brains.set(f, new Brain(seed % 100000 + i * 131, gang ? WRAITH_LEVEL[preferences.difficulty] : preferences.difficulty));
      if (gang) { f.maxHp = f.hp = f.hpCap = Math.round(f.maxHp * GANG_HP[preferences.difficulty]); }
      return f;
    });
    this.player = this.fighters[0];
    this.enemy = this.fighters.find((f) => this.teams.get(f) !== 0) ?? this.player;
    if (this.matchKind === 'stage' || this.matchKind === 'story') this.stage = { wave: 0, queue: [], breather: 1, banner: 0, spawnCd: 0, wraiths: 0, cleared: 0, reserve: [] };
    if (this.matchKind === 'story') {
      const resuming=!!this.pendingStory;
      this.story=createStoryRun(this.storyDifficulty,undefined,this.storyStart);
      this.arena=CAMPAIGN[this.storyStart].arena;
      if(this.pendingStory){
        const p=this.pendingStory;this.pendingStory=null;this.story=p.run;this.storyDifficulty=p.run.difficulty;
        applyRelicModifiers(this.player,p.run.relics);
        this.player.hp=Math.min(this.player.maxHp,p.hp);this.player.hpCap=Math.min(this.player.maxHp,p.hpCap);
        this.player.mp=Math.min(this.player.maxMp,p.mp);this.player.ultimateCharge=p.charge;
        this.player.weapon=p.weapon;this.player.weaponHp=p.weaponHp;this.player.weaponUses=p.weaponUses;
        this.stats.set(this.player,p.stats);this.battleTicks=p.ticks;
        this.stage!.wave=p.wave;this.stage!.cleared=p.cleared;this.stage!.wraiths=p.wraiths;
        this.arena=CAMPAIGN[p.run.chapter].arena;
        if(p.run.gateX!==null)this.player.x=Math.max(60,p.run.gateX-180);
        if(p.run.phase==='campaign'&&!p.run.card&&p.run.gateX===null){this.stage!.wave=Math.max(0,p.wave-1);this.story.metrics={ticks:0,taken:0,guards:0,skills:0};}
      }
      if(!resuming){
        if(this.story.chapter===0){this.story.phase='opening';this.story.sceneStep='greeting';this.story.card=specialStoryCard('opening','greeting',this.story);this.player.x=760;}
        const key=rosterKey(this.player.def);
        if(key!=='kade'&&HERO_IDS.includes(key as typeof HERO_IDS[number])){
          const kade=new Fighter('Kade',fighterDef('kade')!,this.player.x-90,418,1);
          this.story.allies.push(companionFromFighter(kade,emptyStats()));
        }
      }
      this.story.allies=uniqueAllies(this.story.allies,rosterKey(this.player.def));
      if(this.story.phase==='epilogue'){this.arena='harbor';this.player.x=320;}
      if(this.story.phase==='opening'){this.arena='harbor';this.player.x=760;}
      saveStoryCheckpoint(this.story.chapter,rosterKey(this.player.def));
      this.restoreCompanions();
      if(this.story.phase==='epilogue'){
        this.arrangeHomecoming();
        this.boatX = PILOT_LAMP.x - 40;
        if (this.story.sceneStep === 'guide') this.player.x = PILOT_LAMP.x;
      }
      if(this.story.phase==='campaign'&&(this.stage!.wave>this.stage!.cleared||this.story.gateX!==null||this.story.card?.kind==='reward'))this.spawnStoryCaptive();
      this.checkpointStory();
    }
  }

  /** An item on the causeway: dropped from the sky, or already lying there when the fight starts. */
  private dropItem(kind: WeaponKind, x: number, fromSky = true) {
    this.weapons.push({
      kind, x: Math.max(60, Math.min(WORLD_W - 60, x)), z: Z_MIN + 8 + Math.random() * (Z_MAX - Z_MIN - 16), y: fromSky ? 320 : 0,
      vx: 0, vy: 0, state: 'ground', thrower: null, spin: 0, hp: WEAPONS[kind].durability, uses: 1,
    });
  }

  update() {
    if (this.phase === 'fight' && !this.assetsReady && !this.online) return;
    if ((this.paused || this.storyReading) && !this.online) return;
    this.tick++;
    if (this.menuEl) { this.input1.getIntent(1); this.input2.getIntent(1); return; }
    if (this.noticeTimer > 0 && --this.noticeTimer === 0) this.notice = '';
    // Soundtrack follows the phase; the fight lead kicks in when someone is hurt
    if (audio.ready) {
      music.play(this.phase === 'fight' && !this.storyPeaceful ? 'fight' : 'title');
      const foe = this.hudEnemy;
      const low = Math.min(this.player.hp / this.player.maxHp, foe ? foe.hp / foe.maxHp : 1);
      music.intensity = this.koTimer > 0 ? 0 : low < 0.35 ? 1 : low < 0.6 ? 0.6 : 0;
    }
    if (this.online === 'client') {
      // The host simulates; we only ship our input and render its snapshots
      const raw1 = this.paused ? EMPTY_INTENT : mergeIntent(this.input1.getIntent(this.online === 'client' ? this.enemy.facing : this.player.facing), touchInput.consume());
      this.input2.getIntent(1);
      if(this.matchmaking.active)this.matchmaking.sendIntent(raw1);else this.net.sendIntent(raw1);
      return;
    }
    if (this.slowmo > 0) {
      this.slowmo--;
      // KO slow motion: every 3rd tick right after the blow, easing to every 2nd
      if (this.tick % (this.slowmo > 30 ? 3 : 2) !== 0) return;
    }
    if (this.phase === 'title' || this.phase === 'help' || this.phase === 'adventure' || this.phase === 'setup') this.updateTitle();
    else if (this.phase === 'select') this.updateSelect();
    else this.updateFight();
    if (this.online === 'host' && this.tick % 2 === 0) {
      this.net.sendState(this.snapshot());
      this.events = [];
    }
  }

  private updateFight() {
    // Always drain both inputs so queues can't grow stale between modes
    const raw1 = this.paused ? EMPTY_INTENT : mergeIntent(this.input1.getIntent(this.online === 'client' ? this.enemy.facing : this.player.facing), touchInput.consume());
    const raw2 = this.input2.getIntent(this.enemy.facing);
    this.settleStoryNarration();
    if (this.results || this.storyCard) return; // the battle is over; the result screen has the floor
    if(this.storyPeaceful){this.updatePeacefulStory(raw1);return;}
    const duel = this.matchKind === 'duel';
    if (this.introTimer === 0 && this.koTimer === 0) {
      this.battleTicks++;
      if(this.story&&this.story.gateX===null&&(this.stage?.wave??0)>(this.stage?.cleared??0))this.story.metrics.ticks++;
    }

    const intents = new Map<Fighter, Intent>();
    for (const f of this.fighters) {
      let it: Intent = EMPTY_INTENT;
      if (f.alive) {
        if (f === this.player) it = raw1;
        else if (this.isTest) it = this.trainingBot ? this.brain.think(f, this.player, this.weapons) : EMPTY_INTENT;
        else if (duel) it = this.online === 'host' ? this.net.takeIntent() : this.mode === 'versus' ? raw2 : this.brain.think(this.enemy, this.player, this.weapons);
        else it = this.botIntent(f);
      }
      intents.set(f, it);
    }
    const hush = () => { for (const f of this.fighters) intents.set(f, EMPTY_INTENT); };
    for (let i = 0; i < 2; i++) if (this.comboTimer[i] > 0 && --this.comboTimer[i] === 0) this.combo[i] = 0;
    if (this.koTimer > 0) {
      hush();
      if (RESET_DELAY - this.koTimer === 45) for (const f of this.winners()) f.celebrate();
    }
    // Round intro: "ROUND N" ... "FIGHT!" (a brawl just calls the fight) — nobody moves until the call
    if (this.introTimer > 0) {
      if (duel) {
        if (this.introTimer === 100) {
          this.fx('round_gong');
          const round = this.wins[0] + this.wins[1] + 1;
          this.say(round === 1 ? 'announcer_round1' : round === 2 ? 'announcer_round2' : 'announcer_final', 'ann');
        }
        if (this.introTimer === 86 && this.wins[0] + this.wins[1] === 0) {
          const riv = this.player.def.lore.rivalry;
          this.say(riv && riv.target === this.enemy.def.id ? `${this.player.def.id}_rivalry` : `${this.player.def.id}_intro`, 'p1');
        }
        if (this.introTimer === 60 && this.wins[0] + this.wins[1] === 0) {
          const riv = this.enemy.def.lore.rivalry;
          this.say(riv && riv.target === this.player.def.id ? `${this.enemy.def.id}_rivalry` : `${this.enemy.def.id}_intro`, 'p2');
        }
      } else if (this.introTimer === 70) this.fx('round_gong');
      if (this.introTimer === 35) { this.say('announcer_fight', 'ann'); this.fx('round_start'); }
      this.introTimer--;
      hush();
    }

    for (const f of this.fighters) intents.set(f, this.tryPickup(f, intents.get(f)!));

    // A dizzy / guard-broken rival in reach turns the next attack press into the finisher
    for (const f of this.fighters) {
      f.finisherReady = this.fighters.some((o) => o !== f && this.rivals(f, o) && finisherInReach(f, o));
      f.finisherOppositeReady = this.fighters.some((o) => o !== f && this.rivals(f, o) && finisherInReach(f, o, -f.facing as 1 | -1));
    }

    for (const f of this.fighters) {
      const mp = f.mp,hp=f.hp;
      f.update(intents.get(f)!);
      if(this.story&&f.hp<hp){if(f===this.player)this.story.metrics.taken+=hp-f.hp;this.statsOf(f).taken+=hp-f.hp;}
      if (f.mp < mp - 0.01) this.statsOf(f).mp += mp - f.mp;
    }
    const reflections = this.clones;
    this.clones = tickClones(this.clones, [...this.fighters, ...this.clones], this.rivals);
    for (const c of reflections) if (!this.clones.includes(c)) { this.burst(c.x, c.z, 30, 12, '#8ff0e0', 2.4); audio.play('shatter', { vol: 0.5 }); }
    for (const f of this.fighters) { this.soundCues(f); this.trackLag(f); }

    for (const f of this.fighters) if(f.wantsBlast){this.projectiles.push(makeProjectile(f));f.wantsBlast=false;if(f.activeMove?.archetype==='volley')this.fx('swing_saber_light',{rate:1.2});}
    this.spawnThrows();
    for (const f of this.fighters) this.moveHooks(f);
    resolveGrabs(this.fighters, this.rivals, (a, b, p, c) => this.applyHit(b, p, c, a));
    // Every contact is found before any is applied, so simultaneous hits trade (clones included)
    const all = this.everyone;
    const contacts: MeleeHit[] = [];
    for (const a of all) for (const b of all) if (this.rivals(a, b)) { const h = this.findHit(a, b); if (h) contacts.push(h); }
    for (const h of contacts) { h.attacker.hitRegistered = true; h.attacker.hitVictims.add(h.target); }
    for (const h of contacts) this.applyMelee(h);
    this.freeCaptivesWithMelee();
    this.hitObjectiveMelee();
    const props=this.storyTargets(),skillTargets=[...all,...props.keys()];
    const skillRivals=(a:Fighter,b:Fighter)=>props.has(b)?(a.cloneOf??a)===this.player:props.has(a)?false:this.rivals(a,b);
    resolveUltimates(skillTargets, skillRivals, (a,b,p)=>{const id=props.get(b);if(id)this.hitStoryProp(id,this.strikeToken(a));else this.applyHit(b,p,{x:b.x,y:36},a);});
    const skills=resolveSkills(skillTargets,skillRivals,this.hazards,(a,b,p,c,effectToken)=>{const id=props.get(b);if(id)this.hitStoryProp(id,effectToken??this.strikeToken(a));else this.applyHit(b,p,c,a,true,true);});
    this.hazards = skills.hazards;
    for(const h of this.hazards)if(h.kind==='backpressure'&&h.triggerAge===h.age)this.fx('boss_pulse_sevrin',{vol:.65,rate:1.3});
    for (const sp of skills.spawns) {
      // Recasting replaces the old reflections
      this.clones = this.clones.filter((c) => c.cloneOf !== sp.owner).concat(makeClones(sp));
      this.burst(sp.owner.x, sp.owner.z, 36, 16, '#8ff0e0', 3);
      this.fx('blink_out');
    }
    this.updateProjectiles();
    this.updateWeapons();
    this.maybeSpawnWeapon();

    if (this.isTest) this.updateTest();
    else if (duel) this.updateDuelEnd();
    else {
      this.updateStoryEvent();
      if(this.story&&reviveStoryFighter(this.player,this.story.relics,this.story.revived)){
        this.story.revived=true;
        this.callouts.push({text:'SECOND WIND',f:this.player,life:110,max:110,color:'#ffe79e'});this.fx('pickup');
      }
      this.announceDowns();
      if (this.stage) this.updateStage();
      this.updateBrawlEnd();
    }
  }

  /** Test mode never ends a round; lethal hits reset the arena after the fall. */
  private updateTest() {
    for (const f of this.fighters) {
      if (!f.alive) {
        if (f.state === 'lying' && f.t >= 30) { this.resetTest(); return; }
        continue;
      }
      if (f === this.player || (f.state === 'idle' && f.t >= 90)) f.hp = f.hpCap = f.maxHp;
      if (f === this.player) { f.mp = f.maxMp; if (!f.isUltimate) f.ultimateCharge = 100; }
    }
  }

  resetTest() {
    if (!this.isTest || this.phase !== 'fight') return;
    this.clearControls(); this.reset();
    this.player.mp = this.player.maxMp; this.player.ultimateCharge = 100;
  }

  spawnTestItem(kind: WeaponKind) {
    if (!this.isTest || this.phase !== 'fight') return;
    // Replace loose clutter, then put the selected item at the player's feet.
    this.weapons = this.weapons.filter(w => w.state !== 'ground');
    this.dropItem(kind, this.player.x, false);
    this.weapons[this.weapons.length - 1].z = this.player.z;
  }

  private updateDuelEnd() {
    if ((!this.player.alive || !this.enemy.alive) && this.koTimer === 0) {
      this.koTimer = RESET_DELAY;
      this.wins[this.player.alive ? 0 : 1]++;
      this.fx('ko');
      this.slowmo = 60;
    }
    if (this.koTimer > 0) {
      const age = RESET_DELAY - this.koTimer;
      const winner = this.player.alive ? this.player : this.enemy;
      // Only the announcer speaks after a KO: the fighters' win/lose lines stay text (the user turned the barks down)
      if (age === 18) this.say('announcer_ko', 'ann');
      if (age === 70 && !this.koAnnounced) {
        this.koAnnounced = true;
        if (winner.hp >= winner.maxHp) this.say('announcer_perfect', 'ann');
        else if (this.mode === 'solo' && !this.online) this.say(this.player.alive ? 'announcer_youwin' : 'announcer_youlose', 'ann');
        else this.say(this.player.alive ? 'announcer_p1wins' : 'announcer_p2wins', 'ann');
      }
    }
    if (this.koTimer > 0 && --this.koTimer === 1) {
      const wins = this.wins;
      this.reset();
      this.wins = wins;
    }
  }

  // ---- Brawls and the stage ---------------------------------------------------------------------

  /** Every bot engages independently. No shared attack slots or waiting ring. */
  private botIntent(f: Fighter): Intent {
    const brain = this.brains.get(f);
    const foe = brain ? this.targetFor(f) : null;
    if(this.story&&this.companions.has(f)){
      const index=[...this.companions.keys()].indexOf(f),order=this.story.allyOrder;
      if(order==='stay'){
        const anchor=this.allyAnchors.get(f)??f;
        if(foe&&brain&&Math.abs(foe.x-f.x)<100&&Math.abs(foe.z-f.z)<35){
          const it=brain.think(f,foe,this.weapons);
          return {...it,moveX:0,moveZ:0,runX:0,command:null,projectile:false,ultimate:false,jump:false};
        }
        return {...EMPTY_INTENT,moveX:Math.abs(anchor.x-f.x)>12?(anchor.x>f.x?1:-1):0,moveZ:Math.abs(anchor.z-f.z)>10?(anchor.z>f.z?1:-1):0,walkOnly:true};
      }
      const close=foe&&Math.hypot(foe.x-f.x,(foe.z-f.z)*2)<100;
      if(!foe||(order==='follow'&&!close)||Math.abs(f.x-this.player.x)>430||Math.abs(foe.x-this.player.x)>500)return followAlly(f,this.player,index);
    }
    return brain&&foe?brain.think(f,foe,this.weapons):EMPTY_INTENT;
  }

  private targetFor(f: Fighter): Fighter | null { return pickTarget(f, this.fighters, this.rivals, this.targets); }

  private rememberCompanions(){
    for(const [f,id] of this.companions){
      const a=this.story?.allies.find(a=>a.id===id);if(a)rememberAlly(a,f,this.statsOf(f));
    }
  }

  private restoreCompanions(){
    for(const [index,a] of (this.story?.allies??[]).entries()){
      if(a.hp<=0)continue;
      const f=allyFighter(a,Math.max(45,this.player.x-65-Math.floor(index/3)*42),Math.max(Z_MIN+12,Math.min(Z_MAX-12,this.player.z+[-38,0,38][index%3])));
      this.fighters.push(f);this.companions.set(f,a.id);this.teams.set(f,0);this.roles.set(f,'hero');
      this.stats.set(f,{...a.stats});this.brains.set(f,new Brain(this.story!.seed+index*131,ALLY_AI));
      this.allyAnchors.set(f,{x:f.x,z:f.z});
    }
  }

  setAllyOrder(order:AllyOrder){
    if(!this.story||!['fight','follow','stay'].includes(order))return;
    this.story.allyOrder=order;
    for(const f of this.companions.keys())this.allyAnchors.set(f,{x:f.x,z:f.z});
    this.clearControls();this.fx('ui_move');
    if(this.story.card||this.story.gateX!==null)this.checkpointStory();
  }

  private spawnStoryCaptive(){
    const s=this.story;if(!s||this.captives.length)return;
    const r=rescueFor(s.chapter,s.encounter);if(s.phase!=='campaign'||!r||r.fighter===rosterKey(this.player.def)||s.allies.some(a=>a.fighter===r.fighter))return;
    const d=rescueDef(r.id),f=new Fighter(d.name,d,Math.min(WORLD_W-100,this.player.x+170),this.player.z,1);
    f.state='caught';f.t=0;this.captives.push({rescue:r,fighter:f,ties:2});
    // The captive's anchored label already explains the rescue; avoid a second
    // overlapping banner on the same fighter.
  }

  private cutCaptive(c:StoryCaptive){
    if(!this.story||!this.captives.includes(c)||!this.player.alive)return;
    c.ties--;this.burst(c.fighter.x,c.fighter.z,28,8,'#d5bd87',2);this.fx('smash',{vol:.45});
    if(c.ties>0)return;
    const a=rescuedAlly(c.rescue.id),f=allyFighter(a,c.fighter.x,c.fighter.z);
    f.invuln=90;
    this.story.allies.push(a);this.captives=this.captives.filter(o=>o!==c);
    this.fighters.push(f);this.companions.set(f,a.id);this.teams.set(f,0);this.roles.set(f,'hero');
    this.stats.set(f,a.stats);this.brains.set(f,new Brain(this.story.seed+this.story.allies.length*131,ALLY_AI));this.allyAnchors.set(f,{x:f.x,z:f.z});
    this.callouts.push({text:`${f.name.toUpperCase()} JOINS YOU`,f,life:150,max:150,color:'#8ce2bc'});this.fx('pickup');
    // Combat still retries its entrance. A rescue in the cleared GO area is a stable decision.
    if(this.story.gateX!==null){this.commitStoryRecruits();this.checkpointStory();}
    if(!this.story.seenRecruits.includes(a.fighter))this.pendingRecruitScenes.push(a.fighter);
  }

  private freeCaptivesWithMelee(){
    for(const c of [...this.captives])for(const f of this.everyone){
      if((f.cloneOf??f)!==this.player||!this.findHit(f,c.fighter))continue;
      f.hitRegistered=true;f.hitVictims.add(c.fighter);this.cutCaptive(c);break;
    }
  }
  /** Who strikes the victory pose. */
  private winners(): Fighter[] {
    if (this.matchKind === 'duel') return [this.player.alive ? this.player : this.enemy];
    return this.fighters.filter((f) => f.alive);
  }

  private get playerWon(): boolean {
    const mine = this.teamOf(this.player);
    if (!this.fighters.some((f) => f.alive && this.teamOf(f) === mine)) return false;
    return this.stage ? this.story?.complete === true : !this.fighters.some((f) => f.alive && this.teamOf(f) !== mine);
  }

  /** Brawl KOs: a callout over the body (the fight goes on). */
  private announceDowns() {
    for (const f of this.fighters) {
      if (f.alive || this.downSeen.has(f)) continue;
      this.downSeen.add(f);
      this.lastDown = f;
      if (this.stage && this.rivals(this.player, f)) this.stage.wraiths++;
      this.callouts = this.callouts.filter((c) => c.f !== f);
      this.callouts.push({ text: 'K.O.', f, life: 50, max: 50, color: this.tagColor(f) });
      this.fx('hit_crit', { vol: 0.8 });
      this.punchCam([5, -3, 2, 0], [0, 3, -1, 0]);
    }
  }

  /** A brawl ends when one side is left (or yours is down; or the stage's last wave falls). */
  private updateBrawlEnd() {
    if (this.story?.card) return;
    if (this.koTimer === 0) {
      const mine = this.teamOf(this.player);
      const yoursDown = this.story?!this.player.alive:!this.fighters.some((f) => f.alive && this.teamOf(f) === mine);
      const sides = new Set(this.fighters.filter((f) => f.alive).map((f) => this.teamOf(f)));
      if (yoursDown || (this.stage ? this.story?.complete === true : sides.size <= 1)) {
        // Terminal runs cannot be resumed by leaving during the KO presentation.
        if(this.story&&yoursDown&&this.story.difficulty!=='journey'&&!this.storyFinalized){
          recordStoryResult(this.story.score,false,this.story.relics);clearActiveStory();this.storyFinalized=true;
        }
        this.koTimer = RESET_DELAY;
        this.fx('ko');
        this.slowmo = 60;
      }
      return;
    }
    const age = RESET_DELAY - this.koTimer;
    if (age === 18) this.say('announcer_ko', 'ann');
    if (age === 70 && !this.koAnnounced) {
      this.koAnnounced = true;
      this.say(this.playerWon ? 'announcer_youwin' : 'announcer_youlose', 'ann');
    }
    if (--this.koTimer === 1) this.finishBattle();
  }

  /** The result screen: LF2's post-fight table (K.O.s, damage, HP lost, MP used, items). */
  private finishBattle() {
    const won = this.playerWon;
    const st = this.stage;
    this.rememberCompanions();
    const shown = this.fighters.filter((f) => !st || f === this.player || this.roles.get(f) !== 'wraith');
    for(const a of this.story?.allies??[])if(![...this.companions.values()].includes(a.id)){
      const f=allyFighter(a,0,418);this.teams.set(f,0);this.stats.set(f,a.stats);shown.push(f);
    }
    const retryable=!!this.story&&!won&&this.story.difficulty==='journey'&&!!this.storyEntrance;
    if(this.story&&!this.storyFinalized){
      if(retryable){this.storySaved=persistStoryCheckpoint(this.storyEntrance!);}
      else {recordStoryResult(this.story.score,won,this.story.relics);clearActiveStory();this.storyFinalized=true;}
    }
    this.results = {
      kind: this.matchKind,
      retryable,
      outcome: st ? (won ? 'clear' : 'lose') : won ? 'win' : 'lose',
      title: this.story ? (won ? 'The coast lives' : 'The journey is not over') : st ? 'Run ended' : won ? 'Victory' : 'Defeated',
      subtitle: this.story ? (won ? 'At sunrise, the restored bell rings for everyone still here.' : retryable ? 'Your party and build are safe. Retry this encounter from its entrance.' : `Reached Act ${this.story.chapter + 1}: ${CAMPAIGN[this.story.chapter].name}. This run ended; start a fresh run from Act 1. Boss fighters and records remain unlocked.`) : st ? `Fell on wave ${Math.max(1, st.wave)}` : `${MATCH_LABEL[this.matchKind]} · ${this.fighters.length} fighters`,
      seconds: Math.round(this.battleTicks / 60),
      rows: shown.map((f) => ({
        id: rosterKey(f.def), name: f === this.player ? 'You' : f.name, label: this.rowLabel(f), team: this.teamOf(f), you: f === this.player,
        alive: f.alive, color: this.tagColor(f), stats: { ...this.statsOf(f) },
      })),
      wave: st?.cleared,
      wraiths: st?.wraiths,
      storySummary:this.story?{score:this.story.score,challenges:this.story.challenges,relics:this.story.relics.length,difficulty:STORY_DIFFICULTIES[this.story.difficulty].name,rescues:this.story.routes.filter(r=>r==='refuge').length,allies:this.story.allies.length}:undefined,
    };
    this.koTimer = 0;
    for (const f of this.fighters) this.fxStop(`whirl${this.fighters.indexOf(f)}`);
  }

  /** A result row's second line: your character, or whose side the fighter was on. */
  private rowLabel(f: Fighter): string {
    if (f === this.player) return f.def.name;
    const role = this.roles.get(f);
    if (role === 'boss') return f.def.spriteId ? STORY_ENEMIES[f.def.spriteId.replace('enemy-', '') as keyof typeof STORY_ENEMIES]?.description.split('.')[0] ?? 'Boss' : 'Tide Lord'; if (role === 'champion') return 'Champion';
    if (this.teamOf(f) === this.teamOf(this.player)) return 'Ally';
    return this.matchKind === 'ffa' ? 'Rival' : 'Enemy';
  }

  /** Stage mode: waves of Tide Wraiths walk in from the edges of the screen, a few at a time. */
  private updateStage() {
    const st = this.stage!;
    if (st.banner > 0) st.banner--;
    if (this.introTimer > 0 || this.koTimer > 0 || this.story?.card || this.story?.complete || this.storyPeaceful) return;
    // The fallen dissolve back into the sea
    for (const f of [...this.fighters]) {
      if (f.alive || f === this.player || this.teamOf(f) === 0 || f.state !== 'lying' || f.t < 50) continue;
      this.burst(f.x, f.z, 16, 14, f.wraith ? '#8ff0e0' : '#cfefff', 2);
      this.fighters.splice(this.fighters.indexOf(f), 1);
      this.targets.delete(f); this.brains.delete(f); this.roles.delete(f); this.teams.delete(f);
      this.stats.delete(f); this.downSeen.delete(f);
      for (const [owner, target] of this.targets) if (target === f) this.targets.delete(owner);
      if (this.lastFoe === f) this.lastFoe = null;
      if (this.lastDown === f) this.lastDown = null;
    }
    const foes = this.fighters.filter((f) => f.alive && this.teamOf(f) !== 0);
    if (this.story?.gateX !== null && this.story?.gateX !== undefined) {
      if (this.player.alive && this.player.x >= this.story.gateX) this.advanceStory();
      return;
    }
    if (st.breather > 0) {
      if (--st.breather > 0) return;
      const allies=this.storyParty.filter(a=>a.hp>0).length;
      st.queue = this.story ? encounterQueue(this.story.chapter,this.story.encounter,this.story.seed,this.story.routes[this.story.chapter],allies) : endlessWave(st.wave + 1);
      st.reserve=[];
      if(this.story){
        st.queue=applyStoryRouteConsequences(st.queue,this.story.chapter,this.story.encounter,this.story.routes);
        this.objective=createStoryObjective(this.story.chapter,this.story.encounter,this.story.routes);this.objectiveProxies.clear();
        if(this.objective?.kind==='anchors'){this.objectiveWaves=splitObjectiveWaves(st.queue,this.story.routes);st.queue=[];}
      }
      if(this.story&&this.objective?.kind!=='anchors'&&storyEncounter(this.story.chapter,this.story.encounter,this.story.routes[this.story.chapter]).rule==='gauntlet')st.reserve=st.queue.splice(Math.ceil(st.queue.length/2));
      st.wave++; st.banner = 110; st.spawnCd = 0;
      if(this.story){this.spawnStoryCaptive();this.story.metrics={ticks:0,taken:0,guards:0,skills:0};this.checkpointStory();this.storyEntrance=captureStoryCheckpoint(this.story,this.player,this.statsOf(this.player),st,this.battleTicks,rosterKey(this.player.def));}
      this.fx('round_gong');
      return;
    }
    if (st.spawnCd > 0) st.spawnCd--;
    const crowdMax=STAGE_MAX_ON_SCREEN+(this.story?Math.min(3,this.storyParty.filter(a=>a.hp>0).length):0);
    if (st.queue.length && foes.length < crowdMax && st.spawnCd === 0) { this.spawnStageFoe(st.queue.shift()!); st.spawnCd = this.story&&storyEncounter(this.story.chapter,this.story.encounter,this.story.routes[this.story.chapter]).rule==='ambush'?18:36; return; }
    // Wave cleared: a breather and a drink from the sky, then the next wave
    if (!st.queue.length && !foes.length) {
      if(st.reserve.length){
        st.queue=st.reserve;st.reserve=[];st.spawnCd=100;
        this.callouts.push({text:'SECOND PATROL APPROACHING',f:this.player,life:100,max:100,color:'#ffe79e'});return;
      }
      if(this.objective&&!storyObjectiveComplete(this.objective))return;
      st.cleared=st.wave;
      if(this.story&&this.player.alive){
        const story=this.story,e=storyEncounter(story.chapter,story.encounter,story.routes[story.chapter]);
        const fresh=e.boss?unlockStoryBoss(e.boss as BossUnlock):false;
        story.report=encounterReport(e,story.metrics);story.score+=story.report.score;
        if(story.report.challenge){story.challenges++;story.rerolls++;}
        if(story.encounter===1){
          if(story.routes[story.chapter]==='refuge'){this.player.heal(25);this.player.mp=Math.min(this.player.maxMp,this.player.mp+30);}
          else if(story.routes[story.chapter]==='challenge')story.rerolls++;
        }
        const heroUnlocks=this.commitStoryRecruits();
        story.rewardRoll=0;story.card=rewardCard(story,this.player.hp/this.player.maxHp,this.player.ultimateCharge,fresh?e.boss as BossUnlock:undefined);
        story.card.unlockHeroes=heroUnlocks;
        if(story.chapter===4&&story.encounter===3){story.card=specialStoryCard('finale-report','',story);story.card.unlock=fresh?e.boss as BossUnlock:undefined;}
        this.checkpointStory();this.fx('ui_lock');return;
      }
      if(this.story)return;
      st.breather = 150;
      const ground = this.weapons.filter(w => w.state === 'ground');
      if (ground.length >= 6) this.weapons.splice(this.weapons.indexOf(ground[0]), 1);
      this.dropItem(Math.random() < 0.6 ? 'milk' : 'beer', this.player.x + (Math.random() - 0.5) * 240);
    }
  }

  /** One of the wave: enters from just off-screen (the side away from a wall), running at you. */
  private spawnStageFoe(sp: WaveSpawn) {
    const base = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
    const profile = sp.enemy ? STORY_ENEMIES[sp.enemy] : undefined;
    const def = sp.enemy ? storyEnemyDef(sp.enemy) : sp.role === 'wraith' ? wraithDef(base) : sp.role === 'boss' ? bossDef(base) : base;
    const viewW = this.viewW0 / this.camZoom;
    const leftX = this.camX - 50, rightX = this.camX + viewW + 50;
    const left = leftX < 40 ? false : rightX > WORLD_W - 40 ? true : Math.random() < 0.5;
    const x = Math.max(40, Math.min(WORLD_W - 40, left ? leftX : rightX));
    const z = Z_MIN + 10 + Math.random() * (Z_MAX - Z_MIN - 20);
    const name = sp.role === 'boss' && !sp.enemy ? 'Tide Lord' : def.name;
    const f = new Fighter(name, def, x, z, x < this.player.x ? 1 : -1, sp.role === 'boss' && !sp.enemy ? base.altColor : undefined);
    const settings=this.story?STORY_DIFFICULTIES[this.story.difficulty]:null;
    if(this.story&&sp.role==='champion')f.def={...f.def,name:`Elite ${f.name}`};
    if(sp.role==='champion'&&this.story)f.name=f.def.name;
    f.maxHp = f.hp = f.hpCap = Math.round(f.maxHp * (settings?settings.health*actScale(this.story!.chapter).health*(sp.role==='champion'?1.4:1):waveHealthScale(this.stage?.wave ?? 1)));

    if (sp.role === 'wraith') { f.wraith = !sp.enemy; f.mp = profile?.commands.length ? 48 : 0; }
    if (profile?.weapon) { f.weapon = profile.weapon; f.weaponHp = WEAPONS[profile.weapon].durability; }
    if (sp.role === 'boss') { f.mp = f.maxMp; f.ultimateCharge = 65; }
    this.teams.set(f, 1); this.roles.set(f, sp.role);
    this.brains.set(f, new Brain(((this.tick * 31) % 9973) + this.fighters.length * 17, settings?.ai??(sp.role === 'wraith' ? WRAITH_LEVEL[preferences.difficulty] : preferences.difficulty), profile));
    this.fighters.push(f);
    if(f.def.ultimateId){this.say(`${f.def.ultimateId}_intro`,this.slotOf(f));this.fx(`boss_arrive_${f.def.ultimateId}`);}
    this.burst(x, z, 24, 10, sp.role === 'wraith' ? '#8ff0e0' : '#ffe9b0', 2.2); // sea spray as it rises
    if (sp.role !== 'wraith') {
      this.callouts.push({ text: sp.role === 'boss' ? name.toUpperCase() : `CHAMPION · ${def.name.toUpperCase()}`, f, life: 90, max: 90, color: sp.role === 'boss' ? '#ff8d88' : '#ffd75e' });
      this.fx('charge');
    }
  }

  /** Stage banner for the HUD: the wave call, then "wave cleared" during the breather. */
  get stageBanner(): { text: string; k: number } | null {
    const st = this.stage;
    if (!st || this.introTimer > 0 || this.results || this.story?.card) return null;
    if (this.story) return st.banner > 0 ? { text: storyEncounter(this.story.chapter,this.story.encounter,this.story.routes[this.story.chapter]).name.toUpperCase(), k: Math.min(1, st.banner / 20, (110 - st.banner) / 8) } : null;
    if (st.banner > 0) return { text: STORY_BEATS[st.wave - 1] ?? `WAVE ${st.wave}`, k: Math.min(1, st.banner / 20, (110 - st.banner) / 8) };
    if (st.breather > 20 && st.wave > 0) return { text: 'WAVE CLEARED', k: Math.min(1, (150 - st.breather) / 10, (st.breather - 20) / 15) };
    return null;
  }

  /** The HUD's pale damage-lag bar catches up after a beat. */
  private trackLag(f: Fighter) {
    let l = this.lag.get(f);
    if (!l) { l = { v: f.hp, d: 0 }; this.lag.set(f, l); }
    if (f.hp < l.v) { if (l.d > 0) l.d--; else l.v = Math.max(f.hp, l.v - 0.9); }
    else { l.v = f.hp; l.d = 22; }
  }
  private lagOf(f: Fighter) { return this.lag.get(f)?.v ?? f.hp; }

  private static TITLE_ITEMS = ['Story mode', 'Online arena', 'Endless', 'Character test', 'How to play'];

  private updateTitle() {
    if (this.phase === 'adventure' || this.phase === 'setup' || this.menuEl) { this.input1.getIntent(1); this.input2.getIntent(1); return; }
    const i1 = this.input1.getIntent(1);
    this.input2.getIntent(1);
    if (this.phase === 'help') {
      if (i1.attack || i1.jump || i1.defend) this.phase = 'title';
      return;
    }
    if (i1.moveZ !== 0 && i1.moveZ !== this.prevMenuMove) {
      this.titleIndex = (this.titleIndex + i1.moveZ + Game.TITLE_ITEMS.length) % Game.TITLE_ITEMS.length;
      this.fx('ui_move');
    }
    this.prevMenuMove = i1.moveZ;
    if (i1.attack || i1.jump) {
      this.fx('ui_confirm');
      this.activateTitleItem();
    }
  }

  openAdventure() {
    if (this.online) return;
    this.paused = false; this.storyReading=false; this.results = null; this.clearControls(); this.phase = 'adventure';
  }

  openSetup(kind: 'test' | 'stage') {
    if (this.online) return;
    this.setupKind = kind;
    this.paused = false; this.storyReading = false; this.results = null; this.clearControls();
    this.phase = 'setup';
  }

  backFromSelection() {
    if (this.online) return;
    if (preferences.match === 'story') this.openAdventure();
    else this.openSetup(preferences.match === 'stage' ? 'stage' : 'test');
  }

  /** Stable story decisions are saved; reloading a live fight retries its entrance. */
  private checkpointStory(){
    if(!this.story||!this.stage)return;
    this.rememberCompanions();
    const snapshot=captureStoryCheckpoint(this.story,this.player,this.statsOf(this.player),this.stage,this.battleTicks,rosterKey(this.player.def));
    this.storySaved=!!snapshot&&persistStoryCheckpoint(snapshot);
  }

  resumeStory():boolean {
    if(this.online)return false;
    const p=readActiveStory();if(!p)return false;
    preferences.match='story';savePreferences();
    const index=this.roster.findIndex(c=>rosterKey(c)===p.fighter);if(!fighterDef(p.fighter))return false;
    this.pendingStory=p;this.storyDifficulty=p.run.difficulty;this.storyStart=p.run.chapter;
    this.mode='solo';this.input1.setKeymap(SOLO_KEYS);this.p1Sel=Math.max(0,index);
    this.phase='fight';this.paused=false;this.clearControls();this.wins=[0,0];this.reset();return true;
  }

  /** Journey restores a detached entrance, even if local storage is unavailable. */
  retryStoryEncounter():boolean {
    if(!this.story||this.story.difficulty!=='journey'||!this.results?.retryable||!this.storyEntrance)return false;
    const p=validateStoryCheckpoint(this.storyEntrance);if(!p)return false;
    this.pendingStory=p;this.storyDifficulty=p.run.difficulty;this.storyStart=p.run.chapter;
    preferences.match='story';this.mode='solo';this.phase='fight';this.paused=false;this.clearControls();this.reset();return true;
  }

  private commitStoryRecruits():string[] {
    if(!this.story)return [];
    const fresh:string[]=[];
    for(const key of [rosterKey(this.player.def),...this.story.allies.map(a=>a.fighter)])if(unlockStoryHero(key))fresh.push(key);
    return fresh;
  }

  private storyProxy(id:string,x:number,z:number):Fighter {
    let f=this.objectiveProxies.get(id);
    if(!f){f=new Fighter(id,CHARACTERS[3],x,z,1);this.objectiveProxies.set(id,f);}
    f.x=x;f.z=z;f.hp=100;f.invuln=0;f.armored=true;return f;
  }
  private storyTargets():Map<Fighter,string> {
    return new Map(this.objective?objectiveTargets(this.objective).map(p=>[this.storyProxy(p.id,p.x,p.z),p.id]):[]);
  }
  private strikeToken(f:Fighter):object {
    let strike=this.objectiveStrikes.get(f);
    if(!strike||strike.state!==f.state||f.t<strike.t){strike={state:f.state,t:f.t,token:{}};this.objectiveStrikes.set(f,strike);}
    strike.t=f.t;return strike.token;
  }
  private hitStoryProp(id:string,token:unknown){
    if(!this.objective||!hitStoryObjective(this.objective,id,token))return;
    const prop=this.objective.props.find(p=>p.id===id)!;
    this.burst(prop.x,prop.z,26,8,'#d8bd83',2);this.fx(prop.hits?'block':'smash');
  }
  private hitObjectiveMelee(){
    const targets=this.storyTargets();
    for(const f of this.everyone){
      const token=this.strikeToken(f);
      if((f.cloneOf??f)!==this.player)continue;
      for(const [target,id] of targets)if(this.findHit(f,target)){
        f.hitRegistered=true;f.hitVictims.add(target);this.hitStoryProp(id,token);
      }
    }
  }
  private updateStoryEvent(){
    const s=this.story,st=this.stage;if(!s||!st||s.phase!=='campaign'||this.koTimer>0||!this.player.alive)return;
    if(this.pendingRecruitScenes.length&&!s.card){
      const key=this.pendingRecruitScenes.shift()!;
      if(!s.seenRecruits.includes(key)){s.seenRecruits.push(key);s.card=specialStoryCard('recruitment',key,s);return;}
    }
    if(!this.objective||s.card||s.gateX!==null)return;
    for(const i of takeObjectiveWaves(this.objective))st.queue.push(...(this.objectiveWaves[i]??[]));
    const foes=this.fighters.filter(f=>f.alive&&this.teamOf(f)!==0);
    updateStoryObjective(this.objective,{player:this.player,foes,allEnemiesClear:!foes.length&&!st.queue.length&&!st.reserve.length});
    for(const f of storySteamHits(this.objective,this.fighters.filter(f=>this.teamOf(f)===0)))
      this.applyHit(f,{damage:8,fromX:f.x-20,ignoreBlock:true,fall:0,knockdown:false},{x:f.x,y:12},undefined,false);
  }

  private updatePeacefulStory(intent:Intent){
    const s=this.story!;
    this.player.update({...intent,command:null,projectile:false,ultimate:false});
    for(const f of this.fighters)if(f!==this.player){
      if(s.phase==='opening')f.update(followAlly(f,this.player,[...this.companions.keys()].indexOf(f)));
      else f.update(EMPTY_INTENT);
    }
    if (s.phase === 'epilogue' && (s.sceneStep === 'pilot' || s.sceneStep === 'guide')) {
      const guiding = s.sceneStep === 'guide';
      if (guiding) this.boatX = guideSkiff(this.boatX, this.player.x);
      const target = guiding ? BOAT_SLIP : PILOT_LAMP;
      const inReach = Math.abs(this.player.x - target.x) < 55 && Math.abs(this.player.z - target.z) < 42;
      if (intent.attack && inReach && (!guiding || this.boatX >= BOAT_SLIP.x - 32)) {
        s.sceneStep = guiding ? 'berthed' : 'guide';
        if (guiding) s.card = specialStoryCard('epilogue-talk', 'moored', s);
        this.fx('pickup');
        this.clearControls();
        this.checkpointStory();
      }
      return;
    }
    if(!this.bellTarget)this.bellTarget=new Fighter('Harbor bell',CHARACTERS[3],1180,410,1);
    if(this.findHit(this.player,this.bellTarget)||(intent.attack&&Math.abs(this.player.x-1180)<80&&Math.abs(this.player.z-410)<38)){
      this.player.hitVictims.add(this.bellTarget);this.fx('round_gong');this.clearControls();
      if(s.phase==='opening'){s.sceneStep='theft';s.card=specialStoryCard('opening','theft',s);}
      else{s.sceneStep='home';s.card=transitionCard(s);}
      this.checkpointStory();return;
    }

  }
  private beginStoryEpilogue(){
    const s=this.story!;s.phase='epilogue';s.sceneStep='return';s.gateX=null;s.complete=false;
    this.prepareStoryArea();this.arena='harbor';this.player.x=320;this.bellTarget=null;
    // The journey is safe now; companions can stand together for the return.
    this.arrangeHomecoming();
    this.boatX = PILOT_LAMP.x - 40;
    s.card=specialStoryCard('epilogue-talk','return',s);this.checkpointStory();
  }
  private arrangeHomecoming(){
    let index=0;for(const f of this.companions.keys()){f.hp=Math.max(1,f.hp);f.state='idle';f.t=0;f.x=460+index*125;f.z=index%2?445:385;index++;}
  }
  skipStoryWalk(){
    const s=this.story;if(!s||s.card||!this.storyPeaceful)return;
    if(s.phase==='opening'){s.sceneStep='theft';s.card=specialStoryCard('opening','theft',s);}
    else{s.sceneStep='home';s.card=transitionCard(s);}
    this.clearControls();this.checkpointStory();
  }

  /** Remove outgoing attacks and control links before the next story area. */
  private prepareStoryArea(){
    this.rememberCompanions();
    const old=this.player,f=new Fighter('You',old.def,300,418,1),stats=this.statsOf(old);
    f.maxHp=old.maxHp;f.maxMp=old.maxMp;f.hp=old.hp;f.hpCap=old.hpCap;f.mp=old.mp;f.ultimateCharge=old.ultimateCharge;
    f.weapon=old.weapon;f.weaponHp=old.weaponHp;f.weaponUses=old.weaponUses;
    this.player=f;this.enemy=f;this.fighters=[f];
    this.brains.clear();this.targets.clear();this.roles.clear();this.teams.clear();this.teams.set(f,0);
    this.stats.clear();this.stats.set(f,stats);this.downSeen.clear();this.lastFoe=this.lastDown=null;
    this.captives=[];this.companions.clear();this.allyAnchors.clear();this.restoreCompanions();
    this.objective=null;this.objectiveProxies.clear();this.objectiveWaves=[];this.pendingRecruitScenes=[];
    this.projectiles=[];this.hazards=[];this.clones=[];this.weapons=[];
    this.combo=[0,0];this.comboTimer=[0,0];
    if(this.stage){this.stage.queue=[];this.stage.reserve=[];this.stage.breather=1;this.stage.banner=0;}
    if(this.story){this.story.metrics={ticks:0,taken:0,guards:0,skills:0};this.story.report=null;}
  }

  advanceStory(clearInput = true){
    const s=this.story,st=this.stage;
    if(!s||!st||this.phase!=='fight'||this.results||!this.player.alive)return;
    if (clearInput) this.clearControls();
    if(s.card){
      const card=s.card,kind=card.kind;if(['reward','route','camp'].includes(kind))return;
      s.card=null;
      if(kind==='opening'){
        if(card.scene==='theft'){s.phase='campaign';s.sceneStep='bell';this.prepareStoryArea();s.card=chapterCard(s.chapter);}
        else s.sceneStep='bell';
      } else if(kind==='finale-report'){this.beginStoryEpilogue();return;}
      else if(kind==='ending'){
        s.complete=true;saveStoryCheckpoint(s.chapter,rosterKey(this.player.def),true);this.finishBattle();return;
      } else if(kind==='transition')s.card=specialStoryCard('camp-talk','',s);
      else if(kind==='camp-talk')s.card=campCard(s);
      else if(kind==='epilogue-talk')s.sceneStep=card.scene==='return'?'pilot':'home';
      if(kind==='recruitment'&&s.gateX===null)return; // Live combat still reloads its entrance.
      this.checkpointStory();return;
    }
    if(s.gateX===null)return;
    s.gateX=null;
    if(s.chapter===4&&s.encounter===2&&!s.finalCampDone){s.card=specialStoryCard('camp-talk','',s);}
    else if(s.encounter===CAMPAIGN[s.chapter].encounters.length-1){
      if(s.chapter===4){this.beginStoryEpilogue();return;}
      s.card=transitionCard(s);
    }else{
      s.encounter++;this.prepareStoryArea();s.card=s.encounter===1?routeCard(s):encounterCard(s);
    }
    this.checkpointStory();
  }

  chooseStoryRoute(id:RouteId){
    const s=this.story;if(!s||s.card?.kind!=='route'||(id!=='refuge'&&id!=='challenge'))return;
    s.routes[s.chapter]=id;s.card=encounterCard(s);this.clearControls();this.checkpointStory();this.fx('ui_confirm');
  }

  chooseStoryCamp(id:CampId,leaderKey=rosterKey(this.player.def)){
    const s=this.story;if(!s||s.card?.kind!=='camp'||!['mend','attune','train'].includes(id))return;
    if(id==='train'&&relicStacks(s.relics,'edge')>=RELICS.edge.cap)return;
    const currentKey=rosterKey(this.player.def),chosen=s.allies.find(a=>a.fighter===leaderKey);
    if(leaderKey!==currentKey&&!chosen)return;
    this.rememberCompanions();
    if(chosen){
      const old=companionFromFighter(this.player,this.statsOf(this.player));
      const next=allyFighter(chosen,300,418);next.name='You';applyRelicModifiers(next,s.relics);
      s.allies=s.allies.filter(a=>a!==chosen);s.allies.push(old);s.allies=uniqueAllies(s.allies,leaderKey);
      this.player=next;this.fighters=[next];this.teams.set(next,0);this.stats.set(next,{...chosen.stats});
    }
    this.companions.clear();restAllies(s.allies);
    const f=this.player;f.heal(f.maxHp*(id==='mend'?.6:.2));f.mp=f.maxMp;
    if(id==='attune')f.ultimateCharge=Math.min(100,f.ultimateCharge+40);
    if(id==='train'){s.relics.push('edge');applyRelic(f,'edge');discoverStoryRelic('edge');}
    const final=s.chapter===4;
    if(final){s.finalCampDone=true;s.encounter=3;}else{s.chapter++;s.encounter=0;}
    s.gateX=null;this.prepareStoryArea();this.arena=CAMPAIGN[s.chapter].arena;s.card=final?encounterCard(s):chapterCard(s.chapter);
    this.p1Sel=Math.max(0,this.roster.findIndex(d=>rosterKey(d)===leaderKey));
    saveStoryCheckpoint(s.chapter,leaderKey);this.clearControls();this.checkpointStory();this.fx('ui_confirm');
  }

  rerollStoryReward(){
    const s=this.story;if(!s||s.card?.kind!=='reward'||s.rerolls<=0)return;
    const previous=s.card.rewards!,unlock=s.card.unlock;
    const missing=eligibleRelics(this.player.hp/this.player.maxHp,this.player.ultimateCharge,s.relics).filter(id=>!previous.includes(id));
    if(!missing.length)return;
    s.rerolls--;s.rewardRoll++;
    let card=rewardCard(s,this.player.hp/this.player.maxHp,this.player.ultimateCharge,unlock);
    // A reroll must change at least one offered relic.
    for(let i=0;i<20&&card.rewards!.every(id=>previous.includes(id));i++){s.rewardRoll++;card=rewardCard(s,this.player.hp/this.player.maxHp,this.player.ultimateCharge,unlock);}
    if(card.rewards!.every(id=>previous.includes(id)))card.rewards![card.rewards!.length-1]=missing[(s.seed+s.rewardRoll)%missing.length];
    s.card=card;this.checkpointStory();this.fx('ui_move');
  }

  chooseStoryReward(id:RelicId){
    const s=this.story;if(!s||s.card?.kind!=='reward'||!s.card.rewards?.includes(id))return;
    const f=this.player;s.relics.push(id);applyRelic(f,id);discoverStoryRelic(id);
    s.card=null;s.gateX=Math.min(WORLD_W-100,f.x+180);this.clearControls();
    // Cleared areas are safe; no old projectile can hit a player walking to GO.
    this.projectiles=[];this.hazards=[];this.clones=[];for(const ally of this.fighters)ally.burnTicks=0;
    this.callouts.push({text:`${RELICS[id].name.toUpperCase()} ACQUIRED`,f,life:110,max:110,color:'#ffe79e'});
    this.burst(f.x,f.z,40,18,'#f5d78a',3);this.fx('pickup',{vol:.8});this.fx('ui_confirm',{vol:.65});this.checkpointStory();
  }

  beginLocal(kind: 'test' | 'story' | 'stage', chapter = 0) {
    if (this.online) return;
    this.pendingStory=null;
    if(this.storyDifficulty==='tempest'&&!readStorySave()?.completed)this.storyDifficulty='journey';
    // Story runs always begin at Act 1; records and unlocked fighters persist.
    this.storyStart = kind==='story'?0:Math.max(0,Math.min(CAMPAIGN.length-1,chapter));
    preferences.match = kind; savePreferences();
    this.beginMode('solo');
  }

  beginMode(mode: Mode) {
    if (this.online) return;
    this.mode = mode;
    this.input1.setKeymap(mode === 'solo' ? SOLO_KEYS : VS_P1_KEYS);
    this.openSelect();
  }

  activateTitleItem() {
    if (this.titleIndex === 0) this.openAdventure();
    else if (this.titleIndex === 1) this.toggleOnlineMenu();
    else if (this.titleIndex === 2) this.openSetup('stage');
    else if (this.titleIndex === 3) this.openSetup('test');
    else this.phase = 'help';
  }

  chooseFighter(index: number) {
    if (this.phase !== 'select' || this.online === 'client' || index < 0 || index >= this.roster.length) return;
    if (!this.p1Locked) this.p1Sel = index;
    else if (this.mode === 'versus' && !this.p2Locked) this.p2Sel = index;
  }

  confirmSelection() {
    if (this.phase !== 'select') return;
    if (this.online === 'client') {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }));
      return;
    }
    if (!this.p1Locked) {
      this.p1Locked = true;
      this.fx('ui_lock');
      this.say(`${ultimateId(this.roster[this.p1Sel] ?? CHARACTERS[0])}_quote`, 'p1');
      if (!this.twoHumans) {
        this.p2Sel = Math.floor(Math.random() * CHARACTERS.length);
        this.p2Locked = true;
      }
    } else if (this.mode === 'versus' && !this.p2Locked) {
      this.p2Locked = true;
      this.fx('ui_confirm');
      this.say(`${ultimateId(this.roster[this.p2Sel] ?? CHARACTERS[1])}_quote`, 'p2');
    }
  }

  private updateSelect() {
    const i1 = this.input1.getIntent(1);
    const local2 = this.input2.getIntent(1);
    const i2 = this.online === 'host' ? this.net.takeIntent() : local2;

    const stepCursor = (intent: Intent, prev: number, locked: boolean, sel: number) => {
      let next = sel;
      if (!locked && intent.moveX !== 0 && intent.moveX !== prev) {
        next = (sel + intent.moveX + this.roster.length) % this.roster.length;
        this.fx('ui_move');
      }
      return next;
    };
    this.p1Sel = stepCursor(i1, this.prevMove1, this.p1Locked, this.p1Sel);
    this.p2Sel = this.twoHumans
      ? stepCursor(i2, this.prevMove2, this.p2Locked, this.p2Sel)
      : this.p2Sel;
    this.prevMove1 = i1.moveX;
    this.prevMove2 = i2.moveX;

    if (i1.attack && !this.p1Locked) {
      this.p1Locked = true;
      this.fx('ui_lock');
      this.say(`${ultimateId(this.roster[this.p1Sel] ?? CHARACTERS[0])}_quote`, 'p1');
      if (!this.twoHumans) {
        this.p2Sel = Math.floor(Math.random() * CHARACTERS.length);
        this.p2Locked = true;
      }
    }
    if (this.twoHumans && i2.attack && !this.p2Locked) {
      this.p2Locked = true;
      this.fx('ui_confirm');
      this.say(`${ultimateId(this.roster[this.p2Sel] ?? CHARACTERS[1])}_quote`, 'p2');
    }
    // Return to the chosen mode's settings before selecting another fighter.
    if (i1.defend && !this.p1Locked && !this.p2Locked && !this.online && this.tick % 6 === 0) { this.backFromSelection(); return; }
    if (i1.defend && this.p1Locked && this.startTimer < 20) this.p1Locked = false;
    if (this.twoHumans && i2.defend && this.p2Locked && this.startTimer < 20) {
      this.p2Locked = false;
    }

    const ready = this.p1Locked && (!this.twoHumans || this.p2Locked);
    if (ready) {
      if (++this.startTimer >= 45) {
        this.phase = 'fight';
        this.startTimer = 0;
        this.reset();
      }
    } else {
      this.startTimer = 0;
    }
  }

  /**
   * The loose item an ATTACK press would pick up right now: the nearest one at your feet (a little
   * ahead while running). With a rival squared up in punching reach, ATTACK fights instead.
   */
  pickupFor(f: Fighter): WeaponEnt | null {
    const w = findPickup(f, this.weapons);
    if (!w) return null;
    const reach = (f.getSpec('punch1')?.reach ?? 50) + 10;
    const squaredUp = this.fighters.some((o) => o !== f && o.alive && o.hittable && this.rivals(f, o)
      && (o.x - f.x) * f.facing > -8 && Math.abs(o.x - f.x) < reach && Math.abs(o.z - f.z) < 22);
    const ropeInReach=f===this.player&&this.captives.some(c=>Math.abs(c.fighter.x-f.x)<reach&&Math.abs(c.fighter.z-f.z)<22&&(c.fighter.x-f.x)*f.facing>=-8);
    const propInReach=f===this.player&&this.objective&&objectiveTargets(this.objective).some(p=>Math.abs(p.x-f.x)<reach&&Math.abs(p.z-f.z)<28&&(p.x-f.x)*f.facing>=-8);
    return squaredUp||ropeInReach||propInReach ? null : w;
  }

  /** ATTACK over a loose item picks it up instead of punching (walking, standing or on the run). */
  private tryPickup(f: Fighter, intent: Intent): Intent {
    if (f.def.spriteId?.startsWith('enemy-') && (this.roles.get(f)==='boss'||this.roles.get(f)==='wraith')) return intent;
    if (!intent.attack || intent.command) return intent;
    const w = this.pickupFor(f);
    if (!w) return intent;
    this.weapons.splice(this.weapons.indexOf(w), 1);
    f.grab(w.kind, w.hp, w.uses, { x: w.x, z: w.z });
    this.statsOf(f).picks++;
    return { ...intent, attack: false };
  }

  /** Items leave the hand on the throw's release frame; each kind flies its own arc. */
  private spawnThrows() {
    for (const f of this.fighters) {
      if (!f.wantsThrow || !f.thrownKind) continue;
      const kind = f.thrownKind, def = WEAPONS[kind], heavy = def.cls === 'heavy';
      this.weapons.push({
        kind, x: f.x + f.facing * (heavy ? 10 : 24), z: f.z, y: f.y + (heavy ? 62 : 46),
        vx: f.facing * def.throwVx + (f.airMove ? f.vx * 0.3 : 0), vy: def.throwVy,
        state: 'flying', thrower: f, spin: 0, hp: f.weaponHp, uses: f.weaponUses,
      });
      this.fx('throwW');
    }
  }

  /** If a hit knocks someone down, their held item pops loose with whatever is left of it. */
  private dropWeapon(f: Fighter) {
    if (!f.weapon) return;
    this.weapons.push({
      kind: f.weapon, x: f.x - f.facing * 10, z: f.z, y: f.y + 30, vx: -f.facing * 1.5, vy: 3,
      state: 'ground', thrower: null, spin: 0, hp: f.weaponHp, uses: f.weaponUses,
    });
    f.weapon = null;
  }

  /**
   * Apply a hit to `target`, classify the impact from the engine's result, stamp the hit record
   * (the presentation observer spawns every visual from it, on host and guest alike), freeze both
   * fighters and fire the impact cue. `source` is the attacker when there is one (melee, slam).
   */
  private applyHit(target: Fighter, p: HitParams, contact: { x: number; y: number }, source?: Fighter, freezeSource = true, skillHit = false): HitKind {
    const by=source?.cloneOf??source;
    if(this.story){
      if(target===this.player||this.companions.has(target)){const scale=STORY_DIFFICULTIES[this.story.difficulty].damage*actScale(this.story.chapter).damage*(by&&this.roles.get(by)==='champion'?1.15:1);p={...p,damage:target===this.player?storyHitDamage(p.damage*scale,this.story.relics,true):p.damage*scale};}
      else if(by&&this.companions.has(by))p={...p,damage:p.damage*ALLY_DAMAGE*Math.min(1,ALLY_PARTY_SHARE/Math.max(1,this.companions.size))}; // friends help; you carry the fight
      else if(by===this.player)p={...p,damage:storyHitDamage(p.damage,this.story.relics,false,this.roles.get(target)==='boss'||this.roles.get(target)==='champion')};
    }
    const beforeHp = target.hp;
    const previousWindow = target.bellTicks;
    const res = target.takeHit(p);
    const perfectGuard = res === 'blocked' && previousWindow < BELL_WINDOW && target.bellTicks === BELL_WINDOW;
    if(this.story){
      if(target===this.player){this.story.metrics.taken+=Math.max(0,beforeHp-target.hp);if(res==='blocked'){this.story.metrics.guards++;storyGuardReward(target,this.story.relics);}}
      if(by===this.player&&beforeHp>target.hp){
        if(skillHit||source?.cloneOf||(source?.activeMove&&!source.activeMove.ultimate))this.story.metrics.skills++;
        if(beforeHp>0&&!target.alive&&!target.cloneOf)storyKillReward(this.player,this.story.relics);
      }
    }
    if (source && res !== 'blocked') source.creditDamage(beforeHp - target.hp);
    const dealt = Math.max(0, beforeHp - target.hp);
    if (dealt > 0 && !target.cloneOf) {
      this.statsOf(target).taken += dealt;
      if (source) this.statsOf(source).damage += dealt;
      if (source && target.hp <= 0) this.statsOf(source).kills++;
    }
    if (by === this.player && !target.cloneOf) this.lastFoe = target;
    else if (target === this.player && by) this.lastFoe = by;
    if (res === 'none') return 'none';
    const heavyAtk = p.knockdown || p.damage >= 15;
    const k = classifyHit(res, target.hp, p);

    if (res === 'fall') this.dropWeapon(target);
    target.hit = { n: ++target.hitSeq, k: K[k], x: contact.x, y: contact.y };
    const stop = HITSTOP[k];
    target.freeze = stop;
    if (source && !p.slam && freezeSource) source.freeze = (source.state === 'multihit' && !p.knockdown) || (source.sweeping && source.hitVictims.size > 1) ? 3 : stop;

    const cue: Partial<Record<HitKind, string>> = {
      armor: 'armor', chip: heavyAtk || res === 'counter' ? 'block_heavy' : 'block', guardbreak: 'guard_break',
      light: 'hit_light', heavy: 'hit_heavy', launch: 'hit_crit', finisher: 'finisher',
      // ko: nothing here — the 'ko' sample fired in updateFight carries the impact
    };
    if (perfectGuard) this.fx('round_gong');
    else if (cue[k]) this.fx(cue[k]!);

    const connected = k === 'light' || k === 'heavy' || k === 'launch' || k === 'finisher' || k === 'ko';

    if (connected && source) {
      const ai = this.sideOf(source);
      this.combo[ai]++; this.comboTimer[ai] = 50; this.combo[1 - ai] = 0;
    }
    return k;
  }

  /** Blink teleports and slam shockwaves need world knowledge, so the game applies them. */
  private moveHooks(f: Fighter) {
    if (f.wantsBlink) {
      f.wantsBlink = false;
      const other = (this.targets.get(f)?.alive ? this.targets.get(f) : null) ?? this.nearestRival(f);
      if (other) {
        const behind = other.x - other.facing * 42;
        f.x = Math.max(30, Math.min(WORLD_W - 30, behind));
        f.z = other.z;
        f.y = 0; f.vy = 0; // a blink from the air lands behind the target
        f.facing = other.x >= f.x ? 1 : -1;
      }
    }
    if (f.wantsSlam) {
      f.wantsSlam = false;
      if((f.cloneOf??f)===this.player)for(const [target,id] of this.storyTargets())if(Math.hypot(target.x-f.x,(target.z-f.z)*1.5)<(f.activeMove?.radius??90))this.hitStoryProp(id,this.strikeToken(f));
      const m = f.activeMove;
      const radius = m?.radius ?? 90;
      this.fx('slam');
      // The shockwave catches every rival in its ring
      for (const other of this.everyone) {
        if (!this.rivals(f, other) || !other.alive) continue;
        if (Math.abs(other.x - f.x) <= radius && Math.abs(other.z - f.z) <= 40 && other.y < 25) {
          this.applyHit(other, {
            damage: m?.damage ?? 14, fromX: f.x, knockdown: true, launchVy: 7.5, knockVx: 4, guard: 60, fall: 70,
          }, { x: other.x, y: 30 }, f);
        }
      }
    }
  }

  /** Range / active-frame check only — no mutation. The record is applied by applyMelee. */
  private findHit(attacker: Fighter, target: Fighter): MeleeHit | null {
    if (!attacker.canStrike(target)) return null;
    const spec = attacker.attacking!;
    if (spec.reach === 0) return null;

    if (!meleeOverlaps(attacker, target, spec)) return null;

    const state = attacker.state;
    let dmg = attacker.attackDamage();
    let knockVx = spec.knockVx;
    if (state === 'jumpatk' && attacker.dashing) dmg = Math.round(dmg * 1.6); // dash-jump attack
    const launch = spec.launchVy ?? (state === 'uppercut' ? 9.5 : undefined);
    // An iai dash phases through: the target is thrown back the way we came
    const fromX = spec.bothSides && state === 'dashatk' ? attacker.x + attacker.facing * 120 : contactOrigin(attacker, target);
    return {
      attacker, target, spec, dmg, fromX, launch, facing: attacker.facing, state,
      tip: attacker.x + attacker.facing * spec.reach, knockVx,
    };
  }

  private applyMelee(h: MeleeHit) {
    const { spec, target } = h;
    // Contact point: at the blade tip, clamped into the victim's body (never behind it)
    const d = (h.tip - target.x) * h.facing;
    const cx = target.x + h.facing * Math.max(-18, Math.min(4, d));
    const cy = ({ sweep: 12, uppercut: 50, dive: 44, jumpatk: 44 } as Partial<Record<FighterState, number>>)[h.state]
      ?? 36 + (Math.random() - 0.5) * 12;
    const k = this.applyHit(target, {
      damage: h.dmg, fromX: h.fromX, knockdown: spec.knockdown, launchVy: h.launch, ignoreBlock: !!spec.ignoreBlock,
      fall: spec.fall, guard: spec.guard, knockVx: h.knockVx, finisher: h.state === 'finisher' && !h.attacker.launching,
      spike: h.state === 'jumpatk' && spec.launchVy === 0,
    }, { x: cx, y: cy }, h.attacker);
    // Every connected swing wears the weapon down until it breaks in the hand
    const a = h.attacker;
    if (h.state === 'swing' && a.weapon && k !== 'none' && --a.weaponHp <= 0) {
      this.sparks.push({ kind: 'star', x: cx, z: target.z, y: cy, life: 10, max: 10, size: 22, color: '#c8964f', core: '#ffffff' });
      this.burst(cx, target.z, cy, 8, '#a9743c', 2.2);
      this.fx('smash');
      a.weapon = null;
    }
  }

  private updateProjectiles() {
    const rivals = this.rivals, all = this.everyone;
    for (const e of interactProjectiles(this.projectiles, all, rivals)) {
      // A blade sending a shot back, or two shots cancelling out
      const clash = e.kind === 'clash';
      this.sparks.push({ kind: 'star', x: e.x, z: e.z, y: e.y, life: 10, max: 10, size: clash ? 30 : 22, color: clash ? '#ffd27a' : '#bfe8ff', core: '#ffffff' });
      this.burst(e.x, e.z, e.y, 8, clash ? '#ffb347' : '#e0fbff', 2.4);
      this.fx(clash ? 'block_heavy' : 'counter');
      if (clash) this.punchCam([3, -2, 1, 0], []);
    }
    const bound=new Map(this.captives.map(c=>[c.fighter,c])),props=this.storyTargets();
    this.projectiles = advanceProjectiles(this.projectiles, [...all,...bound.keys(),...props.keys()],(a,b)=>bound.has(b)||props.has(b)?(a.cloneOf??a)===this.player:rivals(a,b),
      (p, f) => {const id=props.get(f);if(id){this.hitStoryProp(id,p);return;}const c=bound.get(f);if(c){this.cutCaptive(c);return;}this.applyHit(f, shotHit(p), { x: p.x, y: p.y }, p.owner, true, true); if(p.caster==='sora'||p.caster==='kade')this.fx(`shot_hit_${p.caster}`); if(p.kind==='falcon'){this.burst(p.x,p.z,p.y,12,'#ffdb75',3.2);this.sparks.push({kind:'star',x:p.x,z:p.z,y:p.y,life:9,max:9,size:30,color:'#e7a141',core:'#fff5ca'});}});
  }

  private updateWeapons() {
    const dead: WeaponEnt[] = [];
    const shatter = (w: WeaponEnt) => {
      const color = w.kind === 'box' ? '#c8964f' : w.kind === 'milk' ? '#f4f4f4' : w.kind === 'beer' ? '#c98a2e' : '#a8e6b0';
      this.sparks.push({ kind: 'star', x: w.x, z: w.z, y: Math.max(6, w.y), life: 10, max: 10, size: 20, color, core: '#ffffff' });
      this.burst(w.x, w.z, Math.max(6, w.y), 8, color, 2);
      this.fx('smash');
      dead.push(w);
    };
    for (const w of this.weapons) {
      const def = WEAPONS[w.kind];
      if (w.state === 'ground') {
        if (w.y > 0 || w.vy > 0) {
          w.vy -= GRAVITY;
          w.y = Math.max(0, w.y + w.vy);
          w.x = Math.max(20, Math.min(WORLD_W - 20, w.x + w.vx));
          if (w.y === 0) { w.vx = 0; w.vy = 0; }
        }
        continue;
      }
      // Flying: each kind has its own arc; knives fly almost flat, stones and crates drop fast
      w.x += w.vx;
      w.vy -= def.gravity;
      w.y += w.vy;
      w.spin += w.kind === 'knife' ? 0.25 : def.cls === 'heavy' ? 0.15 : 0.4;
      let struck = false;
      const bound=new Map(this.captives.map(c=>[c.fighter,c])),props=this.storyTargets();
      for (const f of [...this.everyone,...bound.keys(),...props.keys()]) {
        const c=bound.get(f),prop=props.get(f);
        if (f === w.thrower || !f.hittable || ((c||prop)?(w.thrower?.cloneOf??w.thrower)!==this.player:w.thrower&&!this.rivals(w.thrower,f))) continue;
        if (Math.abs(f.x - w.x) < 30 && Math.abs(f.z - w.z) < 28 && w.y > f.y - 10 && w.y < f.y + 70) {
          const fromX = w.x - Math.sign(w.vx) * 50;
          if(prop)this.hitStoryProp(prop,w);
          else if(c)this.cutCaptive(c);
          else this.applyHit(f, { damage: def.throwDamage, fromX, knockdown: true, fall: 70, knockVx: w.kind === 'stone' ? 6 : 4 },
            { x: w.x, y: Math.max(6, w.y - f.y) }, w.thrower ?? undefined, false);
          w.hp -= 2;
          // Bottles and crates shatter; the rest bounce off and can be picked up again
          if (def.breaks || w.hp <= 0) shatter(w);
          else { w.state = 'ground'; w.vx = -Math.sign(w.vx) * 1.5; w.vy = 3; w.thrower = null; }
          struck = true;
          break;
        }
      }
      if (struck) continue;
      if (w.y <= 0) {
        w.y = 0;
        if (def.breaks) shatter(w);
        else { w.state = 'ground'; w.vx *= 0.3; w.vy = w.kind === 'stone' ? 1.5 : 2.5; w.thrower = null; this.fx(w.kind === 'stone' ? 'land' : 'bounce'); }
      }
      if (w.x < -40 || w.x > WORLD_W + 40) dead.push(w);
    }
    this.weapons = this.weapons.filter((w) => !dead.includes(w));
  }

  private maybeSpawnWeapon() {
    if (this.isTest || (this.story&&(this.story.gateX!==null||this.story.card))) return;
    // Brawls rain items twice as often and keep more of them around (LF2's cluttered causeway)
    const brawl = this.matchKind !== 'duel';
    if (this.tick % (brawl ? WEAPON_SPAWN_INTERVAL / 2 : WEAPON_SPAWN_INTERVAL) !== 0) return;
    const loose = this.weapons.filter((w) => w.state === 'ground').length;
    const held = this.fighters.filter((f) => f.weapon).length;
    if (loose + held >= (brawl ? 6 : 3)) return;
    const margin = 120;
    const kind = pickDrop(Math.random());
    this.weapons.push({
      kind, x: margin + Math.random() * (WORLD_W - margin * 2), z: Z_MIN + Math.random() * (Z_MAX - Z_MIN), y: 320,
      vx: 0, vy: 0, state: 'ground', thrower: null, spin: 0, hp: WEAPONS[kind].durability, uses: 1,
    });
  }

  // ---- Presentation observer: derives effects from snapshot-visible fields every drawn frame,
  // so the online guest (which only receives snapshots) sees exactly what the host sees.
  private fxPrev = new WeakMap<Fighter, { state: string; t: number; x:number; z:number; y: number; vx: number; vy: number; seg: number; hitN: number; hidden: boolean; inv: number; ult:number }>();
  private comboShow: Array<{ hits: number; dmg: number; life: number; pop: number }> = [{ hits: 0, dmg: 0, life: 0, pop: 0 }, { hits: 0, dmg: 0, life: 0, pop: 0 }];
  private enragedBosses = new WeakSet<Fighter>();
  private prevKo = 0;
  private burnSeen = new WeakMap<Fighter, number>();

  /** Everything an impact shows, spawned from the victim's hit record only. */
  private impactFx(f: Fighter, hit: NonNullable<Fighter['hit']>) {
    const k = hit.k;
    const light = k === K.light, chip = k === K.chip, armor = k === K.armor;
    const heavy = !light && !chip && !armor; // heavy, launch, finisher, ko, guardbreak
    const attackDir = -f.facing; // a hit victim always faces the attacker
    // Interim 4-point pixel star (Session B-fx replaces it with baked starbursts)
    if (chip || armor) {
      this.sparks.push({ kind: 'star', x: hit.x, z: f.z, y: hit.y, life: 10, max: 10, size: chip ? 16 : 20, color: chip ? '#9fd8ff' : '#8fa0b8', core: '#ffffff' });
    } else {
      // Outlined shards along the blow; heavies add a shockwave, darken the stage for the hitstop,
      // and the biggest blows get an inverted impact frame
      const seed = this.fxSeed++;
      this.sparks.push({ kind: 'shards', x: hit.x, z: f.z, y: hit.y, life: light ? 11 : 16, max: light ? 11 : 16, size: light ? 46 : 74, n: light ? 7 : 11, dir: attackDir, seed, color: light ? '#ffe9a8' : '#ffb21e' });
      if (heavy) {
        this.sparks.push({ kind: 'shock', x: hit.x, z: f.z, y: hit.y, life: 12, max: 12, r: k === K.ko || k === K.finisher ? 96 : 64 });
        const hold = HITSTOP[(Object.keys(K) as HitKind[]).find((name) => K[name] === k) ?? 'heavy'];
        this.dimT = this.dimMax = Math.max(this.dimT, hold + 4);
        if ((k === K.finisher || k === K.guardbreak) && !reducedMotion()) this.invertT = 2;
        if (k === K.launch) {
          this.sparks.push({ kind: 'speed', x: f.x, z: f.z, y: f.y, life: 14, max: 14, dx: 0, dy: -1, seed });
          this.combatCallout(f, 'LAUNCH!');
        }
      }
    }
    // Victim flash (60 Hz ticks); attackers never flash
    const flash = armor ? 0 : chip ? 1 : light ? 3 : 5;
    this.pres.set(f, { flash });
    // Chips
    if (!chip && !armor) this.burst(hit.x, f.z, hit.y, light ? 5 : 10, light ? '#ffffff' : '#ffe27a', light ? 2 : 3.2);
    // HUD bar shake
    if (!chip && !f.cloneOf && (f === this.player || f === this.hudEnemy)) this.barShake[f === this.player ? 0 : 1] = light ? 3 : 6;
    // Camera: a tick on every clean hit, a directional punch on heavies, a vertical one on launches
    if (k === K.light) this.punchCam([2, -1, 0].map((v) => v * attackDir), []);
    else if (k === K.heavy || k === K.finisher || k === K.guardbreak) this.punchCam([7, 5, -3, 2, -1, 0].map((v) => v * attackDir), [0, 2, -1, 0]);
    else if (k === K.launch) this.punchCam([], [0, -9, 6, -3, 1, 0]);
  }

  /** A short shout over a body for combo moments (launch, bounces). Replaces that body's callout. */
  private combatCallout(f: Fighter, text: string) {
    this.callouts = this.callouts.filter((c) => c.f !== f);
    this.callouts.push({ text, f, life: 34, max: 34, color: '#ffb21e', big: true });
  }

  private observeFx(ghostStep: number) {
    // Flash counters age first, so a value set this frame is shown for its full count
    if (this.koFlash > 0) this.koFlash = Math.max(0, this.koFlash-ghostStep);
    if (this.invertT > 0) this.invertT = Math.max(0, this.invertT-ghostStep);
    if (this.dimT > 0) this.dimT = Math.max(0, this.dimT-ghostStep);
    if (this.focus && (this.focus.life -= ghostStep) <= 0) this.focus = null;
    for (const f of [...this.cast, ...this.clones]) { const pr = this.pres.get(f); if (pr && pr.flash > 0) pr.flash = Math.max(0, pr.flash-ghostStep); }
    for (const f of [...this.cast, ...this.clones]) {
      if(f.alive && f.def.ultimateId && this.rivals(this.player,f) && f.hp < f.maxHp*.5 && !this.enragedBosses.has(f)) {
        this.enragedBosses.add(f);
        this.say(`${f.def.ultimateId}_phase`,this.slotOf(f));this.fx(`boss_phase_${f.def.ultimateId}`);
        this.callouts=this.callouts.filter(c=>c.f!==f);
        this.callouts.push({text:'ENRAGED',f,life:90,max:90,color:BOSS_SIGNATURES[f.def.ultimateId].color});
        this.punchCam([],[3,-2,1,0]);
      }
      const prev = this.fxPrev.get(f);
      const cur = { state: f.state, t: f.t, x:f.x, z:f.z, y: f.y, vx: f.vx, vy: f.vy, seg: f.segIndex, hitN: f.hit?.n ?? 0, hidden: f.hidden, inv: f.invuln, ult:f.ultimateAge };
      if (prev) {
        const entered = cur.state !== prev.state;
        const spec = f.attacking;
        // impact: a new hit record
        if (f.hit && f.hit.n !== prev.hitN) { this.impactFx(f, f.hit); if(this.matchState)this.fx(f.hit.k===0?'block':f.hit.k===1?'hit_light':'hit_heavy'); }
        if(cur.ult>=0 && prev.ult<ultimateRelease(ultimateId(f.def)) && cur.ult>=ultimateRelease(ultimateId(f.def))){
          this.fx(`ult_release_${ultimateId(f.def)}`);
          const id=ultimateId(f.def);
          this.punchCam(id==='glasswitch'||id==='kaito'?[4*f.ultimateFacing,-2*f.ultimateFacing,0]:[],id==='warden'||id==='bastion'?[7,-4,2,0]:[3,-1,0]);
          this.dust(f.x,f.z,f.def.id==='bastion'?14:5,3);
        }
        if(f.def.ultimateId==='warden' && prev.ult<110 && cur.ult>=110){this.fx('boss_pulse_warden');this.punchCam([],[6,-3,1,0]);}
        if(f.def.ultimateId==='regent')for(const tick of [99,108,117,126])if(prev.ult<tick && cur.ult>=tick){this.fx('boss_pulse_regent',{vol:.65});this.punchCam([],[3,-1,0]);}
        if(f.def.ultimateId==='sevrin'){
          if(prev.ult<120&&cur.ult>=120){this.fx('boss_pulse_sevrin');this.punchCam([3*f.ultimateFacing,0,0],[]);}
          if(f.state==='pressure'&&spec&&prev.t<spec.startup&&cur.t>=spec.startup){
            this.fx(f.activeMove?.archetype==='fault_needle'?'sevrin_needle':f.activeMove?.archetype==='vice_meridian'?'sevrin_vice':'sevrin_backpressure');
          }
        }
        if(!f.def.ultimateId && f.def.id==='sora' && prev.ult<96 && cur.ult>=96)this.fx('ult_release_sora',{vol:.85});
        // Undertow: the returning surge breaks across the marked lane
        if(f.def.id==='isana' && prev.ult<LEVIATHAN_CRASH && cur.ult>=LEVIATHAN_CRASH){
          const c=ultimateCenter(f);
          this.fx('slam');this.fx('smash');this.punchCam([],[0,9,-6,4,-2,1,0]);this.shake=Math.max(this.shake,10);
          for(let i=-2;i<=2;i++)this.burst(c.x+i*70,c.z,6,10,i%2?'#b9a4ff':'#dff4ff',4.2);
          this.dust(c.x,c.z,16,6);
        }
        if(entered && f.state==='ultimate'){
          this.focus={x:f.x,z:f.z,y:f.y+40,life:44,max:44,seed:this.fxSeed++};this.dimT=this.dimMax=44;
          this.callouts=this.callouts.filter(c=>c.f!==f);
          this.callouts.push({text:ULTIMATES[ultimateId(f.def)].name.toUpperCase(),f,life:60,max:60,color:f.def.fx.aura});
        }
        if(entered && f.state==='powerup'){
          this.callouts=this.callouts.filter(c=>c.f!==f);
          this.callouts.push({text:'FALCON ASCENSION',f,life:66,max:66,color:'#ffda71'});
          this.dust(f.x,f.z,18,5);
        }
        if(f.state==='powerup' && this.crossedFrame(15)){this.dust(f.x,f.z,3,3);this.punchCam([], [2,-1,0]);}
        // move start: a small callout above the head (one per fighter — replaced, never stacked)
        if (entered && MOVE_STATES.has(f.state) && f.activeMove && !MOVE_STATES.has(prev.state as FighterState)) {
          this.callouts = this.callouts.filter((c) => c.f !== f);
          this.callouts.push({ text: f.activeMove.name.toUpperCase(), f, life: 30, max: 30, color: f.def.fx.aura });
        }
        if (f.state === 'multihit' && cur.seg !== prev.seg) {
          const co = this.callouts.find((c) => c.f === f);
          if (co && f.activeMove) { co.text = `${f.activeMove.name.toUpperCase()} x${cur.seg + 1}`; co.life = 30; co.max = 30; }
        }
        if (entered && f.state === 'caught') {
          this.sparks.push({ kind: 'star', x: f.x + f.facing * 10, z: f.z, y: 44, life: 8, max: 8, size: 14, color: '#ffe9b0', core: '#ffffff' });
          this.punchCam([2 * f.facing, -1 * f.facing, 0], []);
        }
        if (f.state === 'throwing' && spec && prev.t < spec.startup && cur.t >= spec.startup) {
          this.dust(f.x, f.z, 8, 2.6);
          this.punchCam([], [0, 3, -1, 0]);
        }
        // Burning: embers rise off the body; ice: a burst when it forms, shards when it breaks
        if (f.burnTicks > 0 && this.crossedFrame(2)) {
          this.particles.push({ x: f.x + (Math.random() - 0.5) * 22, z: f.z, y: f.y + 8 + Math.random() * 30, vx: (Math.random() - 0.5) * 0.6, vy: 1 + Math.random() * 1.2, vz: 0, life: 14, max: 14, size: 3 + Math.random() * 3, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffd25a' });
        }
        if (f.burnTicks > 0 && (this.burnSeen.get(f) ?? 0) === 0) audio.play('burn');
        this.burnSeen.set(f, f.burnTicks);
        if (entered && f.state === 'frozen') { this.burst(f.x, f.z, 36, 10, '#cfefff', 2); audio.play('freeze'); }
        if (entered && prev.state === 'frozen') { this.burst(f.x, f.z, 36, 14, '#e8f8ff', 3); audio.play('shatter'); }
        if (entered && f.state === 'roll') this.dust(f.x, f.z, 6, 2);
        if (f.state === 'rush' && spec && f.t >= spec.startup && this.crossedFrame(2)) {
          this.particles.push({ x: f.x - f.facing * (10 + Math.random() * 14), z: f.z, y: 10 + Math.random() * 40, vx: -f.facing * 0.8, vy: 0.8 + Math.random(), vz: 0, life: 12, max: 12, size: 3 + Math.random() * 3, color: Math.random() < 0.5 ? '#ff7a2a' : '#ffd25a' });
        }
        if (entered && f.state === 'flip') this.sparks.push({ kind: 'ring', x: f.x, z: f.z, y: f.y + 30, life: 10, max: 10, r: 26, color: '#ffffff' });
        // iai cut-line when the dash's active window closes
        if (f.state === 'dashatk' && spec && prev.t < spec.startup + spec.active && cur.t >= spec.startup + spec.active && f.activeMove?.passThrough) {
          this.sparks.push({ kind: 'line', x: f.x - f.facing * 60, z: f.z, y: 40, life: 9, max: 9, len: 120, dir: f.facing, color: '#ffffff' });
        }
        // slam impact: ring + dust + a vertical camera punch
        if ((f.state === 'slam' || f.state==='counterstrike'&&f.activeMove?.archetype==='ironclad_reversal') && spec && cur.t >= spec.startup && (prev.state !== f.state || prev.t < spec.startup)) {
          const radius = f.activeMove?.radius ?? 90;
          this.sparks.push({ kind: 'ring', x: f.x + f.facing * 20, z: f.z, y: 4, life: 14, max: 14, r: radius, color: f.def.fx.aura });
          this.dust(f.x + f.facing * 20, f.z, 16, 5);
          this.punchCam([], [6, -4, 2, -1, 0]);
        }
        // Echo the previous observed position and pose, then draw the crisp current
        // fighter over it. No fake velocity projection during reconnect freezes.
        const trail=motionTrail({state:f.state,frozen:f.freeze>0,hidden:f.hidden,dx:f.x-prev.x,dy:f.y-prev.y,dz:f.z-prev.z,
          advanced:f.t!==prev.t,active:!!spec&&f.animT>=spec.startup&&f.animT<spec.startup+spec.active,tick:f.t});
        if (trail && !entered) {
          const clone = Object.assign(Object.create(Object.getPrototypeOf(f)), f) as Fighter;
          clone.freeze=0;clone.x=prev.x;clone.z=prev.z;clone.y=prev.y;clone.t=prev.t;
          const own=this.ghosts.filter(g=>g.owner===f);
          if(own.length>=3)this.ghosts.splice(this.ghosts.indexOf(own[0]),1);
          this.ghosts.push({f:clone,owner:f,life:trail.life,max:trail.life,alpha:trail.alpha});
          if(this.ghosts.length>24)this.ghosts.shift();
        }
        if (entered && f.state === 'blink') {
          const clone = Object.assign(Object.create(Object.getPrototypeOf(f)), f) as Fighter;
          clone.hidden = false; clone.state = 'idle'; clone.t = 0;
          this.ghosts.push({ f: clone, owner:f, life:10, max:10, alpha:.24 });
        }
        // blink reappearance puff
        if (prev.hidden && !cur.hidden) this.sparks.push({ kind: 'star', x: f.x, z: f.z, y: 40, life: 8, max: 8, size: 20, color: '#c8c8ff', core: '#ffffff' });
        // Combo physics: a spiked body rebounding off the floor, a body bouncing off the stage edge
        if (f.state === 'fall' && prev.vy < -3 && f.vy > 3 && f.y < 6) {
          this.sparks.push({ kind: 'impact', x: f.x, z: f.z, y: 2, life: 16, max: 16, r: 84, upright: false });
          this.combatCallout(f, 'BOUNCE!');
          this.dust(f.x, f.z, 14, 3.2);
          this.punchCam([], [0, 6, -3, 1, 0]);
          this.fx('slam', { vol: 0.7 });
        }
        if (f.state === 'fall' && Math.abs(prev.vx) >= 4 && Math.sign(prev.vx) !== Math.sign(f.vx) && (f.x <= 31 || f.x >= WORLD_W - 31)) {
          this.sparks.push({ kind: 'impact', x: f.x - Math.sign(prev.vx) * -6, z: f.z, y: f.y + 34, life: 16, max: 16, r: 76, upright: true });
          this.combatCallout(f, 'WALL!');
          this.burst(f.x, f.z, f.y + 34, 8, '#ffffff', 3);
          this.punchCam([5 * Math.sign(prev.vx), -3 * Math.sign(prev.vx), 1, 0], []);
          this.fx('hit_heavy', { vol: 0.8 });
        }
        if (entered && f.state === 'airdash') {
          this.sparks.push({ kind: 'speed', x: f.x, z: f.z, y: f.y, life: 10, max: 10, dx: f.facing, dy: 0, seed: this.fxSeed++ });
          this.sparks.push({ kind: 'ring', x: f.x - f.facing * 12, z: f.z, y: f.y + 30, life: 8, max: 8, r: 22, color: '#ffffff' });
          this.fx('jump', { vol: 0.8, rate: 1.3 });
        }
        if (entered && f.state === 'jump' && prev.state === 'finisher') this.sparks.push({ kind: 'speed', x: f.x, z: f.z, y: f.y, life: 10, max: 10, dx: 0, dy: -1, seed: this.fxSeed++ });
        // ground contact: landing, the knockdown bounce, skid puffs, run steps
        const down = f.state === 'fall' || f.state === 'lying';
        if (prev.y > 0 && cur.y === 0) this.dust(f.x, f.z, down ? 12 : 6, 2.4);
        if (f.state === 'fall' && prev.seg === 0 && cur.seg === 1) this.dust(f.x, f.z, 12, 2.4);
        if (entered && f.state === 'land') { this.dust(f.x, f.z, 6, 2.4); this.sparks.push({ kind: 'impact', x: f.x, z: f.z, y: 1, life: 9, max: 9, r: 30, upright: false }); }
        if (entered && f.state === 'jump' && prev.state === 'jumpsquat') { this.dust(f.x, f.z, 4, 2); this.sparks.push({ kind: 'impact', x: f.x, z: f.z, y: 1, life: 9, max: 9, r: 26, upright: false }); }
        // Push-off: a kick of dust (and speed lines when a strike was cancelled into the dash)
        if (entered && f.state === 'run') {
          this.dust(f.x - f.facing * 14, f.z, 4, 2);
          if (['punch1', 'punch2', 'finisher'].includes(prev.state)) this.sparks.push({ kind: 'speed', x: f.x, z: f.z, y: f.y, life: 9, max: 9, dx: f.facing, dy: 0, seed: this.fxSeed++ });
        }
        if (entered && f.state === 'skid') this.dust(f.x + f.facing * 8, f.z, 3, 1.8);
        if (f.state === 'skid' && Math.floor(cur.t / 2) !== Math.floor(prev.t / 2)) this.dust(f.x - f.facing * 12, f.z, 1, 1.4);
        if (f.state === 'run' && Math.floor(cur.t / 6) !== Math.floor(prev.t / 6)) this.dust(f.x - f.facing * 10, f.z, 1, 1.2);
        if (f.state === 'dashatk' && Math.floor(cur.t / 3) !== Math.floor(prev.t / 3)) this.dust(f.x - f.facing * 14, f.z, 1, 1.6);
      }
      this.fxPrev.set(f, cur);
    }
    // KO: flash, camera trauma and the zoom anchor, on both sides, when the timer starts
    if (this.koTimer > 0 && this.prevKo === 0) {
      const loser = this.koLoser;
      if (reducedMotion()) this.koFlash = 2; else this.invertT = 3;
      this.focus = { x: loser.hit ? loser.hit.x : loser.x, z: loser.z, y: loser.hit ? loser.hit.y : 40, life: 60, max: 60, seed: this.fxSeed++ };
      this.dimT = this.dimMax = 60;
      this.hitShake(0.9, -loser.facing);
      this.koAnchor = [loser.hit ? loser.hit.x : loser.x, loser.z - 30];
      if (this.online === 'client') this.slowmo = 0;
    }
    this.prevKo = this.koTimer;
    // Elapsed-time effect physics
    for (const p of this.particles) { p.x += p.vx*ghostStep; p.y = Math.max(0, p.y + p.vy*ghostStep); p.z += p.vz*ghostStep; p.vy -= 0.04*ghostStep; p.vx *= Math.pow(0.94,ghostStep); p.life-=ghostStep; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const gh of this.ghosts) gh.life-=ghostStep;
    this.ghosts = this.ghosts.filter((gh) => gh.life > 0);
    for (const c of this.callouts) c.life-=ghostStep;
    this.callouts = this.callouts.filter((c) => c.life > 0);
    this.sparks = this.sparks.filter((s) => (s.life-=ghostStep) > 0);
    for (let i = 0; i < 2; i++) if (this.barShake[i] > 0) this.barShake[i]=Math.max(0,this.barShake[i]-ghostStep);
    this.shake = Math.max(0, this.shake - 0.04*ghostStep); // trauma decays at the authored 60 Hz rate
    this.shakeT+=ghostStep;
  }

  private get everyoneDrawn(): Fighter[] { return [...this.cast, ...this.clones]; }
  /** Who took the fight-ending blow (the KO zooms on them). */
  private get koLoser(): Fighter {
    if(this.story&&!this.player.alive)return this.player;
    if (this.matchKind !== 'duel' && !this.online) return this.lastDown ?? this.player;
    return this.player.alive ? this.enemy : this.player;
  }

  /** A reflection: the owner's sprite, see-through with a watery sheen; it fades out at the end. */
  private drawClone(ctx: CanvasRenderingContext2D, c: Fighter) {
    drawReflection(ctx,this.displayed(c),this.camX,lookFor(c,(this.pres.get(c)?.flash??0)>0));
  }

  // Sounds for hazards, derived from what is drawn so the online guest hears them too
  private hazardAges = new Map<string, number>();
  private hazardCues() {
    const seen = new Map<string, number>();
    for (const hz of this.hazards) {
      const key = `${hz.kind}:${Math.round(hz.x)}:${Math.round(hz.z)}`;
      const was = this.hazardAges.get(key);
      if (hz.kind === 'geyser' && hz.delay !== undefined && (was ?? -1) < hz.delay && hz.age >= hz.delay) {
        audio.play('freeze'); audio.play('slam', { vol: 0.6 });
        this.burst(hz.x, hz.z, 20, 12, '#e8fbff', 3); this.punchCam([], [0, -4, 2, 0]);
      }
      seen.set(key, hz.age);
    }
    this.hazardAges = seen;
  }

  /** A small bouncing marker over the item your ATTACK would pick up right now. */
  private drawPickupCue(ctx: CanvasRenderingContext2D) {
    if (this.online || !this.player.alive || this.introTimer > 0 || this.koTimer > 0) return;
    const w = this.pickupFor(this.player);
    if (!w) return;
    const shown = this.displayed(w);
    const x = shown.x - this.camX, pulse = Math.sin(this.frameNo * 0.18);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * pulse;
    ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 1.6 / Math.sqrt(this.camZoom);
    ctx.beginPath(); ctx.ellipse(x, shown.z, 19, 6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    const y = shown.z - 32 + Math.round(pulse * 2.5);
    ctx.fillStyle = '#ffd75e'; ctx.strokeStyle = '#1a1206'; ctx.lineWidth = 1.4 / Math.sqrt(this.camZoom); ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x - 8, y - 9); ctx.lineTo(x + 8, y - 9); ctx.lineTo(x, y + 1); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  /** Brawl team rings on the floor under each fighter still standing (drawn before the bodies). */
  private drawRings(ctx: CanvasRenderingContext2D) {
    const zs = 1 / Math.sqrt(this.camZoom);
    for (const f of this.fighters) {
      if (!f.alive) continue;
      const you = f === this.player;
      ctx.save();
      ctx.globalAlpha = you ? 0.95 : 0.75;
      ctx.strokeStyle = this.tagColor(f);
      ctx.lineWidth = (you ? 2.6 : 1.6) * zs;
      ctx.beginPath(); ctx.ellipse(this.displayed(f).x - this.camX, this.displayed(f).z + 1, 21, 6.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  /** Brawl name tags: who is who in the scrum, with a small health bar in each side's colour. */
  private drawTags(ctx: CanvasRenderingContext2D) {
    const zs = 1 / Math.sqrt(this.camZoom);
    // Lay the tags out first: one that would sit on top of another stacks above it
    const tags: Array<{ f: Fighter; x: number; top: number }> = [];
    for (const f of this.fighters) if (f.alive && !f.hidden) tags.push({ f, x: this.displayed(f).x - this.camX, top: this.displayed(f).z - this.displayed(f).y - 84 });
    tags.sort((a, b) => b.top - a.top);
    for (let i = 0; i < tags.length; i++) {
      for (let j = 0; j < i; j++) {
        const o = tags[j];
        if (Math.abs(o.x - tags[i].x) < 46 && Math.abs(o.top - tags[i].top) < 15) { tags[i].top = o.top - 15; j = -1; }
      }
    }
    for (const { f, x, top } of tags) {
      const you = f === this.player, color = this.tagColor(f), role = this.roles.get(f);
      const bw = role === 'boss' ? 48 : 34;
      ctx.save();
      ctx.fillStyle = '#0b1018d0'; ctx.fillRect(x - bw / 2 - 1, top - 1, bw + 2, 5);
      ctx.fillStyle = '#6e2130'; ctx.fillRect(x - bw / 2, top, bw * Math.max(0, Math.max(f.hp, f.hpCap) / f.maxHp), 3);
      ctx.fillStyle = color; ctx.fillRect(x - bw / 2, top, bw * Math.max(0, f.hp / f.maxHp), 3);
      // Wraiths come in crowds: a bar is enough; everyone else is named
      if (role !== 'wraith') {
        const label = you ? 'YOU' : role === 'boss' ? f.name.toUpperCase() : f.def.name.toUpperCase();
        ctx.font = `800 ${Math.round(11 * zs)}px system-ui, sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 3 * zs; ctx.strokeStyle = '#0b1018'; ctx.lineJoin = 'round';
        ctx.strokeText(label, x, top - 3); ctx.fillStyle = color; ctx.fillText(label, x, top - 3);
      }
      ctx.restore();
    }
  }

  /**
   * Size the backing store to the screen: 540 world units tall at any shape (a long phone sees more
   * arena instead of black bars), and sharper where the screen has the pixels (the close camera
   * magnifies sprites).
   */
  private fitBacking() {
    const canvas = this.ctx.canvas;
    const cssW = canvas.clientWidth, cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;
    const aspect = cssW / cssH;
    // Pixel art gains little from a retina backing store. Phones previously drew
    // four times as many pixels, every frame, at the same gameplay resolution.
    const r = this.mobile ? Math.min(1, Math.sqrt(600_000 / (450 * 450 * aspect)))
      : Math.max(1, Math.min(2, Math.round((cssH * (window.devicePixelRatio || 1)) / 225) / 2));
    const h = Math.round(450 * r), w = Math.round(h * aspect);
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w; canvas.height = h;
    this.backing = r;
    this.viewW0 = (540 * w) / h;
    this.ctx.imageSmoothingEnabled = false;
  }

  /** Who the camera frames: you and the fighters around you (the KO'd stay in shot while the KO plays). */
  private cameraSubjects(): { me: Fighter; subjects: Fighter[] } {
    const pool = this.matchFighters.length ? this.matchFighters : this.fighters;
    let me = this.online === 'client' ? this.enemy : this.player;
    // Down and out in a brawl: follow a teammate who is still fighting
    if (!me.alive && this.koTimer === 0) me = pool.find((f) => f.alive && !this.rivals(f, me)) ?? pool.find((f) => f.alive) ?? me;
    const subjects = pool.filter((f) => f === me || ((f.alive || this.koTimer > 0) && Math.abs(f.x - me.x) < CAM_REACH));
    return { me, subjects };
  }

  /**
   * LF2's close view on a phone: zoomed in while fighters are near each other, pulling back as they
   * spread, never wider than the arena. Runs per drawn frame (online guests frame their own view).
   */
  private updateCamera() {
    const now = performance.now();
    const dt = this.camClock ? Math.min(4, (now - this.camClock) / (1000 / 60)) : 1;
    this.camClock = now;
    const ease = (k: number) => 1 - Math.pow(1 - k, dt);
    const { me, subjects } = this.cameraSubjects();
    const [minZoom, maxZoom] = this.mobile ? [1.2, 1.75] : [1, 1.35];
    const zMin = Math.max(minZoom, this.viewW0 / WORLD_W), zMax = Math.max(zMin, maxZoom);
    let lo = Infinity, hi = -Infinity, top = Infinity, low = -Infinity;
    for (const f of subjects) {
      lo = Math.min(lo, f.x); hi = Math.max(hi, f.x);
      top = Math.min(top, f.z - f.y - 96); low = Math.max(low, f.z);
    }
    // Phones keep a wider margin: the stick and the buttons cover the screen's lower corners
    const margin = this.mobile ? CAM_MARGIN + 40 : CAM_MARGIN;
    const want = Math.max(zMin, Math.min(zMax, this.viewW0 / (hi - lo + margin * 2)));
    // Pull back fast so nobody leaves the frame; push in gently
    this.camZoom += (want - this.camZoom) * ease(want < this.camZoom ? 0.14 : 0.035);
    const viewW = this.viewW0 / this.camZoom, viewH = 540 / this.camZoom;
    let x = (lo + hi) / 2 - viewW / 2;
    const edge = this.mobile ? 0.26 : 0.18; // you stay well inside the frame (clear of a phone's buttons)
    x = Math.max(me.x - viewW * (1 - edge), Math.min(me.x - viewW * edge, x));
    x = Math.max(0, Math.min(WORLD_W - viewW, x));
    this.camX += (x - this.camX) * ease(0.1);
    this.camX = Math.max(0, Math.min(WORLD_W - viewW, this.camX));
    // Height: the floor's near edge rests at the bottom; launches lift the view while every foot stays in it
    const y = Math.max(low + 34 - viewH, Math.min(FLOOR_BOTTOM - viewH, top));
    const ty = Math.max(0, Math.min(540 - viewH, y));
    this.camY += (ty - this.camY) * ease(0.1);
    this.camY = Math.max(0, Math.min(540 - viewH, this.camY));
  }

  draw(alpha = 1, elapsedMs = 1000/60) {
    this.renderAlpha = this.paused ? 1 : alpha;
    const deltaTicks = Math.max(0, Math.min(3, elapsedMs/(1000/60)));
    this.previousFrameNo = this.frameNo;
    this.presentationAge += deltaTicks;
    this.frameNo = Math.floor(this.presentationAge);
    beginRenderFrame(deltaTicks);
    this.fitBacking();
    const ctx = this.ctx;
    const w = this.viewW0;
    const h = 540;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.save();
    ctx.scale(VIEW_SCALE * this.backing, VIEW_SCALE * this.backing);

    if (this.phase !== 'fight') { ctx.restore(); return; }

    this.observeFx(deltaTicks);
    this.updateCamera();
    ctx.save();
    // KO trauma shake: deterministic, x-only
    if (this.shake > 0) {
      const s = this.shake * this.shake;
      const envl = Math.exp(-this.shakeT * 0.18) * Math.sin(this.shakeT * 1.9);
      ctx.translate(14 * s * envl * this.shakeDirX, 0);
    }
    // Camera punch: interpolate the authored offsets by real elapsed time
    const punch = this.camPunch.sample(deltaTicks);
    if (punch) ctx.translate(punch[0], punch[1]);
    // The camera: magnify about the view's top-left corner, lifted to the framed height
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(0, -this.camY);

    // KO zoom: ease in on the blow, ease out before the reset
    if (this.koTimer > 0) {
      const loser = this.koLoser;
      const anchor = this.koAnchor ?? [loser.x, loser.z - 30];
      const elapsed = RESET_DELAY - this.koTimer;
      const k = Math.min(1, elapsed / 14) * Math.min(1, Math.max(0, (this.koTimer - 10) / 30));
      const zoom = 1 + 0.3 * k;
      const viewW = this.viewW0 / this.camZoom;
      const fx = Math.max(viewW * 0.2, Math.min(viewW * 0.8, anchor[0] - this.camX)), fy = anchor[1];
      ctx.translate(fx, fy); ctx.scale(zoom, zoom); ctx.translate(-fx, -fy);
    }

    drawBackground(ctx, w, h, this.camX, this.frameNo, this.arena);
    if(this.story?.phase==='epilogue')drawJourneyDawn(ctx,this.camX);
    if(this.story&&!this.storyPeaceful)drawCampaignScenery(ctx,this.story,this.camX,w,this.frameNo);
    if(this.objective){drawStoryObjectiveScenery(ctx,this.objective,this.camX);drawStoryObjectiveGround(ctx,this.objective,this.camX);}
    if (this.story?.phase === 'epilogue') drawPilotBoat(ctx, this.story.sceneStep, this.boatX, this.player, this.camX, this.tick);
    if(this.storyPeaceful)drawHarborResidents(ctx,this.camX,this.story!.routes,this.story!.phase as 'opening'|'epilogue',this.frameNo);
    // Big blows and supers: the stage drops back so the fighters (and focus lines) carry the moment
    if (this.dimT > 0) {
      const k = this.dimT / this.dimMax;
      ctx.fillStyle = `rgba(8,8,12,${0.55 * Math.min(1, k * 2.5)})`;
      ctx.fillRect(-100, -100, w / this.camZoom + 200, 740);
    }
    if (this.focus) {
      this.beginFx(ctx);
      drawFocusLines(this.fxLayer, this.focus.x - this.camX, this.focus.z - this.focus.y, w / this.camZoom, 540, 1 - this.focus.life / this.focus.max, this.focus.seed);
      this.fxLayer.flush(ctx);
    }

    for (const f of this.cast) drawBossTell(ctx, this.displayed(f), this.camX, this.frameNo);
    for(const f of this.cast)drawUltimate(ctx,this.displayed(f),this.camX,true);
    if (!this.matchState && this.matchKind !== 'duel') this.drawRings(ctx);
    for (const hz of this.hazards) drawHazardFloor(ctx, hz, this.camX, this.frameNo);
    this.hazardCues();

    // Afterimages behind everything
    for (const gh of this.ghosts) {
      ctx.save();
      ctx.globalAlpha = trailOpacity(gh.life,gh.max,gh.alpha);
      drawFighter(ctx, gh.f, this.camX, true, gh.f.def.fx.ghost);
      ctx.restore();
    }

    // Depth sort fighters and weapons together: farther (smaller z) drawn first
    const drawables: Array<{ z: number; draw: () => void }> = [
      ...this.cast.map((f) => ({
        z: f.z + (f.state === 'caught' ? 0.5 : 0), // the held victim reads in front of its catcher
        draw: () => drawFighter(ctx, this.displayed(f), this.camX, false, undefined, lookFor(f, (this.pres.get(f)?.flash ?? 0) > 0)),
      })),
      ...this.captives.map(c=>({z:c.fighter.z,draw:()=>drawCaptive(ctx,c,this.camX,this.frameNo)})),
      ...(this.objective?.props??[]).map(p=>({z:p.z,draw:()=>drawStoryObjectiveProp(ctx,p,this.camX)})),
      ...(this.storyPeaceful && !['return','pilot','guide'].includes(this.story!.sceneStep)?[{z:410,draw:()=>drawStoryBell(ctx,this.camX,this.story!.phase as 'opening'|'epilogue',this.frameNo,this.story!.complete||this.story!.card?.kind==='ending')}]:[]),
      ...this.weapons.map((wp) => ({ z: wp.z, draw: () => drawWeapon(ctx, this.displayed(wp), this.camX) })),
      ...this.clones.map((c) => ({ z: c.z, draw: () => this.drawClone(ctx, c) })),
      ...this.hazards.filter((hz) => hz.kind === 'geyser').map((hz) => ({ z: hz.z + 0.2, draw: () => drawGeyserColumn(ctx, hz, this.camX) })),
      ...this.hazards.filter(isPressure).flatMap(hz=>pressureShape(hz).map((p,part)=>({z:p.z+.2,draw:()=>drawPressurePart(ctx,hz,this.camX,part)}))),
    ];
    for (const f of this.everyoneDrawn) if (f.state === 'whirl' && f.activeMove?.pull) drawables.push({ z: f.z + 0.3, draw: () => drawCyclone(ctx, this.displayed(f), this.camX, this.frameNo) });
    drawables.sort((a, b) => a.z - b.z);
    for (const d of drawables) d.draw();
    this.drawSlashes(ctx);
    this.drawPickupCue(ctx);
    for(const f of this.cast){drawUltimate(ctx,this.displayed(f),this.camX,false);drawPrison(ctx,this.displayed(f),this.camX);}
    if (!this.matchState && this.matchKind !== 'duel') this.drawTags(ctx);
    if(this.matchState) this.matchFighters.forEach((f,i)=>{
      const m=this.matchState!.members[i];const self=i===this.matchState!.self;
      ctx.save();ctx.strokeStyle=m.team===0?'#65ceff':'#ff8d88';ctx.lineWidth=self?3:1;
      ctx.beginPath();ctx.ellipse(f.x-this.camX,f.z+3,19,6,0,0,Math.PI*2);ctx.stroke();
      ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle=ctx.strokeStyle;
      ctx.fillText(`${self?'YOU · ':''}${f.name}`,f.x-this.camX,f.z-f.y-82);
      ctx.fillStyle='#101820';ctx.fillRect(f.x-this.camX-20,f.z-f.y-77,40,4);
      ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(f.x-this.camX-20,f.z-f.y-77,40*f.hp/f.maxHp,4);ctx.restore();
    });
    for (const p of this.projectiles) drawProjectile(ctx, this.displayed(p), this.camX);

    // Particles and sparks, rasterised onto the sprite pixel grid
    const L = this.beginFx(ctx);
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.max);
      const r = p.size * (0.5 + 0.5 * a);
      const x = p.x - this.camX, y = p.z - p.y;
      if (r >= 3.5) L.ellipse(x, y, r, r * 0.8, p.color, Math.min(1, a * 1.6));
      else L.dot(x, y, Math.max(1, Math.round(r * 1.3 / TEXEL)), p.color, Math.min(1, a * 1.6));
    }
    for (const s of this.sparks) {
      const sx = s.x - this.camX;
      const sy = s.z - s.y;
      const max = s.max ?? 12;
      const k = 1 - s.life / max; // 0 -> 1 over the life
      if (s.kind === 'star') {
        // 4-point pixel star: grows over the first frames, arms thin out
        const grow = Math.min(1, k * 3 + 0.4);
        const arm = (s.size ?? 24) / 2 * grow;
        const thick = (k < 0.5 ? 3 : k < 0.8 ? 2 : 1) * TEXEL;
        const a = k < 0.6 ? 1 : 0.5;
        L.rect(sx - arm - TEXEL, sy - thick / 2 - TEXEL, arm * 2 + TEXEL * 2, thick + TEXEL * 2, INK, a);
        L.rect(sx - thick / 2 - TEXEL, sy - arm - TEXEL, thick + TEXEL * 2, arm * 2 + TEXEL * 2, INK, a);
        L.rect(sx - arm, sy - thick / 2, arm * 2, thick, s.color ?? '#ffe27a', a);
        L.rect(sx - thick / 2, sy - arm, thick, arm * 2, s.color ?? '#ffe27a', a);
        L.dot(sx, sy, Math.max(2, Math.round((s.size ?? 24) / 6 / TEXEL * (1 - k * 0.5))), s.core ?? '#ffffff', a);
      } else if (s.kind === 'shards') {
        drawShards(L, sx, sy, k, s.dir ?? 1, s.size ?? 40, s.n ?? 6, s.seed ?? 1, s.color ?? '#ffe9a8');
      } else if (s.kind === 'shock') {
        drawShock(L, sx, sy, k, s.r ?? 50);
      } else if (s.kind === 'impact') {
        drawImpactRing(L, sx, sy, k, s.r ?? 60, !!s.upright);
      } else if (s.kind === 'speed') {
        drawSpeedLines(L, sx, sy, k, s.dx ?? 1, s.dy ?? 0, s.seed ?? 1);
      } else if (s.kind === 'ring') {
        const r = (s.r ?? 50) * (0.2 + 0.8 * k), th = 4 * (1 - k) + TEXEL;
        L.ellipse(sx, sy, r, r * 0.35, s.color ?? '#ffffff', 1 - k, Math.max(0, 1 - th / (r * 0.35)));
      } else if (s.kind === 'line') {
        const len = (s.len ?? 100) * (s.dir ?? 1);
        L.line(sx, sy, sx + len, sy - 6, TEXEL * 4, INK, 1 - k);
        L.line(sx, sy, sx + len, sy - 6, TEXEL * 2, s.color ?? '#ffffff', 1 - k);
      }
    }
    L.flush(ctx);

    if (this.storyBubble && this.storyBubble.until > this.tick && this.story && !this.story.card && !this.results) {
      const f = this.displayed(this.player);
      const x = f.x - this.camX;
      const y = f.z - f.y - 116;
      ctx.save();
      ctx.font = '600 12px system-ui';
      const width = ctx.measureText(this.storyBubble.line).width + 18;
      const left = Math.max(4, Math.min(this.viewW0 / this.camZoom - width - 4, x - width / 2));
      ctx.fillStyle = '#102330ef';
      ctx.beginPath();
      ctx.roundRect(left, y - 20, width, 24, 6);
      ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 5, y + 3); ctx.lineTo(x, y + 9); ctx.lineTo(x + 4, y + 3); ctx.fill();
      ctx.fillStyle = '#faf0dc';
      ctx.textAlign = 'left';
      ctx.fillText(this.storyBubble.line, left + 9, y - 4);
      ctx.restore();
    }
    // Callouts above heads: pixel lettering, one font pixel per sprite pixel
    for (const c of this.callouts) {
      if (c.life % 4 < 2 && c.life < 10) continue; // blink out, arcade style
      const x = this.displayed(c.f).x - this.camX + c.f.facing * 12;
      const y = this.displayed(c.f).z - this.displayed(c.f).y - 96;
      const m = ctx.getTransform();
      const cell = Math.max(1, Math.round(Math.hypot(m.a, m.b) * TEXEL)) * (c.big ? 2 : 1);
      const img = pixelText(c.text, cell, '#ffffff', INK, c.color);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(img, Math.round(m.a * x + m.e - img.width / 2), Math.round(m.d * y + m.f - img.height));
      ctx.restore();
    }

    ctx.restore();
    if (this.koFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(0, 0, w, h);
    }
    if (this.invertT > 0) invertFrame(ctx, w, h);
    if (this.koTimer > 0) {
      const age = RESET_DELAY - this.koTimer;
      const bars = 48 * Math.min(1, age / 12) * Math.min(1, this.koTimer / 12);
      ctx.fillStyle = '#0b0e16';
      ctx.fillRect(0, 0, w, bars); ctx.fillRect(0, h - bars, w, bars);
      ctx.fillStyle = `rgba(20,10,30,${0.3 * Math.min(1, age / 20)})`; ctx.fillRect(0, 0, w, h);
    }
    this.drawHud(ctx, w);
    this.drawComboCounters(ctx, w, deltaTicks);
    ctx.restore();
  }

  /** A white crescent sweeps out of every basic strike while it is live (and a beat after). */
  private drawSlashes(ctx: CanvasRenderingContext2D) {
    const L = this.beginFx(ctx);
    for (const f of this.everyoneDrawn) {
      if (f.hidden || !f.alive && f.state !== 'finisher') continue;
      const kind = slashFor(f), spec = f.attacking;
      if (!kind || !spec || SHEET_TRAIL_WEAPONS.has(f.def.weaponClass)) continue; // swords draw their sheet trail
      const span = spec.active + 3;
      const t = f.animT - spec.startup;
      if (t < 0 || t >= span) continue;
      const d = this.displayed(f);
      const reach = Math.min(110, spec.reach);
      const sx = d.x - this.camX + f.facing * reach * 0.4, sy = d.z - d.y - (kind === 'launch' ? 44 : kind === 'spike' ? 30 : 38);
      drawSlash(L, sx, sy, (t + (f.freeze > 0 ? 0 : this.renderAlpha)) / span, f.facing, reach, kind, f.def.fx.aura);
    }
    L.flush(ctx);
  }

  /** Start a pixel-effects pass covering what the camera currently shows. */
  private beginFx(ctx: CanvasRenderingContext2D) {
    const inv = ctx.getTransform().inverse();
    const a = inv.transformPoint({ x: 0, y: 0 }), b = inv.transformPoint({ x: ctx.canvas.width, y: ctx.canvas.height });
    this.fxLayer.begin(Math.min(a.x, b.x) - 40, Math.min(a.y, b.y) - 40, Math.max(a.x, b.x) + 40, Math.max(a.y, b.y) + 40);
    return this.fxLayer;
  }

  /**
   * The combo counter: "12 HITS" over "184 DMG" on the attacker's side, read from the victim's
   * combo fields (snapshot-visible, so the online guest sees the same). It lingers after the drop.
   */
  private drawComboCounters(ctx: CanvasRenderingContext2D, w: number, dt: number) {
    const brawl = this.matchKind !== 'duel' && !this.online;
    const victims: [Fighter | null, Fighter | null] = [
      brawl ? (this.lastFoe && this.rivals(this.player, this.lastFoe) ? this.lastFoe : null) : this.enemy,
      this.player,
    ];
    for (let side = 0; side < 2; side++) {
      const v = victims[side], show = this.comboShow[side];
      if (v && v.comboHits >= 2) {
        if (v.comboHits > show.hits || show.life < 50) show.pop = v.comboHits !== show.hits ? 8 : show.pop;
        show.hits = v.comboHits; show.dmg = Math.round(v.comboDmg); show.life = 50;
      } else if (show.life > 0) show.life = Math.max(0, show.life - dt);
      if (show.pop > 0) show.pop = Math.max(0, show.pop - dt);
      if (show.life <= 0 || show.hits < 2) continue;
      if (show.life < 12 && Math.floor(show.life) % 4 < 2) continue; // blinks out as it expires
      const left = side === 0;
      const m = ctx.getTransform(), unit = m.a; // canvas pixels per view unit
      const x = Math.round((left ? 28 : w - 28) * unit), y = Math.round((this.mobile ? 214 : 112) * unit); // phones: below the bars and the practice toolbar
      // Tiers: white, then gold at 5, then red at 10; a fresh hit kicks the number up a size
      const tier = show.hits >= 10 ? ['#ff6a4a', '#b8173a'] : show.hits >= 5 ? ['#ffe27a', '#ff8a1e'] : ['#ffffff', '#8fd3ff'];
      const cell = Math.max(2, Math.round(unit * 6.4 * (1 + 0.3 * (show.pop / 8))));
      const kick = show.pop > 5 ? Math.round(unit * 2) * (Math.floor(show.pop) % 2 ? 1 : -1) : 0;
      const num = pixelText(String(show.hits), cell, tier[0], INK, tier[1]);
      const hits = pixelText('HITS', Math.max(1, Math.round(unit * 2.6)), '#ffffff', INK, '#b8bccc');
      const dmg = pixelText(`${show.dmg} DMG`, Math.max(1, Math.round(unit * 1.9)), '#ff6a4a', INK);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.imageSmoothingEnabled = false;
      const nx = left ? x + kick : x - num.width + kick, top = y - num.height;
      ctx.drawImage(num, nx, top);
      ctx.drawImage(hits, left ? nx + num.width - cell : nx - hits.width + cell, y - hits.height - cell);
      ctx.drawImage(dmg, left ? x : x - dmg.width, y);
      ctx.restore();
    }
  }

  // --- Online play ------------------------------------------------------------

  toggleOnlineMenu() {
    if (this.menuEl) {
      if (!this.matchmaking.active) this.matchmaking.close();
      this.menuEl.remove(); this.menuEl = null;
      document.getElementById('interface')?.removeAttribute('inert');
      this.menuFocus?.focus(); return;
    }
    this.menuFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.getElementById('interface')?.setAttribute('inert', '');
    const el = document.createElement('div');
    el.id = 'online-dialog';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'queue-heading');
    el.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;'
      + 'background:rgba(0,0,0,0.78);z-index:110;font-family:system-ui,sans-serif;color:#fff';
    document.body.appendChild(el); this.menuEl = el;
    let mode: '1v1' | '3v3' | null = null;
    let fighter = CHARACTERS[this.p1Sel]?.id ?? CHARACTERS[0].id;
    const refresh = () => {
      const busy = this.matchmaking.searching || !!this.online;
      el.querySelectorAll<HTMLButtonElement>('[data-queue], [data-online-fighter], [data-queue-confirm], [data-queue-back]').forEach(b => b.disabled = busy);
      const cancel = el.querySelector<HTMLButtonElement>('#net-leave');
      if (cancel) cancel.textContent = this.online ? 'Leave match' : this.matchmaking.searching ? 'Cancel search' : 'Close';
    };
    const render = () => {
      const def = CHARACTERS.find(c => c.id === fighter)!;
      el.innerHTML = `<div class="queue-card"><span class="eyebrow">ONLINE ARENA · ${mode ? '02 / YOUR FIGHTER' : '01 / MATCH TYPE'}</span><h2 id="queue-heading" tabindex="-1">${mode ? 'Choose your fighter.' : 'How will you fight?'}</h2>
        ${mode ? `<div class="queue-chosen-mode"><strong>${mode === '1v1' ? '1v1 duel' : '3v3 team battle'}</strong><button data-queue-back>← Change mode</button></div><p>${mode === '1v1' ? 'Face one player in a head-to-head duel.' : 'Join two teammates and take on another team.'} Pick your fighter, then find a match.</p>
        <div class="queue-roster" role="group" aria-label="Online fighters">${CHARACTERS.map(c => `<button data-online-fighter="${c.id}" aria-pressed="${c.id === fighter}" aria-label="Select ${c.name}"><img src="${portraitSource(c.id)}" alt="" width="80" height="80"><strong>${c.name}</strong></button>`).join('')}</div>
        <div class="queue-fighter-detail"><strong>${def.name}</strong><span>${def.tagline}</span></div><button class="primary" data-queue-confirm>Find ${mode} match →</button>` : `<p>Choose a match type first. Your fighter comes next.</p><div class="queue-modes"><button data-queue="1v1"><strong>1v1 duel</strong><span>One opponent. One winner.</span><small>Choose fighter →</small></button><button data-queue="3v3"><strong>3v3 teams</strong><span>Six players. Two teams.</span><small>Choose fighter →</small></button></div>`}
        <div id="net-status" role="status" aria-live="polite">${this.online ? 'You are in an online match.' : mode ? 'Ready when you are.' : 'Match type → Fighter → Find a match'}</div><button id="net-leave">Close</button></div>`;
      refresh();
    };
    this.matchmaking.onStatus = text => {
      const status = el.querySelector<HTMLElement>('#net-status');
      if (status) status.textContent = text;
      refresh();
    };
    el.addEventListener('click', event => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
      if (!button || button.disabled) return;
      if (button.dataset.queue) {
        mode = button.dataset.queue as '1v1' | '3v3'; render();
        el.querySelector<HTMLElement>('#queue-heading')?.focus();
      } else if (button.dataset.onlineFighter) {
        fighter = button.dataset.onlineFighter; render();
        el.querySelector<HTMLButtonElement>(`[data-online-fighter="${fighter}"]`)?.focus();
      } else if (button.hasAttribute('data-queue-back')) {
        mode = null; render(); el.querySelector<HTMLButtonElement>('[data-queue]')?.focus();
      } else if (button.hasAttribute('data-queue-confirm') && mode) {
        this.matchmaking.join(mode, fighter); refresh();
        el.querySelector<HTMLButtonElement>('#net-leave')?.focus();
      } else if (button.id === 'net-leave') {
        if (this.online) { this.leaveOnline('You left the match'); this.toggleOnlineMenu(); }
        else if (this.matchmaking.searching) {
          this.matchmaking.close(); refresh();
          el.querySelector<HTMLElement>('#net-status')!.textContent = 'Search cancelled. Choose a fighter or try again.';
          el.querySelector<HTMLButtonElement>('[data-queue-confirm]')?.focus();
        } else this.toggleOnlineMenu();
      }
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.toggleOnlineMenu(); }
      if (e.key === 'Tab') {
        const controls = Array.from(el.querySelectorAll<HTMLElement>('button:not(:disabled)'));
        const first = controls[0], last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    });
    render(); el.querySelector<HTMLElement>('#queue-heading')?.focus();
  }

  private startOnline() {
    this.online = this.net.role;
    this.mode = 'solo';
    this.matchKind = 'duel'; this.results = null; this.stage = null; this.story = null; // online fights are duels / queued team matches
    this.input1.setKeymap(SOLO_KEYS);
    this.openSelect();
    if (this.menuEl) { this.menuEl.remove(); this.menuEl = null; }
    document.getElementById('interface')?.removeAttribute('inert');
    this.notice = this.online === 'host' ? 'Friend connected — pick your fighters' : 'Connected — pick your fighter';
    this.noticeTimer = 240;
  }

  private leaveOnline(reason: string) {
    this.matchmaking.close();this.matchState=null;this.matchFighters=[];this.paused=false;this.clearControls();
    this.net.close();
    this.online = null;
    this.openTitle();
    this.notice = reason;
    this.noticeTimer = 240;
  }

  private snapshot(): Snapshot {
    const fs = [this.player, this.enemy];
    const snapF = (f: Fighter) => ({
      id: f.def.id, name: f.name, color: f.color,
      x: f.x, z: f.z, y: f.y, vx: f.vx, vy: f.vy, facing: f.facing,
      hp: f.hp, maxHp: f.maxHp, mp: f.mp, ultimateCharge: f.ultimateCharge, ultimate: f.isUltimate, powerTicks:f.powerTicks,bellTicks:f.bellTicks,bellCast:f.bellCast,empowered:f.activeMove?.empowered,ultimateAge:f.ultimateAge,ultimateX:f.ultimateX,ultimateZ:f.ultimateZ,ultimateFacing:f.ultimateFacing,slowTicks:f.slowTicks,prisonTicks:f.prisonTicks, state: f.state, t: f.t, gaitPhase:f.gaitPhase, freeze: f.freeze, weapon: f.weapon, pickupX: f.pickupX, pickupZ: f.pickupZ,
      move: f.moveCmd, seg: f.segIndex, hidden: f.hidden, armored: f.armored,
      inv: f.invuln, hit: f.hit, cap: f.hpCap, burn: f.burnTicks, xh: f.extraHits,
      cs: f.chainStep, ac: f.airChain, ch: f.comboHits, cd: f.comboDmg,
    });
    return {
      phase: this.phase === 'fight' ? 'fight' : 'select', p1Sel: this.p1Sel, p2Sel: this.p2Sel,
      p1Locked: this.p1Locked, p2Locked: this.p2Locked, starting: this.startTimer > 0,
      introTimer: this.introTimer,
      wins: [this.wins[0], this.wins[1]], koTimer: this.koTimer, camX: this.camX, shake: this.shake, combo: [this.combo[0], this.combo[1]],
      f: [snapF(this.player), snapF(this.enemy)],
      pr: this.projectiles.map((p) => ({ x: p.x, z: p.z, y: p.y, vx: p.vx, radius: p.radius, core: p.core, glow: p.glow, shape: p.shape, caster: p.caster, kind: p.kind, phase: p.phase, owner: (fs.indexOf(p.owner) as 0 | 1) })),
      w: this.weapons.map((w) => ({ kind: w.kind, x: w.x, z: w.z, y: w.y, vx: w.vx, vy: w.vy, state: w.state, spin: w.spin, thrower: (w.thrower ? fs.indexOf(w.thrower) : -1) as -1 | 0 | 1 })),
      sp: [], // presentation is derived from fighter state on both sides now
      ev: this.events,
    };
  }

  private applySnapshot(s: Snapshot) {
    const restore = (cur: Fighter, snap: Snapshot['f'][0]) => {
      let f = cur;
      if (f.def.id !== snap.id || f.name !== snap.name) {
        f = new Fighter(snap.name, CHARACTERS.find((c) => c.id === snap.id)!, snap.x, snap.z, snap.facing, snap.color);
      }
      f.x = snap.x; f.z = snap.z; f.y = snap.y; f.vx = snap.vx; f.vy = snap.vy; f.facing = snap.facing;
      f.hp = snap.hp; f.maxHp = snap.maxHp; f.mp = snap.mp; f.ultimateCharge = snap.ultimateCharge ?? 0; f.powerTicks = snap.powerTicks ?? 0; f.bellTicks=snap.bellTicks??0; f.bellCast=snap.bellCast??0; f.ultimateAge=snap.ultimateAge??-1;f.ultimateX=snap.ultimateX??snap.x;f.ultimateZ=snap.ultimateZ??snap.z;f.ultimateFacing=snap.ultimateFacing??snap.facing;f.slowTicks=snap.slowTicks??0;f.prisonTicks=snap.prisonTicks??0; f.state = snap.state as Fighter['state'];
      f.t = snap.t; f.gaitPhase = snap.gaitPhase ?? 0; f.freeze = snap.freeze; f.weapon = snap.weapon as Fighter['weapon']; f.color = snap.color;
      f.pickupX = snap.pickupX ?? snap.x; f.pickupZ = snap.pickupZ ?? snap.z;
      f.moveCmd = snap.move; f.activeMove = snap.move ? (snap.empowered ? bellMove(f.def.kit[snap.move]) : f.def.kit[snap.move]) : null;
      f.segIndex = snap.seg; f.hidden = snap.hidden; f.armored = snap.armored;
      f.invuln = snap.inv; f.hit = snap.hit; f.hpCap = snap.cap ?? snap.hp; f.burnTicks = snap.burn ?? 0; f.extraHits = snap.xh ?? 0;
      f.chainStep = snap.cs ?? 0; f.airChain = snap.ac ?? 0; f.comboHits = snap.ch ?? 0; f.comboDmg = snap.cd ?? 0;
      return f;
    };
    this.player = restore(this.player, s.f[0]);
    this.enemy = restore(this.enemy, s.f[1]);
    const fs = [this.player, this.enemy];
    this.fighters = fs;
    this.introTimer = s.introTimer ?? 0;
    this.phase = s.phase; this.p1Sel = s.p1Sel; this.p2Sel = s.p2Sel;
    this.p1Locked = s.p1Locked; this.p2Locked = s.p2Locked; this.startTimer = s.starting ? 1 : 0;
    this.wins = s.wins; this.koTimer = s.koTimer; this.shake = s.shake; this.combo = s.combo; // the camera frames locally
    this.projectiles = s.pr.map((p) => ({ ...p, owner: fs[p.owner], life: 1, damage: 0 }));
    this.weapons = s.w.map((w) => ({ ...w, hp: 1, uses: 1, thrower: w.thrower < 0 ? null : fs[w.thrower] }));
    // Event strings: 'v:<slot>:<name>' | 'loop:<name>:<key>' | 'stop:<key>' | '<sfx>' (parsed by prefix, never split)
    for (const ev of s.ev) {
      if (ev.startsWith('v:')) {
        const r = ev.slice(2); const i = r.indexOf(':');
        audio.voice(r.slice(i + 1), { slot: r.slice(0, i) as VoiceSlot });
      } else if (ev.startsWith('loop:')) {
        const r = ev.slice(5); const i = r.indexOf(':');
        audio.playLoop(r.slice(0, i), r.slice(i + 1));
      } else if (ev.startsWith('stop:')) audio.stopLoop(ev.slice(5));
      else audio.play(ev);
    }
  }

  private drawHud(ctx: CanvasRenderingContext2D, w: number) {
    ctx.textAlign = 'center';
    if (this.introTimer > 0 && this.phase === 'fight') {
      const round = this.wins[0] + this.wins[1] + 1;
      const duel = this.matchKind === 'duel';
      if (round === 1 && !this.mobile && duel) {
        const line = (f: Fighter, other: Fighter) =>
          f.def.lore.rivalry && f.def.lore.rivalry.target === other.def.id ? f.def.lore.rivalry.line : f.def.lore.intro;
        ctx.font = 'italic 13px system-ui, sans-serif';
        ctx.textAlign = 'left'; ctx.fillStyle = this.player.def.fx.accent;
        ctx.fillText(`“${line(this.player, this.enemy)}”`, 24, 80);
        ctx.textAlign = 'right'; ctx.fillStyle = this.enemy.def.fx.accent;
        if (this.introTimer < 70) ctx.fillText(`“${line(this.enemy, this.player)}”`, w - 24, 80);
        ctx.textAlign = 'center';
      }
      const fight = this.introTimer <= 35;
      const call = this.story ? CAMPAIGN[this.story.chapter].name.toUpperCase() : this.stage ? 'ENDLESS WAVES' : duel ? (round >= 3 ? 'FINAL ROUND' : `ROUND ${round}`) : MATCH_LABEL[this.matchKind].toUpperCase();
      const label = fight ? 'FIGHT!' : call;
      const k = fight ? Math.min(1, (35 - this.introTimer) / 6) : Math.min(1, ((duel ? 100 : 70) - this.introTimer) / 8);
      ctx.save();
      ctx.translate(w / 2, 230);
      ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
      ctx.globalAlpha = k;
      ctx.font = '36px "Kessai Pixel", monospace';
      ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = '#0b0b0e';
      ctx.strokeText(label, 0, 16);
      ctx.fillStyle = fight ? '#d98165' : '#f4eddb';
      ctx.fillText(label, 0, 16);
      ctx.restore();
    }

    // Stage calls: the next wave, then "wave cleared" while you catch your breath
    const banner = this.stageBanner;
    if (banner) {
      ctx.save();
      ctx.translate(w / 2, 200);
      ctx.globalAlpha = Math.max(0, banner.k);
      ctx.scale(0.8 + 0.2 * banner.k, 0.8 + 0.2 * banner.k);
      ctx.font = '30px "Kessai Pixel", monospace';
      ctx.lineWidth = 7; ctx.strokeStyle = '#0b0b0e'; ctx.lineJoin = 'round';
      ctx.strokeText(banner.text, 0, 0);
      ctx.fillStyle = banner.text === 'WAVE CLEARED' ? '#94c3b5' : '#dfbd78';
      ctx.fillText(banner.text, 0, 0);
      ctx.restore();
    }
    if (this.koTimer > 0 && this.matchKind !== 'duel') {
      // Brawl: the last blow, then the verdict; the result table follows
      const age = RESET_DELAY - this.koTimer;
      const slam = Math.min(1, age / 8);
      const won = this.playerWon;
      ctx.save();
      ctx.translate(w / 2, 232);
      ctx.scale(3 - 2 * slam, 3 - 2 * slam);
      ctx.globalAlpha = Math.min(1, age / 4);
      ctx.font = '42px "Kessai Pixel", monospace';
      ctx.lineWidth = 8; ctx.strokeStyle = '#0b0b0e'; ctx.lineJoin = 'round';
      const word = this.stage ? (won ? 'STAGE CLEAR' : 'SWEPT AWAY') : won ? 'VICTORY' : 'DEFEATED';
      ctx.strokeText(age < 40 ? 'K.O.' : word, 0, 0);
      ctx.fillStyle = won ? '#dfbd78' : '#df8b79';
      ctx.fillText(age < 40 ? 'K.O.' : word, 0, 0);
      ctx.restore();
    } else if (this.koTimer > 0) {
      const wname = this.player.alive ? this.player.name : this.enemy.name;
      const winner = wname === 'You' ? 'You win!' : wname === 'Bot' ? 'Bot wins!' : `${wname} wins!`;
      const age = RESET_DELAY - this.koTimer;
      const slam = Math.min(1, age / 8);
      ctx.save();
      ctx.translate(w / 2, 232);
      ctx.scale(3 - 2 * slam, 3 - 2 * slam);
      ctx.globalAlpha = Math.min(1, age / 4);
      ctx.fillStyle = '#f4eddb';
      ctx.font = '54px "Kessai Pixel", monospace';
      ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = '#0b0b0e'; ctx.strokeText('K.O.', 0, 0);
      ctx.fillText('K.O.', 0, 0);
      ctx.restore();
      if (age > 40) {
        const wf = this.player.alive ? this.player : this.enemy;
        const lf = this.player.alive ? this.enemy : this.player;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(w / 2 - 260, 270, 520, 74);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.fillText(winner, w / 2, 296);
        ctx.fillStyle = wf.def.fx.accent;
        ctx.font = 'italic 15px system-ui, sans-serif';
        ctx.fillText(`“${wf.def.lore.win}”`, w / 2, 320);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = 'italic 12px system-ui, sans-serif';
        ctx.fillText(`${lf.name}: “${lf.def.lore.lose}”`, w / 2, 338);
      }
    }
  }
}
