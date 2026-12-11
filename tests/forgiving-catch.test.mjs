import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R,LANES,playerGeometry} from '../src/config.js';
import {Renderer} from '../src/render.js';

test('bulbs grazing the side or head of either mascot are collected once',()=>{
  for(const character of ['mugung','mujin'])for(const side of [-1,1])for(const bulbColor of ['yellow','red','blue','rainbow']){
    const game=new Game(1);game.character=character;game.spawn=999;
    game.items=[{type:'bulb',bulbColor,x:game.x+side*(R.bodyHalf+R.bulbRadius+R.pickupGrace-1),y:R.footY-30,speed:145}];
    game.update();assert.equal(game.caught,1);game.update();assert.equal(game.caught,1);
  }
  for(const character of ['mugung','mujin']){
    const game=new Game(1);game.character=character;game.spawn=999;
    game.items=[{type:'bulb',x:game.x,y:playerGeometry(game).top-R.bulbRadius-6,speed:145}];
    game.update();assert.equal(game.caught,1);
  }
});
test('extra pickup grace does not automatically catch a neighboring lane or widen hazard damage',()=>{
  const game=new Game(1);game.spawn=999;
  game.items=[{type:'bulb',x:LANES[3],y:R.footY-30,speed:145},{type:'trash',x:game.x+R.basketHalf+R.catchPadding+1,y:R.basketY-1,speed:145}];
  game.update();assert.equal(game.caught,0);assert.equal(game.lives,5);
  assert.equal(game.events.filter(event=>event.type==='dodge').length,1);
});
test('near misses and last-moment walking escapes announce one success per hazard',()=>{
  for(const type of ['poop','trash'])for(const walking of [false,true]){
    const game=new Game(1);game.spawn=999;
    game.items=[{type,x:walking?game.x:game.x+R.basketHalf+R.catchPadding+5,y:R.basketY-(walking?25:1),speed:180}];
    if(walking)game.shift(1);
    let successes=0;for(let n=0;n<90;n++){game.update();successes+=game.events.filter(event=>event.type==='dodge').length;}
    assert.equal(successes,1);assert.equal(game.lives,5);
  }
});
test('distant passes and actual hits never claim a near-miss success',()=>{
  for(const hit of [false,true]){
    const game=new Game(1);game.spawn=999;game.items=[{type:'poop',x:hit?game.x:LANES[3],y:R.basketY-1,speed:180}];
    let successes=0;for(let n=0;n<50;n++){game.update();successes+=game.events.filter(event=>event.type==='dodge').length;}
    assert.equal(successes,0);assert.equal(game.lives,hit?4:5);
  }
});
test('dodge feedback uses the compact success message',()=>{
  const renderer={particles:[]};Renderer.prototype.dodge.call(renderer,{x:180,y:480});
  assert.equal(renderer.particles[0].text,'회피 성공!');
  assert.equal(renderer.particles[0].small,true);assert.ok(renderer.particles[0].duration<1);
});
