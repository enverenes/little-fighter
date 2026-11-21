// Import generated portrait atlas cells without changing the authored artwork.
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
let req = createRequire(import.meta.url);
try { req.resolve('sharp'); } catch { req = createRequire(join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json')); }
const sharp = req('sharp');
for (const [file, columns, ids] of [
 ['heroes-cinematic-v1',3,['ronin','kaito','bastion','kade','sora','isana']],
 ['bosses-cinematic-v1',2,['enemy-warden','enemy-glasswitch','enemy-regent','enemy-sevrin']],
]) {
 const path = `artwork/portraits/${file}.png`, meta = await sharp(path).metadata();
 const width = Math.floor(meta.width / columns), height = Math.floor(meta.height / 2);
 for (const [i,id] of ids.entries()) {
  await sharp(path).extract({left:(i%columns)*width,top:Math.floor(i/columns)*height,width,height})
   .resize(256,256,{kernel:'nearest'}).png({compressionLevel:9}).toFile(`public/portraits/${id}-cinematic-v1.png`);
 }
}
