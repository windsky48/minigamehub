import {get,update} from 'idb-keyval';

export async function playedMinutes(player:string|null,game:string):Promise<number>{
  if(!player) return Object.values(await get<Record<string,number>>('guest/time/'+game) || {}).reduce((a,b)=>a+b,0);
  const response=await fetch('/api/time?game='+encodeURIComponent(game),{cache:'no-store',headers:{'x-player':player}});
  if(!response.ok) throw Error('时长读取失败');
  return response.json();
}

export function trackTime(player:string|null,game:string){
  const session=crypto.randomUUID();
  let since=document.hidden?null:performance.now();
  let elapsed=0, saved=0, pending=false;
  async function flush(){
    const minutes=Math.floor((elapsed+(since===null?0:performance.now()-since))/60000);
    if(pending || minutes<=saved) return;
    pending=true;
    try {
      if(!player){
        await update<Record<string,number>>('guest/time/'+game,prev=>({...prev,[session]:minutes}));
      }else{
        for(let minute=saved+1;minute<=minutes;minute++){
          const r=await fetch('/api/time?game='+encodeURIComponent(game),{
            method:'PUT',keepalive:true,headers:{'Content-Type':'application/json','x-player':player},
            body:JSON.stringify({session,minute})
          });
          if(!r.ok) return;
          saved=minute;
        }
      }
      saved=minutes;
    }catch { /* Retry unacknowledged minutes on the next tick. */ }
    finally {pending=false;}
  }
  function visibility(){
    if(since!==null) elapsed+=performance.now()-since;
    since=document.hidden?null:performance.now();
    void flush();
  }
  const timer=window.setInterval(flush,15000);
  document.addEventListener('visibilitychange',visibility);
  return ()=>{
    clearInterval(timer);
    document.removeEventListener('visibilitychange',visibility);
    void flush();
  };
}
