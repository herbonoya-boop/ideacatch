import test from 'node:test';
import assert from 'node:assert/strict';
import {eraForLevel,backgroundForLevel} from '../src/eras.js';
import {musicStep} from '../src/audio.js';
import {Game} from '../src/engine.js';
import {difficulty,levelForScore,stageProgress,R} from '../src/config.js';
import {Renderer} from '../src/render.js';

test('each supplied year has its own background and every year after 2032 keeps 2035 artwork',()=>{
  assert.equal(backgroundForLevel(0),'stage');
  for(let year=2027;year<=2032;year++)assert.equal(backgroundForLevel(year-2026),`year${year}`);
  for(const year of [2033,2034,2035,2040,2100,12026])assert.equal(backgroundForLevel(year-2026),'year2035');
});

test('background remains sharp and effect opacity is restored before gameplay is drawn',()=>{
  const stack=[],filters=[],alphas=[];
  const ctx={filter:'none',globalAlpha:1,save(){stack.push([this.filter,this.globalAlpha]);},restore(){[this.filter,this.globalAlpha]=stack.pop();},fillRect(){},strokeRect(){}};
  const renderer={ctx,assets:{year2027:{}},lastStage:1,stagePulse:0,
    cover(){filters.push(ctx.filter);},cyberEffects(){filters.push(ctx.filter);alphas.push(ctx.globalAlpha);},weather(){}};
  Renderer.prototype.background.call(renderer,'playing',{level:1},R.step,1);
  assert.equal(filters[0],'none');assert.equal(filters[1],'none');assert.equal(alphas[0],.55);assert.equal(ctx.globalAlpha,1);
  assert.equal(ctx.filter,'none');assert.equal(stack.length,0);
});

test('sunset, spotlights, stars and future drones activate at their requested years',()=>{
  for(let year=2026;year<=2045;year++){
    const era=eraForLevel(year-2026);assert.equal(era.year,year);
    assert.equal(era.sunset,year>=2027 && year<2030);assert.equal(era.spotlights,year>=2030);
    assert.equal(era.stars,year>=2032);assert.equal(era.drones,year>2032);assert.equal(era.lasers,year>2032);
  }
});
test('music accelerates across and within years then keeps a bounded tempo',()=>{
  for(let n=0;n<9;n++){
    assert.ok(musicStep(n+1)<musicStep(n,1));assert.ok(musicStep(n,.8)<musicStep(n,.2));
  }
  assert.equal(musicStep(10000),30/174);
});
test('future years preserve the field, position and active effects without stopping',()=>{
  for(const extra of [8000,16000,24000,80000]){
    const g=new Game(1);g.spawn=999;g.allKeywordsScore=22000;g.score=22000+extra-1;g.peak=g.score;g.level=9+extra/8000;g.lives=3;
    g.nextCrateAt=9999;g.nextFullFlowerAt=9999;
    g.completedKeywords=Array.from({length:100},(_,n)=>n);
    g.shift(1);g.x=g.target;g.fallEffect={color:'blue',until:2};
    g.keywordCounts[0][0]=1;g.items=[{type:'bulb',bulbColor:'yellow',x:g.x,y:R.basketY,speed:100},{type:'trash',x:0,y:100,speed:100}];g.update();
    assert.equal(g.level,10+extra/8000);assert.equal(g.done,false);assert.equal(g.lives,3);
    assert.equal(g.items.length,1);assert.equal(g.keywordCounts[0][0],1);
    assert.equal(g.lane,3);assert.equal(g.x,g.target);assert.equal(g.fallEffect.color,'blue');
    assert.ok(g.items[0].y>100);assert.equal(g.spawn,999-R.step);
    assert.equal(g.events.filter(e=>e.type==='level').length,1);
    assert.ok(difficulty(g.level+1).score>g.peak);
  }
});
test('rendering distant future years stays bounded and produces stars instead of rain',()=>{
  let stars=0,drones=0,lights=0,lines=0;
  const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{if(k==='lineTo')lines++;}),set:(o,k,v)=>(o[k]=v,true)});
  const renderer={ctx,reducedMotion:false,futureLights:era=>{lights++;stars+=Number(era.stars);},drones:()=>drones++};
  Renderer.prototype.cyberEffects.call(renderer,10000,10);
  assert.equal(stars,1);assert.equal(drones,1);assert.equal(lights,1);assert.ok(lines<200);
});

test('full canvas draw handles every annual era and distant future with finite geometry',()=>{
  const gradient={addColorStop(offset){assert.ok(Number.isFinite(offset) && offset>=0 && offset<=1);}};
  const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>{
    for(const value of args)if(typeof value==='number')assert.ok(Number.isFinite(value),`${k}: invalid coordinate`);
    if(k==='createLinearGradient' || k==='createRadialGradient')return gradient;
  }),set:(o,k,v)=>(o[k]=v,true)});
  const assets=new Proxy({}, {get:()=>({width:1024,height:1536})});
  const renderer=Object.assign(Object.create(Renderer.prototype),{ctx,assets,selected:'mugung',reducedMotion:false});
  for(const level of [0,1,2,3,4,5,6,7,8,10000])for(const reducedMotion of [false,true]){
    renderer.resetEffects();renderer.reducedMotion=reducedMotion;
    const game=new Game(1);game.level=level;game.peak=difficulty(level).score;game.time=10;
    game.items=[{type:'bulb',bulbColor:'yellow',x:100,y:200,speed:450,letter:'꿈'},
      {type:'trash',x:200,y:300,speed:450},{type:'petal',x:250,y:350,speed:220,id:3}];
    renderer.draw(game,'playing',10,R.step);
  }
});
