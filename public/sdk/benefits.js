(() => {
  const handlers=new Map(), receipts=new Set();
  let lives=0;
  window.registerBenefit=(id,amount,available,apply,delivered)=>handlers.set(id,{amount,available,apply,delivered});
  window.useBonusLife=()=>{if(!lives)return false; lives--; return true;};
  const slug=document.currentScript.dataset.game;
  if(document.currentScript.hasAttribute('data-revive')){
    window.registerBenefit(slug+'/revive',1,()=>window.canBuyRevive?.() ?? true,()=>{lives++;});
  }
  window.addEventListener('message',event=>{
    if(parent===window || event.source!==parent || event.origin!==new URL(document.referrer || location.href).origin ||
       event.data?.type!=='hub-benefit')return;
    const {game,action,id,amount}=event.data, port=event.ports[0], offer=handlers.get(game);
    if(!port || !offer)return;
    try {
      if(receipts.has(id) || (id && offer.delivered?.(id)))return port.postMessage(true);
      const available=offer.available();
      if(available!==true)return port.postMessage(available || false);
      if(action==='ready')return port.postMessage(true);
      if(action!=='credit'||amount!==offer.amount||typeof id!=='string')return port.postMessage(false);
      offer.apply(amount,id); receipts.add(id); port.postMessage(true);
    } catch {port.postMessage(false);}
  });
})();