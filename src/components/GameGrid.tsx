"use client";

import { useState } from "react";
import type { GameMeta } from "@/data/games";
import GameCard from "./GameCard";

type Props = {
  games: readonly GameMeta[];
  tags: readonly string[];
};

export default function GameGrid({ games, tags }: Props) {
  // null 表示不限标签。顶部筛选与卡片标签共用同一个状态。
  const [active, setActive] = useState<string | null>(null);
  const visible = active === null
    ? games
    : games.filter((game) => game.tags.includes(active));

  return (
    <section id="games" aria-labelledby="games-title" className="mt-9 scroll-mt-6">
      <div className="flex items-center gap-3">
        <h2 id="games-title" className="text-2xl font-bold">游戏库</h2>
        <span aria-live="polite" aria-atomic="true" className="text-sm text-ink/65">
          {visible.length} 款游戏
        </span>
      </div>
      <div role="group" aria-label="按标签筛选" className="my-5 flex flex-wrap gap-2">
        {[null, ...tags].map((tag) => (
          <button
            key={tag === null ? "all" : "tag-" + tag}
            type="button"
            aria-pressed={active === tag}
            onClick={() => setActive(tag)}
            className="cursor-pointer rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-semibold hover:border-grape focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grape aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white"
          >
            {tag ?? "全部"}
          </button>
        ))}
      </div>
      {visible.length ? (
        <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((game) => (
            <li key={game.slug}>
              <GameCard game={game} activeTag={active} onSelect={setActive} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-ink/25 py-12 text-center">
          {games.length ? "此标签下暂无游戏" : "第一款游戏正在准备中"}
        </p>
      )}
    </section>
  );
}
