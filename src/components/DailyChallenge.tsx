"use client";
import DailyRanking from './DailyRanking';
import Link from 'next/link';
import {useEffect,useState} from 'react';
import {get,set} from 'idb-keyval';
import {challengeDay,dailyBoard,DAILY_POINTS} from '../../shared/daily.mjs';
import {currentPlayer} from '@/lib/library';

type Round = {day:string;completed:boolean;player:string|null;steps?:number;published?:boolean};

export default function DailyChallenge({play=false}:{play?:boolean}){
  const [round,setRound]=useState<Round>();
  const [error,setError]=useState(false);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    async function load(){
      const player=await currentPlayer();
      const day=challengeDay();
      let status={day,completed:false};
      if(player){
        const response=await fetch('/api/daily',{cache:'no-store',headers:{'x-player':player}});
        if(!response.ok) throw Error('读取失败');
        status=await response.json();
      }else status.completed=Boolean(await get('guest/daily/'+day));
      if(active){setRound({...status,player});setError(false);}
    }
    const update=()=>{void load().catch(()=>{if(active)setError(true);});};
    update();
    const untilMidnight=86400000-(Date.now()+8*3600000)%86400000;
    const timer=setTimeout(()=>setRefresh(n=>n+1),untilMidnight+100);
    window.addEventListener('focus',update);
    return ()=>{active=false;clearTimeout(timer);window.removeEventListener('focus',update);};
  },[refresh]);
  if(error) return <button onClick={()=>setRefresh(n=>n+1)}>挑战记录读取失败，重试</button>;
  if(!round) return <p role="status">正在读取每日挑战…</p>;
  if(!play) return <Link className="font-bold text-grape underline" href="/daily">{round.completed?'今日配对挑战已完成':'参加今日配对挑战'} →</Link>;
  return <div key={round.day+'/'+round.player}>
    <Board round={round} onSaved={result=>setRound({...round,...result,completed:true})}/>
    <DailyRanking day={round.day} player={round.player} steps={round.steps} published={round.published}
      onPublished={published=>setRound({...round,published})}/>
  </div>;
}

function Board({round,onSaved}:{round:Round;onSaved:(result:{steps?:number;published?:boolean})=>void}){
  const deck=dailyBoard(round.day);
  const [moves,setMoves]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  const [open,setOpen]=useState<number[]>([]);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const mismatch=open.length===2;
  useEffect(()=>{
    if(!mismatch) return;
    const timer=setTimeout(()=>setOpen([]),800);
    return ()=>clearTimeout(timer);
  },[mismatch]);
  async function finish(trace:number[]){
    setBusy(true);
    try{
      let result={};
      if(round.player){
        const r=await fetch('/api/daily',{method:'PUT',headers:{'Content-Type':'application/json','x-player':round.player},body:JSON.stringify({day:round.day,moves:trace})});
        if(!r.ok) throw Error();
        result=await r.json();
      }else await set('guest/daily/'+round.day,true);
      setStatus('');onSaved(result);
    }catch{setStatus('完成记录未保存，请重试。');}
    finally{setBusy(false);}
  }
  function flip(i:number){
    if(mismatch || matched.includes(i) || open.includes(i) || moves.length>=200) return;
    const first=open[0];
    if(first===undefined){setOpen([i]);return;}
    const trace=[...moves,first,i];
    setMoves(trace);
    if(deck[first]!==deck[i]){setOpen([first,i]);return;}
    const next=[...matched,first,i];
    setMatched(next);setOpen([]);
    if(next.length===deck.length) void finish(trace);
  }
  return <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm">
    <p className="text-sm">{round.day} · 北京时间零点更新</p>
    {round.completed?<p className="mt-5 text-xl font-bold">今日挑战已完成！{round.player && ('已获得 '+DAILY_POINTS+' 站点积分。')}</p>:<>
      <p className="my-4">每次翻两张牌，在 100 步内找齐 6 对图案。</p>
      <div className="grid grid-cols-4 gap-2">{deck.map((face,i)=>{
        const shown=open.includes(i)||matched.includes(i);
        return <button key={i} disabled={mismatch || shown || moves.length>=200} onClick={()=>flip(i)}
          aria-label={'第 '+(i+1)+' 张，'+(shown?face:'未翻开')}
          className={'aspect-square rounded-xl text-2xl font-bold '+(matched.includes(i)?'bg-lime-pop':shown?'bg-white border border-grape':'bg-grape text-white')}>{shown?face:'✦'}</button>;
      })}</div>
      <p className="mt-3" aria-live="polite">已配对 {matched.length/2}/6 · {moves.length/2} 步</p>
      {busy && <p role="status">正在保存…</p>}
      {status && <button disabled={busy} onClick={()=>finish(moves)}>{status}</button>}
      {moves.length===200 && matched.length<12 && <button onClick={()=>{setMoves([]);setMatched([]);setOpen([]);}}>步数已用完，重新挑战</button>}
    </>}
  </section>;
}
