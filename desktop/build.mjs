// Packs the story game as a desktop app: node desktop/build.mjs [win32|linux|darwin] [x64|arm64], after npm run build. The result is in desktop/out.
import { packager } from '@electron/packager';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
const [platform = 'win32', arch = 'x64'] = process.argv.slice(2), app = 'desktop/app';
await rm(app, { recursive: true, force: true }); await mkdir(app + '/game/assets', { recursive: true });
for (const f of ['main.cjs', 'preload.cjs', 'package.json']) await cp('desktop/' + f, `${app}/${f}`);
const page = await readFile('dist/papa.html', 'utf8');
for (const [, f] of page.matchAll(/"\/(assets\/[\w.-]+)"/g)) await cp('dist/' + f, `${app}/game/${f}`);
await cp('dist/papa', app + '/game/papa', { recursive: true }); await writeFile(app + '/game/index.html', page);
const { version } = JSON.parse(await readFile('node_modules/electron/package.json', 'utf8'));
const made = await packager({ dir: app, out: 'desktop/out', platform, arch, electronVersion: version, asar: true, overwrite: true, prune: false, icon: 'desktop/icon', appBundleId: 'com.enver.kessai', appCopyright: '2026 Enver Enes Keskin', win32metadata: { CompanyName: 'Enver Enes Keskin', FileDescription: 'Kessai', ProductName: 'Kessai' } });
console.log(made.join('\n'));
