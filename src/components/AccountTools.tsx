"use client";
import {useEffect,useState} from 'react';

export default function AccountTools({player,onPoints}:{player:string;onPoints:()=>void}){
  const [admin,setAdmin]=useState(false);
  const [target,setTarget]=useState(player);
  const [amount,setAmount]=useState('');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    fetch('/api/auth/me',{cache:'no-store',signal:c.signal}).then(r=>r.json()).then(s=>{
      if(!c.signal.aborted) setAdmin(s?.id===player && s.admin===true);
    }).catch(()=>{});
    return ()=>c.abort();
  },[player]);
  async function act(action:string){
    const id=target.trim();
    if(!/^[a-f0-9]{64}$/.test(id)){setNotice('请输入完整的 64 位玩家编号');return;}
    if(action==='points' && (!/^\d+$/.test(amount) || Number(amount)>2147483647)){setNotice('请输入有效的非负整数');return;}
    const description=action==='points'?'把可用积分设为 '+amount:action==='ban'?'封禁账号':action==='unban'?'解除封禁':'永久删除本站账号和云端记录';
    if(!confirm(description+'？\n玩家编号：'+id))return;
    setBusy(true);
    try{
      const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({target:id,action,amount:Number(amount)})});
      if(!r.ok){const reason=await r.json().catch(()=>null);throw Error(typeof reason==='string'?reason:'操作未完成，请重试');}
      setNotice('操作已完成');
      if(action==='points' && id===player) onPoints();
    }catch(e){setNotice(e instanceof Error?e.message:'操作未完成');}
    finally{setBusy(false);}
  }
  return <section className="mt-4">
    <details><summary>我的玩家编号</summary><code className="select-all break-all">{player}</code></details>
    {admin && <fieldset disabled={busy} className="mt-4 grid gap-3 rounded-xl border p-4">
      <legend>账号管理</legend>
      <label>目标玩家编号<input className="block w-full rounded border p-2" value={target} onChange={e=>setTarget(e.target.value)}/></label>
      <label>新的可用积分<input className="ml-2 w-32 rounded border p-1" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
      <div className="flex flex-wrap gap-4">
        <button onClick={()=>act('points')}>设置积分</button><button onClick={()=>act('ban')}>封禁</button>
        <button onClick={()=>act('unban')}>解封</button><button onClick={()=>act('delete')}>删除本站账号</button>
      </div><p role="status">{notice}</p>
    </fieldset>}
  </section>;
}
