'use strict';
const el = id => document.getElementById(id);
const canvas = el('view'), ctx = canvas.getContext('2d');
const wardMap = [
 '###############',
 '#.............#',
 '###.#####.###.#',
 '#...#.....#...#',
 '#.###.#####.###',
 '#.....#...#...#',
 '#.#####.#.###.#',
 '#.......#.....#',
 '###########.###',
 '#E..........###',
 '###############'
];
const levels = [
  { name: "地下病区", code: "B-02", tint: [0, 0, 0], map: wardMap },
  { name: "封锁泵站", code: "P-04", tint: [-23, 0, 12], map: [
    "###############",
    "#...#.........#",
    "###.#.###.###.#",
    "#.#.#...#.#...#",
    "#.#.#####.#.###",
    "#.#...#...#..E#",
    "#.###.#.#######",
    "#.....#.......#",
    "#.###########.#",
    "#.#...........#",
    "#.#.#########.#",
    "#...#.........#",
    "###############"
  ] },
  { name: "废弃矿井", code: "M-08", tint: [12, -12, -26], map: [
    "#################",
    "#.#.........#...#",
    "#.#####.#####.#.#",
    "#.....#...#...#.#",
    "#####.###.#.###.#",
    "#...#...#...#...#",
    "#.#####.#####.#.#",
    "#.....#.......#.#",
    "###.#.#########.#",
    "#...#.....#...#.#",
    "#.#######.#.#.#.#",
    "#...#E....#.#.#.#",
    "#.#.#######.#.#.#",
    "#.#.........#...#",
    "#################"
  ] },
  { name: "冷库深处", code: "F-12", tint: [-20, 4, 25], map: [
    "###################",
    "#.#...#.....#.....#",
    "#.#.#.#.#.#.#.#.###",
    "#.#.#...#.#.#.#...#",
    "#.#.#####.###.###.#",
    "#.#.#.....#...#...#",
    "#.#.#.###.#.###.###",
    "#.#E#.#...#...#...#",
    "#.###.#######.###.#",
    "#...#.#...#.....#.#",
    "###.#.#.#.#.#####.#",
    "#...#...#...#.#...#",
    "#.###.#####.#.#.#.#",
    "#...#.#...#...#.#.#",
    "###.###.#.#####.#.#",
    "#.......#.......#.#",
    "###################"
  ] },
  { name: "寂静地铁", code: "T-19", tint: [5, -16, 2], map: [
    "#####################",
    "#...#...........#...#",
    "###.#.#########.#.#.#",
    "#.#...#.......#.#.#.#",
    "#.#######.#.###.###.#",
    "#.......#.#...#.....#",
    "#.#####.#####.#####.#",
    "#.....#.........#.#.#",
    "#.###.#########.#.#.#",
    "#.#.#.......#.....#.#",
    "#.#.#######.###.###.#",
    "#.......#E#...#.#...#",
    "#######.#.###.#.#.###",
    "#.......#...#.#.#.#.#",
    "#.#######.###.###.#.#",
    "#...#.....#...#...#.#",
    "###.###.#.#.###.###.#",
    "#.......#.#.........#",
    "#####################"
  ] }
];
let stage = 0;
let map = levels[stage].map;
const solid = (x,y) => ['#','D'].includes(map[Math.floor(y)]?.[Math.floor(x)]);
let x=1.5,y=1.5,angle=0,elapsed=0,state='intro',last=0;
const keys=new Set(), fingers=new Map();
const touch= navigator.maxTouchPoints>0 || matchMedia('(pointer:coarse)').matches;
const textures=[];
const wallMarks=new Map();
const wallFaceKey=(col,row,dx,dy)=>((row*map[0].length+col)*4)+(dx===1?0:dx===-1?1:dy===1?2:3);
let seed=1627;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function buildTextures(){
 textures.length=0;
 wallMarks.clear();
 const theme=levels[stage];
for(let variant=0;variant<5;variant++){
 const tile=document.createElement('canvas'); tile.width=tile.height=128;
 const g=tile.getContext('2d');
 const pixels=g.createImageData(128,128);
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){
  const k=(j*128+i)*4, lower=j>68;
  const n=random()*20+7*Math.sin(i*.19+Math.sin(i*.08))*Math.exp(-j/70);
  const seam=(i%32===0||j%24===0)&&lower?-23:0;
  [lower?63:142,lower?77:141,lower?64:121].forEach((v,c)=>pixels.data[k+c]=v+n+seam+theme.tint[c]);
  pixels.data[k+3]=255;
 }
 g.putImageData(pixels,0,0);
 g.fillStyle='#403e32';g.fillRect(0,65,128,4);g.fillRect(0,119,128,9);
 for(let i=0;i<48;i++){g.fillStyle='rgba(51,37,24,.16)';g.fillRect(random()*128,0,random()*4+1,random()*54)}
 if(variant===1||variant===4){
  g.fillStyle='#292d29';g.fillRect(23,12,82,109);g.fillStyle=variant===4?'#456252':'#55574c';g.fillRect(27,16,74,105);
  g.fillStyle='#171e1c';g.fillRect(39,34,50,25);g.fillStyle='#73817a';g.fillRect(40,35,48,3);
  g.fillStyle='#a29d88';g.fillRect(83,77,12,3);
  if(variant===4){g.fillStyle='#86ffd3';g.fillRect(42,5,45,11);g.fillStyle='#103529';g.font='bold 10px monospace';g.fillText('EXIT',51,14)}
 }else if(variant===2){g.fillStyle='#663f32';g.font='bold 22px monospace';g.fillText(theme.code,22,55)}
 textures.push(tile);
}
}
function indexWallMarks(plan){
 let number=0;
 for(let row=1;row<plan.length-1;row+=2)for(let col=1;col<plan[row].length-1;col+=2){
  if(plan[row][col]!=='.')continue;
  const links=directions.filter(([dx,dy])=>plan[row+dy][col+dx]!=='#');
  if(links.length<2||(links.length===2&&links[0][0]===-links[1][0]&&links[0][1]===-links[1][1]))continue;
  const cx=col*3,cy=row*3;
  const face=directions.find(([dx,dy])=>plan[row+dy][col+dx]==='#');
  if(!face)continue;
  const [dx,dy]=face;
  const distance=map[cy+dy][cx+dx]==='#'?1:2;
  const mx=cx+dx*distance,my=cy+dy*distance;
  if(map[my][mx]!=='#')continue;
  const tile=document.createElement('canvas');tile.width=tile.height=128;
  const g=tile.getContext('2d');
  g.drawImage(textures[[0,2,3][(mx*11+my*7+Number(dy!==0))%3]],0,0);
  const turn=links.find(([lx,ly])=>dx*lx+dy*ly===0);
  if(!turn)continue;
  const arrow=dx*turn[1]-dy*turn[0]>0?'→':'←';
  let letters='';
  for(let id=++number;id>0;id=Math.floor((id-1)/26))letters=String.fromCharCode(65+(id-1)%26)+letters;
  g.font='bold 24px monospace';g.textAlign='center';g.fillStyle=number%2?'#f3c88b':'#d5ece0';
  g.fillText(arrow+' '+letters,64,62);
  wallMarks.set(wallFaceKey(mx,my,dx,dy),tile);
 }
}
const tutorialSigns=[
 ['搜查房间','找到黄铜钥匙','绿灯下是出口'],
 ['靠近房门','按 E 或点「开门」'],
 ['记住箭头和字母','绕回来就能认路'],
 ['心跳喘息越急，它越近','短弧指向脚步声','奔跑会暴露位置'],
 ['拾取电子地图后按 1','也可点第 1 格','累计点亮 10 秒']
];
// Wall coordinates and the direction from the corridor into each wall.
const tutorialWalls={
 1:[[4,2,0,-1],[6,2,0,-1],[10,8,1,0],[4,11,1,0],[4,16,0,1]],
 2:[[4,4,1,0],[4,18,1,0],[10,20,1,0],[8,17,-1,0],[11,14,0,-1]],
 3:[[4,2,0,-1],[6,2,0,-1],[4,8,1,0],[12,8,0,-1],[14,10,0,1]]
};
function indexTutorialSigns(){
 const walls=tutorialWalls[layoutVersion];
 if(stage!==0||!walls)return;
 walls.forEach(([col,row,dx,dy],index)=>{
  const tile=document.createElement('canvas');tile.width=tile.height=256;
  const g=tile.getContext('2d');
  g.drawImage(textures[[0,2,3][(col*11+row*7+Number(dy!==0))%3]],0,0,256,256);
  g.fillStyle='#1e2017';g.fillRect(8,66,240,118);
  g.strokeStyle='#c2a373';g.lineWidth=3;g.strokeRect(8,66,240,118);
  g.fillStyle='#ffe6ac';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 23px system-ui,sans-serif';
  const lines=tutorialSigns[index];
  lines.forEach((line,i)=>g.fillText(line,128,125+(i-(lines.length-1)/2)*30,220));
  wallMarks.set(wallFaceKey(col,row,dx,dy),tile);
 });
}
// Space corridor junctions six tiles apart so each room has solid walls and a threshold.
function buildFloor(plan, roomPlan = plan) {
 const width=(plan[0].length-3)*3+7, height=(plan.length-3)*3+7;
 const tiles=Array.from({length:height},()=>Array(width).fill('#'));
 const rooms=[];
 for(let row=1;row<plan.length-1;row+=2){
  for(let col=1;col<plan[row].length-1;col+=2){
   if(plan[row][col]==='#')continue;
   const cx=col*3,cy=row*3;
   const links=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>plan[row+dy][col+dx] !== '#');
   const start=col===1&&row===1,exit=plan[row][col]==='E';
   const originalLinks=links.filter(([dx,dy])=>roomPlan[row+dy][col+dx] !== '#');
   const room=!start&&!exit&&(originalLinks.length===1||(col+2*row)%5===0);
   tiles[cy][cx]=exit?'E':'.';
   if(room){
    rooms.push({cx,cy});
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)tiles[cy+j][cx+i]='.';
   }
   for(const [dx,dy] of links){
    for(let k=1;k<=3;k++)tiles[cy+dy*k][cx+dx*k]=room&&k===2?'D':'.';
   }
  }
 }
 return {tiles,rooms};
}
let rooms=[];
const doors=new Map();
function indexDoors(){
 doors.clear();
 for(let row=0;row<map.length;row++)for(let col=0;col<map[row].length;col++){
  if(map[row][col]!=='D')continue;
  const acrossX=map[row][col-1]==='#';
  const door={col,row,acrossX,progress:0,opening:false,closeBehind:false};
  doors.set(row*map[0].length+col,door);
  setPanelAngle(door,0);
 }
}
function setPanelAngle(door,progress){
 door.progress=progress;
 const angle=progress*progress*(3-2*progress)*Math.PI/2;
 const along=.94*Math.cos(angle),swing=.94*Math.sin(angle);
 door.dx=door.acrossX?along:swing;
 door.dy=door.acrossX?swing:along;
}
function unlockDoor(col,row,immediate=false){
 const door=doors.get(row*map[0].length+col);
 if(!door||door.opening)return;
 door.opening=true;
 opened.push([col,row]);
 if(immediate){setPanelAngle(door,1);map[row][col]='O'}
}
function animateDoors(dt){
 for(const door of doors.values()){
  if(door.closeBehind){
   const clearOfDoor=(a,b)=>Math.abs(a-door.col-.5)>.8||Math.abs(b-door.row-.5)>.8;
   if((!watcher||clearOfDoor(watcher.x,watcher.y))&&clearOfDoor(x,y)){
    door.closeBehind=false;door.opening=false;
    map[door.row][door.col]='D';
    opened=opened.filter(([col,row])=>col!==door.col||row!==door.row);
   }
  }
  const target=door.opening?1:0;
  if(door.progress===target)continue;
  setPanelAngle(door,Math.max(0,Math.min(1,door.progress+(door.opening?dt:-dt)/.55)));
  if(door.progress===1)map[door.row][door.col]='O';
 }
}
// Intersect the ray with the broad faces and narrow edges of the hinged leaf.
function panelHit(door,rx,ry){
 const ux=door.dx/.94,uy=door.dy/.94;
 const px=x-door.col-.03,py=y-door.row-.03;
 const along=px*ux+py*uy,across=py*ux-px*uy;
 const a=rx*ux+ry*uy,b=ry*ux-rx*uy;
 let near=-Infinity,far=Infinity;
 if(Math.abs(a)<1e-9){if(along<0||along>.94)return null}
 else{
  const t0=-along/a,t1=(.94-along)/a;
  near=Math.min(t0,t1);far=Math.max(t0,t1);
 }
 if(Math.abs(b)<1e-9){if(Math.abs(across)>.018)return null}
 else{
  const t0=(-.018-across)/b,t1=(.018-across)/b;
  near=Math.max(near,Math.min(t0,t1));far=Math.min(far,Math.max(t0,t1));
 }
 if(near>far||far<=.001)return null;
 const depth=near>.001?near:far;
 return {depth,u:Math.min(.999,Math.max(0,(along+depth*a)/.94))};
}
function panelDistance(door,a,b){
 const px=a-door.col-.03,py=b-door.row-.03;
 const u=Math.min(1,Math.max(0,(px*door.dx+py*door.dy)/(.94*.94)));
 return Math.hypot(px-u*door.dx,py-u*door.dy);
}
function canStand(a,b){
 const radius=.16;
 for(let row=Math.floor(b-radius);row<=Math.floor(b+radius);row++){
  for(let col=Math.floor(a-radius);col<=Math.floor(a+radius);col++){
   const tile=map[row]?.[col];
   if(!tile||tile==='#')return false;
  }
 }
 // Include the panel thickness even when the player's centre is in the next tile.
 const reach=radius+.018;
 for(let row=Math.floor(b-reach);row<=Math.floor(b+reach);row++){
  for(let col=Math.floor(a-reach);col<=Math.floor(a+reach);col++){
   const door=doors.get(row*map[0].length+col);
   if(!door)continue;
   const gap=panelDistance(door,a,b);
   if(gap<reach && gap<panelDistance(door,x,y)+1e-8)return false;
  }
 }
 return true;
}
function nearbyDoor(){
 const col=Math.floor(x),row=Math.floor(y);
 for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
  if(map[row+dy]?.[col+dx]==='D'&&!doors.get((row+dy)*map[0].length+col+dx).opening)return [col+dx,row+dy];
 }
 return null;
}
function openRoom(){
 if(performance.now()<frozenUntil)return;
 if(state!=='play')return;
 const door=nearbyDoor();
 if(door){unlockDoor(...door);checkpoint();el('openRoom').hidden=true}
}
const joints = [['△','○'], ['◇','□'], ['○','◇']];
let pieces=[], hasKey=false, joined=0;
function resetPuzzle(){
 const choices=rooms.slice();
 pieces=Array.from({length:stage<2?1:3},()=>{
  const [room]=choices.splice(Math.floor(Math.random()*choices.length),1);
  return {col:room.cx+Math.floor(Math.random()*3)-1,row:room.cy+Math.floor(Math.random()*3)-1,taken:false};
 });
 hasKey=false;joined=0;
}
function updatePuzzle(){
 const col=Math.floor(x),row=Math.floor(y);
 for(const p of pieces){
  if(!p.taken&&p.col===col&&p.row===row){p.taken=true;checkpoint()}
 }
 const count=pieces.filter(p=>p.taken).length;
 if(coopRoom){
  if(pieces.length===1&&count)hasKey=true;
  if(count===3&&!hasKey){screen('assemble');return}
  el('openRoom').hidden=!nearbyDoor();
  const goal=hasKey?'钥匙已集齐 · 全队前往绿灯出口':'共同搜寻钥匙　'+count+' / '+pieces.length;
  if(el('goal').textContent!==goal)el('goal').textContent=goal;
  return;
 }
 if(pieces.length===1&&count)hasKey=true;
 if(count===3&&!hasKey){screen('assemble');return}
 el('openRoom').hidden=!nearbyDoor();
 const atDoor=map[row][col]==='E';
 if(atDoor&&hasKey){finishStage();screen(stage===levels.length-1?'won':'between');return}
 const goal=hasKey?'已取得钥匙 · 寻找绿灯出口':pieces.length===1?'寻找黄铜钥匙':'寻找钥匙碎片　'+count+' / 3';
 const label=(atDoor?'门已锁 · ':'')+goal;
 if(el('goal').textContent!==label)el('goal').textContent=label;
}
function assembly(){
 const [a,b]=joints[stage-2];
 const marks=['环 → '+a,a+' → '+b,b+' → 齿'];
 const order=[[1,2,0],[2,0,1],[1,0,2]][stage-2];
 el('title').textContent='拼合钥匙';
 el('message').textContent='从匙环开始，选择左端刻印与上一段右端相同的碎片，直到接上匙齿。';
 el('parts').replaceChildren();
 for(const i of order){
  const button=document.createElement('button');
  button.textContent=marks[i];
  button.onclick=()=>{
   if(i!==joined){el('message').textContent='刻印对不上。寻找左端为「'+['环',a,b][joined]+'」的碎片。';return}
   joined++;button.disabled=true;
   if(joined===3){hasKey=true;checkpoint();screen('play');updatePuzzle()}
   else el('message').textContent='已接上 '+joined+' 段。下一个接头刻着「'+[a,b][joined-1]+'」。';
   if(joined<3)checkpoint();
  };
  button.disabled=i<joined;el('parts').append(button);
 }
}
const keyIcons=[0,1].map(index=>{
 const icon=document.createElement('canvas');icon.width=icon.height=64;
 const g=icon.getContext('2d');
 g.fillStyle='#ffd876';g.strokeStyle='#ffd876';g.lineWidth=6;
 g.shadowColor='#ecaa42';g.shadowBlur=6;
 if(!index){
  g.beginPath();g.arc(16,28,9,0,Math.PI*2);g.stroke();
  g.fillRect(25,25,33,6);g.fillRect(50,29,6,12);g.fillRect(39,29,5,8);
 }else{g.translate(32,32);g.rotate(-0.35);g.fillRect(-14,-5,28,9);g.fillRect(6,1,7,10);g.fillStyle='#fff0bf';g.fillRect(-12,-5,19,2)}
 return icon;
});
const mapIcon=document.createElement('canvas');
mapIcon.width=mapIcon.height=64;
{
 const g=mapIcon.getContext('2d');
 g.fillStyle='#435e52';g.fillRect(7,11,50,40);
 g.fillStyle='#a6eacb';g.fillRect(11,15,42,28);
 g.strokeStyle='#305c45';g.lineWidth=3;
 g.beginPath();g.moveTo(17,37);g.lineTo(17,23);g.lineTo(33,23);g.lineTo(33,34);g.lineTo(46,34);g.stroke();
}
let wallDepth=new Float32Array(0);
function drawPickup(p,icon,dx,dy,plane,t){
 const w=canvas.width,h=canvas.height;
  if(p.taken)return;
  const rx=p.col+.5-x,ry=p.row+.5-y,depth=rx*dx+ry*dy;
  if(depth<.12)return;
  const center=w*.5*(1+(ry*dx-rx*dy)/(depth*plane));
  const size=Math.max(3,h*.32/depth),left=center-size/2;
  const top=h*.5+(h*.09+Math.sin(t*.003)*h*.01)/depth;
  for(let i=Math.max(0,Math.ceil(left));i<w&&i<left+size;i++){
   if(depth<wallDepth[i])ctx.drawImage(icon,Math.floor((i-left)*64/size),0,1,64,i,top,1,size);
  }
}
const runSpeed=4.1;
let stamina=100, exhausted=false, touchRun=false;
function updateStamina(distance, sprinting, dt){
 if(sprinting && distance>0){
  stamina=Math.max(0,stamina-distance*100/(runSpeed*6));
  if(stamina<0.001){stamina=0;exhausted=true;touchRun=false}
 }else{
  stamina=Math.min(100,stamina+(window.hubPersonal?.recovery ?? 12)*dt);
  if(stamina>=30)exhausted=false;
 }
 el('stamina').value=stamina;
 el('energyLabel').textContent=exhausted?'喘息中':'体力';
 el('run').disabled=exhausted;
 el('run').setAttribute('aria-pressed',String(touchRun));
}
const currentLayoutVersion=3;
let layoutVersion=currentLayoutVersion;
const mapCapacity=10;
let mapCharge=null,mapHeld=false,mapDrops=[];
const restoredCharge=value=>Number.isFinite(value)?Math.max(0,Math.min(mapCapacity,value)):null;
function spawnMapDrops(){
 const roomCells=[],corridorCells=[];
 const centers=new Set(rooms.map(({cx,cy})=>cy*map[0].length+cx));
 const keys=new Set(pieces.map(({col,row})=>row*map[0].length+col));
 for(const id of routesFrom(3,3,true).cells){
  const col=id%map[0].length,row=Math.floor(id/map[0].length);
  if(map[row][col]!=='.'||keys.has(id)||Math.abs(col-3)+Math.abs(row-3)<5)continue;
  (centers.has(id)?roomCells:corridorCells).push({col,row});
 }
 return [roomCells,corridorCells].flatMap(cells=>cells.length?[cells[Math.floor(Math.random()*cells.length)]]:[]);
}
function restoreMapDrops(saved){
 mapDrops=Array.isArray(saved)?saved.filter(drop=>
  Number.isInteger(drop?.col)&&Number.isInteger(drop?.row)&&map[drop.row]?.[drop.col]==='.'
 ):spawnMapDrops();
}
function updateMapPickup(){
 const col=Math.floor(x),row=Math.floor(y);
 const index=mapDrops.findIndex(drop=>drop.col===col&&drop.row===row);
 if(index<0)return;
 mapDrops.splice(index,1);
 mapCharge=mapCapacity;
 updateInventory();checkpoint();
}
let threat=0,heartPressure=0,stepPulse=0,watcherStride=0;
const timeNames=['The World','Mandom'];
let timeItems=[],timeDrops=[],history=[],frozenUntil=0,timeFlash;
const timeArt=['the-world.png','mandom.png'].map(src=>{const img=new Image();img.src=src;return img});
const timeIcons=timeNames.map((name,i)=>{
 const image=document.createElement('canvas');image.width=image.height=64;
 const g=image.getContext('2d');
 g.fillStyle=i?'#c26d9c':'#dfb644';g.fillRect(9,9,46,46);
 g.fillStyle='#181713';g.font='bold 30px serif';g.textAlign='center';g.fillText(i?'M':'W',32,43);
 const art=timeArt[i];
 art.addEventListener('load',()=>{
  const scale=Math.min(64/art.naturalWidth,64/art.naturalHeight);
  const width=art.naturalWidth*scale,height=art.naturalHeight*scale;
  g.clearRect(0,0,64,64);g.drawImage(art,(64-width)/2,(64-height)/2,width,height);
 });
 return image;
});
function resetTimeItems(){
 timeItems=[false,false];history=[];frozenUntil=0;timeFlash=null;
 const cells=routesFrom(3,3,true).cells.map(id=>({col:id%map[0].length,row:Math.floor(id/map[0].length)}))
  .filter(p=>map[p.row][p.col]==='.'&&Math.abs(p.col-3)+Math.abs(p.row-3)>5&&
   ![...pieces,...mapDrops].some(q=>q.col===p.col&&q.row===p.row));
 timeDrops=timeNames.flatMap((_,item)=>cells.length?[{...cells.splice(Math.floor(Math.random()*cells.length),1)[0],item}]:[]);
}
function recordTime(){
 if(history.length&&elapsed-history.at(-1).elapsed<.1)return;
 history.push({x,y,angle,elapsed,stamina,exhausted,joined,hasKey,
  watcher:watcher&&{x:watcher.x,y:watcher.y},pieces:pieces.map(p=>({...p})),
  doors:[...doors.values()].map(door=>({...door, tile:map[door.row][door.col]})),opened:opened.slice()});
 while(history.length>1&&history[1].elapsed<=elapsed-6)history.shift();
}
function useTimeItem(item){
 if(!timeItems[item]||performance.now()<frozenUntil)return;
 if(coopRoom){void coopAction('time-item',{...syncPayload(),item});return}
 timeItems[item]=false;timeFlash={item,start:last};
 if(item===0)frozenUntil=last+5000;
 else if(history.length){
  const saved=history.findLast(p=>p.elapsed<=elapsed-6)??history[0];
  ({x,y,angle,elapsed,stamina,exhausted,joined,hasKey}=saved);
  pieces=saved.pieces.map(p=>({...p}));opened=saved.opened.slice();
  for(const {tile,...door} of saved.doors){
   Object.assign(doors.get(door.row*map[0].length+door.col),door);
   map[door.row][door.col]=tile;
  }
  spawnWatcher(saved.watcher);if(!saved.watcher)watcher=null;
  history=history.filter(p=>p.elapsed<=elapsed);
 }
 updateInventory();checkpoint();
}
function enterStage(index,version=currentLayoutVersion,coop=false){
 layoutVersion=version;
 mapCharge=null;mapHeld=false;
 threat=heartPressure=stepPulse=watcherStride=0;
 stamina=100;exhausted=false;touchRun=false;updateStamina(0,false,0);
 opened=[];stage=index;
 const originalPlan=coop?coopPlans[index]:version===1?levels[index].map:branchingPlans[index];
 const plan=!coop&&version===3?loopPlans[index]:originalPlan;
 const floor=buildFloor(plan,originalPlan);map=floor.tiles;rooms=floor.rooms;
 x=3.5;y=3.5;angle=solid(4.5,3.5)?Math.PI/2:0;
 indexDoors();spawnWatcher();resetPuzzle();mapDrops=spawnMapDrops();resetTimeItems();
 buildTextures();indexWallMarks(plan);if(!coop)indexTutorialSigns();
 el('location').textContent=(stage+1)+'/'+levels.length+' · '+levels[stage].name;
}
function render(t){
 const w=canvas.width,h=canvas.height;
 const horizon=h*.50;
 const grad=ctx.createLinearGradient(0,0,0,h);
 [[0,'#242820'],[.48,'#070a09'],[.51,'#060807'],[1,'#47463a']].forEach(([s,c])=>grad.addColorStop(s,c));
 ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 const dx=Math.cos(angle),dy=Math.sin(angle),plane=Math.min(1.25,.69*w/h);
 if(wallDepth.length!==w)wallDepth=new Float32Array(w);
 for(let i=0;i<w;i++){
  const q=(2*i/w-1)*plane, rx=dx-dy*q,ry=dy+dx*q;
  let mx=Math.floor(x),my=Math.floor(y),side=0;
  const sx=Math.sign(rx),sy=Math.sign(ry),ax=1/Math.abs(rx||1e-10),ay=1/Math.abs(ry||1e-10);
  let tx=(sx<0?x-mx:mx+1-x)*ax,ty=(sy<0?y-my:my+1-y)*ay;
  let dist=0,previous,panel=null;
  while(map[my][mx]!=='#'){
   const tile=map[my][mx];
   if(tile==='D'||tile==='O'){
    panel=panelHit(doors.get(my*map[0].length+mx),rx,ry);
    if(panel){dist=panel.depth;break}
   }
   previous=tile;
   if(tx<ty){dist=tx;tx+=ax;mx+=sx;side=0}
   else{dist=ty;ty+=ay;my+=sy;side=1}
  }
  wallDepth[i]=dist;
  const hit=panel?panel.u:(side?x+dist*rx:y+dist*ry);
  const height=h/(1.38*Math.max(.01,dist)),top=horizon-height*.5;
  const exit=!panel&&previous==='E';
  const mark=panel||exit?null:wallMarks.get(wallFaceKey(mx,my,side?0:sx,side?sy:0));
  const texture=mark||textures[exit?4:panel?1:[0,2,3][(mx*11+my*7+side)%3]];
  ctx.drawImage(texture,panel?27+Math.floor(hit*74):Math.floor((hit-Math.floor(hit))*texture.width),panel?16:0,1,panel?105:texture.height,i,top,1,height);
  ctx.fillStyle='rgba(3,8,7,'+Math.min(.94,(exit?.04:.12)+dist*.063+side*.09)+')';ctx.fillRect(i,top,1,height+1);
 }
 for(const piece of pieces)drawPickup(piece,keyIcons[pieces.length===1?0:1],dx,dy,plane,t);
 for(const drop of mapDrops)drawPickup(drop,mapIcon,dx,dy,plane,t);
 for(const drop of timeDrops)drawPickup(drop,timeIcons[drop.item],dx,dy,plane,t);
 drawWatcher(dx,dy,plane,t);
 const beam=ctx.createRadialGradient(w*.51,h*.52,0,w*.51,h*.52,Math.max(w*.59,h*.65));
 beam.addColorStop(0,'rgba(198,176,125,.07)');beam.addColorStop(.46,'rgba(2,5,4,.12)');beam.addColorStop(1,'rgba(1,3,2,.89)');
 ctx.fillStyle=beam;ctx.fillRect(0,0,w,h);
 ctx.fillStyle='rgba(0,0,0,.09)';for(let j=Math.floor(t/150)%3;j<h;j+=3)ctx.fillRect(0,j,w,1);
 if(state==='play')drawThreat(w,h,t);
}
function drawThreat(w,h,t){
 if(preferences.edgeNoise&&threat>.02){
  const grain=Math.floor(t/100);
  const count=Math.ceil(threat*90);
  for(let i=0;i<count;i++){
   const along=((i*83+grain*37)%997)/997;
   const inset=((i*31+grain*13)%101)/101*.08*threat;
   const side=i%4;
   ctx.fillStyle=i%3?'rgba(216,229,209,.25)':'rgba(148,49,38,.48)';
   ctx.fillRect(side===0?w*inset:side===1?w*(1-inset)-2:w*along,
    side===2?h*inset:side===3?h*(1-inset)-2:h*along,2+i%9,1+i%3);
  }
 }
 if(preferences.footDirection&&watcher&&stepPulse>0){
  const direction=Math.atan2(watcher.y-y,watcher.x-x)-angle-Math.PI/2;
  ctx.beginPath();
  ctx.ellipse(w/2,h/2,w*.42,h*.39,0,direction-.095,direction+.095);
  ctx.lineWidth=Math.max(2,Math.min(w,h)*.009);
  ctx.strokeStyle=`rgba(255,214,151,${stepPulse/.42})`;ctx.stroke();
 }
}
function screen(next){
 if(next==='pause')checkpoint();
 state=next;touchRun=false;keys.clear();fingers.clear();look=null;
 const play=state==='play';document.body.classList.toggle('menu',!play);
 if(!play&&next!=='pause')mapHeld=false;
 updateInventory();
 if(play)mazeAudio.start();else mazeAudio.stop();
 if(next==='capture')mazeAudio.scream(preferences.captureSound);
 document.body.classList.toggle('capturing',next==='capture');
 el('panel').hidden=play||next==='capture';el('pause').hidden=!play;el('pad').hidden=!play||!touch;
 el('hint').textContent=touch?(play?'滑动转向　':'方向键移动 · 滑动转向'):'WASD 移动 · Shift 跑步 · ← → 转向';
 el('options').hidden=!['pause','home'].includes(next);
 el('options').open=false;
 el('goal').hidden=!play;el('energy').hidden=!play;
 el('openRoom').hidden=!play||!nearbyDoor();
 el('parts').hidden=next!=='assemble';
 el('go').hidden=next==='assemble'||next==='select';
 el('stageList').hidden=next!=='select';el('selectStage').hidden=next!=='home';
 el('home').hidden=!['select','pause','between','won','caught'].includes(next);
 el('storageNote').hidden=play;el('retry').hidden=next!=='home'||writable||loading;
 if(next==='assemble')assembly();
 updateCoopUI();
 if(next==='caught'){
  el('title').textContent='它找到你了';
  el('message').textContent='你退回了入口，收集的钥匙仍在。转过拐角甩开它，放慢脚步以免再次暴露。';
  el('go').textContent='从入口继续　→';
 }
 if(next==='between'){
  el('title').textContent='找到出口';
  el('message').textContent=levels[stage].name+'已通过。下一关 · '+levels[stage+1].name;
  el('go').textContent='前往下一关　→';
 }else if(next==='pause'||next==='won'){
  el('title').textContent=next==='won'?'逃出生天':'已暂停';
  el('message').textContent=next==='won'?'五道应急门都已通过。总用时 '+el('clock').textContent:'手电仍然亮着。';
  el('go').textContent=next==='won'?'返回主界面　→':'继续探索　→';
 }
}
let look=null;
el('go').onclick=()=>{
 if(state==='home')launch(archive.current);
 else if(state==='between')launch(stage+1);
 else if(state==='won')home();
 else screen('play');
};
el('pause').onclick=()=>screen('pause');
el('openRoom').onclick=openRoom;
onkeydown=e=>{
 const k=e.key.toLowerCase();
 if(e.target?.matches?.('input,textarea'))return;
 if(state!=='play')return;
 if(/^[1-4]$/.test(k)){e.preventDefault();if(!e.repeat)selectItem(Number(k));return}
 if(k==='e'&&!e.repeat)openRoom();
 if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown','shift','escape'].includes(k)){e.preventDefault();if(k==='escape')screen('pause');else keys.add(k)}
};
onkeyup=e=>keys.delete(e.key.toLowerCase());
onblur=()=>{if(state==='play')screen('pause')};
el('run').onclick=()=>{if(state==='play'&&!exhausted)touchRun=!touchRun};
for(const b of el('pad').querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,b.dataset.key)};
 b.onlostpointercapture=e=>fingers.delete(e.pointerId);
}
canvas.onpointerdown=e=>{if(state==='play'&&!look){look={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId)}};
canvas.onpointermove=e=>{if(look?.id===e.pointerId){
 if(performance.now()>=frozenUntil||!coopRoom||coopRoom.state?.freeze?.owner===coopRoom.selfId)
  angle+=(e.clientX-look.x)*.006*preferences.sensitivity;
 look.x=e.clientX;
}};
canvas.onlostpointercapture=()=>look=null;
const inventory=document.createElement('div');
inventory.id='inventory';inventory.hidden=true;inventory.setAttribute('role','group');inventory.setAttribute('aria-label','道具栏');
const slots=Array.from({length:4},(_,index)=>{
 const button=document.createElement('button');
 const slot=index+1;
 button.type='button';button.textContent=index?String(slot):'1 · 地图';
 button.setAttribute('aria-label',index?'空道具栏 '+slot:'电子地图，快捷键 1');
 button.disabled=index!==0;
 button.onclick=()=>selectItem(slot);
 inventory.append(button);
 return button;
});
document.body.append(inventory);
function selectItem(slot){
 if(state!=='play')return;
 if(slot===2||slot===3){useTimeItem(slot-2);return}
 const wasHeld=mapHeld;
 mapHeld=slot===1&&mapCharge>0&&!mapHeld;
 if(wasHeld&&!mapHeld)checkpoint();
 updateInventory();
}
function updateInventory(){
 inventory.hidden=state!=='play';
 timeItems.forEach((held,i)=>{slots[i+1].disabled=!held;slots[i+1].textContent=String(i+2);slots[i+1].style.backgroundImage=held?'url('+timeArt[i].src+')':'';slots[i+1].style.backgroundSize='contain';slots[i+1].style.backgroundRepeat='no-repeat';slots[i+1].style.backgroundPosition='center';slots[i+1].title=held?timeNames[i]:'';slots[i+1].setAttribute('aria-label',held?timeNames[i]+'，快捷键 '+(i+2):'空道具栏 '+(i+2))});
 slots[0].setAttribute('aria-pressed',String(mapHeld));
 slots[0].disabled=mapCharge<=0;
 slots[0].textContent=mapCharge===null?'1':mapCharge===0?'1 · 地图无电':'1 · 地图';
 slots[0].setAttribute('aria-label',mapCharge===null?'空道具栏 1':slots[0].textContent);
}
function createRadar(admin){
 const panel=document.createElement(admin?'details':'div');
 panel.id=admin?'ward-radar':'electronic-map';
 if(admin)panel.open=true;
 panel.hidden=true;
 if(admin)panel.style.cssText='position:fixed;top:calc(5vh + 46px);right:5vw;width:min(32vw,36vh,210px);z-index:3;background:#101810ed;color:#ebefda;border:1px solid #626e5e;border-radius:6px;padding:4px;font:12px system-ui';
 panel.innerHTML='<summary style="cursor:pointer">小地图</summary><svg role="img" aria-label="迷宫地图，青色箭头是自己，红色圆环是守望者" style="display:block;width:100%;height:auto;background:#19211e" xmlns="http://www.w3.org/2000/svg"><path fill="#92a197"/><path fill="#3267ec" stroke="#d7edff" stroke-width=".3"/><path fill="#66ff94" stroke="#173a20" stroke-width=".3"/><path fill="#ffd059" stroke="#62490c" stroke-width=".35"/><circle r="1.2" stroke="#ff766e" stroke-width=".65" fill="#3b1719"/><path d="M1.65 0 -1.05 -1.05 -.65 0 -1.05 1.05Z" fill="#64ffeb" stroke="#10322e" stroke-width=".25"/></svg><span style="color:#64ffeb">➤ 自己</span>　<span style="color:#ff766e">○ 守望者</span><br>蓝方块 入口 · 绿三角 出口 · 金菱形 钥匙';
 document.body.append(panel);
 const svg=panel.querySelector('svg');
 const [floor,entrance,exit,loot,enemy,player]=svg.children;
 let battery;
 if(!admin){
  loot.remove();enemy.remove();
  for(const span of panel.querySelectorAll('span,br'))span.remove();
  panel.lastChild.remove();
  panel.querySelector('summary').remove();
  svg.setAttribute('aria-label','迷宫地图，青色箭头是自己');
  battery=document.createElement('meter');battery.min=0;battery.max=mapCapacity;
  battery.setAttribute('aria-label','电子地图剩余电量');
  panel.prepend(battery);
 }
 let terrain;
 return ()=>{
  panel.hidden=state!=='play'||(!admin&&(!mapHeld||mapCharge<=0));
  if(panel.hidden || (admin&&!panel.open))return;
  if(terrain!==map){
   terrain=map;
   svg.setAttribute('viewBox',`0 0 ${map[0].length} ${map.length}`);
   const cells=[];
   map.forEach((row,j)=>row.forEach((tile,i)=>{
    if(tile!=='#')cells.push(`M${i} ${j}h1v1h-1z`);
   }));
   floor.setAttribute('d',cells.join(''));
   entrance.setAttribute('d','M2 2h3v3H2z');
   const row=map.findIndex(line=>line.includes('E'));
   const col=map[row].indexOf('E');
   exit.setAttribute('d',`M${col+.5} ${row-1.2}l1.8 3h-3.6z`);
  }
  if(admin){
   const markers=pieces.filter(p=>!p.taken).map(p=>`M${p.col+.5} ${p.row-1}l1.5 1.5-1.5 1.5-1.5-1.5z`).join('');
   if(loot.getAttribute('d')!==markers)loot.setAttribute('d',markers);
   enemy.style.display=watcher?'':'none';
   if(watcher){
    enemy.setAttribute('cx',watcher.x);
    enemy.setAttribute('cy',watcher.y);
   }
  }else{
   battery.value=mapCharge;
  }
  player.setAttribute('transform',`translate(${x} ${y}) rotate(${angle*180/Math.PI})`);
 };
}
const updateRadar=window.personalGame ? createRadar(true) : null;
const updateElectronicMap=createRadar(false);
function updateThreat(dt,running,watcherDistance){
 const proximity=watcher?Math.max(0,1-Math.hypot(watcher.x-x,watcher.y-y)/13):0;
 const blend=1-Math.exp(-dt*4);
 threat+=(proximity-threat)*blend;
 heartPressure+=(Math.min(1,proximity+(running ? .46 : 0))-heartPressure)*blend;
 stepPulse=proximity>0?Math.max(0,stepPulse-dt):0;
 if(proximity>0){
  watcherStride+=watcherDistance;
  if(watcherStride>=.82){watcherStride%=.82;stepPulse=.42}
 }else watcherStride=0;
}
function frame(t){
 const dt=Math.min(.05,(t-last)/1000);last=t;
 const width=Math.min(720,innerWidth),height=Math.max(1,Math.round(width*innerHeight/innerWidth));
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 if(state==='play' && !window.personalGame?.paused){
  const frozen=t<frozenUntil;
  const canMove=!frozen||!coopRoom||coopRoom.state?.freeze?.owner===coopRoom.selfId;
  if(!frozen){if(!coopRoom)recordTime();animateDoors(dt);elapsed+=dt;}
  const pressed=k=>Number(canMove&&(keys.has(k)||[...fingers.values()].includes(k)));
  angle+=(pressed('arrowright')-pressed('arrowleft'))*dt*2*preferences.sensitivity;
  const f=Math.max(pressed('w'),pressed('arrowup'))-Math.max(pressed('s'),pressed('arrowdown')),s=pressed('d')-pressed('a');
  const sprinting=!exhausted&&(keys.has('shift')||touchRun);
  const step=dt*(sprinting?runSpeed:2.3)*(window.hubPersonal?.stride ?? 100)/100/Math.max(1,Math.hypot(f,s));
  const vx=step*(f*Math.cos(angle)-s*Math.sin(angle)),vy=step*(f*Math.sin(angle)+s*Math.cos(angle));

  const fromX=x,fromY=y;
  const steps=Math.max(1,Math.ceil(Math.hypot(vx,vy)/.10));
  for(let i=0;i<steps;i++){
   if(canStand(x+vx/steps,y))x+=vx/steps;
   if(canStand(x,y+vy/steps))y+=vy/steps;
  }
  const distance=Math.hypot(x-fromX,y-fromY);
  if(canMove)updateStamina(distance,sprinting,dt);
  if(mapHeld&&!frozen){
   mapCharge=Math.max(0,mapCharge-dt);
   if(!mapCharge){mapHeld=false;updateInventory();checkpoint()}
  }
  el('clock').textContent=[Math.floor(elapsed/60),Math.floor(elapsed)%60].map(n=>String(n).padStart(2,'0')).join(':');
  if(!frozen){
   const index=timeDrops.findIndex(p=>p.col===Math.floor(x)&&p.row===Math.floor(y));
   if(index>=0&&!coopRoom){timeItems[timeDrops.splice(index,1)[0].item]=true;updateInventory();checkpoint()}
   updateMapPickup();updatePuzzle();
  }
  if(state==='play'){
   const running=sprinting&&distance>0;
   coopRunning=running;
   const before=watcher&&[watcher.x,watcher.y];
   if(!frozen){if(!coopRoom||coopRoom.host)moveWatcher(dt,running);else followCoopWatcher(dt);}
   if(state==='play'){
    updateThreat(dt,running,before&&watcher?Math.hypot(watcher.x-before[0],watcher.y-before[1]):0);
    mazeAudio.update(distance,preferences.panting?Math.max(threat,exhausted?1:0):0,heartPressure,preferences.heartbeat);
   }
  }
  if(state==='play'&&elapsed>=nextCheckpoint)checkpoint();
 }
 if(state==='capture')drawCapture(t);else render(t);
 if(state==='play'&&timeFlash&&t-timeFlash.start<1400){
  const size=Math.min(canvas.width,canvas.height)*.45;
  ctx.save();ctx.globalAlpha=Math.min(1,(1400-t+timeFlash.start)/1000);
  const art=timeArt[timeFlash.item];
  const image=art.complete&&art.naturalWidth?art:timeIcons[timeFlash.item];
  const scale=size/Math.max(image.width,image.height);
  const width=image.width*scale,height=image.height*scale;
  ctx.drawImage(image,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
  ctx.restore();
 }
 updateElectronicMap();updateRadar?.();requestAnimationFrame(frame);
}

