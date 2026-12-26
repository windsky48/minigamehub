import {SupplyStation} from './ui/lottery'
let station:SupplyStation|undefined
import {Board,challenge,closeName} from './ui/leaderboard'
import {refreshDaily} from './game/daily'
import {save} from './core/save'
import {loadData} from './core/config'
import type {Entry} from './leaderboard/leaderboard'
let board:Board|undefined,elapsed=0
import {canvas,c,field} from './ui/art'
import {screen} from './data/config'
import {SceneManager,type Page} from './core/scene'
import {center,size,top} from './game/map'
import {loop} from './core/loop'
import {Input} from './core/input'
import {hud,buttons,speedMenu} from './ui/hud'
import {connectHub} from './core/hub'
import {buildBar} from './ui/buildBar'
import {buildMenu} from './ui/buildMenu'
import {modal} from './ui/modal'
import {Workshop} from './ui/workshop'

canvas.width=screen.width
canvas.height=screen.height
c.imageSmoothingEnabled=false
const embedded=new URLSearchParams(location.search).get('embedded')==='1'
const portrait=document.createElement('div')
portrait.textContent='请横屏游玩'
portrait.style.cssText='display:none;position:fixed;inset:0;z-index:10;background:#09121f;color:#72ffcf;align-items:center;justify-content:center;font:bold 24px monospace'
document.body.append(portrait)
function fit(){
  const isPortrait=innerHeight>innerWidth
  portrait.style.display=isPortrait?'flex':'none'
  const scale=Math.max(1,Math.floor(Math.min(innerWidth/canvas.width,innerHeight/canvas.height)))
  canvas.style.width=canvas.width*scale+'px'
  canvas.style.height=canvas.height*scale+'px'
}
fit()
window.addEventListener('resize',fit)
window.addEventListener('orientationchange',fit)
import {levelSelect} from './ui/levelSelect'
import {kinds} from './game/tower'
import {Settings} from './ui/settings'
import {mainMenu,achievements,notification} from './ui/mainMenu'
import {feedback} from './ui/feedback'
import {listen,updateGoals} from './achievements/achievement'
import {prepare} from './render/sprite'
import {available,stages} from './game/levels'
import {initAudio} from './audio/audio'

void prepare()
const stop=listen()
const input=new Input(canvas,(x,y)=>{
  const scene=manager.scene
  if(!manager.fighting||scene.choosingSpeed||scene.preview||scene.over||scene.paused||y<screen.bar||y>=screen.height-screen.bar)return
  scene.select(center(Math.floor(x/size),Math.floor((y-top)/size)))
})
if(window.personalGame?.progress)save(window.personalGame.progress)
const manager=new SceneManager(()=>input.dispose())
connectHub(manager)
const button=buttons(input)
let bench:Workshop|undefined,options:Settings|undefined
function go(page:Page,id?:string,ranking?:Board){
  if(page==='battle'&&!stages.some(l=>l.id===id&&available(manager.scene.profile,l)))return
  station=page==='lottery'?new SupplyStation():undefined
  closeName()
  board=page==='leaderboard'?(ranking??new Board('endless')):undefined
  manager.go(page,id)
  bench=page==='workshop'?new Workshop(manager.scene.profile):undefined
  options=page==='settings'?new Settings():undefined
  canvas.style.transform=''
}
const home=()=>go('home'),start=(id:string)=>go('battle',id)
function keydown(e:KeyboardEvent){
  initAudio()
  const scene=manager.scene
  if(manager.page==='home'&&e.key.toLowerCase()==='w')go('workshop')
  if(!manager.fighting||scene.choosingSpeed||scene.preview||scene.paused||scene.over)return
  const kind=kinds[Number(e.key)-1]
  if(kind)scene.choose(kind)
}
window.addEventListener('keydown',keydown)
function draw(){
  input.clear()
  const {page,scene}=manager,p=scene.profile
  if(station)return station.draw(p,button,home,()=>go('workshop'))
  if(board)return board.draw(button,home)
  if(page==='home')return mainMenu(p,button,go)
  if(page==='levels')return levelSelect(p,input,button,start,home,()=>go('endless'))
  if(page==='goals')return achievements(p,button,home)
  if(bench)return bench.draw(input,button,home)
  if(options)return options.draw(input,button,home)
  const f=scene.feedback
  const shift=f.shake?Math.round(f.amplitude*Math.sin(f.shake/screen.step)):0
  canvas.style.transform=shift?'translate('+shift+'px,'+(-shift)+'px)':''
  field(scene)
  hud(scene,button)
  feedback(scene)
  if(scene.selected)buildMenu(scene,button)
  else buildBar(scene,button)
  if(scene.choosingSpeed){
    input.clear()
    return speedMenu(scene,button)
  }
  if(scene.over||scene.paused||scene.preview){
    input.clear()
    const mode=scene.mode
    if(mode!=='normal')return challenge(scene,button,home,()=>go(mode),(e?:Entry)=>{
      go('leaderboard',undefined,new Board(mode,e))
    })
    modal(scene,button,start,()=>go('levels'))
  }
}
const cancel=loop(dt=>{
  if(window.personalGame?.paused)return
  elapsed+=dt
  if(elapsed>=loadData().daily.checkSeconds){
    elapsed=0
    const s=manager.scene
    if((!manager.fighting||s.preview)&&refreshDaily(s.profile)){
      save(s.profile)
      if(s.preview)go('daily')
    }
  }
  if(manager.fighting)manager.scene.tick(dt)
  bench?.tick(dt)
  updateGoals(manager.scene.profile,dt)
},()=>{draw();notification()})
if(import.meta.hot)import.meta.hot.dispose(()=>{
  station=undefined
  closeName();stop();cancel();input.dispose()
  window.removeEventListener('resize',fit)
  window.removeEventListener('orientationchange',fit)
  window.removeEventListener('keydown',keydown)
})
