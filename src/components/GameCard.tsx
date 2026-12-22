import Image from "next/image";
import type { GameMeta } from "@/data/games";

type Props = {
  game: GameMeta;
  activeTag: string | null;
  onSelect: (tag: string) => void;
};

export default function GameCard({ game, activeTag, onSelect }: Props) {
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white motion-safe:transition motion-safe:duration-200 motion-safe:hover:-translate-y-1 hover:shadow-lg focus-within:shadow-lg">
      <div className="aspect-video overflow-hidden bg-ink/5">
        <Image
          src={game.cover}
          alt={game.title + "游戏封面"}
          width={800}
          height={450}
          loading="lazy"
          sizes="(min-width: 1280px) 257px, (min-width: 1152px) 350px, (min-width: 1024px) calc((100vw - 104px) / 3), (min-width: 768px) calc((100vw - 84px) / 2), (min-width: 640px) calc(100vw - 64px), calc(100vw - 40px)"
          className="size-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-bold">
          {/* 标题链接覆盖卡片，标签按钮位于链接上方，保留独立筛选操作。 */}
          {/* 直接加载静态详情页，避免请求导出目录中不存在的 Next.js 预加载文件。 */}
          <a href={`/games/${game.slug}`} className="after:absolute after:inset-0 hover:text-grape">
            {game.title}
          </a>
        </h3>
        <p className="mt-2 mb-4 line-clamp-2 text-sm leading-6 text-ink/75">
          {game.description}
        </p>
        <div className="mt-auto flex flex-wrap gap-2">
          {game.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelect(tag)}
              aria-pressed={activeTag === tag}
              className="relative z-10 cursor-pointer rounded-lg bg-grape/8 px-3 py-1.5 text-sm font-medium text-grape hover:bg-grape/15 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:bg-grape aria-pressed:text-white"
            >
              {tag}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
