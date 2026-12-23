"use client";
import {useEffect,useState} from 'react';

type Entry={name:string;steps:number};

export default function DailyRanking({day,player,steps,published,onPublished}:{
  day:string;player:string|null;steps?:number;published?:boolean;onPublished:(value:boolean)=>void;
}){
  const [entries,setEntries]=useState<Entry[]>();
  const [revision,setRevision]=useState(0);
  const [failed,setFailed]=useState(false);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      const r=await fetch('/api/daily-ranking',{cache:'no-store',signal:controller.signal});
      if(!r.ok) throw Error();
      const result=await r.json();
      if(result.day!==day) throw Error();
      if(!controller.signal.aborted){setEntries(result.entries);setFailed(false);}
    }
    void load().catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[day,revision]);
  async function toggle(){
    if(!player || busy) return;
    setBusy(true);
    try{
      const response=await fetch('/api/daily-ranking?day='+day,{
        method:published?'DELETE':'PUT',headers:{'x-player':player}
      });
      if(!response.ok) throw Error();
      onPublished(!published);
      setNotice(published?'成绩已撤下。':'成绩已公开。');
      setRevision(n=>n+1);
    }catch{setNotice('更新失败，请重试。');}
    finally{setBusy(false);}
  }
  return <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm">
    <h2 className="text-xl font-bold">今日步数榜</h2>
    <p className="mt-1 text-sm">按配对步数从少到多展示前 20 名，同步数并列。</p>
    {player && steps && <div className="my-4">
      <p>你的成绩为 {steps} 步。</p>
      <button disabled={busy} className="font-bold text-grape underline" onClick={toggle}>
        {published?'从今日榜单撤下':'公开昵称和步数，加入今日榜单'}
      </button>
    </div>}
    <p role="status">{notice}</p>
    {failed?<button onClick={()=>setRevision(n=>n+1)}>榜单读取失败，重试</button>:!entries?<p>正在读取榜单…</p>:entries.length===0?<p className="mt-3">今天还没有玩家公开成绩。</p>:
      <ol className="mt-3 divide-y divide-ink/10">{entries.map((e,i)=><li key={i} className="flex items-center gap-3 py-2">
        <span>{entries.findIndex(row=>row.steps===e.steps)+1}</span><strong className="mr-auto break-all">{e.name}</strong><span>{e.steps} 步</span>
      </li>)}</ol>}
  </section>;
}
