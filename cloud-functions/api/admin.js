import {withDatabase} from '../../server/database.mjs';
import {getStore} from '@edgeone/pages-blob';
import {createHash} from 'node:crypto';
import {read,json,isAdmin,accountStore} from '../../server/account.mjs';
import {redis,completedDays} from '../../server/ledger.mjs';
import {rewardBalance} from '../../server/reward-points.mjs';
import {DAILY_POINTS} from '../../shared/daily.mjs';

async function erasePlayer(id,env){
  const store=name=>getStore({name,consistency:'strong'});
  const library=store('player-library'), saves=store('player-saves'), friends=store('player-friends');
  const code=createHash('sha256').update('friend-code/'+id).digest('hex').slice(0,20).toUpperCase();
  const contacts=await friends.list({prefix:'contacts/'+code+'/'});
  for(const {key} of contacts.blobs){
    const peer=key.split('/').pop();
    const pairKey='pairs/'+[code,peer].sort().join('/');
    const pair=await friends.get(pairKey,{type:'json'});
    if(pair) await Promise.all(['accepted/','removed/'].map(prefix=>friends.delete(prefix+pair.id)));
    await friends.delete(pairKey);
    await friends.delete('contacts/'+peer+'/'+code);
    await friends.delete(key);
  }
  await friends.delete('names/'+code);
  for(const [storage,prefix] of [[library,'daily-ranking/'],[library,id+'/'],[saves,id+'/']]){
    const {blobs}=await storage.list({prefix});
    const keys=blobs.filter(({key})=>prefix!=='daily-ranking/' || key.endsWith('/'+id));
    for(let i=0;i<keys.length;i+=20) await Promise.all(keys.slice(i,i+20).map(({key})=>storage.delete(key)));
  }
  await withDatabase(env,db=>db.query('DELETE FROM public.hub_play_time WHERE player=$1',[id]));
  if(env.UPSTASH_REDIS_REST_URL || env.UPSTASH_REDIS_REST_TOKEN) await redis(env,['DEL','minigamehub:points:'+id]);
}

export async function onRequestPost(context){
  const {request,env}=context;
  const player=await read(context,'player');
  if(!player || !isAdmin(env,player.sub)) return json('需要管理员权限',403);
  if(request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json('来源无效',403);
  const body=await request.json().catch(()=>null);
  const id=body?.target;
  if(typeof id!=='string' || !/^[a-f0-9]{64}$/.test(id)) return json('玩家编号无效',400);
  const access=accountStore(), key='status/'+id;
  if(body.action==='points'){
    if(!Number.isSafeInteger(body.amount) || body.amount<0 || body.amount>2147483647) return json('请输入有效积分',400);
    if(await access.get('deleted/'+id)) return json('账号已删除',409);
    let reward;
    try { reward=await rewardBalance(env,id); }
    catch { return json('微信积分查询失败，请稍后重试',503); }
    const earned=await completedDays(id)*DAILY_POINTS+reward.points;
    // Balance is earned minus spent. A negative spent value represents an admin credit.
    await redis(env,['HSET','minigamehub:points:'+id,'spent',String(earned-body.amount)]);
    return json(true);
  }
  if(id===player.sub) return json('无法停用当前管理员账号',400);
  if(body.action==='delete'){
    await access.set('deleted/'+id,'1');
    await erasePlayer(id,env);
    return json(true);
  }
  if(await access.get('deleted/'+id)) return json('账号已删除',409);
  if(body.action==='ban') await access.set(key,'banned');
  else if(body.action==='unban') await access.delete(key);
  else return json('未知操作',400);
  return json(true);
}
