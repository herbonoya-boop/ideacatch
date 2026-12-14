import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R} from '../src/config.js';
import {Renderer} from '../src/render.js';
import {YEAR_KEYWORDS,availableKeywords,completedTarget,yearProgress,yearDifficulty} from '../src/year-keywords.js';
import {companyForKeyword} from '../src/company-clusters.js';

test('annual company-balanced cohorts partition all 100 puzzle pieces without overlap',()=>{
  assert.equal(new Set(YEAR_KEYWORDS.flat()).size,100);
  assert.equal(YEAR_KEYWORDS.flat().length,100);
  assert.deepEqual(YEAR_KEYWORDS.map(indices=>indices.length),[9,9,9,9,9,9,12,12,11,11]);
  assert.equal(completedTarget(5),54);
  for(const indices of YEAR_KEYWORDS.slice(0,6))assert.ok(new Set(indices.map(index=>companyForKeyword(index).id)).size>=8);
});

test('years advance by puzzle goals irrespective of score and reach 2032 with 54 pieces',()=>{
  const game=new Game(2);game.score=game.peak=999999;
  game.collect({type:'bulb',x:game.x});assert.equal(game.level,0,'high score alone cannot advance');
  for(let level=0;level<10;level++){
    for(const index of YEAR_KEYWORDS[level]){
      game.collect({type:'bulb',rainbow:true,bulbColor:'rainbow',keywordIndex:index,letterIndex:0,x:game.x});
    }
    assert.equal(game.level,level+1);assert.equal(game.completedKeywords.length,completedTarget(level));
    if(game.level===6)assert.equal(game.completedKeywords.length,54);
  }
  assert.equal(game.allKeywordsScore,game.peak);
  game.score+=7999;game.peak=game.score;game.collect({type:'bulb',x:game.x});
  assert.equal(game.level,11,'endless future years continue after all 100 pieces');
});

test('spawns stay inside released cohorts and unfinished keywords remain available',()=>{
  for(const level of [0,1,5,9]){
    const game=new Game(42);game.level=level;
    for(let n=0;n<150;n++){
      game.items=[];game.spawnItem('bulb');
      const item=game.items[0];
      if(item.keywordIndex!==null)assert.ok(availableKeywords(level).includes(item.keywordIndex));
    }
  }
  const game=new Game(1),start=yearDifficulty(game).speed;
  game.completedKeywords=YEAR_KEYWORDS[0].slice(0,8);
  assert.equal(yearProgress(game),8/9);assert.equal(yearDifficulty(game).speed,start);
  game.ideaCaught=20;assert.ok(Math.abs(yearDifficulty(game).speed/start-1.03)<1e-10);
});

test('rainbow awards fifty base points plus keyword completion once, with red multiplier applied',()=>{
  for(const multiplier of [1,2,4,8]){
    const game=new Game(1);game.fallEffect={color:'red',until:2,scoreMultiplier:multiplier};
    const item={type:'bulb',rainbow:true,bulbColor:'rainbow',keywordIndex:0,letterIndex:0,x:game.x};
    game.collect(item);assert.equal(game.score,50*multiplier+100);
    assert.equal(game.keywordBonus,100);
    game.collect(item);assert.equal(game.score,100*multiplier+100,'repeat rainbow does not duplicate completion bonus');
  }
});

test('each catch shows its combo beside the collection location, with a short lifetime',()=>{
  const renderer={particles:[],catches:[]};
  for(const combo of [1,2,3,4,99]){
    Renderer.prototype.burst.call(renderer,{type:'catch',combo,x:120,basketX:130,y:520,points:10});
    const popup=renderer.particles.at(-1);
    assert.equal(popup.text,`×${combo}`);assert.equal(popup.x,130);assert.equal(popup.y,493);assert.equal(popup.duration,.48);
  }
});
