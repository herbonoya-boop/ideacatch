import test from 'node:test';
import assert from 'node:assert/strict';
import {bindDirectionalPad} from '../src/directional-pad.js';
function setup(){
  const events=new Map(),globalEvents=new Map(),calls=[];
  const buttons=Array.from({length:6},(_,i)=>({id:i,classList:{add(){},remove(){}},getBoundingClientRect:()=>({left:(i%3)*100,right:(i%3)*100+94,top:Math.floor(i/3)*70,bottom:Math.floor(i/3)*70+64})}));
  const pad={querySelectorAll:()=>buttons,getBoundingClientRect:()=>({left:0,right:294,top:0,bottom:134}),addEventListener(type,fn){events.set(type,fn);},setPointerCapture(){throw Error('capture unavailable');}};
  const host={addEventListener(type,fn){globalEvents.set(type,fn);}};
  const bindings=new Map([1,3,4,5].map(i=>[buttons[i],{down(){calls.push(`down${i}`);},up(){calls.push(`up${i}`);}}]));
  const clear=bindDirectionalPad(pad,bindings,host);
  const fire=(type,id,x,y)=>events.get(type)({pointerId:id,clientX:x,clientY:y,pointerType:'touch',preventDefault(){}});
  return {events,globalEvents,calls,fire,clear};
}
test('sliding between arrows changes direction and releasing outside clears held input',()=>{
  const s=setup();s.fire('pointerdown',1,20,90);s.fire('pointermove',1,230,90);
  assert.deepEqual(s.calls,['down3','up3','down5']);
  s.globalEvents.get('pointerup')({pointerId:1});assert.deepEqual(s.calls,['down3','up3','down5','up5']);
  s.fire('pointerdown',2,20,90);assert.equal(s.calls.at(-1),'down3');
});
test('multi-touch preserves down+direction and blur/cancel releases every finger',()=>{
  const s=setup();s.fire('pointerdown',1,130,90);s.fire('pointerdown',2,20,90);
  assert.deepEqual(s.calls,['down4','down3']);s.fire('pointercancel',2,20,90);assert.equal(s.calls.at(-1),'up3');
  s.globalEvents.get('blur')();assert.equal(s.calls.at(-1),'up4');
  const count=s.calls.length;s.fire('lostpointercapture',1,130,90);assert.equal(s.calls.length,count);
});
test('gaps resolve to nearest arrow, inventory stays separate and leaving pad releases',()=>{
  const s=setup();s.fire('pointerdown',1,96,90);assert.equal(s.calls[0],'down3');
  s.fire('pointermove',1,-5,90);assert.equal(s.calls.at(-1),'up3');
  s.fire('pointermove',1,230,90);assert.equal(s.calls.at(-1),'down5');s.clear();
  const count=s.calls.length;s.fire('pointerdown',2,20,20);assert.equal(s.calls.length,count);
});
