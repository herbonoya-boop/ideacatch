// Sustained slow frames lower decoration cost, never simulation or input cadence.
export class RenderBudget {
  constructor(coarse=false){this.scale=coarse?.75:1;this.slow=0;}
  sample(dt){
    if(!Number.isFinite(dt) || dt<=0 || dt>.1)return false;
    if(dt>1/45)this.slow+=dt;else this.slow=Math.max(0,this.slow-dt*.5);
    if(this.scale>.5 && this.slow>=1.2){this.scale=.5;return true;}
    return false;
  }
}
