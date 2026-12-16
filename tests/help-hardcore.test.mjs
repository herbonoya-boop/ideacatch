import test from 'node:test';
import assert from 'node:assert/strict';
import {soundForGameEvent,Audio} from '../src/audio.js';
import {paintHelpItems} from '../src/help-items.js';
test('hardcore pickup sounds change while hazards and slowdown stay identifiable',()=>{
  assert.equal(soundForGameEvent({type:'catch'}),'catch');
  assert.equal(soundForGameEvent({type:'catch'},true),'hardCatch');
  assert.equal(soundForGameEvent({type:'catch',rainbow:true},true),'hardRainbow');
  assert.equal(soundForGameEvent({type:'catch',bulbColor:'red'},true),'hardSpeedup');
  assert.equal(soundForGameEvent({type:'catch',bulbColor:'blue'},true),'slowdown');
  assert.equal(soundForGameEvent({type:'hit',itemType:'trash'},true),'trash');
  const calls=[],audio={enabled:true,ctx:{currentTime:0},sweep(...args){calls.push(args);},tone(...args){calls.push(args);}};
  for(const kind of ['hardCatch','hardRainbow','hardSpeedup','hardDodge'])Audio.prototype.effect.call(audio,kind);
  assert.equal(calls.length,7);
});
test('help uses the actual item painter and always restores the gameplay context',()=>{
  const original={},ctx={translate(){},scale(){}},seen=[];
  const root={querySelectorAll:()=>['yellow','rainbow','crate','trash','poop'].map(helpItem=>({dataset:{helpItem},getContext:()=>ctx}))};
  const renderer={ctx:original,item(item){assert.equal(this.ctx,ctx);seen.push(item);}};
  paintHelpItems(root,renderer);assert.equal(renderer.ctx,original);assert.equal(seen.length,5);
  assert.equal(seen[1].rainbow,true);assert.equal(seen[2].type,'crate');
  renderer.item=()=>{throw Error('paint failed');};assert.throws(()=>paintHelpItems(root,renderer));assert.equal(renderer.ctx,original);
});
