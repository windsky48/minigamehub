import {loadData} from './config'
export function seeded(seed:string){
  const {multiplier,offset,modulus}=loadData().equipment.random
  let state=0
  for(const ch of seed)state=(state*multiplier+ch.charCodeAt(0))%modulus
  return ()=>{state=(state*multiplier+offset)%modulus;return state/modulus}
}
export const seed=new URLSearchParams(globalThis.location?.search).get('seed')??String(Date.now())
export const random=seeded(seed)
if((import.meta as ImportMeta & {env?:{DEV:boolean}}).env?.DEV)console.info('守夜种子',seed)
