import {R} from './config.js';

export function canvasMetrics(width,height,pixelRatio=1){
  const ratio=Math.min(pixelRatio||1,2,Math.sqrt(1800000/(width*height)));
  const pixelsWide=Math.max(1,Math.round(width*ratio)),pixelsHigh=Math.max(1,Math.round(height*ratio));
  return {width:pixelsWide,height:pixelsHigh,spriteAspect:(height/R.height)/(width/R.width)};
}

// Keep world units square. Short screens crop spare sky/ground instead of
// squeezing the whole 667-unit scene into the space above the control pad.
export function playfieldCamera(width,height,controlInset=0){
  const scale=width/R.width,visibleHeight=Math.max(1,height-controlInset)/scale;
  const top=Math.max(0,R.footY+35-visibleHeight);
  return {scale,top,visibleHeight};
}
