import test from 'node:test';
import assert from 'node:assert/strict';
import {Audio,soundForGameEvent} from '../src/audio.js';
import {Game} from '../src/engine.js';
import {Renderer} from '../src/render.js';

test('actual pickup and hit events choose distinct sounds',()=>{
  for(const [item,sound] of [
    [{type:'bulb'},'catch'],[{type:'bulb',rainbow:true},'rainbow'],
    [{type:'bulb',bulbColor:'red'},'speedup'],[{type:'bulb',bulbColor:'blue'},'slowdown'],
    [{type:'poop'},'poop'],[{type:'trash'},'trash'],
  ]){
    const game=new Game(1);game.collect({...item,x:game.x});
    const event=game.events.find(event=>['catch','hit'].includes(event.type));
    assert.equal(soundForGameEvent(event),sound);
  }
});

test('synthesized sounds have distinct rising notes, siren, crackle and boing shapes and obey mute',()=>{
  const audio=new Audio(),calls=[];audio.enabled=true;audio.ctx={currentTime:1};
  audio.tone=(...args)=>calls.push(['tone',...args]);audio.sweep=(...args)=>calls.push(['sweep',...args]);audio.crackle=()=>calls.push(['crackle']);
  audio.effect('catch');assert.equal(calls.length,2);assert.equal(calls[0][0],'sweep');assert.deepEqual(calls[0][1],[1500,820,420]);const normalPitch=calls[0][1].at(-1);calls.length=0;
  audio.effect('rainbow');assert.equal(calls.length,4);assert.ok(calls[0][1]>normalPitch);calls.length=0;
  audio.effect('speedup');assert.deepEqual(calls[0][1],[620,1120,620,1120]);calls.length=0;
  audio.effect('poop');assert.equal(calls[0][0],'crackle');assert.equal(calls[1][4],'sawtooth');calls.length=0;
  audio.effect('trash');assert.deepEqual(calls[0][1],[720,180,330,150]);calls.length=0;
  audio.enabled=false;for(const kind of ['catch','rainbow','speedup','poop','trash'])audio.effect(kind);
  assert.deepEqual(calls,[]);
});

test('special item popups differ and remain bounded alongside the next ordinary combo',()=>{
  const renderer={particles:[],catches:[]};
  Renderer.prototype.specialPickup.call(renderer,{rainbow:true,x:50,y:500});
  assert.equal(renderer.particles[0].text,'RAINBOW!');
  Renderer.prototype.burst.call(renderer,{type:'catch',combo:2,x:50,y:500,points:10});
  assert.ok(renderer.particles.some(p=>p.special));assert.ok(renderer.particles.some(p=>p.catch));
  for(let n=0;n<20;n++)Renderer.prototype.specialPickup.call(renderer,{rainbow:false,multiplier:4,x:330,y:500});
  const specials=renderer.particles.filter(p=>p.special);assert.equal(specials.length,1);
  assert.equal(specials[0].text,'SPEED UP!');assert.match(specials[0].detail,/×4/);
  assert.equal(specials[0].duration,.85);assert.ok(specials[0].x<=280);
});

test('ten percent extra hazard chance applies to both poop and trash while using the existing safe spawner',()=>{
  // .077 lies above the old 2026 chance (.0738) and below its 1.1× value (.0812).
  for(const [roll,expected] of [[.25,'poop'],[.75,'trash']]){
    const game=new Game(1),spawned=[],randoms=[.077,roll];game.spawn=0;
    game.rng=()=>randoms.shift();game.spawnItem=type=>{spawned.push(type);return true;};
    game.update();assert.deepEqual(spawned,['bulb',expected]);
  }
});
