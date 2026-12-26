import {loadData} from '../core/config'
import {box,label,ink,mint,gold,panel,white} from './art'
import type {Input} from '../core/input'
import {speeds,type Scene} from '../core/scene'
import {rules,screen} from '../data/config'
const {fx,palette:{ui,pages:{hud:a,cx}}}=loadData()
export type Button=(x:number,y:number,w:number,title:string,run:()=>void,color?:string)=>void
export function buttons(input:Input):Button{
  return (x,y,w,title,run,color=mint)=>{
    panel(x,y,w,a.buttonH,color)
    label(title,x+w/2,y+a.dy,color)
    input.bind(x,y,w,a.buttonH,run)
  }
}
export function hud(s:Scene,b:Button){
  box(0,0,screen.width,screen.bar,ink)
  box(0,screen.height-screen.bar,screen.width,screen.bar,ink)

  const mode=s.mode
  if(mode==='normal')label(s.level.id+' '+s.level.name,a.stageX,fx.coinY,mint)
  else label(mode==='daily'?s.mods.affixes.map(v=>'◆'+v.name[0]).join(' '):'无尽模式',a.stageX,fx.coinY,ui[mode])
  label('第 '+s.number+' 波'+(s.wave.boss?' BOSS':''),a.waveX,fx.coinY,s.wave.boss?'#ff9080':gold)
  if(mode==='endless')label('最高 '+s.profile.endless.bestScore,a.lifeX,fx.coinY,ui.endless)
  else label('基地 '+s.life+' / '+s.maxLife,a.lifeX,fx.coinY,'#ff9281')
  label('金币 '+s.wallet.gold,fx.coinX,fx.coinY-Math.round(fx.jump*s.feedback.bounce/fx.bounce),gold)
  label(mode==='normal'?'击杀 '+s.kills:'分 '+s.score.points,a.killsX,fx.coinY,white,52)
  if(s.noticeTime>0){panel(a.noteX,a.noteY,a.noteW,a.buttonH, gold);label(s.notice,cx,a.noteY+a.dy,gold)}
  b(a.pauseX-44,a.pauseY,40,s.speed+'×',()=>s.choosingSpeed=true,mint)
  b(a.pauseX,a.pauseY,a.pauseW,'暂停',()=>s.pause(),white)
}

export function speedMenu(scene:Scene,button:Button){
  box(0,0,screen.width,screen.height,'#071323bb')
  panel(100,56,280,158,mint)
  label('战斗速度',cx,75,gold)
  speeds.forEach((speed,index)=>{
    const x=114+(index%4)*64
    const y=92+Math.floor(index/4)*28
    button(x,y,60,speed+'×',()=>{
      scene.speed=speed
      scene.choosingSpeed=false
    },speed===scene.speed?gold:mint)
  })
  button(198,182,84,'取消',()=>scene.choosingSpeed=false,white)
}
