import {loadData} from '../core/config'
import {on} from '../core/events'
import {save,type Profile} from '../core/save'
import {chapter,stages,earn} from '../game/levels'
import type {Rarity} from '../equipment/equipment'
const {achievements:config,fx}=loadData()
export const goals=config.achievements
export function progress(p:Profile,cond:string){
  const [key,limit]=cond.split('>=')
  const max=(field:'level'|'star')=>p.bag.items.reduce((m,e)=>Math.max(m,e[field]),0)
  switch(key){
    case 'killCount':return [p.killCount,Number(limit)]
    case 'equipStar':return [max('star'),Number(limit)]
    case 'equipLevel':return [max('level'),Number(limit)]
    case 'allThreeStar':return [stages.filter(l=>p.levelStars[l.id]===chapter.stars.three).length,stages.length]
    case 'clearAnyLevel':return [Number(p.totalLevelsCleared>0),1]
    case 'rerollOrangeAffix':return [Number(p.rerollOrangeAffix),1]
    case 'noLeakClear':return [Number(p.noLeakClear),1]
    default:throw Error('achievements.json 条件错误 '+cond)
  }
}
const pending:string[]=[]
let time=0,elapsed=0
export function checkGoals(p:Profile){
  for(const g of goals){
    if(p.achievements[g.id]?.unlocked)continue
    const [value,goal]=progress(p,g.cond)
    if(value<goal)continue
    p.achievements[g.id]={unlocked:true,claimedAt:Date.now()}
    earn(p,g.reward.gold??0)
    if(g.reward.shard)p.shards[g.reward.shard as Rarity]+=g.reward.shardCount!
    pending.push(g.name)
    save(p)
  }
}
export function listen(){
  const stops=['kill','clear','upgrade','star','reroll'].map(key=>on(key,checkGoals))
  stops.push(on('reset',()=>{pending.length=0;time=elapsed=0}))
  return ()=>stops.forEach(stop=>stop())
}
export function updateGoals(p:Profile,dt:number){
  elapsed+=dt*fx.ms
  if(elapsed>=config.checkIntervalMs){elapsed=0;checkGoals(p)}
  if(pending.length&&(time+=dt)>=config.toast){pending.shift();time=0}
}
export const toast=()=>pending[0]
