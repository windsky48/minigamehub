"use strict";
const el=id=>document.getElementById(id), canvas=el('game'), ctx=canvas.getContext('2d');
let W,H;const rand=Math.random, clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const overlay=el('overlay');
async function boot(){
 try{
  let config;
  if(window.parent!==window && location.hash==='#hub'){
   config=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('配置加载超时')),15000);
    function receive(event){
     if(event.source!==window.parent||event.data?.type!=='star-dodge-config')return;
     clearTimeout(timeout);
     window.removeEventListener('message',receive);
     resolve(event.data.config);
    }
    window.addEventListener('message',receive);
   });
  }else{
   const response=await fetch('./game.json',{cache:'no-cache'});
   if(!response.ok)throw Error(response.status);
   config=await response.json();
  }
  const record=await MiniGameHub.loadGame().catch(()=>undefined);
  if(window.hubPersonal){config.player.lives=window.hubPersonal.lives;config.player.damage=window.hubPersonal.damage;}
  start(config,record);
 }catch(error){
  console.error(error);
  overlay.textContent='无法加载 game.json，请检查配置并通过网站打开游戏。';
 }
}
boot();

function start(config,record){
let highest=Number(record?.highest)||0;
W=config.canvas.width;H=config.canvas.height;canvas.width=W;canvas.height=H;canvas.style.aspectRatio=W+"/"+H;
const {economy,player,levels,meteor:rocks,fleet,boss:bossStats,supply:loot,effects:fx,upgrades:up}=config;
function numeric(value){
 if(value && typeof value==='object')return Object.values(value).every(numeric);
 return Number.isFinite(value);
}
if(!numeric(config))throw Error('配置项必须是数值');
const {slots,route}=fleet;
let startingArmor=window.hubPersonal?.armor ?? player.armor;
// Enemy scaling follows regular armor upgrades, independently of the private starting value.
let armorAdjustment=0;
function enemyArmorBase(){return player.armor+(s.armorMax-startingArmor)+armorAdjustment;}
const playerSpeed=player.speed, enemySpeed=playerSpeed*fleet.speedRatio;
const pct=n=>Number((n*100).toFixed(4))+'%';
const items=[
 ['护盾','免疫一次陨石撞击，随后护盾消失。','◈','#61eaff'],
 ['离子狂潮',`${fx.furySeconds} 秒内攻速变为 ${fx.fireRateRatio} 倍。`,'ϟ','#ffe277'],
 ['离子扩散场',`${fx.spreadSeconds} 秒内子弹散布范围扩大 ${pct(fx.spreadRatio-1)}。`,'✣','#ba93ff'],
 ['驱动核心',`本局最大生命 +${fx.coreLives}，当前生命不变。`,'⬢','#ff9861'],
 ['星核再生剂',`回复 ${fx.regenLives} 点生命，满血时无效。`,'✚','#63ffbb'],
 ['离子炮过载器',`${fx.overloadSeconds} 秒内子弹伤害变为 ${fx.damageRatio} 倍。`,'◎','#ff6797'],
 ['幸运徽章',`常规补给刷新概率相对提升 ${pct(fx.luckBonus)}，最高 ${pct(loot.maxChance)}。`,'✦','#ffd456'],
 ['离子强效修复包','血条瞬间恢复为满血。','▣','#62ffea'],
 ['纳米修复凝胶',`回复血条上限的 ${pct(fx.gelFraction)}，不溢出。`,'⬡','#72ff8b'],
 ['装甲扩容核心',`最大血条永久 +${fx.armorBonus}，不回复当前血条。`,'▰','#ff9b5c']
];
const ids={shield:0,fury:1,spread:2,overload:5,core:3,regen:4,repair:7,gel:8,armor:9};
let totalWeight=0;
const poolWeights=Object.entries(ids).map(([key,id])=>{
 const weight=loot.weights[key];
 if(!Number.isFinite(weight)||weight<0)throw Error(key);
 totalWeight+=weight;
 return {id,limit:totalWeight};
});
if(!Object.values(economy.prices).every(n=>n>0)||economy.discount<0||economy.discount>=1||economy.refreshCost<0||!totalWeight||!slots.length||!route.length||!(fleet.shotSeconds>0)||!(rocks.hpStep>0)||
 !Number.isInteger(fleet.waves)||fleet.waves<1||!Number.isInteger(up.choices)||up.choices<1)
 throw Error('游戏数值无效');
const seen=new Set(), keys=new Set();
let s,playing=false,target,last=0;
function modal(title,body,actions,choices=false){
 playing=false;target=null;keys.clear();
 const box=el('overlay');
 box.style.display='grid';
 box.innerHTML='<section role="dialog" class="card"><h2>'+title+'</h2>'+body+
 '<div class="'+(choices==='shop'?'shop':choices?'choices':'')+'">'+actions.map(([label],i)=>
 '<button class="'+(choices?'choice':i?'ghost':'')+'">'+label+'</button>').join('')+'</div></section>';
 box.querySelectorAll('button').forEach((button,i)=>{button.disabled=!!actions[i][2];button.onclick=actions[i][1]});
 if(!window.personalGame?.paused)box.querySelector('button:enabled').focus({preventScroll:true});
}
function resume(){
 el('overlay').style.display='none';playing=true;canvas.focus({preventScroll:true});
 void window.personalGame?.checkpoint();
}
function info(i){
 const [name,desc,icon,color]=items[i];
 return '<div class="emblem" style="color:'+color+'">'+icon+'</div><h2>'+name+'</h2><p>'+desc+'</p>';
}
function tutorial(i=0){
 const done=i===items.length-1;
 modal(`星际闪避　/　补给指南 ${i+1} · ${items.length}`,
 `<p>WASD、方向键或拖动移动 · 自动射击<br>击毁全部敌舰，等所有陨石被击碎或飞出屏幕后通关。<br>击毁目标赚星币，关后购买强化与维修。<br>普通关共 ${fleet.waves} 波编队，每 ${levels.enhancedEvery} 关陨石生命变为 ${rocks.enhancedMultiplier} 倍。</p>`+info(i),
 [[done?'开始作战':'下一件',()=>done?resume():tutorial(i+1)],['跳过教程',resume]]);
}
function reset(guide=false){
 armorAdjustment=0;
 s={coins:window.hubPersonal?.coins ?? 0,revive:false,bought:{},armor:startingArmor,level:0,hp:player.lives,max:player.lives,armorMax:startingArmor,shield:false,damage:player.damage,ms:player.intervalMs,width:1,
 rate:loot.chance,timers:Array(items.length).fill(0),supply:0,drops:[],fx:[],time:0,hit:0};
 stage();
 if(guide)tutorial();
}
function stage(){
 s.level++;
 if(record!==undefined && s.level>highest){
  highest=s.level;
  if(!window.personalGame)MiniGameHub.saveGame({highest}).catch(()=>{});
 }
 s.x=W/2;s.y=H-player.spawnBottom;s.bank=0;s.hit=0;s.cool=0;
 s.labels=[];s.hurt=false;s.lastKill=-Infinity;s.shop=null;
 s.income={meteor:0,enemy:0,boss:0,combo:0};
 s.total=Math.min(levels.meteorLimit,levels.firstMeteorCount+(s.level-1)*levels.extraPerLevel+
  Math.floor(rand()*(levels.randomExtraMax+1)));
 s.enemies=[];s.enemyShots=[];s.boss=null;
 s.pending=s.total;s.spawn=0;s.rocks=[];s.shots=[];s.kills=0;
 s.enemyPending=s.level%levels.bossEvery?fleet.waves*slots.length:0;
 s.formation=null;
 if(!s.enemyPending)s.boss=enemy(true);
 resume();
}
function edgePoint(side,pad=0){
 if(side===0)return {x:pad+rand()*(W-2*pad),y:-rocks.spawnOffset};
 if(side===1)return {x:W+rocks.spawnOffset,y:rand()*H};
 if(side===2)return {x:rand()*W,y:H+rocks.spawnOffset};
 return {x:-rocks.spawnOffset,y:rand()*H};
}
function rock(){
 const count=Math.floor((rocks.maxHp-rocks.minHp)/rocks.hpStep)+1;
 const hp=(rocks.minHp+Math.floor(rand()*count)*rocks.hpStep)*
  (s.level%levels.enhancedEvery?1:rocks.enhancedMultiplier);
 const edge=edgePoint(Math.floor(rand()*4));
 const r=rocks.radiusBase+Math.sqrt(hp)*rocks.radiusScale;
 edge.x=clamp(edge.x,-r,W+r);edge.y=clamp(edge.y,-r,H+r);
 const ang=Math.atan2(s.y-edge.y,s.x-edge.x)+(rand()-.5)*
  (rocks.jitterMin+rand()*(rocks.jitterMax-rocks.jitterMin));
 const speed=()=>rocks.speedMin+rand()*(rocks.speedMax-rocks.speedMin);
 return {hp,max:hp,r,x:edge.x,y:edge.y,vx:Math.cos(ang)*speed(),vy:Math.sin(ang)*speed(),
  angle:rand()*6,shape:Array.from({length:12},()=>.8+rand()*.2)};
}
function enemy(boss,dx=0,dy=0){
 const max=enemyArmorBase()*(boss?bossStats.armorRatio:fleet.armorRatio);
 return {x:W/2+dx,y:boss?bossStats.y:fleet.entryY+dy,dx,dy,boss,max,hp:max,r:boss?bossStats.hitRadius:fleet.hitRadius,charge:boss?1:0};
}
function moveFormation(dt){
 if(!s.enemies.length){
  if(!s.enemyPending)return;
  s.formation={x:W/2,y:fleet.entryY,next:0};
  s.enemies=slots.map(([dx,dy])=>enemy(false,dx,dy));
  s.enemyPending-=slots.length;
 }
 const f=s.formation;
 const [tx,ty]=route[f.next];
 const distance=Math.hypot(tx-f.x,ty-f.y);
 const fraction=Math.min(1,enemySpeed*dt/distance);
 f.x+=(tx-f.x)*fraction;
 f.y+=(ty-f.y)*fraction;
 if(fraction===1)f.next=(f.next+1)%route.length;
 for(const e of s.enemies){
  e.x=f.x+e.dx;
  e.y=f.y+e.dy;
 }
}
function updateFleet(dt){
 moveFormation(dt);
 for(const e of s.boss?[s.boss]:s.enemies){
  const factor=e.boss?bossStats.armorRatio:fleet.armorRatio;
  const max=enemyArmorBase()*factor;
  e.hp+=max-e.max;
  e.max=max;
  const y=e.y+e.r;
  if(y<0||y>=H)continue;
  if(e.boss){
   const ms=interval();
   e.charge+=ms>0?dt*1000*bossStats.fireRateRatio/ms:bossStats.fireRateRatio;
  }else{
   if(s.formation.y<route[0][1])continue;
   e.charge+=dt/fleet.shotSeconds;
  }
  while(e.charge>=1-1e-9){
   e.charge--;
   s.enemyShots.push({x:e.x,y,vy:e.boss?bossStats.bulletSpeed:enemySpeed*fleet.bulletSpeedRatio,damage:e.boss?s.damage*bossStats.damageRatio:fleet.shotDamage});
  }
 }
 s.enemyShots=s.enemyShots.filter(b=>{
  b.y+=b.vy*dt;
  if(Math.hypot(b.x-s.x,b.y-s.y)>=player.bulletHitRadius)return b.y<H;
  s.hurt=true;s.armor=Math.max(0,s.armor-b.damage);
  s.hit=s.time+.36;
  return false;
 });
}
function spawnDelay(){return Math.max(rocks.minSpawnSeconds,rocks.spawnSeconds-s.level*rocks.shorterPerLevel)}
function interval(ms=s.ms,fury=s.timers[1]){
 return ms/(fury?fx.fireRateRatio:1);
}
function speed(value,yes,no){
 if(value>player.confirmIntervalMs)return yes();
 modal('攻速过高可能导致卡顿，是否继续？','<p>确认后启用高速射击。</p>',[['继续',yes],['取消',no]]);
}
function boostSupply(bonus){s.rate=Math.min(loot.maxChance,s.rate*(1+bonus))}
function expand(){s.max+=up.lives;s.hp+=up.lives}
function reward(kind,target){
 const [min,max]=economy.rewards[kind];
 const base=min+Math.floor(rand()*(max-min+1));
 const combo=s.time-s.lastKill<=economy.comboSeconds?economy.comboBonus:0;
 s.lastKill=s.time;
 s.income[kind]+=base;
 s.income.combo+=combo;
 s.coins+=base+combo;
 s.labels.push({x:clamp(target.x,55,W-55),y:Math.max(45,target.y),until:s.time+.8,
  text:'+'+(base+combo)+(combo?' 连击':' 星币')});
}
function survive(){
 if(!s.revive && !window.useBonusLife?.()){
  modal('飞船损毁',`<p>第 ${s.level} 关 · 剩余 ${s.coins} 星币<br>重开后星币与强化清零。</p>`,[['从第 1 关重开',()=>reset()]]);
  return false;
 }
 s.revive=false;
 s.hp=Math.max(1,s.hp);
 s.armor=Math.max(1,s.armor);
 s.enemyShots=[];
 burst(s.x,s.y,'#ffe382',30);
 s.labels.push({x:s.x,y:s.y,until:s.time+.8,text:'紧急复活'});
 return true;
}
function complete(){
 if(s.shop)return;
 const enhanced=s.level%levels.enhancedEvery===0;
 const badge=enhanced&&rand()<loot.badgeChance;
 if(badge)s.drops.push({i:6,x:W/2,y:loot.badgeY});
 const clear=Math.round((economy.clearBase+s.level*economy.clearStep)*(enhanced?economy.enhancedRatio:1));
 const subtotal=Object.values(s.income).reduce((a,b)=>a+b,clear);
 const perfect=s.hurt?0:Math.round(subtotal*economy.perfectBonus);
 s.coins+=clear+perfect;
 s.shop={badge,clear,perfect,total:subtotal+perfect,discount:enhanced?economy.discount:0,
  sold:new Set(),refreshed:false,stock:[]};
 stockShop();
 showShop();
}
function stockShop(){
 const pick=list=>list.splice(Math.floor(rand()*list.length),1)[0];
 const regular=['damage','speed','life','spread','shield','supply'];
 const rare=['full','armor','revive'];
 const shop=s.shop;
 const previous=shop.stock;
 const available=regular.filter(id=>!shop.sold.has(id));
 shop.stock=Array.from({length:Math.min(up.choices,available.length)},()=>{
  const fresh=available.filter(id=>!previous.includes(id));
  const id=pick(fresh.length?fresh:[...available]);
  available.splice(available.indexOf(id),1);
  return id;
 });
 shop.stock.push('repair',pick(rare.filter(id=>!previous.includes(id)&&!shop.sold.has(id))));
}
function price(id){
 const growth=Math.min(economy.priceCap,1+(s.level-1)*economy.priceStep);
 return Math.round(economy.prices[id]*growth*(1-s.shop.discount));
}
function goods(){
 const repair=Math.ceil(s.armorMax*economy.repairFraction);
 return {
  damage:['火力校准',`伤害 ${s.damage} → ${s.damage+up.damage}`,()=>s.damage+=up.damage],
  speed:['脉冲加速',`基础间隔减少 ${up.intervalReductionMs} ms`,()=>s.ms-=up.intervalReductionMs],
  life:['生命扩容',`生命上限 +${up.lives}，回复 ${up.lives} 点`,expand],
  spread:['散布阵列',`散布 +${pct(up.spreadBonus)}`,()=>s.width+=up.spreadBonus],
  shield:['护盾模块','下一关抵挡一次撞击',()=>s.shield=true,s.shield&&'已有护盾'],
  supply:['补给协议',`补给概率相对 +${pct(up.supplyBonus)}`,()=>boostSupply(up.supplyBonus),s.rate>=loot.maxChance&&'已达上限'],
  repair:['修复装甲',`回复 ${pct(economy.repairFraction)} 装甲`,()=>s.armor=Math.min(s.armorMax,s.armor+repair),s.armor>=s.armorMax&&'装甲已满'],
  full:['完整维修','装甲恢复至上限',()=>s.armor=s.armorMax,s.armor>=s.armorMax&&'装甲已满'],
  armor:['装甲扩容',`上限 +${economy.armorBonus}，不回血`,()=>s.armorMax+=economy.armorBonus],
  revive:['紧急复活','本局抵挡一次致命伤',()=>s.revive=true,s.bought.revive&&'本局已购']
 };
}
function showShop(message=''){
 const {shop,income}=s;
 const next=s.level+1;
 const type=next%levels.bossEvery===0?'Boss 关':next%levels.enhancedEvery===0?'加强关':'普通关';
 const catalog=goods();
 const actions=shop.stock.map(id=>{
  const [name,desc,apply,blocked]=catalog[id];
  const cost=price(id);
  const reason=shop.sold.has(id)?'已售出':blocked||(cost>s.coins?'余额不足':'');
  const label=`<b>${name}</b><small>${desc}</small><strong>✦ ${cost}</strong><small>${reason||'购后剩 '+(s.coins-cost)}</small>`;
  return [label,()=>{
   const buy=()=>{
    if(reason||shop.sold.has(id)||s.coins<cost)return;
    apply();
    s.coins-=cost;
    shop.sold.add(id);
    s.bought[id]=(s.bought[id]||0)+1;
    showShop('已购买 '+name);
   };
   if(id==='speed')speed(interval(s.ms-up.intervalReductionMs),buy,()=>showShop());
   else buy();
  },!!reason];
 });
 const fee=economy.refreshCost;
 actions.push([shop.refreshed?'已刷新':'刷新货架 · '+fee,()=>{
  if(shop.refreshed||s.coins<fee)return;
  s.coins-=fee;shop.refreshed=true;stockShop();showShop('货架已更新');
 },shop.refreshed||s.coins<fee]);
 actions.push([`进入第 ${next} 关 · ${type} →`,stage]);
 modal(`第 ${s.level} 关完成　+ ${shop.total} 星币`,
  `<div class="receipt">陨石 +${income.meteor}　敌舰 +${income.enemy}　Boss +${income.boss}　连击 +${income.combo}　通关 +${shop.clear}　无伤 +${shop.perfect}</div>
   <div class="balance">补给站 ${shop.discount?'· 商品减免 '+pct(shop.discount):''}<strong>✦ ${s.coins} 星币</strong></div>
   <div>生命 ${s.hp}/${s.max}　装甲 ${Math.ceil(s.armor)}/${s.armorMax}　${shop.badge?'下一关有幸运徽章':''}</div>
   <div class="receipt" role="status">${message||'可购买多件或直接出发。装甲跨关保留，重开清空星币与强化。'}</div>`,actions,'shop');
}
function pickup(i){
 function accept(){
  if(i===0)s.shield=true;
  if(i===1||i===2||i===5)s.timers[i]=i===1?fx.furySeconds:i===2?fx.spreadSeconds:fx.overloadSeconds;
  if(i===3)s.max+=fx.coreLives;
  if(i===4)s.hp=Math.min(s.max,s.hp+fx.regenLives);
  if(i===6)boostSupply(fx.luckBonus);if(i===7)s.armor=s.armorMax;if(i===8)s.armor=Math.min(s.armorMax,s.armor+s.armorMax*fx.gelFraction);if(i===9)s.armorMax+=fx.armorBonus;
  burst(s.x,s.y,items[i][3],26);
  if(seen.has(i))return resume();
  seen.add(i);
  modal('首次拾取',info(i),[['继续作战',resume]]);
 }
 if(i===1)speed(interval(s.ms,true),accept,resume);
 else accept();
}
function supply(){
 const roll=rand()*totalWeight;
 return poolWeights.find(entry=>roll<entry.limit).id;
}
function fire(dt){
 s.cool-=dt*1000;
 const period=interval();
 // 非正间隔表示连续开火，每次模拟更新都发射。
 while(s.cool<=1e-8){
  const a=(rand()-.5)*player.spreadRadians*s.width*(s.timers[2]?fx.spreadRatio:1);
  s.shots.push({x:s.x,y:s.y-player.muzzleOffset,vx:player.bulletSpeed*Math.sin(a),vy:player.bulletSpeed*Math.cos(a),
   damage:s.damage*(s.timers[5]?fx.damageRatio:1),color:s.timers[5]?'#ff648b':s.timers[2]?'#c996ff':'#75faff'});
  if(period<=0){s.cool=0;break}
  s.cool+=period;
 }
}
function move(dt){
 const held=(a,b)=>Number(keys.has(a)||keys.has(b));
 let dx=held('d','arrowright')-held('a','arrowleft'),dy=held('s','arrowdown')-held('w','arrowup');
 if(target){dx=target.x-s.x;dy=target.y-s.y}
 const step=target?Math.min(1,playerSpeed*dt/Math.max(.001,Math.hypot(dx,dy))):playerSpeed*dt/Math.max(1,Math.hypot(dx,dy));
 s.bank+=(clamp(dx,-1,1)*.22-s.bank)*dt*10;
 s.x=clamp(s.x+dx*step,player.marginX,W-player.marginX);s.y=clamp(s.y+dy*step,player.marginTop,H-player.marginBottom);
}
function step(dt){
 s.time+=dt;move(dt);
 s.fx=s.fx.filter(f=>{f.x+=f.dx*dt;f.y+=f.dy*dt;return (f.life-=dt)>0});
 s.timers=s.timers.map(t=>Math.max(0,t-dt));
 s.spawn-=dt;
 if(s.pending&&s.spawn<=0){s.rocks.push(rock());s.pending--;s.spawn+=spawnDelay()}
 s.supply+=dt;
 if(s.supply>=loot.seconds-1e-9){
  s.supply-=loot.seconds;
  if(rand()<s.rate)s.drops.push({i:supply(),x:loot.marginX+rand()*(W-2*loot.marginX),y:loot.spawnY});
 }
 fire(dt);
 for(const r of s.rocks){r.x+=r.vx*dt;r.y+=r.vy*dt;r.angle+=dt*r.vx/40}
 updateFleet(dt);
 if(!s.armor&&!survive())return;
 s.shots=s.shots.filter(b=>{
  b.x+=b.vx*dt;b.y-=b.vy*dt;
  const r=s.rocks.find(r=>r.hp>0&&Math.hypot(b.x-r.x,b.y-r.y)<r.r+player.bulletRadius);
  if(!r){
   const e=(s.boss?[s.boss]:s.enemies).find(e=>Math.hypot(b.x-e.x,b.y-e.y)<e.r);
   if(!e)return b.y>0&&b.x>0&&b.x<W;
   e.hp-=b.damage;
   burst(b.x,b.y,b.color,e.hp<=0?20:5);
   if(e.hp<=0){
    reward(e.boss?'boss':'enemy',e);
    if(e.boss)s.boss=null;
    else s.enemies.splice(s.enemies.indexOf(e),1);
   }
   return false;
  }
  r.hp-=b.damage;
  burst(b.x,b.y,b.color,5);
  if(r.hp<=0){s.kills++;reward('meteor',r);burst(r.x,r.y,'#ffbb79',18)}
  return false;
 });
 s.rocks=s.rocks.filter(r=>r.hp>0&&r.y+r.r>=0&&r.y-r.r<=H&&r.x+r.r>=0&&r.x-r.r<=W);
 for(let j=s.drops.length-1;j>=0;j--){
  const d=s.drops[j];d.y+=loot.fallSpeed*dt;
  if(d.y>H+18)s.drops.splice(j,1);
  else if(Math.hypot(d.x-s.x,d.y-s.y)<loot.pickupRadius){
   s.drops.splice(j,1);pickup(d.i);if(!playing)return;
  }
 }
 for(const r of s.rocks){
  if(r.contact||Math.hypot(r.x-s.x,r.y-s.y)>r.r+player.meteorHitRadius)continue;
  r.contact=true;s.hit=s.time+.36;
  burst(s.x,s.y,s.shield?'#76ffff':'#ff6745',24);
  if(s.shield)s.shield=false;
  else {s.hurt=true;if(--s.hp===0&&!survive())return;}
 }
 if(!s.pending&&!s.rocks.length&&!s.enemyPending&&!s.enemies.length&&!s.boss)complete();
}

// Cache the nebula and planet independently of the moving star layers.
const sky=document.createElement('canvas');
sky.width=W;sky.height=H;
const bg=sky.getContext('2d');
function haze(x,y,r,color){
 const g=bg.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,'transparent');
 bg.fillStyle=g;bg.fillRect(0,0,W,H);
}
bg.fillStyle='#05091b';bg.fillRect(0,0,W,H);
for(let i=0;i<140;i++){
 const x=rand()*W;
 haze(x,480-x*.45+rand()*150-75,50+rand()*190,x>500?'#8841fa18':'#106ddd19');
}
haze(806,145,220,'#58caff77');
const planet=bg.createRadialGradient(850,195,20,806,145,123);
['#0b1028','#111735','#273566','#73bfff'].forEach((c,i)=>planet.addColorStop([0,.67,.96,1][i],c));
bg.fillStyle=planet;bg.beginPath();bg.arc(806,145,123,0,7);bg.fill();
bg.strokeStyle='#89caff45';
for(let i=0;i<8;i++){
 bg.beginPath();bg.ellipse(806,145,176+i*3,30+i,-.42,0,Math.PI);bg.stroke();
}
const stars=Array.from({length:260},()=>[rand()*W,rand()*H,.4+rand()*1.6]);
function burst(x,y,color,n){
 for(let i=0;i<n;i++){
  const a=rand()*6.28,v=40+rand()*130;
  s.fx.push({x,y,color,life:.1+rand()*.35,dx:v*Math.cos(a),dy:v*Math.sin(a)});
 }
}
function circle(x,y,r,color,stroke){
 ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}
}
function poly(color,...points){
 ctx.beginPath();for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
 ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function meteor(r){
 const light=70-44*Math.sqrt(r.hp/(rocks.maxHp*rocks.enhancedMultiplier));
 ctx.save();ctx.translate(r.x,r.y);ctx.rotate(r.angle);
 const g=ctx.createLinearGradient(-r.r,-r.r,r.r,r.r);
 g.addColorStop(0,'#ffe1bf');g.addColorStop(.4,'hsl(23 26% '+light+'%)');g.addColorStop(1,'#201933');
 ctx.beginPath();
 r.shape.forEach((v,i)=>ctx.lineTo(r.r*v*Math.cos(i*Math.PI/6),r.r*v*Math.sin(i*Math.PI/6)));
 ctx.closePath();ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#efaa74';ctx.stroke();ctx.clip();
 ctx.scale(r.r,r.r);
 poly('#28193355',-1,.15,-.25,.41,.35,.1,1,-.6,1,1,-1,1);
 for(const [x,y,a] of [[-.32,-.23,.26],[.32,.24,.19],[.21,-.48,.1],[-.26,.45,.12]]){
  circle(x,y+.05,a,'#fff1bd60');circle(x,y,a,'#27182988');
 }
 ctx.restore();
 const y=Math.max(16,r.y-r.r-9),x=clamp(r.x,23,W-23);
 ctx.fillStyle='#090b1c';ctx.fillRect(x-22,y,44,5);
 ctx.fillStyle=r.hp>rocks.maxHp?'#ff5576':'#ffbc66';ctx.fillRect(x-21,y+1,42*r.hp/r.max,3);
 ctx.font='bold 14px monospace';ctx.strokeStyle='#090917';ctx.lineWidth=3;
 ctx.strokeText(r.hp,x,y-3);ctx.fillStyle='white';ctx.fillText(r.hp,x,y-3);ctx.lineWidth=1;
}
function drawEnemy(e){
 ctx.save();ctx.translate(e.x,e.y);ctx.rotate(Math.PI);
 if(e.boss)ctx.scale(3,3);
 hull(true);
 ctx.restore();
 const w=e.boss?W*.6:48,y=e.boss?12:Math.max(3,e.y-39);
 ctx.fillStyle='#270d20';ctx.fillRect(e.x-w/2-1,y-1,w+2,e.boss?12:6);
 ctx.fillStyle='#ff613e';ctx.fillRect(e.x-w/2,y,w*e.hp/e.max,e.boss?10:4);
}
function pilot(){
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.bank);
 if(s.shield){
  ctx.shadowBlur=14;ctx.shadowColor='#3afaff';
  circle(0,0,34+Math.sin(s.time*5),'#28eaff25','#92ffff');
  circle(0,0,31,'transparent','#53caff88');ctx.shadowBlur=0;
 }
 if(s.timers[2]||s.width>1){
  const w=13*s.width*(s.timers[2]?fx.spreadRatio:1);
  poly('#bf8cff24',0,-20,-w,-230,w,-230);
 }
 hull(false);
 if(s.hit>s.time)circle(0,0,28,'#ff705680','#ffb284');
 ctx.restore();
}
function hull(hostile){
 for(const sign of [-1,1]){
  ctx.save();ctx.scale(sign,1);
  ctx.shadowColor=(hostile?'#ff521e':'#32eaff');ctx.shadowBlur=10;
  poly((hostile?'#ff982a':'#1cdcff'),3,12,7,30+Math.sin(s.time*47)*5,11,12);
  poly('#ffffff',5,13,7,24,9,13);ctx.shadowBlur=0;
  poly((hostile?'#a61732':'#6079bd'),0,-10,22,12,23,21,5,13);
  poly((hostile?'#ff7634':'#d5f3ff'),4,-10,21,11,9,7);
  poly((hostile?'#ffd669':'#ff8554'),16,5,18,-6,20,9);
  poly(sign===1?(hostile?'#e32a2a':'#8eb4db'):(hostile?'#ff9761':'#f4ffff'),0,-28,7,-6,10,12,0,9);
  poly((hostile?'#690d32':'#19458a'),0,-18,5,-4,0,2);
  poly((hostile?'#ffe38a':'#65faff'),0,-15,3,-6,0,-3);
  ctx.restore();
 }
}
function draw(){
 ctx.drawImage(sky,0,0);ctx.textAlign='center';
 ctx.fillStyle='#cbecff';
 for(const [x,y,r] of stars)ctx.fillRect(x,(y+s.time*r*15)%H,r,r);
 s.rocks.forEach(meteor);
 s.enemies.forEach(drawEnemy);
 if(s.boss)drawEnemy(s.boss);
 for(const b of s.enemyShots){ctx.fillStyle='#ff6b6b';ctx.fillRect(b.x-2,b.y,4,12)}
 for(const b of s.shots){
  ctx.fillStyle=b.color;ctx.shadowColor=b.color;ctx.shadowBlur=10;
  ctx.fillRect(b.x-2,b.y,4,17);ctx.fillStyle='white';ctx.fillRect(b.x-1,b.y,2,10);
 }
 ctx.shadowBlur=0;
 for(const {x,y,i} of s.drops){
  const [,,icon,color]=items[i];
  circle(x,y,19+2*Math.sin(s.time*5),'transparent',color);
  circle(x,y,15,'#091631',color);ctx.fillStyle=color;
  ctx.font='bold 21px system-ui';ctx.fillText(icon,x,y+7);
 }
 pilot();
 for(const f of s.fx){ctx.globalAlpha=Math.min(1,f.life*4);circle(f.x,f.y,2,f.color)}
 ctx.globalAlpha=1;
 s.labels=s.labels.filter(label=>label.until>s.time);
 ctx.font='bold 17px system-ui';ctx.fillStyle='#ffe48a';ctx.strokeStyle='#151328';ctx.lineWidth=3;
 for(const label of s.labels){
  const y=label.y-40*(.8-label.until+s.time);
  ctx.strokeText(label.text,label.x,y);ctx.fillText(label.text,label.x,y);
 }
 ctx.lineWidth=1;
 el('coins').textContent='✦ '+s.coins+(s.revive?' · 复活':'');
 el('level').textContent=s.level+' / 最高 '+highest+(s.level%levels.enhancedEvery?'':' · 加强关');
 el('hp').textContent=s.hp+' / '+s.max+(s.shield?' ◈ 护盾':'');if(el('armor'))el('armor').textContent=Math.ceil(s.armor)+' / '+s.armorMax;
 el('count').textContent=(s.pending+s.rocks.length)+' / '+s.total+' · 敌舰 '+(s.boss?1:s.enemyPending+s.enemies.length);
 el('buff').textContent=s.timers.map((t,i)=>t?items[i][0]+' '+Math.ceil(t)+'s':'').filter(Boolean).join(' · ')||'—';
}
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(playing&&['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d'].includes(k)){
  e.preventDefault();keys.add(k);
 }
});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();target=null});
function aim(e){
 const rect=canvas.getBoundingClientRect();
 target={x:(e.clientX-rect.left)*W/rect.width,y:(e.clientY-rect.top)*H/rect.height};
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);aim(e)};
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))aim(e)};
canvas.onlostpointercapture=()=>target=null;
el('restart').onclick=()=>reset();
function frame(now){
 let remaining=Math.min(.1,(now-last)/1000);
 last=now;
 while(playing&&!window.personalGame?.paused&&remaining>1e-9){
  const dt=Math.min(remaining,1/120);
  step(dt);remaining-=dt;
 }
 draw();requestAnimationFrame(frame);
}
const exchangeReceipts = new Set();
window.addEventListener('message',event=>{
 if(parent===window || event.source!==parent || event.data?.type!=='hub-exchange') return;
 const {action,id,amount}=event.data;
 if(action==='ready') return event.ports[0]?.postMessage(true);
 if(action!=='credit' || amount!==40 || typeof id!=='string') return;
 if(!exchangeReceipts.has(id)){
   s.coins+=amount;
   exchangeReceipts.add(id);
   if(s.shop) showShop();
 }
 event.ports[0]?.postMessage(true);
});
const personal=window.personalGame;
const saved=personal?.progress;
if(saved){
 s=saved.state;
 highest=saved.highest;
 armorAdjustment=saved.armorBonus-(s.armorMax-startingArmor);
 for(const item of saved.seen)seen.add(item);
 if(s.lastKill===null)s.lastKill=-Infinity;
 if(s.shop){
  s.shop.sold=new Set(s.shop.sold);
  showShop();
 }else modal('专属存档',`<p>第 ${s.level} 关 · ${s.coins} 星币</p>`,[['继续作战',resume]]);
}else reset(true);
personal?.attach({
 current:()=>({coins:s.coins,lives:s.hp,armor:Math.ceil(s.armor),damage:s.damage}),
 apply(key,value){
  if(key==='armor'){
   armorAdjustment+=s.armorMax-startingArmor;
   startingArmor=s.armor=s.armorMax=value;
  }else if(key==='lives')player.lives=s.hp=s.max=value;
  else if(key==='damage')player.damage=s.damage=value;
  else if(key==='coins')s.coins=value;
  if(s.shop)showShop();
 },
 snapshot(){
  if(!s.hp || !s.armor)return null;
  const shop=s.shop && {...s.shop,sold:[...s.shop.sold]};
  return {state:{...s,shop},highest,seen:[...seen],armorBonus:enemyArmorBase()-player.armor};
 }
});
requestAnimationFrame(frame);
}
