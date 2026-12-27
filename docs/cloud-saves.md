# 给新游戏接入云存档

以下用示例 slug `tap-stars` 说明接入位置。可运行的参考实现是《暗域迷宫》：[游戏入口](../public/games/ward-zero/index.html)、[读取进度、检查点和保存队列](../public/games/ward-zero/menu.js)。

## 普通玩家的进度

玩家从网站的游戏页进入。内嵌游戏调用 SDK，父页面负责识别玩家和写入存档。游客进度存在当前浏览器的 IndexedDB；登录后按账号和游戏保存到 EdgeOne Blob 的 `player-saves`。账号第一次读到空档、且浏览器有游客档时，父页面会询问是否复制。

1. 在 [GameFrame.tsx](../src/components/GameFrame.tsx) 中找到两处包含 `ward-zero` 的存档游戏列表，将新 slug 同时加到调用 `connectGame` 的判断和 iframe 的 `src` 判断。这样父页面会先注册监听，再加载游戏。
2. 在 [普通存档 API](../cloud-functions/api/save.js) 的游戏白名单、[个人中心读取存档](../src/lib/library.ts) 的 `readSave` 白名单中加入同一个 slug。服务端用会话里的玩家编号组成存储键，父页面负责传递 `x-player`。
3. 游戏 HTML 先加载 `<script src="/sdk/minigamehub.js"></script>`，再加载游戏脚本。在开始新局或启用自动保存之前读档。下面是只保存最高关卡的最小示例，`loadProgress` 在初始化时调用，`saveProgress` 在通关后调用：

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

普通接口接受不超过 **65,536 字节**的 JSON 对象。按游戏需要保存关卡、资源、解锁项或恢复战场所需的数据。用版本字段识别旧档，在恢复前检查范围。直接打开静态游戏入口时 SDK 走浏览器本地存储；验证账号云档请从网站游戏页进入。[SDK](../public/sdk/minigamehub.js) · [父页面通信实现](../src/lib/gameBridge.ts)

**沙箱兼容性。** 现有通信层同时检查消息来自该 iframe，且来源为 `null`，适配 `sandbox="allow-scripts"`。如果游戏必须使用 `allow-same-origin`，照抄白名单会导致 SDK 请求超时。先核对该游戏现有的存储方案和消息来源，不要把来源检查改成接受任意来源。

## 管理员的专属永久存档

如果游戏还提供管理员实时调节，专属对局从「我的专属数值」打开。它使用独立存储键 `玩家编号/private/游戏slug`。已有的专属面板负责保存按钮、网络请求和失败提示。

1. 在 [专属 API](../cloud-functions/api/personal-game.js) 的 `fields` 中声明可调字段，每项依次为键名、中文标签、默认整数、最小值、最大值。将 slug 加入 `liveGames`，并给 `validProgress` 增加该游戏的快照校验。专属快照和设置合计上限为 **512 KiB**。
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

## 验收一遍完整读写

- **游客**：从游戏页开始游玩，触发一次保存，再刷新。检查游客进度恢复。
- **账号**：在带 EdgeOne 云函数的环境登录并保存，用同一账号在另一浏览器读取。再换账号，检查各自进度独立。纯静态预览只能验证本地路径。
- **异常**：模拟读档或写档失败，检查重试提示和原存档。用一个旧版本样本验证升级或错误处理。
- **管理员**：专属局内修改数值，点击「保存到永久存档」，关闭页面后从「读取永久存档」恢复。随后打开普通局核对正式进度；普通账号访问专属 API 应收到 403。
