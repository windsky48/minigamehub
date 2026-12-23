"use client";
import {useEffect,useState} from 'react';
export default function Account(){
  const [name,setName]=useState('');
  useEffect(()=>{fetch('/api/auth/me',{cache:'no-store'}).then(r=>r.json()).then(p=>setName(p?.name || '')).catch(()=>{});},[]);
  return name ? <form action="/api/auth/logout" method="post" className="flex items-center gap-3"><span>{name}</span><button>退出登录</button></form> :
    <button className="rounded-full bg-ink px-4 py-2 font-bold text-white" onClick={()=>location.assign('/api/auth/login?returnTo='+encodeURIComponent(location.pathname+location.search+location.hash))}>登录</button>;
}
