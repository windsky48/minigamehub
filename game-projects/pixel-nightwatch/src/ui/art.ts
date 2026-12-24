import {drawSprite} from '../render/sprite'
import {loadData} from '../core/config'
import {type Point,center,cols,rows,size,road,onPath,buildable} from '../game/map'
import type {Scene} from '../core/scene'
import {towers,combat} from '../data/config'
export const canvas=document.querySelector('canvas')!
export const c=canvas.getContext('2d')!
export function box(x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
export const {star:gold,accent:mint,panel:ink,text:white}=loadData().palette.ui
export function label(s:string,x:number,y:number,color=white,maxWidth?:number){
  c.fillStyle=color
  c.font='bold 11px monospace'
  c.textAlign='center'
  c.fillText(s,x,y+4,maxWidth)
}
export function panel(x:number,y:number,w:number,h:number,color:string){
  box(x,y,w,h,color)
  box(x+1,y+1,w-2,h-2,ink)
}
function pine(x:number,y:number){
  box(x-2,y+4,4,8,'#543e42')
  for(let i=0;i<3;i++){
    const w=11-i*3,h=y+4-i*6
    box(x-w,h,2*w,5,'#112e38')
    box(x-w+2,h-4,2*w-4,6,'#185054')
    box(x-w+2,h-4,w,3,'#297160')
  }
}
function terrain(road:Point[],color:string){
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const p=center(i,j),{x,y}=p,n=(i*37+j*17+i*j)%13
    const path=onPath(p,road)
    box(x-size/2,y-size/2,size,size,path?color:n%2?'#204648':'#214b49')
    if(path){
      box(x+n-9,y-8+n,5,2,'#b89065')
      box(x+7-n,y+10,3,2,'#775743')
    }else if(buildable(p,road)){
      box(x-13,y-12,26,26,'#132f38')
      box(x-13,y-13,26,25,'#38625a')
      box(x-11,y-11,22,21,'#2b504f')
      box(x-4,y-1,9,3,'#7fa992')
      box(x-1,y-4,3,9,'#7fa992')
    }else if(n%4) pine(x+n-6,y+n%5-2)
    else box(x-6,y,5,3,'#50836a')
  }
  road.slice(1,-1).forEach(({x,y},i)=>{
    const a=road[i],b=road[i+2]
    for(let k=-3;k<=3;k++){
      const d=2-Math.abs(k)
      const dx=Math.sign(b.x-a.x),dy=Math.sign(b.y-a.y)
      if(!dx||!dy)box(x+dx*d-dy*k,y+dy*d+dx*k,2,2,'#e2b77c')
    }
  })
  const base=road.at(-1)!
  panel(base.x-14,base.y-15,28,30,mint)
  label('守',base.x,base.y,mint)
  label('入口',road[0].x,road[0].y)
}
let ground:ImageData,previous:Point[]
export function field(s:Scene){
  if(!ground||previous!==s.path){previous=s.path;terrain(s.path,s.terrainColor);ground=c.getImageData(0,0,canvas.width,canvas.height)}
  c.putImageData(ground,0,0)
  if(s.selected){
    const {x,y}=s.selected
    c.beginPath()
    c.arc(x,y,(s.tower?.stats??towers[s.selectedKind].levels[0]).range,0,2*Math.PI)
    c.fillStyle='#72ffcf21'
    c.fill()
    c.strokeStyle=mint
    c.stroke()
    c.strokeRect(x-15.5,y-15.5,31,31)
  }
  for(const t of s.towers){
    const {x,y}=t.pos
    const angle=Math.atan2(t.aim.y-y,t.aim.x-x)
    drawSprite(c,"tower_"+t.kind+"_lv"+t.level,x,y,()=>{
      box(x-10,y-7,20,18,ink)
      box(x-8,y-9,16,15,'#738497')
      box(x-6,y-7,12,10,t.stats.color)
      for(let i=0;i<14;i++)box(x+i*Math.cos(angle)-2,y+i*Math.sin(angle)-2,4,4,ink)
      for(let i=0;i<t.level;i++)box(x-6+i*5,y+7,3,2,gold)
    })

  }
  for(const e of s.enemies){
    const x=Math.round(e.x),y=Math.round(e.y)
    drawSprite(c,e.kind==="boss"?"boss_ch"+loadData().levels.chapter:"enemy_"+e.kind,x,y,()=>{
      if(e.kind==='boss')box(x-13,y-11,26,22,'#922e63')
      if(e.kind==='tank')box(x-10,y-8,20,17,'#56667c')
      if(e.kind==='fast')box(x-12,y,6,2,gold)
      box(x-7,y-7,14,16,ink)
      box(x-5,y,10,7,e.stats.color)
      box(x-6,y-9,12,10,e.stats.color)
      box(x-3,y-5,8,3,ink)
      box(x+2,y-5,2,2,'#ff7152')
      box(x-5+(Math.floor(e.progress*6)%2)*6,y+9,4,2,ink)
    })
    box(x-8,y-14,16,3,ink)
    box(x-8,y-14,16*e.hp/e.maxHp,2,e.kind==='boss'?'#e37bba':'#ff776e')
    if(e.elite)label('精',x+12,y-9,gold)
    if(e.chillTime)box(x-10,y-18,3,3,'#58cffa')
    if(e.stacks)box(x-5,y-18,3,3,'#adff65')
    if(e.flash)box(x-10,y-10,20,20,'#fff8')
  }
  for(const a of s.effects.shots.active){
    box(a.x-2,a.y-2,5,5,a.stats.color)
    box(a.x,a.y,2,2,white)
  }
  for(const a of s.effects.numbers.active){
    c.globalAlpha=a.time/combat.floatTime
    label(a.text,Math.round(a.x),Math.round(a.y)-21,a.color)
  }
  c.globalAlpha=1
}
