import test from 'node:test';
import assert from 'node:assert/strict';
import {bindGameTouchGestures} from '../src/touch-gestures.js';
test('rapid taps and double clicks suppress native zoom only on game controls',()=>{
  const listeners=new Map(),options=new Map();
  const root={addEventListener(type,fn,opt){listeners.set(type,fn);options.set(type,opt);},removeEventListener(type,fn){assert.equal(listeners.get(type),fn);listeners.delete(type);}};
  const unbind=bindGameTouchGestures(root);
  assert.equal(options.get('touchend').passive,false);
  let cancelled=0;
  for(let n=0;n<20;n++)listeners.get('touchend')({target:{closest:()=>({})},cancelable:true,preventDefault(){cancelled++;}});
  assert.equal(cancelled,20);
  listeners.get('dblclick')({target:{closest:()=>({})},cancelable:true,preventDefault(){cancelled++;}});
  assert.equal(cancelled,21);
  for(const cancelable of [true,false])listeners.get('touchend')({target:{closest:()=>null},cancelable,preventDefault(){throw Error('help or unrelated content must remain usable');}});
  listeners.get('touchend')({target:{closest:()=>({})},cancelable:false,preventDefault(){throw Error('non-cancelable event');}});
  assert.equal(listeners.has('pointerdown'),false);assert.equal(listeners.has('pointerup'),false);
  unbind();assert.equal(listeners.size,0);
});
