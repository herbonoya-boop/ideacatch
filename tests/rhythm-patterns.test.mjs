import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,random} from '../src/engine.js';
import {R,difficulty} from '../src/config.js';
import {createPattern} from '../src/patterns.js';

test('2026 and 2027 base falling speed is 1.5 times the previous setting without a later slowdown',()=>{
  assert.equal(difficulty(0).speed,1*1.5);assert.ok(Math.abs(difficulty(1).speed-1.15*1.5)<1e-10);
  for(let level=1;level<12;level++)assert.ok(difficulty(level).speed>=difficulty(level-1).speed);
});

test('early patterns provide varied lanes and musical short-long beats without changing average tempo',()=>{
  const names=new Set();let syncopated=false;
  for(let seed=0;seed<100;seed++){
    const pattern=createPattern(0,random(seed));names.add(pattern.name);
    assert.equal(pattern.beats.length,pattern.lanes.length);
    assert.ok(pattern.beats.every(beat=>beat>=.8 && beat<=1.4));
    assert.ok(Math.abs(pattern.beats.reduce((a,b)=>a+b,0)/pattern.beats.length-1)<1e-10);
    if(new Set(pattern.beats).size>1)syncopated=true;
  }
  assert.equal(names.size,5);assert.ok(syncopated);
});

test('more frequent rainbow bulbs are 1.3 times faster for the same random fall factor and remain in arrival order',()=>{
  for(const level of [0,1,3,6]){
    const normal=new Game(42),rainbow=new Game(42);normal.level=rainbow.level=level;
    rainbow.bulbSpawnCount=R.rainbowEvery-1;
    normal.spawnItem('bulb');rainbow.spawnItem('bulb');
    assert.ok(Math.abs(rainbow.items[0].speed/normal.items[0].speed-1.3)<1e-10);
    assert.equal(rainbow.items[0].rainbow,true);
    const stream=new Game(42);stream.level=level;
    for(let n=1;n<=24;n++){
      if(!stream.spawnItem('bulb')){for(const item of stream.items)item.y+=120;continue;}
      const item=stream.items.at(-1),previous=stream.items.at(-2);
      if(previous)assert.ok((R.basketY-item.y)/item.speed>(R.basketY-previous.y)/previous.speed);
    }
  }
});
