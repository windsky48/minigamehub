import {getStore} from '@edgeone/pages-blob';
import {json,read} from '../../server/account.mjs';
import {challengeDay} from '../../shared/daily.mjs';

export async function onRequest({request,env}) {
  const day=challengeDay();
  const store=getStore({name:'player-library',consistency:'strong'});
  const prefix='daily-ranking/'+day+'/';
  if(request.method==='GET'){
    const top=[];
    let cursor;
    do {
      const page=await store.list({prefix,cursor,limit:32,paginate:false});
      const entries=await Promise.all(page.blobs.map(({key})=>store.get(key,{type:'json'})));
      for(const entry of entries){
        if(entry) top.push({name:entry.name,steps:entry.steps});
      }
      top.sort((a,b)=>a.steps-b.steps || a.name.localeCompare(b.name,'zh-CN'));
      top.length=Math.min(top.length,20);
      cursor=page.cursor;
    } while(cursor);
    return json({day,entries:top});
  }
  const player=await read({request,env},'player');
  if(!player) return json(null,401);
  if(request.headers.get('x-player')!==player.sub || request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json(null,403);
  if(new URL(request.url).searchParams.get('day')!==day) return json(null,409);
  const key=prefix+player.sub;
  if(request.method==='DELETE'){
    await store.delete(key);
    return json(true);
  }
  if(request.method!=='PUT') return json(null,405);
  const steps=Number(await store.get(player.sub+'/daily/'+day));
  if(!Number.isInteger(steps) || steps<6 || steps>100) return json(null,409);
  await store.setJSON(key,{name:player.name,steps});
  return json(true);
}
