import test from 'node:test';
import assert from 'node:assert/strict';
import {difficulty,difficultyForScore} from '../src/config.js';
import {createPattern} from '../src/patterns.js';
import {random} from '../src/engine.js';

test('fall speed, spawn interval and hazard probability meet continuously at every year boundary',()=>{
  for(let level=1;level<=15;level++){
    const score=difficulty(level).score,left=difficultyForScore(score-.001),right=difficultyForScore(score+.001);
    const previousEndpoint=difficultyForScore(score,level-1),currentStart=difficultyForScore(score,level);
    for(const key of ['speed','interval','minFall','maxFall','hazardChance']){
      assert.ok(Math.abs(left[key]-right[key])<.00001,`${level} ${key} jumps`);
      assert.ok(Math.abs(previousEndpoint[key]-currentStart[key])<1e-10);
    }
  }
});
test('random falling-speed range stays controlled while difficulty rises gradually',()=>{
  let lastSpeed=0,lastHazards=0,lastInterval=Infinity;
  for(let score=0;score<=100000;score+=100){
    const d=difficultyForScore(score);
    assert.ok(d.speed>=lastSpeed && d.hazardChance>=lastHazards && d.interval<=lastInterval);
    assert.ok(d.maxFall/d.minFall<=1.8);assert.ok(d.hazardChance<=.68);
    lastSpeed=d.speed;lastHazards=d.hazardChance;lastInterval=d.interval;
  }
});
test('advanced movement routes are introduced gradually instead of switching on all at once',()=>{
  const count=(level,progress)=>{
    let total=0;for(let seed=0;seed<1000;seed++)if(['wide','jump-gap'].includes(createPattern(level,random(seed),progress).name))total++;
    return total;
  };
  assert.equal(count(1,0),0);
  const middle=count(1,.8),later=count(2,1);
  assert.ok(middle>0 && middle<300);assert.ok(later>middle && later<650);
});
