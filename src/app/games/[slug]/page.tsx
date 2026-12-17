import type { Metadata } from "next";
import { notFound } from "next/navigation";
import GameFrame from "@/components/GameFrame";
import { getGameBySlug, getPublishedGames } from "@/lib/games";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ slug: string }> };

// 只导出已发布的路径，禁止临时生成未知页面。
export const dynamicParams = false;

export function generateStaticParams() {
  return getPublishedGames().map(({ slug }) => ({ slug }));
}

async function getGame(params: Props["params"]) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) notFound();
  return game;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(await getGame(params));
}

export default async function GamePage({ params }: Props) {
  const game = await getGame(params);
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{game.title}</h1>
      <p className="mt-2 mb-6 leading-7 text-ink/75">{game.description}</p>
      <GameFrame slug={game.slug} title={game.title} />
      <p className="mt-4 text-sm text-ink/70">{game.author} · {game.tags.join(" / ")}</p>
    </main>
  );
}
