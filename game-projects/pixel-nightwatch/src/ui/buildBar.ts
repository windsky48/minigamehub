import type {Button} from './hud'
import type {Scene} from '../core/scene'
import {label,gold} from './art'
import {rules,towers} from '../data/config'
import {kinds} from '../game/tower'
export function buildBar(s:Scene,b:Button){
  kinds.forEach((k,i)=>{
    const d=towers[k],a=d.levels[0]
    b(3+i*83,249,80,(s.selectedKind===k?'◆ ':'')+d.name+' '+s.cost(k),()=>s.choose(k),a.color)
  })
  const w=s.wave
  if(w.running)label('待出场 '+w.remaining,408,258,gold)
  else if(w.index)label('+'+rules.bonus+' 金  '+Math.ceil(w.timer)+' 秒',408,258,gold)
  else b(339,249,137,'开始第 '+s.number+' 波',()=>w.start())
}
