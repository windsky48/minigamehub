import {getStore} from '@edgeone/pages-blob';
export async function redis(env,command){
  const response=await fetch(env.UPSTASH_REDIS_REST_URL,{
    method:'POST',headers:{Authorization:'Bearer '+env.UPSTASH_REDIS_REST_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify(command)
  });
  if(!response.ok) throw Error('Ledger unavailable');
  const reply=await response.json();
  if(reply.error) throw Error('Ledger unavailable');
  return reply.result;
}

export async function completedDays(id){
  const prefix=id+'/daily/';
  const store=getStore({name:'player-library',consistency:'strong'});
  const {blobs}=await store.list({prefix});
  const days=new Set(blobs.map(({key})=>key.slice(prefix.length)).filter(day=>/^\d{4}-\d{2}-\d{2}$/.test(day))).size;
  return days;
}
