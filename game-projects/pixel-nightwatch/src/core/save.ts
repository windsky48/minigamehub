import {day,refreshDaily,type DailyState} from '../game/daily'
import {loadData} from './config'
import {createEquipment,slots,qualities,type Rarity} from '../equipment/equipment'
import type {Bag} from '../equipment/inventory'
import {seeded} from './random'
import {emit} from './events'
import {storageKeys,legacyStorageKeys} from './storageKeys'
const key=storageKeys.save
const {drops:{start},equipment:{limits},levels:{levels}}=loadData()
const counts=(amount:number)=>Object.fromEntries(qualities.map(q=>[q,amount])) as Record<Rarity,number>
function fresh(){
  const random=seeded(start.gear)
  const bag:Bag={items:[],equipped:{}}
  for(const slot of slots)bag.items.push(createEquipment(slot,start.gear as Rarity,slot,random))
  return {supply:{tickets:0,misses:0,last:''},endless:{bestScore:0,bestWave:0,totalRuns:0},playerName:loadData().leaderboard.defaultName,
    dailyState:{date:'',seed:'',affixes:[],cleared:false} as DailyState,
    version:limits.version,best:0,gold:window.hubPersonal?.gold??start.gold,lastLevel:levels[0].id,parts:window.hubPersonal?.parts??start.parts,
    shards:counts(start.shards),blueprints:counts(0),bag,serial:0,
    levelStars:{} as Record<string,number>,firstClearDone:{} as Record<string,boolean>,
    chestClaimed:{} as Record<string,boolean>,boss:{} as Record<string,boolean>,
    achievements:{} as Record<string,{unlocked:boolean,claimedAt:number}>,
    killCount:0,totalGoldEarned:0,totalLevelsCleared:0,noLeakClear:false,rerollOrangeAffix:false}
}
export type Profile=ReturnType<typeof fresh> & {hubReceipts?:string[]}
export function save(data:Profile){
  try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}
}
export function reset(){
  const p=fresh()
  try{localStorage.removeItem(legacyStorageKeys.best)}catch{}
  refreshDaily(p)
  emit('reset',p)
  save(p)
  return p
}
export function read():Profile{
  let raw,legacy=0
  try{
    legacy=Number(localStorage.getItem(legacyStorageKeys.best))||0
    const current=localStorage.getItem(key)
    const old=current===null?localStorage.getItem(legacyStorageKeys.save):null
    raw=JSON.parse(current??old??'null')
    if(current===null&&old!==null)localStorage.setItem(key,old)
  }catch{raw=null}
  const p=migrate(raw,legacy,day().date)
  if(refreshDaily(p)||raw?.version!==limits.version)save(p)
  return p
}
type Old=Omit<Partial<Profile>,'shards'> & {
  unlocked?:number,clears?:Record<string,number>,chests?:Record<string,boolean>,
  shards?:number|Profile['shards'],blueprint?:boolean
}
export function migrate(raw:Old|null,legacy=0,today=""):Profile{
  const p=fresh()
  if(!raw){p.best=legacy;return p}
  const cfg=loadData().lottery
  if(!raw.supply){
    p.supply.tickets=Object.values(raw.firstClearDone??raw.levelStars??{}).filter(Boolean).length*cfg.chapterTicket
    if(raw.dailyState?.cleared&&raw.dailyState.date===today)p.supply.tickets+=cfg.dailyTicket
  }
  if(raw.levelStars||raw.achievements||raw.version===limits.version)return {...p,...structuredClone(raw),version:limits.version} as Profile
  p.gold=raw.gold??p.gold
  p.best=Math.max(legacy,raw.best??0)
  p.parts=raw.parts??0
  p.serial=raw.serial??0
  if(raw.bag?.items.length)p.bag=structuredClone(raw.bag)
  if(typeof raw.shards==='number')p.shards.white+=raw.shards
  else Object.assign(p.shards,raw.shards)
  Object.assign(p.blueprints,raw.blueprints)
  if(raw.blueprint)p.blueprints.purple++
  levels.forEach(({id},i)=>{
    const n=i+1
    if(raw.clears?.[id]||raw.clears?.[n]||n<(raw.unlocked??1)){
      p.supply.tickets+=cfg.chapterTicket;p.levelStars[id]=1;p.firstClearDone[id]=true;p.totalLevelsCleared++
      p.lastLevel=(levels[n]??levels[i]).id
    }
    if(raw.boss?.[id]||raw.boss?.[n]||(!i&&raw.blueprint))p.boss[id]=true
    if(raw.chests?.[id]||raw.chests?.[n])p.chestClaimed[id]=true
  })
  return p
}
