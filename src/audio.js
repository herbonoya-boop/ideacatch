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
 tick(active,level=0){if(!this.enabled||!this.ctx||document.hidden)return;const t=this.ctx.currentTime;if(this.next<t-.5)this.next=t;const melody=[523,659,784,659,587,659,880,784,523,659,784,988,880,784,659,587];if(this.next<t+.1){this.tone(melody[this.beat%melody.length],.22,this.bgmVolume,'sine',Math.max(t,this.next));if(this.beat%4===0)this.tone([131,175,147,196][Math.floor(this.beat/4)%4],.4,this.bgmVolume,'triangle',Math.max(t,this.next));this.beat++;this.next+=active?Math.max(.16,.25-level*.02):.4}}
}
