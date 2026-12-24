import {loadData} from '../core/config'
import {storageKeys,legacyStorageKeys} from '../core/storageKeys'
export type Mode='endless'|'daily'
export type Entry={score:number,wave:number,date:string,seed:string,name:string}
const key=storageKeys.leaderboard
const {leaderboard:cfg}=loadData()
export const player=(name:string)=>Array.from(name.trim()||cfg.defaultName).slice(0,cfg.maxNameLength).join('')
function compare(a:Entry,b:Entry){
  return b.score-a.score||b.wave-a.wave||a.date.localeCompare(b.date)
}
function keep(mode:Mode,list:Entry[]){
  if(mode==='daily')list.sort((a,b)=>b.seed.localeCompare(a.seed)||compare(a,b))
  else list.sort(compare)
  return list.slice(0,cfg.keepPerMode).sort(compare)
}
function read(){
  const data:Record<Mode,Entry[]>={endless:[],daily:[]}
  try{
    const current=localStorage.getItem(key)
    const old=current===null?localStorage.getItem(legacyStorageKeys.leaderboard):null
    const raw=JSON.parse(current??old??'{}')
    if(current===null&&old!==null)localStorage.setItem(key,old)
    for(const mode of cfg.modes as Mode[]){
      if(Array.isArray(raw[mode]))data[mode]=keep(mode,raw[mode].filter((e:Entry)=>e&&
        Number.isFinite(e.score)&&Number.isFinite(e.wave)&&typeof e.name==='string'&&
        typeof e.date==='string'&&typeof e.seed==='string'))
    }
  }catch{}
  return data
}
export function getEntries(mode:Mode){return read()[mode]}
export function qualifies(mode:Mode,entry:Entry){return keep(mode,[...getEntries(mode),entry]).includes(entry)}
export function tryInsert(mode:Mode,entry:Entry):boolean{
  const data=read(),item={...entry,name:player(entry.name)}
  data[mode]=keep(mode,[...data[mode],item])
  if(!data[mode].includes(item))return false
  try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}
}
export function clear(){try{localStorage.removeItem(key)}catch{}}
