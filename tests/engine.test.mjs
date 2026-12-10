import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/engine.js';
import {R,jumpOffset} from '../src/config.js';
import {REPRESENTATIVE_KEYWORD_INDICES} from '../src/company-clusters.js';
test('featured ideas are prioritized and collected letters can repeat alongside missing letters',()=>{
  const game=new Game(42);game.keywordPool=REPRESENTATIVE_KEYWORD_INDICES.slice(0,3);
  for(const index of game.keywordPool)game.keywordCounts[index][0]=1;
  let repeated=0,missing=0;
  for(let n=0;n<500;n++){
    game.items=[];game.spawnItem('bulb');const item=game.items[0];
    if(item.bulbColor!=='yellow')continue;
    assert.ok(REPRESENTATIVE_KEYWORD_INDICES.includes(item.keywordIndex));
    if(game.keywordCounts[item.keywordIndex][item.letterIndex]>0)repeated++;else missing++;
  }
  assert.ok(repeated>0);assert.ok(missing>repeated);
});
test('jump peaks at 64px, prevents air jumps, collects elevated bulbs and avoids hazards',()=>{
  const game=new Game(1);game.spawn=999;
  assert.equal(game.jump(),true);assert.equal(game.jump(),false);
  game.time=.2;assert.ok(Math.abs(jumpOffset(game)-64)<1e-8);
  game.items=[{type:'bulb',x:game.x,y:455,speed:100},{type:'poop',x:game.x,y:440,speed:1000}];
  game.update();assert.equal(game.caught,1);assert.equal(game.lives,R.lives);
  for(let n=0;n<20;n++)game.update();assert.equal(jumpOffset(game),0);assert.equal(game.jump(),true);
});
test('same seed and input reproduce item stream and results',()=>{const a=new Game(42),b=new Game(42);for(let n=0;n<1800;n++){const x=180+Math.sin(n/100)*130;a.move(x);b.move(x);a.update();b.update()}assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)))});
test('combo milestones pay once and penalty protection blocks repeat hits',()=>{const g=new Game(2);for(let n=0;n<5;n++)g.collect({type:'bulb',x:187});assert.equal(g.score,65);assert.equal(g.bonus,15);g.collect({type:'poop',x:187});g.collect({type:'trash',x:187});assert.equal(g.lives,R.lives-R.damage);assert.equal(g.score,45);assert.equal(g.combo,0);g.time=.61;g.collect({type:'trash',x:187});assert.equal(g.lives,R.lives-2*R.damage)});
test('fast falling items are caught by swept basket collision',()=>{const g=new Game(3);g.spawn=999;g.items=[{type:'bulb',x:g.x,y:R.basketY-3,speed:3000}];g.update();assert.equal(g.caught,1);assert.equal(g.items.length,0)});
test('miss costs a petal, resets combo and retains the achieved level',()=>{const g=new Game(1);while(g.peak<1500)g.collect({type:'bulb',x:187});assert.equal(g.level,1);g.collect({type:'poop',x:187});assert.equal(g.level,1);g.restartStage();g.combo=4;g.items=[{type:'bulb',x:0,y:690,speed:145}];g.update();assert.equal(g.combo,0);assert.equal(g.lives,R.lives-2*R.damage)});
test('a run continues beyond sixty seconds until petals are exhausted',()=>{
  const game=new Game(5);game.spawn=99999;
  for(let n=0;n<7200;n++)game.update();
  assert.equal(game.done,false);assert.ok(game.time>119);assert.equal(game.lives,R.lives);
  game.lives=.5;game.losePetal('miss',{x:0});assert.equal(game.done,true);
  const score=game.score;game.collect({type:'bulb',x:game.x});assert.equal(game.score,score);
});



test('bulbs touching head or torso below the basket are collected exactly once', () => {
  for (const y of [R.basketY + 24, R.footY - 15]) {
    const game = new Game(1); game.spawn = 999;
    game.items = [{type:'bulb', x:game.x + 20, y, speed:145}];
    game.update();
    assert.equal(game.caught, 1);
    assert.equal(game.events[0].y, y);
    game.update();
    assert.equal(game.caught, 1);
  }
});
test('sliding sideways into a bulb below basket height collects it', () => {
  const game = new Game(1); game.spawn = 999;
  const bulbX = game.x + R.bodyHalf + R.bulbRadius + 10;
  game.items = [{type:'bulb', x:bulbX, y:R.footY - 25, speed:145}];
  game.shift(1, 1, true); game.update();
  assert.equal(game.caught, 1);
  assert.ok(game.events[0].y > R.basketY);
});
test('nearby bulbs beyond body outline are not collected', () => {
  const game = new Game(1); game.spawn = 999;
  game.items = [{type:'bulb', x:game.x + R.bodyHalf + R.bulbRadius + 1, y:R.footY - 25, speed:145}];
  game.update();
  assert.equal(game.caught, 0);
});
test('hazards below the basket do not gain the expanded bulb body collision', () => {
  const game = new Game(1); game.spawn = 999;
  game.items = [{type:'poop', x:game.x, y:R.footY - 25, speed:145}];
  game.update();
  assert.equal(game.lives, R.lives);
});

import { levelForScore, difficulty, difficultyForScore, LEVELS } from '../src/config.js';
test('annual thresholds continue past 2032 without ending the game',()=>{
  for(const [score,level] of [[0,0],[1499,0],[1500,1],[3999,1],[4000,2],[7999,2],[8000,3],[13999,3],[14000,4],[18000,5],[22000,6],[29999,6],[30000,7],[38000,8],[102000,16]]){
    assert.equal(levelForScore(score),level);assert.equal(difficulty(level).year,2026+level);
  }
  for(let level=1;level<10;level++)assert.ok(difficulty(level).speed>difficulty(level-1).speed);
  const game=new Game(1);game.score=1499;game.peak=1499;
  game.collect({type:'bulb',x:game.x});assert.equal(game.level,1);
  game.collect({type:'poop',x:game.x});assert.equal(game.level,1);
});

test('speed, spawn frequency and hazards increase within every stage without decreasing at boundaries',()=>{
  for(let level=0;level<5;level++){
    const start=LEVELS[level].score,end=LEVELS[level+1]?.score??R.journeyTarget;
    const a=difficultyForScore(start),b=difficultyForScore((start+end)/2),c=difficultyForScore(end-1);
    assert.ok(a.speed<b.speed && b.speed<c.speed);
    assert.ok(a.interval>b.interval && b.interval>c.interval);
    assert.ok(a.hazardChance<b.hazardChance && b.hazardChance<=c.hazardChance);
    if(level<4){assert.ok(difficultyForScore(end).speed>c.speed);assert.ok(difficultyForScore(end).interval<c.interval);}
  }
});

test('falling speeds vary within each stage and final stage is dramatically faster',()=>{
  const samples=level=>{
    const game=new Game(42);game.level=level;const speeds=[];
    for(let n=0;n<80;n++){game.spawn=0;game.items=[];game.update();speeds.push(game.items[0].speed)}
    return speeds;
  };
  const first=samples(0),last=samples(4);
  assert.ok(new Set(first).size>60);
  assert.ok(Math.max(...last)>Math.max(...first)*2.5);
  assert.ok(Math.max(...last)/Math.min(...last)>1.5);
  assert.ok(Math.max(...last)<=500);
});

test('ten missed bulbs remove five petals in halves and end the run once',()=>{
  const game=new Game(1);game.spawn=999;
  assert.equal(game.lives,5);
  for(let remaining=R.lives-R.damage;remaining>=0;remaining-=R.damage){
    game.items=[{type:'bulb',x:0,y:R.height+21,speed:145}];
    game.update();
    assert.equal(game.lives,remaining);
    assert.equal(game.done,remaining===0);
  }
  assert.equal(game.events.filter(event=>event.type==='end').length,1);
  game.collect({type:'bulb',x:game.x});
  assert.equal(game.score,0);
  assert.equal(new Game(1).lives,5);
});
test('both hazard kinds cost one petal with protection while misses still cost a petal',()=>{
  const game=new Game(1);game.spawn=999;game.lives=1.5;
  game.collect({type:'poop',x:game.x});assert.equal(game.lives,1);
  game.collect({type:'trash',x:game.x});assert.equal(game.lives,1);
  game.items=[{type:'bulb',x:0,y:R.height+21,speed:145}];
  game.update();assert.equal(game.lives,.5);
  game.time=.7;game.collect({type:'trash',x:game.x});
  assert.equal(game.lives,0);assert.equal(game.done,true);
});

import { journeyProgress } from '../src/config.js';
import { KEYWORDS, KEYWORD_GLYPHS } from '../src/keywords.js';
test('showers increase bulbs and both hazards while separating conflicting landing times',()=>{
  for(const level of [0,4]){
    const game=new Game(42);game.level=level;let bulbs=0;const hazards=new Set();
    for(let n=0;n<100;n++){
      game.spawn=0;game.items=[];game.update();
      bulbs+=game.items.filter(item=>item.type==='bulb').length;
      game.items.filter(item=>item.type!=='bulb').forEach(item=>hazards.add(item.type));
      for(const a of game.items)for(const b of game.items){
        if(a.x===b.x && (a.type==='bulb')!==(b.type==='bulb'))assert.ok(Math.abs((R.basketY-a.y)/a.speed-(R.basketY-b.y)/b.speed)>=.7-1e-8);
      }
    }
    assert.equal(bulbs,level===0?200:300);
    assert.deepEqual([...hazards].sort(),['poop','trash']);
  }
});
test('hazards leave at least three lanes open in the same landing window',()=>{
  const game=new Game(42);game.level=4;
  for(let n=0;n<150;n++)game.spawnItem(n%2?'poop':'trash');
  for(const item of game.items){
    const arrival=(R.basketY-item.y)/item.speed;
    const blocked=new Set(game.items.filter(other=>Math.abs((R.basketY-other.y)/other.speed-arrival)<.7).map(other=>other.x));
    assert.ok(blocked.size<=2);
  }
});
test('late-stage routes vary across lanes with travel time and a bounded pending queue',()=>{
  for(const level of [2,3,4])for(const seed of [1,17,42,99]){
    const game=new Game(seed);game.level=level;game.peak=LEVELS[level].score;
    for(let n=0;n<50;n++)game.spawnItem('bulb',n%3*.32);
    const bulbs=game.items.filter(item=>item.type==='bulb');
    assert.ok(bulbs.length>=5 && bulbs.length<20);
    assert.ok(new Set(bulbs.map(item=>item.x)).size>=3);
    for(let n=1;n<bulbs.length;n++){
      const a=bulbs[n-1],b=bulbs[n];
      const gap=(R.basketY-b.y)/b.speed-(R.basketY-a.y)/a.speed;
      assert.ok(gap>=Math.max(.3,.26+Math.abs(a.x-b.x)/R.speed)-1e-8);
      assert.ok((R.basketY-b.y)/b.speed<=5+1e-8);
      assert.ok(b.speed<=500);
    }
  }
});
test('keyword letters belong to bulbs and only collected slots light up',()=>{
  assert.equal(KEYWORDS.length,100);
  assert.equal(new Set(KEYWORDS).size,100);
  const game=new Game(42);const sequence=[];
  for(let n=0;n<40;n++){
    game.spawn=0;game.items=[];game.update();
    const item=game.items[0];
    if(item.type==='bulb' && item.keywordIndex!==null){sequence.push(item.keywordIndex);assert.equal(item.letter,KEYWORD_GLYPHS[item.keywordIndex][item.letterIndex]);}
    else assert.equal(item.letterIndex,null);
  }
  assert.ok(new Set(sequence).size>1 && new Set(sequence).size<=3);
  game.collect({type:'bulb',keywordIndex:0,letterIndex:1,x:game.x});
  assert.equal(game.keywordCounts[0][1],1);assert.equal(game.keywordCounts[1][1],0);
  game.collect({type:'poop',keywordIndex:0,letterIndex:2,x:game.x});
  assert.equal(game.keywordCounts[0][2],0);
  assert.ok(new Game(42).keywordCounts.flat().every(count=>count===0));
});

test('completing a keyword awards 100 points once, updates stages, and selects a new keyword',()=>{
  const game=new Game(42);game.score=1490;game.peak=1490;game.activeKeyword=0;
  for(let index=0;index<KEYWORD_GLYPHS[0].length;index++)game.collect({type:'bulb',keywordIndex:0,letterIndex:index,x:game.x});
  assert.deepEqual(game.completedKeywords,[0]);assert.equal(game.keywordBonus,100);
  assert.equal(game.events.filter(event=>event.type==='keywordComplete').length,1);
  assert.ok(game.level>=1);
  game.collect({type:'bulb',keywordIndex:0,letterIndex:0,x:game.x});
  assert.equal(game.keywordBonus,100);
  for(let n=0;n<30 && game.activeKeyword===0;n++){game.spawn=0;game.items=[];game.update();}
  assert.notEqual(game.activeKeyword,0);
  assert.equal(new Game(42).keywordBonus,0);
});

test('rainbow bulbs appear every twelfth bulb and complete only their keyword once',()=>{
  const game=new Game(42);let rainbow;
  for(let n=1;n<=12;n++){
    game.items=[];
    game.spawnItem('bulb');
    const item=game.items.at(-1);assert.equal(item.rainbow,n===12);
    if(item.rainbow)rainbow=item;
  }
  game.collect(rainbow);
  assert.ok(game.keywordCounts[rainbow.keywordIndex].every(count=>count>0));
  assert.equal(game.keywordCounts.filter(counts=>counts.some(count=>count>0)).length,1);
  assert.equal(game.keywordBonus,100);assert.equal(game.caught,1);assert.equal(game.lives,R.lives);
  game.collect(rainbow);assert.equal(game.keywordBonus,100);
  const missed=new Game(1);missed.spawn=999;
  missed.items=[{...rainbow,x:0,y:R.height+21}];missed.update();
  assert.equal(missed.keywordBonus,0);assert.ok(missed.keywordCounts.flat().every(count=>count===0));
});
test('red and blue bulbs change falling speed for two seconds and replace each other',()=>{
  const game=new Game(1);game.spawn=999;
  game.items=[{type:'bulb',x:0,y:100,speed:100}];
  game.collect({type:'bulb',bulbColor:'red',x:game.x});
  game.update();assert.ok(Math.abs(game.items[0].y-102.25)<1e-8);
  game.collect({type:'bulb',bulbColor:'blue',x:game.x});
  const before=game.items[0].y;game.update();assert.ok(Math.abs(game.items[0].y-before-1)<1e-8);
  for(let n=0;n<122;n++)game.update();assert.equal(game.fallMultiplier(),1);
  assert.ok(game.keywordCounts.flat().every(count=>count===0));
});
test('black bulbs freeze items and new spawns but allow character movement',()=>{
  const game=new Game(1);game.spawn=0;game.items=[{type:'poop',x:0,y:100,speed:100}];
  game.collect({type:'bulb',bulbColor:'black',x:game.x});game.shift(1);game.update();
  assert.equal(game.items[0].y,100);assert.equal(game.items.length,1);assert.ok(game.x>187.5);
  assert.equal(game.fallMultiplier(),0);
  for(let n=0;n<122;n++)game.update();assert.equal(game.fallMultiplier(),1);assert.ok(game.items[0].y>100);
  game.restartStage();assert.equal(game.fallEffect,null);
});
test('all five bulb colors actually spawn and effect bulbs contain no keyword letter',()=>{
  const game=new Game(42),colors=new Set();game.level=2;game.peak=LEVELS[2].score;
  for(let n=0;n<200;n++){
    game.items=[];game.spawnItem('bulb');const item=game.items[0];colors.add(item.bulbColor);
    if(['red','blue','black'].includes(item.bulbColor)){assert.equal(item.keywordIndex,null);assert.equal(item.letter,'');}
  }
  assert.deepEqual([...colors].sort(),['black','blue','rainbow','red','yellow']);
});
test('black bulbs are excluded from stages one and two',()=>{
  for(const level of [0,1]){
    const game=new Game(42);game.level=level;game.peak=LEVELS[level].score;
    for(let n=0;n<300;n++){
      game.items=[];game.spawnItem('bulb');assert.notEqual(game.items[0].bulbColor,'black');
    }
  }
});

test('falling petals heal exactly one life, respect the cap, and do not affect keywords or combo',()=>{
  const game=new Game(1);game.spawn=999;game.lives=1;game.combo=4;
  game.items=[{type:'petal',x:game.x,y:R.footY-20,speed:145}];game.update();
  assert.equal(game.lives,2);assert.equal(game.events[0].type,'heal');assert.equal(game.combo,4);
  for(let n=0;n<R.lives;n++)game.collect({type:'petal',x:game.x});
  assert.equal(game.lives,R.lives);assert.equal(game.score,0);assert.equal(game.caught,0);
  game.items=[{type:'petal',x:0,y:R.height+22,speed:145}];game.update();
  assert.equal(game.lives,R.lives);
});
test('recovery petals spawn only when damaged and are spaced out',()=>{
  const game=new Game(1);game.spawn=999;game.time=9;game.update();
  assert.equal(game.items.length,0);
  game.lives=2;game.update();assert.equal(game.items.filter(item=>item.type==='petal').length,1);
  game.items=[];game.update();assert.equal(game.items.length,0);
});
test('healing adds a full petal to fractional lives and clamps at five',()=>{
  const game=new Game(1);game.lives=1.5;
  game.collect({type:'petal',x:game.x});assert.equal(game.lives,2.5);
  game.lives=4.5;game.collect({type:'petal',x:game.x});assert.equal(game.lives,5);
});
test('sliding away from a nearby hazard emits one dodge popup after it clears the body',()=>{
  for(const type of ['poop','trash']){
    const game=new Game(1);game.spawn=999;
    game.items=[{type,x:game.x,y:550,speed:250}];game.shift(1,1,true);
    let dodges=0;
    for(let n=0;n<45;n++){game.update();dodges+=game.events.filter(event=>event.type==='dodge').length;}
    assert.equal(dodges,1);assert.equal(game.lives,R.lives);assert.equal(game.score,0);
  }
});
test('walking, distant hazards and actual hits do not announce a slide dodge',()=>{
  for(const kind of ['walk','far','hit']){
    const game=new Game(1);game.spawn=999;
    game.items=[{type:'poop',x:kind==='far'?0:game.x,y:kind==='hit'?R.basketY-1:550,speed:250}];
    if(kind!=='hit')game.shift(1,1,kind!=='walk');
    let dodges=0;for(let n=0;n<45;n++){game.update();dodges+=game.events.filter(event=>event.type==='dodge').length;}
    assert.equal(dodges,0);
  }
});
test('year advance retains falling items and progress without interrupting play',()=>{
  const game=new Game(1);game.time=40;game.score=1499;game.peak=1499;game.spawn=999;game.lives=2;
  game.nextPetalAt=999;
  game.items=[{type:'bulb',x:game.x,y:R.basketY,speed:145,keywordIndex:0,letterIndex:0},{type:'poop',x:0,y:R.basketY,speed:145}];
  game.update();
  assert.equal(game.level,1);assert.equal(game.items.length,1);assert.equal(game.lives,2);
  assert.equal(game.keywordCounts[0][0],1);assert.equal(game.score,1509);
  assert.equal(game.stageStartedAt,game.time);assert.equal(game.lane,2);
  assert.equal(game.events.filter(event=>event.type==='level').length,1);
  assert.equal(game.done,false);assert.equal(game.spawn,999-R.step);
  game.time=game.stageStartedAt+600;game.spawn=999;game.update();
  assert.equal(game.done,false);
});
test('score journey starts in 2026 and reaches 2032 at the configured goal',()=>{
  assert.deepEqual(journeyProgress(0),{progress:0,percent:0,year:2026});
  assert.deepEqual(journeyProgress(8000),{progress:.5,percent:50,year:2029});
  for(let level=0;level<7;level++)assert.equal(journeyProgress(LEVELS[level].score).percent,Math.round(level/6*100));
  assert.deepEqual(journeyProgress(R.journeyTarget),{progress:1,percent:100,year:2032});
  assert.equal(journeyProgress(R.journeyTarget+1000).progress,1);
  assert.deepEqual(journeyProgress(38000),{progress:1,percent:100,year:2034});
  assert.equal(journeyProgress(-10).progress,0);
});
