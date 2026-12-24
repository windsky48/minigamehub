import type {Scene} from '../core/scene'
import type {Button} from './hud'
import {box,label,mint,gold,panel} from './art'
import {loadData} from '../core/config'
import {screen} from '../data/config'
import {canClaim,claim} from '../game/economy'
import {stages,available} from '../game/levels'
import {stars} from './levelSelect'
import type {Rarity} from '../equipment/equipment'
const {palette:{pages:{modal:a,cx},ui},equipment}=loadData()
export function modal(s:Scene,b:Button,start:(id:string)=>void,back:()=>void){
  const l=s.level,p=s.profile,r=l.firstClear,next=stages[stages.indexOf(l)+1]
  box(0,0,screen.width,screen.height,'#071323bb')
  panel(a.x,a.y,a.w,a.h,mint)
  label(l.name+'  /  '+(s.paused?'暂停守夜':s.won?'守夜成功':'基地失守'),cx,a.title,gold)
  label(s.result?stars(s.result.stars):'到达第 '+s.number+' 波',cx,a.stars,ui.star)
  label('击杀 '+s.kills+'   金币 +'+s.wallet.earned+'   碎片 +'+s.fragments,cx,a.summary)
  label(s.result?.first?'首通 +'+r.gold+' 金币 · '+equipment.rarity[r.shard as Rarity].name+'碎片 ×'+r.shardCount+' · 补给券 +'+loadData().lottery.chapterTicket:'基地 '+s.life+' / '+s.maxLife,cx,a.first,mint)
  label('掉落  '+(s.drop||'无'),cx,a.drop,gold)
  if(s.won&&canClaim(p,l))b(a.back,a.chest,a.large,'领取宝箱',()=>{
    const e=claim(p,l)
    if(e)s.drop+='  '+equipment.rarity[e.rarity].name+e.name
  },gold)
  else if(s.won&&p.chestClaimed[l.id])label('宝箱已领取',cx,a.chest,mint)
  b(a.retry,a.buttons,a.small,s.paused?'继续':'重试',s.paused?()=>s.pause():()=>start(l.id))
  b(a.back,a.buttons,a.large,'返回关卡选择',back,gold)
  if(s.won&&next&&available(p,next))b(a.next,a.buttons,a.small,'下一关',()=>start(next.id))
}
