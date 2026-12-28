const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const ellipse = (x,y,rx,ry,fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const tuning = window.hubPersonal;
const fur = '#efb97e', ink = '#594339';
const hats = [
  ['', '自然耳尖'],
  [ellipse(102,54,42,13,'#be625d') + path('M78 54 Q80 26 108 30 Q126 32 133 51Z','#d77970') + path('M102 32 l5 -9 5 3 -4 8Z',ink),'莓果贝雷'],
  [ellipse(100,56,48,8,'#e4ba6c') + path('M70 54 L78 32 Q97 24 121 33 L130 54Z','#f2d690') + path('M73 46 Q100 51 126 45 L130 53 Q102 60 70 54Z','#759283'),'麦田草帽'],
  [path('M65 58 Q42 28 58 29 L78 40 Q103 19 98 42 L83 57Z','#bd789a')+ellipse(77,44,6,6,'#f6cad4'),'丝绒蝴蝶结']
];
const shirts = [
  ['#88a99a','薄荷针织'],['#cc8991','草莓背带'],['#829db5','海风水手'],['#daac64','蜂蜜斗篷']
].map(([color,name],i)=>[path(i===3?'M70 136 Q100 150 130 136 L160 200 Q100 222 40 200Z':'M72 136 Q100 147 128 136 L151 156 L139 174 L131 167 L135 201 Q100 212 65 201 L69 167 L61 174 L49 156Z',color)+[
  path('M78 144 Q100 166 122 144','none')+path('M72 191 Q100 198 128 191','none'),
  path('M76 143 l6 22 h36 l6 -22 M82 165 v20 q18 12 36 0 v-20','#f2b7ad'),
  path('M73 140 L100 168 L127 140 L117 142 L100 155 L82 142Z','#faf2da'),
  ellipse(100,151,5,5,'#fff1cd')
][i],name]);
const extras = [['','轻装出门'],[path('M65 142 Q95 167 134 188','none')+ellipse(129,187,18,15,'#a3684c'),'栗色挎包'],[path('M76 139 Q100 148 124 139 L119 150 L108 152 L121 174 L110 178 L96 153 L80 150Z','#c16b51'),'橘红围巾'],[path('M78 141 Q101 175 122 141','none')+path('M101 155 l4 6 7 1 -5 5 1 7 -7 -4 -6 4 1 -7 -5 -5 7 -1Z','#e4b850'),'星星吊坠']];
const palettes = [
  ['原生橘', '#c48c57', ''],
  ['奶油白', '#e3d7bd', 'grayscale(1) sepia(.25) brightness(1.45) contrast(.78)'],
  ['银灰', '#9c9fa6', 'grayscale(1) brightness(1.08)'],
  ['可可棕', '#795640', 'sepia(.65) saturate(.9) brightness(.72)']
];
const colors = palettes.map(([name, color]) => [ellipse(50,30,24,20,color), name]);
const markings = [
  ['原生花纹', []],
  ['雀斑', [[486,453,9,6],[508,462,7,5],[530,447,10,6],[808,467,9,6],[830,452,10,7],[851,463,7,5],[820,483,6,4]]],
  ['豹点', [[578,241,22,34],[637,221,17,27],[700,252,20,31],[471,467,20,14],[844,465,22,14],[1544,164,36,28],[1630,248,44,32],[1544,355,32,25],[855,859,20,16]]],
  ['奶牛斑', [[554,231,75,52],[856,479,66,41],[1553,214,105,80],[1610,423,72,53],[850,852,32,48]]]
];
const spots = markings.map(([name, dots]) => [
  dots.length ? dots.slice(0,3).map((dot,i)=>ellipse(25+i*23,25+i%2*12,Math.min(15,dot[2]/3),Math.min(12,dot[3]/3),'#795640')).join('') : '', name
]);
const groups=[hats,shirts,extras,colors,spots], labels=['头饰','服装','配件','毛色','斑点'];
const crop=['35 16 125 55','40 131 120 82','56 132 104 75','0 0 100 60','0 0 100 60'];
function photoLayers(color, pattern) {
  const photo = '<image href="orange-tabby.jpg" width="1706" height="1280"/>';
  if (!color && !pattern) return photo;
  const outline = 'M349 0 Q422 34 504 141 Q618 109 771 142 Q855 65 964 48 Q987 59 960 130 Q1150 18 1580 20 L1706 0 V285 Q1686 440 1572 645 L1506 783 Q1494 838 1407 817 Q1342 811 1357 752 L1401 665 Q1353 647 1297 681 Q1131 747 997 760 L921 933 Q907 991 830 978 Q772 975 775 930 L796 851 Q727 861 751 804 L800 746 Q721 739 655 632 Q568 600 501 560 Q416 509 419 408 Q410 319 446 241 Q378 158 349 0Z';
  const mask = `<defs><filter id="soft"><feGaussianBlur stdDeviation="5"/></filter><mask id="fur-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1706" height="1280"><g filter="url(#soft)" stroke="none">${path(outline,'white')}${ellipse(551,392,48,38,'black')}${ellipse(766,396,47,38,'black')}${ellipse(652,584,26,22,'black')}</g></mask></defs>`;
  const tint = color ? `<g style="filter:${palettes[color][2]}">${photo}</g>` : '';
  const dots = markings[pattern][1].map(([x,y,rx,ry])=>ellipse(x,y,rx*(tuning?.spotScale ?? 100)/100,ry*(tuning?.spotScale ?? 100)/100,'#573e32')).join('');
  return `${photo}${mask}<g mask="url(#fur-mask)">${tint}<g opacity="${(tuning?.spotOpacity ?? 60)/100}" stroke="none" filter="url(#soft)" style="mix-blend-mode:multiply">${dots}</g></g>`;
}

function svg(content,box){return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" fill="none" stroke="${ink}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`;}
const shirtColors = ['#88a99a','#cc8991','#829db5','#daac64'];
function portrait(look) {
  const [hat, shirt, accessory] = look;
  // The neckline follows the cheek and chin in the original 1706 × 1280 photograph.
  const coat = 'M972 122 Q1160 23 1340 27 Q1515 190 1508 470 Q1495 576 1432 634 Q1237 695 1050 729 Q1030 673 964 673 Q878 672 850 748 Q755 747 690 663 L660 626 Q819 651 907 489 Q1000 326 972 122Z';
  const detail = [
    '<path d="M1010 125 Q1171 63 1317 59 M1007 142 Q1171 80 1320 77 M1070 692 Q1258 642 1422 597" fill="none" stroke="#d2e1cf" stroke-width="11" stroke-dasharray="6 8"/>',
    '<path d="M1076 123 L1110 349 M1330 72 L1362 303 M1108 351 Q1231 350 1364 302 L1373 418 Q1264 543 1130 480Z" fill="#f2b7ad" stroke="#965b61" stroke-width="17"/>',
    '<path d="M982 125 Q1090 77 1165 64 L1138 348 L982 426 Q1006 279 982 125Z" fill="#fff5df"/><path d="M1010 143 L1115 113 L1102 315 L1008 366" fill="none" stroke="#607e96" stroke-width="12"/>',
    '<path d="M973 130 Q1122 52 1328 39 Q1219 239 985 317Z" fill="#f2d696"/><circle cx="1010" cy="291" r="19" fill="#ab7848"/>'
  ][shirt];
  const accessories = [
    '',
    '<path d="M996 119 Q1111 392 1330 495" fill="none" stroke="#835839" stroke-width="22"/><rect x="1220" y="422" width="201" height="148" rx="36" transform="rotate(-9 1320 496)" fill="#ab7953"/><path d="M1232 463 Q1327 535 1411 441" fill="none"/>',
    '<path d="M674 620 Q848 663 947 390 L971 410 Q935 556 856 618 L953 674 L911 722 L812 646 Q728 669 674 620Z" fill="#be634e"/>',
    '<path d="M684 624 Q849 721 942 426" fill="none" stroke="#d8bb76" stroke-width="11"/><path d="m806 625 12 22 26 1 -17 20 6 25 -25 -11 -22 13 3 -26 -20 -16 26 -5Z" fill="#edd18b"/>'
  ][accessory];
  return svg(`${photoLayers(look[3],look[4])}<g stroke="#735949" stroke-width="4" stroke-linejoin="round">${path(coat,shirtColors[shirt])}${detail}${accessories}</g><g transform="translate(68 -175) scale(6.1)" stroke-width="1.1"><g transform="translate(100 54) scale(${(tuning?.hatScale ?? 100)/100}) translate(-100 -54)">${hats[hat][0]}</g></g>`, '0 -85 1706 1365');
}

let look=[1,0,2,0,0], category=0;
try{const saved=JSON.parse(localStorage.getItem('cat-closet-look'));if(Array.isArray(saved)&&[3,5].includes(saved.length)&&saved.every((v,i)=>Number.isInteger(v)&&groups[i][v]))look=[...saved,...look.slice(saved.length)];}catch{}
if (window.personalGame?.progress) look = [...window.personalGame.progress.look];
const get=s=>document.querySelector(s);
function render(){get('#portrait').innerHTML=portrait(look);get('nav').innerHTML=labels.map((v,i)=>`<button aria-pressed="${category===i}">${v}</button>`).join('');get('#items').innerHTML=groups[category].map(([art,name],i)=>`<button aria-pressed="${look[category]===i}">${svg(art||path('M82 47 h36','none'),art?crop[category]:'50 20 100 54')}${name}</button>`).join('');}
get('nav').onclick=e=>{if(e.target.tagName==='BUTTON'){category=labels.indexOf(e.target.textContent);render();get('nav').children[category].focus();}};
get('#items').onclick=e=>{const button=e.target.closest('button');if(button){look[category]=Array.from(button.parentNode.children).indexOf(button);render();get('#items').children[look[category]].focus();get('small').textContent='';}};
get('#random').onclick=()=>{look=groups.map(g=>Math.floor(Math.random()*g.length));render();get('small').textContent='已换上随机搭配';};
get('#save').onclick=()=>{try{localStorage.setItem('cat-closet-look',JSON.stringify(look));get('small').textContent='已保存，下次回来会穿上这套。';}catch{get('small').textContent='浏览器暂时无法保存造型。';}};
render();
window.personalGame?.attach({
  saveHint:'保存整套搭配、头饰比例和斑点设置。斑点大小与浓度在选择斑点后可见。',
  current:()=>({}),
  apply:render,
  snapshot:()=>({look:[...look]})
});

const frameKey='cat-closet-gold-frame';
function goldFrame(){get('#portrait').style.boxShadow='inset 0 0 0 6px #e3b340';get('#portrait').style.border='5px double #bf901e'}
if(localStorage.getItem(frameKey))goldFrame();
window.registerBenefit?.('cat-closet',1,()=>!localStorage.getItem(frameKey) || '此浏览器已拥有金边相框',(_,id)=>{
 localStorage.setItem(frameKey,id);goldFrame();
},id=>localStorage.getItem(frameKey)===id);
