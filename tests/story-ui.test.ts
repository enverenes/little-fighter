import test from 'node:test';
import assert from 'node:assert/strict';
import type { BattleResult } from '../src/brawl';

const defeat:BattleResult={kind:'story',outcome:'lose',title:'The journey is not over',subtitle:'Your party and build are safe.',seconds:50,rows:[]};
test('Journey defeat exposes retry without offering a destructive new run action',async()=>{
 const original=globalThis.window;
 Object.defineProperty(globalThis,'window',{value:new EventTarget(),configurable:true});
 try{
 const {resultsMarkup}=await import('../src/battle-ui');
 const retry=resultsMarkup({...defeat,retryable:true});
 assert.match(retry,/data-result="retry"/);
 assert.match(retry,/Retry encounter/);
 assert.match(retry,/data-result="menu"/);
 assert.doesNotMatch(retry,/data-result="again"|data-result="fighters"/);
 const terminal=resultsMarkup({...defeat,retryable:false});
 assert.doesNotMatch(terminal,/data-result="retry"/);
 assert.match(terminal,/Start a new run/);
 const completed=resultsMarkup({...defeat,outcome:'clear'});
 assert.match(completed,/Play story again/);
 }finally{Object.defineProperty(globalThis,'window',{value:original,configurable:true});}
});
