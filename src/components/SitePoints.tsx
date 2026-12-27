"use client";
import {useEffect,useState} from 'react';
import {DAILY_POINTS} from '../../shared/daily.mjs';

export default function SitePoints({player}:{player:string}) {
  const [record,setRecord]=useState<{balance:number|null;earned?:number;days:number;wechatBound?:boolean;adPoints?:number}>();
  const [failed,setFailed]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const [code,setCode]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [rows,setRows]=useState<{time:number;points:number;trans_id:string}[]>();
  async function wechat(bind:boolean) {
    setBusy(true); setMessage('');
    try {
      const response=await fetch('/api/wechat-points',{method:bind?'POST':'GET',cache:'no-store',headers:{'x-player':player}});
      if(!response.ok) throw Error();
      const data=await response.json();
      if(bind) setCode(data.bindCode+'（'+Math.ceil(data.expiresIn/60)+' 分钟有效）');
      else setRows(data);
    } catch { setMessage('微信积分服务暂不可用，请重试'); }
    finally { setBusy(false); }
  }
  useEffect(()=>{
    const refresh=()=>setAttempt(n=>n+1);
    window.addEventListener('focus',refresh);
    return ()=>window.removeEventListener('focus',refresh);
  },[]);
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
    {record?.wechatBound!==undefined && <div className="mt-3 border-t pt-3">
      <p>微信小程序 · {record.wechatBound?'已绑定':'未绑定'} · 累计奖励 {record.adPoints} 分</p>
      <button disabled={busy} className="mt-2 underline" onClick={()=>wechat(!record.wechatBound)}>
        {record.wechatBound?'查看近期奖励':'生成微信绑定码'}
      </button>
      {code && !record.wechatBound && <p>请在积分助手中输入 {code}</p>}
      <button className="ml-3 underline" onClick={()=>setAttempt(n=>n+1)}>刷新积分</button>
      {message && <p role="status">{message}</p>}
      {rows && (rows.length ? <ul>{rows.map(row=><li key={row.trans_id}>{new Date(row.time).toLocaleString()} · +{row.points} 分 · 已到账</li>)}</ul> : <p>暂无奖励记录</p>)}
    </div>}
  </section>;
}
