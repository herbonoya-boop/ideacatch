import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R} from '../src/config.js';

test('missed effect stars preserve score, combo and petals',()=>{
  for(const bulbColor of ['red','blue','black']){
    const g=new Game(1);g.spawn=999;g.score=100;g.combo=7;
    g.items=[{type:'bulb',bulbColor,x:0,y:R.height+21,speed:100}];g.update();
    assert.equal(g.score,100);assert.equal(g.combo,7);assert.equal(g.lives,5);
    assert.equal(g.items.length,0);assert.equal(g.events.length,0);
  }
});
test('idea bulbs shatter at the floor once and deduct ten points without negative totals',()=>{
  for(const bulbColor of ['yellow','rainbow'])for(const score of [5,100]){
    const g=new Game(1);g.spawn=999;g.score=score;g.combo=7;
    g.items=[{type:'bulb',bulbColor,x:0,y:R.footY+11,speed:100}];g.update();
    assert.equal(g.score,Math.max(0,score-10));assert.equal(g.lives,4.5);assert.equal(g.combo,0);
    assert.equal(g.events.filter(e=>e.type==='miss').length,1);
    assert.equal(g.events[0].y,R.footY+12);assert.equal(g.items.length,0);
    g.update();assert.equal(g.lives,4.5);
  }
});
test('black star freezes for one second then resumes falling',()=>{
  const g=new Game(1);g.spawn=999;g.collect({type:'bulb',bulbColor:'black',x:g.x});
  assert.equal(g.fallEffect.until,1);g.time=.99;assert.equal(g.fallMultiplier(),0);
  g.time=1;assert.equal(g.fallMultiplier(),1);
});
