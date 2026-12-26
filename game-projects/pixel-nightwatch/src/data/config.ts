import {loadData} from '../core/config'
export const screen=loadData().fx.screen
export const {waves:rules,enemies:zombie,combat}=loadData()

type Towers=ReturnType<typeof loadData>['towers']
export const towers=personalTowerStats(loadData().towers,window.hubPersonal)
export function personalTowerStats(towers:Towers, settings?:Record<string,number>):Towers {
  if (!settings) return towers;
  const scale = (settings.towerPercent ?? 100) / 100;
  const result = {...towers};
  for (const kind of ['sniper','splash','frost','poison'] as const) {
    const tower = towers[kind];
    const levels = tower.levels.map((base, index) => {
      const level = index + 1;
      const damage = settings[kind + 'Damage' + level] ?? base.damage;
      const stats = {...base, damage: damage * scale};
      if ('dot' in stats && 'dot' in base) stats.dot = (settings['poisonDotDamage' + level] ?? base.dot) * scale;
      return stats;
    });
    Object.assign(result, {[kind]: {...tower, levels}});
  }
  return result;
}
