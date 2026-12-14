import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R} from '../src/config.js';
import {randomInventoryItem,renderInventory} from '../src/inventory.js';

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

test('crate holds at most two rewards and full storage never loses lives or score',()=>{
  const game=new Game(1);game.collect({type:'crate',x:game.x});game.collect({type:'crate',x:game.x});
  const before=[...game.inventory];assert.ok(before.every(Boolean));
  game.collect({type:'crate',x:game.x});assert.deepEqual(game.inventory,before);
  assert.equal(game.lives,5);assert.equal(game.score,0);assert.equal(game.events.at(-1).type,'inventoryFull');
  for(let n=0;n<100;n++)assert.notEqual(randomInventoryItem(2,()=>n/100),'blue');
  assert.equal(randomInventoryItem(3,()=>.6),'blue');
});

test('stored heal, effects and keyword item activate once and preserve slot boundaries',()=>{
  const game=new Game(1);game.inventory=['petal','red'];
  assert.equal(game.useInventory(0),false);assert.equal(game.inventory[0],'petal');
  game.lives=3;assert.equal(game.useInventory(0),true);assert.equal(game.lives,4);assert.equal(game.useInventory(0),false);
  assert.equal(game.useInventory(1),true);assert.equal(game.scoreMultiplier(),2);assert.equal(game.score,0);assert.equal(game.combo,0);
  game.inventory=['red','blue'];game.useInventory(0);assert.equal(game.scoreMultiplier(),4);game.useInventory(1);assert.equal(game.scoreMultiplier(),1);assert.equal(game.fallMultiplier(),.6);
  game.inventory=['rainbow',null];game.useInventory(0);assert.equal(game.completedKeywords.length,1);assert.equal(game.keywordBonus,100);
  assert.equal(game.useInventory(2),false);game.done=true;game.inventory[0]='petal';assert.equal(game.useInventory(0),false);
});

test('missed bonus pickups carry no penalty and inventory rendering reflects both slots',()=>{
  const game=new Game(1);game.spawn=999;game.nextCrateAt=999;
  game.items=['crate','fullPetal'].map(type=>({type,x:0,y:R.height+21,speed:200}));game.update();assert.equal(game.lives,5);assert.equal(game.score,0);
  const nodes=new Map(),root={getElementById(id){if(!nodes.has(id))nodes.set(id,{dataset:{},style:{setProperty(){}},setAttribute(){},querySelector(){return {};}});return nodes.get(id);}};
  renderInventory(root,['red',null]);assert.equal(nodes.get('inventory-0').disabled,false);assert.equal(nodes.get('inventory-1').disabled,true);
  renderInventory(root,['petal','rainbow'],false);assert.equal(nodes.get('inventory-0').disabled,true);assert.equal(nodes.get('inventory-1').disabled,false);
});
