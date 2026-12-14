import {R} from './config.js';
const ROUTES=[
  {name:'zigzag',lanes:[0,1,2,3,4,3,2,1]},
  {name:'return',lanes:[1,2,3,2,1,0,1,2]},
  {name:'echo',lanes:[1,2,1,2,3,2,3,2],beats:[1,.8,1.2,1,.8,1.2,1,1]},
  {name:'stair',lanes:[0,1,2,3,4,4,3,2],beats:[1,1,1,1,1.4,.8,.8,1]},
  {name:'syncopation',lanes:[1,1,2,3,3,2,1,2],beats:[.8,1.2,.8,1.2,.8,1.2,1,1]},
  {name:'wide',lanes:[0,2,4,3,1,0,2,4]},
  {name:'jump-gap',lanes:[1,1,2,2,3,3,2,2]},
];
export function createPattern(level,rng,progress=0){
  const advancedChance=Math.min(.45,Math.max(0,(level-1+progress)/6));
  const advanced=level>=1 && rng()<advancedChance;
  const choices=advanced?ROUTES.slice(-2):ROUTES.slice(0,-2);
  const route=choices[Math.floor(rng()*choices.length)];
  const mirror=rng()<.5;
  return {name:route.name,lanes:route.lanes.map(lane=>mirror?4-lane:lane),beats:route.beats?[...route.beats]:Array(8).fill(1),step:0};
}
export function landingGap(distance){return Math.max(.3,.26+distance/R.speed)/R.spawnBoost;}
