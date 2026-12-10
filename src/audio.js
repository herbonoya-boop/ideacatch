import {eraForLevel} from './eras.js';
export const musicStep=(level,progress=0)=>30/Math.min(174,eraForLevel(level).bpm+Math.max(0,Math.min(1,progress))*6);
export class Audio{
 constructor(){this.enabled=false;this.ctx=null;this.next=0;this.beat=0;this.bgmVolume=.035;this.sfxVolume=.08}
 async toggle(){this.enabled=!this.enabled;if(this.enabled){try{this.ctx ||= new(window.AudioContext||window.webkitAudioContext)();await this.ctx.resume();this.next=this.ctx.currentTime;return true}catch{this.enabled=false}}return this.enabled}
 tone(freq,duration=.12,volume=this.sfxVolume,type='sine',at){if(!this.enabled||!this.ctx)return;const t=at??this.ctx.currentTime;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+duration+.01)}
 effect(kind,combo=0){
  if(!this.enabled||!this.ctx)return;const t=this.ctx.currentTime;
  if(kind==='hit')this.tone(130,.2,.07,'triangle');
  else if(kind==='miss')this.tone(220,.12,.035,'triangle');
  else if(kind==='catch')this.tone(560+Math.min(combo,20)*18,.1,.045);
  else if(kind==='dodge'){this.tone(660,.07,.035);this.tone(990,.09,.025,'sine',t+.05);}
  else if(kind==='heal'){this.tone(659,.15,.045);this.tone(880,.18,.04,'sine',t+.09);}
  else if(['keyword','stage','end'].includes(kind)){
   const notes=kind==='keyword'?[784,988,1175,1568]:[523,659,784];
   notes.forEach((frequency,index)=>this.tone(frequency,.22,.045,'sine',t+index*.075));
  }else this.tone(kind==='level'?880:440,.12,.04);
 }
 tick(active,level=0,progress=0){
  if(!this.enabled||!this.ctx||document.hidden)return;
  const t=this.ctx.currentTime;if(this.next<t-.5)this.next=t;
  const melody=[523,659,784,659,587,659,880,784,523,659,784,988,880,784,659,587];
  if(this.next<t+.1){
   const at=Math.max(t,this.next),step=active?musicStep(level,progress):.4;
   this.tone(melody[this.beat%melody.length],step*.8,this.bgmVolume,level>=4?'triangle':'sine',at);
   if(this.beat%4===0)this.tone([131,175,147,196][Math.floor(this.beat/4)%4],step*1.5,this.bgmVolume,'triangle',at);
   if(active && level>=1 && this.beat%2===0)this.tone(65,.08,.035,'sine',at);
   if(active && level>=4)this.tone(this.beat%2?4200:2100,.025,.004,'square',at);
   if(active && level>=6 && this.beat%2)this.tone(melody[this.beat%16]*2,.06,.009,'sine',at);
   this.beat++;this.next+=step;
  }
 }
}
