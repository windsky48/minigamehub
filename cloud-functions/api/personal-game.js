import {accountStore,isAdmin,json,read} from '../../server/account.mjs';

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

async function privateGame(env,game,values){
  const base='/games/'+game+'/';
  const source=await fetch(new URL(base+'index.html',env.SITE_URL),{redirect:'error'});
  if(!source.ok) return json('游戏入口暂不可用',502);
  // These five published games use Web Storage for standalone saves.
  // Install the temporary store before loading any of the game's scripts.
  const bootstrap='<base href="'+base+'"><script>const privateStore=new Map();'+
    'Object.defineProperty(window,"localStorage",{value:{getItem:k=>privateStore.get(k)??null,'+
    'setItem:(k,v)=>privateStore.set(k,String(v)),removeItem:k=>privateStore.delete(k),clear:()=>privateStore.clear()}});'+
    'window.hubPersonal='+JSON.stringify(values)+';</script>';
  const html=await source.text();
  if(!/<html\b[^>]*>/i.test(html)) return json('游戏入口格式无效',502);
  const page=html.replace(/<html\b[^>]*>/i,tag=>tag+bootstrap);
  return new Response(page,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',
    'Referrer-Policy':'same-origin','Content-Security-Policy':"frame-ancestors 'none'",'X-Robots-Tag':'noindex'}});
}

export async function onRequest(context){
  const {request,env}=context;
  const player=await read(context,'player');
  if(!player || !isAdmin(env,player.sub)) return json('仅限管理员',403);
  const url=new URL(request.url), game=url.searchParams.get('game');
  if(!Object.hasOwn(fields,game)) return json('未知游戏',404);
  const schema=fields[game],store=accountStore(),key='tuning/'+player.sub+'/'+game;
  if(request.method==='GET'){
    const values=settingsFor(schema,await store.get(key,{type:'json'}));
    return url.searchParams.get('play')==='1'?privateGame(env,game,values):json({schema,values});
  }
  if(request.method!=='PUT' || request.headers.get('origin')!==new URL(env.SITE_URL).origin) return json('来源无效',403);
  const body=await request.json().catch(()=>null);
  if(!body || typeof body!=='object' || Array.isArray(body))return json('参数无效',400);
  const values=settingsFor(schema,body);
  if(Object.keys(body).length!==schema.length || schema.some(([field])=>body[field]!==values[field]))return json('参数超出范围',400);
  await store.setJSON(key,values);
  return json(true);
}
