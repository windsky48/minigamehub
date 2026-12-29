import {readLimitedText} from '../../server/request-body.mjs';
import {handlePersonalGame} from '../../server/personal-game.mjs';
import saveGames from '../../shared/save-games.json' with {type:'json'};
import { getStore } from '@edgeone/pages-blob';
import { json, read } from '../../server/account.mjs';
export async function onRequest(context) {
  let operation='session';
  try {
    const {request,env}=context;
    const url=new URL(request.url);
    if(url.searchParams.get('slot')==='1'){
      if(request.method!=='PUT')return json(null,405);
      operation='personal-save';
      return await handlePersonalGame(context);
    }
    const player=await read(context,'player');
    if(!player) return json(null,401);
    const expectedPlayer=request.headers.get('x-player');
    if(expectedPlayer && expectedPlayer!==player.sub) return json(null,403);
    const game=url.searchParams.get('game');
    if(!saveGames.includes(game)) return json(null,404);
    operation='save-blob';
    const store=getStore({name:'player-saves',consistency:'strong'});
    const key=player.sub+'/'+game;
    if(request.method==='GET') return json(await store.get(key,{type:'json'}));
    if(!['PUT','DELETE'].includes(request.method) || request.headers.get('origin')!==new URL(env.SITE_URL).origin || request.headers.get('x-player')!==player.sub) return json(null,403);
    if(request.method==='DELETE'){
      await store.delete(key);
      return json(true);
    }
    operation='request-body';
    const raw=await readLimitedText(request,512*1024);
    if(raw===null) return json(null,413);
    let data;
    try { data=JSON.parse(raw); } catch { return json(null,400); }
    if(!data || typeof data!=='object' || Array.isArray(data)) return json(null,400);
    operation='save-blob';
    await store.setJSON(key,data);
    return json(true);
  } catch(error) {
    console.error('save request failed',operation,error?.code ?? error?.statusCode ?? error?.name);
    return json({error:'存档服务暂不可用'},503);
  }
}
