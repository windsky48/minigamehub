const all=[
{c:'图形观察',q:'同心圆最中间是什么颜色？',type:'shape',o:['金黄色','紫色','橙褐色','白色'],a:0,e:'从外向内看，紫色圆环围住的是金黄色圆心。'},
{c:'大小比较',q:'左右两个圆，哪个更大？',type:'zoom',o:['左边更大','右边更大','它们一样大','无法判断'],a:2,e:'两个圆的直径相同。'},
{c:'颜色比较',q:'背景左右两半的颜色有什么区别？',type:'color',o:['左边更亮','右边更亮','颜色完全相同','一边是蓝色'],a:2,e:'左右两半使用同一种淡紫色。'},
{c:'图形观察',q:'斜纹中央藏着哪个标点？',type:'eye',o:['！','？','：','；'],a:1,e:'弯钩下方有一个点，组合起来是问号。'},
{c:'文字陷阱',q:'忽略字义，图中文字用的是什么颜色？',type:'word',label:'蓝',o:['红色','蓝色','紫色','黑色'],a:0,e:'字的颜色是红色，字义会干扰我们识别真实颜色。'},
{c:'图形观察',q:'金黄色圆心外紧挨着的是哪种颜色？',type:'shape',o:['蓝色','白色','紫色','绿色'],a:2,e:'紫色圆环位于金黄色圆心和橙褐色外圈之间。'},
{c:'空间观察',q:'两个圆心的连线指向哪个方向？',type:'zoom',o:['竖直','水平','左上到右下','左下到右上'],a:1,e:'两个圆心位于同一高度，连线是水平的。'},
{c:'文字陷阱',q:'下面哪一个词出现了两次？',type:'word',label:'月亮 太阳 星星 月亮',o:['太阳','星星','月亮','都没有'],a:2,e:'重复的词就在句尾，快速扫读时很容易漏掉它。'}];
let qs=[],i=0,score=0,time=15,tick;const $=id=>document.getElementById(id);const quizSnapshot=()=>({order:qs.map(q=>all.indexOf(q)),i:Math.min(qs.length,i+Number(!$('reveal').hidden)),score,time:$('reveal').hidden?time:null});
function recordQuiz(){window.gameCheckpoint.write('quiz.run',quizSnapshot())}
function start(){qs=[...all].sort(()=>Math.random()-.5);i=score=0;$('result').hidden=true;$('game').hidden=false;show()}function show(remaining){clearInterval(tick);time=remaining ?? window.hubPersonal?.seconds ?? 15;const x=qs[i];$('qnum').textContent=`${i+1} / ${qs.length}`;$('bar').style.width=`${(i+1)/qs.length*100}%`;$('score').textContent=`${score} 分`;$('timer').textContent=time;$('category').textContent=x.c;$('question').textContent=x.q;const ill=$('illusion');ill.className=`illusion ${x.type}`;ill.innerHTML=x.type==='zoom'?'<i></i><i></i>':'';if(x.label)ill.textContent=x.label;const box=$('options');box.innerHTML='';x.o.forEach((v,n)=>{const b=document.createElement('button');b.textContent=v;b.onclick=()=>answer(n);box.appendChild(b)});$('reveal').hidden=true;recordQuiz();tick=setInterval(()=>{if(window.personalGame?.paused)return;time--;if(time%5===0)recordQuiz();$('timer').textContent=time;if(time<=0)answer(-1)},1000)}function answer(n){clearInterval(tick);const x=qs[i],bs=[...$('options').children];bs.forEach((b,k)=>{b.disabled=true;if(k===x.a)b.classList.add('correct');if(k===n&&n!==x.a)b.classList.add('wrong')});if(n===x.a)score++;$('score').textContent=`${score} 分`;$('reveal').hidden=false;$('reveal').innerHTML=`<b>${n===x.a?'答对了！':'答案是：'+x.o[x.a]}</b><br>${x.e}`;recordQuiz();setTimeout(()=>{if(i<qs.length-1){i++;show()}else{i=qs.length;finish()}},window.hubPersonal?.reveal ?? 1800)}function finish(){$('game').hidden=true;$('result').hidden=false;$('resultScore').textContent=`${score} / ${qs.length}`;$('resultText').textContent=score>=7?'你几乎不会被错觉骗到！':score>=4?'观察得很仔细，再挑战一次吧。':'眼睛会骗人，但多看一秒就能发现真相。'}$('again').onclick=start;
const savedQuiz=window.gameCheckpoint.read('quiz.run');
if(savedQuiz?.order?.length===all.length){
 qs=savedQuiz.order.map(n=>all[n]);i=savedQuiz.i;score=savedQuiz.score;
 if(i===qs.length)finish();else{$('result').hidden=true;$('game').hidden=false;show(savedQuiz.time || undefined)}
}else start();
window.personalGame?.attach({
 saveHint:'保存题目顺序、当前题目、分数和剩余时间。',
 current:()=>({}),apply(key,value){if(key==='seconds'){time=value;$('timer').textContent=value}},
 snapshot:quizSnapshot
});

window.registerBenefit?.('optical-illusion',15,()=>!$('game').hidden && $('reveal').hidden,amount=>{
 time+=amount;recordQuiz();$('timer').textContent=time;
});
