import test from 'node:test';
import assert from 'node:assert/strict';
import {eraForLevel} from '../src/eras.js';
import {weatherParticles} from '../src/weather.js';
import {Renderer} from '../src/render.js';
import {R} from '../src/config.js';

test('winter 2027 has snow and spring backgrounds use pollen',()=>{
  assert.equal(eraForLevel(1).weather,'snow');
  for(const level of [0,3])assert.equal(eraForLevel(level).weather,'pollen');
  assert.equal(eraForLevel(2).weather,'sun');
  for(const level of [4,5])assert.equal(eraForLevel(level).weather,'rain');
  for(const level of [6,10])assert.equal(eraForLevel(level).weather,'none');
});
test('weather particles remain tiny, faint and bounded and drift in both directions',()=>{
  for(const kind of ['snow','pollen','sun','rain']){
    const a=weatherParticles(kind,0),b=weatherParticles(kind,1),deltas=a.map((p,index)=>b[index].x-p.x).filter(n=>Math.abs(n)<100);
    assert.ok(deltas.some(n=>n>0) && deltas.some(n=>n<0));assert.ok(a.length<=64);
    for(const time of [0,5,100000])for(const p of weatherParticles(kind,time)){
      assert.ok(p.x>=0 && p.x<R.width && p.y>=0 && p.y<R.height);
      assert.ok(p.radius<2.5 && p.alpha<.6);
    }
  }
  assert.deepEqual(weatherParticles('none',5),[]);
});
test('reduced motion skips ambient weather drawing',()=>{
  Renderer.prototype.weather.call({reducedMotion:true,ctx:{save(){assert.fail('weather must be skipped');}}},'snow',0);
});

test('sunlight paints five rays and rain paints actual falling streaks',()=>{
  for(const kind of ['sun','rain']){
    let rays=0,streaks=0;
    const ctx=new Proxy({createLinearGradient(){rays++;return {addColorStop(){}};},stroke(){streaks++;}}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
    Renderer.prototype.weather.call({ctx,ellipse(){},reducedMotion:false},kind,1);
    assert.equal(rays,kind==='sun'?5:0);assert.equal(streaks,kind==='rain'?44:0);
  }
});

test('jump and year arrival bend the two legs separately for both mascots',()=>{
  for(const selected of ['mugung','mujin'])for(const motion of ['jump','arrival','idle']){
    const draws=[],rotations=[];
    const ctx=new Proxy({drawImage(...args){draws.push(args);},rotate(angle){rotations.push(angle);}}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
    const renderer=Object.assign(Object.create(Renderer.prototype),{ctx,selected,assets:{mugung:{width:1254,height:1254},mujin:{width:1254,height:1254}},catches:[],yearDropAge:motion==='arrival'?.2:.65,reducedMotion:false,ellipse(){},basket(){}});
    renderer.character(187.5,100,.2,0,0,0,0,0,motion==='jump'?0:-1,motion==='jump'?.4:0);
    assert.equal(draws.length,motion==='idle'?1:3);
    if(motion!=='idle')assert.ok(rotations.some(n=>n>0) && rotations.some(n=>n<0));
  }
});
