"use client";
import {useEffect,useState} from 'react';

type Field=[string,string,number,number,number];
export default function PersonalGame({game}:{game:string}){
  const [fields,setFields]=useState<Field[]>([]);
  const [values,setValues]=useState<Record<string,string>>({});

  const [hasSave,setHasSave]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const url='/api/personal-game?game='+encodeURIComponent(game);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      const options={cache:'no-store' as const,signal:controller.signal};
      const response=await fetch(url,options);
      if(!response.ok) throw Error();
      const data=await response.json();
      if(!controller.signal.aborted){
        setHasSave(data.hasSave);
        setFields(data.schema);
        setValues(Object.fromEntries(Object.entries(data.values).map(([k,v])=>[k,String(v)])));
      }
    }
    void load().catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[url,attempt]);
  useEffect(()=>{
    if(!fields.length)return;
    const refresh=()=>fetch(url,{cache:'no-store'})
      .then(r=>r.ok?r.json():null)
      .then(data=>setHasSave(!!data?.hasSave))
      .catch(()=>{});
    window.addEventListener('focus',refresh);
    return ()=>window.removeEventListener('focus',refresh);
  },[fields.length,url]);
  if(error)return <button onClick={()=>{setError(false);setAttempt(n=>n+1);}}>专属设置读取失败，点击重试</button>;
  if(!fields.length)return <p role="status">正在读取专属设置…</p>;
  return <details open className="px-4 py-2 text-sm">
    <summary className="cursor-pointer text-grape">我的专属数值</summary>
    <p className="my-2">下方设置用于新开局。专属对局在游戏检查点自动保存，也可在「实时调节」中手动保存。</p>
    {game==='pixel-nightwatch' && <p className="my-2 text-sm">各级基础伤害乘以统一倍率。100% 为原值，200% 为两倍；毒塔命中与持续伤害可分别设置。</p>}
    <form className="flex flex-wrap items-end gap-3" onSubmit={async e=>{
      e.preventDefault();setBusy(true);
      try{
        const body=Object.fromEntries(fields.map(([k])=>[k,Number(values[k])]));
        const r=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        if(!r.ok)throw Error();
        setDirty(false);setNotice('已保存，下一次新开局生效。');
      }catch{setNotice('保存失败，请检查账号与数值。');}
      finally{setBusy(false);}
    }}>
      {fields.map(([k,label,,min,max])=><label key={k}>{label}<input className="ml-1 w-24 rounded bg-white px-1 text-ink" type="number" required
        min={min} max={max} step="1" value={values[k]??''} disabled={busy} onChange={e=>{setValues({...values,[k]:e.target.value});setDirty(true);setNotice('');}}/></label>)}
      <button disabled={busy || !dirty}>保存</button>
      <button type="button" disabled={busy} onClick={()=>{setValues(Object.fromEntries(fields.map(([k,,v])=>[k,String(v)])));setDirty(true);setNotice('');}}>恢复默认值</button>
      {!dirty && <a className="text-grape underline" href={url+'&play=1'} onClick={event=>{
        if(hasSave && !confirm('新对局自动保存后会覆盖此游戏的专属存档。确定开始新局？'))event.preventDefault();
      }} target="_blank" rel="noopener">开始专属对局 ↗</a>}
    </form>
    {hasSave && <a className="mt-2 inline-block text-grape underline" href={url+'&play=1&slot=1'} target="_blank" rel="noopener">继续永久专属云存档 ↗</a>}
    <p role="status">{notice}</p>
  </details>;
}
