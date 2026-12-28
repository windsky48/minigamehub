// Each seat keeps its own research and exploration. Active seat always uses index 0.
function initializeSeats(random){
 const pool=tribes.map((_,i)=>i).filter(i=>i!==choice)
 game.seats=[]
 game.pacts=[]
 for(let i=0;i<=game.enemies;i++){
   const tribe=i?pool.splice(Math.floor(random()*pool.length),1)[0]:choice
   const capital=owned(i)[0]
   const ring=game.tiles.filter(t=>distance(t,capital)===1)
   const landscapes=['峰岭草林峰草','草草林草浅林','林林林草峰林','草草草草晶草','浅浅草林浅深','林草林林浅林','晶草林草晶浅','峰晶草峰草林','草草草林浅草','峰林峰草林草','林浅林草浅草','草晶草峰林草']
   if(landscapes[tribe])ring.forEach((t,j)=>{
     t.terrain=({峰:'峰岭',草:'草甸',林:'林地',晶:'晶簇',浅:'浅海',深:'深海'})[landscapes[tribe][j]]
   })
   for(const t of [capital,...ring])t.style=tribe
   game.seats.push(newSeat(tribe))
 }
 for(let i=0;i<=game.enemies;i++){
   swapSeat(i)
   seedTribe(random)
   swapSeat(i)
 }
}
function newSeat(tribe){
 return {tribe,research:[openings[tribe][0]].filter(Boolean),awards:[],peace:0,attacked:false}
}
function swapSeat(i){
 if(!i)return
 const flip=x=>x===0?i:x===i?0:x
 for(const t of game.tiles){
   for(const k of ['home','owner','builder'])if(t[k]>=0)t[k]=flip(t[k])
   if(t.ship)t.ship.side=flip(t.ship.side)
   t.memory??={}
   t.memory[0]=!!t.known
   t.known=!!t.memory[i]
   t.memory[i]=t.memory[0]
 }
 game.defeated=game.defeated?.map(flip)
 for(const pact of game.pacts)pact.members=pact.members.map(flip)
 ;[game.money[0],game.money[i]]=[game.money[i],game.money[0]]
 for(const k of ['tribe','research','awards','peace','attacked']){
   const prev=game[k]
   game[k]=game.seats[i][k]
   game.seats[i][k]=prev??false
 }
 configureTech()
}
function prepare(){
 game.seats??=[game.tribe,3,5,10].map(newSeat)
 game.pacts??=[]
 for(let i=1;i<=game.enemies;i++){
   const id=game.seats[i].tribe
   sides[i]=tribes[id]
   colors[i]=palette[id]
 }
}
function allied(a,b){
 return game.pacts.some(p=>p.until>=game.round&&p.members.includes(a)&&p.members.includes(b))
}
function diplomacy(){
 const rows=game.seats.slice(1,game.enemies+1).map((seat,k)=>{
   const i=k+1
   if(!alive(i))return ''
   const pact=game.pacts.find(p=>p.members.includes(i)&&p.members.includes(0)&&p.until>=game.round)
   const pending=game.proposal
   const status=pact?'同盟至第 '+pact.until+' 回合':pending==='sent'?'已提议':pending==='received'?'接受同盟':room?'提议同盟':'缔结同盟 · ◆ 6'
   return '<button onclick="treaty('+i+')" '+(pact||pending==='sent'||(!room&&game.money[0]<6)?'disabled':'')+'>'+tribes[seat.tribe]+' · '+status+'</button>'
 }).join('')
 popup('外交','同盟持续三回合，双方互不攻击、不能进入对方城池，共享部队视野。'+rows)
}
function treaty(i){
 if(game.over||allied(0,i))return
 if(room)turnActions.push(['treaty',i])
 applyTreaty(i)
 render()
 diplomacy()
}
function applyTreaty(i){
 if(room&&!game.proposal)game.proposal='sent'
 else{
   if(!room)game.money[0]-=6
   game.pacts.push({members:[0,i],until:game.round+2})
   delete game.proposal
 }
}
function borders(){
 const cities=game.tiles.filter(t=>t.port&&t.owner!==4)
 for(const t of game.tiles){
   let best=Infinity
   t.region=null
   for(const city of cities){
     const d=distance(city,t)
     if(d<=1+(city.level>=3?1:0)+(city.expand||0)&&d<best){
       best=d
       t.region=city.owner
     }
   }
 }
}
function grow(t){
 const cities=owned(0).filter(c=>distance(c,t)<=1+Number(c.level>=3)+(c.expand||0)&&c.level<5&&!c.reward)
 const city=cities.sort((a,b)=>distance(a,t)-distance(b,t))[0]
 if(!city)return
 city.pop=(city.pop||0)+1
 if(city.pop>=city.level+1){
   city.pop=0
   city.level++
   city.reward=true
 }
}
function maxHp(ship){return units[ship.type][2]+(ship.rank||0)*2}
function train(ship){
 if(!ship||ship.rank>=3)return
 ship.xp=(ship.xp||0)+1
 if(ship.xp>=3){
   ship.rank=(ship.rank||0)+1
   ship.xp=0
   ship.hp+=2
 }
}
function extraActions(t,add){
 const ship=t.ship
 if(ship?.side===0&&ship.ready&&!ship.frozen&&ship.type!=='龙蛋'&&ship.hp<maxHp(ship)){
   add('休整 · 恢复 '+(t.region===0?4:2),0,()=>{
     ship.hp=Math.min(maxHp(ship),ship.hp+(t.region===0?4:2))
     ship.ready=false
     ship.used=true
   })
 }
 if(t.owner!==0)return
 if(t.reward){
   const reward=(name,run)=>add('升级奖励 · '+name,0,()=>{run();t.reward=false})
   reward('工坊 +1 收入',()=>t.workshop=(t.workshop||0)+1)
   reward('领土 +1 圈',()=>t.expand=(t.expand||0)+1)
   if(!t.wall)reward('城墙',()=>t.wall=true)
   reward('补给 +6 晶矿',()=>game.money[0]+=6)
 }else if(t.level<5)add('招募居民 +1',3,()=>grow(t))
}
function pay(offer,t){
 game.money[0]-=offer.cost
 const before=t.building
 const harvested=t.harvested
 offer.run()
 if((!harvested&&t.harvested)||(t.building&&before!==t.building&&!t.developed)){
   if(t.building)t.developed=true
   grow(t)
 }
}
function thaw(){
 for(const {ship} of fleet(0))if(ship.frozen)ship.frozen--
}
function awaken(){
 for(const t of fleet(0)){
   const s=t.ship
   s.ready=!s.frozen
   if(s.frozen)continue
   if(['龙蛋','幼龙'].includes(s.type)){
     s.age=(s.age||0)+1
     if(s.age>=2){
       s.age=0
       s.type=s.type==='龙蛋'?'幼龙':'火龙'
       s.hp=maxHp(s)
     }
   }
   if(s.type==='龙蛋')s.ready=false
 }
}
function freeze(t){
 const enemies=neighbors.get(t).filter(u=>u.ship?.side>0&&!allied(0,u.ship.side))
 for(const u of enemies)u.ship.frozen=2
 if(enemies.length)game.attacked=true
}
function strike(from,to){
 const a=from.ship,b=to.ship
 const knows=name=>(b.side?game.seats[b.side].research:game.research).includes(name)
 const armor=(sea(to)&&knows('水域学'))||(to.terrain==='林地'&&knows('箭术'))||(to.terrain==='峰岭'&&knows('冥想'))
 const damage=Math.max(1,units[a.type][3]+(a.rank||0)-Number(armor)-Number(!!to.wall))
 b.hp-=damage
 train(a)
 flash(to,damage)
 if(b.hp<=0){to.ship=null;return}
 if(!b.frozen&&units[b.type][3]&&distance(from,to)<=units[b.type][4]){
   const hit=Math.max(1,Math.ceil((units[b.type][3]+(b.rank||0))/2)-Number(!!from.wall))
   a.hp-=hit
   flash(from,hit)
   train(b)
   if(a.hp<=0){from.ship=null;return '反击中阵亡'}
   return '造成 '+damage+' 伤害，受到反击 '+hit
 }
 return '命中，敌军剩余耐久 '+b.hp
}
let computer=false
function runAI(side){
 const message=game.message
 swapSeat(side)
 computer=true
 computerSeat=side
 borders()
 const choose=(t,test)=>{
   actions(t)
   const offer=offers.find(o=>o.cost<=game.money[0]&&test(o.label))
   if(offer)pay(offer,t)
   return !!offer
 }
 const goals=game.tiles.filter(t=>t.port&&t.owner!==0&&!allied(0,t.owner))
 const priority=t=>t.port&&t.owner!==0?-10:t.ship?-5:Math.min(...goals.map(g=>distance(t,g)))
 for(const t of fleet(0)){
   if(!t.ship||t.ship.side||t.ship.frozen||!t.ship.ready)continue
   if(t.ship.type==='月灵'&&choose(t,n=>n.startsWith('冻结')))continue
   if(t.ship.hp<=2&&choose(t,n=>n.startsWith('休整')))continue
   const target=[...options(t)].sort((a,b)=>priority(a)-priority(b))[0]
   if(t.ship.type==='月灵'&&(!target||game.round%3===0)&&choose(t,n=>n==='冰封地形'))continue
   if(target)act(t,target)
   if(game.over)break
 }
 if(!game.over){
   const cap=limits[game.difficulty]
   const research=['捕鱼','帆船','远洋航行','攀登','骑术','组织','农业','林业','箭术','矛术','极地战争',...Object.keys(tech)]
   const topic=research.find(n=>tech[n]&&!has(n)&&has(tech[n][0])&&price(n)<=game.money[0])
   if(topic&&fleet(0).length&&game.round%2===0){
     game.money[0]-=price(topic)
     game.research.push(topic)
   }
   for(const t of owned(0)){
     if(t.reward)choose(t,n=>n.startsWith('升级奖励'))
     if(!t.ship&&fleet(0).length<cap){
       actions(t)
       const recruits=offers.filter(o=>o.cost<=game.money[0]&&o.label.includes(' · 耐'))
       const best=recruits.sort((a,b)=>b.cost-a.cost)[0]
       if(best)pay(best,t)
     }
   }
   for(const t of game.tiles.filter(u=>u.region===0||u.pony&&owned(0).some(c=>distance(u,c)<=2))){
     if(forest()&&fleet(0).length<cap&&choose(t,n=>n.startsWith('附魔')))continue
     choose(t,n=>/^(采摘|狩猎|捕鱼|捕鲸|建.*回合)/.test(n))
   }
   for(const t of owned(0))if(game.money[0]>=5)choose(t,n=>/^(招募居民|升级奖励)/.test(n))
 }
 thaw()
 swapSeat(side)
 computer=false
 game.message=message
}
function nextRound(){
 game.round++
 for(let i=0;i<=game.enemies;i++){
   if(!alive(i))continue
   swapSeat(i)
   game.money[0]+=i===0 ? playerIncome() : income(0)
   awaken()
   if(forest()&&game.round%3===0){
     for(const t of game.tiles.filter(u=>u.builder===0&&u.building==='庇护所')){
       const wood=neighbors.get(t).find(u=>u.terrain==='林地'&&!u.ship&&!u.pony&&!u.building)
       if(wood)wood.pony=true
     }
   }
   swapSeat(i)
 }
 game.pacts=game.pacts.filter(p=>p.until>=game.round)
}
