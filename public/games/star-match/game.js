const size = 8;
const shapes = ['★','◆','●','▲','♥','✚'];
const names = ['星星','菱形','圆形','三角','爱心','十字'];
const colors = ['#ffdb72','#87ccff','#8fe4c0','#c7a8ff','#ff99ad','#ffb47a'];
const board = document.querySelector('#board');
const statusLine = document.querySelector('#status');
const restart = document.querySelector('#restart');
const tiles = [];
let cells, moves, stars, selected, busy, gesture;
const randomPiece = () => Math.floor(Math.random() * shapes.length);
const row = i => Math.floor(i / size);
const adjacent = (a,b) => Math.abs(row(a)-row(b))+Math.abs(a%size-b%size) === 1;
function swap(a,b) { [cells[a],cells[b]] = [cells[b],cells[a]]; }
function matches() {
  const found = new Set();
  for (let i=0;i<64;i++) {
    for (const step of [1,size]) {
      const end=i+2*step;
      if (end>=64 || (step===1 && row(i)!==row(end))) continue;
      if (cells[i]===cells[i+step] && cells[i]===cells[end]) {
        found.add(i); found.add(i+step); found.add(end);
      }
    }
  }
  return found;
}
function playable() {
  for (let i=0;i<64;i++) {
    for (const j of [i+1,i+size]) {
      if (j>=64 || !adjacent(i,j)) continue;
      swap(i,j);
      const valid=matches().size>0;
      swap(i,j);
      if (valid) return true;
    }
  }
  return false;
}
function freshBoard() {
  do {
    cells=[];
    for (let i=0;i<64;i++) {
      let p;
      do { p=randomPiece(); }
      while ((i%size>=2 && cells[i-1]===p && cells[i-2]===p) ||
             (i>=16 && cells[i-8]===p && cells[i-16]===p));
      cells.push(p);
    }
  } while (!playable());
}
const goal=()=>window.hubPersonal?.target ?? 24;
const snapshot=()=>({cells:[...cells],moves,stars});
function checkpoint(){window.gameCheckpoint.write('match.run',snapshot())}
function draw() {
  document.querySelector('#target').textContent=goal();
  tiles.forEach((tile,i)=>{
    const p=cells[i];
    tile.textContent=shapes[p];
    tile.style.color=colors[p];
    tile.setAttribute('aria-label', (row(i)+1)+'行'+(i%size+1)+'列 '+names[p]);
    tile.setAttribute('aria-pressed',String(i===selected));
  });
  document.querySelector('#moves').textContent=moves;
  document.querySelector('#stars').textContent=Math.min(stars,goal());
}
function start() {
  freshBoard(); moves=window.hubPersonal?.moves ?? 20; stars=0; selected=null; busy=false; gesture=null;
  restart.disabled=false;
  statusLine.textContent='滑动或点选相邻棋子，连成三个即可消除。';
  draw();
}
function animate(i,frames,duration) {
  return tiles[i].animate(frames,{duration,easing:'ease-in-out'}).finished;
}
function slide(a,b) {
  const dx=tiles[b].offsetLeft-tiles[a].offsetLeft;
  const dy=tiles[b].offsetTop-tiles[a].offsetTop;
  return animate(a,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px)'}],140);
}
async function exchange(a,b) {
  if (busy || !adjacent(a,b)) return;
  busy=true; restart.disabled=true; selected=null; draw();
  const exchangeAnimation=()=>Promise.all([slide(a,b),slide(b,a)]);
  await exchangeAnimation(); swap(a,b); draw();
  let hit=matches();
  if (!hit.size) {
    await exchangeAnimation(); swap(a,b);
    statusLine.textContent='这步没有连成三个，步数已保留。';
  } else {
    moves--;
    let chain=0;
    while (hit.size) {
      chain++;
      await Promise.all([...hit].map(i=>animate(i,[{opacity:1},{opacity:0,transform:'scale(.35)'}],180)));
      for (const i of hit) if (cells[i]===0) stars++;
      const falls=[];
      for (let col=0;col<size;col++) {
        let dest=56+col;
        for (let i=dest;i>=0;i-=size) {
          if (hit.has(i)) continue;
          cells[dest]=cells[i];
          if (dest!==i) falls.push([dest,(dest-i)/size]);
          dest-=size;
        }
        const depth=row(dest)+1;
        for (;dest>=0;dest-=size) { cells[dest]=randomPiece(); falls.push([dest,depth]); }
      }
      draw();
      await Promise.all(falls.map(([i,d])=>animate(i,[{transform:'translateY(calc(-'+d*100+'% - '+d*2+'px))'},{transform:'none'}],220)));
      hit=matches();
    }
    statusLine.textContent=chain>1?'连续消除 '+chain+' 轮！':'已消除，继续收集星星。';
    if (stars>=goal()) statusLine.textContent='收集完成，通关！';
    else if (!moves) statusLine.textContent='步数用完了，点击重玩再试一次。';
    else if (!playable()) { freshBoard(); statusLine.textContent='没有可走的步，棋盘已重新排列。'; }
  }
  draw(); busy=stars>=goal() || !moves; restart.disabled=false;checkpoint();
}
function pick(i) {
  if (busy) return;
  if (selected!==null && adjacent(selected,i)) return exchange(selected,i);
  selected=selected===i ? null : i;
  draw();
}
for (let i=0;i<64;i++) {
  const tile=document.createElement('button');
  tile.className='tile'; tiles.push(tile); board.append(tile);
  tile.onclick=e=>{ if (e.detail===0) pick(i); };
  tile.onpointerdown=e=>{
    if (busy || gesture || e.button!==0) return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY};
    tile.setPointerCapture(e.pointerId);
  };
  tile.onpointerup=e=>{
    if (gesture?.id!==e.pointerId) return;
    const dx=e.clientX-gesture.x, dy=e.clientY-gesture.y;
    gesture=null;
    if (Math.max(Math.abs(dx),Math.abs(dy))<tile.clientWidth*.32) return pick(i);
    const j=i+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):size*Math.sign(dy));
    if (j>=0 && j<64 && adjacent(i,j)) exchange(i,j);
  };
  tile.onlostpointercapture=e=>{ if (gesture?.id===e.pointerId) gesture=null; };
}
restart.onclick=()=>{start();busy=!moves;checkpoint()};
const savedMatch=window.gameCheckpoint.read('match.run');
if(savedMatch && savedMatch.cells?.length===64){
  ({cells,moves,stars}=savedMatch);selected=gesture=null;busy=stars>=goal() || !moves;draw();
}else {start();busy=!moves}
window.personalGame?.attach({
  saveHint:'保存当前棋盘、步数、已收集星星与目标。',
  emptyHint:'请等连锁消除结束后保存。',
  current:()=>({moves}),
  apply(key,value){if(key==='moves')moves=value;busy=restart.disabled || stars>=goal() || !moves;draw()},
  snapshot:()=>restart.disabled?null:snapshot()
});

window.registerBenefit?.('star-match',5,()=>stars<goal() && (!busy || !moves) && !restart.disabled,amount=>{
 moves+=amount;busy=false;if(!playable())freshBoard();draw();checkpoint();
 statusLine.textContent='已增加 '+amount+' 步，可以继续消除。';
});
