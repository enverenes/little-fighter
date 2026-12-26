// Starts the packed app and looks whether it really runs: node desktop/check.mjs <the program> [picture.png] [further switches]
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
const [program, picture = 'desktop/out/check.png', ...more] = process.argv.slice(2), port = 9333, home = await mkdtemp(join(tmpdir(), 'kessai-'));
const wait = ms => new Promise(r => setTimeout(r, ms)), app = spawn(program, ['--windowed', `--remote-debugging-port=${port}`, `--user-data-dir=${home}`, ...more], { stdio: 'inherit' });
let over = false; app.on('exit', () => { over = true; });
const until = async (what, ask, seconds) => { for (let i = 0; i < seconds * 4; i++) { const v = await ask().catch(() => null); if (v) return v; if (over) break; await wait(250); } throw new Error(over ? 'The app closed by itself.' : `Waited ${seconds} s for ${what}.`); };
try {
  const page = await until('the window', async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(p => p.type === 'page' && p.url.startsWith('kessai:')), 60);
  const line = new WebSocket(page.webSocketDebuggerUrl), asked = new Map(); let n = 0; await new Promise((ok, no) => { line.on('open', ok); line.on('error', no); });
  line.on('message', m => { const r = JSON.parse(m); asked.get(r.id)?.(r.result); }); const send = (method, params = {}) => new Promise(ok => { asked.set(++n, ok); line.send(JSON.stringify({ id: n, method, params })); });
  const run = async code => (await send('Runtime.evaluate', { expression: code, returnByValue: true })).result?.value;
  await until('the menu with its music', () => run(`window.__papa?.menu.page === 'title' && __papa.sound.playing().includes('theme')`), 90); console.log('menu and music: yes');
  await run(`__papa.menu.close(); __papa.begin('village', 2)`); const before = await run('performance.now()'), t = await run('__papa.t'); await wait(3000);
  const speed = (await run('__papa.t') - t) / ((await run('performance.now()') - before) / 1000); console.log(`the fight runs at ${Math.round(speed * 100)}% of its speed`);
  await writeFile(picture, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
  await until('the saved game', async () => JSON.parse(await readFile(join(home, 'save.json'), 'utf8')).at === 'village', 5); console.log('saved: yes');
  void run('kessaiDesktop.quit()'); await until('the end', async () => over, 10).catch(e => { if (!over) throw e; }); console.log('quits: yes');
} finally { if (!over) app.kill(); }
