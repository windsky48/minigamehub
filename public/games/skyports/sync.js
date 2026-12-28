let room=null,waitingTimer,busy=false
const readLocal=k=>inHub && (k==='' || typeof k==='number') ? JSON.parse(progress[k] || 'null') : JSON.parse(localStorage.getItem(key+k)||'null')
function slots(){
 if(window.personalGame)return popup('专属存档','点击右下角「实时调节」可以保存当前地图和对局数值。')
 let body=''
 for(let i=1;i<=5;i++){
   const save=readLocal(i)
   body+='<div class="row"><button onclick="loadSlot('+i+')" '+(!save?'disabled':'')+'>'+i+' · '+(save?tribes[save.tribe]+' 第 '+save.round+' 回合':'空位')+'</button>'
   if(game&&!room)body+='<button onclick="saveSlot('+i+')">保存</button>'
   body+='</div>'
 }
 popup('航行存档',body+'<hr><button onclick="network()">云存档与双人联机</button>')
}
function saveSlot(i){
 if(readLocal(i)&&!confirm('覆盖存档 '+i+'？'))return
 storeProgress(i,game)
 slots()
}
function loadSlot(i){
 disconnect()
 game=readLocal(i)
 modal.close()
 resume()
}
function disconnect(){
 clearTimeout(waitingTimer)
 if(room)game=readLocal('')
 room=null
}
function network(){
 if(room)return popup('双人征服','交接时自动保存。返回主界面后可重连上次房间。')
 if(location.protocol==='file:')return popup('跨设备服务','在项目根目录运行 node game-projects/skyports/server.cjs 后访问 http://127.0.0.1:8787 。局域网请将 HOST 设为 0.0.0.0，用主机局域网地址打开。')
 const cloud=readLocal('cloud')
 const last=readLocal('room')
 popup('跨设备服务','云存档使用私人访问码。另一台设备打开同一服务后粘贴访问码读取。<input style="width:100%" id="access" placeholder="私人访问码或房间邀请码">'+
 '<button onclick="connectGame(\'pull\')">读取云存档</button>'+
 (game&&!room?'<button onclick="connectGame(\'new\')">新建云存档</button>'+(cloud?'<button onclick="connectGame(\'push\')">同步至已关联云存档</button>':''):'')+
 '<hr>双人征服 · 在创造模式选 1 名对手，第一回合可将当前地图转为房间。双方沿用地图上的种族。'+
 (game&&!room&&game.enemies===1&&game.round===1&&!game.over?'<button onclick="connectGame(\'host\')">创建双人房间 · 对手 '+tribes[game.seats[1].tribe]+'</button>':'')+
 '<button onclick="connectGame(\'join\')">凭邀请码加入</button>'+
 (last?'<button onclick="reconnect()">重连上次房间</button>':''))
 $('access').value=cloud?cloud.id+'.'+cloud.key:''
}
async function request(data){
 if(window.personalGame)throw Error('专属对局仅供单人游玩')
 const response=await fetch('/api/skyports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const result=await response.json()
 if(result.error)throw Error(result.error)
 return result
}
function credentials(r){return {id:r.id,key:r.key,version:r.version,seat:r.seat}}
async function connectGame(op){
 if(busy)return
 busy=true
 try{
   const [id,secret]=$('access').value.trim().split('.')
   const args={op}
   if(op==='pull')Object.assign(args,{op:'read',id,key:secret})
   if(op==='join')Object.assign(args,{id,invite:secret})
   if(op==='push')Object.assign(args,readLocal('cloud'))
   if(['push','new','host'].includes(op)){
     args.state=structuredClone(game)
     if(op==='host'){
       if(game.personalPurchase)throw Error('已兑换晶矿的航局仅限单人游玩');
       Object.assign(args.state,{turns:0,mode:1})
       args.state.money[1]=game.crystals
     }
   }
   const r=await request(args)
   if(op==='pull'&&r.multiplayer)throw Error('请使用房间重连')
   if(['host','join'].includes(op)){
     room=credentials(r)
     localStorage.setItem(key+'room',JSON.stringify(room))
     receive({...r,state:r.state||args.state})
   }else{
     localStorage.setItem(key+'cloud',JSON.stringify(credentials(r)))
     if(op==='pull'){
       disconnect()
       game=r.state
       modal.close()
       resume()
     }else{
       network()
       modal.querySelector('h2').textContent='同步成功 · 请保存私人访问码'
       $('access').select()
     }
   }
 }catch(e){alert(e.message)}finally{busy=false}
}
function reconnect(){
 room=readLocal('room')
 waitForTurn()
}
function waitForTurn(invite){
 clearTimeout(waitingTimer)
 popup('双人征服',invite?'将邀请码发给好友<input style="width:100%" readonly value="'+room.id+'.'+invite+'">':'等待对方回合…')
 modal.lastElementChild.onclick=home
 modal.oncancel=e=>{e.preventDefault();home()}
 const current=room
 waitingTimer=setTimeout(async()=>{
   try{
     const result=await request({...current,op:'read'})
     if(current===room)receive(result)
   }catch{
     if(current===room)waitForTurn(invite)
   }
 },1800)
}
function receive(r){
 room=credentials(r)
 if(r.invite||(!r.state.over&&r.turn!==r.seat))return waitForTurn(r.invite)
 modal.oncancel=null
 modal.close()
 game=r.state
 if(game.over){
   game.receivedEnd=true
   game.over=r.turn===r.seat?'主城失守，战败':'统一群岛，胜利！'
 }
 resume()
}
async function handoff(){
 if(busy)return
 busy=true
 const original=game
 const won=game.over
 popup('双人征服','正在交接…')
 modal.lastElementChild.hidden=true
 modal.oncancel=e=>e.preventDefault()
 try{
   game=structuredClone(original)
   game.peace=game.attacked?0:game.peace+1
   game.attacked=false
   thaw()
   swapSeat(1)
   if(game.proposal==='received')delete game.proposal
   else if(game.proposal==='sent')game.proposal='received'
   if(room.seat===1)nextRound()
   game.message='轮到你了。'+(game.proposal?'收到同盟提议，请打开外交。':'')
   const state=game
   game=original
   configureTech()
   const r=await request({...room,op:'turn',state})
   room=credentials(r)
   if(won){
     game.receivedEnd=true
     modal.oncancel=null
     popup('统一群岛，胜利！','<button onclick="home()">主界面</button>')
   }else waitForTurn()
 }catch(e){
   game=original
   configureTech()
   modal.oncancel=null
   popup('交接失败','<button onclick="handoff()">重试</button><button onclick="home()">主界面</button>')
   modal.querySelector('h2').textContent=e.message
 }finally{busy=false}
}

window.registerBenefit?.('skyports',20,()=>!!game && !room && !game.over && menu.hidden,(amount,id)=>{
 (game.exchangeIds ??=[]).push(id);
 game.money[0]+=amount;
 game.personalPurchase=true;
 render();
},id=>!!game?.exchangeIds?.includes(id));

window.canBuyRevive=()=>!!game && !room && !game.over && menu.hidden;
