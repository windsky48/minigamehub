import {readLimitedText} from './request-body.mjs';
import {accountResponseHeaders,accountStore,isAdmin,json,read} from './account.mjs';
import {getStore} from '@edgeone/pages-blob';

const towerDamageFields = [
  ['sniper','狙击',[20,38,62]],
  ['splash','溅射',[23,37,56]],
  ['frost','冰霜',[6,10,16]],
  ['poison','毒塔',[5,9,14]],
  ['poisonDot','毒塔持续',[5,8,12]]
].flatMap(([kind,label,levels])=>levels.map((damage,index)=>[
  kind+'Damage'+(index+1),label+' '+(index+1)+' 级伤害',damage,0,10000
]));

const fields = {
  'star-match': [['moves','剩余步数',20,0,200],['target','目标星星数',24,1,200]],
  'snake': [
    ['length','蛇身长度',12,12,240], ['speed','移动速度（%）',100,50,200]
  ],
  'midnight-verdict': [
    ['durability','玩家耐久上限',3,1,30], ['deal','每次发放的玩家道具数',3,1,8]
  ],
  'skyports': [
    ['crystals','晶矿余额',8,0,100000], ['stipend','每回合额外晶矿',0,0,1000],
    ['vision','基础视野（格）',2,1,12]
  ],
  'ward-zero': [
    ['stride','移动速度（%）',100,25,200], ['recovery','每秒恢复体力',12,0,100],
    ['pursuit','守望者移动速度（%）',100,0,200]
  ],
  'cat-closet': [
    ['hatScale','头饰大小（%）',100,50,150], ['spotScale','斑点大小（%）',100,25,200],
    ['spotOpacity','斑点浓度（%）',60,0,100]
  ],
  'dawn-route': [
    ['parts','零件',30,0,100000], ['tickets','补给券',2,0,10000],
    ['supply','部署补给',42,0,80], ['attackPercent','队员伤害倍率（%）',100,1,1000]
  ],
  'star-dodge': [
    ['coins','起始星币',0,0,100000], ['lives','飞船生命',1,1,100], ['damage','子弹伤害',30,1,10000],
    ['armor','起始装甲及上限',200,1,100000]
  ],
  'pixel-nightwatch': [
    ['gold','起始金币',0,0,100000], ['parts','起始零件',0,0,10000],
    ['towerPercent','全部炮台伤害倍率（%）',100,0,10000], ...towerDamageFields
  ],
  'color-pairs': [
    ['seconds','首关秒数',30,5,600], ['bonus','连击奖励秒数',5,0,60]
  ],
  'slot-machine': [
    ['balance','起始金币',100,1,100000], ['bet','每转花费',1,1,1000]
  ],
  'optical-illusion': [
    ['seconds','每题秒数',15,1,300], ['reveal','答案展示毫秒',1800,100,10000]
  ]
};

function settingsFor(schema, saved) {
  return Object.fromEntries(schema.map(([key,,initial,min,max])=>{
    const value=saved?.[key];
    return [key,Number.isInteger(value) && value>=min && value<=max ? value : initial];
  }));
}

const liveGames = new Set(Object.keys(fields));

function validProgress(game, progress) {
  if(game==='star-match')return Array.isArray(progress?.cells) && progress.cells.length===64 &&
    progress.cells.every(n=>Number.isInteger(n)&&n>=0&&n<6) && Number.isSafeInteger(progress.moves) &&
    progress.moves>=0 && Number.isSafeInteger(progress.stars) && progress.stars>=0;
  if(game==='slot-machine')return Number.isSafeInteger(progress?.balance) && progress.balance>=0 &&
    Array.isArray(progress.landed) && progress.landed.length===3 && progress.landed.every(n=>Number.isInteger(n)&&n>=0&&n<5);
  if(game==='color-pairs')return Number.isInteger(progress?.level) && progress.level>=1 && progress.level<=500 &&
    Number.isFinite(progress.seconds) && progress.seconds>=0 && typeof progress.best==='object';
  if(game==='optical-illusion')return Array.isArray(progress?.order) && progress.order.length===8 &&
    new Set(progress.order).size===8 && progress.order.every(n=>Number.isInteger(n)&&n>=0&&n<8) &&
    Number.isInteger(progress.i) && progress.i>=0 && progress.i<=8 && Number.isInteger(progress.score) &&
    progress.score>=0 && progress.score<=8;
  if(game==='snake'){
    const point=p=>Number.isFinite(p?.x) && Number.isFinite(p?.y);
    return Number.isSafeInteger(progress?.best) && progress.best>=0 &&
      Array.isArray(progress.snakes) && progress.snakes.length===4 &&
      progress.snakes.every((s,i)=>point(s) && s.i===i && Number.isFinite(s.a) && Number.isSafeInteger(s.length) &&
        Array.isArray(s.path) && s.path.every(point)) && Array.isArray(progress.drops) && progress.drops.every(point) &&
      Array.isArray(progress.eaten) && progress.eaten.every(e=>Array.isArray(e) && e.length===2 && e.every(Number.isInteger)) &&
      [progress.score,progress.elapsed,progress.cursor].every(Number.isSafeInteger);
  }
  if(game==='midnight-verdict')return Number.isInteger(progress?.round) && progress.round>=0 && progress.round<3 &&
    (progress.life===undefined || (
      ['life','stock','blocked','skip','boost','guard','known'].every(k=>Array.isArray(progress[k]) && progress[k].length===2) &&
      progress.life.every(n=>Number.isInteger(n) && n>0 && n<=30) &&
      progress.stock.every(s=>Array.isArray(s) && s.length<=8 && s.every(n=>Number.isInteger(n) && n>=0 && n<10)) &&
      Array.isArray(progress.bag) && progress.bag.every(n=>[0,1,2].includes(n)) &&
      progress.known.every(k=>k && typeof k==='object')
    ));
  if (game==='skyports') {
    const board=progress?.board;
    return progress?.version===1 && Number.isInteger(board?.size) && board.size>0 && board.size<=28 &&
      Array.isArray(board.tiles) && board.tiles.length===board.size**2 &&
      board.tiles.every(t=>Number.isInteger(t?.q) && Number.isInteger(t.r)) &&
      Number.isInteger(board.round) && board.round>=1 && Array.isArray(board.money) &&
      board.money.every(Number.isFinite) && Array.isArray(board.seats) &&
      Array.isArray(board.research) && Array.isArray(board.awards);
  }
  if (game==='ward-zero') {
    const data=progress;
    return data?.version===1 && Number.isInteger(data.highest) && data.highest>=0 && data.highest<=5 &&
      Number.isInteger(data.current) && data.current>=0 && data.current<=Math.min(4,data.highest) &&
      data.slots && typeof data.slots==='object' && !Array.isArray(data.slots) &&
      Object.entries(data.slots).every(([key,s])=>/^[0-4]$/.test(key) &&
        [s?.x,s?.y,s?.angle,s?.elapsed,s?.stamina].every(Number.isFinite) &&
        Array.isArray(s.opened) && s.opened.every(pair=>Array.isArray(pair) && pair.length===2 && pair.every(Number.isInteger)) &&
        Array.isArray(s.pieces) && s.pieces.every(p=>Number.isInteger(p?.col) && Number.isInteger(p.row)));
  }
  if (game==='cat-closet') {
    return Array.isArray(progress?.look) && progress.look.length===5 &&
      progress.look.every(i=>Number.isInteger(i) && i>=0 && i<4);
  }
  if (game==='dawn-route') {
    return [progress?.parts,progress?.tickets,progress?.cleared].every(n=>Number.isSafeInteger(n) && n>=0) &&
      progress.cleared<=10 && Array.isArray(progress.ranks) && progress.ranks.length===5 &&
      progress.ranks.every(n=>Number.isInteger(n) && n>=1 && n<=5);
  }
  if (game==='pixel-nightwatch') {
    return Number.isFinite(progress?.gold) && Number.isFinite(progress.parts) &&
      Array.isArray(progress.bag?.items) && !!progress.levelStars;
  }
  const state=progress?.state;
  return Number.isInteger(state?.level) && state.level>0 && state.hp>0 && state.armor>0 &&
    Number.isFinite(progress.armorBonus) && Array.isArray(progress.seen) &&
    ['timers','shots','rocks','enemyShots','drops','enemies','labels','fx'].every(k=>Array.isArray(state[k])) &&
    (!state.shop || (Array.isArray(state.shop.sold) && Array.isArray(state.shop.stock)));
}

async function privateGame(env,game,values,progress){
  const base='/games/'+game+'/';
  const source=await fetch(new URL(base+'index.html',env.SITE_URL),{
    redirect:'error', cache:'no-store', headers:{'Cache-Control':'no-cache'},
  });
  if(!source.ok) return json('游戏入口暂不可用',502);
  // Route standalone storage writes to this game’s private checkpoint.
  const bootstrap='<base href="'+base+'"><script>const privateStore=new Map();'+
    'Object.defineProperty(window,"localStorage",{value:{getItem:k=>privateStore.get(k)??null,'+
    'setItem:(k,v)=>{v=String(v);if(privateStore.get(k)!==v){privateStore.set(k,v);window.personalGame?.storageChanged(k)}},'+
    'removeItem:k=>{privateStore.delete(k);window.personalGame?.storageChanged(k)},clear:()=>privateStore.clear()}});'+
    'window.hubPersonal='+JSON.stringify(values)+';</script>'+
    (liveGames.has(game) ? '<script type="application/json" id="personal-data">'+
      JSON.stringify({game,schema:fields[game],progress}).replaceAll('<','\\u003c')+
      '</script><script src="/sdk/personal-game.js"></script>' : '');
  const html=await source.text();
  if(!/<html\b[^>]*>/i.test(html)) return json('游戏入口格式无效',502);
  const page=html.replace(/<html\b[^>]*>/i,tag=>tag+bootstrap);
  return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8',...accountResponseHeaders,
    'Referrer-Policy':'same-origin','Content-Security-Policy':"frame-ancestors 'none'",'X-Robots-Tag':'noindex'}});
}

export async function handlePersonalGame(context){
  const {request,env}=context;
  const player=await read(context,'player');
  if(!player || !isAdmin(env,player.sub)) return json('仅限管理员',403);
  const url=new URL(request.url), game=url.searchParams.get('game');
  if(!Object.hasOwn(fields,game)) return json('未知游戏',404);
  const schema=fields[game],store=accountStore(),key='tuning/'+player.sub+'/'+game;
  const slot=url.searchParams.get('slot')==='1';
  const live=liveGames.has(game);
  if(slot && !live)return json('不支持专属存档',400);
  const saves=live && getStore({name:'player-saves',consistency:'strong'});
  const saveKey=player.sub+'/private/'+game;
  if(request.method==='GET'){
    const play=url.searchParams.get('play')==='1';
    const saved=live && (slot || !play) && await saves.get(saveKey,{type:'json'});
    if(slot){
      if(!saved || !validProgress(game,saved.progress))return json('暂无可用的专属存档',404);
      return privateGame(env,game,settingsFor(schema,saved.values),saved.progress);
    }
    const values=settingsFor(schema,await store.get(key,{type:'json'}));
    return play?privateGame(env,game,values):json({schema,values,live,hasSave:!!saved});
  }
  if(request.method!=='PUT' || request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json('来源无效',403);
  const raw=await readLimitedText(request,512*1024);
  if(raw===null)return json('存档过大',413);
  let payload;
  try{payload=JSON.parse(raw);}catch{return json('格式无效',400);}
  const body=slot?payload?.values:payload;
  if(!body || typeof body!=='object' || Array.isArray(body))return json('参数无效',400);
  const values=settingsFor(schema,body);
  if(Object.keys(body).length!==schema.length || schema.some(([field])=>body[field]!==values[field]))return json('参数超出范围',400);
  if(slot){
    if(!validProgress(game,payload.progress))return json('进度无效',400);
    await saves.setJSON(saveKey,{values,progress:payload.progress});
  }else await store.setJSON(key,values);
  return json(true);
}
