import {R} from './config.js';
const wrap=(n,max)=>(n%max+max)%max;
export function weatherParticles(kind,time){
  const count=kind==='snow'?64:kind==='pollen'?46:kind==='rain'?44:kind==='sun'?12:0;
  return Array.from({length:count},(_,index)=>({
    x:wrap(index*73+Math.sin(time*(kind==='snow'?1.1:.75)+index)*(kind==='snow'?65:52)+time*(index%2?18:-18),R.width),
    y:wrap(index*53+time*(kind==='rain'?210+index%4*25:kind==='snow'?18+index%4*3:8+index%3),R.height),
    radius:(kind==='snow'?1.1:kind==='pollen'?1.2:.9)+(index%4)*.4,alpha:(kind==='snow'?.43:kind==='rain'?.28:.36)+(index%3)*.06,
    angle:Math.sin(time*.6+index),color:kind==='snow'?'#fff':kind==='rain'?'#bfe8ff':index%2?'#ffe1a4':'#f9aaca',
  }));
}
