---
name: minigamehub-add-game
description: 根据一句话创意制作小游戏或接入已有 HTML 游戏，添加 MiniGameHub 游戏资源、封面和注册项，完成本地验收，并按请求通过 GitHub 分支和 PR 交付。
---

# 为 MiniGameHub 添加游戏

## 确认项目和玩法

- 在当前工作区找到同时包含 `src/data/games.ts`、`public/games/` 和 `package.json` 的 MiniGameHub 仓库。先看 `AGENTS.md`、`README.md` 的游戏接入和自测步骤，以及 `git status --short`。如果没有仓库，使用用户指定的副本，或将 [项目仓库](https://github.com/windsky48/minigamehub) 克隆到用户允许写入的工作区。
- 用户只给一句话创意时，自行选定可完成的玩法、标题、操作方式和美术方向，直接做出可玩的版本。作者用用户指定的名字，未指定时填「社区贡献者」。已有游戏则先识别入口、资源和依赖，保留原玩法与署名。
- 检查游戏目录和注册表，选一个唯一的 slug，仅用英文字母小写、数字和短横线。用户指定接入已有游戏时，先核对同名条目，避免覆盖另一款游戏。
- 用户要求走 GitHub 贡献流程时，在改文件前确认上游和推送目标，并按下文创建或复用贡献分支。只要求本地制作时，在当前工作区交付。

## 制作并接入

1. 将可运行的静态文件放到 `public/games/<slug>/`，入口为 `index.html`。用相对路径引用脚本和资源，推荐参考 `public/games/star-dodge/`。如果已有游戏需要打包，按该游戏的构建方式生成静态产物，核对资源路径在子目录下可用。
2. 做出可反复游玩的核心循环，说明操作，按玩法提供结算和重新开始。检查手机和桌面尺寸，在适合的玩法中提供触控和键盘操作。普通游戏运行在仅允许脚本的 iframe 沙箱里，先在该环境内验证。有积分兑换、续关或复活需求时读 `docs/game-points.md`，有云存档需求时读 `docs/cloud-saves.md`，有 SQL 或事务需求时读 `docs/database.md`。按实际需求使用项目已有接口。
3. 在同目录放入与玩法相符的封面，推荐压缩后的 800 × 450 WebP。使用原创素材或用户有权使用的素材。
4. 在 `src/data/games.ts` 的 `games` 数组加入一项，填写 `slug`、`title`、`description`、`cover`、`tags`、`author`、`createdAt` 和 `status`。封面路径如 `/games/<slug>/cover.webp`，日期用 `YYYY-MM-DD`。默认用 `published` 生成可供本地审核的首页卡片和游玩页，用户要求草稿时用 `draft`。草稿没有游玩页，但 `public/` 下的资源仍可以直达。普通游戏只需资源和注册项，路由由站点生成。

## 构建和交付

- 缺少依赖时在仓库根目录运行 `npm ci`，然后运行 `npm run lint`、`npm run typecheck`、`npm run build` 和 `npm run preview`。Windows PowerShell 可使用 `npm.cmd`。构建输出目录为 `out/`。
- 有浏览器工具时，从本地首页点进 `/games/<slug>`，核对卡片、标签、封面和 iframe。至少完成一局，检查重开、刷新、全屏以及手机尺寸下的操作。草稿用 `/games/<slug>/index.html` 试玩，并核对公开游玩页返回 404。缺少浏览器工具时检查静态产物和地址，明确标出未做的试玩验证。
- 检查变更范围，保留用户已有修改。交付时给出玩法、改动文件、本地试玩地址和实测结果。

## 通过 GitHub 交付

1. 用 `git status --short --branch`、`git remote -v` 和远程默认分支确认当前仓库。默认 PR 目标为 `windsky48/minigamehub` 的 `main`，用户指定其他目标时按指定目标执行。上游和推送远程可能分别叫 `upstream` 和 `origin`，按 URL 核对。没有上游写权限时，把贡献分支推到自己的 fork，再向上游开 PR。已有 fork 优先复用，用户要求走完整贡献流程且尚无 fork 时，可用 GitHub 网页或已登录的 `gh repo fork windsky48/minigamehub --clone=false --remote=false` 创建 fork，再添加独立远程。
2. 从最新上游目标分支创建 `game/<slug>`，例如确认 `upstream` 后运行 `git fetch upstream main` 和 `git switch -c game/tap-stars upstream/main`。已有用户指定或本次贡献使用的分支时复用它。发现同名分支属于其他任务时换用唯一分支名。工作区有无关改动时保留它们，必要时用独立 worktree 开发。已在当前工作区完成游戏时，先检查改动归属，再安全地带到贡献分支。
3. 验收后选中本游戏资源和对应注册改动，检查 `git diff --cached` 与 `git diff --cached --check`。注册表混有其他改动时，只暂存本次新增的片段。确认暂存区没有无关改动、凭据或构建输出，再用类似 `git commit -m "Add Tap Stars game"` 的信息提交。
4. 推送前确认远程 URL 和当前分支。若 `origin` 指向可写的 fork 或上游，示例命令为 `git push -u origin game/tap-stars`。推送仅限贡献分支。遇到权限失败时检查登录身份和 fork 的推送地址，遇到远程分支已更新时先获取并查看差异，禁止强推覆盖。
5. 用户要求开 PR 或走完整贡献流程时，先查同一分支是否已有 PR。通过 GitHub 工具、网页或 `gh pr create` 向上游开 PR，例如从 fork 使用 `gh pr create --repo windsky48/minigamehub --base main --head YOUR_GITHUB_USERNAME:game/tap-stars`。从上游同仓分支开 PR 时，`--head` 只填分支名。PR 写明玩法、操作、改动和实际验证结果。把 PR 链接及分支名交给用户，由维护者审核。合并和部署需要另有明确要求。

如果 GitHub 登录或权限阻塞推送，先完成可做的本地验收和提交，再给出分支、提交号以及需要用户完成的账号操作。用户只要求推送时，交付远程分支链接。
