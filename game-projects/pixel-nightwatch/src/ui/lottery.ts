import {loadData} from '../core/config'
import type {Profile} from '../core/save'
import {drawReward,chances} from '../game/lottery'
import {header} from './mainMenu'
import {label,gold,mint} from './art'
import type {Button} from './hud'
const {lottery:cfg,equipment,palette:{ui}}=loadData(),a=cfg.layout
export class SupplyStation{
  private until=0
  private error=''
  draw(p:Profile,b:Button,home:()=>void,workshop:()=>void){
    header('守夜补给站',b,home)
    const s=p.supply,remaining=cfg.guarantee-s.misses
    label('补给券 '+s.tickets+'   ·   '+remaining+' 抽内必得蓝色或以上碎片',a.cx,a.summary,gold)
    const pool=chances(s.misses)
    pool.forEach(({reward,chance},i)=>label(reward.name+' ×'+reward.amount+'     '+
      (chance*equipment.limits.percent).toLocaleString()+'%',a.cx,a.row+i*a.step,reward.premium?gold:ui.text))
    const flash=performance.now()<this.until
    label(this.error||s.last||'每关首通、每日挑战首通可获得补给券',a.cx,a.note,flash?gold:mint)
    b(a.left,a.buttons,a.width,flash?'跳过揭晓':'单抽 · '+cfg.cost+' 券',()=>{
      if(flash){this.until=0;return}
      this.error=drawReward(p)
      if(!this.error)this.until=performance.now()+a.flash
    },s.tickets>=cfg.cost||flash?gold:ui.muted)
    b(a.right,a.buttons,a.width,'装备工坊',workshop)
  }
}
