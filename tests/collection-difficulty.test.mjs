import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R} from '../src/config.js';
import {yearDifficulty} from '../src/year-keywords.js';

test('idea count excludes stars, healing and crates but includes magnet bulbs',()=>{
  const g=new Game(1);
  for(const bulbColor of ['red','blue','yellow','rainbow'])g.collect({type:'bulb',bulbColor,rainbow:bulbColor==='rainbow',x:g.x});
  assert.equal(g.ideaCaught,2);
  for(const type of ['petal','fullPetal','crate'])g.collect({type,x:g.x});
  assert.equal(g.ideaCaught,2);
  g.inventory=['magnet',null];g.items=[{type:'bulb',bulbColor:'yellow',x:30,y:100}];g.useInventory(0);
  assert.equal(g.ideaCaught,3);
});
test('difficulty rises smoothly per catch and does not jump with years or bonuses',()=>{
  const g=new Game(1),base=yearDifficulty(g);let prev=base;
  for(let count=1;count<=2500;count++){
    g.ideaCaught=count;const d=yearDifficulty(g);
    assert.ok(d.speed>=prev.speed && d.speed-prev.speed<.003);
    assert.ok(d.hazardChance>=prev.hazardChance && d.hazardChance-prev.hazardChance<.0002);
    assert.ok(d.interval<=prev.interval);assert.ok(d.speed<=3);assert.ok(d.hazardChance<=.5);
    prev=d;
  }
  g.ideaCaught=20;assert.ok(Math.abs(yearDifficulty(g).speed/base.speed-1.03)<1e-10);
  const before=yearDifficulty(g);g.level=10;g.peak=999999;g.completedKeywords=Array.from({length:100},(_,i)=>i);
  assert.deepEqual(yearDifficulty(g),before);
});
test('only missed idea bulbs cost lives, points and combo; hazards still hurt on collision',()=>{
  for(const [type,bulbColor] of [['bulb','red'],['bulb','blue'],['petal'],['fullPetal'],['crate'],['poop'],['trash']]){
    const g=new Game(1);g.spawn=999;g.nextCrateAt=999;g.score=100;g.combo=12;
    g.items=[{type,bulbColor,x:0,y:R.height+30,speed:200}];g.update();
    assert.equal(g.score,100);assert.equal(g.combo,12);assert.equal(g.lives,5);
  }
  for(const bulbColor of ['yellow','rainbow']){
    const g=new Game(1);g.spawn=999;g.score=100;g.combo=12;
    g.items=[{type:'bulb',bulbColor,rainbow:bulbColor==='rainbow',x:0,y:R.height+30,speed:200}];g.update();
    assert.equal(g.score,90);assert.equal(g.combo,0);assert.equal(g.lives,4);
  }
  const g=new Game(1);g.collect({type:'trash',x:g.x});assert.equal(g.lives,4);
});
