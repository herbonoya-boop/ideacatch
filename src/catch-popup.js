// The supplied Gunhami Talks lettering carries the effect without a balloon.
export function drawCatchPopup(c,p,reducedMotion=false){
  const fill=p.rainbow?'#efb9ff':p.fever?'#ffac86':'#ffe279';
  c.save();
  if(!reducedMotion)c.rotate((p.combo%2?-.045:.045)*Math.max(0,1-p.age*1.5));
  c.textAlign='center';c.lineJoin='round';
  c.font=`400 ${p.special?25:p.text.length>4?31:38}px "Gunhami Talks"`;
  c.shadowBlur=0;c.shadowOffsetY=0;
  c.strokeStyle='#603950';c.lineWidth=6;c.strokeText(p.text,1,4);
  c.strokeStyle='#fffdf8';c.lineWidth=4;c.strokeText(p.text,0,0);
  c.fillStyle=fill;c.fillText(p.text,0,0);
  if(p.detail){
    c.font='400 11px "Gunhami Talks"';c.lineWidth=3;
    c.strokeText(p.detail,0,19);c.fillStyle='#633d52';c.fillText(p.detail,0,19);
  }
  c.restore();
}
