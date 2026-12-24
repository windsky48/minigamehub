import {loadData} from '../core/config'
import type {Equipment,Affix,Rarity} from './equipment'
const {rarity,affixPool,cost,limits}=loadData().equipment
export const definition=(stat:string)=>affixPool.find(a=>a.stat===stat)!
export function valueFor(q:Rarity,stat:string,sample:number){
  const [low,high]=rarity[q].affixRange
  return Number((definition(stat).base*(low+sample*(high-low))).toFixed(limits.precision))
}
export function rollAffix(q:Rarity,choice:number,sample:number):Affix{
  const {stat}=affixPool[Math.floor(choice*affixPool.length)]
  return {stat,value:valueFor(q,stat,sample),locked:false}
}
export function rerollCost(e:Equipment){
  const locks=e.affixes.filter(a=>a.locked).length
  return Math.floor(cost.rerollMatBase*rarity[e.rarity].costMul*cost.lockCostMul**locks)
}
export function reroll(e:Equipment,index:number,sample:number){
  const a=e.affixes[index]
  if(!a||a.locked)return e
  const affixes=e.affixes.slice()
  affixes[index]={...a,value:valueFor(e.rarity,a.stat,sample)}
  return {...e,affixes}
}
export function promote(e:Equipment,choice:number,sample:number){
  if(e.star>=limits.maxStar)return e
  const star=e.star+1,affixes=e.affixes.slice()
  if(limits.unlockStars.includes(star)&&affixes.length<rarity[e.rarity].maxAffixes)
    affixes.push(rollAffix(e.rarity,choice,sample))
  return {...e,star,affixes}
}
