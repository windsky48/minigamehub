import {json,read} from '../../server/account.mjs';
import {rewardRequest} from '../../server/reward-points.mjs';

export async function onRequest({request,env}) {
  const player = await read({request,env},'player');
  if (!player) return json(null,401);
  if (request.headers.get('x-player') !== player.sub) return json(null,403);
  try {
    if (request.method === 'GET')
      return json(await rewardRequest(env,'history?userId=' + encodeURIComponent(player.sub)));
    if (request.method !== 'POST') return json(null,405);
    if (request.headers.get('origin') !== new URL(env.SITE_URL).origin) return json(null,403);
    return json(await rewardRequest(env,'website/bind-code',{userId:player.sub,displayName:player.name}));
  } catch { return json('微信积分服务暂不可用',503); }
}
