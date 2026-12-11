import test from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../src/render.js';
import {Game} from '../src/engine.js';

test('ground movement makes bounded trailing dust, skips airborne/reduced motion, and expires',()=>{
  const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  const renderer={ctx,reducedMotion:false},game=new Game(1);
  Renderer.prototype.movementDust.call(renderer,game,1/60);assert.equal(renderer.moveDust.length,0);
  game.x+=68;Renderer.prototype.movementDust.call(renderer,game,1/60);
  assert.equal(renderer.moveDust.length,5);assert.ok(renderer.moveDust.every(p=>p.vx<0));
  const old=renderer.moveDust.length;game.jumpUntil=1;game.x-=68;
  Renderer.prototype.movementDust.call(renderer,game,1/60);assert.equal(renderer.moveDust.length,old);
  game.jumpUntil=0;game.dashUntil=1;
  for(let n=0;n<30;n++){game.x+=n%2?68:-68;Renderer.prototype.movementDust.call(renderer,game,1/60);}
  assert.ok(renderer.moveDust.length<=48);
  Renderer.prototype.movementDust.call(renderer,game,1);assert.equal(renderer.moveDust.length,0);
  renderer.reducedMotion=true;game.x+=68;Renderer.prototype.movementDust.call(renderer,game,1/60);assert.equal(renderer.moveDust.length,0);
});
