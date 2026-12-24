import {loadData} from '../core/config'
import {storageKeys,legacyStorageKeys} from '../core/storageKeys'
const {audio}=loadData(),key=storageKeys.settings
export const settings={master:audio.masterVolume,sfx:audio.sfxVolume,mute:false}
try{const current=localStorage.getItem(key),old=current===null?localStorage.getItem(legacyStorageKeys.settings):null;Object.assign(settings,JSON.parse(current??old??'{}'));if(current===null&&old!==null)localStorage.setItem(key,old)}catch{}
let ctx:AudioContext|undefined,bus:GainNode|undefined
function apply(){
  if(bus)bus.gain.value=settings.mute?0:settings.master*settings.sfx*audio.gain
  try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
}
export function setMasterVolume(v:number){settings.master=Math.max(0,Math.min(1,v));apply()}
export function setSfxVolume(v:number){settings.sfx=Math.max(0,Math.min(1,v));apply()}
export function mute(v:boolean){settings.mute=v;apply()}
export function initAudio(){
  if(typeof AudioContext==='undefined')return
  try{
    if(!ctx){
      ctx=new AudioContext()
      bus=ctx.createGain()
      bus.connect(ctx.destination)
      apply()
    }
    if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
  }catch{return}
}
export function playSfx(key:keyof typeof audio.sfx){
  if(!ctx||!bus||settings.mute||!bus.gain.value)return
  const a=audio.sfx[key],osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  osc.type=a.wave as OscillatorType
  osc.frequency.value=a.freq
  gain.gain.setValueAtTime(1,t)
  gain.gain.linearRampToValueAtTime(0,t+a.dur)
  osc.connect(gain).connect(bus)
  osc.start(t);osc.stop(t+a.dur)
}
