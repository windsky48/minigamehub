import {seed,seeded,random} from './random'
import {road,battlefield} from '../game/map'
import {modifiers,type Mods} from '../game/daily'
import {Score,settle} from '../game/score'
import type {Mode} from '../leaderboard/leaderboard'
import type {Attributes} from '../equipment/inventory'
const {daily,endless}=loadData()
import {playSfx} from '../audio/audio'
import {emit} from './events'
import {Feedback} from '../game/feedback'
import {earn,stages,type Level} from '../game/levels'
import {towers,rules,zombie,combat} from '../data/config'
import {Enemy} from '../game/enemy'
import {Tower,type Kind} from '../game/tower'
import {Wallet,loot,clearLevel} from '../game/economy'
import {Wave} from '../game/wave'
import {buildable,same,type Point} from '../game/map'
import {read,save} from './save'
import {Effects,Pool} from '../game/projectile'
import {tickDot,leakDamage} from '../game/combat'
import {loadData} from './config'
import {getTotalStats} from '../equipment/inventory'
export const speeds = [0.1, 0.25, 0.5, 1, 2, 3, 5, 10, 15, 20, 30, 50] as const
export class Scene {
  speed: typeof speeds[number] = 1
  choosingSpeed = false
  private stepCredit = 0
  towers:Tower[]=[]; pool=new Pool(()=>new Enemy(),combat.capacity)
  enemies=this.pool.active
  wallet=new Wallet(); wave:Wave; profile=read()
  attributes:Attributes
  effects:Effects
  maxLife:number
  life:number
  score=new Score()
  ranking?:ReturnType<typeof settle>
  mods:Mods
  terrainColor:string
  path=road
  runSeed:string
  preview=false
  kills=0; selected?:Point; selectedKind:Kind='sniper'
  paused=false; won=false; fragments=0; drop=''
  level:Level
  feedback=new Feedback()
  leaks=0
  result?:ReturnType<typeof clearLevel>
  constructor(levelId=stages[0].id,readonly mode:Mode|'normal'='normal'){
    this.level=stages.find(l=>l.id===levelId)??stages[0]
    const today=this.profile.dailyState
    this.runSeed=mode==='daily'?today.seed:seed
    this.mods=modifiers(mode==='daily'?today.affixes:[])
    this.attributes=getTotalStats(this.profile.bag,this.mods.disabled)
    this.effects=new Effects(this.attributes,mode==='normal'?random:seeded(this.runSeed))
    this.maxLife=(mode==='endless'?endless.baseHp:rules.life)+Math.round(this.attributes.baseHpMax)
    this.life=this.maxLife
    this.wave=new Wave(levelId,mode,this.runSeed,this.mods.boss)
    const map=battlefield(mode,this.level.id,today.seed,mode==='daily'&&seeded(today.seed+'-map')()<daily.mirrorChance)
    this.path=map.path
    this.terrainColor=map.ground
    if(mode==='daily'){
      this.preview=true

    }
  }
  cost(kind:Kind){return Math.floor(towers[kind].levels[0].cost*this.mods.cost)}
  private finish(){
    if(this.mode!=='normal'&&!this.ranking)
      this.ranking=settle(this.profile,this.mode,this.runSeed,this.number,this.score.total(this.life),this.won)
  }
  notice=''
  noticeTime=0
  private announce(note:string){
    if(!note)return
    this.notice=note
    this.noticeTime=loadData().drops.lootTime
  }
  get number(){return this.wave.number}
  choose(k:Kind){this.selectedKind=k}
  pause(){if(!this.over)this.paused=!this.paused}
  get over(){return !this.life||this.won}
  get tower(){return this.towers.find(t=>this.selected&&same(t.pos,this.selected))}
  select(p?:Point){this.selected=p&&buildable(p,this.path)?p:undefined}
  buy(kind:Kind=this.selectedKind){
    const t=this.tower
    if(!this.selected||(t&&!t.next))return
    const cost=t?.next??this.cost(kind)
    if(!this.wallet.pay(cost))return
    playSfx(t?'upgrade_ok':'build')
    if(t)t.upgrade();else this.towers.push(new Tower(this.selected,kind,this.mods))
    this.select()
  }
  sell(){const t=this.tower;if(!t)return;playSfx('sell');this.wallet.credit(t.refund,false);this.towers=this.towers.filter(x=>x!==t);this.select()}
  spawn=(kind:keyof typeof zombie,elite=false,boss=false)=>{
    if(boss)playSfx('boss_enter')
    const hp=this.mode==='endless'?this.wave.hp*(boss?endless.bossHpMul:1):zombie[kind].hp
    const mul=this.mode==='daily'?daily.waves.hpMul*this.mods.hp:this.mode==='normal'?this.level.hpMul:1
    this.pool.take().reset(kind,elite,mul,this.path,this.mods.speed,hp)
  }
  private award(gold:number,parts=0){
    this.wallet.credit(gold)

    if(this.mode!=='normal')return
    this.profile.parts+=parts
    earn(this.profile,gold)
    save(this.profile)
  }
  tick(dt:number){
    if(this.paused||this.preview||this.choosingSpeed)return
    if(this.over){
      this.feedback.tick(dt)
      return
    }
    // Integer hundredths keep fractional speeds exact across frames.
    this.stepCredit += this.speed * 100
    while(this.stepCredit >= 100 && !this.over){
      this.stepCredit -= 100
      this.step(dt)
    }
  }
  private step(dt:number){
    this.feedback.tick(dt)
    this.wave.tick(dt,this.spawn)
    this.noticeTime-=dt
    for(const t of this.towers)t.fire(dt,this.enemies,this.effects)
    this.effects.update(dt,this.enemies)
    const before=this.kills
    for(let i=this.enemies.length-1;i>=0;i--){
      const e=this.enemies[i]
      if(e.hp)tickDot(e,dt,this.effects)
      if(!e.hp){
        this.kills++
        this.profile.killCount++
        emit('kill',this.profile)
        playSfx('enemy_die')
        this.feedback.death(e)
        this.score.kill(this.number,e.elite,e.kind==='boss')
        const base='reward' in e.stats?e.stats.reward:loadData().drops.normalDrop.goldBase
        const gold=this.mode==='endless'?endless.goldPerKillBase+this.number*endless.goldPerKillPerWave:base*this.mods.gold
        const reward=this.mode==='normal'?loot(this.profile,e,this.level.id):{gold:Math.floor(gold),count:0,parts:0,note:''}
        this.announce(reward.note)
        this.fragments+=reward.count
        if(e.kind==='boss')this.drop=reward.note
        this.award(reward.gold,reward.parts)
      }else if(e.move(dt,this.path)){
        this.leaks++
        this.feedback.leak(e.kind==='boss')
        emit('leak',this.profile)
        this.life=Math.max(0,this.life-leakDamage(e.stats.leak,this.attributes))
      }else continue
      this.pool.release(i)
      if(!this.life && (window as Window & {useBonusLife?:()=>boolean}).useBonusLife?.())this.life=this.maxLife
      if(!this.life){playSfx('defeat');this.finish();return}
    }
    if(this.mode!=='normal'&&before!==this.kills)save(this.profile)
    if(this.wave.running&&!this.wave.remaining&&!this.enemies.length){
      this.score.clear()
      this.wave.finish()
      if(this.mode==='normal')this.profile.best=Math.max(this.profile.best,this.wave.index)
      this.won=this.wave.won
      if(this.won){
        this.finish()
        if(this.mode==='normal')this.result=clearLevel(this.profile,this.level,this.life/this.maxLife,!this.leaks)
        playSfx('victory')
      }
      this.award(rules.bonus)
    }
  }
}

export type Page=Mode|'lottery'|'leaderboard'|'home'|'levels'|'battle'|'workshop'|'goals'|'settings'
export class SceneManager {
  page:Page='home'
  scene=new Scene()
  get fighting(){return this.page==='battle'||this.page==='daily'||this.page==='endless'}
  constructor(private cleanup:()=>void){}
  go(page:Page,id=stages[0].id){
    this.cleanup()
    this.page=page
    this.scene=new Scene(id,page==='daily'||page==='endless'?page:'normal')
    if(page==='daily')playSfx('daily_start')
    if(page==='endless')playSfx('endless_start')
    if(page==='leaderboard')playSfx('board')
    if(page==='battle'){
      this.scene.profile.lastLevel=id
      save(this.scene.profile)
    }
  }
}
