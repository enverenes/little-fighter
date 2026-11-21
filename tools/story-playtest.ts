// Headless Story playtest: a bot plays your fighter through the whole campaign at full speed.
// Run through tools/story-playtest.mjs (npm run playtest:story -- --help). Settings arrive as env vars.
//
// Bots fight crowds far worse than people do, so read the numbers as "old vs new", never as how hard
// a human will find it. By default the player is kept alive and every near-death refills health and
// counts the bar it spent ("bars"); --real lets the bot lose and retry like a player would.
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'window', { value: Object.assign(new EventTarget(), { matchMedia: () => ({ matches: false }) }), configurable: true });
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k), clear: () => store.clear() }, configurable: true });
(globalThis as any).fetch = async () => ({ ok: false });

const { Game } = await import('../src/game');
const { Brain } = await import('../src/ai');
const { CAMPAIGN } = await import('../src/campaign');
const { EMPTY_INTENT } = await import('../src/input');

const env = (k: string, d: string) => process.env[k] ?? d;
const DIFF = env('PT_DIFFICULTY', 'journey') as any, SKILL = env('PT_SKILL', 'hard') as any;
const RUNS = +env('PT_RUNS', '4'), HERO = +env('PT_HERO', '0'), REAL = !!env('PT_REAL', ''), JSON_OUT = !!env('PT_JSON', '');
const TPS = 60, MAX_RETRIES = 12;

interface Area { act: number; name: string; ticks: number; hpLost: number; bars: number; defeats: number; peakFoes: number; peakAllies: number; stuck?: boolean }
const runs: { finished: boolean; lost: boolean; retries: number; minutes: number; bars: number; relics: number; allies: number; areas: Area[] }[] = [];

for (let run = 0; run < RUNS; run++) {
  store.clear();
  const g: any = new Game({ getContext: () => ({}) } as unknown as HTMLCanvasElement);
  for (const m of ['fx', 'fxStop', 'say', 'burst', 'punchCam']) g[m] = () => {};
  g.assetsReady = true;
  g.storyDifficulty = DIFF;
  g.beginLocal('story'); g.chooseFighter(HERO); g.confirmSelection();
  // The bot: fight the nearest foe, then strike objective props, then hold the objective zone, else walk on
  let brain = new Brain(1000 + run * 77, SKILL), brainFor: any = null;
  g.input1.getIntent = () => {
    const p = g.player; if (!p?.alive) return EMPTY_INTENT;
    if (brainFor !== p) { brain = new Brain(1000 + run * 77 + g.tick, SKILL); brainFor = p; }
    const near = (list: any[]) => list.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    const foe = near(g.fighters.filter((f: any) => f.alive && g.teamOf(f) !== 0));
    if (foe) return brain.think(p, foe, g.weapons);
    const prop = g.objective ? near([...g.storyTargets().keys()]) : null;
    if (prop) return brain.think(p, prop, g.weapons);
    const o = g.objective, z = o?.zone;
    if (z && !(o.kind === 'pumps' ? o.progress >= 360 : o.groups >= 3))
      return { ...EMPTY_INTENT, moveX: Math.abs(z.x - p.x) > 20 ? (z.x > p.x ? 1 : -1) : 0, moveZ: Math.abs(z.z - p.z) > 10 ? (z.z > p.z ? 1 : -1) : 0, walkOnly: true };
    return { ...EMPTY_INTENT, moveX: 1 };
  };
  const areas: Area[] = []; let cur: Area | null = null, retries = 0, lost = false, stall = 0, lastKey = '';
  for (let t = 0; t < TPS * 60 * 120; t++) {
    const s = g.story;
    if (g.results) {
      if (s?.complete) break;
      if (retries < MAX_RETRIES && g.retryStoryEncounter()) { retries++; if (cur) cur.defeats++; g.chooseFighter(HERO); g.confirmSelection(); continue; }
      lost = true; break;
    }
    if (g.phase !== 'fight') { g.confirmSelection(); g.update(); continue; }
    // Menus: alternate routes, take the first relic, rest at camp
    if (s?.card) {
      const k = s.card.kind;
      if (k === 'route') g.chooseStoryRoute(s.chapter % 2 ? 'challenge' : 'refuge');
      else if (k === 'reward') g.chooseStoryReward(s.card.rewards[0]);
      else if (k === 'camp') g.chooseStoryCamp('mend');
      else g.advanceStory();
      continue;
    }
    if (g.storyPeaceful) { g.skipStoryWalk(); continue; }
    if (g.captives?.length && !g.fighters.some((f: any) => f.alive && g.teamOf(f) !== 0)) for (const c of [...g.captives]) { g.cutCaptive(c); g.cutCaptive(c); }
    const key = `${s.chapter}.${s.encounter}`;
    if (key !== lastKey) { lastKey = key; cur = { act: s.chapter + 1, name: CAMPAIGN[s.chapter].encounters[s.encounter]?.name ?? '?', ticks: 0, hpLost: 0, bars: 0, defeats: 0, peakFoes: 0, peakAllies: 0 }; areas.push(cur); stall = 0; }
    const hp = g.player.hp;
    g.update();
    const p = g.player;
    if (!REAL && p.alive && p.hp < p.maxHp * 0.3) { cur!.bars += (p.maxHp - p.hp) / p.maxHp; p.hp = p.hpCap = p.maxHp; }
    if (s.gateX === null) {
      cur!.ticks++; cur!.hpLost += Math.max(0, hp - p.hp);
      cur!.peakAllies = Math.max(cur!.peakAllies, g.companions.size);
      cur!.peakFoes = Math.max(cur!.peakFoes, g.fighters.filter((f: any) => f.alive && g.teamOf(f) !== 0).length);
    }
    if (++stall > TPS * 60 * 6) { cur!.stuck = true; break; }
  }
  runs.push({ finished: !!g.story?.complete, lost, retries, minutes: areas.reduce((a, e) => a + e.ticks, 0) / TPS / 60,
    bars: areas.reduce((a, e) => a + e.bars, 0), relics: g.story?.relics.length ?? 0, allies: g.story?.allies.length ?? 0, areas });
}

if (JSON_OUT) { console.log(JSON.stringify({ difficulty: DIFF, skill: SKILL, real: REAL, runs }, null, 1)); process.exit(0); }
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
console.log(`Story playtest · ${DIFF} · ${SKILL} bot · hero ${HERO} · ${RUNS} runs · ${REAL ? 'real defeats' : 'kept alive, counting health bars'}`);
console.log(`  finished ${runs.filter(r => r.finished).length}/${RUNS} · fight time ${avg(runs.map(r => r.minutes)).toFixed(1)} min · ` +
  (REAL ? `retries ${avg(runs.map(r => r.retries)).toFixed(1)}` : `health bars lost ${avg(runs.map(r => r.bars)).toFixed(1)}`));
for (let act = 1; act <= CAMPAIGN.length; act++) {
  const a = runs.flatMap(r => r.areas.filter(e => e.act === act));
  if (!a.length) continue;
  console.log(`  act ${act}: ${avg(a.map(e => e.ticks / TPS)).toFixed(0)}s per area · ` +
    (REAL ? `${avg(a.map(e => e.defeats)).toFixed(1)} defeats` : `${avg(a.map(e => e.bars)).toFixed(1)} bars`) +
    ` per area · peak foes ${avg(a.map(e => e.peakFoes)).toFixed(1)} · peak allies ${avg(a.map(e => e.peakAllies)).toFixed(1)}`);
}
const stuck = runs.flatMap(r => r.areas.filter(e => e.stuck).map(e => e.name));
if (stuck.length) console.log(`  stuck in: ${stuck.join(', ')}`);
const lostIn = runs.filter(r => r.lost).map(r => r.areas.at(-1)?.name);
if (lostIn.length) console.log(`  run ended in: ${lostIn.join(', ')}`);
