import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/engine.js';
import { LaneControl } from '../src/controls.js';
import { R, LANES } from '../src/config.js';

test('rapid double and triple taps finish on the next frame and collect fast bulbs along the path',()=>{
  for(const count of [2,3])for(const direction of [-1,1]){
    const game=new Game(1),control=new LaneControl(game);game.spawn=999;
    game.x=game.target=LANES[direction>0?0:4];game.lane=direction>0?0:4;
    const origin=game.lane;
    for(let n=0;n<count;n++)control.button(direction,n*40);
    game.items=[1,2].map(step=>({type:'bulb',x:LANES[origin+direction*step],y:R.footY-28,speed:900}));
    game.update();
    assert.equal(game.x,LANES[origin+direction*count]);
    assert.equal(game.caught,2,'swept collision retains pickups between lanes');
    const before=game.x;control.button(-direction,150);game.update();
    assert.ok((game.x-before)*direction<0,'reverse input is accepted without recovery delay');
  }
});

test('space jumps with either diagonal key order and a held key cannot jump again after landing',()=>{
  for(const first of ['Space','ArrowLeft']){
    const game=new Game(1),control=new LaneControl(game);game.spawn=999;
    control.keyDown(first,false,0);control.keyDown(first==='Space'?'ArrowLeft':'Space',false,20);
    assert.equal(game.lane,1);assert.equal(game.jumpUntil,R.jumpDuration);
    for(let n=0;n<30;n++)game.update();
    control.keyDown('Space',true,500);control.keyDown('Space',false,510);
    assert.equal(game.jumpUntil,R.jumpDuration);
    control.keyUp('Space');control.keyDown('Space',false,600);
    assert.ok(game.jumpUntil>game.time);
  }
});

test('on-screen buttons double-tap into a visibly faster slide', () => {
  const game = new Game(1), control = new LaneControl(game);
  control.button(1, 0);
  for (let i = 0; i < 7; i++) game.update();
  assert.equal(game.x, LANES[3]);
  control.button(1, 180);
  assert.equal(game.lane, 4);
  assert.equal(game.dashDirection, 1);
  assert.ok(game.dashUntil > game.time);
  game.update();
  assert.equal(game.x, LANES[4]);
  assert.ok(game.x - LANES[3] > R.speed * R.step);
  game.update();
  assert.equal(game.x, LANES[4]);
  assert.ok(game.time < game.dashUntil, 'feedback persists after landing');
});
test('edge double-taps cannot fabricate a slide without movement', () => {
  const game = new Game(1), control = new LaneControl(game);
  game.move(LANES[0]);
  control.button(-1, 0); control.button(-1, 120);
  assert.equal(game.lane, 0);
  assert.equal(game.dashUntil, 0);
});
test('up key jumps and left/up combinations work in either key order without a second lane shift',()=>{
  for(const upFirst of [false,true]){
    const game=new Game(1),control=new LaneControl(game);
    control.keyDown(upFirst?'ArrowUp':'ArrowLeft',false,0);
    control.keyDown(upFirst?'ArrowLeft':'ArrowUp',false,40);
    assert.equal(game.lane,1);assert.ok(game.jumpUntil>game.time);
    const until=game.jumpUntil;control.keyDown('ArrowUp',true,60);assert.equal(game.jumpUntil,until);
  }
});
test('single movement settles within 33ms and reversing a slide responds on the next simulation frame',()=>{
  const game=new Game(1),control=new LaneControl(game);game.spawn=999;
  control.button(1,0);
  for(let n=0;n<2;n++)game.update();
  assert.equal(game.x,LANES[3]);
  control.button(1,100);game.update();assert.equal(game.x,LANES[4]);
  const before=game.x;control.button(-1,130);game.update();
  assert.ok(game.x<before);assert.equal(game.dashUntil,0);
  for(let n=0;n<2;n++)game.update();assert.equal(game.x,LANES[3]);
});

test('two same-direction taps within the window dash two lanes total', () => {
  const game = new Game(1), control = new LaneControl(game);
  control.keyDown('ArrowRight', false, 0);
  control.keyUp('ArrowRight');
  control.keyDown('ArrowRight', false, 100);
  assert.equal(game.lane, 4);
  assert.ok(game.dashUntil > game.time);
  for (let n = 0; n < 4; n++) game.update();
  assert.equal(game.x, LANES[4]);
});
test('hold, slow taps, opposite directions and space do not trigger a dash', () => {
  const game = new Game(1), control = new LaneControl(game);
  assert.equal(control.keyDown('Unassigned'), false);
  control.keyDown('ArrowRight', false, 0);
  control.keyDown('ArrowRight', true, 20);
  assert.equal(game.lane, 3);
  assert.equal(game.dashUntil, 0);
  control.keyUp('ArrowRight');
  control.keyDown('ArrowRight', false, 400);
  assert.equal(game.dashUntil, 0);
  control.keyUp('ArrowRight');
  control.keyDown('ArrowLeft', false, 450);
  assert.equal(game.dashUntil, 0);
});
test('mobile always moves one lane and does not carry keyboard double-tap state', () => {
  const game = new Game(1), control = new LaneControl(game);
  control.keyDown('ArrowRight', false, 0); control.keyUp('ArrowRight');
  control.press(0);
  control.keyDown('ArrowRight', false, 100);
  assert.equal(game.lane, 3);
  assert.equal(game.dashUntil, 0);
  control.reset(); control.press(0);
  assert.equal(game.lane, 2);
});
test('one left or right press moves exactly one lane and settles exactly at its center', () => {
  const game = new Game(1), controls = new LaneControl(game);
  controls.press(350);
  assert.equal(game.lane, 3);
  for (let n = 0; n < 12; n++) game.update();
  assert.equal(game.x, LANES[3]);
  for (let n = 0; n < 12; n++) game.update();
  assert.equal(game.x, LANES[3]);
  controls.press(10);
  assert.equal(game.lane, 2);
  for (let n = 0; n < 12; n++) game.update();
  assert.equal(game.x, LANES[2]);
});
test('repeated presses queue lane changes and boundaries clamp', () => {
  const game = new Game(1), controls = new LaneControl(game);
  for (let n = 0; n < 8; n++) controls.press(0);
  assert.equal(game.lane, 0);
  assert.equal(game.target, LANES[0]);
  controls.press(375);
  assert.equal(game.lane, 1);
  for (let n = 0; n < 8; n++) controls.press(375);
  assert.equal(game.lane, LANES.length - 1);
});
test('spawned items use lane centers exclusively', () => {
  const game = new Game(17);
  for (let n = 0; n < 3000 && !game.done; n++) {
    game.update();
    for (const item of game.items) assert.ok(LANES.includes(item.x));
  }
});
test('a centered bulb is caught and an adjacent lane bulb is not', () => {
  const game = new Game(1);
  game.spawn = 999;
  game.items = [{type:'bulb', x:LANES[2], y:R.basketY - 1, speed:145}, {type:'bulb', x:LANES[3], y:R.basketY - 1, speed:145}];
  game.update();
  assert.equal(game.caught, 1);
  assert.equal(game.items.length, 1);
  assert.equal(game.events[0].basketX, LANES[2]);
});

test('three quick presses travel three lanes total and enter ground sweep', () => {
  for (const keyboard of [false,true]) {
    const game = new Game(1), control = new LaneControl(game);
    game.move(LANES[0]); game.x = LANES[0];
    for (const now of [0,100,200]) {
      if (keyboard) { control.keyDown('ArrowRight',false,now); control.keyUp('ArrowRight'); }
      else control.button(1,now);
    }
    assert.equal(game.lane,3);
    assert.ok(game.sweepUntil > game.time);
    assert.equal(game.dashDirection,1);
    assert.equal(game.sweepFromX,LANES[0]);
    for (let n=0;n<3;n++) game.update();
    assert.equal(game.x,LANES[3]);
  }
});
test('slow third press and opposite third press do not ground sweep', () => {
  for (const [direction,now] of [[1,600],[-1,200]]) {
    const game = new Game(1), control = new LaneControl(game);
    game.move(LANES[0]);
    control.button(1,0); control.button(1,100); control.button(direction,now);
    assert.equal(game.sweepUntil,0);
  }
});
test('triple tap clamps at the edge while retaining its sweep feedback', () => {
  const game = new Game(1), control = new LaneControl(game);
  control.button(1,0); control.button(1,100); control.button(1,200);
  assert.equal(game.lane,4);
  assert.ok(game.sweepUntil > game.time);
  control.reset();
  control.button(1,400); control.button(1,500); control.button(1,600);
  assert.equal(game.sweepUntil,0);
});
