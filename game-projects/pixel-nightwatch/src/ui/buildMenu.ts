import type {Scene} from '../core/scene'
import type {Button} from './hud'
import {label,gold} from './art'
import {towers} from '../data/config'
export function buildMenu(s:Scene,b:Button){
  const t=s.tower, cost=t?t.next:s.cost(s.selectedKind)
  label(towers[t?.kind??s.selectedKind].name+' Lv.'+(t?.level??1)+'  攻击 '+Math.round(t?.stats.damage??towers[s.selectedKind].levels[0].damage*(s.mods.damage[s.selectedKind]??1)),78,258)
  if(cost!==undefined){
    const ok=s.wallet.gold>=cost
    b(161,249,115,(ok?(t?'升级 ':'建造 '):'金币不足 ')+cost,()=>s.buy(),ok?gold:'#ff9079')
  }else label('已满级',216,258,gold)
  if(t)b(287,249,103,'出售 +'+t.refund,()=>s.sell())
  b(401,249,73,'取消',()=>s.select())
}
