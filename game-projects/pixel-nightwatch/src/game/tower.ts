import {modifiers} from './daily'
import {playSfx} from '../audio/audio'
import {towers} from '../data/config'
import type {Enemy} from './enemy'
import type {Point} from './map'
import type {Effects} from './projectile'
export type Kind=Exclude<keyof typeof towers,'refund'>
export type Stats=typeof towers[Kind]['levels'][number]
export const kinds=Object.keys(towers).filter(k=>k!=='refund') as Kind[]
export function selectTarget(p:Point,range:number,enemies:Enemy[]){
  let first:Enemy|undefined
  for(const e of enemies){
    if(e.hp && Math.hypot(e.x-p.x,e.y-p.y)<=range
      && (!first||first.progress<e.progress))first=e
  }
  return first
}
export class Tower {
  level=1
  spent:number
  cooldown=0
  aim:Point

  readonly levels:Stats[]
  constructor(readonly pos:Point,readonly kind:Kind='sniper',mods=modifiers()){
    const damage=mods.damage[kind]??1
    this.levels=towers[kind].levels.map(s=>({
      ...s,cost:Math.floor(s.cost*mods.cost),damage:s.damage*damage,
      delay:s.delay/(mods.rate[kind]??1),...('dot' in s?{dot:s.dot*damage}:{})
    }))
    this.spent=this.stats.cost
    this.aim={x:pos.x+1,y:pos.y}
  }
  get stats(){return this.levels[this.level-1]}
  get next(){return this.levels[this.level]?.cost}
  get refund(){return Math.floor(this.spent*towers.refund)}
  upgrade(){
    if(this.next===undefined)return
    this.spent+=this.next
    this.level++
  }
  fire(dt:number,enemies:Enemy[],fx:Effects){
    this.cooldown-=dt*fx.speed
    if(this.cooldown>0)return
    const first=selectTarget(this.pos,this.stats.range,enemies)
    if(first){
      this.aim.x=first.x;this.aim.y=first.y
      this.cooldown=this.stats.delay
      playSfx(`shoot_${this.kind}`)
      fx.shoot(this.pos,first,this.stats)
    }
  }
}
