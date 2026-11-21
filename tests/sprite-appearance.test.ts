import test from 'node:test';
import assert from 'node:assert/strict';
import {idlePalette,lockIdlePalette} from '../src/sprite-appearance';

test('idle-palette reduction retains original colours rather than inventing shades',()=>{
 const colors=new Map<number,number>();for(let r=0;r<256;r+=11)for(let g=0;g<256;g+=13)colors.set((r<<16)|(g<<8)|37,1+(r+g)%40);
 const palette=idlePalette(colors,48);assert.equal(palette.length,48);
 for(const [r,g,b]of palette)assert.ok(colors.has((r<<16)|(g<<8)|b));
});
test('imported sprite colours and antialiased alpha map exactly to the idle native grid',()=>{
 const pixels=new Uint8ClampedArray([18,102,90,220,180,20,80,255,20,80,80,127]),palette=[[20,100,90],[160,20,70]];
 lockIdlePalette(pixels,palette);assert.deepEqual([...pixels],[20,100,90,255,160,20,70,255,0,0,0,0]);
 const repeated=new Uint8ClampedArray([19,101,90,255,19,101,90,255]);lockIdlePalette(repeated,palette);assert.deepEqual([...repeated],[20,100,90,255,20,100,90,255]);
});
