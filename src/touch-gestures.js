// Cancel native tap zoom only on the game surface; Pointer Events still handle
// immediate presses and independent multi-finger movement/roll combinations.
export function bindGameTouchGestures(shell){
  const isControl=target=>Boolean(target?.closest?.('#scene,.lane-controls'));
  const cancel=event=>{
    if(isControl(event.target) && event.cancelable)event.preventDefault();
  };
  shell.addEventListener('touchend',cancel,{passive:false});
  shell.addEventListener('dblclick',cancel);
  return ()=>{
    shell.removeEventListener('touchend',cancel);
    shell.removeEventListener('dblclick',cancel);
  };
}
