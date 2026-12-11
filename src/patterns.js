import {R} from './config.js';
const ROUTES=[
  {name:'zigzag',lanes:[0,1,2,3,4,3,2,1]},
  {name:'return',lanes:[1,2,3,2,1,0,1,2]},
  {name:'wide',lanes:[0,2,4,3,1,0,2,4]},
  {name:'jump-gap',lanes:[1,1,2,2,3,3,2,2]},
];
export function createPattern(level,rng,progress=0){
  const advancedChance=Math.min(.65,Math.max(0,(level-1+progress)/4));
  const advanced=level>=1 && rng()<advancedChance;
  const choices=advanced?ROUTES.slice(2):ROUTES.slice(0,2);
  const route=choices[Math.floor(rng()*choices.length)];
  const mirror=rng()<.5;
  return {name:route.name,lanes:route.lanes.map(lane=>mirror?4-lane:lane),step:0};
}
export function landingGap(distance){return Math.max(.3,.26+distance/R.speed)/R.spawnBoost;}
