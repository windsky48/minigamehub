import { getStore } from '@edgeone/pages-blob';
import { json, read } from '../../server/account.mjs';

export async function onRequest(context) {
  const { request, env } = context;
  const player = await read(context, 'player');
  if (!player) return json(null, 401);
  const game = new URL(request.url).searchParams.get('game');
  if (!game || !/^[a-z0-9-]{1,64}$/.test(game)) return json(null, 400);
  if (request.headers.get('x-player') !== player.sub) return json(null, 403);
  const store = getStore({name:'player-library', consistency:'strong'});
  const key = player.sub + '/' + game + '/';
  if (request.method === 'GET') {
    const [favorite, visited] = await Promise.all(['favorite','visited'].map(field => store.get(key + field, {type:'json'})));
    return json({favorite:favorite === true, visited:visited || 0});
  }
  if (request.method !== 'PUT' || request.headers.get('origin') !== new URL(env.SITE_URL).origin) return json(null,403);
  const action = await request.json();
  if (action === 'visit') await store.setJSON(key+'visited', Date.now());
  else if (typeof action === 'boolean') await store.setJSON(key+'favorite', action);
  else return json(null,400);
  return json(true);
}
