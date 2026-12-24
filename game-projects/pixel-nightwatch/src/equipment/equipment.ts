import {rollAffix} from './affix'
import {loadData} from '../core/config'
export type Slot='weapon'|'armor'|'accessory'
export type Rarity='white'|'green'|'blue'|'purple'|'orange'
export type Affix={stat:string,value:number,locked:boolean}
export type Equipment={id:string,name:string,slot:Slot,rarity:Rarity,baseAtk:number,baseDef:number,baseHp:number,level:number,star:number,affixes:Affix[]}
export const slots:Slot[]=['weapon','armor','accessory']
export const qualities=Object.keys(loadData().equipment.rarity) as Rarity[]
export function createEquipment(slot:Slot,rarity:Rarity,id:string,random:()=>number):Equipment{
  const c=loadData().equipment,r=c.rarity[rarity],base=c.baseStats[slot]*r.mult
  return{id,name:({weapon:'守夜步枪',armor:'守夜护甲',accessory:'守夜徽章'})[slot],slot,rarity,baseAtk:slot==='weapon'?base:0,baseDef:slot==='armor'?base:0,baseHp:slot==='accessory'?base:0,level:1,star:0,affixes:Array.from({length:r.affixCount},()=>rollAffix(rarity,random(),random()))}
}
