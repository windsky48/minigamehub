import {loadData} from '../core/config'
import type {Enemy} from './enemy'
import {Pool} from './projectile'
import {seeded,seed} from '../core/random'
const {fx}=loadData()
const rand=seeded(seed+'visual')
export class Feedback {
  shake=0
  amplitude=0
  bounce=0
  particles=new Pool(()=>({x:0,y:0,dx:0,dy:0,age:0,coin:false,color:''}),fx.limit)
  leak(boss:boolean){
    this.shake=boss?fx.bossTime:fx.shakeTime
    this.amplitude=boss?fx.bossShake:fx.shake
  }
  death(e:Enemy){
    const n=fx.min+Math.floor(rand()*(fx.max-fx.min+1))
    for(let i=0;i<=n&&this.particles.active.length<fx.limit;i++){
      const a=this.particles.take(),angle=rand()*Math.PI*2
      a.coin=i===0;a.age=0;a.color=e.stats.color
      a.x=e.x;a.y=e.y
      a.dx=a.coin?(fx.coinX-e.x)/fx.flight:Math.cos(angle)*fx.speed
      a.dy=a.coin?(fx.coinY-e.y)/fx.flight:Math.sin(angle)*fx.speed
    }
  }
  tick(dt:number){
    this.shake=Math.max(0,this.shake-dt)
    this.bounce=Math.max(0,this.bounce-dt)
    for(let i=this.particles.active.length-1;i>=0;i--){
      const a=this.particles.active[i]
      a.age+=dt;a.x+=a.dx*dt;a.y+=a.dy*dt
      if(a.age>=(a.coin?fx.flight:fx.fade)){
        if(a.coin)this.bounce=fx.bounce
        this.particles.release(i)
      }
    }
  }
}
