import {initAudio,playSfx} from '../audio/audio'
export class Input {
  private actions:Array<{x:number,y:number,w:number,h:number,run:()=>void}>=[]
  private drag?: (x:number)=>void
  private x=0
  dispose(){this.clear();this.drag=undefined}
  slider(x:number,y:number,w:number,h:number,set:(n:number)=>void){
    this.bind(x,y,w,h,()=>{
      this.drag=value=>set((value-x)/w)
      this.drag(this.x)
    })
  }
  constructor(canvas:HTMLCanvasElement,fallback:(x:number,y:number)=>void){
    canvas.onpointermove=e=>{
      const r=canvas.getBoundingClientRect()
      this.drag?.((e.clientX-r.left)*canvas.width/r.width)
    }
    canvas.onpointerup=canvas.onpointercancel=()=>this.drag=undefined
    canvas.onpointerdown=e=>{
      initAudio()
      canvas.setPointerCapture(e.pointerId)
      const r=canvas.getBoundingClientRect()
      const x=(e.clientX-r.left)*canvas.width/r.width
      const y=(e.clientY-r.top)*canvas.height/r.height
      const hit=this.actions.find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)
      this.x=x
      if(hit){playSfx('ui_click');hit.run()}
      else fallback(x,y)
    }
  }
  clear(){this.actions=[]}
  bind(x:number,y:number,w:number,h:number,run:()=>void){
    this.actions.push({x,y,w,h,run})
  }
}
