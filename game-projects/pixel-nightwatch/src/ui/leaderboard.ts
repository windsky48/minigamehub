import {loadData} from '../core/config'
import {save} from '../core/save'
import type {Scene} from '../core/scene'
import {getEntries,player,tryInsert,type Mode,type Entry} from '../leaderboard/leaderboard'
import {header} from './mainMenu'
import {canvas,label,panel,box,gold,mint} from './art'
import type {Button} from './hud'
const {leaderboard:cfg,palette:{challenge:{board:a,result:r,buff:f},pages:{cx},ui},daily}=loadData()
const titles={daily:'每日挑战',endless:'无尽模式'}
const fields=['rank','name','score','wave','date','seed']
const names=['名次','守夜人','分数','波次','日期','种子']
export class Board {
  page=0
  rows:Entry[]=[]
  constructor(public mode:Mode,private highlight?:Entry){this.change(mode)}
  change(mode:Mode){
    this.mode=mode
    this.rows=getEntries(mode)
    if(mode==='daily')this.rows.sort((x,y)=>y.seed.localeCompare(x.seed))
    this.page=Math.max(0,Math.floor(this.rows.findIndex(e=>this.current(e))/cfg.pageSize))
  }
  current(e:Entry){return this.highlight?.date===e.date&&this.highlight.seed===e.seed&&this.highlight.score===e.score}
  draw(b:Button,back:()=>void){
    header('本地排行榜',b,back)
    const mode=this.mode
    ;(cfg.modes as Mode[]).forEach((m,i)=>b(a.tabX+i*a.tabStep,a.tabY,a.tabW,titles[m],()=>this.change(m),m===mode?ui[m]:ui.muted))
    const drawRow=(values:string[],y:number,color:string)=>{
      fields.forEach((field,i)=>{
        if(field!=='name'&&!cfg.displayFields.includes(field))return
        label(values[i],a.cols[i],y,color,a.widths[i])
      })
    }
    drawRow(names,a.head,ui.muted)
    const offset=this.page*cfg.pageSize
    if(!this.rows.length)label('暂无记录 · 完成挑战后可登记成绩',cx,r.entry,ui.muted)
    this.rows.slice(offset,offset+cfg.pageSize).forEach((e,i)=>{
      const rank=offset+i+1-(mode==='daily'?this.rows.findIndex(x=>x.seed===e.seed):0)
      const y=a.row+i*a.step,active=this.current(e)
      box(a.margin,y-a.dy,canvas.width-a.margin-a.margin,a.height,active?ui.newRow:ui.card)
      const date=mode==='daily'?e.seed.replace(/^(\d{4})(\d{2})(\d{2})$/,'$1-$2-$3'):new Date(e.date).toLocaleDateString('sv-SE')
      drawRow([String(rank),e.name,String(e.score),String(e.wave),date,e.seed],y,rank===1?gold:ui.text)
    })
    const pages=Math.max(1,Math.ceil(this.rows.length/cfg.pageSize))
    label((mode==='daily'?'按日排名   ':'')+(this.page+1)+' / '+pages,cx,a.bottom+a.dy,mint)
    if(this.page)b(a.left,a.bottom,a.width,'上一页',()=>this.page--)
    if(this.page+1<pages)b(a.right,a.bottom,a.width,'下一页',()=>this.page++)
  }
}
let edit:HTMLInputElement|undefined
export function closeName(){edit?.remove();edit=undefined}
function nameBox(value:string,submit:()=>void){
  if(!edit){
    edit=document.createElement('input')
    edit.maxLength=cfg.maxNameLength
    edit.value=value
    edit.setAttribute('aria-label','输入名字')
    edit.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit()}
    document.body.append(edit)
    edit.focus()
    edit.select()
  }
  const rect=canvas.getBoundingClientRect(),scale=rect.width/canvas.width
  edit.style.cssText='position:fixed;box-sizing:border-box;text-align:center;background:'+ui.sky+';color:'+gold+
    ';border:solid 1px '+mint+';left:'+(rect.left+r.inputX*scale)+'px;top:'+(rect.top+r.inputY*scale)+
    'px;width:'+r.inputW*scale+'px;height:'+r.inputH*scale+'px;font-size:'+r.font*scale+'px'
}
export function buffs(s:Scene){
  panel(f.x,f.y,f.w,f.h,ui.daily)
  label('每日挑战   '+s.profile.dailyState.date+'   /   推荐战力 '+daily.waves.recommendPower,cx,f.title,ui.daily)
  s.mods.affixes.forEach((a,i)=>label(a.name+'   ·   '+a.desc,cx,f.start+i*f.gap))
  label('今日种子  '+s.runSeed,cx,f.hint,gold)
}
export function challenge(s:Scene,b:Button,home:()=>void,retry:()=>void,open:(e?:Entry)=>void){
  const mode=s.mode
  if(mode==='normal')return
  panel(r.x,r.y,r.w,r.h,ui[mode])
  const q=s.ranking
  label(titles[mode]+'   /   '+(s.preview?'今日词缀':s.paused?'暂停守夜':s.won?'守夜成功':'基地失守'),cx,r.title,ui[mode])
  if(s.preview)buffs(s)
  else{
    label('第 '+s.number+' 波     击杀 '+s.kills+'     分数 '+(q?.entry.score??s.score.points),cx,r.summary,gold)
    if(q){
      label('历史最佳  '+q.best,cx,r.best,mint)
      label(['金币 +'+q.gold,...q.shards].join('    '),cx,r.reward)
      if(q.asking){
        label('成绩入榜 · 输入名字',cx,r.entry,gold)
        const skip=()=>{closeName();q.asking=false}
        const submit=()=>{
          q.entry.name=player(edit?.value??'')
          skip()
          if(!tryInsert(q.mode,q.entry))return
          s.profile.playerName=q.entry.name
          save(s.profile)
          open(q.entry)
        }
        nameBox(s.profile.playerName,submit)
        b(r.submit,r.inputY,r.small,'确认',submit,gold)
        b(r.skip,r.inputY,r.small,'跳过',skip)
        return
      }
    }
  }
  b(r.left,r.actionY,r.actionW,'返回主页',home)
  if(q)b(r.middle,r.actionY,r.actionW,'排行榜',()=>open(),gold)
  b(r.right,r.actionY,r.actionW,s.preview?'开始布防':s.paused?'继续':'重试',
    s.preview?()=>s.preview=false:s.paused?()=>s.pause():retry,ui[mode])
}
