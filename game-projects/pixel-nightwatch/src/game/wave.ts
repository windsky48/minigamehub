import {generateEndlessWave,type Group} from './endless'
import {dailyWave} from './daily'
import type {Mode} from '../leaderboard/leaderboard'
const {endless,daily}=loadData()
import {loadData} from '../core/config'
import {playSfx} from '../audio/audio'
const {lead}=loadData().fx
import {rules,zombie} from '../data/config'
export class Wave {
  index=0
  timer=0
  running=false
  private elapsed=0
  banner=0
  private announced=false
  private spawned:number[]=[]
  groups:Group[]=[]
  hp=0
  readonly limit:number
  constructor(private id:string,readonly mode:Mode|'normal'='normal',private seed='',private bossWave=daily.waves.waveCount){
    this.limit=mode==='endless'?Infinity:mode==='daily'?daily.waves.waveCount:this.list.length
    this.prepare()
  }
  get number(){return Math.min(this.index+1,this.limit)+(this.mode==='endless'?endless.startWave-1:0)}
  private get list(){return rules.levels[this.id as keyof typeof rules.levels]}
  private prepare(){
    if(this.won){this.groups=[];return}
    if(this.mode==='endless'){
      const config=generateEndlessWave(this.number)
      this.hp=config.hp
      this.groups=config.groups
    }else if(this.mode==='daily')this.groups=dailyWave(this.number,this.seed,this.bossWave)
    else this.groups=this.list[this.index]
    this.spawned=this.groups.map(()=>0)
  }
  private announce(){
    this.announced=true
    this.banner=loadData().fx.banner
    playSfx(this.boss?'boss_wave':'wave_start')
  }
  get won(){return this.index===this.limit}

  get boss(){return this.groups?.some(g=>g.isBoss)}
  get remaining(){
    let total=0
    if(!this.won)for(let i=0;i<this.groups.length;i++)
      total+=this.groups[i].count-this.spawned[i]
    return total
  }
  start(){if(!this.won&&!this.running){if(!this.announced){this.announce();this.elapsed=-lead}this.running=true;this.timer=0}}
  tick(dt:number,spawn:(kind:keyof typeof zombie,elite:boolean,boss:boolean)=>void){
    this.banner=Math.max(0,this.banner-dt)
    if(!this.running){
      if(this.won||!this.index)return
      this.timer-=dt
      if(this.timer<=lead&&!this.announced)this.announce()
      if(this.timer>0)return
      this.start()
    }
    this.elapsed+=dt
    for(let i=0;i<this.groups.length;i++){
      const g=this.groups[i],counts=this.spawned
      while(counts[i]<g.count&&this.elapsed>=g.delay+counts[i]*g.interval){
        spawn(g.type as keyof typeof zombie,g.isElite,g.isBoss)
        counts[i]++
      }
    }
  }
  finish(){
    this.running=false
    this.announced=false
    this.index++
    this.prepare()
    this.timer=rules.pause
    this.elapsed=0
  }
}
