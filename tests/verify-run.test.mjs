import test from 'node:test';
import assert from 'node:assert/strict';
import { replayRun, RULES_VERSION } from '../server/verify-run.js';
const session={seed:42,character:'mugung',rulesVersion:RULES_VERSION};
const body=actions=>({rulesVersion:RULES_VERSION,actions});
test('trusted replay computes reproducible results without a submitted score',()=>{
  const a=replayRun(session,body([])),b=replayRun(session,body([]));
  assert.deepEqual(a,b);assert.ok(a.score>=0);assert.equal(a.lives,0);
  assert.throws(()=>replayRun(session,{...body([]),score:999999}),/schema/);
  assert.throws(()=>replayRun(session,{...body([]),seed:123}),/schema/);
});
test('replay rejects teleport commands, invalid directions and action flooding',()=>{
  for(const actions of [[{tick:0,kind:'teleport',direction:1}],[{tick:0,kind:'tap',direction:5}],[{tick:0,kind:'tap',direction:1,x:999}]])assert.throws(()=>replayRun(session,body(actions)),/INVALID_RUN/);
  assert.throws(()=>replayRun(session,body(Array.from({length:31},()=>({tick:0,kind:'tap',direction:1})))),/flood/);
});
test('replay rejects malformed time, expired rules and post-end actions',()=>{
  for(const tick of [-1,.5,Infinity,Number.MAX_SAFE_INTEGER])assert.throws(()=>replayRun(session,body([{tick,kind:'reset'}])),/order/);
  assert.throws(()=>replayRun(session,body([{tick:2,kind:'reset'},{tick:1,kind:'reset'}])),/order/);
  assert.throws(()=>replayRun({...session,rulesVersion:'old'},body([])),/session/);
  assert.throws(()=>replayRun(session,body([{tick:3500,kind:'reset'}])),/after game end/);
});
