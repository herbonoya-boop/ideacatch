import {eraForLevel} from './eras.js';
export const musicStep=(level,progress=0)=>30/Math.min(174,eraForLevel(level).bpm+Math.max(0,Math.min(1,progress))*6);
export const MUSIC_RATES=[1,1.2,1.5,1.7,2];
export function soundForGameEvent(event,hardcore=false){
 if(event.type==='hit')return event.itemType==='poop'?'poop':event.itemType==='trash'?'trash':'hit';
 if(event.type!=='catch')return event.type;
  const kind=event.rainbow?'rainbow':event.bulbColor==='red'?'speedup':event.bulbColor==='blue'?'slowdown':'catch';
  return hardcore?({catch:'hardCatch',rainbow:'hardRainbow',speedup:'hardSpeedup'}[kind]??kind):kind;
}
export class Audio{
 constructor(){this.enabled=false;this.ctx=null;this.next=0;this.beat=0;this.bgmVolume=.035;this.sfxVolume=.08;this.music=null;this.musicFailed=false;this.musicStarting=false;this.musicStopped=false;this.musicLoops=0;this.inGame=false;this.needsUnlock=false}
 async toggle(){return this.setEnabled(!this.enabled,true);}
 async setEnabled(enabled,fromGesture=false){
  this.enabled=enabled;
  if(this.enabled){
   try{
    this.ctx ||= new(window.AudioContext||window.webkitAudioContext)();this.ctx.resume().catch(()=>{});this.next=this.ctx.currentTime;
    if(!this.music){
     this.music=new window.Audio('/assets/sound/background.mp3');this.music.loop=false;this.music.preload='auto';this.music.volume=.16;this.music.preservesPitch=true;
     this.music.addEventListener?.('ended',()=>{
      if(!this.enabled || this.musicStopped)return;
      if(this.inGame)this.musicLoops=Math.min(4,this.musicLoops+1);
      this.applyMusicRate();this.startMusic();
     });
    }
    this.musicFailed=false;if(fromGesture)this.needsUnlock=false;await this.startMusic();return true;
   }catch{this.enabled=false;this.pauseMusic();}
  }else{this.pauseMusic();await this.ctx?.suspend();}
  return this.enabled;
 }
 async startMusic(){
  if(!this.music || !this.enabled || this.musicStarting || this.musicStopped || this.needsUnlock)return;
  this.musicStarting=true;
  try{await this.music.play();if(!this.enabled || document.hidden || this.musicStopped)this.music.pause();}
  catch(error){if(error?.name==='NotAllowedError')this.needsUnlock=true;else this.musicFailed=true;}
  finally{this.musicStarting=false;}
 }
 pauseMusic(){this.music?.pause();}
 unlock(){
  if(!this.enabled)return;
  if(this.ctx?.state==='suspended')this.ctx.resume().catch(()=>{});
  if(this.needsUnlock){this.needsUnlock=false;this.startMusic();}
 }
 applyMusicRate(){
  if(!this.music)return;
  const rate=this.inGame?MUSIC_RATES[this.musicLoops]:1;
  if(this.music.playbackRate!==rate)this.music.playbackRate=rate;
 }
 stopMusic(){this.musicStopped=true;this.pauseMusic();if(this.music)this.music.currentTime=0;}
 restartMusic(){this.musicStopped=false;this.musicLoops=0;this.beat=0;this.next=this.ctx?.currentTime??0;if(this.music)this.music.currentTime=0;this.applyMusicRate();}
 menuMusic(){this.inGame=false;this.restartMusic();}
 bubble(combo=0){
  if(!this.enabled||!this.ctx)return;
  // A quick downward sine chirp makes a wet "plop" without a musical jingle.
  const pitch=1+Math.min(combo,30)*.004;
  this.sweep([1500*pitch,820*pitch,420*pitch],.075,.05,'sine');
  this.tone(1850*pitch,.025,.012,'sine',this.ctx.currentTime+.012);
 }
 tone(freq,duration=.12,volume=this.sfxVolume,type='sine',at){if(!this.enabled||!this.ctx)return;const t=at??this.ctx.currentTime;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+duration+.01)}
 sweep(frequencies,duration,volume=.04,type='triangle',at){
  if(!this.enabled||!this.ctx)return;
  const t=at??this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(frequencies[0],t);
  frequencies.slice(1).forEach((frequency,index)=>o.frequency.exponentialRampToValueAtTime(frequency,t+duration*(index+1)/(frequencies.length-1)));
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g).connect(this.ctx.destination);o.start(t);o.stop(t+duration+.02);
 }
 crackle(){
  if(!this.enabled||!this.ctx)return;
  const t=this.ctx.currentTime,duration=.26,buffer=this.ctx.createBuffer(1,Math.ceil(this.ctx.sampleRate*duration),this.ctx.sampleRate);
  const data=buffer.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.25+.75*Math.max(0,Math.sin(i/this.ctx.sampleRate*95)));
  const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter(),gain=this.ctx.createGain();
  source.buffer=buffer;filter.type='lowpass';filter.frequency.value=430;
  gain.gain.setValueAtTime(.06,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  source.connect(filter).connect(gain).connect(this.ctx.destination);source.start(t);source.stop(t+duration+.01);
 }
 effect(kind,combo=0){
  if(!this.enabled||!this.ctx)return;const t=this.ctx.currentTime;
    if(kind==='hardCatch'){this.sweep([1050,1650,1300],.065,.032,'triangle');this.tone(160,.045,.018,'sine',t);}
    else if(kind==='hardRainbow')[880,1320,1760].forEach((note,index)=>this.tone(note,.1,.035,'triangle',t+index*.04));
    else if(kind==='hardSpeedup')this.sweep([440,1320,660,1760],.25,.032,'triangle');
    else if(kind==='hardDodge')this.sweep([660,1320,1980],.1,.028,'triangle');
    else if(kind==='hit')this.tone(130,.2,.07,'triangle');
  else if(kind==='click')this.sweep([2200,900],.035,.025,'triangle');
  else if(kind==='miss')this.tone(220,.12,.035,'triangle');
  else if(kind==='catch')this.bubble(combo);
  else if(kind==='rainbow')[1046,1318,1568,2093].forEach((note,index)=>this.tone(note,.14,.04,'sine',t+index*.055));
  else if(kind==='speedup')this.sweep([620,1120,620,1120],.34,.035);
  else if(kind==='magnet')this.sweep([330,660,1320],.25,.035);
    else if(kind==='timer'){this.tone(1100,.04,.025,'triangle');this.tone(880,.04,.025,'triangle',t+.13);}
    else if(kind==='slowdown'){this.tone(784,.12,.035);this.tone(523,.16,.025,'sine',t+.08);}
  else if(kind==='poop'){this.crackle();this.sweep([180,65,110,45],.27,.045,'sawtooth');}
  else if(kind==='trash')this.sweep([720,180,330,150],.32,.045);
  else if(kind==='dodge'){this.tone(660,.07,.035);this.tone(990,.09,.025,'sine',t+.05);}
  else if(kind==='heal'){this.tone(659,.15,.045);this.tone(880,.18,.04,'sine',t+.09);}
  else if(['keyword','stage','end'].includes(kind)){
   const notes=kind==='keyword'?[784,988,1175,1568]:[523,659,784];
   notes.forEach((frequency,index)=>this.tone(frequency,.22,.045,'sine',t+index*.075));
  }else this.tone(kind==='level'?880:440,.12,.04);
 }
 tick(active,level=0,progress=0){
  this.inGame=active;
  if(!this.enabled||!this.ctx||document.hidden||this.musicStopped){this.pauseMusic();return;}
  if(this.music && !this.music.error && !this.musicFailed){
   this.applyMusicRate();
   if(this.music.paused && !this.musicStarting)this.startMusic();
   return;
  }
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
