import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R} from '../src/config.js';
import {formatDuration} from '../src/run-summary.js';
import {savePracticeRun} from '../src/leaderboard.js';

test('rainbows occupy every sixth pickup slot and the fast fall setting remains',()=>{
  const game=new Game(42);let rainbows=0;
  for(let n=1;n<=36;n++){
    game.items=[];game.spawnItem('bulb');const item=game.items[0];
    assert.equal(item.rainbow,n%6===0);if(item.rainbow){rainbows++;assert.equal(item.speedBand,'fast');}
  }
  assert.equal(rainbows,6);assert.equal(R.rainbowSpeed,1.3);
});

test('all completed pieces and very long elapsed time never auto-end play or stop scoring',()=>{
  const game=new Game(1);game.spawn=999;game.time=86400;game.level=10;
  game.completedKeywords=Array.from({length:100},(_,n)=>n);
  game.keywordCounts=game.keywordCounts.map(letters=>letters.map(()=>1));
  game.allKeywordsScore=10000;game.score=game.peak=17999;
  game.update();assert.equal(game.done,false);
  game.collect({type:'bulb',rainbow:true,keywordIndex:0,letterIndex:0,x:game.x});
  assert.ok(game.score>=18000);assert.equal(game.level,11);assert.equal(game.completedKeywords.length,100);assert.equal(game.done,false);
  game.lives=1;game.losePetal('miss',{x:0},10);assert.equal(game.done,true);
});

test('survival duration is stored for comparison while rank is still based on score',()=>{
  let saved='[]';const storage={getItem:()=>saved,setItem:(_,value)=>saved=value};
  const base={character:'mugung',createdAt:1};
  savePracticeRun(storage,{...base,id:'a',score:500,duration:600});
  const board=savePracticeRun(storage,{...base,id:'b',score:1000,duration:300});
  assert.equal(board.me.rank,1);assert.equal(board.me.duration,300);
  assert.equal(board.top100[1].duration,600);
  assert.equal(formatDuration(65.9),'1:05');assert.equal(formatDuration(3661),'1:01:01');
});
