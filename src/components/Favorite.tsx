"use client";
import {useEffect,useState} from 'react';
import {currentPlayer,library} from '@/lib/library';

import {trackTime} from '@/lib/playTime';

export default function Favorite({game}:{game:string}){
  const [state,setState]=useState<{player:string|null;favorite:boolean}>();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    (async()=>{
      const player=await currentPlayer();
      if(!active) return;
      const record=await library(player,game,'visit');
      if(active){setState({player,favorite:record.favorite});setError(false);}
    })().catch(()=>{if(active)setError(true);});
    return ()=>{active=false;};
  },[game,attempt]);
  const player=state?.player;
  useEffect(()=>{
    if(player!==undefined) return trackTime(player,game);
  },[player,game]);
  async function toggle(){
    if(!state || busy) return;
    setBusy(true);
    try {
      const result=await library(state.player,game,!state.favorite);
      setState({...state,favorite:result.favorite});
    } catch {setError(true);}
    finally {setBusy(false);}
  }
  if(error) return <button onClick={()=>setAttempt(n=>n+1)}>收藏读取失败，重试</button>;
  return <button disabled={!state || busy} aria-pressed={state?.favorite || false} onClick={toggle}>{state?.favorite?'★ 已收藏':'☆ 收藏'}</button>;
}
