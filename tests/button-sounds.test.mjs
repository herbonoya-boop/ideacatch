import test from 'node:test';
import assert from 'node:assert/strict';
import {bindButtonSounds} from '../src/button-sounds.js';

test('button feedback covers pointer and keyboard once, ignoring disabled and non-button targets',()=>{
  const handlers={},root={addEventListener(type,handler){handlers[type]=handler;}};
  let sounds=0;bindButtonSounds(root,()=>sounds++);
  const button={disabled:false,getAttribute(){return null;}},target={closest(){return button;}};
  handlers.pointerdown({type:'pointerdown',target,button:0});assert.equal(sounds,1);
  handlers.click({type:'click',target,detail:1});assert.equal(sounds,1);
  handlers.click({type:'click',target,detail:0});assert.equal(sounds,2);
  button.disabled=true;handlers.pointerdown({type:'pointerdown',target,button:0});assert.equal(sounds,2);
  button.disabled=false;handlers.pointerdown({type:'pointerdown',target,button:2});assert.equal(sounds,2);
  handlers.pointerdown({type:'pointerdown',target:{closest(){return null;}},button:0});assert.equal(sounds,2);
});
