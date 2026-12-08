import test from 'node:test';
import assert from 'node:assert/strict';
import {buildPracticeBoard,savePracticeRun} from '../src/leaderboard.js';
const run=(id,score)=>({id:String(id),score,character:'mugung',createdAt:1000+Number(id)});
test('board returns top 100 and exact current rank beyond the list',()=>{
  const board=buildPracticeBoard(Array.from({length:120},(_,n)=>run(n,120-n)),'119');
  assert.equal(board.top100.length,100);assert.equal(board.me.rank,120);assert.equal(board.total,120);
});
test('tied scores share competition ranks and current run is highlighted',()=>{
  const board=buildPracticeBoard([run(0,100),run(1,100),run(2,50)],'1');
  assert.deepEqual(board.top100.map(row=>row.rank),[1,1,3]);assert.equal(board.me.current,true);
});
test('practice storage ignores invalid records, handles repeat IDs and recovers from unavailability',()=>{
  let value=JSON.stringify([run(0,100),{...run(1,10),score:-1}]);
  const storage={getItem:()=>value,setItem:(_,next)=>{value=next;}};
  let board=savePracticeRun(storage,run(2,200));assert.equal(board.me.rank,1);assert.equal(board.total,2);
  board=savePracticeRun(storage,run(2,200));assert.equal(board.total,2);
  board=savePracticeRun({getItem(){throw Error()},setItem(){throw Error()}},run(3,50));
  assert.equal(board.me.rank,1);assert.equal(board.saved,false);
});
