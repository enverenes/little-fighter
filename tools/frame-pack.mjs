import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

// Keep PNG compression and exact manifest ordering. Bound open descriptors.
export async function framePack(root='public/sprites/runtime') {
  const manifest=await readFile(join(root,'manifest.json'));
  const {images}=JSON.parse(manifest);
  const header=Buffer.alloc(8+images.length*4);
  header.write('KSS1');
  header.writeUInt32LE(manifest.length,4);
  const frames=[];
  for(let i=0;i<images.length;i+=32){
    const files=await Promise.all(images.slice(i,i+32).map(name=>readFile(join(root,name))));
    for(const png of files){
      header.writeUInt32LE(png.length,8+4*frames.length);
      frames.push(png);
    }
  }
  return Buffer.concat([header,manifest,...frames]);
}
