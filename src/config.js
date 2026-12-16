export const LANES = [51.5,119.5,187.5,255.5,323.5];
export const R = {
  width:375,height:667,lives:5,damage:1,journeyTarget:22000,keywordBonus:100,step:1/60,
  basketY:504,footY:575,basketHalf:30,bodyHalf:36,bulbRadius:11,catchPadding:4,pickupGrace:10,nearMissGap:18,
  edgeMargin:20,speed:43520,dashSpeed:102400,dashDuration:.10,
  sweepSpeed:192000,sweepDuration:.12,doubleTapMs:330,protection:.6,
  jumpDuration:.4,jumpHeight:64,
  rollDuration:.24,rollGrace:.08,rollNearMissGap:28,rollCooldown:.55,rollSpeed:4080,rollChordMs:120,
  maxRedMultiplier:8,spawnBoost:1.3*.8,rainbowPoints:50,rainbowEvery:6,rainbowSpeed:1.3,hazardBoost:1.1,magnetDuration:.76,
};
export const spawnInterval=level=>Math.max(.26,level.interval*.3)/R.spawnBoost;
export const LEVELS = [
  {score:0,year:2026,speed:1.5,interval:1.3,bulb:.9,minFall:.8,maxFall:1.15,hazardChance:.24,name:'새로운 출발',color:'#51ba83'},
  {score:1500,year:2027,speed:1.725,interval:1.25,bulb:.85,minFall:.8,maxFall:1.18,hazardChance:.265,name:'변화의 시작',color:'#99bc5c'},
  {score:4000,year:2028,speed:1.76,interval:1.2,bulb:.78,minFall:.8,maxFall:1.22,hazardChance:.29,name:'디지털 도약',color:'#e5bb47'},
  {score:8000,year:2029,speed:1.79,interval:1.15,bulb:.7,minFall:.8,maxFall:1.25,hazardChance:.315,name:'미래를 연결하다',color:'#ee8d48'},
  {score:14000,year:2030,speed:1.8,interval:1.1,bulb:.65,minFall:.8,maxFall:1.28,hazardChance:.34,name:'빛으로 연결된 미래',color:'#e9656b'},
  {score:18000,year:2031,speed:2.05,interval:1.06,bulb:.65,minFall:.8,maxFall:1.31,hazardChance:.365,name:'새로운 가능성',color:'#be84e9'},
  {score:22000,year:2032,speed:2.3,interval:1.02,bulb:.65,minFall:.8,maxFall:1.34,hazardChance:.39,name:'동아 100년, 무궁무진한 미래',color:'#81d9ef'},
];
export const FUTURE_YEAR_POINTS=8000;
export const comboMultiplier = count => Math.min(4,1+Math.floor(Math.max(0,count)/10));
export const levelForScore = score => score>=R.journeyTarget?6+Math.floor((score-R.journeyTarget)/FUTURE_YEAR_POINTS):Math.max(0,LEVELS.findLastIndex(level=>score>=level.score));
export function difficulty(level){
  const index=Math.max(0,Math.floor(level));
  if(index<LEVELS.length)return LEVELS[index];
  const extra=index-6;
  return {...LEVELS[6],score:R.journeyTarget+extra*FUTURE_YEAR_POINTS,year:2026+index,
    speed:2.3+Math.min(.7,extra*.04),interval:Math.max(.8,1.02-extra*.015),hazardChance:Math.min(.5,.39+extra*.015),name:'그 너머의 미래',color:extra%2?'#c39aff':'#81d9ef'};
}
export function stageProgress(score,level=levelForScore(score),target=R.journeyTarget){
  const start=difficulty(level).score,end=difficulty(level+1).score;
  return Math.max(0,Math.min(1,(score-start)/(end-start)));
}
export function difficultyForScore(score,level=levelForScore(score)){
  const base=difficulty(level),next=difficulty(level+1);
  const progress=stageProgress(score,level);
  // Meet the next year's values exactly, with a gentle slope at both ends.
  const blend=progress*progress*(3-2*progress);
  return {...base,progress,
    speed:base.speed+(next?next.speed-base.speed:base.speed*.22)*blend,
    interval:base.interval+(next?next.interval-base.interval:-base.interval*.2)*blend,
    minFall:base.minFall+((next?.minFall??base.minFall)-base.minFall)*blend,
    maxFall:base.maxFall+((next?.maxFall??base.maxFall+.15)-base.maxFall)*blend,
    hazardChance:base.hazardChance+(next.hazardChance-base.hazardChance)*blend,
  };
}
export const characterBasketY = id => R.basketY-(id==='mujin'?10:0);
export function journeyProgress(score,target=R.journeyTarget) {
  const level=levelForScore(score);
  const progress=Math.min(1,(level+stageProgress(score,level,target))/6);
  return {progress,percent:Math.round(progress*100),year:difficulty(levelForScore(score)).year};
}
export function playerGeometry(game) {
  const ground=game.time<game.sweepUntil;
  const lift=jumpOffset(game);
  return {ground,half:ground?64:R.bodyHalf,top:(ground?R.footY-52:characterBasketY(game.character)-8)-lift,bottom:R.footY-lift,
    basketY:(ground?R.footY-20:characterBasketY(game.character))-lift,basketOffset:ground?game.dashDirection*64:0,
    basketHalf:ground?20:R.basketHalf,basketWidth:ground?44:68};
}
export function jumpOffset(game){
  if(!(game.time<game.jumpUntil))return 0;
  const progress=Math.max(0,Math.min(1,(game.time-game.jumpStartedAt)/R.jumpDuration));
  return Math.sin(progress*Math.PI)*R.jumpHeight;
}
export const sweepScale = () => 1;
