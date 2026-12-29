'use client';

import {useState,type ReactNode} from 'react';
import {deleteSave,readSave} from '@/lib/library';

type SaveRow={slug:string;title:string;hasSave:boolean};
type Props={
  owner:string|null;
  rows:SaveRow[];
  onDeleted:(slug:string)=>void;
  adminTools?:(slug:string)=>ReactNode;
};

export default function SaveList({owner,rows,onDeleted,adminTools}:Props){
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');

  async function manage(row:SaveRow,action:'export'|'delete'){
    if(action==='delete' && !confirm('删除《'+row.title+'》的'+(owner?'账号云存档':'本机游客存档')+'？其中的进度和成绩将被清除。')) return;
    setBusy(true);
    setNotice('');
    try{
      if(action==='delete'){
        await deleteSave(owner,row.slug);
        onDeleted(row.slug);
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
    }catch{setNotice('存档操作失败，请重试。');}
    finally{setBusy(false);}
  }

  return <section className="mt-8 rounded-2xl border border-ink/15 p-5">
    <h2 className="mb-3 text-xl font-bold">普通存档管理</h2>
    {!rows.some(row=>row.hasSave) && <p>当前没有游戏存档。</p>}
    {rows.filter(row=>row.hasSave || adminTools).map(row=><div key={row.slug}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
        <strong className="mr-auto">{row.title}</strong>
        {row.hasSave?<>
          <button disabled={busy} onClick={()=>manage(row,'export')}>导出 JSON</button>
          <button disabled={busy} onClick={()=>manage(row,'delete')}>删除</button>
        </>:<small>暂无普通存档</small>}
      </div>
      {adminTools?.(row.slug)}
    </div>)}
    <p role="status">{notice}</p>
  </section>;
}
