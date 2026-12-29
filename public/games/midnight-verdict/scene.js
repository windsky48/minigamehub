const canvas = document.querySelector('#room');
const ctx = canvas.getContext('2d');
const chipColors = ['#55bfff', '#ff624f', '#cd91ff'];
const itemColors = ['#92d6c2', '#c2d583', '#deb575', '#ef8a68', '#b8a8d8',
  '#dc97b7', '#d1b374', '#83bdd0', '#e0a95f', '#ddd0b7'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const stock = [[], []];
let held = { actor: 0, progress: 0, target: 1, id: -1, stroke: 0 };
let delivery, loading, damage = 0, fall = 0, shock = 0;
let width, height, ratio, compact;

function ellipse(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function path(points, fill, stroke) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function plate(x, y, w, h, radius, fill, border) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.stroke();
  }
}

function gradient(y, bottom, first, last) {
  const fill = ctx.createLinearGradient(0, y, 0, bottom);
  fill.addColorStop(0, first);
  fill.addColorStop(1, last);
  return fill;
}

function archive() {
  const ambient = ctx.createRadialGradient(0, -108, 15, 0, -64, 450);
  ambient.addColorStop(0, '#39534b');
  ambient.addColorStop(.55, '#1b2e2e');
  ambient.addColorStop(1, '#10191c');
  ctx.fillStyle = ambient;
  ctx.fillRect(-width / 2, -height / 2, width, height);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    for (let bay = 0; bay < 3; bay++) {
      const x = 157 + bay * 112;
      plate(x, -218, 104, 287, 7, '#172526', '#42524a');
      for (let shelf = 0; shelf < 4; shelf++) {
        const y = -195 + shelf * 55;
        plate(x + 7, y, 90, 45, 2, '#263631');
        for (let box = 0; box < 4; box++) {
          const offset = x + 11 + box * 21;
          plate(offset, y + 5 + (box % 2) * 6, 17, 39 - (box % 2) * 6, 2,
            ['#4c5140', '#545342', '#3c4943', '#5e5845'][box]);
          ctx.fillStyle = '#89836a';
          ctx.fillRect(offset + 4, y + 22, 8, 3);
        }
        ctx.fillStyle = '#141f20';
        ctx.fillRect(x + 4, y + 45, 96, 7);
      }
    }
    ctx.restore();
  }
  const lamp = ctx.createRadialGradient(0, -216, 7, 0, -216, 117);
  lamp.addColorStop(0, '#ffda8f65');
  lamp.addColorStop(1, '#ffda8f00');
  ellipse(0, -216, 117, 117, lamp);
  path([[-49, -230], [49, -230], [66, -214], [-66, -214]], '#635c46');
  ellipse(0, -214, 63, 6, '#ebcc87');
}

function dealer() {
  ctx.save();
  ctx.translate(56 * fall, -94 + 65 * fall);
  ctx.rotate(fall * 1.08);
  ellipse(0, 12, 88, 75, '#182725');
  path([[-81, 52], [-66, -18], [-32, -38], [32, -38], [66, -18], [81, 52]],
    gradient(-38, 52, '#435950', '#1d2b2b'), '#4f6257');
  path([[-32, -35], [0, -5], [-18, 51], [-45, -8]], '#273c37');
  path([[32, -35], [0, -5], [18, 51], [45, -8]], '#30453e');
  path([[-34, -83], [-25, -108], [0, -117], [25, -108], [34, -83],
    [28, -48], [0, -30], [-28, -48]],
    gradient(-110, -35, '#e1d6b7', '#847e69'), '#a79b7b');
  path([[-29, -80], [-8, -76], [-10, -68], [-25, -69]], '#202c2c');
  path([[29, -80], [8, -76], [10, -68], [25, -69]], '#202c2c');
  path([[-2, -76], [-8, -54], [3, -51], [7, -55]], '#746c5a');
  ctx.strokeStyle = '#544f43';
  ctx.beginPath();
  ctx.moveTo(-12, -45);
  ctx.lineTo(12, -45);
  ctx.stroke();
  if (damage > 0) {
    ctx.globalAlpha = damage * .42;
    path([[-29, -79], [-9, -77], [1, -57], [-12, -47], [-28, -54]], '#582d26');
  }
  ctx.restore();
}

function table() {
  const edge = compact ? 209 : 331;
  const back = compact ? 163 : 238;
  const top = [[-back, -62], [back, -62], [edge, 177], [-edge, 177]];
  path(top.map(([x, y]) => [x, y + 15]), '#32291f', '#826748');
  path(top, gradient(-62, 177, '#68543a', '#413126'), '#ae8c5c');
  ctx.save();
  ctx.beginPath();
  top.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.clip();
  for (let i = 0; i < 26; i++) {
    const y = -50 + i * 9;
    ctx.beginPath();
    ctx.moveTo(-edge, y);
    ctx.bezierCurveTo(-100, y - 8, 112, y + 14, edge, y + 3);
    ctx.strokeStyle = i % 3 ? '#d9b07b13' : '#1718144d';
    ctx.stroke();
  }
  ctx.restore();
  ellipse(0, 58, 65, 43, '#272925');
  ellipse(0, 55, 58, 40, '#44483b');
  ellipse(0, 55, 52, 34, '#202b2a');
  for (const y of [-29, 145]) {
    const aimed = held.id < 0 && held.progress > .7 && held.target === Number(y < 0);
    plate(-31, y - 8, 62, 16, 4, aimed ? '#674337' : '#333e35', aimed ? '#ffc784' : '#928364');
    ellipse(0, y, 4, 4, aimed ? '#ffd68d' : '#9fac8a');
  }
}

function slot(side, index) {
  const step = compact ? 28 : 36;
  const edge = compact ? 91 : 132;
  return [(side ? -1 : 1) * (edge + index % 4 * step),
    (side ? -26 : 104) + Math.floor(index / 4) * 30];
}

function item(id, x, y, angle = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ellipse(0, 8, 12, 6, '#11181786');
  plate(-11, -11, 22, 22, id % 3 === 0 ? 9 : 4, '#273637', itemColors[id]);
  ctx.fillStyle = itemColors[id];
  ctx.font = 'bold 11px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(['◈', '+', '⊓', '↯', '◎', '⇄', '≋', '⬡', '✦', '↶'][id], 0, 0);
  ctx.restore();
}

function device(x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ellipse(0, 8, 30, 35, '#11181785');
  ctx.rotate(angle);
  plate(-24, -32, 48, 65, 13, gradient(-32, 33, '#738379', '#303b37'), '#9ca296');
  plate(-16, -25, 32, 40, 7, '#253231', '#a39671');
  plate(-10, -38, 20, 18, 4, '#444e46', '#a39671');
  ellipse(0, -6, 8, 10, '#769e88');
  ellipse(0, -7, 4, 6, '#c2e5a9');
  plate(-10, 19, 20, 5, 2, '#b79b64');
  ctx.restore();
}

function objects() {
  const { actor, progress, target, id, stroke } = held;
  const slotIndex = stock[actor].indexOf(id);
  for (const side of [0, 1]) {
    for (let i = 0; i < 8; i++) {
      const [x, y] = slot(side, i);
      ellipse(x, y, 13, 12, '#282921');
      ellipse(x, y, 10, 9, '#71624a');
      const prop = stock[side][i];
      if (prop !== undefined && !(side === actor && i === slotIndex && progress > .45)) {
        item(prop, x, y);
      }
    }
  }
  const lift = Math.max(0, (progress - .45) / .55);
  const [dockX, dockY] = id < 0 ? [0, 55] : slot(actor, Math.max(0, slotIndex));
  const x = dockX * (1 - lift) + (actor ? -44 : 47) * lift;
  const y = dockY * (1 - lift) + (actor ? 0 : 115) * lift - stroke * 12;
  if (id < 0) device(x, y, (1 - target) * Math.PI * lift);
  else {
    device(0, 55, 0);
    if (progress > .45) item(id, x, y, stroke * .8, 1 + lift * .45);
  }
  if (progress > 0) {
    const handX = (actor ? -66 : 66) + (x - (actor ? -66 : 66)) * progress;
    const handY = (actor ? -24 : 159) + (y - (actor ? -24 : 159)) * progress;
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#293e39';
    ctx.beginPath();
    ctx.moveTo(actor ? -66 : 66, actor ? -44 : 183);
    ctx.lineTo(handX, handY);
    ctx.stroke();
    ctx.lineWidth = 1;
    ellipse(handX, handY, 9, 7, actor ? '#849489' : '#bb9d78');
  }
  if (delivery) {
    const [x, y] = slot(delivery.side, delivery.index);
    const start = delivery.side ? -157 : 157;
    const armX = start + (x - start) * delivery.progress;
    const armY = 38 + (y - 38) * delivery.progress - 28 * Math.sin(Math.PI * delivery.progress);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#8c9280';
    ctx.beginPath();
    ctx.moveTo(start, 38);
    ctx.lineTo(armX, armY);
    ctx.stroke();
    ctx.lineWidth = 1;
    ellipse(start, 38, 8, 8, '#c4a978');
    item(delivery.id, armX, armY);
  }
  if (loading) {
    loading.colors.forEach((color, i) => {
      if (i < loading.index) return;
      const progress = i === loading.index ? loading.progress : 0;
      const x = (i - (loading.colors.length - 1) / 2) * 18 * (1 - progress);
      const y = 135 - 80 * progress - 25 * Math.sin(Math.PI * progress);
      plate(x - 5, y - 9, 10, 18, 4, chipColors[color], '#e8e0c2');
    });
  }
}

function render() {
  if (!width || !height) return;
  const scale = Math.min(width / (compact ? 416 : 700), height / 490);
  ctx.setTransform(ratio, 0, 0, ratio, width * ratio / 2, height * ratio / 2);
  archive();
  ctx.scale(scale, scale);
  ctx.translate(4 * shock, 6 * shock + 15);
  dealer();
  table();
  objects();
}

function resize() {
  ({ width, height } = canvas.getBoundingClientRect());
  ratio = Math.min(devicePixelRatio, 2);
  compact = width < 600 && width < height;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  render();
}

function animate(ms, update) {
  if (reducedMotion.matches) {
    update(1);
    render();
    return Promise.resolve();
  }
  const start = performance.now();
  return new Promise(resolve => {
    function frame(now) {
      const progress = Math.min(1, (now - start) / ms);
      update(progress);
      render();
      if (progress < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

export function pose(actor = 0, progress = 0, target = 1, id = -1, stroke = 0) {
  held = { actor, progress, target, id, stroke };
  render();
}

export function racksChanged(items) {
  stock[0] = items[0].slice();
  stock[1] = items[1].slice();
  render();
}

export async function deliver(side, index, id, ms) {
  delivery = { side, index, id, progress: 0 };
  await animate(ms, progress => { delivery.progress = progress; });
  delivery = undefined;
  render();
}

export function wear(value) {
  damage = value;
  render();
}

export async function collapseDealer(ms) {
  await animate(ms, progress => { fall = progress * progress; });
}

export function seatDealer() {
  fall = 0;
  render();
}

export async function impact(ms) {
  await animate(ms, progress => {
    shock = Math.exp(-6 * progress) * Math.sin(21 * progress);
  });
  shock = 0;
  render();
}

export async function loadChips(bag, speed, click) {
  loading = { colors: [...bag].sort(), index: 0, progress: 0 };
  await animate(700 / speed, () => {});
  for (let index = 0; index < bag.length; index++) {
    loading.index = index;
    await animate(260 / speed, progress => { loading.progress = progress; });
    click();
  }
  loading = undefined;
  render();
}

new ResizeObserver(resize).observe(canvas);
resize();
