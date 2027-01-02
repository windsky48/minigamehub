# MiniGameHub

MiniGameHub 是一个用 Next.js App Router、TypeScript 和 Tailwind CSS 构建的静态小游戏站。首页支持标签筛选，每款已发布游戏都有独立游玩页，可在 iframe 中运行并切换全屏。

## 新增游戏只需两步

### 用 WorkBuddy 一句话制作并接入

第一次投稿可以打开 [WorkBuddy 电脑版教程](public/workbuddy-tutorial-computer.html) 或 [手机版教程](public/workbuddy-tutorial-phone.html)。部署后，站点路径分别为 `/workbuddy-tutorial-computer.html` 和 `/workbuddy-tutorial-phone.html`。

推荐同学用 **腾讯 WorkBuddy**。把项目仓库克隆或下载到本地，再在 WorkBuddy 中打开整个 MiniGameHub 文件夹。仓库已带上 [游戏接入 Skill](skills/minigamehub-add-game/SKILL.md)，直接把下面这句话发给 WorkBuddy 即可。把玩法和署名换成自己的内容。

> 读取并遵循 `skills/minigamehub-add-game/SKILL.md`。帮我做一个手机上也能玩的躲陨石小游戏，署名「小林」。直接在当前 MiniGameHub 项目里完成游戏、封面、注册和本地验证，最后给我试玩地址和改动清单。

想让维护者审核时，在提示词末尾加上「验收后请建贡献分支、提交并推送到我有写权限的仓库。需要时用我的 fork，向 MiniGameHub 的 `main` 开 PR，最后给我 PR 链接。」推送和开 PR 需要登录 GitHub。

如果你的 WorkBuddy 版本支持导入 Skill，也可以导入整个 `skills/minigamehub-add-game/` 文件夹。已有 HTML 游戏时，把游戏文件夹放进工作区，并在提示词里给出路径。构建需要本机安装 Node.js 和 npm。

### 1. 放入游戏文件

以 `tap-stars` 为例，在 `public/games/` 下新建同名目录。目录名使用唯一的英文小写字母、数字和短横线组合。

```text
public/games/tap-stars/
├── index.html
├── cover.webp
└── assets/            # 可选，存放脚本、图片或音频
```

`index.html` 是独立入口。游戏内用 `./assets/…` 等相对路径引用资源。封面推荐使用压缩后的 800 × 450 WebP，首页卡片和游戏分享图共用这张封面。可参考 `public/games/star-dodge/`。

游玩页使用 `loading="lazy"` 和 `sandbox="allow-scripts"`。游戏可以运行脚本，浏览器会限制同源存储、弹窗和顶层导航。请在游玩页内测试游戏，尤其是需要存档或请求额外资源的游戏。

### 2. 在注册表中添加一项

打开 `src/data/games.ts`，将下面的对象放入 `games` 数组。`slug` 与目录名保持一致，`cover` 从网站根路径开始，省略 `public`。

```ts
{
  slug: "tap-stars",
  title: "点亮星星",
  description: "在倒计时结束前，点击尽可能多的星星。",
  cover: "/games/tap-stars/cover.webp",
  tags: ["街机", "反应"],
  author: "MiniGameHub",
  createdAt: "2026-12-17",
  status: "published",
},
```

构建时，`published` 条目会自动出现在首页、标签筛选和 `/games/tap-stars` 游玩页，并生成分享信息。无需修改页面或路由。`draft` 条目不会出现在列表中，也不会生成游玩页。`public/` 下的文件仍可通过直接地址访问，请勿放入私密内容。

需要保留玩家进度时，按 [云存档接入教程](docs/cloud-saves.md) 配置普通玩家存档或管理员专属永久存档。

游戏需要兑换货币、续关步数或复活次数时，参见 [网站积分兑换教程](docs/game-points.md)。

## 本地运行

推荐 Node.js 24 和 npm 11。首次安装在项目根目录执行 `npm.cmd ci`，已有依赖时可跳过。macOS 和 Linux 使用 `npm` 替换 `npm.cmd`。

```powershell
Set-Location E:\MiniGameHub
npm.cmd ci
npm.cmd run dev
```

打开 [本地首页](http://localhost:3000)，端口以终端输出为准。按 `Ctrl+C` 停止服务。Windows 如找不到 Node，请运行 `where.exe node` 并检查安装目录是否在 PATH 中。

## 构建和自测

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run preview
```

静态文件输出到 `out/`。每次更新游戏或站点地址后重新构建，再打开 [静态预览](http://127.0.0.1:4173)。

- [ ] 在手机和桌面宽度下检查封面比例、标签筛选、结果数量和「全部」按钮。
- [ ] 点击卡片进入游玩页，刷新后仍可操作游戏，进入和退出全屏后能返回列表。
- [ ] 检查草稿和不存在的 slug 均返回 404。
- [ ] 查看首页和游玩页源代码，核对标题、描述、canonical、`og:url` 和 `og:image`，打开分享图地址检查图片。

## 上线配置

静态构建会写入完整的分享地址和 canonical。上线前在构建环境中将 `SITE_URL` 设为正式站点根地址，包含 `https://`，例如 `https://games.example.com`。未设置时依次使用 `VERCEL_PROJECT_PRODUCTION_URL`、`VERCEL_URL`。本地开发默认使用 `http://localhost:3000`，本地静态构建默认使用 `http://127.0.0.1:4173`。

将 `out/` 作为站点根目录。静态主机需要将 `/games/<slug>` 映射到 `/games/<slug>.html`，同时保留 `/games/<slug>/index.html` 供 iframe 直接加载。`serve.json` 仅用于本地预览。部署后分别检查游玩页直达、刷新、游戏入口和 404 状态码。

`next/image` 在静态导出时使用原图，站点没有运行时图片优化服务。上传前请按推荐尺寸压缩封面。

## 关系型数据库

新增需要 SQL 或事务的服务端功能使用 Supabase PostgreSQL。[环境变量配置、查询示例与连接验证](docs/database.md)
