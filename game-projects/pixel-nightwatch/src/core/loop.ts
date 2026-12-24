import {screen} from '../data/config'
export function loop(update:(dt:number)=>void,draw:()=>void){
  let handle=0
  let last=performance.now(), time=0
  function frame(now:number){
    time+=Math.min(screen.maxDelta,(now-last)/1000)
    last=now
    while(time>=screen.step){update(screen.step);time-=screen.step}
    draw()
    handle=requestAnimationFrame(frame)
  }
  handle=requestAnimationFrame(frame)
  return ()=>cancelAnimationFrame(handle)
}
