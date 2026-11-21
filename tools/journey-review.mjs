/** Actual browser presentation and interaction checks for Kade's Journey. */
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {preview} from 'vite';
let require=createRequire(import.meta.url);
try{require.resolve('playwright');}catch{require=createRequire(join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json'));}
const {chromium}=require('playwright');
const output='artwork/reviews/quiet-story';await mkdir(output,{recursive:true});
const server=await preview({configFile:false,preview:{host:'127.0.0.1',port:5200,strictPort:false}});
const browser=await chromium.launch({channel:'chrome',headless:true});
const report={checks:[],screenshots:[],errors:[]};
const check=(name,pass,detail)=>report.checks.push({name,pass:!!pass,detail});
const settle=async p=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);};
async function shot(p,name){await settle(p);const path=`${output}/${name}.png`;await p.screenshot({path,fullPage:true});report.screenshots.push(path);}
async function visible(p,selector){return p.locator(selector).evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {text:e.innerText,visible:r.width>0&&r.height>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};}));}
async function fresh(viewport,touch=true,failDawn=false){
 const p=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,deviceScaleFactor:1});p.setDefaultTimeout(30000);
 p.on('pageerror',e=>report.errors.push(e.message));
 if(failDawn)await p.route('**/harbor-dawn-v1.png',r=>r.abort());
 await p.addInitScript(()=>{localStorage.clear();localStorage.setItem('little-fighter.preferences',JSON.stringify({trained:true,music:false,effects:false,haptics:false}));});
 await p.goto(server.resolvedUrls.local[0]+(touch?'?touch':''),{waitUntil:'networkidle'});await p.waitForFunction(()=>window.__game?.assetsReady);return p;
}
async function start(p,name){
 await p.evaluate(()=>{const g=window.__game;g.beginLocal('story');});await settle(p);
 check(`${name}: new profile starts with Kade only`,await p.evaluate(()=>window.__game.roster.map(f=>f.id).join(',')==='kade'));
 await shot(p,`selection-${name}`);
 await p.locator('[data-action="confirm"]').click();await p.waitForFunction(()=>window.__game.phase==='fight');
 await p.waitForFunction(()=>window.__game.story?.sceneStep==='bell'&&!window.__game.story.card);
 await shot(p,`opening-${name}`);
 check(name+' opens directly on the quay',await p.locator('.story-overlay').count()===0);
 await p.evaluate(()=>{const g=window.__game;g.player.x=1115;g.player.z=410;g.player.facing=1;});
 await p.keyboard.press('KeyA');
 await p.waitForFunction(()=>window.__game.story?.phase==='campaign');
 check(name+' bell starts combat without a dialogue click',true);
 await p.waitForFunction(()=>window.__game.stage.wave===1);
 await p.evaluate(()=>{const g=window.__game;g.__reviewUpdate=g.update;g.update=()=>{};});
}
async function recruitParty(p){
 await p.evaluate(()=>{
  const g=window.__game;
  for(let c=0;c<5;c++){g.story.chapter=c;g.story.encounter=0;g.story.phase='campaign';g.story.card=null;g.captives=[];g.spawnStoryCaptive();for(const cap of [...g.captives]){g.cutCaptive(cap);g.cutCaptive(cap);}}
  g.pendingRecruitScenes=[];g.story.seenRecruits=g.story.allies.map(a=>a.fighter);g.commitStoryRecruits();
 });
}
async function event(p,chapter){
 await p.evaluate(chapter=>{
  const g=window.__game,s=g.story;s.chapter=chapter;s.encounter=2;s.phase='campaign';s.card=null;s.gateX=null;s.complete=false;s.routes=['refuge','refuge','challenge','challenge','refuge'];
  g.prepareStoryArea();g.stage.wave=chapter*4+2;g.stage.cleared=g.stage.wave;g.arena=['harbor','saltworks','foundry','tidegate','tidegate'][chapter];g.updateStage();
  for(let i=0;i<2;i++){g.stage.spawnCd=0;g.updateStage();}
  g.stage.banner=0;g.callouts=[];g.player.x=chapter===0?560:chapter===2?1050:chapter===4?440:800;g.player.z=418;
  for(const [i,f] of g.fighters.filter(f=>g.teamOf(f)!==0).entries()){f.x=g.player.x+180+i*80;f.z=430;}
  g.camZoom=1.5;g.camY=130;const view=g.viewW0/g.camZoom;g.camX=Math.max(0,Math.min(1600-view,g.player.x-view*.42));
  if(!g.__reviewCamera){g.__reviewCamera=g.updateCamera;g.updateCamera=()=>{};}
  g.capturePositions();g.draw(1);
 },chapter);await settle(p);
 const separated=await p.evaluate(()=>{const status=document.querySelector('.campaign-status'),hud=document.querySelector('#phone-hud');if(!status||!hud)return true;return status.getBoundingClientRect().top>=Math.max(...[...hud.querySelectorAll('.phone-player,.phone-round')].map(e=>e.getBoundingClientRect().bottom))-1;});
 check(`event ${chapter+1}: objective below health strip`,separated);
 await shot(p,`event-${['ferry','pumps','foundry','bridge','anchors'][chapter]}`);
}
async function camp(p,name){
 await recruitParty(p);
 await p.evaluate(()=>{const g=window.__game;g.story.chapter=4;g.story.encounter=2;g.story.card=null;g.story.gateX=1500;g.advanceStory();g.advanceStory();});
 await shot(p,`camp-${name}`);
 const choices=await visible(p,'[data-camp-leader],[data-story-camp]');check(`${name}: camp choices fit`,choices.length===9&&choices.every(x=>x.visible),choices);
 await p.locator('[data-camp-leader="isana"]').click();
 check(`${name}: leader selection explicit`,await p.locator('[data-camp-leader="isana"]').getAttribute('aria-checked')==='true');
 await p.locator('[data-story-camp="mend"]').click();
 check(`${name}: Isana leads final encounter`,await p.evaluate(()=>window.__game.player.def.id==='isana'&&window.__game.story.finalCampDone));
}
try{
 for(const config of [
  {name:'phone',v:{width:844,height:390},touch:true},
  {name:'small-phone',v:{width:667,height:375},touch:true},
  {name:'tablet',v:{width:1024,height:768},touch:true},
  {name:'desktop',v:{width:1440,height:960},touch:false},
 ]){
  const p=await fresh(config.v,config.touch);await start(p,config.name);
  if(config.name==='phone'){
   await p.evaluate(()=>{const g=window.__game,c=g.captives[0];g.cutCaptive(c);g.cutCaptive(c);g.updateStoryEvent();});
   await p.evaluate(()=>window.__game.settleStoryNarration());
   await shot(p,'ronin-recruited');
   check('Ronin joins in play',await p.evaluate(()=>window.__game.story.allies.some(a=>a.fighter==='ronin')&&!window.__game.story.card));
   for(let c=0;c<5;c++)await event(p,c);
   for(let c=1;c<5;c++){
    await p.evaluate(chapter=>{
     const g=window.__game;g.story.chapter=chapter;g.story.encounter=0;g.story.card=null;g.story.gateX=null;
     g.prepareStoryArea();g.arena=['harbor','saltworks','foundry','tidegate','tidegate'][chapter];g.spawnStoryCaptive();
     const captive=g.captives[0];g.cutCaptive(captive);g.cutCaptive(captive);g.updateStoryEvent();
    },c);
    const name=['ronin','bastion','sora','kaito','isana'][c];await shot(p,`${name}-recruited`);
    await p.evaluate(()=>window.__game.settleStoryNarration());
    check(name+' joins in play',await p.evaluate(id=>window.__game.story.allies.some(a=>a.fighter===id)&&!window.__game.story.card,name));

   }
  }
  await camp(p,config.name);
  await p.evaluate(()=>{const g=window.__game;g.advanceStory();g.updateStage();g.player.hp=0;g.finishBattle();});
  await shot(p,`retry-${config.name}`);
  check(`${config.name}: retry action reachable`,(await visible(p,'[data-result="retry"]')).some(x=>x.visible));
  await p.locator('[data-result="retry"]').click();
  check(`${config.name}: retry preserves final encounter`,await p.evaluate(()=>window.__game.player.def.id==='isana'&&window.__game.player.hp>0&&window.__game.story.chapter===4&&window.__game.story.encounter===3));
  await p.evaluate(()=>{
   const g=window.__game;g.story.card=null;g.stage.breather=1;g.updateStage();g.stage.queue=[];g.stage.reserve=[];g.fighters=g.fighters.filter(f=>g.teamOf(f)===0);g.updateStage();
  });
  await p.evaluate(()=>window.__game.settleStoryNarration());
  check(config.name+' goes straight to the pilot lamp',await p.evaluate(()=>window.__game.story.sceneStep==='pilot'&&!window.__game.story.card));
  await shot(p,`homecoming-${config.name}`);
  await p.evaluate(()=>{const g=window.__game;g.camZoom=1.25;g.camY=100;g.camX=260;g.player.x=475;g.player.z=415;
   const idle={moveX:0,moveZ:0,runX:0,attack:false,jump:false,defend:false,command:null,ultimate:false};
   g.updatePeacefulStory({...idle,attack:true});
   for(let i=0;i<130;i++){g.player.x=g.boatX+75;g.updatePeacefulStory(idle);}
   g.capturePositions();});
  await shot(p,`harbor-dawn-${config.name}`);
  check(`${config.name}: ending waits for bell`,await p.evaluate(()=>!window.__game.results&&!window.__game.story.complete));
  await p.evaluate(()=>{
   const g=window.__game,idle={moveX:0,moveZ:0,runX:0,attack:false,jump:false,defend:false,command:null,ultimate:false};
   for(let i=0;i<400;i++){g.player.x=Math.min(980,g.boatX+75);g.updatePeacefulStory(idle);}
   g.updatePeacefulStory({...idle,attack:true});
  });
  check(config.name+' boat docked',await p.evaluate(()=>window.__game.story.card?.scene==='moored'));
  await p.evaluate(()=>window.__game.settleStoryNarration());
  await p.evaluate(()=>{const g=window.__game;g.player.x=1120;g.player.z=410;g.player.state='idle';g.player.t=0;g.updatePeacefulStory({moveX:0,moveZ:0,runX:0,attack:true,jump:false,defend:false,command:null,ultimate:false});});
  await p.evaluate(()=>window.__game.settleStoryNarration());await shot(p,`ending-${config.name}`);
  check(`${config.name}: bell completes story exactly once`,await p.evaluate(()=>window.__game.results?.outcome==='clear'&&JSON.parse(localStorage.getItem('little-fighter.story.v1')).clears===1));
  await p.close();
 }
 const portrait=await fresh({width:390,height:844});await portrait.evaluate(()=>window.__game.openAdventure());await shot(portrait,'journey-portrait');await portrait.close();
 const failed=await fresh({width:844,height:390},true,true);await start(failed,'fallback');await failed.evaluate(()=>{const g=window.__game;g.story.chapter=4;g.story.encounter=3;g.beginStoryEpilogue();g.advanceStory();});await shot(failed,'dawn-fallback');check('Dawn load failure leaves playable epilogue',await failed.evaluate(()=>window.__game.story.phase==='epilogue'&&window.__game.assetsReady));await failed.close();
}catch(error){report.errors.push(error.stack??String(error));}
finally{await browser.close();await new Promise(r=>server.httpServer.close(r));}
report.pass=report.errors.length===0&&report.checks.every(c=>c.pass);
await writeFile(`${output}/review.json`,JSON.stringify(report,null,2));
console.log(JSON.stringify({pass:report.pass,checks:report.checks.length,screenshots:report.screenshots.length,failed:report.checks.filter(c=>!c.pass),errors:report.errors},null,2));
if(!report.pass)process.exitCode=1;
