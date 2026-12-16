import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderBudget} from '../src/render-budget.js';
import {Renderer} from '../src/render.js';
import {renderInventory} from '../src/inventory.js';
test('touch devices start lighter and can lower effects further under sustained load',()=>{
  const b=new RenderBudget(true);assert.equal(b.scale,.75);
  for(let n=0;n<60;n++)b.sample(1/30);assert.equal(b.scale,.5);
});
test('item sprites reuse cached artwork with bounded storage',()=>{
  const previous=globalThis.document;let generated=0,drawn=0;
  const c={save(){},restore(){},translate(){},rotate(){},drawImage(){drawn++;}};
  globalThis.document={createElement:()=>({getContext:()=>({translate(){},scale(){}})})};
  try{
    const r={ctx:c,itemCache:new Map(),item(){generated++;}};
    for(let n=0;n<100;n++)Renderer.prototype.drawCachedItem.call(r,{type:'bulb',bulbColor:'yellow',letter:'A',x:20,y:n},n);
    assert.equal(generated,1);assert.equal(drawn,100);assert.equal(r.ctx,c);
    for(let n=0;n<120;n++)Renderer.prototype.drawCachedItem.call(r,{type:'bulb',letter:String(n),x:20,y:50},0);
    assert.equal(r.itemCache.size,96);
  }finally{globalThis.document=previous;}
});
test('unchanged inventory never rebuilds icon DOM on score updates but heal readiness updates',()=>{
  let writes=0;const nodes=Array.from({length:2},()=>({dataset:{},style:{setProperty(){}},setAttribute(){},querySelector(){
    return {set textContent(value){writes++;},set innerHTML(value){writes++;}};
  }}));
  const root={getElementById:id=>nodes[Number(id.at(-1))]};
  renderInventory(root,['red','fullPetal'],true);const initial=writes;
  for(let n=0;n<100;n++)renderInventory(root,['red','fullPetal'],true);
  assert.equal(writes,initial);
  renderInventory(root,['red','fullPetal'],false);assert.equal(nodes[1].disabled,true);assert.equal(writes,initial);
});
test('steady fast frames retain quality; sustained slow frames lower once without oscillation',()=>{
  const b=new RenderBudget();for(let n=0;n<600;n++)assert.equal(b.sample(1/60),false);
  assert.equal(b.scale,1);assert.equal(b.sample(.25),false);
  let changes=0;for(let n=0;n<120;n++)changes+=b.sample(1/30)?1:0;
  assert.equal(changes,1);assert.equal(b.scale,.5);
  for(let n=0;n<600;n++)assert.equal(b.sample(1/60),false);
  assert.equal(b.scale,.5);
});
test('background cover rasterizes once per size and retains only two images',()=>{
  const previous=globalThis.document;let raster=0,blits=0;
  globalThis.document={createElement:()=>({getContext:()=>({drawImage(){raster++;}})})};
  try{
    const r={canvas:{width:750,height:1334},backgroundCache:new Map(),ctx:{drawImage(){blits++;}}};
    const image={width:1536,height:2304};
    for(let n=0;n<100;n++)Renderer.prototype.cover.call(r,image);
    assert.equal(raster,1);assert.equal(blits,100);
    r.canvas.width=500;Renderer.prototype.cover.call(r,image);assert.equal(raster,2);
    Renderer.prototype.cover.call(r,{width:1024,height:1536});Renderer.prototype.cover.call(r,{width:1024,height:1536});
    assert.equal(r.backgroundCache.size,2);
  }finally{globalThis.document=previous;}
});
