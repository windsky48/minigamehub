import {chapter,earn,rating,type Level} from './levels'
import {save} from '../core/save'
import {emit} from '../core/events'
import {rules} from '../data/config'
export class Wallet {
  gold=rules.gold
  earned=0
  pay(cost:number){if(this.gold<cost)return false;this.gold-=cost;return true}
  credit(amount:number,reward=true){this.gold+=amount;if(reward)this.earned+=amount}
}

import {loadData} from '../core/config'
import {random} from '../core/random'
import type {Profile} from '../core/save'
import {grant} from '../equipment/forge'
import {slots,type Rarity} from '../equipment/equipment'
import type {Enemy} from './enemy'
const {equipment:{rarity},drops:d}=loadData()
const pick=<T>(arr:T[])=>arr[Math.floor(random()*arr.length)]
export function loot(p:Profile,e:Enemy,id:string){
  const k=e.kind,n=d.normalDrop,b=d.bossDrop,elite=d.eliteRule
  const gold='reward' in e.stats?e.stats.reward:n.goldBase
  let note='',count=0,q=elite.quality as Rarity
  if(k==='boss'){
    if(!p.boss[id]&&b.firstKillBlueprint){
      q=pick(b.qualities) as Rarity
      p.blueprints[q]++
      note=rarity[q].name+'色图纸 +1'
    }else count=b.repeatShardCount
    p.boss[id]=true
  }else if(e.elite)count=elite.shardCount
  else if(random()<n.shardChance){
    q=pick(n.qualities) as Rarity
    count=n.count
  }
  if(count){
    p.shards[q]+=count
    note=rarity[q].name+'碎片 +'+count
  }
  return {gold,parts:d.parts[k],note,count}
}
export function clearLevel(p:Profile,l:Level,lifeRatio:number,noLeak:boolean){
  const stars=rating(l,lifeRatio),id=l.id,first=!p.firstClearDone[id]
  p.levelStars[id]=Math.max(p.levelStars[id]??0,stars)
  p.totalLevelsCleared++
  p.noLeakClear||=noLeak
  if(first){
    const reward=l.firstClear
    p.supply.tickets+=loadData().lottery.chapterTicket
    p.firstClearDone[id]=true
    earn(p,reward.gold)
    p.shards[reward.shard as Rarity]+=reward.shardCount
  }
  emit('clear',p)
  save(p)
  return {stars,first}
}
export function canClaim(p:Profile,l:Level){
  return p.levelStars[l.id]===chapter.stars.three&&!p.chestClaimed[l.id]
}
export function claim(p:Profile,l:Level){
  if(!canClaim(p,l))return
  const item=grant(p,pick(slots),l.chest.rarity as Rarity)
  p.chestClaimed[l.id]=true
  save(p)
  return item
}
