import { randomBytes } from 'node:crypto';
import { json, read } from '../../server/account.mjs';
import { withDatabase } from '../../server/database.mjs';

const clamp = (n, min, max) => Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
const point = p => ({x:clamp(p?.x,1,150),y:clamp(p?.y,1,150)});
const cell = p => Array.isArray(p) && p.length === 2 && p.every(n=>Number.isInteger(n)&&n>0&&n<151);
const cellKey = p => p.join(',');
const result = (error,status) => ({error,status});
const exits=[[81,81],[57,93],[63,105],[75,87],[141,75]];

async function play(db, account, input){
 const name=String(account.name || '玩家').slice(0,48);
 let code=input.code;
 if(input.action==='create'){
  await db.query('select pg_advisory_xact_lock(hashtext($1))',[account.sub]);
  const quota=await db.query("select count(*) filter (where created_at>now()-interval '1 hour') as recent,count(*) as total from ward_rooms where host=$1",[account.sub]);
  if(+quota.rows[0].recent>=10||+quota.rows[0].total>=100)return result('已达到创建房间上限',429);
  let created;
  do{
   code=randomBytes(4).toString('hex').toUpperCase();
   created=await db.query('insert into ward_rooms(code,host) values($1,$2) on conflict do nothing returning code',[code,account.sub]);
  }while(!created.rowCount);
 }
 if(typeof code!=='string'||!/^[0-9A-F]{8}$/.test(code))return result('请输入 8 位房间码',400);
 const room=(await db.query('select host,state,messages from ward_rooms where code=$1 for update',[code])).rows[0];
 if(!room)return result('房间不存在',404);
 const members=(await db.query('select account,name,progress,seen_at from ward_members where code=$1 order by account',[code])).rows;
 let member=members.find(row=>row.account===account.sub);
 if(!member){
  if(!['create','join'].includes(input.action))return result('请先加入房间',403);
  if(members.length>=2)return result('房间已有两名玩家',409);
  member={account:account.sub,name,progress:null};
  members.push(member);
  await db.query('insert into ward_members(code,account,name) values($1,$2,$3)',[code,account.sub,name]);
 }
 const host=room.host===account.sub;
 let state=room.state;
 let dirty=false;
 if(input.action==='start'){
  if(!host||members.length!==2||members.some(row=>row!==member&&Date.now()-new Date(row.seen_at).getTime()>12000)||state&&!state.complete)
   return result('两名玩家在线后由房主开始',409);
  const stage=state?state.stage+1:0;
  if(stage>=5)return result('五关均已通关',409);
  const pieces=input.pieces;
  if(!Array.isArray(pieces)||pieces.length!==(stage<2?1:3)||!pieces.every(cell)||new Set(pieces.map(cellKey)).size!==pieces.length)
   return result('钥匙位置无效',400);
  state={stage,pieces,taken:[],assembled:false,doors:[],watcher:input.watcher?point(input.watcher):null,complete:false};
  dirty=true;
 }
 if(input.action==='sync'&&state&&!state.complete&&input.stage===state.stage&&input.player){
  const player=input.player,position=point(player);
  const [exitX,exitY]=exits[state.stage];
  member.progress={stage:state.stage,...position,angle:clamp(player.angle,-Math.PI,Math.PI),stamina:clamp(player.stamina,0,100),
   charge:Number.isFinite(player.charge)?clamp(player.charge,0,10):null,
   mapDrops:Array.isArray(player.mapDrops)?player.mapDrops.filter(cell).slice(0,2):null,
   exhausted:player.exhausted===true,elapsed:clamp(player.elapsed,0,1e7),
   exit:Math.floor(position.x)===exitX&&Math.floor(position.y)===exitY,running:player.running===true};
  const taken=Array.isArray(input.taken)?input.taken:[];
  const doors=Array.isArray(input.doors)?input.doors.filter(cell):[];
  state.taken=[...new Set([...state.taken,...taken.filter(i=>Number.isInteger(i)&&i>=0&&i<state.pieces.length)])];
  if(state.taken.length===state.pieces.length&&(state.pieces.length===1||input.assembled===true))state.assembled=true;
  state.doors=[...new Map([...state.doors,...doors].map(p=>[cellKey(p),p])).values()].slice(0,4096);
  if(host)state.watcher=input.watcher?point(input.watcher):null;
  state.complete=state.assembled===true&&members.length===2&&members.every(row=>
   row.progress?.stage===state.stage&&row.progress.exit&&(row===member||Date.now()-new Date(row.seen_at).getTime()<5000));
  dirty=true;
 }
 if(input.action==='chat'){
  const message=typeof input.text==='string'?input.text.trim():'';
  if(!message||message.length>160)return result('消息限 160 字',400);
  const now=Date.now();
  if(room.messages.some(entry=>entry.account===account.sub&&now-entry.at<800))return result('发送太快，请稍后重试',429);
  room.messages=[...room.messages,{account:account.sub,name:member.name,text:message,at:now}].slice(-50);
  await db.query('update ward_rooms set messages=$2 where code=$1',[code,JSON.stringify(room.messages)]);
 }
 if(dirty)await db.query('update ward_rooms set state=$2 where code=$1',[code,JSON.stringify(state)]);
 member.seen_at=new Date();
 await db.query('update ward_members set progress=$3,seen_at=now() where code=$1 and account=$2',[code,account.sub,member.progress]);
 return {code,host,state,player:member.progress,partner:members.find(row=>row!==member&&row.progress?.stage===state?.stage&&Date.now()-new Date(row.seen_at).getTime()<12000)?.progress??null,
  online:members.filter(row=>Date.now()-new Date(row.seen_at).getTime()<12000).length,
  messages:room.messages.map(({name,text,at})=>({name,text,at}))};
}

export async function onRequestPost(context){
 const {request}=context;
 if(request.headers.get('origin')!==new URL(context.env.SITE_URL || request.url).origin)return json({error:'请求来源无效'},403);
 const account=await read(context,'player');
 if(!account)return json({error:'请先登录游戏站账号'},401);
 try{
  const raw=await request.text();
  if(raw.length>32000)return json({error:'请求过大'},413);
  let input;
  try{input=JSON.parse(raw)}catch{return json({error:'请求格式无效'},400)}
  if(!['create','join','start','sync','chat'].includes(input?.action))return json({error:'操作无效'},400);
  const response=await withDatabase(context.env,async db=>{
   await db.query('begin');
   try{
    const value=await play(db,account,input);
    await db.query('commit');
    return value;
   }catch(error){
    await db.query('rollback');
    throw error;
   }
  });
  return json(response,response.status??200);
 }catch(error){
  console.error('Ward room request failed',error.code||error.name);
  return json({error:'双人服务暂不可用'},503);
 }
}
