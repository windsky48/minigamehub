"use client";
import {useState} from 'react';
import {useAdminAccess} from '@/lib/useAdminAccess';
import PersonalGame from '@/components/PersonalGame';
import {getPublishedGames} from '@/lib/games';

export default function AdminGames(){
  const games=getPublishedGames();
  const access=useAdminAccess();
  const [game,setGame]=useState(games[0]?.slug ?? '');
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
