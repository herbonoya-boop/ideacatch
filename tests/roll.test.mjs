import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {LaneControl} from '../src/controls.js';
import {LANES,R} from '../src/config.js';

test('down plus either direction rolls one lane in both key orders, including the same timestamp',()=>{
  for(const direction of [-1,1])for(const downFirst of [false,true])for(const delay of [0,40,100]){
    const game=new Game(1),control=new LaneControl(game);game.spawn=999;
    const key=direction<0?'ArrowLeft':'ArrowRight';
    control.keyDown(downFirst?'ArrowDown':key,false,0);
    if(!downFirst && delay)game.update();
    control.keyDown(downFirst?key:'ArrowDown',false,delay);
    assert.equal(game.lane,2+direction);assert.ok(game.rollUntil>game.time);
    for(let n=0;n<15;n++)game.update();assert.equal(game.x,LANES[2+direction]);
    assert.equal(game.dashUntil,0);
  }
});

test('roll protects against both hazards once but not missed idea bulbs, and protection expires',()=>{
  for(const type of ['poop','trash']){
    const game=new Game(1);game.spawn=999;game.roll(1);
    game.items=[{type,x:game.x,y:R.basketY-1,speed:150}];game.update();
    assert.equal(game.lives,5);assert.equal(game.events.filter(event=>event.type==='dodge' && event.roll).length,1);
    game.items=[{type:'bulb',x:0,y:R.footY+13,speed:150}];game.update();assert.equal(game.lives,4);
    for(let n=0;n<12;n++)game.update();
    game.collect({type,x:game.x});assert.equal(game.lives,3);
  }
});

test('roll has cooldown, cannot be repeated by holding keys or at an edge, and cannot start airborne',()=>{
  const game=new Game(1),control=new LaneControl(game);game.spawn=999;
  control.keyDown('ArrowDown',false,0);control.keyDown('ArrowRight',false,0);
  const until=game.rollUntil;control.keyDown('ArrowRight',true,100);assert.equal(game.rollUntil,until);
  assert.equal(game.roll(-1),false);
  game.time=R.rollDuration+.01;assert.equal(game.roll(-1),false);
  game.time=R.rollCooldown+.01;assert.equal(game.roll(-1),true);
  const edge=new Game(1);edge.lane=0;edge.x=edge.target=LANES[0];assert.equal(edge.roll(-1),false);assert.equal(edge.rollUntil,0);
  const airborne=new Game(1);airborne.jump();assert.equal(airborne.roll(1),false);
});

test('rolling still catches bulbs, ordinary movement responds immediately and cancels protection',()=>{
  const game=new Game(1);game.spawn=999;game.roll(1);
  game.items=[{type:'bulb',x:game.x,y:R.footY-20,speed:150}];game.update();assert.equal(game.caught,1);
  const before=game.x;game.shift(-1);game.update();assert.ok(game.x<before);assert.equal(game.rollUntil,0);
});
