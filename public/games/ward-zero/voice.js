'use strict';
const wardRtcProviders={
 agora:{area:'GLOBAL',url:'https://download.agora.io/sdk/release/AgoraRTC_N-4.25.0.js',name:'Agora'},
 shengwang:{area:'CHINA',url:'https://download.shengwang.cn/sdk/release/AgoraRTC_N-4.25.0.js',name:'声网'}
};
const wardRtcSdk=new Map();
function loadWardRtc(provider){
 if(wardRtcSdk.has(provider))return wardRtcSdk.get(provider);
 const load=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const fail=()=>{
   clearTimeout(timer);script.remove();
   reject(Error('语音组件暂不可用'));
  };
  const timer=setTimeout(fail,8000);
  script.src=wardRtcProviders[provider].url;
  script.onload=()=>{
   clearTimeout(timer);
   const sdk=window.AgoraRTC;
   if(sdk?.createClient)resolve(sdk);
   else fail();
  };
  script.onerror=fail;
  document.head.append(script);
 });
 wardRtcSdk.set(provider,load);
 void load.catch(()=>wardRtcSdk.delete(provider));
 return load;
}

function createWardVoice({request,status,noise,onMicrophone}){
 let room=null,session=null,track=null,enabled=false,started=false;
 let queue=Promise.resolve(),retryAt=0,reportedAt=0,renewTimer,disconnectTimer;
 const routeKey=()=>room?.voice?.provider?`${room.code}:${room.voice.provider}:${room.voice.epoch}`:'';
 const speakInterval=setInterval(()=>{
  if(enabled&&session?.connected&&track?.getVolumeLevel()>.08)noise();
 },360);

 function enqueue(work){
  queue=queue.then(work).catch(()=>status('语音暂不可用'));
  return queue;
 }
 function timed(operation,message){
  let timer;
  return Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),10000)})])
   .finally(()=>clearTimeout(timer));
 }
 async function stopClient(){
  clearTimeout(renewTimer);clearTimeout(disconnectTimer);
  const previous=session;session=null;
  closeTrack();
  if(previous)await timed(previous.client.leave(),'退出语音超时').catch(()=>{});
 }
 function closeTrack(){
  if(track){track.close();track=null}
 }
 function handleFailure(activeRoute){
  if(!started||activeRoute!==routeKey())return;
  retryAt=Date.now()+6000;
  if(Date.now()-reportedAt>=15000){
   reportedAt=Date.now();
   void request('voice-failed',{epoch:room.voice.epoch}).catch(()=>{});
  }
  status('语音连接中断，正在尝试恢复');
 }
 async function refresh(current){
  if(session!==current||current.key!==routeKey())return;
  try{
   const data=(await request('voice-token')).credentials;
   if(session!==current||current.key!==routeKey())return;
   if(!data||data.epoch!==room.voice.epoch)throw Error('语音令牌暂不可用');
   await timed(current.client.renewToken(data.token),'语音续期超时');
   scheduleRenewal(current,data.expiresAt);
  }catch{
   if(session!==current)return;
   handleFailure(current.key);
   await stopClient();
  }
 }
 function scheduleRenewal(current,expiresAt){
  clearTimeout(renewTimer);
  renewTimer=setTimeout(()=>enqueue(()=>refresh(current)),Math.max(1000,expiresAt-Date.now()-60000));
 }
 async function connect(){
  const key=routeKey();
  if(!room||!started||!key){
   await stopClient();
   status(room&&started?'房间语音暂不可用':'');
   return;
  }
  if(session?.key===key)return;
  await stopClient();
  if(key!==routeKey()||!started||Date.now()<retryAt)return;
  const provider=room.voice.provider;
  const config=wardRtcProviders[provider];
  status('正在连接 '+config.name);
  try{
   const data=(await request('voice-token')).credentials;
   if(key!==routeKey()||!started)return;
   if(!data||data.provider!==provider||data.epoch!==room.voice.epoch)throw Error('语音令牌暂不可用');
   const sdk=await loadWardRtc(provider);
   if(key!==routeKey()||!started)return;
   sdk.setArea({areaCode:config.area});
   const client=sdk.createClient({mode:'rtc',codec:'vp8'});
   const current={client,sdk,key,connected:false};
   session=current;
   client.on('user-published',async(user,mediaType)=>{
    if(mediaType!=='audio'||session!==current)return;
    try{
     await client.subscribe(user,'audio');
     if(session===current)user.audioTrack?.play();
    }catch{
     if(session===current)status('队友声音暂不可用');
    }
   });
   client.on('connection-state-change',next=>{
    if(session!==current||!current.connected)return;
    clearTimeout(disconnectTimer);
    if(next==='DISCONNECTED'||next==='RECONNECTING'){
     disconnectTimer=setTimeout(()=>enqueue(async()=>{
      if(session!==current)return;
      handleFailure(key);await stopClient();
     }),next==='DISCONNECTED'?1000:10000);
    }
   });
   await timed(client.join(data.appId,data.channel,data.token,data.uid),'加入语音超时');
   if(key!==routeKey()||!started){await stopClient();return}
   current.connected=true;
   scheduleRenewal(current,data.expiresAt);
   status('已连接 '+config.name);
  }catch{
   handleFailure(key);
   await stopClient();
  }
  await updateMicrophone();
 }
 async function updateMicrophone(){
  const current=session;
  if(!current?.connected)return;
  try{
   if(enabled&&!track){
    const microphone=await current.sdk.createMicrophoneAudioTrack();
    if(session!==current||!enabled){microphone.close();return}
    track=microphone;
    await timed(current.client.publish(track),'发布麦克风超时');
   }else if(track&&!enabled){
    const mutedTrack=track;track=null;
    mutedTrack.close();
    await timed(current.client.unpublish(mutedTrack),'关闭麦克风超时');
   }
   status(enabled?'麦克风已开启':'麦克风已静音');
  }catch(error){
   const localError=/PERMISSION|DEVICE|NOT.READABLE|NOT.FOUND|NOT.ALLOWED|MEDIA_OPTION/i.test(String(error.code||error.name));
   closeTrack();
   if(localError){
    enabled=false;
    onMicrophone(false);
    status('无法开启麦克风，请检查浏览器权限和输入设备');
   }else{
    handleFailure(current.key);
    await stopClient();
   }
  }
 }
 function setRoom(next){
  const oldKey=routeKey(),oldCode=room?.code;
  room=next;
  if(oldCode&&oldCode!==room?.code){
   enabled=started=false;
   closeTrack();
  }
  if(oldKey!==routeKey()){
   retryAt=0;reportedAt=0;
   enqueue(connect);
  }else if(started&&!session&&Date.now()>=retryAt)enqueue(connect);
 }
 function setEnabled(value){
  enabled=Boolean(value);started=true;
  return enqueue(async()=>{
   if(!session)await connect();else await updateMicrophone();
   return enabled;
  });
 }
 function close(){
  setRoom(null);
  clearInterval(speakInterval);
 }
 return {setRoom,setEnabled,close};
}
