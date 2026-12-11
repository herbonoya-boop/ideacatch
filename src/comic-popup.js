// Compact canvas-native comic balloon; no additional image loading per catch.
export function drawComicPopup(c,p,reducedMotion=false){
  const rainbow=p.rainbow,ink=rainbow?'#663878':'#723c24';
  const fill=rainbow?'#f5c8ff':p.fever?'#ffc6b3':'#ffe58a';
  c.save();
  if(!reducedMotion)c.rotate((p.combo%2?-.06:.06)*Math.max(0,1-p.age*1.5));
  const shape=()=>{
    c.beginPath();
    for(let i=0;i<28;i++){
      const angle=i*Math.PI/14,spike=i%2? .76:1;
      const x=Math.cos(angle)*52*spike,y=Math.sin(angle)*33*spike-3;
      if(i)c.lineTo(x,y);else c.moveTo(x,y);
    }c.closePath();
  };
  // Offset ink shadow, white sticker edge, then the colored explosion.
  c.save();c.translate(1,3);shape();c.fillStyle=ink;c.fill();c.restore();
  shape();c.strokeStyle='#fffdf5';c.lineWidth=7;c.lineJoin='round';c.stroke();
  c.fillStyle=fill;c.fill();c.strokeStyle=ink;c.lineWidth=1.8;c.stroke();
  if(!reducedMotion && p.age<.2){
    c.strokeStyle=rainbow?'#d888ef':'#efae42';c.lineWidth=2;
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3+.3,r=1+p.age*2;
      c.beginPath();c.moveTo(Math.cos(angle)*57*r,Math.sin(angle)*37*r-3);
      c.lineTo(Math.cos(angle)*62*r,Math.sin(angle)*42*r-3);c.stroke();
    }
  }
  c.shadowBlur=0;c.shadowOffsetY=0;c.textAlign='center';
  c.font=`400 ${p.text.length>4?25:30}px "KERIS KEDU"`;
  c.strokeStyle='#fffef8';c.lineWidth=3;c.strokeText(p.text,0,1);c.fillStyle=ink;c.fillText(p.text,0,1);
  if(p.detail){c.font='400 10px "KERIS KEDU"';c.fillText(p.detail,0,16);}
  c.restore();
}
