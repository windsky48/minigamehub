import {loadData} from '../core/config'
import type {Profile} from '../core/save'
import type {Page} from '../core/scene'
import {available,stages,chapter} from '../game/levels'
import {goals,progress,toast} from '../achievements/achievement'
import {box,label,panel,gold,c,mint} from './art'
import type {Button} from './hud'
import {screen} from '../data/config'
const {palette:{ui,pages:l},equipment}=loadData()
export function header(title:string,b:Button,back:()=>void){
  box(0,0,screen.width,screen.height,ui.sky)
  label(title,l.cx,l.top,mint)
  b(l.back,l.edge,l.backW,'返回',back)
}
export function mainMenu(p:Profile,b:Button,go:(page:Page,id?:string)=>void){
  const a=l.home
  box(0,0,screen.width,screen.height,ui.sky)
  panel(a.x,a.y,a.w,a.h,ui.edge)
  box(a.split,a.y,a.line,a.h,ui.edge)
  for(const [x,y] of a.stars)box(x,y,1,1,ui.text)
  for(let dy=0;dy<a.moonSize;dy++){
    const radius=a.moonSize/2
    const span=Math.floor(Math.sqrt(radius**2-(dy-radius)**2))
    box(a.moonX+radius-span,a.moonY+dy,span+span,1,ui.moon)
  }
  a.skyline.forEach((h,i)=>{
    const x=a.x+1+i*a.block
    box(x,a.base-h,a.block-1,h,i%2?ui.edge:ui.card)
    for(let y=a.base-h+l.edge;y<a.base-l.edge;y+=a.pitch){
      box(x+l.edge,y,a.window,a.window,(i+y)%a.window?ui.sky:gold)
    }
  })
  c.font='bold '+a.font+'px monospace'
  c.textAlign='center';c.fillStyle=ui.accent
  c.fillText('像素守夜人',a.titleX,a.titleY)
  label('P I X E L   N I G H T W A T C H',a.titleX,a.sub,gold)
  label('第 '+chapter.chapter+' 章   /   '+Object.keys(p.levelStars).length+' 关已守住',a.titleX,a.stats)
  label('金币 '+p.gold+'    击杀 '+p.killCount,a.titleX,a.strip,ui.muted)
  const next=stages.find(v=>available(p,v)&&!p.levelStars[v.id])??stages.find(v=>v.id===p.lastLevel)??stages[0]
  const buttons:[string,Page][]=[['继续游戏  '+next.id,'battle'],['关卡选择','levels'],['无尽模式','endless'],['每日挑战 '+p.dailyState.date+(p.dailyState.cleared?' ✓':''),'daily'],['排行榜','leaderboard'],['补给站 · '+p.supply.tickets+'券','lottery'],['装备工坊','workshop'],['成就','goals'],['设置','settings']]
  buttons.forEach(([name,page],i)=>b(a.btn,a.start+a.step*i,a.width,name,()=>go(page,next.id),page==='endless'||page==='daily'?ui[page]:i?ui.accent:gold))
}
export function achievements(p:Profile,b:Button,back:()=>void){
  header('成就  /  '+Object.keys(p.achievements).length+' · '+goals.length,b,back)
  const a=l.goals
  goals.forEach((g,i)=>{
    const y=a.y+i*a.step,r=g.reward,done=p.achievements[g.id]?.unlocked
    const [n,max]=progress(p,g.cond)
    box(a.x,y,a.w,a.h,ui.card)
    label(g.name,a.name,y+a.offset,done?gold:ui.text)
    label(g.desc,a.desc,y+a.offset)
    const q=r.shard as keyof typeof equipment.rarity
    label((r.gold?r.gold+'金 ':'')+(q?equipment.rarity[q].name+'碎片×'+r.shardCount:''),a.reward,y+a.offset,gold)
    label(done?'奖励已领取':n+'/'+max,a.status,y+a.offset,done?mint:ui.muted)
  })
}
export function notification(){
  const name=toast(),a=l.hud
  if(!name)return
  panel(a.toastX,a.toastY,a.toastW,a.h,gold)
  label('成就 · '+name,a.toastCenter,a.toastY+a.offset,gold)
}
