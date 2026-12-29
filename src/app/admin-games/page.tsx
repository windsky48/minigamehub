'use client';

import {useEffect,useState} from 'react';
import PersonalGame from '@/components/PersonalGame';
import SaveList from '@/components/SaveList';
import {getPublishedGames} from '@/lib/games';
import {readSave} from '@/lib/library';
import {useAdminAccess} from '@/lib/useAdminAccess';

function AdminTools({game}:{game:string}){
  const [opened,setOpened]=useState(false);
  return <details className="mb-2 text-sm" onToggle={event=>{
    if(event.currentTarget.open)setOpened(true);
  }}>
    <summary className="cursor-pointer font-bold text-grape">管理员功能</summary>
    {opened && <PersonalGame game={game}/>}
  </details>;
}

export default function AdminGames(){
  const access=useAdminAccess();
  const [owner,setOwner]=useState<string>();
  const [rows,setRows]=useState<{slug:string;title:string;hasSave:boolean}[]>();
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);

  useEffect(()=>{
    if(access!=='allowed')return;
    const controller=new AbortController();
    async function load(){
      const response=await fetch('/api/auth/me',{cache:'no-store',signal:controller.signal});
      if(!response.ok)throw Error();
      const player=await response.json();
      if(!player?.admin || !player.id)throw Error();
      const entries=await Promise.all(getPublishedGames().map(async ({slug,title})=>({
        slug,title,hasSave:(await readSave(player.id,slug))!==null
      })));
      if(!controller.signal.aborted){setOwner(player.id);setRows(entries);setError(false);}
    }
    void load().catch(()=>{if(!controller.signal.aborted)setError(true);});
    return ()=>controller.abort();
  },[access,attempt]);

  return <main className="mx-auto max-w-4xl px-5 py-12">
    <h1 className="text-4xl font-black">管理员游戏中心</h1>
    {access==='denied'?<p className="mt-4">仅管理员账号可访问。</p>:
      access==='error'?<p className="mt-4">账号读取失败，请刷新重试。</p>:
      access==='allowed' && error?<button className="mt-4" onClick={()=>{setError(false);setAttempt(n=>n+1);}}>记录读取失败，点击重试</button>:
      access==='allowed' && rows && owner?<SaveList owner={owner} rows={rows}
        onDeleted={slug=>setRows(prev=>prev?.map(row=>row.slug===slug?{...row,hasSave:false}:row))}
        adminTools={slug=><AdminTools game={slug}/>}/>:<p role="status" className="mt-4">正在读取记录…</p>}
  </main>;
}
