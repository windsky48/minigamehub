import {random} from '../core/random'
import type {Attributes} from '../equipment/inventory'
import {loadData} from '../core/config'
import {combat} from '../data/config'
import type {Point} from './map'
import type {Stats} from './tower'
import {Enemy} from './enemy'
import {impact} from './combat'

export class Pool<T> {
  active:T[]=[]
  private free:T[]
  constructor(private factory:()=>T,count:number){
    this.free=Array.from({length:count},factory)
  }
  take(){
    const item=this.free.pop()??this.factory()
    this.active.push(item)
    return item
  }
  release(i:number){
    const item=this.active[i],last=this.active.pop()!
    if(i<this.active.length)this.active[i]=last
    this.free.push(item)
  }
}
class Shot {
  x=0;y=0;generation=0
  target!:Enemy
  stats!:Stats
}
class FloatText {
  x=0;y=0;time=0;text='';color=''
}
export class Effects {
  constructor(readonly attributes:Attributes,readonly roll=random){}
  get speed(){return 1+this.attributes.attackSpeed/loadData().equipment.limits.percent}
  shots=new Pool(()=>new Shot(),combat.bulletPool)
  numbers=new Pool(()=>new FloatText(),combat.numberPool)
  shoot(p:Point,target:Enemy,s:Stats){
    const a=this.shots.take()
    a.x=p.x;a.y=p.y;a.target=target;a.stats=s;a.generation=target.generation
  }
  show(e:Enemy,amount:number,color:string){
    const a=this.numbers.take()
    a.x=e.x;a.y=e.y;a.time=combat.floatTime;a.color=color
    a.text=String(Math.round(amount))
  }
  update(dt:number,all:Enemy[]){
    for(let i=this.numbers.active.length-1;i>=0;i--){
      const a=this.numbers.active[i]
      a.time-=dt
      a.y-=combat.rise*dt/combat.floatTime
      if(a.time<=0)this.numbers.release(i)
    }
    for(let i=this.shots.active.length-1;i>=0;i--){
      const a=this.shots.active[i],e=a.target
      if(!e.hp||a.generation!==e.generation){this.shots.release(i);continue}
      const dx=e.x-a.x,dy=e.y-a.y,d=Math.hypot(dx,dy),step=combat.bulletSpeed*dt
      if(d<=step){
        impact(e,a.stats,all,this)
        this.shots.release(i)
      }else{
        a.x+=dx*step/d
        a.y+=dy*step/d
      }
    }
  }
}
