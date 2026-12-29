import {pose,wear,deliver,racksChanged,loadChips,collapseDealer,seatDealer,impact} from './scene.js';
const $=s=>document.querySelector(s);
const names=['光谱仪','急救电池','电磁夹','过载模块','束缚环','极性转换器','收音机','绝缘护盾','混沌齿轮','逆时怀表'];
const descriptions=['查看下一芯','恢复一点耐久','取出并公开下一芯','下次释放若为红芯则伤害翻倍','对方下次接手时跳过行动','反转下一芯的红蓝极性','查看一枚剩余芯的位置','抵消下次一点损伤','打乱剩余芯','把最近移除的芯送回末尾'];
const chips=['蓝','红','紫'],max=[3,4,6];
let playerName='',round,life,bag,stock,active,blocked,skip,boost,guard,history,known,target=1,fast=false,mute=false,ctx;
const rand=n=>Math.floor(Math.random()*n);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function note(text){$('#msg').textContent=text}
function controls(entries=[]){$('#buttons').replaceChildren(...entries.map(([name,fn])=>{const b=document.createElement('button');b.textContent=name;b.onclick=fn;return b}))}
function refresh(){const counts=chips.map((c,i)=>c+' '+bag.filter(v=>v===i).length);$('#counts').textContent=round===0?'盲装 · 剩余 '+bag.length+' 芯':counts.join('　·　');$('#hp').textContent=playerName+' '+life[0]+'/'+(window.hubPersonal?.durability ?? max[round])+'　｜　审判官 '+life[1]+'/'+max[round];$('#stage').textContent=['Ⅰ 试探','Ⅱ 欺骗','Ⅲ 终审'][round];wear(1-life[1]/max[round])}
function tone(f){if(mute||!ctx)return;const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=f;g.gain.setValueAtTime(.075,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.15);o.connect(g).connect(ctx.destination);o.start();o.stop(ctx.currentTime+.16)}
function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms/(fast?2:1)))}
function move(from,to,dest,item=-1,old=dest){
 const who=active,start=performance.now();return new Promise(resolve=>{function frame(now){let p=Math.min(1,(now-start)/(fast?185:370));p=p*p*(3-2*p);pose(who,from+(to-from)*p,old+(dest-old)*p,item);if(p<1)requestAnimationFrame(frame);else resolve()}requestAnimationFrame(frame)})
}
function operate(item){
 const start=performance.now(), duration=fast?320:640;
 return new Promise(resolve=>{
  function frame(now){
   const progress=Math.min(1,(now-start)/duration);
   pose(active,1,1,item,Math.sin(Math.PI*progress));
   if(progress<1)requestAnimationFrame(frame);else resolve();
  }
  requestAnimationFrame(frame);
 });
}
async function reload(){
 bag=[0,1];const n=3+round+rand(round?4:3);
 while(bag.length<n)bag.push(rand(2));for(let i=0;i<round&&i<n-2;i++)if(rand(2))bag[2+i]=2;
 shuffle(bag);history=null;known=[{},{}];
 racksChanged(stock);refresh();note('本次装填 · '+chips.map((name,i)=>name+'色 '+bag.filter(v=>v===i).length+' 颗').join('　'));await loadChips(bag,fast?2:1,()=>tone(570));
 if(round===0)return;
 note('弹仓已装填，桌旁机械臂正在发放道具。');
 for(let side=0;side<2;side++){
  const count=side===0 && window.hubPersonal ? window.hubPersonal.deal : 3+rand(2);
  for(let i=0;i<count;i++){
   if(stock[side].length===8)stock[side].shift();
   const id=rand(names.length);
   await deliver(side,stock[side].length,id,fast?145:290);
   stock[side].push(id);racksChanged(stock);
  }
 }
}
async function begin(n){controls();round=n;active=0;life=[window.hubPersonal?.durability ?? max[n],max[n]];stock=[[],[]];blocked=[false,false];skip=[false,false];boost=[false,false];guard=[false,false];await reload();turn('新一批能量芯已装入。')}
function draw(){const c=bag.shift();history=c;known=known.map(k=>Object.fromEntries(Object.entries(k).filter(([i])=>+i>0).map(([i,v])=>[i-1,v])));return c}
async function turn(info=''){
 while(window.personalGame?.paused)await wait(80);
 controls();pose();
 if(life[0]<=0 && window.useBonusLife?.()){life[0]=max[round];active=0;info='连接已恢复，轮到你行动。'}
 refresh();
 if(life.some(v=>v<=0)){const won=life[1]<=0;
 checkpoint={round:won?(round+1)%3:round};window.gameCheckpoint.write('verdict.run',checkpoint);note(won?(round===2?'铁门已开启。你通过了终审。':'本轮审判通过。'):'你的连接已中断。');controls([[won&&round<2?'进入下一轮':'返回主菜单',()=>won&&round<2?begin(round+1):showMenu()]]);return}
 if(!bag.length){await reload();refresh();info+=' 新一批能量芯已装入。'}
 if(!active){
   checkpoint=structuredClone({round,life,bag,stock,blocked,skip,boost,guard,history,known});
   window.gameCheckpoint.write('verdict.run',checkpoint);
   note(info+(round?' 请选择裁决器或道具。':' 请拿起裁决器。'));controls([['拿起裁决器',pickup],...stock[0].map((id,i)=>[names[id],()=>inspect(i)])]);return}
 note(info+' 审判官正在观察桌面。');await wait(850);
 const slot=stock[1].findIndex(id=>id===1?life[1]<max[round]:id===9?history!==null:id===0?known[1][0]===undefined:true);
 if(slot>=0&&rand(4)<2+round){await use(slot);return}
 const k=known[1][0],dest=round===0?rand(2):k===0?1:k!==undefined?0:bag.filter(v=>v===0).length>bag.length/2?1:0;
 await move(0,1,dest);await release(dest)
}
async function pickup(){controls();target=1;await move(0,1,target);aim()}
function aim(){note(target?'裁决器已转向审判官。':'裁决器已转向你的终端。');controls([[target?'转向自己':'转向对方',async()=>{controls();const old=target;target=1-target;await move(1,1,target,-1,old);aim()}],['确认释放',()=>release(target)],['放回',async()=>{controls();await move(1,0,target);turn()}]])}
function discharge(){
 if(mute||!ctx)return;
 const duration=.31,buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);
 const samples=buffer.getChannelData(0);
 for(let i=0;i<samples.length;i++){
  const t=i/ctx.sampleRate;
  samples[i]=(Math.random()*2-1)*Math.exp(-t*15)*(.25+.75*Math.abs(Math.sin(t*430)))
 }
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 source.buffer=buffer;filter.type='bandpass';filter.frequency.setValueAtTime(2700,ctx.currentTime);
 filter.frequency.exponentialRampToValueAtTime(520,ctx.currentTime+duration);gain.gain.value=.38;
 source.connect(filter).connect(gain).connect(ctx.destination);source.start()
}
async function hitSequence(dest){
 const duration=fast?330:660, veil=$('#blackout');
 let fall;
 if(dest===1)await collapseDealer(duration);
 else{
  fall=$('#room').animate([{transform:'none'},{transform:'scale(1.12) rotate(-4deg)',offset:.35},{transform:'translateY(-9%) scale(1.42) rotate(-23deg)'}],{duration,fill:'forwards',easing:'ease-in'});
  await fall.finished
 }
 const dark=veil.animate([{opacity:0},{opacity:1}],{duration:duration*.38,fill:'forwards'});
 await dark.finished;veil.style.opacity='1';dark.cancel();
 await wait(390);discharge();fall?.cancel();seatDealer();pose();await wait(120);
 const rise=veil.animate([{opacity:1},{opacity:0}],{duration:duration*1.65,easing:'ease-out',fill:'forwards'});
 await rise.finished;veil.style.opacity='0';rise.cancel()
}
async function release(dest){
 controls();tone(106);await wait(310);tone(73);await wait(170);const c=draw();tone([440,85,220][c]);let loss=0;
 if(c===1){tone(48);await impact(fast?150:265);loss=(boost[active]?2:1)-(guard[dest]?1:0);guard[dest]=false;life[dest]=Math.max(0,life[dest]-loss)}
 if(c===2)blocked[dest]=true;boost[active]=false;
 const result=chips[c]+'芯 · '+(dest?'审判官':'你')+(c===0?'安全':c===1?'损失 '+loss+' 点耐久':'的下一件道具受干扰');
 note(result);refresh();if(c===1){await hitSequence(dest)}else{await wait(420);await move(1,0,dest)}
 if(c!==0||dest!==active){if(skip[1-active])skip[1-active]=false;else active=1-active}
 await turn(result+'。')
}
async function inspect(i){controls();const id=stock[0][i];await move(0,1,1,id);note(names[id]+' · '+descriptions[id]);controls([['确认使用',()=>use(i,true)],['放回',async()=>{controls();await move(1,0,1,id);turn()}]])}
async function use(i,held=false){
 controls();const id=stock[active][i];if(!held)await move(0,1,1,id);
 note((active?'审判官':'你')+'使用了'+names[id]);await operate(id);tone(310+id*31);
 stock[active].splice(i,1);let result=names[id]+'已生效。';
 if(blocked[active]){blocked[active]=false;result='干扰消耗了这件道具。'}
 else switch(id){
 case 0:known[active][0]=bag[0];result=active?'审判官查看了下一芯。':'下一芯为'+chips[bag[0]]+'色。';break;
 case 1:life[active]=Math.min(active===0?(window.hubPersonal?.durability ?? max[round]):max[round],life[active]+1);break;
 case 2:result='移除了'+chips[draw()]+'芯。';break;
 case 3:boost[active]=true;break;
 case 4:skip[1-active]=true;break;
 case 5:if(bag[0]<2)bag[0]=1-bag[0];known.forEach(k=>{if(k[0]!==undefined)k[0]=bag[0]});break;
 case 6:{const j=rand(bag.length);known[active][j]=bag[j];result=active?'审判官收到了提示。':'第 '+(j+1)+' 芯为'+chips[bag[j]]+'色。';break}
 case 7:guard[active]=true;break;
 case 8:shuffle(bag);known=[{},{}];break;
 case 9:if(history!==null){bag.push(history);result=chips[history]+'芯回到末尾。';history=null}else result='没有可回收的芯。';break;
 }
 refresh();note(result);await wait(420);await move(1,0,1,id);await turn(result)
}
function showMenu(){
 $('footer').hidden=true;$('header').hidden=true;$('#menu').hidden=false;
 document.body.dataset.screen='menu';racksChanged([[],[]]);pose();wear(0);
}
function panel(settings){
 $('dialog h2').textContent=settings?'设置':'游戏规则';
 $('#settings').hidden=!settings;$('#help').hidden=settings;$('dialog').showModal()
}
$('#rules').onclick=()=>panel(false);
$('#options').onclick=()=>panel(true);
$('#back').onclick=()=>$('dialog').close();
$('#speed').onclick=e=>{fast=!fast;e.target.textContent='动作 '+(fast?'2':'1')+'×'};
$('#sound').onclick=e=>{mute=!mute;e.target.textContent='声音 '+(mute?'关':'开')};
$('#start').onclick=async()=>{
 if(window.AudioContext){ctx??=new AudioContext();ctx.resume()}
 $('#menu').hidden=true;document.body.dataset.screen='entry';
 const entry=$('#entry');entry.hidden=false;entry.classList.remove('kick');const portal=entry.querySelector('.portal');
 const steps=portal.animate([
  {transform:'scale(.24)'},{transform:'translate(-.4%,1%) scale(.3)'},
  {transform:'translate(.5%,-.5%) scale(.39)'},{transform:'translate(-.6%,1%) scale(.51)'},
  {transform:'translate(.4%,-.6%) scale(.67)'},{transform:'translate(-.4%,.7%) scale(.84)'},
  {transform:'scale(1)'}
 ],{duration:fast?1250:2500,fill:'forwards',easing:'ease-in-out'});
 await steps.finished;entry.classList.add('kick');
 await new Promise(resolve=>setTimeout(resolve,430));tone(62);
 await new Promise(resolve=>setTimeout(resolve,1340));entry.hidden=true;steps.cancel();
 const paper=$('#paper');paper.classList.remove('writing');paper.hidden=false;
 $('form').hidden=false;$('#ink').textContent='';$('#pen').hidden=true;$('#alias').value='';$('#alias').focus();
};
$('form').onsubmit=async e=>{
 e.preventDefault();if($('form').hidden)return;
 const field=$('#alias');playerName=field.value.trim();
 if(!playerName){field.value='';field.reportValidity();return}
 $('form').hidden=true;$('#ink').textContent=playerName;$('#pen').hidden=false;$('#paper').classList.add('writing');
 await new Promise(resolve=>setTimeout(resolve,1550));$('#paper').hidden=true;
 document.body.dataset.screen='play';$('header').hidden=false;$('footer').hidden=false;if(savedTurn?.life){
   ({round,life,bag,stock,blocked,skip,boost,guard,history,known}=structuredClone(savedTurn));
   active=0;racksChanged(stock);savedTurn=null;await turn('已恢复至你的行动回合。')
 }else{const first=savedTurn?.round ?? 0;savedTurn=null;await begin(first)}
};

let savedTurn=window.gameCheckpoint.read('verdict.run'),checkpoint;
window.personalGame?.attach({
 saveHint:'保存最近一次玩家行动开始时的耐久、道具与弹仓。读档后签署继续。',
 current:()=>({}),
 apply(key,value){if(key==='durability' && life && life[0]>0){life[0]=value;if(checkpoint?.round===round)checkpoint.life[0]=value;refresh()}},
 snapshot:()=>checkpoint ?? savedTurn ?? {round:round ?? 0}
});
