---
name: minigamehub-add-game
description: 根据一句话创意制作可玩的网页小游戏，或接入已有 HTML 游戏。用于在 MiniGameHub 中添加游戏资源、封面和注册项，并构建和试玩验收。
---

# 为 MiniGameHub 添加游戏

## 确认项目和玩法

- 在当前工作区找到同时包含 `src/data/games.ts`、`public/games/` 和 `package.json` 的 MiniGameHub 仓库。先看 `AGENTS.md`、`README.md` 的游戏接入和自测步骤，以及 `git status --short`。如果没有仓库，使用用户指定的副本，或将 [项目仓库](https://github.com/windsky48/minigamehub) 克隆到用户允许写入的工作区。
- 用户只给一句话创意时，自行选定可完成的玩法、标题、操作方式和美术方向，直接做出可玩的版本。作者用用户指定的名字，未指定时填「社区贡献者」。已有游戏则先识别入口、资源和依赖，保留原玩法与署名。
- 检查游戏目录和注册表，选一个唯一的 slug，仅用英文字母小写、数字和短横线。用户指定接入已有游戏时，先核对同名条目，避免覆盖另一款游戏。

## 制作并接入

1. 将可运行的静态文件放到 `public/games/<slug>/`，入口为 `index.html`。用相对路径引用脚本和资源，推荐参考 `public/games/star-dodge/`。如果已有游戏需要打包，按该游戏的构建方式生成静态产物，核对资源路径在子目录下可用。
2. 做出可反复游玩的核心循环，说明操作，按玩法提供结算和重新开始。检查手机和桌面尺寸，在适合的玩法中提供触控和键盘操作。普通游戏运行在仅允许脚本的 iframe 沙箱里，先在该环境内验证。有积分兑换、续关或复活需求时读 `docs/game-points.md`，有云存档需求时读 `docs/cloud-saves.md`，有 SQL 或事务需求时读 `docs/database.md`。按实际需求使用项目已有接口。
3. 在同目录放入与玩法相符的封面，推荐压缩后的 800 × 450 WebP。使用原创素材或用户有权使用的素材。
4. 在 `src/data/games.ts` 的 `games` 数组加入一项，填写 `slug`、`title`、`description`、`cover`、`tags`、`author`、`createdAt` 和 `status`。封面路径如 `/games/<slug>/cover.webp`，日期用 `YYYY-MM-DD`。默认用 `published` 生成可供本地审核的首页卡片和游玩页，用户要求草稿时用 `draft`。草稿没有游玩页，但 `public/` 下的资源仍可以直达。普通游戏只需资源和注册项，路由由站点生成。

## 构建和交付

- 缺少依赖时在仓库根目录运行 `npm ci`，然后运行 `npm run lint`、`npm run typecheck`、`npm run build` 和 `npm run preview`。Windows PowerShell 可使用 `npm.cmd`。构建输出目录为 `out/`。
- 有浏览器工具时，从本地首页点进 `/games/<slug>`，核对卡片、标签、封面和 iframe。至少完成一局，检查重开、刷新、全屏以及手机尺寸下的操作。草稿用 `/games/<slug>/index.html` 试玩，并核对公开游玩页返回 404。缺少浏览器工具时检查静态产物和地址，明确标出未做的试玩验证。
- 检查变更范围，保留用户已有修改。交付时给出玩法、改动文件、本地试玩地址和实测结果。默认交付本地工作区，按用户明确要求提交、推送、创建 PR 或部署。
