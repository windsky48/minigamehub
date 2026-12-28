"use client";
import {useEffect,useRef,useState,type RefObject} from 'react';
import {currentPlayer} from '@/lib/library';
import {offers} from '../../shared/exchange.mjs';

type Game=keyof typeof offers;
function contact(frame:Window,game:Game,action:string,id:string,amount:number):Promise<void>{
  return new Promise((resolve,reject)=>{
    const channel=new MessageChannel();
    const timer=setTimeout(()=>{channel.port1.close();reject(Error('游戏未就绪，请稍后重试'));},4000);
    channel.port1.onmessage=e=>{
      clearTimeout(timer);channel.port1.close();
      if(e.data===true)resolve();else reject(Error(typeof e.data==='string'?e.data:'当前无法兑换，请进入适用的对局后重试'));
    };
    frame.postMessage({type:['pixel-nightwatch','star-dodge'].includes(game)?'hub-exchange':'hub-benefit',game,action,id,amount},'*',[channel.port2]);
  });
}
export default function Exchange({game,frame}:{game:Game;frame:RefObject<HTMLIFrameElement|null>}){
  const [player,setPlayer]=useState<string|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const locked=useRef(false);
  const offer=offers[game];
  useEffect(()=>{
    let active=true;
    currentPlayer().then(id=>{if(active)setPlayer(id);}).catch(()=>{});
    return ()=>{active=false;};
  },[]);
  async function exchange(){
    const target=frame.current?.contentWindow;
    if(!offer || !target || !player || locked.current) return;
    locked.current=true;setBusy(true);
    try{
      const key='exchange/'+player+'/'+game;
      await navigator.locks.request(key,{ifAvailable:true},async lock=>{
        if(!lock) throw Error('另一页面正在兑换');
        let id=localStorage.getItem(key);
        if(!id && !confirm('用 '+offer.points+' 网站积分兑换 '+offer.amount+' '+offer.currency+'？'+(game.endsWith('/revive')?'离开此页面后未使用次数失效。':''))) return;
        await contact(target,game,'ready',id ?? '',0);
        if(!id){id=crypto.randomUUID();localStorage.setItem(key,id);}
        const r=await fetch('/api/points',{method:'POST',headers:{'x-player':player,'Content-Type':'application/json'},body:JSON.stringify({game,id})});
        const receipt=await r.json();
        if(!r.ok){
          if(r.status===409)localStorage.removeItem(key);
          throw Error(typeof receipt==='string'?receipt:'请刷新登录状态');
        }
        await contact(target,game,'credit',id,receipt.amount);
        localStorage.removeItem(key);
        setMessage('已到账 '+receipt.amount+' '+offer.currency);
      });
    }catch(e){setMessage(e instanceof Error?e.message:'兑换失败，请重试');}
    finally{locked.current=false;setBusy(false);}
  }
  if(!player || !offer)return null;
  return <div><button disabled={busy} onClick={exchange}>{busy?'兑换中…':offer.points+'积分换'+offer.amount+offer.currency}</button><span role="status" className="ml-2">{message}</span></div>;
}
