"use client";
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {getPublishedGames} from '@/lib/games';
import {currentPlayer,highestLevel,library} from '@/lib/library';

type Entry={slug:string;title:string;favorite:boolean;visited:number;level:number};

export default function Profile(){
  const [rows,setRows]=useState<Entry[]>();
  const [error,setError]=useState(false);
  const [guest,setGuest]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    (async()=>{
      const player=await currentPlayer();
      const entries=await Promise.all(getPublishedGames().map(async ({slug,title})=>{
        const [record,level]=await Promise.all([library(player,slug),highestLevel(player,slug)]);
        return {slug,title,...record,level};
      }));
      if(active){setRows(entries);setGuest(!player);setError(false);}
    })().catch(()=>{if(active)setError(true);});
    return ()=>{active=false;};
  },[attempt]);
  const sections=[
    {title:'我的收藏',entries:rows?.filter(r=>r.favorite),empty:'在游戏页点「收藏」，下次就能从这里打开。'},
    {title:'最近游玩',entries:rows?.filter(r=>r.visited).sort((a,b)=>b.visited-a.visited),empty:'还没有游玩记录。'},
    {title:'历史成绩',entries:rows?.filter(r=>r.level>0),empty:'游玩《星际闪避》或通关《彩色配对》后，可在这里查看成绩。'}
  ];
  return <main className="mx-auto max-w-4xl px-5 py-12">
    <h1 className="text-4xl font-black">个人中心</h1>
    {error?<button onClick={()=>setAttempt(n=>n+1)}>记录读取失败，点击重试</button>:!rows?<p role="status">正在读取记录…</p>:<>
      <p className="mt-3">{guest?'当前显示本设备的游客记录。':'当前显示账号的云端记录。'}</p>
      {sections.map(section=><section key={section.title} className="mt-8 rounded-2xl border border-ink/15 p-5">
        <h2 className="mb-3 text-xl font-bold">{section.title}</h2>
        {section.entries?.length?<ul className="divide-y divide-ink/10">{section.entries.map(row=><li key={row.slug}>
          <Link className="flex justify-between gap-3 py-3 hover:text-grape" href={'/games/'+row.slug}>{row.title}
            <span>{section.title==='历史成绩'?'最高第 '+row.level+' 关':section.title==='最近游玩'?new Date(row.visited).toLocaleDateString('zh-CN'):'进入游戏'}</span>
          </Link></li>)}</ul>:<p>{section.empty}</p>}
      </section>)}
    </>}
  </main>;
}
