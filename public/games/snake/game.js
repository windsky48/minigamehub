const canvas = document.querySelector("canvas"),
  g = canvas.getContext("2d");
const el = (id) => document.getElementById(id);
const region = 256,
  world = region * 256,
  view = 1024;
const masks = new Uint16Array(65536);
const colors = ["#b9e969", "#74dcea", "#efadfc", "#ffc57a"];
const fruitColors = ["#ff8179", "#ffc56d", "#e998cf"];
let snakes,
  player,
  score,
  best = 0,
  phase,
  elapsed,
  cursor,
  aim,
  previous,
  accumulator;
const drops = new Set();
try {
  best = +localStorage.getItem("snake.best") || 0;
} catch {}
function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0;
}
function foods(x, y, r, visit) {
  for (
    let row = Math.max(0, Math.floor((y - r) / region));
    row <= Math.min(255, Math.floor((y + r) / region));
    row++
  )
    for (
      let col = Math.max(0, Math.floor((x - r) / region));
      col <= Math.min(255, Math.floor((x + r) / region));
      col++
    ) {
      const id = row * 256 + col;
      for (let i = 0; i < 10; i++)
        if (!(masks[id] & (1 << i))) {
          const h = hash(id * 10 + i + 1);
          visit(
            col * region + (h & 255) + 0.5,
            row * region + ((h >>> 12) & 255) + 0.5,
            id,
            i,
          );
        }
    }
}
function spawn(i, x, y) {
  const a = (i * Math.PI) / 2;
  return {
    x,
    y,
    a,
    i,
    length: 12,
    path: Array.from({ length: 48 }, (_, j) => ({
      x: x - 2 * j * Math.cos(a),
      y: y - 2 * j * Math.sin(a),
    })),
  };
}
function reset() {
  drops.clear();
  snakes = [
    [0, 0],
    [240, -350],
    [-280, 185],
    [100, 330],
  ].map(([x, y], i) => spawn(i, world / 2 + x, world / 2 + y));
  player = snakes[0];
  player.length=window.hubPersonal?.length ?? 12;
  masks.fill(0);
  elapsed = cursor = score = 0;
  aim = null;
}
function state(value) {
  phase = value;
  accumulator = 0;
  releaseStick();
  const labels = {
    ready: ["准备就绪", "开始"],
    play: ["觅食中", "暂停"],
    pause: ["已暂停", "继续"],
    end: ["本局结束", "再玩一次"],
  };
  [el("status").textContent, el("action").textContent] = labels[value];
}
function toggle() {
  if (phase === "end") reset();
  state(phase === "play" ? "pause" : "play");recordSnake();
}
function botAngle(s) {
  let nearest = Infinity,
    angle = s.a;
  foods(s.x, s.y, 220, (x, y) => {
    const d = Math.hypot(x - s.x, y - s.y);
    if (d < nearest) {
      nearest = d;
      angle = Math.atan2(y - s.y, x - s.x);
    }
  });
  for (const other of snakes)
    for (let j = other === s ? 36 : 0; j < other.path.length; j += 8) {
      const p = other.path[j],
        dx = p.x - s.x,
        dy = p.y - s.y;
      if (
        Math.hypot(dx, dy) < 52 &&
        dx * Math.cos(s.a) + dy * Math.sin(s.a) > 0
      )
        return (
          s.a + (dx * Math.sin(s.a) - dy * Math.cos(s.a) >= 0 ? 1 : -1) * 1.5
        );
    }
  if (Math.min(s.x, s.y, world - s.x, world - s.y) < 50)
    return Math.atan2(world / 2 - s.y, world / 2 - s.x);
  return angle;
}
function tick() {
  if (++elapsed === 300) {
    masks[cursor] = 0;
    cursor = (cursor + 1) % 65536;
    elapsed = 0;
  }
  for (const s of snakes) {
    let target = s.a;
    if (s.i) target = botAngle(s);
    else if (aim !== null) target = aim;
    const diff = Math.atan2(Math.sin(target - s.a), Math.cos(target - s.a));
    s.a += Math.max(-0.062, Math.min(0.062, diff));
    const speed = (2 + Math.min(0.9, Math.floor((s.length - 12) / 5) * 0.08)) * (s.i ? 1 : (window.hubPersonal?.speed ?? 100)/100);
    s.x += speed * Math.cos(s.a);
    s.y += speed * Math.sin(s.a);
    if (
      Math.min(s.x, s.y, world - s.x, world - s.y) < 9 ||
      snakes.some((o) =>
        o.path.some(
          (p, j) =>
            j % 4 === 0 &&
            (o !== s || j >= 32) &&
            Math.hypot(p.x - s.x, p.y - s.y) < 15,
        ),
      )
    ) {
      for (let j = 0; j < s.path.length; j += 12) drops.add(s.path[j]);
      if (!s.i) {
        s.path = [];
        if(window.useBonusLife?.()){
          const length=s.length;
          Object.assign(s,spawn(0,world/2,world/2),{length});
          for(const bot of snakes.slice(1))if(Math.hypot(bot.x-s.x,bot.y-s.y)<150)
            Object.assign(bot,spawn(bot.i,s.x+350*Math.cos(bot.i*2),s.y+350*Math.sin(bot.i*2)));
          continue;
        }
        state("end");recordSnake();
        return;
      }
      const a = Math.random() * Math.PI * 2;
      Object.assign(
        s,
        spawn(
          s.i,
          Math.max(100, Math.min(world - 100, player.x + 420 * Math.cos(a))),
          Math.max(100, Math.min(world - 100, player.y + 420 * Math.sin(a))),
        ),
      );
      continue;
    }
    s.path.unshift({ x: s.x, y: s.y });
    s.path.length = Math.min(s.path.length, s.length * 4);
    for (const drop of drops) {
      if (Math.hypot(drop.x-s.x, drop.y-s.y) <= 20) {
        drops.delete(drop);
        grow(s, 3);
      }
    }
    foods(s.x, s.y, 14, (x, y, id, i) => {
      if (Math.hypot(x - s.x, y - s.y) > 14) return;
      masks[id] |= 1 << i;
      grow(s, 1);
    });
  }
}
function grow(s, amount) {
  s.length += amount;
  if (s.i) return;
  score += amount;
  if (score > best) {
    best = score;
    try { localStorage.setItem("snake.best", best); } catch {}
  }
}
function circle(x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function draw() {
  const left = Math.round(player.x - view / 2),
    top = Math.round(player.y - view / 2);
  g.setTransform(1, 0, 0, 1, -left, -top);
  g.fillStyle = "#101e20";
  g.fillRect(left, top, view, view);
  g.fillStyle = "#173c35";
  g.fillRect(0, 0, world, world);
  for (let y = Math.max(0, top & ~31); y < Math.min(world, top + view); y += 32)
    for (
      let x = Math.max(0, left & ~31);
      x < Math.min(world, left + view);
      x += 32
    )
      circle(x, y, 1.4, "#326052");
  for (const {x,y} of drops) {
    if (Math.abs(x-player.x)>525 || Math.abs(y-player.y)>525) continue;
    circle(x,y+2,13,"#543c23");
    circle(x,y,12,"#ffbf51");
    circle(x-4,y-4,3,"#fff2bf");
  }
  foods(player.x, player.y, 522, (x, y, id, i) => {
    circle(x, y + 2, 7, "#112e29");
    circle(x, y, 6, fruitColors[i % 3]);
    circle(x - 2, y - 2, 1.7, "#fff2ce");
  });
  for (const s of snakes) {
    if (!s.path.length) continue;
    for (let j = s.path.length - 1; j >= 0; j--)
      if (j % 4 === 0) {
        const p = s.path[j],
          r = 10 - (3 * j) / s.path.length;
        circle(p.x, p.y + 2, r + 1, "#122d28");
        circle(p.x, p.y, r, colors[s.i]);
        circle(p.x - 2, p.y - 3, 2, "#ffffff66");
      }
    for (const offset of [-0.8, 0.8]) {
      const a = s.a + offset,
        x = s.x + 6 * Math.cos(a),
        y = s.y + 6 * Math.sin(a);
      circle(x, y, 3.2, "#fffbea");
      circle(x + Math.cos(s.a), y + Math.sin(s.a), 1.8, "#173329");
    }
  }
  el("score").textContent = score;
  el("best").textContent = best;
}
function frame(now) {
  if (phase === "play" && !window.personalGame?.paused) {
    accumulator += Math.min(100, now - previous);
    while (accumulator >= 1000 / 60 && phase === "play") {
      accumulator -= 1000 / 60;
      tick();
    }
  }
  previous = now;
  draw();
  requestAnimationFrame(frame);
}
const stick = el("stick"), knob = el("knob");
let pointer = null;
function releaseStick() {
  pointer = null;
  aim = null;
  knob.style.transform = "";
}
function steer(e) {
  if (e.pointerId !== pointer) return;
  const rect = stick.getBoundingClientRect();
  const dx = e.clientX - rect.left - rect.width/2;
  const dy = e.clientY - rect.top - rect.height/2;
  const distance = Math.hypot(dx,dy);
  const scale = Math.min(1, 26/Math.max(1,distance));
  knob.style.transform = "translate("+dx*scale+"px,"+dy*scale+"px)";
  aim = distance > 4 ? Math.atan2(dy,dx) : null;
}
stick.onpointerdown = e => {
  if (phase !== "play" || pointer !== null) return;
  pointer = e.pointerId;
  stick.setPointerCapture(pointer);
  steer(e);
};
stick.onpointermove = steer;
stick.onlostpointercapture = stick.onpointerup = stick.onpointercancel = e => {
  if (pointer === e.pointerId) releaseStick();
};
document.onkeydown = e => {
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) toggle(); }
};
document.onvisibilitychange = () => {
  if (document.hidden && phase === "play") state("pause");
};
el("action").onclick = toggle;
reset();
state("ready");
previous = performance.now();
requestAnimationFrame(frame);

function snakeSnapshot(){
  const eaten=[];
  masks.forEach((bits,index)=>{if(bits)eaten.push([index,bits])});
  return {best,snakes,score,elapsed,cursor,phase,eaten,drops:[...drops]};
}
{
  const saved=window.gameCheckpoint.read('snake.run');
  if(saved){
    best=saved.best;
    if(saved.snakes){
      snakes=saved.snakes;player=snakes[0];score=saved.score;elapsed=saved.elapsed;cursor=saved.cursor;
      for(const [index,bits] of saved.eaten)masks[index]=bits;
      for(const fruit of saved.drops)drops.add(fruit);
      state(saved.phase==='end'?'end':'pause');
    }
  }
  window.personalGame?.attach({
    saveHint:'保存蛇群、浆果、得分和调节值。读档后点击继续。',
    current:()=>({length:player.length}),
    apply(key,value){if(key==='length')player.length=value;},
    snapshot:snakeSnapshot
  });
}

function recordSnake(){window.gameCheckpoint.write('snake.run',snakeSnapshot())}
setInterval(()=>{if(phase==='play')recordSnake()},10000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)recordSnake()});
