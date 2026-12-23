import Link from "next/link";
import GameGrid from "@/components/GameGrid";
import { getAllTags, getPublishedGames } from "@/lib/games";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata();

// 手柄装饰直接随页面输出，无需客户端脚本或额外请求。
function ArcadePad() {
  return (
    <svg aria-hidden="true" viewBox="0 0 340 218" className="w-52 shrink-0 sm:w-2/5 md:w-96">
      <g fill="#dcff78">
        <path d="M32 47h8v12h12v8H40v12h-8V67H20v-8h12zM300 110h6v10h10v6h-10v10h-6v-10h-10v-6h10z"/>
        <path d="M269 5l5 15 15 5-15 5-5 15-5-15-15-5 15-5zM59 153l4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/>
      </g>
      <g transform="rotate(-12 170 100)" stroke="#201d31" strokeWidth="6" strokeLinejoin="round">
        <path fill="#201d31" d="M110 49h120q30 0 39 35l13 64q6 44-35 34l-40-31h-74l-40 31q-41 10-35-34l13-64q9-35 39-35Z"/>
        <path fill="#faf9f4" d="M110 37h120q30 0 39 35l13 64q6 44-35 34l-40-31h-74l-40 31q-41 10-35-34l13-64q9-35 39-35Z"/>
        <path fill="#201d31" d="M106 66h14v16h16v14h-16v16h-14V96H90V82h16z"/>
        <circle cx="214" cy="98" r="12" fill="#dcff78"/>
        <circle cx="242" cy="78" r="12" fill="#fe886c"/>
        <path d="M161 81v7m18-7v7m-19 11q10 12 20 0" strokeLinecap="round" fill="none"/>
      </g>
    </svg>
  );
}

export default function Home() {
  // 构建时先过滤草稿，只向客户端传递公开游戏及其标签。
  const games = getPublishedGames();

  return (
    <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-col items-center justify-between gap-3 rounded-3xl bg-grape px-6 pt-8 pb-4 text-center text-white sm:flex-row sm:p-10 sm:text-left lg:px-16">
        <div>
          <p lang="en" className="font-mono text-xs font-bold tracking-[0.22em] text-lime-pop">MINI GAME HUB</p>
          <h1 className="mt-4 text-4xl font-black tracking-tight md:text-5xl lg:text-6xl">休息一下，<br />来玩一局<span className="text-lime-pop">！</span></h1>
          <Link href="/daily" className="mt-5 inline-block rounded-full bg-lime-pop px-5 py-2 font-bold text-ink">每日配对挑战 →</Link>
        </div>
        <ArcadePad />
      </header>
      <GameGrid games={games} tags={getAllTags(games)} />
    </main>
  );
}
