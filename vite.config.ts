import { defineConfig } from 'vite';
import { framePack } from './tools/frame-pack.mjs';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { artFingerprint } from './tools/art-inputs.mjs';

export default defineConfig(({ command }) => ({
  publicDir: command === 'build' ? false : 'public',
  plugins: [{
    name:'kessai-frames',
    configureServer(server) {
      let pending:ReturnType<typeof framePack>|undefined;
      server.watcher.on('all',(_,file)=>{ if(file.includes('/sprites/runtime/')) pending=undefined; });
      server.middlewares.use('/sprites/runtime/frames.bin', async (_req,res,next)=>{
        try {
          const bytes=await (pending??=framePack());
          res.setHeader('Content-Type','application/octet-stream');
          res.end(bytes);
        } catch(error){pending=undefined;next(error);}
      });
    }
  },{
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
      for (const path of ['ui','sprites/runtime','arenas','effects','fx','audio/performed','audio/sfx']) {
        await mkdir(`dist/${path}`, { recursive: true });
        await cp(`public/${path}`, `dist/${path}`, { recursive: true });
      }
      await writeFile('dist/sprites/runtime/frames.bin',await framePack());
      await mkdir('dist/portraits', { recursive: true });
      await cp('public/portraits/mara-journey-v1.png', 'dist/portraits/mara-journey-v1.png');
      await cp('public/audio/credits.html', 'dist/audio/credits.html');
    },
  }],
}));
