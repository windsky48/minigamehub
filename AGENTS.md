# 游戏开发指引

涉及新游戏接入云存档、游客进度迁移或管理员专属永久存档时，参见 [云存档接入教程](docs/cloud-saves.md)。教程列出了注册位置、SDK 用法和读写验收步骤。

新增功能需要关系型数据库、SQL 查询或事务时，使用 Supabase PostgreSQL。Node 云函数通过 `server/database.mjs` 的 `withDatabase(context.env, callback)` 访问。配置、示例和连通性检查见 [数据库接入教程](docs/database.md)。已有存档和积分功能的接入方式见各自实现。
