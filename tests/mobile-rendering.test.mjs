import test from 'node:test';
import assert from 'node:assert/strict';
import {canvasMetrics,playfieldCamera} from '../src/viewport.js';
import {Renderer} from '../src/render.js';
import {R} from '../src/config.js';

test('mobile playfield keeps equal horizontal/vertical scale and catch region above controls',()=>{
  for(const [width,height] of [[320,420],[375,523],[390,660],[430,720]]){
    const c=playfieldCamera(width,height);
    assert.equal(c.scale,width/R.width);
    const foot=(R.footY-c.top)*c.scale,basket=(R.basketY-c.top)*c.scale;
    assert.ok(foot<height && foot>height*.65);
    assert.ok(basket>0 && basket<foot);
    assert.ok(c.top>=0);
  }
  assert.ok(playfieldCamera(375,523).top>0);
  assert.equal(playfieldCamera(375,720).top,0);
});

test('full-height canvas keeps the same safe playfield while scenery extends behind controls',()=>{
  for(const [width,height,inset] of [[375,667,144],[390,844,160],[430,932,166]]){
    const full=playfieldCamera(width,height,inset),reserved=playfieldCamera(width,height-inset);
    assert.equal(full.scale,reserved.scale);assert.equal(full.top,reserved.top);
    assert.ok((R.footY-full.top)*full.scale<height-inset);
  }
});

test('gameplay rendering uses a uniform camera transform without compensating mascot squish',()=>{
  const transforms=[];
  const ctx=new Proxy({setTransform(...args){transforms.push(args);}}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  const renderer={canvas:{width:750,height:1046},ctx,particles:[],spriteAspect:.7,
    background(){},lanes(){},redDisco(){},stageRush(){},groundSweep(){},character(){},catchEffects(){},drawShards(){},drawConfetti(){}};
  const game={items:[],x:187.5,time:0,protectedUntil:0,target:187.5,dashUntil:0,sweepUntil:0};
  Renderer.prototype.draw.call(renderer,game,'playing',0,0);
  assert.equal(transforms[0][0],2);assert.equal(transforms[0][3],2);
  assert.ok(transforms[0][5]<0);assert.equal(renderer.spriteAspect,1);
});

test('mobile backing resolution stays bounded and sprite correction preserves physical proportions',()=>{
  for(const [width,height,dpr] of [[375,667,1],[390,844,3],[430,932,3],[768,1024,3],[667,375,2]]){
    const metrics=canvasMetrics(width,height,dpr);
    assert.ok(metrics.width*metrics.height<=1802000);
    assert.ok(metrics.width<=width*2+1);
    assert.ok(Math.abs(width/R.width*metrics.spriteAspect-height/R.height)<1e-9);
  }
  const phone=canvasMetrics(390,844,3);
  assert.ok(phone.width*phone.height/(390*844*3.12**2)<.42,'high-DPI phones render less than 42% of the previous pixel count');
});

test('catch feedback cannot stretch the mascot width and height differently',()=>{
  const scales=[];
  const ctx=new Proxy({scale(x,y){scales.push([x,y]);}}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  const renderer=Object.assign(Object.create(Renderer.prototype),{ctx,selected:'mugung',spriteAspect:1.2,assets:{mugung:{width:512,height:512}},catches:[{age:.12}],yearDropAge:1,reducedMotion:false,ellipse(){},basket(){}});
  renderer.character(187.5,100,1,0,0,0,0);
  assert.deepEqual(scales,[[1.2,1]],'only viewport aspect compensation is applied, without catch squash');
});
