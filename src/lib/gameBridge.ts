import {get,set} from 'idb-keyval';

export function connectGame(frame: HTMLIFrameElement, game: string, report: (message:string)=>void) {
  let queue=Promise.resolve();
  let account: {id:string}|null|undefined;
  async function handle(action:string,data:unknown) {
    if(account===undefined){
      const r=await fetch('/api/auth/me',{cache:'no-store'});
      // Static-only previews have no functions and can still use guest storage.
      if(r.status===404 || (r.ok && r.headers.get('content-type')?.includes('text/html'))) account=null;
      else if(r.ok) account=await r.json();
      else throw Error('账号状态暂不可用');
    }
    if(!account) {
      if(action==='load') return await get('guest/'+game) ?? null;
      await set('guest/'+game,data);
      return true;
    }
    const write=action==='save';
    const response=await fetch('/api/save?game='+encodeURIComponent(game),{method:write?'PUT':'GET',cache:'no-store',
      headers:{'Content-Type':'application/json','x-player':account.id},body:write?JSON.stringify(data):undefined});
    if(!response.ok) throw Error('云存档暂不可用，请刷新后重试');
    const result=await response.json();
    if(!write && result===null){
      const guest=await get('guest/'+game);
      if(guest && confirm('将这款游戏的游客存档复制到当前账号？')){
        await handle('save',guest);
        return guest;
      }
    }
    return result;
  }
  const expectedOrigin = frame.sandbox.contains('allow-same-origin') ? window.location.origin : 'null';
  function receive(event:MessageEvent){
    if(event.source!==frame.contentWindow || event.origin!==expectedOrigin || !event.data) return;
    const port=event.ports[0], {action,data}=event.data;
    if(port&&game==='ward-zero'&&event.data.type==='ward-room'&&action==='permissions'){
      void fetch('/api/auth/me',{cache:'no-store',signal:AbortSignal.timeout(7000)})
        .then(async response=>port.postMessage({admin:response.ok&&(await response.json())?.admin===true}))
        .catch(()=>port.postMessage({admin:false}))
        .finally(()=>port.close());
      return;
    }
    if(port && game==='ward-zero' && event.data?.type==='ward-room'){
      void fetch('/api/ward-rooms',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data),signal:AbortSignal.timeout(7000)})
        .then(async response=>port.postMessage(await response.json()))
        .catch(()=>port.postMessage({error:'多人服务暂不可用'}))
        .finally(()=>port.close());
      return;
    }
    if(event.data?.type!=='hub-storage') return;
    if(!port || !['load','save'].includes(action)) return;
    queue=queue.then(async()=>{
      try {port.postMessage({value:await handle(action,data)});report('');}
      catch {report('存档服务暂不可用');port.postMessage({error:true});}
      finally {port.close();}
    });
  }
  window.addEventListener('message',receive);
  return ()=>window.removeEventListener('message',receive);
}
