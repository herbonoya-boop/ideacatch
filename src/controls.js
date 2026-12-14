import { R } from './config.js';
const directions = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, a: -1, d: 1 };
export class LaneControl {
  constructor(game) { this.game = game; this.held = new Set(); this.lastTap = null; }
  // Mobile screen taps stay one lane per tap.
  press(x) { this.lastTap = null; this.game.shift(x < R.width / 2 ? -1 : 1); }
  tap(direction, now) {
    if(this.game.time<this.game.jumpUntil){this.lastTap=null;this.game.shift(direction);return;}
    const consecutive = this.lastTap?.direction === direction && now - this.lastTap.at <= R.doubleTapMs;
    const count = consecutive ? this.lastTap.count + 1 : 1;
    const origin = consecutive ? this.lastTap.origin : this.game.lane;
    this.game.shift(direction, 1, count >= 2, count === 3, origin);
    this.lastTap = count === 3 ? null : { direction, at: now, count, origin };
  }
  button(direction, now = performance.now()) { this.tap(direction, now); }
  jump(){
    this.lastTap=null;const jumped=this.game.jump();
    const direction=directions[[...this.held].reverse().find(key=>directions[key])];
    if(jumped && direction)this.game.jumpDirection=direction;
    return jumped;
  }
  roll(direction){this.lastTap=null;return this.game.roll(direction);}
  keyDown(code, repeat = false, now = performance.now()) {
    if(code==='ArrowDown' || code==='KeyS'){
      if(repeat || this.held.has(code))return true;
      this.held.add(code);
      const direction=this.lastTap?.direction??directions[[...this.held].find(key=>directions[key])];
      if(direction && [...this.held].some(key=>directions[key]===direction)){
        const origin=this.lastTap?.count===1 && now-this.lastTap.at<=R.rollChordMs?this.lastTap.origin:this.game.lane;
        this.game.roll(direction,origin);this.lastTap=null;
      }return true;
    }
    if(code==='ArrowUp' || code==='KeyW' || code==='Space'){
      if(repeat || this.held.has(code))return true;
      this.held.add(code);this.jump();return true;
    }
    const direction = directions[code];
    if (!direction) return false;
    if (repeat || this.held.has(code)) return true;
    this.held.add(code);
    if(this.held.has('ArrowDown') || this.held.has('KeyS')){
      this.lastTap=null;if(!this.game.roll(direction))this.game.shift(direction);return true;
    }
    this.tap(direction, now);
    return true;
  }
  keyUp(code) { this.held.delete(code); }
  reset(game = this.game) { this.game = game; this.held.clear(); this.lastTap = null; }
}
