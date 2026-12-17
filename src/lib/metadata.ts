import type { Metadata } from "next";
import type { GameMeta } from "@/data/games";

// 静态导出在构建时写入绝对地址。自定义域名优先，其次使用 Vercel 提供的域名。
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const localOrigin = process.env.NODE_ENV === "development"
  ? "http://localhost:3000"
  : "http://127.0.0.1:4173";
const site = new URL(process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : localOrigin));

export const homeTitle = "MiniGameHub · 小游戏大厅";
export const homeDescription = "在 MiniGameHub 按标签挑选 HTML5 小游戏，用手机或电脑打开浏览器，随时玩一局。";

export function pageMetadata(game?: GameMeta): Metadata {
  const title = game ? `${game.title} · MiniGameHub` : homeTitle;
  const description = game?.description ?? homeDescription;
  const url = new URL(game ? `/games/${game.slug}` : "/", site);
  const image = game
    ? { url: new URL(game.cover, site), alt: `${game.title}游戏封面` }
    : { url: new URL("/og-home.png", site), width: 1200, height: 630, alt: "MiniGameHub 小游戏大厅手柄图标" };

  return {
    // 页面标题已含站点名，避免布局模板重复追加。
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "MiniGameHub",
      locale: "zh_CN",
      title,
      description,
      url,
      images: [image],
    },
  };
}
