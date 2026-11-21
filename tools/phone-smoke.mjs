import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
let browserTools;
try { browserTools = require('playwright'); }
catch { browserTools = createRequire(join(process.env.KESSAI_ART_NODE_MODULES ?? join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'), 'package.json'))('playwright'); }
const server = await preview({configFile:false,preview:{host:'127.0.0.1',port:5199,strictPort:false}});
const browser = await browserTools.chromium.launch({channel:'chrome',headless:true});
const reviewDirectory=process.env.KESSAI_REVIEW_DIR ?? 'artwork/reviews/phone-performance';
const failures=[],requests=[];
let page;
try {
  page = await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  page.setDefaultTimeout(60000);
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => {if(message.type()==='error'&&!message.text().startsWith('Failed to load resource'))failures.push(message.text());});
  page.on('request', request => requests.push(request.url()));
  page.on('response', response => { if(response.status()>=400 && response.url().includes('/sprites/'))failures.push(`${response.status()} ${response.url()}`); });
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  let release;
  const delayed=new Promise(resolve=>{release=resolve;});
  await page.route('**/sprites/runtime/frame-0.png',async route=>{await delayed;await route.continue();});
  const origin=server.resolvedUrls.local[0];
  await page.goto(origin+'?touch',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>!!window.__game);
  await page.evaluate(()=>{window.__prefs.trained=true;const g=window.__game;g.beginLocal('story');g.chooseFighter(3);g.confirmSelection();});
  await page.waitForFunction(()=>window.__game.phase==='fight');
  const waiting=await page.evaluate(()=>({tick:window.__game.tick,foes:window.__game.fighters.length,loading:document.body.classList.contains('artwork-loading')}));
  await page.waitForTimeout(300);
  const stillWaiting=await page.evaluate(()=>window.__game.tick);
  if(!waiting.loading || waiting.tick!==stillWaiting || waiting.foes!==1)throw new Error('Artwork loading did not hold enemy spawning and local combat.');
  release();
  await page.waitForFunction(()=>window.__game.assetsReady,{timeout:60000});
  await page.evaluate(()=>{const g=window.__game;if(g.paused)g.resume();for(let i=0;i<8;i++){if(g.storyCard)g.advanceStory();else if(g.storyPeaceful)g.skipStoryWalk();else break;}});
  await page.waitForFunction(()=>window.__game.fighters.length>1,{timeout:15000});
  const summary=await page.evaluate(async()=>{
    const g=window.__game,s=window.__sprites;
    if(g.paused)g.resume();
    const samples=[],draw=g.draw.bind(g);
    g.draw=(...args)=>{const before=performance.now();draw(...args);samples.push(performance.now()-before);};
    for(let i=0;i<10;i++)g.dropItem(['milk','beer','bat','stone','box'][i%5],g.player.x+(i-5)*35,false);
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyA'}));
    await new Promise(resolve=>setTimeout(resolve,2500));
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyA'}));
    g.draw=draw;
    const visible=g.fighters.map(f=>({id:f.def.spriteId??f.def.id,state:f.state,realArt:s.has(`${f.def.spriteId??f.def.id}/idle`)}));
    samples.sort((a,b)=>a-b);
    return {canvas:[g.ctx.canvas.width,g.ctx.canvas.height],visible,frames:samples.length,medianDrawMs:samples[Math.floor(samples.length/2)],p95DrawMs:samples[Math.floor(samples.length*.95)],sprites:s.size,loadedImages:new Set([...s.values()].flatMap(v=>v.frames)).size};
  });
  if(summary.visible.some(f=>!f.realArt))throw new Error('An enemy spawned without authored artwork.');
  if(summary.canvas[0]*summary.canvas[1]>601000)throw new Error('Phone canvas exceeded its pixel budget.');
  if(requests.some(url=>url.includes('/sprites/')&&!url.includes('/sprites/runtime/')))throw new Error('Phone loaded an authoring sprite sheet.');
  await mkdir(reviewDirectory,{recursive:true});
  await page.screenshot({path:`${reviewDirectory}/story-phone.png`});
  // A long story session must not keep adding toggle handlers to the same guide.
  const guideLeak=await page.evaluate(()=>{
    const guide=document.querySelector('.story-field-guide');if(!guide)return {present:false};
    let calls=0;const g=window.__game,clear=g.clearControls.bind(g);g.clearControls=()=>{calls++;clear();};
    guide.dispatchEvent(new Event('toggle'));g.clearControls=clear;return {present:true,calls};
  });
  if(guideLeak.present&&guideLeak.calls!==1)throw new Error(`Story guide accumulated ${guideLeak.calls} handlers.`);
  await page.evaluate(()=>{const g=window.__game;g.openTitle();g.beginLocal('test');g.chooseFighter(5);g.confirmSelection();});
  await page.waitForFunction(()=>window.__game.phase==='fight'&&window.__game.isTest);
  await page.waitForTimeout(300);
  await page.screenshot({path:`${reviewDirectory}/practice-phone.png`});
  if(failures.length)throw new Error(failures.join('\n'));
  const result={loadingGate:waiting,summary,guideLeak,rawSpriteRequests:0,errors:failures};
  await writeFile(`${reviewDirectory}/browser-check.json`,JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
} catch(error) {
  console.log(JSON.stringify({failures,requests:requests.length,state:await page?.evaluate(()=>({phase:window.__game?.phase,ready:window.__game?.assetsReady,paused:window.__game?.paused,pauseReason:window.__game?.pauseReason,storyReading:window.__game?.storyReading,storyCard:window.__game?.storyCard,tick:window.__game?.tick,stage:window.__game?.stage,fighters:window.__game?.fighters.length,status:document.querySelector('#artwork-status')?.textContent,sprites:window.__sprites?.size}))},null,2));
  await page?.screenshot({path:'/tmp/kessai-phone-error.png'});
  throw error;
} finally {await browser.close();server.httpServer.closeAllConnections();await new Promise(resolve=>server.httpServer.close(resolve));}
