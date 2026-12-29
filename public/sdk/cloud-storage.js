// Hydrate only this game's keys before the game reads its first checkpoint.
(() => {
  const script=document.currentScript;
  const keys=script.dataset.keys.split(' ');
  async function choose(message, options){
    const box=document.createElement('dialog');
    const label=document.createElement('p');label.textContent=message;box.append(label);
    const result=new Promise(resolve=>options.forEach((name,i)=>{
      const button=document.createElement('button');button.textContent=name;
      button.onclick=()=>{box.close();box.remove();resolve(i)};box.append(button);
    }));
    box.oncancel=e=>e.preventDefault();
    document.body.append(box);box.showModal();return result;
  }
  async function init(){
    if(parent===window)return;
    let record;
    for(;;){
      try{
        record=await MiniGameHub.loadGame();
        if(record!=null && (record.version!==1 || !record.storage || typeof record.storage!=='object'))throw Error();
        break;
      }catch{
        await choose('普通存档读取失败。重试成功后继续游戏。',['重试读取']);
      }
    }
    const storage=Object.create(null);
    let dirty=false, writing=false;
    async function flush(){
      if(writing)return;
      writing=true;
      try {
        while(dirty){
          dirty=false;
          try{await MiniGameHub.saveGame({version:1,storage:{...storage}})}
          catch{dirty=true;await choose('普通存档同步失败。',['重试保存'])}
        }
      }finally{writing=false}
    }
    const change=()=>{dirty=true;void flush()};
    if(record){
      for(const key of keys)if(typeof record.storage[key]==='string')storage[key]=record.storage[key];
    }else{
      const old={};
      try{for(const key of keys){const value=localStorage.getItem(key);if(value!==null)old[key]=value}}catch{}
      if(Object.keys(old).length && await choose('检测到旧版浏览器进度，是否复制到当前普通存档？',['复制旧进度','从头开始'])===0){
        Object.assign(storage,old);change();
      }
    }
    Object.defineProperty(window,'localStorage',{value:{
      getItem:key=>storage[key] ?? null,
      setItem(key,value){if(keys.includes(key) && storage[key]!==String(value)){storage[key]=String(value);change()}},
      removeItem(key){if(Object.hasOwn(storage,key)){delete storage[key];change()}}
    }});
  }
  window.gameCheckpoint={
    read(key){
      if(window.personalGame)return window.personalGame.progress;
      try{return JSON.parse(localStorage.getItem(key) || 'null')}catch{return null}
    },
    write(key,data){
      if(window.personalGame)window.personalGame.checkpoint(data);
      else localStorage.setItem(key,JSON.stringify(data));
    }
  };
  window.hubStorageReady=init();
  if(script.dataset.entry)window.hubStorageReady.then(()=>{
    const entry=document.createElement('script');
    if(script.dataset.module)entry.type='module';
    entry.src=script.dataset.entry;document.body.append(entry);
  });
})();
