import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../src/render.js';

test('rainbow celebration doubles confetti at every era and retains reduced-motion and particle limits',()=>{
  for(const lastStage of [0,3,6,10,10000]){
    const normal={confetti:[],lastStage,reducedMotion:false},rainbow={confetti:[],lastStage,reducedMotion:false};
    Renderer.prototype.celebrateKeyword.call(normal,0);
    Renderer.prototype.celebrateKeyword.call(rainbow,0,2);
    assert.equal(rainbow.confetti.length,normal.confetti.length*2);
    for(let n=0;n<20;n++)Renderer.prototype.celebrateKeyword.call(rainbow,0,2);
    assert.ok(rainbow.confetti.length<=200);
  }
  const reduced={confetti:[],lastStage:6,reducedMotion:true};
  Renderer.prototype.celebrateKeyword.call(reduced,0,2);assert.equal(reduced.confetti.length,0);
});
