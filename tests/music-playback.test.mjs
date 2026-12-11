import test from 'node:test';
import assert from 'node:assert/strict';
import {Audio} from '../src/audio.js';

test('supplied BGM loops, accelerates gently, pauses when hidden and obeys mute',async()=>{
  const previousWindow=globalThis.window,previousDocument=globalThis.document;
  class Context{currentTime=0;async resume(){this.running=true;}async suspend(){this.running=false;}}
  class Music{constructor(url){this.src=url;this.paused=true;this.plays=0;}async play(){this.plays++;this.paused=false;}pause(){this.paused=true;}}
  globalThis.window={AudioContext:Context,Audio:Music};globalThis.document={hidden:false};
  try{
    const audio=new Audio();assert.equal(await audio.toggle(),true);
    assert.equal(audio.music.src,'/assets/sound/background.mp3');assert.ok(audio.music.loop);assert.equal(audio.music.volume,.16);
    assert.equal(audio.music.paused,false);audio.tone=()=>assert.fail('synthesized BGM must not double-play');
    audio.tick(true,6,.5);assert.ok(audio.music.playbackRate>1 && audio.music.playbackRate<1.16);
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

test('failed music playback retains effect audio and uses the existing synthesized fallback',async()=>{
  const previousWindow=globalThis.window,previousDocument=globalThis.document;
  globalThis.window={AudioContext:class{currentTime=0;async resume(){}},Audio:class{paused=true;async play(){throw new Error('unavailable');}pause(){}}};
  globalThis.document={hidden:false};
  try{
    const audio=new Audio();assert.equal(await audio.toggle(),true);assert.ok(audio.musicFailed);
    let tones=0;audio.tone=()=>tones++;audio.tick(true,0);assert.ok(tones>0);
  }finally{globalThis.window=previousWindow;globalThis.document=previousDocument;}
});
