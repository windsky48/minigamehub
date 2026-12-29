(() => {
  const embedded = parent !== window;
  function request(action,data){
    return new Promise((resolve,reject)=>{
      const channel=new MessageChannel();
      const timer=setTimeout(()=>{channel.port1.close();reject(Error('存档连接超时'));},8000);
      channel.port1.onmessage=({data:reply})=>{
        clearTimeout(timer);channel.port1.close();
        if(reply.error) reject(Error('存档失败')); else resolve(reply.value);
      };
      parent.postMessage({type:'hub-storage',action,data},new URL(document.referrer || location.href).origin,[channel.port2]);
    });
  }
  window.MiniGameHub={
    loadGame:()=>embedded?request('load'):Promise.resolve(JSON.parse(localStorage.getItem('hub-save') || 'null')),
    saveGame:data=>window.personalGame?window.personalGame.checkpoint():embedded?request('save',data):Promise.resolve(localStorage.setItem('hub-save',JSON.stringify(data)))
  };
})();
