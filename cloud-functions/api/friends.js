import {createHash,randomUUID} from 'node:crypto';
import {getStore} from '@edgeone/pages-blob';
import {json,read} from '../../server/account.mjs';

const readJson=(store,key)=>store.get(key,{type:'json'});
const pairKey=(a,b)=>'pairs/'+[a,b].sort().join('/');
const indexKey=(owner,peer)=>'contacts/'+owner+'/'+peer;

async function currentPair(store,key){
  const pair=await readJson(store,key);
  if(!pair || await store.get('removed/'+pair.id)) return null;
  return pair;
}

export async function onRequest(context){
  const {request,env}=context;
  const player=await read(context,'player');
  if(!player) return json('请先登录',401);
  if(request.headers.get('x-player')!==player.sub) return json('账号已切换，请刷新',403);
  if(request.method!=='POST' || request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json('请求来源无效',403);
  const body=await request.json().catch(()=>null);
  const mine=createHash('sha256').update('friend-code/'+player.sub).digest('hex').slice(0,20).toUpperCase();
  const store=getStore({name:'player-friends',consistency:'strong'});
  if(body?.action==='list'){
    const profile='names/'+mine;
    if(await store.get(profile)!==player.name) await store.set(profile,player.name);
    const prefix='contacts/'+mine+'/';
    const {blobs}=await store.list({prefix});
    const contacts=[];
    for(let offset=0;offset<blobs.length;offset+=16){
      const batch=await Promise.all(blobs.slice(offset,offset+16).map(async ({key})=>{
        const code=key.slice(prefix.length);
        const pair=await currentPair(store,pairKey(mine,code));
        if(!pair) return null;
        const [name,accepted]=await Promise.all([store.get('names/'+code),store.get('accepted/'+pair.id)]);
        return {code,name:name || '玩家',id:pair.id,state:accepted?'friend':pair.from===mine?'sent':'received'};
      }));
      contacts.push(...batch.filter(Boolean));
    }
    return json({code:mine,contacts});
  }
  const peer=body?.code;
  if(typeof peer!=='string' || !/^[0-9A-F]{20}$/.test(peer) || peer===mine) return json('请输入其他玩家的好友码',400);
  const key=pairKey(mine,peer);
  const pair=await currentPair(store,key);
  if(body.action==='request'){
    if(pair) return json(true);
    if(!await store.get('names/'+peer)) return json('未找到该好友码',404);
    // Both accounts can discover the pair before its request becomes visible.
    await Promise.all([store.set(indexKey(mine,peer),'1'),store.set(indexKey(peer,mine),'1')]);
    await store.setJSON(key,{id:randomUUID(),from:mine});
    return json(true);
  }
  if(!pair || pair.id!==body.id) return json('申请状态已变化，请刷新',409);
  if(body.action==='accept' && pair.from===peer){
    await store.set('accepted/'+pair.id,'1');
    return json(true);
  }
  if(body.action==='remove'){
    await store.set('removed/'+pair.id,'1');
    await store.delete('accepted/'+pair.id);
    return json(true);
  }
  return json('无效操作',400);
}
