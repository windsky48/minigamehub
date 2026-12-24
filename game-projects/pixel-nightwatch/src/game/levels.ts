import {loadData} from '../core/config'
import type {Profile} from '../core/save'
export const chapter=loadData().levels
export const stages=chapter.levels
export type Level=typeof stages[number]
export function available(p:Profile,l:Level){
  const prev=stages[stages.indexOf(l)-1]
  return !prev||!chapter.unlockRule.requirePrevClear||!!p.levelStars[prev.id]
}
export function rating(l:Level,ratio:number){
  const t=l.starThresholds
  return ratio>=t.three?chapter.stars.three:ratio>=t.two?chapter.stars.two:1
}
export function earn(p:Profile,gold:number){
  p.gold+=gold
  p.totalGoldEarned+=gold
}
