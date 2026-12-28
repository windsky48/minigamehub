import saveGames from '../../shared/save-games.json';
import {del,get,set} from 'idb-keyval';

export async function currentPlayer(): Promise<string|null> {
  const r=await fetch('/api/auth/me',{cache:'no-store'});
  if(r.status===404 || (r.ok && r.headers.get('content-type')?.includes('text/html'))) return null;
  if(!r.ok) throw Error('账号状态读取失败');
  return (await r.json())?.id ?? null;
}

export async function library(player:string|null, game:string, action?:boolean|'visit'):Promise<{favorite:boolean;visited:number}> {
  if(!player) {
    const key='guest/library/'+game+'/';
    if(action==='visit') await set(key+'visited', Date.now());
    if(typeof action==='boolean') await set(key+'favorite',action);
    const [favorite,visited]=await Promise.all([get(key+'favorite'),get(key+'visited')]);
    return {favorite:favorite===true,visited:visited || 0};
  }
  const url='/api/library?game='+encodeURIComponent(game);
  const headers={'x-player':player,'Content-Type':'application/json'};
  if(action!==undefined){
    const write=await fetch(url,{method:'PUT',headers,body:JSON.stringify(action)});
    if(!write.ok) throw Error('记录更新失败');
  }
  const result=await fetch(url,{headers,cache:'no-store'});
  if(!result.ok) throw Error('记录读取失败');
  return result.json();
}

export async function readSave(player:string|null,game:string) {
  if(!saveGames.includes(game)) return null;
  if(!player) return await get('guest/'+game) ?? null;
  const r=await fetch('/api/save?game='+game,{cache:'no-store',headers:{'x-player':player}});
  if(!r.ok) throw Error('存档读取失败');
  return r.json();
}

export function highestLevel(game:string,save:Record<string,unknown>|null):number {
  let level=save?.highest;
  if(game==='color-pairs'){
    try {level=JSON.parse(String(save?.memoryBest || 'null'))?.highest;}
    catch {return 0;}
  }
  return typeof level==='number' && Number.isSafeInteger(level) && level>0 ? level : 0;
}

export async function deleteSave(player:string|null,game:string){
  if(!player) return del('guest/'+game);
  const response=await fetch('/api/save?game='+game,{method:'DELETE',headers:{'x-player':player}});
  if(!response.ok) throw Error('删除存档失败');
}
