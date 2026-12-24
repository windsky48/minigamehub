import layouts from '../data/maps.json'
import {rules} from '../data/config'
export const {size,cols,rows,top}=rules.grid
export type Point={x:number,y:number}
export function center(col:number,row:number){
  return {x:(col+.5)*size,y:(row+.5)*size+top}
}
function expand(points:number[][]){
 const road:Point[]=[]
 for(const [col,row] of points){
  const end=center(col,row)
  if(!road.length) road.push(end)
  while(true){
    const p=road.at(-1)!
    if(p.x===end.x && p.y===end.y) break
    road.push({x:p.x+Math.sign(end.x-p.x)*size,y:p.y+Math.sign(end.y-p.y)*size})
  }
}
 return road
}
export const road=expand(rules.path)
export const same=(a:Point,b:Point)=>a.x===b.x && a.y===b.y
export const adjacent=(p:Point,path=road)=>path.some(q=>Math.abs(p.x-q.x)+Math.abs(p.y-q.y)===size)
export const onPath=(p:Point,path=road)=>path.some(q=>same(p,q))
export const buildable=(p:Point,path=road)=>!onPath(p,path)&&adjacent(p,path)


export function battlefield(mode:string,level:string,daySeed:string,flip:boolean){
  const id=mode==='daily'?layouts.daily[Array.from(daySeed).reduce((sum,ch)=>sum+ch.charCodeAt(0),0)%layouts.daily.length]:mode==='endless'?mode:level
  const layout=layouts.maps[id as keyof typeof layouts.maps]
  const route='waypoints' in layout?expand(layout.waypoints):road
  const path=flip?route.map(({x,y})=>({x,y:top+top+rows*size-y})):route
  return {path,ground:layout.ground}
}
