import type {Profile} from './save'
type Handler=(p:Profile)=>void
const bus=new Map<string,Set<Handler>>()
export function on(key:string,fn:Handler){
  if(!bus.has(key))bus.set(key,new Set())
  bus.get(key)!.add(fn)
  return ()=>off(key,fn)
}
export function off(key:string,fn:Handler){bus.get(key)?.delete(fn)}
export function emit(key:string,p:Profile){
  bus.get(key)?.forEach(fn=>{try{fn(p)}catch(error){console.warn(key,error)}})
}
