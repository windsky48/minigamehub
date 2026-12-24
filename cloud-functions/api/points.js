import {getStore} from '@edgeone/pages-blob';
import {json,read} from '../../server/account.mjs';
import {DAILY_POINTS} from '../../shared/daily.mjs';
import {offers} from '../../shared/exchange.mjs';

// The debit and receipt must commit together, including requests from other devices.
const redeem = `
local previous=redis.call('HGET',KEYS[1],ARGV[3])
if previous then return previous==ARGV[4] and 1 or -1 end
local spent=tonumber(redis.call('HGET',KEYS[1],'spent') or '0')
if tonumber(ARGV[1])-spent<tonumber(ARGV[2]) then return 0 end
redis.call('HSET',KEYS[1],'spent',spent+tonumber(ARGV[2]),ARGV[3],ARGV[4])
return 1`;

async function redis(env,command){
  const response=await fetch(env.UPSTASH_REDIS_REST_URL,{
    method:'POST',headers:{Authorization:'Bearer '+env.UPSTASH_REDIS_REST_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify(command)
  });
  if(!response.ok) throw Error('Ledger unavailable');
  const reply=await response.json();
  if(reply.error) throw Error('Ledger unavailable');
  return reply.result;
}

export async function onRequest(context){
  const {request,env}=context;
  const player=await read(context,'player');
  if(!player) return json(null,401);
  if(request.headers.get('x-player')!==player.sub) return json(null,403);
  const write=request.method==='POST';
  if(!write && request.method!=='GET') return json(null,405);
  if(write && request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json(null,403);
  const prefix=player.sub+'/daily/';
  const store=getStore({name:'player-library',consistency:'strong'});
  const {blobs}=await store.list({prefix});
  const days=new Set(blobs.map(({key})=>key.slice(prefix.length)).filter(day=>/^\d{4}-\d{2}-\d{2}$/.test(day))).size;
  const earned=days*DAILY_POINTS;
  const key='minigamehub:points:'+player.sub;
  // Never display gross earnings as spendable when the debit ledger is offline.
  if(!env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN)
    return write?json('兑换服务尚未配置',503):json({earned,days,balance:null});
  try{
    if(!write){
      const spent=Number(await redis(env,['HGET',key,'spent']) || 0);
      return json({earned,balance:earned-spent,days});
    }
    const body=await request.json().catch(()=>null);
    if(!body || !Object.hasOwn(offers,body.game) || !/^[a-f0-9-]{36}$/.test(body.id)) return json('兑换参数无效',400);
    const offer=offers[body.game];
    const result=await redis(env,['EVAL',redeem,'1',key,String(earned),String(offer.points),body.id,body.game]);
    if(result!==1) return json(result===0?'积分不足':'订单与游戏不匹配',409);
    return json({id:body.id,amount:offer.amount});
  }catch{return json('积分服务暂不可用，请稍后重试',503);}
}
