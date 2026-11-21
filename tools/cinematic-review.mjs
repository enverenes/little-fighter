/** Real-browser composition review. Run after npm run build; --quick captures
 * responsive titles + one practice screen without the full state/arena matrix. */
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
let browserTools;
try { browserTools = require('playwright'); }
catch { browserTools = createRequire(join(process.env.KESSAI_ART_NODE_MODULES ?? join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'), 'package.json'))('playwright'); }
const quick = process.argv.includes('--quick');
const output = 'artwork/reviews/cinematic';
await mkdir(output, { recursive: true });
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 5198, strictPort: false } });
const browser = await browserTools.chromium.launch({ channel: 'chrome', headless: true });
const origin = server.resolvedUrls.local[0];
const report = { quick, screenshots: [], checks: [], errors: [], metrics: {} };
function check(name, pass, details) { report.checks.push({ name, pass: !!pass, details }); }
async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
}
async function capture(page, name) {
  await settle(page);
  const path = `${output}/${name}.png`;
  await page.screenshot({ path, fullPage: true });
  report.screenshots.push(path);
}
async function openPage(viewport, touch, failArt = false) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch });
  page.setDefaultTimeout(60000);
  page.on('pageerror', error => report.errors.push(error.message));
  if (failArt) await page.route('**/arenas/**', route => route.abort());
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('little-fighter.preferences', JSON.stringify({ trained: true, music: false, effects: false, haptics: false }));
  });
  await page.goto(origin + (touch ? '?touch' : ''), { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__game?.assetsReady);
  await settle(page);
  return page;
}
async function titleCheck(page, name, portrait = false) {
  const selectors = ['[data-mode="0"]', '[data-mode="1"]', '[data-mode="2"]', '[data-mode="3"]'];
  for (const selector of selectors) {
    if (portrait) await page.locator(selector).scrollIntoViewIfNeeded();
    const result = await page.locator(selector).evaluate(el => {
      const r = el.getBoundingClientRect();
      let visible = r.width > 0 && r.height > 0 && r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const style = getComputedStyle(p), b = p.getBoundingClientRect();
        if (['hidden','clip','auto','scroll'].includes(style.overflowY) && (r.top < b.top - 1 || r.bottom > b.bottom + 1)) visible = false;
        if (['hidden','clip','auto','scroll'].includes(style.overflowX) && (r.left < b.left - 1 || r.right > b.right + 1)) visible = false;
      }
      return { text: el.innerText, visible, width: r.width, height: r.height };
    });
    check(`${name}: ${selector} reachable`, result.visible, result);
  }
  if (portrait) await page.evaluate(() => { document.querySelector('.menu-shell')?.scrollTo(0, 0); window.scrollTo(0, 0); });
}
async function select(page, kind = 'test', index = 3) {
  await page.evaluate(({kind, index}) => {
    const g = window.__game;
    if (g.__reviewUpdate) { g.update = g.__reviewUpdate; delete g.__reviewUpdate; }
    if (g.__reviewCamera) { g.updateCamera = g.__reviewCamera; delete g.__reviewCamera; }
    g.openTitle(); g.beginLocal(kind); g.chooseFighter(index);
  }, { kind, index });
  await page.waitForFunction(() => window.__game.phase === 'select');
  await settle(page);
}
async function fight(page, kind = 'test', index = 3) {
  await select(page, kind, index);
  await page.evaluate(() => window.__game.confirmSelection());
  await page.waitForFunction(() => window.__game.phase === 'fight');
  if (kind === 'story') {
    await settle(page);
    await capture(page, 'story-dialogue-phone');
    await page.evaluate(() => { const g = window.__game; for (let i=0;i<8;i++){if(g.storyCard)g.advanceStory();else if(g.storyPeaceful)g.skipStoryWalk();else break;} });
    await page.waitForFunction(() => !window.__game.storyCard && window.__game.fighters.length > 1);
  }
  await settle(page);
  await page.evaluate(() => { const g = window.__game; g.introTimer = 0; if (g.stage) g.stage.banner = 0; g.__reviewUpdate = g.update; g.update = () => {}; });
  await settle(page);
}
async function combatCheck(page, name) {
  const data = await page.evaluate(() => {
    const rect = el => { const r = el.getBoundingClientRect(); return { left:r.left, right:r.right, top:r.top, bottom:r.bottom, width:r.width, height:r.height }; };
    const visible = el => !el.hidden && getComputedStyle(el).visibility !== 'hidden' && el.getBoundingClientRect().width > 0;
    const controls = [...document.querySelectorAll('#touch .touch-action,#touch .touch-skill,#touch .ultimate-control')].filter(visible).map(el => ({ label:el.getAttribute('aria-label'), rect:rect(el), clip:getComputedStyle(el).clipPath }));
    const hud = [...document.querySelectorAll('#phone-hud .phone-player,#phone-hud .phone-round')].filter(visible).map(rect);
    const objective = document.querySelector('.campaign-status');
    return { controls, hud, objective:objective && visible(objective) ? rect(objective) : null, width:innerWidth, height:innerHeight };
  });
  check(`${name}: all touch targets >=48px`, data.controls.length === 7 && data.controls.every(c => c.rect.width >= 47.9 && c.rect.height >= 47.9), data.controls);
  check(`${name}: controls inside viewport`, data.controls.every(c => c.rect.left >= -1 && c.rect.right <= data.width + 1 && c.rect.top >= -1 && c.rect.bottom <= data.height + 1));
  check(`${name}: no cutout polygons`, data.controls.every(c => c.clip === 'none'));
  if (data.objective) check(`${name}: objective below HUD`, data.hud.every(r => r.bottom <= data.objective.top + 1), data);
  const overlaps = [];
  for (let i = 0; i < data.controls.length; i++) for (let j = i + 1; j < data.controls.length; j++) {
    const a = data.controls[i], b = data.controls[j];
    if (Math.min(a.rect.right,b.rect.right) - Math.max(a.rect.left,b.rect.left) > 1 && Math.min(a.rect.bottom,b.rect.bottom) - Math.max(a.rect.top,b.rect.top) > 1) overlaps.push([a.label,b.label]);
  }
  check(`${name}: control targets do not overlap`, !overlaps.length, overlaps);
}
async function arenaCapture(page, arena, position) {
  await page.evaluate(({arena, position}) => {
    const g = window.__game;
    g.arena = arena;
    if (!g.__reviewCamera) { g.__reviewCamera = g.updateCamera; g.updateCamera = () => {}; }
    g.camZoom = 1.5; g.camY = 130;
    const view = g.viewW0 / g.camZoom, max = Math.max(0, 1600 - view);
    g.camX = position === 'left' ? 0 : position === 'right' ? max : max / 2;
    g.player.x = g.camX + view * .38; g.enemy.x = g.camX + view * .62;
    for (const f of [g.player,g.enemy]) { f.z = 428; f.y = 0; f.state = 'idle'; f.t = 0; }
    g.capturePositions(); g.draw(1);
  }, {arena, position});
  await capture(page, `arena-${arena}-${position}`);
}
let phone;
try {
  for (const config of [
    {name:'desktop',viewport:{width:1440,height:960},touch:false},
    {name:'tablet',viewport:{width:1024,height:768},touch:true},
    {name:'phone',viewport:{width:844,height:390},touch:true},
    {name:'small-phone',viewport:{width:667,height:375},touch:true},
    {name:'portrait',viewport:{width:390,height:844},touch:true},
  ]) {
    const page = await openPage(config.viewport,config.touch);
    await titleCheck(page,config.name,config.name === 'portrait');
    await capture(page,`menu-${config.name}`);
    if (config.name === 'phone') { phone = page; continue; }
    if (!quick && config.name !== 'portrait') {
      await select(page); await capture(page,`selection-${config.name}`);
      if (config.name === 'small-phone') {
        await fight(page); await combatCheck(page,'small-phone'); await capture(page,'practice-small-phone');
        await page.evaluate(() => { window.__prefs.leftHanded = true; window.__prefs.largeControls = true; window.dispatchEvent(new Event('preferenceschange')); });
        await settle(page); await combatCheck(page,'small-phone mirrored large'); await capture(page,'controls-small-phone-mirrored-large');
      }
    }
    await page.close();
  }
  await select(phone); await capture(phone,'selection-phone');
  await fight(phone); await capture(phone,'practice-phone'); await combatCheck(phone,'phone practice');
  if (!quick) {
    const rosterCount = await phone.evaluate(() => window.__game.roster.length);
    for (let i=0;i<rosterCount;i++) {
      await fight(phone,'test',i);
      const labels = await phone.locator('.touch-skill').evaluateAll(buttons => buttons.map(b => ({name:b.getAttribute('aria-label'), fits:[...b.children].every(el => el.scrollWidth <= el.clientWidth+1 && el.scrollHeight <= el.clientHeight+1)})));
      check(`fighter ${i}: skill labels fit`,labels.every(l=>l.fits),labels);
      const id=await phone.evaluate(()=>(window.__game.player.def.spriteId ?? window.__game.player.def.id));
      await capture(phone,`fighter-${id}`);
    }
    await fight(phone,'test',3);
    for (const arena of ['harbor','saltworks','foundry','tidegate']) for (const pos of ['left','center','right']) await arenaCapture(phone,arena,pos);
    await pageState('low-energy', f => { f.state = 'idle'; f.mp = 0; f.ultimateCharge = 100; }, 'low-energy');
    await pageState('recovering', f => { f.state = 'hurt'; f.t = 0; f.mp = f.maxMp; }, 'recovering');
    await pageState('queueable', f => { f.state = 'punch1'; f.t = 0; f.mp = f.maxMp; }, 'queueable');
    await pageState('ultimate-ready', f => { f.state = 'idle'; f.t = 0; f.mp = f.maxMp; f.ultimateCharge = 100; }, 'ready');
    check('Ultimate is ready with full charge and energy', await phone.locator('.ultimate-control').getAttribute('data-state') === 'ready');
    await phone.evaluate(() => { window.__game.player.hp = window.__game.player.maxHp * .2; });
    await capture(phone,'controls-low-health');
    for (const [state,label] of [['catching','STRIKE'],['caught','TAP!']]) {
      await phone.evaluate(state => { const f=window.__game.player; f.state=state; f.t=0; },state);
      await settle(phone); check(`${state} contextual action`, await phone.locator('.touch-action.attack strong').innerText() === label);
      await capture(phone,`controls-${state}`);
    }
    await phone.evaluate(() => { const f=window.__game.player; f.state='idle'; f.weapon='milk'; });
    await settle(phone); check('Drink contextual action', await phone.locator('.touch-action.attack strong').innerText() === 'DRINK');
    await capture(phone,'controls-drink');
    await phone.evaluate(() => { const f=window.__game.player; f.weapon=null; f.state='idle'; window.__prefs.leftHanded=true; window.__prefs.largeControls=true; window.dispatchEvent(new Event('preferenceschange')); });
    await settle(phone); await combatCheck(phone,'phone mirrored large'); await capture(phone,'controls-mirrored-large');
    await phone.evaluate(() => { window.__prefs.leftHanded=false; window.__prefs.largeControls=false; window.dispatchEvent(new Event('preferenceschange')); window.__game.pause('manual'); });
    await phone.locator('#mobile-sheet').waitFor(); await capture(phone,'pause-phone');
    await phone.locator('[data-settings]').click(); await capture(phone,'settings-phone');
    await phone.locator('[data-close]').click();
    await phone.evaluate(() => { const g=window.__game; g.resume(); g.enemy.hp=0; g.finishBattle(); });
    await phone.locator('#battle-results').waitFor(); await capture(phone,'results-phone');
    await phone.evaluate(() => window.__game.openAdventure()); await capture(phone,'adventure-phone');
    await phone.evaluate(() => window.__game.openSetup('test')); await capture(phone,'setup-phone');
    await fight(phone,'story'); await combatCheck(phone,'phone story'); await capture(phone,'story-phone');
    // Measure real rendering work with a frozen simulation so screenshots stay
    // reproducible; the existing phone smoke test covers the moving stress case.
    report.metrics.draw = await phone.evaluate(() => {
      const g=window.__game, samples=[];
      for(let i=0;i<90;i++){const t=performance.now();g.draw(1);samples.push(performance.now()-t);}
      samples.sort((a,b)=>a-b);
      return {medianMs:samples[45],p95Ms:samples[85],canvas:[g.ctx.canvas.width,g.ctx.canvas.height]};
    });
    // Seed existing story-card types to review their real rendering without
    // completing an entire campaign; no game rules or saved progress are changed.
    for (const [kind,title] of [['reward','Choose your relic'],['route','Who needs you next?'],['camp','A light before the tide']]) {
      await phone.evaluate(({kind,title}) => { window.__game.story.card={kind,eyebrow:'ACT 1 · THE SUNDERED COAST',title,text:'Prepare for the next stretch of the coast.',speaker:'Harbor keeper',line:'',action:'Continue',rewards:['ironheart','edge','deepwell']}; },{kind,title});
      await capture(phone,`story-${kind}-phone`);
    }
    await phone.evaluate(()=>{window.__game.story.card=null;window.__game.pause('coach');});
    await capture(phone,'coach-phone');
    await phone.locator('[data-close]').click();
    await phone.evaluate(()=>{window.__game.openTitle();window.__game.phase='help';});
    await capture(phone,'help-phone');
    await phone.evaluate(()=>{window.__game.openTitle();window.__game.toggleOnlineMenu();});
    await capture(phone,'online-phone');
    await phone.evaluate(()=>window.__game.toggleOnlineMenu());
    const fallback = await openPage({width:844,height:390},true,true);
    await fight(fallback);
    for (const arena of ['harbor','saltworks','foundry','tidegate']) {
      await fallback.evaluate(arena => { window.__game.arena=arena; window.__game.draw(1); },arena);
      await capture(fallback,`fallback-${arena}`);
      check(`${arena} fallback remains playable`, await fallback.evaluate(() => window.__game.phase === 'fight' && window.__game.assetsReady));
    }
    await fallback.close();
  }
} catch (error) {
  report.errors.push(error.stack ?? String(error));
  if (phone) await capture(phone,'review-error').catch(()=>{});
} finally {
  report.pass = !report.errors.length && report.checks.every(c=>c.pass);
  await writeFile(`${output}/review${quick ? '-quick' : ''}.json`, JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({pass:report.pass,screenshots:report.screenshots.length,checks:report.checks.length,failed:report.checks.filter(c=>!c.pass),errors:report.errors,metrics:report.metrics},null,2));
  await browser.close(); server.httpServer.closeAllConnections(); await new Promise(resolve=>server.httpServer.close(resolve));
  if (!report.pass) process.exitCode=1;
}
async function pageState(name, configure, expected) {
  await phone.evaluate(`(${configure.toString()})(window.__game.player)`);
  await settle(phone);
  const states=await phone.locator('.touch-skill').evaluateAll(elements=>elements.map(el=>el.dataset.state));
  check(`${name}: skill state`,states.every(s=>s===expected),states);
  await capture(phone,`controls-${name}`);
}
