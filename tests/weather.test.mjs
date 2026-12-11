import test from 'node:test';
import assert from 'node:assert/strict';
import {eraForLevel} from '../src/eras.js';
import {weatherParticles} from '../src/weather.js';
import {Renderer} from '../src/render.js';
import {R} from '../src/config.js';

test('winter 2027 has snow and spring backgrounds use pollen',()=>{
  assert.equal(eraForLevel(1).weather,'snow');
  for(const level of [0,2,3])assert.equal(eraForLevel(level).weather,'pollen');
  for(const level of [4,5,6,10])assert.equal(eraForLevel(level).weather,'none');
});
test('weather particles remain tiny, faint and bounded and drift in both directions',()=>{
  for(const kind of ['snow','pollen']){
    const a=weatherParticles(kind,0),b=weatherParticles(kind,1),deltas=a.map((p,index)=>b[index].x-p.x).filter(n=>Math.abs(n)<100);
    assert.ok(deltas.some(n=>n>0) && deltas.some(n=>n<0));assert.ok(a.length<=32);
    for(const time of [0,5,100000])for(const p of weatherParticles(kind,time)){
      assert.ok(p.x>=0 && p.x<R.width && p.y>=0 && p.y<R.height);
      assert.ok(p.radius<2 && p.alpha<.4);
    }
  }
  assert.deepEqual(weatherParticles('none',5),[]);
});
test('reduced motion skips ambient weather drawing',()=>{
  Renderer.prototype.weather.call({reducedMotion:true,ctx:{save(){assert.fail('weather must be skipped');}}},'snow',0);
});
