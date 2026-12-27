let audio,music
let sound=true
function tone(freq,duration=.12,volume=.04){
 if(!audio||!sound)return
 const source=audio.createOscillator(),gain=audio.createGain()
 source.frequency.value=freq
 gain.gain.value=volume
 gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+duration)
 source.connect(gain).connect(audio.destination)
 source.start()
 source.stop(audio.currentTime+duration)
}
document.addEventListener('click',e=>{
 if(!window.AudioContext)return
 audio??=new AudioContext()
 if(e.target.closest('button'))tone(660)
})
function toggleMusic(btn){
 if(music){clearInterval(music);music=null}
 else{
   let step=0
   music=setInterval(()=>{
     const f=[196,294,392,440,330,294,247,294,165,247,330,392,294,220,247,330][step++%16]
     tone(f,1.7,.035)
     if(step%4===1)tone(f/2,2.4,.025)
   },480)
 }
 btn.textContent=music?'音乐 开':'音乐 关'
}
function flash(t,damage){
 if(!t.visible)return
 tone(110,.32,.14)
 const [x,y]=center(t)
 const spark=document.createElement('strong')
 spark.textContent='✦ −'+damage
 spark.style.cssText='position:absolute;color:#ff5947;text-shadow:0 1px 3px white;font-size:24px;pointer-events:none;left:'+x/canvas.width*canvas.clientWidth+'px;top:'+y/canvas.height*canvas.clientHeight+'px'
 map.append(spark)
 spark.animate([{transform:'scale(.6)'},{transform:'translateY(-22px) scale(1.5)'},{transform:'translateY(-60px)',opacity:0}],650).finished.then(()=>spark.remove())
}
function zoom(factor,x=map.clientWidth/2,y=map.clientHeight/2){
 const width=canvas.clientWidth
 canvas.style.width=Math.min(canvas.width,Math.max(map.clientWidth,width*factor))+'px'
 const ratio=canvas.clientWidth/width
 map.scrollLeft=(map.scrollLeft+x)*ratio-x
 map.scrollTop=(map.scrollTop+y)*ratio-y
}
canvas.onwheel=e=>{
 e.preventDefault()
 const rect=map.getBoundingClientRect()
 zoom(e.deltaY<0?1.14:1/1.14,e.clientX-rect.left,e.clientY-rect.top)
}
let pinch
function span(e){
 const [a,b]=e.touches
 return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
}
canvas.addEventListener('touchstart',e=>{
 if(e.touches.length===2){drag=null;pinch=span(e)}
})
canvas.addEventListener('touchmove',e=>{
 if(e.touches.length===2&&pinch){
   zoom(span(e)/pinch)
   pinch=span(e)
 }
})
function constellation(name){
 const nodes=Object.keys(tech)
 const children=p=>nodes.filter(n=>tech[n][0]===p)
 const positions=new Map()
 const roots=children('')
 roots.forEach((root,i)=>{
   const angle=Math.PI*(i*2/roots.length-.5)
   const place=(n,a,r)=>positions.set(n,[350+r*Math.cos(a),350+r*Math.sin(a)])
   place(root,angle,112)
   const branch=children(root)
   branch.forEach((n,j)=>{
     const a=angle+(j-(branch.length-1)/2)*.53
     place(n,a,209)
     children(n).forEach(child=>place(child,a,306))
   })
 })
 const chart=document.createElement('div')
 chart.style.cssText='position:relative;width:700px;height:700px;background:radial-gradient(circle,#205e75,transparent 72%)'
 for(const [n,[x,y]] of positions){
   const [px,py]=positions.get(tech[n][0])||[350,350]
   const line=document.createElement('i')
   line.style.cssText='position:absolute;height:3px;transform-origin:left;background:'+(has(n)?'#ffd77c':'#578498')+';left:'+px+'px;top:'+py+'px;width:'+Math.hypot(x-px,y-py)+'px;transform:rotate('+Math.atan2(y-py,x-px)+'rad)'
   chart.append(line)
   const btn=document.createElement('button')
   btn.style.cssText='position:absolute;z-index:1;width:78px;height:64px;padding:2px;margin:0;border-radius:45%;font-size:13px;left:'+(x-39)+'px;top:'+(y-32)+'px;background:'+(has(n)?'#087b73':has(tech[n][0])?'#1678ad':'#304458')+(name===n?';outline:3px solid #ffda86':'')
   btn.textContent=n+(has(n)?' ✓':' '+price(n))
   btn.onclick=()=>tree(n)
   chart.append(btn)
 }
 const box=$('chart')
 box.append(chart)
 box.scrollLeft=chartX??(700-box.clientWidth)/2
 box.scrollTop=chartY??(700-box.clientHeight)/2
}
let chartX,chartY
// Silhouettes and equipment are drawn in local map coordinates.
function miniature(type,c){
 const ink='#183950',gold='#ffdc82',white='#fff8e3'
 const poly=(p,color=c)=>shape(color,p,ink,3)
 const rod=(x,y,u,v,color=gold,w=5)=>{
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v)
   ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()
 }
 oval(0,21,34,8,'#14384a60')
 if(type==='龙蛋'){
   oval(0,1,20,26,ink);oval(0,1,17,23,c);oval(6,-7,6,8,white)
   return
 }
 if(type==='火龙'||type==='幼龙'){
   if(type==='幼龙')ctx.scale(.72,.72)
   poly([[-45,20],[-11,6],[-32,-27],[0,-9],[22,-26],[12,3],[28,-12],[43,1],[18,6],[6,21]])
   poly([[-12,5],[-22,-14],[6,3]],gold)
   if(type==='火龙')poly([[40,1],[54,-10],[49,2],[57,8]],'#ff783c')
   return
 }
 if(type==='巨鲸'){
   poly([[-23,4],[-46,-16],[-46,18]])
   oval(6,0,34,21,c);oval(11,9,25,10,white);oval(25,-4,4,4,ink)
   rod(0,-20,-7,-32,white)
   return
 }
 if(['帆船','战舰','战斗雪橇'].includes(type)){
   poly([[-42,6],[42,6],[26,23],[-27,23]])
   if(type==='帆船')poly([[-22,2],[0,-31],[26,2]],white)
   else if(type==='战舰'){
     poly([[-24,6],[-18,-14],[13,-14],[23,6]],ink)
     for(const y of [-13,-3])rod(6,y,42,y-6,white,6)
   }else{
     rod(-42,25,42,25,ink);rod(41,25,49,10,ink)
     poly([[-30,5],[-32,-21],[8,5]],gold)
   }
   return
 }
 if(type==='冰堡'){
   for(const x of [-22,0,22])poly([[x-11,21],[x-10,-11],[x,x?-23:-33],[x+11,-11],[x+11,21]],x?c:white)
   return
 }
 if(type==='投石车'){
   rod(-31,9,30,9);rod(-24,6,23,-24)
   oval(24,-21,10,10,c)
   for(const x of [-21,21])oval(x,15,10,10,ink)
   return
 }
 if(['骑手','骑士','两栖骑手','独角兽'].includes(type)){
   poly([[-36,4],[5,0],[19,-19],[38,-4],[20,1],[15,22],[6,10],[-14,10],[-24,23]],type==='独角兽'?white:c)
   if(type==='独角兽'){poly([[22,-12],[36,-32],[28,-10]],gold);return}
   if(type==='两栖骑手')poly([[-17,7],[-43,-9],[-43,21]],'#58daca')
   if(type==='骑士')rod(-15,8,46,-25)
   ctx.translate(-8,-9);ctx.scale(.7,.7)
 }
 poly([[-22,20],[-11,-7],[11,-7],[22,20]])
 oval(0,-9,15,15,ink);oval(0,-9,12,12,white)
 poly([[-17,-10],[-9,-23],[4,-29],[17,-10]],type==='心灵师'?gold:c)
 if(type==='守卫')poly([[0,0],[28,-5],[26,16],[13,28],[0,15]],gold)
 if(type==='剑士')poly([[13,12],[30,-24],[39,-29],[36,-16],[19,15]],white)
 if(type.endsWith('弓手')){
   const bow=type==='冰弓手'?'#95faff':gold
   rod(18,-20,33,0,bow);rod(33,0,18,20,bow);rod(18,-20,18,20,white,2);rod(8,0,45,0,bow,3)
 }
 if(type==='心灵师'){rod(23,-12,23,23);oval(23,-18,9,9,'#cb91ff')}
 if(type==='三叉戟兵'){
   rod(26,-7,26,23)
   for(const x of [15,26,37])rod(26,-5,x,-27)
 }
}
