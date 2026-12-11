import test from 'node:test';
import assert from 'node:assert/strict';
import {Audio} from '../src/audio.js';

test('supplied BGM speeds up per completed in-game loop, pauses when hidden and obeys mute',async()=>{
  const previousWindow=globalThis.window,previousDocument=globalThis.document;
  class Context{currentTime=0;async resume(){this.running=true;}async suspend(){this.running=false;}}
  class Music{constructor(url){this.src=url;this.paused=true;this.plays=0;}addEventListener(type,handler){this[type]=handler;}async play(){this.plays++;this.paused=false;}pause(){this.paused=true;}}
  globalThis.window={AudioContext:Context,Audio:Music};globalThis.document={hidden:false};
  try{
    const audio=new Audio();assert.equal(await audio.toggle(),true);
    assert.equal(audio.music.src,'/assets/sound/background.mp3');assert.equal(audio.music.loop,false);assert.equal(audio.music.volume,.16);
    assert.equal(audio.music.paused,false);audio.tone=()=>assert.fail('synthesized BGM must not double-play');
    audio.tick(false,0);audio.music.ended();await Promise.resolve();assert.equal(audio.music.playbackRate,1,'intro loops stay at normal speed');
    audio.tick(true,6,.5);assert.equal(audio.music.playbackRate,1,'years cannot accelerate a track mid-loop');
    for(const rate of [1.2,1.5,1.7,2,2]){audio.music.ended();await Promise.resolve();assert.equal(audio.music.playbackRate,rate);}
    document.hidden=true;audio.tick(true,6);assert.ok(audio.music.paused);
    document.hidden=false;audio.tick(true,6);await Promise.resolve();assert.equal(audio.music.paused,false);
    audio.music.currentTime=42;audio.stopMusic();assert.ok(audio.music.paused);assert.equal(audio.music.currentTime,0);
    const plays=audio.music.plays;
    for(let n=0;n<60;n++)audio.tick(false,6);
    await audio.startMusic();assert.equal(audio.music.plays,plays,'results cannot restart stopped music');
    audio.restartMusic();audio.tick(true,0);await Promise.resolve();assert.equal(audio.music.paused,false);
    assert.equal(await audio.toggle(),false);assert.ok(audio.music.paused);assert.equal(audio.ctx.running,false);
    audio.tick(true,9);assert.ok(audio.music.paused);
  }finally{globalThis.window=previousWindow;globalThis.document=previousDocument;}
});

test('default-on autoplay retries after interaction and never repeatedly retries while blocked',async()=>{
  const previousWindow=globalThis.window,previousDocument=globalThis.document;let allowed=false,plays=0;
  globalThis.window={AudioContext:class{currentTime=0;state='suspended';async resume(){}async suspend(){}},Audio:class{paused=true;async play(){plays++;if(!allowed)throw Object.assign(new Error('gesture required'),{name:'NotAllowedError'});this.paused=false;}pause(){this.paused=true;}}};
  globalThis.document={hidden:false};
  try{
    const audio=new Audio();assert.equal(await audio.setEnabled(true),true);assert.ok(audio.needsUnlock);assert.equal(audio.musicFailed,false);
    for(let n=0;n<60;n++)audio.tick(false);assert.equal(plays,1);
    allowed=true;audio.unlock();await Promise.resolve();assert.equal(plays,2);assert.equal(audio.music.paused,false);
    await audio.toggle();audio.unlock();assert.ok(audio.music.paused,'interaction cannot unmute user choice');
  }finally{globalThis.window=previousWindow;globalThis.document=previousDocument;}
});

test('failed music playback retains effect audio and uses the existing synthesized fallback',async()=>{
  const previousWindow=globalThis.window,previousDocument=globalThis.document;
  globalThis.window={AudioContext:class{currentTime=0;async resume(){}},Audio:class{paused=true;async play(){throw new Error('unavailable');}pause(){}}};
  globalThis.document={hidden:false};
  try{
    const audio=new Audio();assert.equal(await audio.toggle(),true);assert.ok(audio.musicFailed);
    let tones=0;audio.tone=()=>tones++;audio.tick(true,0);assert.ok(tones>0);
  }finally{globalThis.window=previousWindow;globalThis.document=previousDocument;}
});
