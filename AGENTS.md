# 游戏开发指引

新增游戏先看 [README 的游戏接入步骤](README.md#新增游戏只需两步)，完成资源和注册表后，按 [构建与自测](README.md#构建和自测) 验证。涉及货币、续关或复活时，参见 [网站积分兑换教程](docs/game-points.md)。

涉及新游戏接入云存档、游客进度迁移或管理员专属永久存档时，参见 [云存档接入教程](docs/cloud-saves.md)。教程列出了注册位置、SDK 用法和读写验收步骤。

新增功能需要关系型数据库、SQL 查询或事务时，使用 Supabase PostgreSQL。Node 云函数通过 `server/database.mjs` 的 `withDatabase(context.env, callback)` 访问。配置、示例和连通性检查见 [数据库接入教程](docs/database.md)。
