import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R} from '../src/config.js';
import {randomInventoryItem,renderInventory,inventorySlotForKey} from '../src/inventory.js';
import {LaneControl} from '../src/controls.js';

test('crate fills holes first and shifts oldest slot when full',()=>{
  const firstFilled=new Game(1);firstFilled.rng=()=>0;firstFilled.inventory=['timer',null];
  firstFilled.collect({type:'crate',x:firstFilled.x});assert.deepEqual(firstFilled.inventory,['timer','red']);
  const g=new Game(1);g.rng=()=>0;g.inventory=[null,'timer'];g.collect({type:'crate',x:g.x});
  assert.deepEqual(g.inventory,['red','timer']);
  g.collect({type:'crate',x:g.x});assert.deepEqual(g.inventory,['timer','red']);
  assert.equal(g.events.at(-1).discarded,'red');assert.equal(g.score,0);assert.equal(g.lives,5);
  for(let level=0;level<5;level++){
    const pool=new Set(Array.from({length:100},(_,n)=>randomInventoryItem(level,()=>n/100)));
    assert.deepEqual(pool,new Set(['red','magnet','timer',...(level>=3?['blue']:[]),...(level>=4?['fullPetal']:[])]));
  }
});
test('full storage still allows crate spawning and missed crates have no penalty',()=>{
  const g=new Game(1);assert.equal(g.nextCrateAt,6);g.inventory=['red','timer'];g.nextCrateAt=0;g.spawn=999;g.update();
  assert.ok(g.items.some(i=>i.type==='crate'));
  assert.equal(g.nextCrateAt-g.time,9);
  g.items=[{type:'crate',x:0,y:R.height+30,speed:200}];g.update();assert.equal(g.lives,5);assert.equal(g.score,0);
});
test('full heal stays stored at full lives and restores all missing lives',()=>{
  const g=new Game(1);g.inventory=['fullPetal','red'];assert.equal(g.useInventory(0),false);
  g.lives=1;assert.equal(g.useInventory(0),true);assert.equal(g.lives,5);assert.deepEqual(g.inventory,[null,'red']);
  g.useInventory(1);assert.equal(g.scoreMultiplier(),2);assert.equal(g.score,0);
  g.inventory=['red','blue'];g.useInventory(0);assert.equal(g.scoreMultiplier(),4);g.useInventory(1);assert.equal(g.fallMultiplier(),.6);
  assert.equal(g.useInventory(2),false);g.done=true;assert.equal(g.useInventory(0),false);
});
test('magnet collects only visible idea bulbs once and leaves hazards and stars',()=>{
  const g=new Game(1);g.inventory=['magnet',null];
  const keep=[{type:'poop',x:100,y:100},{type:'trash',x:100,y:200},{type:'bulb',bulbColor:'red',x:100,y:100},{type:'bulb',bulbColor:'yellow',x:100,y:-10}];
  g.items=[...keep,{type:'bulb',bulbColor:'yellow',x:100,y:100},{type:'bulb',rainbow:true,bulbColor:'rainbow',x:200,y:200}];
  g.useInventory(0);assert.deepEqual(g.items,keep);assert.equal(g.caught,2);assert.equal(g.score,60);assert.equal(g.lives,5);
  assert.equal(g.events.at(-1).count,2);assert.equal(g.useInventory(0),false);assert.equal(g.caught,2);
});

test('magnet remains active for doubled effect duration and collects newly visible bulbs once',()=>{
  const g=new Game(1);g.spawn=999;g.nextCrateAt=999;g.inventory=['magnet',null];g.useInventory(0);
  assert.equal(g.magnetUntil,.76);
  g.time=.4;g.items=[{type:'bulb',bulbColor:'yellow',x:0,y:100,speed:100},{type:'trash',x:0,y:100,speed:100}];
  g.update();assert.equal(g.caught,1);assert.equal(g.items.length,1);assert.equal(g.events.find(e=>e.type==='magnet').continuation,true);
  g.update();assert.equal(g.caught,1);assert.ok(!g.events.some(e=>e.type==='magnet'));
  g.time=.76;g.items=[{type:'bulb',bulbColor:'yellow',x:0,y:100,speed:100}];g.update();assert.equal(g.caught,1);assert.equal(g.items.length,1);
});
test('timer freezes falling and spawning for one second while player can move',()=>{
  const g=new Game(1);g.inventory=['timer','timer'];g.spawn=999;g.nextCrateAt=999;
  g.items=[{type:'bulb',bulbColor:'yellow',x:0,y:100,speed:200}];g.useInventory(0);
  assert.equal(g.useInventory(1),false);g.shift(1);const start=g.x;
  for(let n=0;n<59;n++)g.update();assert.equal(g.items[0].y,100);assert.notEqual(g.x,start);
  for(let n=0;n<3;n++)g.update();assert.ok(g.items[0].y>100);assert.equal(g.inventory[1],'timer');
});
test('A/S select inventory without movement and rendering disables empty/full heal',()=>{
  assert.equal(inventorySlotForKey('KeyA'),0);assert.equal(inventorySlotForKey('KeyS'),1);assert.equal(inventorySlotForKey('Digit1'),null);
  const c=new LaneControl(new Game(1));assert.equal(c.keyDown('KeyA'),false);assert.equal(c.keyDown('KeyS'),false);
  const nodes=new Map(),root={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{setProperty(){}},setAttribute(){},querySelector(){return {};}});return nodes.get(id);}};
  renderInventory(root,['fullPetal','magnet'],false);assert.equal(nodes.get('inventory-0').disabled,true);assert.equal(nodes.get('inventory-1').disabled,false);
  renderInventory(root,[null,'timer']);assert.equal(nodes.get('inventory-0').disabled,true);
});

test('full rainbow flower restores missing lives with no score or combo changes',()=>{
  const game=new Game(1);game.lives=1;game.combo=12;game.score=123;
  game.collect({type:'fullPetal',x:game.x});
  assert.equal(game.lives,5);assert.equal(game.combo,12);assert.equal(game.score,123);
  assert.equal(game.events[0].restored,4);
});

test('full flower is absent before 2030 and spawns at most once per year when damaged',()=>{
  for(const level of [0,1,2,3,4,5,10]){
    const game=new Game(1);game.level=level;game.lives=2;game.spawn=999;game.nextPetalAt=999;game.nextCrateAt=999;
    game.update();assert.equal(game.items.filter(item=>item.type==='fullPetal').length,level>=4?1:0);
    game.items=[];game.time+=2;game.update();assert.equal(game.items.length,0);
    if(level>=4){game.level++;game.update();assert.equal(game.items.filter(item=>item.type==='fullPetal').length,1);}
  }
  const full=new Game(1);full.level=4;full.spawn=999;full.nextCrateAt=999;full.update();assert.equal(full.items.length,0);
});

