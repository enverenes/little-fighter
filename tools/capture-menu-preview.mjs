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
try {
 const page=await browser.newPage({viewport:{width:1440,height:960},deviceScaleFactor:1});
 await page.goto(server.resolvedUrls.local[0],{waitUntil:'networkidle'});
 await page.waitForFunction(()=>window.__game?.assetsReady);
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:'artwork/reviews/phone-performance/menu-desktop.png',fullPage:true});
 const phone=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await phone.goto(server.resolvedUrls.local[0]+'?touch',{waitUntil:'networkidle'});
 await phone.waitForFunction(()=>window.__game?.assetsReady);
 await phone.evaluate(()=>document.fonts.ready);
 await phone.screenshot({path:'artwork/reviews/phone-performance/menu-phone.png',fullPage:true});
} finally {await browser.close();server.httpServer.closeAllConnections();await new Promise(resolve=>server.httpServer.close(resolve));}
