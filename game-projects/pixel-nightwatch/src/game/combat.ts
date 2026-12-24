import {playSfx} from '../audio/audio'
import {loadData} from '../core/config'
import type {Attributes} from '../equipment/inventory'
const {percent}=loadData().equipment.limits
export function leakDamage(leak:number,a:Attributes){
  return Math.max(0,Math.round(leak*(1-a.damageReduce/percent)))
}
import {combat} from '../data/config'
import type {Enemy} from './enemy'
import type {Stats} from './tower'
import type {Effects} from './projectile'

export function damage(raw:number,armor:number,critical=false,extra=0){
  return raw*(critical?combat.critMultiplier+extra:1)*(1-armor/(armor+combat.armorScale))
}
function hit(e:Enemy,raw:number,fx:Effects,dot=false){
  const a=fx.attributes
  const crit=!dot&&fx.roll()<combat.critChance+a.critRate/percent
  const power=raw*(1+a.attack/percent)*(e.kind==='boss'?1+a.bossDamage/percent:1)
  const amount=damage(power,Math.max(0,e.stats.armor-a.penetration),crit,a.critDamage/percent)
  playSfx('hit')
  e.hit(amount)
  fx.show(e,amount,dot?'#adff65':crit?'#ffca53':'#ffffff')
}
export function impact(target:Enemy,s:Stats,all:Enemy[],fx:Effects){
  if('radius' in s){
    for(const e of all){
      if(e.hp&&Math.hypot(e.x-target.x,e.y-target.y)<=s.radius*(1+fx.attributes.splashRange/percent))hit(e,s.damage,fx)
    }
    return
  }
  hit(target,s.damage,fx)
  if('slow' in s)target.chill(s.slow,s.duration*(1+fx.attributes.slowDuration/percent))
  if('dot' in s)target.poison(s.dot,s.duration,s.cap+Math.round(fx.attributes.poisonStacks))
}
export function tickDot(e:Enemy,dt:number,fx:Effects){
  const stacks=e.advancePoison(dt)
  if(stacks)hit(e,e.dot*stacks*combat.dotInterval,fx,true)
}
