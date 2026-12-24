import {mainStat} from './upgrade'
import type {Equipment,Slot} from './equipment'
import {loadData} from '../core/config'
export type Bag={items:Equipment[],equipped:Partial<Record<Slot,string>>}
const {limits,affixPool}=loadData().equipment
export function getTotalStats(bag:Bag,disabled=""){
  const total:Record<string,number>={attack:0,damageReduce:0,baseHpMax:0}
  for(const a of affixPool)total[a.stat]=0
  for(const e of bag.items){
    if(e.slot===disabled||bag.equipped[e.slot]!==e.id)continue
    const key=e.slot==='weapon'?'attack':e.slot==='armor'?'damageReduce':'baseHpMax'
    total[key]+=mainStat(e)
    for(const a of e.affixes)total[a.stat]+=a.value
  }
  total.baseHpMax=Math.min(limits.maxHpBonus,total.baseHpMax)
  return total
}
export type Attributes=ReturnType<typeof getTotalStats>
