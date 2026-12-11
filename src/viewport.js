import {R} from './config.js';

export function canvasMetrics(width,height,pixelRatio=1){
  const ratio=Math.min(pixelRatio||1,2,Math.sqrt(1800000/(width*height)));
  const pixelsWide=Math.max(1,Math.round(width*ratio)),pixelsHigh=Math.max(1,Math.round(height*ratio));
  return {width:pixelsWide,height:pixelsHigh,spriteAspect:(height/R.height)/(width/R.width)};
}
