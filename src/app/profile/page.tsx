"use client";
import AccountTools from "@/components/AccountTools";
import Friends from '@/components/Friends';
import SitePoints from "@/components/SitePoints";
import PlayerProgress from '@/components/PlayerProgress';
import DailyChallenge from '@/components/DailyChallenge';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {getPublishedGames} from '@/lib/games';
import {currentPlayer,deleteSave,highestLevel,library,readSave} from '@/lib/library';

import {playedMinutes} from '@/lib/playTime';

type Entry={slug:string;title:string;favorite:boolean;visited:number;level:number;minutes:number;hasSave:boolean};

export default function Profile(){
  const [rows,setRows]=useState<Entry[]>();
  const [error,setError]=useState(false);
  const [owner,setOwner]=useState<string|null>(null);
  const [busy,setBusy]=useState(false);
  const [pointsVersion,setPointsVersion]=useState(0);
  const [notice,setNotice]=useState('');
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    (async()=>{
      const player=await currentPlayer();
      const entries=await Promise.all(getPublishedGames().map(async ({slug,title})=>{
        const [record,save,minutes]=await Promise.all([library(player,slug),readSave(player,slug),playedMinutes(player,slug)]);
        return {slug,title,...record,minutes,level:highestLevel(slug,save),hasSave:save!==null};
      }));
      if(active){setRows(entries);setOwner(player);setError(false);}
    })().catch(()=>{if(active)setError(true);});
    return ()=>{active=false;};
  },[attempt]);
  async function manage(row:Entry, action:'export'|'delete'){
    if(action==='delete' && !confirm('删除《'+row.title+'》的'+(owner?'账号云存档':'本机游客存档')+'？其中的进度和成绩将被清除。')) return;
    setBusy(true);
    setNotice('');
    try{
      if(action==='delete'){
        await deleteSave(owner,row.slug);
        setRows(prev=>prev?.map(item=>item.slug===row.slug?{...item,hasSave:false,level:0}:item));
        setNotice('已删除《'+row.title+'》的存档。');
      }else{
        const data=await readSave(owner,row.slug);
        if(!data) throw Error('未找到存档');
        const blob=new Blob([JSON.stringify({game:row.slug,version:1,data},null,2)],{type:'application/json'});
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download=row.slug+'-save.json';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),10000);
      }
    }catch {setNotice('存档操作失败，请重试。');}
    finally {setBusy(false);}
  }
  const total=rows?.reduce((sum,r)=>sum+r.minutes,0) || 0;
  const sections=[
    {title:'我的收藏',entries:rows?.filter(r=>r.favorite),empty:'在游戏页点「收藏」，下次就能从这里打开。'},
    {title:'最近游玩',entries:rows?.filter(r=>r.visited).sort((a,b)=>b.visited-a.visited),empty:'还没有游玩记录。'},
    {title:'历史成绩',entries:rows?.filter(r=>r.level>0),empty:'游玩《星际闪避》或通关《彩色配对》后，可在这里查看成绩。'}
  ];
  return <main className="mx-auto max-w-4xl px-5 py-12">
    <h1 className="text-4xl font-black">个人中心</h1>
    {error?<button onClick={()=>setAttempt(n=>n+1)}>记录读取失败，点击重试</button>:!rows?<p role="status">正在读取记录…</p>:<>
      <p className="mt-3">{!owner?'当前显示本设备的游客记录。':'当前显示账号的云端记录。'}</p>
      {owner && <AccountTools key={owner} player={owner} onPoints={()=>setPointsVersion(n=>n+1)} />}
      {owner && <SitePoints key={owner+pointsVersion} player={owner} />}
      <div className="mt-4"><DailyChallenge /></div>
      {sections.map(section=><section key={section.title} className="mt-8 rounded-2xl border border-ink/15 p-5">
        <h2 className="mb-3 text-xl font-bold">{section.title}</h2>
        {section.entries?.length?<ul className="divide-y divide-ink/10">{section.entries.map(row=><li key={row.slug}>
          <Link className="flex justify-between gap-3 py-3 hover:text-grape" href={'/games/'+row.slug}>{row.title}
            <span>{section.title==='历史成绩'?'最高第 '+row.level+' 关':section.title==='最近游玩'?new Date(row.visited).toLocaleDateString('zh-CN'):'进入游戏'}</span>
          </Link></li>)}</ul>:<p>{section.empty}</p>}
      </section>)}
      <section className="mt-8 rounded-2xl border border-ink/15 p-5">
        <h2 className="text-xl font-bold">游玩时长 · {total} 分钟</h2>
        <p className="my-2 text-sm">按游戏页可见时间统计，每次游玩计入完整分钟。</p>
        {rows.filter(r=>r.minutes>0).map(r=><p key={r.slug}>{r.title} · {r.minutes} 分钟</p>)}
      </section>
      {owner && <Friends key={owner} player={owner} />}
      <PlayerProgress
        gamesPlayed={rows.filter(row=>row.visited>0).length}
        minutes={total}
        longestGameMinutes={rows.reduce((longest,row)=>Math.max(longest,row.minutes),0)}
      />
      <section className="mt-8 rounded-2xl border border-ink/15 p-5">
        <h2 className="mb-3 text-xl font-bold">普通存档管理</h2>
        {!rows.some(r=>r.hasSave) && <p>当前没有游戏存档。</p>}
        {rows.filter(r=>r.hasSave).map(r=><div key={r.slug} className="flex items-center gap-4 py-2">
          <strong className="mr-auto">{r.title}</strong>
          <button disabled={busy} onClick={()=>manage(r,'export')}>导出 JSON</button>
          <button disabled={busy} onClick={()=>manage(r,'delete')}>删除</button>
        </div>)}
        <p role="status">{notice}</p>
      </section>
    </>}
  </main>;
}
