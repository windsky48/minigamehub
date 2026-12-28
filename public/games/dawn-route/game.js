"use strict";
const el = (id) => document.getElementById(id);
const foes = ['普通', '快步', '戴盔', '重型', '疾袭'];
const enemyStats = [[60, 20, 19], [49, 43, 19], [100, 16, 21], [195, 12, 26], [64, 108, 20]];
let units, levels, level, selected = 0, cleared = 0, active = false;
let actors = [], queue = [], elapsed = 0, supply = 0, base = 0, wall = 0, beat = 0, nextBeat = 0;
const runnerType = 4;
const surgeTime = 120;
let surgeStarted = false;
function launchSurge() {
    surgeStarted = true;
    const count = 4 + Math.floor(Math.random() * 2);
    for (let i = 0; i < count; i++)
        queue.push({ at: elapsed + i * .3, type: runnerType });
    [0, 1, 2, 0, 3, 1, 2, 0, 1, 3].forEach((type, i) => queue.push({ at: elapsed + 2.5 + i * .75, type }));
    queue.sort((a, b) => a.at - b.at);
    sound(2);
}
let marks = [];
let canvas, ctx, texture;
let music = true, fx = true, ac;
const bg = [];
function read(key) { try {
    return localStorage.getItem('dawn-route-' + key);
}
catch {
    return null;
} }
function save(key, value) { try {
    localStorage.setItem('dawn-route-' + key, value);
}
catch { } }
function button(parent, name, fn, primary = false) {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = fn;
    if (primary)
        b.className = 'primary';
    el(parent).append(b);
    return b;
}
function tone(freq, duration, kind, volume, end = freq) {
    if (!ac || ac.state !== 'running')
        return;
    const o = ac.createOscillator(), g = ac.createGain(), now = ac.currentTime;
    o.type = kind;
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(end, now + duration);
    g.gain.setValueAtTime(volume, now);
    g.gain.exponentialRampToValueAtTime(.0001, now + duration);
    o.connect(g);
    g.connect(ac.destination);
    o.start();
    o.stop(now + duration);
}
function sound(hit) { if (fx)
    tone([140, 460, 80, 680][hit], hit === 2 ? .22 : .085, hit === 1 ? 'triangle' : 'square', .025, hit === 1 ? 130 : 43); }
function audioLabels() { el('music').textContent = '音乐 ' + (music ? '开' : '关'); el('fx').textContent = '音效 ' + (fx ? '开' : '关'); }
function showPanel(title, copy, label, index) {
    el('panel').className = '';
    el('details').textContent = '';
    el('notice').textContent = '';
    active = false;
    for (const id of ['actions', 'routes', 'hud', 'deck'])
        el(id).replaceChildren();
    el('panel').hidden = false;
    el('arena').hidden = true;
    el('title').textContent = title;
    el('copy').textContent = copy;
    el('label').textContent = label;
    el('panel').style.backgroundImage = 'url(stage' + index + '.png)';
}
const weapons = ['短刀', '警棍', '防暴盾', '撬棍', '重锤'];
const maxRank = 5;
function loadInventory() {
    const defaults = { parts: 30, tickets: 2, ranks: weapons.map(() => 1), cleared };
    try {
        const data = JSON.parse(read('inventory') || 'null');
        if (!data)
            return defaults;
        const number = (n, fallback, max = Number.MAX_SAFE_INTEGER) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? Math.min(n, max) : fallback;
        return { exchangeIds: Array.isArray(data.exchangeIds) ? data.exchangeIds : [], parts: number(data.parts, 30), tickets: number(data.tickets, 2),
            cleared: number(data.cleared, cleared, levels.length),
            ranks: weapons.map((_, i) => Math.max(1, number(data.ranks?.[i], 1, maxRank))) };
    }
    catch {
        return defaults;
    }
}
let inventory;
function persist() { inventory.cleared = cleared; save('inventory', JSON.stringify(inventory)); }
function wallet() { return '零件 ' + inventory.parts + '　·　补给券 ' + inventory.tickets; }
function power(type, rank = inventory.ranks[type]) { return Math.round(units[type].damage * (1 + .25 * (rank - 1)) * (window.hubPersonal?.attackPercent ?? 100) / 100); }
function structure(type, rank = inventory.ranks[type]) { return Math.max(1, Math.round(power(type, rank) * (1 - units[type].reduction))); }
let equipmentIndex = 0;
function equipment(i = 0, message = '') {
    equipmentIndex = i;
    const rank = inventory.ranks[i], cost = 20 * rank;
    showPanel(weapons[i], units[i].name + '专属装备　·　等级 ' + rank + ' / ' + maxRank, '装备库　/　' + wallet(), 1);
    el('panel').className = 'workshop';
    weapons.forEach((name, k) => button('routes', name, () => equipment(k)).setAttribute('aria-current', String(i === k)));
    const next = Math.min(maxRank, rank + 1);
    el('details').textContent = '对敌伤害　' + power(i) + (rank < maxRank ? ' → ' + power(i, next) : '') + '　　 拆障伤害　' + structure(i) + (rank < maxRank ? ' → ' + structure(i, next) : '');
    el('notice').textContent = message;
    const buy = button('actions', rank === maxRank ? '已满级' : cost + ' 零件升级', () => {
        if (inventory.parts < cost || inventory.ranks[i] !== rank || rank >= maxRank)
            return;
        inventory.parts -= cost;
        inventory.ranks[i]++;
        persist();
        equipment(i, '升级完成，部署后自动生效。');
    }, true);
    buy.disabled = rank >= maxRank || inventory.parts < cost;
    if (inventory.parts < cost && rank < maxRank)
        el('notice').textContent += ' 还差 ' + (cost - inventory.parts) + ' 零件。';
    button('actions', '返回调度室', home);
}
function depot(message = '') {
    showPanel('补给抽奖', '每次消耗 1 张补给券。每次通关可获得 1 张。', '物资站　/　' + wallet(), 2);
    el('panel').className = 'depot';
    el('details').textContent = '常规箱　15 零件 · 60%　　 加固箱　30 零件 · 30%　　 精密箱　60 零件 · 10%';
    el('notice').textContent = message;
    const draw = button('actions', inventory.tickets ? '开箱 · 1 张补给券' : '补给券已用完', () => {
        if (inventory.tickets < 1)
            return;
        const roll = Math.random(), reward = roll < .6 ? 15 : roll < .9 ? 30 : 60;
        inventory.tickets--;
        inventory.parts += reward;
        persist();
        depot('开出' + ({ 15: '常规箱', 30: '加固箱', 60: '精密箱' }[reward]) + '，获得 ' + reward + ' 零件。');
    }, true);
    draw.disabled = inventory.tickets < 1;
    button('actions', '前往装备库', () => equipment());
    button('actions', '返回调度室', home);
}
function home() {
    showPanel('黎明疏运线', '派遣救援队守住指挥车，拆除封路设施，逐站打通疏运线路。', '沿线调度室', Math.min(levels.length - 1, cleared));
    el('panel').style.backgroundImage = 'url(room' + Math.min(levels.length - 1, cleared) + '.png)';
    button('actions', cleared === levels.length ? '重玩关卡' : cleared ? '继续行动' : '开始行动', () => cleared === 0 || cleared === levels.length ? routes(Math.min(levels.length - 1, cleared)) : start(cleared), true);
    el('panel').className = 'station';
    el('details').textContent = '已打通 ' + cleared + ' / ' + levels.length + ' 站　　 ' + wallet();
    button('actions', '选择关卡', () => routes(Math.min(levels.length - 1, cleared)));
    button('actions', '装备库', () => equipment());
    button('actions', '补给抽奖', () => depot());
    button('actions', '行动图鉴', () => fieldGuide());
}
function fieldGuide(category = '队员', index = 0) {
    const names = category === '队员' ? units.map(u => u.name) : category === '僵尸' ? foes : levels.map(l => l.name);
    let summary, stats;
    if (category === '队员') {
        const unit = units[index];
        summary = weapons[index] + ' · 装备等级 ' + inventory.ranks[index] + ' · 部署消耗 ' + unit.cost + ' 补给';
        stats = '生命 ' + unit.hp + '　对敌伤害 ' + power(index) + '　攻击间隔 ' + unit.interval + ' 秒　拆障伤害 ' + structure(index);
    }
    else if (category === '僵尸') {
        const [hp, speed, damage] = enemyStats[index];
        summary = ['靠近队员后展开近战。', '移动迅速，容易抢先接敌。', '生命较高，能承受多次攻击。', '近战命中时会击退队员。', '尸潮前锋，直奔公交车；受到队员攻击后会反击。'][index];
        stats = '生命 ' + hp + '　每击伤害 ' + damage + '　移动速度 ' + (speed * .62).toFixed(1) + ' 场地单位/秒';
    }
    else {
        const l = levels[index];
        summary = '第 ' + (index + 1) + ' 站 · ' + l.barrier + ' · 路障耐久 ' + l.hp;
        const enemies = foes.flatMap((name, k) => { const n = l.initial.filter(([type]) => type === k).length; return n ? [name + ' ×' + n] : []; });
        stats = '开场：' + enemies.join('、') + '。常规增援 ' + l.waves.length + ' 批，超过两分钟触发尸潮。';
    }
    showPanel(names[index], summary, '行动图鉴 / ' + category, category === '站点' ? index : 0);
    el('details').textContent = stats;
    for (const tab of ['队员', '僵尸', '站点']) {
        button('routes', tab, () => fieldGuide(tab)).setAttribute('aria-current', String(tab === category));
    }
    names.forEach((name, k) => button('actions', name, () => fieldGuide(category, k)).setAttribute('aria-current', String(k === index)));
    button('actions', '返回调度室', home);
}
function routes(i) {
    const l = levels[i];
    const count = foes.map((n, k) => { const c = l.initial.filter(a => a[0] === k).length; return c ? n + ' ×' + c : ''; }).filter(Boolean).join('、');
    showPanel(l.name, '开场：' + count + '。' + l.barrier + '耐久 ' + l.hp + '。可派遣：' + units.slice(0, l.available).map(u => u.name).join('、') + '。超过 2 分钟将触发尸潮。', '线路图 / 第 ' + String(i + 1).padStart(2, '0') + ' 站', i);
    levels.forEach((v, j) => { const b = button('routes', (j < cleared ? '✓ ' : j > cleared ? '锁定 · ' : '') + v.name, () => routes(j)); b.setAttribute('aria-current', String(i === j)); });
    const b = button('actions', i > cleared ? '通过「' + levels[i - 1].name + '」后开放' : '进入关卡', () => start(i), true);
    b.disabled = i > cleared;
}
function spawn(type, ally, x) {
    const hp = ally ? units[type].hp : enemyStats[type][0];
    actors.push({ type, ally, x, hp, max: hp, wait: .2, lane: actors.length % 3, hit: 0 });
}
function start(i) {
    if (i > cleared)
        return;
    if (!ac)
        ac = new AudioContext();
    void ac.resume();
    departure = null;
    vanOffset = driveTime = 0;
    surgeStarted = false;
    selected = i;
    level = levels[i];
    actors = [];
    marks = [];
    elapsed = beat = nextBeat = 0;
    supply = window.hubPersonal?.supply ?? 42;
    base = 120;
    wall = level.hp;
    queue = level.waves.flatMap(([at, ...types]) => types.map((type, j) => ({ at: at + j, type })));
    level.initial.forEach(([type, pos]) => spawn(type, false, pos * fieldWidth / 100));
    for (const id of ['routes', 'deck', 'actions'])
        el(id).replaceChildren();
    el('panel').hidden = true;
    el('arena').hidden = false;
    units.slice(0, level.available).forEach((u, k) => {
        const b = button('deck', u.name, () => { if (active && supply >= u.cost) {
            supply -= u.cost;
            spawn(k, true, 56);
            sound(3);
            hud();
        } });
        const info = document.createElement('small');
        info.textContent = u.cost + ' 补给 · 拆障 ' + structure(k);
        b.append(info);
    });
    active = true;
    hud();
    draw();
}
function hud() {
    const seconds = Math.floor(elapsed);
    const clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    el('hud').textContent = clock + '　' + (surgeStarted ? '尸潮来袭' : elapsed >= 110 ? '尸潮倒计时 ' + Math.ceil(surgeTime - elapsed) + ' 秒' : '') + '　' + level.name + '　｜　车体 ' + Math.ceil(base) + '/120　｜　' + level.barrier + ' ' + Math.ceil(wall) + '/' + level.hp + '　｜　补给 ' + Math.floor(supply) + '/80';
    Array.from(el('deck').children).forEach((b, k) => b.disabled = supply < units[k].cost);
}
function finish(win) {
    if (!active)
        return;
    const payout = 15 + selected * 5;
    if (win) {
        cleared = Math.max(cleared, selected + 1);
        inventory.parts += payout;
        inventory.tickets++;
        persist();
    }
    showPanel(win ? '道路已打通' : '指挥车失守', level.name + ' · 行动用时 ' + Math.floor(elapsed) + ' 秒', win ? '行动完成' : '行动结束', selected);
    if (win)
        el('details').textContent = '通关奖励　+' + payout + ' 零件　·　+1 补给券';
    button('actions', win && selected < levels.length - 1 ? '前往下一站' : '重新挑战', () => start(win && selected < levels.length - 1 ? selected + 1 : selected), true);
    button('actions', '返回选关', () => routes(selected));
}
let departure = null;
let vanOffset = 0, driveTime = 0;
function boardVan() {
    departure = 'boarding';
    actors = actors.filter(a => a.hp > 0);
    for (const a of actors)
        a.hit = 0;
    marks = [];
    el('deck').replaceChildren();
    el('hud').textContent = '道路已打通 · 全员返回车内';
    el('home').disabled = true;
}
function advanceDeparture(dt) {
    if (departure === 'boarding') {
        for (const a of actors)
            if (a.ally)
                a.x = Math.max(37, a.x - 135 * dt);
        actors = actors.filter(a => !a.ally || a.x > 37);
        if (!actors.some(a => a.ally)) {
            departure = 'driving';
            el('hud').textContent = '全员上车 · 公交车出发';
            if (fx)
                tone(45, .65, 'sawtooth', .04, 120);
        }
    }
    else {
        driveTime += dt;
        vanOffset += Math.min(240, 180 * driveTime) * dt;
        for (const a of actors) {
            if (a.flight === undefined && a.x <= vanOffset + 54) {
                a.flight = 0;
                sound(0);
            }
            if (a.flight !== undefined) {
                a.flight += dt;
                a.x += 310 * dt;
            }
        }
        if (vanOffset > fieldWidth + 18) {
            departure = null;
            el('home').disabled = false;
            finish(true);
            return;
        }
    }
    draw();
}
function tick(dt) {
    if (!active || document.hidden || window.personalGame?.paused)
        return;
    if (departure) {
        advanceDeparture(dt);
        return;
    }
    elapsed += dt;
    supply = Math.min(80, supply + dt * 2.2);
    if (!surgeStarted && elapsed > surgeTime)
        launchSurge();
    while (queue.length && queue[0].at <= elapsed) {
        const e = queue.shift();
        spawn(e.type, false, fieldWidth - 10);
        if (e.type === 1 || e.type === 3)
            sound(e.type === 1 ? 3 : 2);
    }
    if (elapsed >= nextBeat) {
        const chords = [[130.81, 164.81, 196, 220], [110, 130.81, 164.81, 196], [98, 116.54, 146.83, 174.61]][selected % 3];
        if (music) {
            const n = chords[[0, 2, 1, 2, 3, 1, 2, 0][beat % 8]];
            tone(n, .28, selected === 2 ? 'sawtooth' : 'triangle', .026);
            if (beat % 2 === 0)
                tone(n / 2, .36, 'sine', .045);
        }
        if (fx && beat % 8 === 4) {
            if (selected === 0)
                tone(1250, .12, 'sine', .013, 1780);
            if (selected === 1)
                tone(830, .09, 'triangle', .018, 250);
            if (selected === 2)
                tone(440, .28, 'sine', .018, 270);
        }
        beat++;
        nextBeat += 60 / level.bpm;
    }
    for (const a of actors) {
        if (a.hp <= 0)
            continue;
        a.wait -= dt;
        a.hit = Math.max(0, a.hit - dt);
        const u = units[a.type], e = enemyStats[a.type], dir = a.ally ? 1 : -1;
        let target, dist = Infinity;
        for (const other of actors) {
            if (!a.ally && a.type === runnerType && other !== a.attacker)
                continue;
            const d = Math.abs(other.x - a.x);
            if (other.hp > 0 && other.ally !== a.ally && d < dist && d <= 12 * actorScale) {
                target = other;
                dist = d;
            }
        }
        const stop = a.ally ? barrierX - 8 : 58;
        if (!target && dir * (stop - a.x) > 0) {
            a.x += dir * Math.min(Math.abs(stop - a.x), (a.ally ? u.speed : e[1]) * .62 * dt);
            continue;
        }
        if (a.wait > 0)
            continue;
        a.wait = a.ally ? u.interval : 1.35;
        a.hit = .16;
        if (target) {
            if (a.ally && target.type === runnerType)
                target.attacker = a;
            target.hp -= a.ally ? power(a.type) : e[2];
            if (!a.ally && a.type === 3)
                target.x = Math.max(58, target.x - 8);
            sound(0);
        }
        else if (a.ally) {
            const dmg = structure(a.type);
            wall = Math.max(0, wall - dmg);
            marks.push({ x: barrierX, y: 121, text: '−' + dmg, ttl: .65 });
            sound(1);
        }
        else {
            base = Math.max(0, base - e[2]);
            sound(2);
        }
        if (wall === 0) {
            boardVan();
            return;
        }
        if (base === 0) {
            if (window.useBonusLife?.()) {
                base = 120;
                hud();
            }
            else {
                finish(false);
                return;
            }
        }
    }
    actors = actors.filter(a => a.hp > 0);
    marks = marks.filter(m => (m.ttl -= dt) > 0);
    hud();
    draw();
}
const fieldWidth = 360;
const fieldHeight = 156;
const cameraTop = 42;
const actorScale = 1.25;
const barrierX = 294;
const renderScale = 4;
function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x * renderScale) / renderScale, Math.round(y * renderScale) / renderScale, w, h); }
function draw() {
    ctx.save();
    ctx.translate(0, -cameraTop);
    ctx.drawImage(bg[selected], -60, 0, 480, 208);
    ctx.save();
    ctx.translate(vanOffset, 0);
    // Armored dispatch van and breakable street furniture.
    rect(7, 132, 40, 24, '#c47b48');
    rect(42, 141, 12, 15, '#d39a65');
    rect(10, 136, 22, 8, '#38545c');
    rect(37, 136, 7, 7, '#99bfc0');
    rect(8, 150, 45, 3, '#ffda99');
    for (const x of [17, 24, 36])
        rect(x, 136, .7, 8, '#bcab86');
    rect(35, 145, .5, 8, '#855435');
    rect(37, 146, 2.3, .7, '#503f3a');
    rect(51, 147, 2.5, 1.3, '#ffe4a6');
    for (const x of [13, 41]) {
        rect(x, 153, 8, 8, '#222c32');
        rect(x + 2, 155, 4, 4, '#8a9490');
    }
    ctx.restore();
    if (wall > 0) {
        const wood = ['#b6825b', '#a3b0ae', '#80989a', '#ae7656', '#abb5ad', '#a6a286', '#9b866a', '#729391', '#859499', '#bd946a'][selected];
        rect(barrierX + 3, 139, 4, 25, wood);
        rect(barrierX + 15, 138, 4, 26, wood);
        const slats = wall / level.hp > .6 ? 4 : wall / level.hp > .3 ? 3 : 2;
        for (let k = 0; k < slats; k++) {
            rect(barrierX, 139 + k * 6, 21, 4, wood);
            rect(barrierX + 2, 140 + k * 6, 2, 1, '#364049');
        }
    }
    for (const a of [...actors].sort((a, b) => a.lane - b.lane)) {
        const f = a.ally ? 1 : -1, x = a.x + (a.hit > 0 ? 2 * f : 0), y = 155 + a.lane * 6;
        ctx.save();
        ctx.translate(x, y);
        if (a.flight !== undefined) {
            ctx.translate(0, -190 * a.flight + 135 * a.flight * a.flight);
            ctx.rotate(a.flight * 5);
        }
        if (departure === 'boarding' && a.ally)
            ctx.scale(-1, 1);
        ctx.scale(actorScale, actorScale);
        ctx.translate(-x, -y);
        const coat = a.ally ? units[a.type].color : ['#85987c', '#b18676', '#73889a', '#746876', '#ce7853'][a.type], skin = a.ally ? '#e3b48c' : '#afbf86';
        const stride = a.hit ? 0 : Math.round(Math.sin(elapsed * 10 + x) * 2), wide = !a.ally && a.type === 3 ? 3 : 0;
        rect(x - 5, y, 11 + wide, 2, '#364046');
        rect(x - 4 + stride, y - 6, 3, 7, '#25343d');
        rect(x + 2 - stride, y - 6, 3, 7, '#25343d');
        rect(x - 4 - wide, y - 15 - wide, 9 + wide * 2, 11 + wide, coat);
        rect(x - 3, y - 21 - wide, 7, 7, skin);
        rect(x + (f > 0 ? 2 : -3), y - 19 - wide, 2, 1, '#283238');
        if (a.ally || a.type === 2)
            rect(x - 4, y - 22 - wide, 9, 3, coat);
        rect(x + (f > 0 ? 3 : -7), y - 12, 6, 3, skin);
        ctx.save();
        ctx.translate(x, y);
        if (a.ally) {
            // Rotate the carried tool around the hand independently of the body.
            ctx.translate(6, -11);
            ctx.rotate(a.hit > 0 ? .8 : -.27);
            switch (a.type) {
                case 0:
                    rect(-1, -1, 3, 1.4, '#51443b');
                    rect(2, -1.7, 4, .95, '#e9e4cf');
                    rect(5.6, -2.3, 1, .7, '#ece8d6');
                    break;
                case 1:
                    rect(-.7, -8, 1.8, 9, '#263742');
                    rect(-.35, -7.5, .5, 5, '#8697a0');
                    rect(-2, -1.8, 2, .9, '#28383d');
                    break;
                case 2:
                    rect(-1, -7, 5, 13, '#334d60');
                    rect(-.4, -6.4, 3.8, 11.8, '#778f9c');
                    rect(0, -5, 3, 2, '#243b48');
                    rect(0, 1, 3, .8, '#d6b571');
                    break;
                case 3:
                    rect(-.5, -9, 1.3, 12, '#9b5641');
                    rect(.5, -10, 2, 1.6, '#cad2c8');
                    rect(2, -9, 1.3, 2, '#9faeac');
                    break;
                case 4:
                    rect(-.7, -10, 1.6, 14, '#8a664a');
                    rect(-3.6, -12, 7.4, 3.8, '#455861');
                    rect(-3.4, -12, 6.9, .9, '#c4cfca');
                    break;
            }
        }
        else if (a.type === runnerType) {
            rect(-6, -20, 8, 1.8, '#ffe08a');
            rect(2, -19, 5, 1, '#c85638');
            rect(-4, -14, 6, 1.3, '#fbc36e');
        }
        else if (a.type === 2) {
            rect(-4, -22, 8, 2.7, '#455460');
            rect(-4.7, -19.7, 9, 1, '#a3afa8');
        }
        else if (a.type === 3) {
            rect(-7, -18, 5, 4, '#4e464e');
            rect(2, -17.5, 5, 3, '#94878a');
            for (let j = 0; j < 4; j++)
                rect(-5 + j * 2, -13 + j * .8, 1.6, 1, '#c4b7a4');
        }
        else if (a.type === 1) {
            rect(-4, -21.5, 7, 1.6, '#884d43');
            rect(2, -20.5, 3, 1, '#b66c53');
        }
        ctx.restore();
        rect(x - 3 - wide, y - 6.5, 7 + wide, 1.3, '#49504b');
        rect(x + .3, y - 6.4, 1.6, .8, '#d6c69d');
        rect(x - 2, y - 14, 1.7, 3.4, '#535d5b');
        rect(x - 1.7, y - 13.7, 1.2, .7, '#cabda5');
        rect(x + (f > 0 ? 1 : -2), y - 16.5 - wide, 2, .65, '#866e62');
        if (a.ally)
            rect(x - 3, y - 21.4, 6, .65, '#cfc4a5');
        if (a.hp < a.max) {
            rect(x - 5, y - 26 - wide, 11, 2, '#392f36');
            rect(x - 5, y - 26 - wide, Math.ceil(11 * a.hp / a.max), 2, a.ally ? '#83cb9b' : '#eb9480');
        }
        ctx.restore();
    }
    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#fff1bf';
    marks.forEach(m => ctx.fillText(m.text, m.x, m.y - (.65 - m.ttl) * 22));
    ctx.restore();
    texture.refresh();
}
function initPersonal() {
    const session = window.personalGame, settings = window.hubPersonal;
    if (!session || !settings)
        return;
    inventory = session.progress ?? { ...inventory, parts: settings.parts, tickets: settings.tickets };
    cleared = inventory.cleared;
    persist();
    session.attach({
        saveHint: '保存已打通的站点、装备等级、零件、补给券和调节值。读档后从调度室继续。',
        current: () => ({ parts: inventory.parts, tickets: inventory.tickets, supply: active ? Math.floor(supply) : settings.supply }),
        apply(key, value) {
            if (key === 'parts' || key === 'tickets') {
                inventory[key] = value;
                persist();
            }
            if (active) {
                if (key === 'supply')
                    supply = value;
                Array.from(el('deck').children).forEach((button, i) => {
                    button.querySelector('small').textContent = units[i].cost + ' 补给 · 拆障 ' + structure(i);
                });
                hud();
            }
            else if (el('panel').className === 'station')
                home();
            else if (el('panel').className === 'depot')
                depot();
            else if (el('panel').className === 'workshop')
                equipment(equipmentIndex);
        },
        snapshot: () => ({ ...inventory, cleared, ranks: [...inventory.ranks] })
    });
}
async function boot() {
    ({ units, levels } = offlineConfig);
    await Promise.all(levels.map(async (_, i) => { const im = new Image(); im.src = 'stage' + i + '.png'; await im.decode(); bg[i] = im; }));
    cleared = Math.max(0, Math.min(levels.length, parseInt(read('progress') || '0') || 0));
    inventory = loadInventory();
    cleared = inventory.cleared;
    music = read('music') !== 'off';
    fx = read('fx') !== 'off';
    audioLabels();
    el('home').onclick = home;
    el('music').onclick = () => { music = !music; save('music', music ? 'on' : 'off'); audioLabels(); };
    el('fx').onclick = () => { fx = !fx; save('fx', fx ? 'on' : 'off'); audioLabels(); };
    new Phaser.Game({ type: Phaser.CANVAS, width: fieldWidth * renderScale, height: fieldHeight * renderScale, parent: 'arena', pixelArt: true, audio: { noAudio: true }, scene: {
            create() { texture = this.textures.createCanvas('street', fieldWidth * renderScale, fieldHeight * renderScale); canvas = texture.getSourceImage(); ctx = canvas.getContext('2d'); ctx.scale(renderScale, renderScale); ctx.imageSmoothingEnabled = false; this.add.image(0, 0, 'street').setOrigin(0); initPersonal(); home(); },
            update(_time, delta) { tick(Math.min(delta / 1000, .1)); }
        } });
}
boot().catch(() => el('copy').textContent = '线路资源载入失败，请刷新重试。');
window.registerBenefit?.('dawn-route', 30, () => !!inventory, (amount, id) => {
    const updated = { ...inventory, parts: inventory.parts + amount, exchangeIds: [...(inventory.exchangeIds ?? []), id], cleared };
    localStorage.setItem('dawn-route-inventory', JSON.stringify(updated));
    inventory = updated;
    if (!active && el('panel').className === 'station')
        home();
    else if (!active && el('panel').className === 'workshop')
        equipment(equipmentIndex);
    else if (!active && el('panel').className === 'depot')
        depot();
}, id => !!inventory?.exchangeIds?.includes(id));
