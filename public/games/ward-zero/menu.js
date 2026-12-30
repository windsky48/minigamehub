'use strict';
const storage = window.parent !== window ? window.MiniGameHub : {
 loadGame:()=>JSON.parse(localStorage.getItem('ward-zero/v1') || 'null'),
 saveGame:data=>localStorage.setItem('ward-zero/v1',JSON.stringify(data))
};
let archive={version:1,highest:0,current:0,slots:{}};
let writable=false, loading=true, writing=false, pending=null;
let opened=[], nextCheckpoint=0;
const note=text=>{el('storageNote').textContent=text};
async function flush(){
 if(writing||!writable)return;
 writing=true;
 try{
  while(pending){
   const data=pending;pending=null;
   try{await storage.saveGame(data)}
   catch{pending=pending||data;note('保存失败，下次存档时重试');return}
  }
  note('进度已保存');
 }finally{writing=false}
}
function persist(){
 if(!writable)return;
 if(window.personalGame){void window.personalGame.checkpoint(archive);return}
 pending=JSON.parse(JSON.stringify(archive));void flush();
}
function checkpoint(save=true){
 if(coopRoom){nextCheckpoint=elapsed+10;return}
 archive.current=stage;
 archive.slots[stage]= {layoutVersion,watcher:watcher?{x:watcher.x,y:watcher.y}:null,x,y,angle,elapsed,stamina,exhausted,opened:opened.slice(),pieces:pieces.map(p=>({...p})),joined,hasKey,mapCharge,mapDrops:mapDrops.slice(),timeItems:timeItems.slice(),timeDrops:timeDrops.slice()};
 nextCheckpoint=elapsed+10;
 if(save)persist();
}
function finishStage(){
 archive.highest=Math.max(archive.highest,stage+1);
 delete archive.slots[stage];
 archive.current=Math.min(stage+1,levels.length-1);
 archive.carryTime=stage<levels.length-1?elapsed:0;
 archive.carryItem=stage<levels.length-1?{stage:stage+1,charge:mapCharge,timeItems:timeItems.slice()}:null;
 persist();
}
function launch(index){
 const slot=archive.slots[index];
 enterStage(index,slot?(slot.layoutVersion||1):currentLayoutVersion);
 elapsed=index===archive.current?(archive.carryTime||0):0;
 if(slot){
  if(Array.isArray(slot.mapDrops))mapCharge=restoredCharge(slot.mapCharge);
  for(const [col,row] of slot.opened){if(map[row]?.[col]==='D')unlockDoor(col,row,true)}
  x=slot.x;y=slot.y;angle=slot.angle;elapsed=slot.elapsed;stamina=slot.stamina;
  exhausted=slot.exhausted;pieces=slot.pieces.map(p=>({...p}));joined=slot.joined;hasKey=slot.hasKey;spawnWatcher(slot.watcher);
  restoreMapDrops(slot.mapDrops);
  if(Array.isArray(slot.timeItems))timeItems=timeNames.map((_,i)=>slot.timeItems[i]===true);
  if(Array.isArray(slot.timeDrops))timeDrops=slot.timeDrops.filter(p=>[0,1].includes(p?.item)&&map[p.row]?.[p.col]==='.' );
 }
 if(archive.carryItem?.stage===index){
  if(archive.carryItem.charge!==null)mapCharge=restoredCharge(archive.carryItem.charge);
  if(Array.isArray(archive.carryItem.timeItems))timeItems=timeItems.map((held,i)=>held||archive.carryItem.timeItems[i]===true);
  delete archive.carryItem;
 }
 checkpoint();screen('play');
}
function home(){
 screen('home');
 el('title').textContent='暗域迷宫';
 el('message').textContent=archive.highest===5?'五关均已逃离。选择关卡可再次探索。':'搜寻钥匙，找到绿灯出口。守望者在走廊里徘徊；它能看见你，也能听见奔跑的脚步。';
 const index=archive.current;
 el('go').textContent=archive.slots[index]?'继续探索 · '+levels[index].name:
 archive.highest===0?'进入地下病区　→':'进入'+levels[index].name+'　→';
}
function selectStage(){
 screen('select');
 el('title').textContent='关卡选择';
 el('message').textContent='通过当前关卡后，下一关将解锁。';
 const list=el('stageList');list.replaceChildren();
 levels.forEach((level,index)=>{
  const button=document.createElement('button');
  button.disabled=index>archive.highest;
  const status=button.disabled?'未解锁':archive.slots[index]?'继续探索':index<archive.highest?'已通关':'已解锁';
  button.textContent=(index+1)+'　'+level.name+'　·　'+status;
  button.onclick=()=>launch(index);list.append(button);
 });
}
async function readArchive(){
 coopButton.disabled=true;
 loading=true;el('options').hidden=true;el('retry').hidden=true;el('go').disabled=true;el('selectStage').disabled=true;
 note('正在读取进度…');
 try{
  const data=window.personalGame?.progress ?? await storage.loadGame();
  if(data!==null&&data!==undefined){
   if(data.version!==1||!Number.isInteger(data.highest)||data.highest<0||data.highest>5||
     !Number.isInteger(data.current)||data.current<0||data.current>Math.min(4,data.highest)||!data.slots)throw Error();
   archive=data;
   applyPreferences(data.preferences);
  }
  writable=true;note('进度会自动保存');
 }catch{note('存档读取失败，可重试或临时游玩');el('retry').hidden=false}
 finally{loading=false;el('go').disabled=false;el('selectStage').disabled=false;coopButton.disabled=false;home()}
}
const feedbackOptions={heartbeat:'心跳声',footDirection:'脚步方向',panting:'喘气声',edgeNoise:'屏幕边缘干扰'};
const preferences={effects:1,scream:1,music:1,sensitivity:1,realImage:false,scareSeconds:.9};
for(const [name,title] of Object.entries(feedbackOptions)){
 const label=document.createElement('label');
 label.className='photoOption';
 const input=document.createElement('input');
 input.type='checkbox';input.id=name;
 label.append(input,title);el('options').append(label);
 input.onchange=()=>{
  applyPreferences({...preferences,[name]:input.checked});
  archive.preferences={...preferences};persist();
 };
}
const sliderNames=['effects','scream','music','sensitivity'];
const captureChoices={
 captureImage:['突脸图片','图片 1','图片 2'],
 captureSound:['突脸音效','原版音效','新增音效']
};
for(const [name,[title,...choices]] of Object.entries(captureChoices)){
 const label=document.createElement('label');
 label.className='photoOption';
 const select=document.createElement('select');
 select.id=name;
 select.append(...choices.map((choice,index)=>new Option(choice,index)));
 label.append(title,select);el('options').append(label);
 select.onchange=()=>{
  applyPreferences({...preferences,[name]:Number(select.value)});
  archive.preferences={...preferences};persist();
 };
}
function applyPreferences(saved){
 for(const name of Object.keys(captureChoices)){
  preferences[name]=saved?.[name]===1?1:0;
  el(name).value=String(preferences[name]);
 }
 for(const name of Object.keys(feedbackOptions)){
  preferences[name]=saved?.[name]!==false;
  el(name).checked=preferences[name];
 }
 for(const name of sliderNames){
  const slider=el(name);
  const value=saved?.[name];
  if(Number.isFinite(value))preferences[name]=Math.min(+slider.max,Math.max(+slider.min,value*100))/100;
  slider.value=Math.round(preferences[name]*100);
  el(name+'Value').textContent=slider.value+'%';
 }
 if(Number.isFinite(saved?.scareSeconds))preferences.scareSeconds=Math.min(3,Math.max(0,saved.scareSeconds));
 el('scareSeconds').value=preferences.scareSeconds;
 el('scareSecondsValue').textContent=preferences.scareSeconds?preferences.scareSeconds+' 秒':'关闭';
 preferences.realImage=saved?.realImage===true;
 el('realImage').checked=preferences.realImage;
 el('captureImage').disabled=!preferences.realImage;
 if(preferences.realImage)capturePhotos.forEach((photo,index)=>{
  if(!photo.hasAttribute('src'))photo.src=(index+1)+'.png';
 });
 mazeAudio.mix(preferences.effects,preferences.music,preferences.scream);
}
for(const name of sliderNames){
 el(name).oninput=e=>applyPreferences({...preferences,[name]:Number(e.target.value)/100});
 el(name).onchange=()=>{archive.preferences={...preferences};persist()};
}
el('scareSeconds').oninput=e=>applyPreferences({...preferences,scareSeconds:Number(e.target.value)});
el('scareSeconds').onchange=()=>{archive.preferences={...preferences};persist()};
el('realImage').onchange=e=>{
 applyPreferences({...preferences,realImage:e.target.checked});
 archive.preferences={...preferences};persist();
};
applyPreferences();
el('retry').onclick=readArchive;
el('selectStage').onclick=selectStage;
el('home').onclick=()=>{if(coopRoom){void leaveCoop();return}if(state==='pause')checkpoint();home()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')screen('pause')});
enterStage(0);home();void readArchive().then(()=>{
 window.personalGame?.attach({
  saveHint:'保存已解锁关卡、探索位置、守望者位置、钥匙碎片和调节值。读档后选择继续探索。',
  current:()=>({}),
  // The movement loop reads the settings directly on its next frame.
  apply:()=>{},
  snapshot(){
   if(['play','pause','assemble','caught'].includes(state))checkpoint(false);
   return archive;
  }
 });
});
requestAnimationFrame(frame);
