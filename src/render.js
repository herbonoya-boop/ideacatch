import { R, LANES, characterBasketY, playerGeometry, difficulty, jumpOffset } from './config.js';
import { KEYWORDS } from './keywords.js';
import {eraForLevel,backgroundForLevel} from './eras.js';
import {weatherParticles} from './weather.js';
import {drawCatchPopup} from './catch-popup.js';
import {canvasMetrics,playfieldCamera} from './viewport.js';
import {RenderBudget} from './render-budget.js';

// Character and basket are separate layers. The basket is always painted last.
const POSES = {
  idle: { width: 102, footY: .95 },
  left: { width: 102, footY: .95 },
  right: { width: 102, footY: .95 },
};
const BASKET = { width: 68, openingX: .5, openingY: .28 };
export const STAGE_THEMES=[
  {lane:'#c9a870',floor:'#e3c9a1',rain:'#ffe9bc'},
  {lane:'#55b79e',floor:'#83bca9',rain:'#c2ffe9'},
  {lane:'#4aaec4',floor:'#669fae',rain:'#c4f7ff'},
  {lane:'#9b8cde',floor:'#8d82b8',rain:'#e4d5ff'},
  {lane:'#e280b3',floor:'#656caf',rain:'#cddcff'},
];
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = async () => {
      const sprite=url.includes('/character/') && !url.includes('title');
      if(sprite && typeof createImageBitmap==='function' && Math.max(image.width,image.height)>512){
        const scale=512/Math.max(image.width,image.height);
        try{resolve(await createImageBitmap(image,{resizeWidth:Math.round(image.width*scale),resizeHeight:Math.round(image.height*scale),resizeQuality:'high'}));return;}catch{}
      }
      resolve(image);
    };
    image.onerror = () => reject(new Error(`이미지를 불러오지 못했습니다: ${url}`));
    image.src = url;
  });
}
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderBudget=new RenderBudget(typeof matchMedia==='function' && matchMedia('(pointer:coarse)').matches);this.effectScale=this.renderBudget.scale;this.backgroundCache=new Map();this.itemCache=new Map();
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.confetti = [];
    this.feedbackFlash=null;
    this.reducedMotion=typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.catches = [];
    this.assets = null;
    this.selected = 'mugung';
    this.visualBlend = 0;
    this.lastStage = 0;
    this.stagePulse = 0;
    this.ready = Promise.all([
      loadImage('/assets/character/mugung-body-idle-v15.png'),
      loadImage('/assets/character/mugung-mujin-title-v2.png'),
      loadImage('/assets/background/2026-pink-sunset-v1.png'),
      loadImage('/assets/character/mugung-body-left-v15.png'),
      loadImage('/assets/character/mugung-body-right-v15.png'),
      loadImage('/assets/basket-front-v7.png'),
      loadImage('/assets/character/mujin-body-idle-v8.png'),
      loadImage('/assets/character/mujin-body-left-v8.png'),
      loadImage('/assets/character/mujin-body-right-v8.png'),
      loadImage('/assets/select-mugung-v14.png'),
      loadImage('/assets/select-mujin-v14.png'),
      loadImage('/assets/character/mugung-headfirst-v16.png'),
      loadImage('/assets/character/mujin-headfirst-v16.png'),
      loadImage('/assets/flower-sprite.png'),
      loadImage('/assets/trash-sprite.png'),
      loadImage('/assets/background/depth/27_background.png'),
      loadImage('/assets/background/depth/28_background.png'),
      loadImage('/assets/background/depth/29_background.png'),
      loadImage('/assets/background/depth/30_background.png'),
      loadImage('/assets/background/depth/31_background.png'),
      loadImage('/assets/background/depth/32_background.png'),
      loadImage('/assets/background/depth/35_background.png'),
      loadImage('/assets/character/mugung-roll-v1.png'),
      loadImage('/assets/character/mujin-roll-v1.png'),
      loadImage('/assets/character/mugung-seated-cry-v1.png'),
      loadImage('/assets/character/mujin-seated-cry-v1.png'),
    ]).then(([mugung, title, stage, left, right, basket, mujin, mujinLeft, mujinRight, selectMugung, selectMujin, headMugung, headMujin,flower,trash,year2027,year2028,year2029,year2030,year2031,year2032,year2035,rollMugung,rollMujin]) => { this.assets = { mugung, title, stage, left, right, basket, mujin, mujinLeft, mujinRight, selectMugung, selectMujin, headMugung, headMujin,flower,trash,year2027,year2028,year2029,year2030,year2031,year2032,year2035,rollMugung,rollMujin }; });
    this.resize();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
  }
  resize() {
    this.cameraMode=null;
    const metrics=canvasMetrics(this.canvas.clientWidth||R.width,this.canvas.clientHeight||R.height,Math.min(devicePixelRatio||1,this.effectScale<=.5?1.25:this.effectScale<1?1.5:2));
    this.canvas.width=metrics.width;this.canvas.height=metrics.height;this.spriteAspect=metrics.spriteAspect;
    this.ctx.setTransform(this.canvas.width / R.width, 0, 0, this.canvas.height / R.height, 0, 0);
    this.ctx.imageSmoothingEnabled=true;
    this.ctx.imageSmoothingQuality='high';
  }
  ellipse(x, y, rx, ry, color) {
    const c = this.ctx;
    c.fillStyle = color;
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
  }
  rect(x, y, w, h, r, color) {
    const c = this.ctx;
    c.fillStyle = color;
    c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
  }
  cover(image, zoom = 1) {
    if(!image)return;
    const cache=this.backgroundCache;
    if(cache && zoom===1){
      const width=this.canvas.width,height=this.canvas.height;
      let entry=cache.get(image);
      if(!entry || entry.width!==width || entry.height!==height){
        const surface=document.createElement('canvas');surface.width=width;surface.height=height;
        const ctx=surface.getContext('2d'),scale=Math.max(R.width/image.width,R.height/image.height);
        ctx.drawImage(image,(R.width-image.width*scale)/2*width/R.width,(R.height-image.height*scale)/2*height/R.height,image.width*scale*width/R.width,image.height*scale*height/R.height);
        entry={surface,width,height};cache.set(image,entry);
        while(cache.size>2)cache.delete(cache.keys().next().value);
      }
      this.ctx.drawImage(entry.surface,0,0,R.width,R.height);
      if(this.worldBottom>R.height){
        // Continue the exact ground edge behind the controls without stretching
        // the building, mascot, or interactive playfield.
        this.ctx.drawImage(entry.surface,0,entry.height-1,entry.width,1,0,R.height,R.width,this.worldBottom-R.height);
      }
      return;
    }
    const scale = Math.max(R.width/image.width,R.height/image.height)*zoom;
    this.ctx.drawImage(image,(R.width-image.width*scale)/2,(R.height-image.height*scale)/2,image.width*scale,image.height*scale);
  }
  background(mode, game, dt, time) {
    const c = this.ctx;
    c.fillStyle = '#c5ebe7'; c.fillRect(0, 0, R.width, R.height);
    if (!this.assets) return;
    if (mode === 'intro') {
      this.selection();
    } else if (mode === 'result') {
      // Keep the pair above the button area without changing their proportions.
      const image = this.assets.title;
      const height = R.width * image.height / image.width;
      c.fillStyle = '#eed4c1'; c.fillRect(0, 0, R.width, R.height);
      c.drawImage(image, 0, 0, R.width, height);
      const fade = c.createLinearGradient(0, height - 18, 0, height + 45);
      fade.addColorStop(0, '#eed4c100'); fade.addColorStop(1, '#eed4c1');
      c.fillStyle = fade; c.fillRect(0, height - 18, R.width, R.height - height + 18);
    } else {
      const level = game.level;
      if (level !== this.lastStage) {
        this.yearDropAge=0;
        const from=backgroundForLevel(this.lastStage),to=backgroundForLevel(level);
        this.yearTransition=from!==to && !this.reducedMotion?{from,to,age:0}:null;
        this.lastStage = level; this.stagePulse = 1;
      }
      this.stagePulse = Math.max(0,this.stagePulse-dt);
      this.yearDropAge=Math.min(.65,(this.yearDropAge??.65)+dt);
      // Perspective comes from the retouched composition, not defocusing.
      c.save();c.filter='none';
      if(this.yearTransition){
        const transition=this.yearTransition;transition.age+=dt;
        const progress=Math.min(1,transition.age/.85),eased=1-(1-progress)**3;
        c.save();c.beginPath();c.rect(0,0,R.width,R.height);c.clip();
        c.save();c.translate(0,-eased*R.height);this.cover(this.assets[transition.from],1);c.restore();
        c.save();c.translate(0,(1-eased)*R.height);this.cover(this.assets[transition.to],1);c.restore();
        c.restore();if(progress===1)this.yearTransition=null;
      }else this.cover(this.assets[backgroundForLevel(level)],1);
      c.restore();
      c.fillStyle=level<4?'rgba(250,248,240,.06)':'rgba(10,20,40,.08)';c.fillRect(0,0,R.width,R.height);
      c.save();c.globalAlpha=.55;this.cyberEffects(level,time);c.restore();
      this.weather(eraForLevel(level).weather,time);
      if(this.stagePulse>0){c.save();c.globalAlpha=this.stagePulse*.65;c.strokeStyle=difficulty(level).color;c.lineWidth=5;c.strokeRect(2,2,R.width-4,R.height-4);c.restore();}
    }
  }
  weather(kind,time){
    if(this.reducedMotion || kind==='none')return;
    const c=this.ctx;c.save();
    if(kind==='sun'){
      c.save();c.translate(R.width-30,-30);c.rotate(Math.sin(time*.2)*.08);
      for(let i=0;i<5;i++){
        const glow=c.createLinearGradient(0,0,-200+i*55,450);
        glow.addColorStop(0,'#fff4b633');glow.addColorStop(1,'#fff4b600');
        c.fillStyle=glow;c.beginPath();c.moveTo(0,0);c.lineTo(-260+i*60,480);c.lineTo(-215+i*60,480);c.closePath();c.fill();
      }c.restore();
    }
    for(const [index,p] of weatherParticles(kind,time).entries()){
      if(this.effectScale<1 && index%2)continue;
      c.globalAlpha=p.alpha;c.save();c.translate(p.x,p.y);c.rotate(p.angle);
      if(kind==='rain'){
        c.strokeStyle=p.color;c.lineWidth=1.1;c.beginPath();c.moveTo(0,0);c.lineTo(-3,11);c.stroke();
      }else{
        this.ellipse(0,0,p.radius,p.radius*(kind==='snow'?1:.55),p.color);
        if(kind==='snow' && p.radius>2){c.strokeStyle='#fff';c.lineWidth=.7;c.beginPath();c.moveTo(-3,0);c.lineTo(3,0);c.moveTo(0,-3);c.lineTo(0,3);c.stroke();}
      }
      c.restore();
    }c.restore();
  }
  pose(time, dashUntil, direction, sweepUntil = 0) {
    if(time<sweepUntil){
      const image=this.selected==='mujin'?this.assets.headMujin:this.assets.headMugung;
      const width=148,height=width*image.height/image.width,footY=.85;
      return {image,width,height,footY,basketX:.5,basketY:footY-(R.footY-R.basketY)/height,mirror:direction<0,shortLegs:true};
    }
    const key = time < dashUntil && direction ? direction < 0 ? 'left' : 'right' : 'idle';
    const pose = POSES[key];
    const image = this.selected === 'mujin'
      ? key === 'idle' ? this.assets.mujin : key === 'left' ? this.assets.mujinLeft : this.assets.mujinRight
      : key === 'idle' ? this.assets.mugung : this.assets[key];
    // Pin both basket opening and feet to shared gameplay coordinates.
    const height = pose.width * image.height / image.width;
    const basketY = pose.footY - (R.footY - R.basketY) / height;
    return { ...pose, image, height, basketX: .5, basketY };
  }
  basket(x = 0, y = 0, width = BASKET.width) {
    const image = this.assets.basket;
    const height = width * image.height / image.width;
    this.ctx.drawImage(image, x - width * BASKET.openingX, y + characterBasketY(this.selected) - R.basketY - height * BASKET.openingY, width, height);
  }
  drawPose(pose) {
    const {image,width,height}=pose;
    const x=-width*pose.basketX,y=-height*pose.basketY;
    if(pose.bentLegs){
      const split=.85,hipY=y+height*split;
      this.ctx.drawImage(image,0,0,image.width,image.height*split,x,y,width,height*split);
      for(const side of [-1,1]){
        this.ctx.save();this.ctx.translate(side*width*.11,hipY-1);this.ctx.rotate(side*pose.bentLegs);
        this.ctx.drawImage(image,side<0?0:image.width/2,image.height*split,image.width/2,image.height*(1-split),side<0?-width/2+width*.11:-width*.11,0,width/2,height*(1-split)*.82);
        this.ctx.restore();
      }return;
    }
    if(!pose.shortLegs){this.ctx.drawImage(image,x,y,width,height);return;}
    // Only shorten the trailing leg region; face and arms retain their proportions.
    const split=.36,legWidth=width*split*.85,bodyWidth=width*(1-split);
    const left=-(legWidth+bodyWidth)/2;
    this.ctx.drawImage(image,0,0,image.width*split,image.height,left,y,legWidth,height);
    this.ctx.drawImage(image,image.width*split,0,image.width*(1-split),image.height,left+legWidth,y,bodyWidth,height);
  }
  selectionImage() {
    return this.selected === 'mujin' ? this.assets.selectMujin : this.assets.selectMugung;
  }
  selectCharacter(id,animate=true){
    const changed=this.selected!==id;
    this.selected=id;
    if(!animate || this.reducedMotion){this.selectionAnimation?.cancel();this.canvas.style.transform='';this.selectionTransform=null;return;}
    if(!changed)return;
    const current=typeof getComputedStyle==='function'?getComputedStyle(this.canvas).transform:this.selectionTransform;
    const from=current && current!=='none'?current:'translateX(0) scale(1)';
    this.selectionAnimation?.cancel();
    const direction=id==='mujin'?-1:1;
    const target=`translateX(${direction*7}px) scale(1.035)`;
    this.canvas.style.transformOrigin='50% 65%';
    this.canvas.style.transform=target;this.selectionTransform=target;
    this.selectionAnimation=this.canvas.animate([
      {transform:from},
      {transform:target},
    ],{duration:950,easing:'cubic-bezier(.42,0,.3,1)'});
  }
  selection() {
    // Authored selection states keep the inactive mascot softly translucent.
    const c = this.ctx, image = this.selectionImage();
    const height = image.height * R.width / image.width;
    c.fillStyle = '#eed4c1'; c.fillRect(0, 0, R.width, R.height);
    c.drawImage(image, 0, 0, R.width, height);
    // The selected artwork already contains the inactive mascot treatment.
    // A second mismatched full-image overlay softened faces and doubled edges.
    const fade = c.createLinearGradient(0, height - 18, 0, height + 45);
    fade.addColorStop(0, '#eed4c100'); fade.addColorStop(1, '#eed4c1');
    c.fillStyle = fade; c.fillRect(0, height - 18, R.width, R.height - height + 18);
  }
  character(x, health, time, protectedUntil, direction, dashUntil, dashDirection, sweepUntil = 0,jumpStartedAt=-1,jumpUntil=0,rollStartedAt=-1,rollUntil=0,rollDirection=0,jumpDirection=0) {
    if (!this.assets) return;
    const c = this.ctx;
    let pose = this.pose(time, dashUntil, dashDirection, sweepUntil);
    const jumping=time<jumpUntil;
    const diagonalJump=jumping && jumpDirection!==0;
    if(diagonalJump)pose=this.pose(time,time+1,jumpDirection,0);
    const rolling=time<rollUntil;
    const dropping=!this.reducedMotion && (this.yearDropAge??1)<.65;
    if((jumping || dropping) && !diagonalJump && !pose.shortLegs)pose.bentLegs=jumping?.55:.3;
    if(rolling){
      const image=this.selected==='mujin'?this.assets.rollMujin:this.assets.rollMugung;
      const width=106,height=width*image.height/image.width;
      pose={image,width,height,footY:.95,basketX:.5,basketY:.95-(R.footY-R.basketY)/height,mirror:rollDirection<0};
    }
    const geometry=playerGeometry({time,sweepUntil,character:this.selected,dashDirection});
    const { image, width, height } = pose;
    const hit = time < protectedUntil;
    const shake = hit ? Math.sin(time * 55) * 2 : 0;
    this.ellipse(x, R.footY + 1, 19, 3, '#73574325');
    c.save();
    c.translate(x + shake, R.basketY-jumpOffset({time,jumpStartedAt,jumpUntil}));
    if(dropping)c.translate(0,Math.sin(this.yearDropAge/.65*Math.PI)*12);
    // Keep sprite proportions on tall/short screens without catch-time squash.
    c.scale(this.spriteAspect??1,1);
    if(diagonalJump)c.rotate(jumpDirection*.18);
    if(rolling){
      const progress=Math.max(0,Math.min(1,(time-rollStartedAt)/R.rollDuration));
      c.translate(0,30);
      if(!this.reducedMotion)c.rotate(rollDirection*progress*Math.PI*2);
      c.scale(.86,.86);c.translate(0,-30);
    }
    // Move very slightly in the travel direction, keeping basket collision aligned.
    if (time >= dashUntil) c.rotate(Math.max(-.025, Math.min(.025, direction * .0003)));
    if (hit) c.globalAlpha = .72;
    c.save();if(pose.mirror)c.scale(-1,1);
    Renderer.prototype.drawPose.call(this,pose);c.restore();
    if(!rolling)this.basket(geometry.basketOffset,geometry.basketY-characterBasketY(this.selected),geometry.basketWidth);
    c.restore();
    if (health <= 40) {
      this.ellipse(x + 24, R.basketY + 50, 2, 3, '#8ec9e2');
    }
  }
  drawCachedItem(item,time){
    if(!this.itemCache || typeof document==='undefined'){this.item(item,time);return;}
    const key=`${item.type}:${item.bulbColor}:${!!item.rainbow}:${item.letter??''}:${!!item.needed}`;
    let sprite=this.itemCache.get(key);
    if(!sprite){
      sprite=document.createElement('canvas');sprite.width=128;sprite.height=128;
      const original=this.ctx,ctx=sprite.getContext('2d');
      try{this.ctx=ctx;ctx.translate(64,64);ctx.scale(2,2);this.item({...item,x:0,y:0,id:0,rotation:0},0);}finally{this.ctx=original;}
      this.itemCache.set(key,sprite);
      if(this.itemCache.size>96)this.itemCache.delete(this.itemCache.keys().next().value);
    }
    const c=this.ctx;c.save();c.translate(item.x,item.y);c.rotate((item.rotation??0)*.25+Math.sin(time*2+(item.id??0))*.04);
    c.drawImage(sprite,-32,-32,64,64);c.restore();
  }
  item(item,time){
    if(item.type==='bulb'){this.bulb(item,time);return;}
    if(item.type==='petal'){this.petal(item,time);return;}
    if(item.type==='fullPetal'){
      const c=this.ctx;c.save();c.translate(item.x,item.y);c.rotate(Math.sin(time*2)*.1);
      const colors=['#f49bbb','#ffd978','#9dd9b0','#8ecfed','#b9a1e6'];
      for(let n=0;n<5;n++){c.save();c.rotate(n*Math.PI*2/5);c.fillStyle=colors[n];c.strokeStyle='#fffaf1';c.lineWidth=1.2;c.beginPath();c.ellipse(0,-10,8,12,0,0,Math.PI*2);c.fill();c.stroke();c.restore();}
      this.ellipse(0,0,6,6,'#ffd86a');c.fillStyle='#fff';c.font='bold 15px sans-serif';c.textAlign='center';c.fillText('+',0,5);c.restore();return;
    }
    if(item.type==='crate'){
      const c=this.ctx;c.save();c.translate(item.x,item.y);c.rotate(Math.sin(time*2)*.08);
      const face=(points,color)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#92512d';c.lineWidth=.7;c.stroke();};
      face([[0,-25],[24,-11],[0,3],[-24,-11]],'#e8b46e');
      face([[-24,-11],[0,3],[0,30],[-24,16]],'#bd7743');
      face([[0,3],[24,-11],[24,16],[0,30]],'#d99a58');
      face([[0,-19],[17,-10],[0,0],[-17,-10]],'#ff442a');
      face([[-19,-5],[-4,4],[-4,22],[-19,13]],'#bd161c');
      face([[4,4],[19,-5],[19,13],[4,22]],'#e32d18');
      c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='900 20px sans-serif';
      c.save();c.transform(1,.57,0,1,-12,5);c.fillText('?',0,0);c.restore();
      c.save();c.transform(1,-.57,0,1,12,5);c.fillText('?',0,0);c.restore();
      c.save();c.transform(.9,.5,-.9,.5,0,-10);c.fillText('?',0,0);c.restore();
      for(const [x,y] of [[0,-22],[-21,-10],[21,-10],[0,5],[-21,15],[21,15],[0,26]]){this.ellipse(x,y,1.5,1.1,'#505859');}
      c.restore();return;
    }
    if(item.type==='trash' && this.assets?.trash){
      const c=this.ctx;c.save();c.translate(item.x,item.y);c.rotate(Math.sin(time*2+(item.id||0))*.08);
      c.drawImage(this.assets.trash,-20,-23,40,46);c.restore();return;
    }
    const c=this.ctx;c.save();c.translate(item.x,item.y);c.rotate((item.rotation||0)+Math.sin(time*2+(item.id||0))*.06);
    if(item.type==='poop'){
      this.ellipse(0,6,14,8,'#9b7459');this.ellipse(0,-2,10,8,'#ab8262');this.ellipse(1,-9,6,7,'#ba9270');this.ellipse(-4,2,1.5,2,'#f7efd9');this.ellipse(4,2,1.5,2,'#f7efd9');
    }else{
      c.rotate(.2);this.rect(-11,-11,22,24,5,'#d0d8d2');c.strokeStyle='#94a8a2';c.lineWidth=2;c.beginPath();c.moveTo(-7,-7);c.lineTo(3,-3);c.lineTo(-3,4);c.lineTo(7,9);c.stroke();
    }
    c.restore();
  }
  bulb(item,time){
    const c=this.ctx,key=item.rainbow?'rainbow':item.bulbColor||'yellow';
    if(['red','blue'].includes(key)){this.star(item,time,key);return;}
    const colors={yellow:['#fff0a6','#edbc46'],rainbow:['#ffb5c6','#b29bdf']};
    const [light,dark]=colors[key]||colors.yellow;
    c.save();c.translate(item.x,item.y);c.rotate((item.rotation||0)*.35+Math.sin(time*2+(item.id||0))*.045);
    const glass=c.createLinearGradient(-11,-17,12,10);
    if(key==='rainbow'){
      ['#f39bb7','#f3cd72','#99d8b2','#8fc6ed','#b4a1e2'].forEach((color,index)=>glass.addColorStop(index/4,color));
    }else{glass.addColorStop(0,light);glass.addColorStop(1,dark);}
    c.shadowColor=light;c.shadowBlur=this.effectScale<1?0:key==='rainbow'?13:7;
    c.fillStyle=glass;c.strokeStyle='#fff4df';c.lineWidth=1.2;
    c.beginPath();c.moveTo(-5,10);c.bezierCurveTo(-5,6,-13,2,-13,-7);c.bezierCurveTo(-13,-23,13,-23,13,-7);c.bezierCurveTo(13,2,5,6,5,10);c.closePath();c.fill();c.stroke();c.shadowBlur=0;
    c.save();c.globalAlpha=.6;c.strokeStyle='#fff';c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(-8,-7);c.quadraticCurveTo(-8,-13,-3,-14);c.stroke();c.restore();
    this.rect(-5.5,10,11,8,2,'#b7b7b1');
    c.strokeStyle='#e7e7de';c.lineWidth=1;for(const y of [12,15]){c.beginPath();c.moveTo(-4,y);c.lineTo(4,y);c.stroke();}
    this.rect(-3,18,6,2.5,1,'#7e8987');
    if(key==='yellow' && item.letter){
      c.font='400 14px "KERIS KEDU"';c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#fff7cb';c.lineWidth=2.5;c.strokeText(item.letter,0,-4);c.fillStyle='#73552b';c.fillText(item.letter,0,-4);
    }else if(key==='rainbow'){
      c.fillStyle='#fffef2';c.font='12px sans-serif';c.textAlign='center';c.fillText('★',0,1);
    }
    if(item.needed){
      c.save();c.globalAlpha=this.reducedMotion ? .65 : .55+Math.sin(time*5)*.15;c.strokeStyle='#fff4b1';c.lineWidth=1.2;
      c.beginPath();c.moveTo(14,-18);c.lineTo(14,-10);c.moveTo(10,-14);c.lineTo(18,-14);c.stroke();c.restore();
    }
    c.restore();
  }
  star(item,time,key){
    const c=this.ctx,colors={red:['#ffb6a7','#ee365c'],blue:['#b5f2ff','#237bdf']};
    c.save();c.translate(item.x,item.y);c.rotate(Math.sin(time*3+(item.id||0))*.13);
    const fill=c.createLinearGradient(-14,-17,14,17);fill.addColorStop(0,colors[key][0]);fill.addColorStop(1,colors[key][1]);
    c.fillStyle=fill;c.strokeStyle='#fff4ef';c.lineWidth=1.6;c.shadowColor=colors[key][0];c.shadowBlur=this.effectScale<1?0:10;
    c.beginPath();for(let n=0;n<10;n++){const angle=-Math.PI/2+n*Math.PI/5,r=n%2?8:18;const x=Math.cos(angle)*r,y=Math.sin(angle)*r;if(n===0)c.moveTo(x,y);else c.lineTo(x,y);}c.closePath();c.fill();c.stroke();c.shadowBlur=0;
    c.strokeStyle='#fff';c.lineWidth=2;c.lineCap='round';c.beginPath();
    const s=key==='red'?1:-1;c.moveTo(-4,s*3);c.lineTo(0,-s*2);c.lineTo(4,s*3);c.stroke();c.restore();
  }
  petal(item,time){
    const c=this.ctx;c.save();c.translate(item.x+Math.sin(time*2+item.id)*3,item.y);c.rotate(Math.sin(time*2+item.id)*.2);
    if(this.assets?.flower){
      c.shadowColor='#ff9dc5';c.shadowBlur=10;c.drawImage(this.assets.flower,-21,-21,42,42);c.shadowBlur=0;
      this.ellipse(13,13,7,7,'#fff4fa');c.fillStyle='#b85d85';c.font='bold 12px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('+',13,13);c.restore();return;
    }
    c.shadowColor='#ff9dc5';c.shadowBlur=12;c.fillStyle='#ee91b6';c.strokeStyle='#fff0f7';c.lineWidth=1.5;
    c.beginPath();c.moveTo(0,15);c.bezierCurveTo(-6,7,-16,2,-12,-8);c.bezierCurveTo(-8,-18,7,-17,12,-8);c.bezierCurveTo(18,1,5,12,0,15);c.fill();c.stroke();
    c.shadowBlur=0;c.strokeStyle='#ffdbe9';c.beginPath();c.moveTo(0,12);c.lineTo(0,-8);c.stroke();
    c.font='400 13px "KERIS KEDU"';c.fillStyle='#fff';c.textAlign='center';c.fillText('+',0,4);c.restore();
  }

  burst(e) {
    if(e.type==='miss'){
      this.shards??=[];
      for(let n=0;n<10;n++)this.shards.push({x:e.x,y:e.y,age:0,vx:Math.cos(n*Math.PI/5)*(30+n*6),vy:-55-(n%4)*24,spin:n%2?5:-5,rotation:n,color:n%2?'#fff1b5':'#e9b54d'});
      this.shards=this.shards.slice(-100);
    }
    if(e.type==='hit' || e.type==='miss')this.feedbackFlash={age:0,color:'#d57988'};
    if (e.type === 'catch') {
      this.catches.push({ x: e.x, basketX: e.x, y: e.y ?? R.basketY, age: 0,bulbColor:e.bulbColor,rainbow:e.rainbow,keywordIndex:e.keywordIndex });
      if (this.catches.length > (this.effectScale<1?4:8)) this.catches.shift();
    }
    if(e.type==='catch')this.particles=this.particles.filter(p=>!p.catch);
    this.particles.push({
      x:Math.max(75,Math.min(R.width-75,e.basketX??e.x)),y:(e.y??R.basketY)-27,age:0,
      text:e.type==='catch'?`×${e.combo}`:e.type==='miss'?'−10 · 꽃잎 −1':`${e.points>0?'+':''}${e.points}`,
      detail:e.type==='catch'?`점수 ×${(e.comboMultiplier??1)*(e.multiplier??1)} · +${e.points}`:'',
      color:e.type==='catch'?e.rainbow?'#a269d5':'#b97c16':'#c46970',
      catch:e.type==='catch',combo:e.combo,rainbow:e.rainbow,fever:(e.multiplier??1)>1,duration:e.type==='catch'?.48:undefined,
    });
    if (this.particles.length > 30) this.particles.shift();
  }
  dodge(event){
    this.particles.push({x:Math.max(65,Math.min(R.width-65,event.x)),y:event.y,age:0,text:'회피 성공!',color:'#589cb2',catch:false,small:true,duration:.75});
    if(this.particles.length>30)this.particles.shift();
  }
  specialPickup(event){
    this.particles=this.particles.filter(p=>!p.special);
    this.particles.push({x:Math.max(95,Math.min(R.width-95,event.basketX??event.x)),y:(event.y??R.basketY)-77,age:0,
      text:event.rainbow?'RAINBOW!':'SPEED UP!',detail:event.rainbow?'키워드 전체 획득!':`FEVER ×${event.multiplier} · 2초`,
      rainbow:event.rainbow,fever:!event.rainbow,special:true,combo:0,duration:.85});
    if(this.particles.length>30)this.particles.shift();
  }
  magnetFeedback(event){
    const incoming=(event.pickups??[]).map(item=>({item,age:0,targetX:event.x,targetY:event.y}));
    this.magnetPulls=this.reducedMotion?[]:[...(this.magnetPulls??[]),...incoming].slice(-40);
    if(!event.continuation)this.inventoryFeedback(event,'자석 가동! 전구 흡입!');
  }
  drawMagnetPulls(dt){
    if(!this.magnetPulls?.length)return;
    for(const pull of this.magnetPulls){
      pull.age+=dt;const t=Math.min(1,pull.age/R.magnetDuration),ease=t*t;
      const x=pull.item.x+(pull.targetX-pull.item.x)*ease,y=pull.item.y+(pull.targetY-pull.item.y)*ease;
      const c=this.ctx;c.save();c.globalAlpha=1-t*.55;
      Renderer.prototype.drawCachedItem.call(this,{...pull.item,x,y},0);c.restore();
    }
    this.magnetPulls=this.magnetPulls.filter(p=>p.age<R.magnetDuration);
  }
  inventoryFeedback(event,text){
    this.particles.push({x:Math.max(85,Math.min(R.width-85,event.x)),y:(event.y??R.basketY)-45,age:0,text,color:'#9976b1',small:true,duration:.9});
    this.particles=this.particles.slice(-30);
  }
  fullHeal(event){
    this.particles=this.particles.filter(p=>!p.special);
    this.particles.push({x:Math.max(95,Math.min(R.width-95,event.x)),y:event.y-77,age:0,text:'LIFE FULL!',detail:event.restored?`무궁화 +${event.restored} · 전부 회복!`:'라이프가 가득해요!',rainbow:true,special:true,combo:0,duration:1});
  }
  feedback(kind){this.feedbackFlash={age:0,color:kind==='heal'?'#df9fbd':'#91c2d4'};}
  celebrateKeyword(index,multiplier=1){
    if(this.reducedMotion)return;
    const colors=['#f0a2bd','#ffe188','#91d8bf','#88c9e9','#bfa7ec'];
    const count=(12+Math.min(this.lastStage,8)*2)*Math.min(2,Math.max(1,multiplier));
    for(let n=0;n<count;n++){
      const angle=-Math.PI+(n/count)*Math.PI,speed=35+(n%5)*9;
      this.confetti.push({x:R.width/2,y:180,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,age:0,color:colors[(n+index)%colors.length],rotation:n*.7,spin:n%2?4:-4});
    }
    this.confetti=this.confetti.slice(this.effectScale<1?-72:-140);
  }
  drawConfetti(dt){
    const c=this.ctx;
    c.save();c.beginPath();c.rect(0,110,R.width,130);c.clip();
    for(const piece of this.confetti){
      piece.age+=dt;piece.vy+=240*dt;piece.x+=piece.vx*dt;piece.y+=piece.vy*dt;piece.rotation+=piece.spin*dt;
      c.save();c.globalAlpha=Math.max(0,Math.min(.7,(.9-piece.age)*3));c.translate(piece.x,piece.y);c.rotate(piece.rotation);c.fillStyle=piece.color;c.fillRect(-2,-1,4,2+Math.abs(Math.sin(piece.rotation))*2);c.restore();
    }
    c.restore();this.confetti=this.confetti.filter(piece=>piece.age<.9);
  }
  draw(game, mode, time, dt, remainder=0) {
    if(this.renderBudget?.sample(dt)){
      this.effectScale=this.renderBudget.scale;this.itemCache?.clear();this.resize();
    }
    if(mode==='playing' || mode==='countdown'){
      if(this.cameraMode!==mode){
        const bounds=this.canvas?.getBoundingClientRect?.(),pad=this.canvas?.parentElement?.querySelector('.lane-controls')?.getBoundingClientRect();
        this.controlInset=bounds && pad?.height?Math.max(0,bounds.bottom-pad.top+4)*this.canvas.height/bounds.height:0;
        this.cameraMode=mode;
      }
      const camera=playfieldCamera(this.canvas?.width??R.width,this.canvas?.height??R.height,this.controlInset??0);
      this.worldBottom=camera.top+(this.canvas?.height??R.height)/camera.scale;
      this.ctx.setTransform?.(camera.scale,0,0,camera.scale,0,-camera.top*camera.scale);
      this.spriteAspect=1;
    }else if(this.canvas){
      this.cameraMode=mode;this.worldBottom=R.height;
      this.ctx.setTransform?.(this.canvas.width/R.width,0,0,this.canvas.height/R.height,0,0);
      this.spriteAspect=(this.canvas.height/R.height)/(this.canvas.width/R.width);
    }
    this.background(mode,game,dt,time);
    if (mode === 'playing' || mode === 'countdown') {
      this.lanes(game);
      this.redDisco(game,time);
      this.stageRush(game,time);
      this.groundSweep(game);
      Renderer.prototype.movementDust.call(this,game,dt);
      // Draw the mascot first so bulbs descend visibly into the basket opening.
      if (game.time < game.dashUntil && this.assets) {
        const c = this.ctx;
        const pose = this.pose(game.time, game.dashUntil, game.dashDirection,game.sweepUntil);
        const geometry=playerGeometry({...game,character:this.selected});
        const { image, width, height } = pose;
        const direction = game.dashDirection;
        const fade = Math.min(1, (game.dashUntil - game.time) / .12);
        for (const [offset, opacity] of [[40, .12], [22, .28]]) {
          c.save(); c.globalAlpha = opacity * fade;
          const trailX=game.x-direction*offset;
          c.save();c.translate(trailX,R.basketY);c.scale(this.spriteAspect??1,1);if(pose.mirror)c.scale(-1,1);
          this.drawPose(pose);c.restore();
          this.basket(trailX+geometry.basketOffset,R.basketY+geometry.basketY-characterBasketY(this.selected),geometry.basketWidth);
          c.restore();
        }
        c.save(); c.globalAlpha = fade;
        c.font = '400 17px "KERIS KEDU"'; c.textAlign = 'center';
        c.strokeStyle = '#fff'; c.lineWidth = 4; c.fillStyle = '#d77f9f';
        const label = game.time < game.sweepUntil ? 'GROUND SLIDE!' : 'SLIDE!';
        c.strokeText(label, game.x, R.basketY - 22);
        c.fillText(label, game.x, R.basketY - 22);
        c.restore();
      }
      this.character(game.x, game.health, game.time, game.protectedUntil, game.target - game.x, game.dashUntil, game.dashDirection, game.sweepUntil,game.jumpStartedAt,game.jumpUntil,game.rollStartedAt,game.rollUntil,game.rollDirection,game.jumpDirection);
      for (const item of game.items) {
        if(item.y < -80 || item.y > R.height+80)continue;
        const visualItem={...item,y:item.y+item.speed*game.fallMultiplier()*Math.max(0,Math.min(R.step,remainder))};
        this.itemTrail(visualItem,game);
        const needed=item.type==='bulb' && item.bulbColor==='yellow' && game.keywordCounts[item.keywordIndex]?.[item.letterIndex]===0;
        Renderer.prototype.drawCachedItem.call(this,{...visualItem,needed}, time);
      }
    }
    Renderer.prototype.drawMagnetPulls.call(this,dt);
    this.catchEffects(dt);
    this.drawShards(dt);
    this.drawConfetti(dt);
    const c = this.ctx;
    if(this.feedbackFlash){
      this.feedbackFlash.age+=dt;
      if(!this.reducedMotion){c.save();c.globalAlpha=Math.max(0,.5*(1-this.feedbackFlash.age/.25));c.strokeStyle=this.feedbackFlash.color;c.lineWidth=4;c.strokeRect(3,3,R.width-6,R.height-6);c.restore();}
      if(this.feedbackFlash.age>=.25)this.feedbackFlash=null;
    }
    for (const p of this.particles) {
      p.age += dt;
      c.save();
      c.globalAlpha = Math.min(1, Math.max(0, ((p.duration??1) - p.age) / .35));
      c.translate(p.x, p.y - p.age * (p.small?32:62));
      const pop = this.reducedMotion || p.small?1:p.catch?p.age<.12?.65+Math.sin(p.age/.12*Math.PI/2)*.45:1.1-Math.min(.1,(p.age-.12)*.8):p.age < .18 ? .7 + Math.sin(p.age / .18 * Math.PI / 2) * .6 : 1.3 - Math.min(.3, (p.age - .18) * 2);
      c.scale(pop, pop);
      if(p.catch || p.special){drawCatchPopup(c,p,this.reducedMotion);c.restore();continue;}
      c.fillStyle = p.color; c.textAlign = 'center'; c.font = `400 ${p.small?16:p.catch ? 30 : 22}px "KERIS KEDU"`;
      c.strokeStyle = '#ffffff'; c.lineWidth = p.small?3:5;
      c.shadowColor = '#c38b3538'; c.shadowBlur = 8; c.shadowOffsetY = 3;
      c.strokeText(p.text, 0, 0); c.fillText(p.text, 0, 0);
      if(p.detail){c.font='400 11px "KERIS KEDU"';c.lineWidth=3;c.shadowBlur=0;c.strokeText(p.detail,0,17);c.fillText(p.detail,0,17);}
      c.restore();
    }
    c.globalAlpha = 1;
    this.particles = this.particles.filter(p => p.age < (p.duration??1));
  }
  drawShards(dt){
    const c=this.ctx;
    for(const p of this.shards??[]){p.age+=dt;p.vy+=260*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rotation+=p.spin*dt;
      c.save();c.globalAlpha=Math.max(0,1-p.age/.55);c.translate(p.x,p.y);c.rotate(p.rotation);c.fillStyle=p.color;c.beginPath();c.moveTo(-4,3);c.lineTo(0,-5);c.lineTo(4,2);c.closePath();c.fill();c.restore();}
    this.shards=(this.shards??[]).filter(p=>p.age<.55);
  }
  stageRush(game,time){
    if(game.level<3 || game.level>=6 || this.reducedMotion)return;
    const c=this.ctx;c.save();
    // Keep the catch lanes readable: moving club lights stay at the edges.
    for(let n=0;n<4;n++){const x=n%2?R.width:0,y=210+Math.sin(time*.9+n)*95;
      const glow=c.createRadialGradient(x,y,0,x,y,170);const color=n%2?'#9c85ff':'#ff8dc8';glow.addColorStop(0,color+'25');glow.addColorStop(1,color+'00');c.fillStyle=glow;c.fillRect(0,100,R.width,R.height-100);}
    c.strokeStyle='#e1e5ff';c.lineWidth=1.2;
    for(let n=0;n<18+(game.level-3)*10;n++){const x=n%2?R.width-7-(n*17)%36:7+(n*17)%36,y=140+(time*(430+game.level*65)+n*49)%390;c.globalAlpha=.13+(n%3)*.04;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+24+game.level*5);c.stroke();}c.restore();
  }
  redDisco(game,time){
    if(game.scoreMultiplier()===1)return;
    const c=this.ctx;
    c.save();
    if(this.reducedMotion){c.strokeStyle='#ed96bf70';c.lineWidth=3;c.strokeRect(2,2,R.width-4,R.height-4);c.restore();return;}
    // Slow, low-opacity neon lighting; no full-screen flashes or strobing.
    const pulse=.65+Math.sin(time*Math.PI*1.6)*.15;
    for(const [x,color] of [[0,'#ef79bd'],[R.width,'#7dbfe7']]){
      const glow=c.createRadialGradient(x,330,0,x,330,260);
      glow.addColorStop(0,`${color}38`);glow.addColorStop(.5,`${color}16`);glow.addColorStop(1,`${color}00`);
      c.globalAlpha=pulse;c.fillStyle=glow;c.fillRect(0,140,R.width,R.height-140);
    }
    for(let n=0;n<8;n++){
      const x=n%2?R.width-14-(n%3)*7:14+(n%3)*7,y=250+(n*53)%300;
      c.globalAlpha=.35+Math.sin(time*4+n)*.18;c.strokeStyle=n%2?'#b4e5ff':'#ffd5e6';c.lineWidth=1.2;
      const size=2+Math.sin(time*3+n)*.8;c.beginPath();c.moveTo(x-size,y);c.lineTo(x+size,y);c.moveTo(x,y-size);c.lineTo(x,y+size);c.stroke();
    }
    c.globalAlpha=pulse*.7;c.strokeStyle='#ef8fbd';c.lineWidth=2;c.strokeRect(2,2,R.width-4,R.height-4);c.restore();
  }
  lanes(game) {
    const c = this.ctx;
    const theme=STAGE_THEMES[Math.min(4,game.level)];
    const floor=c.createLinearGradient(0,470,0,R.height);
    floor.addColorStop(0,'#ffffff00');floor.addColorStop(1,`${theme.floor}9c`);
    c.fillStyle=floor;c.fillRect(0,470,R.width,R.height-470);
    for (const [index, x] of LANES.entries()) {
      c.save();
      const active = index === game.lane;
      const left=index===0?0:(LANES[index-1]+x)/2;
      const right=index===LANES.length-1?R.width:(x+LANES[index+1])/2;
      const veil=c.createLinearGradient(0,0,0,R.height);
      veil.addColorStop(0,`${theme.lane}${active?'18':'06'}`);
      veil.addColorStop(.65,`${theme.lane}${active?'26':'0b'}`);
      veil.addColorStop(1,`${theme.lane}${active?'34':'10'}`);
      c.fillStyle=veil;c.fillRect(left,0,right-left,R.height);
      c.setLineDash([3, 9]);
      c.strokeStyle = active ? `${theme.lane}85` : `${theme.lane}38`; c.lineWidth = active ? 1.5 : .8;
      c.beginPath(); c.moveTo(x,0); c.lineTo(x,R.height); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    // One soft glass-like landing pad follows the mascot rather than the target lane.
    const accent=this.selected==='mujin'?'#f9dca2':'#efb2ce';
    c.save();c.translate(game.x,R.footY+7);c.scale(1,.25);
    const halo=c.createRadialGradient(0,0,4,0,0,42);
    halo.addColorStop(0,`${theme.lane}48`);halo.addColorStop(.55,`${theme.lane}22`);halo.addColorStop(1,`${theme.lane}00`);
    c.fillStyle=halo;c.fillRect(-43,-43,86,86);c.restore();
    const glass=c.createLinearGradient(0,R.footY+1,0,R.footY+14);
    glass.addColorStop(0,'#ffffff90');glass.addColorStop(.5,`${accent}45`);glass.addColorStop(1,`${theme.lane}20`);
    this.ellipse(game.x,R.footY+7,27,6,glass);
    c.save();c.lineWidth=.8;c.strokeStyle='#ffffffb8';
    c.beginPath();c.ellipse(game.x,R.footY+7,27,6,0,0,Math.PI*2);c.stroke();
    c.strokeStyle=`${theme.lane}78`;c.lineWidth=.6;
    c.beginPath();c.ellipse(game.x,R.footY+8,22,3.5,0,0,Math.PI);c.stroke();c.restore();
  }
  groundSweep(game) {
    if (game.time >= game.sweepUntil) return;
    const c = this.ctx;
    const age = R.sweepDuration - (game.sweepUntil - game.time);
    const fade = Math.min(1, (game.sweepUntil - game.time) / .16);
    const direction = game.dashDirection;
    c.save(); c.globalAlpha = fade;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = i % 2 ? '#fff7e4b0' : '#cba98090';
      c.lineWidth = 2 - i * .4;
      const y = R.footY + 2 + i * 3;
      c.beginPath(); c.moveTo(game.sweepFromX, y);
      c.lineTo(game.x - direction * (8 + i * 4), y); c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const progress = (age * 2.2 + i / 8) % 1;
      c.globalAlpha = fade * (1 - progress) * .5;
      const x = game.x - direction * (12 + progress * 75);
      const y = R.footY - 2 - Math.sin(progress * Math.PI) * (6 + i % 3 * 3);
      this.ellipse(x, y, 3 + progress * 5, 2 + progress * 3, '#e9d6b7');
    }
    c.restore();
  }
  cyberEffects(level,time) {
    if(!level)return;
    const era=eraForLevel(level),tier=Math.min(level,8),c=this.ctx;
    if(era.spotlights)this.futureLights(era,time);
    c.save();c.globalAlpha=(.08+tier*.025)*.55;c.strokeStyle='#74e8eb';c.lineWidth=1;
    for(let x=-160;x<560;x+=45){c.beginPath();c.moveTo(R.width/2+(x-R.width/2)*.25,430);c.lineTo(x,667);c.stroke();}
    for(let i=0;!this.reducedMotion && (era.stars || era.weather==='none') && i<tier*6*(this.effectScale??1);i++){
      const x=(i*83+29)%R.width,y=140+(time*(era.stars?80:110+tier*50)+i*71)%440;
      c.globalAlpha=(era.stars?.3:.07+tier*.02)*.55;
      c.strokeStyle=era.stars?'#fff0bd':STAGE_THEMES[Math.min(4,level)].rain;c.lineWidth=era.stars?1.5:1;
      c.beginPath();
      if(era.stars){
        const sx=x-Math.sin(time*.4+i)*12;c.moveTo(sx-3,y);c.lineTo(sx+3,y);c.moveTo(sx,y-3);c.lineTo(sx,y+3);
        if(i%6===0){c.moveTo(sx,y);c.lineTo(sx+15,y-32);}
      }else{c.moveTo(x,y);c.lineTo(x-2-tier*.8,y+12+tier*10);}
      c.stroke();
    }
    c.restore();
    if(era.drones)this.drones(time);
    if(era.lasers)Renderer.prototype.cyberFinale.call(this,time);
  }
  movementDust(game,dt){
    this.moveDust??=[];
    const previous=this.lastPlayerX;this.lastPlayerX=game.x;
    if(this.reducedMotion){this.moveDust=[];return;}
    const delta=previous===undefined?0:game.x-previous;
    if(Math.abs(delta)>.5 && !(game.time<game.jumpUntil)){
      const direction=Math.sign(delta),sliding=game.time<game.dashUntil || game.time<game.rollUntil,count=sliding?9:5;
      for(let n=0;n<count;n++)this.moveDust.push({x:previous+(game.x-previous)*(n/count),y:R.footY+2,age:0,
        vx:-direction*(sliding?80+n*9:35+n*8),vy:-12-(n%3)*10,radius:2+(n%3),wind:n%3===0,direction});
      this.moveDust=this.moveDust.slice(-48);
    }
    if(!this.moveDust.length)return;
    const c=this.ctx;c.save();
    for(const p of this.moveDust){
      p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=12*dt;
      const fade=Math.max(0,1-p.age/.36);c.globalAlpha=fade*.38;
      if(p.wind){
        c.strokeStyle='#fff8e5';c.lineWidth=1.5*fade;c.beginPath();
        c.moveTo(p.x,p.y);c.quadraticCurveTo(p.x-p.direction*13,p.y-7,p.x-p.direction*29,p.y-2);c.stroke();
      }else{
        c.fillStyle='#ead4b6';c.beginPath();c.ellipse(p.x,p.y,p.radius*(1+p.age*2),p.radius*.5,0,0,Math.PI*2);c.fill();
      }
    }c.restore();this.moveDust=this.moveDust.filter(p=>p.age<.36);
  }
  cyberFinale(time){
    const c=this.ctx,t=this.reducedMotion?0:time;c.save();
    // Side holograms leave the central falling-item corridor clear.
    for(const side of [-1,1]){
      c.save();c.translate(side<0?18:R.width-18,260);c.globalAlpha=(.24)*.55;c.strokeStyle=side<0?'#87fff1':'#e8a8ff';c.lineWidth=1.2;
      for(let n=0;n<3;n++){
        const y=n*48+Math.sin(t*.7+n)*6;
        c.strokeRect(-11,y,22,31);c.beginPath();c.moveTo(-7,y+8);c.lineTo(7,y+8);c.moveTo(-7,y+15);c.lineTo(3,y+15);c.stroke();
      }c.restore();
    }
    const scan=this.reducedMotion?390:180+(t*28)%300;
    c.globalAlpha=(.12)*.55;c.strokeStyle='#9dfff0';c.lineWidth=1;c.beginPath();c.moveTo(0,scan);c.lineTo(45,scan);c.moveTo(R.width-45,scan);c.lineTo(R.width,scan);c.stroke();
    if(!this.reducedMotion)for(let n=0;n<14;n++){
      const side=n%2?-1:1,x=side<0?8+(n*13)%35:R.width-8-(n*13)%35,y=180+(n*47-t*21+R.height*100)%360;
      c.globalAlpha=(.28)*.55;c.fillStyle=n%3?'#9dfff0':'#eda8ff';c.fillRect(x,y,2,5);
    }c.restore();
  }
  futureLights(era,time){
    const c=this.ctx,t=this.reducedMotion?0:time;c.save();
    for(let n=0;n<(this.effectScale<1?2:4);n++){
      const x=n%2?R.width-25:25,angle=Math.sin(t*.5+n*1.7)*.55;
      c.save();c.translate(x,445);c.rotate(angle);
      const beam=c.createLinearGradient(0,0,0,-370);beam.addColorStop(0,n%2?'#9e9fff35':'#ffcadb35');beam.addColorStop(1,'#d4f5ff00');c.fillStyle=beam;
      c.beginPath();c.moveTo(-3,0);c.lineTo(-65,-370);c.lineTo(65,-370);c.lineTo(3,0);c.closePath();c.fill();c.restore();
    }
    if(era.lasers){
      c.lineWidth=1.3;
      for(let n=0;n<(this.effectScale<1?3:6);n++){const x=n%2?R.width-10:10;c.strokeStyle=n%2?'#9fffea':'#e6a4ff';c.globalAlpha=(.18)*.55;
        c.beginPath();c.moveTo(x,410+n*5);c.lineTo(R.width/2+Math.sin(t*.7+n)*230,160+n*15);c.stroke();}
    }c.restore();
  }
  drones(time){
    const c=this.ctx,t=this.reducedMotion?0:time;
    for(let n=0;n<3;n++){
      const x=((t*(n%2?-15:19)+n*157+R.width*100)%(R.width+65))-30,y=220+n*63+Math.sin(t*.8+n)*8;
      c.save();c.translate(x,y);c.globalAlpha=(.75)*.55;c.strokeStyle='#c7edff';c.lineWidth=1.5;
      c.beginPath();c.moveTo(-13,-3);c.lineTo(13,-3);c.moveTo(-9,-7);c.lineTo(-5,3);c.moveTo(9,-7);c.lineTo(5,3);c.stroke();
      this.rect(-6,-4,12,7,3,'#778da5');this.ellipse(-13,-5,7,1.5,'#a8eaff');this.ellipse(13,-5,7,1.5,'#a8eaff');this.ellipse(0,3,2,1,'#9fffe7');c.restore();
    }
  }
  itemTrail(item,game){
    if(this.reducedMotion || game.fallMultiplier()===0 || (item.speed<260 && item.speedBand!=='fast'))return;
    const c=this.ctx,color=item.type==='trash'?'#b9c9e5':item.type==='poop'?'#d5b69a':item.bulbColor==='red'?'#ff99ac':item.bulbColor==='blue'?'#93dbff':'#ffe89a';
    const length=Math.min(65,28+item.speed*.06),width=item.type==='bulb'?9:11;
    c.save();const tail=c.createLinearGradient(0,item.y-length,0,item.y-8);tail.addColorStop(0,color+'00');tail.addColorStop(.6,color+'38');tail.addColorStop(1,color+'90');c.fillStyle=tail;
    c.beginPath();c.moveTo(item.x,item.y-length);c.lineTo(item.x-width,item.y-8);c.quadraticCurveTo(item.x,item.y+2,item.x+width,item.y-8);c.closePath();c.fill();c.restore();
  }
  resetEffects() { this.magnetPulls=[];this.particles = []; this.catches = [];this.confetti=[];this.shards=[];this.moveDust=[];this.lastPlayerX=undefined;this.feedbackFlash=null; this.visualBlend=0;this.lastStage=0;this.stagePulse=0;this.yearTransition=null;this.yearDropAge=.65; }
  catchEffects(dt) {
    const c = this.ctx;
    for (const effect of this.catches) {
      effect.age += dt;
      const t = Math.min(1, effect.age / .34);
      const ease = 1 - (1 - t) ** 3;
      c.save();
      const glow = c.createRadialGradient(effect.basketX, effect.y, 2, effect.basketX, effect.y, 52);
      glow.addColorStop(0, '#fffbd6ee'); glow.addColorStop(.35, '#ffd56caa'); glow.addColorStop(1, '#ffd56c00');
      c.globalAlpha = Math.max(0, 1 - effect.age / .5);
      c.fillStyle = glow; c.fillRect(effect.basketX - 54, effect.y - 54, 108, 108);
      c.strokeStyle = '#fff4b0'; c.lineWidth = 4 * (1 - t);
      c.beginPath();
      c.ellipse(effect.basketX, effect.y, 17 + t * 39, 6 + t * 15, 0, 0, Math.PI * 2);
      c.stroke(); c.restore();
      if (t < 1) {
        c.save(); c.globalAlpha = 1 - t * .8;
        c.translate(effect.x + (effect.basketX - effect.x) * ease, effect.y + 8 * ease);
        c.scale(1 - ease * .92, 1 - ease * .92);
        this.item({ x: 0, y: 0, rotation: t * .5, id: 0, type: 'bulb',bulbColor:effect.bulbColor,rainbow:effect.rainbow,keywordIndex:effect.keywordIndex }, 0);
        c.restore();
      }
      for (let i = 0; i < (this.effectScale<1?6:12); i++) {
        const angle = i * Math.PI * 2 / 12;
        const distance = 9 + effect.age * (i % 2 ? 95 : 125);
        c.save(); c.globalAlpha = Math.max(0, 1 - effect.age / .65);
        c.translate(effect.basketX + Math.cos(angle) * distance, effect.y + Math.sin(angle) * distance - 4);
        c.rotate(Math.PI / 4 + effect.age * 2);
        const size = (1 - Math.min(1, effect.age / .65)) * (i % 2 ? 4 : 6);
        this.rect(-size, -size / 3, size * 2, size * 2 / 3, 1, i % 2 ? '#fff7cd' : '#ffc947');
        this.rect(-size / 3, -size, size * 2 / 3, size * 2, 1, i % 2 ? '#fff7cd' : '#ffc947');
        c.restore();
      }
    }
    this.catches = this.catches.filter(effect => effect.age < .65);
  }
}

