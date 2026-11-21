import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm, rename, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { createServer } from 'vite';
import { artFingerprint } from './art-inputs.mjs';

// Authoring tool only. Normal web/native builds use the committed runtime art.
const localRequire = createRequire(import.meta.url);
let artRequire = localRequire;
try { localRequire.resolve('playwright'); localRequire.resolve('sharp'); }
catch {
  const bundled = process.env.KESSAI_ART_NODE_MODULES ?? join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules');
  artRequire = createRequire(join(bundled, 'package.json'));
}
const { chromium } = artRequire('playwright');
const sharp = artRequire('sharp');
const server = await createServer({ configFile: false, server: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
  plugins: [{ name: 'isolated-artwork-page', configureServer(server) {
    // Register before Vite's HTML fallback, otherwise index.html starts the game
    // and races the source-art bake with the existing runtime portrait loader.
    server.middlewares.use('/bake-art', (_req, res) => { res.setHeader('Content-Type', 'text/html'); res.end('<html><body></body></html>'); });
  } }],
});
let browser;
const stage = 'public/sprites/runtime-next';
try {
  await server.listen();
  console.log('Starting the artwork browser…');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !message.text().startsWith('Failed to load resource:')) errors.push(message.text()); });
  page.on('response', response => { if(response.status() >= 400 && !response.url().endsWith('/favicon.ico'))errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/bake-art`, {waitUntil:'domcontentloaded'});
  console.log('Baking all final fighter poses and item animations…');
  const payload = await page.evaluate(async () => {
    const { loadSourceSprites, getExternalSprite } = await import('/src/sprites.ts');
    await loadSourceSprites();
    const { harpoonArt, leviathanArt } = await import('/src/isana-sprites.ts');
    const { ITEM_GRIPS } = await import('/src/item-grips.ts');
    const { enemyPortraits } = await import('/src/enemy-sprites.ts');
    const registry = window.__sprites;
    const ids = [...new Set([...registry.keys()].map(k => k.split('/')[0]))];
    for (const id of ids) { const drink = getExternalSprite(id, 'drink'); if (drink) registry.set(`${id}/drink`, drink); }
    const images = [], indices = new Map();
    function png(image) {
      const c = document.createElement('canvas'); c.width=image.width; c.height=image.height;
      c.getContext('2d').drawImage(image, 0, 0);
      const encoded=c.toDataURL(); c.width=c.height=0; return encoded;
    }
    function imageIndex(image) {
      if (!indices.has(image)) { indices.set(image, images.length); images.push(png(image)); }
      return indices.get(image);
    }
    const sprites = Object.fromEntries([...registry].map(([key, sprite]) => [key, {...sprite, frames:sprite.frames.map(imageIndex)}]));
    const props=[harpoonArt(),leviathanArt(false),leviathanArt(true)].map(p => ({...p, img:imageIndex(p.img)}));
    return { version:1, images, sprites, portraits:Object.fromEntries(enemyPortraits), isana:{props,grips:ITEM_GRIPS.isana} };
  });
  if(errors.length) throw new Error(`Art processing failed:\n${errors.join('\n')}`);
  const required = ['ronin','kaito','bastion','kade','sora','isana',...['raider','slinger','bruiser','pikeguard','cinder','warden','glasswitch','regent','sevrin'].map(id=>'enemy-'+id)];
  for(const id of required) for(const state of ['idle','walk','run','punch1','hurt','fall','lying','getup']) {
    if(!payload.sprites[`${id}/${state}`]?.frames.length) throw new Error(`Missing ${id}/${state}`);
  }
  await rm(stage, {recursive:true,force:true}); await mkdir(stage,{recursive:true});
  const unique = new Map(), remap = [], paths = [], crops = [];
  let decodedBytes = 0;
  for(const url of payload.images) {
    const original=Buffer.from(url.split(',')[1],'base64');
    const {data,info}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    let left=info.width,top=info.height,right=-1,bottom=-1;
    for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]){
      left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
    }
    if(right<0)throw new Error('Empty runtime frame');
    const crop={left,top,width:right-left+1,height:bottom-top+1}; crops.push(crop);
    const buffer=await sharp(original).extract(crop).png({compressionLevel:9}).toBuffer();
    const hash=createHash('sha256').update(buffer).digest('hex');
    if(!unique.has(hash)) {
      const path=`frame-${paths.length}.png`;
      const meta=await sharp(buffer).metadata(); decodedBytes+=meta.width*meta.height*4;
      // Lossless compression preserves every palette pixel and transparent edge.
      await writeFile(join(stage,path),buffer);
      unique.set(hash,paths.length); paths.push(path);
    }
    remap.push(unique.get(hash));
  }
  for(const sprite of Object.values(payload.sprites)) {
    // Several clips share the author's boxes/origins arrays. Never move them twice.
    sprite.boxes=sprite.boxes.map(b=>({...b}));
    sprite.origins=sprite.origins.map(o=>({...o}));
    sprite.frames.forEach((frame,i)=>{
      const crop=crops[frame],box=sprite.boxes[i],origin=sprite.origins[i];
      const x=Math.max(box.x,crop.left),y=Math.max(box.y,crop.top);
      sprite.boxes[i]={x:x-crop.left,y:y-crop.top,w:Math.min(box.x+box.w,crop.left+crop.width)-x,h:Math.min(box.y+box.h,crop.top+crop.height)-y};
      sprite.origins[i]={x:origin.x-crop.left,y:origin.y-crop.top};
    });
    const x=Math.min(...sprite.boxes.map(b=>b.x)),y=Math.min(...sprite.boxes.map(b=>b.y));
    sprite.bbox={x,y,w:Math.max(...sprite.boxes.map(b=>b.x+b.w))-x,h:Math.max(...sprite.boxes.map(b=>b.y+b.h))-y};
    sprite.frames=sprite.frames.map(i=>remap[i]);
  }
  for(const prop of payload.isana.props) {
    const crop=crops[prop.img]; prop.origin=[prop.origin[0]-crop.left,prop.origin[1]-crop.top];
    prop.w=crop.width;prop.h=crop.height;prop.img=remap[prop.img];
  }
  payload.images=paths;
  for(const [id,url] of Object.entries(payload.portraits)) {
    const path=`portrait-${id}.png`;
    await sharp(Buffer.from(url.split(',')[1],'base64')).png().toFile(join(stage,path));
    payload.portraits[id]=path;
  }
  // Menu portraits only need a few hundred pixels, not the 2K authoring images.
  const portraitSources = Object.fromEntries(['ronin','kaito','bastion','kade','sora','isana','enemy-warden','enemy-glasswitch','enemy-regent','enemy-sevrin'].map(id => [id, `${id}-cinematic-v1`]));
  for(const [id,source] of Object.entries(portraitSources)) {
    const path=`portrait-${id}.png`;
    await sharp(`public/portraits/${source}.png`).resize({width:256,height:256,fit:'inside',withoutEnlargement:true,kernel:'nearest'}).png({compressionLevel:9}).toFile(join(stage,path));
    payload.portraits[id]=path;
  }
  await writeFile(join(stage,'manifest.json'),JSON.stringify(payload));
  await writeFile(join(stage,'build.json'),JSON.stringify({fingerprint:await artFingerprint(),sprites:Object.keys(payload.sprites).length,images:paths.length,decodedBytes},null,2)+'\n');
  await rm('public/sprites/runtime',{recursive:true,force:true}); await rename(stage,'public/sprites/runtime');
  console.log(`Baked ${Object.keys(payload.sprites).length} clips, ${paths.length} unique frames, ${(decodedBytes/1048576).toFixed(1)} MB decoded.`);
} finally { await browser?.close(); await server.close(); }
