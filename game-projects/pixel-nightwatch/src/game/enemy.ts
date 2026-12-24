import {loadData} from '../core/config'
import {zombie,combat} from '../data/config'
import {road,size} from './map'
export class Enemy {
  x=road[0].x
  y=road[0].y
  progress=0
  hp=zombie.normal.hp

  kind:keyof typeof zombie='normal'
  speedMul=1
  elite=false
  maxHp=zombie.normal.hp
  generation=0
  flash=0
  slow=0
  chillTime=0
  stacks=0
  dot=0
  poisonTime=0
  private pulse=0
  get stats(){return zombie[this.kind]}
  reset(kind:keyof typeof zombie,elite=false,multiplier=1,path=road,speed=1,base=zombie[kind].hp){
    this.speedMul=speed
    this.generation++
    this.kind=kind
    this.x=path[0].x;this.y=path[0].y
    this.elite=elite
    this.hp=this.maxHp=base*multiplier*(elite?loadData().drops.eliteRule.hpMul:1)
    this.progress=this.flash=this.slow=this.chillTime=0
    this.stacks=this.dot=this.poisonTime=this.pulse=0
  }
  chill(rate:number,time:number){
    this.slow=rate
    this.chillTime=time
  }
  poison(dps:number,time:number,cap:number){
    if(!this.stacks){this.pulse=combat.dotInterval;this.dot=0}
    this.stacks=Math.max(this.stacks,Math.min(cap,this.stacks+1))
    this.dot=Math.max(this.dot,dps)
    this.poisonTime=time
  }
  advancePoison(dt:number){
    if(!this.stacks)return 0
    this.pulse-=Math.min(dt,this.poisonTime)
    this.poisonTime-=dt
    let n=0
    if(this.pulse<dt/2){n=this.stacks;this.pulse+=combat.dotInterval}
    if(this.poisonTime<=0)this.stacks=0
    return n
  }
  hit(damage:number){this.flash=combat.flash;this.hp=Math.max(0,this.hp-damage)}
  move(dt:number,path=road){
    this.flash=Math.max(0,this.flash-dt)
    this.chillTime=Math.max(0,this.chillTime-dt)
    this.progress+=dt*this.speedMul*this.stats.speed*(this.chillTime?1-this.slow:1)/size
    if(this.progress>=path.length-1){this.hp=0;return true}
    const i=Math.floor(this.progress), t=this.progress-i
    const a=path[i], b=path[i+1]
    this.x=a.x+(b.x-a.x)*t
    this.y=a.y+(b.y-a.y)*t
    return false
  }
}
