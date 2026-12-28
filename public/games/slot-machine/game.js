'use strict';

const SYMBOLS = [
  { icon: 'cherry', name: '樱桃', prize: 5 },
  { icon: 'lemon', name: '柠檬', prize: 8 },
  { icon: 'bell', name: '铃铛', prize: 10 },
  { icon: 'star', name: '星星', prize: 15 },
  { icon: 'gem', name: '宝石', prize: 30 }
];
const START_BALANCE = window.hubPersonal?.balance ?? 100;
let BET = window.hubPersonal?.bet ?? 1;
const INITIAL_REELS = [0, 1, 2];
const balanceEl = document.querySelector('#balance');
const payoutEl = document.querySelector('#payout');
const statusEl = document.querySelector('#status');
const reelsEl = document.querySelector('#reels');
const spinButton = document.querySelector('#spin');
const restartButton = document.querySelector('#restart');
const lever = document.querySelector('#lever');
const reels = [...reelsEl.querySelectorAll('.reel')];
const tracks = reels.map(reel => reel.querySelector('.track'));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const savedSlot=window.gameCheckpoint.read('slot.run');
let state = savedSlot?'result':'idle';
let balance = savedSlot?.balance ?? START_BALANCE;
let landed = savedSlot?.landed ?? INITIAL_REELS.slice();
balanceEl.textContent = balance;
document.querySelector('#bet').textContent = BET;

// 抽奖与赔率只依赖三个编号，不读取转轮 DOM 或动画进度。
function drawOutcome(random = Math.random) {
  const drawSymbol = () => Math.floor(random() * SYMBOLS.length);
  const first = drawSymbol();
  const second = drawSymbol();
  // When the first two match, give the third a 68.75% chance to match automatically.
  const third = first === second && random() < 0.6875 ? first : drawSymbol();
  return [first, second, third];
}

function evaluate([a, b, c]) {
  if (a === b && b === c) return { prize: SYMBOLS[a].prize, matches: [0, 1, 2] };
  if (a === b) return { prize: 1, matches: [0, 1] };
  if (a === c) return { prize: 1, matches: [0, 2] };
  if (b === c) return { prize: 1, matches: [1, 2] };
  return { prize: 0, matches: [] };
}

function makeIcon(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', '#' + SYMBOLS[id].icon);
  svg.append(use);
  return svg;
}

function renderTrack(track, ids) {
  const nodes = ids.map(id => {
    const node = document.createElement('span');
    node.className = 'symbol';
    node.append(makeIcon(id));
    return node;
  });
  track.style.transform = '';
  track.replaceChildren(...nodes);
}

function updateReelLabel() {
  reelsEl.setAttribute('aria-label', '当前转轮：' + landed.map(id => SYMBOLS[id].name).join('、'));
}

function updateControls() {
  const ended = state === 'result' && balance < BET;
  spinButton.setAttribute('aria-disabled', String(state === 'spinning' || ended));
  spinButton.hidden = ended;
  lever.disabled = state === 'spinning' || ended;
  document.body.dataset.state = state;
  restartButton.hidden = !ended;
}

function animateReels(from, to, onComplete) {
  const quiet = reducedMotion.matches;
  const durations = quiet ? [130, 230, 330] : [900, 1200, 1500];
  const steps = quiet ? [1, 1, 1] : [13, 18, 23];
  const stopped = [false, false, false];
  const start = performance.now();

  // 轨道从上一轮结果起步，最后一格固定为已抽中的结果；中间符号仅用于展示。
  if (!quiet) tracks.forEach((track, i) => {
    const fillers = Array.from({ length: steps[i] - 1 }, (_, j) => (from[i] + j + 1) % SYMBOLS.length);
    renderTrack(track, [from[i], ...fillers, to[i]]);
  });

  function frame(now) {
    tracks.forEach((track, i) => {
      if (stopped[i]) return;
      const t = Math.min(1, Math.max(0, (now - start) / durations[i]));
      if (t === 1) {
        renderTrack(track, [to[i]]);
        stopped[i] = true;
      } else if (!quiet) {
        // 按轨道高度的百分比移动，容器尺寸在动画中变化也不会影响停位。
        const eased = 1 - Math.pow(1 - t, 2.6);
        track.style.transform = `translateY(${-100 * steps[i] * eased / (steps[i] + 1)}%)`;
      }
    });
    if (stopped.every(Boolean)) onComplete();
    else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function finishSpin(outcome, { prize, matches }) {
  // 必须先计入奖励，再判断游戏是否结束，避免最后一枚金币中奖时被误判。
  landed = outcome;
  balance += prize;
  state = 'result';
  balanceEl.textContent = balance;
  payoutEl.textContent = prize;
  updateReelLabel();
  matches.forEach(i => reels[i].classList.add('winner'));
  if (prize > 0) balanceEl.classList.add('bump');
  statusEl.textContent = balance < BET ? '游戏结束：金币已用完。'
    : prize === 0 ? '本次未中奖。'
    : `${matches.length === 3 ? '三连中奖' : '对子返奖'}！获得 ${prize} 金币。`;
  const moveFocus = balance < BET && document.activeElement === spinButton;
  updateControls();
  if (moveFocus) restartButton.focus();
}

function startSpin() {
  // 在扣费和安排动画前同步上锁，点击与键盘共用同一个入口。
  if (state === 'spinning' || balance < BET) return;
  state = 'spinning';
  balance -= BET;
  const outcome = drawOutcome();
  const reward = evaluate(outcome);
  window.gameCheckpoint.write('slot.run',{balance:balance+reward.prize,landed:outcome});
  balanceEl.textContent = balance;
  payoutEl.textContent = '0';
  balanceEl.classList.remove('bump');
  reels.forEach(reel => reel.classList.remove('winner'));
  reelsEl.setAttribute('aria-label', '三个转轮正在旋转');
  statusEl.textContent = '转轮旋转中…';
  updateControls();
  animateReels(landed, outcome, () => finishSpin(outcome, reward));
}

function restart() {
  if (state !== 'result' || balance >= BET) return;
  state = 'idle';
  balance = START_BALANCE;
  landed = INITIAL_REELS.slice();
  balanceEl.textContent = balance;
  payoutEl.textContent = '0';
  balanceEl.classList.remove('bump');
  reels.forEach((reel, i) => {
    reel.classList.remove('winner');
    renderTrack(tracks[i], [landed[i]]);
  });
  statusEl.textContent = '点击旋转，或按空格键';
  updateReelLabel();
  updateControls();
  spinButton.focus();
  window.gameCheckpoint.write('slot.run',{balance,landed});
}

// 奖表和转轮复用同一份图案、名称及奖励数据。
const paytable = document.querySelector('.paytable ul');
SYMBOLS.forEach(({ name, prize }, id) => {
  const item = document.createElement('li');
  item.setAttribute('aria-label', name + '三连加' + prize);
  item.append(makeIcon(id), '+' + prize);
  paytable.append(item);
});
tracks.forEach((track, i) => renderTrack(track, [landed[i]]));
lever.addEventListener('click', () => {
  spinButton.focus({ preventScroll: true });
  startSpin();
});
spinButton.addEventListener('click', startSpin);
restartButton.addEventListener('click', restart);
document.addEventListener('keydown', event => {
  if (event.code !== 'Space' && event.key !== ' ') return;
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  // 重开按钮保留原生空格行为；旋转按钮则阻止默认激活，避免触发两次。
  if (event.target !== spinButton && event.target.closest?.('button, input, textarea, select, a, [contenteditable]')) {
    if (event.target === restartButton && event.repeat) event.preventDefault();
    return;
  }
  event.preventDefault();
  if (!event.repeat) startSpin();
});
updateControls();

window.registerBenefit?.('slot-machine',20,()=>state!=='spinning',amount=>{
 balance+=amount;window.gameCheckpoint.write('slot.run',{balance,landed});balanceEl.textContent=balance;updateControls();
});

window.personalGame?.attach({
 saveHint:'保存当前金币和最近一轮的结果。',emptyHint:'请等转轮停下后保存。',
 current:()=>({balance,bet:BET}),
 apply(key,value){
   if(key==='balance')balance=value;
   else {BET=value;document.querySelector('#bet').textContent=value}
   balanceEl.textContent=balance;updateControls();
 },
 snapshot:()=>state==='spinning'?null:{balance,landed}
});
