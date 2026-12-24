"use client";
import {useEffect,useState} from 'react';
import {DAILY_POINTS} from '../../shared/daily.mjs';

export default function SitePoints({player}:{player:string}) {
  const [record,setRecord]=useState<{balance:number|null;earned?:number;days:number}>();
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    async function load() {
      const response=await fetch('/api/points',{cache:'no-store',headers:{'x-player':player},signal:controller.signal});
      if (!response.ok) throw Error();
      const data=await response.json();
      if (!controller.signal.aborted) {setRecord(data);setFailed(false);}
    }
    void load().catch(()=>{if(!controller.signal.aborted)setFailed(true);});
    return ()=>controller.abort();
  },[player,attempt]);
  return <section className="mt-5 rounded-2xl border border-ink/15 p-5">
    <h2 className="text-xl font-bold">站点积分</h2>
    {failed ? <button onClick={()=>setAttempt(n=>n+1)}>积分读取失败，重试</button> :
      record ? <p><strong className="text-2xl">{record.balance===null ? "累计 "+record.earned+" 分（兑换未开放）" : "可用 "+record.balance+" 分"}</strong> · 累计完成 {record.days} 天挑战</p> :
      <p role="status">正在读取积分…</p>}
    <p className="mt-2 text-sm">完成每日挑战可获得 {DAILY_POINTS} 分，每天一次。</p>
  </section>;
}
