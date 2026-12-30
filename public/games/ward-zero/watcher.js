'use strict';
let watcher;
const directions=[[1,0],[-1,0],[0,1],[0,-1]];
function routesFrom(col,row,throughDoors=false){
 const width=map[0].length,start=row*width+col;
 const parent=new Int32Array(width*map.length).fill(-1),cells=[start];
 parent[start]=start;
 for(let i=0;i<cells.length;i++){
  const cell=cells[i],a=cell%width,b=Math.floor(cell/width);
  for(const [dx,dy] of directions){
   const u=a+dx,v=b+dy,id=v*width+u;
   if(parent[id]!==-1||(solid(u,v)&&!(throughDoors&&map[v][u]==='D')))continue;
   parent[id]=cell;cells.push(id);
  }
 }
 return {cells,parent};
}
function spawnWatcher(saved){
 const width=map[0].length;
 const {cells}=routesFrom(Math.floor(x),Math.floor(y),true);
 const candidates=cells.filter(id=>{
  const col=id%width,row=Math.floor(id/width);
  return ['.','O'].includes(map[row][col])&&Math.hypot(col+.5-x,row+.5-y)>=50;
 });
 const cell=candidates[Math.floor(Math.random()*candidates.length)];
 const position=saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)
  &&['.','E','O'].includes(map[Math.floor(saved.y)]?.[Math.floor(saved.x)])
  ?saved:cell===undefined?null:{x:cell%width+.5,y:Math.floor(cell/width)+.5};
 watcher=position?{...position,path:[],alert:0,think:0,target:null,visits:new Map()}:null;
}
function seesPlayer(px=x,py=y){
 const dx=px-watcher.x,dy=py-watcher.y;
 const steps=Math.ceil(Math.hypot(dx,dy)*12);
 for(let i=1;i<steps;i++)if(solid(watcher.x+dx*i/steps,watcher.y+dy*i/steps))return false;
 return true;
}
function planWatcher(){
 const w=watcher,width=map[0].length;
 const {cells,parent}=routesFrom(Math.floor(w.x),Math.floor(w.y),true);
 let end=w.target;
 if(end===null||parent[end]<0){
  const destinations=rooms.map(room=>room.cy*width+room.cx).filter(id=>id!==cells[0]&&parent[id]>=0);
  const fewest=Math.min(...destinations.map(id=>w.visits.get(id)||0));
  const choices=destinations.filter(id=>(w.visits.get(id)||0)===fewest);
  end=choices[Math.floor(Math.random()*choices.length)]??cells[cells.length-1];
  w.visits.set(end,(w.visits.get(end)||0)+1);
 }
 const path=[];
 while(parent[end]!==end){path.push(end);end=parent[end]}
 // Return to the current tile centre before turning into another corridor.
 path.push(end);w.path=path.reverse();
}
function moveWatcher(dt,running){
 if(!watcher)return;
 const w=watcher;
 w.alert=Math.max(0,w.alert-dt);w.think-=dt;
 if(w.think<=0){
  w.think=.35;
  const local={x,y,running,voiceNoise:coopRoom&&isCoopSpeaking()};
  let targetPlayer=null,nearest=Infinity;
  for(const player of [local,...(coopRoom?.partners||[])]){
   const distance=Math.hypot(w.x-player.x,w.y-player.y);
   if(distance<nearest&&((distance<9&&seesPlayer(player.x,player.y))||
     (player.running&&distance<12)||(player.voiceNoise&&distance<15))){
    targetPlayer=player;nearest=distance;
   }
  }
  if(targetPlayer){
   const target=Math.floor(targetPlayer.y)*map[0].length+Math.floor(targetPlayer.x);
   if(w.target!==target){w.target=target;planWatcher()}
   w.alert=3.5;
  }else if(!w.alert&&w.target!==null){w.target=null;w.path=[]}
 }
 if(!w.path.length&&w.target===null)planWatcher();
 if(w.path.length){
  const id=w.path[0],width=map[0].length;
  const door=doors.get(id);
  if(door&&door.progress<1){
   unlockDoor(door.col,door.row);
  }else{
  const dx=id%width+.5-w.x,dy=Math.floor(id/width)+.5-w.y,len=Math.hypot(dx,dy);
  const step=Math.min(len,dt*(w.alert?2.65:1.35)*(window.hubPersonal?.pursuit ?? 100)/100);
  if(len){w.x+=step*dx/len;w.y+=step*dy/len}
  if(!coopRoom&&door&&Math.floor(w.x)===door.col&&Math.floor(w.y)===door.row)door.closeBehind=true;
  if(len===step)w.path.shift();
  }
 }
 if(Math.hypot(w.x-x,w.y-y)<.53&&seesPlayer())catchPlayer();
}
function catchPlayer(){
  x=3.5;y=3.5;angle=solid(4.5,3.5)?Math.PI/2:0;
  stamina=100;exhausted=false;if(!coopRoom)spawnWatcher();checkpoint();captureStarted=last;
  screen(preferences.scareSeconds>0?'capture':'caught');
}
const watcherArt=document.createElement('canvas');
watcherArt.width=48;watcherArt.height=80;
{
 const g=watcherArt.getContext('2d');
 function shape(color,points){
  g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);
  for(const p of points.slice(1))g.lineTo(...p);
  g.closePath();g.fill();
 }
 shape('#131514',[[17,24],[31,22],[38,30],[46,60],[41,56],[34,41],[34,60],[31,77],[26,78],[25,62],[20,77],[15,79],[17,55],[12,43],[5,62],[2,64],[8,34]]);
 shape('#3f433a',[[10,36],[18,24],[29,24],[34,29],[29,42],[33,58],[26,53],[19,61],[13,48]]);
 shape('#918d79',[[17,6],[26,3],[32,8],[31,18],[25,25],[20,22],[16,14]]);
 g.fillStyle='#201f1b';g.fillRect(17,11,13,4);g.fillRect(22,19,5,2);
 g.fillStyle='#ffae71';g.fillRect(19,12,2,1);g.fillRect(26,12,2,1);
}
const playerAppearances=[
 {name:'值班医护',coat:'#dae5da',trim:'#54a693',gear:'medical'},
 {name:'维修工',coat:'#bd7948',trim:'#f4c775',gear:'repair'},
 {name:'矿工',coat:'#6e695c',trim:'#e1ac42',gear:'mining'},
 {name:'调查员',coat:'#576b83',trim:'#c2a7d7',gear:'camera'},
 {name:'安保员',coat:'#425850',trim:'#9aa96e',gear:'security'}
];
const playerArt=playerAppearances.map(({coat,trim,gear})=>{
 const image=document.createElement('canvas');image.width=48;image.height=80;
 const g=image.getContext('2d');
 const block=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 block('#171d20',12,49,11,26);block('#242b2b',25,49,11,26);
 block('#121716',9,73,14,5);block('#121716',25,73,14,5);
 block('#252a24',8,24,32,33);
 block(coat,11,23,26,34);block(coat,5,28,8,23);block(coat,35,28,8,23);
 block('#916448',6,49,6,6);block('#916448',36,49,6,6);
 block('#a27658',17,9,14,14);block('#d6ae82',19,10,12,10);
 block('#24211f',16,6,16,7);block('#373027',16,12,3,6);
 block('#38322c',22,14,2,2);block('#38322c',28,14,2,2);
 block(trim,13,24,22,4);
 switch(gear){
  case 'medical':
   block('#e5eee4',16,4,16,7);block('#d2ece4',18,16,13,4);
   block('#a34846',27,31,6,2);block('#a34846',29,29,2,6);break;
  case 'repair':
   block('#d5aa65',15,5,18,6);block('#d5aa65',24,10,12,2);
   block('#49382d',13,36,22,6);block(trim,14,37,4,4);block('#b1b8ad',36,44,4,15);break;
  case 'mining':
   block(trim,15,4,18,8);block('#ffeaa2',21,6,7,5);
   block(trim,14,30,4,20);block(trim,30,30,4,20);block('#aca99a',7,33,3,10);break;
  case 'camera':
   block('#392f45',14,5,19,6);block('#a38ab9',16,26,3,18);
   block('#252832',17,40,15,10);block('#a3ccdb',22,42,6,6);break;
  case 'security':
   block('#344338',15,4,18,8);block(trim,22,6,5,3);
   block('#293b34',15,29,18,20);block(trim,26,31,4,5);
   block('#262c27',35,25,6,14);block('#262c27',38,21,2,5);break;
 }
 return image;
});
function drawWatcher(dx,dy,plane,t){
 const actors=[{position:watcher,color:'#ffae71'},...(coopRoom?.partners||[]).map(position=>({position,color:'#87e6d0'}))]
  .filter(actor=>actor.position)
  .sort((a,b)=>Math.hypot(b.position.x-x,b.position.y-y)-Math.hypot(a.position.x-x,a.position.y-y));
 for(const actor of actors)drawActor(actor.position,actor.color,dx,dy,plane,t);
}
function drawActor(position,color,dx,dy,plane,t){
 const rx=position.x-x,ry=position.y-y,depth=rx*dx+ry*dy;
 if(depth<.12)return;
 const w=canvas.width,h=canvas.height,height=h*.68/depth,width=height*.6;
 const left=w*.5*(1+(ry*dx-rx*dy)/(depth*plane))-width/2;
 const top=h*.5+h*.36/depth-height+Math.sin(t*.009)*height*.012;
 const teammate=color==='#87e6d0';
 const art=teammate?(playerArt[position.avatar]??playerArt[0]):watcherArt;
 for(let i=Math.max(0,Math.ceil(left));i<w&&i<left+width;i++){
  if(depth<wallDepth[i])ctx.drawImage(art,Math.floor((i-left)*art.width/width),0,1,art.height,i,top,1,height);
 }
 if(teammate&&depth<wallDepth[Math.floor(left+width/2)]){
  ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(position.name||'队友',left+width/2,top-6);
 }
}

const reducedScareMotion=matchMedia('(prefers-reduced-motion: reduce)');
const capturePhotos=[new Image(),new Image()];
let captureStarted=0;

function drawCapture(t){
 const age=Math.max(0,(t-captureStarted)/1000)*.9/preferences.scareSeconds;
 const still=reducedScareMotion.matches;
 const rush=still?1:1-Math.pow(1-Math.min(1,age/.29),3);
 const w=canvas.width,h=canvas.height;
 const zoom=.21+.79*rush;
 ctx.save();
 ctx.fillStyle='#090b09';ctx.fillRect(0,0,w,h);
 const capturePhoto=capturePhotos[preferences.captureImage];
 if(preferences.realImage&&capturePhoto?.complete&&capturePhoto.naturalWidth){
  const ratio=capturePhoto.naturalWidth/capturePhoto.naturalHeight;
  const fullWidth=preferences.captureImage===1
   ?Math.min(w,h*ratio)*.8
   :matchMedia('(pointer: coarse)').matches?Math.max(w,h*ratio):w;
  const width=fullWidth*zoom,height=width/ratio;
  ctx.drawImage(capturePhoto,(w-width)/2,(h-height)/2,width,height);
 }else{
  const size=Math.min(w*1.8,h*1.8)*zoom;
  const recoil=still?0:Math.sin(age*52)*Math.exp(-age*9);
  ctx.translate(w/2+size*.045*recoil,h*.46);
  ctx.scale(size/128,size/128);
  ctx.rotate(-.07+recoil*.08);
  drawCaptureMask(rush);
 }
 ctx.restore();
 if(age>.59){ctx.fillStyle='rgba(5,7,5,'+Math.min(1,(age-.59)/.27)+')';ctx.fillRect(0,0,w,h)}
 if(age>=.9)screen('caught');
}

function drawCaptureMask(rush){
 function oval(cx,cy,rx,ry,color,tilt=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,tilt,0,Math.PI*2);ctx.fill();
 }
 oval(0,54,53,31,'#242922');
 const bone=ctx.createLinearGradient(-44,-15,44,20);
 bone.addColorStop(0,'#272d27');bone.addColorStop(.38,'#9b9c82');
 bone.addColorStop(.60,'#777b69');bone.addColorStop(1,'#222920');
 oval(0,-1,39,54,bone);
 oval(-19,-12,15,9,'#111510',.21);oval(17,-14,14,10,'#111510',-.30);
 oval(-17,-11,3,1.6,'#ffad66');oval(15,-13,2.8,1.7,'#ffad66');
 oval(-22,4,10,4,'#555b4c',.57);oval(23,3,9,4,'#454c40',-.55);
 oval(-3,4,4,3,'#32392e');oval(4,3,3,2,'#32392e');
 const jaw=11+9*rush;
 oval(1,28,12,jaw,'#34392d');oval(1,27,9.8,jaw-2,'#0c0e0b');
 ctx.fillStyle='#acaa89';
 for(let i=0;i<5;i++){
  const tx=-7+i*3.4,ty=29-jaw+Math.abs(i-2)*.9;
  ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx+3,ty);ctx.lineTo(tx+1,ty+4+i%2);ctx.fill();
 }
}
