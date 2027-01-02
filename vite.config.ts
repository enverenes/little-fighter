import { defineConfig } from 'vite';
import { cp, mkdir, readFile } from 'node:fs/promises';
import { artFingerprint } from './tools/art-inputs.mjs';

export default defineConfig(({ command }) => ({
  publicDir: command === 'build' ? false : 'public',
  build: { rollupOptions: { input: { main: 'index.html', papa: 'papa.html' } } },
  plugins: [{
    name: 'phone-ready-art',
    apply: 'build',
    async buildStart() {
      const build = JSON.parse(await readFile('public/sprites/runtime/build.json', 'utf8').catch(() => {
        throw new Error('Bake fighter artwork first: npm run art:bake');
      }));
      if (build.fingerprint !== await artFingerprint()) throw new Error('Fighter artwork changed. Run npm run art:bake before building.');
    },
    async closeBundle() {
      // Keep authoring sheets, discarded portraits and audio auditions out of the app.
      for (const path of ['ui','sprites/runtime','arenas','effects','fx','audio/performed','audio/sfx','papa']) {
        await mkdir(`dist/${path}`, { recursive: true });
        await cp(`public/${path}`, `dist/${path}`, { recursive: true });
      }
      await mkdir('dist/portraits', { recursive: true });
      await cp('public/portraits/mara-journey-v1.png', 'dist/portraits/mara-journey-v1.png');
      await cp('public/audio/credits.html', 'dist/audio/credits.html');
    },
  }],
}));
