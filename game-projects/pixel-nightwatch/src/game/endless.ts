import {loadData} from '../core/config'
const {endless:c}=loadData()
export type Group={type:string,count:number,delay:number,interval:number,isElite:boolean,isBoss:boolean}
export type WaveConfig={wave:number,hp:number,count:number,groups:Group[]}
export function generateEndlessWave(wave:number):WaveConfig{
  const delta=wave-c.startWave
  const hp=c.baseEnemyHp*c.hpGrowthPerWave**(delta+1)
  const count=Math.min(c.enemyCountCap,Math.floor(c.enemyCountBase+c.enemyCountPerWave*delta))
  const boss=wave%c.bossEveryNWaves===0
  const elite=wave%c.eliteEveryNWaves===0&&count>Number(boss)
  const groups:Group[]=[]
  function add(type:string,n:number,index:number,isElite=false){
    if(n>0)groups.push({type,count:n,delay:index*c.interval,interval:c.interval,isElite,isBoss:type==='boss'})
  }
  if(elite)add('normal',1,0,true)
  add('normal',count-Number(elite)-Number(boss),Number(elite))
  if(boss)add('boss',1,count-1)
  return {wave,hp,count,groups}
}
