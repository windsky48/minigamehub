import {get,update} from 'idb-keyval';

export async function playedMinutes(player:string|null,game:string):Promise<number>{
  if(!player) return Object.values(await get<Record<string,number>>('guest/time/'+game) || {}).reduce((a,b)=>a+b,0);
  const response=await fetch('/api/time?game='+encodeURIComponent(game),{cache:'no-store',headers:{'x-player':player}});
  if(!response.ok) throw Error('时长读取失败');
  return response.json();
}

export function trackTime(player:string|null,game:string){
  let session=crypto.randomUUID();
  if(player){
    const url='/api/time?game='+encodeURIComponent(game);
    let pending=false;
    async function heartbeat(){
      if(document.hidden || pending) return;
      pending=true;
      try {
        await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json','x-player':player!},
          body:JSON.stringify({session})});
      }catch { /* The next heartbeat can start a fresh interval. */ }
      finally {pending=false;}
    }
    void heartbeat();
    const timer=window.setInterval(heartbeat,15000);
    function visibility(){
      session=crypto.randomUUID();
      void heartbeat();
    }
    document.addEventListener('visibilitychange',visibility);
    return ()=>{
      clearInterval(timer);
      document.removeEventListener('visibilitychange',visibility);
    };
  }
  let since=document.hidden?null:performance.now();
  let elapsed=0, saved=0, pending=false;
  async function flush(){
    const minutes=Math.floor((elapsed+(since===null?0:performance.now()-since))/60000);
    if(pending || minutes<=saved) return;
    pending=true;
    try {
      await update<Record<string,number>>('guest/time/'+game,prev=>({...prev,[session]:minutes}));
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
