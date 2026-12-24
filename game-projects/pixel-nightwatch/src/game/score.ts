import {loadData} from '../core/config'
import type {Profile} from '../core/save'
import {save} from '../core/save'
import {earn} from './levels'
import type {Rarity} from '../equipment/equipment'
import type {Mode,Entry} from '../leaderboard/leaderboard'
import {getEntries,qualifies} from '../leaderboard/leaderboard'
const {endless:e,daily:d,equipment}=loadData(),c=e.score
export class Score {
  points=0
  kill(wave:number,elite:boolean,boss:boolean){
    this.points+=c.killBase+wave*c.killPerWave+(elite?c.eliteBonus:0)+(boss?c.bossBonus:0)
  }
  clear(){this.points+=c.waveClearBonus}
  total(hp:number){return Math.floor(this.points+hp*c.hpRemainBonus)}
}
type Reward={gold:number,shard?:string,shardCount?:number}
export function settle(p:Profile,mode:Mode,seed:string,wave:number,score:number,won:boolean){
  const rewards:Reward[]=[]
  let tickets=0,best=score
  if(mode==='endless'){
    const stats=p.endless
    stats.totalRuns++
    stats.bestWave=Math.max(wave,stats.bestWave)
    best=stats.bestScore=Math.max(stats.bestScore,score)
    rewards.push(e.runReward.tiers.filter(t=>score>=t.minScore).sort((a,b)=>b.minScore-a.minScore)[0])
  }else{
    best=Math.max(score,...getEntries(mode).filter(e=>e.seed===seed).map(e=>e.score))
    if(won){
      if(p.dailyState.cleared)rewards.push({gold:Math.floor(d.reward.gold*d.repeatRate)})
      else {
        tickets=loadData().lottery.dailyTicket
        p.supply.tickets+=tickets
        rewards.push(d.reward,d.firstClearBonus)
      }
      p.dailyState.cleared=true
    }
  }
  let gold=0
  const shards:string[]=tickets?['补给券 +'+tickets]:[]
  for(const r of rewards){
    gold+=r.gold
    if(r.shard&&r.shardCount){
      const q=r.shard as Rarity
      p.shards[q]+=r.shardCount
      shards.push(equipment.rarity[q].name+'碎片 ×'+r.shardCount)
    }
  }
  earn(p,gold)
  save(p)
  const entry:Entry={score,wave,seed,date:new Date().toISOString(),name:p.playerName}
  return {mode,entry,best,gold,shards,asking:qualifies(mode,entry)}
}
