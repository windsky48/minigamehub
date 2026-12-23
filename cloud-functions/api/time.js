import { getStore } from '@edgeone/pages-blob';
import { json, read } from '../../server/account.mjs';

export async function onRequest(context){
  const {request,env}=context;
  const player=await read(context,'player');
  if(!player) return json(null,401);
  if(request.headers.get('x-player')!==player.sub) return json(null,403);
  const game=new URL(request.url).searchParams.get('game');
  if(!game || !/^[a-z0-9-]{1,64}$/.test(game)) return json(null,400);
  const store=getStore({name:'player-library',consistency:'strong'});
  const prefix=player.sub+'/'+game+'/minutes/';
  if(request.method==='GET') return json((await store.list({prefix})).blobs.length);
  if(request.method!=='PUT' || request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json(null,403);
  const body=await request.json().catch(()=>null);
  if(!/^[a-f0-9-]{36}$/.test(body?.session) || !Number.isSafeInteger(body?.minute) || body.minute<1) return json(null,400);
  // Each elapsed minute has a stable key, including across network retries.
  await store.set(prefix+body.session+'/'+body.minute,'1');
  return json(true);
}
