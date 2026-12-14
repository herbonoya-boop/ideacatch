import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,random} from '../src/engine.js';
import {R} from '../src/config.js';
import {createPattern,landingGap} from '../src/patterns.js';
import {keywordProgress} from '../src/keyword-progress.js';
import {bindPress} from '../src/press-input.js';

test('early routes are simple and later route bank includes wide and jump-gap rhythms',()=>{
  const early=new Set(),late=new Set();
  for(let seed=0;seed<100;seed++){
    const a=createPattern(0,random(seed)),b=createPattern(3,random(seed));
    early.add(a.name);late.add(b.name);
    assert.equal(a.lanes.length,8);assert.ok(b.lanes.every(lane=>lane>=0 && lane<=4));
    assert.deepEqual(createPattern(3,random(seed)),b);
  }
  assert.deepEqual([...early].sort(),['echo','return','stair','syncopation','zigzag']);
  assert.deepEqual([...late].sort(),['echo','jump-gap','return','stair','syncopation','wide','zigzag']);
  assert.ok(landingGap(272)>=landingGap(68));
  assert.ok(landingGap(272)>=.3/R.spawnBoost,'fast movement cannot remove the minimum reaction gap');
});
test('keyword focus stays stable during spawning and follows collected unfinished ideas',()=>{
  const game=new Game(42);
  game.items=[];game.spawnItem('bulb');
  const focus=keywordProgress(game);assert.ok(focus);
  for(let n=0;n<30;n++){game.items=[];game.spawnItem('bulb');}
  assert.equal(keywordProgress(game).index,focus.index);
  game.keywordCounts[focus.index][0]=1;assert.equal(keywordProgress(game).collected,1);
  game.completedKeywords.push(focus.index);assert.notEqual(keywordProgress(game).index,focus.index);
  const next=keywordProgress(game).index;
  game.collect({type:'bulb',keywordIndex:next,letterIndex:0,x:game.x});
  assert.equal(keywordProgress(game).index,next);
});
test('red doubles pickups but not fixed completion bonus or penalties, expires and is replaced by blue',()=>{
  const game=new Game(1);game.fallEffect={color:'red',until:2};game.keywordCounts[0][0]=1;
  game.collect({type:'bulb',keywordIndex:0,letterIndex:0,x:game.x});
  assert.equal(game.score,20);assert.equal(game.duplicateBonus,0);assert.equal(game.riskBonus,10);
  game.keywordCounts[1]=game.keywordCounts[1].map(()=>1);game.keywordCounts[1][0]=0;
  game.collect({type:'bulb',keywordIndex:1,letterIndex:0,x:game.x});
  assert.equal(game.keywordBonus,100);assert.equal(game.riskBonus,20);assert.equal(game.score,140);
  game.collect({type:'poop',x:game.x});assert.equal(game.score,120);
  game.collect({type:'bulb',bulbColor:'blue',x:game.x});assert.equal(game.fallEffect.color,'blue');
  game.time=2.1;game.collect({type:'bulb',x:game.x});
  assert.equal(game.events.filter(event=>event.type==='catch').at(-1).multiplier,1);
});
test('consecutive red bulbs stack x2 x4 x8, refresh two seconds, and reset after expiry or blue',()=>{
  const game=new Game(1),red={type:'bulb',bulbColor:'red',x:187.5};
  game.collect(red);assert.equal(game.scoreMultiplier(),2);assert.equal(game.score,20);
  game.time=1;game.collect(red);assert.equal(game.scoreMultiplier(),4);assert.equal(game.fallEffect.until,3);
  assert.equal(game.score,60);assert.equal(game.fallMultiplier(),1.35);
  game.time=1.5;game.collect(red);assert.equal(game.scoreMultiplier(),8);assert.equal(game.score,140);
  game.time=1.8;game.collect(red);assert.equal(game.scoreMultiplier(),8);assert.equal(game.fallEffect.until,3.8);
  game.time=3.81;assert.equal(game.scoreMultiplier(),1);game.collect(red);assert.equal(game.scoreMultiplier(),2);
  game.collect({type:'bulb',bulbColor:'blue',x:187.5});assert.equal(game.scoreMultiplier(),1);
  game.collect(red);assert.equal(game.scoreMultiplier(),2);
  game.restartStage();assert.equal(game.scoreMultiplier(),1);
});
test('stage summary snapshots only newly completed keywords and is not duplicated on reset',()=>{
  const game=new Game(1);game.score=1499;game.peak=1499;game.stageScoreStart=1000;
  game.completedKeywords=[0,2,3,4,5,6,7,8];game.stageKeywordStartCount=8;game.keywordBonus=100;game.stageKeywordBonusStart=100;
  game.keywordCounts[1]=game.keywordCounts[1].map(()=>1);game.keywordCounts[1][0]=0;
  game.collect({type:'bulb',keywordIndex:1,letterIndex:0,x:game.x});
  const summary=game.events.find(event=>event.type==='level').summary;
  assert.deepEqual(summary.keywords,[1]);assert.equal(summary.keywordBonus,100);assert.equal(summary.points,609);
  game.restartStage();assert.equal(game.stageSummaries.length,1);assert.equal(game.stageKeywordStartCount,9);
});
test('touch presses support two fingers, cancellation, keyboard activation and suppress duplicate clicks',()=>{
  function button(){const listeners={};return {addEventListener:(type,handler)=>{(listeners[type]??=[]).push(handler);},fire(type,event){for(const handler of listeners[type]??[])handler({preventDefault(){},...event});}};}
  const game=new Game(1),left=button(),jump=button();
  bindPress(left,()=>game.shift(-1));bindPress(jump,()=>game.jump());
  left.fire('pointerdown',{pointerType:'touch',pointerId:1,isPrimary:true});
  jump.fire('pointerdown',{pointerType:'touch',pointerId:2,isPrimary:false});
  assert.equal(game.lane,1);assert.ok(game.jumpUntil>0);
  left.fire('click',{detail:1});assert.equal(game.lane,1);
  left.fire('pointerdown',{pointerType:'touch',pointerId:1});assert.equal(game.lane,1);
  left.fire('pointercancel',{pointerId:1});left.fire('pointerdown',{pointerType:'touch',pointerId:1});assert.equal(game.lane,0);
  const right=button();bindPress(right,()=>game.shift(1));right.fire('click',{detail:0});assert.equal(game.lane,1);
});
