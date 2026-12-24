import type {Input} from '../core/input'
import type {Profile} from '../core/save'
import type {Button} from './hud'
import {label,panel,mint} from './art'
import {header} from './mainMenu'
import {loadData} from '../core/config'
import {available,stages,chapter} from '../game/levels'
import {canClaim,claim} from '../game/economy'
const {palette:{pages:{cards:a},ui}}=loadData()
export const stars=(n:number)=>'★'.repeat(n)+'☆'.repeat(chapter.stars.three-n)
export function levelSelect(p:Profile,input:Input,b:Button,start:(id:string)=>void,back:()=>void,endless:()=>void){
  header('第 '+chapter.chapter+' 章    /    选择守夜地点',b,back)
  const l=loadData().palette.pages
  if(stages.every(v=>p.levelStars[v.id]))b(l.edge,l.edge,l.backW,'无尽模式',endless,ui.endless)
  stages.forEach((l,i)=>{
    const y=a.y+a.step*i,open=available(p,l),col=open?mint:ui.locked
    panel(a.x,y,a.w,a.h,col)
    label(l.id,a.id,y+a.offset,col)
    label(l.name,a.name,y+a.offset,open?ui.text:col)
    label(stars(p.levelStars[l.id]??0),a.stars,y+a.offset,open?ui.star:col)
    label('推荐 '+l.recommendPower,a.power,y+a.offset,col)
    if(open)input.bind(a.x,y,a.claim-a.x,a.h,()=>start(l.id))
    if(!open)label('🔒 锁定',a.state,y+a.offset,col)
    else if(canClaim(p,l))b(a.claim,y+a.dy,a.width,'领取宝箱',()=>claim(p,l),ui.star)
    else b(a.claim,y+a.dy,a.width,'进入 ▶',()=>start(l.id))
  })
}
