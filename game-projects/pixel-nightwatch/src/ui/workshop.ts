import type {Input} from '../core/input'
import {reset,type Profile} from '../core/save'
import {change,craft,craftCost,canCraft,type Action} from '../equipment/forge'
import {mainStat,upgradeCost,starCost,canUpgrade,canStar} from '../equipment/upgrade'
import {rerollCost,definition} from '../equipment/affix'
import {qualities,slots,type Equipment,type Slot} from '../equipment/equipment'
import {loadData} from '../core/config'
import {screen} from '../data/config'
import {box,label,panel,gold} from './art'
import type {Button} from './hud'
const {palette,equipment:{rarity,limits},drops}=loadData()
const {layout:l,ui}=palette
const names={weapon:'武器',armor:'护甲',accessory:'饰品'}
const stat={weapon:'攻击 %',armor:'减伤 %',accessory:'生命'}
const fmt=(n:number)=>n.toFixed(limits.precision)
const plans=qualities.filter(q=>drops.bossDrop.qualities.includes(q)||q==='purple')
export class Workshop{
  slot:Slot='weapon'
  page=0
  affix=0
  flash=0
  message=''
  confirm=false
  plan=0
  constructor(private p:Profile){
    this.plan=Math.max(0,plans.findIndex(q=>p.blueprints[q]>0))
    this.select(this.slot)
  }
  tick(dt:number){this.flash=Math.max(0,this.flash-dt)}
  get list(){return this.p.bag.items.filter(e=>e.slot===this.slot)}
  select(slot:Slot){
    this.slot=slot
    this.page=Math.max(0,this.list.findIndex(e=>e.id===this.p.bag.equipped[slot]))
    this.affix=0
  }
  notify(text:string){this.message=text;this.flash=l.feedback}
  action(e:Equipment,op:Action){
    const before=mainStat(e),a=e.affixes[this.affix]
    const n=change(this.p,e,op,this.affix)
    if(!n)return
    if(op==='reroll')this.notify(definition(a.stat)._comment+' '+a.value+' → '+n.affixes[this.affix].value)
    else if(op==='star'||op==='upgrade')this.notify('主属性 '+fmt(before)+' → '+fmt(mainStat(n)))
    else this.notify('已保存')
  }
  draw(input:Input,b:Button,close:()=>void){
    const p=this.p,bag=p.bag,list=this.list,e=list[this.page]
    box(0,0,screen.width,screen.height,ui.panel)
    label('装 备 工 坊   /   背包 '+bag.items.length,l.detailX,l.title,gold)
    b(l.backX,l.header,l.backW,'返回',close)
    b(l.resetX,l.header,l.resetW,'重置存档',()=>this.confirm=true,ui.danger)
    slots.forEach((slot,i)=>{
      const worn=bag.items.find(v=>v.id===bag.equipped[slot]),y=l.slotY+i*l.slotStep
      const col=worn?palette.rarity[worn.rarity]:ui.edge
      panel(l.left,y,l.slotWidth,l.cardH,col)
      label((slot===this.slot?'▶ ':'')+names[slot]+'  '+(worn?'Lv.'+worn.level+' ★'+worn.star:'空'),l.navCenter,y+l.lineA,palette.slot[slot])
      label(worn?worn.name:'未穿戴',l.navCenter,y+l.lineB,worn?col:ui.muted)
      input.bind(l.left,y,l.slotWidth,l.cardH,()=>this.select(slot))
    })
    const turn=(delta:number)=>{if(list.length)this.page=(this.page+delta+list.length)%list.length;this.affix=0}
    b(l.left,l.navY,l.navWidth,'◀',()=>turn(-1))
    b(l.navRight,l.navY,l.navWidth,'▶',()=>turn(1))
    label((e?this.page+1:0)+'/'+list.length,l.navCenter,l.navY+l.lineA)
    label('同槽背包翻页',l.navCenter,l.equipY,ui.muted)
    const q=plans[this.plan],price=craftCost(q),ok=canCraft(p,q)
    b(l.left,l.craftY,l.slotWidth,rarity[q].name+'图纸 ×'+p.blueprints[q]+'  切换',()=>{
      this.plan=(this.plan+1)%plans.length
    },palette.rarity[q])
    b(l.mid,l.craftY,l.craftW,'合成'+names[this.slot]+'  '+price.gold+'金 '+price.shards+'碎片',()=>{
      const item=craft(p,this.slot,q)
      if(item){this.page=this.list.length-1;this.affix=0;this.notify('合成 '+item.name)}
    },ok?gold:ui.muted)
    label('低品质碎片优先',l.actionCenter,l.craftY+l.lineA,ui.muted)
    label('金币 '+p.gold+'    零件 '+p.parts+'    碎片   '+qualities.map(k=>rarity[k].name+' '+p.shards[k]).join('   '),l.detailX,l.footer,ui.text)
    if(e)this.details(e,b)
    else label('当前槽位暂无装备',l.detailX,l.centerY)
    if(this.flash>0){
      const y=Math.round(l.noticeY+l.rise*this.flash/l.feedback)
      box(l.mid,y-l.lineA,l.craftW,l.rowStep,ui.panel)
      label(this.message,l.detailX,y,ui.success)
    }
    if(this.confirm){
      input.clear()
      box(0,0,screen.width,screen.height,ui.panel)
      label('永久清空装备、资源和关卡进度？',l.detailX,l.centerY,ui.danger)
      b(l.confirmX,l.confirmY,l.resetW,'确认重置',()=>{reset();close()},ui.danger)
      b(l.cancelX,l.confirmY,l.resetW,'取消',()=>this.confirm=false)
    }
  }
  details(e:Equipment,b:Button){
    const p=this.p,a=e.affixes[this.affix],u=upgradeCost(e),s=starCost(e),r=rerollCost(e)
    const col=palette.rarity[e.rarity],worn=p.bag.equipped[e.slot]===e.id
    label(rarity[e.rarity].name+' · '+e.name+'  Lv.'+e.level+' ★'+e.star,l.detailX,l.slotY,this.flash?ui.success:col)
    label(stat[e.slot]+' '+fmt(mainStat(e))+(canUpgrade(e)?' → '+fmt(mainStat(e,e.level+1)):'  满级'),l.detailX,l.subtitle)
    if(!e.affixes.length)label('★ '+limits.unlockStars.join(' / ')+' 解锁词条',l.detailX,l.centerY,ui.muted)
    e.affixes.forEach((v,i)=>{
      const d=definition(v.stat)
      b(l.mid,l.firstRow+i*l.rowStep,l.craftW,(v.locked?'🔒':'◇')+' '+d._comment+'  '+fmt(v.value)+(d.unit==='%'?'%':''),
        ()=>this.affix=i,i===this.affix?gold:ui.muted)
    })
    let y=l.actionY
    const act=(op:Action,text:string,enabled:boolean)=>{
      b(l.right,y,l.buttonWidth,text,()=>{if(enabled)this.action(e,op)},enabled?ui.success:ui.muted)
      y+=l.actionStep
    }
    act('wear',worn?'卸下':'穿戴',true)
    act('upgrade',canUpgrade(e)?'升级 '+u.gold+'金 '+u.parts+'件':'已满级',canUpgrade(e)&&p.gold>=u.gold&&p.parts>=u.parts)
    act('star',canStar(e)?'升星 '+s+'件':'已满星',canStar(e)&&p.parts>=s)
    act('lock',a?.locked?'解锁所选':'锁定所选',!!a)
    act('reroll','洗练 '+r+'件',!!a&&!a.locked&&p.parts>=r)
    label('件 = 零件',l.actionCenter,y,ui.muted)
  }
}
