# 像素守夜人 v5

Vite + TypeScript + Canvas 2D 像素风塔防原型。第五轮加入无尽模式、每日挑战、本地排行榜、v4 存档迁移，以及独立的挑战波次与分数模块。

## 运行
npm install
npm run dev

## 第五轮主要文件
- `src/game/endless.ts` 无尽波次纯函数
- `src/game/daily.ts` 每日种子、词缀、波次与修正规则
- `src/game/score.ts` 分数和奖励结算
- `src/leaderboard/leaderboard.ts` localStorage 排行榜
- `src/ui/leaderboard.ts` 排行榜、挑战预览、名字录入
- `src/data/endless.json`、`daily.json`、`leaderboard.json` 平衡配置
- `src/core/save.ts` v4 存档、v3/v2 迁移
- `src/core/scene.ts` normal/daily/endless 场景分支
- `src/main.ts` 主菜单入口、场景切换和每日刷新

其余 `src` 文件保留前四轮的地图、四塔四敌、装备工坊、成就、贴图和 WebAudio 实现。数据文件中的 `_comment` 说明单位，运行时由 `src/core/config.ts` 统一校验。

## 手动验收
1. 打开主菜单，进入无尽模式，确认从第 11 波开始，建塔、升级、出售正常。
2. 点击每日挑战，确认当日种子和两条词缀固定，重复进入仍一致。
3. 用已有塔布防并让基地归零，确认结算显示波次、分数、奖励和历史最佳。
4. 取得前十成绩后输入名字，确认排行榜写入，刷新页面仍在。
5. 每日挑战首次通关领取全额奖励，重复通关只给 30% 金币。
6. 进入排行榜切换无尽和每日标签，检查分数排序、分页和日期/种子。
7. 设置中调节音量或静音，确认重置存档后设置和排行榜仍保留。
8. 修改 `src/data/endless.json` 或 `daily.json` 后刷新，确认波次行为变化。

## 验证
`npm run build` 已通过。浏览器烟测覆盖了每日首通/重试、无尽失守、名字录入、排行榜、v3 迁移、8 条每日词缀、无尽曲线和 localStorage 写入失败降级。60 敌人对象池动画保持运行。
