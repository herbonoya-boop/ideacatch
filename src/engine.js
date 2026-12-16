import { R, comboMultiplier, LANES, playerGeometry,spawnInterval } from './config.js';
import { KEYWORD_GLYPHS } from './keywords.js';
import { REPRESENTATIVE_KEYWORD_INDICES } from './company-clusters.js';
import {availableKeywords,levelForKeywords,yearDifficulty} from './year-keywords.js';
import {createPattern,landingGap} from './patterns.js';
import {randomInventoryItem} from './inventory.js';
const isPickup = type => ['bulb','petal','fullPetal','crate'].includes(type);
export function random(seed) {
  let v = seed >>> 0;
  return () => { v += 0x6D2B79F5; let t = v; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Relative swept collision also catches bulbs touched sideways during a slide.
export function sweptBox(x0, y0, x1, y1, left, top, right, bottom) {
  let enter = 0, exit = 1;
  for (const [start, delta, min, max] of [[x0, x1 - x0, left, right], [y0, y1 - y0, top, bottom]]) {
    if (Math.abs(delta) < 1e-9) { if (start < min || start > max) return null; continue; }
    const a = (min - start) / delta, b = (max - start) / delta;
    enter = Math.max(enter, Math.min(a, b)); exit = Math.min(exit, Math.max(a, b));
    if (enter > exit) return null;
  }
  return enter;
}
export class Game {
  constructor(seed = 1) {
    this.keywordCounts = KEYWORD_GLYPHS.map(letters=>letters.map(()=>0));
    this.completedKeywords = [];
    this.keywordBonus = 0;
    this.allKeywordsScore=null;
    this.riskBonus=0;this.duplicateBonus=0;
    this.stageSummaries=[];this.stageKeywordStartCount=0;this.stageScoreStart=0;this.stageKeywordBonusStart=0;
    this.pattern=null;
    this.activeKeyword = null;
    this.keywordPool=[];
    this.fallEffect=null;
    this.freezeUntil=0;this.ideaCaught=0;this.magnetUntil=0;
    this.bulbSpawnCount = 0;
    this.lastSpawnBeat=1;
    this.lastBulbX=null;this.lastBlueSupportSpawn=-16;
    this.stageStartedAt = 0;
    this.nextPetalAt = 9;
    this.inventory=[null,null];this.fullFlowerYears=[];this.nextFullFlowerAt=0;this.nextCrateAt=6;
    this.jumpStartedAt=-1;this.jumpUntil=0;this.jumpDirection=0;
    this.rollStartedAt=-1;this.rollUntil=0;this.rollDodgeUntil=0;this.rollReadyAt=0;this.rollDirection=0;
    Object.assign(this, { seed, rng: random(seed), time: 0, score: 0, peak: 0, lives: R.lives, combo: 0, maxCombo: 0, bonus: 0, caught: 0, hits: 0, level: 0, lane: 2, dashUntil: 0, dashDirection: 0, sweepUntil: 0, sweepFromX: 187.5, x: 187.5, target: 187.5, items: [], events: [], spawn: .4, id: 0, protectedUntil: 0, done: false, inputs: [] });
  }
  move(x) {
    this.lane = LANES.reduce((best, center, index) => Math.abs(center - x) < Math.abs(LANES[best] - x) ? index : best, 0);
    this.target = LANES[this.lane];
  }
  shift(direction, steps = 1, dash = false, sweep = false, origin = this.lane) {
    this.rollUntil=0;this.rollDodgeUntil=0;
    const previous = this.lane;
    this.lane = Math.max(0, Math.min(LANES.length - 1, this.lane + Math.sign(direction) * steps));
    this.target = LANES[this.lane];
    if(this.time<this.jumpUntil)this.jumpDirection=Math.sign(direction);
    const moved = previous !== this.lane || (sweep && origin !== this.lane);
    this.dashUntil = dash && moved ? this.time + (sweep ? R.sweepDuration : R.dashDuration) : 0;
    this.dashDirection = dash ? Math.sign(direction) : 0;
    this.sweepUntil = sweep && moved ? this.dashUntil : 0;
    this.sweepFromX = sweep ? LANES[origin] : this.x;
  }
  get health() { return this.lives / R.lives * 100; }
  roll(direction,origin=this.lane){
    if(this.done || ![-1,1].includes(direction) || this.time<this.jumpUntil || this.time<this.rollReadyAt)return false;
    const lane=Math.max(0,Math.min(LANES.length-1,origin+direction));
    if(lane===origin)return false;
    this.lane=lane;this.target=LANES[lane];
    this.rollStartedAt=this.time;this.rollUntil=this.time+R.rollDuration;this.rollReadyAt=this.time+R.rollCooldown;this.rollDirection=direction;
    this.rollDodgeUntil=this.rollUntil+R.rollGrace;
    this.dashUntil=0;this.sweepUntil=0;this.dashDirection=0;
    return true;
  }
  jump(){
    if(this.done || this.time<this.jumpUntil || this.time<this.rollUntil)return false;
    this.jumpStartedAt=this.time;this.jumpUntil=this.time+R.jumpDuration;
    this.jumpDirection=Math.sign(this.target-this.x);
    this.dashUntil=0;this.sweepUntil=0;this.dashDirection=0;
    return true;
  }
  fallMultiplier(){
    if(this.time<this.freezeUntil)return 0;
    if(!this.fallEffect || this.time>=this.fallEffect.until)return 1;
    return {red:1.35,blue:.6}[this.fallEffect.color]??1;
  }
  scoreMultiplier(){
    return this.fallEffect?.color==='red' && this.time<this.fallEffect.until?Math.min(R.maxRedMultiplier,this.fallEffect.scoreMultiplier??2):1;
  }
  spawnItem(type, delay = 0) {
    const level=yearDifficulty(this);
    const fallFactor=level.minFall+this.rng()*(level.maxFall-level.minFall);
    const rainbow=type==='bulb' && (this.bulbSpawnCount+1)%R.rainbowEvery===0;
    const speed=['petal','fullPetal','crate'].includes(type)?150+Math.min(this.ideaCaught/120,8)*20:Math.min(rainbow?650:500,145*level.speed*fallFactor*(rainbow?R.rainbowSpeed:1));
    if(type==='bulb' && (!this.pattern || this.pattern.step>=this.pattern.lanes.length))this.pattern=createPattern(level.patternLevel,this.rng,level.progress);
    let y=-22-speed*delay,arrival=(R.basketY-y)/speed;
    // Route every bulb after the previous arrival, rather than allowing faster
    // bulbs to overtake into an impossible simultaneous multi-lane catch.
    const upcoming=this.items.filter(item=>item.type==='bulb' && item.y<R.basketY);
    const previous=type==='bulb'?upcoming.reduce((last,item)=>!last || (R.basketY-item.y)/item.speed>(R.basketY-last.y)/last.speed?item:last,null):null;
    if(previous)arrival=Math.max(arrival,(R.basketY-previous.y)/previous.speed+.3/R.spawnBoost);
    const beat=type==='bulb'?(this.pattern.beats?.[this.pattern.step]??1):1;
    const landingAt=x=>previous?Math.max(arrival,(R.basketY-previous.y)/previous.speed+Math.max(landingGap(Math.abs(x-previous.x)),.3*beat/R.spawnBoost)):arrival;
    const nearbyHazards=this.items.filter(item=>!isPickup(item.type) && Math.abs((R.basketY-item.y)/item.speed-arrival)<.7);
    if(!isPickup(type) && new Set(nearbyHazards.map(item=>item.x)).size>=2)return false;
    const lanes=LANES.filter(x=>!this.items.some(item=>item.x===x &&
      isPickup(item.type)!==isPickup(type) && Math.abs((R.basketY-item.y)/item.speed-landingAt(x))<.7));
    if(!lanes.length)return false;
    let x;
    if(type==='bulb'){
      const desired=LANES[this.pattern.lanes[this.pattern.step]];
      x=lanes.reduce((best,lane)=>Math.abs(lane-desired)<Math.abs(best-desired)?lane:best,lanes[0]);
    }else x=lanes[Math.floor(this.rng()*lanes.length)];
    const supportLane=previous?.x??this.lastBulbX;
    // Put a slowdown on the current route before a two-or-more-lane crossing.
    // Keep the difficult pattern step queued so the help arrives first.
    const blueSupport=type==='bulb' && this.level>=3 && !rainbow &&
      supportLane!==null && Math.abs(x-supportLane)>=136 && lanes.includes(supportLane) &&
      this.bulbSpawnCount-this.lastBlueSupportSpawn>=16 &&
      !(this.fallEffect && this.time<this.fallEffect.until) &&
      !this.items.some(item=>item.bulbColor==='blue' && item.y<R.footY);
    if(blueSupport)x=supportLane;
    arrival=landingAt(x);
    if(type==='bulb' && arrival>5)return false;
    y=R.basketY-arrival*speed;
    const roll=this.rng();
    const bulbColor=type!=='bulb'?null:rainbow?'rainbow':blueSupport?'blue':roll<.12?'red':'yellow';
    let keywordIndex=null,letterIndex=null;
    if(bulbColor==='yellow' || rainbow){
      const unlocked=availableKeywords(this.level);
      this.keywordPool=this.keywordPool.filter(index=>unlocked.includes(index) && !this.completedKeywords.includes(index));
      while(this.keywordPool.length<3){
        const remaining=unlocked.filter(index=>!this.completedKeywords.includes(index) && !this.keywordPool.includes(index));
        if(!remaining.length)break;
        const featured=remaining.filter(index=>REPRESENTATIVE_KEYWORD_INDICES.includes(index));
        const candidates=featured.length?featured:remaining;
        this.keywordPool.push(candidates[Math.floor(this.rng()*candidates.length)]);
      }
      const pool=this.keywordPool.length?this.keywordPool:unlocked;
      keywordIndex=pool[Math.floor(this.rng()*pool.length)];
      if(this.activeKeyword===null || this.completedKeywords.includes(this.activeKeyword))this.activeKeyword=keywordIndex;
      const missing=this.keywordCounts[keywordIndex].map((count,index)=>count?null:index).filter(index=>index!==null);
      const free=missing.filter(index=>!this.items.some(item=>item.keywordIndex===keywordIndex && item.letterIndex===index));
      const all=KEYWORD_GLYPHS[keywordIndex].map((_,index)=>index);
      const choices=this.rng()<.25?all:free.length?free:missing.length?missing:all;
      letterIndex=choices[Math.floor(this.rng()*choices.length)];
    }
    if(type==='bulb'){
      this.lastSpawnBeat=blueSupport?1:beat;
      this.bulbSpawnCount++;this.lastBulbX=x;
      if(blueSupport)this.lastBlueSupportSpawn=this.bulbSpawnCount;
      else this.pattern.step++;
    }
    this.items.push({id:this.id++,type,rainbow,bulbColor,keywordIndex,letterIndex,letter:keywordIndex===null?'':KEYWORD_GLYPHS[keywordIndex][letterIndex],x,y,speed,speedBand:rainbow?'fast':fallFactor<.92?'slow':fallFactor>1.2?'fast':'normal',rotation:this.rng()*.5-.25});
    return true;
  }
  losePetal(reason, item, penalty = 0, y = R.footY) {
    if (this.done || (reason === 'hit' && (this.time < this.protectedUntil || this.time<this.rollDodgeUntil))) return false;
    this.lives = Math.max(0, this.lives - R.damage);
    this.combo = 0;
    this.score = Math.max(0, this.score - penalty);
    if (reason === 'hit') { this.hits++; this.protectedUntil = this.time + R.protection; }
    this.events.push({ type:reason, itemType:item.type,x:item.x, y, points:-penalty, lives:this.lives });
    if (this.lives === 0) { this.done = true; this.events.push({type:'end',reason:'petals'}); }
    return true;
  }
  collect(item, basketX = this.x, y = R.basketY) {
    if (this.done) return;
    if(item.type==='fullPetal'){
      const restored=R.lives-this.lives;this.lives=R.lives;
      this.events.push({type:'fullHeal',x:item.x,y,lives:this.lives,restored});return;
    }
    if(item.type==='crate'){
      let slot=this.inventory.indexOf(null),discarded=null;
      if(slot<0){discarded=this.inventory[0];this.inventory[0]=this.inventory[1];slot=1;}
      const reward=randomInventoryItem(this.level,this.rng);this.inventory[slot]=reward;
      this.events.push({type:'inventory',slot,item:reward,discarded,x:item.x,y});return;
    }
    if(item.type==='petal'){
      const before=this.lives;this.lives=Math.min(R.lives,this.lives+1);
      if(this.lives>before)this.events.push({type:'heal',x:item.x,y,lives:this.lives});
      return;
    }
    if (item.type === 'bulb') {
      if(['red','blue'].includes(item.bulbColor)){
        const boost=item.bulbColor==='red'?Math.min(R.maxRedMultiplier,this.scoreMultiplier()*2):1;
        this.fallEffect={color:item.bulbColor,until:this.time+2,scoreMultiplier:boost};
      }
      const multiplier=this.scoreMultiplier();
      const repeated=!item.rainbow && this.keywordCounts[item.keywordIndex]?.[item.letterIndex]>0;
      if(Number.isInteger(item.keywordIndex) && !this.completedKeywords.includes(item.keywordIndex))this.activeKeyword=item.keywordIndex;
      if(Number.isInteger(item.keywordIndex) && Number.isInteger(item.letterIndex) && this.keywordCounts[item.keywordIndex]?.[item.letterIndex]!==undefined)this.keywordCounts[item.keywordIndex][item.letterIndex]++;
      if(item.rainbow && this.keywordCounts[item.keywordIndex])this.keywordCounts[item.keywordIndex]=this.keywordCounts[item.keywordIndex].map(count=>Math.max(1,count));
      this.combo++;
      const comboBoost=comboMultiplier(this.combo);
      const base=item.rainbow?R.rainbowPoints:10;
      const extra=base*(comboBoost-1),points=base*comboBoost*multiplier;
      this.score += points; this.bonus += extra;this.riskBonus+=base*comboBoost*(multiplier-1); this.caught++;
      if(!['red','blue'].includes(item.bulbColor))this.ideaCaught++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.events.push({ type: 'catch', source:item.source,magnetLast:item.magnetLast,x: item.x, y, basketX, points, extra,duplicate:0,multiplier,comboMultiplier:comboBoost,needed:!repeated,combo: this.combo,bulbColor:item.bulbColor,rainbow:item.rainbow,keywordIndex:item.keywordIndex,letterIndex:item.letterIndex });
      if(['red','blue'].includes(item.bulbColor)){
        this.events.push({type:'fallEffect',color:item.bulbColor,multiplier});
      }
      if(this.keywordCounts[item.keywordIndex]?.every(count=>count>0) && !this.completedKeywords.includes(item.keywordIndex)){
        this.completedKeywords.push(item.keywordIndex);
        const keywordPoints=R.keywordBonus;
        this.keywordBonus+=keywordPoints;this.score+=keywordPoints;
        this.events.push({type:'keywordComplete',keywordIndex:item.keywordIndex,points:keywordPoints});
      }
    } else {
      const penalty = item.type === 'poop' ? 20 : 10;
      this.losePetal('hit', item, penalty, y);
    }
    this.peak = Math.max(this.peak, this.score);
    if(this.completedKeywords.length===100 && this.allKeywordsScore===null)this.allKeywordsScore=this.peak;
    const level = levelForKeywords(this.completedKeywords.length,this.peak-(this.allKeywordsScore??this.peak));
    if (level > this.level) {
      const summary={level:this.level,keywords:this.completedKeywords.slice(this.stageKeywordStartCount),points:this.score-this.stageScoreStart,keywordBonus:this.keywordBonus-this.stageKeywordBonusStart};
      this.stageSummaries.push(summary);this.level=level;
      this.stageStartedAt=this.time;this.stageKeywordStartCount=this.completedKeywords.length;
      this.stageScoreStart=this.score;this.stageKeywordBonusStart=this.keywordBonus;
      this.events.push({type:'level',level,summary});
    }
  }
  restartStage(){
    this.rollUntil=0;this.rollDodgeUntil=0;this.rollReadyAt=0;
    this.items=[];this.spawn=.55;this.stageStartedAt=this.time;
    this.x=LANES[2];this.target=LANES[2];this.lane=2;
    this.dashUntil=0;this.sweepUntil=0;this.dashDirection=0;
    this.fallEffect=null;
    this.jumpStartedAt=-1;this.jumpUntil=0;
    this.pattern=null;this.stageKeywordStartCount=this.completedKeywords.length;this.stageScoreStart=this.score;this.stageKeywordBonusStart=this.keywordBonus;
  }
  pullMagnet(continuation=false){
    const targets=this.items.filter(item=>item.type==='bulb' && !['red','blue'].includes(item.bulbColor) && item.y>=0 && item.y<=R.height && item.x>=0 && item.x<=R.width);
    if(continuation && !targets.length)return;
    const selected=new Set(targets);this.items=this.items.filter(item=>!selected.has(item));
    targets.forEach((bulb,index)=>this.collect({...bulb,source:'magnet',magnetLast:index===targets.length-1},this.x));
    this.events.push({type:'magnet',continuation,x:this.x,y:R.basketY,count:targets.length,pickups:targets.map(item=>({...item}))});
  }
  useInventory(slot){
    if(this.done || ![0,1].includes(slot))return false;
    const item=this.inventory[slot];if(!item || (item==='fullPetal' && this.lives>=R.lives) || (item==='timer' && this.time<this.freezeUntil))return false;
    this.inventory[slot]=null;
    if(item==='fullPetal')this.collect({type:'fullPetal',x:this.x});
    else if(item==='timer'){
      this.freezeUntil=this.time+1;this.events.push({type:'freeze',x:this.x,y:R.basketY});
    }else if(item==='magnet'){
      this.magnetUntil=this.time+R.magnetDuration;this.pullMagnet();
    }else{
      const multiplier=item==='red'?Math.min(R.maxRedMultiplier,this.scoreMultiplier()*2):1;
      this.fallEffect={color:item,until:this.time+2,scoreMultiplier:multiplier};
      this.events.push({type:'fallEffect',color:item,multiplier,source:'inventory'});
    }
    return true;
  }
  update(dt = R.step) {
    if (this.done) return;
    this.events = []; this.time += dt;
    const oldX = this.x, speed = this.time<this.rollUntil?R.rollSpeed:this.time < this.sweepUntil ? R.sweepSpeed : this.time < this.dashUntil ? R.dashSpeed : R.speed;
    const geometry = playerGeometry(this), basketY = geometry.basketY;
    this.x += Math.max(-speed * dt, Math.min(speed * dt, this.target - this.x));
    if(Math.abs(this.target-this.x)<1e-7)this.x=this.target;
    const multiplier=this.fallMultiplier();
    const level = yearDifficulty(this);if(multiplier>0)this.spawn -= dt;
    if (multiplier>0 && this.spawn <= 0) {
      // Feed a steady stream instead of separated bursts; retry a blocked slot
      // promptly while preserving safe landing gaps and the bounded queue.
      const emitted=this.spawnItem('bulb');
      this.spawn += emitted?spawnInterval(level)*this.lastSpawnBeat:.08;
      if(emitted && this.rng()<level.hazardChance*.32/R.spawnBoost*R.hazardBoost)this.spawnItem(this.rng()<.5?'poop':'trash',.18);
    }
    if(multiplier>0 && this.time>=this.nextPetalAt && this.lives<R.lives && !this.items.some(item=>item.type==='petal')){
      this.nextPetalAt=this.time+(this.spawnItem('petal',.2)?10:1);
    }
    if(multiplier>0 && this.level>=4 && this.lives<R.lives && !this.fullFlowerYears.includes(this.level) && this.time>=this.nextFullFlowerAt && !this.items.some(item=>item.type==='fullPetal')){
      if(this.spawnItem('fullPetal',.25))this.fullFlowerYears.push(this.level);
      this.nextFullFlowerAt=this.time+1;
    }
    if(multiplier>0 && this.time>=this.nextCrateAt && !this.items.some(item=>item.type==='crate')){
      this.nextCrateAt=this.time+(this.spawnItem('crate',.2)?9:1);
    }
    if(this.time<this.magnetUntil)this.pullMagnet(true);
    this.items = this.items.filter(item => {
      if (this.done) return false;
      const oldY = item.y; item.y += item.speed * dt*multiplier;
      const rolling=this.time<this.rollDodgeUntil;
      if(!isPickup(item.type) && rolling && sweptBox(item.x-oldX,oldY,item.x-this.x,item.y,
        -R.bodyHalf-R.rollNearMissGap,geometry.top-20,R.bodyHalf+R.rollNearMissGap,geometry.bottom+16)!==null){
        item.rollCandidateAt=this.time;
        if(item.y>=basketY && !item.dodgeShown){
          item.dodgeShown=true;this.events.push({type:'dodge',x:this.x,y:geometry.top-12,roll:true});
        }
      }
      if(!isPickup(item.type) && Math.abs(this.x-oldX)>.1 && oldY>=basketY-60 && oldY<=basketY &&
        item.x>=Math.min(oldX,this.x)-geometry.basketHalf-R.catchPadding && item.x<=Math.max(oldX,this.x)+geometry.basketHalf+R.catchPadding){
        item.dodgeCandidateAt=this.time;
      }
      if(!isPickup(item.type) && this.time<this.dashUntil && Math.abs(this.x-oldX)>.1 && oldY>=R.basketY-100 && oldY<=R.footY &&
        item.x>=Math.min(oldX,this.x)-R.basketHalf && item.x<=Math.max(oldX,this.x)+R.basketHalf){
        item.dodgeCandidateAt=this.time;item.dodgeSweep=this.time<this.sweepUntil;
      }
      if (isPickup(item.type)) {
        const padding = R.bulbRadius+(item.type==='bulb'?R.pickupGrace:0);
        const t = sweptBox(item.x - oldX, oldY, item.x - this.x, item.y,
          -geometry.half - padding, geometry.top - padding,
          geometry.half + padding, geometry.bottom + padding);
        if (t !== null) {
          this.collect(item, oldX + (this.x - oldX) * t, oldY + (item.y - oldY) * t);
          return false;
        }
      } else if (item.y>oldY && oldY <= basketY && item.y >= basketY) {
        const t = (basketY - oldY) / (item.y - oldY);
        const basketX = oldX + (this.x - oldX) * t + geometry.basketOffset;
        const distance=Math.abs(item.x-basketX),hitBoundary=geometry.basketHalf+R.catchPadding;
        if (distance <= hitBoundary) {
          if(this.time<this.jumpUntil || rolling){
            if(!item.dodgeShown){item.dodgeShown=true;this.events.push({type:'dodge',x:this.x,y:geometry.top-12,jump:this.time<this.jumpUntil,roll:rolling});}
            return true;
          }
          this.collect(item, basketX, basketY); return false;
        }
        if(!item.dodgeShown && ((item.rollCandidateAt!==undefined && this.time-item.rollCandidateAt<.9) || distance<=hitBoundary+R.nearMissGap ||
          (item.dodgeCandidateAt!==undefined && this.time-item.dodgeCandidateAt<1.2))){
          item.dodgeShown=true;this.events.push({type:'dodge',x:basketX,y:geometry.top-12,nearMiss:true,roll:item.rollCandidateAt!==undefined});
        }
      }
      if(!isPickup(item.type) && !item.dodgeShown && item.dodgeCandidateAt!==undefined && this.time-item.dodgeCandidateAt<.85 &&
        item.y>R.footY+20 && Math.abs(item.x-this.x)>R.bodyHalf+R.catchPadding){
        item.dodgeShown=true;
        this.events.push({type:'dodge',x:this.x,y:R.footY-95,sweep:item.dodgeSweep});
      }
      const idea=item.type==='bulb' && !['red','blue'].includes(item.bulbColor);
      if (idea && item.y >= R.footY+12) {
        this.losePetal('miss',item,10,R.footY+12);
        return false;
      }
      if (item.y > R.height + 20) return false;
      return true;
    });
  }
}
