import {COMPANY_CLUSTERS} from './company-clusters.js';
import {difficulty,FUTURE_YEAR_POINTS} from './config.js';

// Round-robin companies so each year's ideas cover different businesses.
const ordered=[];
for(let row=0;ordered.length<100;row++){
  for(const company of COMPANY_CLUSTERS){
    const index=company.indices[row];
    if(index!==undefined)ordered.push(index);
  }
}
const sizes=[9,9,9,9,9,9,12,12,11,11];
let offset=0;
export const YEAR_KEYWORDS=sizes.map(size=>{
  const indices=ordered.slice(offset,offset+size);offset+=size;return indices;
});
export function availableKeywords(level){
  return YEAR_KEYWORDS.slice(0,Math.max(1,Math.min(10,Math.floor(level)+1))).flat();
}
export const completedTarget=level=>YEAR_KEYWORDS.slice(0,Math.min(10,level+1)).reduce((sum,indices)=>sum+indices.length,0);
export function levelForKeywords(count,extraScore=0){
  if(count>=100)return 10+Math.floor(Math.max(0,extraScore)/FUTURE_YEAR_POINTS);
  return YEAR_KEYWORDS.findIndex((_,level)=>count<completedTarget(level));
}
export function yearProgress(game){
  const start=game.level?completedTarget(game.level-1):0;
  if(game.level>=10)return Math.min(1,Math.max(0,(game.peak-(game.allKeywordsScore??game.peak))%FUTURE_YEAR_POINTS/FUTURE_YEAR_POINTS));
  return Math.min(1,Math.max(0,(game.completedKeywords.length-start)/(completedTarget(game.level)-start)));
}
// Collection pressure is independent of year, score, and puzzle bonuses.
export function yearDifficulty(game){
  const count=Math.max(0,game.ideaCaught??0),base=difficulty(0);
  const route=count/120;
  return {...base,collectionCount:count,patternLevel:Math.floor(route),progress:route%1,
    speed:Math.min(3,base.speed*(1+.03*count/20)),
    interval:Math.max(.9,base.interval-.0003*count),
    maxFall:Math.min(1.34,base.maxFall+.00015*count),
    hazardChance:Math.min(.5,base.hazardChance+.00015*count)};
}
