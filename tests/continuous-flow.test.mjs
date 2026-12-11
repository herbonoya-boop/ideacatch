import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R,difficulty,spawnInterval} from '../src/config.js';
import {Renderer} from '../src/render.js';

test('steady feed sustains arrivals without long burst gaps and keeps its queue bounded',()=>{
  for(const level of [0,6]){
    const game=new Game(42);game.level=level;game.peak=difficulty(level).score;
    game.x=-1000;game.target=-1000;game.losePetal=()=>false;
    const arrivals=[];let largestQueue=0;
    for(let n=0;n<3600;n++){
      const previous=new Map(game.items.map(item=>[item.id,item.y]));game.update();
      largestQueue=Math.max(largestQueue,game.items.length);
      for(const item of game.items)if(item.type==='bulb' && previous.get(item.id)<R.basketY && item.y>=R.basketY)arrivals.push(game.time);
    }
    assert.ok(arrivals.length>=100,`${level}: only ${arrivals.length} arrivals`);
    const gaps=arrivals.slice(1).map((time,index)=>time-arrivals[index]);
    // Hazard separation may delay one safe arrival when color/keyword RNG changes.
    assert.ok(Math.max(...gaps)<1.3,`${level}: gap ${Math.max(...gaps)}`);
    assert.ok(largestQueue<40);
  }
});
test('blocked spawn slots retry promptly rather than waiting a whole wave',()=>{
  const game=new Game(1);game.spawn=0;let attempts=0;
  game.spawnItem=()=>{attempts++;return false;};game.update();
  assert.ok(game.spawn<.1);for(let n=0;n<12;n++)game.update();assert.ok(attempts>=3);
});
test('year background pulls upward and the next image enters from below without moving gameplay',()=>{
  let offset=0;const stack=[],draws=[];
  const ctx={save(){stack.push(offset);},restore(){offset=stack.pop();},translate(x,y){offset+=y;},beginPath(){},rect(){},clip(){},fillRect(){},strokeRect(){}};
  const renderer={ctx,assets:{stage:{name:'2026'},year2027:{name:'2027'}},lastStage:0,stagePulse:0,reducedMotion:false,
    cover(image){draws.push({name:image.name,y:offset});},cyberEffects(){},weather(){}};
  const game=new Game(1);game.level=1;game.x=119.5;
  Renderer.prototype.background.call(renderer,'playing',game,.1,1);
  assert.equal(draws[0].name,'2026');assert.ok(draws[0].y<0);assert.equal(draws[1].name,'2027');assert.ok(draws[1].y>0);
  assert.ok(Math.abs(draws[1].y-draws[0].y-R.height)<1e-8);assert.equal(game.x,119.5);assert.equal(offset,0);
  Renderer.prototype.background.call(renderer,'playing',game,1,2);assert.equal(renderer.yearTransition,null);
  renderer.lastStage=0;renderer.reducedMotion=true;draws.length=0;
  Renderer.prototype.background.call(renderer,'playing',game,.1,3);assert.deepEqual(draws,[{name:'2027',y:0}]);
});
test('fractional-frame rendering smooths falling positions without changing simulation or collisions',()=>{
  const drawn=[],noop=()=>{};
  const renderer={ctx:{},particles:[],background:noop,lanes:noop,redDisco:noop,stageRush:noop,groundSweep:noop,character:noop,itemTrail:noop,
    item:item=>drawn.push(item),catchEffects:noop,drawShards:noop,drawConfetti:noop};
  const game=new Game(1);game.items=[{type:'bulb',x:100,y:100,speed:300}];
  Renderer.prototype.draw.call(renderer,game,'playing',0,R.step,R.step/2);
  assert.equal(drawn[0].y,102.5);assert.equal(game.items[0].y,100);assert.equal(game.time,0);
});

test('pickup supply frequency is twenty percent lower than the preceding boosted feed',()=>{
  for(const level of [0,1,4,6,10,100]){
    const era=difficulty(level),previous=Math.max(.26,era.interval*.3)/1.3;
    assert.ok(Math.abs(previous/spawnInterval(era)-.8)<1e-10);
  }
});
