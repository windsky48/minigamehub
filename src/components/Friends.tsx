"use client";
import {useEffect,useState} from 'react';

type Contact={code:string;id:string;name:string;state:'friend'|'received'|'sent'};
type Directory={code:string;contacts:Contact[]};

async function friendsRequest(player:string,body:Record<string,string>,signal?:AbortSignal){
  const response=await fetch('/api/friends',{method:'POST',cache:'no-store',signal,
    headers:{'x-player':player,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();
  if(!response.ok) throw Error(typeof result==='string'?result:'好友服务暂不可用');
  return result;
}

export default function Friends({player}:{player:string}){
  const [directory,setDirectory]=useState<Directory>();
  const [code,setCode]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    friendsRequest(player,{action:'list'},controller.signal)
      .then(result=>{if(!controller.signal.aborted)setDirectory(result);})
      .catch(()=>{if(!controller.signal.aborted)setNotice('读取好友失败，请刷新列表。');});
    return ()=>controller.abort();
  },[player,revision]);
  async function change(action:string,peer:string,id=''){
    setBusy(true);
    try{
      await friendsRequest(player,{action,code:peer,id});
      setCode('');setNotice('好友列表已更新。');setRevision(n=>n+1);
    }catch(err){setNotice(err instanceof Error?err.message:'操作失败，请重试');}
    finally{setBusy(false);}
  }
  return <section className="mt-8 rounded-2xl border border-ink/15 p-5">
    <div className="flex justify-between"><h2 className="text-xl font-bold">我的好友</h2>
      <button disabled={busy} onClick={()=>{setNotice('');setRevision(n=>n+1);}}>刷新列表</button></div>
    {directory && <>
      <p className="my-3">我的好友码 <code className="select-all break-all">{directory.code}</code></p>
      <form className="flex flex-wrap items-center gap-2" onSubmit={e=>{e.preventDefault();void change('request',code.trim().toUpperCase());}}>
        <label>对方好友码 <input className="rounded border px-2 py-1 font-mono" value={code} onChange={e=>setCode(e.target.value)} required pattern="[a-fA-F0-9]{20}" maxLength={20}/></label>
        <button disabled={busy} className="rounded-full bg-ink px-3 py-1 text-white">发送申请</button>
      </form>
      {!directory.contacts.length && <p className="mt-4">还没有好友，分享好友码即可收到申请。</p>}
      {directory.contacts.map(c=><div key={c.code} className="mt-3 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-2">
        <strong className="mr-auto break-all">{c.name}</strong>
        {c.state==='received' && <button disabled={busy} onClick={()=>change('accept',c.code,c.id)}>接受申请</button>}
        {c.state==='sent' && <span>等待对方接受</span>}
        <button disabled={busy} onClick={()=>{
          if(c.state!=='friend' || confirm('确定解除与「'+c.name+'」的好友关系？')) void change('remove',c.code,c.id);
        }}>{c.state==='friend'?'解除好友':c.state==='sent'?'撤回':'拒绝'}</button>
      </div>)}
    </>}
    <p role="status">{notice || (!directory?'正在读取好友…':'')}</p>
  </section>;
}
