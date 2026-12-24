"use client";
import {useEffect,useState} from 'react';

type Field=[string,string,number,number,number];
export default function PersonalGame({game}:{game:string}){
  const [fields,setFields]=useState<Field[]>([]);
  const [values,setValues]=useState<Record<string,string>>({});
  const [dirty,setDirty]=useState(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const url='/api/personal-game?game='+encodeURIComponent(game);
  useEffect(()=>{
    const controller=new AbortController();
    async function load(){
      const options={cache:'no-store' as const,signal:controller.signal};
      const me=await fetch('/api/auth/me',options);
      if(!me.ok || !(await me.json())?.admin)return;
      const response=await fetch(url,options);
      if(!response.ok) return;
      const data=await response.json();
      if(!controller.signal.aborted){
        setFields(data.schema);
        setValues(Object.fromEntries(Object.entries(data.values).map(([k,v])=>[k,String(v)])));
      }
    }
    void load().catch(()=>{});
    return ()=>controller.abort();
  },[url]);
  if(!fields.length)return null;
  return <details className="px-4 pb-2 text-sm">
    <summary className="cursor-pointer text-lime-pop">我的专属数值</summary>
    <p className="my-2">设置随账号保存。专属对局使用临时存档，关闭后结束。</p>
    {game==='pixel-nightwatch' && <p className="my-2 text-sm">各级基础伤害乘以统一倍率。100% 为原值，200% 为两倍；毒塔命中与持续伤害可分别设置。</p>}
    <form className="flex flex-wrap items-end gap-3" onSubmit={async e=>{
      e.preventDefault();setBusy(true);
      try{
        const body=Object.fromEntries(fields.map(([k])=>[k,Number(values[k])]));
        const r=await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        if(!r.ok)throw Error();
        setDirty(false);setNotice('已保存，下一局生效。');
      }catch{setNotice('保存失败，请检查账号与数值。');}
      finally{setBusy(false);}
    }}>
      {fields.map(([k,label,,min,max])=><label key={k}>{label}<input className="ml-1 w-24 rounded bg-white px-1 text-ink" type="number" required
        min={min} max={max} step="1" value={values[k]??''} disabled={busy} onChange={e=>{setValues({...values,[k]:e.target.value});setDirty(true);setNotice('');}}/></label>)}
      <button disabled={busy || !dirty}>保存</button>
      <button type="button" disabled={busy} onClick={()=>{setValues(Object.fromEntries(fields.map(([k,,v])=>[k,String(v)])));setDirty(true);setNotice('');}}>恢复默认值</button>
      {!dirty && <a className="text-lime-pop underline" href={url+'&play=1'} target="_blank" rel="noopener">开始专属对局 ↗</a>}
    </form><p role="status">{notice}</p>
  </details>;
}
