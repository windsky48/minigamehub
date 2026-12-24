import {loadSprites} from '../assets/loader'
import {loadData} from '../core/config'
export const textures=new Map<string,HTMLImageElement>()
export async function prepare(){
  for(const [k,img] of await loadSprites(loadData().sprites))textures.set(k,img)
}
export function drawSprite(ctx:CanvasRenderingContext2D,key:string,x:number,y:number,fallbackFn:()=>void){
  const img=textures.get(key)
  if(!img)return fallbackFn()
  ctx.drawImage(img,Math.round(x-img.width/2),Math.round(y-img.height/2))
}
