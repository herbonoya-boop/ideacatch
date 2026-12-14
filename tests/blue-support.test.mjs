import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {LANES,R} from '../src/config.js';

function difficultRoute(level=3){
  const game=new Game(42);game.level=level;
  game.pattern={name:'wide',lanes:[0,2,4],step:1};game.lastBulbX=LANES[0];
  game.items=[{type:'bulb',bulbColor:'yellow',x:LANES[0],y:200,speed:200}];
  return game;
}
test('blue never spawns before 2029 even on wide routes',()=>{
  for(const level of [0,1,2])for(let n=0;n<100;n++){
    const game=difficultRoute(level);game.spawnItem('bulb');assert.notEqual(game.items.at(-1).bulbColor,'blue');
  }
});
test('a safe blue star precedes the wide crossing on the previous lane',()=>{
  const game=difficultRoute();game.spawnItem('bulb');
  const blue=game.items.at(-1);assert.equal(blue.bulbColor,'blue');assert.equal(blue.x,LANES[0]);
  assert.equal(game.pattern.step,1);assert.equal(blue.keywordIndex,null);
  game.spawnItem('bulb');const next=game.items.at(-1);
  assert.notEqual(next.bulbColor,'blue');assert.equal(next.x,LANES[2]);assert.equal(game.pattern.step,2);
  const gap=(R.basketY-next.y)/next.speed-(R.basketY-blue.y)/blue.speed;
  assert.ok(gap>0 && gap<2,'difficult crossing arrives during the two-second assistance window');
});
test('easy routes, recent help, active effects, queued blue and blocked support lanes do not inject help',()=>{
  for(const reason of ['easy','recent','effect','queued','blocked']){
    const game=difficultRoute();
    if(reason==='easy')game.pattern.lanes[1]=1;
    if(reason==='recent')game.lastBlueSupportSpawn=game.bulbSpawnCount;
    if(reason==='effect')game.fallEffect={color:'red',until:2,scoreMultiplier:2};
    if(reason==='queued')game.items[0].bulbColor='blue';
    if(reason==='blocked')game.items.push({type:'trash',x:LANES[0],y:0,speed:200});
    game.spawnItem('bulb');assert.notEqual(game.items.at(-1).bulbColor,'blue',reason);
  }
});
test('rainbow cadence is preserved rather than replaced by route assistance',()=>{
  const game=difficultRoute();game.bulbSpawnCount=R.rainbowEvery-1;game.spawnItem('bulb');
  assert.equal(game.items.at(-1).bulbColor,'rainbow');assert.equal(game.pattern.step,2);
});
