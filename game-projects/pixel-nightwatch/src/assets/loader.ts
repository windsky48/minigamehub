import type {Manifest} from '../core/config'
const warned=new Set<string>()
export async function loadSprites(m?:Manifest){
  const result=new Map<string,HTMLImageElement>()
  if(!m||typeof Image==='undefined')return result
  const files=import.meta.glob('/public/assets/sprites/**/*.png',{query:'?url'})
  await Promise.all(Object.entries(m.sprites).map(async ([key,path])=>{
    const url=m.basePath+path
    if(m.basePath==='/assets/sprites/'&&!files['/public'+url])return
    try{
      const img=new Image()
      img.src=url
      await img.decode()
      const size=key.startsWith('boss_')?m.bossSize:m.tileSize
      if(img.naturalWidth===size&&img.naturalHeight===size)result.set(key,img)
      else if(!warned.has(key)){warned.add(key);console.warn('贴图尺寸不符',key,size)}
    }catch{return}
  }))
  return result
}
