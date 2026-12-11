import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {comboMultiplier} from '../src/config.js';
import {bindRunSummary,renderRunSummary} from '../src/run-summary.js';

test('combo thresholds multiply every pickup, with a fourfold cap',()=>{
  for(const [combo,multiplier] of [[1,1],[9,1],[10,2],[19,2],[20,3],[29,3],[30,4],[999,4]]){
    assert.equal(comboMultiplier(combo),multiplier);
    for(const rainbow of [false,true])for(const red of [1,2,4,8]){
      const game=new Game(1);game.combo=combo-1;
      game.fallEffect={color:'red',scoreMultiplier:red,until:2};
      game.collect({type:'bulb',rainbow,x:game.x});
      const base=rainbow?50:10;
      assert.equal(game.score,base*multiplier*red);
      assert.equal(game.bonus,base*(multiplier-1));
      assert.equal(game.riskBonus,base*multiplier*(red-1));
    }
  }
});

test('completion stays at 100 with max combo and fever; duplicate letters have no extra bonus',()=>{
  const game=new Game(1);game.combo=29;game.fallEffect={color:'red',scoreMultiplier:8,until:2};
  game.keywordCounts[0]=game.keywordCounts[0].map(()=>1);game.keywordCounts[0][0]=0;
  const item={type:'bulb',keywordIndex:0,letterIndex:0,x:game.x};
  game.collect(item);assert.equal(game.score,420);assert.equal(game.keywordBonus,100);
  game.collect(item);assert.equal(game.score,740);assert.equal(game.keywordBonus,100);
  game.losePetal('miss',{x:0},10);game.fallEffect=null;
  game.collect(item);assert.equal(game.combo,1);assert.equal(game.score,740);
});

test('ending summary retains final stats and waits for the chosen destination',()=>{
  const nodes=new Map(),routes=[];let focused=false;
  const root={getElementById(id){if(!nodes.has(id))nodes.set(id,{focus(){focused=true;}});return nodes.get(id);}};
  const game=new Game(1);game.done=true;game.score=12345;game.maxCombo=38;game.combo=0;game.caught=102;game.level=6;
  game.completedKeywords=Array.from({length:54},(_,n)=>n);
  bindRunSummary(root,route=>routes.push(route));renderRunSummary(root,game);
  assert.equal(nodes.get('summary-score').textContent,'12,345');
  assert.equal(nodes.get('summary-combo').textContent,'38');
  assert.equal(nodes.get('summary-caught').textContent,'102');
  assert.match(nodes.get('summary-pieces').textContent,/2032.*54/);assert.ok(focused);
  assert.deepEqual(routes,[],'rendering results must not auto-navigate');
  const time=game.time;for(let n=0;n<60;n++)game.update();assert.equal(game.time,time);
  nodes.get('summary-keywords').onclick();assert.deepEqual(routes,['keywords']);
  nodes.get('summary-scoreboard').onclick();assert.deepEqual(routes,['keywords','result']);
});
