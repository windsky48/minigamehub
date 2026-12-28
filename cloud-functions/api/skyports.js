import { read } from '../../server/account.mjs';
import { readLimitedText } from '../../server/request-body.mjs';
import { roomResponse } from '../../server/skyports.mjs';

export async function onRequest(context) {
  const {request,env}=context;
  if (request.method !== 'POST') return Response.json({error:'请使用 POST 请求'}, {status:405});
  if (request.headers.get('origin') !== new URL(env.SITE_URL).origin ||
      request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({error:'来源无效'}, {status:403});
  }
  const raw=await readLimitedText(request,1500000);
  if (raw===null) return Response.json({error:'存档过大'}, {status:413});
  const {status,body}=await roomResponse(env,raw,async () => (await read(context,'player'))?.sub);
  return Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
}
