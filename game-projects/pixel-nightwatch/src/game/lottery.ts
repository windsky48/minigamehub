import {loadData} from '../core/config'
import {save,type Profile} from '../core/save'
import type {Rarity} from '../equipment/equipment'
const cfg=loadData().lottery
export function chances(misses:number){
  const pool=misses+1>=cfg.guarantee?cfg.pool.filter(r=>r.premium):cfg.pool
  const total=pool.reduce((n,r)=>n+r.weight,0)
  return pool.map(reward=>({reward,chance:reward.weight/total}))
}
export function drawReward(p:Profile,roll=Math.random()){
  if(p.supply.tickets<cfg.cost)return '补给券不足'
  const pool=chances(p.supply.misses)
  let reward=pool[pool.length-1].reward
  for(const row of pool){
    if(roll<row.chance){reward=row.reward;break}
    roll-=row.chance
  }
  const next=structuredClone(p)
  const k=reward.key
  if(k==='gold'){next.gold+=reward.amount;next.totalGoldEarned+=reward.amount}
  else if(k==='parts')next.parts+=reward.amount
  else next.shards[k as Rarity]+=reward.amount
  const balance=k==='gold'?next.gold:k==='parts'?next.parts:next.shards[k as Rarity]
  next.supply={tickets:p.supply.tickets-cfg.cost,misses:reward.premium?0:p.supply.misses+1,
    last:reward.name+' +'+reward.amount+'   ·   到账后 '+balance}
  if(!save(next))return '存档写入失败，请重试'
  Object.assign(p,next)
  return ''
}
