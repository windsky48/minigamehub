import {settings,setMasterVolume,setSfxVolume,mute} from '../audio/audio'
import {seed} from '../core/random'
import {reset} from '../core/save'
import {loadData} from '../core/config'
import type {Input} from '../core/input'
import type {Button} from './hud'
import {header} from './mainMenu'
import {label,box,gold,mint} from './art'
const {palette:{pages:l,ui},equipment:{limits}}=loadData(),a=l.settings
export class Settings{
  confirm=false
  draw(input:Input,b:Button,back:()=>void){
    header('设置',b,back)
    if(this.confirm){
      label('永久清空进度和装备？排行榜和音量设置将保留。',l.cx,a.sound,ui.danger)
      b(a.yes,a.confirm,a.w,'确认重置',()=>{reset();back()},ui.danger)
      b(a.no,a.confirm,a.w,'取消',()=>this.confirm=false)
      return
    }
    function slider(name:string,y:number,v:number,set:(n:number)=>void){
      label(name,a.label,y)
      box(a.x,y,a.width,a.h,ui.edge)
      box(a.x,y,a.width*v,a.h,mint)
      box(a.x+a.width*v,y-a.h,a.h,a.h+a.offset,gold)
      label(Math.round(v*limits.percent)+'%',a.percent,y)
      input.slider(a.x,y-a.offset,a.width,a.offset+a.offset,set)
    }
    slider('主音量',a.main,settings.master,setMasterVolume)
    slider('音效音量',a.sound,settings.sfx,setSfxVolume)
    b(a.x,a.mute,a.width,settings.mute?'静音 · 开':'静音 · 关',()=>mute(!settings.mute))
    label('SEED   '+seed.slice(0,a.seedChars),l.cx,a.seed,ui.muted)
    b(a.x,a.reset,a.width,'重置存档',()=>this.confirm=true,ui.danger)
    label('PIXEL NIGHTWATCH   '+l.version,l.cx,a.version,gold)
  }
}
