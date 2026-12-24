import {buffs} from './leaderboard'
import type {Scene} from '../core/scene'
import {loadData} from '../core/config'
import {box,label,panel,c,gold} from './art'
const {fx,palette:{pages:{hud:a,cx},ui}}=loadData()
export function feedback(s:Scene){
  for(const p of s.feedback.particles.active){
    const size=p.coin?fx.coinSize:fx.chip
    if(!p.coin)c.globalAlpha=1-p.age/fx.fade
    box(p.x,p.y,size,size,p.coin?gold:p.color)
    c.globalAlpha=1
  }
  const boss=s.enemies.find(e=>e.kind==='boss')
  if(boss){
    box(a.bossX,a.bossY,a.bossW,a.bossH,ui.sky)
    box(a.bossX,a.bossY,a.bossW*boss.hp/boss.maxHp,a.bossH,ui.danger)
  }
  const t=s.wave.banner
  if(t>0){
    if(s.mode==='daily'&&!s.wave.index)buffs(s)
    const y=Math.round(Math.min(1,t/fx.slide,(fx.banner-t)/fx.slide)*(a.bannerY+a.h)-a.h)
    const col=s.wave.boss?ui.danger:gold
    panel(a.bannerX,y,a.bannerW,a.h,col)
    label(s.wave.boss?'BOSS 来袭':'第 '+s.number+' 波',cx,y+a.offset,col)
  }
}
