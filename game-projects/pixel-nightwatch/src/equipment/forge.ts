import {emit} from '../core/events'
import {playSfx} from '../audio/audio'
import {loadData} from '../core/config'
import {random} from '../core/random'
import {save,type Profile} from '../core/save'
import {createEquipment,qualities,type Rarity,type Slot,type Equipment} from './equipment'
import {canUpgrade,canStar,upgradeCost,starCost} from './upgrade'
import {promote,reroll,rerollCost} from './affix'
const {equipment,drops}=loadData()
export function craftCost(q:Rarity){
  const m=equipment.rarity[q].costMul
  return {gold:Math.floor(m*drops.craftCost.goldBase),shards:Math.floor(m*drops.craftCost.shardBase)}
}
export function grant(p:Profile,slot:Slot,q:Rarity){
  const item=createEquipment(slot,q,'gear-'+ ++p.serial,random)
  p.bag.items.push(item)
  return item
}
export function canCraft(p:Profile,q:Rarity){
  const c=craftCost(q)
  return p.blueprints[q]>0&&p.gold>=c.gold&&qualities.reduce((n,k)=>n+p.shards[k],0)>=c.shards
}
export function craft(p:Profile,slot:Slot,q:Rarity){
  if(!canCraft(p,q))return
  const c=craftCost(q)
  p.gold-=c.gold;p.blueprints[q]--
  for(const k of qualities){const used=Math.min(p.shards[k],c.shards);p.shards[k]-=used;c.shards-=used}
  const item=grant(p,slot,q);save(p);return item
}
export type Action='upgrade'|'star'|'lock'|'reroll'|'wear'
export function change(p:Profile,e:Equipment,action:Action,index=0){
  const i=p.bag.items.indexOf(e);if(i<0)return
  const a=e.affixes[index],slots=p.bag.equipped
  let next={...e}
  if(action==='upgrade'){
    const c=upgradeCost(e)
    if(!canUpgrade(e)||p.gold<c.gold||p.parts<c.parts)return
    p.gold-=c.gold;p.parts-=c.parts;next.level++
  }else if(action==='star'){
    const price=starCost(e)
    if(!canStar(e)||p.parts<price)return
    p.parts-=price;next=promote(e,random(),random())
  }else if(action==='wear'){
    if(slots[e.slot]===e.id)delete slots[e.slot];else slots[e.slot]=e.id
  }else if(action==='lock'){
    if(!a)return
    next.affixes=e.affixes.map(v=>v===a?{...a,locked:!a.locked}:v)
  }else{
    const price=rerollCost(e)
    if(!a||a.locked||p.parts<price)return
    next=reroll(e,index,random());p.parts-=price
  }
  p.bag.items[i]=next
  if(action==='reroll'){
    if(e.rarity==='orange')p.rerollOrangeAffix=true
    playSfx('reroll_ok')
  }else if(action==='upgrade'||action==='star')playSfx('upgrade_ok')
  emit(action,p)
  save(p)
  return next
}
