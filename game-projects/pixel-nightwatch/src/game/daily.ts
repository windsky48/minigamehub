import {loadData} from '../core/config'
import {seeded} from '../core/random'
import type {Kind} from './tower'
import type {Group} from './endless'
import type {Profile} from '../core/save'
const {daily:d}=loadData()
export type DailyState={date:string,seed:string,affixes:string[],cleared:boolean}
export function generateDailyState(date:string,seed:string):DailyState{
  const roll=seeded(seed),pool=d.affixPool.map(a=>a.id),affixes:string[]=[]
  while(affixes.length<d.affixCount)affixes.push(pool.splice(Math.floor(roll()*pool.length),1)[0])
  return {date,seed,affixes,cleared:false}
}
export function day(now=new Date()){
  const local=new Date(now)
  if(local.getHours()<d.resetHour)local.setDate(local.getDate()-1)
  const pad=(n:number)=>String(n).padStart(d.dateWidth,'0')
  const year=String(local.getFullYear()),month=pad(local.getMonth()+1),date=pad(local.getDate())
  return {date:[year,month,date].join('-'),seed:d.seedRule.replace('YYYY',year).replace('MM',month).replace('DD',date)}
}
export function refreshDaily(p:Profile,now=new Date()){
  const {date,seed}=day(now)
  const next=generateDailyState(date,seed)
  if(p.dailyState.date===date&&p.dailyState.seed===seed){
    if(next.affixes.join()===p.dailyState.affixes.join())return false
    next.cleared=p.dailyState.cleared
  }
  p.dailyState=next
  return true
}
type Multipliers=Partial<Record<Kind,number>>
export function modifiers(ids:string[]=[]){
  const affixes=ids.map(id=>d.affixPool.find(a=>a.id===id)!).filter(Boolean)
  const result={affixes,hp:1,speed:1,cost:1,gold:1,disabled:'',boss:d.waves.waveCount,
    damage:{} as Multipliers,rate:{} as Multipliers}
  function merge(out:Multipliers,values?:Multipliers){
    if(values)for(const k of Object.keys(values) as Kind[])out[k]=(out[k]??1)*values[k]!
  }
  for(const {effect:a} of affixes){
    result.hp*=a.enemyHpMul??1
    result.speed*=a.enemySpeedMul??1
    result.cost*=a.towerCostMul??1
    result.gold*=a.goldMul??1
    result.disabled=a.disableSlot??result.disabled
    result.boss=Math.min(a.bossWaveOverride??result.boss,d.waves.waveCount)
    merge(result.damage,a.towerDamageMul)
    merge(result.rate,a.towerSpeedMul)
  }
  return result
}
export type Mods=ReturnType<typeof modifiers>
export function dailyWave(wave:number,seed:string,bossWave:number):Group[]{
  const w=d.waves,roll=seeded(seed+'-wave-'+wave)
  const count=w.base+w.step*(wave-1)
  return Array.from({length:count},(_,i)=>{
    const isBoss=wave===bossWave&&i===count-1
    const type=isBoss?'boss':w.types[Math.floor(roll()*w.types.length)]
    return {type,count:1,delay:i*w.interval,interval:w.interval,isBoss,isElite:!isBoss&&!i&&wave%w.eliteEvery===0}
  })
}
