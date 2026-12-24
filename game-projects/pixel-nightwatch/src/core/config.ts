import daily from '../data/daily.json'
import endless from '../data/endless.json'
import leaderboard from '../data/leaderboard.json'
import levels from '../data/levels.json'
import audio from '../data/audio.json'
import achievements from '../data/achievements.json'
import fx from '../data/fx.json'
export type Manifest={basePath:string,tileSize:number,bossSize:number,fallback:string,sprites:Record<string,string>}
const raw=Object.values(import.meta.glob<string>('../data/sprites.json',{query:'?raw',import:'default',eager:true}))[0]
function manifest():Manifest|undefined{
  if(!raw?.trim())return
  try{
    const m=JSON.parse(raw)
    if(!m||!Object.keys(m).length)return
    check(m,{basePath:'string',tileSize:'number',bossSize:'number',fallback:'string',sprites:{}},'sprites.json')
    if(!m.sprites||typeof m.sprites!=='object'||Array.isArray(m.sprites)||Object.values(m.sprites).some(p=>typeof p!=='string'))throw Error()
    return m
  }catch{throw Error('sprites.json 清单错误')}
}
import equipment from '../data/equipment.json'
import drops from '../data/drops.json'
import palette from '../data/palette.json'
import waves from '../data/waves.json'
import enemies from '../data/enemies.json'
import towers from '../data/towers.json'
import combat from '../data/combat.json'
import {schema} from './schema'
import lottery from "../data/lottery.json"
const data={lottery,daily,endless,leaderboard,levels,audio,achievements,fx,sprites:manifest(),equipment,drops,palette,waves,enemies,towers,combat}
let ready=false
function check(value:unknown,shape:unknown,path:string){
  if(typeof shape==='string'){
    if(typeof value!==shape||typeof value==='number'&&!Number.isFinite(value))
      throw Error(path+' 缺失或类型错误')
  }else if(Array.isArray(shape)){
    if(!Array.isArray(value)||!value.length)throw Error(path+' 缺少数据')
    value.forEach((v,i)=>check(v,shape[0],path+'['+i+']'))
  }else{
    for(const [k,s] of Object.entries(shape as object))
      check((value as Record<string,unknown>)?.[k],s,path+'.'+k)
  }
}
export function loadData(){
  if(!ready){
    for(const key of Object.keys(schema) as (keyof typeof schema)[])
      check(data[key],schema[key],key+'.json')
    for(const r of Object.values(equipment.rarity)){
      if(r.affixRange[1]===undefined||r.affixRange[1]<r.affixRange[0]||r.affixCount>r.maxAffixes)
        throw Error('equipment.json 品质范围错误')
    }
    for(const name of 'critRate critDamage attackSpeed penetration splashRange bossDamage damageReduce baseHpMax slowDuration poisonStacks'.split(' '))
      if(!equipment.affixPool.some(a=>a.stat===name))throw Error('equipment.json 缺少 '+name)
    for(const q of [...drops.normalDrop.qualities,...drops.bossDrop.qualities,drops.start.gear,
      drops.eliteRule.quality])
      if(!Object.hasOwn(equipment.rarity,q))throw Error('drops.json 品质错误 '+q)
    for(const level of levels.levels){
      const list=waves.levels[level.id as keyof typeof waves.levels]
      if(!list||list.length!==level.waveCount)throw Error('waves.json 波次不匹配 '+level.id)
      for(const row of list)for(const g of row)
        if(!(g.type in enemies)||g.isBoss!==(g.type==='boss'))throw Error('waves.json 敌人或首领标记错误')
      for(const q of [level.firstClear.shard,level.chest.rarity])
        if(!(q in equipment.rarity))throw Error('levels.json 奖励品质错误')
    }
    for(const g of achievements.achievements){
      const r=g.reward
      if(!r||(!r.gold&&!r.shard)||r.gold!==undefined&&!Number.isFinite(r.gold)||
        r.shard&&(!(r.shard in equipment.rarity)||!Number.isFinite(r.shardCount)))
        throw Error('achievements.json 奖励错误 '+g.id)
    }
    if(!Number.isInteger(daily.affixCount)||daily.affixCount<0||
      new Set(daily.affixPool.map(a=>a.id)).size!==daily.affixPool.length||
      !Number.isInteger(daily.waves.waveCount)||daily.affixCount>daily.affixPool.length||daily.waves.waveCount<1||
      daily.waves.types.some(k=>!(k in enemies)))throw Error('daily.json 波次或词缀数量错误')
    for(const a of daily.affixPool)if(!a.effect||!Object.keys(a.effect).length)
      throw Error('daily.json 缺少词缀效果 '+a.id)
    if(!endless.eliteEveryNWaves||!endless.bossEveryNWaves||!endless.runReward.tiers.some(t=>t.minScore===0))
      throw Error('endless.json 波次间隔或奖励档位错误')
    for(const reward of [daily.reward,daily.firstClearBonus,...endless.runReward.tiers])
      if(!Object.hasOwn(equipment.rarity,reward.shard))throw Error('daily.json / endless.json 未知碎片 '+reward.shard)
    if(leaderboard.pageSize<1||leaderboard.keepPerMode<1)throw Error('leaderboard.json 容量错误')
    const positive=(n:number)=>Number.isSafeInteger(n)&&n>0
    if(![lottery.cost,lottery.guarantee,lottery.chapterTicket,lottery.dailyTicket].every(positive)||
      !lottery.pool.some(r=>r.premium)||lottery.pool.some(r=>!positive(r.weight)||!positive(r.amount)||
      !['gold','parts',...Object.keys(equipment.rarity)].includes(r.key)))throw Error('lottery.json 奖池或消耗配置错误')
    ready=true
  }
  return data
}
