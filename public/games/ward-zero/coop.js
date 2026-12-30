'use strict';
let coopRoom=null,coopStage=-1,coopRunning=false,coopBusy=false,coopWatcherTarget=null;
let coopLeaving=false;
let coopPending=null;
const coopPanel=document.createElement('section');
coopPanel.id='coop-panel';
coopPanel.hidden=true;
coopPanel.innerHTML=`
 <div class="coop-controls">
  <div class="coop-heading"><h2>多人合作</h2><button id="coop-leave" type="button">返回</button></div>
  <div id="coop-entry">
   <section class="coop-card"><h3>创建房间</h3><p>创建后会生成房间码，可以发给队友。</p><label id="coop-custom" hidden>自定义房间码（选填）<input id="coop-custom-code" maxlength="8" placeholder="8 位数字或 A–F" autocomplete="off"></label><button id="coop-create" type="button">创建房间</button></section>
   <section class="coop-card"><h3>加入房间</h3><label for="coop-code">8 位房间码</label><input id="coop-code" maxlength="8" placeholder="AB12CD34" autocomplete="off" spellcheck="false" aria-describedby="coop-join-error"><p id="coop-join-error" role="status"></p><button id="coop-join-button" type="button" disabled>加入房间</button></section>
  </div>
  <div id="coop-room-code" hidden><label for="coop-code-display">房间码</label><input id="coop-code-display" readonly><button id="coop-copy" type="button">复制</button></div>
 </div>
 <p id="coop-status" role="status"></p>
 <ul id="coop-members" aria-label="房间成员" hidden></ul>
 <fieldset id="coop-avatars" hidden><legend>选择角色</legend><div class="coop-avatar-grid"></div></fieldset>
 <div id="coop-ready-controls">
  <button id="coop-ready" type="button" hidden>准备</button>
  <button id="coop-start" type="button" hidden>开始探索</button>
 </div>
 <div id="coop-voice" hidden>
  <button id="coop-mic" type="button" aria-pressed="false">开启麦克风</button>
  <span id="coop-voice-status" role="status"></span>
 </div>
 <details id="coop-chat" hidden>
  <summary>房间聊天 <span id="coop-unread"></span></summary>
  <ol id="coop-messages" role="log" aria-label="聊天记录"></ol>
  <div class="coop-input-row"><input id="coop-text" maxlength="160" aria-label="聊天消息" placeholder="输入消息" autocomplete="off"><button id="coop-send-button" type="button">发送</button></div>
  <p id="coop-chat-status" role="status"></p>
 </details>`;
document.body.append(coopPanel);
const avatarButtons=playerAppearances.map(({name},avatar)=>{
 const button=document.createElement('button');
 button.type='button';button.onclick=()=>void coopAction('avatar',{avatar});
 const image=document.createElement('img');
 image.src=playerArt[avatar].toDataURL();image.alt='';
 button.append(image,name);el('coop-avatars').querySelector('.coop-avatar-grid').append(button);
 return button;
});
const coopButton=document.createElement('button');
coopButton.id='coop-mode';coopButton.type='button';coopButton.textContent='多人合作';
el('selectStage').after(coopButton);
let coopVoiceUntil=0;
const isCoopSpeaking=()=>el('coop-mic').getAttribute('aria-pressed')==='true'&&Date.now()<coopVoiceUntil;
const coopVoice=createWardVoice({
 request:async(action,data={})=>{
  const code=coopRoom?.code;
  const reply=await roomRequest({action,code,...data});
  if(reply.error)throw Error(reply.error);
  if(coopRoom?.code===code&&reply.voice.epoch>=coopRoom.voice.epoch){
   coopRoom.voice=reply.voice;coopVoice.setRoom({code,voice:reply.voice});
  }
  return reply;
 },
 status:message=>{el('coop-voice-status').textContent=message},
 noise:()=>{coopVoiceUntil=Date.now()+950},
 onMicrophone:showCoopMic
});
function showCoopMic(enabled){
 const mic=el('coop-mic');
 mic.setAttribute('aria-pressed',String(enabled));
 mic.textContent=enabled?'关闭麦克风':'开启麦克风';
 if(!enabled)coopVoiceUntil=0;
}
el('coop-mic').onclick=async()=>{
 const mic=el('coop-mic');
 const enabled=mic.getAttribute('aria-pressed')!=='true';
 mic.disabled=true;showCoopMic(enabled);
 try{showCoopMic(await coopVoice.setEnabled(enabled))}
 finally{mic.disabled=false}
};

function roomRequest(data,action){
 if(parent===window&&action==='permissions')return fetch('/api/auth/me',{cache:'no-store'}).then(response=>response.json());
 if(parent===window)return fetch('/api/ward-rooms',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(data),signal:AbortSignal.timeout(7000)}).then(response=>response.json());
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel();
  const timeout=setTimeout(()=>{channel.port1.close();reject(Error('房间连接超时'))},8000);
  channel.port1.onmessage=({data:reply})=>{clearTimeout(timeout);channel.port1.close();resolve(reply)};
  parent.postMessage({type:'ward-room',action,data},new URL(document.referrer||location.href).origin,[channel.port2]);
 });
}
function followCoopWatcher(dt){
 if(!watcher||!coopWatcherTarget)return;
 const blend=1-Math.exp(-dt*8);
 watcher.x+=(coopWatcherTarget.x-watcher.x)*blend;
 watcher.y+=(coopWatcherTarget.y-watcher.y)*blend;
 if(Math.hypot(watcher.x-x,watcher.y-y)<.53&&seesPlayer())catchPlayer();
}
function updateCoopUI(){
 const active=Boolean(coopRoom);
 const lobby=state==='coop';
 coopButton.hidden=state!=='home';
 coopPanel.hidden=!lobby&&!active;
 coopPanel.classList.toggle('in-game',!lobby);
 document.body.classList.toggle('coop-active',active&&!lobby);
 coopPanel.querySelector('.coop-controls').hidden=!lobby;
 el('coop-entry').hidden=active;
 el('coop-room-code').hidden=!active;
 el('coop-code-display').value=coopRoom?.code??'';
 el('coop-ready-controls').hidden=!lobby||!active;
 const preparing=active&&(!coopRoom.state||coopRoom.state.complete&&coopRoom.state.stage<4);
 const self=coopRoom?.members?.find(member=>member.id===coopRoom.selfId);
 const ready=Boolean(self?.ready);
 el('coop-avatars').hidden=!lobby||!preparing;
 avatarButtons.forEach((button,index)=>{
  button.disabled=ready;
  button.setAttribute('aria-pressed',String(index===(self?.avatar??0)));
 });
 el('coop-ready').hidden=!lobby||!preparing;
 el('coop-ready').textContent=ready?'取消准备':'准备';
 el('coop-ready').setAttribute('aria-pressed',String(ready));
 el('coop-start').hidden=!preparing||!coopRoom.host;
 el('coop-start').disabled=!coopRoom?.canStart;
 el('coop-start').textContent=coopRoom?.state?'开启下一关':'开始探索';
 el('coop-members').hidden=!active||(!lobby&&!coopRoom.members?.some(member=>member.canDrop));
 el('coop-voice').hidden=!active;
 el('coop-chat').hidden=!active;
 if(lobby)el('panel').hidden=true;
}
function syncPayload(){
 if(coopStage<0||coopRoom?.state?.complete)return {};
 return {stage:coopStage,revision:coopRoom?.state?.revision??0,player:{x,y,angle:Math.atan2(Math.sin(angle),Math.cos(angle)),stamina,
  timeDrops:timeDrops.map(p=>[p.item,p.col,p.row]),
  elapsed,exhausted,charge:mapCharge,mapDrops:mapDrops.map(({col,row})=>[col,row]),running:coopRunning&&state==='play',voiceNoise:state==='play'&&isCoopSpeaking()},
  taken:pieces.flatMap((piece,index)=>piece.taken?[index]:[]),assembled:hasKey,doors:opened,watcher:watcher&&{x:watcher.x,y:watcher.y}};
}
let chatVersion='';
function applyRoom(reply){
 const previous=coopRoom;
 if(previous?.code===reply.code&&previous.voice.epoch>reply.voice.epoch)reply.voice=previous.voice;
 coopRoom=reply;
 coopVoice.setRoom({code:reply.code,voice:reply.voice});
 const shared=reply.state;
 el('coop-status').textContent='房间 '+reply.code+' · '+reply.online+'/6 在线'+
  (shared?.complete?(shared.stage===4?' · 五关均已通过':' · 已通关，等待开启下一关'):reply.online<2?' · 等待队友':'');
 el('coop-members').replaceChildren(...(reply.members||[]).map(member=>{
  const row=document.createElement('li');
  row.textContent=member.name+(member.host?'（房主）':'')+(member.id===reply.selfId?'（你）':'')+' · '+(playerAppearances[member.avatar]?.name??playerAppearances[0].name)+' · '+(!member.online?'离线':member.ready?'已准备':'在线');
  if(member.canDrop){
   const button=document.createElement('button');button.type='button';button.textContent='移出';
   button.onclick=()=>void coopAction('drop',{memberId:member.id});row.append(' ',button);
  }
  return row;
 }));
 const version=JSON.stringify(reply.messages);
 if(version!==chatVersion){
  chatVersion=version;
  const log=el('coop-messages');
  log.replaceChildren(...reply.messages.map(message=>{
   const line=document.createElement('li');line.textContent=message.name+'：'+message.text;return line;
  }));
  log.scrollTop=log.scrollHeight;
  if(!el('coop-chat').open&&reply.messages.length)el('coop-unread').textContent='●';
 }
 if(shared&&!shared.complete){
  const entering=coopStage!==shared.stage;
  const effectChanged=(shared.revision??0)!==(previous?.state?.revision??0);
  const rewound=!entering&&effectChanged&&shared.effect?.item===1;
  if(entering){
   coopStage=shared.stage;
   enterStage(shared.stage,currentLayoutVersion,true);
   elapsed=0;
   const saved=reply.player;
   if(saved?.stage===shared.stage){
    ({x,y,angle,stamina,elapsed,exhausted}=saved);
   }
   pieces=shared.pieces.map(([col,row])=>({col,row,taken:false}));
   if(saved?.stage===shared.stage||saved?.stage===shared.stage-1){
    if(Array.isArray(saved.mapDrops))mapCharge=restoredCharge(saved.charge);
   }
   restoreMapDrops(saved?.stage===shared.stage&&Array.isArray(saved.mapDrops)
    ?saved.mapDrops.map(([col,row])=>({col,row})):undefined);
   spawnWatcher(shared.watcher);
  }
  frozenUntil=performance.now()+Math.max(0,(shared.freeze?.until??0)-reply.serverNow);
  if(effectChanged&&shared.effect&&reply.serverNow-shared.effect.at<1500)timeFlash={item:shared.effect.item,start:performance.now()};
  if(reply.player?.stage===shared.stage){
   const saved=reply.player;
   timeItems=saved.timeItems??timeItems;
   if(Array.isArray(saved.timeDrops))timeDrops=saved.timeDrops.map(([item,col,row])=>({item,col,row}));
   if(rewound){
    ({x,y,angle,elapsed,stamina,exhausted}=saved);
    joined=0;hasKey=shared.assembled;opened=[];
    for(const door of doors.values())map[door.row][door.col]='D';
    indexDoors();
    pieces.forEach(piece=>{piece.taken=false});
    spawnWatcher(shared.watcher);if(!shared.watcher)watcher=null;
    if(state==='assemble'||state==='caught'||state==='capture')screen('play');
   }
   updateInventory();
  }
  if(!reply.host){
   coopWatcherTarget=shared.watcher;
   if(entering||!watcher||!coopWatcherTarget)watcher=coopWatcherTarget&&{...coopWatcherTarget};
  }
  for(const [col,row] of shared.doors)if(map[row]?.[col]==='D')unlockDoor(col,row,entering||rewound);
  for(const index of shared.taken)pieces[index].taken=true;
  if(shared.assembled){
   hasKey=true;
   if(state==='assemble')screen('play');
  }
  if(entering)screen('play');
 }else if(shared?.complete&&(!previous?.state?.complete||previous.state.stage!==shared.stage)){
  screen('coop');
 }
 updateCoopUI();
}
async function coopAction(action,data={}){
 if(coopBusy){
  if(action==='sync'||coopPending)return false;
  return new Promise(resolve=>{coopPending=()=>resolve(coopAction(action,data))});
 }
 coopBusy=true;
 try{
  const reply=await roomRequest({action,code:coopRoom?.code,...data});
  if(reply.error)throw Error(reply.error);
  applyRoom(reply);
  return true;
 }catch(error){
  el(action==='chat'?'coop-chat-status':action==='join'?'coop-join-error':'coop-status').textContent=error.message;
  return false;
 }finally{
  coopBusy=false;
  const pending=coopPending;
  coopPending=null;
  pending?.();
 }
}
coopButton.onclick=()=>{
 el('coop-status').textContent='登录游戏站账号后可创建或加入房间';screen('coop');
 void roomRequest(null,'permissions').then(reply=>{el('coop-custom').hidden=reply?.admin!==true}).catch(()=>{el('coop-custom').hidden=true});
};
el('coop-create').onclick=()=>{
 const customCode=el('coop-custom').hidden?'':el('coop-custom-code').value.trim();
 if(customCode&&!/^[0-9a-f]{8}$/i.test(customCode)){
  el('coop-status').textContent='自定义房间码须为 8 位数字或 A–F。';return;
 }
 void coopAction('create',customCode?{customCode}:{});
};
function joinCoop(){
 const code=el('coop-code').value.trim().toUpperCase();
 if(/^[0-9A-F]{8}$/.test(code))void coopAction('join',{code});
}
el('coop-join-button').onclick=joinCoop;
el('coop-code').oninput=()=>{
 const code=el('coop-code').value.trim();
 el('coop-join-button').disabled=!/^[0-9a-f]{8}$/i.test(code);
 el('coop-join-error').textContent=code&&!/^[0-9a-f]+$/i.test(code)?'房间码只包含数字和 A–F。':'';
};
el('coop-copy').onclick=async()=>{
 const input=el('coop-code-display');
 const code=input.value;
 try{
  if(!navigator.clipboard)throw Error();
  await navigator.clipboard.writeText(code);
  el('coop-copy').textContent='已复制';
  setTimeout(()=>{el('coop-copy').textContent='复制'},1500);
 }catch{
  input.focus();input.select();
  el('coop-status').textContent='房间码已选中，请手动复制。';
 }
};
el('coop-start').onclick=()=>{
 if(coopBusy||!coopRoom?.canStart)return;
 const index=(coopRoom.state?.stage??-1)+1;
 enterStage(index,currentLayoutVersion,true);
 void coopAction('start',{pieces:pieces.map(p=>[p.col,p.row]),watcher:watcher&&{x:watcher.x,y:watcher.y}});
};
el('coop-ready').onclick=()=>{
 const self=coopRoom?.members?.find(member=>member.id===coopRoom.selfId);
 if(self)void coopAction('ready',{ready:!self.ready});
};
async function leaveCoop(){
 if(coopBusy||coopLeaving)return;
 coopLeaving=true;
 if(coopRoom){
  try{
   const reply=await roomRequest({action:'leave',code:coopRoom.code,...syncPayload()});
   if(reply.error)throw Error(reply.error);
  }catch(error){
   el('coop-status').textContent=error.message;
   coopLeaving=false;
   return;
  }
 }
 coopRoom=null;coopStage=-1;coopWatcherTarget=null;coopRunning=false;chatVersion='';
 coopVoice.setRoom(null);showCoopMic(false);
 el('coop-messages').replaceChildren();el('coop-chat').open=false;
 el('coop-unread').textContent='';el('coop-text').value='';el('coop-chat-status').textContent='';
 coopLeaving=false;
 enterStage(0);
 home();
}
el('coop-leave').onclick=()=>void leaveCoop();
el('coop-chat').ontoggle=()=>{if(el('coop-chat').open)el('coop-unread').textContent=''};
el('coop-text').onfocus=()=>{keys.clear();fingers.clear();touchRun=false};
async function sendCoopMessage(){
 const input=el('coop-text'),text=input.value.trim();
 if(!text)return;
 if(await coopAction('chat',{text})){
  if(input.value.trim()===text)input.value='';
  el('coop-chat-status').textContent='';
 }
}
el('coop-send-button').onclick=sendCoopMessage;
for(const [input,submit] of [['coop-code',joinCoop],['coop-text',sendCoopMessage]]){
 el(input).onkeydown=event=>{
  if(event.key!=='Enter'||event.isComposing||event.keyCode===229||event.repeat)return;
  event.preventDefault();
  void submit();
 };
}
setInterval(()=>{if(coopRoom&&!coopLeaving)void coopAction('sync',syncPayload())},750);
