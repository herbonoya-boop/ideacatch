import test from 'node:test';
import assert from 'node:assert/strict';
import { Renderer, STAGE_THEMES } from '../src/render.js';
import { R } from '../src/config.js';

test('time-stop pickups and their catch animation route to the timer instead of a star',()=>{
  const calls=[];
  const renderer={timer:(item,time)=>calls.push([item,time]),star:()=>assert.fail('time-stop should not draw a star')};
  const item={type:'bulb',bulbColor:'black',x:20,y:100};
  Renderer.prototype.bulb.call(renderer,item,3);
  assert.deepEqual(calls,[[item,3]]);
});

test('triple tap uses prone head-first artwork mirrored into the travel direction',()=>{
  const assets={headMugung:{width:1536,height:1024},headMujin:{width:1536,height:1024}};
  for(const selected of ['mugung','mujin'])for(const direction of [-1,1]){
    const pose=Renderer.prototype.pose.call({assets,selected},.5,1,direction,1);
    assert.equal(pose.image,selected==='mujin'?assets.headMujin:assets.headMugung);
    assert.equal(pose.mirror,direction<0);
    assert.ok(pose.width>pose.height);
    const top=R.basketY-pose.height*pose.basketY;
    assert.ok(Math.abs(top+pose.height*pose.footY-R.footY)<1e-8);
  }
});

test('slide direction selects distinct left/right art and returns to idle', () => {
  const assets = {mugung:{width:1254,height:1254},left:{width:1254,height:1254},right:{width:1254,height:1254}};
  const choose = (time, direction) => Renderer.prototype.pose.call({assets}, time, 1, direction);
  assert.equal(choose(.5,-1).image, assets.left);
  assert.equal(choose(.5,1).image, assets.right);
  assert.equal(choose(1,1).image, assets.mugung);
  for (const direction of [-1,1]) {
    const pose = choose(.5,direction);
    const top = R.basketY - pose.height * pose.basketY;
    assert.ok(Math.abs(top + pose.height * pose.footY - R.footY) < 1e-8);
  }
});

test('foreground basket is painted after the character in every pose', () => {
  const assets = {mugung:{width:1254,height:1254},left:{width:1254,height:1254},right:{width:1254,height:1254},basket:{width:1696,height:928}};
  for (const direction of [-1,0,1]) {
    const calls = [];
    const ctx = {save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(image){calls.push(image)}};
    const renderer = {assets,ctx,catches:[],ellipse(){},pose:Renderer.prototype.pose,basket:Renderer.prototype.basket};
    Renderer.prototype.character.call(renderer,187.5,100,.5,0,0,direction?1:0,direction);
    assert.equal(calls[0], direction<0?assets.left:direction>0?assets.right:assets.mugung);
    assert.equal(calls[1], assets.basket);
    assert.equal(calls.length, 2);
  }
});

test('Mujin selection uses Mujin assets for idle and both slide directions', () => {
  const assets={mujin:{width:1254,height:1254},mujinLeft:{width:1254,height:1254},mujinRight:{width:1254,height:1254}};
  const renderer={assets,selected:'mujin'};
  assert.equal(Renderer.prototype.pose.call(renderer,.5,0,0).image,assets.mujin);
  assert.equal(Renderer.prototype.pose.call(renderer,.5,1,-1).image,assets.mujinLeft);
  assert.equal(Renderer.prototype.pose.call(renderer,.5,1,1).image,assets.mujinRight);
});

test('selection uses the matching translucent inactive character state', () => {
  const assets={selectMugung:{name:'mugung-color-mujin-translucent'},selectMujin:{name:'mujin-color-mugung-translucent'}};
  assert.equal(Renderer.prototype.selectionImage.call({assets,selected:'mugung'}),assets.selectMugung);
  assert.equal(Renderer.prototype.selectionImage.call({assets,selected:'mujin'}),assets.selectMujin);
});
test('selection camera pulls toward the chosen mascot and skips reduced-motion or initial selection',()=>{
  const calls=[];let cancelled=0;
  const renderer={selected:'mugung',reducedMotion:false,canvas:{style:{},animate(frames,options){calls.push({frames,options});return {cancel(){cancelled++;}};}}};
  Renderer.prototype.selectCharacter.call(renderer,'mujin');
  assert.equal(renderer.selected,'mujin');assert.match(calls[0].frames[1].transform,/translateX\(-7px\)/);
  assert.equal(calls[0].frames.length,2);
  assert.equal(calls[0].frames.at(-1).transform,'translateX(-7px) scale(1.035)');
  assert.equal(renderer.canvas.style.transform,'translateX(-7px) scale(1.035)');
  Renderer.prototype.selectCharacter.call(renderer,'mugung');assert.equal(cancelled,1);
  assert.equal(calls[1].frames[0].transform,calls[0].frames.at(-1).transform);
  assert.match(calls[1].frames[1].transform,/translateX\(7px\)/);
  renderer.reducedMotion=true;Renderer.prototype.selectCharacter.call(renderer,'mujin');assert.equal(calls.length,2);
  renderer.reducedMotion=false;Renderer.prototype.selectCharacter.call(renderer,'mugung',false);assert.equal(calls.length,2);
});
test('stage lane and floor palettes differ and keyword confetti stays bounded',()=>{
  assert.equal(new Set(STAGE_THEMES.map(theme=>theme.lane)).size,5);
  assert.equal(new Set(STAGE_THEMES.map(theme=>theme.floor)).size,5);
  const renderer={confetti:[],lastStage:4,reducedMotion:false};
  for(let n=0;n<10;n++)Renderer.prototype.celebrateKeyword.call(renderer,n);
  assert.ok(renderer.confetti.length>0 && renderer.confetti.length<=200);
  const before=renderer.confetti.length;renderer.reducedMotion=true;
  Renderer.prototype.celebrateKeyword.call(renderer,1);assert.equal(renderer.confetti.length,before);
  renderer.ctx={save(){},restore(){},translate(){},rotate(){},fillRect(){},beginPath(){},rect(){},clip(){}};
  Renderer.prototype.drawConfetti.call(renderer,2.1);assert.equal(renderer.confetti.length,0);
});
test('red lighting is absent without the effect and reduced motion uses only a static border',()=>{
  let strokes=0;
  const renderer={reducedMotion:true,ctx:{save(){},restore(){},strokeRect(){strokes++;}}};
  Renderer.prototype.redDisco.call(renderer,{scoreMultiplier:()=>1},0);assert.equal(strokes,0);
  Renderer.prototype.redDisco.call(renderer,{scoreMultiplier:()=>4},0);assert.equal(strokes,1);
});
