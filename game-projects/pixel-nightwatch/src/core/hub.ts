import type {Profile} from './save'
import type {SceneManager} from './scene'
import {save} from './save'
import {loadData} from './config'
import {towers,personalTowerStats} from '../data/config'

declare global {
  interface Window {
    hubPersonal?: Record<string,number>
    personalGame?: {
      paused: boolean
      progress?: Profile
      attach(api:{
        current(): {gold:number,parts:number}
        apply(key:string,value:number):void
        snapshot():Profile
      }):void
    }
  }
}

export function connectHub(manager:SceneManager) {
  // Apply a hub exchange to the active permanent wallet and persist it before acknowledging.
  window.addEventListener('message', event => {
    if (parent === window || event.source !== parent || event.origin !== location.origin || event.data?.type !== 'hub-exchange') return;
    const {action, id, amount} = event.data;
    const port = event.ports[0];
    if (action === 'ready') return port?.postMessage(true);
    if (action !== 'credit' || amount !== 100 || typeof id !== 'string') return;
    const profile = manager.scene.profile;
    const receipts = profile.hubReceipts || [];
    if (receipts.includes(id)) return port?.postMessage(true);
    profile.gold += amount;
    profile.hubReceipts = [...receipts, id];
    if (save(profile)) return port?.postMessage(true);
    profile.gold -= amount;
    profile.hubReceipts = receipts;
    port?.postMessage(false);
  });

  window.personalGame?.attach({
    current() {
      const {gold, parts} = manager.scene.profile;
      return {gold, parts};
    },
    apply(key, value) {
      const scene = manager.scene;
      if (key === 'gold' || key === 'parts') {
        scene.profile[key] = value;
        save(scene.profile);
        return;
      }
      Object.assign(towers, personalTowerStats(loadData().towers, window.hubPersonal));
      for (const tower of scene.towers) {
        const scale = scene.mods.damage[tower.kind] ?? 1;
        tower.levels.forEach((stats, index) => {
          const base = towers[tower.kind].levels[index];
          stats.damage = base.damage * scale;
          if ('dot' in base && 'dot' in stats) stats.dot = base.dot * scale;
        });
      }
    },
    snapshot: () => manager.scene.profile
  });

}
