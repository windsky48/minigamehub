import { roomResponse } from '../../server/skyports.mjs';

export async function onRequest({request, env}) {
  if (request.method !== 'POST') return Response.json({error:'请使用 POST 请求'}, {status:405});
  const {status, body} = await roomResponse(env, await request.text());
  return Response.json(body, {status, headers:{'Cache-Control':'no-store'}});
}
