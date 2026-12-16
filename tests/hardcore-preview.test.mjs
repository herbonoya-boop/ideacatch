import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {prepareHardcorePreview} from '../src/hardcore-preview.js';
import {savePracticeRun} from '../src/leaderboard.js';
test('hardcore preview jumps to endless with test achievements and usable items',()=>{
  const g=prepareHardcorePreview(new Game(1));assert.equal(g.completedKeywords.length,100);assert.equal(g.level,10);assert.equal(g.score,0);assert.equal(g.keywordBonus,0);assert.equal(g.lives,5);assert.deepEqual(g.inventory,['red','magnet']);
  g.collect({type:'bulb',bulbColor:'yellow',x:g.x});assert.equal(g.level,10);assert.equal(g.keywordBonus,0);
});
test('preview never writes ranking storage and a regular game starts clean',()=>{
  const storage={getItem(){return '[]';},setItem(){throw Error('preview must not write');}};
  const board=savePracticeRun(storage,{score:999999},{preview:true});assert.equal(board.preview,true);assert.deepEqual(board.top100,[]);
  const regular=new Game(1);assert.equal(regular.completedKeywords.length,0);assert.equal(regular.level,0);assert.equal(regular.ideaCaught,0);
});
