import {R} from './config.js';
const wrap=(n,max)=>(n%max+max)%max;
export function weatherParticles(kind,time){
  const count=kind==='snow'?32:kind==='pollen'?24:0;
  return Array.from({length:count},(_,index)=>({
    x:wrap(index*73+Math.sin(time*.75+index)*42+time*(index%2?8:-8),R.width),
    y:wrap(index*53+time*(kind==='snow'?9+index%4*2:5+index%3),R.height),
    radius:.7+(index%4)*.3,alpha:(kind==='snow'?.22:.18)+(index%3)*.065,
    angle:Math.sin(time*.6+index),color:kind==='snow'?'#fff':index%2?'#f8d8a4':'#f3bfd0',
  }));
}
