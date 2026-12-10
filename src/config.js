export const LANES = [51.5,119.5,187.5,255.5,323.5];
export const R = {
  width:375,height:667,lives:5,damage:.5,journeyTarget:22000,keywordBonus:100,step:1/60,
  basketY:504,footY:575,basketHalf:30,bodyHalf:36,bulbRadius:11,catchPadding:4,
  edgeMargin:20,speed:1360,dashSpeed:6400,dashDuration:.14,
  sweepSpeed:12000,sweepDuration:.18,doubleTapMs:330,protection:.6,
  jumpDuration:.4,jumpHeight:64,
  maxRedMultiplier:8,
};
export const LEVELS = [
  {score:0,year:2026,speed:1,interval:1.3,bulb:.9,minFall:.8,maxFall:1.15,name:'새로운 출발',color:'#51ba83'},
  {score:1500,year:2027,speed:1.4,interval:1.25,bulb:.85,minFall:.72,maxFall:1.4,name:'변화의 시작',color:'#99bc5c'},
  {score:4000,year:2029,speed:1.95,interval:1.2,bulb:.78,minFall:.65,maxFall:1.55,name:'디지털 도약',color:'#e5bb47'},
  {score:8000,year:2030,speed:2.65,interval:1.15,bulb:.7,minFall:.62,maxFall:1.7,name:'미래를 연결하다',color:'#ee8d48'},
  {score:14000,year:2032,speed:3.5,interval:1.1,bulb:.65,minFall:.6,maxFall:1.85,name:'무궁무진한 미래',color:'#e9656b'},
];
export const bonus = n => ({3:5,5:10,10:30,15:50}[n] || (n>=20 && n%5===0 ? 100 : 0));
export const levelForScore = score => Math.max(0,LEVELS.findLastIndex(level=>score>=level.score));
export const difficulty = level => LEVELS[Math.max(0,Math.min(4,level))];
export function stageProgress(score,level=levelForScore(score),target=R.journeyTarget){
  const start=difficulty(level).score,end=LEVELS[level+1]?.score??target;
  return Math.max(0,Math.min(1,(score-start)/(end-start)));
}
export function difficultyForScore(score,level=levelForScore(score)){
  const base=difficulty(level),next=LEVELS[level+1];
  const progress=stageProgress(score,level);
  // Reach most of the next tier gradually; retain a small step-up at the transition.
  const blend=progress*.85;
  return {...base,progress,
    speed:base.speed+(next?next.speed-base.speed:base.speed*.22)*blend,
    interval:base.interval+(next?next.interval-base.interval:-base.interval*.2)*blend,
    minFall:base.minFall+((next?.minFall??base.minFall)-base.minFall)*blend,
    maxFall:base.maxFall+((next?.maxFall??base.maxFall+.15)-base.maxFall)*blend,
    hazardChance:Math.min(.92,.4+level*.12+progress*.1),
  };
}
export const characterBasketY = id => R.basketY-(id==='mujin'?10:0);
export function journeyProgress(score,target=R.journeyTarget) {
  const level=levelForScore(score);
  const progress=(level+stageProgress(score,level,target))/LEVELS.length;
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
