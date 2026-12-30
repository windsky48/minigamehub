import { randomBytes } from 'node:crypto';
import { isAdmin, json, read } from '../../server/account.mjs';
import { withDatabase } from '../../server/database.mjs';
import { availableVoiceProviders, voiceCredentials } from '../../server/ward-voice.mjs';

const clamp = (n, min, max) => Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
const point = p => ({x:clamp(p?.x,1,150),y:clamp(p?.y,1,150)});
const cell = p => Array.isArray(p) && p.length === 2 && p.every(n=>Number.isInteger(n)&&n>0&&n<151);
const cellKey = p => p.join(',');
const result = (error,status) => ({error,status});
const exits=[[81,81],[57,93],[63,105],[75,87],[141,75]];
const capacity=6;
const onlineWindow=12000;
const dropWindow=60000;
const switchCooldown=15000;
const online=(row,now)=>now-new Date(row.seen_at).getTime()<onlineWindow;
const voteProvider=rows=>rows.filter(row=>row.mainland).length>rows.length/2?'shengwang':'agora';
const otherProvider=provider=>provider==='agora'?'shengwang':'agora';
const isMainland=({geo})=>geo?.countryCodeAlpha2==='CN'||String(geo?.countryCodeNumeric)==='156';

async function play(db, account, input, env, mainland){
 const now=Date.now();
 const name=String(account.name || '玩家').slice(0,48);
 let code=input.code;
 if(input.action==='create'){
  const custom=input.customCode;
  if(custom!==undefined&&!isAdmin(env,account.sub))return result('仅管理员可指定房间码',403);
  if(custom!==undefined&&(typeof custom!=='string'||!/^[0-9a-f]{8}$/i.test(custom.trim())))return result('请输入 8 位十六进制房间码',400);
  await db.query('select pg_advisory_xact_lock(hashtext($1))',[account.sub]);
  const quota=await db.query("select count(*) filter (where created_at>now()-interval '1 hour') as recent,count(*) as total from ward_rooms where host=$1",[account.sub]);
  if(+quota.rows[0].recent>=10||+quota.rows[0].total>=100)return result('已达到创建房间上限',429);
  let created;
  do{
   code=custom===undefined?randomBytes(4).toString('hex').toUpperCase():custom.trim().toUpperCase();
   created=await db.query('insert into ward_rooms(code,host) values($1,$2) on conflict do nothing returning code',[code,account.sub]);
   if(custom!==undefined&&!created.rowCount)return result('该房间码已被使用',409);
  }while(!created.rowCount);
 }
 if(typeof code!=='string'||!/^[0-9A-F]{8}$/.test(code))return result('请输入 8 位房间码',400);
 const room=(await db.query('select host,state,messages,voice from ward_rooms where code=$1 for update',[code])).rows[0];
 if(!room)return result('房间不存在',404);
 const members=(await db.query('select account,name,progress,seen_at,ready,active,mainland,avatar from ward_members where code=$1 order by account',[code])).rows;
 let member=members.find(row=>row.account===account.sub);
 const host=room.host===account.sub;
 let state=room.state;
 let dirty=false;
 if(state&&!state.complete&&!Array.isArray(state.roster)){
  state.roster=members.filter(row=>row.active).map(row=>row.account);
  dirty=true;
 }
 const inRound=Boolean(state&&!state.complete);
 const joining=['create','join'].includes(input.action);
 if(!member?.active){
  if(!joining)return result('请先加入房间',403);
  if(inRound&&!state.roster.includes(account.sub))return result('本关已开始，请在下一关开始前加入',409);
  if(members.filter(row=>row.active).length>=capacity)return result('房间已满，最多 6 人',409);
 }
 if(!member){
  member={account:account.sub,name,progress:null,ready:false,active:true,avatar:0};
  members.push(member);
  await db.query('insert into ward_members(code,account,name) values($1,$2,$3)',[code,account.sub,name]);
 }
 if(input.action==='leave'){
  if(input.player&&inRound)updateProgress();
  member.ready=false;
  member.active=inRound||host;
  member.seen_at=new Date(now-onlineWindow);
 }else{
  if(!online(member,now))member.ready=false;
  member.active=true;
  member.seen_at=new Date(now);
 }
 member.mainland=mainland;
 const active=()=>members.filter(row=>row.active);
 const onlineMembers=()=>active().filter(row=>online(row,now));
 const canStart=()=>!inRound&&(!state||state.complete&&state.stage<4)&&active().length>=2&&
  active().every(row=>row.ready&&online(row,now));
 if(input.action==='avatar'){
  if(inRound||member.ready)return result('请取消准备后再更换角色',409);
  if(!Number.isInteger(input.avatar)||input.avatar<0||input.avatar>4)return result('角色选项无效',400);
  member.avatar=input.avatar;
 }
 if(input.action==='ready'){
  if(inRound)return result('本关已开始',409);
  if(typeof input.ready!=='boolean')return result('准备状态无效',400);
  member.ready=input.ready;
 }
 if(input.action==='drop'){
  if(!host)return result('只有房主可以移出离线成员',403);
  const target=active().find(row=>row.account===input.memberId&&row!==member);
  if(!target||now-new Date(target.seen_at).getTime()<dropWindow)return result('该玩家尚未离线满 60 秒',409);
  target.active=false;
  target.ready=false;
  await db.query('update ward_members set active=false,ready=false where code=$1 and account=$2',[code,target.account]);
  if(inRound){
   state.roster=state.roster.filter(id=>id!==target.account);
   dirty=true;
  }
 }
 if(input.action==='start'){
  if(!host||!canStart())return result('至少两人在线，所有成员准备后由房主开始',409);
  const stage=state?state.stage+1:0;
  if(stage>=5)return result('五关均已通关',409);
  const pieces=input.pieces;
  if(!Array.isArray(pieces)||pieces.length!==(stage<2?1:3)||!pieces.every(cell)||new Set(pieces.map(cellKey)).size!==pieces.length)
   return result('钥匙位置无效',400);
  state={stage,pieces,taken:[],assembled:false,doors:[],watcher:input.watcher?point(input.watcher):null,complete:false,
   roster:active().map(row=>row.account)};
  state.initialWatcher=state.watcher;
  state.startedAt=now;
  for(const row of active())row.ready=false;
  await db.query('update ward_members set ready=false where code=$1',[code]);
  dirty=true;
 }
 function updateProgress(){
  if(!inRound||input.stage!==state.stage||!input.player||!state.roster.includes(account.sub))return;
  if((input.revision??0)!==(state.revision??0))return;
  const frozen=now<(state.freeze?.until??0);
  if(frozen&&state.freeze.owner!==account.sub)return;
  const prior=member.progress;
  const player=input.player,position=point(player);
  const [exitX,exitY]=exits[state.stage];
  member.progress={stage:state.stage,...position,angle:clamp(player.angle,-Math.PI,Math.PI),stamina:clamp(player.stamina,0,100),
   charge:Number.isFinite(player.charge)?clamp(player.charge,0,10):null,
   mapDrops:Array.isArray(player.mapDrops)?player.mapDrops.filter(cell).slice(0,2):null,
   exhausted:player.exhausted===true,elapsed:clamp(player.elapsed,0,1e7),
   exit:Math.floor(position.x)===exitX&&Math.floor(position.y)===exitY,running:player.running===true,voiceNoise:player.voiceNoise===true};
  const sameStage=prior?.stage===state.stage;
  member.progress.timeItems=prior?.timeItems??[false,false];
  member.progress.timeDrops=sameStage&&Array.isArray(prior.timeDrops)?prior.timeDrops:
   (Array.isArray(player.timeDrops)?player.timeDrops.filter(p=>Array.isArray(p)&&[0,1].includes(p[0])&&cell(p.slice(1))).slice(0,2):[]);
  if(!frozen)member.progress.timeDrops=member.progress.timeDrops.filter(([item,x,y])=>{
   if(Math.floor(position.x)!==x||Math.floor(position.y)!==y)return true;
   member.progress.timeItems[item]=true;return false;
  });
  if(frozen){dirty=true;return}
  const taken=Array.isArray(input.taken)?input.taken:[];
  const doors=Array.isArray(input.doors)?input.doors.filter(cell):[];
  state.taken=[...new Set([...state.taken,...taken.filter(i=>Number.isInteger(i)&&i>=0&&i<state.pieces.length)])];
  if(state.taken.length===state.pieces.length&&(state.pieces.length===1||input.assembled===true))state.assembled=true;
  state.doors=[...new Map([...state.doors,...doors].map(p=>[cellKey(p),p])).values()].slice(0,4096);
  if(host)state.watcher=input.watcher?point(input.watcher):null;
  dirty=true;
 }
 if(input.action==='sync')updateProgress();
 if(inRound&&now>=(state.freeze?.until??0)&&dirty&&input.action==='sync'){
  const entries=state.history??=[];
  if(!entries.length||now-entries.at(-1).at>=450){
   entries.push({at:now,taken:state.taken,assembled:state.assembled,doors:state.doors,watcher:state.watcher,
    players:members.filter(row=>row.progress?.stage===state.stage).map(row=>[row.account,row.progress])});
   while(entries.length>1&&entries[1].at<=now-6000)entries.shift();
  }
 }
 if(input.action==='time-item'){
  const item=input.item;
  if(!inRound||input.stage!==state.stage||(input.revision??0)!==(state.revision??0)||
   !state.roster.includes(account.sub)||now<(state.freeze?.until??0)||![0,1].includes(item)||
   !member.progress?.timeItems?.[item])return result('此时无法使用时间道具',409);
  member.progress.timeItems=member.progress.timeItems.map((held,index)=>index===item?false:held);
  state.revision=(state.revision??0)+1;
  state.effect={item,at:now};
  if(item===0){
   state.freeze={owner:account.sub,until:now+5000};
   if(state.startedAt!==undefined)state.startedAt+=5000;
   for(const entry of state.history??[])entry.at+=5000;
  }
  else{
   const entries=state.history??[];
   const target=now-6000;
   const saved=state.startedAt!==undefined&&target<state.startedAt?null:
    entries.findLast(entry=>entry.at<=target)??entries[0];
   const start={x:3.5,y:3.5,angle:0,elapsed:0,stamina:100,exhausted:false,exit:false};
   state.taken=saved?.taken??[];state.assembled=saved?.assembled??false;
   state.doors=saved?.doors??[];state.watcher=saved?saved.watcher:state.initialWatcher??state.watcher;
   state.history=[];
   for(const row of members.filter(row=>state.roster.includes(row.account))){
    const prior=row.progress;
    const snapshot=saved?.players.find(([id])=>id===row.account)?.[1]??start;
    row.progress={...prior,...snapshot,stage:state.stage,timeItems:prior?.timeItems??[false,false],
     timeDrops:prior?.timeDrops,charge:prior?.charge,mapDrops:prior?.mapDrops,running:false,voiceNoise:false};
    if(row!==member)await db.query('update ward_members set progress=$3 where code=$1 and account=$2',[code,row.account,row.progress]);
   }
  }
  dirty=true;
 }
 if(inRound&&now>=(state.freeze?.until??0)&&input.action!=='time-item'&&dirty&&state.assembled&&state.roster.every(id=>members.some(row=>
  row.account===id&&row.progress?.stage===state.stage&&row.progress.exit&&online(row,now))))state.complete=true;
 if(input.action==='chat'){
  const message=typeof input.text==='string'?input.text.trim():'';
  if(!message||message.length>160)return result('消息限 160 字',400);
  if(room.messages.some(entry=>entry.account===account.sub&&now-entry.at<800))return result('发送太快，请稍后重试',429);
  room.messages=[...room.messages,{account:account.sub,name:member.name,text:message,at:now}].slice(-50);
  await db.query('update ward_rooms set messages=$2 where code=$1',[code,JSON.stringify(room.messages)]);
 }
 const providers=availableVoiceProviders(env);
 const originalVoice=room.voice;
 const voice={epoch:0,...originalVoice};
 const preferred=inRound&&voice.preferred?voice.preferred:voteProvider(onlineMembers());
 const available=[preferred,otherProvider(preferred)].filter(provider=>providers.includes(provider));
 const setProvider=provider=>{
  if(voice.provider!==provider){voice.provider=provider;voice.epoch++}
 };
 if(voice.preferred!==preferred||!available.includes(voice.provider)){
  voice.preferred=preferred;
  voice.switchedAt=0;
  setProvider(available[0]??null);
 }
 if(input.action==='voice-failed'&&input.epoch===voice.epoch&&now-(voice.switchedAt||0)>=switchCooldown){
  const fallback=otherProvider(voice.provider);
  if(available.includes(fallback)){
   setProvider(fallback);
   voice.switchedAt=now;
  }
 }
 if(dirty)await db.query('update ward_rooms set state=$2 where code=$1',[code,JSON.stringify(state)]);
 if(JSON.stringify(voice)!==JSON.stringify(originalVoice))
  await db.query('update ward_rooms set voice=$2 where code=$1',[code,JSON.stringify(voice)]);
 await db.query('update ward_members set progress=$3,seen_at=$4,ready=$5,active=$6,mainland=$7,avatar=$8 where code=$1 and account=$2',
  [code,account.sub,member.progress,member.seen_at,member.ready,member.active,member.mainland,member.avatar]);
 const credentials=input.action==='voice-token'&&voice.provider?
  await voiceCredentials(env,{provider:voice.provider,epoch:voice.epoch,code,account:account.sub}):undefined;
 const {history,...shared}=state??{};
 return {code,host,state:state?shared:null,player:member.progress,selfId:account.sub,serverNow:now,
  voice:{provider:voice.provider,epoch:voice.epoch},credentials,canStart:host&&input.action!=='start'&&canStart(),
  members:active().map(row=>({id:row.account,name:row.name,avatar:row.avatar,host:room.host===row.account,ready:row.ready&&online(row,now),
   online:online(row,now),canDrop:host&&row!==member&&now-new Date(row.seen_at).getTime()>=dropWindow})),
  partners:onlineMembers().filter(row=>row!==member&&row.progress?.stage===state?.stage&&row.progress).map(row=>({id:row.account,...row.progress,name:row.name,avatar:row.avatar})),
  online:onlineMembers().length,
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
  if(!['create','join','start','sync','chat','ready','leave','drop','voice-token','voice-failed','time-item','avatar'].includes(input?.action))return json({error:'操作无效'},400);
  const response=await withDatabase(context.env,async db=>{
   await db.query('begin');
   try{
    const value=await play(db,account,input,context.env,isMainland(context));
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
  return json({error:'多人服务暂不可用'},503);
 }
}
