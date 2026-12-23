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
  if (request.method === 'GET') return json({day, completed: await store.get(key) === '1'});
  if (request.method !== 'PUT' || request.headers.get('origin') !== new URL(env.SITE_URL).origin) return json(null, 403);
  const body = await request.json().catch(()=>null);
  if (body?.day !== day) return json(null, 409);
  if (!solved(day, body.moves)) return json(null, 400);
  await store.set(key, '1');
  return json({day, completed:true});
}
