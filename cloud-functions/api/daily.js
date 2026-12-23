import { getStore } from '@edgeone/pages-blob';
import { json, read } from '../../server/account.mjs';
import { challengeDay, solved } from '../../shared/daily.mjs';

export async function onRequest(context) {
  const {request, env} = context;
  const player = await read(context, 'player');
  if (!player) return json(null, 401);
  if (request.headers.get('x-player') !== player.sub) return json(null, 403);
  const day = challengeDay();
  const store = getStore({name:'player-library', consistency:'strong'});
  const key = player.sub+'/daily/'+day;
  async function result() {
    const record=await store.get(key);
    // Earlier releases stored only a completion flag.
    const steps=Number(record);
    const scored=Number.isInteger(steps) && steps>=6 && steps<=100;
    const published=scored && Boolean(await store.get('daily-ranking/'+day+'/'+player.sub));
    return {day,completed:record==='1' || scored,steps:scored?steps:undefined,published};
  }
  if (request.method === 'GET') return json(await result());
  if (request.method !== 'PUT' || request.headers.get('origin') !== new URL(env.SITE_URL).origin) return json(null, 403);
  const body = await request.json().catch(()=>null);
  if (body?.day !== day) return json(null, 409);
  if (!solved(day, body.moves)) return json(null, 400);
  if(await store.get(key)===null) await store.set(key,String(body.moves.length/2));
  return json(await result());
}
