// Server-only replay foundation. Not an authenticated submission endpoint.
// session MUST come from trusted server storage, never from the request body.
import { Game } from '../src/engine.js';
import { LaneControl } from '../src/controls.js';
import { R } from '../src/config.js';

export const RULES_VERSION = 'idea-catch-2026-12-14-v20';
// Resource bound for this undeployed batch verifier, not a gameplay deadline.
// Official endless sessions require incremental verification.
const MAX_TICKS = 60*60*60;
const MAX_ACTIONS = 108000;
function reject(reason){throw new Error(`INVALID_RUN: ${reason}`);}
function exactKeys(object,keys){return object && typeof object==='object' && !Array.isArray(object) && Object.keys(object).length===keys.length && keys.every(key=>Object.hasOwn(object,key));}

export function replayRun(session,submission){
  if(!session || !Number.isInteger(session.seed) || session.seed<0 || session.seed>0xffffffff || !['mugung','mujin'].includes(session.character) || session.rulesVersion!==RULES_VERSION)reject('server session');
  if(!exactKeys(submission,['rulesVersion','actions']) || submission.rulesVersion!==RULES_VERSION || !Array.isArray(submission.actions) || submission.actions.length>MAX_ACTIONS)reject('submission schema');
  let previous=-1,windowStart=0,windowCount=0;
  for(const action of submission.actions){
    const keys=action?.kind==='useItem'?['tick','kind','slot']:['reset','jump'].includes(action?.kind)?['tick','kind']:['tick','kind','direction'];
    if(!exactKeys(action,keys) || !Number.isInteger(action.tick) || action.tick<0 || action.tick>=MAX_TICKS || action.tick<previous)reject('action order');
    if(!['tap','single','reset','jump','roll','useItem'].includes(action.kind) || (['tap','single','roll'].includes(action.kind) && ![-1,1].includes(action.direction)) || (action.kind==='useItem' && ![0,1].includes(action.slot)))reject('action value');
    if(action.tick-windowStart>=60){windowStart=action.tick;windowCount=0;}
    if(++windowCount>30)reject('input flood');
    previous=action.tick;
  }
  const game=new Game(session.seed);game.character=session.character;
  const controls=new LaneControl(game);let cursor=0;
  for(let tick=0;tick<MAX_TICKS && !game.done;tick++){
    while(cursor<submission.actions.length && submission.actions[cursor].tick===tick){
      const action=submission.actions[cursor++];
      if(action.kind==='reset')controls.reset();
      else if(action.kind==='jump')controls.jump();
      else if(action.kind==='roll'){controls.lastTap=null;game.roll(action.direction);}
      else if(action.kind==='useItem')game.useInventory(action.slot);
      else if(action.kind==='single'){controls.lastTap=null;game.shift(action.direction);}
      else controls.tap(action.direction,tick*R.step*1000);
    }
    game.update(R.step);
    // Live stage transitions clear tap state; server uses the same rule.
    if(game.events.some(event=>event.type==='level'))controls.reset();
  }
  if(!game.done || cursor!==submission.actions.length)reject('actions after game end');
  return {score:game.score,caught:game.caught,maxCombo:game.maxCombo,comboBonus:game.bonus,keywordBonus:game.keywordBonus,riskBonus:game.riskBonus,duplicateBonus:game.duplicateBonus,completedKeywords:[...game.completedKeywords],stageSummaries:game.stageSummaries,lives:game.lives,time:game.time,rulesVersion:RULES_VERSION};
}
