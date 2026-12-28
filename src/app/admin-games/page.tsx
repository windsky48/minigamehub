"use client";
import {useEffect,useState} from 'react';
import PersonalGame from '@/components/PersonalGame';
import {getPublishedGames} from '@/lib/games';

export default function AdminGames(){
  const games=getPublishedGames();
  const [access,setAccess]=useState('loading');
  const [game,setGame]=useState(games[0]?.slug ?? '');
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/auth/me',{cache:'no-store',signal:controller.signal})
      .then(async r=>{if(!r.ok)throw Error();return r.json()})
      .then(me=>setAccess(me?.admin?'allowed':'denied'))
      .catch(()=>{if(!controller.signal.aborted)setAccess('error')});
    return ()=>controller.abort();
  },[]);
  return <main className="mx-auto max-w-3xl px-5 py-12">
    <h1 className="text-4xl font-black">管理员游戏中心</h1>
    {access==='allowed'?<>
      <p className="my-4">普通游戏页使用普通云存档。在这里打开专属对局，可将进度保存到独立的永久云存档。</p>
      <label>选择游戏 <select className="border p-2" value={game} onChange={e=>setGame(e.target.value)}>
        {games.map(g=><option key={g.slug} value={g.slug}>{g.title}</option>)}
      </select></label>
      <PersonalGame key={game} game={game}/>
    </>:<p className="mt-4">{access==='loading'?'正在检查账号…':access==='error'?'账号读取失败，请刷新重试。':'仅管理员账号可访问。'}</p>}
  </main>;
}
