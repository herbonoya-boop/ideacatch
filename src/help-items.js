export function paintHelpItems(root,renderer){
  const items={yellow:{type:'bulb',bulbColor:'yellow',letter:'가'},rainbow:{type:'bulb',bulbColor:'rainbow',rainbow:true},red:{type:'bulb',bulbColor:'red'},blue:{type:'bulb',bulbColor:'blue'},flower:{type:'petal'},fullFlower:{type:'fullPetal'},crate:{type:'crate'},trash:{type:'trash'},poop:{type:'poop'}};
  for(const canvas of root.querySelectorAll('canvas[data-help-item]')){
    const item=items[canvas.dataset.helpItem];if(!item)continue;
    canvas.width=128;canvas.height=128;
    const original=renderer.ctx,ctx=canvas.getContext('2d');
    try{renderer.ctx=ctx;ctx.translate(64,64);ctx.scale(2,2);renderer.item({...item,x:0,y:0,id:0,rotation:0},0);}finally{renderer.ctx=original;}
  }
}
