# 游戏开发指引

新增游戏先看 [README 的游戏接入步骤](README.md#新增游戏只需两步)，完成资源和注册表后，按 [构建与自测](README.md#构建和自测) 验证。涉及货币、续关或复活时，参见 [网站积分兑换教程](docs/game-points.md)。

涉及新游戏接入云存档、游客进度迁移或管理员专属永久存档时，参见 [云存档接入教程](docs/cloud-saves.md)。教程列出了注册位置、SDK 用法和读写验收步骤。

新增功能需要关系型数据库、SQL 查询或事务时，使用 Supabase PostgreSQL。Node 云函数通过 `server/database.mjs` 的 `withDatabase(context.env, callback)` 访问。配置、示例和连通性检查见 [数据库接入教程](docs/database.md)。

## 多人房间语音

《暗域迷宫》提供可复用的房间语音实现。登录后从普通局或管理员专属局的「多人合作」创建或加入房间。点击「开启麦克风」并授予浏览器权限即可发言，再次点击可静音。离开房间会断开语音并释放麦克风。

- 接入其他游戏时，参考 [联机界面](public/games/ward-zero/coop.js) 如何把房间码和服务端返回的 `voice` 传给 [语音客户端](public/games/ward-zero/voice.js) 的 `setRoom`，并通过 `setEnabled` 控制麦克风。游戏嵌入同源 iframe 时，参考 [游玩页](src/components/GameFrame.tsx) 为该游戏设置 `microphone 'self'`。线上需要 HTTPS。
- [房间接口](cloud-functions/api/ward-rooms.js) 校验登录账号和房间成员身份，统一选择声网或 Agora 线路。客户端调用 `voice-token` 获取 15 分钟令牌并续期，线路出错时通过 `voice-failed` 请求切换。同一房间的成员使用服务端返回的线路和代次。应用证书仅配置在云函数环境，见 [数据库与语音配置](docs/database.md#暗域迷宫多人房间) 和 [令牌实现](server/ward-voice.mjs)。
- 用两个已登录账号验收入房、开麦、静音、离房和重连。另测麦克风权限被拒、线路切换，以及《暗域迷宫》发声时守望者的反应。专属单人进度与多人房间进度分别保存。
