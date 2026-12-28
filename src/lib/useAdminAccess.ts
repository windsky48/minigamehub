"use client";

import {useEffect,useState} from 'react';

export function useAdminAccess(player?:string){
  const [access,setAccess]=useState<'loading'|'allowed'|'denied'|'error'>('loading');
  useEffect(()=>{
    let request:AbortController|undefined;
    const refresh=async()=>{
      request?.abort();
      const controller=new AbortController();
      request=controller;
      setAccess('loading');
      try{
        const response=await fetch('/api/auth/me',{cache:'no-store',signal:controller.signal});
        if(!response.ok)throw Error('账号读取失败');
        const session=await response.json();
        if(!controller.signal.aborted)
          setAccess(session?.admin===true && (player===undefined || session.id===player)?'allowed':'denied');
      }catch{
        if(!controller.signal.aborted)setAccess('error');
      }
    };
    const hide=()=>{
      request?.abort();
      setAccess('loading');
    };
    const visibility=()=>document.hidden?hide():void refresh();
    void refresh();
    window.addEventListener('focus',refresh);
    window.addEventListener('pageshow',refresh);
    window.addEventListener('pagehide',hide);
    document.addEventListener('visibilitychange',visibility);
    return ()=>{
      request?.abort();
      window.removeEventListener('focus',refresh);
      window.removeEventListener('pageshow',refresh);
      window.removeEventListener('pagehide',hide);
      document.removeEventListener('visibilitychange',visibility);
    };
  },[player]);
  return access;
}
