import {loadData} from '../core/config'
import type {Equipment} from './equipment'
export function mainStat(e:Equipment,level=e.level){const c=loadData().equipment;return(e.baseAtk+e.baseDef+e.baseHp)*(1+c.limits.levelGrowth*(level-1))*(1+c.limits.starGrowth*e.star)}
export function upgradeCost(e:Equipment){const c=loadData().equipment,k=c.cost;return{gold:Math.floor(k.upgradeGoldBase*e.level**k.upgradeGoldExp*c.rarity[e.rarity].costMul),parts:Math.floor(k.upgradeMatBase+e.level*k.upgradeMatPerLevel)}}
export function starCost(e:Equipment){const c=loadData().equipment;return Math.floor(c.cost.starMatBase*(e.star+1)**c.cost.starMatExp*c.rarity[e.rarity].costMul)}
export function canUpgrade(e:Equipment){return e.level<loadData().equipment.limits.maxLevel}
export function canStar(e:Equipment){return e.star<loadData().equipment.limits.maxStar}
