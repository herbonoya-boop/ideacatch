import test from 'node:test';
import assert from 'node:assert/strict';
import {ENCOURAGEMENTS,encouragementForRun,renderRunSummary} from '../src/run-summary.js';
import {Game} from '../src/engine.js';

test('encouragement pool has twelve distinct messages and remains stable for one run',()=>{
  assert.equal(ENCOURAGEMENTS.length,12);assert.equal(new Set(ENCOURAGEMENTS).size,12);
  const seen=new Set();
  for(let seed=0;seed<24;seed++){
    const game=new Game(seed);game.caught=20;
    const before=JSON.stringify(game);const message=encouragementForRun(game);
    assert.ok(ENCOURAGEMENTS.includes(message));assert.equal(encouragementForRun(game),message);
    assert.equal(JSON.stringify(game),before,'message selection cannot consume gameplay RNG or alter score');seen.add(message);
  }assert.equal(seen.size,12);
});

test('ending summary displays the selected mascot seated crying and keeps score and controls',()=>{
  for(const character of ['mugung','mujin']){
    const nodes=new Map(),root={getElementById(id){if(!nodes.has(id))nodes.set(id,{focus(){}});return nodes.get(id);}};
    const game=new Game(42);game.character=character;game.score=1234;
    renderRunSummary(root,game);
    assert.equal(nodes.get('summary-character').src,`/assets/character/${character}-seated-cry-v1.png`);
    assert.ok(ENCOURAGEMENTS.includes(nodes.get('summary-title').textContent));
    assert.equal(nodes.get('summary-score').textContent,'1,234');
  }
});
