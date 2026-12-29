# 给新游戏接入云存档

以下用示例 slug `tap-stars` 说明接入位置。可运行的参考实现是《暗域迷宫》：[游戏入口](../public/games/ward-zero/index.html)、[读取进度、检查点和保存队列](../public/games/ward-zero/menu.js)。

## 普通玩家的进度

玩家从网站的游戏页进入。内嵌游戏调用 SDK，父页面负责识别玩家和写入存档。游客进度存在当前浏览器的 IndexedDB；登录后按账号和游戏保存到 EdgeOne Blob 的 `player-saves`。账号第一次读到空档、且浏览器有游客档时，父页面会询问是否复制。

1. 在 [存档游戏清单](../shared/save-games.json) 中加入游戏 slug。游玩页、个人中心和云函数共用这份清单。
2. 在以下两种方式中选择一种。游戏若已使用 Web Storage，可参考《猫咪试衣间》：加载站点 SDK 和 [云存储适配器](../public/sdk/cloud-storage.js)，通过 `data-keys` 列出该游戏持久化的键、通过 `data-entry` 指定主脚本。适配器先读档，再启动游戏；新设备上只恢复当前登录账号的记录。
3. 若要自行控制读写时机，可直接调用 SDK。游戏 HTML 先加载 `<script src="/sdk/minigamehub.js"></script>`，再加载游戏脚本。在开始新局或启用自动保存之前读档。下面是只保存最高关卡的最小示例，`loadProgress` 在初始化时调用，`saveProgress` 在通关后调用：

```js
let bestLevel = 0;
let readyToSave = false;

async function loadProgress() {
  readyToSave = false;
  const saved = await MiniGameHub.loadGame();
  if (saved != null) {
    if (saved.version !== 1 || !Number.isSafeInteger(saved.bestLevel) || saved.bestLevel < 0) {
      throw Error('无法识别存档版本或关卡');
    }
    bestLevel = saved.bestLevel;
  }
  readyToSave = true;
}

async function saveProgress() {
  if (!readyToSave) throw Error('请先读取存档');
  await MiniGameHub.saveGame({version: 1, bestLevel});
}
```

界面应区分空档和读取失败：空档可以开始新局；读取失败时提供重试，防止初始值覆盖已有进度。写入失败时保留待写快照，收到成功响应再显示已保存。频繁产生检查点的游戏可参考《暗域迷宫》的 `persist` 和 `flush`，让写入按顺序完成。

普通接口接受不超过 **512 KiB**的 JSON 对象。按游戏需要保存关卡、资源、解锁项或恢复战场所需的数据。用版本字段识别旧档，在恢复前检查范围。直接打开静态游戏入口时 SDK 走浏览器本地存储；验证账号云档请从网站游戏页进入。[SDK](../public/sdk/minigamehub.js) · [父页面通信实现](../src/lib/gameBridge.ts)

**沙箱兼容性。** 父页面校验消息来自当前 iframe，并根据该 iframe 的 sandbox 配置检查同源或不透明来源。

## 管理员的专属永久存档

如果游戏还提供管理员实时调节，专属对局从站点导航的「管理员游戏中心」选择游戏打开。它使用独立存储键 `玩家编号/private/游戏slug`。专属局在游戏原有检查点自动保存到独立档位，每次写入同时记录进度和实时调节值。也可从实时调节面板手动保存。

1. 在 [专属 API](../cloud-functions/api/personal-game.js) 的 `fields` 中声明可调字段，每项依次为键名、中文标签、默认整数、最小值、最大值。给 `validProgress` 增加该游戏的快照校验。专属快照和设置合计上限为 **512 KiB**。
2. 新开专属局使用 `window.hubPersonal` 的设置；读取永久档时，初始化逻辑还要恢复 `window.personalGame?.progress`。在游戏状态就绪后挂接面板，例如：

```js
// 假设该游戏已在 fields 注册 coins，wallet 是当前游戏的钱包。
window.personalGame?.attach({
  saveHint: '保存当前金币。',
  current: () => ({coins: wallet.coins}),
  apply(key, value) {
    if (key === 'coins') wallet.coins = value;
  },
  snapshot: () => ({version: 1, coins: wallet.coins})
});
```

这个示例对应的读档顺序是 `window.personalGame?.progress?.coins ?? window.hubPersonal?.coins ?? 初始金币`。实际游戏按自己的版本和字段恢复，并在修改后更新界面。有模拟循环的游戏在 `window.personalGame?.paused` 为真时暂停推进。说明文字应写清能恢复到当前战场还是关卡入口。[面板实现](../public/sdk/personal-game.js)

## 同一款游戏接入两套存档

以《星石消消乐》为例，普通局与专属局共用棋盘快照 `{cells, moves, stars}`。

1. 在 `shared/save-games.json` 注册 `star-match`。游戏入口加载普通存档 SDK 和云存储适配器，声明 `data-keys="match.run"`、`data-entry="./game.js"`，确保读档完成后才启动游戏。
2. 游戏初始化用 `gameCheckpoint.read('match.run')` 恢复棋盘。普通局在走完一步、重开或兑换步数后调用 `gameCheckpoint.write('match.run', snapshot())`。登录用户的普通档存于 `player-saves` 的 `玩家编号/游戏slug`，可在个人中心导出或删除。
3. 在专属 API 中注册步数和目标数值，并校验棋盘快照。调用 `personalGame.attach` 实现实时修改和手动保存。在专属局，`gameCheckpoint.read` 返回专属快照，`write` 将该检查点和调节值写入独立档位。使用浏览器存储键保存进度的游戏，需要在 `public/sdk/personal-game.js` 的 `progressKeys` 中声明会触发专属保存的键。自行调用 SDK 的游戏可在检查点调用 `window.personalGame?.checkpoint(snapshot)`。
4. 从顶部「管理员游戏中心」进入专属局。用同一账号先保存一份普通棋盘，再在专属局设为 77 步并保存。换浏览器分别读取两份档，核对专属局保留 77 步、普通局仍是原来的棋盘和步数。删除普通档后，再确认永久专属档仍能读取。

[游戏入口](../public/games/star-match/index.html) · [快照与调节实现](../public/games/star-match/game.js) · [管理员游戏中心](../src/app/admin-games/page.tsx)

## 验收一遍完整读写

- **游客**：从游戏页开始游玩，触发一次保存，再刷新。检查游客进度恢复。
- **账号**：在带 EdgeOne 云函数的环境登录并保存，用同一账号在另一浏览器读取。再换账号，检查各自进度独立。纯静态预览只能验证本地路径。
- **异常**：模拟读档或写档失败，检查重试提示和原存档。用一个旧版本样本验证升级或错误处理。
- **管理员**：专属局内修改数值，继续游玩至下一个检查点，等待保存完成，关闭页面后从「继续永久专属云存档」恢复。另用一次手动保存验证同一档位。随后打开普通局核对正式进度；普通账号访问专属 API 应收到 403。
