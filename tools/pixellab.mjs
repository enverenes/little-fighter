#!/usr/bin/env node
// PixelLab automation: generate character animations and pull them into
// public/sprites/<char>/<state>/frame_NNN.png (east-facing frames).
//
//   node tools/pixellab.mjs balance
//   node tools/pixellab.mjs list <characterId>
//   node tools/pixellab.mjs sync <characterId> <charName>          # pull all saved animations
//   node tools/pixellab.mjs animate <characterId> <charName> <state> <template> [east]
//
// Token is read from .env (PIXELLAB_TOKEN=...).

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const API = 'https://api.pixellab.ai/v2';

function token() {
  const env = fs.readFileSync(path.join(ROOT, '.env'), 'utf8');
  const m = env.match(/PIXELLAB_TOKEN=(.+)/);
  if (!m) throw new Error('PIXELLAB_TOKEN missing in .env');
  return m[1].trim();
}

async function api(method, route, body) {
  const res = await fetch(`${API}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${token()}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (route.endsWith('/zip')) return res;
  const json = await res.json();
  if (!res.ok) throw new Error(`${route} -> ${res.status}: ${JSON.stringify(json).slice(0, 600)}`);
  return json;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForJob(jobId) {
  for (let i = 0; i < 240; i++) {
    const job = await api('GET', `/background-jobs/${jobId}`);
    if (job.status === 'completed') return job;
    if (job.status === 'failed') throw new Error(`job ${jobId} failed: ${JSON.stringify(job.last_response).slice(0, 400)}`);
    process.stdout.write('.');
    await sleep(5000);
  }
  throw new Error('job timed out');
}

async function downloadZip(characterId) {
  const res = await api('GET', `/characters/${characterId}/zip`);
  const tmp = fs.mkdtempSync(path.join(ROOT, 'node_modules', '.pixellab-'));
  const zipPath = path.join(tmp, 'char.zip');
  fs.writeFileSync(zipPath, Buffer.from(await res.arrayBuffer()));
  execSync(`unzip -q -o "${zipPath}" -d "${tmp}"`);
  const animsRoot = findDir(tmp, 'animations');
  return { tmp, animsRoot, folders: animsRoot ? fs.readdirSync(animsRoot) : [] };
}

async function listAnimationFolders(characterId) {
  const { tmp, folders } = await downloadZip(characterId);
  fs.rmSync(tmp, { recursive: true, force: true });
  return folders;
}

// Download the character ZIP and copy animation east frames into the game.
// animationFolderName: exact zip folder to pull into `state`; omit to pull all
// (each into a state named after its folder).
async function pullAnimation(characterId, charName, state, animationFolderName) {
  const { tmp, animsRoot, folders } = await downloadZip(characterId);
  const folder = animationFolderName
    ? folders.find((f) => f.toLowerCase() === animationFolderName.toLowerCase())
    : undefined;
  if (animationFolderName && !folder) {
    throw new Error(`animation folder "${animationFolderName}" not in zip; have: ${folders.join(', ')}`);
  }
  const targets = folder ? [[folder, state]] : folders.map((f) => [f, f.toLowerCase()]);
  for (const [src, dstState] of targets) {
    const east = path.join(animsRoot, src, 'east');
    if (!fs.existsSync(east)) { console.log(`  skip ${src}: no east direction`); continue; }
    const dst = path.join(ROOT, 'public', 'sprites', charName, dstState);
    fs.rmSync(dst, { recursive: true, force: true });
    fs.mkdirSync(dst, { recursive: true });
    const frames = fs.readdirSync(east).filter((f) => f.endsWith('.png')).sort();
    frames.forEach((f, i) => fs.copyFileSync(path.join(east, f), path.join(dst, `frame_${String(i).padStart(3, '0')}.png`)));
    console.log(`  ${src} -> public/sprites/${charName}/${dstState} (${frames.length} frames)`);
    registerInManifest(`${charName}/${dstState}`, frames.length);
    // A knocked-down fighter holds the final frame of the fall animation
    if (dstState === 'fall') {
      const lying = path.join(ROOT, 'public', 'sprites', charName, 'lying');
      fs.rmSync(lying, { recursive: true, force: true });
      fs.mkdirSync(lying, { recursive: true });
      fs.copyFileSync(path.join(dst, `frame_${String(frames.length - 1).padStart(3, '0')}.png`), path.join(lying, 'frame_000.png'));
      registerInManifest(`${charName}/lying`, 1);
      console.log(`  (last fall frame -> public/sprites/${charName}/lying)`);
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

// public/sprites/manifest.json: { "bolt/punch1": { "frames": 3 }, ... } — read by src/sprites.ts
function registerInManifest(key, frameCount) {
  const file = path.join(ROOT, 'public', 'sprites', 'manifest.json');
  const manifest = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  manifest[key] = { frames: frameCount };
  const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]));
  fs.writeFileSync(file, JSON.stringify(sorted, null, 2) + '\n');
}

function findDir(root, name) {
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const p = path.join(root, entry.name);
    if (entry.name === name) return p;
    const found = findDir(p, name);
    if (found) return found;
  }
  return null;
}

const [cmd, ...args] = process.argv.slice(2);
try {
  if (cmd === 'balance') {
    console.log(await api('GET', '/balance'));
  } else if (cmd === 'list') {
    const c = await api('GET', `/characters/${args[0]}`);
    console.log(`${c.name} (${c.size.width}x${c.size.height}, ${c.directions} dirs, view=${c.view})`);
    for (const a of c.animations) {
      console.log(`  ${a.animation_type}: ${a.directions.map((d) => `${d.direction}(${d.frame_count})`).join(' ')}`);
    }
  } else if (cmd === 'sync') {
    await pullAnimation(args[0], args[1]);
  } else if (cmd === 'pull') {
    // pull <id> <char> <state> <zipFolder>
    await pullAnimation(args[0], args[1], args[2], args[3]);
  } else if (cmd === 'animate') {
    const [characterId, charName, state, template, direction = 'east'] = args;
    const before = await api('GET', '/balance');
    console.log(`generations left: ${before.subscription?.generations}`);
    const foldersBefore = new Set(await listAnimationFolders(characterId));
    // "v3:<action description>" runs custom mode (4 frames, same price at 64px)
    const custom = template.startsWith('v3:');
    const resp = await api('POST', '/animate-character', {
      character_id: characterId,
      animation_name: state,
      directions: [direction],
      ...(custom
        ? { mode: 'v3', action_description: template.slice(3), frame_count: 4, keep_first_frame: false }
        : { mode: 'template', template_animation_id: template }),
    });
    console.log('jobs:', resp.background_job_ids);
    for (const id of resp.background_job_ids) await waitForJob(id);
    console.log('\ndone; pulling frames');
    // The zip names folders after the template's display name, so find the new one
    const foldersAfter = await listAnimationFolders(characterId);
    const fresh = foldersAfter.filter((f) => !foldersBefore.has(f));
    if (fresh.length !== 1) throw new Error(`expected 1 new animation folder, got: ${fresh.join(', ') || 'none'}`);
    await pullAnimation(characterId, charName, state, fresh[0]);
    const after = await api('GET', '/balance');
    console.log(`generations left: ${after.subscription?.generations}`);
  } else {
    console.log('usage: balance | list <id> | sync <id> <char> | animate <id> <char> <state> <template> [dir]');
  }
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
